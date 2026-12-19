import { getConnectedMarketplaces } from "@/utils/marketplaceEStores";
import { matchProductSearch } from "@/lib/searchUtils";
import { DigitalMenuFilterType, HorecaItemTypeFilter, MarketplaceFilterType, ShowcaseFilterType } from "./types";

export const calculateProfitMargin = (p: any) => {
  const price = Number(p.price) || 0;
  const cost = Number(p.cost_price) || 0;
  if (cost <= 0 || price <= 0) return null;
  const profit = price - cost;
  const margin = (profit / cost) * 100;
  return { profit, margin };
};

export const hasProductVariants = (p: any): boolean => {
  if (!p) return false;
  if (p.has_variants === true || String(p.has_variants) === "true") return true;
  if (Array.isArray(p.variants)) return p.variants.length > 0;
  if (typeof p.variants === "string" && p.variants.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(p.variants);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }
  return false;
};

export const getEffectiveProductStock = (p: any, useFallbackStockField = false): number => {
  let vars: any[] = [];
  if (p?.variants) {
    if (typeof p.variants === "string") {
      try {
        vars = JSON.parse(p.variants);
      } catch {
        vars = [];
      }
    } else if (Array.isArray(p.variants)) {
      vars = p.variants;
    }
  }
  if (vars.length > 0) {
    return vars.reduce((sum, v) => sum + (Number(v.stock_quantity) || Number(v.stock) || 0), 0);
  }
  return useFallbackStockField
    ? Number(p?.stock_quantity ?? p?.stock ?? 0) || 0
    : Number(p?.stock_quantity) || 0;
};

export const isServiceProduct = (p: any): boolean => {
  const pType = String(p?.product_type || "").trim().toLowerCase();
  if (pType === "service" || pType === "hizmet" || pType === "servis") return true;
  const cat = String(p?.category || "").trim().toLocaleLowerCase("tr-TR");
  const subCat = String(p?.sub_category || "").trim().toLocaleLowerCase("tr-TR");
  if (cat === "servis" || cat === "hizmet" || cat === "hizmet/servis" || cat === "servis/hizmet") {
    return true;
  }
  if (subCat.includes("servis") || subCat.includes("hizmet")) return true;
  return false;
};

export const isStockExemptProduct = (p: any): boolean => {
  const pType = String(p?.product_type || "").trim().toLowerCase();
  return pType === "service" || pType === "menu_item" || pType === "hizmet" || pType === "servis";
};

export const getIsBestseller = (p: any): boolean => {
  if (!p) return false;
  if (p.is_bestseller === true || p.is_bestseller === 1 || p.is_bestseller === "true" || p.is_bestseller === "1") {
    return true;
  }
  if (p.is_popular === true || p.is_popular === 1 || p.is_popular === "true" || p.is_popular === "1") {
    return true;
  }
  if (
    Array.isArray(p.labels) &&
    (p.labels.includes("bestseller") || p.labels.includes("cok_satan") || p.labels.includes("populer"))
  ) {
    return true;
  }
  if (
    Array.isArray(p.tags) &&
    (p.tags.includes("bestseller") || p.tags.includes("cok_satan") || p.tags.includes("populer"))
  ) {
    return true;
  }
  return false;
};

export const isRealMarketplaceError = (err: any): boolean => {
  if (!err) return false;
  const l = String(err).toLowerCase();
  if (
    (l.includes("fiyat") || l.includes("stok") || l.includes("stoğu")) &&
    (l.includes("yetersiz") || l.includes("pasife") || l.includes("kapalı"))
  ) {
    return false;
  }
  if (l.includes("operatör tarafından satışa kapatıldı")) return false;
  return true;
};

export const isHepsiburadaPending = (p: any): boolean => {
  if (!p) return false;
  if (p.is_hepsiburada_active) return false;
  const status = String(p.hepsiburada_status || "").toUpperCase();
  if (status === "PENDING" || status === "IN_REVIEW" || status === "UPLOADED") return true;
  if (p.hepsiburada_tracking_id && !p.hepsiburada_last_error) return true;
  return false;
};

export const resolveConnectedMarketplaces = (branding: any) => {
  const estoreConn = getConnectedMarketplaces(branding);
  const mp = branding?.marketplace_settings || {};
  const hb =
    estoreConn.hepsiburada ||
    !!(mp.hepsiburada?.merchant_id && (mp.hepsiburada?.api_key || mp.hepsiburada?.secret_key));
  const ty = estoreConn.trendyol || !!(mp.trendyol?.supplier_id && mp.trendyol?.api_key);
  const n11 = estoreConn.n11 || !!(mp.n11?.api_key && mp.n11?.api_secret);
  const amz =
    estoreConn.amazon || !!(mp.amazon?.seller_id && (mp.amazon?.refresh_token || mp.amazon?.clientId));
  const pzr = estoreConn.pazarama || !!(mp.pazarama?.api_key && mp.pazarama?.api_secret);
  return {
    hepsiburada: hb,
    trendyol: ty,
    n11,
    amazon: amz,
    pazarama: pzr,
    hasAnyConnected: hb || ty || n11 || amz || pzr,
  };
};

