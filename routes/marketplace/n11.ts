import express from "express";
import { pool } from "../../models/db";
import { authenticate, getAuthorizedStoreId } from "../../middleware/auth";
import { IntegrationService } from "../../src/services/IntegrationService";
import {
  processMarketplaceOrderLines,
  syncN11Orders,
  syncStoreN11OrdersToDatabase,
  testN11Connection,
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

// --- N11 Integration ---

// 1. Save N11 Settings (Unified canonical endpoint)
router.post("/n11/settings", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query?.storeId);
  const {
    appKey,
    appSecret,
    shipmentTemplate,
    preparingDay,
    categoryMappings,
    categoryMappingLabels,
    categoryAttributes,
    categoryMarkups,
    defaultCommissionRate,
    defaultFixedFee,
    connected
  } = req.body;

  try {
    const storeRes = await pool.query("SELECT n11_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let prev = storeRes.rows[0]?.n11_settings || {};
    if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch { prev = {}; } }
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch { br = {}; } }
    const prevMerged = { ...(br.n11_settings || {}), ...prev };

    const finalKey = appKey !== undefined ? String(appKey).trim() : String(prevMerged.appKey || "").trim();
    const finalSecret = appSecret !== undefined ? String(appSecret).trim() : String(prevMerged.appSecret || "").trim();
    const finalShipmentTemplate = shipmentTemplate !== undefined
      ? (String(shipmentTemplate).trim() || "Alıcı Öder")
      : (prevMerged.shipmentTemplate || "Alıcı Öder");
    const finalPreparingDay = preparingDay !== undefined
      ? Math.max(1, Math.min(30, Math.floor(Number(preparingDay) || 1)))
      : Math.max(1, Math.floor(Number(prevMerged.preparingDay) || 1));

    const settings = {
      ...prevMerged,
      connected: connected !== undefined ? Boolean(connected) : !!(finalKey && finalSecret),
      appKey: finalKey,
      appSecret: finalSecret,
      shipmentTemplate: finalShipmentTemplate,
      preparingDay: finalPreparingDay,
      defaultCommissionRate: defaultCommissionRate !== undefined ? Number(defaultCommissionRate) : (prevMerged.defaultCommissionRate ?? 18),
      defaultFixedFee: defaultFixedFee !== undefined ? Number(defaultFixedFee) : (prevMerged.defaultFixedFee ?? 20),
      categoryMappings: categoryMappings !== undefined ? categoryMappings : (prevMerged.categoryMappings || {}),
      categoryMappingLabels: categoryMappingLabels !== undefined ? categoryMappingLabels : (prevMerged.categoryMappingLabels || {}),
      categoryAttributes: categoryAttributes !== undefined ? categoryAttributes : (prevMerged.categoryAttributes || {}),
      categoryMarkups: categoryMarkups !== undefined ? categoryMarkups : (prevMerged.categoryMarkups || {}),
      last_sync: prevMerged.last_sync || null
    };

    br.n11_settings = settings;
    await pool.query("UPDATE stores SET n11_settings = $1, branding = $2 WHERE id = $3", [settings, br, storeId]);
    import("../../src/services/cronJobs").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get N11 Settings
router.get("/n11/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const result = await pool.query("SELECT n11_settings, branding FROM stores WHERE id = $1", [storeId]);
    const row = result.rows[0];
    let n11 = row?.n11_settings || {};
    if (typeof n11 === 'string') { try { n11 = JSON.parse(n11); } catch(e) { n11 = {}; } }
    let br = row?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch(e) { br = {}; } }
    const n11Br = br.n11_settings || {};
    res.json({ ...n11Br, ...n11 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

    // Sync N11 Orders
router.post("/n11/sync", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const days = req.body.days !== undefined && req.body.days !== "routine" ? Number(req.body.days) : undefined;

  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, newOrdersCount: 0, message: "Demo mağaza simülasyonu: N11 senkronizasyonu başarılı." });
    }

    const storeRes = await pool.query("SELECT n11_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Mağaza bulunamadı" });

    let settings = storeRes.rows[0]?.n11_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = storeRes.rows[0]?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }

    if (!settings || !settings.appKey || !settings.appSecret) {
      settings = branding?.n11_settings || settings || {};
    }

    if (!settings || !settings.appKey || !settings.appSecret) {
      return res.status(400).json({ error: "N11 API bilgileri eksik (Ayarlar > E-Mağazalar sekmesinden N11 App Key ve App Secret kaydedin)" });
    }

    const { syncedCount, newOrdersCount } = await syncStoreN11OrdersToDatabase(storeId, settings, days);
    res.json({ success: true, count: syncedCount, newOrdersCount });
  } catch (error: any) {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, count: 0, newOrdersCount: 0, message: "Demo mağaza simülasyonu: N11 işlem başarılı." });
    }
    await IntegrationService.logIntegrationError(storeId, 'N11', 'Sync All Orders', error);
    res.status(400).json({ error: error?.message || "N11 siparişleri senkronize edilemedi." });
  }
});

