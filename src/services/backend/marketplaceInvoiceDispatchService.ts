import crypto from "crypto";
import axios from "axios";
import PDFDocument from "pdfkit";
import { pool } from "../../../models/db";
import { getEInvoiceService } from "../../../routes/einvoice";
import { PazaramaService } from "./pazaramaService";
import { AmazonService } from "./amazonService";
import { HepsiburadaClient } from "./hepsiburada/hepsiburadaClient";
import { buildSoapEnvelope, executeSoapRequest, buildRestHeaders } from "./n11/n11Client";
import { logAudit } from "./auditService";
import { JWT_SECRET } from "../../../middleware/auth";

let mpInvoiceSchemaReadyPromise: Promise<void> | null = null;

/**
 * Ensures all additive marketplace-invoice columns exist on stores, sales_invoices,
 * and the 5 marketplace order tables even on fast-boot databases that skipped full initDb().
 */
export function ensureMarketplaceInvoiceSchema(): Promise<void> {
  if (!mpInvoiceSchemaReadyPromise) {
    mpInvoiceSchemaReadyPromise = (async () => {
      await pool.query(`
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS marketplace_invoice_settings JSONB DEFAULT '{}'::jsonb;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_channel TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_status TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_sent_at TIMESTAMP;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_error TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_attempts INTEGER DEFAULT 0;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_url TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS cached_invoice_pdf_base64 TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS cached_invoice_html TEXT;
        ALTER TABLE trendyol_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
        ALTER TABLE trendyol_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
        ALTER TABLE trendyol_orders ADD COLUMN IF NOT EXISTS invoice_error TEXT;
        ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
        ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
        ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS invoice_error TEXT;
        ALTER TABLE n11_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
        ALTER TABLE n11_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
        ALTER TABLE n11_orders ADD COLUMN IF NOT EXISTS invoice_error TEXT;
        ALTER TABLE pazarama_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
        ALTER TABLE pazarama_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
        ALTER TABLE pazarama_orders ADD COLUMN IF NOT EXISTS invoice_error TEXT;
        ALTER TABLE amazon_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
        ALTER TABLE amazon_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
        ALTER TABLE amazon_orders ADD COLUMN IF NOT EXISTS invoice_error TEXT;
      `);
    })().catch((err) => {
      mpInvoiceSchemaReadyPromise = null;
      throw err;
    });
  }
  return mpInvoiceSchemaReadyPromise;
}

export type MarketplaceInvoiceChannel = "trendyol" | "hepsiburada" | "n11" | "pazarama" | "amazon";

export interface MarketplaceInvoiceSettings {
  auto_upload_on_gib_approval: boolean;
  channels: Record<MarketplaceInvoiceChannel, boolean>;
  trendyol_mode: "file" | "link";
  hepsiburada_content_type: "pdf" | "html";
  public_base_url?: string;
}

export const DEFAULT_MARKETPLACE_INVOICE_SETTINGS: MarketplaceInvoiceSettings = {
  auto_upload_on_gib_approval: false,
  channels: {
    trendyol: true,
    hepsiburada: true,
    n11: true,
    pazarama: true,
    amazon: true,
  },
  trendyol_mode: "file",
  hepsiburada_content_type: "pdf",
  public_base_url: "",
};

function getInvoiceLinkSigningSecret(): string {
  if (process.env.INVOICE_LINK_SECRET && process.env.INVOICE_LINK_SECRET.trim()) {
    return process.env.INVOICE_LINK_SECRET.trim();
  }
  return crypto.createHash("sha256").update(`marketplace-invoice-link:${JWT_SECRET}`).digest("hex");
}

export function normalizeMarketplaceInvoiceSettings(raw: any): MarketplaceInvoiceSettings {
  const src = raw && typeof raw === "object" ? raw : {};
  const ch = src.channels && typeof src.channels === "object" ? src.channels : {};
  return {
    auto_upload_on_gib_approval: Boolean(src.auto_upload_on_gib_approval),
    channels: {
      trendyol: ch.trendyol !== undefined ? Boolean(ch.trendyol) : true,
      hepsiburada: ch.hepsiburada !== undefined ? Boolean(ch.hepsiburada) : true,
      n11: ch.n11 !== undefined ? Boolean(ch.n11) : true,
      pazarama: ch.pazarama !== undefined ? Boolean(ch.pazarama) : true,
      amazon: ch.amazon !== undefined ? Boolean(ch.amazon) : true,
    },
    trendyol_mode: src.trendyol_mode === "link" ? "link" : "file",
    hepsiburada_content_type: src.hepsiburada_content_type === "html" ? "html" : "pdf",
    public_base_url: typeof src.public_base_url === "string" ? src.public_base_url.trim().replace(/\/+$/, "") : "",
  };
}

/**
 * Strict Sectoral Isolation Guard (AGENTS.md Sec 0):
 * Only shopLP retail stores may access marketplace invoice features.
 */
export function isShopLpMarketplaceEligible(storeRow: any): boolean {
  if (!storeRow) return false;
  const branding = storeRow.branding && typeof storeRow.branding === "object" ? storeRow.branding : {};
  const storeType = String(storeRow.store_type || branding.store_type || "").toLowerCase();
  const sector = String(branding.page_layout_settings?.sector || branding.sector || "").toLowerCase();
  const blocked = ["cafe_restaurant", "horeca", "real_estate", "motor_vehicle", "automotive", "portfolio", "corporate_website"];
  if (blocked.includes(storeType) || blocked.includes(sector)) {
    return false;
  }
  return true;
}

export function isGibStatusApproved(statusRaw?: string | null): boolean {
  const s = String(statusRaw || "").trim().toLocaleUpperCase("tr-TR");
  if (!s) return false;
  return [
    "APPROVED",
    "ONAYLANDI",
    "TAMAMLANDI",
    "COMPLETED",
    "BAŞARILI",
    "BASARILI",
    "SUCCESS",
    "1300",
    "SENT_TO_GIB_SUCCESS",
  ].includes(s);
}

