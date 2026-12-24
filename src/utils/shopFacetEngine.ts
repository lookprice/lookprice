import { Product, Store as StoreInfo } from "../types";
import { matchProductSearch } from "../lib/searchUtils";
import { getLabels } from "../utils/showcase";
import { translateStoreBadge, translateStoreCategory } from "./storefrontTranslation";
import { normalizeImageUrl } from "./imageUtils";

export type StorefrontArchitecture =
  | "netflix"
  | "super_app"
  | "lookbook_feed"
  | "pro_tech"
  | "minimal_capsule"
  | "cosmetic_atelier";

export const VALID_ARCHITECTURES: StorefrontArchitecture[] = [
  "netflix",
  "super_app",
  "lookbook_feed",
  "pro_tech",
  "minimal_capsule",
  "cosmetic_atelier",
];

export type ShopVisualEffectPreset =
  | "none"
  | "editorial_shimmer_veil"
  | "prism_aura_bloom"
  | "silk_reveal_wipe"
  | "depth_parallax_bloom"
  | "spotlight_vignette_focus";

export const VALID_VISUAL_EFFECT_PRESETS: ShopVisualEffectPreset[] = [
  "none",
  "editorial_shimmer_veil",
  "prism_aura_bloom",
  "silk_reveal_wipe",
  "depth_parallax_bloom",
  "spotlight_vignette_focus",
];

export function resolveStoreVisualEffect(store: StoreInfo | any | null): {
  preset: ShopVisualEffectPreset;
  speedSec: number;
  trigger: "auto" | "hover";
  showToggle: boolean;
} {
  if (!store) {
    return { preset: "none", speedSec: 6, trigger: "auto", showToggle: true };
  }
  const branding = store?.branding || {};
  const layout = branding?.page_layout_settings || store?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || layout?.netflix_config || store?.netflix_config;
  let nc: any = {};
  if (typeof rawNetflix === "string") {
    try { nc = JSON.parse(rawNetflix); } catch {}
  } else if (rawNetflix && typeof rawNetflix === "object") {
    nc = rawNetflix;
  }

  const rawCandidate = String(
    nc.visual_effect_preset ??
      branding?.visual_effect_preset ??
      layout?.visual_effect_preset ??
      (getStorefrontArchitecture(store) === "cosmetic_atelier" ? "editorial_shimmer_veil" : "none")
  )
    .trim()
    .toLowerCase();

  // Gracefully upgrade any legacy wireframe/render preset to warm luminous serum glow
  const rawPreset = rawCandidate === "botanical_contour_glow" ? "editorial_shimmer_veil" : rawCandidate;

  const preset: ShopVisualEffectPreset = (VALID_VISUAL_EFFECT_PRESETS as string[]).includes(rawPreset)
    ? (rawPreset as ShopVisualEffectPreset)
    : "none";

  const speedRaw = Number(
    nc.visual_effect_speed_sec ?? branding?.visual_effect_speed_sec ?? layout?.visual_effect_speed_sec ?? 6
  );
  const speedSec = Number.isFinite(speedRaw) ? Math.min(12, Math.max(2.5, speedRaw)) : 6;

  const triggerRaw = String(
    nc.visual_effect_trigger ?? branding?.visual_effect_trigger ?? layout?.visual_effect_trigger ?? "auto"
  ).toLowerCase();
  const trigger: "auto" | "hover" = triggerRaw === "hover" ? "hover" : "auto";

  const showToggle =
    (nc.visual_effect_interactive_toggle ?? branding?.visual_effect_interactive_toggle) !== false;

  return { preset, speedSec, trigger, showToggle };
}

/**
 * Resolves which shopLP storefront architecture a store uses.
 * Always defaults to "netflix" to preserve 100% backward compatibility.
 */
export function getStorefrontArchitecture(store: StoreInfo | any | null): StorefrontArchitecture {
  if (!store) return "netflix";
  const raw =
    store?.storefront_architecture ||
    store?.branding?.storefront_architecture ||
    store?.theme_config?.architecture ||
    store?.branding?.theme_config?.architecture ||
    store?.page_layout_settings?.storefront_architecture ||
    store?.branding?.page_layout_settings?.storefront_architecture ||
    store?.page_layout_settings?.theme_config?.architecture ||
    store?.branding?.page_layout_settings?.theme_config?.architecture;

  const normalized = String(raw || "").trim().toLowerCase();
  if ((VALID_ARCHITECTURES as string[]).includes(normalized)) {
    return normalized as StorefrontArchitecture;
  }
  return "netflix";
}

