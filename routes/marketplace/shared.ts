import { pool } from "../../models/db";
import { getAuthorizedStoreId } from "../../middleware/auth";

export async function checkIsDemoStore(storeId: number): Promise<boolean> {
  try {
    const res = await pool.query("SELECT slug, name, branding FROM stores WHERE id = $1", [storeId]);
    const row = res.rows[0];
    if (!row) return false;
    const slug = (row.slug || "").toLowerCase();
    const name = (row.name || "").toLowerCase();
    let branding = row.branding || {};
    if (typeof branding === 'string') {
      try { branding = JSON.parse(branding); } catch (e) { branding = {}; }
    }
    return slug.includes("demo") || name.includes("demo") || branding.is_demo === true;
  } catch (e) {
    return false;
  }
}

// Helper to parse Turkish / ISO marketplace order dates safely
export const parseMarketplaceOrderDate = (rawDateStr: any): Date => {
  if (!rawDateStr) return new Date();
  if (rawDateStr instanceof Date) return rawDateStr;

  const str = String(rawDateStr).trim();
  if (!str) return new Date();

  // 1. Match DD/MM/YYYY or DD.MM.YYYY (e.g., "28/09/2026 15:34:00" or "28.09.2026 15:34:00")
  const trMatch = str.match(/^(\d{2})[\/\.](\d{2})[\/\.](\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (trMatch) {
    const day = parseInt(trMatch[1], 10);
    const month = parseInt(trMatch[2], 10) - 1;
    const year = parseInt(trMatch[3], 10);
    const hour = trMatch[4] ? parseInt(trMatch[4], 10) : 0;
    const min = trMatch[5] ? parseInt(trMatch[5], 10) : 0;
    const sec = trMatch[6] ? parseInt(trMatch[6], 10) : 0;
    const parsed = new Date(year, month, day, hour, min, sec);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // 2. Standard ISO / timestamp parse
  const parsedIso = new Date(str);
  if (!isNaN(parsedIso.getTime())) return parsedIso;

  return new Date();
};

export function resolveCategoryAttributeValue(rawVal: any, p: any): string {
  if (rawVal === undefined || rawVal === null) return "";
  let valStr = "";
  if (typeof rawVal === "object") {
    if (Array.isArray(rawVal)) return rawVal.filter(Boolean).join(", ");
    valStr = rawVal.value !== undefined ? String(rawVal.value) : "";
  } else {
    valStr = String(rawVal);
  }
  valStr = valStr.trim();
  if (!valStr) return "";
  if (valStr.startsWith("$product.")) {
    const firstVar = Array.isArray(p?.variants) && p.variants.length > 0 ? p.variants[0] : null;
    let mpAttrs: any = {};
    if (p?.marketplace_data) {
      try {
        const mp = typeof p.marketplace_data === "string" ? JSON.parse(p.marketplace_data) : p.marketplace_data;
        mpAttrs = mp?.attributes || mp?.hepsiburada?.attributes || {};
      } catch {
        mpAttrs = {};
      }
    }
    switch (valStr) {
      case "$product.brand": return String(p?.brand || p?.brand_name || mpAttrs?.Marka || "").trim();
      case "$product.color": return String(p?.color || mpAttrs?.Renk || mpAttrs?.color || p?.sector_data?.color || firstVar?.color_name || firstVar?.color || "").trim();
      case "$product.warranty_months": return String(p?.warranty_months || p?.warranty || mpAttrs?.GarantiSuresi || "24").trim();
      case "$product.warranty_type": return String(p?.warranty_type || mpAttrs?.GarantiTipi || "Resmi Distribütör Garantili").trim();
      case "$product.origin_country": return String(p?.origin_country || mpAttrs?.Mensei || "TR").trim();
      case "$product.material": return String(p?.material || mpAttrs?.Materyal || mpAttrs?.material || "").trim();
      case "$product.name": return String(p?.name || "").trim();
      case "$product.barcode": return String(p?.barcode || "").trim();
      case "$product.model": return String(p?.model || p?.author || "").trim();
      case "$product.tax_rate":
      case "$product.kdv": return String(p?.tax_rate ?? p?.vat_rate ?? 20);
      case "$product.sku":
      case "$product.product_code": return String(p?.sku || p?.product_code || p?.barcode || "").trim();
      case "$product.description": return String(p?.description || p?.name || "").trim();
      case "$product.category": return String(p?.category || "").trim();
      case "$product.sub_category": return String(p?.sub_category || "").trim();
      case "$product.price": return p?.price !== undefined && p?.price !== null ? String(p.price) : "";
      case "$product.variant_color": return String(p?.color || mpAttrs?.Renk || p?.sector_data?.color || firstVar?.color_name || firstVar?.color || "").trim();
      case "$product.variant_size": return String(p?.size || p?.sector_data?.size || firstVar?.size || "").trim();
      default: return "";
    }
  }
  return valStr;
}

export function normalizeMarketplaceImageUrl(
  raw: any,
  req: any,
  options?: { stripQueryForExtension?: boolean }
): string | null {
  if (!raw) return null;
  let candidate = "";
  if (typeof raw === "string") {
    candidate = raw.trim();
  } else if (typeof raw === "object") {
    candidate = String(raw.url || raw.imageUrl || raw.src || "").trim();
  }
  if (!candidate || candidate.startsWith("data:") || candidate.startsWith("blob:")) {
    return null;
  }

  if (candidate.startsWith("/")) {
    const envBase = process.env.PUBLIC_APP_URL || process.env.APP_URL;
    const host = req?.get?.("host") || "lookprice.net";
    if (envBase && /^https?:\/\//i.test(envBase) && host.includes("localhost")) {
      candidate = `${envBase.replace(/\/$/, "")}${candidate}`;
    } else {
      const protocol =
        req?.protocol === "http" && !host.includes("localhost")
          ? "https"
          : req?.protocol || "https";
      candidate = `${protocol}://${host}${candidate}`;
    }
  } else if (!/^https?:\/\//i.test(candidate)) {
    const baseOrigin = (process.env.PUBLIC_APP_URL || process.env.APP_URL || "https://lookprice.net").replace(/\/$/, "");
    candidate = `${baseOrigin}/${candidate.replace(/^\/+/, "")}`;
  }

  const isOwnStoragePath = /\/(?:api\/storage|uploads)\//i.test(candidate);
  if (!isOwnStoragePath && /\.webp($|\?)/i.test(candidate)) {
    candidate = candidate.replace(/\.webp($|\?)/i, ".jpg$1");
  }

  if (
    options?.stripQueryForExtension &&
    candidate.includes("?") &&
    /\.(jpe?g|png|webp)$/i.test(candidate.split("?")[0])
  ) {
    candidate = candidate.split("?")[0];
  }

  if (!/^https?:\/\//i.test(candidate)) {
    return null;
  }
  return candidate;
}

export function extractProductMarketplaceImages(
  p: any,
  req: any,
  options?: {
    maxCount?: number;
    userAttrs?: Record<string, any>;
    mpData?: any;
    stripQueryForExtension?: boolean;
  }
): string[] {
  const maxCount = Math.max(1, options?.maxCount ?? 8);
  const rawList: any[] = [];
  const userAttrs = options?.userAttrs || {};
  const mpAttrs = options?.mpData?.attributes || {};

  // 1. Primary cover image always comes first (explicit Image1 override -> product.image_url)
  if (userAttrs?.Image1) rawList.push(userAttrs.Image1);
  if (mpAttrs?.Image1) rawList.push(mpAttrs.Image1);
  if (p?.image_url) rawList.push(p.image_url);

  // 2. Product multi-image gallery (`products.images` JSONB array, stringified JSON, or delimited list)
  let galleryImages: any[] = [];
  if (Array.isArray(p?.images)) {
    galleryImages = p.images;
  } else if (typeof p?.images === "string" && p.images.trim()) {
    const trimmed = p.images.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) galleryImages = parsed;
      } catch {
        galleryImages = [];
      }
    } else {
      galleryImages = trimmed.split(/[\n\r;|,]+/).map((s: string) => s.trim()).filter(Boolean);
    }
  }
  for (const img of galleryImages) {
    rawList.push(img);
  }

  // 3. Explicit Image2..Image10 attribute overrides if present
  for (let i = 2; i <= 10; i++) {
    const key = `Image${i}`;
    if (userAttrs?.[key]) rawList.push(userAttrs[key]);
    if (mpAttrs?.[key]) rawList.push(mpAttrs[key]);
  }

  const seen = new Set<string>();
  const resolved: string[] = [];
  for (const item of rawList) {
    const normalized = normalizeMarketplaceImageUrl(item, req, {
      stripQueryForExtension: options?.stripQueryForExtension,
    });
    if (!normalized) continue;
    const dedupeKey = /\/api\/storage\//i.test(normalized)
      ? normalized.split("?")[0].toLowerCase()
      : normalized.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    resolved.push(normalized);
    if (resolved.length >= maxCount) break;
  }

  return resolved;
}