export function isInvoiceCancelledOrRejected(inv: any): boolean {
  const intSt = String(inv?.integration_status || "").trim().toLocaleUpperCase("tr-TR");
  const rawSt = String(inv?.status || "").trim().toLocaleLowerCase("tr-TR");
  if (["CANCELLED", "İPTAL", "IPTAL", "İPTAL EDİLDİ", "REJECTED", "REDDEDİLDİ", "REDDEDILDI"].includes(intSt)) {
    return true;
  }
  if (["cancelled", "iptal", "iptal edildi"].includes(rawSt)) {
    return true;
  }
  return false;
}

/**
 * Signs an unguessable HMAC token bound strictly to (storeId, invoiceId, ettn).
 */
export function signInvoiceFileToken(storeId: number, invoiceId: number, ettn: string): string {
  const hmac = crypto.createHmac("sha256", getInvoiceLinkSigningSecret());
  hmac.update(`${Number(storeId)}:${Number(invoiceId)}:${String(ettn).trim().toLowerCase()}`);
  return hmac.digest("hex").slice(0, 32);
}

export function verifyInvoiceFileToken(storeId: number, invoiceId: number, ettn: string, providedToken: string): boolean {
  if (!providedToken || typeof providedToken !== "string" || providedToken.length !== 32) {
    return false;
  }
  const expected = signInvoiceFileToken(storeId, invoiceId, ettn);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(providedToken, "utf8"));
  } catch {
    return false;
  }
}

export function resolvePublicBaseUrl(settings?: MarketplaceInvoiceSettings, requestOrigin?: string): string {
  const candidates = [
    settings?.public_base_url,
    process.env.APP_URL,
    process.env.PUBLIC_URL,
    process.env.RENDER_EXTERNAL_URL,
    requestOrigin,
  ];
  for (const raw of candidates) {
    if (!raw || typeof raw !== "string") continue;
    const trimmed = raw.trim().replace(/\/+$/, "");
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // ignore invalid URL
    }
  }
  return "https://lookprice.me";
}

export function buildSignedPublicInvoiceUrl(
  storeId: number,
  invoiceId: number,
  ettn: string,
  ext: "pdf" | "html",
  settings?: MarketplaceInvoiceSettings,
  requestOrigin?: string
): string {
  const baseUrl = resolvePublicBaseUrl(settings, requestOrigin);
  const token = signInvoiceFileToken(storeId, invoiceId, ettn);
  const safeEttn = encodeURIComponent(String(ettn).trim());
  return `${baseUrl}/api/public/marketplace-invoice/${safeEttn}/${token}.${ext}`;
}

export interface ResolvedMarketplaceOrder {
  channel: MarketplaceInvoiceChannel;
  tableName: string;
  orderRowId: number;
  orderNumber: string;
  packageNumber: string;
  orderId: string;
  deliveryCompanyId?: string | null;
  trackingNumber?: string | null;
  invoiceSent: boolean;
}

const ORDER_TABLE_CONFIGS: Array<{
  channel: MarketplaceInvoiceChannel;
  tableName: string;
  idCol: string;
  hasPackageCol?: boolean;
}> = [
  { channel: "trendyol", tableName: "trendyol_orders", idCol: "trendyol_order_id" },
  { channel: "hepsiburada", tableName: "hepsiburada_orders", idCol: "hepsiburada_order_id", hasPackageCol: true },
  { channel: "n11", tableName: "n11_orders", idCol: "n11_order_id" },
  { channel: "pazarama", tableName: "pazarama_orders", idCol: "pazarama_order_id" },
  { channel: "amazon", tableName: "amazon_orders", idCol: "amazon_order_id" },
];

export async function resolveMarketplaceOrderForInvoice(
  storeId: number,
  invoiceId: number,
  saleId?: number | null
): Promise<ResolvedMarketplaceOrder | null> {
  for (const cfg of ORDER_TABLE_CONFIGS) {
    try {
      const pkgSelect = cfg.hasPackageCol ? ", package_number" : "";
      const q = `
        SELECT id, ${cfg.idCol} AS ext_id, order_data, COALESCE(invoice_sent, FALSE) AS invoice_sent${pkgSelect}
        FROM ${cfg.tableName}
        WHERE store_id = $1
          AND (sales_invoice_id = $2 OR ($3::int IS NOT NULL AND sale_id = $3::int))
        ORDER BY (sales_invoice_id = $2) DESC, id DESC
        LIMIT 1
      `;
      const res = await pool.query(q, [storeId, invoiceId, saleId || null]);
      if (res.rows.length === 0) continue;

      const row = res.rows[0];
      const data = row.order_data && typeof row.order_data === "object" ? row.order_data : {};
      const extId = String(row.ext_id || "").trim();

      if (cfg.channel === "trendyol") {
        const pkgId = String(data.shipmentPackageId || data.id || extId).trim();
        const orderNo = String(data.orderNumber || extId).trim();
        return {
          channel: "trendyol",
          tableName: cfg.tableName,
          orderRowId: Number(row.id),
          orderNumber: orderNo,
          packageNumber: pkgId,
          orderId: orderNo,
          invoiceSent: Boolean(row.invoice_sent),
        };
      }

      if (cfg.channel === "hepsiburada") {
        const pkgNo = String(row.package_number || data.packageNumber || data.PackageNumber || extId).trim();
        const orderNo = String(data.orderNumber || data.OrderNumber || extId).trim();
        return {
          channel: "hepsiburada",
          tableName: cfg.tableName,
          orderRowId: Number(row.id),
          orderNumber: orderNo,
          packageNumber: pkgNo,
          orderId: orderNo,
          invoiceSent: Boolean(row.invoice_sent),
        };
      }

      if (cfg.channel === "n11") {
        const orderNo = String(data.orderNumber || extId).trim();
        return {
          channel: "n11",
          tableName: cfg.tableName,
          orderRowId: Number(row.id),
          orderNumber: orderNo,
          packageNumber: orderNo,
          orderId: orderNo,
          invoiceSent: Boolean(row.invoice_sent),
        };
      }

      if (cfg.channel === "pazarama") {
        const orderId = String(data.orderId || data.id || extId).trim();
        const orderNo = String(data.orderNumber || orderId).trim();
        return {
          channel: "pazarama",
          tableName: cfg.tableName,
          orderRowId: Number(row.id),
          orderNumber: orderNo,
          packageNumber: orderId,
          orderId,
          deliveryCompanyId: data.deliveryCompanyId || null,
          trackingNumber: data.cargoTrackingNumber || data.trackingNumber || null,
          invoiceSent: Boolean(row.invoice_sent),
        };
      }

      if (cfg.channel === "amazon") {
        const amzOrderId = String(extId || data.AmazonOrderId || "").trim();
        return {
          channel: "amazon",
          tableName: cfg.tableName,
          orderRowId: Number(row.id),
          orderNumber: amzOrderId,
          packageNumber: amzOrderId,
          orderId: amzOrderId,
          invoiceSent: Boolean(row.invoice_sent),
        };
      }
    } catch {
      // ignore if a particular table has no match
    }
  }
  return null;
}

