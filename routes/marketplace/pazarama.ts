import express from "express";
import { pool } from "../../models/db";
import { authenticate, getAuthorizedStoreId } from "../../middleware/auth";
import { IntegrationService } from "../../src/services/IntegrationService";
import { PazaramaService, isPazaramaUuid } from "../../src/services/backend/pazaramaService";
import {
  processMarketplaceOrderLines,
  syncPazaramaOrders,
  testPazaramaConnection,
  testPazaramaConnectionDetailed,
  computeSellableStock,
} from "../../src/services/marketplaceSync";
import { getCanonicalKey, resolveAttributeCanonicalKey } from "../../src/services/crossMarketplaceAttributeMapper";
import { syncMarketplaceOrderTreasury } from "../store/treasurySync";
import {
  checkIsDemoStore,
  parseMarketplaceOrderDate,
  resolveCategoryAttributeValue,
  extractProductMarketplaceImages,
  resolveProductScopedCategoryAttrs,
  IndexedMarketplaceCategory,
  stripCategoryIndexFields,
} from "./shared";
import { formatTurkeyDateYMD, formatTurkeyTimeHMS } from "../../src/utils/turkeyTime";

const router = express.Router();

router.post("/pazarama/unpublish", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const productId = Number(req.body?.productId);
  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz ürün ID." });
  }
  try {
    const [prodRes, storeRes] = await Promise.all([
      pool.query("SELECT id, barcode, sku, pazarama_id, marketplace_data FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]),
      pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId])
    ]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: "Ürün bulunamadı." });
    }
    const p = prodRes.rows[0];
    let mpData = p.marketplace_data || {};
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch { mpData = {}; } }
    if (!mpData.pazarama) mpData.pazarama = {};
    mpData.pazarama.status = "INACTIVE";
    mpData.pazarama.manuallyUnpublished = true;
    mpData.pazarama.unpublishedAt = new Date().toISOString();

    const stRow = storeRes.rows[0] || {};
    let pzDb = stRow.pazarama_settings || {};
    if (typeof pzDb === "string") { try { pzDb = JSON.parse(pzDb); } catch { pzDb = {}; } }
    let br = stRow.branding || {};
    if (typeof br === "string") { try { br = JSON.parse(br); } catch { br = {}; } }
    const pzSettings = { ...(br.pazarama_settings || {}), ...pzDb };

    let apiNote = "";
    const pzCode = String(mpData?.pazarama?.code || p.barcode || p.sku || p.pazarama_id || "").trim();
    if (pzSettings?.apiKey && pzSettings?.apiSecret && pzCode) {
      try {
        const pzService = new PazaramaService(pzSettings);
        const stockRes = await pzService.updateStocks([{ code: pzCode, stockCount: 0 }]);
        apiNote = stockRes.success ? " (Pazarama stoğu 0 olarak güncellendi)" : ` (${stockRes.message})`;
      } catch (apiErr: any) {
        console.warn("[Pazarama Unpublish] Stock 0 push warning:", apiErr?.message || apiErr);
      }
    }

    await pool.query(
      "UPDATE products SET is_pazarama_active = false, marketplace_data = $1 WHERE id = $2 AND store_id = $3",
      [JSON.stringify(mpData), productId, storeId]
    );
    res.json({ success: true, message: `Ürün Pazarama'da yayından kaldırıldı${apiNote}.` });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// --- Pazarama Integration ---

