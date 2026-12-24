import express from "express";
import { pool } from "../../models/db";
import { authenticate } from "../../middleware/auth";
import { resolveLegalDocumentContent, resolveStoreLegalProfile } from "../../src/utils/shopLegalGenerator";
import { ensureTreasurySchema } from "../store/treasurySync";
import {
  publicApiCache,
  slimSectorDataForList,
  findPublicStoreRow,
  parseJsonSafe,
  computeProductStockQty,
  PUBLIC_CACHE_CONTROL,
  findStoreByIdentifier,
  ensureStorefrontGlobalTables,
} from "./shared";
import { getPlatformSocialOAuthConfig } from "./customersAndOAuth";

const router = express.Router();

router.get("/sitemap.xml", async (req, res) => {
  try {
    const cacheKey = "sitemap_xml";
    const cachedXml = publicApiCache.get(cacheKey);
    if (cachedXml) {
      res.type('application/xml');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(cachedXml);
    }

    const stores = await pool.query("SELECT id, slug, custom_domain FROM stores WHERE status = 'active' OR status IS NULL");
    const seoPages = await pool.query("SELECT slug, store_id, updated_at FROM seo_pages WHERE status = 'active'");
    
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const store of stores.rows) {
      const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const host = store.custom_domain || req.get('host');
      const baseUrl = `${protocol}://${host}`;

      // Base store URL
      xml += `\n  <url>\n    <loc>${baseUrl}</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`;

      // SEO Pages for this store
      const storeSeoPages = seoPages.rows.filter((p: any) => p.store_id === store.id);
      for (const page of storeSeoPages) {
        xml += `\n  <url>\n    <loc>${baseUrl}/seo/${page.slug}</loc>\n    <lastmod>${new Date(page.updated_at).toISOString().split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      }
    }

    xml += `\n</urlset>`;
    publicApiCache.set(cacheKey, xml, 1800); // 30 minutes in RAM
    res.type('application/xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/fix-db", authenticate, async (req: any, res) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const result = await pool.query("SELECT id, branding FROM stores");
  for (const row of result.rows) {
    if (row.branding && typeof row.branding === 'object') {
       let br = { ...row.branding };
       let changed = false;
       while (br.branding) {
         const nested = br.branding;
         delete br.branding;
         br = { ...nested, ...br };
         changed = true;
       }
       const colsToRemove = ['id', 'created_at', 'updated_at', 'store_id', 'cf_api_token', 'cf_account_id', 'cf_api_email', 'cf_zone_id', 'custom_domain_status', 'cf_name_servers', 'parent_id', 'hero_title', 'about_text'];
       for (const col of colsToRemove) {
         if (br[col] !== undefined) {
           delete br[col];
           changed = true;
         }
       }
       if (changed) {
         await pool.query("UPDATE stores SET branding = $1 WHERE id = $2", [JSON.stringify(br), row.id]);
       }
    }
  }
  res.json({ success: true });
});

router.post("/analytics/event", async (req, res) => {
  const { store_id, entity_type, entity_id, event_type, referer } = req.body;
  if (!store_id || !entity_type || !event_type) {
    return res.status(400).json({ error: "Missing required analytics fields" });
  }

  try {
    const ip = req.ip || req.headers["x-forwarded-for"] || "";
    const userAgent = req.headers["user-agent"] || "";
    
    await pool.query(
      `INSERT INTO store_analytics_events (store_id, entity_type, entity_id, event_type, ip_address, user_agent, referer)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        Number(store_id),
        String(entity_type),
        entity_id ? Number(String(entity_id).replace(/\D/g, "")) : null,
        String(event_type),
        String(ip).substring(0, 45),
        String(userAgent),
        referer ? String(referer) : null
      ]
    );
    res.json({ success: true });
  } catch (error: any) {
    console.error("Public analytics logging failed:", error);
    res.status(500).json({ error: error.message });
  }
});