/**
 * Generates a clean A4 fallback PDF via pdfkit when MySoft's direct PDF endpoint
 * does not return a binary PDF (guarantees Trendyol, N11, Pazarama, Amazon TR always receive a valid PDF).
 */
async function generateFallbackInvoicePdf(storeRow: any, invoice: any, items: any[], orderNumber?: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 42 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const asciiSafe = (val: any): string =>
      String(val || "")
        .replace(/ğ/g, "g").replace(/Ğ/g, "G")
        .replace(/ü/g, "u").replace(/Ü/g, "U")
        .replace(/ş/g, "s").replace(/Ş/g, "S")
        .replace(/ı/g, "i").replace(/İ/g, "I")
        .replace(/ö/g, "o").replace(/Ö/g, "O")
        .replace(/ç/g, "c").replace(/Ç/g, "C");

    const branding = storeRow?.branding && typeof storeRow.branding === "object" ? storeRow.branding : {};
    const einv = storeRow?.einvoice_settings && typeof storeRow.einvoice_settings === "object" ? storeRow.einvoice_settings : {};
    const sellerTitle = asciiSafe(einv.company_title || branding.store_name || storeRow?.name || "Satici Firma");
    const sellerVkn = asciiSafe(einv.vkn || einv.tax_number || "");
    const sellerTaxOffice = asciiSafe(einv.tax_office || "");
    const sellerAddress = asciiSafe(einv.address || branding.address || "");

    const docTypeLabel = String(invoice.e_document_type || "").toUpperCase().includes("FATURA") && !String(invoice.e_document_type || "").toUpperCase().includes("ARSIV")
      ? "e-FATURA"
      : "e-ARSIV FATURA";
    const docNo = asciiSafe(invoice.document_number || invoice.invoice_number || `INV-${invoice.id}`);
    const ettn = asciiSafe(invoice.ettn || "");
    const invDate = invoice.invoice_date ? new Date(invoice.invoice_date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0];
    const currency = asciiSafe(invoice.currency || "TRY");

    // Header bar
    doc.rect(42, 36, 511, 56).fill("#0f172a");
    doc.fillColor("#ffffff").fontSize(15).font("Helvetica-Bold").text(sellerTitle, 54, 48, { width: 320 });
    doc.fontSize(9).font("Helvetica").text(`VKN: ${sellerVkn || "-"}  |  VD: ${sellerTaxOffice || "-"}`, 54, 68, { width: 320 });
    doc.fontSize(13).font("Helvetica-Bold").text(docTypeLabel, 380, 48, { width: 160, align: "right" });
    doc.fontSize(9).font("Helvetica").text(`Belge No: ${docNo}`, 380, 68, { width: 160, align: "right" });

    // Metadata boxes
    doc.fillColor("#0f172a").fontSize(9).font("Helvetica-Bold").text("ALICI / MUSTERI BILGILERI", 42, 108);
    doc.font("Helvetica").fontSize(9);
    const buyerName = asciiSafe(invoice.company_title || invoice.customer_name || "Musteri");
    const buyerTax = asciiSafe(invoice.tax_number || "11111111111");
    const buyerAddr = asciiSafe([invoice.address, invoice.customer_district, invoice.customer_city].filter(Boolean).join(" / "));
    doc.text(`Unvan / Ad Soyad: ${buyerName}`, 42, 122, { width: 260 });
    doc.text(`VKN / TCKN: ${buyerTax}`, 42, 136, { width: 260 });
    if (buyerAddr) doc.text(`Adres: ${buyerAddr}`, 42, 150, { width: 260 });

    doc.font("Helvetica-Bold").text("FATURA DETAYLARI", 330, 108);
    doc.font("Helvetica");
    doc.text(`Tarih: ${invDate}`, 330, 122, { width: 220 });
    doc.text(`ETTN: ${ettn || "-"}`, 330, 136, { width: 220 });
    if (orderNumber) doc.text(`Siparis No: ${asciiSafe(orderNumber)}`, 330, 150, { width: 220 });
    if (sellerAddress) doc.fontSize(8).fillColor("#475569").text(`Satici Adres: ${sellerAddress}`, 42, 174, { width: 511 });

    // Line items table
    let y = 200;
    doc.rect(42, y, 511, 22).fill("#e2e8f0");
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.5);
    doc.text("Mal / Hizmet", 48, y + 7, { width: 245 });
    doc.text("Miktar", 295, y + 7, { width: 45, align: "right" });
    doc.text("Birim Fiyat", 345, y + 7, { width: 70, align: "right" });
    doc.text("KDV", 420, y + 7, { width: 42, align: "right" });
    doc.text("Tutar", 465, y + 7, { width: 82, align: "right" });
    y += 26;

    doc.font("Helvetica").fontSize(8.5);
    const list = Array.isArray(items) && items.length > 0 ? items : [{ product_name: "Siparis Bedeli", quantity: 1, unit_price: invoice.total_amount, tax_rate: 20, total_price: invoice.grand_total }];
    for (const it of list) {
      if (y > 690) {
        doc.addPage();
        y = 50;
      }
      const pName = asciiSafe(it.product_name || "Urun");
      const qty = Number(it.quantity || 1);
      const uPrice = Number(it.unit_price || 0);
      const taxR = Number(it.tax_rate || 0);
      const lineTotal = Number(it.total_price || qty * uPrice);

      doc.fillColor("#1e293b");
      doc.text(pName, 48, y, { width: 245, height: 22, ellipsis: true });
      doc.text(String(qty), 295, y, { width: 45, align: "right" });
      doc.text(uPrice.toFixed(2), 345, y, { width: 70, align: "right" });
      doc.text(`%${taxR}`, 420, y, { width: 42, align: "right" });
      doc.text(`${lineTotal.toFixed(2)} ${currency}`, 465, y, { width: 82, align: "right" });
      y += 20;
      doc.moveTo(42, y - 3).lineTo(553, y - 3).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
    }

    // Totals box
    y = Math.min(Math.max(y + 14, 340), 710);
    const subTotal = Number(invoice.total_amount || 0);
    const taxTotal = Number(invoice.tax_amount || 0);
    const grandTotal = Number(invoice.grand_total || 0);

    doc.rect(340, y, 213, 66).fill("#f8fafc").stroke("#cbd5e1");
    doc.fillColor("#334155").font("Helvetica").fontSize(9);
    doc.text("Mal Hizmet Toplami:", 350, y + 10, { width: 105 });
    doc.text(`${subTotal.toFixed(2)} ${currency}`, 455, y + 10, { width: 90, align: "right" });
    doc.text("Hesaplanan KDV:", 350, y + 26, { width: 105 });
    doc.text(`${taxTotal.toFixed(2)} ${currency}`, 455, y + 26, { width: 90, align: "right" });
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(10);
    doc.text("Odenecek Tutar:", 350, y + 44, { width: 105 });
    doc.text(`${grandTotal.toFixed(2)} ${currency}`, 455, y + 44, { width: 90, align: "right" });

    // Footer
    doc.fillColor("#64748b").font("Helvetica").fontSize(7.5).text(
      `Bu belge ${docNo} belge numarasi ve ${ettn || "-"} ETTN kodu ile GIB elektronik fatura kayitlarina istinaden olusturulmustur.`,
      42,
      780,
      { width: 511, align: "center" }
    );

    doc.end();
  });
}