// 1. Save Pazarama Settings
router.post("/pazarama/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const { apiKey, apiSecret, merchantId, commissionRate, defaultCommissionRate, defaultFixedFee, categoryMappings, categoryMappingLabels, categoryAttributes, categoryMarkups, brandMappings } = req.body;

  try {
    const prevRes = await pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (prevRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let prevSettings = prevRes.rows[0]?.pazarama_settings || {};
    if (typeof prevSettings === 'string') { try { prevSettings = JSON.parse(prevSettings); } catch { prevSettings = {}; } }
    let br = prevRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const prevMerged = { ...(br.pazarama_settings || {}), ...prevSettings };

    const finalApiKey = apiKey !== undefined ? String(apiKey).trim() : String(prevMerged.apiKey || "").trim();
    const finalApiSecret = apiSecret !== undefined ? String(apiSecret).trim() : String(prevMerged.apiSecret || "").trim();
    const finalMerchantId = merchantId !== undefined ? String(merchantId).trim() : String(prevMerged.merchantId || "").trim();

    const effectiveComm = defaultCommissionRate !== undefined
      ? Number(defaultCommissionRate)
      : (commissionRate !== undefined ? Number(commissionRate) : (prevMerged.defaultCommissionRate ?? prevMerged.commissionRate ?? 15));

    const settings = {
      ...prevMerged,
      connected: !!(finalApiKey && finalApiSecret),
      apiKey: finalApiKey,
      apiSecret: finalApiSecret,
      merchantId: finalMerchantId,
      commissionRate: effectiveComm,
      defaultCommissionRate: effectiveComm,
      defaultFixedFee: defaultFixedFee !== undefined ? Number(defaultFixedFee) : (prevMerged.defaultFixedFee ?? 20),
      categoryMappings: categoryMappings !== undefined ? categoryMappings : (prevMerged.categoryMappings || {}),
      categoryMappingLabels: categoryMappingLabels !== undefined ? categoryMappingLabels : (prevMerged.categoryMappingLabels || {}),
      categoryAttributes: categoryAttributes !== undefined ? categoryAttributes : (prevMerged.categoryAttributes || {}),
      categoryMarkups: categoryMarkups !== undefined ? categoryMarkups : (prevMerged.categoryMarkups || {}),
      brandMappings: brandMappings !== undefined ? brandMappings : (prevMerged.brandMappings || {})
    };

    br.pazarama_settings = settings;
    await pool.query("UPDATE stores SET pazarama_settings = $1, branding = $2 WHERE id = $3", [settings, br, storeId]);
    import("../../src/services/cronJobs").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get Pazarama Settings
router.get("/pazarama/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const result = await pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = result.rows[0];
    let pz = row?.pazarama_settings || {};
    if (typeof pz === 'string') { try { pz = JSON.parse(pz); } catch(e) { pz = {}; } }
    let br = row?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch(e) { br = {}; } }
    const pzBr = br.pazarama_settings || {};
    res.json({ ...pzBr, ...pz });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

    // Sync Pazarama Orders
router.post("/pazarama/sync", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Pazarama siparişleri senkronize edildi." });
    }

    const storeRes = await pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId]);
    let pzDb = storeRes.rows[0]?.pazarama_settings || {};
    if (typeof pzDb === "string") { try { pzDb = JSON.parse(pzDb); } catch { pzDb = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === "string") { try { br = JSON.parse(br); } catch { br = {}; } }
    const settings: any = { ...(br.pazarama_settings || {}), ...pzDb };

    if (!settings || !settings.apiKey || !settings.apiSecret) {
      return res.status(400).json({ error: "Pazarama API bilgileri eksik" });
    }

    const pzOrders = await syncPazaramaOrders(pool, storeId, settings);

    let syncedCount = 0;
    for (const order of pzOrders) {
      const orderId = order.orderNumber || order.id;
      const pzRawStatus = String(order.orderStatus || order.statusName || order.status || "New").trim();
      const pzStatusLower = pzRawStatus.toLowerCase();
      const isPzCancelled =
        pzStatusLower.includes("cancel") ||
        pzStatusLower.includes("iptal") ||
        pzStatusLower.includes("return") ||
        pzStatusLower.includes("iade") ||
        pzStatusLower.includes("reject") ||
        pzStatusLower.includes("refund");
      const pzOrderDate = parseMarketplaceOrderDate(order.orderDate || order.createdDate);
      const totalAmount = parseFloat(order.totalAmount || order.grandTotal || 0) || 0;
      const invoiceNumber = `PZ-${orderId}`;
      const customerName = order.customerName || order.recipientName || "Pazarama Müşterisi";

      const existing = await pool.query(
        "SELECT id, sale_id, sales_invoice_id, status FROM pazarama_orders WHERE store_id = $1 AND pazarama_order_id = $2",
        [storeId, orderId]
      );
      if (existing.rows.length === 0) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");

          let customerId = null;
          const customerEmail = order.customerEmail || `${orderId}@pazarama.com`;

          const rawCustName4 = (customerName || '').trim();
          const nameParts4 = rawCustName4.split(' ');
          const surname4 = nameParts4.length > 1 ? nameParts4.pop()! : '';
          const firstName4 = nameParts4.join(' ') || rawCustName4;

          const custRes = await client.query("SELECT id FROM customers WHERE store_id = $1 AND email = $2", [storeId, customerEmail]);
          if (custRes.rows.length > 0) {
            customerId = custRes.rows[0].id;
          } else {
            const newCust = await client.query(
              `INSERT INTO customers (store_id, email, password, full_name, name, surname, phone, address) 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
               ON CONFLICT (store_id, email) DO UPDATE SET 
                 full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                 name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
                 surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
                 phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
                 address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address)
               RETURNING id`,
              [storeId, customerEmail, 'marketplace_user', rawCustName4, firstName4, surname4, order.customerPhone || '', order.deliveryAddress || '']
            );
            customerId = newCust.rows[0]?.id;
          }

          const saleRes = await client.query(
            "INSERT INTO sales (store_id, total_amount, currency, status, customer_name, customer_id, payment_method, notes, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id",
            [storeId, totalAmount, 'TRY', isPzCancelled ? 'cancelled' : 'completed', customerName, customerId, 'Pazarama Satış', `Pazarama Siparişi: ${orderId}`, pzOrderDate]
          );
          const saleId = saleRes.rows[0].id;

          const orderItems = order.orderItems || order.items || [];
          const mappedLines = orderItems.map((l: any) => ({
            name: l.productName,
            quantity: Number(l.quantity) || 1,
            price: Number(l.unitPrice || l.price) || 0,
            barcode: l.barcode,
            sku: l.merchantSku || l.sku,
            taxRate: Number(l.taxRate ?? l.vatRate ?? 20)
          }));

          const grandTotal = Math.round(totalAmount * 100) / 100;
          let subtotal = 0;
          let taxAmount = 0;
          if (mappedLines.length > 0) {
            for (const ml of mappedLines) {
              const lineGross = ml.price * ml.quantity;
              const lineNet = lineGross / (1 + ml.taxRate / 100);
              subtotal += lineNet;
              taxAmount += (lineGross - lineNet);
            }
            subtotal = Math.round(subtotal * 100) / 100;
            taxAmount = Math.round((grandTotal - subtotal) * 100) / 100;
          } else {
            subtotal = Math.round((grandTotal / 1.20) * 100) / 100;
            taxAmount = Math.round((grandTotal - subtotal) * 100) / 100;
          }

          const pzInvoiceDateYmd = formatTurkeyDateYMD(pzOrderDate);
          const pzInvoiceTimeHms = formatTurkeyTimeHMS(pzOrderDate);
          const invoiceRes = await client.query(
            "INSERT INTO sales_invoices (store_id, customer_id, sale_id, invoice_number, invoice_date, invoice_time, total_amount, tax_amount, grand_total, currency, payment_method, notes, invoice_type, status, is_tax_inclusive, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING id",
            [storeId, customerId, saleId, invoiceNumber, pzInvoiceDateYmd, pzInvoiceTimeHms, subtotal, taxAmount, grandTotal, 'TRY', 'Pazarama Satış', `Pazarama Siparişi: ${orderId}`, 'marketplace', isPzCancelled ? 'cancelled' : 'completed', true, pzOrderDate]
          );
          const salesInvoiceId = invoiceRes.rows[0].id;

          if (mappedLines.length > 0 && !isPzCancelled) {
            await processMarketplaceOrderLines(client, storeId, saleId, salesInvoiceId, mappedLines, 'Pazarama', orderId, customerName, invoiceNumber);
          } else {
            await client.query(
              "INSERT INTO sales_invoice_items (sales_invoice_id, product_name, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7)",
              [salesInvoiceId, `Pazarama Sipariş Kalemi (${orderId})`, 1, grandTotal, 20, taxAmount, subtotal]
            );
          }

          await client.query(
            "INSERT INTO pazarama_orders (store_id, pazarama_order_id, sale_id, sales_invoice_id, status, order_data) VALUES ($1, $2, $3, $4, $5, $6)",
            [storeId, orderId, saleId, salesInvoiceId, pzRawStatus, order]
          );

          await client.query("COMMIT");
          try {
            await syncMarketplaceOrderTreasury(pool, {
              storeId,
              platform: "pazarama",
              salesInvoiceId,
              saleId,
              orderNumber: String(orderId),
              invoiceNumber,
              amount: grandTotal,
              currency: "TRY",
              customerName,
              date: pzOrderDate,
              status: isPzCancelled ? "cancelled" : "completed",
              notes: `Pazarama Siparişi: ${orderId}`,
            });
          } catch (trErr: any) {
            console.warn(`[Pazarama Sync] Treasury sync warning for #${orderId}:`, trErr?.message || trErr);
          }
          syncedCount++;
        } catch (e) {
          await client.query("ROLLBACK");
          console.error("Pazarama Order Sync Error:", e);
        } finally {
          client.release();
        }
      } else {
        const exRow = existing.rows[0];
        await pool.query(
          "UPDATE pazarama_orders SET status = $1, order_data = $2 WHERE id = $3",
          [pzRawStatus, order, exRow.id]
        );
        if (isPzCancelled) {
          if (exRow.sales_invoice_id) {
            await pool.query("UPDATE sales_invoices SET status = 'cancelled' WHERE id = $1 AND store_id = $2", [exRow.sales_invoice_id, storeId]);
          }
          if (exRow.sale_id) {
            const saleCheck = await pool.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [exRow.sale_id, storeId]);
            const wasSaleCancelled = ['cancelled', 'iptal', 'canceled'].includes(String(saleCheck.rows[0]?.status || '').toLowerCase().trim());
            await pool.query(
              "UPDATE sales SET status = 'cancelled', cancellation_reason = COALESCE(cancellation_reason, 'Pazarama Sipariş İptali/İadesi') WHERE id = $1 AND store_id = $2",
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
            platform: "pazarama",
            salesInvoiceId: exRow.sales_invoice_id,
            saleId: exRow.sale_id,
            orderNumber: String(orderId),
            invoiceNumber,
            amount: totalAmount,
            currency: "TRY",
            customerName,
            date: pzOrderDate,
            status: isPzCancelled ? "cancelled" : "completed",
            notes: `Pazarama Siparişi: ${orderId}`,
          });
        } catch (trErr: any) {
          console.warn(`[Pazarama Sync] Treasury update sync warning for #${orderId}:`, trErr?.message || trErr);
        }
      }
    }
      
    const newSettings = { ...settings, last_sync: new Date().toISOString() };
    await pool.query("UPDATE stores SET pazarama_settings = $1 WHERE id = $2", [newSettings, storeId]);
    
    if (syncedCount > 0) {
      return res.json({ success: true, count: syncedCount });
    }

    res.json({ success: true, count: 0, message: "Gerçek API bağlantısı için geçerli anahtarlar gereklidir." });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Pazarama siparişleri senkronize edildi." });
    }
    await IntegrationService.logIntegrationError(storeId, 'Pazarama', 'Sync All Orders', error);
    res.status(500).json({ error: "Pazarama siparişleri senkronize edilemedi." });
  }
});

