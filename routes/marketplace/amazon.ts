import express from "express";
import axios from "axios";
import { pool } from "../../models/db";
import { authenticate, getAuthorizedStoreId } from "../../middleware/auth";
import { IntegrationService } from "../../src/services/IntegrationService";
import { AmazonService } from "../../src/services/backend/amazonService";
import { syncMarketplaceOrderTreasury } from "../store/treasurySync";
import { processMarketplaceOrderLines, computeSellableStock } from "../../src/services/marketplaceSync";
import { checkIsDemoStore } from "./shared";

const router = express.Router();

// Amazon SP-API Constants for Turkey
const AMAZON_TR_MARKETPLACE_ID = "A33AVAJ2PDY3EV";
const AMAZON_AUTH_ENDPOINT = "https://sellercentral.amazon.com.tr/apps/authorize/consent";
const AMAZON_TOKEN_ENDPOINT = "https://api.amazon.com/auth/o2/token";
const AMAZON_API_ENDPOINT = "https://sellingpartnerapi-eu.amazon.com";
const DEFAULT_LOOKPRICE_AMAZON_APP_ID = "amzn1.sp.solution.d6950e6e-a94f-4d43-a258-a6e0cbd2d3e9";

async function getCentralAmazonCredentials() {
  let appId = process.env.AMAZON_APP_ID || DEFAULT_LOOKPRICE_AMAZON_APP_ID;
  let clientId = process.env.AMAZON_CLIENT_ID || "";
  let clientSecret = process.env.AMAZON_CLIENT_SECRET || "";

  if (!clientId || !clientSecret) {
    try {
      const res = await pool.query(
        `SELECT amazon_settings FROM stores 
         WHERE amazon_settings->>'clientId' IS NOT NULL 
           AND amazon_settings->>'clientId' != '' 
           AND amazon_settings->>'clientSecret' IS NOT NULL 
           AND amazon_settings->>'clientSecret' != ''
         ORDER BY CASE WHEN id = 2 THEN 0 ELSE 1 END, id ASC LIMIT 1`
      );
      const master = res.rows[0]?.amazon_settings;
      if (master) {
        if (!clientId && master.clientId) clientId = String(master.clientId).trim();
        if (!clientSecret && master.clientSecret) clientSecret = String(master.clientSecret).trim();
        if (master.appId) appId = String(master.appId).trim();
      }
    } catch (e) {
      // ignore fallback query error
    }
  }

  return { appId, clientId, clientSecret };
}

// 1. Get Amazon Auth URL
router.get("/amazon/auth-url", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const storeRes = await pool.query("SELECT slug, amazon_settings FROM stores WHERE id = $1", [storeId]);
  const storeSettings = storeRes.rows[0]?.amazon_settings || {};
  const slug = storeRes.rows[0]?.slug || "store";
  const central = await getCentralAmazonCredentials();
  const appId = storeSettings.appId || central.appId || DEFAULT_LOOKPRICE_AMAZON_APP_ID;

  const state = Buffer.from(JSON.stringify({ storeId, slug })).toString('base64');
  const authUrl = `${AMAZON_AUTH_ENDPOINT}?application_id=${encodeURIComponent(appId)}&state=${encodeURIComponent(state)}&version=beta`;
  
  res.json({ url: authUrl, appId });
});

