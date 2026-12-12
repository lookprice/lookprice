import express from "express";
import axios from "axios";
import { pool } from "../../models/db";
import { authenticate, getAuthorizedStoreId } from "../../middleware/auth";
import { IntegrationService } from "../../src/services/IntegrationService";
import {
  processMarketplaceOrderLines,
  syncTrendyolOrders,
  testTrendyolConnection,
  computeSellableStock,
} from "../../src/services/marketplaceSync";
import { syncMarketplaceOrderTreasury } from "../store/treasurySync";
import {
  checkIsDemoStore,
  parseMarketplaceOrderDate,
  resolveCategoryAttributeValue,
  extractProductMarketplaceImages,
  resolveProductScopedCategoryAttrs,
} from "./shared";

const router = express.Router();

router.post("/trendyol/unpublish", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const productId = req.body.productId;
  try {
    const storeRes = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.trendyol_settings || storeRes.rows[0]?.branding?.trendyol_settings;
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];

    if (p && settings?.merchantId && settings?.apiKey && settings?.apiSecret) {
      const cleanBarcode = String(p.barcode || p.sku || "").trim();
      if (cleanBarcode) {
        try {
          await axios.post(
            `https://apigw.trendyol.com/integration/inventory/sellers/${settings.merchantId.trim()}/products/price-and-inventory`,
            { items: [{ barcode: cleanBarcode, quantity: 0, salePrice: Math.max(1, Number(p.price || 1)), listPrice: Math.max(1, Number(p.price || 1)) }] },
            {
              auth: { username: settings.apiKey.trim(), password: settings.apiSecret.trim() },
              headers: {
                "User-Agent": `${settings.merchantId.trim()} - SelfIntegration`,
                "Accept": "application/json",
                "Content-Type": "application/json",
                "storeFrontCode": (settings.storeFrontCode && String(settings.storeFrontCode).trim() !== "1" ? String(settings.storeFrontCode).trim() : "TR").toUpperCase()
              },
              timeout: 8000
            }
          );
        } catch (apiErr: any) {
          console.warn("[Trendyol Unpublish Warning]:", apiErr?.message);
        }
      }
    }

    let mpData: any = p?.marketplace_data;
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; } }
    mpData = mpData || {};
    if (mpData.trendyol) {
      mpData.trendyol.status = "INACTIVE";
      mpData.trendyol.onSale = false;
      mpData.trendyol.manuallyUnpublished = true;
      mpData.trendyol.lastSync = new Date().toISOString();
    }

    await pool.query(
      "UPDATE products SET is_trendyol_active = false, marketplace_data = $1 WHERE id = $2 AND store_id = $3",
      [JSON.stringify(mpData), productId, storeId]
    );
    res.json({ success: true, message: "Ürün Trendyol'da yayından kaldırıldı (stok sıfırlandı)." });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// --- Trendyol Integration ---

