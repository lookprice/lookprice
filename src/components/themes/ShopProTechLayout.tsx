import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Check,
  X,
  Sun,
  Moon,
  User,
  GitCompare,
  ArrowUpRight,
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
  translateStoreBadge,
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../utils/storefrontTranslation";
import {
  extractStoreFacets,
  extractScopedStoreFacets,
  reconcileScopedFilterState,
  extractProductAttributePairs,
  translateFacetKey,
  translateFacetValue,
  filterAndSortProducts,
  createEmptyFilterState,
  countActiveFilters,
  resolveProductImage,
  resolveProductStock,
  resolveProductVariants,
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
  InlineOptInLocaleControls,
  resolveStoreAnnouncementBar,
  resolveStoreHeroConfig,
  hasStoreWhatsAppSupport,
  triggerStoreWhatsAppSupport,
  triggerStoreOrderTracking,
} from "./shopThemeTypes";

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
  const storeDefaultCurrency = store?.default_currency || store?.currency || "TRY";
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

  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [compareIds, setCompareIds] = useState<(string | number)[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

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
    if (heroProducts.length <= 1 || isHeroPaused || activeFilterCount > 0) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroProducts.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [heroProducts.length, isHeroPaused, activeFilterCount]);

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
      {/* Announcement Bar (Strictly respects active/inactive toggle) */}
      {announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-xs font-bold text-white truncate"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      {/* Crisp Technical Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setFilterState(createEmptyFilterState());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={storeName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-contain border border-slate-200 dark:border-slate-800 bg-white"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                style={{ backgroundColor: accentColor }}
              >
                {storeName.charAt(0)}
              </div>
            )}
            <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap max-w-[140px] sm:max-w-none truncate">
              {storeName}
            </span>
          </button>

          {/* Search Command Input */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterState.searchQuery}
              onChange={(e) => setFilterState({ ...filterState, searchQuery: e.target.value })}
              placeholder={
                isTr ? "Model, SKU, marka veya teknik özellik ara..." : "Search model, SKU, brand or specs..."
              }
              className="w-full h-9 sm:h-10 pl-9 pr-8 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm outline-none focus:border-slate-900 dark:focus:border-white"
            />
            {filterState.searchQuery && (
              <button
                type="button"
                onClick={() => setFilterState({ ...filterState, searchQuery: "" })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Corporate, Store Info, Order Tracking & Support Quick Links */}
          <div className="hidden lg:flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="hover:text-slate-950 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{isTr ? "Kurumsal" : "About"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStoreLocatorModal(true)}
              className="hover:text-slate-950 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{isTr ? "İletişim" : "Contact"}</span>
            </button>
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              className="hover:text-slate-950 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>{isTr ? "Sipariş Takibi" : "Track Order"}</span>
            </button>
            {showWaSupport && (
              <button
                type="button"
                onClick={triggerStoreWhatsAppSupport}
                className="text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isTr ? "Canlı Destek" : "Live Support"}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              aria-label={isTr ? "Sipariş Takibi" : "Track Order"}
              title={isTr ? "Sipariş Takibi" : "Track Order"}
              className="lg:hidden min-h-[38px] px-2.5 flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">{isTr ? "Takip" : "Track"}</span>
            </button>

            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            {/* Grid / List View Switcher */}
            <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "grid" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950" : "text-slate-500"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "list" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950" : "text-slate-500"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Theme"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-400 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              className="hidden sm:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCheckout}
              style={{ backgroundColor: accentColor }}
              className="min-h-[38px] px-3.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">{isTr ? "Sepet" : "Cart"}</span>
              <span className="tabular-nums">({totalBasketCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5">
        {/* Animated Pro-Tech Multi-Product Hero Showcase Carousel */}
        {heroConfig.enabled && activeFilterCount === 0 && heroProduct && (
          <section
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center overflow-hidden"
          >
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {heroConfig.badgeText ||
                    [heroProduct.brand, getLocalizedProductCategory(heroProduct, lang), heroProduct.barcode]
                      .filter(Boolean)
                      .join(" · ")}
                </span>
                {heroProducts.length > 1 && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] font-mono text-slate-400 mr-1 tabular-nums">
                      {String(heroIndex + 1).padStart(2, "0")}/{String(heroProducts.length).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex((prev) => (prev - 1 + heroProducts.length) % heroProducts.length)
                      }
                      aria-label={isTr ? "Önceki" : "Previous"}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIndex((prev) => (prev + 1) % heroProducts.length)}
                      aria-label={isTr ? "Sonraki" : "Next"}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={heroProduct.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="space-y-2"
                >
                  <h1
                    onClick={() => onViewProduct(heroProduct, products)}
                    className="text-xl sm:text-3xl font-bold tracking-tight text-balance cursor-pointer hover:opacity-85"
                  >
                    {getLocalizedProductName(heroProduct, lang)}
                  </h1>
                  {heroConfig.subtitle && (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl line-clamp-2">
                      {heroConfig.subtitle}
                    </p>
                  )}
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-xl font-bold tabular-nums" style={{ color: accentColor }}>
                      {formatConvertedPrice(heroProduct.price || 0, heroProduct.currency || "TRY")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewProduct(heroProduct, products)}
                      style={{ backgroundColor: accentColor }}
                      className="px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                    >
                      <span>{isTr ? "Teknik Detaylar" : "Specs & Details"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
                <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{isTr ? "Katalog: " : "Catalog: "}</span>
                  <strong className="font-bold tabular-nums">{products.length}</strong>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{isTr ? "Stokta Hazır: " : "In Stock: "}</span>
                  <strong className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {facets.inStockCount}
                  </strong>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2">
              <div
                onClick={() => onViewProduct(heroProduct, products)}
                className="aspect-[16/10] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center cursor-pointer"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroProduct.id}
                    initial={{ opacity: 0, scale: 0.94, x: 16 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.96, x: -16 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="w-full h-full flex items-center justify-center"
                  >
                    <ShopResilientImage
                      src={resolveProductImage(heroProduct)}
                      alt={getLocalizedProductName(heroProduct, lang)}
                      className="max-w-full max-h-full object-contain"
                    />
                  </motion.div>
                </AnimatePresence>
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
                          ? "w-6 bg-slate-900 dark:bg-white"
                          : "w-1.5 bg-slate-300 dark:bg-slate-700"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Horizontal Category Product Rails with Web Left/Right Scroll Arrows */}
        {categoryRails.map((rail) => (
          <section key={rail.category.value} className="space-y-3 relative group/rail">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <h2 className="text-base font-bold tracking-tight truncate">{rail.category.label}</h2>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">({rail.category.count})</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollCategoryRail(rail.category.value, "left")}
                  aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategoryRail(rail.category.value, "right")}
                  aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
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
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:border-slate-400 cursor-pointer"
                >
                  {isTr ? "Tümünü Gör" : "View All"}
                </button>
              </div>
            </div>

            <div
              ref={(el) => {
                railRefs.current[rail.category.value] = el;
              }}
              className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 scroll-smooth"
            >
              {rail.items.map((item) => {
                const itemName = getLocalizedProductName(item, lang);
                return (
                  <article
                    key={item.id}
                    onClick={() => onViewProduct(item, rail.items)}
                    className="w-[195px] sm:w-[225px] shrink-0 snap-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 transition-colors"
                  >
                    <div className="aspect-[4/3] bg-slate-50 dark:bg-slate-950 p-2.5 flex items-center justify-center">
                      <ShopResilientImage
                        src={resolveProductImage(item)}
                        alt={itemName}
                        fallbackTitle={itemName}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="p-2.5 space-y-1 border-t border-slate-100 dark:border-slate-800">
                      <h3 className="text-xs font-semibold line-clamp-1">{itemName}</h3>
                      <p className="text-xs font-bold tabular-nums" style={{ color: accentColor }}>
                        {formatConvertedPrice(item.price || 0, item.currency || "TRY")}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        {/* Collapsible Open/Close Dropdown Filter Bar */}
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

        {/* Sticky Desktop Facet Sidebar + Spec-Rich Catalog */}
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
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <p className="text-sm text-slate-500">
                  {isTr ? "Seçili özelliklere uygun ürün bulunamadı." : "No matching specifications found."}
                </p>
                <button
                  type="button"
                  onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                >
                  {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
                </button>
              </div>
            ) : viewMode === "list" ? (
              /* TECHNICAL SPECIFICATION LIST VIEW */
              <div className="space-y-3">
                {filteredProducts.map((p) => {
                  const name = getLocalizedProductName(p, lang);
                  const cat = getLocalizedProductCategory(p, lang);
                  const stockCount = resolveProductStock(p);
                  const isOut = stockCount <= 0 && (p as any).is_sellable !== true;
                  const topAttrs = extractProductAttributePairs(p).slice(0, 4);
                  const isCompared = compareIds.includes(p.id);

                  return (
                    <article
                      key={p.id}
                      onClick={() => onViewProduct(p, filteredProducts)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                    >
                      <div className="w-full sm:w-32 h-36 sm:h-32 rounded-xl overflow-hidden bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-center p-2">
                        <ShopResilientImage
                          src={resolveProductImage(p)}
                          alt={name}
                          fallbackTitle={name}
                          className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                            {[p.brand, cat, p.barcode].filter(Boolean).join(" · ")}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleCompare(p.id, e)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer shrink-0 ${
                              isCompared
                                ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {isCompared ? <Check className="w-3 h-3" /> : <GitCompare className="w-3 h-3" />}
                            <span>{isTr ? "Karşılaştır" : "Compare"}</span>
                          </button>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {name}
                        </h3>

                        {topAttrs.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                            {topAttrs.map((a) => (
                              <div
                                key={`${a.keySlug}_${a.value}`}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px]"
                              >
                                <span className="text-slate-500 dark:text-slate-400 block truncate">
                                  {translateFacetKey(a.rawKey, lang)}
                                </span>
                                <span className="font-semibold text-slate-900 dark:text-white block truncate">
                                  {translateFacetValue(a.value, lang)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="sm:w-44 shrink-0 sm:pl-4 sm:border-l border-slate-200 dark:border-slate-800 flex sm:flex-col justify-between items-center sm:items-end gap-2">
                        <div className="sm:text-right">
                          <span className="text-lg font-bold tabular-nums block">
                            {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                          </span>
                          <span className={`text-[11px] font-semibold ${isOut ? "text-rose-500" : "text-emerald-600 dark:text-emerald-400"}`}>
                            {isOut ? translateStoreBadge("Tükendi", lang) : translateStoreBadge("Stokta", lang)}
                          </span>
                        </div>
                        {!isOut && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const vars = resolveProductVariants(p);
                              if (vars.length > 0) setQuickShopProduct(p);
                              else addToBasket(p);
                            }}
                            style={{ backgroundColor: accentColor }}
                            className="min-h-[40px] px-4 rounded-xl text-white text-xs font-bold cursor-pointer hover:brightness-110"
                          >
                            {isTr ? "Sepete Ekle" : "Add to Cart"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* TECHNICAL SPEC GRID VIEW */
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((p) => {
                  const name = getLocalizedProductName(p, lang);
                  const cat = getLocalizedProductCategory(p, lang);
                  const stockCount = resolveProductStock(p);
                  const isOut = stockCount <= 0 && (p as any).is_sellable !== true;
                  const topAttrs = extractProductAttributePairs(p).slice(0, 3);
                  const isCompared = compareIds.includes(p.id);

                  return (
                    <article
                      key={p.id}
                      onClick={() => onViewProduct(p, filteredProducts)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
                    >
                      <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center">
                        <ShopResilientImage
                          src={resolveProductImage(p)}
                          alt={name}
                          fallbackTitle={name}
                          className="max-w-full max-h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={(e) => toggleCompare(p.id, e)}
                          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                            isCompared
                              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                              : "bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {isCompared ? <Check className="w-3 h-3" /> : <GitCompare className="w-3 h-3" />}
                          <span>{isTr ? "Kıyasla" : "Compare"}</span>
                        </button>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                            {[p.brand, cat].filter(Boolean).join(" · ")}
                          </p>
                          <h3 className="text-sm font-bold leading-snug line-clamp-2">{name}</h3>

                          {topAttrs.length > 0 && (
                            <dl className="pt-2 space-y-1 text-xs border-t border-slate-100 dark:border-slate-800">
                              {topAttrs.map((a) => (
                                <div key={`${a.keySlug}_${a.value}`} className="flex items-center justify-between gap-2">
                                  <dt className="text-slate-500 dark:text-slate-400 truncate">
                                    {translateFacetKey(a.rawKey, lang)}
                                  </dt>
                                  <dd className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {translateFacetValue(a.value, lang)}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-base font-bold tabular-nums block">
                              {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                            </span>
                            {p.old_price && p.old_price > p.price && (
                              <span className="text-xs text-slate-400 line-through tabular-nums block">
                                {formatConvertedPrice(p.old_price, p.currency || "TRY")}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={isOut}
                            onClick={(e) => {
                              e.stopPropagation();
                              const vars = resolveProductVariants(p);
                              if (vars.length > 0) setQuickShopProduct(p);
                              else addToBasket(p);
                            }}
                            style={isOut ? undefined : { backgroundColor: accentColor }}
                            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                              isOut
                                ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                                : "text-white hover:brightness-110"
                            }`}
                          >
                            {isOut ? translateStoreBadge("Tükendi", lang) : isTr ? "Sepete Ekle" : "Add to Cart"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Floating Comparison Bar (when 1+ items selected) */}
      {compareProducts.length > 0 && (
        <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3 border border-slate-700 dark:border-slate-300">
          <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
            <GitCompare className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {isTr
                ? `${compareProducts.length}/3 ürün karşılaştırmaya seçildi`
                : `${compareProducts.length}/3 items selected to compare`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 text-xs opacity-75 hover:opacity-100 cursor-pointer"
            >
              {isTr ? "Temizle" : "Clear"}
            </button>
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(true)}
              style={{ backgroundColor: accentColor }}
              className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
            >
              {isTr ? "Karşılaştır" : "Compare Now"}
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {isCompareModalOpen && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-[155] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <GitCompare className="w-4 h-4" style={{ color: accentColor }} />
                <span>{isTr ? "Teknik Özellik Karşılaştırması" : "Side-by-Side Comparison"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 text-slate-500 font-semibold w-36">
                      {isTr ? "Özellik" : "Attribute"}
                    </th>
                    {compareProducts.map((cp) => (
                      <th key={cp.id} className="py-3 px-3 min-w-[160px] align-top">
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-2">
                          <ShopResilientImage src={resolveProductImage(cp)} alt={getLocalizedProductName(cp, lang)} />
                        </div>
                        <p className="font-bold text-sm line-clamp-2">{getLocalizedProductName(cp, lang)}</p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">{isTr ? "Fiyat" : "Price"}</td>
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 font-bold text-sm tabular-nums">
                        {formatConvertedPrice(cp.price || 0, cp.currency || "TRY")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">{isTr ? "Marka" : "Brand"}</td>
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3">{cp.brand || "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">{isTr ? "Stok" : "Stock"}</td>
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 tabular-nums">
                        {resolveProductStock(cp) > 0
                          ? translateStoreBadge("Stokta", lang)
                          : translateStoreBadge("Tükendi", lang)}
                      </td>
                    ))}
                  </tr>
                  {compareAttrKeys.map((attr) => (
                    <tr key={attr.keySlug}>
                      <td className="py-3 pr-4 font-semibold text-slate-500">{attr.label}</td>
                      {compareProducts.map((cp) => {
                        const vals = extractProductAttributePairs(cp)
                          .filter((a) => a.keySlug === attr.keySlug)
                          .map((a) => translateFacetValue(a.value, lang));
                        return (
                          <td key={cp.id} className="py-3 px-3">
                            {vals.length > 0 ? vals.join(", ") : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-3 pr-4" />
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCompareModalOpen(false);
                            onViewProduct(cp, compareProducts);
                          }}
                          style={{ backgroundColor: accentColor }}
                          className="px-3.5 py-2 rounded-xl text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isTr ? "İncele" : "View"}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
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
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }))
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
          <span>{isTr ? "Filtreler" : "Filters"} {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          className="h-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          {viewMode === "grid" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          <span>{viewMode === "grid" ? (isTr ? "Liste" : "List") : (isTr ? "Kart" : "Grid")}</span>
        </button>

        <button
          type="button"
          onClick={onCheckout}
          style={{ color: accentColor }}
          className="h-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">{isTr ? "Sepet" : "Cart"} ({totalBasketCount})</span>
        </button>
      </nav>

      {/* Modals */}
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