// ============================================================================
// ZERO-COST TURKISH -> ENGLISH DICTIONARIES FOR ATTRIBUTES & VALUES
// ============================================================================

const ATTR_KEY_TR_TO_EN: Record<string, string> = {
  renk: "Color",
  color: "Color",
  colour: "Color",
  beden: "Size",
  size: "Size",
  numara: "Size",
  olcu: "Dimension",
  ölçü: "Dimension",
  boyut: "Size / Dimension",
  materyal: "Material",
  malzeme: "Material",
  kumas: "Fabric",
  kumaş: "Fabric",
  hafiza: "Storage",
  hafıza: "Storage",
  depolama: "Storage",
  kapasite: "Capacity",
  ram: "Memory (RAM)",
  bellek: "Memory",
  islemci: "Processor",
  işlemci: "Processor",
  ekran: "Display",
  "ekran boyutu": "Screen Size",
  baglanti: "Connectivity",
  bağlantı: "Connectivity",
  guc: "Power",
  güç: "Power",
  voltaj: "Voltage",
  garanti: "Warranty",
  mensei: "Origin",
  menşei: "Origin",
  cinsiyet: "Gender",
  "yas grubu": "Age Group",
  "yaş grubu": "Age Group",
  kalip: "Fit",
  kalıp: "Fit",
  desen: "Pattern",
  sezon: "Season",
  aroma: "Flavor / Scent",
  koku: "Scent",
  hacim: "Volume",
  agirlik: "Weight",
  ağırlık: "Weight",
  model: "Model",
  seri: "Series",
  yil: "Year",
  yıl: "Year",
  stil: "Style",
  kullanim: "Usage",
  "kullanım alanı": "Usage Area",
  enerji: "Energy Class",
  "enerji sınıfı": "Energy Class",
};

const ATTR_VALUE_TR_TO_EN: Record<string, string> = {
  siyah: "Black",
  beyaz: "White",
  kırmızı: "Red",
  kirmizi: "Red",
  mavi: "Blue",
  lacivert: "Navy",
  "açık mavi": "Light Blue",
  yeşil: "Green",
  yesil: "Green",
  haki: "Khaki",
  zeytin: "Olive",
  sarı: "Yellow",
  sari: "Yellow",
  turuncu: "Orange",
  mor: "Purple",
  pembe: "Pink",
  bordo: "Burgundy",
  gri: "Gray",
  antrasit: "Anthracite",
  gümüş: "Silver",
  gumus: "Silver",
  altın: "Gold",
  altin: "Gold",
  kahverengi: "Brown",
  taba: "Tan",
  bej: "Beige",
  krem: "Cream",
  ekru: "Ecru",
  turkuaz: "Turquoise",
  çok_renkli: "Multicolor",
  "çok renkli": "Multicolor",
  şeffaf: "Transparent",
  pamuk: "Cotton",
  "%100 pamuk": "100% Cotton",
  keten: "Linen",
  deri: "Leather",
  "hakiki deri": "Genuine Leather",
  "suni deri": "Faux Leather",
  yün: "Wool",
  ipek: "Silk",
  polyester: "Polyester",
  ahşap: "Wood",
  ahsap: "Wood",
  metal: "Metal",
  alüminyum: "Aluminum",
  çelik: "Steel",
  paslanmaz_celik: "Stainless Steel",
  "paslanmaz çelik": "Stainless Steel",
  cam: "Glass",
  seramik: "Ceramic",
  silikon: "Silicone",
  plastik: "Plastic",
  kadın: "Women",
  kadin: "Women",
  erkek: "Men",
  unisex: "Unisex",
  çocuk: "Kids",
  cocuk: "Kids",
  bebek: "Baby",
  standart: "Standard",
  tek_ebat: "One Size",
  "tek ebat": "One Size",
  kablolu: "Wired",
  kablosuz: "Wireless",
  bluetooth: "Bluetooth",
  türkiye: "Turkey",
  turkiye: "Turkey",
  almanya: "Germany",
  italya: "Italy",
  fransa: "France",
  isviçre: "Switzerland",
  japonya: "Japan",
  abd: "USA",
  çin: "China",
  yaz: "Summer",
  kış: "Winter",
  "dört mevsim": "All Season",
  "4 mevsim": "All Season",
  dar: "Slim Fit",
  "slim fit": "Slim Fit",
  "regular fit": "Regular Fit",
  oversize: "Oversize",
  rahat: "Relaxed",
};

