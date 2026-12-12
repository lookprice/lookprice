import { MarketplaceType } from "@/components/marketplace/MarketplaceCategoryMappingModal";

export interface CategorySubNode {
  name: string;
  is_visible: boolean;
  description?: string;
  image_url?: string;
  product_count: number;
  web_active_count: number;
  web_passive_count: number;
  total_stock: number;
}

export interface CategoryMainNode {
  name: string;
  is_visible: boolean;
  description?: string;
  image_url?: string;
  tax_rate?: number | null;
  product_count: number;
  web_active_count: number;
  web_passive_count: number;
  total_stock: number;
  sub_categories: CategorySubNode[];
}

export interface CategoriesTabProps {
  mode?: "tab" | "modal";
  isOpen?: boolean;
  onClose?: () => void;
  products: any[];
  branding: any;
  setBranding?: (next: any) => void;
  currentStoreId?: number;
  isViewer?: boolean;
  onRefreshProducts?: () => void;
  onApplyTaxRule?: (category: string, taxRate: number) => Promise<void> | void;
  onNavigateToProducts?: (category?: string) => void;
}

export type SelectionTarget =
  | { type: "uncategorized" }
  | { type: "main"; category: string }
  | { type: "sub"; category: string; subCategory: string };

export type HorecaStationValue = "kitchen" | "bar" | "both" | "none";

export type ActiveOperationType = null | "move" | "merge" | "delete" | "assign_products";

export type DeleteCategoryMode = "migrate" | "clear" | "hide_products";

export interface UncategorizedStats {
  product_count: number;
  web_active_count: number;
  web_passive_count: number;
  total_stock: number;
}

export interface CategoryStationInfo {
  explicit: HorecaStationValue | "auto";
  resolved: HorecaStationValue;
  suggested: "kitchen" | "bar";
}

export interface CategoryMarketplaceStatus {
  key: MarketplaceType;
  label: string;
  short: string;
  isMapped: boolean;
  mappedId: string;
  mappedName: string;
  inheritedFromMain: boolean;
}

export const DRINK_HINT_REGEX =
  /\b(içecek|icecek|bar|kahve|coffee|çay|cay|meşrubat|mesrubat|alkol|kokteyl|cocktail|bira|şarap|sarap|rakı|raki|viski|vodka|gin|smoothie|milkshake|limonata|meyve suyu|soda|su)\b/i;

export const DEFAULT_HORECA_PRINTER_CONFIG = {
  enabled: true,
  auto_print_qr_orders: true,
  print_delta_only: true,
  print_cancel_slips: true,
  bill_printer_station: "bar",
  default_unmapped_station: "auto",
  printers: {},
  category_stations: {},
  product_stations: {},
};

export const resolveCategoryStationInfo = (
  categoryName: string,
  horecaPrinterConfig: any,
  horecaSuggestedCats: Record<string, "kitchen" | "bar">
): CategoryStationInfo => {
  const clean = String(categoryName || "").trim();
  const suggested: "kitchen" | "bar" =
    horecaSuggestedCats[clean] || (DRINK_HINT_REGEX.test(clean) ? "bar" : "kitchen");
  const catStations = horecaPrinterConfig?.category_stations || {};
  const lower = clean.toLocaleLowerCase("tr-TR");
  let explicit: HorecaStationValue | undefined = catStations[clean];
  if (!explicit) {
    const matchEntry = Object.entries(catStations).find(
      ([k]) => k.trim().toLocaleLowerCase("tr-TR") === lower
    );
    if (matchEntry) explicit = matchEntry[1] as HorecaStationValue;
  }
  if (explicit === "kitchen" || explicit === "bar" || explicit === "both" || explicit === "none") {
    return { explicit, resolved: explicit, suggested };
  }
  const fallbackMode = horecaPrinterConfig?.default_unmapped_station || "auto";
  const resolved: HorecaStationValue =
    fallbackMode === "kitchen" ? "kitchen" : fallbackMode === "bar" ? "bar" : suggested;
  return { explicit: "auto", resolved, suggested };
};

