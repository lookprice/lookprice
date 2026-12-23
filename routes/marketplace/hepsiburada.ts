import express from "express";
import { pool } from "../../models/db";
import { authenticate, getAuthorizedStoreId } from "../../middleware/auth";
import { IntegrationService } from "../../src/services/IntegrationService";
import { HepsiburadaService } from "../../src/services/backend/hepsiburadaService";
import { HepsiburadaServiceV3 } from "../../src/services/backend/HepsiburadaServiceV3";
import { isHepsiburadaMasterCatalogId, slugifyText, buildHepsiburadaProductUrl } from "../../src/utils/marketplaceUrls";
import { getCanonicalKey } from "../../src/services/crossMarketplaceAttributeMapper";
import {
  processMarketplaceOrderLines,
  syncHepsiburadaOrders,
  testHepsiburadaConnection,
  computeSellableStock,
} from "../../src/services/marketplaceSync";
import { syncMarketplaceOrderTreasury } from "../store/treasurySync";
import {
  checkIsDemoStore,
  resolveCategoryAttributeValue,
  extractProductMarketplaceImages,
  resolveProductScopedCategoryAttrs,
  IndexedMarketplaceCategory,
  stripCategoryIndexFields,
} from "./shared";

const router = express.Router();

// 1. Save Hepsiburada Settings
router.post("/hepsiburada/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const { 
    apiKey, 
    apiSecret, 
    merchantId, 
    isTestMode, 
    userAgent, 
    defaultDispatchTime, 
    defaultCargoCompany, 
    autoSyncOrders, 
    autoStockSync,
    webhookSecret,
    categoryMappings,
    categoryMappingLabels,
    categoryAttributes,
    categoryMarkups,
    defaultCommissionRate,
    defaultFixedFee
  } = req.body;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let prev = storeRes.rows[0]?.hepsiburada_settings || {};
    if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch { prev = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const prevMerged = { ...(br.hepsiburada_settings || {}), ...prev };

    const finalApiKey = (apiKey !== undefined ? String(apiKey).trim() : String(prevMerged.apiKey || "").trim()) || "lookprice_dev";
    const finalApiSecret = apiSecret !== undefined ? String(apiSecret).trim() : String(prevMerged.apiSecret || "").trim();
    const finalMerchantId = merchantId !== undefined ? String(merchantId).trim() : String(prevMerged.merchantId || "").trim();
    const finalIsTestMode = isTestMode !== undefined ? Boolean(isTestMode) : Boolean(prevMerged.isTestMode);

    const credsChanged =
      finalApiKey !== String(prevMerged.apiKey || "").trim() ||
      finalApiSecret !== String(prevMerged.apiSecret || "").trim() ||
      finalMerchantId !== String(prevMerged.merchantId || "").trim() ||
      finalIsTestMode !== Boolean(prevMerged.isTestMode);

    const rawReqUa = userAgent !== undefined ? String(userAgent).trim() : "";
    const cleanReqUa = /lookprice marketplace manager/i.test(rawReqUa) ? "" : rawReqUa;
    const rawPrevUa = String(prevMerged.userAgent || "").trim();
    const cleanPrevUa = /lookprice marketplace manager/i.test(rawPrevUa) ? "" : rawPrevUa;
    const finalUserAgent = cleanReqUa || (credsChanged ? finalApiKey : (cleanPrevUa || finalApiKey));

    const rawCargo = String(defaultCargoCompany !== undefined ? defaultCargoCompany : (prevMerged.defaultCargoCompany || "Hepsijet")).trim();
    const normalizedCargo = rawCargo.toLowerCase() === "hepsijet" ? "Hepsijet" : (rawCargo || "Hepsijet");
    const parsedDispatch = Math.max(1, Math.floor(Number(defaultDispatchTime ?? prevMerged.defaultDispatchTime ?? 1) || 1));

    const rawCatMappings = categoryMappings !== undefined ? categoryMappings : (prevMerged.categoryMappings || {});
    const { sanitizeCategoryMappings, deepScrubPoisonedCategoryIds } = await import("../../src/services/backend/systemGuardService");
    const cleanCatMappings = sanitizeCategoryMappings(rawCatMappings);
    const rawCatLabels = categoryMappingLabels !== undefined ? categoryMappingLabels : (prevMerged.categoryMappingLabels || {});
    const rawCatAttrs = categoryAttributes !== undefined ? categoryAttributes : (prevMerged.categoryAttributes || {});
    const rawCatMarkups = categoryMarkups !== undefined ? categoryMarkups : (prevMerged.categoryMarkups || {});

    const settings: any = deepScrubPoisonedCategoryIds({
      ...prevMerged,
      connected: !!(finalApiKey && finalApiSecret && finalMerchantId),
      apiKey: finalApiKey,
      apiSecret: finalApiSecret,
      merchantId: finalMerchantId,
      isTestMode: finalIsTestMode,
      userAgent: finalUserAgent,
      defaultDispatchTime: parsedDispatch,
      defaultCargoCompany: normalizedCargo,
      defaultCommissionRate: defaultCommissionRate !== undefined ? Number(defaultCommissionRate) : (prevMerged.defaultCommissionRate ?? 18),
      defaultFixedFee: defaultFixedFee !== undefined ? Number(defaultFixedFee) : (prevMerged.defaultFixedFee ?? 20),
      autoSyncOrders: autoSyncOrders !== undefined ? Boolean(autoSyncOrders) : (prevMerged.autoSyncOrders ?? true),
      autoStockSync: autoStockSync !== undefined ? Boolean(autoStockSync) : (prevMerged.autoStockSync ?? true),
      webhookSecret: webhookSecret || prevMerged.webhookSecret || `hb_wh_${Math.random().toString(36).substring(2, 12)}`,
      categoryMappings: cleanCatMappings,
      categoryMappingLabels: rawCatLabels,
      categoryAttributes: rawCatAttrs,
      categoryMarkups: rawCatMarkups
    });

    if (credsChanged) {
      delete settings.authUsername;
      delete settings.authUserAgent;
      delete settings.listingAuthUsername;
      delete settings.listingAuthUserAgent;
    } else {
      if (settings.authUserAgent && /lookprice marketplace manager/i.test(String(settings.authUserAgent))) {
        delete settings.authUsername;
        delete settings.authUserAgent;
      }
      if (settings.listingAuthUserAgent && /lookprice marketplace manager/i.test(String(settings.listingAuthUserAgent))) {
        delete settings.listingAuthUsername;
        delete settings.listingAuthUserAgent;
      }
    }

    br.hepsiburada_settings = settings;
    await pool.query("UPDATE stores SET hepsiburada_settings = $1, branding = $2 WHERE id = $3", [settings, br, storeId]);
    import("../../src/services/cronJobs").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get Hepsiburada Settings
router.get("/hepsiburada/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query?.storeId);
  try {
    const result = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = result.rows[0];
    let hb = row?.hepsiburada_settings || {};
    if (typeof hb === 'string') { try { hb = JSON.parse(hb); } catch { hb = {}; } }
    let br = row?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const hbBr = br.hepsiburada_settings || {};
    const merged: any = { ...hbBr, ...hb };
    if (merged.userAgent && /lookprice marketplace manager/i.test(String(merged.userAgent))) {
      merged.userAgent = merged.apiKey || "lookprice_dev";
    }
    res.json(merged);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Test Hepsiburada Connection
router.post("/hepsiburada/test", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Hepsiburada bağlantısı başarılı." });
    }

    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    let hbDb = storeRes.rows[0]?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    let settings: any = { ...(br.hepsiburada_settings || {}), ...hbDb };

    // Allow testing with unsaved/fresh parameters passed in request body
    if (req.body && (req.body.merchantId || req.body.apiSecret || req.body.apiKey || req.body.isTestMode !== undefined)) {
      const nextApiKey = String(req.body.apiKey || settings.apiKey || "lookprice_dev").trim() || "lookprice_dev";
      const nextApiSecret = String(req.body.apiSecret || settings.apiSecret || "").trim();
      const nextMerchantId = String(req.body.merchantId || settings.merchantId || "").trim();
      const nextIsTestMode = req.body.isTestMode !== undefined ? Boolean(req.body.isTestMode) : Boolean(settings.isTestMode);
      const overrideChanged =
        nextApiKey !== String(settings.apiKey || "").trim() ||
        nextApiSecret !== String(settings.apiSecret || "").trim() ||
        nextMerchantId !== String(settings.merchantId || "").trim() ||
        nextIsTestMode !== Boolean(settings.isTestMode);

      settings = {
        ...settings,
        apiKey: nextApiKey,
        apiSecret: nextApiSecret,
        merchantId: nextMerchantId,
        isTestMode: nextIsTestMode,
      };
      if (overrideChanged) {
        delete settings.authUsername;
        delete settings.authUserAgent;
        delete settings.listingAuthUsername;
        delete settings.listingAuthUserAgent;
        delete settings.userAgent;
      }
    }

    if (!settings || !settings.merchantId || !settings.apiSecret) {
      return res.status(400).json({ 
        success: false, 
        error: "Hepsiburada API bilgileri eksik (Merchant ID veya API Secret şifresi girilmemiş)." 
      });
    }

    const hbService = new HepsiburadaService(settings, storeId);
    const testResult = await hbService.testConnection();
    res.json({
      ...testResult,
      environment: testResult?.details?.environment || (settings.isTestMode ? "Sandbox (Test)" : "Production"),
      merchantName: testResult.success ? "Onaylandı" : undefined,
      error: testResult.success ? undefined : (testResult.error || testResult.details?.error || testResult.message)
    });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: Hepsiburada bağlantısı başarılı." });
    }
    res.status(500).json({ success: false, error: error.message || "Hepsiburada test sunucu hatası" });
  }
});

// 4. Sync Hepsiburada Orders
router.post("/hepsiburada/sync", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Hepsiburada siparişleri senkronize edildi." });
    }

    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let hbDb = row?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = row?.branding || {};
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };

    const merchantId = String(settings?.merchantId || req.body?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || req.body?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || req.body?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ 
        error: "Hepsiburada API bilgileri eksik (Lütfen Ayarlar > E-Mağazalar sekmesinden Satıcı ID / Merchant ID ve API Secret şifre bilgilerinizi eksiksiz kaydedin)" 
      });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const beginDate = req.body?.beginDate || req.query?.beginDate;
    const timespan = req.body?.timespan !== undefined ? Number(req.body.timespan) : (req.query?.timespan !== undefined ? Number(req.query.timespan) : 30);
    const { syncedCount, errors } = await hbService.syncOrdersToDatabase({ beginDate, timespan });

    res.json({ success: true, count: syncedCount, errors });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, message: "Demo mağaza simülasyonu: Hepsiburada siparişleri senkronize edildi." });
    }
    console.error("[Hepsiburada Sync Error]:", error?.message || error);
    await IntegrationService.logIntegrationError(storeId, 'Hepsiburada', 'Sync All Orders', error);
    
    // Provide user-friendly diagnostic guidance
    let errorDetail = error.response?.data?.message || error.response?.data?.error || error.message || "Hepsiburada siparişleri senkronize edilemedi.";
    if (error.response?.status === 401 || error.response?.status === 403 || errorDetail.includes("401") || errorDetail.includes("403") || errorDetail.includes("Kimlik Doğrulama")) {
      errorDetail = "Hepsiburada API Kimlik Doğrulama Reddedildi (401/403). Lütfen Satıcı Paneli (Satıcı Bilgileri > Entegratör) ayarlarından Merchant ID, API Key ve Secret Key değerlerinizin doğru girildiğinden ve onaylandığından emin olun.";
    } else if (error.response?.status === 404 || errorDetail.includes("404")) {
      errorDetail = "Hepsiburada Sipariş API uç noktası bulunamadı (404). Lütfen Merchant ID bilginizi kontrol edin.";
    }

    res.status(400).json({ error: errorDetail });
  }
});

// 4.1 Match Live Hepsiburada Listings with Local Store Products
router.post("/hepsiburada/match-listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" 
    ? Number(rawStoreId || req.user.store_id || 1) 
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let settings = row?.hepsiburada_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.merchantId) {
      settings = branding?.hepsiburada_settings || settings || {};
    }

    const merchantId = String(settings?.merchantId || req.body?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || req.body?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || req.body?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ 
        error: "Hepsiburada API bilgileri eksik (Lütfen Satıcı ID / Merchant ID ve API Secret bilgilerinizi kaydedin)." 
      });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    const importMissing = Boolean(req.body?.importMissing);
    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const result = await hbService.matchListingsWithStoreProducts({ importMissing });

    res.json(result);
  } catch (error: any) {
    console.error("[Hepsiburada Match Listings Error]:", error?.message || error);
    await IntegrationService.logIntegrationError(storeId, 'Hepsiburada', 'Match Listings', error);
    res.status(400).json({ error: error.message || "Hepsiburada ürünleri eşleştirilemedi." });
  }
});

// 4.2 Get Live Hepsiburada Listings
router.get("/hepsiburada/listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" 
    ? Number(rawStoreId || req.user.store_id || 1) 
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let settings = row?.hepsiburada_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.merchantId) {
      settings = branding?.hepsiburada_settings || settings || {};
    }

    const cleanSettings = {
      ...settings,
      merchantId: String(settings?.merchantId || "").trim(),
      apiKey: String(settings?.apiKey || "lookprice_dev").trim(),
      apiSecret: String(settings?.apiSecret || "").trim(),
      isTestMode: Boolean(settings?.isTestMode)
    };

    if (!cleanSettings.merchantId || !cleanSettings.apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik." });
    }

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const listings = await hbService.fetchMerchantListings();
    res.json({ success: true, count: listings.length, listings });
  } catch (error: any) {
    res.status(400).json({ error: error.message || "İlanlar listelenemedi." });
  }
});

// 5. Bulk Sync Active Products Inventory (Price & Stock)
router.post("/hepsiburada/sync-inventory", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = storeRes.rows[0];
    let settings = row?.hepsiburada_settings || row?.branding?.hepsiburada_settings || {};
    if (typeof settings === "string") {
      try { settings = JSON.parse(settings); } catch { settings = {}; }
    }
    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();
    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik" });
    }

    const hbService = new HepsiburadaService({ ...settings, merchantId, apiKey, apiSecret }, storeId);
    const result = await hbService.syncAllActiveProducts();
    res.json({ success: true, ...result });
  } catch (error: any) {
    await IntegrationService.logIntegrationError(storeId, 'Hepsiburada', 'Bulk Inventory Sync', error);
    res.status(400).json({ error: error.message || "Hepsiburada ürün envanteri güncellenemedi." });
  }
});