router.post("/n11/test", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body.storeId || req.query.storeId);
  try {
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: N11 bağlantısı başarılı." });
    }

    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const dbSettings = storeRes.rows[0]?.n11_settings || {};
    const appKey = (req.body.appKey || dbSettings.appKey || "").trim();
    const appSecret = (req.body.appSecret || dbSettings.appSecret || "").trim();

    if (!appKey || !appSecret) {
      return res.status(400).json({ success: false, error: "N11 API AppKey ve AppSecret bilgileri eksik." });
    }

    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.testConnection({ appKey, appSecret });
    
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.message || "N11 API Kimlik doğrulaması başarısız." });
    }

    res.json({ success: true, message: result.message });
  } catch (error: any) { 
    if (await checkIsDemoStore(storeId)) {
      return res.json({ success: true, simulated: true, message: "Demo mağaza simülasyonu: N11 bağlantısı başarılı." });
    }
    res.status(500).json({ success: false, error: error.message || "N11 API Bağlantı testi başarısız." }); 
  }
});



router.get("/n11/categories", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");

    if (settings && settings.appKey && settings.appSecret) {
      try {
        const { N11Service } = await import("../../src/services/backend/n11Service");
        const liveCats = await N11Service.getTopLevelCategories(settings);
        if (Array.isArray(liveCats) && liveCats.length > 0) {
          const formatted = liveCats.map((c: any) => ({
            id: c.id,
            name: c.name,
            displayName: c.name,
            paths: [c.name],
            leaf: false
          }));
          return res.json({ success: true, categories: [...N11_DEFAULT_CATEGORIES, ...formatted] });
        }
      } catch (soapErr) {
        console.warn("[N11 Live Categories Fetch Warning]:", soapErr);
      }
    }
    res.json({ success: true, categories: N11_DEFAULT_CATEGORIES });
  } catch (error: any) {
    const { N11_DEFAULT_CATEGORIES } = await import("../../src/data/marketplaceCategoriesData");
    res.json({ success: true, categories: N11_DEFAULT_CATEGORIES });
  }
});

router.get("/n11/categories/:id/attributes", authenticate, async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  const { id } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;

    if (settings && settings.appKey && settings.appSecret) {
      const { N11Service } = await import("../../src/services/backend/n11Service");
      const attrs = await N11Service.getCategoryAttributes(settings, Number(id));
      if (Array.isArray(attrs)) {
        return res.json({ success: true, attributes: attrs });
      }
    }
    res.json({ success: true, attributes: [] });
  } catch (error: any) {
    res.json({ success: true, attributes: [] });
  }
});

