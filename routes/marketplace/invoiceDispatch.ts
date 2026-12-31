import express from "express";
import { pool } from "../../models/db";
import { authenticate } from "../../middleware/auth";
import { resolveIntegrationStoreId } from "./shared";
import {
  buildSignedPublicInvoiceUrl,
  dispatchInvoiceToMarketplace,
  ensureMarketplaceInvoiceSchema,
  isShopLpMarketplaceEligible,
  MarketplaceInvoiceChannel,
  normalizeMarketplaceInvoiceSettings,
} from "../../src/services/backend/marketplaceInvoiceDispatchService";

const router = express.Router();

const ALLOWED_CHANNELS: MarketplaceInvoiceChannel[] = ["trendyol", "hepsiburada", "n11", "pazarama", "amazon"];

function extractRequestOrigin(req: express.Request): string | undefined {
  const host = String(req.get("x-forwarded-host") || req.get("host") || "").trim();
  if (!host) return undefined;
  const proto = String(req.get("x-forwarded-proto") || req.protocol || "https")
    .split(",")[0]
    .trim();
  if (proto !== "http" && proto !== "https") return undefined;
  return `${proto}://${host}`;
}

function validateOptionalPublicBaseUrl(raw: unknown): { ok: boolean; value: string; error?: string } {
  if (raw === undefined || raw === null) return { ok: true, value: "" };
  const trimmed = String(raw).trim().replace(/\/+$/, "");
  if (!trimmed) return { ok: true, value: "" };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, value: "", error: "Geçerli bir HTTPS alan adı giriniz (ör. https://magazaniz.com)." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, value: "", error: "Pazaryeri fatura bağlantısı için yalnızca HTTPS adresi kullanılabilir." };
  }

  const host = parsed.hostname.toLowerCase();
  const isPrivateOrLoopback =
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);

  if (isPrivateOrLoopback) {
    return { ok: false, value: "", error: "Yerel veya özel ağ adresleri pazaryeri fatura bağlantısı olarak kullanılamaz." };
  }

  return { ok: true, value: `${parsed.protocol}//${parsed.host}` };
}

async function assertShopLpStore(req: any, res: express.Response): Promise<{ storeId: number; storeRow: any } | null> {
  await ensureMarketplaceInvoiceSchema();
  const storeId = await resolveIntegrationStoreId(req);
  if (!storeId) {
    res.status(400).json({ error: "Mağaza kimliği bulunamadı." });
    return null;
  }

  const storeRes = await pool.query(
    "SELECT id, name, store_type, branding, marketplace_invoice_settings FROM stores WHERE id = $1",
    [storeId]
  );
  if (storeRes.rows.length === 0) {
    res.status(404).json({ error: "Mağaza bulunamadı." });
    return null;
  }

  const storeRow = storeRes.rows[0];
  if (!isShopLpMarketplaceEligible(storeRow)) {
    res.status(403).json({
      error: "Pazaryeri otomatik fatura yükleme özelliği yalnızca perakende (shopLP) mağazalarında kullanılabilir.",
    });
    return null;
  }

  return { storeId, storeRow };
}

