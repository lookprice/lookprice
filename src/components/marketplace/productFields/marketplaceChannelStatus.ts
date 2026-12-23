import {
  autoHydrateTargetAttributes,
  getCanonicalKey,
  resolveAttributeCanonicalKey,
  unwrapMarketplaceAttrValue,
} from "@/services/crossMarketplaceAttributeMapper";
import {
  getMarketplaceListingUrl,
  getMarketplaceMerchantPortalUrl,
  buildHepsiburadaProductUrl,
} from "@/utils/marketplaceUrls";
import { resolveScopedCategoryAttributes } from "@/data/marketplaceCategoriesData";
import {
  extractCatIdFromMapping,
  resolveDynamicAttrValue,
} from "./marketplaceFieldHelpers";

export type CoreMarketplaceKey =
  | "hepsiburada"
  | "trendyol"
  | "n11"
  | "amazon"
  | "pazarama";

export const CORE_MARKETPLACE_KEYS: CoreMarketplaceKey[] = [
  "hepsiburada",
  "trendyol",
  "n11",
  "amazon",
  "pazarama",
];

export type ChannelStatusKind = "active" | "pending" | "error" | "inactive";

export interface ChannelMeta {
  key: CoreMarketplaceKey;
  name: string;
  shortName: string;
  badgeClass: string;
  dotActiveClass: string;
  accentTextClass: string;
  accentBgClass: string;
  accentBorderClass: string;
  idLabelTr: string;
  idLabelEn: string;
  idPlaceholderTr: string;
  idPlaceholderEn: string;
}

export const CHANNEL_META: Record<CoreMarketplaceKey, ChannelMeta> = {
  hepsiburada: {
    key: "hepsiburada",
    name: "Hepsiburada",
    shortName: "HB",
    badgeClass: "bg-orange-600 text-white",
    dotActiveClass: "bg-orange-500",
    accentTextClass: "text-orange-700 dark:text-orange-300",
    accentBgClass: "bg-orange-50 dark:bg-orange-950/30",
    accentBorderClass: "border-orange-200 dark:border-orange-800/70",
    idLabelTr: "Hepsiburada SKU / Link",
    idLabelEn: "Hepsiburada SKU / URL",
    idPlaceholderTr: "HBCV000... veya hepsiburada.com linki",
    idPlaceholderEn: "HBCV000... or product URL",
  },
  trendyol: {
    key: "trendyol",
    name: "Trendyol",
    shortName: "TY",
    badgeClass: "bg-amber-600 text-white",
    dotActiveClass: "bg-amber-500",
    accentTextClass: "text-amber-700 dark:text-amber-300",
    accentBgClass: "bg-amber-50 dark:bg-amber-950/30",
    accentBorderClass: "border-amber-200 dark:border-amber-800/70",
    idLabelTr: "Trendyol Content ID / Link",
    idLabelEn: "Trendyol Content ID / URL",
    idPlaceholderTr: "Content ID veya trendyol.com linki",
    idPlaceholderEn: "Content ID or product URL",
  },
  n11: {
    key: "n11",
    name: "N11",
    shortName: "N11",
    badgeClass: "bg-red-600 text-white",
    dotActiveClass: "bg-red-500",
    accentTextClass: "text-red-700 dark:text-red-300",
    accentBgClass: "bg-red-50 dark:bg-red-950/30",
    accentBorderClass: "border-red-200 dark:border-red-800/70",
    idLabelTr: "N11 Ürün ID / Link",
    idLabelEn: "N11 Product ID / URL",
    idPlaceholderTr: "N11 ID veya n11.com/urun linki",
    idPlaceholderEn: "N11 ID or product URL",
  },
  amazon: {
    key: "amazon",
    name: "Amazon TR",
    shortName: "AMZ",
    badgeClass: "bg-slate-900 text-amber-300 dark:bg-amber-500 dark:text-slate-950",
    dotActiveClass: "bg-amber-400",
    accentTextClass: "text-slate-900 dark:text-amber-300",
    accentBgClass: "bg-slate-100 dark:bg-slate-800/60",
    accentBorderClass: "border-slate-300 dark:border-amber-700/60",
    idLabelTr: "Amazon ASIN / Link",
    idLabelEn: "Amazon ASIN / URL",
    idPlaceholderTr: "B0... (10 hane) veya amazon.com.tr/dp/...",
    idPlaceholderEn: "B0... ASIN or product URL",
  },
  pazarama: {
    key: "pazarama",
    name: "Pazarama",
    shortName: "PZR",
    badgeClass: "bg-blue-600 text-white",
    dotActiveClass: "bg-blue-500",
    accentTextClass: "text-blue-700 dark:text-blue-300",
    accentBgClass: "bg-blue-50 dark:bg-blue-950/30",
    accentBorderClass: "border-blue-200 dark:border-blue-800/70",
    idLabelTr: "Pazarama Kod / Link",
    idLabelEn: "Pazarama Code / URL",
    idPlaceholderTr: "Ürün kodu veya pazarama.com linki",
    idPlaceholderEn: "Product code or product URL",
  },
};