/**
 * Resolves (and caches) official MySoft PDF (with pdfkit fallback) and optional HTML for a sales invoice.
 */
export async function resolveOrCacheInvoiceAssets(
  storeId: number,
  invoiceId: number,
  options?: { needHtml?: boolean; orderNumber?: string }
): Promise<{ pdfBuffer: Buffer; htmlContent: string | null; invoice: any; storeRow: any }> {
  await ensureMarketplaceInvoiceSchema();
  const [invRes, storeRes, itemsRes] = await Promise.all([
    pool.query("SELECT * FROM sales_invoices WHERE id = $1 AND store_id = $2", [invoiceId, storeId]),
    pool.query("SELECT * FROM stores WHERE id = $1", [storeId]),
    pool.query("SELECT * FROM sales_invoice_items WHERE sales_invoice_id = $1 ORDER BY id ASC", [invoiceId]),
  ]);

  if (invRes.rows.length === 0) throw new Error("Fatura bulunamadı.");
  if (storeRes.rows.length === 0) throw new Error("Mağaza bulunamadı.");

  const invoice = invRes.rows[0];
  const storeRow = storeRes.rows[0];
  const items = itemsRes.rows;

  let pdfBuffer: Buffer | null = null;
  let htmlContent: string | null = invoice.cached_invoice_html || null;

  if (invoice.cached_invoice_pdf_base64 && typeof invoice.cached_invoice_pdf_base64 === "string") {
    try {
      const decoded = Buffer.from(invoice.cached_invoice_pdf_base64, "base64");
      if (decoded.length > 16 && decoded[0] === 0x25 && decoded[1] === 0x50 && decoded[2] === 0x44 && decoded[3] === 0x46) {
        pdfBuffer = decoded;
      }
    } catch {
      pdfBuffer = null;
    }
  }

  // Try official MySoft PDF / HTML when ETTN exists
  if (invoice.ettn && (!pdfBuffer || (options?.needHtml && !htmlContent))) {
    try {
      const service = await getEInvoiceService(storeId);
      if (!pdfBuffer && typeof (service as any).getInvoicePdf === "function") {
        const fetchedPdf = await (service as any).getInvoicePdf(invoice.ettn, invoice.e_document_type || "E-ARSIV");
        if (fetchedPdf && Buffer.isBuffer(fetchedPdf) && fetchedPdf.length > 16) {
          pdfBuffer = fetchedPdf;
        }
      }
      if (options?.needHtml && !htmlContent && typeof (service as any).getInvoiceHtml === "function") {
        try {
          htmlContent = await (service as any).getInvoiceHtml(
            invoice.ettn,
            invoice.document_number || invoice.invoice_number,
            invoice.e_document_type || "E-ARSIV",
            false
          );
        } catch {
          // non-fatal
        }
      }
    } catch (mysoftErr: any) {
      console.warn(`[MP-INVOICE] MySoft asset fetch fallback for inv #${invoiceId}:`, mysoftErr?.message || mysoftErr);
    }
  }

  // Fallback to pdfkit official-summary PDF if MySoft PDF was unavailable
  if (!pdfBuffer) {
    pdfBuffer = await generateFallbackInvoicePdf(storeRow, invoice, items, options?.orderNumber);
  }

  // Persist cached assets so public signed PDF/HTML links serve fast & reliably for 8+ years
  const pdfBase64 = pdfBuffer.toString("base64");
  if (!invoice.cached_invoice_pdf_base64 || (htmlContent && !invoice.cached_invoice_html)) {
    await pool.query(
      `UPDATE sales_invoices
       SET cached_invoice_pdf_base64 = COALESCE(cached_invoice_pdf_base64, $1),
           cached_invoice_html = COALESCE(cached_invoice_html, $2)
       WHERE id = $3 AND store_id = $4`,
      [pdfBase64, htmlContent, invoiceId, storeId]
    );
  }

  return { pdfBuffer, htmlContent, invoice, storeRow };
}

function resolveStoreChannelSettings(storeRow: any, colName: string): any {
  const col = storeRow?.[colName] && typeof storeRow[colName] === "object" ? storeRow[colName] : {};
  const br = storeRow?.branding?.[colName] && typeof storeRow.branding[colName] === "object" ? storeRow.branding[colName] : {};
  return { ...br, ...col };
}

