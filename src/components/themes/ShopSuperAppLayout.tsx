import React, { useState, useMemo, useEffect, useRef } from "react";
import { Product } from "../../types";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  getLocalizedProductName,
  getLocalizedProductDescription,
} from "../../utils/storefrontTranslation";
import {
  extractStoreFacets,
  extractScopedStoreFacets,
  reconcileScopedFilterState,
  filterAndSortProducts,
  createEmptyFilterState,
  countActiveFilters,
  resolveProductImage,
  resolveProductVariants,
  resolveStoreVisualEffect,
  ShopFilterState,
} from "../../utils/shopFacetEngine";
import { useCatalogScrollAnchor } from "../../hooks/useCatalogScrollAnchor";
import {
  ShopMobileFilterSheet,
  ShopDesktopFacetSidebar,
  ShopInlineFilterBar,
  ActiveFacetBar,
} from "../showcase/ShopMobileFilterSheet";
import { ShopQuickShopDrawer } from "../showcase/ShopQuickShopDrawer";
import { StoreFooter } from "../showcase/StoreFooter";
import {
  ShopThemeLayoutProps,
  resolveStoreAnnouncementBar,
  resolveStoreHeroConfig,
  hasStoreWhatsAppSupport,
} from "./shopThemeTypes";
import {
  ShopSuperAppHeader,
  ShopSuperAppBottomNav,
  SuperAppTab,
} from "./shopSuperApp/ShopSuperAppHeader";
import { ShopSuperAppCategoriesTab } from "./shopSuperApp/ShopSuperAppCategoriesTab";
import { ShopSuperAppFavoritesTab } from "./shopSuperApp/ShopSuperAppFavoritesTab";
import { ShopSuperAppHomeDiscovery } from "./shopSuperApp/ShopSuperAppHomeDiscovery";
import { ShopSuperAppCatalogGrid } from "./shopSuperApp/ShopSuperAppCatalogGrid";

