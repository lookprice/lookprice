import express from "express";
import { pool, processSaleAutomation } from "../models/db";
import crypto from "crypto";
import { authenticate, JWT_SECRET } from "../middleware/auth";
import { resolveLegalDocumentContent, resolveStoreLegalProfile } from "../src/utils/shopLegalGenerator";
import { dispatchHorecaOrderTickets, HorecaTicketItem } from "../src/services/backend/horecaPrinterService";
import { ensureTreasurySchema, syncBankTransferSaleTreasury } from "./store/treasurySync";
import { computeCurrencyConversion, normalizeCurrencyCode } from "../src/utils/currencyConversion";

const router = express.Router();

const ALLOWED_RECEIPT_DATA_PREFIXES = [
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/png;base64,",
  "data:image/webp;base64,",
  "data:application/pdf;base64,"
];
const MAX_RECEIPT_DATA_URL_LENGTH = 5_800_000; // ~4MB binary limit

function validatePaymentReceiptUpload(rawData?: any, rawName?: any): { dataUrl: string; fileName: string } | null {
  if (!rawData || typeof rawData !== "string") return null;
  const trimmed = rawData.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_RECEIPT_DATA_URL_LENGTH) {
    throw new Error("Dekont dosyası en fazla 4 MB boyutunda olabilir.");
  }
  const lowerPrefix = trimmed.slice(0, 40).toLowerCase();
  const isAllowed = ALLOWED_RECEIPT_DATA_PREFIXES.some((p) => lowerPrefix.startsWith(p));
  if (!isAllowed) {
    throw new Error("Yalnızca JPG, PNG, WEBP veya PDF formatında dekont yükleyebilirsiniz.");
  }
  const safeName = String(rawName || "dekont")
    .trim()
    .replace(/[^\w.\-ğüşıöçĞÜŞİÖÇ ]+/g, "_")
    .slice(0, 120) || "dekont";
  return { dataUrl: trimmed, fileName: safeName };
}

// High-Performance Byte-Bounded In-Memory RAM Cache for Read-Heavy Public Endpoints
// Prevents redundant PostgreSQL queries while strictly capping heap memory on 512MB containers
class MemoryCache {
  private cache = new Map<string, { data: any; expiry: number; sizeBytes: number }>();
  private totalBytes = 0;
  private readonly maxEntries = 120;
  private readonly maxTotalBytes = 24 * 1024 * 1024; // 24 MB hard cap prevents Render 512MB OOM
  private readonly maxItemBytes = 4 * 1024 * 1024;   // Skip caching single payloads > 4 MB

  constructor() {
    const sweepTimer = setInterval(() => this.sweepExpired(), 60 * 1000);
    if (typeof sweepTimer.unref === "function") sweepTimer.unref();
  }

  private estimateBytes(data: any): number {
    try {
      if (data === null || data === undefined) return 64;
      if (typeof data === "string") return data.length * 2;
      if (Buffer.isBuffer(data)) return data.length;
      if (Array.isArray(data)) {
        if (data.length === 0) return 64;
        // Fast O(1) sampling estimate for large arrays to avoid expensive JSON.stringify on every cache write
        const sampleCount = Math.min(data.length, 5);
        let sampleLen = 0;
        for (let i = 0; i < sampleCount; i++) {
          sampleLen += JSON.stringify(data[Math.floor((i * data.length) / sampleCount)] ?? "").length;
        }
        return Math.ceil((sampleLen / sampleCount) * data.length * 2.2);
      }
      return JSON.stringify(data).length * 2;
    } catch {
      return 64 * 1024;
    }
  }

  sweepExpired(): void {
    const now = Date.now();
    for (const [k, v] of this.cache.entries()) {
      if (now > v.expiry) {
        this.totalBytes = Math.max(0, this.totalBytes - v.sizeBytes);
        this.cache.delete(k);
      }
    }
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
      this.totalBytes = Math.max(0, this.totalBytes - item.sizeBytes);
      this.cache.delete(key);
      return null;
    }
    // Refresh LRU order on read
    this.cache.delete(key);
    this.cache.set(key, item);
    return item.data;
  }

  set(key: string, data: any, ttlSeconds: number = 60): void {
    const now = Date.now();
    const sizeBytes = this.estimateBytes(data);
    if (sizeBytes > this.maxItemBytes) {
      return;
    }
    const existing = this.cache.get(key);
    if (existing) {
      this.totalBytes = Math.max(0, this.totalBytes - existing.sizeBytes);
      this.cache.delete(key);
    }
    if (this.cache.size >= this.maxEntries || this.totalBytes + sizeBytes > this.maxTotalBytes) {
      this.sweepExpired();
      while (
        (this.cache.size >= this.maxEntries || this.totalBytes + sizeBytes > this.maxTotalBytes) &&
        this.cache.size > 0
      ) {
        const oldestKey = this.cache.keys().next().value;
        if (!oldestKey) break;
        const oldest = this.cache.get(oldestKey);
        if (oldest) {
          this.totalBytes = Math.max(0, this.totalBytes - oldest.sizeBytes);
        }
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, { data, expiry: now + ttlSeconds * 1000, sizeBytes });
    this.totalBytes += sizeBytes;
  }

  del(key: string): void {
    const existing = this.cache.get(key);
    if (existing) {
      this.totalBytes = Math.max(0, this.totalBytes - existing.sizeBytes);
      this.cache.delete(key);
    }
  }

  delPrefix(prefix: string): void {
    for (const [k, v] of this.cache.entries()) {
      if (k.startsWith(prefix)) {
        this.totalBytes = Math.max(0, this.totalBytes - v.sizeBytes);
        this.cache.delete(k);
      }
    }
  }

  clear(): void {
    this.cache.clear();
    this.totalBytes = 0;
  }

  getStats(): { entries: number; totalBytes: number } {
    return { entries: this.cache.size, totalBytes: this.totalBytes };
  }
}

export const publicApiCache = new MemoryCache();

/**
 * Surgically invalidates only the affected store's cached public keys (plus portal listings)
 * instead of wiping all 50+ stores from RAM on every single product edit/sale.
 */
export async function invalidateStorePublicCache(storeId?: number | null, slug?: string | null): Promise<void> {
  try {
    let slugsToClear: string[] = [];
    if (slug && String(slug).trim()) {
      slugsToClear.push(String(slug).trim().toLowerCase());
    }
    if (storeId && Number.isFinite(Number(storeId))) {
      const sid = Number(storeId);
      publicApiCache.del(`store_${sid}`);
      publicApiCache.del(`digital_menu_${sid}`);
      publicApiCache.del(`dm_info_${sid}`);
      const sRes = await pool.query(
        "SELECT id, slug, custom_domain, parent_id FROM stores WHERE id = $1 OR parent_id = $1",
        [sid]
      ).catch(() => ({ rows: [] as any[] }));
      for (const row of sRes.rows) {
        if (row.slug) slugsToClear.push(String(row.slug).toLowerCase());
        if (row.custom_domain) {
          const dom = String(row.custom_domain).toLowerCase();
          publicApiCache.del(`domain_${dom}`);
          publicApiCache.del(`domain_www.${dom}`);
        }
        publicApiCache.del(`store_${row.id}`);
        publicApiCache.del(`digital_menu_${row.id}`);
        publicApiCache.del(`dm_info_${row.id}`);
      }
      const parentId = sRes.rows.find((r: any) => Number(r.id) === sid)?.parent_id;
      if (parentId) {
        const pRes = await pool.query("SELECT id, slug, custom_domain FROM stores WHERE id = $1", [parentId]).catch(() => ({ rows: [] as any[] }));
        for (const pr of pRes.rows) {
          if (pr.slug) slugsToClear.push(String(pr.slug).toLowerCase());
          if (pr.custom_domain) {
            publicApiCache.del(`domain_${String(pr.custom_domain).toLowerCase()}`);
          }
          publicApiCache.del(`store_${pr.id}`);
        }
      }
    }
    for (const s of new Set(slugsToClear)) {
      publicApiCache.del(`store_${s}`);
      publicApiCache.del(`store_web_${s}`);
      publicApiCache.del(`store_scan_${s}`);
      publicApiCache.del(`products_${s}`);
      publicApiCache.del(`digital_menu_${s}`);
      publicApiCache.del(`dm_info_${s}`);
    }
    publicApiCache.del("marketplace_listings");
    publicApiCache.del("enrakipsiz_portal");
  } catch {
    // Fallback safe no-op
  }
}

/**
 * Strips heavy inline Base64 data URIs & fixture_photos from listing grid objects
 * (cuts marketplace/storefront payloads by 85-95% while keeping detail endpoints complete).
 */
function slimSectorDataForList(rawSec: any): Record<string, any> {
  if (!rawSec || typeof rawSec !== "object") return {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawSec)) {
    if (k === "fixture_photos" || k === "shadow_notification_logs") continue;
    if (typeof v === "string" && v.startsWith("data:image/") && v.length > 512) continue;
    if (Array.isArray(v)) {
      const cleanedArr = v.filter((item) => !(typeof item === "string" && item.startsWith("data:image/") && item.length > 512));
      out[k] = cleanedArr;
    } else {
      out[k] = v;
    }
  }
  return out;
}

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

// Helper for Iyzico Signature
function generateIyzicoSignature(apiKey: string, secretKey: string, randomString: string, payload: any) {
  let pkiString = `[apiKey=${apiKey}][randomString=${randomString}]`;
  
  const fields = [
    'locale', 'conversationId', 'price', 'paidPrice', 'currency', 
    'basketId', 'paymentGroup', 'buyer', 'shippingAddress', 'billingAddress', 
    'basketItems', 'callbackUrl', 'posOrderId', 'enabledInstallments', 'token'
  ];

  const nestedFields: any = {
    buyer: ['id', 'name', 'surname', 'identityNumber', 'email', 'registrationAddress', 'city', 'country', 'ip'],
    shippingAddress: ['contactName', 'city', 'country', 'address'],
    billingAddress: ['contactName', 'city', 'country', 'address'],
    basketItems: ['id', 'name', 'itemType', 'category1', 'category2', 'price']
  };

  for (const field of fields) {
    const value = payload[field];
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        let str = `[${field}=[`;
        if (value.length > 0 && typeof value[0] === 'object') {
          str += value.map(item => {
            let itemStr = "[";
            const subFields = nestedFields[field] || Object.keys(item);
            itemStr += subFields
              .filter((f: string) => item[f] !== undefined && item[f] !== null)
              .map((f: string) => `[${f}=${item[f]}]`)
              .join("");
            itemStr += "]";
            return itemStr;
          }).join("");
        } else {
          str += value.join(", ");
        }
        str += "]]";
        pkiString += str;
      } else if (typeof value === 'object') {
        let str = `[${field}=[`;
        const subFields = nestedFields[field] || Object.keys(value);
        str += subFields
          .filter((f: string) => value[f] !== undefined && value[f] !== null)
          .map((f: string) => `[${f}=${value[f]}]`)
          .join("");
        str += "]]";
        pkiString += str;
      } else {
        pkiString += `[${field}=${value}]`;
      }
    }
  }

  const hash = crypto.createHash('sha1').update(apiKey + randomString + secretKey + pkiString).digest('base64');
  return hash;
}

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
          WHERE r.status = 'active'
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
async function getPayPalAccessToken(clientId: string, secret: string, sandbox: boolean) {
  const baseUrl = sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
  const auth = Buffer.from(`${clientId}:${secret}`).toString('base64');
  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  const data = await response.json();
  return data.access_token;
}

const normalizeStoreAlias = (val: string) =>
  String(val || "")
    .replace(/ğ/gi, "g").replace(/ü/gi, "u").replace(/ş/gi, "s")
    .replace(/ı/g, "i").replace(/İ/g, "i").replace(/ö/gi, "o").replace(/ç/gi, "c")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function findPublicStoreRow(rawIdentifier: string, selectCols: string) {
  const clean = String(rawIdentifier || "").trim();
  if (!clean) return null;

  let res = await pool.query(`SELECT ${selectCols} FROM stores WHERE LOWER(slug) = LOWER($1) ORDER BY CASE WHEN slug = $1 THEN 0 ELSE 1 END, id ASC LIMIT 1`, [clean]);
  if (res.rows[0]) return res.rows[0];

  res = await pool.query(`SELECT ${selectCols} FROM stores WHERE LOWER(store_code) = LOWER($1) LIMIT 1`, [clean]);
  if (res.rows[0]) return res.rows[0];

  const normInput = normalizeStoreAlias(clean);
  if (!normInput) return null;

  const allRes = await pool.query("SELECT id, slug, name, store_code FROM stores");
  const matched = allRes.rows.find((r: any) =>
    normalizeStoreAlias(r.slug) === normInput ||
    normalizeStoreAlias(r.store_code) === normInput ||
    normalizeStoreAlias(r.name) === normInput
  );
  if (!matched) return null;

  const fullRes = await pool.query(`SELECT ${selectCols} FROM stores WHERE id = $1 LIMIT 1`, [matched.id]);
  return fullRes.rows[0] || null;
}

const parseJsonSafe = (val: any, fallback: any) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "object") return val;
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return fallback; }
  }
  return fallback;
};

