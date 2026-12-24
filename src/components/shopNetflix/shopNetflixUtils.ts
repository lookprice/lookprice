import React from "react";
import { Product, Store as StoreInfo } from "../../types";
import { normalizeImageUrl } from "../../utils/imageUtils";
import { getLabels } from "../../utils/showcase";
import { matchProductSearch } from "../../lib/searchUtils";
import { translateStoreSectionTitle } from "../../utils/storefrontTranslation";
import {
  hasStoreWhatsAppSupport,
  resolveStoreAnnouncementBar,
  resolveStoreHeroConfig,
} from "../themes/shopThemeTypes";

export const FALLBACK_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";

export interface ShopNetflixLayoutProps {
  store: StoreInfo | null;
  products: Product[];
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  basket: any[];
  setBasket: (b: any[]) => void;
  basketTotal: number;
  basketSubtotal: number;
  basketShippingTotal: number;
  onCheckout: () => void;
  lang: string;
  t: any;
  customer: any;
  onOpenProfile: (tab?: string) => void;
  onLogout: () => void;
  setShowAboutModal: (s: boolean) => void;
  setShowStoreLocatorModal: (s: boolean) => void;
  setShowAuthModal: (s: boolean) => void;
  theme?: "light" | "dark";
  setTheme?: (t: "light" | "dark") => void;
  onToggleTheme?: () => void;
}

export interface CategoryTreeNode {
  category: string;
  count: number;
  subCategories: { name: string; count: number }[];
}

export const getProductImageUrl = (p: Product): string => {
  let url = FALLBACK_PRODUCT_IMAGE;
  if (!p) return url;
  if (p.image_url && typeof p.image_url === "string" && p.image_url.trim()) {
    url = p.image_url.trim();
  } else if (
    (p as any)?.cover_image &&
    typeof (p as any).cover_image === "string" &&
    (p as any).cover_image.trim()
  ) {
    url = (p as any).cover_image.trim();
  } else if (
    Array.isArray(p.images) &&
    p.images.length > 0 &&
    typeof p.images[0] === "string" &&
    p.images[0].trim()
  ) {
    url = p.images[0].trim();
  } else if (typeof p.images === "string" && p.images.trim()) {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]) {
        url = String(parsed[0]).trim();
      }
    } catch {
      if (p.images.startsWith("http") || p.images.startsWith("/")) url = p.images.trim();
    }
  } else {
    const rawPhotos = (p as any).photos;
    if (Array.isArray(rawPhotos) && rawPhotos.length > 0 && rawPhotos[0]) {
      url = String(rawPhotos[0]).trim();
    }
  }

  if (!url) return FALLBACK_PRODUCT_IMAGE;

  return normalizeImageUrl(url) || url;
};

export const getProductStockCount = (p: Product): number => {
  if (!p) return 0;
  if (typeof p.stock_quantity === "number") return p.stock_quantity;
  if (typeof (p as any).stock === "number") return (p as any).stock;
  if (typeof (p as any).quantity === "number") return (p as any).quantity;
  if (typeof (p as any).total_stock === "number") return (p as any).total_stock;
  return 0;
};

export const handleProductImageFallback = (
  e: React.SyntheticEvent<HTMLImageElement>,
  originalSrc: string
) => {
  const target = e.currentTarget;
  if (!target.dataset.fallback && originalSrc) {
    if (originalSrc.startsWith("/api/storage/") || originalSrc.startsWith("uploads/")) {
      target.dataset.fallback = "relative";
      target.src = `${window.location.origin}${originalSrc.startsWith("/") ? "" : "/"}${originalSrc}?v=${Date.now()}`;
    } else if (originalSrc.startsWith("http") && !originalSrc.includes("/api/proxy-image")) {
      target.dataset.fallback = "proxy";
      target.src = `/api/proxy-image?url=${encodeURIComponent(originalSrc)}`;
    } else {
      target.onerror = null;
      target.src = FALLBACK_PRODUCT_IMAGE;
    }
  } else {
    target.onerror = null;
    target.src = FALLBACK_PRODUCT_IMAGE;
  }
};