router.get("/stores/:slug/blog-posts", async (req, res) => {
  const { slug } = req.params;
  try {
    const storeRes = await pool.query("SELECT id FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    const storeId = storeRes.rows[0].id;

    const result = await pool.query(
      "SELECT * FROM blog_posts WHERE store_id = $1 AND status = 'published' ORDER BY created_at DESC",
      [storeId]
    );
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/stores/:slug/blog-posts/:id", async (req, res) => {
  const { slug, id } = req.params;
  try {
    const storeRes = await pool.query("SELECT id FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    const storeId = storeRes.rows[0].id;

    const result = await pool.query(
      "SELECT * FROM blog_posts WHERE id = $1 AND store_id = $2 AND status = 'published'",
      [id, storeId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Post not found" });
    res.json(result.rows[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


router.get("/stores/:slug/radar-news", async (req, res) => {
  const { slug } = req.params;
  try {
    const storeRes = await pool.query("SELECT id, store_type FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    const storeId = storeRes.rows[0].id;
    const storeType = storeRes.rows[0].store_type;

    // Logic: Return store specific and globally published radar news matching store sector
    const query = `
      SELECT DISTINCT * FROM radar_news 
      WHERE (store_id = $1 AND published_on_store = TRUE)
      OR (published_on_enrakipsiz = TRUE AND sector = $2)
      ORDER BY created_at DESC
    `;
    const params = [storeId, storeType || 'real_estate'];

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error: any) {
    console.error("Public fetch news error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.get("/enrakipsiz/radar-news", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, s.name as store_name, s.slug as store_slug
       FROM radar_news r
       JOIN stores s ON r.store_id = s.id
       WHERE r.published_on_enrakipsiz = TRUE 
       ORDER BY r.created_at DESC`
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error("Public enrakipsiz news error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.get("/enrakipsiz/portal", async (req, res) => {
  try {
    const cacheKey = "enrakipsiz_portal";
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.json(cached);
    }

    const settings = await pool.query("SELECT * FROM enrakipsiz_settings WHERE id = 1");
    const slides = await pool.query("SELECT * FROM enrakipsiz_slides WHERE is_active = TRUE ORDER BY id ASC");
    const ads = await pool.query("SELECT * FROM enrakipsiz_ads WHERE is_active = TRUE ORDER BY id ASC");
    
    // Fetch featured sponsor stores with lightweight branding projection (zero 44KB full JSONB bloat)
    const featuredStores = await pool.query(`
      SELECT id, name, slug, logo_url, sub_sector, description, is_enrakipsiz_featured, enrakipsiz_featured_order, enrakipsiz_featured_title,
             jsonb_build_object(
               'store_name', branding->>'store_name',
               'logo_url', branding->>'logo_url',
               'primary_color', branding->>'primary_color',
               'sector', COALESCE(branding->'page_layout_settings'->>'sector', store_type)
             ) AS branding
      FROM stores
      WHERE is_enrakipsiz_featured = true
        AND slug NOT ILIKE '%demo%'
        AND COALESCE(branding->>'is_demo', 'false') != 'true'
      ORDER BY enrakipsiz_featured_order ASC, name ASC
    `);
    
    const payload = {
      settings: settings.rows[0],
      slides: slides.rows,
      ads: ads.rows,
      featured_stores: featuredStores.rows
    };
    publicApiCache.set(cacheKey, payload, 600);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(payload);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Public: Mega Portal Marketplace combined listings
router.get("/marketplace/listings", async (req, res) => {
  try {
    const cacheKey = "marketplace_listings";
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=45');
      return res.json(cached);
    }

    let vehiclesList: any[] = [];
    try {
      const vehiclesRes = await pool.query(`
        SELECT v.id as db_id, v.store_id, v.brand, v.model, v.year, v.transmission, v.fuel_type, v.selling_price, v.currency, v.type, v.current_mileage as mileage, v.status, v.images, v.created_at, v.description, v.paint_report, v.is_trade_in_available, v.market_story, v.technical_description, v.category, s.name as store_name, s.slug as store_slug, s.sub_sector as store_sub_sector, s.phone as store_phone, s.whatsapp_number as store_whatsapp
        FROM vehicles v
        JOIN stores s ON v.store_id = s.id
        WHERE v.status <> 'sold' 
          AND (v.is_on_enrakipsiz = true)
          AND (s.slug NOT ILIKE '%demo%' AND COALESCE(s.branding->>'is_demo', 'false') != 'true')
        ORDER BY v.id DESC
        LIMIT 100
      `);
      vehiclesList = vehiclesRes.rows || [];
    } catch (error: any) {
      console.warn("Marketplace vehicles queries had an issue. Retrying with simple select fallback:", error);
      try {
        const fallbackRes = await pool.query(`
          SELECT v.id as db_id, v.store_id, v.brand, v.model, v.year, v.transmission, v.fuel_type, v.selling_price, v.currency, v.type, v.current_mileage as mileage, v.status, v.images, v.created_at, v.description, v.paint_report, v.is_trade_in_available, v.market_story, v.technical_description, v.category, s.name as store_name, s.slug as store_slug, s.sub_sector as store_sub_sector, s.phone as store_phone, s.whatsapp_number as store_whatsapp
          FROM vehicles v
          JOIN stores s ON v.store_id = s.id
          WHERE v.status <> 'sold' 
            AND (v.is_on_enrakipsiz = true)
            AND (s.slug NOT ILIKE '%demo%' AND COALESCE(s.branding->>'is_demo', 'false') != 'true')
          LIMIT 100
        `);
        vehiclesList = fallbackRes.rows || [];
      } catch (fallbackErr: any) {
        console.error("Ultimate vehicles fallback failed:", fallbackErr);
      }
    }

    let realEstateList: any[] = [];
    try {
      const realEstateRes = await pool.query(`
        SELECT r.*, s.name as store_name, s.slug as store_slug, s.phone as store_phone, s.whatsapp_number as store_whatsapp,
               c.name as consultant_name, c.phone as consultant_phone
        FROM real_estate_properties r
        JOIN stores s ON r.store_id = s.id
        LEFT JOIN consultants c ON r.responsible_consultant_id = c.id
        WHERE r.status <> 'sold' 
          AND (r.is_on_enrakipsiz = true)
          AND (s.slug NOT ILIKE '%demo%' AND COALESCE(s.branding->>'is_demo', 'false') != 'true')
        ORDER BY r.created_at DESC
        LIMIT 100
      `);
      const rows = realEstateRes.rows || [];
      realEstateList = rows.map((r: any) => ({
        ...r,
        responsible_agent: r.consultant_name || r.responsible_agent,
        consultant_phone: r.consultant_phone || undefined
      }));
    } catch (error: any) {
      console.warn("Table real_estate_properties query soft-failed. Attempting real_estate table name instead...", error);
      try {
        const realEstateRes = await pool.query(`
          SELECT r.*, s.name as store_name, s.slug as store_slug, s.phone as store_phone, s.whatsapp_number as store_whatsapp
          FROM real_estate r
          JOIN stores s ON r.store_id = s.id
          WHERE r.status IN ('active', 'available')
            AND r.is_on_enrakipsiz = true
            AND s.slug NOT ILIKE '%demo%'
          ORDER BY r.created_at DESC
          LIMIT 100
        `);
        const rows2 = realEstateRes.rows || [];
        realEstateList = rows2.map((r: any) => ({
          ...r,
          responsible_agent: r.consultant_name || r.responsible_agent,
          consultant_phone: r.consultant_phone || undefined
        }));
      } catch (innerError: any) {
        console.error("Both real_estate table aliases failed or missing:", innerError);
      }
    }

    const allListings: any[] = [];

    vehiclesList.forEach((v: any) => {
      const transMap: Record<string, string> = {
        'manual': 'Manuel',
        'automatic': 'Otomatik',
        'semi_automatic': 'Yarı Otomatik',
        'dual_clutch': 'Çift Kavrama (DCT/DSG)'
      };
      const fuelMap: Record<string, string> = {
        'gasoline': 'Benzin',
        'diesel': 'Dizel',
        'gasoline_hybrid': 'Benzin / Hibrit',
        'diesel_hybrid': 'Dizel / Hibrit',
        'electric': 'Elektrik',
        'lpg': 'LPG'
      };

      const trans = transMap[v.transmission] || v.transmission || '';
      const fuel = fuelMap[v.fuel_type] || v.fuel_type || '';
      const generatedTitle = `${v.year || ''} Model ${trans} ${fuel} ${v.brand || ''} ${v.model || ''}`.replace(/\s+/g, ' ').trim();
      
      const resolvedVehicleCat = ['hafif_ticari', 'suv', 'pickup', 'otomobil'].includes(v.category) ? v.category : (v.category || (v.store_sub_sector === 'car' ? 'otomobil' : (v.store_sub_sector || 'otomobil')));
      
      allListings.push({
        id: `v_${v.db_id}`,
        db_id: v.db_id,
        listing_type: 'vehicle',
        sub_sector: resolvedVehicleCat,
        category: resolvedVehicleCat,
        vehicle_category: resolvedVehicleCat,
        title: generatedTitle,
        price: v.selling_price || 0,
        currency: v.currency,
        year: v.year,
        mileage: v.mileage,
        km: v.mileage,
        fuel_type: v.fuel_type,
        fuel: v.fuel_type,
        transmission: v.transmission,
        image_url: v.images && v.images.length > 0 ? v.images[0] : null,
        images: v.images || [],
        store_name: v.store_name,
        store_slug: v.store_slug,
        store_phone: v.store_phone,
        store_whatsapp: v.store_whatsapp,
        brand: v.brand,
        model: v.model,
        description: v.description || '',
        paint_report: v.paint_report,
        is_trade_in_available: v.is_trade_in_available,
        created_at: v.created_at || new Date(),
        market_story: v.market_story,
        technical_description: v.technical_description,
        sector_data: {
          category: resolvedVehicleCat,
          vehicle_category: resolvedVehicleCat,
          sub_sector: resolvedVehicleCat,
          year: v.year,
          brand: v.brand,
          model: v.model,
          hp: v.hp || '',
          engine: v.engine_number ? 'Mevcut' : '',
          transmission: v.transmission,
          fuel: v.fuel_type,
          fuel_type: v.fuel_type,
          is_trade_in_available: v.is_trade_in_available,
          mileage: v.mileage,
          km: v.mileage,
          paint_report: v.paint_report,
          package_name: v.package_name,
          color: v.color,
          body_type: v.body_type,
          tramer_amount: v.tramer_amount,
          tramer_currency: v.tramer_currency,
          market_story: v.market_story,
          technical_description: v.technical_description
        }
      });
    });

    realEstateList.forEach((r: any) => {
      let rawSecData = r.sector_data;
      if (typeof rawSecData === 'string') {
        try { rawSecData = JSON.parse(rawSecData); } catch(e) { rawSecData = {}; }
      }
      const secData = slimSectorDataForList(rawSecData);
      const cleanImages = (Array.isArray(r.images) ? r.images : []).filter(
        (img: any) => !(typeof img === 'string' && img.startsWith('data:image/') && img.length > 2048)
      );

      allListings.push({
        id: `re_${r.id}`,
        db_id: r.id,
        listing_type: 'real_estate',
        type: r.type || 'residence',
        subtype: r.subtype || '',
        title: r.title,
        price: r.price,
        currency: r.currency,
        square_meters: r.square_meters,
        m2: r.square_meters,
        rooms: r.room_count,
        room_count: r.room_count,
        image_url: cleanImages.length > 0 ? cleanImages[0] : (r.images && r.images.length > 0 ? r.images[0] : null),
        images: cleanImages.slice(0, 6),
        store_name: r.store_name,
        store_slug: r.store_slug,
        store_phone: r.store_phone,
        store_whatsapp: r.store_whatsapp,
        category: 'Emlak',
        brand: r.location,
        description: typeof r.description === 'string' ? r.description.slice(0, 500) : '',
        listing_intent: r.listing_intent || (r.title?.toLowerCase().includes("kiralık") ? "rent" : "sale"),
        intent: (r.listing_intent === 'rent' || r.title?.toLowerCase().includes("kiralık")) ? 'kiralik' : 'satilik',
        reference_no: r.reference_no,
        created_at: r.created_at,
        sector_data: {
          ...secData,
          square_meters: r.square_meters || secData.square_meters,
          net_m2: r.square_meters || secData.net_m2 || secData.square_meters,
          m2: r.square_meters || secData.m2 || secData.square_meters,
          rooms: r.room_count || secData.rooms,
          room_count: r.room_count || secData.room_count,
          virtual_tour_url: r.virtual_tour_url,
          ai_tour_enabled: r.ai_tour_enabled,
          sqm_gross: r.sqm_gross,
          block_plot: r.block_plot,
          facade: r.facade,
          building_age: r.building_age,
          floor: r.floor,
          total_floors: r.total_floors,
          heating: r.heating,
          furnished: r.furnished,
          in_gated_community: r.in_gated_community,
          dues: r.dues,
          dues_currency: r.dues_currency,
          country: r.country,
          kktc_region: r.kktc_region,
          kktc_sub_region: r.kktc_sub_region,
          district: r.kktc_sub_region || r.district,
          trafo_bedeli: r.trafo_bedeli,
          kdv_status: r.kdv_status,
          cati_terasi: r.cati_terasi,
          subtype: r.subtype,
          listing_intent: r.listing_intent || (r.title?.toLowerCase().includes("kiralık") ? "rent" : "sale"),
          intent: (r.listing_intent === 'rent' || r.title?.toLowerCase().includes("kiralık")) ? 'kiralik' : 'satilik',
          deposit: r.deposit,
          billing_period: r.billing_period,
          kktc_title_type: r.kktc_title_type || secData.kktc_title_type || secData.kocan_type,
          kocan_type: r.kktc_title_type || secData.kocan_type || secData.kktc_title_type,
          is_trade_in_available: r.is_trade_in_available,
          location: r.location,
          reference_no: r.reference_no
        }
      });
    });

    // Shuffle or sort newest
    allListings.sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return dateB - dateA;
    });

    publicApiCache.set(cacheKey, allListings, 600);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(allListings);
  } catch (outerError: any) {
    console.error("Critical error in marketplace listings core:", outerError);
    // Always return an array empty rather than crashing, to avoid client side n.filter typeerrors!
    res.json([]);
  }
});

// Public: Get Product by Barcode and Store Slug (supports HQ + Branch cross-stock lookup)
router.get("/scan/:slug/:barcode", async (req, res) => {
  try {
    const { slug, barcode } = req.params;
    const cleanBarcode = String(barcode || "").trim();
    const storeColumns = `
      id, name, slug, logo_url, primary_color, default_currency, background_image_url,
      hero_title, hero_subtitle, hero_image_url, about_text,
      instagram_url, facebook_url, twitter_url, whatsapp_number,
      address, phone, parent_id, currency_rates, branding, status, is_approved,
      COALESCE(branch_type, 'STORE') AS branch_type
    `;

    let originalStore = await findPublicStoreRow(slug, storeColumns);

    if (!originalStore && (slug === 'demo-store' || slug === 'demo')) {
      const demoStore = {
        id: -1,
        name: "Demo Mağaza",
        slug: "demo",
        logo_url: "",
        primary_color: "#4f46e5",
        default_currency: "TRY",
        background_image_url: "",
        hero_title: "Hoş Geldiniz",
        hero_subtitle: "En iyi ürünler burada",
        about_text: "Biz bir demo mağazayız.",
        is_branch: false,
        branch_stocks: []
      };
      const demoProduct = {
        id: 0,
        store_id: -1,
        barcode: cleanBarcode,
        name: "Demo Ürün (Örnek)",
        price: 129.90,
        currency: 'TRY',
        stock_quantity: 12,
        description: "Bu bir demo üründür. Sistemde gerçek bir ürün bulunamadığında bu örnek gösterilir.",
        updated_at: new Date().toISOString(),
        is_demo: true,
        branch_stocks: [],
        total_stock: 12
      };
      return res.json({ ...demoProduct, store: demoStore });
    }

    if (!originalStore) return res.status(404).json({ error: "Store not found" });
    if (originalStore.is_approved === false || originalStore.status === 'suspended') {
      return res.status(403).json({ error: 'Bu mağaza geçici olarak askıya alınmıştır.' });
    }

    const rootId = originalStore.parent_id ? Number(originalStore.parent_id) : Number(originalStore.id);
    const hierarchyRes = await pool.query(`
      SELECT ${storeColumns}
      FROM stores
      WHERE id = $1 OR parent_id = $1
      ORDER BY (parent_id IS NULL) DESC, id ASC
    `, [rootId]);

    const hierarchyStores = hierarchyRes.rows.length > 0 ? hierarchyRes.rows : [originalStore];
    const hqStore = hierarchyStores.find((s: any) => Number(s.id) === rootId) || originalStore;

    const hqBranding = parseJsonSafe(hqStore.branding, {});
    const origBranding = parseJsonSafe(originalStore.branding, {});
    const normalizeScanCurrency = (raw?: any): string => {
      const token = String(raw || '').trim().toUpperCase();
      if (!token || token === 'TL' || token === '₺' || token === 'TRL') return 'TRY';
      if (token === '$') return 'USD';
      if (token === '€') return 'EUR';
      if (token === '£') return 'GBP';
      return token;
    };
    const FALLBACK_TRY_RATES: Record<string, number> = { TRY: 1, USD: 38.0, EUR: 41.0, GBP: 49.0 };
    const extractValidRates = (raw: any): Record<string, number> => {
      const parsed = parseJsonSafe(raw, {});
      const out: Record<string, number> = {};
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const code = normalizeScanCurrency(k);
          const num = parseFloat(String(v ?? '').replace(',', '.'));
          if (code === 'TRY') {
            out.TRY = 1;
          } else if (Number.isFinite(num) && num > 1.05) {
            out[code] = num;
          }
        }
      }
      return out;
    };
    const resolvedRates: Record<string, number> = {
      ...FALLBACK_TRY_RATES,
      ...extractValidRates(origBranding?.currency_rates),
      ...extractValidRates(hqBranding?.currency_rates),
      ...extractValidRates(originalStore.currency_rates),
      ...extractValidRates(hqStore.currency_rates),
      TRY: 1,
    };

    const { normalizeStorageUrl } = await import("../utils/imageStorage");
    const rawLogo = originalStore.logo_url || origBranding?.logo_url || hqStore.logo_url || hqBranding?.logo_url || '';
    const displayBrandName = hqBranding?.store_name || hqStore.name || originalStore.name;
    const normLogo = rawLogo ? normalizeStorageUrl(rawLogo, hqStore.id, displayBrandName) : '';
    const resolvedDefaultCurrency = normalizeScanCurrency(
      originalStore.default_currency ||
      origBranding?.default_currency ||
      hqStore.default_currency ||
      hqBranding?.default_currency ||
      'TRY'
    );

    const storePayload = {
      ...hqStore,
      id: Number(originalStore.id),
      slug: originalStore.slug,
      name: hqStore.name || originalStore.name,
      logo_url: normLogo || rawLogo,
      primary_color: originalStore.primary_color || origBranding?.primary_color || hqStore.primary_color || hqBranding?.primary_color || '#4f46e5',
      default_currency: resolvedDefaultCurrency,
      currency_rates: resolvedRates,
      address: originalStore.address || hqStore.address,
      phone: originalStore.phone || hqStore.phone,
      whatsapp_number: originalStore.whatsapp_number || hqStore.whatsapp_number,
      parent_id: originalStore.parent_id ? Number(originalStore.parent_id) : null,
      is_branch: Boolean(originalStore.parent_id),
      branch_id: Number(originalStore.id),
      branch_name: originalStore.name,
      branch_slug: originalStore.slug,
      parent_store_name: hqStore.name,
      parent_store_slug: hqStore.slug
    };

    const familyIds = hierarchyStores.map((s: any) => Number(s.id));
    const directRes = await pool.query(
      `SELECT * FROM products WHERE store_id = ANY($1::int[]) AND TRIM(barcode) = $2`,
      [familyIds, cleanBarcode]
    );
    let matchedProducts = directRes.rows;

    // Fallback: match variant barcodes inside variants JSONB/text if direct barcode missed
    if (matchedProducts.length === 0 && cleanBarcode) {
      const varCandRes = await pool.query(
        `SELECT * FROM products WHERE store_id = ANY($1::int[]) AND variants IS NOT NULL`,
        [familyIds]
      );
      matchedProducts = varCandRes.rows.filter((p: any) => {
        const vars = parseJsonSafe(p.variants, []);
        return Array.isArray(vars) && vars.some((v: any) => String(v?.barcode || '').trim() === cleanBarcode);
      });
    }

    const defaultCurrency = storePayload.default_currency || 'TRY';

    // Staff-only shelf/bin visibility: verify optional Authorization Bearer token
    let isAuthorizedStaffForFamily = false;
    try {
      const authHeader = String(req.headers.authorization || "");
      if (authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        if (token) {
          const jwt = (await import("jsonwebtoken")).default;
          const secret = process.env.JWT_SECRET || "pricecheck_super_secret_key_2024";
          const decoded: any = jwt.verify(token, secret);
          if (decoded) {
            const role = String(decoded.role || "").toLowerCase();
            if (role === "superadmin") {
              isAuthorizedStaffForFamily = true;
            } else if (decoded.store_id && familyIds.includes(Number(decoded.store_id))) {
              isAuthorizedStaffForFamily = true;
            }
          }
        }
      }
    } catch {
      isAuthorizedStaffForFamily = false;
    }

    const locationsByProdId = new Map<number, any[]>();
    if (isAuthorizedStaffForFamily && matchedProducts.length > 0) {
      try {
        const matchedIds = matchedProducts.map((p: any) => Number(p.id));
        const locRes = await pool.query(
          `SELECT pls.product_id, pls.quantity, pls.reserved_quantity,
                  sl.full_path, sl.full_code, sl.system_role
           FROM product_location_stocks pls
           JOIN storage_locations sl ON sl.id = pls.location_id
           WHERE pls.product_id = ANY($1::int[]) AND pls.quantity > 0 AND sl.system_role != 'DAMAGED'
           ORDER BY (sl.system_role = 'STANDARD') DESC, sl.sort_order ASC`,
          [matchedIds]
        );
        for (const r of locRes.rows) {
          const pid = Number(r.product_id);
          if (!locationsByProdId.has(pid)) locationsByProdId.set(pid, []);
          locationsByProdId.get(pid)!.push({
            full_path: r.full_path,
            full_code: r.full_code,
            system_role: r.system_role,
            quantity: Number(r.quantity || 0),
            reserved_quantity: Number(r.reserved_quantity || 0)
          });
        }
      } catch {
        // Non-blocking fallback
      }
    }

    const branchStocks = hierarchyStores.map((hs: any) => {
      const match = matchedProducts.find((mp: any) => Number(mp.store_id) === Number(hs.id));
      const qty = match ? computeProductStockQty(match) : 0;
      const entry: any = {
        store_id: Number(hs.id),
        branch_name: hs.name,
        branch_slug: hs.slug,
        branch_type: hs.branch_type || 'STORE',
        is_hq: Number(hs.id) === rootId,
        is_current: Number(hs.id) === Number(originalStore.id),
        has_product: Boolean(match),
        product_id: match ? Number(match.id) : null,
        stock_quantity: qty,
        price: match ? Number(match.price) : null,
        currency: match ? (match.currency || defaultCurrency) : null
      };
      if (isAuthorizedStaffForFamily && match) {
        entry.locations = locationsByProdId.get(Number(match.id)) || [];
      }
      return entry;
    });

    // Priority: current store -> HQ -> any branch with positive stock -> first matched store
    let product =
      matchedProducts.find((p: any) => Number(p.store_id) === Number(originalStore.id)) ||
      matchedProducts.find((p: any) => Number(p.store_id) === rootId) ||
      matchedProducts.find((p: any) => computeProductStockQty(p) > 0) ||
      matchedProducts[0] ||
      null;

    if (product) {
      const rawPrice = Number(product.price) || 0;
      const fromCurrency = normalizeScanCurrency(product.currency || defaultCurrency);
      let convertedPrice = rawPrice;

      if (fromCurrency !== defaultCurrency) {
        const fromInTry = fromCurrency === 'TRY' ? 1 : (Number(resolvedRates[fromCurrency]) || 1);
        const toInTry = defaultCurrency === 'TRY' ? 1 : (Number(resolvedRates[defaultCurrency]) || 1);
        convertedPrice = toInTry > 0 ? (rawPrice * fromInTry) / toInTry : rawPrice;
        convertedPrice = Math.round(convertedPrice * 100) / 100;
      }

      const currentBranchStock = branchStocks.find((b: any) => b.is_current)?.stock_quantity ?? computeProductStockQty(product);
      const totalFamilyStock = branchStocks.reduce((acc: number, b: any) => acc + (Number(b.stock_quantity) || 0), 0);

      product = {
        ...product,
        price: convertedPrice,
        original_price: rawPrice,
        original_currency: fromCurrency,
        currency: defaultCurrency,
        stock_quantity: currentBranchStock,
        total_stock: totalFamilyStock,
        branch_stocks: branchStocks
      };
    }

    if (!product) {
      const demoProduct = {
        id: 0,
        store_id: storePayload.id,
        barcode: cleanBarcode,
        name: "Demo Ürün (Örnek)",
        price: 129.90,
        currency: storePayload.default_currency || 'TRY',
        stock_quantity: 0,
        total_stock: 0,
        branch_stocks: branchStocks,
        description: "Bu bir demo üründür. Sistemde gerçek bir ürün bulunamadığında bu örnek gösterilir.",
        updated_at: new Date().toISOString(),
        is_demo: true
      };
      return res.json({ ...demoProduct, store: storePayload });
    }

    // Log the scan (non-blocking if FK or log fails)
    pool.query("INSERT INTO scan_logs (store_id, product_id) VALUES ($1, $2)", [Number(originalStore.id), product.id]).catch(() => {});

    res.json({ ...product, store: storePayload });
  } catch (err: any) {
    console.error("Error in GET /api/public/scan/:slug/:barcode:", err);
    res.status(500).json({ error: err.message || "Ürün sorgulanırken hata oluştu" });
  }
});

// Public: Demo Request
router.post("/demo-request", async (req, res) => {
  const { name, storeName, phone, email, notes, storeType } = req.body;
  try {
    await pool.query(
      "INSERT INTO leads (name, store_name, phone, email, notes, store_type) VALUES ($1, $2, $3, $4, $5, $6)",
      [name, storeName, phone, email, notes, storeType || 'product']
    );
    res.json({ success: true, message: "Talebiniz başarıyla alındı." });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/stores/by-domain", async (req, res) => {
  const { domain } = req.query;
  if (!domain) return res.status(400).json({ error: "Domain required" });

  const cacheKey = `domain_${domain}`;
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    res.setHeader('Cache-Control', 'public, max-age=120');
    return res.json(cached);
  }

  try {
    const normalizedDomain = (domain as string).startsWith("www.") ? (domain as string).substring(4) : domain;
    
    // Check if it's the Portal (Enrakipsiz) domain
    const portalRes = await pool.query("SELECT portal_domain FROM enrakipsiz_settings WHERE id = 1");
    if (portalRes.rows.length > 0) {
      const portalDomain = portalRes.rows[0].portal_domain;
      if (portalDomain) {
        const normPortalDomain = portalDomain.startsWith("www.") ? portalDomain.substring(4) : portalDomain;
        if (normalizedDomain === normPortalDomain || normalizedDomain === "enrakipsiz.com") {
          const payload = { slug: "__portal__", isPortal: true };
          publicApiCache.set(cacheKey, payload, 120);
          res.setHeader('Cache-Control', 'public, max-age=120');
          return res.json(payload);
        }
      }
    }

    const rawClean = (domain as string).toLowerCase().replace(/^https?:\/\//, '').trim();
    const cleanQuery = rawClean.split(':')[0].replace(/^www\./, '').replace(/\/$/, '').trim();
    const queryWithWww = `www.${cleanQuery}`;

    // Fetch all stores with custom_domain
    const storesRes = await pool.query("SELECT slug, custom_domain FROM stores WHERE custom_domain IS NOT NULL AND custom_domain != ''");
    
    let matchedSlug: string | null = null;
    for (const row of storesRes.rows) {
      const rawDbDomain = (row.custom_domain || '').toLowerCase().replace(/^https?:\/\//, '').trim();
      const dbDomain = rawDbDomain.split(':')[0].replace(/^www\./, '').replace(/\/$/, '').trim();
      if (dbDomain === cleanQuery || dbDomain === queryWithWww || `www.${dbDomain}` === cleanQuery) {
        matchedSlug = row.slug;
        break;
      }
    }

    if (matchedSlug) {
      const payload = { slug: matchedSlug };
      publicApiCache.set(cacheKey, payload, 120);
      res.setHeader('Cache-Control', 'public, max-age=120');
      return res.json(payload);
    } else {
      res.status(404).json({ error: "Store not found" });
    }
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

router.get("/store/:slug", async (req, res) => {
  const { slug } = req.params;
  const context = String(req.query.context || '').trim().toLowerCase();
  const isScanContext = context === 'scan';
  try {
    const cacheKey = `store_${isScanContext ? 'scan' : 'web'}_${slug.toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.json(cached);
    }

    const storeSelectCols = `
      id, name, slug, store_type, sub_sector, hotel_module_enabled, working_hours, page_layout_settings,
      logo_url, favicon_url, primary_color, default_currency, currency_rates, background_image_url,
      hero_title, hero_subtitle, hero_image_url, about_text, description,
      instagram_url, facebook_url, twitter_url, whatsapp_number,
      address, phone, email, emails, phones, footer_links, parent_id, payment_settings, meta_settings, shipping_profiles, custom_domain,
      branding, page_layout, menu_links, legal_pages, einvoice_settings, status, is_approved
    `;
    let store = await findPublicStoreRow(slug, storeSelectCols);
    if (!store && String(slug || '').trim().toLowerCase() === 'coria') {
      try {
        const { ensureCoriaStoreSeed } = await import('../coriaSeed');
        await ensureCoriaStoreSeed();
        store = await findPublicStoreRow(slug, storeSelectCols);
      } catch (seedErr) {
        console.warn('[CORIA-ON-DEMAND-SEED]', seedErr);
      }
    }

    if (store) {
      if (store.is_approved === false || store.status === 'suspended') {
        return res.status(403).json({ error: 'store_suspended', message: 'Bu mağaza geçici olarak askıya alınmıştır veya onaylanmamıştır.' });
      }
      if (store.status === 'pending') {
        return res.status(403).json({ error: 'store_pending', message: 'Bu mağaza onay sürecindedir. Lütfen daha sonra tekrar deneyiniz.' });
      }

      const jsonFields = ['emails', 'phones', 'footer_links', 'shipping_profiles', 'branding', 'meta_settings', 'page_layout', 'menu_links', 'working_hours', 'page_layout_settings', 'currency_rates', 'legal_pages', 'einvoice_settings'];
      jsonFields.forEach(field => {
        if (typeof store[field] === 'string') {
          try {
            store[field] = JSON.parse(store[field]);
          } catch (e) {
            store[field] = field === 'branding' || field === 'meta_settings' || field === 'working_hours' || field === 'page_layout_settings' || field === 'currency_rates' || field === 'legal_pages' || field === 'einvoice_settings' ? {} : [];
          }
        } else if (!store[field]) {
          store[field] = field === 'branding' || field === 'meta_settings' || field === 'working_hours' || field === 'page_layout_settings' || field === 'currency_rates' || field === 'legal_pages' || field === 'einvoice_settings' ? {} : [];
        }
      });

      const einvCol = (store.einvoice_settings && typeof store.einvoice_settings === 'object') ? store.einvoice_settings : {};
      const einvBr = (store.branding?.einvoice_settings && typeof store.branding.einvoice_settings === 'object') ? store.branding.einvoice_settings : {};
      const einvMerged = { ...einvCol, ...einvBr };
      const lpCol = (store.legal_pages && typeof store.legal_pages === 'object') ? store.legal_pages : {};
      const lpBr = (store.branding?.legal_pages && typeof store.branding.legal_pages === 'object') ? store.branding.legal_pages : {};

      if (store.branding && typeof store.branding === 'object') {
        const dbPublicId = Number(store.id);
        const dbPublicSlug = store.slug;
        const dbPublicName = store.name;
        const dbPublicParentId = store.parent_id ? Number(store.parent_id) : null;
        if ('branding' in store.branding) {
          delete store.branding.branding;
        }
        const msFromCol = store.meta_settings || {};
        const msFromBr = store.branding.meta_settings || {};
        const whFromCol = store.working_hours || {};
        const whFromBr = store.branding.working_hours || {};
        const plsFromCol = store.page_layout_settings || {};
        const plsFromBr = store.branding.page_layout_settings || {};
        
        const dbPublicDefaultCurrency = store.default_currency;
        const dbPublicRates = (store.currency_rates && typeof store.currency_rates === 'object') ? store.currency_rates : {};
        const brPublicRates = (store.branding.currency_rates && typeof store.branding.currency_rates === 'object') ? store.branding.currency_rates : {};
        const brandingCopy = {
          ...store.branding,
          id: dbPublicId,
          slug: dbPublicSlug,
          parent_id: dbPublicParentId
        };
        delete brandingCopy.branding;
        delete brandingCopy.einvoice_settings;
        Object.assign(store, brandingCopy);
        store.id = dbPublicId;
        store.slug = dbPublicSlug;
        store.name = dbPublicName;
        store.parent_id = dbPublicParentId;
        store.default_currency = dbPublicDefaultCurrency || brandingCopy.default_currency || 'TRY';
        store.currency_rates = { ...brPublicRates, ...dbPublicRates };
        store.branding = brandingCopy;
        store.branding.default_currency = store.default_currency;
        store.branding.currency_rates = store.currency_rates;
        store.meta_settings = { ...msFromCol, ...msFromBr };
        store.working_hours = { ...whFromCol, ...whFromBr };
        store.page_layout_settings = { ...plsFromCol, ...plsFromBr };
      }

      // Resolve official company legal credentials from branding & einvoice_settings for iyzico / distance sales compliance
      store.legal_name = store.legal_name || store.branding?.legal_name || einvMerged.title || einvMerged.company_title || store.branding?.store_name || store.name || "";
      store.legal_tax_office = store.legal_tax_office || store.branding?.legal_tax_office || einvMerged.tax_office || "";
      store.legal_tax_number = store.legal_tax_number || store.branding?.legal_tax_number || einvMerged.vkn || einvMerged.tax_number || "";
      store.legal_mersis = store.legal_mersis || store.branding?.legal_mersis || einvMerged.mersis_no || einvMerged.mersis || "";
      store.legal_address = store.legal_address || store.branding?.legal_address || einvMerged.address || store.address || "";
      store.legal_phone = store.legal_phone || store.branding?.legal_phone || einvMerged.phone || store.phone || "";
      store.legal_email = store.legal_email || store.branding?.legal_email || einvMerged.email || store.email || "";
      store.legal_pages = { ...lpCol, ...lpBr };
      if (store.branding && typeof store.branding === 'object') {
        store.branding.legal_name = store.legal_name;
        store.branding.legal_tax_office = store.legal_tax_office;
        store.branding.legal_tax_number = store.legal_tax_number;
        store.branding.legal_mersis = store.legal_mersis;
        store.branding.legal_address = store.legal_address;
        store.branding.legal_phone = store.legal_phone;
        store.branding.legal_email = store.legal_email;
        store.branding.legal_pages = store.legal_pages;
        delete store.branding.einvoice_settings;
      }
      // Never leak raw e-invoice integrator passwords/keys to public storefront payload
      delete store.einvoice_settings;

      if (!store.whatsapp_number || store.whatsapp_number === "905428655000") {
        store.whatsapp_number = "905488902309";
      }
      if (!store.phone || store.phone === "905428655000" || store.phone === "+905428655000") {
        store.phone = "+90 548 890 23 09";
      }

      // Sanitize payment_settings to only expose enabled flags and sandbox mode
      let ps = store.payment_settings || {};
      if (typeof ps === 'string') {
        try {
          ps = JSON.parse(ps);
        } catch (e) {
          ps = {};
        }
      }
      store.payment_settings = {
        iyzico_enabled: !!ps.iyzico_enabled,
        iyzico_sandbox: !!ps.iyzico_sandbox,
        paytr_enabled: !!ps.paytr_enabled,
        paypal_enabled: !!ps.paypal_enabled,
        paypal_sandbox: !!ps.paypal_sandbox,
        payoneer_enabled: !!ps.payoneer_enabled,
        payoneer_sandbox: !!ps.payoneer_sandbox,
        store_reservation: !!ps.store_reservation,
        bank_transfer_enabled: ps.bank_transfer_enabled !== false && ps.hotel_bank_transfer_enabled !== false,
        bank_details: ps.bank_details || ps.hotel_bank_details || '',
        bank_transfer_receipt_mode: ps.bank_transfer_receipt_mode === 'required' ? 'required' : 'optional',
        bank_transfer_approval_mode: ps.bank_transfer_approval_mode === 'auto_complete_on_receipt' ? 'auto_complete_on_receipt' : 'operator_approval',
        allow_web_currency_conversion: ps.allow_web_currency_conversion !== false,
        cod_enabled: ps.cod_enabled !== false && ps.hotel_pay_at_hotel_enabled !== false,
        credit_card_enabled: ps.credit_card_enabled !== false && ps.hotel_credit_card_enabled !== false,
        hotel_pay_at_hotel_enabled: ps.hotel_pay_at_hotel_enabled !== false && ps.cod_enabled !== false,
        hotel_bank_transfer_enabled: ps.hotel_bank_transfer_enabled !== false && ps.bank_transfer_enabled !== false,
        hotel_credit_card_enabled: ps.hotel_credit_card_enabled !== false && ps.credit_card_enabled !== false,
        hotel_bank_details: ps.hotel_bank_details || ps.bank_details || ''
      };

      // Expose ONLY bank accounts explicitly marked show_on_website = TRUE (sanitized: no balances)
      try {
        await ensureTreasurySchema(pool);
        const bankRes = await pool.query(
          `SELECT id, account_name, bank_name, account_number, currency
           FROM store_financial_accounts
           WHERE store_id = $1
             AND LOWER(COALESCE(account_type, '')) = 'bank'
             AND COALESCE(show_on_website, FALSE) = TRUE
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%hepsiburada%'
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%trendyol%'
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%n11%'
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%amazon%'
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%pazarama%'
             AND LOWER(COALESCE(account_name, '')) NOT LIKE '%iyzico%'
           ORDER BY id ASC`,
          [store.id]
        );
        store.public_bank_accounts = bankRes.rows.map((b: any) => ({
          id: Number(b.id),
          account_name: String(b.account_name || '').trim(),
          bank_name: String(b.bank_name || '').trim(),
          account_number: String(b.account_number || '').trim(),
          currency: String(b.currency || store.default_currency || 'TRY').toUpperCase(),
        }));
      } catch (bankErr) {
        store.public_bank_accounts = [];
      }
    }

    if (store && store.parent_id) {
      const parentRes = await pool.query(
        `SELECT id, name, slug, store_type, sub_sector, logo_url, favicon_url, primary_color,
                default_currency, currency_rates, background_image_url, address, phone, whatsapp_number, branding
         FROM stores WHERE id = $1`,
        [store.parent_id]
      );
      if (parentRes.rows[0]) {
        const parentStore = parentRes.rows[0];
        if (!isScanContext) {
          // Website visitor: redirect branch web URL to HQ storefront
          return res.json({ redirect: `/store/${parentStore.slug}`, isBranch: true });
        }
        // Barcode Scanner context: keep branch active & merge HQ visual identity + currency rates without redirect
        const parentBranding = parseJsonSafe(parentStore.branding, {});
        const parentRates = parseJsonSafe(parentStore.currency_rates, parseJsonSafe(parentBranding?.currency_rates, {}));
        const branchDisplayName = store.name;
        store.is_branch = true;
        store.branch_id = store.id;
        store.branch_name = branchDisplayName;
        store.branch_slug = store.slug;
        store.parent_store_name = parentStore.name;
        store.parent_store_slug = parentStore.slug;
        store.parent_slug = parentStore.slug;
        store.name = parentStore.name || branchDisplayName;
        store.store_type = parentStore.store_type || parentBranding?.store_type || store.store_type;
        store.sub_sector = parentStore.sub_sector || parentBranding?.sub_sector || store.sub_sector;
        if (!store.logo_url && (parentStore.logo_url || parentBranding?.logo_url)) {
          store.logo_url = parentStore.logo_url || parentBranding.logo_url;
        }
        if (!store.favicon_url && (parentStore.favicon_url || parentBranding?.favicon_url)) {
          store.favicon_url = parentStore.favicon_url || parentBranding.favicon_url;
        }
        if (!store.background_image_url && (parentStore.background_image_url || parentBranding?.background_image_url)) {
          store.background_image_url = parentStore.background_image_url || parentBranding.background_image_url;
        }
        if (!store.primary_color && (parentStore.primary_color || parentBranding?.primary_color)) {
          store.primary_color = parentStore.primary_color || parentBranding.primary_color;
        }
        if ((!store.currency_rates || Object.keys(store.currency_rates).length === 0) && parentRates && Object.keys(parentRates).length > 0) {
          store.currency_rates = parentRates;
        }
      }
    }
    
    if (!store && (slug === 'demo-store' || slug === 'demo')) {
      store = {
        id: -1,
        name: "Demo Mağaza",
        logo_url: "",
        primary_color: "#4f46e5",
        default_currency: "TRY",
        background_image_url: "",
        hero_title: "Hoş Geldiniz",
        hero_subtitle: "En iyi ürünler burada",
        about_text: "Biz bir demo mağazayız."
      };
    }
    
    if (!store) return res.status(404).json({ error: "Store not found" });

    // Fetch branches, blog posts, and consultants in parallel with safety catch
    const [branchesRes, blogRes, consultantsRes2] = await Promise.all([
      !store.parent_id
        ? pool.query("SELECT id, name, slug, address, phone FROM stores WHERE parent_id = $1", [store.id]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
      pool.query("SELECT * FROM blog_posts WHERE store_id = $1 AND status = 'published' ORDER BY created_at DESC", [store.id]).catch(() => ({ rows: [] })),
      pool.query("SELECT id, name, email, phone, role, image_url FROM consultants WHERE store_id = $1 AND (status IS NULL OR status != 'inactive') ORDER BY name ASC", [store.id]).catch(() => ({ rows: [] }))
    ]);

    if (!store.parent_id) {
      store.branches = branchesRes.rows;
    }
    store.blog_posts = blogRes.rows;
    // Normalize logo, favicon, hotel_rooms, and hero_banners URLs so restricted Supabase/.r2.dev URLs always route through /api/storage/*
    const { normalizeStorageUrl, normalizeHotelRoomsMedia, normalizeHeroBannersMedia } = await import("../utils/imageStorage");
    store.consultants = consultantsRes2.rows.map((c: any) => ({
      ...c,
      image_url: c.image_url ? normalizeStorageUrl(c.image_url, store.id, c.name || "Danışman") : c.image_url
    }));
    const displayStoreName = store.branding?.store_name || store.name || store.slug;
    if (store.logo_url || store.branding?.logo_url) {
      const normLogo = normalizeStorageUrl(store.logo_url || store.branding?.logo_url, store.id, displayStoreName);
      store.logo_url = normLogo;
      if (store.branding && typeof store.branding === 'object') {
        store.branding.logo_url = normLogo;
      }
    }
    if (store.favicon_url || store.branding?.favicon_url) {
      const normFav = normalizeStorageUrl(store.favicon_url || store.branding?.favicon_url, store.id, displayStoreName);
      store.favicon_url = normFav;
      if (store.branding && typeof store.branding === 'object') {
        store.branding.favicon_url = normFav;
      }
    }
    if (store.hero_image_url || store.branding?.hero_image_url) {
      const normHero = normalizeStorageUrl(store.hero_image_url || store.branding?.hero_image_url, store.id);
      store.hero_image_url = normHero;
      if (store.branding && typeof store.branding === 'object') {
        store.branding.hero_image_url = normHero;
      }
    }
    if (store.background_image_url || store.branding?.background_image_url) {
      const normBg = normalizeStorageUrl(store.background_image_url || store.branding?.background_image_url, store.id);
      store.background_image_url = normBg;
      if (store.branding && typeof store.branding === 'object') {
        store.branding.background_image_url = normBg;
      }
    }
    if (store.branding && Array.isArray(store.branding.hotel_rooms)) {
      store.branding.hotel_rooms = normalizeHotelRoomsMedia(store.branding.hotel_rooms, store.id);
    }
    if (Array.isArray(store.hotel_rooms)) {
      store.hotel_rooms = normalizeHotelRoomsMedia(store.hotel_rooms, store.id);
    }
    if (store.branding && Array.isArray(store.branding.hero_banners)) {
      store.branding.hero_banners = normalizeHeroBannersMedia(store.branding.hero_banners, store.id);
      store.hero_banners = store.branding.hero_banners;
    } else if (Array.isArray(store.hero_banners)) {
      store.hero_banners = normalizeHeroBannersMedia(store.hero_banners, store.id);
      if (store.branding && typeof store.branding === 'object') {
        store.branding.hero_banners = store.hero_banners;
      }
    }
    if (store.branding?.netflix_config && typeof store.branding.netflix_config === 'object' && Array.isArray(store.branding.netflix_config.hero_banners)) {
      store.branding.netflix_config.hero_banners = normalizeHeroBannersMedia(store.branding.netflix_config.hero_banners, store.id);
    }
    if (store.netflix_config && typeof store.netflix_config === 'object' && Array.isArray(store.netflix_config.hero_banners)) {
      store.netflix_config.hero_banners = normalizeHeroBannersMedia(store.netflix_config.hero_banners, store.id);
    }
    if (store.page_layout_settings && typeof store.page_layout_settings === 'object') {
      if (Array.isArray(store.page_layout_settings.hero_banners)) {
        store.page_layout_settings.hero_banners = normalizeHeroBannersMedia(store.page_layout_settings.hero_banners, store.id);
      }
      if (store.page_layout_settings.netflix_config && typeof store.page_layout_settings.netflix_config === 'object' && Array.isArray(store.page_layout_settings.netflix_config.hero_banners)) {
        store.page_layout_settings.netflix_config.hero_banners = normalizeHeroBannersMedia(store.page_layout_settings.netflix_config.hero_banners, store.id);
      }
    }

    // Merge phones and emails cleanly
    const mergedPhones = Array.from(new Set([
      ...(Array.isArray(store.phones) ? store.phones : []),
      ...(Array.isArray(store.branding?.phones) ? store.branding.phones : []),
      store.phone,
      store.branding?.phone
    ].map((p: any) => String(p || '').trim()).filter(Boolean)));
    store.phones = mergedPhones;
    if (store.branding && typeof store.branding === 'object') {
      store.branding.phones = mergedPhones;
    }

    const mergedEmails = Array.from(new Set([
      ...(Array.isArray(store.emails) ? store.emails : []),
      ...(Array.isArray(store.branding?.emails) ? store.branding.emails : []),
      store.email,
      store.branding?.email
    ].map((e: any) => String(e || '').trim()).filter(Boolean)));
    store.emails = mergedEmails;
    if (store.branding && typeof store.branding === 'object') {
      store.branding.emails = mergedEmails;
    }

    // Sanitize social_login_settings (expose enabled flags & client IDs, never secrets)
    // Facebook is only surfaced when real platform or store App ID + App Secret are configured
    const rawSocialLogin = store.branding?.social_login_settings || store.social_login_settings || {};
    const platformSocial = await getPlatformSocialOAuthConfig();
    const resolvedGoogleId = (rawSocialLogin.google_client_id || platformSocial.google_client_id || '').trim();
    const resolvedGoogleSecret = (rawSocialLogin.google_client_secret || platformSocial.google_client_secret || '').trim();
    const googleConfigured = Boolean(resolvedGoogleId && resolvedGoogleSecret);

    const resolvedFbId = (rawSocialLogin.facebook_app_id || platformSocial.facebook_app_id || '').trim();
    const resolvedFbSecret = (rawSocialLogin.facebook_app_secret || platformSocial.facebook_app_secret || '').trim();
    const facebookConfigured = Boolean(resolvedFbId && resolvedFbSecret);

    const sanitizedSocialLogin = {
      google_enabled: googleConfigured && rawSocialLogin.google_enabled !== false && platformSocial.google_enabled !== false,
      google_configured: googleConfigured,
      facebook_enabled: facebookConfigured && rawSocialLogin.facebook_enabled !== false && platformSocial.facebook_enabled !== false,
      facebook_configured: facebookConfigured,
      google_client_id: resolvedGoogleId,
      facebook_app_id: facebookConfigured ? resolvedFbId : ''
    };
    store.social_login_settings = sanitizedSocialLogin;
    if (store.branding && typeof store.branding === 'object') {
      store.branding.social_login_settings = sanitizedSocialLogin;
    }

    publicApiCache.set(cacheKey, store, 300);
    res.header('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.json(store);
  } catch (error: any) {
    console.error("Error in /store/:slug:", error);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});


router.get("/digital-menu/:storeIdentifier/info", async (req, res) => {
  const { storeIdentifier } = req.params;
  try {
    const cacheKey = `dm_info_${String(storeIdentifier).toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', PUBLIC_CACHE_CONTROL);
      return res.json(cached);
    }

    const store = await findStoreByIdentifier(storeIdentifier);
    if (!store) return res.status(404).json({ error: "Store not found" });

    let branding = store.branding;
    if (typeof branding === 'string') {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }

    const { normalizeStorageUrl } = await import("../utils/imageStorage");
    const displayStoreName = branding?.store_name || store.name || store.slug;
    const normLogo = (store.logo_url || branding?.logo_url)
      ? normalizeStorageUrl(store.logo_url || branding?.logo_url, store.id, displayStoreName)
      : '';
    if (branding && typeof branding === 'object' && normLogo) {
      branding.logo_url = normLogo;
    }

    const payload = {
      id: store.id,
      name: store.name,
      slug: store.slug,
      logo_url: normLogo || store.logo_url,
      primary_color: store.primary_color,
      default_currency: store.default_currency || 'TRY',
      whatsapp_number: store.whatsapp_number,
      phone: store.phone,
      address: store.address,
      working_hours: store.working_hours || branding?.working_hours || null,
      page_layout_settings: store.page_layout_settings || branding?.page_layout_settings || {},
      branding: branding || {},
      digital_menu_settings: branding?.digital_menu_settings || {},
      theme: branding?.digital_menu_settings?.theme || branding?.theme || 'modern_light',
      store_type: store.store_type,
      hotel_module_enabled: Boolean(store.hotel_module_enabled || branding?.hotel_module_enabled)
    };
    publicApiCache.set(cacheKey, payload, 300);
    res.setHeader('Cache-Control', PUBLIC_CACHE_CONTROL);
    res.json(payload);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Public: Get Digital Menu Store Products
router.get("/digital-menu/:storeIdentifier/products", async (req, res) => {
  const { storeIdentifier } = req.params;
  try {
    const cacheKey = `dm_products_${String(storeIdentifier).toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', PUBLIC_CACHE_CONTROL);
      return res.json(cached);
    }

    const store = await findStoreByIdentifier(storeIdentifier);
    if (!store) return res.status(404).json({ error: "Store not found" });

    const productsRes = await pool.query(`
      SELECT p.id, p.store_id, p.barcode, p.name, p.price, p.currency, p.cost_price, 
             p.tax_rate, p.description, p.stock_quantity, p.unit, p.category, 
             p.sub_category, p.image_url, p.images, p.labels, p.is_bestseller, p.product_type, p.is_web_sale, p.is_digital_menu,
             p.has_variants, p.variants, p.category_2, p.sub_category_2, p.is_sellable,
             p.author, p.brand, p.sector_data,
             p.allergens, p.calories, p.prep_time_min, p.portion_size,
             (
               SELECT COALESCE(json_agg(json_build_object(
                 'id', pr.id,
                 'ingredient_id', pr.ingredient_id,
                 'ingredient_name', ing.name,
                 'amount', pr.amount,
                 'ingredient_unit', COALESCE(pr.unit, ing.unit)
               )), '[]'::json)
               FROM product_recipes pr
               JOIN products ing ON pr.ingredient_id = ing.id
               WHERE pr.product_id = p.id
             ) AS recipe_items
      FROM products p
      LEFT JOIN stores s ON p.store_id = s.id
      WHERE (p.store_id = $1 OR s.parent_id = $1)
        AND (p.is_sellable IS TRUE OR p.is_sellable IS NULL)
        AND (p.is_digital_menu IS TRUE OR p.is_digital_menu IS NULL)
        AND LOWER(COALESCE(p.product_type, 'product')) <> 'raw_material'
      ORDER BY COALESCE(p.is_bestseller, false) DESC, p.category ASC, p.name ASC
    `, [store.id]);

    const { normalizeProductMedia } = await import("../utils/imageStorage");
    const normalizedProducts = productsRes.rows.map((p: any) => normalizeProductMedia(p, store.id));

    publicApiCache.set(cacheKey, normalizedProducts, 300);
    res.setHeader('Cache-Control', PUBLIC_CACHE_CONTROL);
    res.json(normalizedProducts);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Public: Get Digital Menu Store Tables
router.get("/digital-menu/:storeIdentifier/tables", async (req, res) => {
  const { storeIdentifier } = req.params;
  try {
    const store = await findStoreByIdentifier(storeIdentifier);
    if (!store) return res.status(404).json({ error: "Store not found" });

    const tablesRes = await pool.query(`
      SELECT id, table_number, status 
      FROM restaurant_tables 
      WHERE store_id = $1 
      ORDER BY id ASC
    `, [store.id]);

    res.json(tablesRes.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Public: Get Store Products by Slug
router.get("/store/:slug/products", async (req, res) => {
  try {
  const { slug } = req.params;
  const cacheKey = `products_${slug.toLowerCase()}`;
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    res.header('Cache-Control', PUBLIC_CACHE_CONTROL);
    return res.json(cached);
  }

  const storeRes = await pool.query("SELECT id, name, slug, default_currency, currency_rates, store_type FROM stores WHERE LOWER(slug) = LOWER($1) ORDER BY CASE WHEN slug = $1 THEN 0 ELSE 1 END, id ASC", [slug]);
  let store = storeRes.rows[0];

  if (!store && (slug === 'demo-store' || slug === 'demo')) {
    store = { id: -1, default_currency: 'TRY', currency_rates: { "USD": 45.0, "EUR": 48.5, "GBP": 56.2 }, store_type: 'product' };
  }

  if (!store) return res.status(404).json({ error: "Store not found" });

  if (store.id === -1) {
    // Return demo products
    return res.json([
      { id: 1, name: "Örnek Ürün 1", price: 100, currency: "TRY", barcode: "123", description: "Açıklama 1" },
      { id: 2, name: "Örnek Ürün 2", price: 200, currency: "TRY", barcode: "456", description: "Açıklama 2" },
      { id: 3, name: "Örnek Ürün 3", price: 300, currency: "TRY", barcode: "789", description: "Açıklama 3" }
    ]);
  }

  const productsRes = await pool.query(`
    SELECT p.id, p.store_id, p.barcode, p.sku, p.product_code, p.name, p.description,
           p.price, p.currency, p.price_2, p.price_2_currency, p.tax_rate,
           p.stock_quantity, COALESCE(p.reserved_stock, 0) AS reserved_stock, p.min_stock_level,
           p.unit, p.volume_ml, p.category, p.sub_category, p.category_2, p.sub_category_2,
           p.brand, p.author, p.labels, p.image_url, p.images,
           p.has_variants, p.variants, p.sector_data, p.product_type,
           p.is_web_sale, p.is_sellable, p.is_bestseller,
           p.allergens, p.calories, p.prep_time_min, p.portion_size,
           p.created_at, p.updated_at,
           s.name as branch_name, s.slug as branch_slug 
    FROM products p 
    JOIN stores s ON p.store_id = s.id
    WHERE (p.store_id = $1 OR s.parent_id = $1) 
    AND (p.is_web_sale = true OR p.is_web_sale IS NULL) 
    ORDER BY COALESCE(p.updated_at, p.created_at) DESC, p.id DESC
  `, [store.id]);

  let vehiclesRes: any = { rows: [] };
  try {
    vehiclesRes = await pool.query(`
      SELECT v.*, s.name as branch_name, s.slug as branch_slug 
      FROM vehicles v 
      JOIN stores s ON v.store_id = s.id
      WHERE (v.store_id = $1 OR s.parent_id = $1) 
      AND (v.status IN ('active', 'for_sale') OR v.status IS NULL)
      AND (v.is_on_website = true OR v.is_on_website IS NULL)
    `, [store.id]);
  } catch (ve) {
    vehiclesRes = { rows: [] };
  }

  let realEstateRes: any = { rows: [] };
  try {
    realEstateRes = await pool.query(`
      SELECT r.*, s.name as branch_name, s.slug as branch_slug,
             c.name as consultant_name, c.phone as consultant_phone
      FROM real_estate_properties r 
      JOIN stores s ON r.store_id = s.id
      LEFT JOIN consultants c ON r.responsible_consultant_id = c.id
      WHERE (r.store_id = $1 OR s.parent_id = $1) 
      AND (r.status IN ('active', 'available', 'rented', 'optioned', 'sold', 'published', 'for_sale', 'for_rent') OR r.status IS NULL)
    `, [store.id]);
  } catch (e: any) {
    try {
      realEstateRes = await pool.query(`
        SELECT r.*, s.name as branch_name, s.slug as branch_slug 
        FROM real_estate r 
        JOIN stores s ON r.store_id = s.id
        WHERE (r.store_id = $1 OR s.parent_id = $1) 
        AND (r.status IN ('active', 'available', 'rented', 'optioned', 'sold', 'published', 'for_sale', 'for_rent') OR r.status IS NULL)
      `, [store.id]);
    } catch (inner) {
      realEstateRes = { rows: [] };
    }
  }

  let allListings: any[] = [ ...productsRes.rows.map((p: any) => ({ ...p, type: 'product' })) ];

  vehiclesRes.rows.forEach((v: any) => {
    let vehicleImages: string[] = [];
    if (v.images) {
      if (Array.isArray(v.images)) {
        vehicleImages = v.images;
      } else if (typeof v.images === "string") {
        try {
          vehicleImages = JSON.parse(v.images);
        } catch (e) {
          vehicleImages = [];
        }
      }
    }
    const transMap: Record<string, string> = {
      'manual': 'Manuel',
      'automatic': 'Otomatik',
      'semi_automatic': 'Yarı Otomatik',
      'dual_clutch': 'Çift Kavrama (DCT/DSG)'
    };
    const fuelMap: Record<string, string> = {
      'gasoline': 'Benzin',
      'diesel': 'Dizel',
      'gasoline_hybrid': 'Benzin / Hibrit',
      'diesel_hybrid': 'Dizel / Hibrit',
      'electric': 'Elektrik',
      'lpg': 'LPG'
    };

    const trans = transMap[v.transmission] || v.transmission || '';
    const fuel = fuelMap[v.fuel_type] || v.fuel_type || '';
    const coverImage = (vehicleImages && vehicleImages.length > 0) ? vehicleImages[0] : null;

    const generatedTitle = `${v.year || ''} Model ${trans} ${fuel} ${v.brand || ''} ${v.model || ''}`.replace(/\s+/g, ' ').trim();

    const showcaseVehicleCat = ['hafif_ticari', 'suv', 'pickup', 'otomobil'].includes(v.category) ? v.category : (v.category || 'otomobil');

    allListings.push({
      id: `v_${v.id}`,
      db_id: v.id,
      store_id: v.store_id,
      type: 'vehicle',
      name: generatedTitle,
      description: v.market_story || v.description || `Şasi: ${v.chassis_number || ""}, Tip: ${v.type || ""}, KM: ${v.current_mileage || 0}`,
      price: v.selling_price || 0,
      currency: v.currency || 'TRY',
      stock_quantity: 1,
      category: showcaseVehicleCat,
      sub_sector: showcaseVehicleCat,
      vehicle_category: showcaseVehicleCat,
      brand: v.brand,
      model: v.model,
      year: v.year,
      transmission: v.transmission,
      fuel: v.fuel_type,
      fuel_type: v.fuel_type,
      branch_name: v.branch_name,
      branch_slug: v.branch_slug,
      image_url: coverImage,
      images: vehicleImages,
      market_story: v.market_story,
      technical_description: v.technical_description,
      sector_data: { 
        category: showcaseVehicleCat,
        vehicle_category: showcaseVehicleCat,
        sub_sector: showcaseVehicleCat,
        brand: v.brand,
        model: v.model,
        year: v.year,
        transmission: v.transmission,
        fuel: v.fuel_type || (v as any).fuel,
        fuel_type: v.fuel_type || (v as any).fuel,
        color: v.color,
        body_type: v.body_type,
        current_mileage: v.current_mileage,
        plate: v.plate,
        package_name: v.package_name,
        paint_report: v.paint_report,
        tramer_amount: v.tramer_amount,
        tramer_currency: v.tramer_currency,
        chassis_number: v.chassis_number,
        engine_number: v.engine_number,
        virtual_tour_url: v.virtual_tour_url,
        ai_tour_enabled: v.ai_tour_enabled,
        seller_type: v.seller_type,
        is_verified: v.is_verified,
        verification_status: v.verification_status,
        is_trade_in_available: v.is_trade_in_available,
        technical_description: v.technical_description,
        market_story: v.market_story,
        images: vehicleImages
      }
    });
  });

  realEstateRes.rows.forEach((r: any) => {
    let reImages: string[] = [];
    if (r.images) {
      if (Array.isArray(r.images)) {
        reImages = r.images;
      } else if (typeof r.images === "string") {
        try {
          reImages = JSON.parse(r.images);
        } catch (e) {
          if (r.images.startsWith("http") || r.images.startsWith("/")) {
            reImages = [r.images];
          } else {
            reImages = [];
          }
        }
      }
    }
    const coverImage = reImages.length > 0 ? reImages[0] : null;

    allListings.push({
      id: `re_${r.id}`,
      db_id: r.id,
      store_id: r.store_id,
      type: 'real_estate',
      name: r.title,
      description: r.description,
      price: r.price,
      currency: r.currency || 'TRY',
      stock_quantity: 1,
      category: r.type || 'residence',
      subtype: r.subtype || '',
      brand: r.location,
      branch_name: r.branch_name,
      branch_slug: r.branch_slug,
      consultant_name: r.consultant_name,
      consultant_phone: r.consultant_phone,
      image_url: coverImage,
      images: reImages,
      location: r.location,
      reference_no: r.reference_no,
      status: r.status,
      sector_data: {
        ...slimSectorDataForList(typeof r.sector_data === 'string' ? (() => { try { return JSON.parse(r.sector_data); } catch(e) { return {}; } })() : (r.sector_data || {})),
        square_meters: r.square_meters,
        rooms: r.room_count,
        room_count: r.room_count,
        virtual_tour_url: r.virtual_tour_url,
        ai_tour_enabled: r.ai_tour_enabled,
        sqm_gross: r.sqm_gross,
        block_plot: r.block_plot,
        facade: r.facade,
        building_age: r.building_age,
        floor: r.floor,
        total_floors: r.total_floors,
        heating: r.heating,
        furnished: r.furnished,
        in_gated_community: r.in_gated_community,
        dues: r.dues,
        dues_currency: r.dues_currency,
        country: r.country,
        kktc_region: r.kktc_region,
        kktc_sub_region: r.kktc_sub_region,
        district: r.kktc_sub_region || r.district,
        trafo_bedeli: r.trafo_bedeli,
        kdv_status: r.kdv_status,
        cati_terasi: r.cati_terasi,
        subtype: r.subtype,
        listing_intent: r.listing_intent,
        deposit: r.deposit,
        billing_period: r.billing_period,
        kktc_title_type: r.kktc_title_type,
        is_trade_in_available: r.is_trade_in_available,
        location: r.location,
        reference_no: r.reference_no
      }
    });
  });

  // Convert prices to store's default currency
  const defaultCurrency = store.default_currency || 'TRY';
  const rates = typeof store.currency_rates === 'string' ? JSON.parse(store.currency_rates) : (store.currency_rates || { "USD": 1, "EUR": 1, "GBP": 1 });
  
  const convertedProducts = allListings.map(p => {
    let convertedPrice = p.price;
    const fromCurrency = p.currency || 'TRY';
    
    if (fromCurrency !== defaultCurrency) {
      if (defaultCurrency === 'TRY') {
        const rate = rates[fromCurrency] || 1;
        convertedPrice = p.price * rate;
      } else if (fromCurrency === 'TRY') {
        const rate = rates[defaultCurrency] || 1;
        convertedPrice = p.price / rate;
      } else {
        const fromRate = rates[fromCurrency] || 1;
        const toRate = rates[defaultCurrency] || 1;
        convertedPrice = (p.price * fromRate) / toRate;
      }
    }
    
    return {
      ...p,
      price: convertedPrice,
      original_price: p.price,
      original_currency: p.currency,
      currency: defaultCurrency
    };
  });

  const groupedProductsMap = new Map();
  convertedProducts.forEach(p => {
    const key = p.barcode ? `barcode_${p.barcode}` : `id_${p.id}`;
    if (groupedProductsMap.has(key)) {
      const existing = groupedProductsMap.get(key);
      if (!existing.available_branches) {
        existing.available_branches = [{
          id: existing.id,
          store_id: existing.store_id,
          branch_name: existing.branch_name || store.name,
          branch_slug: existing.branch_slug || store.slug,
          stock_quantity: Number(existing.stock_quantity) || 0
        }];
      }
      existing.available_branches.push({
        id: p.id,
        store_id: p.store_id,
        branch_name: p.branch_name || store.name,
        branch_slug: p.branch_slug || store.slug,
        stock_quantity: Number(p.stock_quantity) || 0
      });
      existing.stock_quantity = (Number(existing.stock_quantity) || 0) + (Number(p.stock_quantity) || 0);
    } else {
      groupedProductsMap.set(key, { ...p });
    }
  });

  const { normalizeProductMedia } = await import("../utils/imageStorage");
  const finalProducts = Array.from(groupedProductsMap.values()).map((p: any) => normalizeProductMedia(p, store.id));
  publicApiCache.set(cacheKey, finalProducts, 300);
  res.header('Cache-Control', PUBLIC_CACHE_CONTROL);
  res.json(finalProducts);
  } catch (err: any) {
    console.error("Public store products error:", err?.message || err);
    res.status(500).json({ error: err?.message || "Failed to load store products" });
  }
});

// Public: Facebook & Google Product Catalog XML Feed
router.get(["/store/:slug/catalog", "/store/:slug/catalog.xml"], async (req, res) => {
  const { slug } = req.params;
  try {
    const storeRes = await pool.query("SELECT id, name, slug, description, default_currency, currency_rates, meta_settings, google_merchant_settings, custom_domain FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).send("Store not found");
    const store = storeRes.rows[0];
    
    // Check if meta catalog or google merchant is enabled
    const metaSettings = typeof store.meta_settings === 'string' ? JSON.parse(store.meta_settings) : (store.meta_settings || {});
    const merchantSettings = typeof store.google_merchant_settings === 'string' ? JSON.parse(store.google_merchant_settings) : (store.google_merchant_settings || {});
    
    if (metaSettings.enabled === false && merchantSettings.enabled === false) {
      return res.status(403).send("Catalog integration is not enabled for this store.");
    }

    const productsRes = await pool.query(`
      SELECT p.*, s.name as branch_name, s.slug as branch_slug 
      FROM products p 
      JOIN stores s ON p.store_id = s.id
      WHERE (p.store_id = $1 OR s.parent_id = $1) 
      AND (p.is_web_sale = true OR p.is_web_sale IS NULL) 
      ORDER BY p.name ASC
    `, [store.id]);

    const vehiclesRes = await pool.query(`
      SELECT v.*, s.name as branch_name, s.slug as branch_slug 
      FROM vehicles v 
      JOIN stores s ON v.store_id = s.id
      WHERE (v.store_id = $1 OR s.parent_id = $1) 
      AND v.status IN ('active', 'for_sale')
    `, [store.id]);

    let realEstateRes: any = { rows: [] };
    try {
      realEstateRes = await pool.query(`
        SELECT r.*, s.name as branch_name, s.slug as branch_slug,
               c.name as consultant_name, c.phone as consultant_phone
        FROM real_estate_properties r 
        JOIN stores s ON r.store_id = s.id
        LEFT JOIN consultants c ON r.responsible_consultant_id = c.id
        WHERE (r.store_id = $1 OR s.parent_id = $1) 
        AND r.status IN ('active', 'available', 'rented', 'optioned', 'sold')
      `, [store.id]);
    } catch (e: any) {
      try {
        realEstateRes = await pool.query(`
          SELECT r.*, s.name as branch_name, s.slug as branch_slug 
          FROM real_estate r 
          JOIN stores s ON r.store_id = s.id
          WHERE (r.store_id = $1 OR s.parent_id = $1) 
          AND r.status IN ('active', 'available', 'rented', 'optioned', 'sold')
        `, [store.id]);
      } catch (inner) { }
    }

    let mergedItems: any[] = [];

    productsRes.rows.forEach(p => {
      let variantsList: any[] = [];
      if (p.variants) {
        if (typeof p.variants === 'string') {
          try { variantsList = JSON.parse(p.variants); } catch (e) { variantsList = []; }
        } else if (Array.isArray(p.variants)) {
          variantsList = p.variants;
        }
      }

      if (variantsList.length > 0) {
        const parentId = p.barcode || p.id;
        variantsList.forEach((v: any, idx: number) => {
          let vColor = v.color_name || (v.attributes ? (v.attributes['Renk'] || v.attributes['Color']) : undefined);
          let vSize = v.size || (v.attributes ? (v.attributes['Beden'] || v.attributes['Size'] || v.attributes['Hafıza'] || v.attributes['Kapasite'] || v.attributes['Porsiyon']) : undefined);

          mergedItems.push({
            id: v.barcode || v.sku || `${parentId}_v${idx + 1}`,
            item_group_id: String(parentId),
            name: `${p.name} - ${v.name || 'Varyant'}`,
            description: p.description || p.name,
            price: (v.price !== undefined && Number(v.price) > 0) ? Number(v.price) : (Number(p.price) || 0),
            currency: p.currency || 'TRY',
            stock_quantity: (v.stock_quantity !== undefined && v.stock_quantity !== null) ? Number(v.stock_quantity) : (p.stock_quantity || 0),
            image_url: v.image_url || p.image_url || '',
            brand: p.brand || store.name,
            category: p.category || 'Products',
            color: vColor,
            size: vSize
          });
        });
      } else {
        mergedItems.push({
          id: p.barcode || p.id,
          name: p.name,
          description: p.description || p.name,
          price: Number(p.price) || 0,
          currency: p.currency || 'TRY',
          stock_quantity: p.stock_quantity || 0,
          image_url: p.image_url || '',
          brand: p.brand || store.name,
          category: p.category || 'Products'
        });
      }
    });

    vehiclesRes.rows.forEach(v => {
      const transMap: Record<string, string> = {
        'manual': 'Manuel',
        'automatic': 'Otomatik',
        'semi_automatic': 'Yarı Otomatik',
        'dual_clutch': 'Çift Kavrama (DCT/DSG)'
      };
      const fuelMap: Record<string, string> = {
        'gasoline': 'Benzin',
        'diesel': 'Dizel',
        'gasoline_hybrid': 'Benzin / Hibrit',
        'diesel_hybrid': 'Dizel / Hibrit',
        'electric': 'Elektrik',
        'lpg': 'LPG'
      };

      const trans = transMap[v.transmission] || v.transmission || '';
      const fuel = fuelMap[v.fuel_type] || v.fuel_type || '';
      const generatedTitle = `${v.year || ''} Model ${trans} ${fuel} ${v.brand || ''} ${v.model || ''}`.replace(/\s+/g, ' ').trim();

      mergedItems.push({
        id: `v_${v.id}`,
        name: generatedTitle,
        description: `Model: ${v.model}, Year: ${v.year}, Mileage: ${v.current_mileage} km. Chassis: ${v.chassis_number}`,
        price: Number(v.selling_price) || 0,
        currency: v.currency || 'TRY',
        stock_quantity: 1,
        image_url: v.image_url || store.logo_url || '',
        brand: v.brand,
        category: 'Vehicle'
      });
    });

    realEstateRes.rows.forEach(r => {
      const img = r.images && r.images.length > 0 ? r.images[0] : (store.logo_url || '');
      mergedItems.push({
        id: `re_${r.id}`,
        name: r.title,
        description: r.description || r.title,
        price: Number(r.price) || 0,
        currency: r.currency || 'TRY',
        stock_quantity: 1,
        image_url: img,
        brand: r.location || store.name,
        category: r.type || 'Real Estate',
        status: r.status
      });
    });

    const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const host = store.custom_domain || req.get('host');
    const baseUrl = `${protocol}://${host}`;
    
    // Prefer Merchant Settings currency if available, else Meta, else Store Default
    const merchantCurrency = merchantSettings.catalog_currency;
    const metaCurrency = metaSettings.catalog_currency;
    const catalogCurrency = merchantCurrency || metaCurrency || store.default_currency || 'TRY';
    
    const rates = typeof store.currency_rates === 'string' ? JSON.parse(store.currency_rates) : (store.currency_rates || { "USD": 1, "EUR": 1, "GBP": 1 });

    const escapeXml = (unsafe: string) => {
      return unsafe.replace(/[<>&'"]/g, (c) => {
        switch (c) {
          case '<': return '&lt;';
          case '>': return '&gt;';
          case '&': return '&amp;';
          case '\'': return '&apos;';
          case '"': return '&quot;';
          default: return c;
        }
      });
    };

    let xml = `<?xml version="1.0"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(store.name)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(store.description || store.name + " Ürün Kataloğu")}</description>\n`;

    mergedItems.forEach(p => {
      // Currency conversion
      let convertedPrice = p.price;
      const fromCurrency = p.currency || 'TRY';
      if (fromCurrency !== catalogCurrency) {
        if (catalogCurrency === 'TRY') {
          const rate = rates[fromCurrency] || 1;
          convertedPrice = p.price * rate;
        } else if (fromCurrency === 'TRY') {
          const rate = rates[catalogCurrency] || 1;
          convertedPrice = p.price / rate;
        } else {
          const fromRate = rates[fromCurrency] || 1;
          const toRate = rates[catalogCurrency] || 1;
          convertedPrice = (p.price * fromRate) / toRate;
        }
      }

      const availability = (p.stock_quantity > 0) ? 'in stock' : 'out of stock';
      const productUrl = store.custom_domain ? `${baseUrl}/p/${p.id}` : `${baseUrl}/s/${store.slug}/p/${p.id}`;
      const imageUrl = p.image_url || '';
      const brand = p.brand || store.name;
      const description = escapeXml(p.description || p.name);
      
      const category = p.category ? escapeXml(p.category) : 'Product';

      xml += `    <item>
      <g:id>${escapeXml(String(p.id))}</g:id>
      ${p.item_group_id ? `<g:item_group_id>${escapeXml(p.item_group_id)}</g:item_group_id>` : ''}
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${description}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${convertedPrice.toFixed(2)} ${catalogCurrency}</g:price>
      <g:google_product_category>${category}</g:google_product_category>
      ${p.color ? `<g:color>${escapeXml(p.color)}</g:color>` : ''}
      ${p.size ? `<g:size>${escapeXml(p.size)}</g:size>` : ''}
    </item>\n`;
    });

    xml += `  </channel>
</rss>`;

    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Store About Us HTML for Google Merchant Center
router.get("/store/:slug/about-us", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const storeRes = await pool.query("SELECT name, about_text, branding FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).send("Store not found");
    
    const store = storeRes.rows[0];
    let br: any = store.branding || {};
    if (typeof br === "string") {
      try { br = JSON.parse(br); } catch { br = {}; }
    }
    const rawAbout = reqLang === "en"
      ? (br?.about_text_en || store.about_text || `${store.name} - About Us`)
      : (store.about_text || `${store.name} Hakkında Bilgi.`);
    const safeAbout = String(rawAbout).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const pageTitle = reqLang === "en" ? `${store.name} - About Us` : `${store.name} - Hakkımızda`;
    
    const html = `
<!DOCTYPE html>
<html lang="${reqLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageTitle}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 2rem; }
    h1 { border-bottom: 2px solid #eaeaea; padding-bottom: 0.5rem; }
    .content { white-space: pre-wrap; margin-top: 2rem; }
  </style>
</head>
<body>
  <h1>${pageTitle}</h1>
  <div class="content">${safeAbout}</div>
</body>
</html>
    `;
    
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});


// Helper to load store with official legal fields for public standalone legal pages
async function loadPublicStoreForLegalPage(slug: string) {
  const storeRes = await pool.query(
    `SELECT id, name, slug, address, phone, email, emails, phones, whatsapp_number, custom_domain, branding, legal_pages, einvoice_settings
     FROM stores WHERE LOWER(slug) = LOWER($1) LIMIT 1`,
    [slug]
  );
  if (storeRes.rows.length === 0) return null;
  const s = storeRes.rows[0];
  const parseObj = (val: any) => {
    if (!val) return {};
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch { return {}; }
    }
    return typeof val === 'object' ? val : {};
  };
  s.branding = parseObj(s.branding);
  s.legal_pages = { ...parseObj(s.legal_pages), ...parseObj(s.branding?.legal_pages) };
  s.einvoice_settings = { ...parseObj(s.einvoice_settings), ...parseObj(s.branding?.einvoice_settings) };
  return s;
}

function renderStandaloneLegalHtml(store: any, docTitle: string, content: string, lang = "tr") {
  const isTr = lang !== "en";
  const profile = resolveStoreLegalProfile(store, isTr ? "tr" : "en");
  const safeContent = String(content || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="${isTr ? "tr" : "en"}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${profile.brandName} - ${docTitle}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.65; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px 16px; }
    .card { max-width: 860px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04); }
    h1 { font-size: 22px; margin: 0 0 8px 0; color: #0f172a; }
    .sub { font-size: 13px; color: #475569; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 2px solid #e2e8f0; }
    .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; font-size: 12px; margin-bottom: 24px; }
    .meta strong { color: #334155; display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
    .content { white-space: pre-wrap; font-size: 13.5px; color: #1e293b; }
    .badges { margin-top: 28px; padding-top: 18px; border-top: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px; color: #64748b; font-weight: 600; }
    .badge-row { display: flex; align-items: center; gap: 8px; }
    .pill { display: inline-flex; align-items: center; padding: 5px 12px; border-radius: 8px; font-weight: 800; font-size: 12px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; }
    .pill-iyzico { background: #1E64FF; color: #fff; border-color: #1E64FF; }
    .pill-visa { color: #1A1F71; }
    .pill-mc { color: #EB001B; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${profile.brandName} — ${docTitle}</h1>
    <div class="sub">${isTr ? "Resmi Satıcı Ünvanı" : "Official Seller Title"}: <strong>${profile.legalName}</strong></div>
    <div class="meta">
      <div><strong>${isTr ? "Satıcı Resmi Ünvanı" : "Official Seller Title"}</strong>${profile.legalName}</div>
      ${profile.taxOffice || profile.taxNumber ? `<div><strong>${isTr ? "Vergi Dairesi / VKN" : "Tax Office / Tax ID"}</strong>${[profile.taxOffice, profile.taxNumber].filter(Boolean).join(" - ")}</div>` : ""}
      ${profile.mersisNo ? `<div><strong>${isTr ? "MERSİS No" : "MERSIS No"}</strong>${profile.mersisNo}</div>` : ""}
      <div><strong>${isTr ? "Tebligat & İade Adresi" : "Registered & Return Address"}</strong>${profile.address}</div>
      <div><strong>${isTr ? "Telefon & E-Posta" : "Phone & E-Mail"}</strong>${profile.phone} / ${profile.email}</div>
    </div>
    <div class="content">${safeContent}</div>
    <div class="badges">
      <span>${isTr ? "256-Bit SSL & 3D Secure Güvenli Ödeme Altyapısı" : "256-Bit SSL & 3D Secure Payment Infrastructure"}</span>
      <div class="badge-row">
        <span class="pill pill-iyzico">${isTr ? "iyzico ile Öde" : "Pay with iyzico"}</span>
        <span class="pill pill-visa">VISA</span>
        <span class="pill pill-mc">MasterCard</span>
        <span class="pill">TROY</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

// Public: Store Return & Delivery Policy HTML for iyzico & Google Merchant Center
router.get("/store/:slug/return-policy", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const store = await loadPublicStoreForLegalPage(slug);
    if (!store) return res.status(404).send("Store not found");
    const doc = resolveLegalDocumentContent("delivery_return", store, reqLang);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(renderStandaloneLegalHtml(store, doc.title, doc.content, reqLang));
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Store Shipping & Delivery Policy HTML for iyzico & Google Merchant Center
router.get("/store/:slug/shipping-policy", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const store = await loadPublicStoreForLegalPage(slug);
    if (!store) return res.status(404).send("Store not found");
    const doc = resolveLegalDocumentContent("delivery_return", store, reqLang);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(renderStandaloneLegalHtml(store, doc.title, doc.content, reqLang));
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Store Delivery & Return Policy HTML (/delivery-return)
router.get("/store/:slug/delivery-return", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const store = await loadPublicStoreForLegalPage(slug);
    if (!store) return res.status(404).send("Store not found");
    const doc = resolveLegalDocumentContent("delivery_return", store, reqLang);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(renderStandaloneLegalHtml(store, doc.title, doc.content, reqLang));
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Store Distance Sales Agreement HTML (/distance-sales-agreement)
router.get("/store/:slug/distance-sales-agreement", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const store = await loadPublicStoreForLegalPage(slug);
    if (!store) return res.status(404).send("Store not found");
    const doc = resolveLegalDocumentContent("sales", store, reqLang);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(renderStandaloneLegalHtml(store, doc.title, doc.content, reqLang));
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Store Privacy Policy & KVKK HTML for iyzico, Meta & Google Merchant Center
router.get("/store/:slug/privacy", async (req, res) => {
  const { slug } = req.params;
  const reqLang = String(req.query.lang || "").toLowerCase() === "en" ? "en" : "tr";
  try {
    const store = await loadPublicStoreForLegalPage(slug);
    if (!store) return res.status(404).send("Store not found");
    const doc = resolveLegalDocumentContent("privacy", store, reqLang);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.send(renderStandaloneLegalHtml(store, doc.title, doc.content, reqLang));
  } catch (e: any) {
    res.status(500).send(e.message);
  }
});

// Public: Website Content (FAQ, Blog, Legal)
router.get("/store/:slug/content", async (req, res) => {
  const { slug } = req.params;
  try {
    const storeRes = await pool.query(
      "SELECT id, slug, faq, legal_pages, social_links, about_text, hero_title, hero_subtitle, hero_image_url FROM stores WHERE LOWER(slug) = LOWER($1)",
      [slug]
    );
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    const store = storeRes.rows[0];

    // Fetch blog posts from separate table
    const blogRes = await pool.query(
      "SELECT * FROM blog_posts WHERE store_id = $1 AND status = 'published' ORDER BY created_at DESC",
      [store.id]
    );
    store.blog_posts = blogRes.rows;

    res.json(store);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public: Get Products by Category/Label
router.get("/store/:slug/collections/:type", async (req, res) => {
  const { slug, type } = req.params; // type: 'new', 'bestseller', 'discounted' or category name
  try {
    const storeRes = await pool.query("SELECT id, slug, default_currency, currency_rates FROM stores WHERE LOWER(slug) = LOWER($1)", [slug]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    const store = storeRes.rows[0];
    const storeId = store.id;

    let query = `
      SELECT p.*, s.name as branch_name, s.slug as branch_slug
      FROM products p
      JOIN stores s ON p.store_id = s.id
      WHERE (p.store_id = $1 OR s.parent_id = $1) 
      AND (p.is_web_sale = true OR p.is_web_sale IS NULL)
    `;
    let params: any[] = [storeId];

    if (type === 'new') {
      query += " AND p.labels @> '\"Yeni\"'";
    } else if (type === 'bestseller') {
      query += " AND p.labels @> '\"Çok Satanlar\"'";
    } else if (type === 'discounted') {
      query += " AND p.labels @> '\"İndirimde\"'";
    } else {
      query += " AND (LOWER(p.category) = LOWER($2) OR LOWER(p.sub_category) = LOWER($2))";
      params.push(type);
    }

    query += " ORDER BY p.updated_at DESC LIMIT 50";
    const result = await pool.query(query, params);
    
    // Convert prices to store's default currency
    const defaultCurrency = store.default_currency || 'TRY';
    const rates = typeof store.currency_rates === 'string' ? JSON.parse(store.currency_rates) : (store.currency_rates || { "USD": 1, "EUR": 1, "GBP": 1 });
    
    const convertedProducts = result.rows.map(p => {
      let convertedPrice = p.price;
      const fromCurrency = p.currency || 'TRY';
      
      if (fromCurrency !== defaultCurrency) {
        if (defaultCurrency === 'TRY') {
          const rate = rates[fromCurrency] || 1;
          convertedPrice = p.price * rate;
        } else if (fromCurrency === 'TRY') {
          const rate = rates[defaultCurrency] || 1;
          convertedPrice = p.price / rate;
        } else {
          const fromRate = rates[fromCurrency] || 1;
          const toRate = rates[defaultCurrency] || 1;
          convertedPrice = (p.price * fromRate) / toRate;
        }
      }
      
      return {
        ...p,
        price: convertedPrice,
        original_price: p.price,
        original_currency: p.currency,
        currency: defaultCurrency
      };
    });

    const groupedProductsMap = new Map();
    convertedProducts.forEach(p => {
      const key = p.barcode ? `barcode_${p.barcode}` : `id_${p.id}`;
      if (groupedProductsMap.has(key)) {
        const existing = groupedProductsMap.get(key);
        if (!existing.available_branches) {
          existing.available_branches = [{
            id: existing.id,
            store_id: existing.store_id,
            branch_name: existing.branch_name || store.name,
            branch_slug: existing.branch_slug || store.slug
          }];
        }
        existing.available_branches.push({
          id: p.id,
          store_id: p.store_id,
          branch_name: p.branch_name || store.name,
          branch_slug: p.branch_slug || store.slug
        });
      } else {
        groupedProductsMap.set(key, { ...p });
      }
    });

    res.json(Array.from(groupedProductsMap.values()));
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public: Get product stock across all branches of a store group (supporting /store and /stores, /stock and /branch-stock)
const handleBranchStock = async (req: any, res: any) => {
  const { slug, barcode } = req.params;
  const cleanBarcode = String(barcode || "").trim();
  try {
    // 1. Find the store by slug/alias to get its parent_id
    const storeRow = await findPublicStoreRow(slug, "id, parent_id");
    if (!storeRow) return res.status(404).json({ error: "Mağaza bulunamadı" });
    
    const parentId = storeRow.parent_id || storeRow.id;

    // 2. Get stock from all stores in the same group (parent + siblings)
    const stockRes = await pool.query(`
      SELECT s.name as branch_name, s.slug as branch_slug, s.id as store_id, (s.parent_id IS NULL) as is_hq,
             COALESCE(p.stock_quantity, 0) as stock, p.variants, p.id as product_id
      FROM stores s
      LEFT JOIN products p ON p.store_id = s.id AND TRIM(p.barcode) = $1
      WHERE s.id = $2 OR s.parent_id = $2
      ORDER BY (s.parent_id IS NULL) DESC, s.name ASC
    `, [cleanBarcode, parentId]);

    const normalizedRows = stockRes.rows.map((r: any) => {
      const vars = parseJsonSafe(r.variants, []);
      const computedStock = Array.isArray(vars) && vars.length > 0
        ? vars.reduce((acc: number, v: any) => acc + (Number(v?.stock_quantity ?? v?.stock) || 0), 0)
        : Number(r.stock ?? 0) || 0;
      return {
        branch_name: r.branch_name,
        branch_slug: r.branch_slug,
        store_id: r.store_id,
        is_hq: Boolean(r.is_hq),
        stock: computedStock,
        product_id: r.product_id
      };
    });

    res.json(normalizedRows);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: "Stok bilgisi alınamadı" });
  }
};

router.get("/store/:slug/products/:barcode/stock", handleBranchStock);
router.get("/store/:slug/products/:barcode/branch-stock", handleBranchStock);
router.get("/stores/:slug/products/:barcode/stock", handleBranchStock);
router.get("/stores/:slug/products/:barcode/branch-stock", handleBranchStock);


// Get Active Videos
router.get("/enrakipsiz/videos", async (req, res) => {
  try {
    const { page_type, type } = req.query;
    const targetType = (page_type || type) as string;
    let query = "SELECT * FROM enrakipsiz_videos WHERE is_live = TRUE";
    const params: any[] = [];
    if (targetType) {
      query += " AND page_type = $1";
      params.push(targetType);
    }
    query += " ORDER BY order_index ASC, id ASC";
    const result = await pool.query(query, params);
    const extractYtId = (raw: any): string | null => {
      const str = String(raw || "").trim();
      if (!str) return null;
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
      const m = str.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/i);
      return m ? m[1] : str;
    };
    const rows = (result.rows || []).map((row: any) => {
      const cleanYtId = extractYtId(row.youtube_id);
      let cleanCover = String(row.cover_img || "").trim();
      if (cleanCover && /(?:youtu\.be\/|youtube\.com\/)/i.test(cleanCover) && !/img\.youtube\.com|i\.ytimg\.com/i.test(cleanCover)) {
        const coverYtId = extractYtId(cleanCover) || cleanYtId;
        cleanCover = coverYtId && /^[a-zA-Z0-9_-]{11}$/.test(coverYtId)
          ? `https://img.youtube.com/vi/${coverYtId}/hqdefault.jpg`
          : "";
      }
      if (!cleanCover && cleanYtId && /^[a-zA-Z0-9_-]{11}$/.test(cleanYtId)) {
        cleanCover = `https://img.youtube.com/vi/${cleanYtId}/hqdefault.jpg`;
      }
      return {
        ...row,
        youtube_id: cleanYtId,
        cover_img: cleanCover || row.cover_img
      };
    });
    res.json(rows);
  } catch (error: any) {
    console.warn("Notice: enrakipsiz_videos query failed, returning fallback empty array:", error?.message || error);
    res.json([]);
  }
});


// Public GET: LookPrice Customer References (Live Websites) & Official Partners / Announcements
router.get("/references-partners", async (req: any, res) => {
  try {
    const cacheKey = "lookprice_references_partners_v2";
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      return res.json(cached);
    }

    const { ensureEnrakipsizTables } = await import("../admin");
    const { normalizeStorageUrl } = await import("../utils/imageStorage");
    await ensureEnrakipsizTables();

    const [refsRes, partnersRes] = await Promise.all([
      pool.query(`
        SELECT r.*,
               s.slug as store_slug,
               s.logo_url as live_store_logo,
               s.custom_domain as live_custom_domain,
               s.primary_color as live_primary_color,
               s.store_type as live_store_type,
               s.branding->>'logo_url' as live_branding_logo,
               s.branding->>'store_name' as live_store_name
        FROM lookprice_references r
        LEFT JOIN stores s ON r.store_id = s.id
        WHERE r.is_active IS TRUE
        ORDER BY r.is_featured DESC, r.order_index ASC, r.id DESC
      `),
      pool.query(`
        SELECT * FROM lookprice_partners
        WHERE is_active IS TRUE
        ORDER BY is_highlighted DESC, order_index ASC, id ASC
      `)
    ]);

    const references = refsRes.rows.map((r: any) => {
      const companyName = r.company_name || r.live_store_name || "Seçkin İşletme";
      const rawLogo = r.logo_url || r.live_store_logo || r.live_branding_logo || "";
      const primaryColor = r.primary_color || r.live_primary_color || "#4f46e5";
      const logoUrl = rawLogo
        ? normalizeStorageUrl(rawLogo, r.store_id, companyName)
        : `/api/storage/store_${r.store_id || r.id}_logo.svg?${r.store_id ? `storeId=${r.store_id}&` : ""}brand=${encodeURIComponent(companyName)}&color=${encodeURIComponent(primaryColor)}`;

      const websiteUrl = r.website_url || (r.live_custom_domain ? `https://${r.live_custom_domain.replace(/^https?:\/\//, "")}` : (r.store_slug ? `/s/${r.store_slug}` : ""));

      return {
        id: r.id,
        store_id: r.store_id,
        company_name: companyName,
        sector: r.sector || r.live_store_type || "product",
        logo_url: logoUrl,
        website_url: websiteUrl,
        city: r.city || "Türkiye",
        badge_text: r.badge_text || "",
        description: r.description || "",
        primary_color: primaryColor,
        is_featured: Boolean(r.is_featured)
      };
    });

    const partners = partnersRes.rows.map((p: any) => ({
      id: p.id,
      partner_name: p.partner_name,
      category: p.category || "e_transformation",
      logo_url: p.logo_url ? normalizeStorageUrl(p.logo_url, null, p.partner_name) : "",
      website_url: p.website_url || "",
      badge_text: p.badge_text || "",
      announcement_title: p.announcement_title || "",
      description: p.description || "",
      brand_color: p.brand_color || "#4f46e5",
      is_highlighted: Boolean(p.is_highlighted)
    }));

    const payload = { references, partners };
    publicApiCache.set(cacheKey, payload, 120);
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    return res.json(payload);
  } catch (err: any) {
    console.error("Error in public GET /references-partners:", err);
    return res.json({ references: [], partners: [] });
  }
});

// Public GET: Persistent Product Reviews for a Store / Product (Strictly Retail / shopLP only)
router.get("/stores/:storeId/reviews", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const storeId = Number(req.params.storeId);
    const productId = req.query.productId ? String(req.query.productId) : null;
    if (!storeId || isNaN(storeId)) {
      return res.json({ reviews: [] });
    }

    const storeCheck = await pool.query(
      "SELECT store_type, branding FROM stores WHERE id = $1 LIMIT 1",
      [storeId]
    );
    const sRow = storeCheck.rows[0];
    const sType = String(
      sRow?.store_type || sRow?.branding?.store_type || sRow?.branding?.page_layout_settings?.sector || ""
    ).toLowerCase();
    if (
      ["real_estate", "motor_vehicle", "automotive", "auto", "autolp", "auto_gallery", "portfolio", "horeca", "cafe_restaurant", "project_developer"].includes(sType)
    ) {
      return res.json({ reviews: [] });
    }

    const query = productId
      ? `SELECT * FROM store_product_reviews WHERE store_id = $1 AND product_id = $2 AND is_approved IS TRUE ORDER BY created_at DESC LIMIT 100`
      : `SELECT * FROM store_product_reviews WHERE store_id = $1 AND is_approved IS TRUE ORDER BY created_at DESC LIMIT 100`;
    const params = productId ? [storeId, productId] : [storeId];

    const result = await pool.query(query, params);
    return res.json({ reviews: result.rows });
  } catch (err: any) {
    console.error("Error in GET /api/public/stores/:storeId/reviews:", err);
    return res.json({ reviews: [] });
  }
});

// Public POST: Submit a Product Review (Strictly Retail / shopLP only)
router.post("/stores/:storeId/reviews", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const storeId = Number(req.params.storeId);
    const { productId, productName, customerName, customerEmail, rating, comment } = req.body || {};

    if (!storeId || !productId || !customerName || !comment) {
      return res.status(400).json({ error: "Lütfen adınızı ve yorumunuzu eksiksiz giriniz." });
    }

    const storeCheck = await pool.query(
      "SELECT store_type, branding FROM stores WHERE id = $1 LIMIT 1",
      [storeId]
    );
    const sRow = storeCheck.rows[0];
    const sType = String(
      sRow?.store_type || sRow?.branding?.store_type || sRow?.branding?.page_layout_settings?.sector || ""
    ).toLowerCase();
    if (
      ["real_estate", "motor_vehicle", "automotive", "auto", "autolp", "auto_gallery", "portfolio", "horeca", "cafe_restaurant", "project_developer"].includes(sType)
    ) {
      return res.status(403).json({ error: "Bu sektör için müşteri yorumu özelliği kapalıdır." });
    }

    const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const insertRes = await pool.query(
      `INSERT INTO store_product_reviews
        (store_id, product_id, product_name, customer_name, customer_email, rating, comment, is_approved)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING *`,
      [
        storeId,
        String(productId),
        String(productName || ""),
        String(customerName).trim(),
        String(customerEmail || "").trim(),
        cleanRating,
        String(comment).trim()
      ]
    );

    return res.json({
      success: true,
      review: insertRes.rows[0]
    });
  } catch (err: any) {
    console.error("Error in POST /api/public/stores/:storeId/reviews:", err);
    return res.status(500).json({ error: "Yorum kaydedilirken bir hata oluştu." });
  }
});


export default router;