const computeProductStockQty = (p: any): number => {
  if (!p) return 0;
  const vars = parseJsonSafe(p.variants, []);
  if (Array.isArray(vars) && vars.length > 0) {
    return vars.reduce((acc: number, v: any) => acc + (Number(v?.stock_quantity ?? v?.stock) || 0), 0);
  }
  return Number(p.stock_quantity ?? 0) || 0;
};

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
    const hqRates = parseJsonSafe(hqStore.currency_rates, parseJsonSafe(hqBranding?.currency_rates, { USD: 1, EUR: 1, GBP: 1 }));
    const origRates = parseJsonSafe(originalStore.currency_rates, parseJsonSafe(origBranding?.currency_rates, {}));
    const resolvedRates = Object.keys(hqRates || {}).length > 0 ? hqRates : (Object.keys(origRates || {}).length > 0 ? origRates : { USD: 1, EUR: 1, GBP: 1 });

    const { normalizeStorageUrl } = await import("./utils/imageStorage");
    const rawLogo = originalStore.logo_url || origBranding?.logo_url || hqStore.logo_url || hqBranding?.logo_url || '';
    const displayBrandName = hqBranding?.store_name || hqStore.name || originalStore.name;
    const normLogo = rawLogo ? normalizeStorageUrl(rawLogo, hqStore.id, displayBrandName) : '';

    const storePayload = {
      ...hqStore,
      id: Number(originalStore.id),
      slug: originalStore.slug,
      name: hqStore.name || originalStore.name,
      logo_url: normLogo || rawLogo,
      primary_color: originalStore.primary_color || origBranding?.primary_color || hqStore.primary_color || hqBranding?.primary_color || '#4f46e5',
      default_currency: originalStore.default_currency || hqStore.default_currency || 'TRY',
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
      let convertedPrice = Number(product.price) || 0;
      const fromCurrency = product.currency || 'TRY';

      if (fromCurrency !== defaultCurrency) {
        if (defaultCurrency === 'TRY') {
          const rate = Number(resolvedRates[fromCurrency]) || 1;
          convertedPrice = convertedPrice * rate;
        } else if (fromCurrency === 'TRY') {
          const rate = Number(resolvedRates[defaultCurrency]) || 1;
          convertedPrice = rate > 0 ? convertedPrice / rate : convertedPrice;
        } else {
          const fromRate = Number(resolvedRates[fromCurrency]) || 1;
          const toRate = Number(resolvedRates[defaultCurrency]) || 1;
          convertedPrice = toRate > 0 ? (convertedPrice * fromRate) / toRate : convertedPrice;
        }
      }

      const currentBranchStock = branchStocks.find((b: any) => b.is_current)?.stock_quantity ?? computeProductStockQty(product);
      const totalFamilyStock = branchStocks.reduce((acc: number, b: any) => acc + (Number(b.stock_quantity) || 0), 0);

      product = {
        ...product,
        price: convertedPrice,
        original_price: product.price,
        original_currency: product.currency,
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
        store.branding = brandingCopy;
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
    // Normalize logo, favicon, and hotel_rooms URLs so restricted Supabase/.r2.dev URLs always route through /api/storage/*
    const { normalizeStorageUrl, normalizeHotelRoomsMedia } = await import("./utils/imageStorage");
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

// Cache for 5 minutes, serve stale for up to 1 hour
const PUBLIC_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';

async function findStoreByIdentifier(identifier: string) {
  let isNumeric = !isNaN(Number(identifier));
  let query = isNumeric 
    ? "SELECT * FROM stores WHERE id = $1 OR LOWER(slug) = LOWER($2)" 
    : "SELECT * FROM stores WHERE LOWER(slug) = LOWER($1)";
  let params = isNumeric ? [Number(identifier), identifier] : [identifier];
  
  const res = await pool.query(query, params);
  const store = res.rows[0] || null;
  if (store) {
    if (!store.whatsapp_number || store.whatsapp_number === "905428655000") {
      store.whatsapp_number = "905488902309";
    }
    if (!store.phone || store.phone === "905428655000" || store.phone === "+905428655000") {
      store.phone = "+90 548 890 23 09";
    }
  }
  return store;
}

// Public: Get Digital Menu Store Info
router.get("/digital-menu/:storeIdentifier/info", async (req, res) => {
  const { storeIdentifier } = req.params;
  try {
    const cacheKey = `dm_info_${String(storeIdentifier).toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=180');
      return res.json(cached);
    }

    const store = await findStoreByIdentifier(storeIdentifier);
    if (!store) return res.status(404).json({ error: "Store not found" });

    let branding = store.branding;
    if (typeof branding === 'string') {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }

    const { normalizeStorageUrl } = await import("./utils/imageStorage");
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
      store_type: store.store_type
    };
    publicApiCache.set(cacheKey, payload, 300);
    res.setHeader('Cache-Control', 'public, max-age=180');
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
      res.setHeader('Cache-Control', 'public, max-age=180');
      return res.json(cached);
    }

    const store = await findStoreByIdentifier(storeIdentifier);
    if (!store) return res.status(404).json({ error: "Store not found" });

    const productsRes = await pool.query(`
      SELECT p.id, p.store_id, p.barcode, p.name, p.price, p.currency, p.cost_price, 
             p.tax_rate, p.description, p.stock_quantity, p.unit, p.category, 
             p.sub_category, p.image_url, p.is_bestseller, p.product_type, p.is_web_sale,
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
        AND (p.is_web_sale = true OR p.is_web_sale IS NULL)
      ORDER BY COALESCE(p.is_bestseller, false) DESC, p.category ASC, p.name ASC
    `, [store.id]);

    const { normalizeProductMedia } = await import("./utils/imageStorage");
    const normalizedProducts = productsRes.rows.map((p: any) => normalizeProductMedia(p, store.id));

    publicApiCache.set(cacheKey, normalizedProducts, 300);
    res.setHeader('Cache-Control', 'public, max-age=180');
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
      AND (r.status IN ('active', 'rented', 'optioned', 'sold', 'published', 'for_sale', 'for_rent') OR r.status IS NULL)
    `, [store.id]);
  } catch (e: any) {
    try {
      realEstateRes = await pool.query(`
        SELECT r.*, s.name as branch_name, s.slug as branch_slug 
        FROM real_estate r 
        JOIN stores s ON r.store_id = s.id
        WHERE (r.store_id = $1 OR s.parent_id = $1) 
        AND (r.status IN ('active', 'rented', 'optioned', 'sold', 'published', 'for_sale', 'for_rent') OR r.status IS NULL)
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

  const { normalizeProductMedia } = await import("./utils/imageStorage");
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
        AND r.status IN ('active', 'rented', 'optioned', 'sold')
      `, [store.id]);
    } catch (e: any) {
      try {
        realEstateRes = await pool.query(`
          SELECT r.*, s.name as branch_name, s.slug as branch_slug 
          FROM real_estate r 
          JOIN stores s ON r.store_id = s.id
          WHERE (r.store_id = $1 OR s.parent_id = $1) 
          AND r.status IN ('active', 'rented', 'optioned', 'sold')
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

// Cart synchronization for registered customers
router.post("/customers/cart/save", async (req, res) => {
  const { customerId, storeId, items } = req.body;
  try {
    await pool.query(
      `INSERT INTO carts (customer_id, store_id, items, updated_at) 
       VALUES ($1, $2, $3, NOW()) 
       ON CONFLICT (customer_id) DO UPDATE SET items = $3, updated_at = NOW()`,
      [customerId, storeId, JSON.stringify(items)]
    );
    res.json({ success: true });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

router.get("/customers/cart/:customerId", async (req, res) => {
  const { customerId } = req.params;
  try {
    const result = await pool.query("SELECT items FROM carts WHERE customer_id = $1", [customerId]);
    res.json({ items: result.rows[0]?.items || [] });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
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

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { GoogleGenAI } from "@google/genai";

function normalizePhoneLast10(raw: unknown): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

const GUEST_PASSWORD_SENTINELS = new Set([
  '',
  'no_password_guest',
  'guest_checkout_no_password',
  'marketplace_user'
]);

function isGuestPasswordHash(pwd: unknown): boolean {
  const s = String(pwd || '').trim();
  return !s || GUEST_PASSWORD_SENTINELS.has(s);
}

// Customer: Register
router.post("/customers/register", async (req, res) => {
  const { storeId, email, password, name, surname, phone, address, district, country, city, tc_id, is_corporate, marketing_email, marketing_sms } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  const phoneLast10 = normalizePhoneLast10(cleanPhone);

  if (!storeId || !password || !name || (!cleanEmail && phoneLast10.length < 10)) {
    return res.status(400).json({ error: "Lütfen ad, şifre ve telefon veya e-posta bilgilerinizi eksiksiz girin." });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: "Şifreniz en az 6 karakter olmalıdır." });
  }

  try {
    let existingRow: any = null;
    if (cleanEmail) {
      const existingByEmail = await pool.query(
        "SELECT id, password, email, phone FROM customers WHERE store_id = $1 AND LOWER(email) = LOWER($2) LIMIT 1",
        [storeId, cleanEmail]
      );
      existingRow = existingByEmail.rows[0] || null;
    }
    if (!existingRow && phoneLast10.length >= 10) {
      const existingByPhone = await pool.query(
        `SELECT id, password, email, phone FROM customers
         WHERE store_id = $1
           AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), 10) = $2
         ORDER BY id DESC LIMIT 1`,
        [storeId, phoneLast10]
      );
      existingRow = existingByPhone.rows[0] || null;
    }

    const isGuestAccount = existingRow && isGuestPasswordHash(existingRow.password);
    if (existingRow && !isGuestAccount) {
      return res.status(400).json({ error: "Bu e-posta adresi veya telefon numarası zaten kayıtlı. Lütfen giriş yapın." });
    }

    const rawName = String(name || '').trim();
    const rawSurname = String(surname || '').trim();

    let firstNameVal = rawName;
    let surnameVal = rawSurname;

    if (!surnameVal && rawName.includes(' ')) {
      const parts = rawName.split(' ');
      surnameVal = parts.pop() || '';
      firstNameVal = parts.join(' ');
    }

    const fullNameVal = [firstNameVal, surnameVal].filter(Boolean).join(' ').trim() || rawName;
    const effectiveEmail = cleanEmail || `tel_${storeId}_${phoneLast10}@customer.lookprice.local`;

    const hashedPassword = await bcrypt.hash(password, 10);
    let result;
    if (existingRow && isGuestAccount) {
      result = await pool.query(
        `UPDATE customers SET 
           password = $1, email = COALESCE(NULLIF($2, ''), email), full_name = $3, name = $4, surname = $5, phone = COALESCE(NULLIF($6, ''), phone), 
           address = COALESCE(NULLIF($7, ''), address), district = COALESCE(NULLIF($8, ''), district), country = COALESCE(NULLIF($9, ''), country), 
           city = COALESCE(NULLIF($10, ''), city), tc_id = COALESCE(NULLIF($11, ''), tc_id), 
           is_corporate = $12, marketing_email = $13, marketing_sms = $14 
         WHERE id = $15 
         RETURNING id, email, full_name as name, full_name, name as first_name, surname, phone, address, district, country, city, tc_id, is_corporate, marketing_email, marketing_sms`,
        [hashedPassword, cleanEmail || '', fullNameVal, firstNameVal, surnameVal, cleanPhone, address || '', district || '', country || '', city || '', tc_id || '', is_corporate || false, marketing_email || false, marketing_sms || false, existingRow.id]
      );
    } else {
      result = await pool.query(
        "INSERT INTO customers (store_id, email, password, full_name, name, surname, phone, address, district, country, city, tc_id, is_corporate, marketing_email, marketing_sms) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING id, email, full_name as name, full_name, name as first_name, surname, phone, address, district, country, city, tc_id, is_corporate, marketing_email, marketing_sms",
        [storeId, effectiveEmail, hashedPassword, fullNameVal, firstNameVal, surnameVal, cleanPhone, address || '', district || '', country || '', city || '', tc_id || '', is_corporate || false, marketing_email || false, marketing_sms || false]
      );
    }
    const createdCustomer = result.rows[0];
    const token = jwt.sign(
      { id: createdCustomer.id, storeId: Number(storeId), type: 'customer' },
      JWT_SECRET,
      { expiresIn: '30d' }
    );
    res.json({ success: true, token, customer: createdCustomer });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Customer: Login (Supports Email OR Phone Number + Password)
router.post("/customers/login", async (req, res) => {
  const { storeId, identifier, email, phone, password } = req.body;
  const rawIdentifier = String(identifier || email || phone || '').trim();
  if (!storeId || !rawIdentifier || !password) {
    return res.status(400).json({ error: "Lütfen telefon numaranızı veya e-posta adresinizi ve şifrenizi girin." });
  }
  try {
    let result;
    if (rawIdentifier.includes('@')) {
      result = await pool.query(
        "SELECT * FROM customers WHERE store_id = $1 AND LOWER(email) = LOWER($2) ORDER BY id DESC LIMIT 1",
        [storeId, rawIdentifier.toLowerCase()]
      );
    } else {
      const last10 = normalizePhoneLast10(rawIdentifier);
      if (last10.length < 7) {
        return res.status(400).json({ error: "Lütfen geçerli bir telefon numarası veya e-posta adresi girin." });
      }
      result = await pool.query(
        `SELECT * FROM customers
         WHERE store_id = $1
           AND (
             RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), 10) = $2
             OR LOWER(COALESCE(email, '')) = LOWER($3)
           )
         ORDER BY CASE WHEN password IS NOT NULL AND password NOT IN ('', 'no_password_guest', 'guest_checkout_no_password', 'marketplace_user') THEN 0 ELSE 1 END, id DESC
         LIMIT 1`,
        [storeId, last10, rawIdentifier]
      );
    }

    const customer = result.rows[0];
    if (!customer) return res.status(401).json({ error: "Telefon / e-posta veya şifre hatalı." });
    if (isGuestPasswordHash(customer.password)) {
      return res.status(401).json({ error: "Bu bilgilerle daha önce üyeliksiz sipariş verilmiş. Lütfen 'Kayıt Ol' sekmesinden şifrenizi belirleyerek hesabınızı aktifleştirin." });
    }

    const valid = await bcrypt.compare(password, customer.password);
    if (!valid) return res.status(401).json({ error: "Telefon / e-posta veya şifre hatalı." });

    const token = jwt.sign({ id: customer.id, storeId: customer.store_id, type: 'customer' }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ 
      token, 
      customer: {
        id: customer.id,
        email: customer.email,
        name: customer.name || customer.full_name,
        full_name: customer.full_name,
        surname: customer.surname,
        phone: customer.phone,
        address: customer.address,
        district: customer.district,
        country: customer.country,
        city: customer.city,
        tc_id: customer.tc_id,
        is_corporate: customer.is_corporate,
        marketing_email: customer.marketing_email,
        marketing_sms: customer.marketing_sms
      } 
    });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message });
  }
});

let customerSocialColumnsEnsured = false;
async function ensureCustomerSocialAndFavoritesColumns() {
  if (customerSocialColumnsEnsured) return;
  try {
    await pool.query(`
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS favorites JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS social_provider VARCHAR(50);
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS social_id VARCHAR(255);
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    `);
    customerSocialColumnsEnsured = true;
  } catch (e) {
    // non-fatal
  }
}

export async function upsertSocialCustomerAndSignJwt(params: {
  storeId: number | string;
  provider: 'google' | 'facebook';
  email: string;
  name?: string;
  surname?: string;
  phone?: string;
  avatar_url?: string;
  social_id?: string;
}) {
  await ensureCustomerSocialAndFavoritesColumns();
  const numericStoreId = Number(params.storeId);
  if (!numericStoreId || isNaN(numericStoreId)) {
    throw new Error("Geçerli bir mağaza kimliği (storeId) gereklidir.");
  }
  const cleanEmail = String(params.email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error("Geçerli bir e-posta adresi gereklidir.");
  }

  let firstNameVal = String(params.name || '').trim();
  let surnameVal = String(params.surname || '').trim();
  if (!firstNameVal) {
    firstNameVal = cleanEmail.split('@')[0];
  }
  if (!surnameVal && firstNameVal.includes(' ')) {
    const parts = firstNameVal.split(' ');
    surnameVal = parts.pop() || '';
    firstNameVal = parts.join(' ');
  }
  const fullNameVal = [firstNameVal, surnameVal].filter(Boolean).join(' ').trim() || firstNameVal;

  const existing = await pool.query(
    "SELECT * FROM customers WHERE store_id = $1 AND LOWER(email) = LOWER($2) LIMIT 1",
    [numericStoreId, cleanEmail]
  );

  let customerRow: any;
  if (existing.rows.length > 0) {
    const ex = existing.rows[0];
    const upd = await pool.query(
      `UPDATE customers SET
         full_name = COALESCE(NULLIF($1, ''), full_name),
         name = COALESCE(NULLIF($2, ''), name),
         surname = COALESCE(NULLIF($3, ''), surname),
         phone = COALESCE(NULLIF($4, ''), phone),
         social_provider = COALESCE($5, social_provider),
         social_id = COALESCE($6, social_id),
         avatar_url = COALESCE(NULLIF($7, ''), avatar_url)
       WHERE id = $8
       RETURNING *`,
      [fullNameVal, firstNameVal, surnameVal, params.phone || '', params.provider, params.social_id || '', params.avatar_url || '', ex.id]
    );
    customerRow = upd.rows[0];
  } else {
    const randomPassHash = await bcrypt.hash(`social_${params.provider}_${crypto.randomUUID()}`, 10);
    const ins = await pool.query(
      `INSERT INTO customers (
         store_id, email, password, full_name, name, surname, phone, address, country, city,
         is_corporate, marketing_email, marketing_sms, social_provider, social_id, avatar_url
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, '', 'TR', '', false, true, false, $8, $9, $10)
       RETURNING *`,
      [numericStoreId, cleanEmail, randomPassHash, fullNameVal, firstNameVal, surnameVal, params.phone || '', params.provider, params.social_id || '', params.avatar_url || '']
    );
    customerRow = ins.rows[0];
  }

  const token = jwt.sign(
    { id: customerRow.id, storeId: customerRow.store_id, type: 'customer' },
    JWT_SECRET,
    { expiresIn: '30d' }
  );

  return {
    token,
    customer: {
      id: customerRow.id,
      email: customerRow.email,
      name: customerRow.full_name || customerRow.name,
      full_name: customerRow.full_name || customerRow.name,
      first_name: customerRow.name,
      surname: customerRow.surname || '',
      phone: customerRow.phone || '',
      address: customerRow.address || '',
      country: customerRow.country || '',
      city: customerRow.city || '',
      tc_id: customerRow.tc_id || '',
      is_corporate: Boolean(customerRow.is_corporate),
      marketing_email: Boolean(customerRow.marketing_email),
      marketing_sms: Boolean(customerRow.marketing_sms),
      social_provider: customerRow.social_provider || params.provider,
      avatar_url: customerRow.avatar_url || params.avatar_url || '',
      favorites: Array.isArray(customerRow.favorites) ? customerRow.favorites : []
    }
  };
}

// Short-lived single-use opaque handoff codes for cross-domain / mobile OAuth redirects
interface CustomerOAuthHandoffEntry {
  provider: string;
  token: string;
  customer: any;
  storeId: number;
  expiresAt: number;
}
const customerOAuthHandoffStore = new Map<string, CustomerOAuthHandoffEntry>();

export function createCustomerOAuthHandoffCode(entry: Omit<CustomerOAuthHandoffEntry, 'expiresAt'>): string {
  const now = Date.now();
  for (const [k, v] of customerOAuthHandoffStore.entries()) {
    if (v.expiresAt < now) customerOAuthHandoffStore.delete(k);
  }
  const code = crypto.randomBytes(24).toString('hex');
  customerOAuthHandoffStore.set(code, { ...entry, expiresAt: now + 2 * 60 * 1000 });
  return code;
}

export function consumeCustomerOAuthHandoffCode(code: string): CustomerOAuthHandoffEntry | null {
  const clean = String(code || '').trim();
  if (!clean) return null;
  const entry = customerOAuthHandoffStore.get(clean);
  if (!entry) return null;
  customerOAuthHandoffStore.delete(clean);
  if (entry.expiresAt < Date.now()) return null;
  return entry;
}

export interface SignedCustomerOAuthState {
  storeId: number;
  origin: string;
  returnPath: string;
  mode?: 'redirect' | 'popup';
  ts: number;
}

export function signCustomerOAuthState(prefix: 'customer_google_auth' | 'customer_fb_auth', payload: SignedCustomerOAuthState): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${prefix}:${encoded}`).digest('base64url').slice(0, 24);
  return `${prefix}:${encoded}.${sig}`;
}

export function verifyCustomerOAuthState(rawState: string): { prefix: string; payload: SignedCustomerOAuthState } | null {
  const str = String(rawState || '').trim();
  const colonIdx = str.indexOf(':');
  if (colonIdx <= 0) {
    // Legacy numeric storeId support
    const numId = Number(str);
    if (Number.isFinite(numId) && numId > 0) {
      return { prefix: 'legacy', payload: { storeId: numId, origin: '', returnPath: '/', mode: 'redirect', ts: Date.now() } };
    }
    return null;
  }
  const prefix = str.slice(0, colonIdx);
  const rest = str.slice(colonIdx + 1);
  // Legacy format: customer_google_auth:123
  if (/^\d+$/.test(rest)) {
    return { prefix, payload: { storeId: Number(rest), origin: '', returnPath: '/', mode: 'redirect', ts: Date.now() } };
  }
  const dotIdx = rest.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = rest.slice(0, dotIdx);
  const providedSig = rest.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${prefix}:${encoded}`).digest('base64url').slice(0, 24);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || !Number(parsed.storeId)) return null;
    // Allow 15 minutes state lifetime
    if (parsed.ts && Date.now() - Number(parsed.ts) > 15 * 60 * 1000) return null;
    return {
      prefix,
      payload: {
        storeId: Number(parsed.storeId),
        origin: String(parsed.origin || ''),
        returnPath: String(parsed.returnPath || '/'),
        mode: parsed.mode === 'popup' ? 'popup' : 'redirect',
        ts: Number(parsed.ts || Date.now())
      }
    };
  } catch {
    return null;
  }
}

export function buildCustomerHandoffRedirectUrl(origin: string, returnPath: string, handoffCode: string): string {
  const safePath = returnPath && returnPath.startsWith('/') && !returnPath.startsWith('//') ? returnPath : '/';
  if (!origin) return `/?social_auth_code=${encodeURIComponent(handoffCode)}`;
  try {
    const u = new URL(safePath, origin);
    u.searchParams.set('social_auth_code', handoffCode);
    return u.toString();
  } catch {
    return `${origin.replace(/\/+$/, '')}/?social_auth_code=${encodeURIComponent(handoffCode)}`;
  }
}

export function renderCustomerSocialAuthPopupHtml(payload: {
  provider: string;
  token: string;
  customer: any;
  targetOrigin?: string;
  handoffRedirectUrl?: string;
}) {
  const safeJson = JSON.stringify({
    type: 'CUSTOMER_SOCIAL_AUTH_SUCCESS',
    provider: payload.provider,
    token: payload.token,
    customer: payload.customer
  }).replace(/</g, '\\u003c');

  const safeTargetOrigin = JSON.stringify(payload.targetOrigin || '*').replace(/</g, '\\u003c');
  const safeRedirectUrl = JSON.stringify(payload.handoffRedirectUrl || '/').replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Giriş Başarılı</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
  <div style="text-align:center;padding:32px;background:#1e293b;border-radius:20px;border:1px solid #334155;max-width:360px;">
    <div style="width:48px;height:48px;border-radius:50%;background:#10b981;color:#fff;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:24px;font-weight:bold;">✓</div>
    <h2 style="color:#f8fafc;margin:0 0 8px;font-size:18px;">Hoş Geldiniz, ${String(payload.customer?.name || '').replace(/[<>"']/g, '')}!</h2>
    <p style="color:#94a3b8;font-size:13px;margin:0 0 16px;">Giriş doğrulandı. Mağaza ekranına aktarılıyorsunuz...</p>
    <button onclick="tryClose()" style="padding:10px 18px;border-radius:10px;border:none;background:#2563eb;color:#fff;font-weight:bold;cursor:pointer;font-size:13px;">Pencereyi Kapat / Mağazaya Dön</button>
  </div>
  <script>
    function tryClose() {
      try { window.close(); } catch(e) {}
    }
    (function() {
      var data = ${safeJson};
      var targetOrigin = ${safeTargetOrigin};
      var redirectUrl = ${safeRedirectUrl};

      // 1. BroadcastChannel across all contexts on same origin
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          var bc = new BroadcastChannel('lookprice_customer_oauth');
          bc.postMessage(data);
          bc.close();
        }
      } catch (e) {}

      // 2. LocalStorage sync for same origin
      try {
        localStorage.setItem('lookprice_social_auth_sync', JSON.stringify({ data: data, ts: Date.now() }));
      } catch (e) {}

      // 3. Post to opener if accessible, and redirect opener window to target URL
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(data, "*");
          try {
            if (window.opener.location) {
              window.opener.location.href = redirectUrl;
            }
          } catch(e) {}
          setTimeout(function() { window.close(); }, 350);
          return;
        }
      } catch (e) {}

      // 4. If window.opener is NOT accessible:
      // If this is a small popup window, DO NOT load the entire website into the popup!
      // Attempt to close, or let the user click the Close button.
      // Only redirect if this is already a full-size top-level window.
      var isSmallPopup = window.innerWidth <= 700 || window.name.indexOf('oauth') !== -1;
      if (!isSmallPopup && window === window.top) {
        window.location.replace(redirectUrl);
      } else {
        setTimeout(function() { window.close(); }, 700);
      }
    })();
  </script>
</body>
</html>`;
}

function resolveRequestBaseUrl(req: express.Request): string {
  let protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
  if (typeof protocol === "string" && protocol.includes(",")) {
    protocol = protocol.split(",")[0].trim();
  }
  const rawHost = req.headers["x-forwarded-host"] || req.get("host") || "lookprice.net";
  let host = Array.isArray(rawHost) ? rawHost[0] : String(rawHost);
  if (host.includes(",")) host = host.split(",")[0].trim();
  if (!host.includes("localhost") && !host.startsWith("127.0.0.1")) {
    protocol = "https";
  }
  return `${protocol}://${host}`;
}

/**
 * Canonical Platform OAuth Bridge Base URL.
 * Ensures custom store domains (e.g. gapbilisim.com) ALWAYS route OAuth callbacks through
 * the single whitelisted platform origin (https://lookprice.net on production, or APP_URL on preview),
 * permanently preventing redirect_uri_mismatch errors across all multi-tenant domains.
 */
export function resolveCanonicalPlatformOAuthBaseUrl(req: express.Request): string {
  if (process.env.OAUTH_CANONICAL_BASE_URL?.trim()) {
    return process.env.OAUTH_CANONICAL_BASE_URL.trim().replace(/\/+$/, "");
  }
  const rawHost = String(req.headers["x-forwarded-host"] || req.get("host") || "").split(",")[0].trim().toLowerCase();
  if (rawHost.includes("localhost") || rawHost.startsWith("127.0.0.1")) {
    return resolveRequestBaseUrl(req);
  }
  if (rawHost.endsWith(".run.app")) {
    if (process.env.APP_URL?.trim()) {
      return process.env.APP_URL.trim().replace(/\/+$/, "");
    }
    return `https://${rawHost}`;
  }
  // Any production host (lookprice.net OR ANY custom tenant domain like gapbilisim.com) -> canonical lookprice.net bridge
  return "https://lookprice.net";
}

export function resolveCanonicalGoogleCustomerRedirectUri(req: express.Request): string {
  if (process.env.GOOGLE_REDIRECT_URI?.trim()) {
    return process.env.GOOGLE_REDIRECT_URI.trim();
  }
  return `${resolveCanonicalPlatformOAuthBaseUrl(req)}/api/google-drive/callback`;
}

async function validateAllowedCustomerReturnOrigin(storeId: number, rawOrigin: string, req: express.Request): Promise<string> {
  const fallback = resolveRequestBaseUrl(req);
  if (!rawOrigin) return fallback;
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
      return fallback;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'lookprice.net' ||
      host.endsWith('.lookprice.net') ||
      host === 'enrakipsiz.com' ||
      host.endsWith('.enrakipsiz.com') ||
      host.endsWith('.run.app') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return parsed.origin;
    }
    // Check if the origin matches the store's registered custom_domain
    const sRes = await pool.query("SELECT custom_domain FROM stores WHERE id = $1 LIMIT 1", [storeId]);
    const customDomain = String(sRes.rows[0]?.custom_domain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
    const normalizedHost = host.replace(/^www\./, '');
    if (customDomain && normalizedHost === customDomain) {
      return parsed.origin;
    }
  } catch {}
  return fallback;
}

export async function getPlatformSocialOAuthConfig() {
  let dbCfg: any = {};
  let dbClientId = "";
  let dbClientSecret = "";
  try {
    const res = await pool.query(
      "SELECT client_id, client_secret, config FROM integrator_configs WHERE marketplace = 'platform_social_oauth' ORDER BY id DESC LIMIT 1"
    );
    if (res.rows[0]) {
      dbClientId = String(res.rows[0].client_id || "").trim();
      dbClientSecret = String(res.rows[0].client_secret || "").trim();
      dbCfg = typeof res.rows[0].config === "string" ? JSON.parse(res.rows[0].config) : (res.rows[0].config || {});
    }
  } catch {}

  let googleClientId = String(dbCfg.google_client_id || dbClientId || process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID || "").trim();
  let googleClientSecret = String(dbCfg.google_client_secret || dbClientSecret || process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET || "").trim();

  if (!googleClientId || !googleClientSecret) {
    try {
      const icRes = await pool.query(
        "SELECT client_id, client_secret FROM integrator_configs WHERE marketplace = 'google_drive_5tb' ORDER BY id DESC LIMIT 1"
      );
      if (icRes.rows[0]) {
        googleClientId = googleClientId || String(icRes.rows[0].client_id || "").trim();
        googleClientSecret = googleClientSecret || String(icRes.rows[0].client_secret || "").trim();
      }
    } catch {}
  }

  const facebookAppId = String(dbCfg.facebook_app_id || process.env.FACEBOOK_APP_ID || "").trim();
  const facebookAppSecret = String(dbCfg.facebook_app_secret || process.env.FACEBOOK_APP_SECRET || "").trim();

  return {
    google_enabled: dbCfg.google_enabled !== false,
    google_client_id: googleClientId,
    google_client_secret: googleClientSecret,
    facebook_enabled: Boolean(facebookAppId && facebookAppSecret) && dbCfg.facebook_enabled !== false,
    facebook_app_id: facebookAppId,
    facebook_app_secret: facebookAppSecret,
    whatsapp_cloud_enabled: Boolean(dbCfg.whatsapp_cloud_enabled),
    whatsapp_phone_number_id: String(dbCfg.whatsapp_phone_number_id || "").trim(),
    whatsapp_business_account_id: String(dbCfg.whatsapp_business_account_id || "").trim(),
    whatsapp_access_token: String(dbCfg.whatsapp_access_token || "").trim()
  };
}