export function processNetflixProducts(products: Product[], isTr: boolean): Product[] {
  let featuredCount = 0;
  let bestsellerCount = 0;
  let discountedCount = 0;

  products.forEach((p) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );
    if (
      p.is_bestseller ||
      labels.some(
        (l) =>
          l.includes("cok satan") ||
          l.includes("çoksatan") ||
          l.includes("bestseller") ||
          l.includes("trend")
      )
    ) {
      bestsellerCount++;
    }
    if (
      labels.some(
        (l) =>
          l.includes("one cikan") ||
          l.includes("öne çıkan") ||
          l.includes("featured") ||
          l.includes("haftanin") ||
          l.includes("editor")
      )
    ) {
      featuredCount++;
    }
    if (
      (p.old_price && p.old_price > p.price) ||
      (p as any).discount_rate > 0 ||
      labels.some(
        (l) =>
          l.includes("indirim") ||
          l.includes("firsat") ||
          l.includes("kampanya") ||
          l.includes("discount")
      )
    ) {
      discountedCount++;
    }
  });

  return products.map((p, index) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );

    let isBestseller =
      p.is_bestseller ||
      labels.some(
        (l) =>
          l.includes("cok satan") ||
          l.includes("çoksatan") ||
          l.includes("bestseller") ||
          l.includes("trend")
      );
    let isFeatured = labels.some(
      (l) =>
        l.includes("one cikan") ||
        l.includes("öne çıkan") ||
        l.includes("featured") ||
        l.includes("haftanin") ||
        l.includes("editor")
    );
    let hasDiscount =
      (p.old_price && p.old_price > p.price) ||
      (p as any).discount_rate > 0 ||
      labels.some(
        (l) =>
          l.includes("indirim") ||
          l.includes("firsat") ||
          l.includes("kampanya") ||
          l.includes("discount")
      );

    let oldPrice = p.old_price;

    if (bestsellerCount < 4 && !isBestseller && index % 4 === 0) {
      isBestseller = true;
    }
    if (featuredCount < 4 && !isFeatured && index % 5 === 2) {
      isFeatured = true;
    }
    if (discountedCount < 4 && !hasDiscount && index % 3 === 1) {
      hasDiscount = true;
      oldPrice = Math.round((p.price * 1.25) / 5) * 5;
    }

    const finalLabels = [...getLabels(p.labels || (p as any).tags || (p as any).badges || [])];
    if (
      isFeatured &&
      !finalLabels.some(
        (l) =>
          l.toLowerCase().includes("öne") ||
          l.toLowerCase().includes("one") ||
          l.toLowerCase().includes("featured")
      )
    ) {
      finalLabels.push(isTr ? "Öne Çıkan" : "Featured");
    }
    if (
      isBestseller &&
      !finalLabels.some(
        (l) => l.toLowerCase().includes("satan") || l.toLowerCase().includes("bestseller")
      )
    ) {
      finalLabels.push(isTr ? "Çok Satan" : "Bestseller");
    }
    if (
      hasDiscount &&
      !finalLabels.some(
        (l) =>
          l.toLowerCase().includes("indirim") ||
          l.toLowerCase().includes("fırsat") ||
          l.toLowerCase().includes("discount")
      )
    ) {
      finalLabels.push(isTr ? "Fırsat Ürünü" : "Special Offer");
    }

    return {
      ...p,
      is_bestseller: isBestseller,
      old_price: oldPrice,
      labels: finalLabels,
    };
  });
}

