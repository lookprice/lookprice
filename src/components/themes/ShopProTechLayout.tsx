import React, { useState, useMemo, useEffect } from "react";
import { ShoppingBag, SlidersHorizontal, LayoutGrid, List } from "lucide-react";
import { Product } from "../../types";
import {
  useVisitorCurrency,
  CURRENCY_SYMBOLS,
} from "../../services/currencyService";
import {
  extractStoreFacets,
  extractScopedStoreFacets,
  reconcileScopedFilterState,
  extractProductAttributePairs,
  translateFacetKey,
  filterAndSortProducts,
  createEmptyFilterState,
  countActiveFilters,
  resolveProductImage,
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
import { ShopProTechHeader } from "./protech/ShopProTechHeader";
import { ShopProTechHeroAndRails } from "./protech/ShopProTechHeroAndRails";
import { ShopProTechProductCatalog } from "./protech/ShopProTechProductCatalog";
import { ShopProTechCompareOverlay } from "./protech/ShopProTechCompareOverlay";

export const ShopProTechLayout: React.FC<ShopThemeLayoutProps> = ({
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
  const storeDefaultCurrency =
    store?.default_currency || store?.currency || "TRY";
  const { displayCurrency, formatConvertedPrice } = useVisitorCurrency(
    storeDefaultCurrency,
    (store as any)?.currency_rates || store?.branding?.currency_rates
  );
  const currencySymbol = CURRENCY_SYMBOLS[displayCurrency] || "₺";

  const accentColor =
    store?.branding?.accent_color || store?.secondary_color || "#2563eb";
  const storeName =
    store?.branding?.store_name || store?.name || (isTr ? "Mağaza" : "Store");
  const logoUrl = store?.branding?.logo_url || store?.logo_url;

  const [filterState, setFilterState] = useState<ShopFilterState>(
    createEmptyFilterState
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [compareIds, setCompareIds] = useState<(string | number)[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const baseFacets = useMemo(
    () => extractStoreFacets(products, lang),
    [products, lang]
  );
  const facets = useMemo(
    () => extractScopedStoreFacets(products, filterState, lang, baseFacets),
    [products, filterState.categories, filterState.subCategories, lang, baseFacets]
  );
  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filterState),
    [products, filterState]
  );

  const activeFilterCount = countActiveFilters(filterState);
  const { inlineBarRef, catalogBodyRef, captureScrollAnchor } =
    useCatalogScrollAnchor(filterState, activeFilterCount);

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
  const heroConfig = useMemo(
    () => resolveStoreHeroConfig(store, lang),
    [store, lang]
  );
  const visualEffect = useMemo(() => resolveStoreVisualEffect(store), [store]);
  const showWaSupport = useMemo(() => hasStoreWhatsAppSupport(store), [store]);

  const heroProducts = useMemo(() => {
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

  useEffect(() => {
    if (heroIndex >= heroProducts.length) setHeroIndex(0);
  }, [heroProducts.length, heroIndex]);

  useEffect(() => {
    if (
      !heroConfig.enabled ||
      heroProducts.length <= 1 ||
      isHeroPaused ||
      activeFilterCount > 0 ||
      heroConfig.autoplayIntervalSec <= 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroProducts.length);
    }, Math.max(2500, heroConfig.autoplayIntervalSec * 1000));
    return () => window.clearInterval(timer);
  }, [heroConfig.enabled, heroConfig.autoplayIntervalSec, heroProducts.length, isHeroPaused, activeFilterCount]);

  const heroProduct = heroProducts[heroIndex] || heroProducts[0] || products[0];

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

  const compareProducts = useMemo(
    () => products.filter((p) => compareIds.includes(p.id)),
    [products, compareIds]
  );

  const compareAttrKeys = useMemo(() => {
    const keyMap = new Map<string, string>();
    compareProducts.forEach((p) => {
      extractProductAttributePairs(p).forEach((pair) => {
        if (!keyMap.has(pair.keySlug)) keyMap.set(pair.keySlug, pair.rawKey);
      });
    });
    return Array.from(keyMap.entries()).map(([keySlug, rawKey]) => ({
      keySlug,
      label: translateFacetKey(rawKey, lang),
    }));
  }, [compareProducts, lang]);

  const toggleCompare = (id: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-0 font-sans">
      <ShopProTechHeader
        store={store}
        storeName={storeName}
        logoUrl={logoUrl}
        accentColor={accentColor}
        isTr={isTr}
        announcement={announcement}
        showWaSupport={showWaSupport}
        filterState={filterState}
        setFilterState={setFilterState}
        onResetAndScrollTop={() => {
          setFilterState(createEmptyFilterState());
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        viewMode={viewMode}
        setViewMode={setViewMode}
        theme={theme}
        onToggleTheme={onToggleTheme}
        customer={customer}
        onOpenProfile={onOpenProfile}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        setShowAuthModal={setShowAuthModal}
        onCheckout={onCheckout}
        totalBasketCount={totalBasketCount}
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5">
        <ShopProTechHeroAndRails
          products={products}
          storeName={storeName}
          heroConfig={heroConfig}
          heroProducts={heroProducts}
          heroProduct={heroProduct}
          heroIndex={heroIndex}
          setHeroIndex={setHeroIndex}
          setIsHeroPaused={setIsHeroPaused}
          activeFilterCount={activeFilterCount}
          inStockCount={facets.inStockCount}
          categoryRails={categoryRails}
          lang={lang}
          isTr={isTr}
          accentColor={accentColor}
          formatConvertedPrice={formatConvertedPrice}
          onViewProduct={onViewProduct}
          onSelectCategoryRail={(categoryValue) =>
            applyFilterState(
              {
                ...filterState,
                categories: [categoryValue],
                subCategories: [],
              },
              "rail"
            )
          }
          visualEffect={visualEffect}
          surfaceTone={theme === "dark" ? "dark" : "light"}
        />

        <div ref={inlineBarRef} className="space-y-2">
          <ShopInlineFilterBar
            facets={facets}
            filterState={filterState}
            onChangeFilter={(next) => applyFilterState(next, "inline")}
            onOpenFullDrawer={() => setIsFilterOpen(true)}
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

        <div ref={catalogBodyRef} className="flex gap-6 items-start">
          <ShopDesktopFacetSidebar
            facets={facets}
            filterState={filterState}
            onChangeFilter={(next) => applyFilterState(next, "sidebar")}
            lang={lang}
            accentColor={accentColor}
            currencySymbol={currencySymbol}
          />

          <div className="flex-1 min-w-0 space-y-4">
            <ShopProTechProductCatalog
              filteredProducts={filteredProducts}
              viewMode={viewMode}
              lang={lang}
              isTr={isTr}
              accentColor={accentColor}
              compareIds={compareIds}
              toggleCompare={toggleCompare}
              formatConvertedPrice={formatConvertedPrice}
              onViewProduct={onViewProduct}
              onAddToBasket={addToBasket}
              onOpenQuickShop={setQuickShopProduct}
              onResetFilters={() =>
                applyFilterState(createEmptyFilterState(), "reset")
              }
            />
          </div>
        </div>
      </main>

      <ShopProTechCompareOverlay
        compareProducts={compareProducts}
        compareAttrKeys={compareAttrKeys}
        isCompareModalOpen={isCompareModalOpen}
        setIsCompareModalOpen={setIsCompareModalOpen}
        onClearCompare={() => setCompareIds([])}
        onViewProduct={onViewProduct}
        formatConvertedPrice={formatConvertedPrice}
        lang={lang}
        isTr={isTr}
        accentColor={accentColor}
      />

      <StoreFooter
        store={store}
        lang={lang}
        onOpenAbout={() => setShowAboutModal(true)}
        onOpenStoreLocator={() => setShowStoreLocatorModal(true)}
        onOpenLegal={(type) =>
          window.dispatchEvent(
            new CustomEvent("open-store-legal-modal", { detail: type })
          )
        }
        onOpenFaq={() =>
          window.dispatchEvent(
            new CustomEvent("open-store-overlay-modal", { detail: "faq" })
          )
        }
        onOpenBlog={() =>
          window.dispatchEvent(
            new CustomEvent("open-store-overlay-modal", { detail: "blog" })
          )
        }
        onOpenOrderTracking={() =>
          window.dispatchEvent(
            new CustomEvent("open-store-overlay-modal", {
              detail: "track-order",
            })
          )
        }
      />

      {/* Mobile Compact Sticky Bottom Dock */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 items-center px-3 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className="h-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>
            {isTr ? "Filtreler" : "Filters"}{" "}
            {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          className="h-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          {viewMode === "grid" ? (
            <List className="w-4 h-4" />
          ) : (
            <LayoutGrid className="w-4 h-4" />
          )}
          <span>
            {viewMode === "grid"
              ? isTr
                ? "Liste"
                : "List"
              : isTr
              ? "Kart"
              : "Grid"}
          </span>
        </button>

        <button
          type="button"
          onClick={onCheckout}
          style={{ color: accentColor }}
          className="h-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">
            {isTr ? "Sepet" : "Cart"} ({totalBasketCount})
          </span>
        </button>
      </nav>

      <ShopMobileFilterSheet
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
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