function getInvoiceTimestampMs(invoice: any): number {
  const d = invoice?.invoice_date ? new Date(invoice.invoice_date) : new Date();
  return isNaN(d.getTime()) ? Date.now() : d.getTime();
}

// --- CHANNEL SENDERS ---

async function pushInvoiceToTrendyol(
  storeRow: any,
  invoice: any,
  order: ResolvedMarketplaceOrder,
  pdfBuffer: Buffer,
  signedPdfUrl: string,
  settings: MarketplaceInvoiceSettings
): Promise<{ mode: string; detail: string }> {
  const ty = resolveStoreChannelSettings(storeRow, "trendyol_settings");
  const merchantId = String(ty.merchantId || "").trim();
  const apiKey = String(ty.apiKey || "").trim();
  const apiSecret = String(ty.apiSecret || "").trim();
  if (!merchantId || !apiKey || !apiSecret) {
    throw new Error("Trendyol API bilgileri (Merchant ID / API Key / API Secret) eksik.");
  }

  const pkgIdNum = Number(order.packageNumber);
  if (!order.packageNumber || isNaN(pkgIdNum)) {
    throw new Error(`Geçerli Trendyol shipmentPackageId bulunamadı (${order.packageNumber || "boş"}).`);
  }

  const docNo = String(invoice.document_number || invoice.invoice_number || "").trim();
  const invDateMs = getInvoiceTimestampMs(invoice);
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const baseHeaders = {
    Authorization: authHeader,
    "User-Agent": `${merchantId} - SelfIntegration`,
    Accept: "application/json",
  };

  const sendViaLink = async () => {
    const payload: any = {
      invoiceLink: signedPdfUrl,
      shipmentPackageId: pkgIdNum,
      invoiceDateTime: invDateMs,
    };
    if (/^[A-Za-z0-9]{3}(20[2-9][0-9])\d{9}$/.test(docNo)) {
      payload.invoiceNumber = docNo;
    }
    try {
      await axios.post(
        `https://apigw.trendyol.com/integration/sellers/${merchantId}/seller-invoice-links`,
        payload,
        { headers: { ...baseHeaders, "Content-Type": "application/json" }, timeout: 20000 }
      );
      return { mode: "link", detail: `Trendyol link iletildi (Paket #${pkgIdNum})` };
    } catch (err: any) {
      if (err?.response?.status === 409) {
        return { mode: "link", detail: `Trendyol paketi için fatura zaten kayıtlı (#${pkgIdNum})` };
      }
      throw new Error(err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || err.message);
    }
  };

  if (settings.trendyol_mode === "link") {
    return sendViaLink();
  }

  // Primary mode: Direct Binary PDF Upload (seller-invoice-file) — zero 8-year link hosting risk
  try {
    const form = new FormData();
    const safeFileName = `${(docNo || invoice.ettn || `fatura-${invoice.id}`).replace(/[^A-Za-z0-9_-]/g, "")}.pdf`;
    form.append("file", new Blob([new Uint8Array(pdfBuffer)], { type: "application/pdf" }), safeFileName);
    form.append("shipmentPackageId", String(pkgIdNum));
    if (/^[A-Za-z0-9]{3}(20[2-9][0-9])\d{9}$/.test(docNo)) {
      form.append("invoiceNumber", docNo);
    }
    form.append("invoiceDateTime", String(invDateMs));

    const resp = await fetch(`https://apigw.trendyol.com/integration/sellers/${merchantId}/seller-invoice-file`, {
      method: "POST",
      headers: baseHeaders,
      body: form,
    });

    if (resp.status === 200 || resp.status === 201 || resp.status === 204) {
      return { mode: "file", detail: `Trendyol PDF dosyası yüklendi (Paket #${pkgIdNum})` };
    }
    if (resp.status === 409) {
      return { mode: "file", detail: `Trendyol paketi için fatura zaten yüklü (#${pkgIdNum})` };
    }
    // If file endpoint is unavailable for this account/region, smoothly fall back to link endpoint
    if (resp.status === 404 || resp.status === 405 || resp.status === 415) {
      return sendViaLink();
    }
    const errBody = await resp.text().catch(() => "");
    throw new Error(`HTTP ${resp.status}: ${errBody.slice(0, 240)}`);
  } catch (err: any) {
    // Fallback to link if multipart upload fails due to transport/endpoint mismatch
    if (String(err?.message || "").includes("HTTP 400") || String(err?.message || "").includes("HTTP 401")) {
      throw err;
    }
    return sendViaLink();
  }
}

async function pushInvoiceToHepsiburada(
  storeRow: any,
  invoice: any,
  order: ResolvedMarketplaceOrder,
  signedPdfUrl: string,
  signedHtmlUrl: string,
  settings: MarketplaceInvoiceSettings
): Promise<{ mode: string; detail: string }> {
  const hb = resolveStoreChannelSettings(storeRow, "hepsiburada_settings");
  if (!hb.merchantId || !hb.apiSecret) {
    throw new Error("Hepsiburada API bilgileri (Merchant ID / API Secret) eksik.");
  }

  const client = new HepsiburadaClient(storeRow.id, hb);
  const pkgNo = order.packageNumber || order.orderNumber;
  if (!pkgNo) {
    throw new Error("Hepsiburada paket numarası bulunamadı.");
  }

  const contentType = settings.hepsiburada_content_type === "html" ? "html" : "pdf";
  const invoiceLink = contentType === "html" ? signedHtmlUrl : signedPdfUrl;
  const arrangementDate = new Date(getInvoiceTimestampMs(invoice)).toISOString().slice(0, 19);

  const putUrl = `${client.omsBaseUrl}/packages/merchantid/${encodeURIComponent(client.config.merchantId)}/packagenumber/${encodeURIComponent(pkgNo)}/invoice`;
  const putPayload = {
    arrangementDate,
    invoiceLink,
    invoices: [
      {
        orderNumber: order.orderNumber || pkgNo,
        invoiceLink,
        arrangementDate,
        contentType,
      },
    ],
  };

  try {
    await client.withAuthRetry(
      async (headers) => {
        const res = await axios.put(putUrl, putPayload, { headers, timeout: 20000 });
        return res.data;
      },
      { channel: "oms" }
    );
    return { mode: contentType, detail: `Hepsiburada ${contentType.toUpperCase()} linki iletildi (Paket #${pkgNo})` };
  } catch (err: any) {
    throw new Error(err?.response?.data?.message || err?.message || "Hepsiburada fatura linki iletilemedi.");
  }
}