export function resolveProductScopedCategoryAttrs(
  attrMap: Record<string, Record<string, any>> | undefined | null,
  p: any,
  categoryId: string | number | ""
): Record<string, any> {
  if (!attrMap || typeof attrMap !== "object" || !categoryId) return {};
  const cleanId = String(categoryId).trim();
  const cat1 = String(p?.category || "").trim();
  const sub1 = String(p?.sub_category || "").trim();
  const cat2 = String(p?.category_2 || "").trim();
  const sub2 = String(p?.sub_category_2 || "").trim();

  const candidateKeys: string[] = [];
  if (cat1 && sub1) {
    candidateKeys.push(`${cat1} > ${sub1}::${cleanId}`, `${cat1}>${sub1}::${cleanId}`, `${sub1}::${cleanId}`, `${cat1} > ${sub1}`);
  }
  if (cat2 && sub2) {
    candidateKeys.push(`${cat2} > ${sub2}::${cleanId}`, `${cat2}>${sub2}::${cleanId}`, `${sub2}::${cleanId}`, `${cat2} > ${sub2}`);
  }
  if (cat1) {
    candidateKeys.push(`${cat1}::${cleanId}`, cat1);
  }
  if (cat2) {
    candidateKeys.push(`${cat2}::${cleanId}`, cat2);
  }
  candidateKeys.push(cleanId);

  for (const key of candidateKeys) {
    const bucket = attrMap[key];
    if (bucket && typeof bucket === "object") {
      return bucket;
    }
  }
  return {};
}