const VIRTUAL_TO_LIVE_HB_CATEGORY_MAP: Record<string, number> = {
  "1000101": 970,      // Usb Bellek
  "1000102": 698,      // Kart Okuyucular
  "1000103": 1100011,  // Sd Kartlar
  "1000104": 80081047, // Taşınabilir SSD
  "1000105": 100225,   // Taşınabilir Disk (External HDD)
  "1000106": 114814,   // SSD Solid State Drive (Dahili SSD)
  "1000107": 100221,   // Hard Diskler (Dahili HDD)
  "1000108": 47,       // Bellek (Ram)
  "1000109": 152,      // Anakartlar
  "1000110": 46,       // İşlemciler
  "1000111": 204,      // Ekran Kartları
  "1000113": 1125,     // Soğutucular / Overclock
  "1000114": 98,       // Dizüstü Bilgisayar Laptop
  "1000115": 111001,   // Mini Masaüstü
  "1000116": 80561022, // Hazır Oyuncu Sistemleri
  "1000117": 3002879,  // Led Monitörler
  "1000121": 1065,     // Webcam
  "1000122": 189,      // Switch Box Ve Çoklayıcılar
  "1000123": 676,      // Notebook Çantaları
  "1000127": 103939,   // Wireless Adaptör
  "1000128": 121,      // Switch (Ethernet Ağ Anahtarları)
  "1000130": 80857383, // Toner & Kartuş
  "1000132": 813,      // Dvd/Hdd Kasaları
  "1000134": 13006537, // Uzatma Kablosu & Grup Priz
  "1000135": 676,
  "1000136": 676,
  "1000137": 676,
  "1000138": 52,
  "1000140": 60001183, // Tablet Kalemleri
  "1000181": 189,
  "1000182": 105307,
  "1000183": 84120,
  "1000184": 505,
  "1000185": 1250,
  "1000187": 84120,
  "1000188": 114325,
  "1000189": 114325,
  "1000190": 106858,
  "1000191": 106858,
  "1000192": 106858,
  "1000193": 106858,
  "1000194": 106858,
  "1000195": 106858,
  "1000196": 106858,
  "1000197": 106858,
  "1000198": 106854,
  "2000105": 256,
  "371960": 371965,
  "371966": 16113,
  "371969": 29010123,
  // Synthetic home/storage/organizer virtual IDs -> Verified live Hepsiburada leaf category IDs
  "8000130": 60004981,
  "8000131": 60004981,
  "8000132": 9010271,
  "8000133": 60003720,
  "8000134": 60004987,
  "8000135": 18021928,
  "8000140": 9010269,
  "8000141": 9010269,
  "8000142": 9010269,
  "8000143": 80485001,
  "8000144": 60004980,
  "8000145": 278747,
  "8000146": 80667015,
  "8000147": 60004982,
  "8000148": 9010269
};

function normalizeSyntheticHbCategoryId(rawCategoryId: any, catSearchStr: string): number | "" {
  const s = String(rawCategoryId || "").trim();
  if (!s || s === "0" || s === "null" || s === "undefined" || s === "2147483647") return "";

  if (s === "1000112") return catSearchStr.includes("psu") || catSearchStr.includes("güç kaynağı") ? 1012 : 1013;
  if (s === "1000118") return catSearchStr.includes("set") ? 3007055 : (catSearchStr.includes("mouse pad") || catSearchStr.includes("mousepad") ? 29 : (catSearchStr.includes("mouse") || catSearchStr.includes("fare") ? 52 : 51));
  if (s === "1000119") return catSearchStr.includes("kulaklık") ? 60004548 : (catSearchStr.includes("mouse") || catSearchStr.includes("fare") ? 52 : 51);
  if (s === "1000120") return catSearchStr.includes("mikrofon") ? 60001543 : 60004548;
  if (s === "1000124") return catSearchStr.includes("soğutucu") ? 106859 : 106861;
  if (s === "1000125") return catSearchStr.includes("modem") ? 45 : 60001272;
  if (s === "1000126") return catSearchStr.includes("router") ? 60001272 : (catSearchStr.includes("menzil") || catSearchStr.includes("extender") || catSearchStr.includes("access point") ? 410 : 103939);
  if (s === "1000129") return catSearchStr.includes("tarayıcı") || catSearchStr.includes("scanner") ? 39 : 6;
  if (s === "1000131") return catSearchStr.includes("yazıcı") ? 106502 : (catSearchStr.includes("terminal") ? 95088 : 106503);
  if (s === "1000133") return catSearchStr.includes("macun") ? 1125 : 60005734;
  if (s === "1000139") return catSearchStr.includes("projeksiyon") ? 15530 : 52;
  if (s === "1000186") return catSearchStr.includes("sata") ? 105306 : 105325;
  if (s === "8000132") {
    if (catSearchStr.includes("vakum")) return 9010267;
    if (catSearchStr.includes("sandık") || catSearchStr.includes("baza")) return 9010270;
    if (catSearchStr.includes("halı")) return 9010268;
    return 9010271;
  }
  if (s === "8000135" && (catSearchStr.includes("file") || catSearchStr.includes("torba") || catSearchStr.includes("yıkama"))) {
    return 80383030;
  }

  if (VIRTUAL_TO_LIVE_HB_CATEGORY_MAP[s]) {
    return VIRTUAL_TO_LIVE_HB_CATEGORY_MAP[s];
  }

  const num = Number(s);
  return Number.isFinite(num) && num > 0 ? num : "";
}