// 1. Get Marketplace Auto-Invoice Settings + Pending/Sent/Failed Summary
router.get("/marketplace-invoices/settings", authenticate, async (req: any, res) => {
  try {
    const ctx = await assertShopLpStore(req, res);
    if (!ctx) return;

    const settings = normalizeMarketplaceInvoiceSettings(ctx.storeRow.marketplace_invoice_settings);

    const statsRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE COALESCE(si.marketplace_invoice_status, '') = 'sent')::int AS sent_count,
         COUNT(*) FILTER (WHERE COALESCE(si.marketplace_invoice_status, '') = 'failed')::int AS failed_count,
         COUNT(*) FILTER (
           WHERE si.ettn IS NOT NULL AND TRIM(si.ettn) != ''
             AND UPPER(COALESCE(si.integration_status, '')) IN ('APPROVED', 'ONAYLANDI', 'TAMAMLANDI', 'COMPLETED', 'BAŞARILI', 'BASARILI', 'SUCCESS', '1300')
             AND COALESCE(si.status, '') NOT IN ('cancelled', 'iptal', 'iptal edildi')
             AND COALESCE(si.marketplace_invoice_status, '') != 'sent'
             AND (
               EXISTS (SELECT 1 FROM trendyol_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
               OR EXISTS (SELECT 1 FROM hepsiburada_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
               OR EXISTS (SELECT 1 FROM n11_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
               OR EXISTS (SELECT 1 FROM pazarama_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
               OR EXISTS (SELECT 1 FROM amazon_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
             )
         )::int AS pending_count
       FROM sales_invoices si
       WHERE si.store_id = $1`,
      [ctx.storeId]
    );

    const row = statsRes.rows[0] || {};
    return res.json({
      settings,
      stats: {
        sentCount: Number(row.sent_count || 0),
        failedCount: Number(row.failed_count || 0),
        pendingCount: Number(row.pending_count || 0),
      },
    });
  } catch (error: any) {
    console.error("[MP-INVOICE-SETTINGS-GET] Error:", error?.message || error);
    return res.status(500).json({ error: error.message || "Ayarlar alınamadı." });
  }
});

// 2. Save Marketplace Auto-Invoice Settings (Defensive Merge)
router.post("/marketplace-invoices/settings", authenticate, async (req: any, res) => {
  try {
    const ctx = await assertShopLpStore(req, res);
    if (!ctx) return;

    const current = normalizeMarketplaceInvoiceSettings(ctx.storeRow.marketplace_invoice_settings);
    const body = req.body && typeof req.body === "object" ? req.body : {};

    let validatedPublicUrl = current.public_base_url || "";
    if (body.public_base_url !== undefined) {
      const check = validateOptionalPublicBaseUrl(body.public_base_url);
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }
      validatedPublicUrl = check.value;
    }

    const incomingChannels = body.channels && typeof body.channels === "object" ? body.channels : {};
    const mergedChannels = { ...current.channels };
    for (const ch of ALLOWED_CHANNELS) {
      if (incomingChannels[ch] !== undefined) {
        mergedChannels[ch] = Boolean(incomingChannels[ch]);
      }
    }

    const merged = normalizeMarketplaceInvoiceSettings({
      auto_upload_on_gib_approval:
        body.auto_upload_on_gib_approval !== undefined
          ? Boolean(body.auto_upload_on_gib_approval)
          : current.auto_upload_on_gib_approval,
      channels: mergedChannels,
      trendyol_mode:
        body.trendyol_mode === "link" || body.trendyol_mode === "file"
          ? body.trendyol_mode
          : current.trendyol_mode,
      hepsiburada_content_type:
        body.hepsiburada_content_type === "html" || body.hepsiburada_content_type === "pdf"
          ? body.hepsiburada_content_type
          : current.hepsiburada_content_type,
      public_base_url: validatedPublicUrl,
    });

    await pool.query(
      "UPDATE stores SET marketplace_invoice_settings = $1 WHERE id = $2",
      [JSON.stringify(merged), ctx.storeId]
    );

    return res.json({ success: true, settings: merged });
  } catch (error: any) {
    console.error("[MP-INVOICE-SETTINGS-SAVE] Error:", error?.message || error);
    return res.status(500).json({ error: error.message || "Ayarlar kaydedilemedi." });
  }
});

// 3. Manual Single Invoice Dispatch / Retry
router.post("/marketplace-invoices/dispatch/:invoiceId", authenticate, async (req: any, res) => {
  try {
    const ctx = await assertShopLpStore(req, res);
    if (!ctx) return;

    const invoiceId = Number(req.params.invoiceId);
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({ error: "Geçersiz fatura numarası." });
    }

    const result = await dispatchInvoiceToMarketplace(ctx.storeId, invoiceId, {
      force: Boolean(req.body?.force),
      requestOrigin: extractRequestOrigin(req),
      triggeredBy: "manual",
    });

    if (!result.success) {
      return res.status(422).json(result);
    }
    return res.json(result);
  } catch (error: any) {
    console.error("[MP-INVOICE-DISPATCH] Error:", error?.message || error);
    return res.status(500).json({ error: error.message || "Pazaryeri fatura gönderimi başarısız." });
  }
});

// 4. Manual Batch Dispatch for Approved Pending/Failed Marketplace Invoices
router.post("/marketplace-invoices/dispatch-batch", authenticate, async (req: any, res) => {
  try {
    const ctx = await assertShopLpStore(req, res);
    if (!ctx) return;

    const requestedLimit = Number(req.body?.limit || 20);
    const limit = Math.min(Math.max(Number.isFinite(requestedLimit) ? Math.floor(requestedLimit) : 20, 1), 25);
    const requestOrigin = extractRequestOrigin(req);

    const pendingRes = await pool.query(
      `SELECT si.id
       FROM sales_invoices si
       WHERE si.store_id = $1
         AND si.ettn IS NOT NULL AND TRIM(si.ettn) != ''
         AND UPPER(COALESCE(si.integration_status, '')) IN ('APPROVED', 'ONAYLANDI', 'TAMAMLANDI', 'COMPLETED', 'BAŞARILI', 'BASARILI', 'SUCCESS', '1300')
         AND COALESCE(si.status, '') NOT IN ('cancelled', 'iptal', 'iptal edildi')
         AND COALESCE(si.marketplace_invoice_status, '') != 'sent'
         AND (
           EXISTS (SELECT 1 FROM trendyol_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
           OR EXISTS (SELECT 1 FROM hepsiburada_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
           OR EXISTS (SELECT 1 FROM n11_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
           OR EXISTS (SELECT 1 FROM pazarama_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
           OR EXISTS (SELECT 1 FROM amazon_orders o WHERE o.store_id = si.store_id AND (o.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND o.sale_id = si.sale_id)) AND COALESCE(o.invoice_sent, FALSE) = FALSE)
         )
       ORDER BY si.id DESC
       LIMIT $2`,
      [ctx.storeId, limit]
    );

    let sent = 0;
    let failed = 0;
    let skipped = 0;
    const results: any[] = [];

    for (const row of pendingRes.rows) {
      const invId = Number(row.id);
      const r = await dispatchInvoiceToMarketplace(ctx.storeId, invId, {
        force: false,
        requestOrigin,
        triggeredBy: "manual",
      });
      if (r.skipped) skipped++;
      else if (r.success) sent++;
      else failed++;
      results.push({ invoiceId: invId, ...r });
    }

    return res.json({
      success: true,
      processed: pendingRes.rows.length,
      sent,
      failed,
      skipped,
      results,
    });
  } catch (error: any) {
    console.error("[MP-INVOICE-BATCH] Error:", error?.message || error);
    return res.status(500).json({ error: error.message || "Toplu gönderim sırasında hata oluştu." });
  }
});

// 5. Generate Permanent Signed Public PDF/HTML URL for an Invoice (ShopLP Only)
router.get("/marketplace-invoices/signed-url/:invoiceId", authenticate, async (req: any, res) => {
  try {
    const ctx = await assertShopLpStore(req, res);
    if (!ctx) return;

    const invoiceId = Number(req.params.invoiceId);
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({ error: "Geçersiz fatura numarası." });
    }

    const invRes = await pool.query(
      "SELECT id, store_id, ettn FROM sales_invoices WHERE id = $1 AND store_id = $2",
      [invoiceId, ctx.storeId]
    );
    if (invRes.rows.length === 0) {
      return res.status(404).json({ error: "Fatura bulunamadı." });
    }
    const inv = invRes.rows[0];
    if (!inv.ettn || !String(inv.ettn).trim()) {
      return res.status(422).json({ error: "Bu faturanın henüz GİB ETTN bilgisi yok." });
    }

    const settings = normalizeMarketplaceInvoiceSettings(ctx.storeRow.marketplace_invoice_settings);
    const origin = extractRequestOrigin(req);
    const pdfUrl = buildSignedPublicInvoiceUrl(ctx.storeId, invoiceId, String(inv.ettn), "pdf", settings, origin);
    const htmlUrl = buildSignedPublicInvoiceUrl(ctx.storeId, invoiceId, String(inv.ettn), "html", settings, origin);

    return res.json({ pdfUrl, htmlUrl });
  } catch (error: any) {
    console.error("[MP-INVOICE-SIGNED-URL] Error:", error?.message || error);
    return res.status(500).json({ error: error.message || "İmzalı bağlantı oluşturulamadı." });
  }
});

export default router;