router.get("/n11/cities", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const cities = await N11Service.getCities(settings);
    res.json({ success: true, cities });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/cities/:cityCode", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { cityCode } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const city = await N11Service.getCity(cityCode, settings);
    res.json({ success: true, city });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/cities/:cityCode/districts", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { cityCode } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const districts = await N11Service.getDistricts(cityCode, settings);
    res.json({ success: true, districts });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/districts/:districtId/neighborhoods", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { districtId } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const neighborhoods = await N11Service.getNeighborhoods(districtId, settings);
    res.json({ success: true, neighborhoods });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/products", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const currentPage = Number(req.query.page || 0);
  const pageSize = Number(req.query.pageSize || 100);
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.getProductList(settings, currentPage, pageSize);
    res.json({ success: true, ...result });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/products/by-id/:productId", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { productId } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const product = await N11Service.getProductByProductId(settings, productId);
    res.json({ success: true, product });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/products/by-seller-code/:sellerCode", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const product = await N11Service.getProductBySellerCode(settings, sellerCode);
    res.json({ success: true, product });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/products/search", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { name, startDate, endDate, approvalStatus, page, pageSize } = req.query;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.searchProducts(settings, {
      name: name ? String(name) : undefined,
      startDate: startDate ? String(startDate) : undefined,
      endDate: endDate ? String(endDate) : undefined,
      approvalStatus: approvalStatus ? String(approvalStatus) : undefined,
      currentPage: page ? Number(page) : 0,
      pageSize: pageSize ? Number(pageSize) : 20
    });
    res.json({ success: true, ...result });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.delete("/n11/products/by-id/:productId", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.deleteProductById(settings, productId);
    if (result.success) {
      await pool.query("UPDATE products SET is_n11_active = false WHERE n11_id = $1 AND store_id = $2", [productId, storeId]);
    }
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.delete("/n11/products/by-seller-code/:sellerCode", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.deleteProductBySellerCode(settings, sellerCode);
    if (result.success) {
      await pool.query("UPDATE products SET is_n11_active = false WHERE (sku = $1 OR barcode = $1) AND store_id = $2", [sellerCode, storeId]);
    }
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/discount/by-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, discountType, discountValue, discountStartDate, discountEndDate } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateDiscountValueByProductId(settings, productId, {
      discountType,
      discountValue,
      discountStartDate,
      discountEndDate
    });
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/discount/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode, discountType, discountValue, discountStartDate, discountEndDate } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateDiscountValueBySellerCode(settings, sellerCode, {
      discountType,
      discountValue,
      discountStartDate,
      discountEndDate
    });
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/price/by-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, price, stockItems, currencyType } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateProductPriceById(settings, productId, price, stockItems, currencyType);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/price/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode, price, stockItems, currencyType } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateProductPriceBySellerCode(settings, sellerCode, price, stockItems, currencyType);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/basic-update", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, productSellerCode, price, description, discount, images, stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateProductBasic(settings, {
      productId,
      productSellerCode,
      price,
      description,
      discount,
      images,
      stockItems
    });
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/products/status-counts", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const counts = await N11Service.getProductApprovalStatusCounts(settings);
    res.json({ success: true, counts });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/start-selling/by-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.startSellingProductByProductId(settings, productId);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/start-selling/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.startSellingProductBySellerCode(settings, sellerCode);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/stop-selling/by-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.stopSellingProductByProductId(settings, productId);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/products/stop-selling/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.stopSellingProductBySellerCode(settings, sellerCode);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/stocks/by-product-id/:productId", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { productId } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const stockItems = await N11Service.getProductStockByProductId(settings, productId);
    res.json({ success: true, stockItems });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/stocks/by-seller-code/:sellerCode", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { sellerCode } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const stockItems = await N11Service.getProductStockBySellerCode(settings, sellerCode);
    res.json({ success: true, stockItems });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/update/by-stock-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateStockByStockId(settings, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/update/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.updateStockByStockSellerCode(settings, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/update/by-attributes", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.deleteAndUpdateStockByStockAttributes(settings, productId, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/increase/by-stock-id", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.increaseStockByStockId(settings, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/increase/by-seller-code", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.increaseStockByStockSellerCode(settings, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/stocks/increase/by-attributes", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, stockItems } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.increaseStockByStockAttributes(settings, productId, stockItems);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/orders/summary-list", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { productId, status, buyerName, orderNumber, productSellerCode, recipient, startDate, endDate, sortForUpdateDate, page, pageSize } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.getOrderList(settings, {
      productId,
      status,
      buyerName,
      orderNumber,
      productSellerCode,
      recipient,
      startDate,
      endDate,
      sortForUpdateDate,
      currentPage: page || 0,
      pageSize: pageSize || 100
    });
    res.json({ success: true, ...result });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/orders/detail/:orderId", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { orderId } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const orderDetail = await N11Service.getOrderDetail(settings, orderId);
    res.json({ success: true, orderDetail });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/orders/accept-item", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { orderItemId, numberOfPackages } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.acceptOrderItem(settings, orderItemId, numberOfPackages || 1);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/orders/reject-item", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { orderItemId, rejectReason, rejectReasonType } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.rejectOrderItem(settings, orderItemId, rejectReason, rejectReasonType);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/orders/make-shipment", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { orderItemId, shipmentCompanyId, campaignNumber, trackingNumber, shipmentMethod } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.makeOrderItemShipment(settings, {
      orderItemId,
      shipmentCompanyId,
      campaignNumber,
      trackingNumber,
      shipmentMethod
    });
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/shipment-companies", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const companies = await N11Service.getShipmentCompanies(settings);
    res.json({ success: true, companies });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/shipment-templates", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const templates = await N11Service.getShipmentTemplateList(settings);
    res.json({ success: true, templates });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get("/n11/shipment-templates/detail/:name", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { name } = req.params;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const template = await N11Service.getShipmentTemplate(settings, name);
    res.json({ success: true, template });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/shipment-templates/create-or-update", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const { shipment } = req.body;
  try {
    const storeRes = await pool.query("SELECT n11_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings;
    if (!settings || !settings.appKey || !settings.appSecret) return res.status(400).json({ error: "N11 API bilgileri eksik" });
    const { N11Service } = await import("../../src/services/backend/n11Service");
    const result = await N11Service.createOrUpdateShipmentTemplate(settings, shipment);
    res.json(result);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post("/n11/publish", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.headers?.["x-store-id"] || req.user?.store_id;
  const storeId = req.user.role === "superadmin" ? Number(rawStoreId || req.user?.store_id || 1) : Number(req.user?.store_id || rawStoreId);
  const productId = Number(req.body?.productId || req.query?.productId);
  const { categoryId, attributes } = req.body || {};

  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz veya eksik ürün ID." });
  }

  try {
    const storeRes = await pool.query("SELECT n11_settings, currency_rates, branding, default_currency FROM stores WHERE id = $1", [storeId]);
    const storeRow = storeRes.rows[0] || {};
    let settings = storeRow.n11_settings || {};
    if (typeof settings === "string") {
      try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
    }
    let branding = storeRow.branding || {};
    if (typeof branding === "string") {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }
    if (!settings.appKey && branding?.n11_settings?.appKey) {
      settings = { ...branding.n11_settings, ...settings };
    }

    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    if (prodRes.rows.length === 0) return res.status(404).json({ error: "Ürün bulunamadı" });
    const product = prodRes.rows[0];

    if (String(product.product_type || "").toLowerCase() === "service" || /^servis$|^hizmet$/i.test(String(product.category || "").trim())) {
      return res.status(400).json({ error: `"${product.name}" bir Hizmet/Servis kalemi olduğu için e-Mağaza (N11) listelerine eklenemez.` });
    }

    const rawPrice = Number(product.price || product.sale_price || 0);
    const stock = computeSellableStock(product.stock_quantity, product.reserved_stock);

    if (rawPrice <= 0 || stock <= 0) {
      const reasons = [];
      if (rawPrice <= 0) reasons.push("fiyatı 0₺");
      if (stock <= 0) reasons.push(Number(product.reserved_stock || 0) > 0 ? "tüm stok rezerveli (satılabilir 0)" : "stoğu yetersiz (0/negatif)");
      return res.status(400).json({ error: `"${product.name}" ürününün ${reasons.join(" ve ")} olduğu için N11'de satışa açılamaz. Lütfen fiyat ve stoğu güncelleyin.` });
    }

    let mpData: any = product.marketplace_data;
    if (typeof mpData === "string") {
      try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
    }
    mpData = mpData || {};

    // Resolve price in TL (with currency conversion + N11 commission/fixedFee markup)
    const { N11Service } = await import("../../src/services/backend/n11Service");
    let webPriceTry = rawPrice;
    const prodCurrency = String(product.currency || storeRow.default_currency || "TRY").toUpperCase();
    if (prodCurrency !== "TRY" && prodCurrency !== "TL") {
      const rates = { ...(branding?.currency_rates || {}), ...(storeRow.currency_rates || {}) };
      const rate = Number(rates[prodCurrency] || (prodCurrency === "USD" ? 49.5647 : prodCurrency === "EUR" ? 55.4997 : 1));
      if (rate > 1) {
        webPriceTry = rawPrice * rate;
      }
    }
    const finalN11Price = N11Service.calculateMarketplacePrice(
      webPriceTry,
      product.category,
      product.sub_category,
      settings
    );

    const sellerCode = String(
      mpData?.n11?.sellerStockCode ||
      mpData?.n11?.productSellerCode ||
      mpData?.n11?.stockCode ||
      product.sku ||
      product.barcode ||
      `PRD-${product.id}`
    ).trim();
    const productImages = extractProductMarketplaceImages(product, req, {
      maxCount: 8,
      mpData,
    });

    if (productImages.length === 0) {
      productImages.push("https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&q=80");
    }

    const shipmentTemplate = settings.shipmentTemplate || "alici";

    if (!settings.appKey || !settings.appSecret) {
      return res.status(400).json({ error: "N11 API anahtarları (App Key / App Secret) tanımlı değil." });
    }

    // Resolve N11 Category ID from request, product marketplace_data, store categoryMappings, or smart leaf category resolver
    const catMappings = settings.categoryMappings || {};
    const catKey = product.category ? String(product.category).trim() : "";
    const subKey = product.sub_category ? String(product.sub_category).trim() : "";
    const compKey = catKey && subKey ? `${catKey} > ${subKey}` : "";
    const explicitCatId =
      categoryId ||
      mpData?.n11?.categoryId ||
      (compKey && catMappings[compKey]) ||
      (subKey && catMappings[subKey]) ||
      (catKey && catMappings[catKey]);
    const mappedCatId = N11Service.resolveCategoryIdForProduct(
      product.name,
      catKey,
      subKey,
      explicitCatId
    );

    const resolvedBrand =
      String(
        product.brand ||
        mpData?.n11?.attributes?.Marka ||
        mpData?.attributes?.Marka ||
        mpData?.hepsiburada?.attributes?.Marka ||
        ""
      ).trim() || undefined;

    let n11Id = "";
    let apiMessage = "";
    let groupId: any = undefined;
    let catalogId: any = undefined;
    let sellerNickname: any = undefined;
    let resolvedSellerStockCode = sellerCode;
    let resolvedTitle = product.name;
    let isLive = false;

    // Resolve N11 scoped category attributes + product card common attributes (Renk, Garanti, Menşei, Materyal)
    const n11ScopedCatAttrs = resolveProductScopedCategoryAttrs(settings.categoryAttributes, product, mappedCatId || 1000212);
    const n11RawAttrs: Record<string, any> = {
      ...n11ScopedCatAttrs,
      ...(mpData?.attributes || {}),
      ...(mpData?.n11?.attributes || {})
    };
    const mergedN11Attributes: Array<{ name?: string; value?: string; id?: number; valueId?: number; customValue?: string }> = Array.isArray(attributes)
      ? [...attributes]
      : [];
    for (const [k, rawV] of Object.entries(n11RawAttrs)) {
      if (rawV === "") continue;
      const val = resolveCategoryAttributeValue(rawV, product);
      if (!val) continue;
      const numId = parseInt(k, 10);
      if (!isNaN(numId) && numId > 0) {
        const cleanVal = val.includes(":") && /^\d+:\s/.test(val) ? val.split(":")[0].trim() : val;
        const numVal = parseInt(cleanVal, 10);
        mergedN11Attributes.push({
          id: numId,
          ...( !isNaN(numVal) && String(numVal) === cleanVal ? { valueId: numVal } : { customValue: val, value: val } )
        });
      } else {
        mergedN11Attributes.push({ name: k, value: val, customValue: val });
      }
    }

    const firstVarN11 = Array.isArray(product?.variants) && product.variants.length > 0 ? product.variants[0] : null;
    const prodColorN11 = String(product.color || mpData?.attributes?.Renk || firstVarN11?.color_name || firstVarN11?.color || "").trim();
    const prodWarrantyMonthsN11 = String(product.warranty_months || mpData?.attributes?.GarantiSuresi || "24").trim();
    const prodWarrantyTypeN11 = String(product.warranty_type || mpData?.attributes?.GarantiTipi || "Resmi Distribütör Garantili").trim();
    const prodOriginN11 = String(product.origin_country || mpData?.attributes?.Mensei || "TR").trim();
    const prodMaterialN11 = String(product.material || mpData?.attributes?.Materyal || "").trim();

    if (prodColorN11 && !mergedN11Attributes.some((a) => String(a.name || "").toLowerCase() === "renk")) {
      mergedN11Attributes.push({ name: "Renk", value: prodColorN11, customValue: prodColorN11 });
    }
    if (prodWarrantyMonthsN11 && !mergedN11Attributes.some((a) => String(a.name || "").toLowerCase().includes("garanti süresi"))) {
      mergedN11Attributes.push({ name: "Garanti Süresi", value: prodWarrantyMonthsN11, customValue: prodWarrantyMonthsN11 });
    }
    if (prodWarrantyTypeN11 && !mergedN11Attributes.some((a) => String(a.name || "").toLowerCase().includes("garanti tipi"))) {
      mergedN11Attributes.push({ name: "Garanti Tipi", value: prodWarrantyTypeN11, customValue: prodWarrantyTypeN11 });
    }
    if (prodOriginN11 && !mergedN11Attributes.some((a) => String(a.name || "").toLowerCase().includes("menşei"))) {
      mergedN11Attributes.push({ name: "Menşei", value: prodOriginN11, customValue: prodOriginN11 });
    }
    if (prodMaterialN11 && !mergedN11Attributes.some((a) => String(a.name || "").toLowerCase().includes("materyal"))) {
      mergedN11Attributes.push({ name: "Materyal", value: prodMaterialN11, customValue: prodMaterialN11 });
    }

    try {
      const saveRes = await N11Service.saveProduct(settings, {
        productSellerCode: sellerCode,
        productMainId: mpData?.n11?.attributes?.VaryantGroupID || `GRP-${sellerCode}`,
        barcode: product.barcode || sellerCode,
        brand: resolvedBrand,
        categoryName: catKey,
        subCategoryName: subKey,
        title: product.name,
        subtitle: (product.name || "").substring(0, 45),
        description: product.description || product.name,
        category: { id: Number(mappedCatId || 1000212) },
        price: finalN11Price,
        currencyType: "TL",
        vatRate: Number(product.tax_rate ?? product.vat_rate ?? 20),
        images: productImages,
        shipmentTemplate: shipmentTemplate,
        preparingDay: settings.preparingDay ? Number(settings.preparingDay) : 1,
        attributes: mergedN11Attributes,
        stockItems: [
          {
            sellerStockCode: sellerCode,
            quantity: stock,
            gtin: product.barcode || undefined
          }
        ]
      });
      if (!saveRes.success || !saveRes.n11Id) {
        const errMsg = saveRes.message || "N11 ürün kaydı başarısız oldu.";
        await pool.query("UPDATE products SET n11_last_error = $1 WHERE id = $2 AND store_id = $3", [errMsg, productId, storeId]);
        return res.status(400).json({ error: errMsg });
      }
      n11Id = String(saveRes.n11Id);
      groupId = saveRes.groupId;
      catalogId = saveRes.catalogId;
      sellerNickname = String(saveRes.sellerNickname || settings?.sellerNickname || "").trim();
      resolvedSellerStockCode = saveRes.sellerStockCode || sellerCode;
      resolvedTitle = saveRes.title || product.name;
      isLive = Boolean(saveRes.isLive);
      apiMessage = saveRes.message || (isLive ? "Ürün N11 kataloğunda onaylandı ve satışa açıldı." : "Ürün N11 katalog onay kuyruğuna (InApproval) alındı.");
    } catch (apiErr: any) {
      const errMsg = apiErr.message || "N11 API bağlantı hatası";
      await pool.query("UPDATE products SET n11_last_error = $1 WHERE id = $2 AND store_id = $3", [errMsg, productId, storeId]);
      return res.status(400).json({ error: errMsg });
    }

    const publicCatalogId = String(groupId || catalogId || mpData?.n11?.n11CatalogGroupId || mpData?.n11?.n11CatalogId || "").trim();
    const n11Slug = String(resolvedTitle || "")
      .replace(/Ğ/g, "g").replace(/ğ/g, "g")
      .replace(/Ü/g, "u").replace(/ü/g, "u")
      .replace(/Ş/g, "s").replace(/ş/g, "s")
      .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
      .replace(/Ö/g, "o").replace(/ö/g, "o")
      .replace(/Ç/g, "c").replace(/ç/g, "c")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9 -]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");

    const n11SellerSuffix = sellerNickname ? `?magaza=${encodeURIComponent(sellerNickname)}` : "";
    const computedProductUrl = isLive && publicCatalogId
      ? `https://www.n11.com/urun/${n11Slug}-${publicCatalogId}${n11SellerSuffix}`
      : null;

    mpData.n11 = {
      ...(mpData.n11 || {}),
      status: isLive ? "ACTIVE" : "PENDING",
      approvalStatus: isLive ? "1" : "5",
      n11Id,
      productId: n11Id,
      sellerStockCode: resolvedSellerStockCode,
      productSellerCode: resolvedSellerStockCode,
      stockCode: resolvedSellerStockCode,
      title: resolvedTitle,
      ...(groupId ? { n11CatalogGroupId: String(groupId) } : {}),
      ...(catalogId ? { n11CatalogId: String(catalogId) } : {}),
      ...(sellerNickname ? { sellerNickname } : {}),
      productUrl: computedProductUrl,
      price: finalN11Price,
      lastSync: new Date().toISOString(),
      lastError: null
    };

    await pool.query(
      "UPDATE products SET n11_id = $1, is_n11_active = $2, n11_last_error = NULL, marketplace_data = $3 WHERE id = $4 AND store_id = $5",
      [n11Id, isLive, JSON.stringify(mpData), productId, storeId]
    );

    res.json({
      success: true,
      isLive,
      status: isLive ? "ACTIVE" : "PENDING",
      n11Id,
      productUrl: computedProductUrl,
      marketplace_data: mpData,
      message: isLive
        ? `"${product.name}" N11'de canlı satışta! (${apiMessage})`
        : `"${product.name}" N11'e iletildi ve katalog onay kuyruğuna alındı (Onay Bekliyor).`
    });
  } catch (error: any) {
    console.error("N11 Publish Error:", error);
    res.status(500).json({ error: error.message || "N11'de ürün yayınlanamadı" });
  }
});