async function resolveHepsiburadaCategoryIdForProduct(
  p: any,
  mpData: any,
  hbData: any,
  settings: any,
  storeId: number,
  cachedLiveCategories?: any[]
): Promise<{ categoryId: number | ""; liveCategories?: any[] }> {
  const catSearchStr = `${p.name || ""} ${p.category || ""} ${p.sub_category || ""}`
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase();

  // 1. Product manual category override
  let rawCategoryId: any = hbData?.categoryId || mpData?.categoryId || "";

  // 2. Store category mappings (hierarchical, sub_category, category)
  if (!rawCategoryId || rawCategoryId === "2147483647") {
    const catKey = p.category ? String(p.category).trim() : "";
    const subCatKey = p.sub_category ? String(p.sub_category).trim() : "";
    const hierarchicalKey = catKey && subCatKey ? `${catKey} > ${subCatKey}` : "";
    const mappings = settings?.categoryMappings || {};
    rawCategoryId =
      (hierarchicalKey && (mappings[hierarchicalKey]?.hepsiburada || mappings[hierarchicalKey])) ||
      (subCatKey && (mappings[subCatKey]?.hepsiburada || mappings[subCatKey])) ||
      (catKey && (mappings[catKey]?.hepsiburada || mappings[catKey])) ||
      "";
  }

  let normalized = normalizeSyntheticHbCategoryId(rawCategoryId, catSearchStr);
  if (normalized) {
    return { categoryId: normalized, liveCategories: cachedLiveCategories };
  }

  // 3. Deterministic electronics & home/organizer keyword heuristics (real live HB leaf IDs)
  if (catSearchStr.includes("priz") || catSearchStr.includes("akım korumalı") || catSearchStr.includes("uzatma kablo")) {
    return { categoryId: 13006537, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("usb flash") || catSearchStr.includes("flash bellek") || (catSearchStr.includes("usb") && catSearchStr.includes("bellek"))) {
    return { categoryId: 970, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("kart okuyucu")) {
    return { categoryId: 698, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("sd kart")) {
    return { categoryId: 1100011, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("ssd") || catSearchStr.includes("nvme") || catSearchStr.includes("m.2")) {
    return { categoryId: catSearchStr.includes("taşınabilir") || catSearchStr.includes("harici") ? 80081047 : 114814, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("wi-fi") || catSearchStr.includes("wifi") || catSearchStr.includes("kablosuz adaptör") || catSearchStr.includes("ağ kart")) {
    return { categoryId: 103939, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("switch") && (catSearchStr.includes("port") || catSearchStr.includes("gigabit") || catSearchStr.includes("ethernet"))) {
    return { categoryId: 121, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("hdmi") || catSearchStr.includes("displayport") || catSearchStr.includes("vga")) {
    return { categoryId: 84120, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("cat6") || catSearchStr.includes("cat7") || catSearchStr.includes("patch") || catSearchStr.includes("ethernet kablo")) {
    return { categoryId: 505, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("notebook stand") || catSearchStr.includes("laptop stand")) {
    return { categoryId: 106861, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("klavye") && catSearchStr.includes("mouse")) {
    return { categoryId: 3007055, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("mouse") || catSearchStr.includes("fare") || catSearchStr.includes("sunum kumanda")) {
    return { categoryId: 52, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("klavye")) {
    return { categoryId: 51, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("ram") || catSearchStr.includes("ddr4") || catSearchStr.includes("ddr5")) {
    return { categoryId: 47, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("vakumlu") && (catSearchStr.includes("hurç") || catSearchStr.includes("hurc") || catSearchStr.includes("poşet"))) {
    return { categoryId: 9010267, liveCategories: cachedLiveCategories };
  } else if ((catSearchStr.includes("sandık") || catSearchStr.includes("baza")) && (catSearchStr.includes("hurç") || catSearchStr.includes("hurc"))) {
    return { categoryId: 9010270, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("halı") && (catSearchStr.includes("hurç") || catSearchStr.includes("hurc"))) {
    return { categoryId: 9010268, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("hurç") || catSearchStr.includes("hurc") || catSearchStr.includes("hurcu")) {
    return { categoryId: 9010271, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("çamaşır yıkama") && (catSearchStr.includes("file") || catSearchStr.includes("torba"))) {
    return { categoryId: 80383030, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("çamaşır sepet")) {
    return { categoryId: 18021928, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("makyaj") && (catSearchStr.includes("organizer") || catSearchStr.includes("düzenleyici"))) {
    return { categoryId: 80485001, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("banyo") && (catSearchStr.includes("organizer") || catSearchStr.includes("düzenleyici"))) {
    return { categoryId: 60003486, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("ayakkabı") && (catSearchStr.includes("kutu") || catSearchStr.includes("organizer") || catSearchStr.includes("düzenleyici"))) {
    return { categoryId: 60004980, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("valiz kılıf") || (catSearchStr.includes("valiz") && catSearchStr.includes("düzenleyici"))) {
    return { categoryId: 60003938, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("valiz") || catSearchStr.includes("bavul")) {
    return { categoryId: 1300939, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("elbise askı") || catSearchStr.includes("giysi kılıf") || catSearchStr.includes("elbise kılıf")) {
    return { categoryId: 60004987, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("saklama kutu") || catSearchStr.includes("kapaklı saklama")) {
    return { categoryId: 60004981, liveCategories: cachedLiveCategories };
  } else if (catSearchStr.includes("çekmece") || catSearchStr.includes("dolap içi") || catSearchStr.includes("düzenleyici") || catSearchStr.includes("organizer")) {
    return { categoryId: 9010269, liveCategories: cachedLiveCategories };
  }

  // 4. Smart Auto-Match against live merged Hepsiburada leaf categories (4785+ live categories)
  try {
    const liveCats = cachedLiveCategories || (await getMergedHepsiburadaCategories(storeId));
    const { suggestMarketplaceCategory } = await import("../../src/data/marketplaceCategoriesData");
    const catKey = p.category ? String(p.category).trim() : "";
    const subCatKey = p.sub_category ? String(p.sub_category).trim() : "";
    const queryStr = [catKey, subCatKey].filter(Boolean).join(" > ") || String(p.name || "");
    const suggestion = suggestMarketplaceCategory(queryStr, liveCats);
    if (suggestion?.bestMatch && suggestion.score >= 50) {
      normalized = normalizeSyntheticHbCategoryId(suggestion.bestMatch.id, catSearchStr);
      if (normalized) {
        return { categoryId: normalized, liveCategories: liveCats };
      }
    }
    return { categoryId: "", liveCategories: liveCats };
  } catch {
    return { categoryId: "", liveCategories: cachedLiveCategories };
  }
}

export const HB_UNIVERSAL_BASE_FIELDS = new Set<string>([
  "merchantSku",
  "VaryantGroupID",
  "Barcode",
  "UrunAdi",
  "UrunAciklamasi",
  "Marka",
  "GarantiSuresi",
  "tax_vat_rate",
  "price",
  "stock",
  "kg",
  "Image1",
  "Image2",
  "Image3",
  "Image4",
  "Image5",
  "Video1",
]);

const HB_PROTECTED_CORE_FIELDS = new Set<string>([
  "merchantSku",
  "VaryantGroupID",
  "Barcode",
  "UrunAdi",
  "UrunAciklamasi",
  "Marka",
  "price",
  "stock",
  "Image1",
]);

const HB_OPTIONAL_COMMON_NON_UNIVERSAL_KEYS = new Set<string>([
  "GarantiTipi",
  "Mensei",
  "Materyal",
  "renk_variant_property",
]);

export interface LiveHbCategorySchema {
  ids: Set<string>;
  items: any[];
}

export function isForeignMarketplaceAttributeKey(key: string): boolean {
  const k = String(key || "").trim();
  if (!k) return true;
  // Pure numeric IDs belong to Trendyol / N11 attribute IDs (e.g. 83, 268, 348, 789..793)
  if (/^\d+$/.test(k)) return true;
  // UUID IDs belong to Pazarama / external catalogs (e.g. 08b2020b-e519-405f-85e2-1fd712104097)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k)) return true;
  return false;
}

export function extractSchemaIdsFromHbCategoryResponse(liveAttrs: any): LiveHbCategorySchema | null {
  if (!liveAttrs) return null;
  const dataObj = liveAttrs?.data || liveAttrs;
  let rawList: any[] = [];

  if (Array.isArray(liveAttrs)) {
    rawList = liveAttrs;
  } else if (Array.isArray(dataObj)) {
    rawList = dataObj;
  } else if (dataObj && typeof dataObj === "object") {
    const base = Array.isArray(dataObj.baseAttributes) ? dataObj.baseAttributes : [];
    const attrs = Array.isArray(dataObj.attributes) ? dataObj.attributes : [];
    const variant = Array.isArray(dataObj.variantAttributes) ? dataObj.variantAttributes : [];
    rawList = [...base, ...attrs, ...variant];
  }

  const ids = new Set<string>();
  const items: any[] = [];
  for (const attr of rawList) {
    if (!attr || typeof attr !== "object") continue;
    const id = String(attr.id || attr.attributeId || "").trim();
    if (id && !ids.has(id)) {
      ids.add(id);
      items.push(attr);
    }
  }

  return ids.size > 0 ? { ids, items } : null;
}

export async function resolveLiveHbCategorySchema(
  hbService: HepsiburadaService,
  categoryId: number | "" | undefined,
  cache?: Map<number, LiveHbCategorySchema | null>
): Promise<LiveHbCategorySchema | null> {
  const numId = Number(categoryId || 0);
  if (!Number.isFinite(numId) || numId <= 0) return null;
  if (/^(10001\d\d|20001\d\d|20002\d\d)$/.test(String(numId))) return null;

  if (cache && cache.has(numId)) {
    return cache.get(numId) || null;
  }

  try {
    const raw = await hbService.getCategoryAttributes(numId);
    const parsed = extractSchemaIdsFromHbCategoryResponse(raw);
    if (cache) cache.set(numId, parsed);
    return parsed;
  } catch {
    if (cache) cache.set(numId, null);
    return null;
  }
}

export function parseIgnoredFieldsFromHbError(errMsg: string): string[] {
  const msg = String(errMsg || "");
  const found: string[] = [];
  const seen = new Set<string>();
  const regex = /The\s+field\s+([^\s;,]+)\s+is\s+ignored/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(msg)) !== null) {
    const cleanedField = String(match[1] || "").replace(/^['"`]+|['"`]+$/g, "").trim();
    if (cleanedField && !seen.has(cleanedField)) {
      seen.add(cleanedField);
      found.push(cleanedField);
    }
  }
  return found;
}

export function stripIgnoredFieldsFromHbAttributes(
  attributes: Record<string, any>,
  ignoredFields: string[]
): { cleaned: Record<string, any>; removed: string[] } {
  const cleaned: Record<string, any> = { ...attributes };
  const removed: string[] = [];
  const ignoredLower = new Set(ignoredFields.map((f) => f.toLowerCase()));

  for (const key of Object.keys(cleaned)) {
    if (HB_PROTECTED_CORE_FIELDS.has(key)) continue;
    if (ignoredFields.includes(key) || ignoredLower.has(key.toLowerCase())) {
      delete cleaned[key];
      removed.push(key);
    }
  }

  return { cleaned, removed };
}

export function buildHepsiburadaCatalogAttributes(
  p: any,
  mpData: any,
  hbData: any,
  categoryId: number | "",
  numericEffectivePrice: number,
  req: any,
  settings?: any,
  liveSchema?: LiveHbCategorySchema | null
): Record<string, any> {
  const catDefaultsRaw = categoryId
    ? resolveProductScopedCategoryAttrs(settings?.categoryAttributes, p, categoryId)
    : {};
  const resolvedDefaults: Record<string, any> = {};
  Object.entries(catDefaultsRaw).forEach(([k, v]) => {
    const resolved = resolveCategoryAttributeValue(v, p);
    if (resolved !== "") resolvedDefaults[k] = resolved;
  });

  const explicitHbAttrs: Record<string, any> = {};
  Object.entries(hbData?.attributes || {}).forEach(([k, v]) => {
    if (v === "") return;
    const resolved = resolveCategoryAttributeValue(v, p);
    if (resolved !== "") explicitHbAttrs[k] = resolved;
  });

  const mergedProductAttrs: Record<string, any> = {};
  Object.entries({ ...(mpData?.attributes || {}), ...(hbData?.attributes || {}) }).forEach(([k, v]) => {
    if (v === "") return; // deliberate clear
    const resolved = resolveCategoryAttributeValue(v, p);
    if (resolved !== "") mergedProductAttrs[k] = resolved;
  });

  const rawUserAttrs = { ...resolvedDefaults, ...mergedProductAttrs };

  // Hepsiburada MPOP officially supports up to 5 images: Image1 through Image5
  const hbImages = extractProductMarketplaceImages(p, req, {
    maxCount: 5,
    userAttrs: rawUserAttrs,
    mpData,
  });

  // Remove any raw/unnormalized Image1..Image10 from rawUserAttrs before setting clean Image1..Image5
  for (let i = 1; i <= 10; i++) {
    delete rawUserAttrs[`Image${i}`];
  }

  const inferredHbBrand = String(
    p.brand ||
    rawUserAttrs.Marka ||
    mpData?.n11?.attributes?.Marka ||
    (p.name ? String(p.name).trim().split(/\s+/)[0] : "") ||
    "Diğer"
  ).trim();

  const firstVarHb = Array.isArray(p?.variants) && p.variants.length > 0 ? p.variants[0] : null;
  const resolvedHbWarranty = parseInt(String(rawUserAttrs.GarantiSuresi || p.warranty_months || 24).replace(/[^0-9]/g, ""), 10);
  const resolvedHbColor = String(rawUserAttrs.Renk || rawUserAttrs.renk || p.color || firstVarHb?.color_name || firstVarHb?.color || "").trim();
  const resolvedHbOrigin = String(rawUserAttrs.Mensei || rawUserAttrs.mensei || p.origin_country || "TR").trim();
  const resolvedHbWarrantyType = String(rawUserAttrs.GarantiTipi || rawUserAttrs.garanti_tipi || p.warranty_type || "Resmi Distribütör Garantili").trim();
  const resolvedHbMaterial = String(rawUserAttrs.Materyal || rawUserAttrs.materyal || p.material || "").trim();

  // Build canonical pool (prioritizing non-foreign keys and explicit HB attributes) for schema-driven hydration
  const canonicalPool = new Map<string, any>();
  const recordCanonical = (k: string, v: any) => {
    const ck = getCanonicalKey(k);
    if (ck && v !== undefined && v !== null && String(v).trim() !== "") {
      canonicalPool.set(ck, v);
    }
  };
  Object.entries(rawUserAttrs).forEach(([k, v]) => {
    if (isForeignMarketplaceAttributeKey(k)) recordCanonical(k, v);
  });
  Object.entries(rawUserAttrs).forEach(([k, v]) => {
    if (!isForeignMarketplaceAttributeKey(k)) recordCanonical(k, v);
  });
  Object.entries(explicitHbAttrs).forEach(([k, v]) => {
    if (!isForeignMarketplaceAttributeKey(k)) recordCanonical(k, v);
  });

  const barcodeStr = String(p.barcode || p.sku || "").trim();
  const attributes: Record<string, any> = {
    merchantSku: barcodeStr,
    VaryantGroupID: `GRP-${barcodeStr}`,
    Barcode: barcodeStr,
    UrunAdi: p.name,
    UrunAciklamasi: `<p>${p.description || p.name}</p>`,
    Marka: inferredHbBrand,
    GarantiSuresi: !isNaN(resolvedHbWarranty) ? resolvedHbWarranty : 24,
    tax_vat_rate: String(p.tax_rate || rawUserAttrs.tax_vat_rate || 20),
    price: numericEffectivePrice,
    stock: computeSellableStock(p.stock_quantity, p.reserved_stock),
    kg: String(p.desi || 1),
  };

  const hasLiveSchema = Boolean(liveSchema && liveSchema.ids.size > 0);
  const protectedBaseKeys = new Set(["merchantSku", "VaryantGroupID", "Barcode", "price", "stock"]);

  if (hasLiveSchema && liveSchema) {
    const lowerToExactSchemaId = new Map<string, string>();
    liveSchema.ids.forEach((id) => {
      lowerToExactSchemaId.set(id.toLowerCase(), id);
    });

    // 1. Copy only attributes permitted by the live HB category schema (or universal base fields)
    Object.entries(rawUserAttrs).forEach(([k, v]) => {
      const exactId = liveSchema.ids.has(k)
        ? k
        : lowerToExactSchemaId.get(k.toLowerCase());
      const targetKey = exactId || (HB_UNIVERSAL_BASE_FIELDS.has(k) ? k : "");
      if (!targetKey || protectedBaseKeys.has(targetKey)) return;
      attributes[targetKey] = v;
    });

    // 2. Hydrate missing live HB schema fields from canonical product/marketplace values
    for (const item of liveSchema.items) {
      const sid = String(item.id || item.attributeId || "").trim();
      if (!sid || protectedBaseKeys.has(sid) || attributes[sid] !== undefined) continue;

      const canon = getCanonicalKey(sid) || getCanonicalKey(String(item.name || ""));
      if (sid === "Renk" || sid === "renk_variant_property" || canon === "color") {
        if (resolvedHbColor) attributes[sid] = resolvedHbColor;
      } else if (sid === "GarantiTipi" || canon === "warranty_type") {
        if (resolvedHbWarrantyType) attributes[sid] = resolvedHbWarrantyType;
      } else if (sid === "Mensei" || canon === "origin_country") {
        if (resolvedHbOrigin) attributes[sid] = resolvedHbOrigin;
      } else if (sid === "Materyal" || canon === "material") {
        if (resolvedHbMaterial) attributes[sid] = resolvedHbMaterial;
      } else if (canon && canonicalPool.has(canon)) {
        attributes[sid] = canonicalPool.get(canon);
      }
    }
  } else {
    // Live schema unavailable: strictly filter out foreign channel keys (Trendyol numeric IDs, Pazarama UUIDs)
    // and never unconditionally force GarantiTipi / Mensei / Materyal / renk_variant_property
    Object.entries(rawUserAttrs).forEach(([k, v]) => {
      if (protectedBaseKeys.has(k)) return;
      if (isForeignMarketplaceAttributeKey(k)) return;
      if (HB_OPTIONAL_COMMON_NON_UNIVERSAL_KEYS.has(k) && explicitHbAttrs[k] === undefined) return;
      attributes[k] = v;
    });
  }

  hbImages.forEach((imgUrl, idx) => {
    attributes[`Image${idx + 1}`] = imgUrl;
  });

  if (Number(categoryId) === 970) {
    const canInclude970 = (key: string) => !hasLiveSchema || Boolean(liveSchema?.ids.has(key));
    if (canInclude970("kapasite_") && !attributes.kapasite_) {
      const capMatch = String(p.name || "").match(/(\d+)\s*(gb|tb|mb)/i);
      attributes.kapasite_ = capMatch ? `${capMatch[1]} ${capMatch[2].toUpperCase()}` : "64 GB";
    }
    if (canInclude970("usb_3_0") && !attributes.usb_3_0) {
      attributes.usb_3_0 = /3\.2/i.test(p.name) ? "Var (USB 3.2)" : (/3\.1/i.test(p.name) ? "Var (USB 3.1)" : "Var");
    }
    if (canInclude970("00000PGR") && !attributes["00000PGR"]) attributes["00000PGR"] = ["Type A", "USB 3.0"];
    if (canInclude970("okuma_hizi_") && !attributes.okuma_hizi_) attributes.okuma_hizi_ = "100 MB/s";
    if (canInclude970("yazma_hizi") && !attributes.yazma_hizi) attributes.yazma_hizi = "10 MB/s";
    if (canInclude970("sifre_koruma") && !attributes.sifre_koruma) attributes.sifre_koruma = "Yok";
    if (canInclude970("000017ZC") && !attributes["000017ZC"]) attributes["000017ZC"] = ["Windows"];
  }

  // Final defensive pass: never let foreign marketplace keys leak out unless explicitly whitelisted by live schema
  for (const key of Object.keys(attributes)) {
    if (isForeignMarketplaceAttributeKey(key) && !liveSchema?.ids.has(key)) {
      delete attributes[key];
    }
  }

  return attributes;
}

function extractHbCatalogImportError(detail: any): string | null {
  if (!detail) return null;
  if (detail.success === false && detail.message) {
    return String(detail.message);
  }
  const itemInfo = Array.isArray(detail) ? detail[0] : (Array.isArray(detail?.data) ? detail.data[0] : detail);
  if (!itemInfo || typeof itemInfo !== "object") return null;

  const importStatus = String(itemInfo.importStatus || itemInfo.status || itemInfo.state || "").toUpperCase();
  const importMessages = itemInfo.importMessages || itemInfo.errors || itemInfo.failureReasons || [];
  const hasErrMsg = Array.isArray(importMessages) && importMessages.some((m: any) => typeof m === "string" || m?.severity === "ERROR" || m?.message || m?.description);

  if (importStatus === "FAILED" || importStatus === "REJECTED" || hasErrMsg) {
    const errList = Array.isArray(importMessages)
      ? importMessages.map((e: any) => typeof e === "string" ? e : (e.message || e.description || JSON.stringify(e))).filter(Boolean).join("; ")
      : String(importMessages);
    return errList || `Hepsiburada katalog aktarımı reddedildi (${importStatus || "FAILED"})`;
  }
  return null;
}

function extractHbInventoryTaskError(taskDetail: any): string | null {
  if (!taskDetail || typeof taskDetail !== "object") return null;
  const priceVals = Array.isArray(taskDetail.priceValidations) ? taskDetail.priceValidations : [];
  if (priceVals.length > 0) {
    return "Yüksek Fiyat";
  }
  const errs = Array.isArray(taskDetail.errors) ? taskDetail.errors : [];
  if (errs.length > 0) {
    const messages = errs.flatMap((e: any) => {
      if (typeof e === "string") return [e];
      if (Array.isArray(e?.errors)) return e.errors.map(String);
      return [e?.message || e?.error || JSON.stringify(e)];
    }).filter(Boolean);
    return messages.join("; ") || "Envanter yükleme hatası";
  }
  return null;
}

// 5.1 Check Single Product Live Status on Hepsiburada
router.post("/hepsiburada/check-product-status", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);
  const productId = req.body?.productId;
  if (!productId) {
    return res.status(400).json({ error: "Ürün ID gereklidir." });
  }

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let hbDb = row?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = row?.branding || {};
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik." });
    }

    const cleanSettings = { ...settings, merchantId, apiKey, apiSecret, isTestMode: Boolean(settings?.isTestMode) };
    const hbService = new HepsiburadaService(cleanSettings, storeId);

    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: "Ürün bulunamadı" });
    }
    const product = prodRes.rows[0];

    const barcode = (product.barcode || "").trim().toLowerCase();
    const sku = (product.sku || "").trim().toLowerCase();
    const name = (product.name || "").trim().toLowerCase();
    const currentHbSku = (product.hepsiburada_sku || "").trim().toLowerCase();

    // Fetch live merchant listings from Hepsiburada
    const listings = await hbService.fetchMerchantListings({ limit: 500 });
    const norm = (s: string) => s ? s.toLowerCase().replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]/g, "") : "";
    const pBcDigits = barcode.replace(/\D/g, "");
    const pCode = (product.product_code || "").trim();

    let sec = product.sector_data;
    if (typeof sec === "string") { try { sec = JSON.parse(sec); } catch { sec = {}; } }
    const altBc = Array.isArray(sec?.alternate_barcodes) ? sec.alternate_barcodes.map(String) : [];

    let mpDataPre: any = product.marketplace_data;
    if (typeof mpDataPre === "string") { try { mpDataPre = JSON.parse(mpDataPre); } catch { mpDataPre = {}; } }
    const preHbPid = String(mpDataPre?.hepsiburada?.productId || "").trim().toLowerCase();

    const matched = listings.find((l: any) => {
      const lHbSku = (l.hepsiburadaSku || "").trim();
      const lPid = (l.productId || "").trim();
      const lMSku = (l.merchantSku || "").trim();
      const lBarcode = (l.barcode || "").trim();
      const lName = (l.productName || "").trim();
      const lCleanMSku = lMSku.replace(/_\d+$/, "").replace(/-s$/i, "").trim();
      const lMSkuDigits = lMSku.replace(/\D/g, "");

      if (currentHbSku && lHbSku && norm(currentHbSku) === norm(lHbSku)) return true;
      if (currentHbSku && lPid && norm(currentHbSku) === norm(lPid)) return true;
      if (preHbPid && lPid && norm(preHbPid) === norm(lPid)) return true;
      if (preHbPid && lHbSku && norm(preHbPid) === norm(lHbSku)) return true;
      if (barcode && lBarcode && norm(barcode) === norm(lBarcode)) return true;
      if (barcode && lMSku && norm(barcode) === norm(lMSku)) return true;
      if (sku && lMSku && norm(sku) === norm(lMSku)) return true;
      if (pCode && lMSku && norm(pCode) === norm(lMSku)) return true;
      if (altBc.some((b: string) => norm(b) === norm(lMSku) || norm(b) === norm(lBarcode))) return true;

      if (pBcDigits && lMSkuDigits && lMSkuDigits.length >= 8) {
        if (pBcDigits === lMSkuDigits || pBcDigits.endsWith(lMSkuDigits) || lMSkuDigits.endsWith(pBcDigits)) return true;
      }

      if (lCleanMSku && lCleanMSku.length >= 3 && !lCleanMSku.startsWith("HBCV") && !lCleanMSku.startsWith("HBV")) {
        const normClean = norm(lCleanMSku);
        if (normClean && norm(name).includes(normClean)) return true;
        if (normClean && pCode && (norm(pCode) === normClean || normClean.includes(norm(pCode)) || norm(pCode).includes(normClean))) return true;
        if (normClean && sku && (norm(sku) === normClean || normClean.includes(norm(sku)) || norm(sku).includes(normClean))) return true;
      }

      if (name && lName && norm(name) === norm(lName)) return true;
      return false;
    });

    let mpData: any = product.marketplace_data;
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; } }
    mpData = mpData || {};
    const hbData = mpData.hepsiburada || {};

    if (matched) {
      const hbSku = matched.hepsiburadaSku || hbData.hepsiburadaSku || null;
      const pid = matched.productId || hbData.productId || null;
      const isSalable = matched.isSalable !== false && matched.status === 'ACTIVE';

      const ownHbSeller = String(settings?.merchantName || settings?.storeName || "").trim();
      const canonicalHbUrl = buildHepsiburadaProductUrl({
        name: name || "urun",
        hepsiburadaSku: hbSku,
        productId: pid,
        barcode,
        sellerName: ownHbSeller || null,
        fallbackToSearch: true,
      });

      mpData.hepsiburada = {
        ...hbData,
        hepsiburadaSku: hbSku,
        productId: pid,
        merchantSku: matched.merchantSku || barcode,
        status: matched.status || 'ACTIVE',
        isSalable,
        error: null,
        productUrl: canonicalHbUrl,
        lastChecked: new Date().toISOString()
      };

      await pool.query(
        `UPDATE products 
         SET is_hepsiburada_active = $1,
             hepsiburada_sku = COALESCE(NULLIF($2, ''), hepsiburada_sku),
             hepsiburada_url = COALESCE(NULLIF($3, ''), hepsiburada_url),
             hepsiburada_last_sync = NOW(),
             hepsiburada_last_error = NULL,
             marketplace_data = $4
         WHERE id = $5 AND store_id = $6`,
        [isSalable, hbSku, canonicalHbUrl || null, JSON.stringify(mpData), productId, storeId]
      );

      return res.json({
        success: true,
        isLive: isSalable,
        status: matched.status || 'ACTIVE',
        hepsiburadaSku: hbSku,
        productId: pid,
        productUrl: mpData.hepsiburada.productUrl,
        message: isSalable 
          ? `Hepsiburada eşleşmesi doğrulandı! Ürün canlı satışta (${hbSku || pid}).`
          : `Ürün Hepsiburada'da bulundu ancak şu an pasif durumda (Durum: ${matched.status}).`
      });
    }

    // Not matched in live listings: inspect MPOP catalog portal directly AND tracking IDs
    const catalogTrackingId = hbData.catalogTrackingId || (hbData.trackingId && hbData.trackingId !== hbData.listingTrackingId ? hbData.trackingId : null);
    const listingTrackingId = hbData.listingTrackingId || (!catalogTrackingId ? hbData.trackingId : null);

    let catalogCheck: { found: boolean; totalCatalogProducts: number; items: any[]; matched?: any } = {
      found: false,
      totalCatalogProducts: 0,
      items: []
    };
    try {
      catalogCheck = await hbService.checkCatalogProductsByStatus(hbData.merchantSku || product.barcode || product.sku);
    } catch {
      // non-blocking
    }

    let trackingDetail: any = null;
    if (catalogTrackingId) {
      try {
        trackingDetail = await hbService.checkCatalogStatus(catalogTrackingId);
      } catch (tErr: any) {
        console.warn("[HB-Status] Catalog tracking check failed:", tErr.message);
      }
    } else if (listingTrackingId) {
      try {
        trackingDetail = await hbService.checkTaskStatus(listingTrackingId);
      } catch (tErr: any) {
        console.warn("[HB-Status] Listing tracking check failed:", tErr.message);
      }
    }

    let statusMsg = "";
    let isFailed = false;
    let failureReason = "";

    if (catalogCheck.found && catalogCheck.matched) {
      const catItem = catalogCheck.matched;
      const pStatus = String(catItem.productStatus || catItem.status || "WAITING").toUpperCase();
      if (pStatus === "REJECTED" || pStatus === "MISSING_INFO") {
        isFailed = true;
        const rejectReason = catItem.rejectReason || catItem.reason || catItem.message || "";
        failureReason = rejectReason
          ? `Hepsiburada Katalog ${pStatus === "REJECTED" ? "Reddi" : "Eksik Bilgi"}: ${rejectReason}`
          : `Hepsiburada katalog incelemesinde aksiyon gerekiyor (Durum: ${pStatus}).`;
        statusMsg = failureReason;
      } else {
        statusMsg = `Ürün Hepsiburada katalog onay kuyruğunda doğrulandı (Durum: ${pStatus}).`;
      }
    } else if (catalogTrackingId) {
      const catErr = extractHbCatalogImportError(trackingDetail);
      const isTrackingMissing = Boolean(trackingDetail && trackingDetail.success === false && (Number(trackingDetail.code) === 4000 || /not found/i.test(String(trackingDetail.message || ""))));
      const itemInfo = Array.isArray(trackingDetail) ? trackingDetail[0] : (Array.isArray(trackingDetail?.data) ? trackingDetail.data[0] : trackingDetail);
      const importStatus = String(itemInfo?.importStatus || itemInfo?.status || itemInfo?.state || "").toUpperCase();

      if (catErr) {
        isFailed = true;
        failureReason = `Hepsiburada Katalog Reddi: ${catErr}`;
        statusMsg = failureReason;
      } else if (isTrackingMissing) {
        isFailed = true;
        failureReason = `Hepsiburada katalog kaydı bulunamadı (Takip No: ${catalogTrackingId} - Tracking id not found). Ürün HB satıcı paneline işlenemedi; kategoriyi kontrol edip yeniden ilana açın.`;
        statusMsg = failureReason;
      } else if (importStatus === "COMPLETED" && itemInfo?.hbSku) {
        statusMsg = `Hepsiburada katalog incelemesi tamamlandı! (HB SKU: ${itemInfo.hbSku})`;
      } else if (importStatus) {
        statusMsg = `Hepsiburada katalog inceleme aşaması: ${importStatus} (Takip No: ${catalogTrackingId})`;
      } else {
        statusMsg = `Hepsiburada katalog incelemesi sürüyor (Takip No: ${catalogTrackingId}).`;
      }
    } else {
      // No catalogTrackingId AND not present in HB MPOP catalog portal!
      isFailed = true;
      const invErr = extractHbInventoryTaskError(trackingDetail);
      if (invErr && /ListingNotFound/i.test(invErr)) {
        failureReason = "Hepsiburada katalog aktarımı hiç başlatılmamış (Kategori ID eksikti). Yalnızca fiyat/stok kuyruğuna gönderildiği için HB 'ListingNotFound' hatası döndürdü — ürün HB Panelde 'Aksiyon bekleyen ürünler' listesine bu nedenle hiç düşmedi. Kategoriyi kontrol edip yeniden ilana açın.";
      } else if (invErr) {
        failureReason = `Hepsiburada İlan Hatası: ${invErr}. Katalog oluşturma kaydı bulunmadığından yeniden ilana açılmalıdır.`;
      } else {
        failureReason = "Bu ürün için Hepsiburada katalog aktarımı hiç başlatılmamış (Katalog Takip No yok ve HB satıcı panelinde kayıt bulunamadı). Lütfen kategoriyi doğrulayıp yeniden ilana açın.";
      }
      statusMsg = failureReason;
    }

    mpData.hepsiburada = {
      ...hbData,
      status: isFailed ? 'FAILED' : 'PENDING_APPROVAL',
      trackingId: catalogTrackingId || listingTrackingId || null,
      trackingDetail: trackingDetail || hbData.trackingDetail || null,
      error: isFailed ? failureReason : null,
      lastChecked: new Date().toISOString()
    };

    await pool.query(
      `UPDATE products 
       SET is_hepsiburada_active = false,
           hepsiburada_last_error = $1,
           marketplace_data = $2
       WHERE id = $3`,
      [isFailed ? failureReason : null, JSON.stringify(mpData), productId]
    );

    return res.json({
      success: true,
      isLive: false,
      isFailed,
      status: isFailed ? 'FAILED' : 'PENDING_APPROVAL',
      error: isFailed ? failureReason : null,
      trackingId: catalogTrackingId || listingTrackingId || null,
      trackingDetail,
      message: statusMsg
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Durum sorgulanamadı." });
  }
});

// 5.2 Bulk Check & Auto-Resolve Pending Approval Products on Hepsiburada
router.post("/hepsiburada/check-bulk-pending-status", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let hbDb = row?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = row?.branding || {};
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik." });
    }

    const cleanSettings = { ...settings, merchantId, apiKey, apiSecret, isTestMode: Boolean(settings?.isTestMode) };
    const hbService = new HepsiburadaService(cleanSettings, storeId);

    // 1. Reconcile and auto-match store products with live Hepsiburada merchant listings
    const matchResult = await hbService.matchListingsWithStoreProducts({ importMissing: false });

    // 2. Inspect remaining unmatched pending records against MPOP catalog + tracking status
    const pendingRowsRes = await pool.query(
      `SELECT id, name, barcode, sku, marketplace_data, hepsiburada_last_error
       FROM products
       WHERE store_id = $1
         AND is_hepsiburada_active = false
         AND (hepsiburada_sku IS NULL OR hepsiburada_sku = '')
         AND (
           marketplace_data->'hepsiburada'->>'status' = 'PENDING_APPROVAL'
           OR marketplace_data->'hepsiburada'->>'catalogTrackingId' IS NOT NULL
           OR marketplace_data->'hepsiburada'->>'listingTrackingId' IS NOT NULL
         )`,
      [storeId]
    );

    let failedCount = 0;
    let remainingPending = 0;

    if (pendingRowsRes.rows.length > 0) {
      const catalogCheck = await hbService.checkCatalogProductsByStatus().catch(() => ({
        found: false,
        totalCatalogProducts: 0,
        items: [] as any[]
      }));
      const norm = (s: any) => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

      for (const prod of pendingRowsRes.rows) {
        let mpData: any = prod.marketplace_data;
        if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch { mpData = {}; } }
        mpData = mpData || {};
        const hbData = mpData.hepsiburada || {};
        const catTid = hbData.catalogTrackingId || (hbData.trackingId && hbData.trackingId !== hbData.listingTrackingId ? hbData.trackingId : null);
        const listTid = hbData.listingTrackingId || (!catTid ? hbData.trackingId : null);
        const bcNorm = norm(hbData.merchantSku || prod.barcode || prod.sku);

        const catalogItem = catalogCheck.items.find((it: any) =>
          [it.merchantSku, it.MerchantSku, it.barcode, it.Barcode].some((c) => c && norm(c) === bcNorm)
        );

        let failureReason: string | null = null;
        if (catalogItem) {
          const st = String(catalogItem.productStatus || catalogItem.status || "WAITING").toUpperCase();
          if (st === "REJECTED" || st === "MISSING_INFO") {
            failureReason = catalogItem.rejectReason || catalogItem.reason || `Hepsiburada katalog incelemesi reddedildi (${st}).`;
          } else {
            remainingPending++;
            continue;
          }
        } else if (catTid) {
          try {
            const detail = await hbService.checkCatalogStatus(catTid);
            const catErr = extractHbCatalogImportError(detail);
            const isMissing = Boolean(detail && detail.success === false && (Number(detail.code) === 4000 || /not found/i.test(String(detail.message || ""))));
            if (catErr) {
              failureReason = `Hepsiburada Katalog Reddi: ${catErr}`;
            } else if (isMissing) {
              failureReason = `Hepsiburada katalog kaydı bulunamadı (Takip No: ${catTid} - Tracking id not found).`;
            } else {
              remainingPending++;
              continue;
            }
          } catch {
            remainingPending++;
            continue;
          }
        } else {
          // No catalogTrackingId and not in HB MPOP catalog portal
          let taskDetail: any = null;
          if (listTid) {
            taskDetail = await hbService.checkTaskStatus(listTid).catch(() => null);
          }
          const invErr = extractHbInventoryTaskError(taskDetail);
          if (invErr && /ListingNotFound/i.test(invErr)) {
            failureReason = "Katalog aktarımı hiç başlatılmamış (Kategori ID eksikti); HB 'ListingNotFound' hatası döndürdü. Kategoriyi doğrulayıp yeniden ilana açın.";
          } else {
            failureReason = invErr
              ? `Hepsiburada İlan Hatası: ${invErr}`
              : "Katalog aktarımı hiç başlatılmamış (Katalog Takip No yok ve HB panelde kayıt bulunamadı). Yeniden ilana açın.";
          }
        }

        if (failureReason) {
          failedCount++;
          mpData.hepsiburada = {
            ...hbData,
            status: 'FAILED',
            error: failureReason,
            lastChecked: new Date().toISOString()
          };
          await pool.query(
            `UPDATE products
             SET is_hepsiburada_active = false,
                 hepsiburada_last_error = $1,
                 marketplace_data = $2
             WHERE id = $3 AND store_id = $4`,
            [failureReason, JSON.stringify(mpData), prod.id, storeId]
          );
        }
      }
    }

    let summaryMsg = "";
    if (matchResult.matchedCount > 0) {
      summaryMsg = `${matchResult.matchedCount} ürün Hepsiburada'da onaylanmış bulundu ve 'Satışta' durumuna geçirildi!`;
      if (failedCount > 0) summaryMsg += ` (${failedCount} ürün katalog hatası tespit edildi.)`;
      else if (remainingPending > 0) summaryMsg += ` (${remainingPending} ürün incelemede.)`;
    } else if (failedCount > 0) {
      summaryMsg = `${failedCount} ürünün Hepsiburada katalog/ilan aktarımında hata tespit edildi (Hatalı sekmesinden detayları görebilirsiniz).${remainingPending > 0 ? ` ${remainingPending} ürün katalog onayında bekliyor.` : ""}`;
    } else {
      summaryMsg = remainingPending > 0
        ? `Hepsiburada canlı liste ve katalog tarandı. ${remainingPending} ürün gerçekten Hepsiburada katalog onay kuyruğunda bekliyor.`
        : "Hepsiburada canlı liste ve katalog tarandı. Onay bekleyen ürün bulunmuyor.";
    }

    return res.json({
      success: true,
      totalListings: matchResult.totalListings,
      matchedCount: matchResult.matchedCount,
      updatedCount: matchResult.updatedCount + failedCount,
      failedCount,
      remainingPending,
      message: summaryMsg
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Toplu onay sorgulaması gerçekleştirilemedi." });
  }
});

// 6. Publish / Update Single Product to Hepsiburada
router.post("/hepsiburada/publish", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);
  const productId = req.body.productId;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });
    
    let hbDb = storeRes.rows[0]?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = storeRes.rows[0]?.branding || {};
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden API anahtarlarınızı kaydedin)" });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return res.status(404).json({ error: "Ürün bulunamadı" });

    if (String(p.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(p.category || "").trim())) {
      return res.status(400).json({ error: `"${p.name}" bir Hizmet/Servis kalemi olduğu için e-Mağaza (Hepsiburada) listelerine eklenemez.` });
    }

    const sellableHbStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
    if (Number(p.price || 0) <= 0 || sellableHbStock <= 0) {
      const reasons = [];
      if (Number(p.price || 0) <= 0) reasons.push("fiyatı 0₺");
      if (sellableHbStock <= 0) reasons.push(Number(p.reserved_stock || 0) > 0 ? "tüm stok rezerveli (satılabilir 0)" : "stoğu yetersiz (0/negatif)");
      return res.status(400).json({ error: `"${p.name}" ürününün ${reasons.join(" ve ")} olduğu için Hepsiburada'da satışa açılamaz. Lütfen fiyat ve stoğu güncelleyin.` });
    }

    if (!p.barcode || !p.barcode.trim()) {
      return res.status(400).json({ error: `"${p.name}" ürününün barkodu eksik. Hepsiburada'da satışa açmak için geçerli bir barkod gereklidir.` });
    }

    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") {
      try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
    }
    mpData = mpData || {};
    const hbData = mpData.hepsiburada || (mpData.categoryId !== undefined ? mpData : {});

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const storeInfoRes = await pool.query("SELECT currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeInfo = storeInfoRes.rows[0];
    const rates = storeInfo?.currency_rates || storeInfo?.branding?.currency_rates || {};

    let rawPrice = parseFloat(p.price || "0");
    const curr = (p.currency || "TRY").toUpperCase();
    if (curr === "USD" && rates.USD) {
      rawPrice = rawPrice * Number(rates.USD);
    } else if (curr === "EUR" && rates.EUR) {
      rawPrice = rawPrice * Number(rates.EUR);
    } else if (curr === "GBP" && rates.GBP) {
      rawPrice = rawPrice * Number(rates.GBP);
    }

    const effectivePrice = hbService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
    const numericEffectivePrice = Number(effectivePrice.toFixed(2));

    // Check if user passed a Hepsiburada SKU or direct URL in request body
    let inputHbUrl = req.body.hepsiburadaUrl || req.body.hepsiburada_url;
    let inputHbSku = req.body.hepsiburadaSku || req.body.hepsiburada_sku;

    if (inputHbUrl && String(inputHbUrl).startsWith('http')) {
      const match = String(inputHbUrl).match(/(?:pm-|p-|\/|\bq=)(HBC[V0-9A-Z]+|HBV[0-9A-Z]+|HB[0-9A-Z]+|BS[0-9A-Z]+)/i);
      if (match && !inputHbSku) {
        inputHbSku = match[1].toUpperCase();
      }
    }

    let resolvedHbSku = inputHbSku || p.hepsiburada_sku || hbData.hepsiburadaSku || hbData.hbSku || "";
    let resolvedHbProductId = hbData.productId || "";
    let resolvedHbMerchantSku = hbData.merchantSku || p.barcode.trim();

    // Always reconcile with live Hepsiburada listings first if resolvedHbSku is empty OR is a parent Catalog ID
    const upperInitialSku = String(resolvedHbSku || "").trim().toUpperCase();
    const isParentCatalogIdOnly =
      upperInitialSku &&
      (upperInitialSku.startsWith("HBC0") || upperInitialSku.startsWith("HB0")) &&
      !upperInitialSku.startsWith("HBCV") &&
      !upperInitialSku.startsWith("HBV");

    if (!resolvedHbSku || isParentCatalogIdOnly || !hbData.merchantSku) {
      try {
        const listings = await hbService.fetchMerchantListings({ limit: 500 });
        const norm = (s: any) => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
        const matched = listings.find((l: any) =>
          (resolvedHbSku && l.hepsiburadaSku && norm(l.hepsiburadaSku) === norm(resolvedHbSku)) ||
          (resolvedHbSku && l.productId && norm(l.productId) === norm(resolvedHbSku)) ||
          (resolvedHbProductId && l.productId && norm(l.productId) === norm(resolvedHbProductId)) ||
          (l.merchantSku && norm(l.merchantSku) === norm(p.barcode)) ||
          (l.barcode && norm(l.barcode) === norm(p.barcode)) ||
          (p.sku && l.merchantSku && norm(l.merchantSku) === norm(p.sku))
        );
        if (matched) {
          if (matched.hepsiburadaSku) resolvedHbSku = matched.hepsiburadaSku;
          if (matched.productId) resolvedHbProductId = matched.productId;
          if (matched.merchantSku) resolvedHbMerchantSku = matched.merchantSku;
        }
      } catch {
        // non-blocking
      }
    }

    const { categoryId } = await resolveHepsiburadaCategoryIdForProduct(p, mpData, hbData, cleanSettings, storeId);
    const liveSchema = await resolveLiveHbCategorySchema(hbService, categoryId);
    let attributes = buildHepsiburadaCatalogAttributes(
      p,
      mpData,
      hbData,
      categoryId,
      numericEffectivePrice,
      req,
      cleanSettings,
      liveSchema
    );

    // 1. If product does NOT yet exist in HB listings, we MUST submit a real Catalog Import with a valid leaf categoryId!
    let catalogTrackingId: string | undefined;
    let listingTrackingId: string | null = null;
    if (!resolvedHbSku || isParentCatalogIdOnly) {
      if (!categoryId) {
        const missingCatErr = `"${p.name}" için Hepsiburada kategori eşleşmesi bulunamadı (Ürün kategorisi: ${p.category || "Yok"}${p.sub_category ? " > " + p.sub_category : ""}). Katalog oluşturulabilmesi için lütfen önce kategori seçin.`;
        mpData.hepsiburada = {
          ...hbData,
          status: 'FAILED',
          error: missingCatErr,
          lastSync: new Date().toISOString()
        };
        await pool.query(
          `UPDATE products SET is_hepsiburada_active = false, hepsiburada_last_error = $1, marketplace_data = $2 WHERE id = $3 AND store_id = $4`,
          [missingCatErr, JSON.stringify(mpData), productId, storeId]
        );
        return res.status(400).json({ error: missingCatErr });
      }

      if (!attributes.Image1) {
        const missingImgErr = `"${p.name}" ürününde geçerli bir ürün görseli (Image1) bulunamadı. Hepsiburada yeni katalog açılışı için HTTP/HTTPS görsel URL'i zorunludur.`;
        mpData.hepsiburada = {
          ...hbData,
          categoryId: Number(categoryId),
          status: 'FAILED',
          error: missingImgErr,
          lastSync: new Date().toISOString()
        };
        await pool.query(
          `UPDATE products SET is_hepsiburada_active = false, hepsiburada_last_error = $1, marketplace_data = $2 WHERE id = $3 AND store_id = $4`,
          [missingImgErr, JSON.stringify(mpData), productId, storeId]
        );
        return res.status(400).json({ error: missingImgErr });
      }

      // Do NOT swallow catalog import errors — auto-strip any rejected "The field X is ignored" keys once, otherwise surface exact HB rejections
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const catRes = await hbService.importCatalogProducts([
            {
              categoryId: Number(categoryId),
              attributes
            }
          ]);
          catalogTrackingId = catRes.trackingId;
          if (!catRes.success || !catalogTrackingId) {
            throw new Error(catRes.message || "Hepsiburada katalog aktarımı başlatılamadı (trackingId dönmedi).");
          }

          // Briefly poll catalog status (~1.5s) to catch immediate schema/attribute/brand rejections
          await new Promise((r) => setTimeout(r, 1500));
          let immediateErr: string | null = null;
          try {
            const immediateStatus = await hbService.checkCatalogStatus(catalogTrackingId);
            immediateErr = extractHbCatalogImportError(immediateStatus);
          } catch {
            // non-blocking poll timeout/error
          }

          if (immediateErr) {
            const ignoredFields = parseIgnoredFieldsFromHbError(immediateErr);
            if (attempt === 1 && ignoredFields.length > 0) {
              const { cleaned, removed } = stripIgnoredFieldsFromHbAttributes(attributes, ignoredFields);
              if (removed.length > 0) {
                console.warn(`[HB Publish] Stripped ignored fields (${removed.join(", ")}) for product ${productId} and retrying...`);
                attributes = cleaned;
                continue;
              }
            }
            throw new Error(`Hepsiburada Katalog Reddi: ${immediateErr}`);
          }
          break;
        } catch (attemptErr: any) {
          const msg = String(attemptErr?.message || "");
          const ignoredFields = parseIgnoredFieldsFromHbError(msg);
          if (attempt === 1 && ignoredFields.length > 0) {
            const { cleaned, removed } = stripIgnoredFieldsFromHbAttributes(attributes, ignoredFields);
            if (removed.length > 0) {
              console.warn(`[HB Publish] Retrying product ${productId} after stripping ignored fields (${removed.join(", ")})`);
              attributes = cleaned;
              continue;
            }
          }
          throw attemptErr;
        }
      }
    } else {
      // 2. Product already exists in HB catalog/listings -> update price, stock, dispatchTime via Listing API
      const result = await hbService.updatePriceAndStock([
        {
          HepsiburadaSku: resolvedHbSku,
          MerchantSku: resolvedHbMerchantSku,
          Price: effectivePrice,
          AvailableStock: computeSellableStock(p.stock_quantity, p.reserved_stock),
          DispatchTime: Math.max(1, Math.floor(Number(hbData.dispatchTime || cleanSettings.defaultDispatchTime || 1) || 1)),
        }
      ]);
      listingTrackingId = result.trackingId || null;
    }

    const isLive = Boolean(resolvedHbSku) && !isParentCatalogIdOnly;
    const upperHbSku = String(resolvedHbSku || '').toUpperCase();
    const isMasterHbSku = Boolean(
      resolvedHbSku && 
      (upperHbSku.startsWith('HBC') || upperHbSku.startsWith('HB0') || upperHbSku.startsWith('HB') || upperHbSku.startsWith('BS')) && 
      !upperHbSku.startsWith('HBCV') && 
      !upperHbSku.startsWith('HBV')
    );
    const isVariantHbSku = Boolean(
      resolvedHbSku && 
      (upperHbSku.startsWith('HBCV') || upperHbSku.startsWith('HBV'))
    );

    const ownHbSeller = String(settings?.merchantName || settings?.storeName || "").trim();
    let resolvedHbProductUrl: string | undefined = undefined;
    if (isLive) {
      resolvedHbProductUrl =
        buildHepsiburadaProductUrl({
          name: p.name || "urun",
          hepsiburadaSku: resolvedHbSku || null,
          productId: resolvedHbProductId || null,
          directUrl: inputHbUrl && !String(inputHbUrl).includes("/ara?") ? String(inputHbUrl) : null,
          fallbackSku: p.sku || p.product_code || null,
          barcode: p.barcode || null,
          sellerName: ownHbSeller || null,
          fallbackToSearch: true,
        }) || undefined;
    }

    // Update product marketplace metadata
    mpData.hepsiburada = {
      ...hbData,
      categoryId: categoryId ? Number(categoryId) : undefined,
      attributes,
      price: numericEffectivePrice,
      stock: computeSellableStock(p.stock_quantity, p.reserved_stock),
      hepsiburadaSku: resolvedHbSku || hbData.hepsiburadaSku || null,
      merchantSku: resolvedHbMerchantSku,
      productId: resolvedHbProductId || hbData.productId || (isMasterHbSku ? resolvedHbSku : null),
      status: isLive ? 'ACTIVE' : 'PENDING_APPROVAL',
      productUrl: resolvedHbProductUrl,
      catalogTrackingId: catalogTrackingId || hbData.catalogTrackingId || null,
      listingTrackingId: listingTrackingId || null,
      error: null,
      lastSync: new Date().toISOString()
    };

    await pool.query(
      `UPDATE products 
       SET is_hepsiburada_active = $1,
           hepsiburada_sku = COALESCE(NULLIF($2, ''), hepsiburada_sku),
           hepsiburada_url = COALESCE(NULLIF($3, ''), hepsiburada_url),
           hepsiburada_last_sync = NOW(), 
           hepsiburada_last_error = NULL, 
           marketplace_data = $4 
       WHERE id = $5 AND store_id = $6`,
      [isLive, resolvedHbSku || null, resolvedHbProductUrl || null, JSON.stringify(mpData), productId, storeId]
    );

    const message = isLive
      ? `"${p.name}" Hepsiburada kataloğunda eşleşti ve canlı satışa açıldı! (HB SKU: ${resolvedHbSku})`
      : `"${p.name}" Hepsiburada kataloğuna başarıyla iletildi ve içerik/barkod incelemesi başlatıldı (Takip No: ${catalogTrackingId}). HB Satıcı Panelinde 'Aksiyon bekleyen ürünler > Kontrol aşamasında' sekmesine kısa süre içinde yansıyacaktır.`;

    res.json({
      success: true,
      isLive,
      status: isLive ? 'ACTIVE' : 'PENDING_APPROVAL',
      message,
      effectivePrice,
      trackingId: catalogTrackingId || listingTrackingId,
      catalogTrackingId,
      listingTrackingId,
      hepsiburadaSku: resolvedHbSku || null,
      marketplace_data: mpData
    });
  } catch (e: any) {
    const errMsg = e.message || "Hepsiburada ürün aktarımı başarısız.";
    if (productId) {
      await pool.query(
        `UPDATE products
         SET is_hepsiburada_active = false,
             hepsiburada_last_error = $1,
             marketplace_data = jsonb_set(
               jsonb_set(COALESCE(marketplace_data, '{}'::jsonb), '{hepsiburada,status}', '"FAILED"'::jsonb, true),
               '{hepsiburada,error}',
               to_jsonb($1::text),
               true
             )
         WHERE id = $2 AND store_id = $3`,
        [errMsg, productId, storeId]
      ).catch(() => {});
    }
    res.status(400).json({ error: errMsg });
  }
});

// 6b. Bulk Publish / Update Selected Products to Hepsiburada
router.post("/hepsiburada/bulk-publish", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);
  const productIds = req.body.productIds;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let hbDb = storeRes.rows[0]?.hepsiburada_settings || {};
    if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = storeRes.rows[0]?.branding || {};
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden API anahtarlarınızı kaydedin)" });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    let query = "SELECT * FROM products WHERE store_id = $1";
    const params: any[] = [storeId];
    if (Array.isArray(productIds) && productIds.length > 0) {
      query += " AND id = ANY($2)";
      params.push(productIds);
    } else {
      query += " AND barcode IS NOT NULL AND barcode != ''";
    }

    const prodRes = await pool.query(query, params);
    const products = prodRes.rows;

    if (products.length === 0) {
      return res.status(400).json({ error: "İlana açılacak uygun barkodlu ürün bulunamadı." });
    }

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const storeInfoRes = await pool.query("SELECT currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeInfo = storeInfoRes.rows[0];
    const rates = storeInfo?.currency_rates || storeInfo?.branding?.currency_rates || {};

    // Fetch live listings once so already-matched barcodes update inventory instead of creating duplicate catalog items
    let liveListings: any[] = [];
    try {
      liveListings = await hbService.fetchMerchantListings({ limit: 500 });
    } catch {
      liveListings = [];
    }
    const norm = (s: any) => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

    let liveCategoriesCache: any[] | undefined = undefined;
    const liveSchemaCache = new Map<number, LiveHbCategorySchema | null>();
    const inventoryItems: any[] = [];
    const catalogImportItems: any[] = [];
    const skippedItems: any[] = [];

    for (const p of products) {
      if (!p.barcode || !p.barcode.trim()) {
        skippedItems.push({ id: p.id, name: p.name, reason: "Barkod eksik" });
        continue;
      }
      if (String(p.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(p.category || "").trim())) {
        skippedItems.push({ id: p.id, name: p.name, reason: "Hizmet kalemi" });
        continue;
      }

      const sellableStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
      let rawPrice = parseFloat(p.price || "0");
      const curr = (p.currency || "TRY").toUpperCase();
      if (curr === "USD" && rates.USD) rawPrice *= Number(rates.USD);
      else if (curr === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
      else if (curr === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

      if (rawPrice <= 0 || sellableStock <= 0) {
        skippedItems.push({ id: p.id, name: p.name, reason: rawPrice <= 0 ? "Fiyat 0" : "Stok 0" });
        continue;
      }

      const effectivePrice = hbService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
      const numericEffectivePrice = Number(effectivePrice.toFixed(2));

      let mpData: any = p.marketplace_data;
      if (typeof mpData === "string") {
        try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
      }
      mpData = mpData || {};
      const hbData = mpData.hepsiburada || {};

      let resolvedHbSku = p.hepsiburada_sku || hbData.hepsiburadaSku || "";
      let resolvedMerchantSku = hbData.merchantSku || p.barcode.trim();
      let resolvedPid = hbData.productId || "";

      const upperSku = String(resolvedHbSku || "").trim().toUpperCase();
      const isParentOnly = upperSku && (upperSku.startsWith("HBC0") || upperSku.startsWith("HB0")) && !upperSku.startsWith("HBCV") && !upperSku.startsWith("HBV");

      if ((!resolvedHbSku || isParentOnly) && liveListings.length > 0) {
        const matched = liveListings.find((l: any) =>
          (resolvedHbSku && l.hepsiburadaSku && norm(l.hepsiburadaSku) === norm(resolvedHbSku)) ||
          (l.merchantSku && norm(l.merchantSku) === norm(p.barcode)) ||
          (l.barcode && norm(l.barcode) === norm(p.barcode)) ||
          (p.sku && l.merchantSku && norm(l.merchantSku) === norm(p.sku))
        );
        if (matched) {
          if (matched.hepsiburadaSku) resolvedHbSku = matched.hepsiburadaSku;
          if (matched.merchantSku) resolvedMerchantSku = matched.merchantSku;
          if (matched.productId) resolvedPid = matched.productId;
        }
      }

      const finalUpperSku = String(resolvedHbSku || "").trim().toUpperCase();
      const hasLiveSku = Boolean(resolvedHbSku) && !((finalUpperSku.startsWith("HBC0") || finalUpperSku.startsWith("HB0")) && !finalUpperSku.startsWith("HBCV") && !finalUpperSku.startsWith("HBV"));

      if (hasLiveSku) {
        mpData.hepsiburada = {
          ...hbData,
          hepsiburadaSku: resolvedHbSku,
          merchantSku: resolvedMerchantSku,
          productId: resolvedPid || hbData.productId || null,
          price: numericEffectivePrice,
          stock: sellableStock,
          status: 'ACTIVE',
          error: null,
          lastSync: new Date().toISOString()
        };
        inventoryItems.push({
          productId: p.id,
          mpData,
          resolvedHbSku,
          MerchantSku: resolvedMerchantSku,
          HepsiburadaSku: resolvedHbSku,
          Price: effectivePrice,
          AvailableStock: sellableStock,
          DispatchTime: cleanSettings.defaultDispatchTime || 1,
        });
      } else {
        const catResolution = await resolveHepsiburadaCategoryIdForProduct(p, mpData, hbData, cleanSettings, storeId, liveCategoriesCache);
        if (catResolution.liveCategories) liveCategoriesCache = catResolution.liveCategories;
        const categoryId = catResolution.categoryId;

        if (!categoryId) {
          const reason = `Kategori eşleşmesi eksik (${p.category || "Genel"})`;
          skippedItems.push({ id: p.id, name: p.name, reason });
          mpData.hepsiburada = { ...hbData, status: 'FAILED', error: reason, lastSync: new Date().toISOString() };
          await pool.query(
            `UPDATE products SET is_hepsiburada_active = false, hepsiburada_last_error = $1, marketplace_data = $2 WHERE store_id = $3 AND id = $4`,
            [reason, JSON.stringify(mpData), storeId, p.id]
          );
          continue;
        }

        const liveSchema = await resolveLiveHbCategorySchema(hbService, categoryId, liveSchemaCache);
        const attributes = buildHepsiburadaCatalogAttributes(
          p,
          mpData,
          hbData,
          categoryId,
          numericEffectivePrice,
          req,
          cleanSettings,
          liveSchema
        );
        if (!attributes.Image1) {
          const reason = "Ürün görseli (Image1) eksik";
          skippedItems.push({ id: p.id, name: p.name, reason });
          mpData.hepsiburada = { ...hbData, categoryId: Number(categoryId), status: 'FAILED', error: reason, lastSync: new Date().toISOString() };
          await pool.query(
            `UPDATE products SET is_hepsiburada_active = false, hepsiburada_last_error = $1, marketplace_data = $2 WHERE store_id = $3 AND id = $4`,
            [reason, JSON.stringify(mpData), storeId, p.id]
          );
          continue;
        }

        mpData.hepsiburada = {
          ...hbData,
          categoryId: Number(categoryId),
          attributes,
          merchantSku: resolvedMerchantSku,
          price: numericEffectivePrice,
          stock: sellableStock,
          status: 'PENDING_APPROVAL',
          error: null,
          lastSync: new Date().toISOString()
        };
        catalogImportItems.push({
          productId: p.id,
          mpData,
          payload: {
            categoryId: Number(categoryId),
            attributes
          }
        });
      }
    }

    if (inventoryItems.length === 0 && catalogImportItems.length === 0) {
      return res.status(400).json({
        error: skippedItems.length > 0
          ? `Hiçbir ürün gönderilemedi: ${skippedItems.slice(0, 3).map((s) => `${s.name} (${s.reason})`).join(", ")}`
          : "İlana açılacak uygun ürün bulunamadı.",
        skipped: skippedItems
      });
    }

    let invTrackingId: string | undefined;
    let catTrackingId: string | undefined;

    if (inventoryItems.length > 0) {
      const invRes = await hbService.updatePriceAndStock(
        inventoryItems.map(({ MerchantSku, HepsiburadaSku, Price, AvailableStock, DispatchTime }) => ({
          MerchantSku,
          HepsiburadaSku,
          Price,
          AvailableStock,
          DispatchTime,
        }))
      );
      invTrackingId = invRes.trackingId;
      for (const item of inventoryItems) {
        item.mpData.hepsiburada.listingTrackingId = invTrackingId || null;
        await pool.query(
          `UPDATE products 
           SET is_hepsiburada_active = true,
               hepsiburada_sku = COALESCE(NULLIF($1, ''), hepsiburada_sku),
               hepsiburada_last_sync = NOW(), 
               hepsiburada_last_error = NULL,
               marketplace_data = $2
           WHERE store_id = $3 AND id = $4`,
          [item.resolvedHbSku || null, JSON.stringify(item.mpData), storeId, item.productId]
        );
      }
    }

    if (catalogImportItems.length > 0) {
      const CHUNK_SIZE = 50;
      for (let i = 0; i < catalogImportItems.length; i += CHUNK_SIZE) {
        const chunk = catalogImportItems.slice(i, i + CHUNK_SIZE);
        const catRes = await hbService.importCatalogProducts(chunk.map((c) => c.payload));
        if (!catRes.success || !catRes.trackingId) {
          throw new Error(catRes.message || "Toplu Hepsiburada katalog aktarımı takip numarası döndürmedi.");
        }
        catTrackingId = catRes.trackingId;
        for (const item of chunk) {
          item.mpData.hepsiburada.catalogTrackingId = catTrackingId;
          item.mpData.hepsiburada.listingTrackingId = null;
          await pool.query(
            `UPDATE products
             SET is_hepsiburada_active = false,
                 hepsiburada_last_sync = NOW(),
                 hepsiburada_last_error = NULL,
                 marketplace_data = $1
             WHERE store_id = $2 AND id = $3`,
            [JSON.stringify(item.mpData), storeId, item.productId]
          );
        }
      }
    }

    const totalSynced = inventoryItems.length + catalogImportItems.length;
    res.json({ 
      success: true, 
      syncedCount: totalSynced,
      inventoryUpdatedCount: inventoryItems.length,
      catalogSubmittedCount: catalogImportItems.length,
      skippedCount: skippedItems.length, 
      skipped: skippedItems, 
      trackingId: catTrackingId || invTrackingId,
      catalogTrackingId: catTrackingId || null,
      listingTrackingId: invTrackingId || null,
      message: `${totalSynced} ürün Hepsiburada'ya iletildi (${inventoryItems.length} mevcut ilan güncellendi, ${catalogImportItems.length} yeni ürün katalog onayına gönderildi${skippedItems.length > 0 ? `, ${skippedItems.length} ürün atlandı` : ""}).` 
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Toplu Hepsiburada ilana açma başarısız." });
  }
});

// 6b-2. Revise Catalog Images (Image1..Image5) & Attributes on Existing / Live Hepsiburada Products
router.post("/hepsiburada/revise-catalog", authenticate, async (req: any, res) => {
  const storeId = Number(getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId) || req.user?.store_id || 1);
  const rawIds = Array.isArray(req.body?.productIds)
    ? req.body.productIds
    : (req.body?.productId ? [req.body.productId] : []);
  const productIds: number[] = Array.from(
    new Set(rawIds.map((id: any) => Number(id)).filter((id: number) => Number.isFinite(id) && id > 0))
  );

  if (productIds.length === 0) {
    return res.status(400).json({ error: "Revize edilecek en az bir ürün seçilmelidir." });
  }

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let hbDb = storeRes.rows[0]?.hepsiburada_settings || {};
    if (typeof hbDb === "string") { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
    let branding = storeRes.rows[0]?.branding || {};
    if (typeof branding === "string") { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const settings = { ...(branding?.hepsiburada_settings || {}), ...(hbDb || {}) };
    const rates = storeRes.rows[0]?.currency_rates || branding?.currency_rates || {};

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden API anahtarlarınızı kaydedin)." });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode),
    };
    const hbService = new HepsiburadaService(cleanSettings, storeId);

    const prodsRes = await pool.query(
      `SELECT * FROM products WHERE store_id = $1 AND id = ANY($2::int[])`,
      [storeId, productIds]
    );
    if (prodsRes.rows.length === 0) {
      return res.status(404).json({ error: "Seçilen ürünler mağazada bulunamadı." });
    }

    let liveCategoriesCache: any[] | undefined;
    const liveSchemaCache = new Map<number, LiveHbCategorySchema | null>();
    const revisionItems: Array<{
      productId: number;
      name: string;
      mpData: any;
      imagesCount: number;
      merchantSku: string;
      payload: { categoryId: number; attributes: Record<string, any> };
    }> = [];
    const skippedItems: Array<{ id: number; name: string; reason: string }> = [];

    for (const p of prodsRes.rows) {
      if (String(p.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(p.category || "").trim())) {
        skippedItems.push({ id: p.id, name: p.name, reason: "Hizmet/Servis kalemi" });
        continue;
      }

      let mpData = p.marketplace_data || {};
      if (typeof mpData === "string") {
        try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
      }
      const hbData = mpData.hepsiburada || {};
      const resolvedMerchantSku = String(hbData.merchantSku || p.barcode || p.sku || "").trim();
      if (!resolvedMerchantSku) {
        skippedItems.push({ id: p.id, name: p.name, reason: "Barkod / MerchantSku eksik" });
        continue;
      }

      let rawPrice = parseFloat(p.price || "0");
      const curr = String(p.currency || "TRY").toUpperCase().trim();
      if ((curr === "USD" || curr === "$") && Number(rates.USD) > 0) rawPrice *= Number(rates.USD);
      else if ((curr === "EUR" || curr === "€") && Number(rates.EUR) > 0) rawPrice *= Number(rates.EUR);
      else if ((curr === "GBP" || curr === "£") && Number(rates.GBP) > 0) rawPrice *= Number(rates.GBP);
      const effectivePrice = hbService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
      const numericEffectivePrice = Math.max(1, Number((Number.isFinite(effectivePrice) ? effectivePrice : (rawPrice || 1)).toFixed(2)));

      // Resolve leaf categoryId (store mappings -> product override -> live HB catalog lookup fallback)
      const catResolution = await resolveHepsiburadaCategoryIdForProduct(p, mpData, hbData, cleanSettings, storeId, liveCategoriesCache);
      if (catResolution.liveCategories) liveCategoriesCache = catResolution.liveCategories;
      let categoryId: number | "" = catResolution.categoryId;

      if (!categoryId) {
        try {
          const catStatus = await hbService.checkCatalogProductsByStatus(resolvedMerchantSku);
          const matchedCatId = Number(catStatus?.matched?.categoryId || 0);
          if (matchedCatId > 0) {
            categoryId = matchedCatId;
          }
        } catch {
          // non-blocking fallback
        }
      }

      if (!categoryId) {
        skippedItems.push({
          id: p.id,
          name: p.name,
          reason: `Hepsiburada alt kategori eşleşmesi bulunamadı (${p.category || "Genel"})`
        });
        continue;
      }

      const liveSchema = await resolveLiveHbCategorySchema(hbService, categoryId, liveSchemaCache);
      const attributes = buildHepsiburadaCatalogAttributes(
        p,
        mpData,
        hbData,
        categoryId,
        numericEffectivePrice,
        req,
        cleanSettings,
        liveSchema
      );
      // Lock merchantSku to the product's actual live HB merchantSku so HB targets the existing listing card
      attributes.merchantSku = resolvedMerchantSku;
      if (p.barcode && String(p.barcode).trim()) {
        attributes.Barcode = String(p.barcode).trim();
      }

      const sentImagesCount = [attributes.Image1, attributes.Image2, attributes.Image3, attributes.Image4, attributes.Image5].filter(Boolean).length;
      if (sentImagesCount === 0) {
        skippedItems.push({
          id: p.id,
          name: p.name,
          reason: "Geçerli HTTP/HTTPS ürün görseli bulunamadı"
        });
        continue;
      }

      mpData.hepsiburada = {
        ...hbData,
        categoryId: Number(categoryId),
        merchantSku: resolvedMerchantSku,
        attributes,
        sentImagesCount,
        lastImageRevisionSync: new Date().toISOString(),
      };

      revisionItems.push({
        productId: p.id,
        name: p.name,
        mpData,
        imagesCount: sentImagesCount,
        merchantSku: resolvedMerchantSku,
        payload: {
          categoryId: Number(categoryId),
          attributes,
        },
      });
    }

    if (revisionItems.length === 0) {
      return res.status(400).json({
        error: skippedItems.length > 0
          ? `Görsel revizyonu gönderilemedi: ${skippedItems.slice(0, 3).map((s) => `${s.name} (${s.reason})`).join(", ")}`
          : "Revize edilecek uygun ürün bulunamadı.",
        skipped: skippedItems,
      });
    }

    let lastTrackingId: string | null = null;
    const immediateWarnings: Array<{ id?: number; name?: string; reason: string; isMatchedCatalogLock?: boolean }> = [];
    const CHUNK_SIZE = 50;

    for (let i = 0; i < revisionItems.length; i += CHUNK_SIZE) {
      const chunk = revisionItems.slice(i, i + CHUNK_SIZE);
      const catRes = await hbService.importCatalogProducts(chunk.map((c) => c.payload));
      if (!catRes.success || !catRes.trackingId) {
        throw new Error(catRes.message || "Hepsiburada katalog görsel revizyonu takip numarası döndürmedi.");
      }
      lastTrackingId = catRes.trackingId;

      // Briefly poll status (~1.5s) to detect matched/locked catalog rejections immediately
      await new Promise((r) => setTimeout(r, 1500));
      let chunkImmediateError: string | null = null;
      try {
        const immediateStatus = await hbService.checkCatalogStatus(lastTrackingId);
        chunkImmediateError = extractHbCatalogImportError(immediateStatus);
      } catch {
        // non-blocking; HB often takes >1.5s to process larger batches
      }

      const isMatchedCatalogLock = Boolean(
        chunkImmediateError &&
        /matched|in catalog progress|can not update|cannot update|already exist|kilitli|byhbadmin|onaylı katalog/i.test(chunkImmediateError)
      );

      if (chunkImmediateError) {
        immediateWarnings.push({
          reason: chunkImmediateError,
          isMatchedCatalogLock,
        });
      }

      // Persist updated attributes & revision tracking WITHOUT altering live status, hepsiburada_sku, or hepsiburada_url
      for (const item of chunk) {
        item.mpData.hepsiburada.catalogRevisionTrackingId = lastTrackingId;
        if (chunkImmediateError) {
          item.mpData.hepsiburada.lastImageRevisionNote = chunkImmediateError;
        } else {
          delete item.mpData.hepsiburada.lastImageRevisionNote;
        }
        await pool.query(
          `UPDATE products
           SET marketplace_data = $1,
               hepsiburada_last_sync = NOW()
           WHERE store_id = $2 AND id = $3`,
          [JSON.stringify(item.mpData), storeId, item.productId]
        );
      }
    }

    const totalImagesSent = revisionItems.reduce((sum, item) => sum + item.imagesCount, 0);
    const hasMatchedLockWarning = immediateWarnings.some((w) => w.isMatchedCatalogLock);

    let message = "";
    if (hasMatchedLockWarning) {
      message = `Hepsiburada yanıtı: Seçilen ürün(ler) başka bir satıcının veya onaylı ortak kataloğun kartına eşleştiği için API üzerinden doğrudan görsel değişikliği kısıtlandı (${immediateWarnings[0].reason}). Ortak katalog ürünlerine ek görsel eklemek için HB Satıcı Paneli > Ürünlerim > İçerik Düzenle / Talep Aç bölümünü kullanabilirsiniz.`;
    } else if (immediateWarnings.length > 0) {
      message = `Hepsiburada görsel revizyonu iletildi ancak HB uyarısı döndü: ${immediateWarnings[0].reason}`;
    } else {
      message = `${revisionItems.length} ürün için toplam ${totalImagesSent} görsel (Image1–Image5) Hepsiburada katalog güncelleme kuyruğuna iletildi (Takip No: ${lastTrackingId}). HB içerik onayının ardından ilanlara yansıyacaktır${skippedItems.length > 0 ? ` (${skippedItems.length} ürün atlandı)` : ""}.`;
    }

    res.json({
      success: !hasMatchedLockWarning,
      warning: hasMatchedLockWarning || immediateWarnings.length > 0,
      isMatchedCatalogLock: hasMatchedLockWarning,
      revisedCount: revisionItems.length,
      totalImagesSent,
      skippedCount: skippedItems.length,
      skipped: skippedItems,
      warnings: immediateWarnings,
      trackingId: lastTrackingId,
      results: revisionItems.map((it) => ({
        id: it.productId,
        name: it.name,
        imagesCount: it.imagesCount,
      })),
      message,
    });
  } catch (error: any) {
    console.error("[HB Revise Catalog] Error:", error?.message || error);
    res.status(400).json({ error: error.message || "Hepsiburada katalog görsel revizyonu başarısız." });
  }
});

// 6c. Unpublish / Remove Single Product from Hepsiburada (Stop Selling by Setting Stock to 0)
router.post("/hepsiburada/unpublish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user.store_id || 1) : Number(req.user.store_id || rawStoreId);
  const productId = req.body.productId;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let settings = storeRes.rows[0]?.hepsiburada_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = storeRes.rows[0]?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.merchantId || !settings.apiSecret) {
      settings = branding?.hepsiburada_settings || settings || {};
    }

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden API anahtarlarınızı kaydedin)" });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];
    if (!p) return res.status(404).json({ error: "Ürün bulunamadı" });

    if (!p.barcode || !p.barcode.trim()) {
      return res.status(400).json({ error: "Ürün barkodu eksik." });
    }

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") {
      try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
    }
    const hbMerchantSku = mpData?.hepsiburada?.merchantSku || p.barcode.trim();

    let trackingId: string | undefined;
    try {
      const result = await hbService.updatePriceAndStock([
        {
          HepsiburadaSku: p.hepsiburada_sku || "",
          MerchantSku: hbMerchantSku,
          Price: parseFloat(p.price || "0"),
          AvailableStock: 0,
          DispatchTime: cleanSettings.defaultDispatchTime || 1,
        }
      ]);
      trackingId = result?.trackingId;
    } catch (unpubErr: any) {
      console.warn("[HB Unpublish API warning]:", unpubErr.message || unpubErr);
    }

    await pool.query(
      `UPDATE products 
       SET is_hepsiburada_active = false, 
           hepsiburada_last_sync = NOW(),
           marketplace_data = jsonb_set(
             COALESCE(marketplace_data, '{}'::jsonb), 
             '{hepsiburada}', 
             COALESCE(marketplace_data->'hepsiburada', '{}'::jsonb) || '{"status": "INACTIVE", "manuallyUnpublished": true}'::jsonb
           )
       WHERE id = $1 AND store_id = $2`,
      [productId, storeId]
    );

    res.json({
      success: true,
      message: `"${p.name}" Hepsiburada'da yayından kaldırıldı (satışa kapatıldı).`,
      trackingId
    });
  } catch (e: any) {
    res.status(400).json({ error: e.message || "Hepsiburada yayından kaldırma başarısız." });
  }
});