export const parseOperatorCategoryTree = (branding: any): { name: string; sub_categories: string[] }[] => {
  const raw = branding?.operator_categories;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item: any) => {
      if (typeof item === "string") return { name: item.trim(), sub_categories: [] as string[] };
      if (item && typeof item === "object" && item.name) {
        return {
          name: String(item.name).trim(),
          sub_categories: Array.isArray(item.sub_categories)
            ? item.sub_categories.map((s: any) => String(s || "").trim()).filter(Boolean)
            : [],
        };
      }
      return null;
    })
    .filter((x): x is { name: string; sub_categories: string[] } => Boolean(x && x.name));
};

export const computeStoreStockCounts = (
  products: any[],
  currentStoreId?: number,
  includeBranches?: boolean
) => {
  let scopeCount = 0;
  let positiveCount = 0;
  let hiddenCount = 0;
  products.forEach((p) => {
    if (currentStoreId && p.store_id && Number(p.store_id) !== Number(currentStoreId) && !includeBranches) {
      return;
    }
    scopeCount++;
    const effectiveStock = getEffectiveProductStock(p);
    const isVisibleStock = effectiveStock > 0 || isStockExemptProduct(p);
    if (isVisibleStock) {
      positiveCount++;
    } else {
      hiddenCount++;
    }
  });
  return {
    productsInStoreScopeCount: scopeCount,
    positiveStockInStoreCount: positiveCount,
    zeroStockHiddenCount: hiddenCount,
  };
};

export const computeMarketplaceCounts = (products: any[]) => {
  let active = 0;
  let hb = 0;
  let ty = 0;
  let n11 = 0;
  let amz = 0;
  let pzr = 0;
  let err = 0;

  products.forEach((p) => {
    if (isServiceProduct(p)) return;
    const isHb = Boolean(p.is_hepsiburada_active);
    const isTy = Boolean(p.is_trendyol_active);
    const isN11 = Boolean(
      p.is_n11_active &&
        p.n11_id &&
        String(p.n11_id).trim().toLowerCase() !== "null" &&
        String(p.n11_id).trim().toUpperCase() !== "PUBLISHED"
    );
    const isAmz = Boolean(
      p.is_amazon_active &&
        p.amazon_asin &&
        String(p.amazon_asin).trim().toLowerCase() !== "null" &&
        String(p.amazon_asin).trim().length >= 9 &&
        !String(p.amazon_asin).startsWith("http")
    );
    const isPzr = Boolean(p.is_pazarama_active);

    if (isHb) hb++;
    if (isTy) ty++;
    if (isN11) n11++;
    if (isAmz) amz++;
    if (isPzr) pzr++;
    if (isHb || isTy || isN11 || isAmz || isPzr) active++;

    const hasValidStockAndPrice = Number(p.price || 0) > 0 && Number(p.stock_quantity || 0) > 0;
    if (
      hasValidStockAndPrice &&
      ((!isHb && isRealMarketplaceError(p.hepsiburada_last_error)) ||
        (!isTy && isRealMarketplaceError(p.trendyol_last_error)) ||
        (!isN11 && isRealMarketplaceError(p.n11_last_error)) ||
        (!isAmz && isRealMarketplaceError(p.amazon_last_error)) ||
        (!isPzr && isRealMarketplaceError(p.pazarama_last_error)))
    ) {
      err++;
    }
  });

  return {
    marketplaceActiveCount: active,
    hbActiveCount: hb,
    tyActiveCount: ty,
    n11ActiveCount: n11,
    amzActiveCount: amz,
    pzrActiveCount: pzr,
    marketplaceErrorCount: err,
  };
};

export const isProductLiveOnDigitalMenu = (p: any): boolean => {
  if (!p) return false;
  const pType = String(p?.product_type || "product").trim().toLowerCase();
  if (pType === "raw_material") return false;
  if (p.is_sellable === false) return false;
  if (p.is_digital_menu === false) return false;
  return true;
};

interface FilterProductsParams {
  products: any[];
  search: string;
  selectedCategory: string;
  includeZeroStock: boolean;
  showcaseFilter: ShowcaseFilterType;
  digitalMenuFilter?: DigitalMenuFilterType;
  horecaTypeFilter?: HorecaItemTypeFilter;
  marketplaceFilter: MarketplaceFilterType;
  isCafe?: boolean;
  isShopLp: boolean;
  hasShowcaseVisibility: boolean;
  currentStoreId?: number;
  includeBranches?: boolean;
  hasProductBadgeLocal: (p: any, badgeId: string) => boolean;
}

