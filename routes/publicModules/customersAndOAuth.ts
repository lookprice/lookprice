import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../models/db";
import { JWT_SECRET } from "../../middleware/auth";
import {
  normalizePhoneLast10,
  isGuestPasswordHash,
} from "./shared";

const router = express.Router();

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


export default router;