// 6d. Bulk Unpublish Products from Hepsiburada
router.post("/hepsiburada/bulk-unpublish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user.store_id || 1) : Number(req.user.store_id || rawStoreId);
  const productIds = req.body?.productIds;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let settings = storeRes.rows[0]?.hepsiburada_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = storeRes.rows[0]?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.merchantId || !settings.apiSecret) {
      settings = branding?.hepsiburada_settings || settings || {};
    }

    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = String(settings?.apiSecret || "").trim();

    if (!merchantId || !apiSecret) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden API anahtarlarınızı kaydedin)" });
    }

    const cleanSettings = {
      ...settings,
      merchantId,
      apiKey,
      apiSecret,
      isTestMode: Boolean(settings?.isTestMode)
    };

    let query = "SELECT * FROM products WHERE store_id = $1";
    const params: any[] = [storeId];
    if (Array.isArray(productIds) && productIds.length > 0) {
      query += " AND id = ANY($2)";
      params.push(productIds);
    } else {
      query += " AND is_hepsiburada_active = true AND barcode IS NOT NULL AND barcode != ''";
    }

    const prodRes = await pool.query(query, params);
    const products = prodRes.rows;

    if (products.length === 0) {
      return res.status(400).json({ error: "Yayından kaldırılacak aktif ürün bulunamadı." });
    }

    const hbService = new HepsiburadaService(cleanSettings, storeId);
    const items: any[] = [];
    for (const p of products) {
      if (p.barcode && p.barcode.trim()) {
        let mpData: any = p.marketplace_data;
        if (typeof mpData === "string") {
          try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
        }
        const hbMerchantSku = mpData?.hepsiburada?.merchantSku || p.barcode.trim();
        items.push({
          MerchantSku: hbMerchantSku,
          HepsiburadaSku: p.hepsiburada_sku || "",
          Price: parseFloat(p.price || "0"),
          AvailableStock: 0,
          DispatchTime: cleanSettings.defaultDispatchTime || 1,
        });
      }
    }

    let trackingId: string | undefined;
    if (items.length > 0) {
      try {
        const result = await hbService.updatePriceAndStock(items);
        trackingId = result?.trackingId;
      } catch (bulkUnpubErr: any) {
        console.warn("[HB Bulk Unpublish API warning]:", bulkUnpubErr.message || bulkUnpubErr);
      }
    }

    const unpublishProductIds = products.map((p: any) => p.id);
    await pool.query(
      `UPDATE products 
       SET is_hepsiburada_active = false, 
           hepsiburada_last_sync = NOW(),
           marketplace_data = jsonb_set(
             COALESCE(marketplace_data, '{}'::jsonb), 
             '{hepsiburada}', 
             COALESCE(marketplace_data->'hepsiburada', '{}'::jsonb) || '{"status": "INACTIVE", "manuallyUnpublished": true}'::jsonb
           )
       WHERE store_id = $1 AND id = ANY($2)`,
      [storeId, unpublishProductIds]
    );

    res.json({
      success: true,
      unpublishedCount: products.length,
      trackingId,
      message: `${products.length} ürün Hepsiburada'da yayından kaldırıldı (satışa kapatıldı).`
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Toplu yayından kaldırma başarısız." });
  }
});