export const filterProductsList = ({
  products,
  search,
  selectedCategory,
  includeZeroStock,
  showcaseFilter,
  digitalMenuFilter = "all",
  horecaTypeFilter = "all",
  marketplaceFilter,
  isCafe = false,
  isShopLp,
  hasShowcaseVisibility,
  currentStoreId,
  includeBranches,
  hasProductBadgeLocal,
}: FilterProductsParams) => {
  return products.filter((p) => {
    // If store_id belongs to a branch and user has not enabled "Şube Stokları", hide branch products
    if (currentStoreId && p.store_id && Number(p.store_id) !== Number(currentStoreId) && !includeBranches) {
      return false;
    }

    const matchesSearch = matchProductSearch(p, search);

    let matchesCategory = true;
    if (selectedCategory === "all") {
      matchesCategory = true;
    } else if (selectedCategory === "__uncategorized__") {
      matchesCategory = !p.category || !String(p.category).trim();
    } else if (selectedCategory === "__has_variants__") {
      matchesCategory = hasProductVariants(p);
    } else if (selectedCategory === "bestsellers") {
      matchesCategory = getIsBestseller(p);
    } else if (selectedCategory.startsWith("badge_")) {
      const targetBadgeId = selectedCategory.replace("badge_", "");
      matchesCategory = hasProductBadgeLocal(p, targetBadgeId);
    } else {
      matchesCategory = p.category === selectedCategory;
    }

    const hasActiveSearch = Boolean(search && search.trim().length > 0);

    let matchesStock = true;
    if (!includeZeroStock && !hasActiveSearch) {
      const effectiveStock = getEffectiveProductStock(p);
      matchesStock = effectiveStock > 0 || isStockExemptProduct(p);
    }

    let matchesHorecaType = true;
    if (isCafe && horecaTypeFilter && horecaTypeFilter !== "all") {
      const pType = String(p?.product_type || "product").trim().toLowerCase();
      if (horecaTypeFilter === "menu_item") {
        matchesHorecaType = pType === "menu_item";
      } else if (horecaTypeFilter === "raw_material") {
        matchesHorecaType = pType === "raw_material";
      } else if (horecaTypeFilter === "service") {
        matchesHorecaType = pType === "service" || pType === "hizmet" || pType === "servis";
      } else if (horecaTypeFilter === "tracked_product") {
        matchesHorecaType = !pType || pType === "product" || pType === "standard" || pType === "ready";
      }
    }

    let matchesDigitalMenu = true;
    if (isCafe && digitalMenuFilter && digitalMenuFilter !== "all") {
      const isLiveQr = isProductLiveOnDigitalMenu(p);
      matchesDigitalMenu = digitalMenuFilter === "qr_active" ? isLiveQr : !isLiveQr;
    }

    let matchesShowcase = true;
    if (hasShowcaseVisibility && showcaseFilter !== "all") {
      if (showcaseFilter === "web_active") {
        matchesShowcase = p.is_web_sale !== false;
      } else if (showcaseFilter === "web_passive") {
        matchesShowcase = p.is_web_sale === false;
      }
    }

    let matchesMarketplace = true;
    if (isShopLp && marketplaceFilter !== "all") {
      if (isServiceProduct(p)) return false;
      const isHb = Boolean(p.is_hepsiburada_active);
      const isTy = Boolean(p.is_trendyol_active);
      const isN11 = Boolean(
        p.is_n11_active &&
          p.n11_id &&
          String(p.n11_id).trim().toLowerCase() !== "null" &&
          String(p.n11_id).trim().toUpperCase() !== "PUBLISHED"
      );
      const isAmz = Boolean(
        p.is_amazon_active &&
          p.amazon_asin &&
          String(p.amazon_asin).trim().toLowerCase() !== "null" &&
          String(p.amazon_asin).trim().length >= 9 &&
          !String(p.amazon_asin).startsWith("http")
      );
      const isPzr = Boolean(p.is_pazarama_active);
      const isAnyActive = isHb || isTy || isN11 || isAmz || isPzr;

      if (marketplaceFilter === "listed") {
        matchesMarketplace = isAnyActive;
      } else if (marketplaceFilter === "hepsiburada") {
        matchesMarketplace = isHb;
      } else if (marketplaceFilter === "trendyol") {
        matchesMarketplace = isTy;
      } else if (marketplaceFilter === "n11") {
        matchesMarketplace = isN11;
      } else if (marketplaceFilter === "amazon") {
        matchesMarketplace = isAmz;
      } else if (marketplaceFilter === "pazarama") {
        matchesMarketplace = isPzr;
      } else if (marketplaceFilter === "errors") {
        const hasValidStockAndPrice = Number(p.price || 0) > 0 && Number(p.stock_quantity || 0) > 0;
        matchesMarketplace =
          hasValidStockAndPrice &&
          Boolean(
            (!isHb && isRealMarketplaceError(p.hepsiburada_last_error)) ||
              (!isTy && isRealMarketplaceError(p.trendyol_last_error)) ||
              (!isN11 && isRealMarketplaceError(p.n11_last_error)) ||
              (!isAmz && isRealMarketplaceError(p.amazon_last_error)) ||
              (!isPzr && isRealMarketplaceError(p.pazarama_last_error))
          );
      } else if (marketplaceFilter === "not_listed") {
        const effectiveStock = getEffectiveProductStock(p, true);
        matchesMarketplace = !isAnyActive && effectiveStock > 0;
      }
    }

    return matchesSearch && matchesCategory && matchesStock && matchesHorecaType && matchesDigitalMenu && matchesShowcase && matchesMarketplace;
  });
};