// 2. Save Amazon Settings (Manual or Central OAuth)
router.post("/amazon/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const { appId, clientId, clientSecret, refreshToken, sellerId, categoryMappings, categoryMappingLabels, categoryAttributes, categoryMarkups, defaultCommissionRate, defaultFixedFee, isSandbox } = req.body;

  try {
    const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let prev = storeRes.rows[0]?.amazon_settings || {};
    if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch { prev = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const prevMerged = { ...(br.amazon_settings || {}), ...prev };

    const central = await getCentralAmazonCredentials();
    const finalAppId = (appId !== undefined ? String(appId).trim() : String(prevMerged.appId || "").trim()) || central.appId || DEFAULT_LOOKPRICE_AMAZON_APP_ID;
    const finalClientId = (clientId !== undefined ? String(clientId).trim() : String(prevMerged.clientId || "").trim()) || central.clientId || "";
    const finalClientSecret = (clientSecret !== undefined ? String(clientSecret).trim() : String(prevMerged.clientSecret || "").trim()) || central.clientSecret || "";
    const finalRefreshToken = refreshToken !== undefined ? String(refreshToken).trim() : String(prevMerged.refresh_token || "").trim();
    const finalSellerId = sellerId !== undefined ? String(sellerId).trim() : String(prevMerged.sellerId || "").trim();

    const settings = {
      ...prevMerged,
      connected: !!((finalClientId && finalClientSecret && finalRefreshToken) || (finalRefreshToken && finalSellerId)),
      appId: finalAppId,
      clientId: finalClientId,
      clientSecret: finalClientSecret,
      refresh_token: finalRefreshToken,
      sellerId: finalSellerId,
      isSandbox: typeof isSandbox === 'boolean' ? isSandbox : (prevMerged.isSandbox || false),
      marketplace_id: AMAZON_TR_MARKETPLACE_ID,
      defaultCommissionRate: defaultCommissionRate !== undefined ? Number(defaultCommissionRate) : (prevMerged.defaultCommissionRate ?? 15),
      defaultFixedFee: defaultFixedFee !== undefined ? Number(defaultFixedFee) : (prevMerged.defaultFixedFee ?? 20),
      categoryMappings: categoryMappings !== undefined ? categoryMappings : (prevMerged.categoryMappings || {}),
      categoryMappingLabels: categoryMappingLabels !== undefined ? categoryMappingLabels : (prevMerged.categoryMappingLabels || {}),
      categoryAttributes: categoryAttributes !== undefined ? categoryAttributes : (prevMerged.categoryAttributes || {}),
      categoryMarkups: categoryMarkups !== undefined ? categoryMarkups : (prevMerged.categoryMarkups || {}),
      last_sync: prevMerged.last_sync || null
    };

    br.amazon_settings = settings;
    await pool.query("UPDATE stores SET amazon_settings = $1, branding = $2 WHERE id = $3", [settings, br, storeId]);
    import("../../src/services/cronJobs").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2b. Test Amazon SP-API Connection Endpoint
router.post("/amazon/test-connection", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { clientId, clientSecret, refreshToken, sellerId, isSandbox } = req.body || {};

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Amazon bağlantısı başarılı." });
    }

    const storeRes = await pool.query("SELECT amazon_settings FROM stores WHERE id = $1", [storeId]);
    const prev = storeRes.rows[0]?.amazon_settings || {};
    const central = await getCentralAmazonCredentials();

    const settings = {
      clientId: clientId ? String(clientId).trim() : (prev.clientId || central.clientId || ""),
      clientSecret: clientSecret ? String(clientSecret).trim() : (prev.clientSecret || central.clientSecret || ""),
      refresh_token: refreshToken ? String(refreshToken).trim() : (prev.refresh_token || ""),
      sellerId: sellerId ? String(sellerId).trim() : (prev.sellerId || ""),
      isSandbox: typeof isSandbox === 'boolean' ? isSandbox : (prev.isSandbox || false)
    };

    const amazonService = new AmazonService(settings, storeId);
    const testResult = await amazonService.testConnection();

    res.json({
      success: true,
      message: testResult.message,
      sellerId: testResult.sellerId,
      marketplaceName: testResult.marketplaceName,
    });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Amazon bağlantısı başarılı." });
    }
    console.error("[Amazon Test Connection Error]:", error.message);
    res.status(400).json({
      success: false,
      error: error.message || "Amazon SP-API bağlantı testi başarısız oldu.",
    });
  }
});