export interface MissingAttrRef {
  id: string;
  name: string;
}

export interface ProductMarketplaceChannelStatus {
  key: CoreMarketplaceKey;
  meta: ChannelMeta;
  status: ChannelStatusKind;
  statusLabel: string;
  externalId: string;
  listingUrl: string | null;
  isDirectUrl: boolean;
  merchantUrl: string;
  lastError: string;
  lastSync: string | null;
  lastSyncFormatted: string;
  mappedCategoryId: string;
  missingRequiredAttrs: MissingAttrRef[];
  totalRequiredAttrs: number;
  readyRequiredAttrs: number;
}

export interface UnifiedPoolAttribute {
  id: string;
  name: string;
  mandatory: boolean;
  type?: string;
  values?: string[];
  placeholder?: string;
  defaultValue?: string;
  canonicalKey: string;
  aliasIds: string[];
  sourceChannel: CoreMarketplaceKey;
  requiredBy: CoreMarketplaceKey[];
  usedBy: CoreMarketplaceKey[];
  isExternalExtra: boolean;
}

export const normalizeAttributeScalar = (raw: any): string => {
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "string") return raw.trim();
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (typeof raw === "object") {
    const candidate =
      raw.name ?? raw.value ?? raw.label ?? raw.displayName ?? raw.title ?? raw.id ?? "";
    if (candidate !== null && candidate !== undefined && typeof candidate !== "object") {
      return String(candidate).trim();
    }
  }
  return "";
};

export const normalizeAttributeOptionValues = (rawValues: any): string[] => {
  if (!Array.isArray(rawValues)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawValues) {
    const label = normalizeAttributeScalar(item);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    out.push(label);
  }
  return out;
};

export const parseMarketplaceDataSafe = (product: any): Record<string, any> => {
  let mp = product?.marketplace_data;
  if (typeof mp === "string") {
    try {
      mp = JSON.parse(mp);
    } catch {
      mp = {};
    }
  }
  return mp && typeof mp === "object" ? mp : {};
};

export const getMarketplaceSlice = (
  product: any,
  key: CoreMarketplaceKey
): Record<string, any> => {
  const mp = parseMarketplaceDataSafe(product);
  const slice = mp?.[key];
  return slice && typeof slice === "object" ? slice : {};
};

