import crypto from "crypto";
import { pool } from "../../models/db";

const ALLOWED_RECEIPT_DATA_PREFIXES = [
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/png;base64,",
  "data:image/webp;base64,",
  "data:application/pdf;base64,"
];
const MAX_RECEIPT_DATA_URL_LENGTH = 5_800_000; // ~4MB binary limit

export function validatePaymentReceiptUpload(rawData?: any, rawName?: any): { dataUrl: string; fileName: string } | null {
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
      publicApiCache.del(`dm_products_${sid}`);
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
        publicApiCache.del(`dm_products_${row.id}`);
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
          publicApiCache.del(`digital_menu_${pr.id}`);
          publicApiCache.del(`dm_info_${pr.id}`);
          publicApiCache.del(`dm_products_${pr.id}`);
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
      publicApiCache.del(`dm_products_${s}`);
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
export function slimSectorDataForList(rawSec: any): Record<string, any> {
  if (!rawSec || typeof rawSec !== "object") return {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawSec)) {
    if (k === "fixture_photos" || k === "shadow_notification_logs" || k === "b2b_source") continue;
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

export function generateIyzicoSignature(apiKey: string, secretKey: string, randomString: string, payload: any) {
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

export async function getPayPalAccessToken(clientId: string, secret: string, sandbox: boolean) {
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

export async function findPublicStoreRow(rawIdentifier: string, selectCols: string) {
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

export const parseJsonSafe = (val: any, fallback: any) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "object") return val;
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return fallback; }
  }
  return fallback;
};

export const computeProductStockQty = (p: any): number => {
  if (!p) return 0;
  const vars = parseJsonSafe(p.variants, []);
  if (Array.isArray(vars) && vars.length > 0) {
    return Math.max(0, vars.reduce((acc: number, v: any) => acc + Math.max(0, Number(v?.stock_quantity ?? v?.stock) || 0), 0));
  }
  return Math.max(0, Number(p.stock_quantity ?? 0) || 0);
};

export const PUBLIC_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';

export async function findStoreByIdentifier(identifier: string) {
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


export function normalizePhoneLast10(raw: unknown): string {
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

export function isGuestPasswordHash(pwd: unknown): boolean {
  const s = String(pwd || '').trim();
  return !s || GUEST_PASSWORD_SENTINELS.has(s);
}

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
        reference_no VARCHAR(80),
        alert_type VARCHAR(40) DEFAULT 'back_in_stock',
        channel VARCHAR(32) DEFAULT 'web',
        customer_name VARCHAR(255),
        customer_email VARCHAR(255),
        customer_phone VARCHAR(80),
        current_price NUMERIC(15,2) DEFAULT 0,
        target_price NUMERIC(15,2) DEFAULT 0,
        currency VARCHAR(16) DEFAULT 'TRY',
        status VARCHAR(32) DEFAULT 'pending',
        notified_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE store_product_alerts ADD COLUMN IF NOT EXISTS reference_no VARCHAR(80);
      ALTER TABLE store_product_alerts ADD COLUMN IF NOT EXISTS channel VARCHAR(32) DEFAULT 'web';
      ALTER TABLE store_product_alerts ADD COLUMN IF NOT EXISTS notified_at TIMESTAMP;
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