export function buildCategoryTree(
  processedProducts: Product[],
  branding: any
): CategoryTreeNode[] {
  const map = new Map<string, Set<string>>();
  const opCats = Array.isArray(branding?.operator_categories) ? branding.operator_categories : [];

  const hiddenMainCats = new Set<string>();
  const hiddenSubCatsByMain = new Map<string, Set<string>>();
  const mainOrderIndex = new Map<string, number>();
  const subOrderIndexByMain = new Map<string, Map<string, number>>();

  opCats.forEach((cat: any, idx: number) => {
    if (typeof cat === "string" && cat.trim()) {
      const cleanCat = cat.trim();
      mainOrderIndex.set(cleanCat, idx);
      if (!map.has(cleanCat)) map.set(cleanCat, new Set());
    } else if (cat && typeof cat === "object" && cat.name) {
      const cleanCat = String(cat.name).trim();
      if (!cleanCat) return;
      mainOrderIndex.set(cleanCat, idx);
      if (cat.is_visible === false) {
        hiddenMainCats.add(cleanCat);
        return;
      }
      if (!map.has(cleanCat)) map.set(cleanCat, new Set());
      const subMeta =
        cat.sub_category_meta && typeof cat.sub_category_meta === "object"
          ? cat.sub_category_meta
          : {};
      if (Array.isArray(cat.sub_categories)) {
        if (!subOrderIndexByMain.has(cleanCat)) subOrderIndexByMain.set(cleanCat, new Map());
        if (!hiddenSubCatsByMain.has(cleanCat)) hiddenSubCatsByMain.set(cleanCat, new Set());
        cat.sub_categories.forEach((s: any, sIdx: number) => {
          const cleanSub = String(s || "").trim();
          if (!cleanSub) return;
          subOrderIndexByMain.get(cleanCat)!.set(cleanSub, sIdx);
          if (subMeta[cleanSub]?.is_visible === false) {
            hiddenSubCatsByMain.get(cleanCat)!.add(cleanSub);
          } else {
            map.get(cleanCat)!.add(cleanSub);
          }
        });
      }
    }
  });

  const visibleProducts = processedProducts.filter((p) => p.is_web_sale !== false);

  visibleProducts.forEach((p) => {
    if (p.category && typeof p.category === "string" && p.category.trim()) {
      const c1 = p.category.trim();
      if (!hiddenMainCats.has(c1)) {
        if (!map.has(c1)) map.set(c1, new Set());
        if (p.sub_category && typeof p.sub_category === "string" && p.sub_category.trim()) {
          const s1 = p.sub_category.trim();
          if (!hiddenSubCatsByMain.get(c1)?.has(s1)) {
            map.get(c1)!.add(s1);
          }
        }
      }
    }
    if (p.category_2 && typeof p.category_2 === "string" && p.category_2.trim()) {
      const c2 = p.category_2.trim();
      if (!hiddenMainCats.has(c2)) {
        if (!map.has(c2)) map.set(c2, new Set());
        const sub2 = (p as any).sub_category_2;
        if (sub2 && typeof sub2 === "string" && sub2.trim()) {
          const s2 = sub2.trim();
          if (!hiddenSubCatsByMain.get(c2)?.has(s2)) {
            map.get(c2)!.add(s2);
          }
        }
      }
    }
  });

  const tree: CategoryTreeNode[] = [];

  Array.from(map.entries())
    .sort((a, b) => {
      const idxA = mainOrderIndex.has(a[0]) ? mainOrderIndex.get(a[0])! : Number.MAX_SAFE_INTEGER;
      const idxB = mainOrderIndex.has(b[0]) ? mainOrderIndex.get(b[0])! : Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return a[0].localeCompare(b[0], "tr");
    })
    .forEach(([cat, subsSet]) => {
      if (hiddenMainCats.has(cat)) return;
      const catProducts = visibleProducts.filter(
        (p) => p.category?.trim() === cat || p.category_2?.trim() === cat
      );
      if (catProducts.length > 0) {
        const subOrderMap = subOrderIndexByMain.get(cat);
        const hiddenSubs = hiddenSubCatsByMain.get(cat);
        const subsWithCounts = Array.from(subsSet)
          .filter((sub) => !hiddenSubs?.has(sub))
          .map((sub) => ({
            name: sub,
            count: catProducts.filter(
              (p) =>
                (p.category?.trim() === cat && p.sub_category?.trim() === sub) ||
                (p.category_2?.trim() === cat && (p as any).sub_category_2?.trim() === sub) ||
                (p.category?.trim() === cat &&
                  !p.category_2 &&
                  (p as any).sub_category_2?.trim() === sub)
            ).length,
          }))
          .filter((s) => s.count > 0)
          .sort((a, b) => {
            const sIdxA = subOrderMap?.has(a.name)
              ? subOrderMap.get(a.name)!
              : Number.MAX_SAFE_INTEGER;
            const sIdxB = subOrderMap?.has(b.name)
              ? subOrderMap.get(b.name)!
              : Number.MAX_SAFE_INTEGER;
            if (sIdxA !== sIdxB) return sIdxA - sIdxB;
            return a.name.localeCompare(b.name, "tr");
          });

        tree.push({
          category: cat,
          count: catProducts.length,
          subCategories: subsWithCounts,
        });
      }
    });

  return tree;
}

