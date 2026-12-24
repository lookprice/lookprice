import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Grid,
  X,
  Sun,
  Moon,
  ArrowUpRight,
  User,
  Building2,
  MapPin,
  Truck,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../../types";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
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
  resolveProductSecondaryImage,
  resolveProductStock,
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
  ShopResilientImage,
  StoreLogoImage,
  InlineOptInLocaleControls,
  resolveStoreAnnouncementBar,
  resolveStoreHeroConfig,
  hasStoreWhatsAppSupport,
  triggerStoreWhatsAppSupport,
  triggerStoreOrderTracking,
} from "./shopThemeTypes";
import { ShopDynamicEffectMedia } from "./ShopDynamicEffectMedia";
import { ShopCustomBannerCarousel } from "./ShopCustomBannerCarousel";

export const ShopLookbookFeedLayout: React.FC<ShopThemeLayoutProps> = ({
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
  const storeDefaultCurrency = store?.default_currency || store?.currency || "TRY";
  const { displayCurrency, formatConvertedPrice } = useVisitorCurrency(
    storeDefaultCurrency,
    (store as any)?.currency_rates || store?.branding?.currency_rates
  );
  const currencySymbol = CURRENCY_SYMBOLS[displayCurrency] || "₺";

  const accentColor =
    store?.branding?.accent_color || store?.secondary_color || "#0f172a";
  const storeName =
    store?.branding?.store_name || store?.name || (isTr ? "Mağaza" : "Store");
  const logoUrl = store?.branding?.logo_url || store?.logo_url;

  const [viewMode, setViewMode] = useState<"feed" | "grid">("grid");
  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);
  const visualEffect = useMemo(() => resolveStoreVisualEffect(store), [store]);

  const baseFacets = useMemo(() => extractStoreFacets(products, lang), [products, lang]);
  const facets = useMemo(
    () => extractScopedStoreFacets(products, filterState, lang, baseFacets),
    [products, filterState.categories, filterState.subCategories, lang, baseFacets]
  );
  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filterState),
    [products, filterState]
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
  const railRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollCategoryRail = (key: string, dir: "left" | "right") => {
    const el = railRefs.current[key];
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir === "left" ? -step : step, behavior: "smooth" });
  };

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

  // Switch automatically to grid if user enters a search query
  const effectiveView = filterState.searchQuery.trim() ? "grid" : viewMode;

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 pb-20 md:pb-0 font-sans">
      {/* Announcement Bar (Strictly respects active/inactive toggle) */}
      {announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-xs font-bold text-white truncate"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-40 bg-stone-50/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setFilterState(createEmptyFilterState());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            {logoUrl && (
              <StoreLogoImage
                src={logoUrl}
                storeName={storeName}
                accentColor={accentColor}
                className="w-8 h-8 rounded-lg object-contain border border-zinc-200 dark:border-zinc-800 bg-white"
                fallbackClassName="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              />
            )}
            <span className="font-serif text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap">
              {storeName}
            </span>
          </button>

          {/* Desktop Center Mode, Filter, Corporate, Order Tracking & Support */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`whitespace-nowrap cursor-pointer pb-0.5 border-b-2 transition-colors ${
                effectiveView === "grid"
                  ? "border-zinc-900 dark:border-white text-zinc-900 dark:text-white font-bold"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {isTr ? "Koleksiyon" : "Collection"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("feed")}
              className={`whitespace-nowrap cursor-pointer pb-0.5 border-b-2 transition-colors ${
                effectiveView === "feed"
                  ? "border-zinc-900 dark:border-white text-zinc-900 dark:text-white font-bold"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {isTr ? "Lookbook Akışı" : "Lookbook Feed"}
            </button>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="whitespace-nowrap cursor-pointer text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isTr ? "Filtrele" : "Filter"}</span>
              {activeFilterCount > 0 && <span className="tabular-nums">({activeFilterCount})</span>}
            </button>
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="whitespace-nowrap cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{isTr ? "Kurumsal" : "About"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStoreLocatorModal(true)}
              className="whitespace-nowrap cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{isTr ? "İletişim" : "Contact"}</span>
            </button>
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              className="whitespace-nowrap cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>{isTr ? "Sipariş Takibi" : "Track Order"}</span>
            </button>
            {showWaSupport && (
              <button
                type="button"
                onClick={triggerStoreWhatsAppSupport}
                className="whitespace-nowrap cursor-pointer text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isTr ? "Canlı Destek" : "Live Support"}</span>
              </button>
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              aria-label={isTr ? "Sipariş Takibi" : "Track Order"}
              title={isTr ? "Sipariş Takibi" : "Track Order"}
              className="lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Truck className="w-4 h-4" />
            </button>

            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            <button
              type="button"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              aria-label={isTr ? "Ara" : "Search"}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Theme"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              aria-label={isTr ? "Hesap" : "Account"}
              className="hidden sm:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCheckout}
              className="min-h-[38px] px-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">{totalBasketCount}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Search Drawer */}
        {isSearchOpen && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 px-4 py-3 bg-white dark:bg-zinc-900">
            <div className="max-w-3xl mx-auto flex items-center gap-2">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={filterState.searchQuery}
                onChange={(e) => setFilterState({ ...filterState, searchQuery: e.target.value })}
                placeholder={isTr ? "Parça, renk, beden veya marka ara..." : "Search pieces, colors, sizes..."}
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1.5 text-zinc-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Collapsible Accessible Filter Bar */}
      <div ref={inlineBarRef} className="max-w-7xl mx-auto px-4 pt-4">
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

      {/* =================================================================== */}
      {/* VIEW 1: VERTICAL LOOKBOOK EDITORIAL FEED                            */}
      {/* =================================================================== */}
      {effectiveView === "feed" ? (
        <main className="max-w-5xl mx-auto px-3 sm:px-6 py-4 space-y-6 snap-y snap-mandatory">
          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <p className="text-sm text-zinc-500">
                {isTr ? "Eşleşen görünüm bulunamadı." : "No matching looks found."}
              </p>
              <button
                type="button"
                onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                className="px-5 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
              >
                {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
              </button>
            </div>
          ) : (
            filteredProducts.slice(0, 24).map((p, idx) => {
              const name = getLocalizedProductName(p, lang);
              const cat = getLocalizedProductCategory(p, lang);
              const desc = getLocalizedProductDescription(p, lang);
              const isOut =
                resolveProductStock(p) <= 0 &&
                (p as any).is_sellable !== true &&
                (p as any).allow_backorder !== true;

              return (
                <article
                  key={p.id}
                  className="snap-start relative h-[72dvh] sm:h-[76vh] rounded-3xl overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg group flex items-center justify-center"
                >
                  <div
                    onClick={() => onViewProduct(p, filteredProducts)}
                    className="w-full h-full cursor-pointer flex items-center justify-center p-6"
                  >
                    <ShopResilientImage
                      src={resolveProductImage(p)}
                      alt={name}
                      fallbackTitle={name}
                      loading={idx < 2 ? "eager" : "lazy"}
                      className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto group-hover:scale-[1.02] transition-transform duration-700"
                    />
                  </div>

                  {/* Measured Bottom Gradient Contrast Scrim */}
                  <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                  {/* Top Look Index */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-zinc-900 dark:text-white bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md px-3.5 py-1.5 rounded-full pointer-events-none">
                    <span className="text-xs font-semibold tracking-wider uppercase">
                      {String(idx + 1).padStart(2, "0")} · {[p.brand, cat].filter(Boolean).join(" / ")}
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                    </span>
                  </div>

                  {/* Bottom Thumb-Zone Editorial Card Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 text-white space-y-3">
                    <h2
                      onClick={() => onViewProduct(p, filteredProducts)}
                      className="font-serif text-2xl sm:text-4xl font-bold leading-tight text-balance cursor-pointer max-w-2xl"
                    >
                      {name}
                    </h2>
                    {desc && (
                      <p className="text-xs sm:text-sm text-white/85 line-clamp-2 max-w-xl">
                        {desc}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => setQuickShopProduct(p)}
                        className="min-h-[44px] px-6 rounded-full bg-white text-zinc-950 font-bold text-xs sm:text-sm flex items-center gap-2 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          {isOut
                            ? isTr
                              ? "Tükendi"
                              : "Sold Out"
                            : isTr
                            ? "Hızlı Satın Al"
                            : "Quick Shop"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onViewProduct(p, filteredProducts)}
                        className="min-h-[44px] px-5 rounded-full bg-white/15 backdrop-blur-md text-white border border-white/25 font-semibold text-xs sm:text-sm flex items-center gap-1.5 hover:bg-white/25 cursor-pointer"
                      >
                        <span>{isTr ? "Detay" : "Details"}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </main>
      ) : (
        /* ================================================================= */
        /* VIEW 2: EDITORIAL 3:4 COLLECTION GRID WITH STICKY LEFT SIDEBAR    */
        /* ================================================================= */
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
          {/* Animated Lookbook Hero or Custom Multi-Banner Carousel */}
          {heroConfig.enabled && activeFilterCount === 0 && (
            heroConfig.banners.length > 0 ? (
              <ShopCustomBannerCarousel
                heroConfig={heroConfig}
                storeName={storeName}
                accentColor={accentColor}
                lang={lang}
                surfaceTone={theme === "dark" ? "dark" : "light"}
                visualEffect={visualEffect}
                aspectClassName="min-h-[240px] sm:min-h-[340px] lg:min-h-[380px]"
                roundedClassName="rounded-3xl"
                onExploreCatalog={(link) => {
                  if (link) {
                    const matchedCat = baseFacets.categories.find(
                      (c) => c.value.toLowerCase() === link.toLowerCase()
                    );
                    if (matchedCat) {
                      applyFilterState(
                        { ...filterState, categories: [matchedCat.value], subCategories: [] },
                        "rail"
                      );
                      return;
                    }
                  }
                  setIsFilterOpen(true);
                }}
              />
            ) : heroProduct ? (
              <section
                onMouseEnter={() => setIsHeroPaused(true)}
                onMouseLeave={() => setIsHeroPaused(false)}
                className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center overflow-hidden"
              >
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-zinc-800 text-[11px] font-semibold uppercase tracking-widest text-zinc-700 dark:text-zinc-300 truncate">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {[heroProduct.brand, getLocalizedProductCategory(heroProduct, lang)]
                        .filter(Boolean)
                        .join(" · ") || (isTr ? "Lookbook Seçkisi" : "Lookbook Edit")}
                    </span>
                  </span>

                  {heroProducts.length > 1 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-mono text-zinc-400 mr-1 tabular-nums">
                        {String(heroIndex + 1).padStart(2, "0")}/{String(heroProducts.length).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setHeroIndex((prev) => (prev - 1 + heroProducts.length) % heroProducts.length)
                        }
                        aria-label={isTr ? "Önceki" : "Previous"}
                        className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroIndex((prev) => (prev + 1) % heroProducts.length)}
                        aria-label={isTr ? "Sonraki" : "Next"}
                        className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroProduct.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="space-y-2.5"
                  >
                    <h1
                      onClick={() => onViewProduct(heroProduct, products)}
                      className="font-serif text-2xl sm:text-4xl font-bold leading-tight text-balance cursor-pointer hover:opacity-85"
                    >
                      {getLocalizedProductName(heroProduct, lang)}
                    </h1>
                    {getLocalizedProductDescription(heroProduct, lang) && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 max-w-lg">
                        {getLocalizedProductDescription(heroProduct, lang)}
                      </p>
                    )}
                    <p className="text-xl font-bold tabular-nums">
                      {formatConvertedPrice(heroProduct.price || 0, heroProduct.currency || "TRY")}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setQuickShopProduct(heroProduct)}
                    className="min-h-[42px] px-5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isTr ? "Hızlı Satın Al" : "Quick Shop"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewProduct(heroProduct, products)}
                    className="min-h-[42px] px-4 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <span>{isTr ? "Detay" : "Details"}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <div
                  onClick={() => onViewProduct(heroProduct, products)}
                  className="relative w-full aspect-[16/10] overflow-hidden rounded-2xl bg-stone-100 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 cursor-pointer"
                >
                  <div className="absolute inset-0 p-4 flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={heroProduct.id}
                        initial={{ opacity: 0, scale: 0.94, x: 16 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.96, x: -16 }}
                        transition={{ duration: 0.38, ease: "easeOut" }}
                        className="w-full h-full flex items-center justify-center"
                      >
                        {visualEffect.preset !== "none" ? (
                          <ShopDynamicEffectMedia
                            src={resolveProductImage(heroProduct)}
                            alt={getLocalizedProductName(heroProduct, lang)}
                            preset={visualEffect.preset}
                            speedSec={visualEffect.speedSec}
                            trigger={visualEffect.trigger}
                            showInteractiveToggle={visualEffect.showToggle}
                            accentColor={accentColor}
                            surfaceTone={theme === "dark" ? "dark" : "light"}
                            className="w-full h-full rounded-xl"
                            imgClassName="w-full h-full object-contain"
                            cycleKey={heroProduct.id}
                          />
                        ) : (
                          <ShopResilientImage
                            src={resolveProductImage(heroProduct)}
                            alt={getLocalizedProductName(heroProduct, lang)}
                            className="w-full h-full object-contain"
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
                {heroProducts.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5">
                    {heroProducts.map((hp, idx) => (
                      <button
                        key={hp.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={`Slide ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === heroIndex
                            ? "w-6 bg-zinc-900 dark:bg-white"
                            : "w-1.5 bg-zinc-300 dark:bg-zinc-700"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              </section>
            ) : null
          )}

          {/* Horizontal Category Product Rails with Web Left/Right Navigation */}
          {categoryRails.map((rail) => (
            <section key={rail.category.value} className="space-y-3 relative group/rail">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5 gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2 className="font-serif text-lg sm:text-xl font-bold truncate">{rail.category.label}</h2>
                  <span className="text-xs text-zinc-400 tabular-nums shrink-0">({rail.category.count})</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollCategoryRail(rail.category.value, "left")}
                    aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                    className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCategoryRail(rail.category.value, "right")}
                    aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                    className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyFilterState(
                        {
                          ...filterState,
                          categories: [rail.category.value],
                          subCategories: [],
                        },
                        "rail"
                      )
                    }
                    className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200 cursor-pointer"
                  >
                    {isTr ? "Tümünü Gör" : "View All"}
                  </button>
                </div>
              </div>

              <div
                ref={(el) => {
                  railRefs.current[rail.category.value] = el;
                }}
                className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 scroll-smooth"
              >
                {rail.items.map((item) => {
                  const itemName = getLocalizedProductName(item, lang);
                  return (
                    <article
                      key={item.id}
                      onClick={() => onViewProduct(item, rail.items)}
                      className="w-[210px] sm:w-[240px] shrink-0 snap-start group cursor-pointer space-y-2"
                    >
                      <div className="relative w-full aspect-[3/4] shrink-0 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                        <div className="absolute inset-0 p-3 flex items-center justify-center">
                          <ShopResilientImage
                            src={resolveProductImage(item)}
                            alt={itemName}
                            fallbackTitle={itemName}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      </div>
                      <div className="px-0.5 space-y-0.5">
                        <h3 className="text-xs font-medium line-clamp-1">{itemName}</h3>
                        <p className="text-xs font-bold tabular-nums">
                          {formatConvertedPrice(item.price || 0, item.currency || "TRY")}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          <div ref={catalogBodyRef} className="flex gap-6 items-start">
            <ShopDesktopFacetSidebar
              facets={facets}
              filterState={filterState}
              onChangeFilter={(next) => applyFilterState(next, "sidebar")}
              lang={lang}
              accentColor={accentColor}
              currencySymbol={currencySymbol}
            />

            <div className="flex-1 min-w-0">
              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center space-y-3 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
                  <p className="text-sm text-zinc-500">
                    {isTr ? "Seçtiğiniz filtrelere uygun ürün bulunamadı." : "No products match your filters."}
                  </p>
                  <button
                    type="button"
                    onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                    className="px-5 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
                  >
                    {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
                {filteredProducts.map((p) => {
                  const name = getLocalizedProductName(p, lang);
                  const cat = getLocalizedProductCategory(p, lang);
                  const primaryImg = resolveProductImage(p);
                  const secondaryImg = resolveProductSecondaryImage(p);
                  const showAlt = hoveredId === p.id && secondaryImg;

                  return (
                    <article
                      key={p.id}
                      onMouseEnter={() => setHoveredId(p.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => onViewProduct(p, filteredProducts)}
                      className="group cursor-pointer space-y-2.5"
                    >
                      <div className="relative w-full aspect-[3/4] shrink-0 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                        <div className="absolute inset-0 p-3 flex items-center justify-center">
                          <ShopResilientImage
                            src={showAlt ? secondaryImg : primaryImg}
                            alt={name}
                            fallbackTitle={name}
                            className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuickShopProduct(p);
                          }}
                          className="absolute bottom-3 right-3 min-h-[38px] px-3.5 rounded-full bg-zinc-900/90 dark:bg-white/90 text-white dark:text-zinc-950 text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{isTr ? "Seç" : "Shop"}</span>
                        </button>
                      </div>

                      <div className="space-y-0.5 px-0.5">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                          {[p.brand, cat].filter(Boolean).join(" · ")}
                        </p>
                        <h3 className="text-sm font-medium line-clamp-1">{name}</h3>
                        <p className="text-sm font-bold tabular-nums">
                          {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
              )}
            </div>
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
        onOpenOrderTracking={triggerStoreOrderTracking}
      />

      {/* Mobile App Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-stone-50/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-4 items-center pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() => setViewMode("grid")}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            effectiveView === "grid" ? "text-zinc-950 dark:text-white font-bold" : "text-zinc-500"
          }`}
        >
          <Grid className="w-5 h-5" />
          <span className="text-[10px]">{isTr ? "Koleksiyon" : "Catalog"}</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode("feed")}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            effectiveView === "feed" ? "text-zinc-950 dark:text-white font-bold" : "text-zinc-500"
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[10px]">{isTr ? "Akış" : "Feed"}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-zinc-500 cursor-pointer relative"
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span className="text-[10px]">
            {isTr ? "Filtre" : "Filter"} {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={onCheckout}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-zinc-900 dark:text-white cursor-pointer relative"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalBasketCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                {totalBasketCount}
              </span>
            )}
          </div>
          <span className="text-[10px]">{isTr ? "Sepet" : "Bag"}</span>
        </button>
      </nav>

      {/* Shared Bottom-Sheet Filters & Quick-Shop */}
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