const cleanValidId = (val: any): string => {
  const s = String(val ?? "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "published") return "";
  return s;
};

const formatSyncDate = (raw: any, isTr: boolean): string => {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleString(isTr ? "tr-TR" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export const extractChannelSpecificCatId = (
  mapVal: any,
  mpKey: CoreMarketplaceKey
): string => {
  if (!mapVal) return "";
  let raw = "";
  if (typeof mapVal === "string") raw = mapVal.trim();
  else if (typeof mapVal === "number") raw = String(mapVal);
  else if (typeof mapVal === "object") {
    const channelVal = mapVal[mpKey] ?? mapVal.id ?? mapVal.categoryId;
    if (channelVal) raw = String(channelVal).trim();
  }
  if (
    !raw ||
    raw === "2147483647" ||
    raw === "0" ||
    raw === "null" ||
    raw === "undefined"
  ) {
    return "";
  }
  return raw;
};

export const resolveChannelMappedCategoryId = (
  mpKey: CoreMarketplaceKey,
  product: any,
  branding?: any,
  storeSettings?: any
): string => {
  const slice = getMarketplaceSlice(product, mpKey);
  const explicitOverride = extractCatIdFromMapping(slice.categoryId);
  if (explicitOverride) return explicitOverride;

  if (mpKey === "hepsiburada" && product?.hepsiburada_category_id) {
    const fromCol = extractCatIdFromMapping(product.hepsiburada_category_id);
    if (fromCol) return fromCol;
  }

  const catKey = product?.category ? String(product.category).trim() : "";
  const subCatKey = product?.sub_category ? String(product.sub_category).trim() : "";
  const hierarchicalKey = catKey && subCatKey ? `${catKey} > ${subCatKey}` : "";

  const settingsKey = `${mpKey}_settings`;
  const channelMaps: Array<{ map: any; specific: boolean }> = [
    ...(mpKey === "hepsiburada" && storeSettings?.categoryMappings
      ? [{ map: storeSettings.categoryMappings, specific: true }]
      : []),
    ...(branding?.[settingsKey]?.categoryMappings
      ? [{ map: branding[settingsKey].categoryMappings, specific: true }]
      : []),
    ...(branding?.categoryMappings
      ? [{ map: branding.categoryMappings, specific: false }]
      : []),
  ];

  // Specific keys first ("Main > Sub", then "Sub")
  for (const { map, specific } of channelMaps) {
    if (!map || typeof map !== "object") continue;
    for (const k of [hierarchicalKey, subCatKey]) {
      if (!k || !map[k]) continue;
      const val = specific
        ? extractChannelSpecificCatId(map[k], mpKey)
        : typeof map[k] === "object"
        ? extractChannelSpecificCatId(map[k], mpKey)
        : "";
      if (val) return val;
    }
  }

  // Fallback to parent category if no sub-category mapping matched
  for (const { map, specific } of channelMaps) {
    if (!map || typeof map !== "object" || !catKey || !map[catKey]) continue;
    const val = specific
      ? extractChannelSpecificCatId(map[catKey], mpKey)
      : typeof map[catKey] === "object"
      ? extractChannelSpecificCatId(map[catKey], mpKey)
      : "";
    if (val) return val;
  }

  return "";
};

const isHepsiburadaPendingProduct = (product: any, slice: Record<string, any>): boolean => {
  if (product?.is_hepsiburada_active) return false;
  const errLower = String(product?.hepsiburada_last_error || "").toLowerCase();
  const statusUpper = String(slice?.status || "").toUpperCase();
  const hasPendingStatus =
    statusUpper === "PENDING" ||
    statusUpper === "PENDING_APPROVAL" ||
    statusUpper === "WAITING" ||
    statusUpper === "IN_REVIEW" ||
    statusUpper === "WAITING_FOR_APPROVAL";
  const hasTrackingId = Boolean(slice?.trackingId || slice?.taskId);
  const hasPendingErr =
    errLower.includes("incele") ||
    errLower.includes("onay") ||
    errLower.includes("bekleniyor") ||
    errLower.includes("kuyruğunda") ||
    errLower.includes("pending");
  return hasPendingStatus || (hasTrackingId && (!errLower || hasPendingErr)) || hasPendingErr;
};

const isTrendyolPendingProduct = (product: any, slice: Record<string, any>): boolean => {
  if (product?.is_trendyol_active) return false;
  const errLower = String(product?.trendyol_last_error || "").toLowerCase();
  return (
    errLower.includes("incele") ||
    errLower.includes("bekleniyor") ||
    errLower.includes("kuyruğunda") ||
    (!product?.trendyol_last_error && Boolean(slice?.batchRequestId))
  );
};

const isN11PendingProduct = (product: any, slice: Record<string, any>): boolean => {
  if (product?.is_n11_active || product?.n11_last_error) return false;
  return (
    slice?.status === "PENDING" ||
    String(slice?.approvalStatus || "") === "5" ||
    String(slice?.rawStatus || "") === "InApproval"
  );
};

const isPazaramaPendingProduct = (product: any, slice: Record<string, any>): boolean => {
  if (product?.is_pazarama_active) return false;
  const statusUpper = String(slice?.status || "").toUpperCase();
  const errLower = String(product?.pazarama_last_error || "").toLowerCase();
  return (
    statusUpper === "PENDING" ||
    statusUpper === "IN_APPROVAL" ||
    statusUpper === "WAITING_APPROVAL" ||
    errLower.includes("onay") ||
    errLower.includes("incele")
  );
};

const isAmazonPendingProduct = (product: any, slice: Record<string, any>): boolean => {
  if (product?.is_amazon_active) return false;
  const statusUpper = String(slice?.status || "").toUpperCase();
  return statusUpper === "PENDING" || statusUpper === "SUBMITTED";
};

const resolveAttrValueForReadiness = (
  attr: any,
  mpKey: CoreMarketplaceKey,
  hydratedAttributes: Record<string, any>,
  sharedAttributes: Record<string, any>,
  storeCategoryAttrs: Record<string, any>,
  product: any
): string => {
  const attrsMap = sharedAttributes || {};
  const targetCanon = resolveAttributeCanonicalKey(attr.id, attr.name);
  const nameCanon = getCanonicalKey(attr.name || attr.id || "");
  let rawVal: any = attrsMap[attr.id];
  if (rawVal === undefined && Array.isArray(attr.aliasIds)) {
    for (const aid of attr.aliasIds) {
      if (attrsMap[aid] !== undefined) {
        rawVal = attrsMap[aid];
        break;
      }
    }
  }
  if (rawVal === undefined) {
    const matchKey = Object.keys(attrsMap).find((k) => {
      if (k.toLowerCase() === String(attr.id).toLowerCase()) return true;
      if (attr.name && k.toLowerCase() === String(attr.name).toLowerCase()) return true;
      const kc = resolveAttributeCanonicalKey(k);
      return Boolean((targetCanon && kc === targetCanon) || (nameCanon && kc === nameCanon));
    });
    if (matchKey !== undefined) rawVal = attrsMap[matchKey];
  }
  if (rawVal === "") return "";
  const direct = unwrapMarketplaceAttrValue(rawVal);
  if (direct) return direct;

  if (hydratedAttributes?.[attr.id]) return String(hydratedAttributes[attr.id]).trim();

  // Check store-level scoped category attribute defaults
  for (const [k, v] of Object.entries(storeCategoryAttrs || {})) {
    const kCanon = resolveAttributeCanonicalKey(k);
    if (
      k.toLowerCase() === String(attr.id).toLowerCase() ||
      (attr.name && k.toLowerCase() === String(attr.name).toLowerCase()) ||
      (kCanon && (kCanon === targetCanon || kCanon === nameCanon))
    ) {
      const resolved = resolveDynamicAttrValue(v, product);
      if (resolved) return resolved;
    }
  }

  // Fallback to defaultValue if declared on attribute schema
  if (attr.defaultValue) {
    const defVal = resolveDynamicAttrValue(attr.defaultValue, product);
    if (defVal) return defVal;
  }

  // Brand fallback from product card
  const idLower = String(attr.id || "").toLowerCase();
  const isBrand = idLower === "marka" || idLower.includes("brand") || String(attr.name || "").toLowerCase() === "marka";
  if (isBrand && (product?.brand || product?.brand_name)) {
    return String(product.brand || product.brand_name).trim();
  }

  // Channel-specific safeguard: never treat blank if product column covers canonical key
  if (mpKey && targetCanon) {
    if (targetCanon === "color" && product?.color) return String(product.color).trim();
    if (targetCanon === "warranty_months" && product?.warranty_months) return String(product.warranty_months).trim();
    if (targetCanon === "warranty_type" && product?.warranty_type) return String(product.warranty_type).trim();
    if (targetCanon === "origin_country" && product?.origin_country) return String(product.origin_country).trim();
    if (targetCanon === "material" && product?.material) return String(product.material).trim();
  }

  return "";
};

export const resolveProductMarketplaceChannelStatus = (opts: {
  mpKey: CoreMarketplaceKey;
  product: any;
  branding?: any;
  storeSettings?: any;
  channelAttributes?: any[];
  sharedAttributes?: Record<string, any>;
  isTr?: boolean;
}): ProductMarketplaceChannelStatus => {
  const {
    mpKey,
    product,
    branding,
    storeSettings,
    channelAttributes = [],
    sharedAttributes = {},
    isTr = true,
  } = opts;
  const meta = CHANNEL_META[mpKey];
  const slice = getMarketplaceSlice(product, mpKey);
  const mappedCategoryId = resolveChannelMappedCategoryId(mpKey, product, branding, storeSettings);

  // External ID resolution
  let externalId = "";
  let isActive = false;
  let lastError = "";
  let lastSync: string | null = null;
  let isPending = false;

  switch (mpKey) {
    case "hepsiburada": {
      externalId = cleanValidId(product?.hepsiburada_sku || slice.hepsiburadaSku || slice.hbSku);
      isActive = Boolean(product?.is_hepsiburada_active);
      lastError = String(product?.hepsiburada_last_error || "").trim();
      lastSync = product?.hepsiburada_last_sync || slice.lastSync || null;
      isPending = isHepsiburadaPendingProduct(product, slice);
      break;
    }
    case "trendyol": {
      externalId = cleanValidId(product?.trendyol_id || slice.contentId || slice.productContentId || slice.trendyolId);
      isActive = Boolean(product?.is_trendyol_active);
      lastError = String(product?.trendyol_last_error || "").trim();
      lastSync = product?.trendyol_last_sync || slice.lastSync || null;
      isPending = isTrendyolPendingProduct(product, slice);
      break;
    }
    case "n11": {
      externalId = cleanValidId(product?.n11_id || slice.n11Id || slice.productId);
      isActive = Boolean(product?.is_n11_active && externalId);
      lastError = String(product?.n11_last_error || "").trim();
      lastSync = product?.n11_last_sync || slice.lastSync || null;
      isPending = isN11PendingProduct(product, slice);
      break;
    }
    case "amazon": {
      const rawAsin = cleanValidId(product?.amazon_asin || slice.asin);
      externalId = rawAsin.length >= 9 && !rawAsin.startsWith("http") ? rawAsin.toUpperCase() : "";
      isActive = Boolean(product?.is_amazon_active && externalId);
      lastError = String(product?.amazon_last_error || slice.lastError || "").trim();
      lastSync = product?.amazon_last_sync || slice.lastSync || null;
      isPending = isAmazonPendingProduct(product, slice);
      break;
    }
    case "pazarama": {
      externalId = cleanValidId(product?.pazarama_id || slice.pazaramaId || slice.productId || slice.code);
      isActive = Boolean(product?.is_pazarama_active);
      lastError = String(product?.pazarama_last_error || "").trim();
      lastSync = product?.pazarama_last_sync || slice.lastSync || null;
      isPending = isPazaramaPendingProduct(product, slice);
      break;
    }
  }

  let status: ChannelStatusKind = "inactive";
  let statusLabel = isTr ? "Pasif" : "Inactive";
  if (isActive) {
    status = "active";
    statusLabel = isTr ? "Satışta" : "Live";
  } else if (isPending) {
    status = "pending";
    statusLabel = isTr ? "Onayda" : "Pending";
  } else if (lastError) {
    status = "error";
    statusLabel = isTr ? "Hatalı" : "Error";
  }

  const ownHbSellerName = String(
    branding?.hepsiburada_settings?.merchantName ||
      branding?.hepsiburada_settings?.storeName ||
      storeSettings?.merchantName ||
      storeSettings?.storeName ||
      ""
  ).trim();

  const listingUrl =
    getMarketplaceListingUrl(
      mpKey,
      {
        ...product,
        hepsiburada_sku: mpKey === "hepsiburada" ? externalId || product?.hepsiburada_sku : product?.hepsiburada_sku,
        amazon_asin: mpKey === "amazon" ? externalId || product?.amazon_asin : product?.amazon_asin,
        trendyol_id: mpKey === "trendyol" ? externalId || product?.trendyol_id : product?.trendyol_id,
        n11_id: mpKey === "n11" ? externalId || product?.n11_id : product?.n11_id,
        pazarama_id: mpKey === "pazarama" ? externalId || product?.pazarama_id : product?.pazarama_id,
      },
      {
        ...(mpKey === "hepsiburada" && ownHbSellerName ? { sellerName: ownHbSellerName } : {}),
        fallbackToSearch: false,
      }
    ) || null;

  const isDirectUrl = Boolean(
    listingUrl &&
      !listingUrl.includes("/ara?") &&
      !listingUrl.includes("/sr?q=") &&
      !listingUrl.includes("/arama?") &&
      !listingUrl.includes("/s?k=")
  );

  const merchantUrl = getMarketplaceMerchantPortalUrl(mpKey, product);

  // Readiness check against mandatory attributes for this channel
  const prodMainCat = String(product?.category || "").trim();
  const prodSubCat = String(product?.sub_category || "").trim();
  const prodLocalCatKey = prodMainCat && prodSubCat ? `${prodMainCat} > ${prodSubCat}` : prodMainCat;
  const scopedAttrOpts = {
    mainCategory: prodMainCat,
    subCategory: prodSubCat,
    includeMainFallback: true,
  };
  const mergedStoreAttrs: Record<string, any> = {
    ...resolveScopedCategoryAttributes(branding?.pazarama_settings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.amazon_settings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.n11_settings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.trendyol_settings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.hepsiburada_settings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts),
    ...(mpKey === "hepsiburada"
      ? resolveScopedCategoryAttributes(storeSettings?.categoryAttributes, prodLocalCatKey, mappedCategoryId, scopedAttrOpts)
      : {}),
  };

  const mergedChannelAttrs = {
    ...sharedAttributes,
    ...(slice.attributes && typeof slice.attributes === "object" ? slice.attributes : {}),
  };

  const { hydratedAttributes } = autoHydrateTargetAttributes(
    mpKey,
    channelAttributes,
    mergedChannelAttrs,
    product
  );

  const mandatoryAttrs = channelAttributes.filter((a) => Boolean(a?.mandatory));
  const missingRequiredAttrs: MissingAttrRef[] = [];
  for (const attr of mandatoryAttrs) {
    const val = resolveAttrValueForReadiness(
      attr,
      mpKey,
      hydratedAttributes,
      sharedAttributes,
      mergedStoreAttrs,
      product
    );
    if (!val) {
      missingRequiredAttrs.push({
        id: normalizeAttributeScalar(attr.id) || String(attr.id),
        name: normalizeAttributeScalar(attr.name) || normalizeAttributeScalar(attr.id) || String(attr.id),
      });
    }
  }

  return {
    key: mpKey,
    meta,
    status,
    statusLabel,
    externalId,
    listingUrl,
    isDirectUrl,
    merchantUrl,
    lastError,
    lastSync,
    lastSyncFormatted: formatSyncDate(lastSync, isTr),
    mappedCategoryId,
    missingRequiredAttrs,
    totalRequiredAttrs: mandatoryAttrs.length,
    readyRequiredAttrs: Math.max(0, mandatoryAttrs.length - missingRequiredAttrs.length),
  };
};

const CANONICAL_PREFERRED_LABEL_TR: Record<string, string> = {
  color: "Renk",
  brand: "Marka",
  warranty_months: "Garanti Süresi",
  warranty_type: "Garanti Tipi",
  origin_country: "Menşei",
  material: "Materyal",
  connection_type: "Bağlantı",
  vat_rate: "KDV",
};

const isNumericOrUuidKey = (raw: string): boolean =>
  /^\d+$/.test(raw.trim()) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(raw.trim());

/**
 * Hepsiburada-centered canonical attribute pool:
 * Starts with HB attributes as the primary source of truth, then merges any
 * mandatory attributes required by connected sibling marketplaces (Trendyol,
 * N11, Amazon TR, Pazarama) into a single canonical field per concept while
 * tracking every channel's raw attribute ID inside aliasIds.
 */
export const buildUnifiedCategoryAttributePool = (opts: {
  hbAttributes: any[];
  channelAttributesMap: Partial<Record<CoreMarketplaceKey, any[]>>;
  connectedKeys: CoreMarketplaceKey[];
}): UnifiedPoolAttribute[] => {
  const { hbAttributes = [], channelAttributesMap = {}, connectedKeys = [] } = opts;
  const pool: UnifiedPoolAttribute[] = [];
  const byCanon = new Map<string, UnifiedPoolAttribute>();
  const byLowerId = new Map<string, UnifiedPoolAttribute>();
  const byNameCanon = new Map<string, UnifiedPoolAttribute>();

  const registerAttr = (rawAttr: any, sourceChannel: CoreMarketplaceKey, isExternalExtra: boolean) => {
    if (!rawAttr || (rawAttr.id === undefined && rawAttr.name === undefined)) return;
    const id = normalizeAttributeScalar(rawAttr.id) || normalizeAttributeScalar(rawAttr.name);
    if (!id) return;
    const name = normalizeAttributeScalar(rawAttr.name) || id;
    const lowerId = id.toLowerCase();
    const canonicalKey = resolveAttributeCanonicalKey(id, name) || lowerId;
    const nameCanon = getCanonicalKey(name);
    const isMand = Boolean(rawAttr.mandatory);
    const normalizedValues = normalizeAttributeOptionValues(
      rawAttr.values ?? rawAttr.attributeValues
    );

    const existing =
      byCanon.get(canonicalKey) ||
      byLowerId.get(lowerId) ||
      (nameCanon ? byNameCanon.get(nameCanon) : undefined);

    if (existing) {
      if (!existing.aliasIds.includes(id)) existing.aliasIds.push(id);
      if (!existing.usedBy.includes(sourceChannel)) existing.usedBy.push(sourceChannel);
      if (isMand) {
        existing.mandatory = true;
        if (!existing.requiredBy.includes(sourceChannel)) {
          existing.requiredBy.push(sourceChannel);
        }
      }
      // Prefer a human-readable primary attribute ID/name when the earlier entry came from an opaque numeric/UUID ID
      if (existing.sourceChannel !== "hepsiburada" && isNumericOrUuidKey(existing.id) && !isNumericOrUuidKey(id)) {
        existing.id = id;
        byLowerId.set(id.toLowerCase(), existing);
      }
      if (CANONICAL_PREFERRED_LABEL_TR[canonicalKey] && existing.sourceChannel !== "hepsiburada") {
        existing.name = CANONICAL_PREFERRED_LABEL_TR[canonicalKey];
      }
      // Enrich missing options list if sibling provides select values and hub doesn't
      if (
        (!existing.values || existing.values.length === 0) &&
        normalizedValues.length > 0
      ) {
        existing.values = normalizedValues;
        existing.type = rawAttr.type || "select";
      }
      return;
    }

    const preferredDisplayName =
      sourceChannel !== "hepsiburada" && CANONICAL_PREFERRED_LABEL_TR[canonicalKey]
        ? CANONICAL_PREFERRED_LABEL_TR[canonicalKey]
        : name;

    const entry: UnifiedPoolAttribute = {
      id,
      name: preferredDisplayName,
      mandatory: isMand,
      type: rawAttr.type || (normalizedValues.length > 0 ? "select" : "text"),
      values: normalizedValues.length > 0 ? normalizedValues : undefined,
      placeholder: normalizeAttributeScalar(rawAttr.placeholder) || undefined,
      defaultValue: normalizeAttributeScalar(rawAttr.defaultValue) || undefined,
      canonicalKey,
      aliasIds: [id],
      sourceChannel,
      requiredBy: isMand ? [sourceChannel] : [],
      usedBy: [sourceChannel],
      isExternalExtra,
    };

    pool.push(entry);
    byCanon.set(canonicalKey, entry);
    byLowerId.set(lowerId, entry);
    if (nameCanon && !byNameCanon.has(nameCanon)) {
      byNameCanon.set(nameCanon, entry);
    }
  };

  // 1) Center hub: Hepsiburada attributes first
  for (const attr of hbAttributes) {
    registerAttr(attr, "hepsiburada", false);
  }

  // 2) Connected sibling marketplaces merge (mandatory attributes always pulled in)
  for (const mpKey of connectedKeys) {
    if (mpKey === "hepsiburada") continue;
    const siblingAttrs = channelAttributesMap[mpKey] || [];
    for (const attr of siblingAttrs) {
      const id = String(attr?.id || "").trim();
      const name = String(attr?.name || id).trim();
      const canon = resolveAttributeCanonicalKey(id, name) || id.toLowerCase();
      const nameCanon = getCanonicalKey(name);
      const alreadyExists =
        byCanon.has(canon) ||
        byLowerId.has(id.toLowerCase()) ||
        (nameCanon ? byNameCanon.has(nameCanon) : false);
      if (alreadyExists || attr?.mandatory) {
        registerAttr(attr, mpKey, !alreadyExists);
      }
    }
  }

  // Sort: mandatory HB core first -> mandatory multi-channel -> optional
  return pool.sort((a, b) => {
    if (a.mandatory !== b.mandatory) return a.mandatory ? -1 : 1;
    if (a.isExternalExtra !== b.isExternalExtra) return a.isExternalExtra ? 1 : -1;
    return 0;
  });
};

export const parseMarketplaceIdOrUrl = (
  mpKey: CoreMarketplaceKey,
  rawInput: string,
  product: any,
  branding: any,
  storeSettings: any,
  existingSlice: Record<string, any>
): { extractedId: string; directUrl: string; updatedSlice: Record<string, any> } => {
  const raw = String(rawInput || "").trim();
  const nowIso = new Date().toISOString();

  if (mpKey === "hepsiburada") {
    let extractedSku = raw;
    let directUrl = "";
    if (raw.startsWith("http") || raw.includes("hepsiburada.com")) {
      directUrl = raw.startsWith("http") ? raw : `https://${raw}`;
      const pmMatch = raw.match(/-pm-([A-Za-z0-9]+)/i);
      const pMatch = raw.match(/-p-([A-Za-z0-9]+)/i);
      const hbcvMatch = raw.match(/HBCV[0-9A-Z]+/i);
      const hbcMatch = raw.match(/HBC[0-9A-Z]+/i);
      const bsMatch = raw.match(/BS[0-9A-Z]+/i);
      extractedSku = (pmMatch?.[1] || pMatch?.[1] || hbcvMatch?.[0] || hbcMatch?.[0] || bsMatch?.[0] || raw).toUpperCase();
    } else {
      const m = raw.match(/HBCV[0-9A-Z]+/i) || raw.match(/HBC[0-9A-Z]+/i) || raw.match(/BS[0-9A-Z]+/i);
      extractedSku = (m?.[0] || raw).toUpperCase();
    }
    const ownHbSeller = String(
      branding?.hepsiburada_settings?.merchantName ||
        branding?.hepsiburada_settings?.storeName ||
        storeSettings?.merchantName ||
        storeSettings?.storeName ||
        ""
    ).trim();
    directUrl =
      buildHepsiburadaProductUrl({
        name: product?.name || "urun",
        hepsiburadaSku: extractedSku || null,
        directUrl: directUrl || null,
        sellerName: ownHbSeller || null,
        fallbackToSearch: false,
      }) || directUrl;
    return {
      extractedId: extractedSku,
      directUrl,
      updatedSlice: {
        ...existingSlice,
        hepsiburadaSku: extractedSku,
        productId: extractedSku.startsWith("HBCV") ? existingSlice.productId || extractedSku : extractedSku,
        productUrl: directUrl,
        status: "ACTIVE",
        isSalable: true,
        lastSync: nowIso,
      },
    };
  }

  if (mpKey === "amazon") {
    let extractedAsin = raw;
    let directUrl = "";
    if (raw.startsWith("http")) {
      directUrl = raw;
      const m = raw.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (m) extractedAsin = m[1].toUpperCase();
    } else {
      const m = raw.match(/[A-Z0-9]{10}/i);
      if (m) extractedAsin = m[0].toUpperCase();
    }
    if (!directUrl && extractedAsin) directUrl = `https://www.amazon.com.tr/dp/${extractedAsin}`;
    return {
      extractedId: extractedAsin,
      directUrl,
      updatedSlice: {
        ...existingSlice,
        asin: extractedAsin,
        sku: existingSlice.sku || product?.sku || product?.barcode || extractedAsin,
        productUrl: directUrl,
        status: "ACTIVE",
        lastSync: nowIso,
      },
    };
  }

  if (mpKey === "trendyol") {
    let extractedId = raw;
    let directUrl = "";
    if (raw.startsWith("http") || raw.includes("trendyol.com")) {
      directUrl = raw.startsWith("http") ? raw : `https://${raw}`;
      const m = raw.match(/-p-(\d+)/i);
      if (m) extractedId = m[1];
    } else {
      const m = raw.match(/\d{5,}/);
      if (m) extractedId = m[0];
    }
    return {
      extractedId,
      directUrl,
      updatedSlice: {
        ...existingSlice,
        contentId: extractedId,
        productContentId: extractedId,
        productUrl: directUrl || existingSlice.productUrl || "",
        status: "ACTIVE",
        lastSync: nowIso,
      },
    };
  }

  if (mpKey === "n11") {
    let extractedId = raw;
    let directUrl = "";
    if (raw.startsWith("http") || raw.includes("n11.com")) {
      directUrl = raw.startsWith("http") ? raw : `https://${raw}`;
      const m = raw.match(/-(\d{6,})(?:$|\?|\/)/i);
      if (m) extractedId = m[1];
    } else {
      const m = raw.match(/\d{5,}/);
      if (m) extractedId = m[0];
    }
    return {
      extractedId,
      directUrl,
      updatedSlice: {
        ...existingSlice,
        n11Id: extractedId,
        productId: extractedId,
        productUrl: directUrl || existingSlice.productUrl || "",
        status: "ACTIVE",
        lastSync: nowIso,
      },
    };
  }

  // Pazarama
  let extractedId = raw;
  let directUrl = "";
  if (raw.startsWith("http") || raw.includes("pazarama.com")) {
    directUrl = raw.startsWith("http") ? raw : `https://${raw}`;
    const m = raw.match(/-p-([A-Za-z0-9-]+)/i);
    if (m) extractedId = m[1];
  }
  return {
    extractedId,
    directUrl,
    updatedSlice: {
      ...existingSlice,
      pazaramaId: extractedId,
      code: extractedId,
      productUrl: directUrl || existingSlice.productUrl || "",
      status: "ACTIVE",
      lastSync: nowIso,
    },
  };
};