export type IndexedMarketplaceCategory = {
  id: string | number;
  name: string;
  displayName: string;
  paths: string[];
  leaf: boolean;
  available: boolean;
  status: string;
  sector: string;
  _normName: string;
  _normFull: string;
  _idStr: string;
};

export function stripCategoryIndexFields(c: IndexedMarketplaceCategory) {
  return {
    id: c.id,
    name: c.name,
    displayName: c.displayName,
    paths: c.paths,
    leaf: c.leaf,
    available: c.available,
    status: c.status,
    sector: c.sector
  };
}

// Helper to resolve target storeId across SuperAdmin, StoreAdmin, and slug header
export async function resolveIntegrationStoreId(req: any): Promise<number | null> {
  const rawStoreId = req.query?.storeId || req.body?.storeId;
  const parsedStoreId = rawStoreId ? parseInt(String(rawStoreId), 10) : undefined;
  const authorizedId = await getAuthorizedStoreId(req, !isNaN(parsedStoreId as number) ? parsedStoreId : undefined);
  if (authorizedId) return authorizedId;

  // Fallback to x-store-slug header for SuperAdmin when storeId query param was omitted
  const slugHeader = req.headers?.["x-store-slug"];
  if (slugHeader && req.user?.role === "superadmin") {
    const slugRes = await pool.query("SELECT id FROM stores WHERE LOWER(slug) = LOWER($1) LIMIT 1", [String(slugHeader)]);
    if (slugRes.rows[0]?.id) return slugRes.rows[0].id;
  }
  return req.user?.store_id || null;
}