export const resolveCategoryMarketplaceStatuses = (
  isShopLp: boolean,
  branding: any,
  categoryName: string,
  subCategoryName?: string
): CategoryMarketplaceStatus[] => {
  if (!isShopLp) return [];
  const mainKey = String(categoryName || "").trim();
  const compositeKey = subCategoryName ? `${mainKey} > ${String(subCategoryName).trim()}` : "";
  const markets: Array<{
    key: MarketplaceType;
    label: string;
    short: string;
    settings: any;
  }> = [
    { key: "trendyol", label: "Trendyol", short: "TY", settings: branding?.trendyol_settings },
    { key: "hepsiburada", label: "Hepsiburada", short: "HB", settings: branding?.hepsiburada_settings },
    { key: "n11", label: "N11", short: "N11", settings: branding?.n11_settings },
    { key: "amazon", label: "Amazon TR", short: "AMZ", settings: branding?.amazon_settings },
    { key: "pazarama", label: "Pazarama", short: "PZR", settings: branding?.pazarama_settings },
  ];

  const findMappedValue = (obj: any, keyToFind: string) => {
    if (!obj || typeof obj !== "object" || !keyToFind) return null;
    if (obj[keyToFind] !== undefined && obj[keyToFind] !== null && String(obj[keyToFind]).trim() !== "") {
      return { key: keyToFind, val: obj[keyToFind] };
    }
    const lower = keyToFind.toLocaleLowerCase("tr-TR");
    for (const [k, v] of Object.entries(obj)) {
      if (k.trim().toLocaleLowerCase("tr-TR") === lower && v !== undefined && v !== null && String(v).trim() !== "") {
        return { key: k, val: v };
      }
    }
    return null;
  };

  return markets.map((m) => {
    const mappings = m.settings?.categoryMappings || {};
    const labels = m.settings?.categoryMappingLabels || {};
    const hit =
      (compositeKey ? findMappedValue(mappings, compositeKey) : null) ||
      findMappedValue(mappings, mainKey);
    let mappedId = "";
    if (hit) {
      const rawVal = hit.val;
      if (typeof rawVal === "string" || typeof rawVal === "number") {
        mappedId = String(rawVal).trim();
      } else if (rawVal && typeof rawVal === "object") {
        mappedId = String(rawVal.id || rawVal.categoryId || rawVal[m.key] || "").trim();
      }
    }
    let mappedName = "";
    if (hit && mappedId) {
      const labelHit =
        (compositeKey ? findMappedValue(labels, compositeKey) : null) ||
        findMappedValue(labels, hit.key) ||
        findMappedValue(labels, mainKey);
      const lblObj = labelHit?.val;
      if (typeof lblObj === "string") {
        mappedName = lblObj;
      } else if (lblObj && typeof lblObj === "object") {
        mappedName =
          lblObj.fullPath ||
          (Array.isArray(lblObj.paths) && lblObj.paths.length > 0 ? lblObj.paths.join(" > ") : "") ||
          lblObj.name ||
          "";
      }
    }
    const inheritedFromMain = Boolean(
      subCategoryName && hit && hit.key.toLocaleLowerCase("tr-TR") === mainKey.toLocaleLowerCase("tr-TR")
    );
    return {
      key: m.key,
      label: m.label,
      short: m.short,
      isMapped: Boolean(mappedId),
      mappedId,
      mappedName,
      inheritedFromMain,
    };
  });
};

export const serializeCategoryTreeForBranding = (nextTree: CategoryMainNode[]) =>
  nextTree.map((c) => {
    const subMeta: Record<string, any> = {};
    c.sub_categories.forEach((s) => {
      if (s.is_visible === false || s.description || s.image_url) {
        subMeta[s.name] = {
          is_visible: s.is_visible !== false,
          ...(s.description ? { description: s.description } : {}),
          ...(s.image_url ? { image_url: s.image_url } : {}),
        };
      }
    });
    return {
      name: c.name,
      sub_categories: c.sub_categories.map((s) => s.name),
      is_visible: c.is_visible !== false,
      ...(c.description ? { description: c.description } : {}),
      ...(c.image_url ? { image_url: c.image_url } : {}),
      ...(c.tax_rate !== undefined && c.tax_rate !== null ? { tax_rate: c.tax_rate } : {}),
      ...(Object.keys(subMeta).length > 0 ? { sub_category_meta: subMeta } : {}),
    };
  });

export const serializeCategoryTreeForSave = (nextTree: CategoryMainNode[]) =>
  nextTree.map((c) => {
    const subMeta: Record<string, any> = {};
    c.sub_categories.forEach((s) => {
      if (s.is_visible === false || s.description || s.image_url) {
        subMeta[s.name] = {
          is_visible: s.is_visible !== false,
          ...(s.description ? { description: s.description } : {}),
          ...(s.image_url ? { image_url: s.image_url } : {}),
        };
      }
    });
    return {
      name: c.name,
      sub_categories: c.sub_categories.map((s) => s.name),
      is_visible: c.is_visible !== false,
      description: c.description || "",
      image_url: c.image_url || "",
      tax_rate: c.tax_rate ?? null,
      sub_category_meta: subMeta,
    };
  });
