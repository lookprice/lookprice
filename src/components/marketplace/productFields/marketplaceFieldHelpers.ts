import { pruneCanonicalAliases } from "@/services/crossMarketplaceAttributeMapper";
import { buildHepsiburadaProductUrl } from "@/utils/marketplaceUrls";

export const getHbData = (prod: any) => {
  let mp = prod?.marketplace_data;
  if (typeof mp === "string") {
    try {
      mp = JSON.parse(mp);
    } catch {
      mp = {};
    }
  }
  const hb = mp?.hepsiburada || {};
  const universalAttrs = mp?.attributes || {};
  let mergedAttributes: Record<string, any> = { ...universalAttrs };
  Object.entries(hb.attributes || {}).forEach(([k, v]) => {
    mergedAttributes = pruneCanonicalAliases(mergedAttributes, k);
    mergedAttributes[k] = v;
  });

  return {
    categoryId: String(hb.categoryId || mp?.categoryId || ""),
    attributes: mergedAttributes,
    hepsiburadaSku: hb.hepsiburadaSku || hb.hbSku || prod?.hepsiburada_sku || "",
    productUrl: hb.productUrl || "",
  };
};

export const getAmzData = (prod: any) => {
  let mp = prod?.marketplace_data;
  if (typeof mp === "string") {
    try {
      mp = JSON.parse(mp);
    } catch {
      mp = {};
    }
  }
  const amz = mp?.amazon || {};
  return {
    asin: prod?.amazon_asin || amz.asin || "",
    sku: prod?.amazon_sku || amz.sku || "",
    productUrl: amz.productUrl || (prod?.amazon_asin ? `https://www.amazon.com.tr/dp/${prod.amazon_asin}` : ""),
  };
};

export const extractCatIdFromMapping = (mapVal: any): string => {
  if (!mapVal) return "";
  let raw = "";
  if (typeof mapVal === "string") raw = mapVal.trim();
  else if (typeof mapVal === "number") raw = String(mapVal);
  else if (typeof mapVal === "object") {
    const found =
      mapVal.hepsiburada ||
      mapVal.n11 ||
      mapVal.trendyol ||
      mapVal.amazon ||
      mapVal.pazarama ||
      mapVal.id ||
      mapVal.categoryId;
    if (found) raw = String(found).trim();
  }
  // Filter out invalid/poisoned placeholder category IDs (such as 2147483647 which points to Car Seat Covers)
  if (!raw || raw === "2147483647" || raw === "0" || raw === "null" || raw === "undefined") {
    return "";
  }
  return raw;
};

export const getMappingForKeys = (
  key1: string,
  key2: string,
  key3: string,
  storeSettings?: any,
  branding?: any
) => {
  const maps = [
    storeSettings?.categoryMappings,
    branding?.categoryMappings,
    branding?.hepsiburada_settings?.categoryMappings,
    branding?.n11_settings?.categoryMappings,
    branding?.trendyol_settings?.categoryMappings,
    branding?.pazarama_settings?.categoryMappings,
    branding?.amazon_settings?.categoryMappings,
  ];

  // First pass: check specific hierarchical ("Parent > Child") and child ("sub_category") keys across all maps
  for (const map of maps) {
    if (!map || typeof map !== "object") continue;
    if (key1 && map[key1]) {
      const res = extractCatIdFromMapping(map[key1]);
      if (res) return res;
    }
    if (key2 && map[key2]) {
      const res = extractCatIdFromMapping(map[key2]);
      if (res) return res;
    }
  }

  // Second pass: only fall back to parent category key if no child key exists
  if (!key2) {
    for (const map of maps) {
      if (!map || typeof map !== "object") continue;
      if (key3 && map[key3]) {
        const res = extractCatIdFromMapping(map[key3]);
        if (res) return res;
      }
    }
  }
  return "";
};

export const isForeignMarketplaceAttrKey = (key: string): boolean => {
  const k = String(key || "").trim();
  if (!k) return true;
  if (/^\d+$/.test(k)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k)) return true;
  return false;
};

const HB_UNIVERSAL_SAFE_ATTR_KEYS = new Set([
  "Marka",
  "GarantiSuresi",
  "tax_vat_rate",
  "UrunAdi",
  "UrunAciklamasi",
  "Barcode",
  "merchantSku",
  "VaryantGroupID",
  "kg",
  "Video1",
]);

