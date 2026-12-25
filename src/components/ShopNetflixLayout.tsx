import React, { useEffect, useMemo, useState } from "react";
import { normalizeImageUrl } from "../utils/imageUtils";
import { StoreFooter } from "./showcase/StoreFooter";
import { useVisitorCurrency } from "../services/currencyService";
import { translateStoreCategory } from "../utils/storefrontTranslation";
import {
  ShopNetflixLayoutProps,
  buildCategoryTree,
  computeAvailableBrands,
  computeFilteredCatalogProducts,
  computeHeroProducts,
  computeNetflixCollections,
  getProductImageUrl,
  getProductStockCount,
  processNetflixProducts,
  resolveNetflixThemeConfig,
  sortCatalogProducts,
} from "./shopNetflix/shopNetflixUtils";
import { NetflixRow } from "./shopNetflix/NetflixProductCard";
import {
  ShopNetflixHeader,
  ShopNetflixMobileBottomBar,
} from "./shopNetflix/ShopNetflixHeader";
import { resolveShowHeaderStoreName } from "./themes/shopThemeTypes";
import { ShopNetflixHeroSection } from "./shopNetflix/ShopNetflixHeroSection";
import {
  ShopNetflixCatalogView,
  ShopNetflixFilterDrawer,
} from "./shopNetflix/ShopNetflixCatalogView";

export { getProductImageUrl, getProductStockCount };