export function computeAvailableBrands(
  processedProducts: Product[],
  selectedCategory: string,
  selectedSubCategory: string
): string[] {
  const scoped = processedProducts.filter((p) => {
    if (selectedCategory !== "all" && selectedSubCategory !== "all") {
      const match1 =
        p.category?.trim() === selectedCategory && p.sub_category?.trim() === selectedSubCategory;
      const match2 =
        p.category_2?.trim() === selectedCategory &&
        (p as any).sub_category_2?.trim() === selectedSubCategory;
      const match1Alt =
        p.category?.trim() === selectedCategory &&
        !p.category_2 &&
        (p as any).sub_category_2?.trim() === selectedSubCategory;
      return match1 || match2 || match1Alt;
    }
    if (selectedCategory !== "all") {
      return p.category?.trim() === selectedCategory || p.category_2?.trim() === selectedCategory;
    }
    if (selectedSubCategory !== "all") {
      return (
        p.sub_category?.trim() === selectedSubCategory ||
        (p as any).sub_category_2?.trim() === selectedSubCategory
      );
    }
    return true;
  });
  const set = new Set<string>();
  scoped.forEach((p) => {
    if (p.brand && typeof p.brand === "string" && p.brand.trim()) set.add(p.brand.trim());
  });
  return Array.from(set).sort();
}

export function computeHeroProducts(processedProducts: Product[]): Product[] {
  const filtered = processedProducts.filter((p) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );
    const isHeroTagged = labels.some(
      (l) =>
        l.includes("one cikan") ||
        l.includes("öne çıkan") ||
        l.includes("featured") ||
        l.includes("bestseller") ||
        l.includes("cok satan") ||
        l.includes("fırsat")
    );
    return isHeroTagged || p.is_bestseller || (p.price && p.price > 500);
  });
  return (filtered.length > 0 ? filtered : processedProducts).slice(0, 6);
}

export function computeFilteredCatalogProducts(
  processedProducts: Product[],
  selectedCategory: string,
  selectedSubCategory: string,
  selectedBrand: string,
  selectedBadge: string,
  searchQuery: string,
  newArrivalsCatalog: Product[]
): Product[] {
  const initialMatch = processedProducts.filter((p) => {
    if (selectedCategory !== "all" && selectedSubCategory !== "all") {
      const match1 =
        p.category?.trim() === selectedCategory && p.sub_category?.trim() === selectedSubCategory;
      const match2 =
        p.category_2?.trim() === selectedCategory &&
        (p as any).sub_category_2?.trim() === selectedSubCategory;
      const match1Alt =
        p.category?.trim() === selectedCategory &&
        !p.category_2 &&
        (p as any).sub_category_2?.trim() === selectedSubCategory;
      if (!match1 && !match2 && !match1Alt) return false;
    } else {
      if (
        selectedCategory !== "all" &&
        p.category?.trim() !== selectedCategory &&
        p.category_2?.trim() !== selectedCategory
      )
        return false;
      if (
        selectedSubCategory !== "all" &&
        p.sub_category?.trim() !== selectedSubCategory &&
        (p as any).sub_category_2?.trim() !== selectedSubCategory
      )
        return false;
    }
    if (selectedBrand !== "all" && p.brand !== selectedBrand) return false;
    if (selectedBadge !== "all") {
      const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
        l.toLowerCase()
      );
      const tagMatch = labels.some((l) => l.includes(selectedBadge.toLowerCase()));
      const isBestsellerMatch =
        (selectedBadge === "bestseller" || selectedBadge === "best_sellers") &&
        (p.is_bestseller ||
          labels.some(
            (l) =>
              l.includes("cok satan") ||
              l.includes("çoksatan") ||
              l.includes("bestseller") ||
              l.includes("trend")
          ));
      const isFeaturedMatch =
        selectedBadge === "featured" &&
        labels.some(
          (l) =>
            l.includes("one cikan") ||
            l.includes("öne çıkan") ||
            l.includes("featured") ||
            l.includes("haftanin") ||
            l.includes("editor")
        );
      const isDiscountMatch =
        selectedBadge === "discount" &&
        ((p.old_price && p.old_price > p.price) ||
          (p as any).discount_rate > 0 ||
          labels.some(
            (l) =>
              l.includes("indirim") ||
              l.includes("firsat") ||
              l.includes("kampanya") ||
              l.includes("discount")
          ));
      const isNewMatch =
        selectedBadge === "new" && newArrivalsCatalog.some((na) => na.id === p.id);

      if (!tagMatch && !isBestsellerMatch && !isFeaturedMatch && !isDiscountMatch && !isNewMatch)
        return false;
    }
    if (searchQuery.trim() && !matchProductSearch(p, searchQuery)) {
      return false;
    }
    return true;
  });

  if (initialMatch.length > 0) return initialMatch;

  if (selectedBadge !== "all" && !searchQuery.trim()) {
    if (selectedBadge === "discount") {
      return processedProducts.map((p) => ({
        ...p,
        old_price:
          p.old_price && p.old_price > p.price ? p.old_price : Math.round((p.price || 100) * 1.25),
      }));
    }
    if (selectedBadge === "new") {
      return newArrivalsCatalog;
    }
    return processedProducts;
  }

  return initialMatch;
}