const COLOR_NAME_HEX: Record<string, string> = {
  siyah: "#0f172a",
  black: "#0f172a",
  beyaz: "#f8fafc",
  white: "#f8fafc",
  kırmızı: "#dc2626",
  kirmizi: "#dc2626",
  red: "#dc2626",
  mavi: "#2563eb",
  blue: "#2563eb",
  lacivert: "#1e3a8a",
  navy: "#1e3a8a",
  "açık mavi": "#60a5fa",
  yeşil: "#16a34a",
  yesil: "#16a34a",
  green: "#16a34a",
  haki: "#4d7c0f",
  khaki: "#4d7c0f",
  zeytin: "#65a30d",
  olive: "#65a30d",
  sarı: "#eab308",
  sari: "#eab308",
  yellow: "#eab308",
  turuncu: "#ea580c",
  orange: "#ea580c",
  mor: "#9333ea",
  purple: "#9333ea",
  pembe: "#ec4899",
  pink: "#ec4899",
  bordo: "#7f1d1d",
  burgundy: "#7f1d1d",
  gri: "#64748b",
  gray: "#64748b",
  grey: "#64748b",
  antrasit: "#334155",
  anthracite: "#334155",
  gümüş: "#cbd5e1",
  gumus: "#cbd5e1",
  silver: "#cbd5e1",
  altın: "#d97706",
  altin: "#d97706",
  gold: "#d97706",
  kahverengi: "#78350f",
  brown: "#78350f",
  taba: "#b45309",
  tan: "#b45309",
  bej: "#e7e5e4",
  beige: "#e7e5e4",
  krem: "#fef3c7",
  cream: "#fef3c7",
  ekru: "#f5f5f4",
  turkuaz: "#06b6d4",
  turquoise: "#06b6d4",
};

export function resolveColorHex(colorName: string, explicitHex?: string): string {
  if (explicitHex && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(explicitHex.trim())) {
    return explicitHex.trim();
  }
  const low = colorName.trim().toLocaleLowerCase("tr-TR");
  if (COLOR_NAME_HEX[low]) return COLOR_NAME_HEX[low];
  for (const [key, hex] of Object.entries(COLOR_NAME_HEX)) {
    if (low.includes(key)) return hex;
  }
  return "#64748b";
}

export function translateFacetKey(rawKey: string, lang: string): string {
  const clean = String(rawKey || "").trim();
  if (!clean || lang === "tr") return clean;
  const low = clean.toLocaleLowerCase("tr-TR");
  if (ATTR_KEY_TR_TO_EN[low]) return ATTR_KEY_TR_TO_EN[low];
  // Partial checks
  if (low.includes("renk") || low.includes("color")) return "Color";
  if (low.includes("beden") || low.includes("numara")) return "Size";
  if (low.includes("garanti")) return "Warranty";
  if (low.includes("materyal") || low.includes("malzeme")) return "Material";
  if (low.includes("hafıza") || low.includes("hafiza") || low.includes("depolama")) return "Storage";
  return clean;
}

export function translateFacetValue(rawVal: string, lang: string): string {
  const clean = String(rawVal || "").trim();
  if (!clean || lang === "tr") return clean;
  const low = clean.toLocaleLowerCase("tr-TR");
  if (ATTR_VALUE_TR_TO_EN[low]) return ATTR_VALUE_TR_TO_EN[low];
  // Dynamic warranty pattern: "24 Ay" -> "24 Months"
  const monthMatch = low.match(/^(\d+)\s*ay$/i);
  if (monthMatch) return `${monthMatch[1]} Months`;
  const yearMatch = low.match(/^(\d+)\s*yıl$/i);
  if (yearMatch) return `${yearMatch[1]} Years`;
  return clean;
}

function normalizeFacetKeySlug(raw: string): string {
  return String(raw || "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// ============================================================================
// PRODUCT HELPERS & NORMALIZATION
// ============================================================================

export function resolveProductImage(p: Product | any): string {
  if (!p) return "";
  let raw = "";
  if (p.image_url && typeof p.image_url === "string" && p.image_url.trim()) raw = p.image_url.trim();
  else if (p.cover_image && typeof p.cover_image === "string" && p.cover_image.trim()) raw = p.cover_image.trim();
  else if (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) raw = String(p.images[0]).trim();
  else if (typeof p.images === "string" && p.images.trim()) {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed) && parsed[0]) raw = String(parsed[0]).trim();
    } catch {
      if (p.images.startsWith("http") || p.images.startsWith("/")) raw = p.images.trim();
    }
  } else if (Array.isArray(p.photos) && p.photos[0]) {
    raw = String(p.photos[0]).trim();
  }
  return raw ? normalizeImageUrl(raw) || raw : "";
}