router.post("/pazarama/test", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Pazarama bağlantısı başarılı." });
    }
    const storeRes = await pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId]);
    let pzDb = storeRes.rows[0]?.pazarama_settings || {};
    if (typeof pzDb === 'string') { try { pzDb = JSON.parse(pzDb); } catch { pzDb = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    let settings: any = { ...(br.pazarama_settings || {}), ...pzDb };

    if (req.body && (req.body.apiKey || req.body.apiSecret || req.body.merchantId)) {
      settings = {
        ...settings,
        apiKey: String(req.body.apiKey || settings.apiKey || "").trim(),
        apiSecret: String(req.body.apiSecret || settings.apiSecret || "").trim(),
        merchantId: String(req.body.merchantId || settings.merchantId || "").trim(),
      };
    }

    if (!settings || !settings.apiKey || !settings.apiSecret) {
      return res.status(400).json({ error: "Pazarama Client ID (API Key) ve Client Secret bilgileri eksik." });
    }
    const result = await testPazaramaConnectionDetailed(settings);
    res.json(result);
  } catch (error: any) { 
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Pazarama bağlantısı başarılı." });
    }
    res.status(500).json({ success: false, error: error.message }); 
  }
});
router.post("/pazarama/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch (e) { br = {}; } }
    delete br.pazarama_settings;
    await pool.query("UPDATE stores SET pazarama_settings = '{}', branding = $1 WHERE id = $2", [br, storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Publish Product to Pazarama (Official OAuth2 POST /product/create)
router.post("/pazarama/publish", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"]);
  const productId = Number(req.body?.productId || req.query?.productId);

  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz veya eksik ürün ID." });
  }

  try {
    // 1. Get Integration Settings and Store Branding
    const storeRes = await pool.query("SELECT pazarama_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0] || {};
    let pzDb = storeRow?.pazarama_settings || {};
    if (typeof pzDb === "string") { try { pzDb = JSON.parse(pzDb); } catch { pzDb = {}; } }
    let branding = storeRow?.branding || {};
    if (typeof branding === "string") { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.pazarama_settings || {}), ...pzDb };

    if (!settings || !settings.apiKey || !settings.apiSecret) {
      return res.status(400).json({ error: "Pazarama API (Client ID / Client Secret) bilgileri yapılandırılmamış. Lütfen Ayarlar > E-Mağazalar sekmesinden bağlayın." });
    }

    // 2. Fetch Local Product Data
    const productRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    if (productRes.rows.length === 0) {
      return res.status(404).json({ error: "Ürün bulunamadı veya bu mağazaya ait değil." });
    }

    const product = productRes.rows[0];

    if (String(product.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(product.category || "").trim())) {
      return res.status(400).json({ error: `"${product.name}" bir Hizmet/Servis kalemi olduğu için e-Mağaza (Pazarama) listelerine eklenemez.` });
    }

    const sellablePzStock = computeSellableStock(product.stock_quantity, product.reserved_stock);
    if (Number(product.price || 0) <= 0 || sellablePzStock <= 0) {
      const reasons = [];
      if (Number(product.price || 0) <= 0) reasons.push("fiyatı 0₺");
      if (sellablePzStock <= 0) reasons.push(Number(product.reserved_stock || 0) > 0 ? "tüm stok rezerveli (satılabilir 0)" : "stoğu yetersiz (0/negatif)");
      return res.status(400).json({ error: `"${product.name}" ürününün ${reasons.join(" ve ")} olduğu için Pazarama'da satışa açılamaz. Lütfen fiyat ve stoğu güncelleyin.` });
    }

    // 3. Resolve Leaf Category GUID (Strict subcategory-first priority, never Number(...)!)
    const mappings = settings.categoryMappings || {};
    const extractMappedId = (val: any): string => {
      if (val === null || val === undefined) return "";
      if (typeof val === "object") return String(val.pazarama || val.id || val.categoryId || "").trim();
      return String(val).trim();
    };
    const cat1 = String(product.category || "").trim();
    const sub1 = String(product.sub_category || "").trim();
    const cat2 = String(product.category_2 || "").trim();
    const sub2 = String(product.sub_category_2 || "").trim();

    const candidateKeys = [
      cat1 && sub1 ? `${cat1} > ${sub1}` : "",
      cat1 && sub1 ? `${cat1}>${sub1}` : "",
      sub1,
      cat2 && sub2 ? `${cat2} > ${sub2}` : "",
      cat2 && sub2 ? `${cat2}>${sub2}` : "",
      sub2,
      cat1,
      cat2
    ].filter(Boolean);

    let pzCategoryId = "";
    for (const k of candidateKeys) {
      const found = extractMappedId(mappings[k]);
      if (found) {
        pzCategoryId = found;
        break;
      }
    }

    if (!pzCategoryId) {
      return res.status(400).json({
        error: `"${cat1}${sub1 ? ` > ${sub1}` : ""}" kategorisi için Pazarama yaprak kategori eşleştirmesi yapılmamış. Lütfen "Kategori & Nitelik Eşle" ekranından Pazarama alt kategorisini eşleştirin.`
      });
    }

    if (!isPazaramaUuid(pzCategoryId)) {
      return res.status(400).json({
        error: `Seçili Pazarama kategori ID'si ("${pzCategoryId}") eski/geçersiz formatta. Pazarama canlı yaprak kategorileri UUID formatındadır — lütfen "Kategori & Nitelik Eşle > Pazarama" ekranından güncel yaprak kategoriyi yeniden seçin.`
      });
    }

    // 4. Price Calculation Logic (Currency Conversion + Pazarama Commission & Fixed Fee Markup)
    let webPriceTRY = parseFloat(product.price || "0");
    const currency = String(product.currency || "TRY").toUpperCase();
    if (currency !== "TRY" && currency !== "TL") {
      const rates = { ...(branding.currency_rates || {}), ...(storeRow.currency_rates || {}) };
      const rate = Number(rates[currency] || 1);
      if (rate > 1) {
        webPriceTRY = webPriceTRY * rate;
      }
    }

    const { N11Service } = await import("../../src/services/backend/n11Service");
    const finalPriceTRY = N11Service.calculateMarketplacePrice(webPriceTRY, product.category, product.sub_category, settings);
    const listPrice = Math.round(finalPriceTRY * 100) / 100;
    const salePrice = listPrice;

    // 5. Initialize Official OAuth2 PazaramaService & Resolve Brand GUID
    const pzService = new PazaramaService(settings);
    let mpData = product.marketplace_data || {};
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch { mpData = {}; } }
    const pzMpAttrs = mpData?.pazarama?.attributes || {};

    const brandCandidate = String(product.brand || pzMpAttrs.brand || pzMpAttrs.Marka || "").trim();
    const resolvedBrandId = await pzService.resolveBrandId(brandCandidate, settings.brandMappings);
    if (!resolvedBrandId) {
      return res.status(400).json({
        error: brandCandidate
          ? `"${brandCandidate}" markası Pazarama marka listesinde bulunamadı. Lütfen ürün markasını Pazarama'da tanımlı bir marka adıyla güncelleyin.`
          : "Pazarama'da ürün açmak için geçerli bir Marka bilgisi zorunludur. Lütfen ürüne marka ekleyin."
      });
    }

    // 6. Resolve Category Attributes (Per-Subcategory Isolated Settings + Product Attributes + Live Schema Matching)
    const scopedCatAttrs = resolveProductScopedCategoryAttrs(settings.categoryAttributes, product, pzCategoryId);
    const mergedAttrInputs: Record<string, any> = {
      ...scopedCatAttrs,
      ...(mpData?.attributes || {}),
      ...pzMpAttrs
    };

    const inferPazaramaProductAttrValue = (attrNameRaw: string): string => {
      const lower = String(attrNameRaw || "").toLocaleLowerCase("tr-TR").trim();
      const firstVarPz = Array.isArray(product?.variants) && product.variants.length > 0 ? product.variants[0] : null;
      if (lower.includes("marka") || lower === "brand") {
        return String(product.brand || mpData?.attributes?.Marka || "").trim();
      }
      if (lower.includes("renk") || lower.includes("color")) {
        return String(product.color || mpData?.attributes?.Renk || firstVarPz?.color_name || firstVarPz?.color || "").trim();
      }
      if (lower.includes("garanti süresi") || lower.includes("garanti suresi")) {
        return String(product.warranty_months || mpData?.attributes?.GarantiSuresi || "24").trim();
      }
      if (lower.includes("garanti tipi") || lower.includes("garanti türü")) {
        return String(product.warranty_type || mpData?.attributes?.GarantiTipi || "Resmi Distribütör Garantili").trim();
      }
      if (lower.includes("menşei") || lower.includes("mensei") || lower.includes("üretim yeri")) {
        return String(product.origin_country || mpData?.attributes?.Mensei || "TR").trim();
      }
      if (lower.includes("materyal") || lower.includes("malzeme")) {
        return String(product.material || mpData?.attributes?.Materyal || "").trim();
      }
      if (lower === "beden" || lower.includes("boyut") || lower.includes("ölçü")) {
        return String(product.size || firstVarPz?.size || "").trim();
      }
      return "";
    };

    const matchPazaramaEnumOptionId = (schemaAttr: { name: string; values: Array<{ id: string; value: string }> }, candidateStr: string): string => {
      if (!candidateStr) return "";
      const prefixToken = candidateStr.includes(":") ? candidateStr.split(":")[0].trim() : candidateStr.trim();
      if (isPazaramaUuid(prefixToken)) {
        return prefixToken;
      }
      const vals = schemaAttr.values || [];
      if (vals.length === 0) return "";
      const targetLower = candidateStr.toLocaleLowerCase("tr-TR").trim();
      const attrLower = String(schemaAttr.name || "").toLocaleLowerCase("tr-TR");

      // 1. Exact case-insensitive match
      const exactVal = vals.find((v) => v.value.toLocaleLowerCase("tr-TR").trim() === targetLower);
      if (exactVal) return exactVal.id;

      // 2. Warranty duration synonyms (e.g. "24" <-> "24 Ay" <-> "2 Yıl")
      if (attrLower.includes("garanti süresi") || attrLower.includes("garanti suresi")) {
        const months = parseInt(targetLower.replace(/[^0-9]/g, ""), 10);
        if (!isNaN(months)) {
          const years = Math.round(months / 12);
          const warMatch = vals.find((v) => {
            const vl = v.value.toLocaleLowerCase("tr-TR");
            return vl.includes(`${months} ay`) || (years > 0 && vl.includes(`${years} yıl`)) || vl === String(months);
          });
          if (warMatch) return warMatch.id;
        }
      }

      // 3. Origin country synonyms (e.g. "TR" <-> "Türkiye", "CN" <-> "Çin")
      if (attrLower.includes("menşei") || attrLower.includes("mensei")) {
        if (targetLower === "tr" || targetLower.includes("türk")) {
          const trMatch = vals.find((v) => {
            const vl = v.value.toLocaleLowerCase("tr-TR").trim();
            return vl === "tr" || vl === "türkiye" || vl.includes("türkiye");
          });
          if (trMatch) return trMatch.id;
        }
        if (targetLower === "cn" || targetLower.includes("çin")) {
          const cnMatch = vals.find((v) => {
            const vl = v.value.toLocaleLowerCase("tr-TR").trim();
            return vl === "cn" || vl === "çin" || vl.includes("çin");
          });
          if (cnMatch) return cnMatch.id;
        }
      }

      // 4. Substring match
      const partialVal = vals.find(
        (v) => v.value.toLocaleLowerCase("tr-TR").includes(targetLower) || targetLower.includes(v.value.toLocaleLowerCase("tr-TR"))
      );
      if (partialVal) return partialVal.id;

      return "";
    };

    const liveSchema = await pzService.getCategoryAttributes(pzCategoryId).catch(() => []);
    const sourceCanonMapPz = new Map<string, any>();
    for (const [k, rawV] of Object.entries(mergedAttrInputs)) {
      if (rawV === undefined || rawV === null || rawV === "") continue;
      const ck = resolveAttributeCanonicalKey(k);
      if (ck && !sourceCanonMapPz.has(ck)) sourceCanonMapPz.set(ck, rawV);
    }

    const resolvedAttributes: Array<{ attributeId: string; attributeValueId: string }> = [];
    const missingRequiredNames: string[] = [];

    for (const schemaAttr of liveSchema) {
      const schemaCanon = resolveAttributeCanonicalKey(schemaAttr.id, schemaAttr.name);
      const schemaNameCanon = getCanonicalKey(schemaAttr.name || "");
      const rawInput = mergedAttrInputs[schemaAttr.id] !== undefined
        ? mergedAttrInputs[schemaAttr.id]
        : mergedAttrInputs[schemaAttr.name] !== undefined
        ? mergedAttrInputs[schemaAttr.name]
        : (schemaCanon && sourceCanonMapPz.get(schemaCanon)) || (schemaNameCanon && sourceCanonMapPz.get(schemaNameCanon));

      let resolvedStr = resolveCategoryAttributeValue(rawInput, product);
      if (!resolvedStr) {
        resolvedStr = inferPazaramaProductAttrValue(schemaAttr.name);
      }

      const matchedValueId = matchPazaramaEnumOptionId(schemaAttr, resolvedStr);

      if (matchedValueId) {
        resolvedAttributes.push({ attributeId: schemaAttr.id, attributeValueId: matchedValueId });
      } else if (schemaAttr.mandatory) {
        missingRequiredNames.push(schemaAttr.name);
      }
    }

    if (missingRequiredNames.length > 0) {
      return res.status(400).json({
        error: `Pazarama kategorisi için zorunlu özellikler eksik: ${missingRequiredNames.join(", ")}. Lütfen "Kategori & Nitelik Eşle > Pazarama > Özellikler" bölümünden bu alanları doldurun.`
      });
    }

    // 7. Build Official Pazarama `POST /product/create` Payload
    const productCode = String(product.barcode || product.sku || `PRD-${product.id}`).trim();
    const stockCode = String(product.sku || productCode).trim();
    const pazaramaImages = extractProductMarketplaceImages(product, req, {
      maxCount: 8,
      mpData,
    });

    if (pazaramaImages.length === 0) {
      return res.status(400).json({
        error: `"${product.name}" ürününde Pazarama'ya gönderilecek geçerli bir ürün görseli (HTTPS URL) bulunamadı.`
      });
    }

    const validVatRates = [0, 1, 10, 20];
    const rawVat = Math.round(Number(product.tax_rate ?? 20));
    const vatRate = validVatRates.includes(rawVat) ? rawVat : 20;

    const createItem = {
      code: productCode,
      name: String(product.name || "").trim().slice(0, 100),
      displayName: String(product.name || "").trim().slice(0, 250),
      description: String(product.description || product.name || "").trim(),
      brandId: resolvedBrandId,
      categoryId: pzCategoryId,
      stockCount: sellablePzStock,
      stockCode,
      groupCode: stockCode,
      listPrice,
      salePrice,
      vatRate,
      desi: Number(product.desi || mpData?.pazarama?.desi || 1) || 1,
      images: pazaramaImages.map((imageUrl) => ({ imageUrl })),
      attributes: resolvedAttributes
    };

    const createRes = await pzService.createProducts([createItem]);

    if (createRes.success) {
      try {
        await pool.query(`
          ALTER TABLE products ADD COLUMN IF NOT EXISTS pazarama_id VARCHAR(100);
          ALTER TABLE products ADD COLUMN IF NOT EXISTS is_pazarama_active BOOLEAN DEFAULT FALSE;
          ALTER TABLE products ADD COLUMN IF NOT EXISTS pazarama_last_error TEXT;
        `);
        if (!mpData.pazarama) mpData.pazarama = {};
        mpData.pazarama = {
          ...mpData.pazarama,
          status: "ACTIVE",
          code: productCode,
          batchRequestId: createRes.batchRequestId || null,
          categoryId: pzCategoryId,
          brandId: resolvedBrandId,
          price: salePrice,
          lastSync: new Date().toISOString()
        };
        await pool.query(
          "UPDATE products SET pazarama_id = $1, is_pazarama_active = TRUE, pazarama_last_error = NULL, marketplace_data = $2 WHERE id = $3 AND store_id = $4",
          [productCode, JSON.stringify(mpData), productId, storeId]
        );
      } catch (dbErr) {
        console.warn("Pazarama DB Update Warning (non-fatal):", dbErr);
      }

      return res.json({
        success: true,
        message: createRes.message,
        pazaramaCode: productCode,
        batchRequestId: createRes.batchRequestId || null
      });
    } else {
      try {
        await pool.query("UPDATE products SET pazarama_last_error = $1 WHERE id = $2 AND store_id = $3", [createRes.message, productId, storeId]);
      } catch {}

      return res.status(400).json({
        success: false,
        error: createRes.message,
        details: createRes.raw
      });
    }
  } catch (error: any) {
    const errMsg = error?.response?.data?.userMessage || error?.response?.data?.message || error?.message || "Pazarama'ya ürün aktarılırken hata oluştu.";
    console.error("Pazarama Publish Error:", errMsg);
    try {
      await pool.query("UPDATE products SET pazarama_last_error = $1 WHERE id = $2 AND store_id = $3", [errMsg, productId, storeId]);
    } catch {}
    res.status(400).json({ success: false, error: errMsg });
  }
});