export async function getStoreSocialAuthCredentials(storeId: number | string) {
  let storeBranding: any = {};
  try {
    const sRes = await pool.query("SELECT branding FROM stores WHERE id = $1 LIMIT 1", [Number(storeId)]);
    storeBranding = sRes.rows[0]?.branding || {};
    if (typeof storeBranding === 'string') storeBranding = JSON.parse(storeBranding);
  } catch {}
  const sl = storeBranding?.social_login_settings || {};
  const platformCfg = await getPlatformSocialOAuthConfig();

  const hasCustomGoogle = Boolean(sl.google_client_id && sl.google_client_secret);
  const hasCustomFacebook = Boolean(sl.facebook_app_id && sl.facebook_app_secret);

  const googleClientId = (hasCustomGoogle ? sl.google_client_id : platformCfg.google_client_id || "").trim();
  const googleClientSecret = (hasCustomGoogle ? sl.google_client_secret : platformCfg.google_client_secret || "").trim();
  const facebookAppId = (hasCustomFacebook ? sl.facebook_app_id : platformCfg.facebook_app_id || "").trim();
  const facebookAppSecret = (hasCustomFacebook ? sl.facebook_app_secret : platformCfg.facebook_app_secret || "").trim();

  return {
    google_enabled: sl.google_enabled !== false && platformCfg.google_enabled !== false && Boolean(googleClientId && googleClientSecret),
    google_client_id: googleClientId,
    google_client_secret: googleClientSecret,
    has_custom_google: hasCustomGoogle,
    facebook_enabled: sl.facebook_enabled !== false && platformCfg.facebook_enabled !== false && Boolean(facebookAppId && facebookAppSecret),
    facebook_app_id: facebookAppId,
    facebook_app_secret: facebookAppSecret,
    has_custom_facebook: hasCustomFacebook
  };
}

// Customer Social OAuth Step 1: Get Provider OAuth URL (Centralized Multi-Domain Bridge)
router.get("/customers/oauth/:provider/url", async (req, res) => {
  try {
    const provider = String(req.params.provider || '').toLowerCase();
    const storeId = Number(req.query.storeId || 0);
    if (!storeId) return res.status(400).json({ error: "storeId is required" });

    const requestedMode = String(req.query.mode || '').toLowerCase() === 'popup' ? 'popup' : 'redirect';
    const creds = await getStoreSocialAuthCredentials(storeId);
    const requestBaseUrl = resolveRequestBaseUrl(req);
    const canonicalBaseUrl = resolveCanonicalPlatformOAuthBaseUrl(req);
    const allowedOrigin = await validateAllowedCustomerReturnOrigin(storeId, String(req.query.origin || ''), req);
    const rawReturnPath = String(req.query.returnPath || '/');
    const safeReturnPath = rawReturnPath.startsWith('/') && !rawReturnPath.startsWith('//') ? rawReturnPath : '/';

    if (provider === "google") {
      if (!creds.google_enabled || !creds.google_client_id || !creds.google_client_secret) {
        return res.status(400).json({ error: "Google ile giriş şu anda aktif değil." });
      }
      const redirectUri = creds.has_custom_google
        ? `${requestBaseUrl}/api/public/customers/oauth/google/callback`
        : resolveCanonicalGoogleCustomerRedirectUri(req);

      const stateToken = signCustomerOAuthState('customer_google_auth', {
        storeId,
        origin: allowedOrigin,
        returnPath: safeReturnPath,
        mode: requestedMode,
        ts: Date.now()
      });

      const params = new URLSearchParams({
        client_id: creds.google_client_id,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        access_type: "online",
        prompt: "select_account",
        state: stateToken
      });
      return res.json({
        mode: requestedMode,
        provider: "google",
        url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        redirectUri
      });
    }

    if (provider === "facebook") {
      if (!creds.facebook_enabled || !creds.facebook_app_id || !creds.facebook_app_secret) {
        return res.status(400).json({ error: "Facebook ile giriş henüz aktif değil." });
      }
      const redirectUri = creds.has_custom_facebook
        ? `${requestBaseUrl}/api/public/customers/oauth/facebook/callback`
        : `${canonicalBaseUrl}/api/public/customers/oauth/facebook/callback`;

      const stateToken = signCustomerOAuthState('customer_fb_auth', {
        storeId,
        origin: allowedOrigin,
        returnPath: safeReturnPath,
        mode: requestedMode,
        ts: Date.now()
      });

      const params = new URLSearchParams({
        client_id: creds.facebook_app_id,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "email,public_profile",
        state: stateToken
      });
      return res.json({
        mode: requestedMode,
        provider: "facebook",
        url: `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`,
        redirectUri
      });
    }

    return res.status(400).json({ error: "Desteklenmeyen sağlayıcı." });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Customer Social OAuth Step 2: Callback Handler for Google & Facebook OAuth
router.get(["/customers/oauth/:provider/callback", "/customers/oauth/:provider/callback/"], async (req, res) => {
  try {
    const provider = String(req.params.provider || '').toLowerCase();
    const code = String(req.query.code || '');
    const rawState = String(req.query.state || '');
    const verifiedState = verifyCustomerOAuthState(rawState);

    if (!code || !verifiedState || !verifiedState.payload.storeId) {
      return res.status(400).send("Eksik veya geçersiz OAuth güvenlik parametresi (code / state).");
    }

    const { storeId, origin, returnPath, mode } = verifiedState.payload;
    const creds = await getStoreSocialAuthCredentials(storeId);
    const requestBaseUrl = resolveRequestBaseUrl(req);
    const canonicalBaseUrl = resolveCanonicalPlatformOAuthBaseUrl(req);
    const targetOrigin = await validateAllowedCustomerReturnOrigin(storeId, origin, req);

    if (provider === "google") {
      const redirectUri = creds.has_custom_google
        ? `${requestBaseUrl}/api/public/customers/oauth/google/callback`
        : resolveCanonicalGoogleCustomerRedirectUri(req);

      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: creds.google_client_id,
          client_secret: creds.google_client_secret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        }).toString()
      });
      const tokenData: any = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || "Google token alınamadı.");
      }

      const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const userData: any = await userRes.json();
      const authResult = await upsertSocialCustomerAndSignJwt({
        storeId,
        provider: "google",
        email: userData.email,
        name: userData.given_name || userData.name || "",
        surname: userData.family_name || "",
        avatar_url: userData.picture || "",
        social_id: String(userData.id || "")
      });
      const handoffCode = createCustomerOAuthHandoffCode({
        provider: "google",
        token: authResult.token,
        customer: authResult.customer,
        storeId
      });
      const handoffRedirectUrl = buildCustomerHandoffRedirectUrl(targetOrigin, returnPath, handoffCode);

      // Direct Web Redirect Flow: Standard for web storefronts - redirect directly back to store website
      if (mode !== 'popup') {
        return res.redirect(handoffRedirectUrl);
      }

      return res.send(renderCustomerSocialAuthPopupHtml({
        provider: "google",
        ...authResult,
        targetOrigin,
        handoffRedirectUrl
      }));
    }

    if (provider === "facebook") {
      const redirectUri = creds.has_custom_facebook
        ? `${requestBaseUrl}/api/public/customers/oauth/facebook/callback`
        : `${canonicalBaseUrl}/api/public/customers/oauth/facebook/callback`;

      const tokenUrl = `https://graph.facebook.com/v19.0/oauth/access_token?${new URLSearchParams({
        client_id: creds.facebook_app_id,
        client_secret: creds.facebook_app_secret,
        redirect_uri: redirectUri,
        code
      }).toString()}`;
      const tokenRes = await fetch(tokenUrl);
      const tokenData: any = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error?.message || "Facebook token alınamadı.");
      }

      const profileUrl = `https://graph.facebook.com/me?fields=id,name,first_name,last_name,email,picture.type(large)&access_token=${encodeURIComponent(tokenData.access_token)}`;
      const profileRes = await fetch(profileUrl);
      const profileData: any = await profileRes.json();
      const fbEmail = profileData.email || `fb_${profileData.id}@facebook-user.lookprice.net`;

      const authResult = await upsertSocialCustomerAndSignJwt({
        storeId,
        provider: "facebook",
        email: fbEmail,
        name: profileData.first_name || profileData.name || "Facebook",
        surname: profileData.last_name || "",
        avatar_url: profileData.picture?.data?.url || "",
        social_id: String(profileData.id || "")
      });
      const handoffCode = createCustomerOAuthHandoffCode({
        provider: "facebook",
        token: authResult.token,
        customer: authResult.customer,
        storeId
      });
      const handoffRedirectUrl = buildCustomerHandoffRedirectUrl(targetOrigin, returnPath, handoffCode);

      // Direct Web Redirect Flow: Standard for web storefronts - redirect directly back to store website
      if (mode !== 'popup') {
        return res.redirect(handoffRedirectUrl);
      }

      return res.send(renderCustomerSocialAuthPopupHtml({
        provider: "facebook",
        ...authResult,
        targetOrigin,
        handoffRedirectUrl
      }));
    }

    return res.status(400).send("Desteklenmeyen sağlayıcı.");
  } catch (e: any) {
    console.error("Customer Social OAuth Callback Error:", e);
    const safeMsg = String(e.message || 'Bilinmeyen hata').replace(/[<>"'&]/g, '');
    return res.status(500).send(`<html><body style="font-family:sans-serif;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;"><div style="text-align:center;padding:24px;background:#1e293b;border-radius:16px;max-width:380px;"><h3>Giriş Tamamlanamadı</h3><p style="color:#cbd5e1;font-size:13px;">${safeMsg}</p><button onclick="window.close()" style="padding:8px 16px;border-radius:8px;border:none;background:#3b82f6;color:#fff;cursor:pointer;">Kapat</button></div></body></html>`);
  }
});

// Customer Social OAuth Step 3: Exchange Single-Use Opaque Handoff Code (Mobile & Cross-Domain Fallback)
router.post("/customers/oauth/exchange", async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim();
    const entry = consumeCustomerOAuthHandoffCode(code);
    if (!entry) {
      return res.status(400).json({ error: "Oturum doğrulama kodunun süresi dolmuş veya zaten kullanılmış. Lütfen tekrar giriş yapın." });
    }
    return res.json({
      success: true,
      provider: entry.provider,
      token: entry.token,
      customer: entry.customer
    });
  } catch (e: any) {
    return res.status(400).json({ error: e.message || "Oturum doğrulaması başarısız." });
  }
});

// Customer Social Auth Direct Endpoint (Requires cryptographically verified Google ID Token)
router.post("/customers/social-auth", async (req, res) => {
  try {
    const { storeId, provider, credential } = req.body;
    if (!storeId) {
      return res.status(400).json({ error: "Mağaza bilgisi (storeId) eksik." });
    }
    const cleanProvider: 'google' | 'facebook' = String(provider || 'google').toLowerCase() === 'facebook' ? 'facebook' : 'google';

    if (cleanProvider !== 'google' || !credential || typeof credential !== 'string') {
      return res.status(400).json({ error: "Lütfen Google veya Facebook OAuth penceresi üzerinden doğrulama yapın." });
    }

    const creds = await getStoreSocialAuthCredentials(storeId);
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    const decoded: any = await verifyRes.json();
    if (!verifyRes.ok || !decoded?.email || decoded.email_verified === 'false') {
      return res.status(401).json({ error: "Google kimlik belirteci doğrulanamadı." });
    }
    if (creds.google_client_id && decoded.aud && decoded.aud !== creds.google_client_id) {
      return res.status(401).json({ error: "Google uygulama kimliği eşleşmedi." });
    }

    const result = await upsertSocialCustomerAndSignJwt({
      storeId,
      provider: 'google',
      email: String(decoded.email || '').trim(),
      name: String(decoded.given_name || decoded.name || '').trim(),
      surname: String(decoded.family_name || '').trim(),
      avatar_url: String(decoded.picture || '').trim(),
      social_id: String(decoded.sub || '').trim()
    });

    res.json({ success: true, ...result });
  } catch (e: any) {
    console.error("POST /customers/social-auth error:", e);
    res.status(400).json({ error: e.message || "Sosyal hesap girişi başarısız." });
  }
});

// Customer Middleware
const authenticateCustomer = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.type !== 'customer') throw new Error("Invalid token type");
    req.customer = decoded;
    next();
  } catch (e) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// Customer: Cross-Device Favorites Persistence