export function resolveProductSecondaryImage(p: Product | any): string {
  if (!p) return "";
  let imgs: string[] = [];
  if (Array.isArray(p.images)) imgs = p.images.filter(Boolean).map(String);
  else if (typeof p.images === "string" && p.images.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed)) imgs = parsed.filter(Boolean).map(String);
    } catch {}
  }
  if (imgs.length > 1) {
    const primary = resolveProductImage(p);
    const alt = imgs.map((i) => normalizeImageUrl(i) || i).find((i) => i !== primary);
    if (alt) return alt;
  }
  if (Array.isArray(p.variants)) {
    const primary = resolveProductImage(p);
    const varImg = p.variants
      .map((v: any) => (v?.image_url ? normalizeImageUrl(String(v.image_url)) || String(v.image_url) : ""))
      .find((u: string) => Boolean(u) && u !== primary);
    if (varImg) return varImg;
  }
  return "";
}

export function resolveProductStock(p: Product | any): number {
  if (!p) return 0;
  if (typeof p.stock_quantity === "number") return p.stock_quantity;
  if (typeof p.stock === "number") return p.stock;
  if (typeof p.quantity === "number") return p.quantity;
  if (typeof p.total_stock === "number") return p.total_stock;
  return Number(p.stock_quantity || 0);
}

export function resolveProductVariants(p: Product | any): any[] {
  if (!p?.variants) return [];
  if (Array.isArray(p.variants)) return p.variants.filter((v: any) => v && v.is_active !== false);
  if (typeof p.variants === "string") {
    try {
      const parsed = JSON.parse(p.variants);
      if (Array.isArray(parsed)) return parsed.filter((v: any) => v && v.is_active !== false);
    } catch {}
  }
  return [];
}

/**
 * Extracts all attribute pairs for a single product across standard fields,
 * variant EAV attributes, and extensible sector_data.specifications/attributes.
 */