export const filterAttributesForHepsiburada = (
  attrs: Record<string, any> | undefined,
  hbAllowedAttrIds?: string[] | Set<string>
): Record<string, any> => {
  if (!attrs || typeof attrs !== "object") return {};
  const allowedSet =
    hbAllowedAttrIds instanceof Set
      ? hbAllowedAttrIds
      : Array.isArray(hbAllowedAttrIds) && hbAllowedAttrIds.length > 0
      ? new Set(hbAllowedAttrIds.map((id) => String(id || "").trim()).filter(Boolean))
      : null;
  const allowedLower = allowedSet
    ? new Set(Array.from(allowedSet).map((id) => id.toLowerCase()))
    : null;

  const filtered: Record<string, any> = {};
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    if (isForeignMarketplaceAttrKey(k)) {
      if (allowedSet && allowedSet.has(k)) {
        filtered[k] = v;
      }
      return;
    }
    if (allowedSet && allowedLower) {
      if (HB_UNIVERSAL_SAFE_ATTR_KEYS.has(k) || allowedSet.has(k) || allowedLower.has(k.toLowerCase())) {
        filtered[k] = v;
      }
      return;
    }
    filtered[k] = v;
  });
  return filtered;
};

export const cleanSiblingAttributesForTarget = (
  existingMpAttrs: Record<string, any> | undefined,
  sharedAttributes: Record<string, any>
) => {
  let cleaned: Record<string, any> = { ...(existingMpAttrs || {}) };
  Object.keys(sharedAttributes).forEach((key) => {
    cleaned = pruneCanonicalAliases(cleaned, key);
  });
  return { ...cleaned, ...sharedAttributes };
};

export const buildFullMarketplacePayload = (
  product: any,
  hbSlice: any,
  amzSlice: any | undefined,
  fallbackAmzData: any,
  extraChannelSlices?: Partial<Record<"trendyol" | "n11" | "pazarama", any>>,
  hbAllowedAttrIds?: string[] | Set<string>
) => {
  let existingMp = product?.marketplace_data;
  if (typeof existingMp === "string") {
    try {
      existingMp = JSON.parse(existingMp);
    } catch {
      existingMp = {};
    }
  }
  existingMp = typeof existingMp === "object" && existingMp !== null ? existingMp : {};
  const sharedAttributes = hbSlice.attributes || existingMp.attributes || {};
  const sanitizedHbAttributes = filterAttributesForHepsiburada(sharedAttributes, hbAllowedAttrIds);

  return {
    ...existingMp,
    attributes: sharedAttributes,
    hepsiburada: {
      ...(existingMp.hepsiburada || {}),
      ...hbSlice,
      attributes: sanitizedHbAttributes,
    },
    trendyol: {
      ...(existingMp.trendyol || {}),
      ...(extraChannelSlices?.trendyol || {}),
      attributes: cleanSiblingAttributesForTarget(existingMp.trendyol?.attributes, sharedAttributes),
    },
    n11: {
      ...(existingMp.n11 || {}),
      ...(extraChannelSlices?.n11 || {}),
      attributes: cleanSiblingAttributesForTarget(existingMp.n11?.attributes, sharedAttributes),
    },
    amazon: {
      ...(existingMp.amazon || {}),
      ...(amzSlice || fallbackAmzData),
      attributes: cleanSiblingAttributesForTarget(existingMp.amazon?.attributes, sharedAttributes),
    },
    pazarama: {
      ...(existingMp.pazarama || {}),
      ...(extraChannelSlices?.pazarama || {}),
      attributes: cleanSiblingAttributesForTarget(existingMp.pazarama?.attributes, sharedAttributes),
    },
  };
};

export const isLeafCategory = (cat: any) => {
  if (!cat) return false;
  if (cat.leaf === true || cat.isLeaf === true) return true;
  if (cat.available === true) return true;
  if (cat.paths && cat.paths.length >= 3) return true;
  return false;
};