router.get("/customers/favorites", authenticateCustomer, async (req: any, res) => {
  try {
    await ensureCustomerSocialAndFavoritesColumns();
    const result = await pool.query("SELECT favorites FROM customers WHERE id = $1", [req.customer.id]);
    const favs = result.rows[0]?.favorites;
    res.json({ favorites: Array.isArray(favs) ? favs : [] });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/customers/favorites/sync", authenticateCustomer, async (req: any, res) => {
  try {
    await ensureCustomerSocialAndFavoritesColumns();
    const incoming = Array.isArray(req.body?.favorites) ? req.body.favorites.map((id: any) => String(id)) : [];
    const uniqueFavs = Array.from(new Set(incoming));
    await pool.query("UPDATE customers SET favorites = $1::jsonb WHERE id = $2", [JSON.stringify(uniqueFavs), req.customer.id]);
    res.json({ success: true, favorites: uniqueFavs });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Customer: Profile
router.get("/customers/profile", authenticateCustomer, async (req: any, res) => {
  try {
    const result = await pool.query("SELECT id, email, full_name as name, surname, phone, address, country, city, tc_id, tax_number, tax_office, company_title, is_corporate, marketing_email, marketing_sms FROM customers WHERE id = $1", [req.customer.id]);
    res.json(result.rows[0]);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

router.put("/customers/profile", authenticateCustomer, async (req: any, res) => {
  const { name, surname, phone, address, country, city, tc_id, tax_number, tax_office, company_title, is_corporate, marketing_email, marketing_sms } = req.body;
  try {
    const rawName = String(name || '').trim();
    const rawSurname = String(surname || '').trim();
    let firstNameVal = rawName;
    let surnameVal = rawSurname;

    if (!surnameVal && rawName.includes(' ')) {
      const parts = rawName.split(' ');
      surnameVal = parts.pop() || '';
      firstNameVal = parts.join(' ');
    }

    const fullNameVal = [firstNameVal, surnameVal].filter(Boolean).join(' ').trim() || rawName;
    const finalTcId = (tc_id || tax_number || '').trim();

    const result = await pool.query(
      `UPDATE customers SET 
         full_name = $1, name = $2, surname = $3, phone = $4, address = $5, country = $6, city = $7, 
         tc_id = $8, tax_number = $9, tax_office = $10, company_title = $11, is_corporate = $12, 
         marketing_email = $13, marketing_sms = $14 
       WHERE id = $15 
       RETURNING id, email, full_name as name, full_name, surname, phone, address, country, city, tc_id, tax_number, tax_office, company_title, is_corporate, marketing_email, marketing_sms`,
      [fullNameVal, firstNameVal, surnameVal, phone, address, country, city, finalTcId, finalTcId, tax_office || '', company_title || '', is_corporate === true || is_corporate === 'true', marketing_email === true || marketing_email === 'true', marketing_sms === true || marketing_sms === 'true', req.customer.id]
    );
    res.json({ success: true, customer: result.rows[0] });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Customer: Orders
router.get("/customers/orders", authenticateCustomer, async (req: any, res) => {
  try {
    const custRes = await pool.query("SELECT id, email, phone, store_id FROM customers WHERE id = $1", [req.customer.id]);
    const cust = custRes.rows[0];
    const storeId = req.customer.storeId || cust?.store_id;
    const custPhone = (cust?.phone || '').trim();
    const custPhoneLast10 = normalizePhoneLast10(custPhone);

    const result = await pool.query(
      `SELECT s.*,
        COALESCE(NULLIF(TRIM(s.shipping_carrier), ''), '') AS resolved_shipping_carrier,
        COALESCE(
          (SELECT json_agg(si.*) FROM sale_items si WHERE si.sale_id = s.id),
          '[]'::json
        ) as items,
        COALESCE((SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id), 0) as items_count
       FROM sales s 
       WHERE (
         s.customer_id = $1
         OR (
           s.store_id = $2
           AND (
             ($3::text != '' AND s.customer_phone = $3)
             OR (LENGTH($4::text) >= 10 AND RIGHT(REGEXP_REPLACE(COALESCE(s.customer_phone, ''), '[^0-9]', '', 'g'), 10) = $4)
           )
         )
       ) AND s.status != 'checkout_initiated'
       ORDER BY s.created_at DESC`,
      [req.customer.id, storeId, custPhone, custPhoneLast10]
    );
    res.json(result.rows);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/customers/orders/:id", authenticateCustomer, async (req: any, res) => {
  try {
    const saleRes = await pool.query("SELECT * FROM sales WHERE id = $1 AND customer_id = $2 AND status != 'checkout_initiated'", [req.params.id, req.customer.id]);
    if (saleRes.rows.length === 0) return res.status(404).json({ error: "Order not found" });
    
    const itemsRes = await pool.query("SELECT * FROM sale_items WHERE sale_id = $1", [req.params.id]);
    res.json({ ...saleRes.rows[0], items: itemsRes.rows });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Customer: Returns
router.post("/returns", authenticateCustomer, async (req: any, res) => {
  const { saleId, reason, items } = req.body;
  try {
    const saleRes = await pool.query("SELECT id FROM sales WHERE id = $1 AND customer_id = $2", [saleId, req.customer.id]);
    if (saleRes.rows.length === 0) return res.status(404).json({ error: "Order not found" });

    const result = await pool.query(
      "INSERT INTO return_requests (store_id, sale_id, customer_id, reason, items, status) VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *",
      [req.customer.storeId, saleId, req.customer.id, reason, JSON.stringify(items || [])]
    );
    res.json(result.rows[0]);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

router.get("/returns", authenticateCustomer, async (req: any, res) => {
  try {
    const result = await pool.query("SELECT * FROM return_requests WHERE customer_id = $1 ORDER BY created_at DESC", [req.customer.id]);
    res.json(result.rows);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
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

// Update Public Sales to handle customer_id & bank transfer receipts
router.post("/sales", async (req, res) => {
  const { 
    storeId, items, total, currency, paymentCurrency, customerName, customerPhone, 
    customerAddress, customerDistrict, customerCity, customerCountry, customerEmail, 
    customerTcId, notes, paymentMethod, customerId, createAccount, customerPassword,
    paymentReceiptData, paymentReceiptName, selectedBankAccountId
  } = req.body;
  
  let preBranding: any = {};
  let preStoreData: any = null;

  if (!paymentMethod) {
    console.warn("POST /api/public/sales: Missing paymentMethod");
    return res.status(400).json({ error: "Lütfen bir ödeme yöntemi seçin." });
  }

  let validatedReceipt: { dataUrl: string; fileName: string } | null = null;
  try {
    validatedReceipt = validatePaymentReceiptUpload(paymentReceiptData, paymentReceiptName);
  } catch (rcptErr: any) {
    return res.status(400).json({ error: rcptErr.message });
  }

  const client = await pool.connect();
  try {
    await ensureTreasurySchema(client);

    // Ensure sales status check constraint allows checkout_initiated & payment_failed before transaction begins
    try {
      await client.query(`
        DO $$ 
        BEGIN 
          ALTER TABLE sales DROP CONSTRAINT IF EXISTS sales_status_check;
          ALTER TABLE sales ADD CONSTRAINT sales_status_check CHECK (status IN ('pending', 'processing', 'preparing', 'shipped', 'delivered', 'completed', 'cancelled', 'returned', 'checkout_initiated', 'payment_failed', 'failed', 'on_hold'));
        EXCEPTION WHEN OTHERS THEN
          NULL;
        END $$;
      `);
    } catch {}

    await client.query("BEGIN");

    // Load store payment_settings & currency_rates up front to enforce active methods, bank rules & authoritative currency conversion
    const preStoreRes = await client.query(
      "SELECT name, payment_settings, branding, default_currency, currency_rates, default_tax_rate FROM stores WHERE id = $1",
      [storeId]
    );
    preStoreData = preStoreRes.rows[0];
    if (!preStoreData) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Mağaza bulunamadı." });
    }

    try {
      preBranding = typeof preStoreData.branding === 'string'
        ? JSON.parse(preStoreData.branding)
        : (preStoreData.branding || {});
    } catch {
      preBranding = {};
    }

    let effectivePS: any = {};
    try {
      const r1 = typeof preStoreData.payment_settings === 'string' ? JSON.parse(preStoreData.payment_settings) : (preStoreData.payment_settings || {});
      const r2 = preBranding.payment_settings ? (typeof preBranding.payment_settings === 'string' ? JSON.parse(preBranding.payment_settings) : preBranding.payment_settings) : {};
      effectivePS = { ...r1, ...r2 };
    } catch {}

    let storeCurrencyRates: Record<string, any> = {};
    try {
      const crBrand = preBranding.currency_rates ? (typeof preBranding.currency_rates === 'string' ? JSON.parse(preBranding.currency_rates) : preBranding.currency_rates) : {};
      const crCol = typeof preStoreData.currency_rates === 'string'
        ? JSON.parse(preStoreData.currency_rates)
        : (preStoreData.currency_rates || {});
      storeCurrencyRates = { ...crBrand, ...crCol };
    } catch {}

    const pmLower = String(paymentMethod).toLowerCase();
    const isCardOrder = pmLower === 'credit_card' || pmLower === 'iyzico';
    const isPayoneerOrder = pmLower === 'payoneer';
    const isPayPalOrder = pmLower === 'paypal';
    const isDeferredGateway = isCardOrder || isPayoneerOrder || isPayPalOrder;
    const isBankOrder = pmLower === 'bank_transfer';
    const isCodOrder = pmLower === 'cod' || pmLower === 'cash_on_delivery';
    const isPickupOrder = pmLower === 'store_reservation';

    const cardEnabledOnStore = Boolean(
      effectivePS.iyzico_enabled ||
      effectivePS.paytr_enabled ||
      (effectivePS.credit_card_enabled !== false && effectivePS.hotel_credit_card_enabled !== false)
    );
    const bankEnabledOnStore = effectivePS.bank_transfer_enabled !== false && effectivePS.hotel_bank_transfer_enabled !== false;
    const codEnabledOnStore = effectivePS.cod_enabled !== false && effectivePS.hotel_pay_at_hotel_enabled !== false;

    if (isCardOrder && !cardEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Kredi kartı / Sanal POS ile ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isBankOrder && !bankEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Banka havalesi ile ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isCodOrder && !codEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Kapıda ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isBankOrder && effectivePS.bank_transfer_receipt_mode === 'required' && !validatedReceipt) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Bu mağazada havale siparişini tamamlamak için ödeme dekontu yüklemeniz gerekmektedir." });
    }

    let resolvedBankId: number | null = null;
    let resolvedBankName: string | null = null;
    let resolvedBankCurrency: string | null = null;
    if (isBankOrder && selectedBankAccountId && Number.isFinite(Number(selectedBankAccountId))) {
      const bankCheck = await client.query(
        `SELECT id, account_name, bank_name, currency FROM store_financial_accounts
         WHERE id = $1 AND store_id = $2 AND LOWER(COALESCE(account_type, '')) = 'bank' LIMIT 1`,
        [Number(selectedBankAccountId), storeId]
      );
      if (bankCheck.rows.length > 0) {
        resolvedBankId = Number(bankCheck.rows[0].id);
        resolvedBankName = bankCheck.rows[0].account_name || bankCheck.rows[0].bank_name || null;
        resolvedBankCurrency = normalizeCurrencyCode(bankCheck.rows[0].currency || preStoreData.default_currency || 'TRY');
      }
    }

    // Authoritative Server-Side Web Currency Conversion (never trust client-submitted rates or converted totals)
    const baseCurrency = normalizeCurrencyCode(currency || preStoreData.default_currency || 'TRY');
    const allowWebConversion = effectivePS.allow_web_currency_conversion !== false;
    const allowedPayCurrencies = new Set<string>([baseCurrency]);

    if (baseCurrency !== 'TRY' && allowWebConversion) {
      const webBankCurrRes = await client.query(
        `SELECT DISTINCT UPPER(COALESCE(currency, 'TRY')) AS currency
         FROM store_financial_accounts
         WHERE store_id = $1 AND LOWER(COALESCE(account_type, '')) = 'bank' AND COALESCE(show_on_website, FALSE) = TRUE`,
        [storeId]
      );
      for (const row of webBankCurrRes.rows) {
        if (row.currency) allowedPayCurrencies.add(normalizeCurrencyCode(row.currency));
      }
      if (resolvedBankCurrency) {
        allowedPayCurrencies.add(resolvedBankCurrency);
      }
      if (effectivePS.iyzico_enabled) {
        allowedPayCurrencies.add('TRY');
      }
    } else if (baseCurrency !== 'TRY' && isCardOrder && effectivePS.iyzico_enabled) {
      // Iyzico gateway exclusively settles in TRY; always protect foreign-base stores from 1:1 TRY under-charging
      allowedPayCurrencies.add('TRY');
    }

    const requestedPayCurr = paymentCurrency ? normalizeCurrencyCode(paymentCurrency) : null;
    let targetPayCurrency = baseCurrency;
    if (isCardOrder && effectivePS.iyzico_enabled && baseCurrency !== 'TRY') {
      targetPayCurrency = 'TRY';
    } else if (requestedPayCurr && allowedPayCurrencies.has(requestedPayCurr)) {
      targetPayCurrency = requestedPayCurr;
    } else if (isBankOrder && resolvedBankCurrency && allowedPayCurrencies.has(resolvedBankCurrency)) {
      targetPayCurrency = resolvedBankCurrency;
    }

    const rawBaseTotal = Math.round((Number(total) || 0) * 100) / 100;
    const webConversion = computeCurrencyConversion({
      baseAmount: rawBaseTotal,
      baseCurrency,
      paymentCurrency: targetPayCurrency,
      rates: storeCurrencyRates,
    });
    const effectiveTotal = webConversion.convertedAmount;
    const effectiveCurrency = webConversion.paymentCurrency;
    const effectiveExchangeRate = webConversion.accountingBasePerPay;
    const isCurrencyConverted = !webConversion.isSameCurrency && rawBaseTotal > 0;
    const priceScaleFactor = isCurrencyConverted ? (effectiveTotal / rawBaseTotal) : 1;

    const bankApprovalMode = effectivePS.bank_transfer_approval_mode === 'auto_complete_on_receipt'
      ? 'auto_complete_on_receipt'
      : 'operator_approval';

    let initialSaleStatus = 'checkout_initiated';
    let initialReceiptStatus: string | null = null;
    if (isBankOrder) {
      if (validatedReceipt) {
        initialReceiptStatus = 'uploaded';
        initialSaleStatus = bankApprovalMode === 'auto_complete_on_receipt' ? 'completed' : 'pending';
      } else {
        initialReceiptStatus = 'waiting';
        initialSaleStatus = 'pending';
      }
    } else if (isCodOrder || isPickupOrder) {
      initialSaleStatus = 'pending';
    }
    
    let finalCustomerId: number | null = null;
    let isAuthenticatedCustomer = false;

    const authHeader = req.headers.authorization?.split(" ")[1];
    if (authHeader) {
      try {
        const decoded = jwt.verify(authHeader, JWT_SECRET) as any;
        if (decoded?.id && decoded?.type === 'customer') {
          finalCustomerId = Number(decoded.id);
          isAuthenticatedCustomer = true;
        }
      } catch (e) {}
    }

    if (!isAuthenticatedCustomer && customerId) {
      const custByIdRes = await client.query(
        "SELECT id FROM customers WHERE id = $1 AND store_id = $2 LIMIT 1",
        [Number(customerId), storeId]
      );
      if (custByIdRes.rows.length > 0) {
        finalCustomerId = Number(custByIdRes.rows[0].id);
        isAuthenticatedCustomer = true;
      }
    }

    const cleanPhoneDigitsForOrder = normalizePhoneLast10(customerPhone);
    const rawQuickPassword = String(customerPassword || '').trim();
    if (!isAuthenticatedCustomer && cleanPhoneDigitsForOrder.length < 10) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Siparişinizi ve kargonuzu takip edebilmeniz için lütfen geçerli bir cep telefonu numarası girin.",
        field: "phone"
      });
    }

    // 11-digit default VKN/TCKN assignment for individual web customers if not provided
    let effectiveTcId = (customerTcId ? String(customerTcId).trim() : '');
    if (!effectiveTcId || (effectiveTcId.length !== 10 && effectiveTcId.length !== 11)) {
      effectiveTcId = '11111111111';
    }

    const rawCustName = (customerName || '').trim() || 'Bireysel Web Müşterisi';
    const nameParts = rawCustName.split(' ');
    const surnameVal = nameParts.length > 1 ? nameParts.pop()! : '';
    const firstNameVal = nameParts.join(' ') || rawCustName;
    const fullNameVal = rawCustName;

    let issuedAuthToken: string | null = null;
    let issuedCustomerObj: any = null;

    if (isAuthenticatedCustomer && finalCustomerId) {
      const updatedCust = await client.query(
        `UPDATE customers 
         SET full_name = COALESCE(NULLIF($1, ''), full_name),
             name = COALESCE(NULLIF($2, ''), name),
             surname = COALESCE(NULLIF($3, ''), surname),
             phone = COALESCE(NULLIF($4, ''), phone),
             address = COALESCE(NULLIF($5, ''), address),
             district = COALESCE(NULLIF($6, ''), district),
             city = COALESCE(NULLIF($7, ''), city),
             country = COALESCE(NULLIF($8, ''), country),
             tc_id = COALESCE(NULLIF(tc_id, ''), $9),
             tax_number = COALESCE(NULLIF(tax_number, ''), $9)
         WHERE id = $10
         RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
        [
          fullNameVal,
          firstNameVal,
          surnameVal,
          customerPhone || '',
          customerAddress || '',
          customerDistrict || '',
          customerCity || '',
          customerCountry || '',
          effectiveTcId,
          finalCustomerId
        ]
      );
      if (updatedCust.rows[0]) {
        issuedCustomerObj = updatedCust.rows[0];
        issuedAuthToken = jwt.sign(
          { id: finalCustomerId, storeId: Number(storeId), type: 'customer' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
      }
    } else if (customerEmail || customerPhone) {
      let existingCustomer = null;
      if (cleanPhoneDigitsForOrder.length >= 10) {
        existingCustomer = await client.query(
          `SELECT id, full_name, name, surname, email, phone, password, address, district, city, country, tc_id, is_corporate
           FROM customers
           WHERE store_id = $1
             AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), 10) = $2
           ORDER BY CASE WHEN password IS NOT NULL AND password NOT IN ('', 'no_password_guest', 'guest_checkout_no_password', 'marketplace_user') THEN 0 ELSE 1 END, id DESC
           LIMIT 1`,
          [storeId, cleanPhoneDigitsForOrder]
        );
      }
      if ((!existingCustomer || existingCustomer.rows.length === 0) && customerEmail) {
        existingCustomer = await client.query(
          "SELECT id, full_name, name, surname, email, phone, password, address, district, city, country, tc_id, is_corporate FROM customers WHERE LOWER(email) = LOWER($1) AND store_id = $2 LIMIT 1",
          [customerEmail.trim(), storeId]
        );
      }

      if (existingCustomer && existingCustomer.rows.length > 0) {
        const existingRow = existingCustomer.rows[0];
        finalCustomerId = existingRow.id;
        if (!isGuestPasswordHash(existingRow.password)) {
          // Existing customer account found by phone/email: update contact & address fields and link order without blocking checkout
          const shouldUpdatePassword = rawQuickPassword.length >= 4;
          const nextHashedPwd = shouldUpdatePassword ? await bcrypt.hash(rawQuickPassword, 10) : existingRow.password;
          const upd = await client.query(
            `UPDATE customers 
             SET password = $1,
                 full_name = COALESCE(NULLIF($2, ''), full_name),
                 name = COALESCE(NULLIF($3, ''), name),
                 surname = COALESCE(NULLIF($4, ''), surname),
                 phone = COALESCE(NULLIF($5, ''), phone),
                 address = COALESCE(NULLIF($6, ''), address),
                 district = COALESCE(NULLIF($7, ''), district),
                 city = COALESCE(NULLIF($8, ''), city),
                 country = COALESCE(NULLIF($9, ''), country),
                 tc_id = COALESCE(NULLIF(tc_id, ''), $10),
                 tax_number = COALESCE(NULLIF(tax_number, ''), $10)
             WHERE id = $11
             RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
            [
              nextHashedPwd,
              fullNameVal,
              firstNameVal,
              surnameVal,
              customerPhone || '',
              customerAddress || '',
              customerDistrict || '',
              customerCity || '',
              customerCountry || '',
              effectiveTcId,
              finalCustomerId
            ]
          );
          issuedCustomerObj = upd.rows[0] || existingRow;
        } else {
          // Upgrade legacy guest row into a password-protected account
          const effectivePassword = rawQuickPassword.length >= 4 ? rawQuickPassword : (cleanPhoneDigitsForOrder.slice(-6) || '123456');
          const hashedPwd = await bcrypt.hash(effectivePassword, 10);
          const upd = await client.query(
            `UPDATE customers 
             SET password = $1,
                 full_name = COALESCE(NULLIF($2, ''), full_name),
                 name = COALESCE(NULLIF($3, ''), name),
                 surname = COALESCE(NULLIF($4, ''), surname),
                 phone = COALESCE(NULLIF($5, ''), phone),
                 email = COALESCE(NULLIF($6, ''), email),
                 address = COALESCE(NULLIF($7, ''), address),
                 district = COALESCE(NULLIF($8, ''), district),
                 city = COALESCE(NULLIF($9, ''), city),
                 country = COALESCE(NULLIF($10, ''), country),
                 tc_id = COALESCE(NULLIF(tc_id, ''), $11),
                 tax_number = COALESCE(NULLIF(tax_number, ''), $11)
             WHERE id = $12
             RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
            [
              hashedPwd,
              fullNameVal,
              firstNameVal,
              surnameVal,
              customerPhone || '',
              (customerEmail || '').trim().toLowerCase(),
              customerAddress || '',
              customerDistrict || '',
              customerCity || '',
              customerCountry || '',
              effectiveTcId,
              finalCustomerId
            ]
          );
          issuedCustomerObj = upd.rows[0] || existingRow;
        }
      } else {
        const effectiveCustomerEmail = (customerEmail && customerEmail.trim().toLowerCase()) || `tel_${storeId}_${cleanPhoneDigitsForOrder || Date.now()}@customer.lookprice.local`;
        const effectivePassword = rawQuickPassword.length >= 4 ? rawQuickPassword : (cleanPhoneDigitsForOrder.slice(-6) || '123456');
        const hashedPwd = await bcrypt.hash(effectivePassword, 10);
        const newCustomer = await client.query(
          `INSERT INTO customers (store_id, full_name, name, surname, email, password, phone, address, district, city, country, tax_number, tc_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
           RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
          [storeId, fullNameVal, firstNameVal, surnameVal, effectiveCustomerEmail, hashedPwd, customerPhone || '', customerAddress || '', customerDistrict || '', customerCity || '', customerCountry || 'Türkiye', effectiveTcId, effectiveTcId]
        );
        finalCustomerId = newCustomer.rows[0]?.id;
        issuedCustomerObj = newCustomer.rows[0] || null;
      }

      if (finalCustomerId && issuedCustomerObj) {
        issuedAuthToken = jwt.sign(
          { id: finalCustomerId, storeId: Number(storeId), type: 'customer' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
      }
    }

    // Never create Company (Cari Hesap), deduct stock, or issue a WEB invoice before online gateway payment is verified
    let finalCompanyId: number | null = null;

    const conversionNote = isCurrencyConverted
      ? `Orijinal Sepet: ${rawBaseTotal.toFixed(2)} ${baseCurrency} | Ödeme: ${effectiveTotal.toFixed(2)} ${effectiveCurrency} (Kur: 1 ${webConversion.quoteLeftCode} = ${webConversion.activeDisplayRate.toFixed(2)} ${webConversion.quoteRightCode})`
      : '';

    const orderNotes = [
      notes || '',
      conversionNote,
      customerEmail ? `E-posta: ${customerEmail}` : '',
      customerDistrict ? `İlçe: ${customerDistrict}` : '',
      customerCity ? `İl: ${customerCity}` : '',
      customerCountry ? `Ülke: ${customerCountry}` : ''
    ].filter(Boolean).join(' | ');

    // Seal any prior abandoned 'checkout_initiated' attempt for this customer/store so it is permanently closed as 'payment_failed'
    // and can NEVER be reused — the new checkout below always generates a brand-new order code (saleId).
    const cleanPhoneForSeal = String(customerPhone || '').trim();
    const cleanEmailForSeal = String(customerEmail || '').trim().toLowerCase();
    if (finalCustomerId || cleanPhoneForSeal || cleanEmailForSeal) {
      await client.query(
        `UPDATE sales
         SET status = 'payment_failed',
             notes = COALESCE(notes, '') || ' | [Müşteri sepete dönüp yeni sipariş başlattı]'
         WHERE store_id = $1
           AND status = 'checkout_initiated'
           AND (
             ($2::int IS NOT NULL AND customer_id = $2)
             OR ($3::text != '' AND customer_phone = $3)
             OR ($4::text != '' AND LOWER(COALESCE(notes, '')) LIKE '%' || $4 || '%')
           )`,
        [storeId, finalCustomerId || null, cleanPhoneForSeal, cleanEmailForSeal]
      );
    }

    const saleExchangeRate = isCurrencyConverted && rawBaseTotal > 0
      ? Number((effectiveTotal / rawBaseTotal).toFixed(6))
      : (baseCurrency !== 'TRY' && Number(storeCurrencyRates?.[baseCurrency]) > 0 ? Number(storeCurrencyRates[baseCurrency]) : 1);

    const saleRes = await client.query(
      `INSERT INTO sales (
        store_id, total_amount, currency, exchange_rate, customer_name, customer_phone, customer_address,
        customer_district, customer_city, customer_country,
        base_currency, original_total, payment_currency, payment_amount,
        notes, payment_method, status, customer_id, company_id,
        payment_receipt_url, payment_receipt_name, payment_receipt_status, payment_receipt_uploaded_at,
        selected_bank_account_id, selected_bank_account_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25) RETURNING id`,
      [
        storeId,
        rawBaseTotal,
        baseCurrency,
        saleExchangeRate,
        fullNameVal,
        customerPhone || '',
        customerAddress || '',
        customerDistrict || null,
        customerCity || null,
        customerCountry || 'Türkiye',
        baseCurrency,
        rawBaseTotal,
        effectiveCurrency,
        effectiveTotal,
        orderNotes,
        paymentMethod,
        initialSaleStatus,
        finalCustomerId || null,
        null,
        validatedReceipt?.dataUrl || null,
        validatedReceipt?.fileName || null,
        initialReceiptStatus,
        validatedReceipt ? new Date().toISOString() : null,
        resolvedBankId,
        resolvedBankName
      ]
    );
    const saleId = saleRes.rows[0].id;

    if (!items || !Array.isArray(items)) {
      throw new Error("Sipariş içeriği geçersiz.");
    }

    // Resolve store default tax rate and category tax rules for accurate product VAT
    const storeDefaultTaxRate = preStoreData?.default_tax_rate != null && preStoreData?.default_tax_rate !== ''
      ? Number(preStoreData.default_tax_rate)
      : (preBranding?.default_tax_rate != null && preBranding?.default_tax_rate !== ''
        ? Number(preBranding.default_tax_rate)
        : 20);
    const categoryTaxRules = Array.isArray(preBranding?.category_tax_rules) ? preBranding.category_tax_rules : [];

    // Prepare line items in baseCurrency (e.g. USD) so order & invoice stay in product/base currency
    const convertedItems = items.map((item: any) => {
      const qty = Number(item.quantity || 1);
      const baseUnit = Number(item.price || 0);
      const baseLineTotal = Math.round(baseUnit * qty * 100) / 100;
      const paidUnitPrice = isCurrencyConverted
        ? Math.round(baseUnit * priceScaleFactor * 100) / 100
        : baseUnit;
      const paidLineTotal = Math.round(paidUnitPrice * qty * 100) / 100;
      return { ...item, _qty: qty, _unitPrice: paidUnitPrice, _lineTotal: paidLineTotal, _baseUnit: baseUnit, _baseLineTotal: baseLineTotal };
    });

    if (isCurrencyConverted && convertedItems.length > 0 && effectiveTotal > 0) {
      const sumLines = convertedItems.reduce((s: number, it: any) => s + it._lineTotal, 0);
      const diff = Math.round((effectiveTotal - sumLines) * 100) / 100;
      if (Math.abs(diff) > 0 && Math.abs(diff) <= 5) {
        const last = convertedItems[convertedItems.length - 1];
        last._lineTotal = Math.round((last._lineTotal + diff) * 100) / 100;
        last._unitPrice = last._qty > 0 ? Math.round((last._lineTotal / last._qty) * 100) / 100 : last._lineTotal;
      }
    }

    const variantSelections: Array<{ productId: number; variantId?: string | number | null; variantName?: string | null }> = [];
    for (const item of convertedItems) {
      const pId = Number(item.productId || item.id || 0);
      let resolvedTaxRate: number | null = null;

      if (pId > 0) {
        const prodTaxRes = await client.query(
          "SELECT tax_rate, category FROM products WHERE id = $1 AND store_id = $2 LIMIT 1",
          [pId, storeId]
        );
        if (prodTaxRes.rows.length > 0) {
          const pRow = prodTaxRes.rows[0];
          if (pRow.tax_rate !== null && pRow.tax_rate !== undefined && pRow.tax_rate !== '') {
            resolvedTaxRate = Number(pRow.tax_rate);
          } else if (pRow.category && categoryTaxRules.length > 0) {
            const matchedRule = categoryTaxRules.find((r: any) =>
              String(r?.category || '').trim().toLowerCase() === String(pRow.category || '').trim().toLowerCase()
            );
            if (matchedRule && matchedRule.rate !== undefined && matchedRule.rate !== null) {
              resolvedTaxRate = Number(matchedRule.rate);
            }
          }
        }
      }

      if (resolvedTaxRate === null || isNaN(resolvedTaxRate)) {
        if (item.tax_rate !== undefined && item.tax_rate !== null && item.tax_rate !== '') {
          resolvedTaxRate = Number(item.tax_rate);
        } else {
          resolvedTaxRate = storeDefaultTaxRate;
        }
      }
      const taxRate = (!isNaN(resolvedTaxRate) && resolvedTaxRate >= 0) ? resolvedTaxRate : storeDefaultTaxRate;
      const itemTotal = item._baseLineTotal;
      const taxAmount = itemTotal - (itemTotal / (1 + taxRate / 100));

      await client.query(
        `INSERT INTO sale_items (
          sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency,
          original_unit_price, original_total_price, original_currency, branch_id, branch_name
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          saleId,
          pId > 0 ? pId : null,
          item.name || 'Bilinmeyen Ürün',
          item.barcode || '',
          item._qty,
          item._baseUnit,
          taxRate,
          taxAmount,
          itemTotal,
          baseCurrency,
          item._baseUnit,
          item._baseLineTotal,
          baseCurrency,
          item.branch_id || null,
          item.branch_name || null
        ]
      );

      if (pId > 0) {
        variantSelections.push({
          productId: pId,
          variantId: item.selected_variant_id || item.variant_id || null,
          variantName: item.selected_variant_name || item.variant_name || null
        });
      }
    }

    // Handle Payment Gateways
    const storeRes = await client.query("SELECT name, payment_settings, branding, default_currency FROM stores WHERE id = $1", [storeId]);
    const storeData = storeRes.rows[0];
    const rawPayment = storeData?.payment_settings;
    const brandingPayment = storeData?.branding?.payment_settings;

    let paymentSettings: any = {};
    if (typeof rawPayment === 'string') {
      try { paymentSettings = JSON.parse(rawPayment); } catch (e) {}
    } else if (rawPayment && typeof rawPayment === 'object') {
      paymentSettings = { ...rawPayment };
    }

    if (typeof brandingPayment === 'string') {
      try { paymentSettings = { ...paymentSettings, ...JSON.parse(brandingPayment) }; } catch (e) {}
    } else if (brandingPayment && typeof brandingPayment === 'object') {
      paymentSettings = { ...paymentSettings, ...brandingPayment };
    }

    // 1. Payoneer Integration
    if (paymentMethod === 'payoneer' && paymentSettings.payoneer_enabled) {
      const { payoneer_username, payoneer_password, payoneer_store_code, payoneer_sandbox } = paymentSettings;
      
      if (payoneer_username && payoneer_password && payoneer_store_code) {
        const baseUrl = payoneer_sandbox ? 'https://api.sandbox.checkout.payoneer.com' : 'https://api.checkout.payoneer.com';
        const auth = Buffer.from(`${payoneer_username}:${payoneer_password}`).toString('base64');
        
        const listRequest = {
          transactionId: `SALE-${saleId}-${Date.now()}`,
          country: "TR", 
          division: payoneer_store_code,
          integration: "HOSTED_CHECKOUT",
          operation: "CHARGE",
          payment: {
            amount: effectiveTotal,
            currency: effectiveCurrency,
            reference: `Order #${saleId}`
          },
          style: {
            language: "en_US"
          },
          callback: {
            returnUrl: `${req.headers.origin}/checkout/success?saleId=${saleId}`,
            cancelUrl: `${req.headers.origin}/checkout/cancel?saleId=${saleId}`,
            notificationUrl: `${req.headers.origin}/api/public/webhooks/payoneer`
          }
        };

        try {
          const response = await fetch(`${baseUrl}/api/lists`, {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${auth}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(listRequest)
          });

          const result = await response.json();
          if (result.links && result.links.redirect) {
            await client.query("COMMIT");
            return res.json({ 
              success: true, 
              saleId, 
              redirectUrl: result.links.redirect,
              paymentProvider: 'payoneer',
              payableTotal: effectiveTotal,
              payableCurrency: effectiveCurrency
            });
          }
        } catch (payoneerErr) {
          console.error("Payoneer Fetch Error:", payoneerErr);
        }
      }
    }

    // 2. Iyzico Integration (supports credit_card and iyzico)
    const isIyzico = paymentMethod === 'iyzico' || paymentMethod === 'credit_card';
    if (isIyzico) {
      await client.query("COMMIT");
      return res.json({ 
        success: true, 
        saleId, 
        paymentProvider: 'iyzico',
        initializeUrl: '/api/payment/initialize',
        payableTotal: effectiveTotal,
        payableCurrency: effectiveCurrency,
        originalTotal: rawBaseTotal,
        originalCurrency: baseCurrency,
        appliedDisplayRate: webConversion.activeDisplayRate,
        quoteLeftCode: webConversion.quoteLeftCode,
        quoteRightCode: webConversion.quoteRightCode,
        ...(issuedAuthToken && issuedCustomerObj ? { authToken: issuedAuthToken, customer: issuedCustomerObj } : {})
      });
    }

    // 3. PayPal Integration
    if (paymentMethod === 'paypal' && paymentSettings.paypal_enabled) {
      const { paypal_client_id, paypal_secret, paypal_sandbox } = paymentSettings;
      if (paypal_client_id && paypal_secret) {
        try {
          const accessToken = await getPayPalAccessToken(paypal_client_id, paypal_secret, paypal_sandbox);
          const baseUrl = paypal_sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
          
          const paypalRequest = {
            intent: "CAPTURE",
            purchase_units: [{
              reference_id: saleId.toString(),
              amount: {
                currency_code: effectiveCurrency,
                value: effectiveTotal.toString()
              }
            }],
            application_context: {
              return_url: `${req.headers.origin}/checkout/success?saleId=${saleId}`,
              cancel_url: `${req.headers.origin}/checkout/cancel?saleId=${saleId}`
            }
          };

          const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(paypalRequest)
          });

          const result = await response.json();
          const approveLink = result.links?.find((l: any) => l.rel === 'approve');
          
          if (approveLink) {
            await client.query("COMMIT");
            return res.json({ 
              success: true, 
              saleId, 
              redirectUrl: approveLink.href,
              paymentProvider: 'paypal',
              payableTotal: effectiveTotal,
              payableCurrency: effectiveCurrency
            });
          }
        } catch (paypalErr) {
          console.error("PayPal Fetch Error:", paypalErr);
        }
      }
    }

    if (isDeferredGateway) {
      await client.query("UPDATE sales SET status = 'payment_failed', notes = COALESCE(notes, '') || ' | [Ödeme sağlayıcısı başlatılamadı]' WHERE id = $1", [saleId]);
      await client.query("COMMIT");
      return res.status(400).json({ error: "Seçilen online ödeme sağlayıcısı şu anda başlatılamadı. Lütfen mağaza ödeme ayarlarını kontrol edin veya başka bir yöntem seçin." });
    }

    // Non-deferred order (Bank Transfer, COD, Store Reservation): execute unified cari, single stock deduction & WEB- invoice
    const autoRes = await processSaleAutomation(client, Number(saleId), Number(storeId), {
      paymentMethodOverride: paymentMethod,
      variantSelections
    });
    finalCompanyId = autoRes?.companyId || finalCompanyId;

    // If bank transfer was auto-completed on receipt upload, immediately sync bank treasury in the paid currency and close cari debt in paid currency
    if (isBankOrder && initialSaleStatus === 'completed' && effectiveTotal > 0) {
      try {
        await syncBankTransferSaleTreasury(client, {
          storeId: Number(storeId),
          saleId: Number(saleId),
          amount: effectiveTotal,
          currency: effectiveCurrency,
          customerName: fullNameVal,
          companyId: finalCompanyId || null,
          bankAccountId: resolvedBankId,
          bankAccountName: resolvedBankName,
        });
        await client.query(
          "UPDATE sales SET bank_transfer_confirmed_at = CURRENT_TIMESTAMP, payment_receipt_status = 'verified' WHERE id = $1",
          [saleId]
        );
        if (finalCompanyId) {
          const existingCreditCheck = await client.query(
            "SELECT id FROM current_account_transactions WHERE store_id = $1 AND type = 'credit' AND (sale_id = $2 OR sales_invoice_id = $3) LIMIT 1",
            [storeId, saleId, autoRes?.invoiceId || -1]
          );
          if (existingCreditCheck.rows.length === 0) {
            const crossRateVal = isCurrencyConverted && rawBaseTotal > 0 ? Number((effectiveTotal / rawBaseTotal).toFixed(6)) : 1;
            await client.query(
              `INSERT INTO current_account_transactions (
                store_id, company_id, sale_id, sales_invoice_id, type, amount, currency, exchange_rate,
                cross_currency, cross_amount, cross_rate, description, payment_method, transaction_date
              ) VALUES ($1, $2, $3, $4, 'credit', $5, $6, $7, $8, $9, $10, $11, 'bank_transfer', CURRENT_TIMESTAMP)`,
              [
                storeId,
                finalCompanyId,
                saleId,
                autoRes?.invoiceId || null,
                effectiveTotal,
                effectiveCurrency,
                crossRateVal,
                isCurrencyConverted ? baseCurrency : null,
                isCurrencyConverted ? rawBaseTotal : null,
                isCurrencyConverted ? crossRateVal : null,
                `Havale / EFT Tahsilatı: ${autoRes?.invoiceNumber || `#${saleId}`}${resolvedBankName ? ` (${resolvedBankName})` : ''}`,
              ]
            );
          }
        }
      } catch (treasuryErr) {
        console.error("Auto-completed bank transfer treasury sync warning:", treasuryErr);
      }
    }

    await client.query("COMMIT");
    res.json({
      success: true,
      saleId,
      orderStatus: initialSaleStatus,
      receiptStatus: initialReceiptStatus,
      bankTransferApprovalMode: bankApprovalMode,
      payableTotal: effectiveTotal,
      payableCurrency: effectiveCurrency,
      originalTotal: rawBaseTotal,
      originalCurrency: baseCurrency,
      appliedDisplayRate: webConversion.activeDisplayRate,
      quoteLeftCode: webConversion.quoteLeftCode,
      quoteRightCode: webConversion.quoteRightCode,
      ...(issuedAuthToken && issuedCustomerObj ? { authToken: issuedAuthToken, customer: issuedCustomerObj } : {})
    });
  } catch (e: any) {
    await client.query("ROLLBACK");
    console.error("POST /api/public/sales error:", e);
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Public: Upload payment receipt (dekont) for an existing Bank Transfer order
router.post("/sales/:id/receipt", async (req, res) => {
  try {
    await ensureTreasurySchema(pool);
    const saleId = Number(req.params.id);
    const { storeId, customerPhone, customerEmail, paymentReceiptData, paymentReceiptName, selectedBankAccountId } = req.body || {};

    if (!Number.isFinite(saleId) || saleId <= 0 || !storeId) {
      return res.status(400).json({ error: "Geçersiz sipariş bilgisi." });
    }

    let validatedReceipt: { dataUrl: string; fileName: string } | null = null;
    try {
      validatedReceipt = validatePaymentReceiptUpload(paymentReceiptData, paymentReceiptName);
    } catch (rcptErr: any) {
      return res.status(400).json({ error: rcptErr.message });
    }
    if (!validatedReceipt) {
      return res.status(400).json({ error: "Lütfen geçerli bir dekont dosyası (JPG, PNG, WEBP veya PDF) seçiniz." });
    }

    const saleRes = await pool.query(
      `SELECT id, store_id, payment_method, status, customer_phone, notes
       FROM sales WHERE id = $1 AND store_id = $2 LIMIT 1`,
      [saleId, Number(storeId)]
    );
    if (saleRes.rows.length === 0) {
      return res.status(404).json({ error: "Sipariş bulunamadı." });
    }
    const sale = saleRes.rows[0];
    if (['payment_failed', 'cancelled'].includes(String(sale.status || '').toLowerCase())) {
      return res.status(400).json({ error: "Ödemesi gerçekleşmemiş veya iptal edilmiş bir sipariş kodu tekrar kullanılamaz. Lütfen sepetinizden yeni sipariş oluşturunuz." });
    }
    if (String(sale.payment_method || '').toLowerCase() !== 'bank_transfer') {
      return res.status(400).json({ error: "Dekont yükleme yalnızca banka havalesi siparişleri için geçerlidir." });
    }

    // Verify customer ownership via phone digits or email before accepting receipt upload
    const providedPhoneDigits = String(customerPhone || "").replace(/\D/g, "").slice(-7);
    const providedEmail = String(customerEmail || "").trim().toLowerCase();
    const salePhoneDigits = String(sale.customer_phone || "").replace(/\D/g, "");
    const saleNotesLower = String(sale.notes || "").toLowerCase();
    const phoneMatch = providedPhoneDigits.length >= 7 && (salePhoneDigits.includes(providedPhoneDigits) || saleNotesLower.replace(/\D/g, "").includes(providedPhoneDigits));
    const emailMatch = providedEmail.includes("@") && saleNotesLower.includes(providedEmail);

    if (!phoneMatch && !emailMatch) {
      return res.status(403).json({ error: "Sipariş doğrulaması başarısız. Lütfen siparişte kullandığınız telefon veya e-posta bilgisini doğrulayın." });
    }

    // Check store approval mode
    const stRes = await pool.query("SELECT payment_settings, branding FROM stores WHERE id = $1", [Number(storeId)]);
    let ps: any = {};
    try {
      const r1 = typeof stRes.rows[0]?.payment_settings === 'string' ? JSON.parse(stRes.rows[0].payment_settings) : (stRes.rows[0]?.payment_settings || {});
      const r2 = typeof stRes.rows[0]?.branding?.payment_settings === 'string' ? JSON.parse(stRes.rows[0].branding.payment_settings) : (stRes.rows[0]?.branding?.payment_settings || {});
      ps = { ...r1, ...r2 };
    } catch {}

    const approvalMode = ps.bank_transfer_approval_mode === 'auto_complete_on_receipt' ? 'auto_complete_on_receipt' : 'operator_approval';
    const nextStatus = approvalMode === 'auto_complete_on_receipt' ? 'completed' : (sale.status === 'checkout_initiated' ? 'pending' : sale.status);

    let resolvedBankId: number | null = null;
    let resolvedBankName: string | null = null;
    if (selectedBankAccountId && Number.isFinite(Number(selectedBankAccountId))) {
      const bRes = await pool.query(
        `SELECT id, account_name, bank_name FROM store_financial_accounts
         WHERE id = $1 AND store_id = $2 AND LOWER(COALESCE(account_type, '')) = 'bank' LIMIT 1`,
        [Number(selectedBankAccountId), Number(storeId)]
      );
      if (bRes.rows.length > 0) {
        resolvedBankId = Number(bRes.rows[0].id);
        resolvedBankName = bRes.rows[0].account_name || bRes.rows[0].bank_name || null;
      }
    }

    await pool.query(
      `UPDATE sales
       SET payment_receipt_url = $1,
           payment_receipt_name = $2,
           payment_receipt_status = 'uploaded',
           payment_receipt_uploaded_at = CURRENT_TIMESTAMP,
           status = $3,
           selected_bank_account_id = COALESCE($4, selected_bank_account_id),
           selected_bank_account_name = COALESCE($5, selected_bank_account_name)
       WHERE id = $6 AND store_id = $7`,
      [validatedReceipt.dataUrl, validatedReceipt.fileName, nextStatus, resolvedBankId, resolvedBankName, saleId, Number(storeId)]
    );

    return res.json({
      success: true,
      saleId,
      orderStatus: nextStatus,
      receiptStatus: 'uploaded',
      bankTransferApprovalMode: approvalMode
    });
  } catch (err: any) {
    console.error("POST /api/public/sales/:id/receipt error:", err);
    return res.status(500).json({ error: err.message || "Dekont yüklenirken bir hata oluştu." });
  }
});

// Public: Registration Request
router.post("/register-request", async (req, res) => {
  const { 
    storeName, username, password, companyTitle, 
    address, phone, country, language, currency, plan, 
    uploadMethod, excelData, mapping, storeType 
  } = req.body;
  
  try {
    await pool.query(
      `INSERT INTO registration_requests 
      (store_name, username, password, company_title, address, phone, country, language, currency, plan, upload_method, excel_data, mapping, store_type) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [storeName, username, password, companyTitle, address, phone, country || 'TR', language, currency, plan, uploadMethod, JSON.stringify(excelData || []), JSON.stringify(mapping || {}), storeType || 'product']
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Public Sales Status
router.post("/sales/:id/abandon", async (req, res) => {
  const numericSaleId = Number(req.params.id);
  if (!Number.isFinite(numericSaleId) || numericSaleId <= 0) {
    return res.status(400).json({ error: "Geçersiz sipariş numarası." });
  }
  try {
    const reason = String(req.body?.reason || "Ödeme tamamlanmadan sepete dönüldü").slice(0, 200);
    await pool.query(
      `UPDATE sales
       SET status = 'payment_failed',
           notes = COALESCE(notes, '') || $1
       WHERE id = $2
         AND status = 'checkout_initiated'`,
      [` | [Sepet Ödemesi Gerçekleşmedi: ${reason}]`, numericSaleId]
    );
    return res.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/public/sales/:id/abandon error:", err?.message || err);
    return res.status(500).json({ error: "Sipariş durumu güncellenemedi." });
  }
});

router.get("/sales/:id/status", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT s.id, s.store_id, s.status, s.total_amount, s.currency, s.customer_name, s.customer_phone, s.customer_address, s.notes, s.payment_method, s.created_at,
              st.name as store_name, st.slug as store_slug, st.custom_domain
       FROM sales s
       LEFT JOIN stores st ON s.store_id = st.id
       WHERE s.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Sale not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  }
});

// Public Quotation View
router.get("/quotations/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT q.*, s.name as store_name, s.slug as store_slug, s.logo_url, s.address as store_address, s.phone as store_phone, s.email as store_email FROM quotations q JOIN stores s ON q.store_id = s.id WHERE q.id = $1", [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Quotation not found" });
    }
    
    const quotation = result.rows[0];
    const itemsResult = await pool.query("SELECT * FROM quotation_items WHERE quotation_id = $1 ORDER BY id ASC", [id]);
    quotation.items = itemsResult.rows;
    
    res.json(quotation);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Vehicle View for Signing/Reviewing
router.get("/vehicles/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT v.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
      FROM vehicles v
      JOIN stores s ON v.store_id = s.id
      WHERE v.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    res.json(result.rows[0]);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Real Estate Property View for Signing/Reviewing
router.get("/real-estate/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let result = { rows: [] as any[] };
    try {
      result = await pool.query(`
        SELECT r.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
        FROM real_estate_properties r
        JOIN stores s ON r.store_id = s.id
        WHERE r.id = $1
      `, [id]);
    } catch (err) {
      result = await pool.query(`
        SELECT r.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
        FROM real_estate r
        JOIN stores s ON r.store_id = s.id
        WHERE r.id = $1
      `, [id]);
    }
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }
    const row = result.rows[0];
    let secData = row.sector_data;
    if (typeof secData === "string") {
      try { secData = JSON.parse(secData); } catch (e) { secData = {}; }
    }
    if (!secData || typeof secData !== "object") secData = {};

    let fixturePhotos = [];
    if (row.fixture_photos) {
      if (Array.isArray(row.fixture_photos)) fixturePhotos = row.fixture_photos;
      else if (typeof row.fixture_photos === "string") {
        try { fixturePhotos = JSON.parse(row.fixture_photos); } catch (e) { fixturePhotos = []; }
      }
    }
    if ((!fixturePhotos || fixturePhotos.length === 0) && Array.isArray(secData.fixture_photos)) {
      fixturePhotos = secData.fixture_photos;
    }

    res.json({
      ...secData,
      ...row,
      kktc_region: row.kktc_region || secData.kktc_region || "",
      kktc_sub_region: row.kktc_sub_region || secData.kktc_sub_region || "",
      deposit: Number(row.deposit) > 0 ? Number(row.deposit) : (Number(secData.deposit) || 0),
      fixture_photos: fixturePhotos,
      sector_data: secData
    });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Real Estate Property Signature / Fixture Approval & Rejection Save
router.post("/real-estate/:id/sign", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      docId,
      signerRole = "buyer",
      clientName,
      clientIdentity,
      clientPhone,
      buyerIdType,
      ownerName,
      ownerPhone,
      sellerIdentity,
      sellerIdType,
      sellerSigned: reqSellerSigned,
      sellerSigningName,
      sellerSignatureImage,
      commissionRate,
      templateId,
      signatureImage,
      decision = "approved",
      rejectionReason = "",
      fixtureApproved = false,
      depositAmount,
      rentDuration,
      paymentDay,
      splitRatio,
      contractDuration,
      evictionDate,
      propertyLocation,
      isFurnishedRental,
      fixturePhotos,
      // Rental contract extra fields
      rentalPropertyDef,
      rentalUsagePurpose,
      rentalAddress,
      rentalDistrict,
      rentalTownVillage,
      rentPriceRaw,
      rentCurrency,
      rentPaymentMethod,
      rentStartDate,
      rentEndDate,
      kaporaTenant2Info,
      kaporaTenant3Info,
      kaporaTotalRentAmount,
      kaporaDuesAmount,
      kaporaCommissionAmount,
      kaporaPaidAmount,
      kaporaRemainingBalance,
      kaporaBalanceDueDate,
      // Sales contract & offer letter extra fields
      salePropertyDetails,
      kocanNo,
      paftaNo,
      adaNo,
      parselNo,
      apartmentUnitInfo,
      salePriceRaw,
      saleCurrency,
      depositDate,
      remainingAmountRaw,
      deedTransferDate,
      paymentDeadlineMonths,
      gracePeriodDays,
      taxClauseText,
      witness1Name,
      witness1Identity,
      witness2Name,
      witness2Identity,
      customClauses,
      viewingDate,
      offerPropertyDetails,
      offerPropertyNature,
      offerPrice,
      offerValidityPeriod,
      offerFreeNotes,
      salesDepositPaidAmount,
      salesDepositRemainingAmount,
      salesPaymentTerms,
      reservationDays,
      escrowDeadlineDays,
      agentAndCompany,
      authorizedPersonIdentity,
      brokerAddress,
      clientAddress,
      showingItem1Details,
      showingItem1Price,
      showingItem2Details,
      showingItem2Price,
      exclusivityIntent,
      authPropertyCategory,
      authPropertyCategoryOther,
      authServiceFeePayer,
      authServiceFeeReceiver,
      authShowingDayType,
      authShowingHours,
      authDurationDays,
      authPropertyTypeFeatures,
      authAdvancePayment,
      authAnnualIncreaseRate,
      authTenantCriteria,
      authCopiesCount
    } = req.body;

    const isSellerRole = signerRole === "seller";
    const isOwnerAuthReq = ["exclusivity_agreement", "rental_authorization", "sales_authorization"].includes(String(templateId || ""));

    if (!isSellerRole && (!clientName || (!isOwnerAuthReq && !clientIdentity) || !clientPhone)) {
      return res.status(400).json({ error: "Lütfen ad soyad ve telefon alanlarını doldurunuz." });
    }
    if (isSellerRole && !(ownerName || sellerSigningName || clientName)) {
      return res.status(400).json({ error: "Lütfen yetkili / satıcı ad soyad bilgilerini doldurunuz." });
    }

    if (!/^\d+$/.test(String(id))) {
      const nowTemp = new Date();
      const trDateTemp = `${String(nowTemp.getDate()).padStart(2, "0")}.${String(nowTemp.getMonth() + 1).padStart(
        2,
        "0"
      )}.${nowTemp.getFullYear()} ${String(nowTemp.getHours()).padStart(2, "0")}:${String(
        nowTemp.getMinutes()
      ).padStart(2, "0")}`;
      const resolvedIpTemp = String(req.headers["x-forwarded-for"] || req.ip || "127.0.0.1")
        .split(",")[0]
        .trim();
      const otpTemp = req.body.otpCode || String(Math.floor(100000 + Math.random() * 900000));
      return res.json({
        success: true,
        docId: docId || `virtual-contract-${Date.now()}`,
        contractStage: isSellerRole ? "finalized" : "buyer_signed",
        ipAddress: resolvedIpTemp,
        timestamp: trDateTemp,
        otpCode: otpTemp,
        legalSeal: `Bu sözleşme [${resolvedIpTemp}] IP adresi üzerinden [${trDateTemp}] anında [OTP Doğrulama Kodu: #${otpTemp}] ile hukuki ve değiştirilemez olarak dijital mühürlenmiştir.`
      });
    }

    let propRes = await pool.query("SELECT * FROM real_estate_properties WHERE id = $1", [id]);
    let tableName = "real_estate_properties";
    if (propRes.rows.length === 0) {
      propRes = await pool.query("SELECT * FROM real_estate WHERE id = $1", [id]);
      tableName = "real_estate";
    }

    if (propRes.rows.length === 0) {
      return res.status(404).json({ error: "Gayrimenkul bulunamadı." });
    }

    const property = propRes.rows[0];
    const existingDocs: any[] = property.documents
      ? typeof property.documents === "string"
        ? JSON.parse(property.documents)
        : property.documents
      : [];
    let existingSecData = property.sector_data;
    if (typeof existingSecData === "string") {
      try {
        existingSecData = JSON.parse(existingSecData);
      } catch (e) {
        existingSecData = {};
      }
    }
    if (!existingSecData || typeof existingSecData !== "object") existingSecData = {};

    let dbFixturePhotos: any[] = [];
    if (property.fixture_photos) {
      if (Array.isArray(property.fixture_photos)) dbFixturePhotos = property.fixture_photos;
      else if (typeof property.fixture_photos === "string") {
        try {
          dbFixturePhotos = JSON.parse(property.fixture_photos);
        } catch (e) {
          dbFixturePhotos = [];
        }
      }
    }
    if ((!dbFixturePhotos || dbFixturePhotos.length === 0) && Array.isArray(existingSecData.fixture_photos)) {
      dbFixturePhotos = existingSecData.fixture_photos;
    }
    const resolvedFixturePhotos =
      Array.isArray(fixturePhotos) && fixturePhotos.length > 0 ? fixturePhotos : dbFixturePhotos;

    const propSymbol =
      property.currency === "GBP"
        ? "£"
        : property.currency === "USD"
        ? "$"
        : property.currency === "EUR"
        ? "€"
        : "₺";
    const propDepositNum =
      Number(property.deposit) > 0 ? Number(property.deposit) : Number(existingSecData.deposit) || 0;
    const resolvedDepositAmount =
      depositAmount && depositAmount !== "1 Aylık Kira Bedeli"
        ? depositAmount
        : propDepositNum > 0
        ? `${propDepositNum} ${propSymbol}`
        : depositAmount || "1 Aylık Kira Bedeli";

    const resolvedIsFurnishedRental = Boolean(
      isFurnishedRental ||
        fixtureApproved ||
        resolvedFixturePhotos.length > 0 ||
        property.furnished === true ||
        property.furnished === "true" ||
        property.furnished === "esyali" ||
        property.furnished === "furnished" ||
        existingSecData.furnished === true ||
        existingSecData.furnished === "true" ||
        existingSecData.furnished === "esyali" ||
        existingSecData.furnished === "furnished"
    );

    const nowD = new Date();
    const trDateStr = `${String(nowD.getDate()).padStart(2, "0")}.${String(nowD.getMonth() + 1).padStart(
      2,
      "0"
    )}.${nowD.getFullYear()} ${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(
      2,
      "0"
    )}:${String(nowD.getSeconds()).padStart(2, "0")}`;
    const isRejected = decision === "rejected";
    const resolvedIp = String(req.headers["x-forwarded-for"] || req.ip || "127.0.0.1")
      .split(",")[0]
      .trim();
    const otpCode = req.body.otpCode || String(Math.floor(100000 + Math.random() * 900000));
    const partnerId = req.body.partnerId || "";
    const legalSealText = `Bu sözleşme [${resolvedIp}] IP adresi üzerinden [${trDateStr}] anında [OTP Doğrulama Kodu: #${otpCode}] ile hukuki ve değiştirilemez olarak dijital mühürlenmiştir.`;

    const resolvedTemplateId =
      templateId || (property.listing_intent === "rent" ? "rental_agreement" : "sales_brokerage");

    const templateTitleMap: Record<string, string> = {
      sales_brokerage: "Satış Sözleşmesi",
      sales_deposit_agreement: "Kapora Sözleşmesi (Emlakçı Kasa Muhafazalı)",
      escrow_deposit_agreement: "Emanet Sözleşmesi",
      property_reservation_deposit: "Gayrimenkul Kapora Anlaşması",
      rental_agreement: "Kira Sözleşmesi",
      rental_deposit_agreement: "Kapora (Kaparo) Sözleşmesi",
      offer_letter: "Fiyat Teklif Mektubu",
      showing_agreement: "Yer Gösterme Sözleşmesi",
      exclusivity_agreement:
        exclusivityIntent === "rent" || property.listing_intent === "rent"
          ? "Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi"
          : "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)",
      sales_authorization: "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)",
      rental_authorization: "Kiralama Yetki Belgesi",
      eviction_undertaking: "Tahliye Taahhütnamesi",
      external_partner_revenue_share: "Dış Paydaş Gelir Paylaşım Protokolü",
      consultant_partnership: "Danışman İş Ortaklığı Sözleşmesi"
    };
    const contractTitleLabel = templateTitleMap[resolvedTemplateId] || "Sözleşme";

    const isOwnerAuthContract = ["exclusivity_agreement", "rental_authorization", "sales_authorization"].includes(resolvedTemplateId);
    const firstSignerRoleLabel = isOwnerAuthContract
      ? "Mülk Sahibi"
      : resolvedTemplateId === "rental_agreement" || resolvedTemplateId === "rental_deposit_agreement"
      ? "Kiracı"
      : "Alıcı";
    const secondSignerRoleLabel = isOwnerAuthContract
      ? "İşletme Yetkilisi"
      : resolvedTemplateId === "rental_deposit_agreement" || resolvedTemplateId === "sales_deposit_agreement"
      ? "Emlak Komisyoncusu"
      : resolvedTemplateId === "escrow_deposit_agreement"
      ? "Emanetçi (Komisyoncu)"
      : resolvedTemplateId === "rental_agreement"
      ? "Kiraya Veren"
      : "Satıcı";

    // Locate target document if docId provided or if seller is signing an existing buyer-signed contract
    let targetDocIndex = -1;
    if (docId) {
      targetDocIndex = existingDocs.findIndex((d: any) => d && d.id === docId);
    }
    if (targetDocIndex === -1 && isSellerRole) {
      for (let i = existingDocs.length - 1; i >= 0; i--) {
        const d = existingDocs[i];
        if (
          d &&
          d.category === "contract" &&
          d.details?.templateId === resolvedTemplateId &&
          d.details?.signed
        ) {
          targetDocIndex = i;
          break;
        }
      }
    }

    const existingDocObj = targetDocIndex >= 0 ? existingDocs[targetDocIndex] : null;
    const prevDetails = existingDocObj?.details || {};

    // Enforce 1st-signer priority when 2nd signer signs
    const hasBuyerSignature = Boolean(prevDetails.signed || (!isSellerRole && !isRejected && signatureImage));
    if (isSellerRole && !hasBuyerSignature && !signatureImage) {
      return res.status(400).json({
        error: `İmza önceliği ${firstSignerRoleLabel.toUpperCase()} tarafına aittir. ${secondSignerRoleLabel} tarafından imzalanabilmesi için önce ${firstSignerRoleLabel} imzasının tamamlanmış olması gerekmektedir.`
      });
    }

    const resolvedBuyerSigned = isSellerRole ? Boolean(prevDetails.signed || true) : !isRejected;
    const resolvedBuyerSigImg = isSellerRole
      ? prevDetails.signatureImage || signatureImage || ""
      : isRejected
      ? ""
      : signatureImage || prevDetails.signatureImage || "";

    const resolvedSellerSigned = isSellerRole
      ? !isRejected
      : Boolean(reqSellerSigned || prevDetails.sellerSigned);
    const resolvedSellerSigImg = isSellerRole
      ? isRejected
        ? ""
        : sellerSignatureImage || signatureImage || prevDetails.sellerSignatureImage || ""
      : sellerSignatureImage || prevDetails.sellerSignatureImage || "";

    const resolvedSellerName =
      sellerSigningName ||
      ownerName ||
      prevDetails.sellerSigningName ||
      prevDetails.ownerName ||
      (isOwnerAuthContract ? (req.body.displayName || "Emlak Ofisi Yetkilisi") : (existingSecData.owner_name || property.owner_name || "Mülk Sahibi"));

    const resolvedStage = isRejected
      ? "rejected"
      : resolvedBuyerSigned && resolvedSellerSigned
      ? "finalized"
      : resolvedBuyerSigned
      ? "buyer_signed"
      : "draft";

    const finalDocId = existingDocObj?.id || docId || `virtual-contract-${Date.now()}`;
    const buyerDisplayName = clientName || prevDetails.clientName || firstSignerRoleLabel;

    const docDisplayName = isRejected
      ? `RET / Düzeltme Talebi (${contractTitleLabel}) - ${ isSellerRole ? resolvedSellerName : buyerDisplayName } (${trDateStr})`
      : resolvedStage === "finalized"
      ? `FİNAL İMZALI ${contractTitleLabel} (${firstSignerRoleLabel}: ${buyerDisplayName} + ${secondSignerRoleLabel}: ${resolvedSellerName}) - ${trDateStr}`
      : resolvedTemplateId === "external_partner_revenue_share"
      ? `Dış Paydaş Gelir Paylaşım Protokolü [IP/OTP Mühürlü] - ${buyerDisplayName} (${trDateStr})`
      : `1. İmza (${firstSignerRoleLabel} Onaylı) ${contractTitleLabel} - ${buyerDisplayName} [${secondSignerRoleLabel} İmzası Bekleniyor] (${trDateStr})`;

    const mergedDetails = {
      ...prevDetails,
      templateId: resolvedTemplateId,
      clientName: buyerDisplayName,
      clientIdentity: clientIdentity || prevDetails.clientIdentity || "",
      clientPhone: clientPhone || prevDetails.clientPhone || "",
      buyerIdType: buyerIdType || prevDetails.buyerIdType || "KKTC KİMLİK",
      ownerName:
        ownerName ||
        prevDetails.ownerName ||
        existingSecData.owner_name ||
        property.owner_name ||
        resolvedSellerName,
      ownerPhone:
        ownerPhone ||
        prevDetails.ownerPhone ||
        existingSecData.owner_phone ||
        property.owner_phone ||
        "",
      sellerIdentity: sellerIdentity || prevDetails.sellerIdentity || "",
      sellerIdType: sellerIdType || prevDetails.sellerIdType || "KKTC Kimlik Kartı",
      commissionRate: commissionRate || prevDetails.commissionRate || "5",
      contractDate: prevDetails.contractDate || trDateStr,
      signed: resolvedBuyerSigned,
      buyerSigned: resolvedBuyerSigned,
      signingName: prevDetails.signingName || buyerDisplayName,
      signatureImage: resolvedBuyerSigImg,
      sellerSigned: resolvedSellerSigned,
      sellerSigningName: resolvedSellerName,
      sellerSignatureImage: resolvedSellerSigImg,
      sellerSignedAt: resolvedSellerSigned ? trDateStr : prevDetails.sellerSignedAt || "",
      sellerIpAddress: isSellerRole ? resolvedIp : prevDetails.sellerIpAddress || "",
      sellerOtpCode: isSellerRole ? otpCode : prevDetails.sellerOtpCode || "",
      sellerLegalSeal: isSellerRole ? legalSealText : prevDetails.sellerLegalSeal || "",
      contractStage: resolvedStage,
      decision: isRejected ? "rejected" : "approved",
      rejectionReason: rejectionReason || "",
      fixtureApproved: !isRejected && Boolean(fixtureApproved || resolvedIsFurnishedRental),
      ipAddress: isSellerRole ? prevDetails.ipAddress || resolvedIp : resolvedIp,
      otpCode: isSellerRole ? prevDetails.otpCode || otpCode : otpCode,
      legalSeal:
        resolvedStage === "finalized"
          ? `${prevDetails.legalSeal ? prevDetails.legalSeal + " | " : ""}SATICI FİNAL ONAYI: ${legalSealText}`
          : legalSealText,
      userAgent: req.headers["user-agent"] || "Mobil Tarayıcı",
      depositAmount: resolvedDepositAmount,
      rentDuration: rentDuration || prevDetails.rentDuration || "1 Yıl",
      paymentDay: paymentDay || prevDetails.paymentDay || "Her ayın en geç 5. günü",
      splitRatio: splitRatio || prevDetails.splitRatio || "",
      contractDuration: contractDuration || prevDetails.contractDuration || "",
      evictionDate: evictionDate || prevDetails.evictionDate || "",
      propertyLocation:
        propertyLocation ||
        prevDetails.propertyLocation ||
        property.kktc_region ||
        existingSecData.kktc_region ||
        property.location ||
        "KKTC",
      isFurnishedRental: resolvedIsFurnishedRental,
      fixturePhotosCount: resolvedFixturePhotos.length,
      fixturePhotos: resolvedFixturePhotos,
      // Rental contract fields
      rentalPropertyDef: rentalPropertyDef ?? prevDetails.rentalPropertyDef ?? "",
      rentalUsagePurpose: rentalUsagePurpose ?? prevDetails.rentalUsagePurpose ?? "Aile Yaşam Alanı",
      rentalAddress: rentalAddress ?? prevDetails.rentalAddress ?? (property.address || ""),
      rentalDistrict: rentalDistrict ?? prevDetails.rentalDistrict ?? "",
      rentalTownVillage: rentalTownVillage ?? prevDetails.rentalTownVillage ?? "",
      rentPriceRaw: rentPriceRaw ?? prevDetails.rentPriceRaw ?? (property.price || ""),
      rentCurrency: rentCurrency ?? prevDetails.rentCurrency ?? (property.currency === "TRY" ? "TL" : property.currency || "TL"),
      rentPaymentMethod: rentPaymentMethod ?? prevDetails.rentPaymentMethod ?? "Aylık Ödemeli",
      rentStartDate: rentStartDate ?? prevDetails.rentStartDate ?? "",
      rentEndDate: rentEndDate ?? prevDetails.rentEndDate ?? "",
      kaporaTenant2Info: kaporaTenant2Info ?? prevDetails.kaporaTenant2Info ?? "",
      kaporaTenant3Info: kaporaTenant3Info ?? prevDetails.kaporaTenant3Info ?? "",
      kaporaTotalRentAmount: kaporaTotalRentAmount ?? prevDetails.kaporaTotalRentAmount ?? "",
      kaporaDuesAmount: kaporaDuesAmount ?? prevDetails.kaporaDuesAmount ?? "",
      kaporaCommissionAmount: kaporaCommissionAmount ?? prevDetails.kaporaCommissionAmount ?? "",
      kaporaPaidAmount: kaporaPaidAmount ?? prevDetails.kaporaPaidAmount ?? "",
      kaporaRemainingBalance: kaporaRemainingBalance ?? prevDetails.kaporaRemainingBalance ?? "",
      kaporaBalanceDueDate: kaporaBalanceDueDate ?? prevDetails.kaporaBalanceDueDate ?? "",
      // Sales contract & offer letter fields
      salePropertyDetails: salePropertyDetails ?? prevDetails.salePropertyDetails ?? "",
      kocanNo: kocanNo ?? prevDetails.kocanNo ?? "",
      paftaNo: paftaNo ?? prevDetails.paftaNo ?? "",
      adaNo: adaNo ?? prevDetails.adaNo ?? "",
      parselNo: parselNo ?? prevDetails.parselNo ?? "",
      apartmentUnitInfo: apartmentUnitInfo ?? prevDetails.apartmentUnitInfo ?? "",
      salePriceRaw: salePriceRaw ?? prevDetails.salePriceRaw ?? "",
      saleCurrency: saleCurrency ?? prevDetails.saleCurrency ?? (property.currency || "GBP"),
      depositDate: depositDate ?? prevDetails.depositDate ?? "",
      remainingAmountRaw: remainingAmountRaw ?? prevDetails.remainingAmountRaw ?? "",
      deedTransferDate: deedTransferDate ?? prevDetails.deedTransferDate ?? "",
      paymentDeadlineMonths: paymentDeadlineMonths ?? prevDetails.paymentDeadlineMonths ?? "4 (dört) ay",
      gracePeriodDays: gracePeriodDays ?? prevDetails.gracePeriodDays ?? "14",
      taxClauseText:
        taxClauseText ??
        prevDetails.taxClauseText ??
        "Satıcı Belediye Emlak Vergisi (varsa KDV yi) ve Stopaj Ödeyecek, Alıcı ise Tapu Devir Harcı’nı ödeyecektir.",
      witness1Name: witness1Name ?? prevDetails.witness1Name ?? "",
      witness1Identity: witness1Identity ?? prevDetails.witness1Identity ?? "",
      witness2Name: witness2Name ?? prevDetails.witness2Name ?? "",
      witness2Identity: witness2Identity ?? prevDetails.witness2Identity ?? "",
      salesDepositPaidAmount: salesDepositPaidAmount ?? prevDetails.salesDepositPaidAmount ?? "",
      salesDepositRemainingAmount: salesDepositRemainingAmount ?? prevDetails.salesDepositRemainingAmount ?? "",
      salesPaymentTerms: salesPaymentTerms ?? prevDetails.salesPaymentTerms ?? "",
      reservationDays: reservationDays ?? prevDetails.reservationDays ?? "",
      escrowDeadlineDays: escrowDeadlineDays ?? prevDetails.escrowDeadlineDays ?? "",
      customClauses: customClauses ?? prevDetails.customClauses ?? "",
      viewingDate: viewingDate ?? prevDetails.viewingDate ?? "",
      offerPropertyDetails: offerPropertyDetails ?? prevDetails.offerPropertyDetails ?? "",
      offerPropertyNature: offerPropertyNature ?? prevDetails.offerPropertyNature ?? "",
      offerPrice: offerPrice ?? prevDetails.offerPrice ?? "",
      offerValidityPeriod: offerValidityPeriod ?? prevDetails.offerValidityPeriod ?? "",
      offerFreeNotes: offerFreeNotes ?? prevDetails.offerFreeNotes ?? "",
      agentAndCompany: agentAndCompany ?? prevDetails.agentAndCompany ?? "",
      authorizedPersonIdentity: authorizedPersonIdentity ?? prevDetails.authorizedPersonIdentity ?? "",
      brokerAddress: brokerAddress ?? prevDetails.brokerAddress ?? "",
      clientAddress: clientAddress ?? prevDetails.clientAddress ?? "",
      showingItem1Details: showingItem1Details ?? prevDetails.showingItem1Details ?? "",
      showingItem1Price: showingItem1Price ?? prevDetails.showingItem1Price ?? "",
      showingItem2Details: showingItem2Details ?? prevDetails.showingItem2Details ?? "",
      showingItem2Price: showingItem2Price ?? prevDetails.showingItem2Price ?? "",
      exclusivityIntent:
        exclusivityIntent ??
        prevDetails.exclusivityIntent ??
        (property.listing_intent === "rent" ? "rent" : "sale"),
      authPropertyCategory: authPropertyCategory ?? prevDetails.authPropertyCategory ?? "",
      authPropertyCategoryOther: authPropertyCategoryOther ?? prevDetails.authPropertyCategoryOther ?? "",
      authServiceFeePayer: authServiceFeePayer ?? prevDetails.authServiceFeePayer ?? "",
      authServiceFeeReceiver: authServiceFeeReceiver ?? prevDetails.authServiceFeeReceiver ?? "",
      authShowingDayType: authShowingDayType ?? prevDetails.authShowingDayType ?? "TÜMÜ",
      authShowingHours: authShowingHours ?? prevDetails.authShowingHours ?? "09:00 - 18:00",
      authDurationDays: authDurationDays ?? prevDetails.authDurationDays ?? "90 (Doksan)",
      authPropertyTypeFeatures: authPropertyTypeFeatures ?? prevDetails.authPropertyTypeFeatures ?? "",
      authAdvancePayment: authAdvancePayment ?? prevDetails.authAdvancePayment ?? "",
      authAnnualIncreaseRate: authAnnualIncreaseRate ?? prevDetails.authAnnualIncreaseRate ?? "",
      authTenantCriteria: authTenantCriteria ?? prevDetails.authTenantCriteria ?? "",
      authCopiesCount: authCopiesCount ?? prevDetails.authCopiesCount ?? ""
    };

    const savedDoc = {
      id: finalDocId,
      name: docDisplayName,
      category: "contract",
      file_url: "is_virtual_contract",
      upload_date: trDateStr,
      details: mergedDetails
    };

    let updatedDocs: any[];
    if (targetDocIndex >= 0) {
      updatedDocs = existingDocs.map((d: any, idx: number) => (idx === targetDocIndex ? savedDoc : d));
    } else {
      updatedDocs = [...existingDocs, savedDoc];
    }

    // If an external partner signed the revenue share agreement, lock their stakeholder row in commission_pool!
    let updatedCommissionPool = existingSecData.commission_pool;
    if (!isRejected && updatedCommissionPool && Array.isArray(updatedCommissionPool.stakeholders)) {
      const updatedStks = updatedCommissionPool.stakeholders.map((stk: any) => {
        if (
          (partnerId && stk.id === partnerId) ||
          (!partnerId &&
            stk.is_external &&
            stk.name?.toLowerCase().includes((clientName || "").toLowerCase()))
        ) {
          return {
            ...stk,
            payout_status: "agreement_signed",
            is_locked: true,
            signed_at: nowD.toISOString(),
            signed_ip: resolvedIp,
            otp_code: otpCode,
            legal_seal: legalSealText,
            signed_signature: signatureImage || "DİJİTAL OTP & IP MÜHRÜ"
          };
        }
        return stk;
      });
      const pendingCount = updatedStks.filter(
        (s: any) => s.is_external && s.payout_status === "pending_agreement"
      ).length;
      updatedCommissionPool = {
        ...updatedCommissionPool,
        stakeholders: updatedStks,
        all_external_signed: pendingCount === 0,
        pending_signatures_count: pendingCount
      };
    }

    const updatedSecData = {
      ...existingSecData,
      commission_pool: updatedCommissionPool,
      fixture_approval_status: isRejected ? "rejected" : "approved",
      fixture_approval_note: isRejected
        ? rejectionReason || "Müşteri eşya/sözleşme listesinde düzeltme talep etti."
        : `${legalSealText}`,
      fixture_approval_date: trDateStr,
      fixture_approved_by: `${isSellerRole ? resolvedSellerName : buyerDisplayName} (${
        isSellerRole ? ownerPhone || "" : clientPhone || ""
      }) • IP: ${resolvedIp} • OTP: #${otpCode}`
    };

    if (tableName === "real_estate_properties") {
      await pool.query(
        `UPDATE real_estate_properties SET documents = $1, sector_data = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [JSON.stringify(updatedDocs), JSON.stringify(updatedSecData), id]
      );
    } else {
      await pool.query(`UPDATE ${tableName} SET documents = $1 WHERE id = $2`, [
        JSON.stringify(updatedDocs),
        id
      ]);
    }

    res.json({
      success: true,
      decision: isRejected ? "rejected" : "approved",
      contractStage: resolvedStage,
      docId: finalDocId,
      ipAddress: resolvedIp,
      timestamp: trDateStr,
      otpCode,
      legalSeal: mergedDetails.legalSeal,
      document: savedDoc,
      sector_data: updatedSecData
    });
  } catch (error: any) {
    console.error("Error signing real estate contract:", error);
    res.status(500).json({ error: error.message });
  }
});

// Public Vehicle Signature Save
router.post("/vehicles/:id/sign", async (req, res) => {
  try {
    const { id } = req.params;
    const realVehicleId = id.replace("vehicle-", "");
    const { clientName, clientIdentity, clientPhone, commissionAmount, contractType, displayName, signatureImage } = req.body;

    if (!clientName || !clientIdentity || !clientPhone) {
      return res.status(400).json({ error: "Lütfen tüm imza alanlarını doldurunuz." });
    }

    const vehRes = await pool.query("SELECT * FROM vehicles WHERE id = $1", [realVehicleId]);
    if (vehRes.rows.length === 0) {
      return res.status(404).json({ error: "Araç bulunamadı." });
    }

    const nowVehD = new Date();
    const trVehDateStr = `${String(nowVehD.getDate()).padStart(2, '0')}/${String(nowVehD.getMonth() + 1).padStart(2, '0')}/${String(nowVehD.getFullYear()).slice(-2)}`;
    const details = {
      clientName,
      clientIdentity,
      clientPhone,
      commissionAmount: commissionAmount || "2.5",
      contractDate: trVehDateStr,
      contractType: contractType || "consignment",
      signed: true,
      signingName: clientName,
      displayName: displayName || "Seçkin Otomotiv",
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
      signatureImage
    };

    const docType = contractType === 'consignment' ? "Konsinye Satış Sözleşmesi (İmzalı)" : "Rezervasyon Protokolü (İmzalı)";

    await pool.query(
      `INSERT INTO vehicle_documents (vehicle_id, type, document_url, expiry_date, is_recurring, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        Number(realVehicleId),
        docType,
        "is_virtual_contract",
        new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        false,
        JSON.stringify(details)
      ]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error("Error signing vehicle contract:", error);
    res.status(500).json({ error: error.message });
  }
});

// Public Quotation Action (Approve/Reject)
router.post("/quotations/:id/action", async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const quotationId = parseInt(id);
    const { action, notes: customerNotes, paymentMethod: bodyPaymentMethod, dueDate: bodyDueDate } = req.body; // action: 'approve' or 'reject'
    
    console.log(`[PublicQuotationAction] ID: ${id}, Action: ${action}, Notes: ${customerNotes}`);

    if (isNaN(quotationId)) {
      return res.status(400).json({ error: "Invalid quotation ID" });
    }

    if (action !== 'approve') {
      console.log(`[PublicQuotationAction] Rejecting quotation ${quotationId}`);
      const result = await pool.query(
        "UPDATE quotations SET status = 'cancelled', customer_response_status = 'rejected', customer_response_at = CURRENT_TIMESTAMP, customer_response_note = $1, is_response_read = FALSE, notes = COALESCE(notes, '') || '\nCustomer Note (Reject): ' || $1 WHERE id = $2 AND status = 'pending' RETURNING id",
        [customerNotes || '', quotationId]
      );
      
      console.log(`[PublicQuotationAction] Reject result:`, result.rows);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Quotation not found or already processed" });
      }
      return res.json({ success: true });
    }

    // Approval logic (similar to store admin approval)
    console.log(`[PublicQuotationAction] Approving quotation ${quotationId}`);
    await client.query("BEGIN");
    
    const qResult = await client.query(
      "SELECT * FROM quotations WHERE id = $1 FOR UPDATE",
      [quotationId]
    );
    
    if (qResult.rows.length === 0) {
      console.error(`[PublicQuotationAction] Quotation ${quotationId} not found`);
      throw new Error("Quotation not found");
    }
    
    const quotation = qResult.rows[0];
    const storeId = quotation.store_id;
    
    const storeRes = await client.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    const branding = storeRes.rows[0]?.branding || {};
    
    console.log(`[PublicQuotationAction] Quotation found:`, { id: quotation.id, status: quotation.status, is_sale: quotation.is_sale });

    if (quotation.status === 'approved' || quotation.is_sale) {
      console.warn(`[PublicQuotationAction] Quotation ${quotationId} already processed`);
      throw new Error("Quotation already approved or converted to sale");
    }
    
    const paymentMethod = bodyPaymentMethod || quotation.payment_method || 'cash';
    const dueDate = (bodyDueDate || quotation.due_date) || null;

    if (!quotation.company_id && paymentMethod === 'term') {
      throw new Error("Quotation must be linked to a company for 'Term' payment");
    }

    // Create Sale
    console.log(`[PublicQuotationAction] Creating sale for quotation ${quotationId}`);
    const saleRes = await client.query(
      "INSERT INTO sales (store_id, total_amount, currency, status, customer_name, payment_method, due_date, quotation_id, notes, company_id) VALUES ($1, $2, $3, 'completed', $4, $5, $6, $7, $8, $9) RETURNING id",
      [storeId, quotation.total_amount, quotation.currency, quotation.customer_name, paymentMethod, dueDate, quotation.id, (quotation.notes || '') + (customerNotes ? `\nCustomer Note: ${customerNotes}` : ''), quotation.company_id]
    );
    const saleId = saleRes.rows[0].id;
    console.log(`[PublicQuotationAction] Sale created: ${saleId}`);

    // Items and Stock
    const itemsRes = await client.query("SELECT * FROM quotation_items WHERE quotation_id = $1", [quotation.id]);
    for (const item of itemsRes.rows) {
      const taxRate = (item.tax_rate !== undefined && item.tax_rate !== null) ? Number(item.tax_rate) : (branding?.default_tax_rate !== undefined ? Number(branding.default_tax_rate) : 20);
      const kdvHariçPrice = Number(item.unit_price) / (1 + taxRate / 100);
      const kdvHariçTotal = Number(item.quantity) * kdvHariçPrice;
      const taxAmount = (Number(item.quantity) * Number(item.unit_price)) - kdvHariçTotal;

      await client.query(
        "INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        [saleId, item.product_id, item.product_name, item.barcode, item.quantity, kdvHariçPrice, taxRate, taxAmount, kdvHariçTotal]
      );
      
      if (item.product_id) {
        await client.query(
          "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
          [item.quantity, item.product_id]
        );

        await client.query(
          "INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, customer_info) VALUES ($1, $2, 'out', $3, 'quotation', $4, $5, $6)",
          [storeId, item.product_id, item.quantity, `Müşteri Onaylı Satış #${saleId} (Teklif #${quotation.id})`, kdvHariçPrice, quotation.customer_name]
        );
      }
    }

    // Current Account Transactions
    if (quotation.company_id) {
      await client.query(
        "INSERT INTO current_account_transactions (store_id, company_id, quotation_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
        [storeId, quotation.company_id, quotation.id, saleId, 'debt', quotation.total_amount, `Müşteri Onaylı Satış #${quotation.id} (${paymentMethod})`, paymentMethod, quotation.currency || 'TRY', quotation.exchange_rate || 1]
      );

      if (paymentMethod !== 'term') {
        await client.query(
          "INSERT INTO current_account_transactions (store_id, company_id, quotation_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
          [storeId, quotation.company_id, quotation.id, saleId, 'credit', quotation.total_amount, `Teklif #${quotation.id} Ödemesi (${paymentMethod})`, paymentMethod, quotation.currency || 'TRY', quotation.exchange_rate || 1]
        );
      }
    }

    if (paymentMethod !== 'term') {
      await client.query(
        "INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, $2, $3)",
        [saleId, paymentMethod, quotation.total_amount]
      );
    }

    // Update Quotation Status
    console.log(`[PublicQuotationAction] Updating quotation ${quotationId} status to approved`);
    await client.query(
      "UPDATE quotations SET status = 'approved', customer_response_status = 'approved', customer_response_at = CURRENT_TIMESTAMP, customer_response_note = $1, is_response_read = FALSE, is_sale = TRUE, payment_method = $2, due_date = $3, notes = COALESCE(notes, '') || $4 WHERE id = $5",
      [customerNotes || '', paymentMethod, dueDate, customerNotes ? `\nCustomer Note: ${customerNotes}` : '', quotation.id]
    );

    await client.query("COMMIT");
    console.log(`[PublicQuotationAction] Successfully processed quotation ${quotationId}`);
    res.json({ success: true, saleId });
  } catch (e: any) {
    console.error(`[PublicQuotationAction] Error processing quotation:`, e);
    await client.query("ROLLBACK");
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  } finally {
    client.release();
  }
});

router.get("/schema-check", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='current_account_transactions'
    `);
    res.json(result.rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Iyzico Webhook / Callback
router.post("/webhooks/iyzico", async (req, res) => {
  const { token } = req.body;
  const { saleId } = req.query;

  if (!token || !saleId) {
    return res.status(400).send("Missing token or saleId");
  }

  try {
    const numericSaleId = Number(saleId);
    // We need to retrieve the store's iyzico settings to verify the token
    const saleRes = await pool.query("SELECT store_id FROM sales WHERE id = $1", [numericSaleId]);
    if (saleRes.rows.length === 0) return res.status(404).send("Sale not found");
    
    const storeId = saleRes.rows[0].store_id;
    const storeRes = await pool.query("SELECT payment_settings FROM stores WHERE id = $1", [storeId]);
    let settings = storeRes.rows[0].payment_settings;
    if (typeof settings === 'string') {
      try {
        settings = JSON.parse(settings);
      } catch (e) {
        settings = {};
      }
    }

    const baseUrl = settings.iyzico_sandbox ? 'https://sandbox-api.iyzipay.com' : 'https://api.iyzipay.com';
    const randomString = Date.now().toString();
    
    const retrieveRequest = { locale: "tr", conversationId: numericSaleId.toString(), token };
    const signature = generateIyzicoSignature(settings.iyzico_api_key, settings.iyzico_secret_key, randomString, retrieveRequest);

    const response = await fetch(`${baseUrl}/payment/iyzipay/checkoutform/auth/retrieve`, {
      method: 'POST',
      headers: {
        'Authorization': `IYZIPAY ${Buffer.from(`${settings.iyzico_api_key}:${signature}`).toString('base64')}`,
        'x-iyzipay-rnd': randomString,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(retrieveRequest)
    });

    const result = await response.json();
    
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers.host;
    const baseUrlForRedirect = `${protocol}://${host}`;

    const payStatus = String(result.paymentStatus || '').toUpperCase();
    const fraudOk = Number(result.fraudStatus ?? 1) !== -1;

    if (result.status === 'success' && payStatus === 'SUCCESS' && fraudOk) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const updRes = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'iyzico' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING id",
          [numericSaleId]
        );
        if (updRes.rows.length > 0) {
          // --- AUTOMATION: Cari, Stock Deduction and WEB- Invoice Creation ---
          await processSaleAutomation(client, numericSaleId, storeId, { paymentMethodOverride: 'iyzico' });
        }
        await client.query("COMMIT");
      } catch (automationError) {
        await client.query("ROLLBACK");
        console.error("Iyzico Webhook Automation Error:", automationError);
      } finally {
        client.release();
      }

      // Redirect back to success page
      res.redirect(`${baseUrlForRedirect}/checkout/success?saleId=${numericSaleId}`);
    } else {
      const errorMsg = result.errorMessage || `Ödeme tamamlanmadı (${result.paymentStatus || result.status || 'FAIL'})`;
      await pool.query(
        "UPDATE sales SET status = 'payment_failed', notes = COALESCE(notes, '') || '\n[Ödeme Başarısız]: ' || $1 WHERE id = $2",
        [errorMsg, numericSaleId]
      );
      res.redirect(`${baseUrlForRedirect}/checkout/cancel?saleId=${numericSaleId}`);
    }
  } catch (e: any) {
    console.error("Iyzico Callback Error:", e.message);
    res.status(500).send(e.message);
  }
});

// Payoneer Webhook
router.post("/webhooks/payoneer", async (req, res) => {
  console.log("Payoneer Webhook Received:", JSON.stringify(req.body, null, 2));
  const { transactionId, status, result } = req.body;

  if (!transactionId) {
    return res.status(400).json({ error: "Missing transactionId" });
  }

  // transactionId format: SALE-{saleId}-{timestamp}
  const parts = transactionId.split("-");
  const saleId = Number(parts[1]);

  if (!Number.isFinite(saleId) || saleId <= 0) {
    return res.status(400).json({ error: "Invalid transactionId format" });
  }

  try {
    if (result && result.code === '00000') {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const saleUpd = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'payoneer' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING store_id",
          [saleId]
        );
        if (saleUpd.rows.length > 0) {
          await processSaleAutomation(client, saleId, Number(saleUpd.rows[0].store_id), { paymentMethodOverride: 'payoneer' });
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    } else if (status === 'FAILED') {
      await pool.query("UPDATE sales SET status = 'payment_failed' WHERE id = $1", [saleId]);
    }

    res.json({ success: true });
  } catch (e: any) {
    console.error("Webhook Error:", e.message);
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// PayPal Capture
router.post("/paypal/capture", async (req, res) => {
  const { orderId, saleId } = req.body;

  if (!orderId || !saleId) {
    return res.status(400).json({ error: "Missing orderId or saleId" });
  }

  try {
    const saleRes = await pool.query("SELECT store_id FROM sales WHERE id = $1", [saleId]);
    if (saleRes.rows.length === 0) return res.status(404).json({ error: "Sale not found" });
    
    const storeId = Number(saleRes.rows[0].store_id);
    const storeRes = await pool.query("SELECT payment_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0].payment_settings || {};

    const accessToken = await getPayPalAccessToken(settings.paypal_client_id, settings.paypal_secret, settings.paypal_sandbox);
    const baseUrl = settings.paypal_sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

    const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const result = await response.json();
    if (result.status === 'COMPLETED') {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const capUpd = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'paypal' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING id",
          [Number(saleId)]
        );
        if (capUpd.rows.length > 0) {
          await processSaleAutomation(client, Number(saleId), storeId, { paymentMethodOverride: 'paypal' });
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      res.json({ success: true });
    } else {
      await pool.query("UPDATE sales SET status = 'payment_failed' WHERE id = $1 AND status = 'checkout_initiated'", [saleId]);
      res.status(400).json({ error: "Payment not completed", details: result });
    }
  } catch (e: any) {
    console.error("PayPal Capture Error:", e.message);
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});



// Public POS Sale (e.g. from Digital Menu)
router.post("/pos/sale", async (req: any, res) => {
  const storeId = req.query.storeId || req.body.storeId;
  if (!storeId) return res.status(400).json({ error: "Store ID is required" });
  
  const { items, total, paymentMethod, customerName, notes, currency, exchangeRate, status, tableNumber, waiterName, waiterId, orderSource } = req.body;
  const saleStatus = status || 'pending';
  const waiterBadge = waiterName ? ` [Garson: ${waiterName}]` : '';
  const resolvedCustomerName = customerName || (tableNumber ? `${tableNumber}` : 'Masa Siparişi');
  const finalNotes = (tableNumber ? `${tableNumber}` : 'Sipariş') + (orderSource === 'Garson Terminali' ? ' (Garson Terminali)' : ' (Dijital Menü)') + waiterBadge + (notes ? ` | ${notes}` : '');
  
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    // Resolve restaurant table ID from tableNumber
    let resolvedTableId = null;
    if (tableNumber) {
      console.log(`Resolving table ${tableNumber} for store ${storeId}`);
      const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
      const tableRes = await client.query(
        "SELECT id FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, tableNumber.toString(), cleanNum]
      );
      if (tableRes.rows.length > 0) {
        resolvedTableId = tableRes.rows[0].id;
        console.log(`Resolved table ${tableNumber} to ID ${resolvedTableId}`);
      } else {
        console.log(`Could not resolve table ${tableNumber}`);
      }
    }

    // Check if there is an existing pending sale for this table
    let existingSaleId = null;
    let existingTotal = 0;
    
    if (saleStatus === 'pending') {
      let existingSaleRes = { rows: [] as any[] };
      if (resolvedTableId) {
        existingSaleRes = await client.query(
          "SELECT id, total_amount FROM sales WHERE store_id = $1 AND restaurant_table_id = $2 AND status = 'pending' ORDER BY created_at DESC LIMIT 1",
          [storeId, resolvedTableId]
        );
      } else if (tableNumber) {
        const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
        existingSaleRes = await client.query(
          "SELECT id, total_amount FROM sales WHERE store_id = $1 AND status = 'pending' AND (customer_name = $2 OR customer_name = $3 OR customer_name = $4) ORDER BY created_at DESC LIMIT 1",
          [storeId, `Masa ${cleanNum}`, cleanNum, tableNumber.toString()]
        );
      }
      
      if (existingSaleRes.rows.length > 0) {
        existingSaleId = existingSaleRes.rows[0].id;
        existingTotal = Number(existingSaleRes.rows[0].total_amount);
      }
    }

    let saleId = existingSaleId;

    if (existingSaleId) {
      // Append to existing pending sale
      const newTotal = existingTotal + Number(total || 0);
      console.log(`Updating existing sale ${existingSaleId} with new total ${newTotal}`);
      await client.query(
        "UPDATE sales SET total_amount = $1, notes = COALESCE(notes, '') || '\n' || $2 WHERE id = $3",
        [newTotal, `Ek Sipariş: ${finalNotes}`, existingSaleId]
      );
    } else {
      // Create new pending sale
      console.log(`Creating new sale for table ${tableNumber}`);
      const saleRes = await client.query(
        "INSERT INTO sales (store_id, total_amount, currency, exchange_rate, status, customer_name, payment_method, notes, restaurant_table_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id",
        [storeId, total || 0, currency || 'TRY', exchangeRate || 1, saleStatus, resolvedCustomerName, paymentMethod || 'cash', finalNotes, resolvedTableId]
      );
      saleId = saleRes.rows[0].id;

      // Update table status to occupied in database if pending
      if (saleStatus === 'pending') {
        try {
          if (resolvedTableId) {
            await client.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2", [resolvedTableId, storeId]);
          } else if (tableNumber) {
            const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
            await client.query(
              "UPDATE restaurant_tables SET status = 'occupied' WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
              [storeId, tableNumber.toString(), cleanNum]
            );
          }
        } catch (e) {
          console.error("Could not update table status:", e);
        }
      }
    }

    const ticketItems: HorecaTicketItem[] = [];
    for (const item of items) {
      let itemName = item.name;
      if (!itemName && item.productId) {
         const pRes = await client.query("SELECT name FROM products WHERE id = $1", [item.productId]);
         if (pRes.rows.length > 0) {
            itemName = pRes.rows[0].name;
         }
      }
      if (!itemName) itemName = 'Ürün';

      const itemTotal = Number(item.quantity) * Number(item.price);
      await client.query(
        "INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price) VALUES ($1, $2, $3, $4, $5, $6)",
        [saleId, item.productId || null, itemName, item.quantity, item.price, itemTotal]
      );
      ticketItems.push({
        productId: item.productId ? Number(item.productId) : null,
        name: itemName,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.price) || 0,
        note: item.note || "",
        category: item.category || ""
      });
    }
    
    await client.query("COMMIT");

    if (ticketItems.length > 0) {
      const isWaiterOrder = orderSource === "Garson Terminali" || Boolean(waiterName) || Boolean(waiterId);
      dispatchHorecaOrderTickets({
        storeId: Number(storeId),
        saleId: Number(saleId),
        tableLabel: tableNumber ? String(tableNumber) : resolvedCustomerName,
        source: isWaiterOrder ? "waiter" : "qr_menu",
        ticketType: existingSaleId ? "ADDITION" : "NEW_ORDER",
        waiterName: waiterName ? String(waiterName) : "",
        orderNote: notes ? String(notes) : "",
        items: ticketItems
      }).catch(err => console.error("[HorecaPrinter Public POS Dispatch Error]:", err?.message || err));
    }

    res.json({ success: true, saleId });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Public POS Sale Error:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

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

// Property submission endpoint for real estate leads
router.post("/property-submission", async (req, res) => {
  try {
    const { storeSlug, ownerName, ownerPhone, ownerEmail, propertyType, location, expectedPrice, notes } = req.body;
    
    // Find store
    let storeId = null;
    let storeType = null;
    if (storeSlug) {
      const storeRes = await pool.query("SELECT id, store_type FROM stores WHERE LOWER(slug) = LOWER($1)", [storeSlug]);
      if (storeRes.rows.length > 0) {
        storeId = storeRes.rows[0].id;
        storeType = storeRes.rows[0].store_type;
      }
    }

    console.log(`[Property Lead] Store ID: ${storeId || 'N/A'}, Store Type: ${storeType || 'N/A'}, Name: ${ownerName}, Phone: ${ownerPhone}, Type: ${propertyType}, Location: ${location}, Price: ${expectedPrice}`);

    // Try inserting into customers and real_estate_contacts
    try {
      if (storeId) {
        // 1. Insert into customers table safely (columns: store_id, name, phone, email, address, password)
        try {
          await pool.query(
            "INSERT INTO customers (store_id, name, phone, email, address, password, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING",
            [
              storeId, 
              ownerName, 
              ownerPhone, 
              ownerEmail || null, 
              location || '',
              'no_password_guest'
            ]
          );
        } catch (cErr) {
          console.warn("Customers insert warning:", cErr);
        }

        // 2. Insert into real_estate_contacts table so it appears directly in the portfolio / CRM panel
        const leadNote = `[MÜLK SAHİBİ BAŞVURUSU] Tip: ${propertyType || ''} | Konum: ${location || ''} | Beklenen Fiyat: ${expectedPrice || ''} | Not: ${notes || ''}`;
        await pool.query(
          `INSERT INTO real_estate_contacts (store_id, name, phone, email, type, notes, address, id_number, created_at) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            storeId,
            ownerName,
            ownerPhone,
            ownerEmail || '',
            'owner', // It's a property owner submitting a property valuation request!
            leadNote,
            location || '',
            ''
          ]
        );
        console.log(`[Property Lead Success] Saved contact for store ${storeId}: ${ownerName} (${ownerPhone})`);
      }
    } catch (dbErr) {
      console.error("Db insert lead error:", dbErr);
    }

    res.json({ success: true, message: "Property lead received successfully" });
  } catch (error: any) {
    console.error("Property submission error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/public/stores/:id/hotel-reservations and /api/public/hotel-reservations
const handlePublicHotelReservation = async (req: express.Request, res: express.Response) => {
  try {
    const storeIdParam = req.params.id || req.body.storeId || req.body.store_id;
    const storeId = Number(storeIdParam);

    if (!storeId || isNaN(storeId)) {
      return res.status(400).json({ error: "Store ID is required" });
    }

    const {
      reservation_code,
      code,
      room_id,
      roomId,
      room_number,
      roomNumber,
      room_type,
      roomType,
      guest,
      guest_name,
      guest_first_name,
      guest_last_name,
      guest_identity_no,
      guest_phone,
      guest_email,
      check_in_date,
      checkInDate,
      check_out_date,
      checkOutDate,
      nights,
      board_type,
      boardType,
      board_name,
      boardName,
      adults_count,
      adultsCount,
      children_count,
      childrenCount,
      total_amount,
      totalAmount,
      payment_method,
      paymentMethod,
      payment_label,
      paymentLabel,
      special_requests,
      specialRequests,
      details
    } = req.body;

    const resCode = reservation_code || code || `REZ-${Date.now().toString().slice(-6)}`;
    const fRoomId = String(room_id || roomId || '');
    const fRoomNumber = String(room_number || roomNumber || '');
    const fRoomType = String(room_type || roomType || 'Standart Oda');

    const fFirstName = String(guest_first_name || guest?.first_name || '').trim();
    const fLastName = String(guest_last_name || guest?.last_name || '').trim();
    const fGuestName = (fFirstName || fLastName ? `${fFirstName} ${fLastName}`.trim() : String(guest_name || 'Misafir')).trim();
    const fIdentityNo = String(guest_identity_no || guest?.identity_no || '').trim();
    const fPhone = String(guest_phone || guest?.phone || '').trim();
    const fEmail = String(guest_email || guest?.email || '').trim();

    if (!fFirstName || !fLastName || !fIdentityNo) {
      return res.status(400).json({ 
        error: "Otel rezervasyonu için Misafir Adı, Soyadı ve Pasaport veya Kimlik (TC) bilgileri zorunludur." 
      });
    }

    const fCheckIn = check_in_date || checkInDate || new Date().toISOString().split('T')[0];
    const fCheckOut = check_out_date || checkOutDate || new Date().toISOString().split('T')[0];
    const fNights = Number(nights) || 1;
    const fBoardType = board_type || boardType || 'RO';
    const fBoardName = board_name || boardName || 'Sadece Oda (RO)';
    const fAdults = Number(adults_count || adultsCount) || 1;
    const fChildren = Number(children_count || childrenCount) || 0;
    const fTotalAmount = Number(total_amount || totalAmount) || 0;
    const fPaymentMethod = payment_method || paymentMethod || 'at_hotel';
    const fPaymentLabel = payment_label || paymentLabel || 'Otelde Öde';
    const fSpecialRequests = special_requests || specialRequests || guest?.special_requests || '';
    const fDetails = details || req.body;

    const inserted = await pool.query(
      `INSERT INTO hotel_reservations (
        store_id, reservation_code, room_id, room_number, room_type,
        guest_name, guest_first_name, guest_last_name, guest_identity_no, guest_phone, guest_email,
        check_in_date, check_out_date, nights, board_type, board_name,
        adults_count, children_count, total_amount, payment_method, payment_label,
        special_requests, details, status
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21,
        $22, $23, 'pending_action'
      ) RETURNING *`,
      [
        storeId, resCode, fRoomId, fRoomNumber, fRoomType,
        fGuestName, fFirstName, fLastName, fIdentityNo, fPhone, fEmail,
        fCheckIn, fCheckOut, fNights, fBoardType, fBoardName,
        fAdults, fChildren, fTotalAmount, fPaymentMethod, fPaymentLabel,
        fSpecialRequests, JSON.stringify(fDetails)
      ]
    );

    // Also safely create or update customer record for the hotel guest
    try {
      if (fPhone || fEmail) {
        await pool.query(
          `INSERT INTO customers (store_id, name, surname, full_name, phone, email, tc_id, address, password, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
           ON CONFLICT DO NOTHING`,
          [
            storeId,
            fFirstName || fGuestName,
            fLastName || '',
            fGuestName,
            fPhone,
            fEmail || null,
            fIdentityNo || '11111111111',
            `Otel Misafiri (Oda #${fRoomNumber})`,
            'no_password_guest'
          ]
        );
      }
    } catch (cErr) {
      console.warn("Hotel customer auto-insert note:", cErr);
    }

    res.json({
      success: true,
      message: "Hotel reservation created successfully",
      reservation: inserted.rows[0]
    });
  } catch (err: any) {
    console.error("Public hotel reservation error:", err);
    res.status(500).json({ error: err.message || "Failed to process hotel reservation" });
  }
};

// Public GET hotel rooms for store (no auth required for public website visitors)
router.get("/hotel-rooms", async (req: any, res) => {
  try {
    const storeId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    if (!storeId || isNaN(storeId)) {
      return res.status(400).json({ error: "Store ID is required" });
    }

    const storeRes = await pool.query(
      "SELECT branding, name, slug FROM stores WHERE id = $1",
      [storeId]
    );

    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    let branding = storeRes.rows[0].branding || {};
    if (typeof branding === "string") {
      try {
        branding = JSON.parse(branding);
      } catch (e) {
        branding = {};
      }
    }

    const { normalizeHotelRoomsMedia } = await import("./utils/imageStorage");
    const rooms = normalizeHotelRoomsMedia(
      Array.isArray(branding.hotel_rooms) ? branding.hotel_rooms : [],
      storeId
    );
    return res.json({ success: true, rooms });
  } catch (err: any) {
    console.error("Error in public GET /hotel-rooms:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch hotel rooms" });
  }
});

router.post("/stores/:id/hotel-reservations", handlePublicHotelReservation);
router.post("/hotel-reservations", handlePublicHotelReservation);

// Public Digital Reconciliation Lookup (Official Document Portal)
router.get("/reconciliations/:reconId", async (req: any, res) => {
  try {
    const { reconId } = req.params;
    const result = await pool.query(
      "SELECT * FROM company_reconciliations WHERE id = $1 LIMIT 1",
      [reconId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Mutabakat belgesi bulunamadı." });
    }
    const row = result.rows[0];
    const payload = typeof row.payload === 'object' && row.payload !== null ? row.payload : {};
    const formatted = {
      ...payload,
      id: Number(row.id) || row.id,
      storeId: Number(row.store_id),
      companyId: row.company_id ? Number(row.company_id) : (payload.companyId || null),
      companyTitle: row.company_title || payload.companyTitle || '',
      companyAddress: row.company_address || payload.companyAddress || '',
      taxOffice: row.tax_office || payload.taxOffice || '',
      taxNumber: row.tax_number || payload.taxNumber || '',
      storeName: row.store_name || payload.storeName || '',
      storeAddress: row.store_address || payload.storeAddress || '',
      storeTaxOffice: row.store_tax_office || payload.storeTaxOffice || '',
      storeTaxNumber: row.store_tax_number || payload.storeTaxNumber || '',
      currency: row.currency || payload.currency || 'TRY',
      balance: Number(row.balance ?? payload.balance ?? 0),
      carryOverBalance: Number(row.carry_over_balance ?? payload.carryOverBalance ?? 0),
      startDate: row.start_date || payload.startDate || '',
      periodMonthName: row.period_month_name || payload.periodMonthName || '',
      transactions: Array.isArray(row.transactions) ? row.transactions : (Array.isArray(payload.transactions) ? payload.transactions : []),
      babsInvoiceCount: Number(row.babs_invoice_count ?? payload.babsInvoiceCount ?? 0),
      babsTotalSum: Number(row.babs_total_sum ?? payload.babsTotalSum ?? 0),
      date: row.date_str || payload.date || '',
      status: row.status || payload.status || 'pending',
      disputeNote: row.dispute_note ?? payload.disputeNote ?? '',
      responderName: row.responder_name ?? payload.responderName ?? '',
      responderIp: row.responder_ip ?? payload.responderIp ?? '',
      respondedAt: row.responded_at || payload.respondedAt || null,
      isArchived: Boolean(row.is_archived ?? payload.isArchived ?? false),
      archivedAt: row.archived_at || payload.archivedAt || null,
      archiveNote: row.archive_note ?? payload.archiveNote ?? '',
      notes: row.notes ?? payload.notes ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    return res.json({ success: true, reconciliation: formatted });
  } catch (err: any) {
    console.error("Error in public GET /reconciliations/:reconId:", err);
    return res.status(500).json({ error: err.message || "Failed to load reconciliation" });
  }
});

// Public Digital Reconciliation Response (Confirm / Dispute by Counterparty)
router.post("/reconciliations/:reconId/respond", async (req: any, res) => {
  try {
    const { reconId } = req.params;
    const { status, disputeNote, responderName } = req.body;
    if (!['confirmed', 'disputed'].includes(status)) {
      return res.status(400).json({ error: "Geçersiz mutabakat yanıt durumu." });
    }

    const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();

    const existingRes = await pool.query(
      "SELECT * FROM company_reconciliations WHERE id = $1 LIMIT 1",
      [reconId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Mutabakat belgesi bulunamadı." });
    }

    const row = existingRes.rows[0];
    const updatedPayload = {
      ...(typeof row.payload === 'object' && row.payload ? row.payload : {}),
      status,
      disputeNote: disputeNote || '',
      responderName: responderName || '',
      responderIp: ip,
      respondedAt: new Date().toISOString()
    };

    const updateRes = await pool.query(
      `UPDATE company_reconciliations
       SET status = $1,
           dispute_note = $2,
           responder_name = COALESCE($3, responder_name),
           responder_ip = $4,
           responded_at = NOW(),
           payload = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [status, disputeNote || null, responderName || null, ip || null, JSON.stringify(updatedPayload), reconId]
    );

    return res.json({
      success: true,
      reconciliation: updateRes.rows[0]
    });
  } catch (err: any) {
    console.error("Error in public POST /reconciliations/:reconId/respond:", err);
    return res.status(500).json({ error: err.message || "Failed to update reconciliation response" });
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

    const { ensureEnrakipsizTables } = await import("./admin");
    const { normalizeStorageUrl } = await import("./utils/imageStorage");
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

let storefrontGlobalTablesReady = false;
export async function ensureStorefrontGlobalTables() {
  if (storefrontGlobalTablesReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS store_product_alerts (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        product_id VARCHAR(120) NOT NULL,
        product_name TEXT,
        alert_type VARCHAR(40) DEFAULT 'back_in_stock',
        customer_name VARCHAR(255),
        customer_email VARCHAR(255),
        customer_phone VARCHAR(80),
        current_price NUMERIC(15,2) DEFAULT 0,
        target_price NUMERIC(15,2) DEFAULT 0,
        currency VARCHAR(16) DEFAULT 'TRY',
        status VARCHAR(32) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_store_product_alerts_store ON store_product_alerts(store_id);

      CREATE TABLE IF NOT EXISTS store_product_reviews (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        product_id VARCHAR(120) NOT NULL,
        product_name TEXT,
        customer_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255),
        rating INTEGER NOT NULL DEFAULT 5,
        comment TEXT NOT NULL,
        operator_reply TEXT,
        is_approved BOOLEAN DEFAULT TRUE,
        helpful_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_store_product_reviews_store_prod ON store_product_reviews(store_id, product_id);
    `);
    storefrontGlobalTablesReady = true;
  } catch (err) {
    console.warn("ensureStorefrontGlobalTables warning:", err);
  }
}

// Public POST: Guest Order & Cargo Tracking ("Siparişim Nerede?")
router.post("/orders/track", async (req: any, res) => {
  try {
    const { storeId, orderNumber, contact } = req.body || {};
    const rawOrder = String(orderNumber || "").trim().replace(/^#/, "");
    const rawContact = String(contact || "").trim();

    if (!rawOrder || !rawContact) {
      return res.status(400).json({ error: "Lütfen Sipariş Numarası ve Telefon / E-Posta bilginizi giriniz." });
    }

    const numericId = /^\d+$/.test(rawOrder) ? parseInt(rawOrder, 10) : -1;
    const cleanPhoneDigits = rawContact.replace(/\D/g, "").slice(-7);
    const cleanEmail = rawContact.toLowerCase();

    const queryParams: any[] = [];
    let storeFilter = "";
    if (storeId && !isNaN(Number(storeId))) {
      queryParams.push(Number(storeId));
      storeFilter = `AND s.store_id = $${queryParams.length}`;
    }

    queryParams.push(numericId);
    const idParamIdx = queryParams.length;
    queryParams.push(`%${rawOrder}%`);
    const strParamIdx = queryParams.length;

    const salesRes = await pool.query(
      `SELECT s.*
       FROM sales s
       WHERE (s.id = $${idParamIdx} OR COALESCE(s.notes, '') ILIKE $${strParamIdx})
       ${storeFilter}
       ORDER BY s.created_at DESC
       LIMIT 10`,
      queryParams
    );

    const matchedSale = salesRes.rows.find((row: any) => {
      const rowPhone = String(row.customer_phone || "").replace(/\D/g, "");
      const rowEmail = String(row.customer_email || "").trim().toLowerCase();
      const rowNotes = String(row.notes || "").toLowerCase();
      const rowName = String(row.customer_name || "").trim().toLowerCase();
      if (cleanPhoneDigits.length >= 7 && (rowPhone.includes(cleanPhoneDigits) || rowNotes.replace(/\D/g, "").includes(cleanPhoneDigits))) return true;
      if (cleanEmail.includes("@") && (rowEmail === cleanEmail || rowNotes.includes(cleanEmail))) return true;
      if (rowName && cleanEmail.length >= 3 && rowName.includes(cleanEmail)) return true;
      return false;
    });

    if (!matchedSale) {
      return res.status(404).json({
        error: "Girdiğiniz sipariş numarası ve iletişim bilgisiyle eşleşen bir sipariş bulunamadı."
      });
    }

    let orderItems: any[] = [];
    if (Array.isArray(matchedSale.items)) {
      orderItems = matchedSale.items;
    } else if (typeof matchedSale.items === "string") {
      try { orderItems = JSON.parse(matchedSale.items); } catch { orderItems = []; }
    }

    if (orderItems.length === 0) {
      const itemsRes = await pool.query(
        `SELECT si.product_id, si.quantity, si.price, COALESCE(p.name, 'Ürün #' || si.product_id::text) AS name
         FROM sale_items si
         LEFT JOIN products p ON p.id = si.product_id
         WHERE si.sale_id = $1`,
        [matchedSale.id]
      ).catch(() => ({ rows: [] as any[] }));
      orderItems = itemsRes.rows;
    }

    // Parse optional city/district from columns or notes ("E-posta: ... | İl: ... | Ülke: ...")
    let extractedCity = matchedSale.customer_city || "";
    if (!extractedCity && matchedSale.notes) {
      const cityMatch = String(matchedSale.notes).match(/İl:\s*([^|]+)/i);
      if (cityMatch && cityMatch[1]) extractedCity = cityMatch[1].trim();
    }
    const resolvedCarrier = String(matchedSale.shipping_carrier || matchedSale.shipping_company || "").trim();

    return res.json({
      success: true,
      order: {
        id: matchedSale.id,
        orderNumber: matchedSale.invoice_no || `#${matchedSale.id}`,
        status: matchedSale.status || "pending",
        paymentMethod: matchedSale.payment_method || "credit_card",
        totalAmount: Number(matchedSale.total_amount) || 0,
        currency: matchedSale.currency || "TRY",
        customerName: matchedSale.customer_name || "",
        customerCity: extractedCity,
        customerDistrict: matchedSale.customer_district || "",
        customerAddress: matchedSale.customer_address || "",
        shippingCompany: resolvedCarrier,
        shippingCarrier: resolvedCarrier,
        trackingNumber: String(matchedSale.tracking_number || "").trim(),
        cancellationReason: String(matchedSale.cancellation_reason || matchedSale.cancel_reason || "").trim(),
        paymentReceiptStatus: matchedSale.payment_receipt_status || null,
        selectedBankAccountName: matchedSale.selected_bank_account_name || null,
        items: orderItems,
        createdAt: matchedSale.created_at,
        updatedAt: matchedSale.updated_at || matchedSale.created_at,
      }
    });
  } catch (err: any) {
    console.error("Error in POST /api/public/orders/track:", err);
    return res.status(500).json({ error: "Sipariş sorgulanırken bir hata oluştu." });
  }
});

// Public POST: Back-in-Stock & Price Drop Alert Subscription ("Gelince / Fiyat Düşünce Haber Ver")
router.post("/stock-alerts", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const {
      storeId,
      productId,
      productName,
      alertType,
      customerName,
      customerEmail,
      customerPhone,
      currentPrice,
      targetPrice,
      currency
    } = req.body || {};

    if (!storeId || !productId || (!customerEmail && !customerPhone)) {
      return res.status(400).json({ error: "Lütfen e-posta veya telefon numaranızı giriniz." });
    }

    const insertRes = await pool.query(
      `INSERT INTO store_product_alerts
        (store_id, product_id, product_name, alert_type, customer_name, customer_email, customer_phone, current_price, target_price, currency, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
       RETURNING *`,
      [
        Number(storeId),
        String(productId),
        String(productName || ""),
        alertType === "price_drop" ? "price_drop" : "back_in_stock",
        String(customerName || ""),
        String(customerEmail || ""),
        String(customerPhone || ""),
        Number(currentPrice) || 0,
        Number(targetPrice) || 0,
        String(currency || "TRY")
      ]
    );

    return res.json({
      success: true,
      alert: insertRes.rows[0],
      message: alertType === "price_drop"
        ? "Fiyat alarmınız kaydedildi! Fiyat düştüğünde size haber vereceğiz."
        : "Stok bildirim talebiniz alındı! Ürün stoğa girdiğinde size haber vereceğiz."
    });
  } catch (err: any) {
    console.error("Error in POST /api/public/stock-alerts:", err);
    return res.status(500).json({ error: "Talep kaydedilirken hata oluştu." });
  }
});

// Public GET: Persistent Product Reviews for a Store / Product
router.get("/stores/:storeId/reviews", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const storeId = Number(req.params.storeId);
    const productId = req.query.productId ? String(req.query.productId) : null;
    if (!storeId || isNaN(storeId)) {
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

// Public POST: Submit a Product Review
router.post("/stores/:storeId/reviews", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const storeId = Number(req.params.storeId);
    const { productId, productName, customerName, customerEmail, rating, comment } = req.body || {};

    if (!storeId || !productId || !customerName || !comment) {
      return res.status(400).json({ error: "Lütfen adınızı ve yorumunuzu eksiksiz giriniz." });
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