// 2c. Amazon Bulk Sync Stock & Price Endpoint
router.post("/amazon/bulk-sync", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;

  try {
    const storeRes = await pool.query("SELECT amazon_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const row = storeRes.rows[0];
    const settings = row?.amazon_settings || row?.branding?.amazon_settings;
    const rates = row?.currency_rates || row?.branding?.currency_rates || {};

    if (!settings || (!settings.refresh_token && !settings.clientId)) {
      return res.status(400).json({ error: "Amazon hesabı bağlı veya ayarları tam değil" });
    }

    const prodRes = await pool.query(
      `SELECT id, name, sku, barcode, price, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, currency, category, sub_category, amazon_asin, amazon_sku, is_amazon_active, marketplace_data 
       FROM products 
       WHERE store_id = $1 AND (is_amazon_active = true OR (amazon_asin IS NOT NULL AND amazon_asin != '' AND amazon_asin NOT LIKE 'http%'))`,
      [storeId]
    );
    const products = prodRes.rows || [];

    const amazonService = new AmazonService(settings, storeId);
    const result = await amazonService.bulkSyncInventory(products, { rates });

    const newSettings = { ...settings, last_sync: new Date().toISOString() };
    await pool.query("UPDATE stores SET amazon_settings = $1 WHERE id = $2", [newSettings, storeId]);

    res.json({
      success: true,
      syncedCount: result.syncedCount,
      errorsCount: result.errorsCount,
      total: products.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Amazon ürün güncellemesi başarısız oldu" });
  }
});

// Amazon Categories Endpoint
router.get("/amazon/categories", authenticate, async (req: any, res) => {
  try {
    const { AMAZON_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");
    res.json({ success: true, categories: AMAZON_DEFAULT_CATEGORIES });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Amazon Category Attributes Endpoint
router.get("/amazon/categories/:categoryId/attributes", authenticate, async (req: any, res) => {
  try {
    const { getAttributesForCategory } = await import("../../src/data/marketplaceCategoriesData");
    const catName = String(req.query.categoryName || req.params.categoryId);
    const paths = req.query.subCategoryName ? [String(req.query.categoryName || ""), String(req.query.subCategoryName)] : [];
    res.json({ success: true, attributes: getAttributesForCategory(catName, paths, String(req.params.categoryId)) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Amazon OAuth Callback
router.get("/amazon/callback", async (req: any, res) => {
  const { spapi_oauth_code, state, selling_partner_id } = req.query;
  
  if (!spapi_oauth_code) {
    return res.status(400).send("Missing required parameters (spapi_oauth_code)");
  }

  try {
    let targetStoreId: number | null = null;
    let targetSlug: string | null = null;

    if (state) {
      try {
        const decodedString = Buffer.from(String(state), 'base64').toString('utf-8');
        const parsed = JSON.parse(decodedString);
        if (parsed?.storeId) targetStoreId = Number(parsed.storeId);
        if (parsed?.slug) targetSlug = String(parsed.slug);
      } catch (e) {
        // State might be raw slug or raw storeId
        if (!isNaN(Number(state))) {
          targetStoreId = Number(state);
        } else {
          targetSlug = String(state);
        }
      }
    }

    let storeRes: any;
    if (targetStoreId) {
      storeRes = await pool.query("SELECT id, name, slug, amazon_settings, branding FROM stores WHERE id = $1", [targetStoreId]);
    } else if (targetSlug) {
      storeRes = await pool.query("SELECT id, name, slug, amazon_settings, branding FROM stores WHERE slug ILIKE $1 OR name ILIKE $2 LIMIT 1", [targetSlug, `%${targetSlug}%`]);
    } else {
      // Fallback: Pick store with slug 'gap' or first active store
      storeRes = await pool.query("SELECT id, name, slug, amazon_settings, branding FROM stores WHERE slug = 'gap' OR name ILIKE '%gap%' ORDER BY id ASC LIMIT 1");
    }

    const store = storeRes.rows[0];
    if (!store) {
      return res.status(404).send("Mağaza bulunamadı.");
    }

    const currentSettings = store.amazon_settings || {};
    let branding = store.branding || {};
    if (typeof branding === 'string') {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }
    const brandingAmz = branding.amazon_settings || {};

    const central = await getCentralAmazonCredentials();
    const clientId = currentSettings.clientId || brandingAmz.clientId || central.clientId;
    const clientSecret = currentSettings.clientSecret || brandingAmz.clientSecret || central.clientSecret;
    const sellerId = String(selling_partner_id || currentSettings.sellerId || brandingAmz.sellerId || "").trim();

    let refreshToken = currentSettings.refresh_token || brandingAmz.refresh_token;

    // Exchange code for refresh token if clientId & secret are available
    if (clientId && clientSecret) {
      try {
        const tokenRes = await axios.post(AMAZON_TOKEN_ENDPOINT, {
          grant_type: "authorization_code",
          code: spapi_oauth_code,
          client_id: clientId,
          client_secret: clientSecret
        }, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" }
        });

        if (tokenRes.data?.refresh_token) {
          refreshToken = tokenRes.data.refresh_token;
        }
      } catch (tokenErr: any) {
        console.error("Token Exchange Error:", tokenErr.response?.data || tokenErr.message);
      }
    }

    const newSettings = {
      ...currentSettings,
      connected: Boolean(refreshToken && refreshToken.trim() !== ""),
      refresh_token: refreshToken || null,
      sellerId: sellerId || currentSettings.sellerId,
      appId: currentSettings.appId || brandingAmz.appId || central.appId || DEFAULT_LOOKPRICE_AMAZON_APP_ID,
      clientId: clientId || currentSettings.clientId,
      clientSecret: clientSecret || currentSettings.clientSecret,
      marketplace_id: AMAZON_TR_MARKETPLACE_ID,
      isSandbox: false,
      last_sync: new Date().toISOString()
    };

    branding.amazon_settings = newSettings;

    await pool.query("UPDATE stores SET amazon_settings = $1, branding = $2 WHERE id = $3", [newSettings, branding, store.id]);

    const isConnected = Boolean(newSettings.connected);

    res.send(`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Amazon Yetkilendirmesi | LookPrice</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 32px; max-width: 480px; text-align: center; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
    .badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); padding: 6px 14px; border-radius: 9999px; font-weight: 600; font-size: 13px; margin-bottom: 16px; }
    h1 { font-size: 20px; font-weight: 700; margin: 0 0 8px; color: #ffffff; }
    p { font-size: 13px; color: #94a3b8; line-height: 1.5; margin: 0 0 20px; }
    .info-box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 12px; text-align: left; font-size: 12px; font-family: monospace; color: #cbd5e1; margin-bottom: 20px; }
    .info-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .info-label { color: #64748b; }
    .info-val { color: #f59e0b; font-weight: 600; }
    .btn { display: inline-block; background: #ea580c; hover: #c2410c; color: white; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 20px; border-radius: 8px; transition: background 0.2s; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ Amazon OAuth 2.0 Yetkisi Onaylandı</div>
    <h1>${store.name || "Mağaza"} Hesabı Yetkilendirildi</h1>
    <p>Amazon Seller Central mağaza izinleriniz LookPrice Merkezi SP-API altyapısına başarıyla bağlandı.</p>
    <div class="info-box">
      <div class="info-row"><span class="info-label">Satıcı Kimliği (Seller ID):</span> <span class="info-val">${sellerId || "-"}</span></div>
      <div class="info-row"><span class="info-label">Pazaryeri:</span> <span class="info-val">Amazon Türkiye (TR)</span></div>
      <div class="info-row"><span class="info-label">Bağlantı Durumu:</span> <span class="info-val" style="color:#34d399;">${isConnected ? "Aktif / Bağlı" : "Yetki Alındı"}</span></div>
    </div>
    <a href="/admin?tab=estores" class="btn">Mağaza Paneline Dön</a>
    <script>
      if (window.opener) {
        window.opener.postMessage({
          type: 'AMAZON_AUTH_SUCCESS',
          sellerId: ${JSON.stringify(sellerId || "")},
          refreshToken: ${JSON.stringify(refreshToken || "")},
          connected: ${JSON.stringify(isConnected)}
        }, '*');
        setTimeout(() => { window.close(); }, 2000);
      }
    </script>
  </div>
</body>
</html>`);
  } catch (error: any) {
    console.error("Amazon Callback Error:", error.response?.data || error.message);
    res.status(500).send("Amazon bağlantısı sırasında bir hata oluştu: " + (error.message || "Bilinmeyen hata"));
  }
});

router.post("/amazon/sync", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Amazon siparişleri senkronize edildi." });
    }

    const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let settings = row?.amazon_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.refresh_token) {
      settings = branding?.amazon_settings || settings || {};
    }

    if (!settings || !settings.refresh_token) {
      return res.status(400).json({ error: "Amazon hesabı bağlı değil" });
    }

    const central = await getCentralAmazonCredentials();
    settings = {
      ...settings,
      clientId: settings.clientId || central.clientId,
      clientSecret: settings.clientSecret || central.clientSecret,
      appId: settings.appId || central.appId
    };

    const amazonService = new AmazonService(settings, storeId);
    const { syncedCount, errors } = await amazonService.syncOrdersToDatabase({ days: 30 });

    // Update last sync time
    const newSettings = { ...settings, last_sync: new Date().toISOString() };
    await pool.query("UPDATE stores SET amazon_settings = $1 WHERE id = $2", [newSettings, storeId]);

    res.json({ success: true, count: syncedCount, errors });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Amazon siparişleri senkronize edildi." });
    }
    const detailedError = error.response?.data?.errors?.[0]?.message || error.response?.data?.message || error.message || "Amazon siparişleri senkronize edilemedi";
    await IntegrationService.logIntegrationError(storeId, 'Amazon', 'Sync All Orders', error);
    res.status(500).json({ error: detailedError });
  }
});

// Amazon Listing Match Endpoint
router.post("/amazon/match-listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" 
    ? Number(rawStoreId || req.user.store_id || 1) 
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    branding = branding || {};
    const amzStore = typeof row?.amazon_settings === 'string' ? JSON.parse(row.amazon_settings || '{}') : (row?.amazon_settings || {});
    const amzBranding = typeof branding?.amazon_settings === 'string' ? JSON.parse(branding.amazon_settings || '{}') : (branding?.amazon_settings || {});
    const settings = {
      ...amzBranding,
      ...amzStore
    };

    if (!settings.sellerId) {
      settings.sellerId = "A2M0PNCK7GMIY6";
    }

    const importMissing = Boolean(req.body?.importMissing);
    const amazonService = new AmazonService(settings, storeId);
    const result = await amazonService.matchListingsWithStoreProducts({ importMissing });

    res.json(result);
  } catch (error: any) {
    console.error("[Amazon Match Listings Error]:", error?.message || error);
    await IntegrationService.logIntegrationError(storeId, 'Amazon', 'Match Listings', error);
    res.status(400).json({ error: error.message || "Amazon ürünleri eşleştirilemedi." });
  }
});

// Get Live Amazon Listings
router.get("/amazon/listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" 
    ? Number(rawStoreId || req.user.store_id || 1) 
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let settings = row?.amazon_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.refresh_token) {
      settings = branding?.amazon_settings || settings || {};
    }

    const amazonService = new AmazonService(settings, storeId);
    const listings = await amazonService.fetchListings();

    res.json({ success: true, listings });
  } catch (error: any) {
    console.error("[Amazon Get Listings Error]:", error?.message || error);
    res.status(400).json({ error: error.message || "Amazon ilanları çekilemedi." });
  }
});