// N11 Listing Match Endpoint for Gap Bilişim / Enrakipsiz
router.post("/n11/match-listings", authenticate, async (req: any, res) => {
  const rawStoreId = req.body?.storeId || req.query?.storeId || req.user?.store_id;
  const storeId = req.user.role === "superadmin" 
    ? Number(rawStoreId || req.user.store_id || 1) 
    : Number(req.user.store_id || rawStoreId);

  try {
    const storeRes = await pool.query("SELECT n11_settings, branding FROM stores WHERE id = $1", [storeId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı" });
    }

    const row = storeRes.rows[0];
    let settings = row?.n11_settings;
    if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch(e) { settings = {}; } }
    let branding = row?.branding;
    if (typeof branding === 'string') { try { branding = JSON.parse(branding); } catch(e) { branding = {}; } }
    if (!settings || !settings.appKey) {
      settings = branding?.n11_settings || settings || {};
    }

    const appKey = String(settings?.appKey || req.body?.appKey || "").trim();
    const appSecret = String(settings?.appSecret || req.body?.appSecret || "").trim();

    const cleanSettings = {
      ...settings,
      appKey,
      appSecret
    };

    const importMissing = Boolean(req.body?.importMissing);
    const { N11Service } = await import("../../src/services/backend/n11Service");

    if (!cleanSettings.appKey || !cleanSettings.appSecret) {
      return res.status(400).json({
        success: false,
        error: "N11 API anahtarları (App Key ve App Secret) tanımlı değil. Lütfen önce N11 ayarlarını kaydedin."
      });
    }

    const result = await N11Service.matchListingsWithStoreProducts(cleanSettings, pool, storeId, { importMissing });
    res.json(result);
  } catch (error: any) {
    console.error("[N11 Match Listings Error]:", error?.message || error);
    res.status(400).json({ error: error.message || "N11 ürünleri eşleştirilemedi." });
  }
});