export const ShopSuperAppLayout: React.FC<ShopThemeLayoutProps> = ({
  store,
  products,
  onViewProduct,
  addToBasket,
  basket,
  onCheckout,
  lang,
  customer,
  onOpenProfile,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
  theme = "light",
  onToggleTheme,
}) => {
  const isTr = lang === "tr";
  const storeId = store?.id || store?.slug || "default";
  const storeDefaultCurrency = store?.default_currency || store?.currency || "TRY";
  const { displayCurrency, formatConvertedPrice } = useVisitorCurrency(
    storeDefaultCurrency,
    (store as any)?.currency_rates || store?.branding?.currency_rates
  );
  const currencySymbol = CURRENCY_SYMBOLS[displayCurrency] || "₺";

  const accentColor =
    store?.branding?.accent_color || store?.secondary_color || "#f97316";
  const storeName =
    store?.branding?.store_name || store?.name || (isTr ? "Mağaza" : "Store");
  const logoUrl = store?.branding?.logo_url || store?.logo_url;

  const [appTab, setAppTab] = useState<SuperAppTab>("home");
  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);
  const [wishlistIds, setWishlistIds] = useState<(string | number)[]>(() => {
    try {
      const saved = localStorage.getItem(`lp_wishlist_${storeId}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`lp_wishlist_${storeId}`, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds, storeId]);

  const toggleWishlist = (id: string | number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const baseFacets = useMemo(() => extractStoreFacets(products, lang), [products, lang]);
  const facets = useMemo(
    () => extractScopedStoreFacets(products, filterState, lang, baseFacets),
    [products, filterState.categories, filterState.subCategories, lang, baseFacets]
  );
  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filterState),
    [products, filterState]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const activeFilterCount = countActiveFilters(filterState);
  const { inlineBarRef, catalogBodyRef, captureScrollAnchor } = useCatalogScrollAnchor(
    filterState,
    activeFilterCount
  );

  const applyFilterState = (
    next: ShopFilterState,
    source: "inline" | "sidebar" | "rail" | "reset" | "auto" = "auto"
  ) => {
    captureScrollAnchor(source);
    setFilterState(reconcileScopedFilterState(products, next));
  };

  const totalBasketCount = useMemo(
    () => basket.reduce((acc, i) => acc + (i.quantity || 1), 0),
    [basket]
  );

  const announcement = useMemo(() => resolveStoreAnnouncementBar(store), [store]);
  const heroConfig = useMemo(() => resolveStoreHeroConfig(store, lang), [store, lang]);
  const visualEffect = useMemo(() => resolveStoreVisualEffect(store), [store]);
  const showWaSupport = useMemo(() => hasStoreWhatsAppSupport(store), [store]);

  const heroFeaturedProducts = useMemo(() => {
    const withImages = products.filter((p) => Boolean(resolveProductImage(p)));
    const poolList = withImages.length > 0 ? withImages : products;
    if (poolList.length <= 1) return poolList;
    const picked: Product[] = [];
    const pickedIds = new Set<string | number>();
    const seenCats = new Set<string>();
    for (const p of poolList) {
      const ck = String(p.category || "").trim().toLowerCase();
      if (ck && !seenCats.has(ck)) {
        seenCats.add(ck);
        picked.push(p);
        pickedIds.add(p.id);
        if (picked.length >= 6) break;
      }
    }
    for (const p of poolList) {
      if (picked.length >= 6) break;
      if (!pickedIds.has(p.id)) {
        picked.push(p);
        pickedIds.add(p.id);
      }
    }
    return picked;
  }, [products]);

  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const storyStripRef = useRef<HTMLDivElement | null>(null);
  const railRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollCategoryRail = (key: string, dir: "left" | "right") => {
    const el = key === "__stories__" ? storyStripRef.current : railRefs.current[key];
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir === "left" ? -step : step, behavior: "smooth" });
  };

  useEffect(() => {
    if (heroIndex >= heroFeaturedProducts.length) setHeroIndex(0);
  }, [heroFeaturedProducts.length, heroIndex]);

  useEffect(() => {
    if (
      !heroConfig.enabled ||
      heroFeaturedProducts.length <= 1 ||
      isHeroPaused ||
      activeFilterCount > 0 ||
      appTab !== "home" ||
      heroConfig.autoplayIntervalSec <= 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroFeaturedProducts.length);
    }, Math.max(2500, heroConfig.autoplayIntervalSec * 1000));
    return () => window.clearInterval(timer);
  }, [heroConfig.enabled, heroConfig.autoplayIntervalSec, heroFeaturedProducts.length, isHeroPaused, activeFilterCount, appTab]);

  const primaryHeroProduct =
    heroFeaturedProducts[heroIndex] || heroFeaturedProducts[0] || products[0];
  const resolvedHeroTitle = primaryHeroProduct
    ? getLocalizedProductName(primaryHeroProduct, lang)
    : heroConfig.title || storeName;
  const resolvedHeroSubtitle =
    (primaryHeroProduct ? getLocalizedProductDescription(primaryHeroProduct, lang) : "") ||
    heroConfig.subtitle ||
    "";

  const categoryRails = useMemo(() => {
    if (activeFilterCount > 0) return [];
    return baseFacets.categories
      .map((cat) => ({
        category: cat,
        items: products.filter((p) => p.category === cat.value).slice(0, 12),
      }))
      .filter((r) => r.items.length > 0)
      .slice(0, 2);
  }, [baseFacets.categories, products, activeFilterCount]);

  const handleCardBuy = (p: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const vars = resolveProductVariants(p);
    if (vars.length > 0) {
      setQuickShopProduct(p);
    } else {
      addToBasket(p);
    }
  };

  const openFilteredFromCategory = (categoryVal: string) => {
    setFilterState({
      ...createEmptyFilterState(),
      categories: [categoryVal],
    });
    setAppTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-0 font-sans">
      <ShopSuperAppHeader
        store={store}
        storeName={storeName}
        logoUrl={logoUrl}
        accentColor={accentColor}
        isTr={isTr}
        announcement={announcement}
        showWaSupport={showWaSupport}
        appTab={appTab}
        setAppTab={setAppTab}
        filterState={filterState}
        setFilterState={setFilterState}
        wishlistCount={wishlistIds.length}
        totalBasketCount={totalBasketCount}
        customer={customer}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onCheckout={onCheckout}
        onOpenProfile={onOpenProfile}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        setShowAuthModal={setShowAuthModal}
      />

      {appTab === "categories" && (
        <ShopSuperAppCategoriesTab
          baseFacets={baseFacets}
          products={products}
          isTr={isTr}
          setAppTab={setAppTab}
          setFilterState={setFilterState}
          openFilteredFromCategory={openFilteredFromCategory}
        />
      )}

      {appTab === "favorites" && (
        <ShopSuperAppFavoritesTab
          wishlistProducts={wishlistProducts}
          lang={lang}
          isTr={isTr}
          accentColor={accentColor}
          setAppTab={setAppTab}
          onViewProduct={onViewProduct}
          toggleWishlist={toggleWishlist}
          formatConvertedPrice={formatConvertedPrice}
          handleCardBuy={handleCardBuy}
        />
      )}

      {appTab === "home" && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-5">
          <ShopSuperAppHomeDiscovery
            facets={facets}
            products={products}
            filterState={filterState}
            activeFilterCount={activeFilterCount}
            lang={lang}
            isTr={isTr}
            accentColor={accentColor}
            storeName={storeName}
            heroConfig={heroConfig}
            heroFeaturedProducts={heroFeaturedProducts}
            primaryHeroProduct={primaryHeroProduct}
            resolvedHeroTitle={resolvedHeroTitle}
            resolvedHeroSubtitle={resolvedHeroSubtitle}
            heroIndex={heroIndex}
            setHeroIndex={setHeroIndex}
            setIsHeroPaused={setIsHeroPaused}
            categoryRails={categoryRails}
            storyStripRef={storyStripRef}
            railRefs={railRefs}
            scrollCategoryRail={scrollCategoryRail}
            applyFilterState={applyFilterState}
            onViewProduct={onViewProduct}
            onOpenFilterSheet={() => setIsFilterSheetOpen(true)}
            formatConvertedPrice={formatConvertedPrice}
            handleCardBuy={handleCardBuy}
            visualEffect={visualEffect}
            surfaceTone={theme === "dark" ? "dark" : "light"}
          />

          {/* Collapsible Open/Close Dropdown Filter Bar */}
          <div ref={inlineBarRef} className="space-y-2">
            <ShopInlineFilterBar
              facets={facets}
              filterState={filterState}
              onChangeFilter={(next) => applyFilterState(next, "inline")}
              onOpenFullDrawer={() => setIsFilterSheetOpen(true)}
              lang={lang}
              accentColor={accentColor}
              totalCount={filteredProducts.length}
            />

            <ActiveFacetBar
              filterState={filterState}
              onChangeFilter={(next) => applyFilterState(next, "auto")}
              lang={lang}
            />
          </div>

          {/* Main Marketplace Body: Sticky Desktop Facet Sidebar + Product Grid */}
          <div ref={catalogBodyRef} className="flex gap-6 items-start">
            <ShopDesktopFacetSidebar
              facets={facets}
              filterState={filterState}
              onChangeFilter={(next) => applyFilterState(next, "sidebar")}
              lang={lang}
              accentColor={accentColor}
              currencySymbol={currencySymbol}
            />

            <ShopSuperAppCatalogGrid
              filteredProducts={filteredProducts}
              visibleCount={visibleCount}
              onLoadMore={() => setVisibleCount((v) => v + 24)}
              wishlistIds={wishlistIds}
              toggleWishlist={toggleWishlist}
              lang={lang}
              isTr={isTr}
              accentColor={accentColor}
              onViewProduct={onViewProduct}
              formatConvertedPrice={formatConvertedPrice}
              handleCardBuy={handleCardBuy}
              applyFilterState={applyFilterState}
            />
          </div>
        </main>
      )}

      {/* Footer */}
      <StoreFooter
        store={store}
        lang={lang}
        onOpenAbout={() => setShowAboutModal(true)}
        onOpenStoreLocator={() => setShowStoreLocatorModal(true)}
        onOpenLegal={(type) =>
          window.dispatchEvent(new CustomEvent("open-store-legal-modal", { detail: type }))
        }
        onOpenFaq={() =>
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "faq" }))
        }
        onOpenBlog={() =>
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "blog" }))
        }
        onOpenOrderTracking={() =>
          window.dispatchEvent(
            new CustomEvent("open-store-overlay-modal", { detail: "track-order" })
          )
        }
      />

      <ShopSuperAppBottomNav
        appTab={appTab}
        setAppTab={setAppTab}
        accentColor={accentColor}
        isTr={isTr}
        totalBasketCount={totalBasketCount}
        wishlistCount={wishlistIds.length}
        customer={customer}
        onCheckout={onCheckout}
        onOpenProfile={onOpenProfile}
        setShowAuthModal={setShowAuthModal}
      />

      {/* Modals & Drawers */}
      <ShopMobileFilterSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        facets={facets}
        filterState={filterState}
        onChangeFilter={(next) => applyFilterState(next, "auto")}
        previewCount={filteredProducts.length}
        lang={lang}
        accentColor={accentColor}
        currencySymbol={currencySymbol}
      />

      <ShopQuickShopDrawer
        product={quickShopProduct}
        onClose={() => setQuickShopProduct(null)}
        onAddToBasket={addToBasket}
        onOpenFullDetails={(p) => onViewProduct(p, filteredProducts)}
        lang={lang}
        store={store}
        accentColor={accentColor}
      />
    </div>
  );
};