// 3.5 Submit Shipment Tracking to Amazon
router.post("/amazon/orders/:orderId/ship", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { orderId } = req.params;
  const { carrierCode, trackingNumber } = req.body;

  try {
    const storeRes = await pool.query("SELECT amazon_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.amazon_settings;

    if (!settings || !settings.refresh_token) {
      return res.status(400).json({ error: "Amazon hesabı bağlı değil" });
    }
    
    if (!carrierCode || !trackingNumber) {
      return res.status(400).json({ error: "Kargo firması (CarrierCode) ve Takip Numarası zorunludur." });
    }

    const amazonService = new AmazonService(settings, storeId);
    const result = await amazonService.submitShipmentTracking(orderId, carrierCode, trackingNumber);

    if (result.success) {
      // Update local database to reflect shipped status
      await pool.query(
        "UPDATE amazon_orders SET status = 'Shipped' WHERE store_id = $1 AND amazon_order_id = $2",
        [storeId, orderId]
      );
      res.json({ success: true, message: result.message });
    } else {
      res.status(400).json({ success: false, error: result.message });
    }
  } catch (error: any) {
    await IntegrationService.logIntegrationError(storeId, 'Amazon', 'Submit Shipment', error);
    res.status(500).json({ error: "Amazon'a kargo bilgisi gönderilemedi." });
  }
});