async function pushInvoiceToN11(
  storeRow: any,
  invoice: any,
  order: ResolvedMarketplaceOrder,
  signedPdfUrl: string
): Promise<{ mode: string; detail: string }> {
  const n11 = resolveStoreChannelSettings(storeRow, "n11_settings");
  const appKey = String(n11.appKey || n11.apiKey || "").trim();
  const appSecret = String(n11.appSecret || n11.apiSecret || "").trim();
  if (!appKey || !appSecret) {
    throw new Error("N11 API bilgileri (App Key / App Secret) eksik.");
  }

  const orderNo = order.orderNumber;
  if (!orderNo) {
    throw new Error("N11 sipariş numarası bulunamadı.");
  }

  const docNo = String(invoice.document_number || invoice.invoice_number || "").trim();
  const invDateMs = getInvoiceTimestampMs(invoice);

  // Primary: N11 SOAP SaveLinkSellerInvoice (official OrderService/SellerInvoiceService)
  const bodyXml = `
         <url>${signedPdfUrl}</url>
         <orderNumber>${orderNo}</orderNumber>
         <invoiceDateTime>${invDateMs}</invoiceDateTime>
         ${docNo ? `<invoiceNumber>${docNo}</invoiceNumber>` : ""}
  `;
  const soapEnvelope = buildSoapEnvelope("SaveLinkSellerInvoice", { appKey, appSecret }, bodyXml);

  try {
    const res = await executeSoapRequest("OrderService", "SaveLinkSellerInvoice", soapEnvelope);
    const status = String(res?.result?.status || "").toLowerCase();
    if (status === "failure") {
      throw new Error(res?.result?.errorMessage || "N11 SOAP fatura linki reddedildi.");
    }
    return { mode: "link", detail: `N11 PDF linki iletildi (Sipariş #${orderNo})` };
  } catch (soapErr: any) {
    // Fallback: N11 REST Seller Invoice Link endpoint
    try {
      await axios.post(
        "https://api.n11.com/rest/order/v1/invoice/link",
        {
          url: signedPdfUrl,
          orderNumber: orderNo,
          invoiceDateTime: invDateMs,
          invoiceNumber: docNo || undefined,
        },
        { headers: buildRestHeaders(appKey, appSecret), timeout: 20000 }
      );
      return { mode: "link", detail: `N11 REST PDF linki iletildi (Sipariş #${orderNo})` };
    } catch (restErr: any) {
      throw new Error(
        restErr?.response?.data?.message ||
          soapErr?.message ||
          "N11 fatura linki iletilemedi."
      );
    }
  }
}

async function pushInvoiceToPazarama(
  storeRow: any,
  order: ResolvedMarketplaceOrder,
  signedPdfUrl: string
): Promise<{ mode: string; detail: string }> {
  const pz = resolveStoreChannelSettings(storeRow, "pazarama_settings");
  const service = new PazaramaService(pz);
  if (!service.hasCredentials()) {
    throw new Error("Pazarama API bilgileri (Client ID / Client Secret) eksik.");
  }
  if (!order.orderId) {
    throw new Error("Pazarama sipariş ID bulunamadı.");
  }

  const token = await service.getAccessToken();
  try {
    const resp = await axios.post(
      "https://isortagimapi.pazarama.com/order/invoice-link",
      {
        invoiceLink: signedPdfUrl,
        orderid: order.orderId,
        deliveryCompanyId: order.deliveryCompanyId || null,
        trackingNumber: order.trackingNumber || null,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 20000,
      }
    );
    if (resp.data && resp.data.success === false) {
      throw new Error(resp.data.userMessage || resp.data.message || "Pazarama fatura linki reddedildi.");
    }
    return { mode: "link", detail: `Pazarama PDF linki iletildi (Sipariş #${order.orderNumber})` };
  } catch (err: any) {
    throw new Error(
      err?.response?.data?.userMessage ||
        err?.response?.data?.message ||
        err?.message ||
        "Pazarama fatura linki iletilemedi."
    );
  }
}

async function pushInvoiceToAmazon(
  storeRow: any,
  invoice: any,
  order: ResolvedMarketplaceOrder,
  pdfBuffer: Buffer
): Promise<{ mode: string; detail: string }> {
  const amz = resolveStoreChannelSettings(storeRow, "amazon_settings");
  const service = new AmazonService(amz, storeRow.id);
  const accessToken = await service.getAccessToken();
  if (!accessToken || accessToken === "AMAZON_UNAUTHORIZED_MOCK_TOKEN") {
    throw new Error("Amazon SP-API erişim anahtarı alınamadı (OAuth yetkilendirmesini kontrol edin).");
  }

  const endpoint = service.getApiEndpoint();
  const marketplaceId = service.getMarketplaceId();
  const commonHeaders = {
    "x-amz-access-token": accessToken,
    "User-Agent": "LookPrice/1.0 (Language=JavaScript)",
    "Content-Type": "application/json",
  };

  // Step 1: createFeedDocument (application/pdf)
  const docRes = await axios.post(
    `${endpoint}/feeds/2021-06-30/documents`,
    { contentType: "application/pdf" },
    { headers: commonHeaders, timeout: 20000 }
  );
  const feedDocumentId = docRes.data?.feedDocumentId;
  const uploadUrl = docRes.data?.url;
  if (!feedDocumentId || !uploadUrl) {
    throw new Error("Amazon SP-API createFeedDocument yanıtı geçersiz.");
  }

  // Step 2: Upload raw PDF binary to S3 pre-signed URL
  await axios.put(uploadUrl, pdfBuffer, {
    headers: { "Content-Type": "application/pdf" },
    timeout: 30000,
    maxBodyLength: Infinity,
  });

  // Step 3: createFeed (UPLOAD_VAT_INVOICE)
  const docNo = String(invoice.document_number || invoice.invoice_number || `INV-${invoice.id}`).trim();
  const totalAmount = Number(invoice.grand_total || 0).toFixed(2);
  const totalVatAmount = Number(invoice.tax_amount || 0).toFixed(2);

  const feedRes = await axios.post(
    `${endpoint}/feeds/2021-06-30/feeds`,
    {
      feedType: "UPLOAD_VAT_INVOICE",
      marketplaceIds: [marketplaceId],
      inputFeedDocumentId: feedDocumentId,
      feedOptions: {
        DocumentType: "Invoice",
        InvoiceNumber: docNo,
        OrderId: order.orderId,
        TotalAmount: totalAmount,
        TotalVATAmount: totalVatAmount,
      },
    },
    { headers: commonHeaders, timeout: 20000 }
  );

  const feedId = feedRes.data?.feedId || "ok";
  return { mode: "file", detail: `Amazon TR PDF feed gönderildi (Feed #${feedId})` };
}