// 4. Disconnect N11
router.post("/n11/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    let br = storeRes.rows[0]?.branding || {};
    if (typeof br === 'string') { try { br = JSON.parse(br); } catch (e) { br = {}; } }
    delete br.n11_settings;
    await pool.query("UPDATE stores SET n11_settings = '{}', branding = $1 WHERE id = $2", [br, storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- Hepsiburada Integration ---


router.post("/n11/unpublish", authenticate, async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.body.storeId || req.user.store_id) : req.user.store_id;
  const productId = req.body.productId;
  try {
    const storeRes = await pool.query("SELECT n11_settings, branding FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0]?.n11_settings || storeRes.rows[0]?.branding?.n11_settings;
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    const p = prodRes.rows[0];

    let mpData: any = p?.marketplace_data;
    if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; } }
    mpData = mpData || {};

    if (p && settings?.appKey && settings?.appSecret) {
      const sellerCode = String(
        mpData?.n11?.sellerStockCode ||
        mpData?.n11?.productSellerCode ||
        mpData?.n11?.stockCode ||
        p.sku ||
        p.barcode ||
        ""
      ).trim();
      if (sellerCode) {
        try {
          const { N11Service } = await import("../../src/services/backend/n11Service");
          await N11Service.updatePriceAndStock(
            { appKey: String(settings.appKey).trim(), appSecret: String(settings.appSecret).trim() },
            sellerCode,
            Math.max(1, Number(mpData?.n11?.price || p.price || 100)),
            0
          );
        } catch (n11Err: any) {
          console.warn("[N11 Unpublish Warning]:", n11Err?.message);
        }
      }
    }

    if (mpData.n11) {
      mpData.n11.status = "INACTIVE";
      mpData.n11.manuallyUnpublished = true;
      mpData.n11.lastSync = new Date().toISOString();
    }

    await pool.query(
      "UPDATE products SET is_n11_active = false, marketplace_data = $1 WHERE id = $2 AND store_id = $3",
      [JSON.stringify(mpData), productId, storeId]
    );
    res.json({ success: true, message: "Ürün N11'de yayından kaldırıldı (stok 0 olarak güncellendi)." });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

export default router;