export function sortCatalogProducts(
  filteredProducts: Product[],
  selectedBadge: string,
  sortBy: string
): Product[] {
  const result = [...filteredProducts];
  if (selectedBadge === "new") {
    result.sort(
      (a, b) =>
        new Date((b as any).created_at || b.created_at || 0).getTime() -
        new Date((a as any).created_at || a.created_at || 0).getTime()
    );
  } else if (sortBy === "priceAsc") {
    result.sort((a, b) => (a.price || 0) - (b.price || 0));
  } else if (sortBy === "priceDesc") {
    result.sort((a, b) => (b.price || 0) - (a.price || 0));
  }
  return result;
}

export function computeNetflixCollections(processedProducts: Product[]) {
  const bestList = processedProducts.filter((p) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );
    return (
      p.is_bestseller ||
      labels.some(
        (l) =>
          l.includes("cok satan") ||
          l.includes("çoksatan") ||
          l.includes("bestseller") ||
          l.includes("trend")
      )
    );
  });
  const bestsellerProducts = (bestList.length > 0 ? bestList : processedProducts).slice(0, 16);

  const featList = processedProducts.filter((p) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );
    return labels.some(
      (l) =>
        l.includes("one cikan") ||
        l.includes("öne çıkan") ||
        l.includes("featured") ||
        l.includes("haftanin") ||
        l.includes("editor")
    );
  });
  const featuredProducts = (featList.length > 0 ? featList : processedProducts).slice(0, 16);

  const discList = processedProducts.filter((p) => {
    const labels = getLabels(p.labels || (p as any).tags || (p as any).badges || []).map((l) =>
      l.toLowerCase()
    );
    return (
      (p.old_price && p.old_price > p.price) ||
      (p as any).discount_rate > 0 ||
      labels.some(
        (l) =>
          l.includes("indirim") ||
          l.includes("firsat") ||
          l.includes("kampanya") ||
          l.includes("discount")
      )
    );
  });
  const discSource = discList.length > 0 ? discList : processedProducts;
  const discountedProducts = discSource
    .map((p) => ({
      ...p,
      old_price:
        p.old_price && p.old_price > p.price ? p.old_price : Math.round((p.price || 100) * 1.25),
    }))
    .slice(0, 16);

  const newArrivals = [...processedProducts]
    .sort(
      (a, b) =>
        new Date((b as any).created_at || 0).getTime() -
        new Date((a as any).created_at || 0).getTime()
    )
    .slice(0, 16);

  return { bestsellerProducts, featuredProducts, discountedProducts, newArrivals };
}