// Global pre-indexed cache for Pazarama live leaf categories (`GET /category/getCategoryTree`)
let pzLiveCategoryCache: { categories: IndexedMarketplaceCategory[]; byId: Map<string, IndexedMarketplaceCategory>; timestamp: number } | null = null;
let pzCategoryFetchPromise: Promise<{ categories: IndexedMarketplaceCategory[]; isLive: boolean; liveError?: string }> | null = null;

async function resolveStorePazaramaSettings(storeId?: number): Promise<any> {
  if (!storeId) return {};
  const storeRes = await pool.query("SELECT pazarama_settings, branding FROM stores WHERE id = $1", [storeId]);
  const row = storeRes.rows[0] || {};
  let pzDb = row.pazarama_settings || {};
  if (typeof pzDb === "string") { try { pzDb = JSON.parse(pzDb); } catch { pzDb = {}; } }
  let br = row.branding || {};
  if (typeof br === "string") { try { br = JSON.parse(br); } catch { br = {}; } }
  return { ...(br?.pazarama_settings || {}), ...pzDb };
}

async function getMergedPazaramaCategories(storeId?: number): Promise<{ categories: IndexedMarketplaceCategory[]; isLive: boolean; liveError?: string }> {
  const { PAZARAMA_DEFAULT_CATEGORIES, detectCategorySector, normalizeCategoryText } = await import("../../src/data/marketplaceCategoriesData");

  const indexCategory = (c: any): IndexedMarketplaceCategory => {
    const id = c.id ?? c.categoryId;
    const paths = Array.isArray(c.paths) ? c.paths : (c.displayName ? String(c.displayName).split(" > ") : []);
    const name = String(c.name || c.displayName || "");
    const displayName = String(c.displayName || (paths.length > 0 ? paths.join(" > ") : name));
    const idStr = String(id ?? "");
    return {
      id,
      name,
      displayName,
      paths,
      leaf: c.leaf !== false,
      available: c.isActive !== false && c.available !== false,
      status: "ACTIVE",
      sector: c.sector || detectCategorySector(name || displayName, paths),
      _normName: normalizeCategoryText(name),
      _normFull: normalizeCategoryText(`${name} ${displayName} ${paths.join(" ")}`),
      _idStr: idStr
    };
  };

  // Fresh live cache (> 100 real leaf categories, < 2 hours old)
  if (pzLiveCategoryCache && (Date.now() - pzLiveCategoryCache.timestamp) < 7_200_000 && pzLiveCategoryCache.categories.length > 100) {
    return { categories: pzLiveCategoryCache.categories, isLive: true };
  }

  if (pzCategoryFetchPromise) {
    return pzCategoryFetchPromise;
  }

  pzCategoryFetchPromise = (async () => {
    let liveError: string | undefined;

    if (storeId) {
      try {
        const settings = await resolveStorePazaramaSettings(storeId);
        if (settings?.apiKey && settings?.apiSecret) {
          const pzService = new PazaramaService(settings);
          const leafNodes = await pzService.getLeafCategories();
          if (leafNodes.length > 0) {
            const indexed = leafNodes.map(indexCategory);
            const byId = new Map<string, IndexedMarketplaceCategory>();
            for (const item of indexed) byId.set(item._idStr, item);
            pzLiveCategoryCache = { categories: indexed, byId, timestamp: Date.now() };
            return { categories: indexed, isLive: true };
          }
        } else {
          liveError = "Pazarama Client ID / Client Secret girilmediği için canlı yaprak kategoriler çekilemedi.";
        }
      } catch (err: any) {
        liveError = err?.message || "Pazarama canlı kategori ağacı çekilemedi.";
        console.warn("[Pazarama Categories] Live API fetch warning:", liveError);
      }
    }

    return {
      categories: PAZARAMA_DEFAULT_CATEGORIES.map(indexCategory),
      isLive: false,
      liveError
    };
  })().finally(() => {
    pzCategoryFetchPromise = null;
  });

  return pzCategoryFetchPromise;
}

