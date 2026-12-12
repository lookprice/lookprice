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
  if (
    prod.image_url &&
    typeof prod.image_url === "string" &&
    prod.image_url.trim() !== "" &&
    !prod.image_url.includes("undefined") &&
    !prod.image_url.includes("null")
  ) {
    return prod.image_url;
  }
  const name = (prod.name || "").toLowerCase();
  const cat = (prod.category || "").toLowerCase();
  if (
    name.includes("kahve") ||
    name.includes("coffee") ||
    name.includes("espresso") ||
    name.includes("latte") ||
    name.includes("cappuccino") ||
    name.includes("americano")
  ) {
    return "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80";
  }
  if (
    name.includes("cocktail") ||
    name.includes("kokteyl") ||
    name.includes("drink") ||
    name.includes("içecek") ||
    name.includes("mojito") ||
    name.includes("bira") ||
    name.includes("beer")
  ) {
    return "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80";
  }
  if (name.includes("pizza") || name.includes("pide") || name.includes("lahmacun")) {
    return "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80";
  }
  if (
    name.includes("burger") ||
    name.includes("hamburger") ||
    name.includes("sandwich") ||
    name.includes("tost")
  ) {
    return "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80";
  }
  if (
    name.includes("tatlı") ||
    name.includes("dessert") ||
    name.includes("cake") ||
    name.includes("pasta") ||
    name.includes("waffle")
  ) {
    return "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80";
  }
  if (cat.includes("kahve") || cat.includes("içecek") || cat.includes("bar")) {
    return "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80";
  }
  return "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80";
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