export const resolveDynamicAttrValue = (valOrVar: any, product: any): string => {
  const unwrapped =
    typeof valOrVar === "object" && valOrVar !== null
      ? valOrVar.value !== undefined
        ? String(valOrVar.value)
        : ""
      : String(valOrVar || "");
  if (!unwrapped) return "";
  const firstVar = Array.isArray(product?.variants) && product.variants.length > 0 ? product.variants[0] : null;
  switch (unwrapped) {
    case "$product.brand":
      return product?.brand || product?.brand_name || "";
    case "$product.color":
      return product?.color || product?.sector_data?.color || firstVar?.color_name || firstVar?.color || "";
    case "$product.warranty_months":
      return String(product?.warranty_months ?? product?.warranty ?? "24");
    case "$product.warranty_type":
      return product?.warranty_type || "Resmi Distribütör Garantili";
    case "$product.origin_country":
      return product?.origin_country || "TR";
    case "$product.material":
      return product?.material || "";
    case "$product.name":
      return product?.name || "";
    case "$product.barcode":
      return product?.barcode || "";
    case "$product.model":
      return product?.model || product?.author || "";
    case "$product.tax_rate":
    case "$product.kdv":
      return String(product?.tax_rate ?? product?.vat_rate ?? 20);
    case "$product.sku":
    case "$product.product_code":
      return product?.sku || product?.product_code || product?.barcode || "";
    case "$product.description":
      return product?.description || product?.name || "";
    case "$product.category":
      return product?.category || "";
    case "$product.sub_category":
      return product?.sub_category || "";
    case "$product.price":
      return product?.price !== undefined && product?.price !== null ? String(product.price) : "";
    case "$product.variant_color":
      return product?.color || product?.sector_data?.color || firstVar?.color_name || firstVar?.color || "";
    case "$product.variant_size":
      return product?.size || product?.sector_data?.size || firstVar?.size || "";
    default:
      return unwrapped;
  }
};

export const parseHepsiburadaSkuOrUrl = (
  raw: string,
  product: any,
  branding: any,
  storeSettings: any,
  marketData: any
) => {
  let extractedSku = raw;
  let directUrl = "";

  if (raw.startsWith("http") || raw.includes("hepsiburada.com")) {
    directUrl = raw.startsWith("http") ? raw : `https://${raw}`;
    const pmMatch = raw.match(/-pm-([A-Za-z0-9]+)/i);
    const pMatch = raw.match(/-p-([A-Za-z0-9]+)/i);
    const hbcvMatch = raw.match(/HBCV[0-9A-Z]+/i);
    const hbcMatch = raw.match(/HBC[0-9A-Z]+/i);
    const bsMatch = raw.match(/BS[0-9A-Z]+/i);

    if (pmMatch) {
      extractedSku = pmMatch[1].toUpperCase();
    } else if (pMatch) {
      extractedSku = pMatch[1].toUpperCase();
    } else if (hbcvMatch) {
      extractedSku = hbcvMatch[0].toUpperCase();
    } else if (hbcMatch) {
      extractedSku = hbcMatch[0].toUpperCase();
    } else if (bsMatch) {
      extractedSku = bsMatch[0].toUpperCase();
    }
  } else {
    const hbcvMatch = raw.match(/HBCV[0-9A-Z]+/i);
    const hbcMatch = raw.match(/HBC[0-9A-Z]+/i);
    const bsMatch = raw.match(/BS[0-9A-Z]+/i);

    if (hbcvMatch) {
      extractedSku = hbcvMatch[0].toUpperCase();
    } else if (hbcMatch) {
      extractedSku = hbcMatch[0].toUpperCase();
    } else if (bsMatch) {
      extractedSku = bsMatch[0].toUpperCase();
    } else {
      extractedSku = raw.trim().toUpperCase();
    }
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
    extractedSku,
    directUrl,
    updatedHb: {
      ...marketData,
      hepsiburadaSku: extractedSku,
      productId: extractedSku.startsWith("HBCV") ? marketData.productId || extractedSku : extractedSku,
      productUrl: directUrl,
      status: "ACTIVE",
      isSalable: true,
      lastSync: new Date().toISOString(),
    },
  };
};

export const parseAmazonAsinOrUrl = (raw: string, product: any, amzData: any) => {
  let extractedAsin = raw;
  let directUrl = "";

  if (raw.startsWith("http")) {
    directUrl = raw;
    const asinMatch = raw.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (asinMatch) {
      extractedAsin = asinMatch[1].toUpperCase();
    }
  } else {
    const asinMatch = raw.match(/[A-Z0-9]{10}/i);
    if (asinMatch) {
      extractedAsin = asinMatch[0].toUpperCase();
    }
  }

  if (!directUrl && extractedAsin) {
    directUrl = `https://www.amazon.com.tr/dp/${extractedAsin}`;
  }

  return {
    extractedAsin,
    directUrl,
    updatedAmz: {
      ...amzData,
      asin: extractedAsin,
      sku: amzData.sku || product?.sku || product?.barcode || extractedAsin,
      productUrl: directUrl,
      status: "ACTIVE",
      lastSync: new Date().toISOString(),
    },
  };
};