// 4. Get Pazarama Leaf Categories (Official OAuth2 `GET /category/getCategoryTree` with 2h cache)
router.get("/pazarama/categories", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query?.storeId);
  const sector = req.query.sector;

  try {
    const { categories: allCats, isLive, liveError } = await getMergedPazaramaCategories(storeId);
    let result = allCats;
    if (sector && sector !== "all") {
      result = result.filter((c) => c.sector === sector);
    }

    res.json({
      success: true,
      categories: result.map(stripCategoryIndexFields),
      total: result.length,
      source: isLive ? "live_api_cache" : "fallback_catalog",
      requiresCredentials: !isLive,
      warning: liveError || null
    });
  } catch (error: any) {
    res.status(500).json({ error: "Pazarama kategorileri çekilemedi: " + error.message });
  }
});

// 4b. Pazarama Leaf Category Search & Batch ID Lookup (Multi-Word Turkish Token Search)
router.get("/pazarama/categories/search", authenticate, async (req: any, res) => {
  const q = String(req.query.q || "").trim();
  const idsParam = String(req.query.ids || "").trim();
  const storeId = getAuthorizedStoreId(req, req.query?.storeId);

  try {
    const { normalizeCategoryText, scoreCategorySearchMatch } = await import("../../src/data/marketplaceCategoriesData");
    const { categories: allCategories, isLive } = await getMergedPazaramaCategories(storeId);

    if (idsParam) {
      const requestedIds = new Set(idsParam.split(",").map((id) => id.trim()).filter(Boolean));
      const found: any[] = [];
      if (pzLiveCategoryCache?.byId) {
        for (const id of requestedIds) {
          const hit = pzLiveCategoryCache.byId.get(id);
          if (hit) found.push(stripCategoryIndexFields(hit));
        }
      } else {
        for (const c of allCategories) {
          if (requestedIds.has(c._idStr)) found.push(stripCategoryIndexFields(c));
        }
      }
      return res.json({ success: true, categories: found, total: found.length, source: isLive ? "live_api_cache" : "fallback_catalog" });
    }

    if (!q) {
      return res.json({
        success: true,
        categories: allCategories.slice(0, 100).map(stripCategoryIndexFields),
        total: allCategories.length,
        source: isLive ? "live_api_cache" : "fallback_catalog"
      });
    }

    const normQ = normalizeCategoryText(q);
    const tokens = normQ.split(" ").filter((t: string) => t.length > 0);
    const scored: { cat: IndexedMarketplaceCategory; score: number }[] = [];
    for (let i = 0; i < allCategories.length; i++) {
      const c = allCategories[i];
      const score = scoreCategorySearchMatch(c._normName, c._normFull, c._idStr, q, normQ, tokens);
      if (score > 0) scored.push({ cat: c, score });
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.cat.displayName || a.cat.name).localeCompare(b.cat.displayName || b.cat.name, "tr");
    });

    res.json({
      success: true,
      categories: scored.slice(0, 100).map((s) => stripCategoryIndexFields(s.cat)),
      total: scored.length,
      source: isLive ? "live_api_cache" : "fallback_catalog"
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4c. Get Pazarama Leaf Category Attributes (Official OAuth2 `GET /category/getCategoryWithAttributes?Id=`)
router.get("/pazarama/categories/:categoryId/attributes", authenticate, async (req: any, res) => {
  const categoryId = String(req.params.categoryId || "").trim();
  const storeId = getAuthorizedStoreId(req, req.query?.storeId);

  try {
    const settings = await resolveStorePazaramaSettings(storeId);
    if (!settings?.apiKey || !settings?.apiSecret) {
      return res.json({
        success: true,
        attributes: [],
        source: "missing_credentials",
        warning: "Pazarama canlı kategori özelliklerini çekmek için Client ID ve Client Secret bilgilerini girin."
      });
    }

    if (!isPazaramaUuid(categoryId)) {
      return res.json({
        success: true,
        attributes: [],
        source: "non_uuid_category",
        warning: "Seçili kategori eski/varsayılan kategori kimliği içeriyor. Lütfen güncel Pazarama yaprak kategorisini seçin."
      });
    }

    const pzService = new PazaramaService(settings);
    const attributes = await pzService.getCategoryAttributes(categoryId);
    res.json({
      success: true,
      attributes,
      total: attributes.length,
      source: "live_pazarama_api"
    });
  } catch (error: any) {
    console.warn(`[Pazarama Attributes] Failed for category ${categoryId}:`, error?.message || error);
    res.status(200).json({
      success: false,
      attributes: [],
      source: "error_fallback",
      error: error?.message || "Pazarama kategori özellikleri çekilemedi."
    });
  }
});

// 5. Get Pazarama Brands (Official OAuth2 `GET /brand/getBrands`)
router.get("/pazarama/brands", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query?.storeId);
  const name = req.query.name ? String(req.query.name) : undefined;
  const page = req.query.page ? Number(req.query.page) : 1;
  const size = req.query.size ? Number(req.query.size) : 100;

  try {
    const settings = await resolveStorePazaramaSettings(storeId);
    if (!settings?.apiKey || !settings?.apiSecret) {
      return res.status(400).json({ error: "Pazarama API (Client ID / Client Secret) ayarları eksik." });
    }

    const pzService = new PazaramaService(settings);
    const brands = await pzService.getBrands({ name, page, size });
    res.json(brands);
  } catch (error: any) {
    const msg = error?.message || "Pazarama markaları çekilemedi.";
    res.status(400).json({ error: "Pazarama Markaları çekilemedi: " + msg.substring(0, 200) });
  }
});

export default router;