// 1. Save Trendyol Settings
router.post("/trendyol/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const { apiKey, apiSecret, merchantId, categoryMappings, categoryMappingLabels, categoryAttributes, categoryMarkups, defaultCommissionRate, defaultFixedFee } = req.body;

  try {
    const storeRes = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let prev = storeRes.rows[0]?.trendyol_settings || {};
    if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch { prev = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const prevMerged = { ...(br.trendyol_settings || {}), ...prev };

    const finalApiKey = apiKey !== undefined ? String(apiKey).trim() : String(prevMerged.apiKey || "").trim();
    const finalApiSecret = apiSecret !== undefined ? String(apiSecret).trim() : String(prevMerged.apiSecret || "").trim();
    const finalMerchantId = merchantId !== undefined ? String(merchantId).trim() : String(prevMerged.merchantId || "").trim();

    const settings = {
      ...prevMerged,
      connected: !!(finalApiKey && finalApiSecret && finalMerchantId),
      apiKey: finalApiKey,
      apiSecret: finalApiSecret,
      merchantId: finalMerchantId,
      defaultCommissionRate: defaultCommissionRate !== undefined ? Number(defaultCommissionRate) : (prevMerged.defaultCommissionRate ?? 18),
      defaultFixedFee: defaultFixedFee !== undefined ? Number(defaultFixedFee) : (prevMerged.defaultFixedFee ?? 20),
      categoryMappings: categoryMappings !== undefined ? categoryMappings : (prevMerged.categoryMappings || {}),
      categoryMappingLabels: categoryMappingLabels !== undefined ? categoryMappingLabels : (prevMerged.categoryMappingLabels || {}),
      categoryAttributes: categoryAttributes !== undefined ? categoryAttributes : (prevMerged.categoryAttributes || {}),
      categoryMarkups: categoryMarkups !== undefined ? categoryMarkups : (prevMerged.categoryMarkups || {}),
      last_sync: prevMerged.last_sync || null
    };

    const newMappings = settings.categoryMappings || {};
    const oldMappings = prevMerged.categoryMappings || {};
    const changedCategoryKeys = Object.keys(newMappings).filter(
      k => String(newMappings[k] || "").trim() !== String(oldMappings[k] || "").trim()
    );

    br.trendyol_settings = settings;
    await pool.query("UPDATE stores SET trendyol_settings = $1, branding = $2 WHERE id = $3", [settings, br, storeId]);
    import("../../src/services/cronJobs").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});

    // Auto-Reupload on Category Mapping Change (background trigger)
    if (changedCategoryKeys.length > 0 && settings.connected) {
      setTimeout(async () => {
        try {
          const prodsToRepublish = await pool.query(
            `SELECT id FROM products 
             WHERE store_id = $1 
               AND price > 0 
               AND stock_quantity > 0 
               AND (
                 category = ANY($2::text[]) 
                 OR sub_category = ANY($2::text[]) 
                 OR (category || ' > ' || sub_category) = ANY($2::text[])
               )`,
            [storeId, changedCategoryKeys]
          );
          if (prodsToRepublish.rows.length > 0) {
            console.log(`[Trendyol Auto-Reupload] Found ${prodsToRepublish.rows.length} products in remapped categories: ${changedCategoryKeys.join(", ")}. Auto-republishing to Trendyol V2...`);
            for (const row of prodsToRepublish.rows) {
              await publishTrendyolProductV2Core(row.id, storeId, pool).catch((e: any) => {
                console.warn(`[Trendyol Auto-Reupload Warning] Product #${row.id} republish error:`, e.message);
              });
            }
          }
        } catch (autoErr: any) {
          console.warn("[Trendyol Auto-Reupload Error]:", autoErr?.message || autoErr);
        }
      }, 300);
    }

    res.json({ success: true, settings, changedCategoriesCount: changedCategoryKeys.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// In-memory cache for Trendyol category attributes
const trendyolCategoryAttributesCache = new Map<number, { timestamp: number; attributes: any[] }>();

export async function getTrendyolCategoryAttributesCached(catId: number): Promise<any[]> {
  const cached = trendyolCategoryAttributesCache.get(catId);
  if (cached && (Date.now() - cached.timestamp < 1000 * 60 * 60)) { // 1 hour TTL
    return cached.attributes;
  }
  try {
    const res = await axios.get(`https://apigw.trendyol.com/integration/product/product-categories/${catId}/attributes`, {
      headers: { "User-Agent": "LookPrice - SelfIntegration", "Accept": "application/json" },
      timeout: 8000
    });
    const attrs = res.data?.categoryAttributes || [];
    trendyolCategoryAttributesCache.set(catId, { timestamp: Date.now(), attributes: attrs });
    return attrs;
  } catch (err: any) {
    console.warn(`[Trendyol API] Failed to fetch attributes for category ${catId}:`, err.message);
    return cached ? cached.attributes : [];
  }
}

export const TRENDYOL_LEGACY_CATEGORY_MAP: Record<number, number> = {
  80103: 4702, // Saklama Ürünleri / Hurç -> live 4702
  80104: 5187, // Organizerler / Dolap İçi Düzenleyici -> live 5187
  108656: 1876, // USB Flash Bellek -> live 1876
  103668: 2683, // Dahili SSD -> live 2683
  103669: 1875, // Taşınabilir SSD -> live 1875
  103670: 1874, // Sabit Disk HDD -> live 1874
  103108: 1873, // Hafıza Kartı -> live 1873
  103109: 1872, // Kart Okuyucu -> live 1872
  103671: 5506, // Harddisk Kutusu -> live 5506
  103672: 2674, // RAM Bellek -> live 2674
  103673: 2673, // Anakart -> live 2673
  103674: 2676, // CPU İşlemci -> live 2676
  103675: 2675, // Ekran Kartı -> live 2675
  103676: 2680, // Bilgisayar Kasası -> live 2680
  103677: 2681, // Kasa Soğutucu -> live 2681
  103100: 1588, // Dizüstü Bilgisayar -> live 1588
  103101: 1587, // Masaüstü Bilgisayar -> live 1587
  103102: 1592, // Tablet Bilgisayar -> live 1592
  103665: 5388, // Notebook Çantası -> live 5388
  103680: 1589, // Monitör -> live 1589
  103681: 1590, // Mouse -> live 1590
  103682: 1586, // Klavye -> live 1586
  103683: 2886, // Mousepad -> live 2886
  103684: 5476, // USB Hub Çoklayıcı -> live 5476
  103685: 1585, // Kablo & Adaptör -> live 1585
  103686: 4743, // Router & Ağ Ekipmanı -> live 4743
  103667: 4957, // Notebook Adaptörü -> live 4957
  103666: 1591, // Notebook Soğutucu -> live 1591
};

// Trendyol Category Attributes Endpoint
router.get("/trendyol/categories/:categoryId/attributes", authenticate, async (req: any, res) => {
  try {
    const rawCatId = Number(req.params.categoryId);
    const catId = TRENDYOL_LEGACY_CATEGORY_MAP[rawCatId] || rawCatId;
    const catAttrs = await getTrendyolCategoryAttributesCached(catId);
    if (Array.isArray(catAttrs) && catAttrs.length > 0) {
      const formatted = catAttrs.map((a: any) => ({
        id: String(a.attribute.id),
        name: a.attribute.name,
        mandatory: !!a.required,
        allowCustom: !!a.allowCustom,
        type: a.attributeValues?.length ? 'select' : 'text',
        values: a.attributeValues?.map((v: any) => ({ id: v.id, name: v.name })) || []
      }));
      return res.json({ success: true, attributes: formatted });
    }
    const { getAttributesForCategory } = await import("../../src/data/marketplaceCategoriesData");
    const catName = String(req.query.categoryName || req.params.categoryId);
    const paths = req.query.subCategoryName ? [String(req.query.categoryName || ""), String(req.query.subCategoryName)] : [];
    res.json({ success: true, attributes: getAttributesForCategory(catName, paths, String(catId)) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get Trendyol Settings
router.get("/trendyol/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const result = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = result.rows[0];
    let ty = row?.trendyol_settings || {};
    if (typeof ty === 'string') { try { ty = JSON.parse(ty); } catch(e) { ty = {}; } }
    let br = row?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch(e) { br = {}; } }
    const tyBr = br.trendyol_settings || {};
    res.json({ ...tyBr, ...ty });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

    // Sync Trendyol Orders
router.post("/trendyol/sync", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Trendyol siparişleri senkronize edildi." });
    }

    const storeRes = await pool.query("SELECT trendyol_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.trendyol_settings;

    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return res.status(400).json({ error: "Trendyol API bilgileri eksik" });
    }

    const tyOrders = await syncTrendyolOrders(pool, storeId, settings);

    let syncedCount = 0;
    for (const order of tyOrders) {
      const tyRawStatus = String(order.status || order.shipmentPackageStatus || "New").trim();
      const tyStatusLower = tyRawStatus.toLowerCase();
      const isTyCancelled =
        tyStatusLower.includes("cancel") ||
        tyStatusLower.includes("iptal") ||
        tyStatusLower.includes("return") ||
        tyStatusLower.includes("iade") ||
        tyStatusLower.includes("unsupplied") ||
        tyStatusLower.includes("reject");
      const invoiceNumber = `TY-${order.id}`;
      const tyOrderDate = parseMarketplaceOrderDate(order.orderDate || order.createdDate);
      const totalAmount = parseFloat(order.total) || 0;

      const existing = await pool.query(
        "SELECT id, sale_id, sales_invoice_id, status FROM trendyol_orders WHERE store_id = $1 AND trendyol_order_id = $2",
        [storeId, order.id]
      );
      if (existing.rows.length === 0) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");

          let customerId = null;
          const rawCustName3 = (order.customer || '').trim();
          const nameParts3 = rawCustName3.split(' ');
          const surname3 = nameParts3.length > 1 ? nameParts3.pop()! : '';
          const firstName3 = nameParts3.join(' ') || rawCustName3;

          const custRes = await client.query("SELECT id FROM customers WHERE store_id = $1 AND email = $2", [storeId, order.email]);
          if (custRes.rows.length > 0) {
            customerId = custRes.rows[0].id;
          } else {
            const newCust = await client.query(
              `INSERT INTO customers (store_id, email, password, full_name, name, surname) 
               VALUES ($1, $2, $3, $4, $5, $6) 
               ON CONFLICT (store_id, email) DO UPDATE SET 
                 full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                 name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
                 surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname)
               RETURNING id`,
              [storeId, order.email, 'marketplace_user', rawCustName3, firstName3, surname3]
            );
            customerId = newCust.rows[0]?.id;
          }

          const saleRes = await client.query(
            "INSERT INTO sales (store_id, total_amount, currency, status, customer_name, customer_id, payment_method, notes, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id",
            [storeId, totalAmount, 'TRY', isTyCancelled ? 'cancelled' : 'completed', order.customer, customerId, 'Trendyol Satış', `Trendyol Siparişi: ${order.id}`, tyOrderDate]
          );
          const saleId = saleRes.rows[0].id;

          const grandTotal = totalAmount;
          const subtotal = grandTotal / 1.20;
          const taxAmount = grandTotal - subtotal;

          const invoiceRes = await client.query(
            "INSERT INTO sales_invoices (store_id, sale_id, customer_id, invoice_number, invoice_date, total_amount, tax_amount, grand_total, currency, payment_method, notes, invoice_type, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING id",
            [storeId, saleId, customerId, invoiceNumber, tyOrderDate, subtotal, taxAmount, grandTotal, 'TRY', 'Trendyol Satış', `Trendyol Siparişi: ${order.id}`, 'marketplace', isTyCancelled ? 'cancelled' : 'completed', tyOrderDate]
          );
          const salesInvoiceId = invoiceRes.rows[0].id;

          // Process order lines
          const lines = order.lines || [];
          const mappedLines = lines.map((l: any) => ({
            name: l.productName,
            quantity: l.quantity,
            price: l.price,
            barcode: l.barcode,
            sku: l.merchantSku,
            taxRate: 20
          }));

          if (mappedLines.length > 0 && !isTyCancelled) {
            await processMarketplaceOrderLines(client, storeId, saleId, salesInvoiceId, mappedLines, 'Trendyol', order.id, rawCustName3, invoiceNumber);
          } else {
             await client.query(
              "INSERT INTO sales_invoice_items (sales_invoice_id, product_name, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7)",
              [salesInvoiceId, `Trendyol Sipariş Kalemi (${order.id})`, 1, subtotal, 20, taxAmount, grandTotal]
            );
          }

          await client.query(
            "INSERT INTO trendyol_orders (store_id, trendyol_order_id, sale_id, sales_invoice_id, status, order_data) VALUES ($1, $2, $3, $4, $5, $6)",
            [storeId, order.id, saleId, salesInvoiceId, tyRawStatus, order]
          );

          await client.query("COMMIT");
          try {
            await syncMarketplaceOrderTreasury(pool, {
              storeId,
              platform: "trendyol",
              salesInvoiceId,
              saleId,
              orderNumber: String(order.id),
              invoiceNumber,
              amount: grandTotal,
              currency: "TRY",
              customerName: rawCustName3 || "Trendyol Müşterisi",
              date: tyOrderDate,
              status: isTyCancelled ? "cancelled" : "completed",
              notes: `Trendyol Siparişi: ${order.id}`,
            });
          } catch (trErr: any) {
            console.warn(`[Trendyol Sync] Treasury sync warning for #${order.id}:`, trErr?.message || trErr);
          }
          syncedCount++;
        } catch (e) {
          await client.query("ROLLBACK");
          console.error("Trendyol Order Sync Error:", e);
        } finally {
          client.release();
        }
      } else {
        const exRow = existing.rows[0];
        await pool.query(
          "UPDATE trendyol_orders SET status = $1, order_data = $2 WHERE id = $3",
          [tyRawStatus, order, exRow.id]
        );
        if (isTyCancelled) {
          if (exRow.sales_invoice_id) {
            await pool.query("UPDATE sales_invoices SET status = 'cancelled' WHERE id = $1 AND store_id = $2", [exRow.sales_invoice_id, storeId]);
          }
          if (exRow.sale_id) {
            const saleCheck = await pool.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [exRow.sale_id, storeId]);
            const wasSaleCancelled = ['cancelled', 'iptal', 'canceled'].includes(String(saleCheck.rows[0]?.status || '').toLowerCase().trim());
            await pool.query(
              "UPDATE sales SET status = 'cancelled', cancellation_reason = COALESCE(cancellation_reason, 'Trendyol Sipariş İptali/İadesi') WHERE id = $1 AND store_id = $2",
              [exRow.sale_id, storeId]
            );
            if (!wasSaleCancelled) {
              const items = await pool.query("SELECT product_id, quantity FROM sale_items WHERE sale_id = $1", [exRow.sale_id]);
              for (const it of items.rows) {
                if (it.product_id && it.quantity > 0) {
                  await pool.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3", [it.quantity, it.product_id, storeId]);
                }
              }
            }
          }
          await pool.query(
            "DELETE FROM stock_movements WHERE store_id = $1 AND (sale_id = $2 OR (invoice_id IS NOT NULL AND invoice_id = $3) OR invoice_number = $4)",
            [storeId, exRow.sale_id || -1, exRow.sales_invoice_id || -1, invoiceNumber]
          );
        }
        try {
          await syncMarketplaceOrderTreasury(pool, {
            storeId,
            platform: "trendyol",
            salesInvoiceId: exRow.sales_invoice_id,
            saleId: exRow.sale_id,
            orderNumber: String(order.id),
            invoiceNumber,
            amount: totalAmount,
            currency: "TRY",
            customerName: String(order.customer || "Trendyol Müşterisi").trim(),
            date: tyOrderDate,
            status: isTyCancelled ? "cancelled" : "completed",
            notes: `Trendyol Siparişi: ${order.id}`,
          });
        } catch (trErr: any) {
          console.warn(`[Trendyol Sync] Treasury update sync warning for #${order.id}:`, trErr?.message || trErr);
        }
      }
    }
    
    const newSettings = { ...settings, last_sync: new Date().toISOString() };
    await pool.query("UPDATE stores SET trendyol_settings = $1 WHERE id = $2", [newSettings, storeId]);
    res.json({ success: true, count: syncedCount });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Trendyol siparişleri senkronize edildi." });
    }
    await IntegrationService.logIntegrationError(storeId, 'Trendyol', 'Sync All Orders', error);
    res.status(500).json({ error: "Trendyol siparişleri senkronize edilemedi." });
  }
});

router.post("/trendyol/test", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Trendyol bağlantısı başarılı." });
    }
    const storeRes = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    let tyDb = storeRes.rows[0]?.trendyol_settings || {};
    if (typeof tyDb === 'string') { try { tyDb = JSON.parse(tyDb); } catch { tyDb = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    let settings: any = { ...(br.trendyol_settings || {}), ...tyDb };

    if (req.body && (req.body.apiKey || req.body.apiSecret || req.body.merchantId)) {
      settings = {
        ...settings,
        apiKey: String(req.body.apiKey || settings.apiKey || "").trim(),
        apiSecret: String(req.body.apiSecret || settings.apiSecret || "").trim(),
        merchantId: String(req.body.merchantId || settings.merchantId || "").trim(),
      };
    }

    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return res.status(400).json({ error: "Trendyol API bilgileri eksik" });
    }
    const success = await testTrendyolConnection(settings);
    res.json({ success });
  } catch (error: any) { 
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Trendyol bağlantısı başarılı." });
    }
    res.status(500).json({ error: error.message }); 
  }
});
router.post("/trendyol/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch (e) { br = {}; } }
    delete br.trendyol_settings;
    await pool.query("UPDATE stores SET trendyol_settings = '{}', branding = $1 WHERE id = $2", [br, storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Core Reusable Publisher for Trendyol V2 (Supports Single, Bulk & Auto-Sync)
export async function publishTrendyolProductV2Core(
  productId: number,
  storeId: number,
  poolInstance: any,
  req?: any
): Promise<{
  success: boolean;
  isLive?: boolean;
  inReview?: boolean;
  message?: string;
  batchRequestId?: string;
  contentId?: string | null;
  productUrl?: string | null;
  error?: string;
}> {
  try {
    const storeRes = await poolInstance.query("SELECT trendyol_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0] || {};
    let settings = storeRow?.trendyol_settings || storeRow?.branding?.trendyol_settings;
    if (typeof settings === "string") {
      try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
    }
    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return { success: false, error: "Trendyol API bilgileri (Satıcı ID, API Key, API Secret) eksik veya yapılandırılmamış." };
    }

    const prodRes = await poolInstance.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return { success: false, error: "Ürün bulunamadı" };

    if (String(p.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(p.category || "").trim())) {
      return { success: false, error: `"${p.name}" bir Hizmet/Servis kalemi olduğu için e-Mağaza (Trendyol) listelerine eklenemez.` };
    }

    const sellableTyStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
    if (Number(p.price || 0) <= 0 || sellableTyStock <= 0) {
      const reasons = [];
      if (Number(p.price || 0) <= 0) reasons.push("fiyatı 0₺");
      if (sellableTyStock <= 0) reasons.push(Number(p.reserved_stock || 0) > 0 ? "tüm stok rezerveli (satılabilir 0)" : "stoğu yetersiz (0/negatif)");
      return { success: false, error: `"${p.name}" ürününün ${reasons.join(" ve ")} olduğu için Trendyol'da satışa açılamaz. Lütfen fiyat ve stoğu güncelleyin.` };
    }

    const storeFrontCode = (settings.storeFrontCode && String(settings.storeFrontCode).trim() !== "1" ? String(settings.storeFrontCode).trim() : "TR").toUpperCase();
    const auth = { username: String(settings.apiKey).trim(), password: String(settings.apiSecret).trim() };
    const headers = {
      "User-Agent": `${String(settings.merchantId).trim()} - SelfIntegration`,
      "Accept": "application/json",
      "Content-Type": "application/json",
      "storeFrontCode": storeFrontCode,
      "Accept-Language": "tr"
    };

    // 1. Calculate TRY Sale Price using live currency_rates and Trendyol markup policy
    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; } }
    mpData = mpData || {};

    let webPriceTRY = Number(p.price || 0);
    const prodCurr = String(p.currency || "TRY").toUpperCase();
    if (prodCurr !== "TRY" && prodCurr !== "TL") {
      const rates = { ...(storeRow?.branding?.currency_rates || {}), ...(storeRow?.currency_rates || {}) };
      const rate = Number(rates[prodCurr] || 1);
      if (rate > 1) {
        webPriceTRY = webPriceTRY * rate;
      }
    }

    const { N11Service } = await import("../../src/services/backend/n11Service");
    const finalPriceTRY = N11Service.calculateMarketplacePrice(webPriceTRY, p.category, p.sub_category, settings);
    const roundedPrice = Math.round(finalPriceTRY * 100) / 100;
    const stockQty = computeSellableStock(p.stock_quantity, p.reserved_stock);
    const cleanBarcode = String(p.barcode || p.sku || "").trim();

    // 2. Check if product already exists in Trendyol inventory via Product V2 endpoints
    let isExistingOnTrendyol = false;
    let existingItem: any = null;

    try {
      const { TrendyolService } = await import("../../src/services/backend/trendyolService");
      const foundItem = await TrendyolService.getProductByBarcode(settings, cleanBarcode);
      if (foundItem) {
        isExistingOnTrendyol = true;
        existingItem = foundItem;
      }
    } catch {}

    if (isExistingOnTrendyol && existingItem && Boolean(existingItem.approved)) {
      const isApproved = true;
      const existingContentId = String(existingItem.contentId || existingItem.productContentId || existingItem.productCode || existingItem.id || "");
      const merchantId = String(settings.merchantId).trim();
      let existingProductUrl = existingItem.productUrl || (/^\d+$/.test(existingContentId) ? `https://www.trendyol.com/-p-${existingContentId}` : null);
      if (existingProductUrl && !existingProductUrl.includes("merchantId=")) {
        existingProductUrl = `${existingProductUrl}${existingProductUrl.includes("?") ? "&" : "?"}merchantId=${merchantId}&filterOverPriceListings=false`;
      }

      // Fast Price & Inventory API
      const priceInvPayload = {
        items: [{
          barcode: cleanBarcode,
          quantity: stockQty,
          salePrice: roundedPrice,
          listPrice: Math.max(roundedPrice, Math.round(Number(p.list_price || roundedPrice) * 100) / 100)
        }]
      };

      const piRes = await axios.post(
        `https://apigw.trendyol.com/integration/inventory/sellers/${settings.merchantId.trim()}/products/price-and-inventory`,
        priceInvPayload,
        { auth, headers, timeout: 10000 }
      );

      const batchReqId = piRes.data?.batchRequestId;
      const isActuallyLive = isApproved && stockQty > 0 && roundedPrice > 0;

      mpData.trendyol = {
        ...(mpData.trendyol || {}),
        contentId: isApproved && /^\d+$/.test(existingContentId) ? existingContentId : null,
        barcode: cleanBarcode,
        approved: isApproved,
        onSale: isActuallyLive,
        status: isActuallyLive ? "ACTIVE" : (isApproved ? "INACTIVE" : "PENDING_APPROVAL"),
        productUrl: isActuallyLive ? existingProductUrl : null,
        lastSync: new Date().toISOString(),
        lastError: isActuallyLive ? null : (isApproved ? "Stok 0 veya ürün pasif." : "Trendyol katalog onay kuyruğunda inceleniyor.")
      };

      await poolInstance.query(
        "UPDATE products SET is_trendyol_active = $1, trendyol_id = $2, trendyol_url = $3, trendyol_last_error = $4, marketplace_data = $5 WHERE id = $6",
        [
          isActuallyLive,
          isActuallyLive ? existingContentId : null,
          isActuallyLive ? existingProductUrl : null,
          isActuallyLive ? null : (isApproved ? null : "Trendyol katalog onay kuyruğunda inceleniyor."),
          JSON.stringify(mpData),
          productId
        ]
      );

      return {
        success: true,
        isLive: isActuallyLive,
        inReview: !isApproved,
        message: isActuallyLive
          ? "Trendyol fiyat ve stok bilgisi başarıyla güncellendi (Satışta)."
          : (isApproved ? "Trendyol kataloğunda onaylı, stok/fiyat güncellendi." : "Ürün Trendyol sistemine iletildi. Katalog doğrulama kuyruğunda inceleniyor (TY ONAY)."),
        batchRequestId: batchReqId,
        contentId: isActuallyLive ? existingContentId : null,
        productUrl: isActuallyLive ? existingProductUrl : null
      };
    }

    // 3. Resolve Real Trendyol Category & Brand
    const { suggestMarketplaceCategory, TRENDYOL_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");
    const hierarchicalKey = [p.category, p.sub_category].filter(Boolean).join(" > ");
    const suggestedCat = suggestMarketplaceCategory(hierarchicalKey || p.sub_category || p.category || "", TRENDYOL_DEFAULT_CATEGORIES);
    const rawCatId = Number(
      settings.categoryMappings?.[hierarchicalKey] ||
      settings.categoryMappings?.[p.sub_category] ||
      settings.categoryMappings?.[p.category] ||
      suggestedCat.bestMatch?.id ||
      1585
    );
    const resolvedCatId = TRENDYOL_LEGACY_CATEGORY_MAP[rawCatId] || rawCatId;

    // Resolve Brand ID
    let resolvedBrandId = 25198;
    const brandName = String(p.brand || p.brand_name || "").trim();
    if (brandName) {
      try {
        const brandRes = await axios.get(`https://apigw.trendyol.com/integration/product/brands/by-name?name=${encodeURIComponent(brandName)}`, {
          auth,
          headers,
          timeout: 5000
        });
        if (Array.isArray(brandRes.data) && brandRes.data.length > 0) {
          resolvedBrandId = Number(brandRes.data[0].id);
        }
      } catch (bErr) {}
    }

    // Resolve Attributes for Trendyol Product v2 API
    const tyAttributes: Array<{ attributeId: number; attributeValueId?: number; customAttributeValue?: string }> = [];
    const sourceAttrs = {
      ...resolveProductScopedCategoryAttrs(settings.categoryAttributes, p, resolvedCatId),
      ...resolveProductScopedCategoryAttrs(settings.categoryAttributes, p, rawCatId),
      ...(mpData?.attributes || {}),
      ...(mpData?.trendyol?.attributes || {})
    };

    const providedAttrIds = new Set<number>();

    for (const [key, rawVal] of Object.entries(sourceAttrs)) {
      if (rawVal === "") continue;
      const val = resolveCategoryAttributeValue(rawVal, p);
      if (val !== "") {
        const numId = parseInt(key, 10);
        if (!isNaN(numId) && numId > 0) {
          // Defense: Attributes 1334 (Materyal Analiz Testi) and 1333 (Kimyasal Analiz Testi) require a valid PDF/URL file link.
          // Never push raw text (e.g. 'Pamuk', 'Polyester') as a file link, as Trendyol rejects the product with:
          // 'Dosya linki gerektiren Materyal Analiz Testi özellik bilgisi geçerli değildir.'
          if ((numId === 1334 || numId === 1333) && !String(val).trim().startsWith("http://") && !String(val).trim().startsWith("https://")) {
            continue;
          }
          providedAttrIds.add(numId);
          const cleanValStr = val.includes(":") && /^\d+:\s/.test(val) ? val.split(":")[0].trim() : val;
          const numVal = parseInt(cleanValStr, 10);
          if (!isNaN(numVal) && String(numVal) === cleanValStr) {
            tyAttributes.push({ attributeId: numId, attributeValueId: numVal });
          } else {
            tyAttributes.push({ attributeId: numId, customAttributeValue: val });
          }
        }
      }
    }

    // Live Mandatory Category Attributes Auto-Detection & Defensive Smart Fill
    try {
      const catAttrs = await getTrendyolCategoryAttributesCached(resolvedCatId);
      const requiredAttrs = (catAttrs || []).filter((a: any) => a.required);

      const pTitle = String(p.name || "").toLowerCase();
      const pDesc = String(p.description || "").toLowerCase();
      const pText = `${pTitle} ${pDesc}`;

      const firstVarTy = Array.isArray(p?.variants) && p.variants.length > 0 ? p.variants[0] : null;
      const prodOriginTy = String(p.origin_country || mpData?.attributes?.Mensei || "TR").trim().toUpperCase();
      const prodWarrantyTypeTy = String(p.warranty_type || mpData?.attributes?.GarantiTipi || "Resmi Distribütör Garantili").trim().toLowerCase();
      const prodWarrantyMonthsTy = parseInt(String(p.warranty_months || mpData?.attributes?.GarantiSuresi || "24").replace(/[^0-9]/g, ""), 10) || 24;
      const prodColorTy = String(p.color || mpData?.attributes?.Renk || firstVarTy?.color_name || firstVarTy?.color || "").trim().toLocaleLowerCase("tr-TR");
      const prodMaterialTy = String(p.material || mpData?.attributes?.Materyal || "").trim().toLocaleLowerCase("tr-TR");
      const prodSizeTy = String(p.size || firstVarTy?.size || "").trim();

      // Defensive Attribute Enum Conversion: If allowCustom is false, NEVER allow customAttributeValue
      for (let i = 0; i < tyAttributes.length; i++) {
        const entry = tyAttributes[i];
        if (entry.attributeValueId || !entry.customAttributeValue) continue;
        const schemaMatch = (catAttrs || []).find((a: any) => Number(a.attribute?.id) === entry.attributeId);
        const schemaVals: Array<{ id: number; name: string }> = schemaMatch?.attributeValues || [];
        if (schemaVals.length > 0) {
          const rawCustom = entry.customAttributeValue.trim();
          const lowerCustom = rawCustom.toLocaleLowerCase("tr-TR");
          let matchedOpt = schemaVals.find((v) => v.name.toLocaleLowerCase("tr-TR") === lowerCustom);
          if (!matchedOpt && (entry.attributeId === 433 || String(schemaMatch?.attribute?.name || "").toLowerCase().includes("garanti süresi"))) {
            const months = parseInt(rawCustom.replace(/[^0-9]/g, ""), 10) || 24;
            const years = Math.round(months / 12);
            matchedOpt =
              schemaVals.find((v) => v.name.includes(`${years} Yıl`) || v.name.includes(`${months} Ay`)) ||
              schemaVals.find((v) => v.name.includes("2 Yıl"));
          }
          if (!matchedOpt) {
            matchedOpt = schemaVals.find((v) => v.name.toLocaleLowerCase("tr-TR").includes(lowerCustom) || lowerCustom.includes(v.name.toLocaleLowerCase("tr-TR")));
          }
          if (matchedOpt) {
            tyAttributes[i] = { attributeId: entry.attributeId, attributeValueId: matchedOpt.id };
          } else if (!schemaMatch?.allowCustom && schemaVals.length > 0) {
            tyAttributes[i] = { attributeId: entry.attributeId, attributeValueId: schemaVals[0].id };
          }
        }
      }

      for (const reqAttr of requiredAttrs) {
        const attrId = Number(reqAttr.attribute?.id);
        if (!attrId || providedAttrIds.has(attrId)) continue;

        const attrName = String(reqAttr.attribute?.name || "").toLowerCase();
        const values: Array<{ id: number; name: string }> = reqAttr.attributeValues || [];
        let assignedValueId: number | undefined;
        let assignedCustom: string | undefined;

        // 1. Menşei (ID 1192)
        if (attrId === 1192 || attrName.includes("menşei") || attrName.includes("mensei")) {
          const originVal = values.find(v => {
            const vu = v.name.toUpperCase();
            if (prodOriginTy === "TR" || prodOriginTy.includes("TÜRK")) return vu === "TR" || vu === "TÜRKİYE";
            if (prodOriginTy === "CN" || prodOriginTy.includes("ÇİN")) return vu === "CN" || vu === "ÇİN";
            return vu === prodOriginTy;
          });
          const trVal = values.find(v => v.name.toUpperCase() === "TR" || v.name.toUpperCase() === "TÜRKİYE");
          const cnVal = values.find(v => v.name.toUpperCase() === "CN" || v.name.toUpperCase() === "ÇİN");
          if (originVal) assignedValueId = originVal.id;
          else if (trVal) assignedValueId = trVal.id;
          else if (cnVal) assignedValueId = cnVal.id;
          else if (values.length > 0) assignedValueId = values[0].id;
          else if (reqAttr.allowCustom) assignedCustom = prodOriginTy || "TR";
        }
        // 2. Garanti Tipi (ID 290)
        else if (attrId === 290 || attrName.includes("garanti tipi")) {
          const wantsIthalat = prodWarrantyTypeTy.includes("ithalat");
          const wantsGarantisiz = prodWarrantyTypeTy.includes("garantisiz");
          const distVal = values.find(v => v.name.toLowerCase().includes("distribütör") || v.name.toLowerCase().includes("resmi"));
          const ithalatVal = values.find(v => v.name.toLowerCase().includes("ithalatçı"));
          const garantisizVal = values.find(v => v.name.toLowerCase().includes("garantisiz") || v.name.toLowerCase().includes("yok"));
          if (wantsIthalat && ithalatVal) assignedValueId = ithalatVal.id;
          else if (wantsGarantisiz && garantisizVal) assignedValueId = garantisizVal.id;
          else assignedValueId = distVal?.id || ithalatVal?.id || values[0]?.id;
        }
        // 3. Garanti Süresi (ID 433)
        else if (attrId === 433 || attrName.includes("garanti süresi") || attrName.includes("garanti suresi")) {
          const years = Math.max(1, Math.round(prodWarrantyMonthsTy / 12));
          const exactYear = values.find(v => v.name.includes(`${years} Yıl`) || v.name.includes(`${prodWarrantyMonthsTy} Ay`));
          const y2 = values.find(v => v.name.includes("2 Yıl") || v.name.includes("24"));
          const y3 = values.find(v => v.name.includes("3 Yıl"));
          const y5 = values.find(v => v.name.includes("5 Yıl"));
          assignedValueId = exactYear?.id || y2?.id || y3?.id || y5?.id || values[0]?.id;
        }
        // 4. Cinsiyet (ID 343)
        else if (attrId === 343 || attrName.includes("cinsiyet")) {
          const unisex = values.find(v => v.name.toLowerCase().includes("unisex"));
          assignedValueId = unisex?.id || values[0]?.id;
        }
        // 5. Yaş Grubu (ID 346)
        else if (attrId === 346 || attrName.includes("yaş grubu") || attrName.includes("yas grubu")) {
          const yetiskin = values.find(v => v.name.toLowerCase().includes("yetişkin") || v.name.toLowerCase().includes("yetiskin"));
          assignedValueId = yetiskin?.id || values[0]?.id;
        }
        // 6. Ortam (ID 881)
        else if (attrId === 881 || attrName.includes("ortam") || attrName.includes("kullanım alanı")) {
          const daily = values.find(v => v.name.toLowerCase().includes("belirtilmemiş") || v.name.toLowerCase().includes("günlük") || v.name.toLowerCase().includes("ev") || v.name.toLowerCase().includes("dolap"));
          assignedValueId = daily?.id || values[0]?.id;
        }
        // 7. Desen (ID 33)
        else if (attrId === 33 || attrName.includes("desen")) {
          const duz = values.find(v => v.name.toLowerCase().includes("düz") || v.name.toLowerCase().includes("duz") || v.name.toLowerCase().includes("belirtilmemiş"));
          assignedValueId = duz?.id || values[0]?.id;
        }
        // 8. Web Color & Renk (ID 348 / ID 47)
        else if (attrId === 348 || attrName.includes("web color") || attrId === 47 || attrName === "renk" || attrName.includes("renk")) {
          const colorKeywords = ["antrasit", "siyah", "beyaz", "gri", "mavi", "kırmızı", "yeşil", "sarı", "lacivert", "gümüş", "silver", "gold", "şeffaf", "pembe", "mor", "kahverengi", "bej", "çok renkli"];
          let matchedColor = prodColorTy || colorKeywords.find(c => pText.includes(c)) || "antrasit";

          if (values.length > 0) {
            const foundVal =
              values.find(v => v.name.toLocaleLowerCase("tr-TR") === matchedColor) ||
              values.find(v => v.name.toLocaleLowerCase("tr-TR").includes(matchedColor));
            assignedValueId = foundVal?.id || values[0]?.id;
          } else if (reqAttr.allowCustom) {
            assignedCustom = matchedColor.charAt(0).toUpperCase() + matchedColor.slice(1);
          }
        }
        // 8b. Materyal / Malzeme
        else if (attrName.includes("materyal") || attrName.includes("malzeme")) {
          const matKeywords = ["tela", "kumaş", "polyester", "plastik", "pamuk", "akrilik", "metal", "ahşap", "cam", "deri"];
          const matchedMat = prodMaterialTy || matKeywords.find(m => pText.includes(m)) || "tela";
          if (values.length > 0) {
            const foundMat =
              values.find(v => v.name.toLocaleLowerCase("tr-TR") === matchedMat) ||
              values.find(v => v.name.toLocaleLowerCase("tr-TR").includes(matchedMat));
            assignedValueId = foundMat?.id || values[0]?.id;
          } else if (reqAttr.allowCustom) {
            assignedCustom = p.material || "Tela";
          }
        }
        // 9. Kapasite / SSD Kapasitesi
        else if (attrId === 184 || attrId === 249 || attrName.includes("kapasite")) {
          const capMatch = pText.match(/(4\s*tb|2\s*tb|1\s*tb|960\s*gb|512\s*gb|500\s*gb|480\s*gb|256\s*gb|250\s*gb|240\s*gb|128\s*gb|64\s*gb|32\s*gb|16\s*gb|8\s*gb)/i);
          if (capMatch && values.length > 0) {
            const normalizedCap = capMatch[1].replace(/\s+/g, "").toUpperCase();
            const foundVal = values.find(v => v.name.replace(/\s+/g, "").toUpperCase().includes(normalizedCap));
            if (foundVal) assignedValueId = foundVal.id;
          }
          if (!assignedValueId && values.length > 0) {
            assignedValueId = values[0].id;
          } else if (!assignedValueId && reqAttr.allowCustom) {
            assignedCustom = capMatch ? capMatch[1].toUpperCase() : "Standart";
          }
        }
        // 10. Beden / Boyut
        else if (attrId === 338 || attrName.includes("beden") || attrName.includes("boyut")) {
          const sizeMatch = pText.match(/(17\.3|16|15\.6|14|13\.3)/);
          const candidateSize = prodSizeTy || (sizeMatch ? sizeMatch[1] : "");
          if (candidateSize && values.length > 0) {
            const foundVal =
              values.find(v => v.name.toLowerCase() === candidateSize.toLowerCase()) ||
              values.find(v => v.name.includes(candidateSize));
            if (foundVal) assignedValueId = foundVal.id;
          }
          if (!assignedValueId && values.length > 0) {
            assignedValueId = values[0].id;
          } else if (!assignedValueId && reqAttr.allowCustom) {
            assignedCustom = candidateSize || "Standart";
          }
        }
        // 10b. Parça Sayısı (ID 18)
        else if (attrId === 18 || attrName.includes("parça sayısı") || attrName.includes("parca sayisi")) {
          const pieceMatch = pTitle.match(/(\d+)\s*['’]?(?:li|lü|lu|lı)/i) || pText.match(/(\d+)\s*parça/i);
          const pieceCount = pieceMatch ? pieceMatch[1] : "1";
          if (values.length > 0) {
            const exactVal = values.find(v => v.name === pieceCount || v.name.startsWith(pieceCount) || v.name.includes(`${pieceCount} Parça`));
            const tekVal = values.find(v => v.name.includes("Tek") || v.name.includes("1"));
            assignedValueId = exactVal?.id || tekVal?.id || values[0]?.id;
          } else if (reqAttr.allowCustom) {
            assignedCustom = pieceCount;
          }
        }
        // 10c. Hacim (ID 43)
        else if (attrId === 43 || attrName.includes("hacim")) {
          const volMatch = pText.match(/(\d+)\s*(?:lt|litre|l\b)/i);
          if (volMatch && values.length > 0) {
            const foundVol = values.find(v => v.name.includes(volMatch[1]));
            if (foundVol) assignedValueId = foundVol.id;
          }
          if (!assignedValueId && values.length > 0) {
            assignedValueId = values.find(v => v.name.includes("Standart") || v.name.includes("Belirtilmemiş"))?.id || values[0]?.id;
          } else if (!assignedValueId && reqAttr.allowCustom) {
            assignedCustom = volMatch ? `${volMatch[1]} L` : "Standart";
          }
        }
        // 11. Bağlantı Tipi (ID 82)
        else if (attrId === 82 || attrName.includes("bağlantı tipi") || attrName.includes("baglanti")) {
          if (values.length > 0) {
            const nvme = values.find(v => v.name.toLowerCase().includes("nvme") || v.name.toLowerCase().includes("m.2") || v.name.toLowerCase().includes("pcie"));
            const sata = values.find(v => v.name.toLowerCase().includes("sata"));
            const usb = values.find(v => v.name.toLowerCase().includes("usb"));
            if (pText.includes("nvme") || pText.includes("m.2")) assignedValueId = nvme?.id || values[0].id;
            else if (pText.includes("sata")) assignedValueId = sata?.id || values[0].id;
            else if (pText.includes("usb")) assignedValueId = usb?.id || values[0].id;
            else assignedValueId = values[0].id;
          } else if (reqAttr.allowCustom) {
            assignedCustom = "Standart";
          }
        }
        // 12. General fallback for any remaining required attribute
        else {
          if (values.length > 0) {
            const neutral = values.find(v => {
              const vn = v.name.toLowerCase();
              return vn.includes("belirtilmemiş") || vn.includes("standart") || vn.includes("yok") || vn.includes("universal") || vn.includes("genel");
            });
            assignedValueId = neutral?.id || values[0].id;
          } else if (reqAttr.allowCustom) {
            assignedCustom = "Standart";
          }
        }

        // Strict Enforcement: Never push customAttributeValue if Trendyol prohibits it
        if (assignedValueId) {
          tyAttributes.push({ attributeId: attrId, attributeValueId: assignedValueId });
          providedAttrIds.add(attrId);
        } else if (assignedCustom && reqAttr.allowCustom) {
          tyAttributes.push({ attributeId: attrId, customAttributeValue: assignedCustom });
          providedAttrIds.add(attrId);
        } else if (values.length > 0) {
          tyAttributes.push({ attributeId: attrId, attributeValueId: values[0].id });
          providedAttrIds.add(attrId);
        }
      }
    } catch (attrErr: any) {
      console.warn("[Trendyol V2] Error while checking/injecting mandatory category attributes:", attrErr.message);
    }

    // Resolve images
    const trendyolImages = extractProductMarketplaceImages(p, req, {
      maxCount: 8,
      mpData,
      stripQueryForExtension: true,
    });

    const listPrice = Math.max(roundedPrice, Math.round(Number(p.list_price || roundedPrice) * 100) / 100);
    const cargoCompanyId = Number(settings.cargoCompanyId || 10);
    const dimensionalWeight = Math.max(1, Math.round(Number(p.desi || p.dimensional_weight || 1)));

    // Trendyol Brand & Title Alignment Guard:
    // Trendyol catalog review strictly enforces '[Brand] [Model/Product Name]'.
    // If title does not start with or include the brand name, Trendyol rejects with 'Marka Uyuşmazlığı:
    // The selected brand for the product does not match the brand information provided in the image, title, or description.'
    let trendyolTitle = String(p.name || "").trim();
    if (brandName && !["diğer", "diger", "belirtilmemiş", "belirtilmemis", "generic"].includes(brandName.toLowerCase())) {
      const lowerTitle = trendyolTitle.toLowerCase();
      const lowerBrand = brandName.toLowerCase();
      if (!lowerTitle.startsWith(lowerBrand) && !lowerTitle.includes(lowerBrand)) {
        trendyolTitle = `${brandName} ${trendyolTitle}`.trim();
      }
    }

    // Defensive attribute cleanup: Filter out non-URL values for test/document upload attributes
    const cleanTyAttributes = tyAttributes.filter(a => {
      if (a.attributeId === 1334 || a.attributeId === 1333) {
        const val = String(a.customAttributeValue || "");
        return val.startsWith("http://") || val.startsWith("https://");
      }
      return true;
    });

    const payload = {
      items: [{
        barcode: cleanBarcode,
        title: trendyolTitle,
        productMainId: cleanBarcode,
        brandId: resolvedBrandId,
        categoryId: resolvedCatId,
        quantity: stockQty,
        stockCode: cleanBarcode,
        dimensionalWeight,
        description: p.description || p.name,
        currencyType: "TRY",
        listPrice,
        salePrice: roundedPrice,
        vatRate: parseInt(p.tax_rate) || 20,
        cargoCompanyId,
        images: trendyolImages.map((url) => ({ url })),
        attributes: cleanTyAttributes
      }]
    };

    const response = await axios.post(
      `https://apigw.trendyol.com/integration/product/sellers/${settings.merchantId.trim()}/v2/products`,
      payload,
      { auth, headers, timeout: 15000 }
    );

    const batchRequestId = response.data?.batchRequestId;
    let batchPassed = false;
    let batchError: string | null = null;

    if (batchRequestId) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        await new Promise(r => setTimeout(r, attempt === 1 ? 1500 : 2000));
        try {
          const batchCheck = await axios.get(
            `https://apigw.trendyol.com/integration/product/sellers/${settings.merchantId.trim()}/products/batch-requests/${batchRequestId}`,
            { auth, headers, timeout: 6000 }
          );
          const bData = batchCheck.data;
          const items = bData?.items || [];
          const bItem = items[0];

          if (bItem?.status === "SUCCESS" || (bData?.status === "COMPLETED" && (bData?.failedItemCount === 0 || Number(bData?.itemCount) > 0 && !bItem?.failureReasons?.length))) {
            batchPassed = true;
            batchError = null;
            break;
          } else if (bItem?.status === "FAILED" || (bData?.status === "COMPLETED" && (bItem?.failureReasons?.length > 0 || bData?.failedItemCount > 0))) {
            batchPassed = false;
            batchError = bItem?.failureReasons?.join(" | ") || bData?.failureReasons?.join(" | ") || "Trendyol katalog doğrulamasından geçemedi.";
            break;
          }
        } catch (bcErr: any) {}
      }
    }

    if (batchError) {
      await poolInstance.query(
        "UPDATE products SET is_trendyol_active = false, trendyol_last_error = $1 WHERE id = $2",
        [batchError, productId]
      );
      return { success: false, error: `Trendyol Hatası: ${batchError}` };
    }

    const isActuallyApproved = batchPassed && Boolean(p.trendyol_id && p.trendyol_url);
    mpData.trendyol = {
      ...(mpData.trendyol || {}),
      barcode: cleanBarcode,
      batchRequestId,
      status: isActuallyApproved ? "ACTIVE" : "PENDING_APPROVAL",
      lastSync: new Date().toISOString(),
      lastError: isActuallyApproved ? null : "Trendyol katalog onay kuyruğunda inceleniyor."
    };

    const displayMsg = isActuallyApproved
      ? "Ürün Trendyol V2 kataloğuna onaylandı ve başarıyla satışa açıldı."
      : "Ürün Trendyol V2 sistemine iletildi. Katalog doğrulama kuyruğunda inceleniyor (TY ONAY).";

    await poolInstance.query(
      "UPDATE products SET is_trendyol_active = $1, trendyol_last_error = $2, marketplace_data = $3 WHERE id = $4",
      [isActuallyApproved, isActuallyApproved ? null : "Trendyol katalog onay kuyruğunda inceleniyor.", JSON.stringify(mpData), productId]
    );

    return {
      success: true,
      isLive: isActuallyApproved,
      inReview: !isActuallyApproved,
      batchRequestId,
      message: displayMsg
    };
  } catch (error: any) {
    const rawErr = 
      error.response?.data?.errors?.map((e: any) => e.message || e).join(" | ") ||
      error.response?.data?.message ||
      error.response?.data?.errorMessage ||
      (typeof error.response?.data === "string" ? error.response?.data : null) ||
      error.message ||
      "Bilinmeyen hata";
    if (productId && !isNaN(productId)) {
      try {
        await poolInstance.query("UPDATE products SET trendyol_last_error = $1 WHERE id = $2", [rawErr, productId]);
      } catch (dbErr) {}
    }
    return { success: false, error: `Trendyol V2 aktarım hatası: ${rawErr}` };
  }
}

// 5a. Publish Single Product on Trendyol
router.post("/trendyol/publish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user?.store_id || 1) : Number(req.user?.store_id || rawStoreId);
  const productId = Number(req.body?.productId || req.query?.productId);

  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz veya eksik ürün ID." });
  }

  const result = await publishTrendyolProductV2Core(productId, storeId, pool, req);
  if (!result.success) {
    return res.status(400).json({ error: result.error || "Trendyol aktarım hatası" });
  }
  res.json(result);
});