export interface DispatchInvoiceResult {
  success: boolean;
  skipped?: boolean;
  channel?: MarketplaceInvoiceChannel;
  orderNumber?: string;
  invoiceUrl?: string;
  message: string;
}

/**
 * Main Orchestrator: Uploads a finalized GİB e-Invoice / e-Archive PDF (or signed link)
 * to the originating marketplace (Trendyol / Hepsiburada / N11 / Pazarama / Amazon TR).
 */
export async function dispatchInvoiceToMarketplace(
  storeId: number,
  invoiceId: number,
  options?: { force?: boolean; requestOrigin?: string; triggeredBy?: "auto" | "manual" | "cron" }
): Promise<DispatchInvoiceResult> {
  const storeRes = await pool.query("SELECT * FROM stores WHERE id = $1", [storeId]);
  const storeRow = storeRes.rows[0];
  if (!storeRow) {
    return { success: false, message: "Mağaza bulunamadı." };
  }
  if (!isShopLpMarketplaceEligible(storeRow)) {
    return { success: false, skipped: true, message: "Pazaryeri fatura aktarımı sadece shopLP mağazalarında desteklenir." };
  }

  const settings = normalizeMarketplaceInvoiceSettings(storeRow.marketplace_invoice_settings);

  const invRes = await pool.query("SELECT * FROM sales_invoices WHERE id = $1 AND store_id = $2", [invoiceId, storeId]);
  const invoice = invRes.rows[0];
  if (!invoice) {
    return { success: false, message: "Satış faturası bulunamadı." };
  }

  if (isInvoiceCancelledOrRejected(invoice)) {
    return { success: false, skipped: true, message: "İptal edilmiş veya reddedilmiş fatura pazaryerine yüklenmez." };
  }

  if (!invoice.ettn || !String(invoice.ettn).trim()) {
    return { success: false, skipped: true, message: "Faturanın GİB ETTN kodu henüz oluşmamış. Önce faturayı GİB'e gönderin." };
  }

  if (!options?.force && !isGibStatusApproved(invoice.integration_status)) {
    return { success: false, skipped: true, message: "Fatura henüz GİB tarafından onaylanmamış (Tamamlandı statüsü bekleniyor)." };
  }

  const order = await resolveMarketplaceOrderForInvoice(storeId, invoiceId, invoice.sale_id);
  if (!order) {
    return { success: false, skipped: true, message: "Bu fatura herhangi bir pazaryeri siparişiyle eşleşmiyor." };
  }

  if (!options?.force && (invoice.marketplace_invoice_status === "sent" || order.invoiceSent)) {
    return {
      success: true,
      skipped: true,
      channel: order.channel,
      orderNumber: order.orderNumber,
      invoiceUrl: invoice.marketplace_invoice_url || undefined,
      message: "Fatura bu pazaryeri siparişine daha önce başarıyla yüklenmiş.",
    };
  }

  if (options?.triggeredBy !== "manual" && !settings.channels[order.channel]) {
    return {
      success: false,
      skipped: true,
      channel: order.channel,
      orderNumber: order.orderNumber,
      message: `${order.channel.toUpperCase()} kanalı için otomatik fatura yükleme kapalı.`,
    };
  }

  const signedPdfUrl = buildSignedPublicInvoiceUrl(storeId, invoiceId, invoice.ettn, "pdf", settings, options?.requestOrigin);
  const signedHtmlUrl = buildSignedPublicInvoiceUrl(storeId, invoiceId, invoice.ettn, "html", settings, options?.requestOrigin);
  const effectivePublicUrl =
    order.channel === "hepsiburada" && settings.hepsiburada_content_type === "html"
      ? signedHtmlUrl
      : signedPdfUrl;

  try {
    const needHtml = order.channel === "hepsiburada" && settings.hepsiburada_content_type === "html";
    const { pdfBuffer } = await resolveOrCacheInvoiceAssets(storeId, invoiceId, {
      needHtml,
      orderNumber: order.orderNumber,
    });

    let sendRes: { mode: string; detail: string };
    switch (order.channel) {
      case "trendyol":
        sendRes = await pushInvoiceToTrendyol(storeRow, invoice, order, pdfBuffer, signedPdfUrl, settings);
        break;
      case "hepsiburada":
        sendRes = await pushInvoiceToHepsiburada(storeRow, invoice, order, signedPdfUrl, signedHtmlUrl, settings);
        break;
      case "n11":
        sendRes = await pushInvoiceToN11(storeRow, invoice, order, signedPdfUrl);
        break;
      case "pazarama":
        sendRes = await pushInvoiceToPazarama(storeRow, order, signedPdfUrl);
        break;
      case "amazon":
        sendRes = await pushInvoiceToAmazon(storeRow, invoice, order, pdfBuffer);
        break;
      default:
        throw new Error(`Desteklenmeyen pazaryeri kanalı: ${order.channel}`);
    }

    await pool.query(
      `UPDATE sales_invoices
       SET marketplace_invoice_channel = $1,
           marketplace_invoice_status = 'sent',
           marketplace_invoice_sent_at = NOW(),
           marketplace_invoice_error = NULL,
           marketplace_invoice_attempts = COALESCE(marketplace_invoice_attempts, 0) + 1,
           marketplace_invoice_url = $2
       WHERE id = $3 AND store_id = $4`,
      [order.channel, effectivePublicUrl, invoiceId, storeId]
    );

    await pool.query(
      `UPDATE ${order.tableName}
       SET invoice_sent = TRUE, invoice_sent_at = NOW(), invoice_error = NULL
       WHERE id = $1 AND store_id = $2`,
      [order.orderRowId, storeId]
    );

    await logAudit(
      storeId,
      null,
      "MARKETPLACE_INVOICE_SENT",
      "SALES_INVOICE",
      invoiceId,
      `${order.channel.toUpperCase()} (${order.orderNumber}): ${sendRes.detail}`
    ).catch(() => {});

    return {
      success: true,
      channel: order.channel,
      orderNumber: order.orderNumber,
      invoiceUrl: effectivePublicUrl,
      message: sendRes.detail,
    };
  } catch (err: any) {
    const errMsg = String(err?.message || "Bilinmeyen pazaryeri fatura yükleme hatası").slice(0, 500);
    await pool.query(
      `UPDATE sales_invoices
       SET marketplace_invoice_channel = $1,
           marketplace_invoice_status = 'failed',
           marketplace_invoice_error = $2,
           marketplace_invoice_attempts = COALESCE(marketplace_invoice_attempts, 0) + 1,
           marketplace_invoice_url = $3
       WHERE id = $4 AND store_id = $5`,
      [order.channel, errMsg, effectivePublicUrl, invoiceId, storeId]
    ).catch(() => {});

    await pool.query(
      `UPDATE ${order.tableName}
       SET invoice_error = $1
       WHERE id = $2 AND store_id = $3`,
      [errMsg, order.orderRowId, storeId]
    ).catch(() => {});

    return {
      success: false,
      channel: order.channel,
      orderNumber: order.orderNumber,
      invoiceUrl: effectivePublicUrl,
      message: errMsg,
    };
  }
}