export function extractProductAttributePairs(
  p: Product | any
): Array<{ keySlug: string; rawKey: string; value: string; hex?: string; isColor?: boolean }> {
  const results: Array<{ keySlug: string; rawKey: string; value: string; hex?: string; isColor?: boolean }> = [];
  const seen = new Set<string>();

  const pushPair = (rawKey: string, rawVal: any, hex?: string) => {
    const val = String(rawVal ?? "").trim();
    const key = String(rawKey ?? "").trim();
    if (!key || !val || val === "undefined" || val === "null") return;
    const keySlug = normalizeFacetKeySlug(key);
    if (!keySlug) return;
    const isColor = keySlug === "renk" || keySlug === "color" || keySlug === "colour" || keySlug.includes("renk") || keySlug.includes("color");
    const canonicalSlug = isColor ? "color" : keySlug === "numara" || keySlug === "beden" ? "size" : keySlug;
    const dedupeKey = `${canonicalSlug}::${val.toLocaleLowerCase("tr-TR")}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    results.push({
      keySlug: canonicalSlug,
      rawKey: isColor ? "Renk" : canonicalSlug === "size" ? "Beden" : key,
      value: val,
      hex: isColor ? resolveColorHex(val, hex) : undefined,
      isColor,
    });
  };

  // 1. Top-level product fields
  if (p.color) pushPair("Renk", p.color);
  if (p.material) pushPair("Materyal", p.material);
  if (p.origin_country) pushPair("Menşei", p.origin_country);
  if (p.warranty_months && Number(p.warranty_months) > 0) {
    pushPair("Garanti", `${p.warranty_months} Ay`);
  }

  // 2. Variants (standard + EAV attributes)
  const variants = resolveProductVariants(p);
  variants.forEach((v: any) => {
    if (v.color_name) pushPair("Renk", v.color_name, v.color_code);
    if (v.size) pushPair("Beden", v.size);
    if (v.attributes && typeof v.attributes === "object") {
      Object.entries(v.attributes).forEach(([k, val]) => {
        const kLow = k.toLocaleLowerCase("tr-TR");
        const isCol = kLow.includes("renk") || kLow.includes("color");
        pushPair(k, val, isCol ? v.color_code : undefined);
      });
    }
  });

  // 3. Extensible sector_data / specifications / attributes (future retail sectors!)
  const sd = p.sector_data && typeof p.sector_data === "object" ? p.sector_data : {};
  const specSources = [
    sd.specifications,
    sd.attributes,
    sd.specs,
    (p as any).specifications,
    (p as any).attributes,
  ];
  specSources.forEach((src) => {
    if (!src) return;
    if (Array.isArray(src)) {
      src.forEach((entry: any) => {
        if (entry && typeof entry === "object") {
          const k = entry.key || entry.name || entry.label;
          const v = entry.value || entry.val;
          if (k && v) pushPair(String(k), v);
        }
      });
    } else if (typeof src === "object") {
      Object.entries(src).forEach(([k, val]) => {
        if (Array.isArray(val)) {
          val.forEach((item) => pushPair(k, item));
        } else if (typeof val === "string" || typeof val === "number") {
          pushPair(k, val);
        }
      });
    }
  });

  return results;
}

// ============================================================================
// STORE-WIDE FACET EXTRACTION & FILTER ENGINE
// ============================================================================

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  hex?: string;
}

export interface DynamicFacetGroup {
  keySlug: string;
  label: string;
  isColor: boolean;
  values: FacetOption[];
}

export interface StoreFacetSummary {
  categories: FacetOption[];
  subCategoriesByCategory: Record<string, FacetOption[]>;
  allSubCategories: FacetOption[];
  brands: FacetOption[];
  colors: FacetOption[];
  tags: FacetOption[];
  dynamicFacets: DynamicFacetGroup[];
  minPrice: number;
  maxPrice: number;
  inStockCount: number;
  onSaleCount: number;
  bestsellerCount: number;
  totalCount: number;
}

export interface ShopFilterState {
  searchQuery: string;
  categories: string[];
  subCategories: string[];
  brands: string[];
  colors: string[];
  tags: string[];
  dynamicAttrs: Record<string, string[]>;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  bestsellerOnly: boolean;
  sortBy: "default" | "priceAsc" | "priceDesc" | "newest" | "discountDesc" | "bestseller";
}

export const createEmptyFilterState = (): ShopFilterState => ({
  searchQuery: "",
  categories: [],
  subCategories: [],
  brands: [],
  colors: [],
  tags: [],
  dynamicAttrs: {},
  minPrice: undefined,
  maxPrice: undefined,
  inStockOnly: false,
  onSaleOnly: false,
  bestsellerOnly: false,
  sortBy: "default",
});

export function countActiveFilters(state: ShopFilterState): number {
  let count = 0;
  if (state.searchQuery.trim()) count++;
  count += state.categories.length;
  count += state.subCategories.length;
  count += state.brands.length;
  count += state.colors.length;
  count += state.tags.length;
  Object.values(state.dynamicAttrs).forEach((arr) => {
    count += arr.length;
  });
  if (state.minPrice !== undefined && state.minPrice > 0) count++;
  if (state.maxPrice !== undefined && state.maxPrice > 0) count++;
  if (state.inStockOnly) count++;
  if (state.onSaleOnly) count++;
  if (state.bestsellerOnly) count++;
  return count;
}

export function extractStoreFacets(products: Product[], lang: string): StoreFacetSummary {
  const catMap = new Map<string, number>();
  const subCatMap = new Map<string, number>();
  const subByCatMap = new Map<string, Map<string, number>>();
  const brandMap = new Map<string, number>();
  const colorMap = new Map<string, { count: number; hex: string }>();
  const tagMap = new Map<string, number>();
  const dynamicMap = new Map<string, { rawKey: string; values: Map<string, number> }>();

  let minPrice = Infinity;
  let maxPrice = 0;
  let inStockCount = 0;
  let onSaleCount = 0;
  let bestsellerCount = 0;

  products.forEach((p) => {
    const price = Number(p.price || 0);
    if (price > 0) {
      if (price < minPrice) minPrice = price;
      if (price > maxPrice) maxPrice = price;
    }

    const stock = resolveProductStock(p);
    if (stock > 0 || (p as any).is_sellable === true || (p as any).allow_backorder === true) {
      inStockCount++;
    }

    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []);
    const lowerLabels = labels.map((l) => l.toLocaleLowerCase("tr-TR"));
    if (
      (p.old_price && Number(p.old_price) > price) ||
      Number((p as any).discount_rate || 0) > 0 ||
      lowerLabels.some((l) => l.includes("indirim") || l.includes("fırsat") || l.includes("firsat") || l.includes("kampanya"))
    ) {
      onSaleCount++;
    }

    if (
      p.is_bestseller ||
      lowerLabels.some((l) => l.includes("çok satan") || l.includes("cok satan") || l.includes("bestseller") || l.includes("trend"))
    ) {
      bestsellerCount++;
    }

    // Categories (Strictly pair primary category with primary subcategory, and secondary category with secondary subcategory)
    const c1 = p.category ? String(p.category).trim() : "";
    const s1 = p.sub_category ? String(p.sub_category).trim() : "";
    const c2 = p.category_2 ? String(p.category_2).trim() : "";
    const s2 = (p as any).sub_category_2 ? String((p as any).sub_category_2).trim() : "";

    if (c1) {
      catMap.set(c1, (catMap.get(c1) || 0) + 1);
      if (!subByCatMap.has(c1)) subByCatMap.set(c1, new Map());
      if (s1) {
        const inner = subByCatMap.get(c1)!;
        inner.set(s1, (inner.get(s1) || 0) + 1);
      }
    }

    if (c2 && c2 !== c1) {
      catMap.set(c2, (catMap.get(c2) || 0) + 1);
      if (!subByCatMap.has(c2)) subByCatMap.set(c2, new Map());
      if (s2) {
        const inner = subByCatMap.get(c2)!;
        inner.set(s2, (inner.get(s2) || 0) + 1);
      }
    } else if (c1 && s2 && s2 !== s1) {
      const inner = subByCatMap.get(c1)!;
      inner.set(s2, (inner.get(s2) || 0) + 1);
    }

    const subs = Array.from(new Set([s1, s2].filter(Boolean)));
    subs.forEach((sc) => {
      subCatMap.set(sc, (subCatMap.get(sc) || 0) + 1);
    });

    // Brands
    if (p.brand && String(p.brand).trim()) {
      const b = String(p.brand).trim();
      brandMap.set(b, (brandMap.get(b) || 0) + 1);
    }

    // Badges / Labels / Tags
    labels.forEach((lbl) => {
      const clean = lbl.replace(/^[🔥⭐🏷️✨📦💎🚀⚡❤️🎉🌟👑]+\s*/, "").trim();
      if (clean && clean.length <= 28) {
        tagMap.set(clean, (tagMap.get(clean) || 0) + 1);
      }
    });

    // Colors + Dynamic Extensible Attributes
    const attrs = extractProductAttributePairs(p);
    attrs.forEach((pair) => {
      if (pair.isColor) {
        const existing = colorMap.get(pair.value);
        colorMap.set(pair.value, {
          count: (existing?.count || 0) + 1,
          hex: pair.hex || existing?.hex || resolveColorHex(pair.value),
        });
      } else {
        if (!dynamicMap.has(pair.keySlug)) {
          dynamicMap.set(pair.keySlug, { rawKey: pair.rawKey, values: new Map() });
        }
        const grp = dynamicMap.get(pair.keySlug)!;
        grp.values.set(pair.value, (grp.values.get(pair.value) || 0) + 1);
      }
    });
  });

  const toSortedOptions = (m: Map<string, number>, translateFn: (v: string) => string): FacetOption[] =>
    Array.from(m.entries())
      .map(([value, count]) => ({ value, label: translateFn(value), count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const subCategoriesByCategory: Record<string, FacetOption[]> = {};
  subByCatMap.forEach((inner, cat) => {
    subCategoriesByCategory[cat] = toSortedOptions(inner, (v) => translateStoreCategory(v, lang));
  });

  const dynamicFacets: DynamicFacetGroup[] = Array.from(dynamicMap.entries())
    .filter(([, grp]) => grp.values.size >= 1)
    .map(([keySlug, grp]) => ({
      keySlug,
      label: translateFacetKey(grp.rawKey, lang),
      isColor: false,
      values: toSortedOptions(grp.values, (v) => translateFacetValue(v, lang)),
    }))
    // Prioritize size, material, warranty, then most populated facets
    .sort((a, b) => {
      const priority = (k: string) => (k === "size" ? 1 : k === "material" || k === "materyal" ? 2 : 10);
      const pa = priority(a.keySlug);
      const pb = priority(b.keySlug);
      if (pa !== pb) return pa - pb;
      return b.values.length - a.values.length;
    });

  return {
    categories: toSortedOptions(catMap, (v) => translateStoreCategory(v, lang)),
    subCategoriesByCategory,
    allSubCategories: toSortedOptions(subCatMap, (v) => translateStoreCategory(v, lang)),
    brands: toSortedOptions(brandMap, (v) => v),
    colors: Array.from(colorMap.entries())
      .map(([value, info]) => ({
        value,
        label: translateFacetValue(value, lang),
        count: info.count,
        hex: info.hex,
      }))
      .sort((a, b) => b.count - a.count),
    tags: toSortedOptions(tagMap, (v) => translateStoreBadge(v, lang)),
    dynamicFacets,
    minPrice: minPrice === Infinity ? 0 : Math.floor(minPrice),
    maxPrice: Math.ceil(maxPrice),
    inStockCount,
    onSaleCount,
    bestsellerCount,
    totalCount: products.length,
  };
}

export function filterProductsByCategoryScope(
  products: Product[],
  categories: string[],
  subCategories: string[]
): Product[] {
  const hasCats = categories.length > 0;
  const hasSubs = subCategories.length > 0;
  if (!hasCats && !hasSubs) return products;

  return products.filter((p) => {
    const c1 = p.category ? String(p.category).trim() : "";
    const s1 = p.sub_category ? String(p.sub_category).trim() : "";
    const c2 = p.category_2 ? String(p.category_2).trim() : "";
    const s2 = (p as any).sub_category_2 ? String((p as any).sub_category_2).trim() : "";

    if (hasCats && hasSubs) {
      const matchPrimary =
        Boolean(c1 && categories.includes(c1)) &&
        (Boolean(s1 && subCategories.includes(s1)) ||
          Boolean(!c2 && s2 && subCategories.includes(s2)));
      const matchSecondary =
        Boolean(c2 && categories.includes(c2) && s2 && subCategories.includes(s2));
      return matchPrimary || matchSecondary;
    }
    if (hasCats) {
      const pCats = [c1, c2].filter(Boolean);
      return pCats.some((c) => categories.includes(c));
    }
    const pSubs = [s1, s2].filter(Boolean);
    return pSubs.some((s) => subCategories.includes(s));
  });
}

export function extractScopedStoreFacets(
  products: Product[],
  state: Pick<ShopFilterState, "categories" | "subCategories">,
  lang: string,
  baseFacets?: StoreFacetSummary
): StoreFacetSummary {
  const fullFacets = baseFacets || extractStoreFacets(products, lang);
  if (state.categories.length === 0 && state.subCategories.length === 0) {
    return fullFacets;
  }

  const scopedProducts = filterProductsByCategoryScope(
    products,
    state.categories,
    state.subCategories
  );
  const scopedFacets = extractStoreFacets(scopedProducts, lang);

  return {
    ...scopedFacets,
    categories: fullFacets.categories,
    subCategoriesByCategory: fullFacets.subCategoriesByCategory,
    allSubCategories: fullFacets.allSubCategories,
  };
}

export function reconcileScopedFilterState(
  products: Product[],
  nextState: ShopFilterState
): ShopFilterState {
  if (nextState.categories.length === 0 && nextState.subCategories.length === 0) {
    return nextState;
  }

  const catScopedProducts =
    nextState.categories.length > 0
      ? filterProductsByCategoryScope(products, nextState.categories, [])
      : products;

  let validSubCategories = nextState.subCategories;
  if (nextState.categories.length > 0 && validSubCategories.length > 0) {
    const validSubSet = new Set<string>();
    catScopedProducts.forEach((p) => {
      const c1 = p.category ? String(p.category).trim() : "";
      const s1 = p.sub_category ? String(p.sub_category).trim() : "";
      const c2 = p.category_2 ? String(p.category_2).trim() : "";
      const s2 = (p as any).sub_category_2 ? String((p as any).sub_category_2).trim() : "";
      if (c1 && nextState.categories.includes(c1)) {
        if (s1) validSubSet.add(s1);
        if (!c2 && s2) validSubSet.add(s2);
      }
      if (c2 && nextState.categories.includes(c2) && s2) {
        validSubSet.add(s2);
      }
    });
    validSubCategories = validSubCategories.filter((sc) => validSubSet.has(sc));
  }

  const scopedProducts = filterProductsByCategoryScope(
    products,
    nextState.categories,
    validSubCategories
  );

  const validBrands = new Set<string>();
  const validColors = new Set<string>();
  const validDynamic = new Map<string, Set<string>>();

  scopedProducts.forEach((p) => {
    if (p.brand && String(p.brand).trim()) {
      validBrands.add(String(p.brand).trim());
    }
    if (nextState.colors.length > 0 || Object.keys(nextState.dynamicAttrs).length > 0) {
      extractProductAttributePairs(p).forEach((pair) => {
        if (pair.isColor) {
          validColors.add(pair.value);
        } else {
          if (!validDynamic.has(pair.keySlug)) {
            validDynamic.set(pair.keySlug, new Set());
          }
          validDynamic.get(pair.keySlug)!.add(pair.value);
        }
      });
    }
  });

  const prunedBrands = nextState.brands.filter((b) => validBrands.has(b));
  const prunedColors = nextState.colors.filter((c) => validColors.has(c));
  const prunedDynamic: Record<string, string[]> = {};
  Object.entries(nextState.dynamicAttrs).forEach(([k, vals]) => {
    const allowed = validDynamic.get(k);
    if (!allowed) return;
    const kept = vals.filter((v) => allowed.has(v));
    if (kept.length > 0) prunedDynamic[k] = kept;
  });

  return {
    ...nextState,
    subCategories: validSubCategories,
    brands: prunedBrands,
    colors: prunedColors,
    dynamicAttrs: prunedDynamic,
  };
}

export function filterAndSortProducts(
  products: Product[],
  state: ShopFilterState
): Product[] {
  const q = state.searchQuery.trim();
  const hasCats = state.categories.length > 0;
  const hasSubs = state.subCategories.length > 0;
  const hasBrands = state.brands.length > 0;
  const hasColors = state.colors.length > 0;
  const hasTags = state.tags.length > 0;
  const activeDynamicEntries = Object.entries(state.dynamicAttrs).filter(([, vals]) => vals && vals.length > 0);

  const filtered = products.filter((p) => {
    if (q && !matchProductSearch(p, q)) return false;

    const c1 = p.category ? String(p.category).trim() : "";
    const s1 = p.sub_category ? String(p.sub_category).trim() : "";
    const c2 = p.category_2 ? String(p.category_2).trim() : "";
    const s2 = (p as any).sub_category_2 ? String((p as any).sub_category_2).trim() : "";

    if (hasCats && hasSubs) {
      const matchPrimary = c1 && state.categories.includes(c1) && ((s1 && state.subCategories.includes(s1)) || (!c2 && s2 && state.subCategories.includes(s2)));
      const matchSecondary = c2 && state.categories.includes(c2) && s2 && state.subCategories.includes(s2);
      if (!matchPrimary && !matchSecondary) return false;
    } else if (hasCats) {
      const pCats = [c1, c2].filter(Boolean);
      if (!pCats.some((c) => state.categories.includes(c))) return false;
    } else if (hasSubs) {
      const pSubs = [s1, s2].filter(Boolean);
      if (!pSubs.some((s) => state.subCategories.includes(s))) return false;
    }

    if (hasBrands) {
      const b = String(p.brand || "").trim();
      if (!state.brands.includes(b)) return false;
    }

    const price = Number(p.price || 0);
    if (state.minPrice !== undefined && state.minPrice > 0 && price < state.minPrice) return false;
    if (state.maxPrice !== undefined && state.maxPrice > 0 && price > state.maxPrice) return false;

    if (state.inStockOnly) {
      const stock = resolveProductStock(p);
      if (stock <= 0 && (p as any).is_sellable !== true && (p as any).allow_backorder !== true) {
        return false;
      }
    }

    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []);
    const lowerLabels = labels.map((l) => l.toLocaleLowerCase("tr-TR"));

    if (state.onSaleOnly) {
      const isSale =
        (p.old_price && Number(p.old_price) > price) ||
        Number((p as any).discount_rate || 0) > 0 ||
        lowerLabels.some((l) => l.includes("indirim") || l.includes("fırsat") || l.includes("firsat") || l.includes("kampanya"));
      if (!isSale) return false;
    }

    if (state.bestsellerOnly) {
      const isBest =
        p.is_bestseller ||
        lowerLabels.some((l) => l.includes("çok satan") || l.includes("cok satan") || l.includes("bestseller") || l.includes("trend"));
      if (!isBest) return false;
    }

    if (hasTags) {
      const cleanLabels = labels.map((l) => l.replace(/^[🔥⭐🏷️✨📦💎🚀⚡❤️🎉🌟👑]+\s*/, "").trim());
      if (!cleanLabels.some((lbl) => state.tags.includes(lbl))) return false;
    }

    if (hasColors || activeDynamicEntries.length > 0) {
      const attrs = extractProductAttributePairs(p);
      if (hasColors) {
        const productColors = attrs.filter((a) => a.isColor).map((a) => a.value);
        if (!productColors.some((c) => state.colors.includes(c))) return false;
      }
      for (const [keySlug, requiredVals] of activeDynamicEntries) {
        const matchingVals = attrs.filter((a) => a.keySlug === keySlug).map((a) => a.value);
        if (!matchingVals.some((v) => requiredVals.includes(v))) return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  if (state.sortBy === "priceAsc") {
    sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
  } else if (state.sortBy === "priceDesc") {
    sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
  } else if (state.sortBy === "newest") {
    sorted.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  } else if (state.sortBy === "discountDesc") {
    const getDisc = (item: Product) => {
      if (item.old_price && item.old_price > item.price) {
        return (item.old_price - item.price) / item.old_price;
      }
      return Number((item as any).discount_rate || 0) / 100;
    };
    sorted.sort((a, b) => getDisc(b) - getDisc(a));
  } else if (state.sortBy === "bestseller") {
    sorted.sort((a, b) => (b.is_bestseller ? 1 : 0) - (a.is_bestseller ? 1 : 0));
  }
  return sorted;
}