// 5b. Bulk Publish Products on Trendyol
router.post("/trendyol/bulk-publish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user?.store_id || 1) : Number(req.user?.store_id || rawStoreId);
  const productIds = Array.isArray(req.body?.productIds) ? req.body.productIds.map(Number).filter((n: number) => !isNaN(n)) : [];

  if (productIds.length === 0) {
    return res.status(400).json({ error: "Gönderilecek ürün listesi boş." });
  }

  let successCount = 0;
  let failCount = 0;
  const results: any[] = [];

  for (const pid of productIds) {
    try {
      const r = await publishTrendyolProductV2Core(pid, storeId, pool, req);
      results.push({ productId: pid, ...r });
      if (r.success) successCount++;
      else failCount++;
    } catch (e: any) {
      failCount++;
      results.push({ productId: pid, success: false, error: e.message });
    }
  }

  res.json({
    success: true,
    total: productIds.length,
    successCount,
    failCount,
    message: `${successCount} ürün Trendyol V2 sistemine iletildi (${failCount} ürün aktarılamadı).`,
    results
  });
});

// 5c. 1-Click Auto-Repair and Republish All Failed Trendyol Products
router.post("/trendyol/auto-repair-failed", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user?.store_id || 1) : Number(req.user?.store_id || rawStoreId);

  try {
    const prodRes = await pool.query(
      `SELECT id, name, category, sub_category, price, stock_quantity 
       FROM products 
       WHERE store_id = $1 
         AND price > 0 
         AND stock_quantity > 0 
         AND (is_trendyol_active = false OR trendyol_last_error IS NOT NULL)`,
      [storeId]
    );
    const failedProds = prodRes.rows || [];
    if (failedProds.length === 0) {
      return res.json({ success: true, count: 0, message: "Onarılacak hatalı Trendyol ürünü bulunamadı." });
    }

    let repaired = 0;
    const errors: any[] = [];
    for (const p of failedProds) {
      try {
        const resCore = await publishTrendyolProductV2Core(p.id, storeId, pool, req);
        if (resCore.success) repaired++;
        else errors.push({ id: p.id, name: p.name, error: resCore.error });
      } catch (err: any) {
        errors.push({ id: p.id, name: p.name, error: err.message });
      }
    }

    res.json({
      success: true,
      count: repaired,
      total: failedProds.length,
      message: `${repaired}/${failedProds.length} hatalı ürün yeni kategori ve zorunlu alanlarıyla otomatik onarılıp Trendyol'a iletildi.`,
      errors
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5a. Check Live Product Status from Trendyol V2 (Catalog & Batch Queues)
router.post("/trendyol/check-product-status", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin"
    ? Number(rawStoreId || req.user.store_id || 1)
    : Number(req.user.store_id || rawStoreId);
  const productId = Number(req.body?.productId);

  if (!productId || isNaN(productId)) return res.status(400).json({ error: "Ürün ID gereklidir." });

  try {
    const storeRes = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    let settings = storeRes.rows[0]?.trendyol_settings || storeRes.rows[0]?.branding?.trendyol_settings;
    if (typeof settings === "string") {
      try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
    }
    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return res.status(400).json({ error: "Trendyol API bilgileri eksik." });
    }

    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return res.status(404).json({ error: "Ürün bulunamadı" });

    const storeFrontCode = (settings.storeFrontCode && String(settings.storeFrontCode).trim() !== "1" ? String(settings.storeFrontCode).trim() : "TR").toUpperCase();
    const auth = { username: String(settings.apiKey).trim(), password: String(settings.apiSecret).trim() };
    const headers = {
      "User-Agent": `${String(settings.merchantId).trim()} - SelfIntegration`,
      "Accept": "application/json",
      "storeFrontCode": storeFrontCode
    };

    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; } }
    mpData = mpData || {};

    const cleanBarcode = String(p.barcode || p.sku || "").trim();
    let isLive = false;
    let message = "";
    let contentId = p.trendyol_id || mpData?.trendyol?.contentId || null;
    let productUrl = p.trendyol_url || mpData?.trendyol?.productUrl || null;
    let rejectError: string | null = null;

    // 1. Check seller product inventory by barcode via Product V2 (/products/approved + /products/unapproved)
    try {
      const { TrendyolService } = await import("../../src/services/backend/trendyolService");
      const found = await TrendyolService.getProductByBarcode(settings, cleanBarcode);
      if (found) {
        const isApproved = Boolean(found.approved);
        const isRejected = Boolean(found.rejected);
        const cid = String(found.contentId || found.productContentId || found.productCode || found.id || "");
        if (isRejected) {
          if (Array.isArray(found.rejectReasonDetails) && found.rejectReasonDetails.length > 0) {
            rejectError = found.rejectReasonDetails.map((d: any) => `${d.rejectReason || "Red Sebebi"}: ${d.rejectReasonDetail || ""}`).join(" | ");
          } else if (found.rejectReason) {
            rejectError = String(found.rejectReason);
          } else {
            rejectError = "Trendyol katalog standartlarına uygun olmadığı için reddedildi.";
          }
          isLive = false;
          message = `Trendyol Reddi: ${rejectError}`;
        } else if (isApproved) {
          contentId = /^\d+$/.test(cid) ? cid : null;
          const rawU = String(found.productUrl || "");
          productUrl = (rawU.startsWith("http") && /-p-\d+/.test(rawU)) ? rawU : (contentId ? `https://www.trendyol.com/-p-${contentId}` : null);
          const onSale = Boolean(found.onSale) && Number(found.quantity || 0) > 0;
          isLive = onSale;
          message = isLive ? "Ürün Trendyol'da onaylı ve satışta!" : "Ürün onaylı ancak Trendyol'da satış dışı (stok 0 veya pasif).";
        } else {
          isLive = false;
          message = "Trendyol katalog onay kuyruğunda inceleniyor.";
        }
      }
    } catch {}

    // 2. If not live yet, check batchRequestId queue status if exists
    const batchId = mpData?.trendyol?.batchRequestId;
    if (!isLive && !rejectError && batchId) {
      try {
        const batchCheck = await axios.get(
          `https://apigw.trendyol.com/integration/product/sellers/${settings.merchantId.trim()}/products/batch-requests/${batchId}`,
          { auth, headers, timeout: 6000 }
        );
        const bItem = batchCheck.data?.items?.[0];
        if (bItem?.status === "SUCCESS") {
          isLive = true;
          message = "Trendyol katalog incelemesi onaylandı! Ürün satışa hazır.";
        } else if (bItem?.status === "FAILED") {
          const rawErr = bItem.failureReasons?.join(" | ") || "Trendyol katalog doğrulamasından geçemedi.";
          if (!rawErr.includes("Aynı barkodlu bir ürününüz bulunduğundan")) {
            rejectError = rawErr;
            message = `Trendyol Reddi: ${rejectError}`;
          }
        } else if (batchCheck.data?.status === "COMPLETED" && (!bItem || bItem?.status === "COMPLETED")) {
          const creationDate = Number(batchCheck.data?.creationDate || 0);
          const ageMs = creationDate > 0 ? (Date.now() - creationDate) : Infinity;
          if (ageMs > 30 * 60 * 1000) {
            rejectError = "Ürün Trendyol envanterinde bulunamadı (Aktarım tamamlandı ancak geçersiz kategori veya eksik zorunlu alan sebebiyle katalog kaydı oluşmadı. Lütfen kategori eşleştirmesini kontrol edip tekrar aktarınız).";
            message = rejectError;
          }
        }
      } catch (bErr) {}
    }

    mpData.trendyol = {
      ...(mpData.trendyol || {}),
      contentId: isLive ? contentId : null,
      productUrl: isLive ? productUrl : null,
      status: isLive ? "ACTIVE" : (rejectError ? "ERROR" : "PENDING_APPROVAL"),
      lastChecked: new Date().toISOString(),
      lastError: isLive ? null : (rejectError || (message.includes("inceleniyor") ? "Trendyol katalog doğrulaması bekleniyor." : message))
    };

    await pool.query(
      "UPDATE products SET is_trendyol_active = $1, trendyol_id = $2, trendyol_url = $3, trendyol_last_error = $4, marketplace_data = $5 WHERE id = $6",
      [
        isLive,
        isLive ? contentId : null,
        isLive ? productUrl : null,
        isLive ? null : (rejectError || (message.includes("inceleniyor") ? "Trendyol katalog doğrulaması bekleniyor." : message)),
        JSON.stringify(mpData),
        productId
      ]
    );

    res.json({
      success: true,
      isLive,
      contentId: isLive ? contentId : null,
      productUrl: isLive ? productUrl : null,
      error: rejectError,
      message: message || "Trendyol durum kontrolü tamamlandı."
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Trendyol durum sorgulanamadı." });
  }
});

// 5b. Match Trendyol Listings with Store Products
router.post("/trendyol/match-listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin"
    ? Number(rawStoreId || req.user.store_id || 1)
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT trendyol_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });
    const row = storeRes.rows[0];
    let settings = row?.trendyol_settings || row?.branding?.trendyol_settings || {};
    if (typeof settings === "string") { try { settings = JSON.parse(settings); } catch (e) { settings = {}; } }

    if (!settings?.apiKey || !settings?.apiSecret || !settings?.merchantId) {
      return res.status(400).json({ error: "Trendyol API bilgileri (Satıcı ID, API Key, API Secret) eksik." });
    }

    const { TrendyolService } = await import("../../src/services/backend/trendyolService.js");
    const result = await TrendyolService.matchListingsWithStoreProducts(settings, pool, storeId, { syncPrices: true });

    res.json(result);
  } catch (error: any) {
    console.error("[Trendyol Match Error]:", error?.message || error);
    res.status(400).json({ error: error.message || "Trendyol ürünleri eşleştirilemedi." });
  }
});