/**
 * Safe fire-and-forget hook invoked right after GİB status transitions to Approved/Completed.
 * Never throws so GİB e-Invoice critical flow is 100% isolated from marketplace outages.
 */
export async function triggerAutoMarketplaceInvoiceDispatchIfApproved(
  storeId: number,
  invoiceId: number,
  integrationStatus?: string | null,
  requestOrigin?: string
): Promise<void> {
  try {
    if (!isGibStatusApproved(integrationStatus)) return;
    await ensureMarketplaceInvoiceSchema();
    const storeRes = await pool.query("SELECT id, store_type, branding, marketplace_invoice_settings FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0];
    if (!storeRow || !isShopLpMarketplaceEligible(storeRow)) return;

    const settings = normalizeMarketplaceInvoiceSettings(storeRow.marketplace_invoice_settings);
    if (!settings.auto_upload_on_gib_approval) return;

    const result = await dispatchInvoiceToMarketplace(storeId, invoiceId, {
      force: false,
      requestOrigin,
      triggeredBy: "auto",
    });
    if (result.success && !result.skipped) {
      console.log(`[MP-INVOICE-AUTO] Store ${storeId} Inv #${invoiceId} -> ${result.message}`);
    } else if (!result.success && !result.skipped) {
      console.warn(`[MP-INVOICE-AUTO] Store ${storeId} Inv #${invoiceId} failed: ${result.message}`);
    }
  } catch (err: any) {
    console.warn(`[MP-INVOICE-AUTO] Safe-caught error for inv #${invoiceId}:`, err?.message || err);
  }
}

/**
 * Background Cron Sweep (called by gibSyncCron):
 * Automatically picks up approved GİB marketplace invoices for shopLP stores that have
 * auto_upload_on_gib_approval enabled, retrying transient failures up to 5 times.
 */
export async function runPendingMarketplaceInvoiceDispatches(): Promise<{ processed: number; sent: number; failed: number }> {
  let processed = 0;
  let sent = 0;
  let failed = 0;
  try {
    await ensureMarketplaceInvoiceSchema();
    const enabledStores = await pool.query(
      `SELECT id, store_type, branding, marketplace_invoice_settings
       FROM stores
       WHERE marketplace_invoice_settings IS NOT NULL
         AND (marketplace_invoice_settings->>'auto_upload_on_gib_approval')::boolean = true
         AND COALESCE(branding->>'is_demo', 'false') != 'true'`
    );

    for (const st of enabledStores.rows) {
      if (!isShopLpMarketplaceEligible(st)) continue;

      const pendingRes = await pool.query(
        `SELECT si.id
         FROM sales_invoices si
         WHERE si.store_id = $1
           AND si.ettn IS NOT NULL AND TRIM(si.ettn) != ''
           AND UPPER(COALESCE(si.integration_status, '')) IN ('APPROVED', 'ONAYLANDI', 'TAMAMLANDI', 'COMPLETED', 'BAŞARILI', 'BASARILI', 'SUCCESS', '1300')
           AND COALESCE(si.status, '') NOT IN ('cancelled', 'iptal', 'iptal edildi')
           AND COALESCE(si.marketplace_invoice_status, '') != 'sent'
           AND COALESCE(si.marketplace_invoice_attempts, 0) < 5
           AND si.created_at >= NOW() - INTERVAL '14 days'
           AND (
             EXISTS (SELECT 1 FROM trendyol_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
             OR EXISTS (SELECT 1 FROM hepsiburada_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
             OR EXISTS (SELECT 1 FROM n11_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
             OR EXISTS (SELECT 1 FROM pazarama_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
             OR EXISTS (SELECT 1 FROM amazon_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
           )
         ORDER BY si.id DESC
         LIMIT 20`,
        [st.id]
      );

      for (const row of pendingRes.rows) {
        processed++;
        const res = await dispatchInvoiceToMarketplace(st.id, Number(row.id), {
          force: false,
          triggeredBy: "cron",
        });
        if (res.success && !res.skipped) sent++;
        else if (!res.success && !res.skipped) failed++;
      }
    }
  } catch (err: any) {
    console.warn("[MP-INVOICE-CRON] Sweep notice:", err?.message || err);
  }
  return { processed, sent, failed };
}