let hbLiveCategoryCache: { categories: IndexedMarketplaceCategory[]; byId: Map<string, IndexedMarketplaceCategory>; timestamp: number } | null = null;
let hbCategoryFetchPromise: Promise<IndexedMarketplaceCategory[]> | null = null;

async function getMergedHepsiburadaCategories(storeId?: number): Promise<IndexedMarketplaceCategory[]> {
  const { HEPSIBURADA_DEFAULT_CATEGORIES, detectCategorySector, normalizeCategoryText } = await import("../../src/data/marketplaceCategoriesData");

  const indexCategory = (c: any): IndexedMarketplaceCategory => {
    const id = c.categoryId ?? c.id;
    const paths = Array.isArray(c.paths) ? c.paths : (c.parentName ? [c.parentName, c.name] : []);
    const name = String(c.name || c.displayName || "");
    const displayName = String(c.displayName || (paths.length > 0 ? `${paths.join(" > ")} > ${name}` : name));
    const idStr = String(id ?? "");
    return {
      id,
      name,
      displayName,
      paths,
      leaf: c.leaf !== false,
      available: c.available !== false,
      status: c.status || "ACTIVE",
      sector: c.sector || detectCategorySector(name || displayName, paths),
      _normName: normalizeCategoryText(name),
      _normFull: normalizeCategoryText(`${name} ${displayName} ${paths.join(" ")}`),
      _idStr: idStr
    };
  };

  // Use cache ONLY if it holds live categories (> 500 items) and is fresh (< 2 hours)
  if (hbLiveCategoryCache && (Date.now() - hbLiveCategoryCache.timestamp) < 7200000 && hbLiveCategoryCache.categories.length > 500) {
    return hbLiveCategoryCache.categories;
  }

  // Coalesce concurrent requests so opening modal + typing never fires duplicate multi-page API calls
  if (hbCategoryFetchPromise) {
    return hbCategoryFetchPromise;
  }

  hbCategoryFetchPromise = (async () => {
    let categories: IndexedMarketplaceCategory[] = HEPSIBURADA_DEFAULT_CATEGORIES.map(indexCategory);

    // Try live API if storeId provided (supporting both hepsiburada_settings column & branding.hepsiburada_settings)
    if (storeId) {
      try {
        const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [storeId]);
        let hbDb = storeRes.rows[0]?.hepsiburada_settings || {};
        if (typeof hbDb === 'string') { try { hbDb = JSON.parse(hbDb); } catch { hbDb = {}; } }
        let branding = storeRes.rows[0]?.branding || {};
        if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch { branding = {}; } }
        const settings = { ...(branding?.hepsiburada_settings || {}), ...hbDb };
        if (settings?.apiSecret && settings?.merchantId) {
          const hbService = new HepsiburadaService(settings, storeId);
          const rawLive = await hbService.getAllCategories();
          if (Array.isArray(rawLive) && rawLive.length > 0) {
            const liveNormalized = rawLive
              .filter((c: any) => c.leaf !== false && c.available !== false && c.status !== "INACTIVE")
              .map(indexCategory);

            if (liveNormalized.length > 0) {
              const existingIds = new Set(liveNormalized.map((c) => c._idStr));
              // Merge defaults if not in live
              for (const def of HEPSIBURADA_DEFAULT_CATEGORIES) {
                const defId = String(def.id);
                if (!existingIds.has(defId)) {
                  liveNormalized.push(indexCategory(def));
                  existingIds.add(defId);
                }
              }
              liveNormalized.sort((a, b) => (a.displayName || a.name).localeCompare(b.displayName || b.name, 'tr'));
              const byId = new Map<string, IndexedMarketplaceCategory>();
              for (const item of liveNormalized) byId.set(item._idStr, item);
              categories = liveNormalized;
              hbLiveCategoryCache = { categories: liveNormalized, byId, timestamp: Date.now() };
            }
          }
        }
      } catch (err: any) {
        console.warn("[HB Categories] Live API fetch warning:", err.message);
      }
    }

    return categories;
  })().finally(() => {
    hbCategoryFetchPromise = null;
  });

  return hbCategoryFetchPromise;
}