let trendyolLiveCategoryCache: { categories: any[]; timestamp: number } | null = null;
let trendyolCategoryFetchPromise: Promise<any[]> | null = null;

// 6. Get Trendyol Categories (Cached Live API + Verified Child Category Catalog Fallback)
router.get("/trendyol/categories", authenticate, async (req: any, res) => {
  const { TRENDYOL_DEFAULT_CATEGORIES, detectCategorySector } = await import("../../src/data/marketplaceCategoriesData");
  if (trendyolLiveCategoryCache && (Date.now() - trendyolLiveCategoryCache.timestamp) < 7200000 && trendyolLiveCategoryCache.categories.length > 200) {
    return res.json(trendyolLiveCategoryCache.categories);
  }
  try {
    if (!trendyolCategoryFetchPromise) {
      trendyolCategoryFetchPromise = (async () => {
        const response = await axios.get("https://apigw.trendyol.com/integration/product/product-categories", {
          headers: { "User-Agent": "LookPrice - SelfIntegration", "Accept": "application/json" },
          timeout: 8000
        });
        const rawTree = response.data?.categories || [];
        const flattened: any[] = [];
        const walk = (nodes: any[], parentPaths: string[] = []) => {
          for (const node of nodes) {
            if (!node) continue;
            const currentPaths = [...parentPaths, node.name].filter(Boolean);
            if (Array.isArray(node.subCategories) && node.subCategories.length > 0) {
              walk(node.subCategories, currentPaths);
            } else {
              flattened.push({
                id: node.id,
                name: node.name,
                displayName: currentPaths.join(" > "),
                paths: currentPaths,
                leaf: true,
                available: true,
                status: "ACTIVE",
                sector: detectCategorySector(node.name, currentPaths)
              });
            }
          }
        };
        if (Array.isArray(rawTree) && rawTree.length > 0) {
          walk(rawTree);
        }
        const existingIds = new Set(flattened.map((c: any) => String(c.id)));
        for (const def of TRENDYOL_DEFAULT_CATEGORIES) {
          if (!existingIds.has(String(def.id))) {
            flattened.push(def);
          }
        }
        const result = flattened.length > 0 ? flattened : TRENDYOL_DEFAULT_CATEGORIES;
        if (result.length > 200) {
          trendyolLiveCategoryCache = { categories: result, timestamp: Date.now() };
        }
        return result;
      })().finally(() => {
        trendyolCategoryFetchPromise = null;
      });
    }
    const categories = await trendyolCategoryFetchPromise;
    res.json(categories);
  } catch (error: any) {
    console.warn("[Trendyol Categories] Falling back to verified TRENDYOL_DEFAULT_CATEGORIES:", error?.message);
    res.json(TRENDYOL_DEFAULT_CATEGORIES);
  }
});

// 7. Get Trendyol Brands
router.get("/trendyol/brands", authenticate, async (req: any, res) => {
  const page = req.query.page || 0;
  const size = req.query.size || 1000;
  try {
    const response = await axios.get(`https://apigw.trendyol.com/integration/product/brands?page=${page}&size=${size}`, {
      headers: { "User-Agent": "LookPrice - SelfIntegration", "Accept": "application/json" }
    });
    res.json(response.data.brands || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