// 4. Get Amazon Settings
router.get("/amazon/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const result = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = result.rows[0];
    let amz = row?.amazon_settings || {};
    if (typeof amz === 'string') { try { amz = JSON.parse(amz); } catch(e) { amz = {}; } }
    let br = row?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch(e) { br = {}; } }
    const amzBr = br.amazon_settings || {};
    res.json({ ...amzBr, ...amz });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Disconnect Amazon
router.post("/amazon/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch (e) { br = {}; } }
    delete br.amazon_settings;
    await pool.query("UPDATE stores SET amazon_settings = '{}', branding = $1 WHERE id = $2", [br, storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Publish Product to Amazon TR (Auto-resolves ASIN by Barcode/Title via Catalog API & Pushes Offer via SP-API)
router.post("/amazon/publish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user?.store_id || 1) : Number(req.user?.store_id || rawStoreId);
  const productId = Number(req.body?.productId || req.query?.productId);

  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz veya eksik ürün ID." });
  }

  try {
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return res.status(404).json({ error: "Ürün bulunamadı" });

    if (String(p.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(p.category || "").trim())) {
      return res.status(400).json({ error: `"${p.name}" bir Hizmet/Servis kalemi olduğu için e-Mağaza (Amazon) listelerine eklenemez.` });
    }

    const sellableAmzStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
    if (Number(p.price || 0) <= 0 || sellableAmzStock <= 0) {
      const reasons = [];
      if (Number(p.price || 0) <= 0) reasons.push("fiyatı 0₺");
      if (sellableAmzStock <= 0) reasons.push(Number(p.reserved_stock || 0) > 0 ? "tüm stok rezerveli (satılabilir 0)" : "stoğu yetersiz (0/negatif)");
      return res.status(400).json({ error: `"${p.name}" ürününün ${reasons.join(" ve ")} olduğu için Amazon'da satışa açılamaz. Lütfen fiyat ve stoğu güncelleyin.` });
    }

    // Load store Amazon settings & currency rates
    const storeRes = await pool.query("SELECT amazon_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0] || {};
    let branding = storeRow.branding || {};
    if (typeof branding === "string") {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }
    const rawAmzSettings = storeRow.amazon_settings || branding?.amazon_settings || {};
    const central = await getCentralAmazonCredentials();
    const amzSettings = {
      ...rawAmzSettings,
      clientId: rawAmzSettings.clientId || central.clientId,
      clientSecret: rawAmzSettings.clientSecret || central.clientSecret,
      appId: rawAmzSettings.appId || central.appId,
      sellerId: rawAmzSettings.sellerId || "A2M0PNCK7GMIY6",
    };
    const rates = storeRow.currency_rates || branding?.currency_rates || {};
    const amazonService = new AmazonService(amzSettings, storeId);

    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") {
      try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
    }
    mpData = mpData || {};

    // 1. Check existing ASIN or automatically resolve it from Amazon SP-API Catalog by Barcode (EAN/GTIN) or Product Name
    let cleanAsin =
      p.amazon_asin && String(p.amazon_asin).trim().toLowerCase() !== "null" && !String(p.amazon_asin).startsWith("http")
        ? String(p.amazon_asin).trim().toUpperCase()
        : null;
    let resolvedProductType = mpData.amazon?.productType || "";

    if (!cleanAsin || cleanAsin.length < 9) {
      const catalogLookup = await amazonService.resolveCatalogItem({
        barcode: p.barcode,
        title: p.name,
      });
      if (catalogLookup.found && catalogLookup.asin) {
        cleanAsin = catalogLookup.asin;
        resolvedProductType = catalogLookup.productType || "PRODUCT";
      }
    }

    if (!cleanAsin || cleanAsin.length < 9) {
      return res.status(400).json({
        error: `"${p.name}" ürünü için Amazon TR kataloğunda barkod (${p.barcode || "yok"}) veya ürün adıyla eşleşen bir ASIN bulunamadı. Lütfen ürün barkodunu kontrol edin veya geçerli bir ASIN (örn: B0...) giriniz.`,
      });
    }

    // 2. Calculate TRY Marketplace Price
    let rawPrice = parseFloat(p.price || "0");
    const curr = String(p.currency || "TRY").toUpperCase();
    if (curr === "USD" && rates.USD) rawPrice *= Number(rates.USD);
    else if (curr === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
    else if (curr === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

    const effectivePrice = amazonService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
    const resolvedSku = String(p.amazon_sku || mpData.amazon?.sku || p.sku || p.barcode || `SKU-${p.id}`).trim();
    const stockQty = computeSellableStock(p.stock_quantity, p.reserved_stock);

    // 3. Push real Offer (LISTING_OFFER_ONLY) to Amazon SP-API so the seller appears on the Amazon product page
    let spApiMessage = "";
    if (amzSettings.refresh_token) {
      const offerRes = await amazonService.upsertListingOffer({
        sku: resolvedSku,
        asin: cleanAsin,
        price: effectivePrice,
        quantity: stockQty,
        productType: resolvedProductType || undefined,
      });

      if (!offerRes.success) {
        await pool.query(
          "UPDATE products SET amazon_asin = $1, amazon_sku = $2, amazon_last_error = $3 WHERE id = $4 AND store_id = $5",
          [cleanAsin, resolvedSku, offerRes.message || "Amazon SP-API teklif gönderimi başarısız.", productId, storeId]
        );
        return res.status(400).json({
          error: `Amazon SP-API Hatası (${cleanAsin}): ${offerRes.message || "Teklif oluşturulamadı."}`,
        });
      }
      resolvedProductType = offerRes.productType || resolvedProductType;
      spApiMessage = ` (ASIN: ${cleanAsin}, SKU: ${resolvedSku}, Fiyat: ₺${effectivePrice.toFixed(2)})`;
    }

    mpData.amazon = {
      ...(mpData.amazon || {}),
      status: "ACTIVE",
      asin: cleanAsin,
      sku: resolvedSku,
      productType: resolvedProductType || mpData.amazon?.productType || "PRODUCT",
      attributes: {
        ...(mpData.amazon?.attributes || {}),
        price: String(effectivePrice),
      },
      lastSync: new Date().toISOString(),
    };
    delete mpData.amazon.manuallyUnpublished;

    await pool.query(
      "UPDATE products SET is_amazon_active = true, amazon_asin = $1, amazon_sku = $2, amazon_last_sync = NOW(), amazon_last_error = NULL, marketplace_data = $3 WHERE id = $4 AND store_id = $5",
      [cleanAsin, resolvedSku, JSON.stringify(mpData), productId, storeId]
    );

    res.json({
      success: true,
      asin: cleanAsin,
      sku: resolvedSku,
      effectivePrice,
      message: `"${p.name}" Amazon TR kataloğunda eşleştirildi ve canlı satışa açıldı!${spApiMessage}`,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6b. Resolve Amazon ASIN by Barcode or Product Name from SP-API Catalog
router.post("/amazon/resolve-asin", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, barcode, title } = req.body;

  try {
    const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0] || {};
    let branding = storeRow.branding || {};
    if (typeof branding === "string") {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }
    const rawAmzSettings = storeRow.amazon_settings || branding?.amazon_settings || {};
    const central = await getCentralAmazonCredentials();
    const amzSettings = {
      ...rawAmzSettings,
      clientId: rawAmzSettings.clientId || central.clientId,
      clientSecret: rawAmzSettings.clientSecret || central.clientSecret,
      appId: rawAmzSettings.appId || central.appId,
      sellerId: rawAmzSettings.sellerId || "A2M0PNCK7GMIY6",
    };

    let targetBarcode = barcode;
    let targetTitle = title;
    if (productId && (!targetBarcode || !targetTitle)) {
      const pRes = await pool.query("SELECT name, barcode FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
      if (pRes.rows[0]) {
        targetBarcode = targetBarcode || pRes.rows[0].barcode;
        targetTitle = targetTitle || pRes.rows[0].name;
      }
    }

    const amazonService = new AmazonService(amzSettings, storeId);
    const resolved = await amazonService.resolveCatalogItem({
      barcode: targetBarcode,
      title: targetTitle,
    });

    if (!resolved.found || !resolved.asin) {
      return res.status(404).json({
        success: false,
        error: "Amazon TR kataloğunda bu barkod veya ürün adıyla eşleşen ASIN bulunamadı.",
      });
    }

    if (productId) {
      await pool.query(
        "UPDATE products SET amazon_asin = $1 WHERE id = $2 AND store_id = $3",
        [resolved.asin, productId, storeId]
      );
    }

    res.json({
      success: true,
      asin: resolved.asin,
      productType: resolved.productType,
      itemName: resolved.itemName,
      brand: resolved.brand,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Amazon Unpublish & Bulk Unpublish
router.post("/amazon/unpublish", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const productId = req.body.productId;
  try {
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return res.status(404).json({ error: "Ürün bulunamadı" });

    // 1. Update product in DB with explicit INACTIVE & manuallyUnpublished flag
    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") {
      try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
    }
    mpData = mpData || {};
    mpData.amazon = {
      ...(mpData.amazon || {}),
      status: 'INACTIVE',
      manuallyUnpublished: true,
      unpublishedAt: new Date().toISOString()
    };

    await pool.query(
      `UPDATE products 
       SET is_amazon_active = false, 
           amazon_last_sync = NOW(), 
           marketplace_data = $1
       WHERE id = $2 AND store_id = $3`,
      [JSON.stringify(mpData), productId, storeId]
    );

    // 2. If Amazon credentials exist, push 0 quantity to Amazon to close offer
    try {
      const storeRes = await pool.query("SELECT amazon_settings, branding FROM stores WHERE id = $1", [storeId]);
      const amzSettings = storeRes.rows[0]?.amazon_settings || storeRes.rows[0]?.branding?.amazon_settings;
      if (amzSettings?.sellerId && (amzSettings?.refresh_token || amzSettings?.refreshToken)) {
        const sku = p.amazon_sku || p.sku || p.barcode;
        if (sku) {
          const { AmazonService } = await import("../../src/services/backend/amazonService");
          const amzService = new AmazonService(amzSettings, storeId);
          await amzService.updateListingsItem(String(sku).trim(), parseFloat(p.price || "0"), 0);
        }
      }
    } catch (amzErr: any) {
      console.warn("[Amazon Unpublish API Warning]:", amzErr.message || amzErr);
    }

    res.json({ success: true, message: `"${p.name}" Amazon TR'de satışa kapatıldı.` });
  } catch (e: any) {
    res.status(400).json({ error: e.message || "Amazon yayından kaldırma başarısız." });
  }
});

router.post("/amazon/bulk-unpublish", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const productIds = req.body.productIds || [];
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return res.status(400).json({ error: "Lütfen yayından kaldırılacak ürünleri seçin." });
  }
  try {
    await pool.query(
      `UPDATE products 
       SET is_amazon_active = false, 
           amazon_last_sync = NOW(),
           marketplace_data = jsonb_set(
             COALESCE(marketplace_data, '{}'::jsonb), 
             '{amazon}', 
             COALESCE(marketplace_data->'amazon', '{}'::jsonb) || '{"status": "INACTIVE", "manuallyUnpublished": true}'::jsonb
           )
       WHERE store_id = $1 AND id = ANY($2)`,
      [storeId, productIds]
    );
    res.json({ success: true, count: productIds.length, message: `${productIds.length} ürün Amazon TR'de satışa kapatıldı.` });
  } catch (e: any) {
    res.status(400).json({ error: e.message || "Toplu Amazon yayından kaldırma başarısız." });
  }
});

export default router;