export const ShopNetflixLayout: React.FC<ShopNetflixLayoutProps> = ({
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
  theme = "dark",
  setTheme,
  onToggleTheme,
}) => {
  const isTr = lang === "tr";
  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    (store as any)?.currency_rates || store?.branding?.currency_rates
  );

  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("q") || "";
  });
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("category") || "all";
  });
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("sub_category") || "all";
  });
  const [selectedBrand, setSelectedBrand] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("brand") || "all";
  });
  const [selectedBadge, setSelectedBadge] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("badge") || "all";
  });
  const [sortBy, setSortBy] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("sortBy") || "default";
  });
  const [activeTab, setActiveTab] = useState<"home" | "catalog" | "bestsellers">(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "home" || tab === "catalog" || tab === "bestsellers") return tab;
    return "home";
  });

  const [visibleCount, setVisibleCount] = useState<number>(32);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  const activeFilterCount =
    (selectedCategory !== "all" ? 1 : 0) +
    (selectedSubCategory !== "all" ? 1 : 0) +
    (selectedBrand !== "all" ? 1 : 0) +
    (selectedBadge !== "all" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const openCatalogWithReset = (opts: {
    category?: string;
    subCategory?: string;
    brand?: string;
    badge?: string;
  }) => {
    setSelectedCategory(opts.category ?? "all");
    setSelectedSubCategory(opts.subCategory ?? "all");
    setSelectedBrand(opts.brand ?? "all");
    setSelectedBadge(opts.badge ?? "all");
    setActiveTab("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetAllFilters = (includeSort = false) => {
    setSelectedCategory("all");
    setSelectedSubCategory("all");
    setSelectedBrand("all");
    setSelectedBadge("all");
    if (includeSort) setSortBy("default");
    setSearchQuery("");
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (searchQuery) params.set("q", searchQuery);
    else params.delete("q");
    if (selectedCategory && selectedCategory !== "all") params.set("category", selectedCategory);
    else params.delete("category");
    if (selectedSubCategory && selectedSubCategory !== "all")
      params.set("sub_category", selectedSubCategory);
    else params.delete("sub_category");
    if (selectedBrand && selectedBrand !== "all") params.set("brand", selectedBrand);
    else params.delete("brand");
    if (selectedBadge && selectedBadge !== "all") params.set("badge", selectedBadge);
    else params.delete("badge");
    if (sortBy && sortBy !== "default") params.set("sortBy", sortBy);
    else params.delete("sortBy");
    if (activeTab && activeTab !== "home") params.set("tab", activeTab);
    else params.delete("tab");

    const newSearch = params.toString();
    const newUrl = `${window.location.pathname}${newSearch ? "?" + newSearch : ""}`;
    window.history.replaceState(window.history.state, "", newUrl);
  }, [
    searchQuery,
    selectedCategory,
    selectedSubCategory,
    selectedBrand,
    selectedBadge,
    sortBy,
    activeTab,
  ]);

  useEffect(() => {
    setVisibleCount(30);
  }, [
    searchQuery,
    selectedCategory,
    selectedSubCategory,
    selectedBrand,
    selectedBadge,
    sortBy,
    activeTab,
  ]);

  const storeName =
    store?.branding?.store_name || store?.name || (isTr ? "Seçkin Mağaza" : "Elite Store");
  const storeLogo = normalizeImageUrl(store?.branding?.logo_url || store?.logo_url);

  const cfg = useMemo(() => resolveNetflixThemeConfig(store, lang), [store, lang]);
  const processedProducts = useMemo(
    () => processNetflixProducts(products, isTr),
    [products, isTr]
  );
  const categoryTree = useMemo(
    () => buildCategoryTree(processedProducts, store?.branding),
    [processedProducts, store?.branding]
  );
  const categories = useMemo(() => categoryTree.map((c) => c.category), [categoryTree]);
  const subCategories = useMemo(() => {
    if (selectedCategory && selectedCategory !== "all") {
      const node = categoryTree.find((c) => c.category === selectedCategory);
      return node ? node.subCategories.map((s) => s.name) : [];
    }
    return [];
  }, [categoryTree, selectedCategory]);
  const brands = useMemo(
    () => computeAvailableBrands(processedProducts, selectedCategory, selectedSubCategory),
    [processedProducts, selectedCategory, selectedSubCategory]
  );

  useEffect(() => {
    if (selectedBrand !== "all" && !brands.includes(selectedBrand)) {
      setSelectedBrand("all");
    }
  }, [brands, selectedBrand]);

  const heroProducts = useMemo(
    () => computeHeroProducts(processedProducts),
    [processedProducts]
  );

  useEffect(() => {
    if (heroProducts.length <= 1 || !cfg.showHero || cfg.heroIntervalSec <= 0) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroProducts.length);
    }, Math.max(2500, cfg.heroIntervalSec * 1000));
    return () => clearInterval(timer);
  }, [heroProducts.length, cfg.showHero, cfg.heroIntervalSec]);

  const currentHero = heroProducts[heroIndex] || processedProducts[0];

  const newArrivalsCatalog = useMemo(
    () =>
      [...processedProducts]
        .sort(
          (a, b) =>
            new Date((b as any).created_at || b.created_at || 0).getTime() -
            new Date((a as any).created_at || a.created_at || 0).getTime()
        )
        .slice(0, 24),
    [processedProducts]
  );

  const filteredProducts = useMemo(
    () =>
      computeFilteredCatalogProducts(
        processedProducts,
        selectedCategory,
        selectedSubCategory,
        selectedBrand,
        selectedBadge,
        searchQuery,
        newArrivalsCatalog
      ),
    [
      processedProducts,
      selectedCategory,
      selectedSubCategory,
      selectedBrand,
      selectedBadge,
      searchQuery,
      newArrivalsCatalog,
    ]
  );

  const finalProductsList = useMemo(
    () => sortCatalogProducts(filteredProducts, selectedBadge, sortBy),
    [filteredProducts, selectedBadge, sortBy]
  );

  const { bestsellerProducts, featuredProducts, discountedProducts, newArrivals } = useMemo(
    () => computeNetflixCollections(processedProducts),
    [processedProducts]
  );

  const totalBasketCount = basket.reduce((acc, item) => acc + item.quantity, 0);

  const sharedRowProps = {
    onViewProduct,
    addToBasket,
    enableHoverZoom: cfg.enableHoverZoom,
    showQuickAddCart: cfg.showQuickAddCart,
    showStockBadge: cfg.showStockBadge,
    showOldPrice: cfg.showOldPrice,
    accentColor: cfg.accentColor,
    cartButtonColor: cfg.cartButtonColor,
    featuredBadgeColor: cfg.featuredBadgeColor,
    lang,
  };

  return (
    <div
      className={`min-h-screen ${
        theme === "dark" ? "dark " : ""
      }bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200`}
    >
      <ShopNetflixHeader
        lang={lang}
        isTr={isTr}
        storeName={storeName}
        storeLogo={storeLogo}
        showHeaderStoreName={resolveShowHeaderStoreName(store)}
        accentColor={cfg.accentColor}
        primaryColor={cfg.primaryColor}
        cartButtonColor={cfg.cartButtonColor}
        showAnnouncementBar={cfg.showAnnouncementBar}
        announcementText={cfg.announcementText}
        showThemeToggle={cfg.showThemeToggle}
        hasWhatsAppSupport={cfg.hasWhatsAppSupport}
        theme={theme}
        setTheme={setTheme}
        onToggleTheme={onToggleTheme}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedBadge={selectedBadge}
        setSelectedBadge={setSelectedBadge}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isMobileSearchOpen={isMobileSearchOpen}
        setIsMobileSearchOpen={setIsMobileSearchOpen}
        setIsFilterDrawerOpen={setIsFilterDrawerOpen}
        categories={categories}
        totalBasketCount={totalBasketCount}
        customer={customer}
        onCheckout={onCheckout}
        onOpenProfile={onOpenProfile}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        setShowAuthModal={setShowAuthModal}
        openCatalogWithReset={openCatalogWithReset}
      />

      {activeTab === "home" && !searchQuery ? (
        <div className="space-y-6 sm:space-y-9 pb-24 md:pb-12">
          <ShopNetflixHeroSection
            lang={lang}
            isTr={isTr}
            theme={theme}
            storeCurrency={store?.currency || "TRY"}
            accentColor={cfg.accentColor}
            primaryColor={cfg.primaryColor}
            cartButtonColor={cfg.cartButtonColor}
            inspectButtonColor={cfg.inspectButtonColor}
            featuredBadgeColor={cfg.featuredBadgeColor}
            showHero={cfg.showHero}
            heroConfig={cfg.heroConfig}
            storeName={storeName}
            showHeroBadges={cfg.showHeroBadges}
            heroGlowEffect={cfg.heroGlowEffect}
            heroDefaultDescription={cfg.netflixConfig?.hero_default_description}
            storyItems={cfg.storyItems}
            bentoItems={cfg.bentoItems}
            categories={categories}
            products={products}
            heroProducts={heroProducts}
            currentHero={currentHero}
            heroIndex={heroIndex}
            setHeroIndex={setHeroIndex}
            formatConvertedPrice={formatConvertedPrice}
            onViewProduct={onViewProduct}
            addToBasket={addToBasket}
            openCatalogWithReset={openCatalogWithReset}
            visualEffect={(() => {
              const nc = cfg?.netflixConfig || {};
              const rawCandidate = String(nc.visual_effect_preset ?? store?.branding?.visual_effect_preset ?? "none").toLowerCase();
              const rawPreset = rawCandidate === "botanical_contour_glow" ? "editorial_shimmer_veil" : rawCandidate;
              const valid = ["none", "editorial_shimmer_veil", "prism_aura_bloom", "silk_reveal_wipe", "depth_parallax_bloom", "spotlight_vignette_focus"];
              return {
                preset: (valid.includes(rawPreset) ? rawPreset : "none") as any,
                speedSec: Number(nc.visual_effect_speed_sec ?? store?.branding?.visual_effect_speed_sec ?? 6) || 6,
                trigger: (String(nc.visual_effect_trigger ?? "auto").toLowerCase() === "hover" ? "hover" : "auto") as "auto" | "hover",
                showToggle: (nc.visual_effect_interactive_toggle ?? store?.branding?.visual_effect_interactive_toggle) !== false,
              };
            })()}
          />

          <div className="space-y-7 sm:space-y-10 px-3 sm:px-8 max-w-7xl mx-auto">
            {cfg.showBestsellers && bestsellerProducts.length > 0 && (
              <NetflixRow
                title={cfg.bestsellersTitle}
                products={bestsellerProducts}
                onShowAll={() => openCatalogWithReset({ badge: "bestseller" })}
                {...sharedRowProps}
              />
            )}

            {cfg.showFeatured && featuredProducts.length > 0 && (
              <NetflixRow
                title={cfg.featuredTitle}
                products={featuredProducts}
                onShowAll={() => openCatalogWithReset({ badge: "featured" })}
                {...sharedRowProps}
              />
            )}

            {cfg.showDiscounted && discountedProducts.length > 0 && (
              <NetflixRow
                title={cfg.discountedTitle}
                products={discountedProducts}
                onShowAll={() => openCatalogWithReset({ badge: "discount" })}
                {...sharedRowProps}
              />
            )}

            {cfg.showNewArrivals && newArrivals.length > 0 && (
              <NetflixRow
                title={cfg.newArrivalsTitle}
                products={newArrivals}
                onShowAll={() => openCatalogWithReset({ badge: "new" })}
                {...sharedRowProps}
              />
            )}

            {cfg.showCategoryRows &&
              categories.map((catName) => {
                const catItems = products.filter(
                  (p) => p.category === catName || p.category_2 === catName
                );
                if (catItems.length === 0) return null;
                return (
                  <NetflixRow
                    key={catName}
                    title={translateStoreCategory(catName, lang)}
                    products={catItems}
                    onShowAll={() => openCatalogWithReset({ category: catName })}
                    {...sharedRowProps}
                  />
                );
              })}
          </div>
        </div>
      ) : (
        <ShopNetflixCatalogView
          lang={lang}
          isTr={isTr}
          accentColor={cfg.accentColor}
          cartButtonColor={cfg.cartButtonColor}
          featuredBadgeColor={cfg.featuredBadgeColor}
          enableHoverZoom={cfg.enableHoverZoom}
          showQuickAddCart={cfg.showQuickAddCart}
          showStockBadge={cfg.showStockBadge}
          showOldPrice={cfg.showOldPrice}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedSubCategory={selectedSubCategory}
          setSelectedSubCategory={setSelectedSubCategory}
          selectedBrand={selectedBrand}
          setSelectedBrand={setSelectedBrand}
          selectedBadge={selectedBadge}
          setSelectedBadge={setSelectedBadge}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          sortBy={sortBy}
          setSortBy={setSortBy}
          activeFilterCount={activeFilterCount}
          categories={categories}
          subCategories={subCategories}
          finalProductsList={finalProductsList}
          visibleCount={visibleCount}
          setVisibleCount={setVisibleCount}
          onReturnHome={() => {
            setActiveTab("home");
            resetAllFilters(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onOpenFilterDrawer={() => setIsFilterDrawerOpen(true)}
          onResetAllFilters={() => resetAllFilters(false)}
          onViewProduct={onViewProduct}
          addToBasket={addToBasket}
        />
      )}

      <ShopNetflixFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        lang={lang}
        isTr={isTr}
        accentColor={cfg.accentColor}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeFilterCount={activeFilterCount}
        sortBy={sortBy}
        setSortBy={setSortBy}
        selectedBadge={selectedBadge}
        setSelectedBadge={setSelectedBadge}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedSubCategory={selectedSubCategory}
        setSelectedSubCategory={setSelectedSubCategory}
        selectedBrand={selectedBrand}
        setSelectedBrand={setSelectedBrand}
        processedProductsCount={processedProducts.length}
        finalProductsCount={finalProductsList.length}
        categoryTree={categoryTree}
        subCategories={subCategories}
        brands={brands}
        onResetAll={() => resetAllFilters(true)}
      />

      <StoreFooter
        store={store}
        lang={lang}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
      />

      <ShopNetflixMobileBottomBar
        isTr={isTr}
        activeTab={activeTab}
        selectedCategory={selectedCategory}
        selectedBadge={selectedBadge}
        isFilterDrawerOpen={isFilterDrawerOpen}
        activeFilterCount={activeFilterCount}
        totalBasketCount={totalBasketCount}
        customer={customer}
        onGoHome={() => {
          setActiveTab("home");
          setSelectedCategory("all");
          setSelectedSubCategory("all");
          setSelectedBadge("all");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenCatalog={() => openCatalogWithReset({})}
        onOpenFilters={() => setIsFilterDrawerOpen(true)}
        onCheckout={onCheckout}
        onOpenProfile={onOpenProfile}
        setShowAuthModal={setShowAuthModal}
      />
    </div>
  );
};