// 7. Get Catalog Categories (Sector-Organized & Filtered)
router.get("/hepsiburada/categories", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const sector = req.query.sector;

  try {
    let result = await getMergedHepsiburadaCategories(storeId);

    if (sector && sector !== "all") {
      result = result.filter((c) => c.sector === sector);
    }

    res.json({
      success: true,
      categories: result.map(stripCategoryIndexFields),
      total: result.length,
      source: hbLiveCategoryCache ? "live_api_cache" : "verified_catalog"
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7b. Live Category Search Endpoint (Pre-indexed, Instant Multi-Word Token Search + Batch ID Lookup)
router.get("/hepsiburada/categories/search", authenticate, async (req: any, res) => {
  const q = String(req.query.q || "").trim();
  const idsParam = String(req.query.ids || "").trim();
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;

  try {
    const { normalizeCategoryText, scoreCategorySearchMatch } = await import("../../src/data/marketplaceCategoriesData");
    const allCategories = await getMergedHepsiburadaCategories(storeId);

    // Fast batch ID resolution (used to resolve labels for previously saved mapped category IDs)
    if (idsParam) {
      const requestedIds = new Set(idsParam.split(",").map((id) => id.trim()).filter(Boolean));
      const found: any[] = [];
      if (hbLiveCategoryCache?.byId) {
        for (const id of requestedIds) {
          const hit = hbLiveCategoryCache.byId.get(id);
          if (hit) found.push(stripCategoryIndexFields(hit));
        }
      } else {
        for (const c of allCategories) {
          if (requestedIds.has(c._idStr)) found.push(stripCategoryIndexFields(c));
        }
      }
      return res.json({ success: true, categories: found, total: found.length });
    }

    if (!q) {
      return res.json({ success: true, categories: allCategories.slice(0, 100).map(stripCategoryIndexFields), total: allCategories.length });
    }

    const normQ = normalizeCategoryText(q);
    const tokens = normQ.split(" ").filter((t: string) => t.length > 0);

    const scored: { cat: IndexedMarketplaceCategory; score: number }[] = [];
    for (let i = 0; i < allCategories.length; i++) {
      const c = allCategories[i];
      const score = scoreCategorySearchMatch(c._normName, c._normFull, c._idStr, q, normQ, tokens);
      if (score > 0) {
        scored.push({ cat: c, score });
      }
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.cat.displayName || a.cat.name).localeCompare(b.cat.displayName || b.cat.name, 'tr');
    });

    res.json({
      success: true,
      categories: scored.slice(0, 120).map((s) => stripCategoryIndexFields(s.cat)),
      total: scored.length,
      query: q
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Get Category Attributes (Live API + Verified Fallback)
router.get("/hepsiburada/categories/:categoryId/attributes", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const rawCategoryId = String(req.params.categoryId || "").trim();
  const querySubCategory = String(req.query.subCategoryName || "").trim();
  const queryCategory = String(req.query.categoryName || "").trim();

  // Only normalize legacy virtual IDs for USB Bellek, Kart Okuyucu, and SD Kart to their live Hepsiburada leaf IDs
  let categoryId = rawCategoryId;
  if (categoryId === "1000101" || categoryId === "1000101.0") categoryId = "970";
  else if (categoryId === "1000102") categoryId = "698";
  else if (categoryId === "1000103") categoryId = "1100011";

  const isBogusId = categoryId === "2147483647" || categoryId === "0" || categoryId === "null" || categoryId === "undefined";

  try {
    const { getAttributesForCategory, HEPSIBURADA_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");
    const matchedCat = !isBogusId
      ? HEPSIBURADA_DEFAULT_CATEGORIES.find((c: any) => String(c.id) === String(categoryId) || String(c.id) === String(rawCategoryId))
      : undefined;
    const isGenericLaptopParent = ["98", "3000500", "103165"].includes(String(categoryId));
    const catName = (matchedCat && !isGenericLaptopParent)
      ? matchedCat.name
      : (querySubCategory || matchedCat?.name || queryCategory || (categoryId === "970" ? "USB Flash Bellekler" : ""));
    const catPaths = (matchedCat && !isGenericLaptopParent)
      ? (matchedCat.paths || [])
      : ((queryCategory || querySubCategory) ? [queryCategory, querySubCategory].filter(Boolean) : (matchedCat?.paths || []));
    const safeCatId = isBogusId ? undefined : (rawCategoryId || categoryId);
    const verifiedAttrs = getAttributesForCategory(catName, catPaths, safeCatId);

    // Only if safeCatId is a generic parent laptop category (98, 3000500, 103165) and querySubCategory is a child accessory
    // (e.g. Notebook Çantası with old categoryId 98 Laptop), override with the child category's attributes!
    if (querySubCategory && safeCatId && isGenericLaptopParent) {
      const childOnlyAttrs = getAttributesForCategory(querySubCategory, [queryCategory, querySubCategory].filter(Boolean));
      const catIdOnlyAttrs = getAttributesForCategory(matchedCat?.name || "", matchedCat?.paths || [], safeCatId);
      if (childOnlyAttrs !== catIdOnlyAttrs) {
        return res.json({ success: true, attributes: childOnlyAttrs, source: "verified_child_catalog", categoryId: safeCatId });
      }
    }

    const storeRes = await pool.query("SELECT hepsiburada_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.hepsiburada_settings;

    // Only query Hepsiburada Live API for real Hepsiburada category IDs (not synthetic 10001xx/20001xx IDs)
    const isSyntheticLocalId = /^(10001\d\d|20001\d\d|20002\d\d)$/.test(categoryId);

    if (settings?.apiSecret && settings?.merchantId && !isBogusId && !isSyntheticLocalId) {
      try {
        const hbService = new HepsiburadaService(settings, storeId);
        const liveAttrs = await hbService.getCategoryAttributes(categoryId);
        const dataObj = liveAttrs?.data || liveAttrs;

        let rawList: any[] = [];
        if (Array.isArray(liveAttrs)) {
          rawList = liveAttrs;
        } else if (dataObj && typeof dataObj === "object") {
          const base = Array.isArray(dataObj.baseAttributes) ? dataObj.baseAttributes : [];
          const attrs = Array.isArray(dataObj.attributes) ? dataObj.attributes : [];
          const variant = Array.isArray(dataObj.variantAttributes) ? dataObj.variantAttributes : [];

          // Retain user-customizable fields (exclude system internal fields)
          const filteredBase = base.filter((b: any) => 
            !["merchantSku", "Barcode", "UrunAdi", "UrunAciklamasi", "price", "stock", "VaryantGroupID", "Image1", "Image2", "Image3", "Image4", "Image5", "Image6", "Image7", "Image8", "Image9", "Image10", "Video1"].includes(b.id)
          );

          rawList = [...filteredBase, ...attrs, ...variant];
        }

        if (Array.isArray(rawList) && rawList.length > 0) {
          // Prioritize mandatory attributes + key child category variant attributes so 80+ optional fields don't overwhelm the form
          const seenIds = new Set<string>();
          const uniqueRaw = rawList.filter((attr: any) => {
            const id = String(attr.id || attr.attributeId || attr.name || "").trim();
            if (!id || seenIds.has(id)) return false;
            seenIds.add(id);
            return true;
          });

          const mandatoryRaw = uniqueRaw.filter((a: any) => !!(a.mandatory || a.required || a.isMandatory));
          const optionalRaw = uniqueRaw.filter((a: any) => !(a.mandatory || a.required || a.isMandatory)).slice(0, Math.max(0, 8 - mandatoryRaw.length));
          const conciseRaw = mandatoryRaw.length > 0 ? [...mandatoryRaw, ...optionalRaw] : uniqueRaw.slice(0, 10);

          // Fetch enum values for top mandatory select attributes if missing
          const normalized = await Promise.all(
            conciseRaw.map(async (attr: any) => {
              let vals = Array.isArray(attr.values) ? attr.values.map((v: any) => (typeof v === "object" ? v.value || v.name : v)) : [];
              if (vals.length === 0 && (attr.type === "enum" || attr.type === "select")) {
                try {
                  const fetchedVals = await hbService.getCategoryAttributeValues(categoryId, attr.id);
                  if (Array.isArray(fetchedVals) && fetchedVals.length > 0) {
                    vals = fetchedVals.map((v: any) => (typeof v === "object" ? v.value || v.name : v));
                  }
                } catch (e) {
                  // ignore
                }
              }

              const isMandatory = !!(attr.mandatory || attr.required || attr.isMandatory);
              return {
                id: String(attr.id || attr.attributeId || attr.name || ""),
                name: attr.name || attr.attributeName || attr.id,
                mandatory: isMandatory,
                required: isMandatory,
                type: (attr.type || attr.attributeType || "text").toLowerCase().includes("select") || attr.type === "enum" || vals.length > 0 ? "select" : (attr.type === "integer" || attr.type === "number" ? "number" : "text"),
                values: vals,
                description: attr.description || attr.tooltip || "",
                defaultValue: attr.defaultValue || ""
              };
            })
          );

          return res.json({ success: true, attributes: normalized, source: "live_api", categoryId });
        }
      } catch (hbErr: any) {
        console.warn("[Hepsiburada Attributes] Live API fetch failed, falling back to verified attributes:", hbErr.message);
      }
    }

    // Fallback: Rich Calculated Child Category Attributes
    res.json({ success: true, attributes: verifiedAttrs, source: "verified_catalog", categoryId: safeCatId || categoryId });
  } catch (error: any) {
    try {
      const { getAttributesForCategory, HEPSIBURADA_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");
      const matchedCat = !isBogusId
        ? HEPSIBURADA_DEFAULT_CATEGORIES.find((c: any) => String(c.id) === String(categoryId) || String(c.id) === String(rawCategoryId))
        : undefined;
      const catName = querySubCategory || matchedCat?.name || queryCategory || (categoryId === "970" ? "USB Flash Bellekler" : "");
      const catPaths = matchedCat?.paths || (querySubCategory ? [queryCategory, querySubCategory].filter(Boolean) : []);
      const safeCatId = isBogusId ? undefined : (categoryId || rawCategoryId);
      res.json({ success: true, attributes: getAttributesForCategory(catName, catPaths, safeCatId), source: "verified_catalog", categoryId: safeCatId || categoryId });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }
});

// 9. Check Asynchronous Task / Import Status
router.get("/hepsiburada/task/:taskId", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const taskId = req.params.taskId;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.hepsiburada_settings;
    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik" });
    }

    const hbService = new HepsiburadaService(settings, storeId);
    const status = await hbService.checkTaskStatus(taskId);
    res.json({ success: true, status });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Send Invoice Info to Hepsiburada
router.post("/hepsiburada/orders/:orderId/invoice", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const orderId = req.params.orderId;
  const { invoiceNumber, invoiceDate, invoiceUrl, totalAmount, taxAmount } = req.body;

  try {
    const storeRes = await pool.query("SELECT hepsiburada_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.hepsiburada_settings;
    if (!settings || !settings.apiKey || !settings.apiSecret || !settings.merchantId) {
      return res.status(400).json({ error: "Hepsiburada API bilgileri eksik" });
    }

    const hbService = new HepsiburadaService(settings, storeId);
    const result = await hbService.sendInvoice(orderId, {
      invoiceNumber,
      invoiceDate: invoiceDate || new Date().toISOString(),
      invoiceUrl,
      totalAmount: Number(totalAmount),
      taxAmount: Number(taxAmount),
    });

    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 11. Disconnect Hepsiburada
router.post("/hepsiburada/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch (e) { br = {}; } }
    delete br.hepsiburada_settings;
    await pool.query("UPDATE stores SET hepsiburada_settings = '{}', branding = $1 WHERE id = $2", [br, storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Hepsiburada V3 / Hub Listing & OMS Routes
router.post("/hepsiburada/v3/listings/import", authenticate, async (req: any, res) => {
  const { env, products } = req.body;
  try {
    const hbService = new HepsiburadaServiceV3(env || 'production');
    const result = await hbService.importListings(products || []);
    res.json(result);
  } catch (error: any) {
    console.error("[HB V3 Route Error]:", error);
    res.status(400).json({ error: error.message || "İşlem başarısız" });
  }
});

router.get("/hepsiburada/v3/listings/import/:trackingId", authenticate, async (req: any, res) => {
  const { trackingId } = req.params;
  const { env } = req.query;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.checkTaskStatus(trackingId);
    res.json(result);
  } catch (error: any) {
    console.warn(`[HB V3 checkTaskStatus Route Warning]:`, error.message);
    res.status(400).json({ error: error.message || "Durum sorgulanamadı" });
  }
});

// Catalog routes
router.get("/hepsiburada/v3/categories", authenticate, async (req: any, res) => {
  const { env, page, size } = req.query;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.getCategories(page ? Number(page) : 0, size ? Number(size) : 50);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/hepsiburada/v3/categories/:categoryId/attributes", authenticate, async (req: any, res) => {
  const { categoryId } = req.params;
  const { env } = req.query;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.getCategoryAttributes(categoryId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/hepsiburada/v3/catalog/import", authenticate, async (req: any, res) => {
  const { env, products } = req.body;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.importCatalogProducts(products || []);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/hepsiburada/v3/catalog/status/:trackingId", authenticate, async (req: any, res) => {
  const { trackingId } = req.params;
  const { env } = req.query;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.checkCatalogTaskStatus(trackingId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/hepsiburada/v3/orders", authenticate, async (req: any, res) => {
  const { env, status, limit, offset } = req.query;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.fetchOrders({
      status: status as string,
      limit: limit ? Number(limit) : 20,
      offset: offset ? Number(offset) : 0,
    });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/hepsiburada/v3/orders/simulate", authenticate, async (req: any, res) => {
  const { env, storeId, customerName, customerEmail, customerPhone, sku, productName, quantity, price } = req.body;
  try {
    const hbService = new HepsiburadaServiceV3((env as any) || 'production');
    const result = await hbService.simulateTestOrder({
      storeId: storeId ? Number(storeId) : undefined,
      customerName,
      customerEmail,
      customerPhone,
      sku,
      productName,
      quantity,
      price,
    });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 12. Hepsiburada Webhook Receiver (Public / Authenticated by Secret)
router.post("/hepsiburada/webhook", async (req: any, res) => {
  try {
    const { storeId, event_type, payload, secret } = req.body;
    const targetStoreId = Number(storeId || req.query.storeId || 1);

    const storeRes = await pool.query("SELECT hepsiburada_settings FROM stores WHERE id = $1", [targetStoreId]);
    const settings = storeRes.rows[0]?.hepsiburada_settings;

    if (!settings || !settings.connected) {
      return res.status(400).json({ error: "Store Hepsiburada entegrasyonu aktif değil" });
    }

    // Verify webhook secret if configured
    if (settings.webhookSecret && secret && settings.webhookSecret !== secret) {
      return res.status(403).json({ error: "Geçersiz webhook secret" });
    }

    const hbService = new HepsiburadaService(settings, targetStoreId);
    const result = await hbService.handleWebhook({
      event_type: event_type || req.headers["x-hb-event"] || "order_created",
      payload: payload || req.body,
    });

    res.json({ success: true, result });
  } catch (error: any) {
    console.error("Hepsiburada Webhook error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/hepsiburada/webhook/:storeId", async (req: any, res) => {
  try {
    const targetStoreId = Number(req.params.storeId);
    const storeRes = await pool.query("SELECT hepsiburada_settings FROM stores WHERE id = $1", [targetStoreId]);
    const settings = storeRes.rows[0]?.hepsiburada_settings;

    if (!settings || !settings.connected) {
      return res.status(400).json({ error: "Store Hepsiburada entegrasyonu aktif değil" });
    }

    const hbService = new HepsiburadaService(settings, targetStoreId);
    const result = await hbService.handleWebhook({
      event_type: req.body.event_type || req.headers["x-hb-event"] || "order_created",
      payload: req.body.payload || req.body,
    });

    res.json({ success: true, result });
  } catch (error: any) {
    console.error("Hepsiburada Webhook error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
