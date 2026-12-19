export type DigitalMenuLang = "tr" | "en" | "el";

export type TranslateFn = (trText: string, enText: string, elText: string) => string;

export interface CategoryVisibilityMeta {
  orderedCats: string[];
  hiddenCats: Set<string>;
  subOrderByCat: Map<string, string[]>;
  hiddenSubsByCat: Map<string, Set<string>>;
}

export function getRecipeItems(prod: any) {
  let recipe = prod.recipe_items;
  if (typeof recipe === "string") {
    try {
      recipe = JSON.parse(recipe);
    } catch {
      recipe = [];
    }
  }
  if (Array.isArray(recipe) && recipe.length > 0) {
    return recipe;
  }

  const nameLower = (prod.name || "").toLowerCase();
  if (nameLower.includes("lookprice")) {
    if (nameLower.includes("coctail") || nameLower.includes("cocktail") || nameLower.includes("kokteyl")) {
      return [
        { ingredient_name: "Yarı Mamül X (Lookprice Özel)", amount: 100, ingredient_unit: "cc" },
        { ingredient_name: "Yarı Mamül Y (Premium Nektar)", amount: 200, ingredient_unit: "cc" },
        { ingredient_name: "Yarı Mamül Z (Aromatik Esans)", amount: 30, ingredient_unit: "cc" },
      ];
    }
    return [
      { ingredient_name: "Yarı Mamül (Lookprice Özel)", amount: 50, ingredient_unit: "g" },
      { ingredient_name: "Premium Aroma (Lookprice Özel)", amount: 10, ingredient_unit: "ml" },
    ];
  }

  return [];
}

export function getProductImage(prod: any): string {
  const isValidUrl = (val: any): val is string =>
    typeof val === "string" &&
    val.trim() !== "" &&
    !val.includes("undefined") &&
    !val.includes("null");

  if (isValidUrl(prod?.image_url)) {
    return prod.image_url.trim();
  }

  let imgs: any[] = [];
  if (Array.isArray(prod?.images)) {
    imgs = prod.images;
  } else if (typeof prod?.images === "string" && prod.images.trim()) {
    try {
      const parsed = JSON.parse(prod.images);
      if (Array.isArray(parsed)) imgs = parsed;
    } catch {
      imgs = [];
    }
  }
  const firstValid = imgs.find(isValidUrl);
  return firstValid ? firstValid.trim() : "";
}

export function parseProductVariants(product: any): { vars: any[]; hasVars: boolean } {
  let vars: any[] = [];
  if (Array.isArray(product.variants)) {
    vars = product.variants;
  } else if (typeof product.variants === "string") {
    try {
      const parsed = JSON.parse(product.variants || "[]");
      vars = Array.isArray(parsed) ? parsed : [];
    } catch {
      vars = [];
    }
  }
  const hasVars =
    product.has_variants === true ||
    product.has_variants === "true" ||
    (Array.isArray(vars) && vars.length > 0);
  return { vars, hasVars };
}

export function getProductPriceLabel(product: any): string {
  const { vars } = parseProductVariants(product);
  const prices = vars
    .map((v: any) => parseFloat(v.price))
    .filter((p: number) => !isNaN(p) && p > 0);
  if (prices.length > 0) {
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return minPrice === maxPrice ? `${minPrice} ₺` : `${minPrice} - ${maxPrice} ₺`;
  }
  return `${product.price} ₺`;
}

export function buildCategoryVisibilityMeta(store: any): CategoryVisibilityMeta {
  const raw = store?.branding?.operator_categories || store?.operator_categories;
  const orderedCats: string[] = [];
  const hiddenCats = new Set<string>();
  const subOrderByCat = new Map<string, string[]>();
  const hiddenSubsByCat = new Map<string, Set<string>>();

  if (Array.isArray(raw)) {
    raw.forEach((item: any) => {
      if (typeof item === "string") {
        const clean = item.trim();
        if (clean) orderedCats.push(clean);
      } else if (item && typeof item === "object" && item.name) {
        const catName = String(item.name).trim();
        if (!catName) return;
        const catKey = catName.toLocaleLowerCase("tr-TR");
        if (item.is_visible === false) {
          hiddenCats.add(catKey);
        } else {
          orderedCats.push(catName);
        }

        const subMeta =
          item.sub_category_meta && typeof item.sub_category_meta === "object"
            ? item.sub_category_meta
            : {};
        const hiddenSubSet = new Set<string>();
        Object.entries(subMeta).forEach(([subName, meta]: [string, any]) => {
          if (meta && meta.is_visible === false) {
            hiddenSubSet.add(subName.trim().toLocaleLowerCase("tr-TR"));
          }
        });
        if (hiddenSubSet.size > 0) hiddenSubsByCat.set(catKey, hiddenSubSet);

        if (Array.isArray(item.sub_categories)) {
          const visibleSubs = item.sub_categories
            .map((s: any) => String(s || "").trim())
            .filter((s: string) => s && !hiddenSubSet.has(s.toLocaleLowerCase("tr-TR")));
          subOrderByCat.set(catKey, visibleSubs);
        }
      }
    });
  }

  return { orderedCats, hiddenCats, subOrderByCat, hiddenSubsByCat };
}