export function resolveNetflixThemeConfig(store: StoreInfo | null, lang: string) {
  const isTr = lang === "tr";
  const rawNetflix =
    store?.branding?.netflix_config ||
    (store as any)?.netflix_config ||
    store?.branding?.page_layout_settings?.netflix_config ||
    (store as any)?.page_layout_settings?.netflix_config;
  let netflixConfig: any = {};
  if (typeof rawNetflix === "string") {
    try {
      netflixConfig = JSON.parse(rawNetflix);
    } catch {
      netflixConfig = {};
    }
  } else if (rawNetflix && typeof rawNetflix === "object") {
    netflixConfig = rawNetflix;
  }

  const rawTheme = store?.branding?.theme_config || (store as any)?.theme_config || {};
  let themeConfig: any = {};
  if (typeof rawTheme === "string") {
    try {
      themeConfig = JSON.parse(rawTheme);
    } catch {
      themeConfig = {};
    }
  } else if (rawTheme && typeof rawTheme === "object") {
    themeConfig = rawTheme;
  }

  const { enabled: showAnnouncementBar, text: announcementText } =
    resolveStoreAnnouncementBar(store);
  const accentColor =
    netflixConfig.accent_color ||
    store?.branding?.accent_color ||
    (store as any)?.accent_color ||
    "#3b82f6";
  const primaryColor =
    netflixConfig.primary_color ||
    store?.branding?.primary_color ||
    store?.primary_color ||
    "#0f172a";

  const heroConfig = resolveStoreHeroConfig(store, lang);

  return {
    netflixConfig,
    heroConfig,
    showHero: heroConfig.enabled,
    showHeroBadges: netflixConfig.show_hero_badges !== false,
    heroGlowEffect: netflixConfig.hero_glow_effect !== false,
    heroIntervalSec: heroConfig.autoplayIntervalSec,
    showBestsellers: netflixConfig.show_bestsellers_row !== false,
    bestsellersTitle: translateStoreSectionTitle(
      (
        netflixConfig.bestsellers_title ||
        (isTr ? "Çok Satanlar & Popüler Ürünler" : "Bestsellers & Popular")
      ).replace(/^[🔥⭐🏷️✨📦]+\s*/, ""),
      lang
    ),
    showFeatured: netflixConfig.show_featured_row !== false,
    featuredTitle: translateStoreSectionTitle(
      (
        netflixConfig.featured_title ||
        (isTr ? "Öne Çıkan Koleksiyon" : "Featured Collection")
      ).replace(/^[🔥⭐🏷️✨📦]+\s*/, ""),
      lang
    ),
    showDiscounted: netflixConfig.show_discounted_row !== false,
    discountedTitle: translateStoreSectionTitle(
      (
        netflixConfig.discounted_title ||
        (isTr ? "Fırsatlar & Kampanyalı Ürünler" : "Special Offers & Discounts")
      ).replace(/^[🔥⭐🏷️✨📦]+\s*/, ""),
      lang
    ),
    showNewArrivals: netflixConfig.show_new_arrivals_row !== false,
    newArrivalsTitle: translateStoreSectionTitle(
      (netflixConfig.new_arrivals_title || (isTr ? "Yeni Gelen Ürünler" : "New Arrivals")).replace(
        /^[🔥⭐🏷️✨📦]+\s*/,
        ""
      ),
      lang
    ),
    showCategoryRows: netflixConfig.show_category_rows !== false,
    enableHoverZoom: netflixConfig.enable_hover_zoom !== false,
    showQuickAddCart: netflixConfig.show_quick_add_cart !== false,
    showStockBadge: netflixConfig.show_stock_badge !== false,
    showOldPrice: netflixConfig.show_old_price !== false,
    showThemeToggle: netflixConfig.show_theme_toggle !== false,
    showAnnouncementBar,
    announcementText,
    hasWhatsAppSupport: hasStoreWhatsAppSupport(store),
    storyItems:
      themeConfig?.stories?.enabled && Array.isArray(themeConfig?.stories?.items)
        ? themeConfig.stories.items.filter((s: any) => s && (s.title || s.image_url))
        : [],
    bentoItems:
      themeConfig?.bento_items?.enabled && Array.isArray(themeConfig?.bento_items?.items)
        ? themeConfig.bento_items.items.filter((b: any) => b && (b.title || b.image_url))
        : [],
    accentColor,
    primaryColor,
    cartButtonColor:
      netflixConfig.cart_button_color ||
      (store?.branding as any)?.cart_button_color ||
      accentColor,
    inspectButtonColor:
      netflixConfig.inspect_button_color ||
      (store?.branding as any)?.inspect_button_color ||
      accentColor,
    featuredBadgeColor:
      netflixConfig.featured_badge_color ||
      (store?.branding as any)?.featured_badge_color ||
      accentColor,
  };
}
