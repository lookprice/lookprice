import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  ArrowRight,
  Compass,
  Sun,
  Moon,
  X,
  User,
  Building2,
  MapPin,
  Truck,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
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
  resolveProductVariants,
  resolveColorHex,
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

export const ShopMinimalCapsuleLayout: React.FC<ShopThemeLayoutProps> = ({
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

  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [selectedSwatches, setSelectedSwatches] = useState<Record<string | number, number>>({});
  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const railRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const visualEffect = useMemo(() => resolveStoreVisualEffect(store), [store]);

  const scrollCategoryRail = (categoryKey: string, dir: "left" | "right") => {
    const el = railRefs.current[categoryKey];
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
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

  // Curate up to 6 diverse products with images across different categories for animated Hero Slideshow
  const heroProducts = useMemo(() => {
    const withImages = products.filter((p) => Boolean(resolveProductImage(p)));
    const poolList = withImages.length > 0 ? withImages : products;
    if (poolList.length <= 1) return poolList;

    const picked: Product[] = [];
    const pickedIds = new Set<string | number>();
    const seenCategories = new Set<string>();

    // Pass 1: pick 1 flagship product per distinct category for maximum variety
    for (const p of poolList) {
      const catKey = String(p.category || "").trim().toLowerCase();
      if (catKey && !seenCategories.has(catKey)) {
        seenCategories.add(catKey);
        picked.push(p);
        pickedIds.add(p.id);
        if (picked.length >= 6) break;
      }
    }

    // Pass 2: fill remaining slots up to 6
    if (picked.length < 6) {
      for (const p of poolList) {
        if (!pickedIds.has(p.id)) {
          picked.push(p);
          pickedIds.add(p.id);
          if (picked.length >= 6) break;
        }
      }
    }
    return picked;
  }, [products]);

  useEffect(() => {
    if (heroIndex >= heroProducts.length) {
      setHeroIndex(0);
    }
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

  const resolvedHeroTitle =
    heroProduct
      ? getLocalizedProductName(heroProduct, lang)
      : heroConfig.title || storeName;
  const resolvedHeroSubtitle =
    (heroProduct ? getLocalizedProductDescription(heroProduct, lang) : "") ||
    heroConfig.subtitle ||
    "";

  // Curated horizontal snap-scroll category rails (top 4 categories when browsing home)
  const categoryRails = useMemo(() => {
    if (activeFilterCount > 0) return [];
    return baseFacets.categories
      .map((cat) => ({
        category: cat,
        items: products.filter((p) => p.category === cat.value).slice(0, 14),
      }))
      .filter((r) => r.items.length > 0)
      .slice(0, 4);
  }, [baseFacets.categories, products, activeFilterCount]);

  const renderCapsuleCard = (p: Product, horizontal = false) => {
    const name = getLocalizedProductName(p, lang);
    const cat = getLocalizedProductCategory(p, lang);
    const variants = resolveProductVariants(p);
    const swatchVariants = variants.filter((v) => v.color_name || v.color_code);
    const activeIdx = selectedSwatches[p.id] ?? 0;
    const activeVariant = swatchVariants[activeIdx];
    const displayImg = activeVariant?.image_url || resolveProductImage(p);
    const displayPrice = Number(activeVariant?.price ?? p.price ?? 0);

    return (
      <article
        key={p.id}
        onClick={() => onViewProduct(p, filteredProducts)}
        className={`${
          horizontal ? "w-[72vw] sm:w-[270px] shrink-0 snap-start" : "w-full"
        } group cursor-pointer space-y-3`}
      >
        <div className="relative w-full aspect-[4/5] shrink-0 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800">
          <div className="absolute inset-0 p-3 flex items-center justify-center">
            <ShopResilientImage
              src={displayImg}
              alt={name}
              fallbackTitle={name}
              className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-500"
            />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickShopProduct(p);
            }}
            className="absolute bottom-3 left-3 right-3 min-h-[40px] rounded-xl bg-zinc-900/90 dark:bg-white/90 backdrop-blur-md text-white dark:text-zinc-950 text-xs font-semibold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            {isTr ? "Hızlı İncele & Sepete Ekle" : "Quick View & Add"}
          </button>
        </div>

        <div className="space-y-1.5 px-0.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-zinc-400">
            <span className="truncate">{[p.brand, cat].filter(Boolean).join(" · ")}</span>
            <span className="font-semibold text-zinc-900 dark:text-white tabular-nums shrink-0">
              {formatConvertedPrice(displayPrice, p.currency || "TRY")}
            </span>
          </div>

          <h3 className="text-sm font-medium text-zinc-900 dark:text-white line-clamp-1">
            {name}
          </h3>

          {/* Tactile Inline Color Swatches */}
          {swatchVariants.length > 0 && (
            <div className="flex items-center gap-1.5 pt-0.5">
              {swatchVariants.slice(0, 5).map((sv, sIdx) => (
                <button
                  key={sv.id || sIdx}
                  type="button"
                  title={sv.color_name || sv.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSwatches((prev) => ({ ...prev, [p.id]: sIdx }));
                  }}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                    activeIdx === sIdx
                      ? "ring-2 ring-offset-2 ring-zinc-900 dark:ring-white scale-110"
                      : "border-black/20"
                  }`}
                  style={{ backgroundColor: resolveColorHex(sv.color_name || "", sv.color_code) }}
                />
              ))}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] dark:bg-[#0b0c10] text-zinc-900 dark:text-zinc-100 pb-24 md:pb-0 font-sans">
      {/* Announcement Bar (Strictly respects active/inactive toggle) */}
      {announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-xs font-bold text-white truncate"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      {/* Gallery Top Header — Corporate Info, Accessible Filter, Account, Order Tracking & Store Info */}
      <header className="sticky top-0 z-40 bg-[#faf9f6]/95 dark:bg-[#0b0c10]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setFilterState(createEmptyFilterState());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left"
          >
            {logoUrl && (
              <StoreLogoImage
                src={logoUrl}
                storeName={storeName}
                accentColor={accentColor}
                className="w-8 h-8 rounded-lg object-contain border border-stone-200 dark:border-zinc-800 bg-white"
                fallbackClassName="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              />
            )}
            <span className="font-serif text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap">
              {storeName}
            </span>
          </button>

          {/* Accessible Filter, Corporate Info, Store Info, Order Tracking & Account Links */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isTr ? "Filtrele & Sırala" : "Filter & Sort"}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-white/20 dark:bg-black/20 text-[10px] tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5 text-stone-500" />
              <span>{isTr ? "Kurumsal / Hakkımızda" : "About Us"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowStoreLocatorModal(true)}
              className="flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-stone-500" />
              <span>{isTr ? "Mağaza & İletişim" : "Store & Contact"}</span>
            </button>

            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              className="flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5 text-stone-500" />
              <span>{isTr ? "Sipariş Takibi" : "Track Order"}</span>
            </button>

            {showWaSupport && (
              <button
                type="button"
                onClick={triggerStoreWhatsAppSupport}
                className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isTr ? "Canlı Destek" : "Live Support"}</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            <button
              type="button"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              aria-label={isTr ? "Ara" : "Search"}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-stone-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Theme"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-stone-200/60 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              className="hidden sm:flex min-h-[38px] px-3 items-center gap-1.5 rounded-full border border-stone-300 dark:border-zinc-700 text-xs font-semibold hover:bg-stone-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>
                {customer
                  ? customer.name?.split(" ")[0] || (isTr ? "Hesabım" : "Account")
                  : isTr
                  ? "Hesabım"
                  : "Account"}
              </span>
            </button>

            <button
              type="button"
              onClick={onCheckout}
              className="min-h-[38px] px-4 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">{totalBasketCount}</span>
            </button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="border-t border-stone-200 dark:border-zinc-800 px-4 py-3">
            <div className="max-w-2xl mx-auto flex items-center gap-2">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                type="text"
                autoFocus
                value={filterState.searchQuery}
                onChange={(e) => setFilterState({ ...filterState, searchQuery: e.target.value })}
                placeholder={isTr ? "Ürün, kategori veya marka ara..." : "Search products, categories, brands..."}
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 text-zinc-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-8 space-y-8">
        {/* Mobile Quick Corporate & Support Strip */}
        <div className="md:hidden flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Building2 className="w-3 h-3" />
              <span>{isTr ? "Kurumsal" : "About"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStoreLocatorModal(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>{isTr ? "İletişim" : "Contact"}</span>
            </button>
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Truck className="w-3 h-3" />
              <span>{isTr ? "Sipariş Takibi" : "Track Order"}</span>
            </button>
            {showWaSupport && (
              <button
                type="button"
                onClick={triggerStoreWhatsAppSupport}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <MessageCircle className="w-3 h-3" />
                <span>{isTr ? "Canlı Destek" : "Support"}</span>
              </button>
            )}
          </div>
          <InlineOptInLocaleControls store={store} compact />
        </div>

        {/* 1. Animated Multi-Banner or Split Editorial Hero Carousel */}
        {heroConfig.enabled && activeFilterCount === 0 && (
          heroConfig.banners.length > 0 ? (
            <ShopCustomBannerCarousel
              heroConfig={heroConfig}
              storeName={storeName}
              accentColor={accentColor}
              lang={lang}
              surfaceTone={theme === "dark" ? "dark" : "light"}
              visualEffect={visualEffect}
              roundedClassName="rounded-3xl"
              aspectClassName="min-h-[240px] sm:min-h-[340px] lg:min-h-[380px]"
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
                catalogBodyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          ) : heroProduct ? (
            <section
              onMouseEnter={() => setIsHeroPaused(true)}
              onMouseLeave={() => setIsHeroPaused(false)}
              className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch bg-white dark:bg-zinc-900/70 border border-stone-200/80 dark:border-zinc-800 rounded-3xl p-5 sm:p-8 overflow-hidden"
            >
            {/* Left Editorial Content Column */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-5 py-1">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-zinc-800 text-[11px] font-semibold uppercase tracking-widest text-stone-700 dark:text-zinc-300 truncate">
                      <Sparkles className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                      <span className="truncate">
                        {heroConfig.badgeText ||
                          [heroProduct.brand, getLocalizedProductCategory(heroProduct, lang)]
                            .filter(Boolean)
                            .join(" · ") ||
                          (isTr ? "Öne Çıkan Seçki" : "Featured Selection")}
                      </span>
                    </span>
                    {heroConfig.title && (
                      <span className="hidden sm:inline text-xs font-medium text-stone-400 dark:text-zinc-500 truncate">
                        {heroConfig.title}
                      </span>
                    )}
                  </div>

                  {heroProducts.length > 1 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-mono font-semibold text-stone-400 dark:text-zinc-500 mr-1 tabular-nums">
                        {String(heroIndex + 1).padStart(2, "0")} / {String(heroProducts.length).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setHeroIndex((prev) => (prev - 1 + heroProducts.length) % heroProducts.length)
                        }
                        aria-label={isTr ? "Önceki Ürün" : "Previous Product"}
                        className="w-8 h-8 rounded-full border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroIndex((prev) => (prev + 1) % heroProducts.length)}
                        aria-label={isTr ? "Sonraki Ürün" : "Next Product"}
                        className="w-8 h-8 rounded-full border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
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
                    className="space-y-3"
                  >
                    <h1
                      onClick={() => onViewProduct(heroProduct, products)}
                      className="font-serif text-2xl sm:text-4xl font-semibold leading-tight text-balance cursor-pointer hover:opacity-85 transition-opacity"
                    >
                      {resolvedHeroTitle}
                    </h1>

                    {resolvedHeroSubtitle && (
                      <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-400 max-w-lg leading-relaxed line-clamp-2">
                        {resolvedHeroSubtitle}
                      </p>
                    )}

                    <div className="flex items-baseline gap-3 pt-1">
                      <span className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight">
                        {formatConvertedPrice(Number(heroProduct.price || 0), heroProduct.currency || "TRY")}
                      </span>
                      {heroProduct.old_price && Number(heroProduct.old_price) > Number(heroProduct.price || 0) && (
                        <span className="text-sm text-stone-400 line-through tabular-nums">
                          {formatConvertedPrice(Number(heroProduct.old_price), heroProduct.currency || "TRY")}
                        </span>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewProduct(heroProduct, products)}
                    style={{ backgroundColor: accentColor }}
                    className="min-h-[44px] px-6 rounded-xl text-white text-xs sm:text-sm font-semibold flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-sm"
                  >
                    <span>{isTr ? "Ürünü İncele" : "Explore Product"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickShopProduct(heroProduct)}
                    className="min-h-[44px] px-5 rounded-xl bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-2 transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isTr ? "Hızlı Sepete Ekle" : "Quick Add"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(true)}
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center gap-2"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>{isTr ? "Filtrele" : "Filter"}</span>
                  </button>
                </div>
              </div>

              {/* Interactive Product Thumbnail Strip for Multi-Slide Hero */}
              {heroProducts.length > 1 && (
                <div className="pt-3 border-t border-stone-200/70 dark:border-zinc-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {heroProducts.map((hp, idx) => {
                    const isActive = idx === heroIndex;
                    const hpName = getLocalizedProductName(hp, lang);
                    return (
                      <button
                        key={hp.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        className={`group flex items-center gap-2 p-1.5 pr-3 rounded-xl border text-left transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? "bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-zinc-950 dark:border-white shadow-sm"
                            : "bg-stone-50 dark:bg-zinc-900/90 border-stone-200 dark:border-zinc-800 hover:border-stone-400"
                        }`}
                      >
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-white dark:bg-zinc-950 shrink-0 flex items-center justify-center p-0.5">
                          <ShopResilientImage
                            src={resolveProductImage(hp)}
                            alt={hpName}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="max-w-[115px] min-w-0">
                          <p className="text-[11px] font-semibold truncate">{hpName}</p>
                          <p
                            className={`text-[10px] font-bold tabular-nums truncate ${
                              isActive ? "text-stone-200 dark:text-zinc-600" : "text-stone-500 dark:text-zinc-400"
                            }`}
                          >
                            {formatConvertedPrice(Number(hp.price || 0), hp.currency || "TRY")}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Animated Product Showcase Stage */}
            <div
              onClick={() => onViewProduct(heroProduct, products)}
              className="lg:col-span-6 relative w-full aspect-[4/3] lg:min-h-[340px] rounded-2xl overflow-hidden bg-stone-100 dark:bg-zinc-950 border border-stone-200/70 dark:border-zinc-800 cursor-pointer group"
            >
              <div className="absolute inset-0 p-5 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroProduct.id}
                    initial={{ opacity: 0, scale: 0.94, x: 18 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.96, x: -18 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="w-full h-full flex items-center justify-center"
                  >
                    {visualEffect.preset !== "none" ? (
                      <ShopDynamicEffectMedia
                        src={resolveProductImage(heroProduct) || heroConfig.bannerUrl}
                        alt={resolvedHeroTitle}
                        preset={visualEffect.preset}
                        speedSec={visualEffect.speedSec}
                        trigger={visualEffect.trigger}
                        showInteractiveToggle={visualEffect.showToggle}
                        accentColor={accentColor}
                        surfaceTone={theme === "dark" ? "dark" : "light"}
                        className="w-full h-full rounded-xl"
                        imgClassName="w-full h-full object-contain object-center"
                        cycleKey={heroProduct.id}
                      />
                    ) : (
                      <ShopResilientImage
                        src={resolveProductImage(heroProduct) || heroConfig.bannerUrl}
                        alt={resolvedHeroTitle}
                        loading="eager"
                        className="w-full h-full object-contain object-center group-hover:scale-[1.04] transition-transform duration-700"
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Slide Progress Bar Pills on Image Bottom */}
              {heroProducts.length > 1 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border border-stone-200/70 dark:border-zinc-700 shadow-sm"
                >
                  {heroProducts.map((hp, idx) => (
                    <button
                      key={hp.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === heroIndex
                          ? "w-6 bg-zinc-900 dark:bg-white"
                          : "w-1.5 bg-stone-300 dark:bg-zinc-600 hover:bg-stone-500"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            </section>
          ) : null
        )}

        {/* Accessible Collapsible Open/Close Dropdown Filter Bar */}
        <div ref={inlineBarRef}>
          <ShopInlineFilterBar
            facets={facets}
            filterState={filterState}
            onChangeFilter={(next) => applyFilterState(next, "inline")}
            onOpenFullDrawer={() => setIsFilterOpen(true)}
            lang={lang}
            accentColor={accentColor}
            totalCount={filteredProducts.length}
          />
        </div>

        {/* 2. Curated Horizontal Snap-Scroll Category Rails with Web Left/Right Navigation */}
        {categoryRails.map((rail) => (
          <section key={rail.category.value} className="space-y-4 relative group/rail">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-3 gap-3">
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h2 className="font-serif text-xl sm:text-2xl font-semibold truncate">
                  {rail.category.label}
                </h2>
                <span className="text-xs font-medium text-stone-400 dark:text-zinc-500 tabular-nums shrink-0">
                  ({rail.category.count} {isTr ? "ürün" : "items"})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollCategoryRail(rail.category.value, "left")}
                    aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                    title={isTr ? "Sola Kaydır" : "Scroll Left"}
                    className="w-8 h-8 rounded-full border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-200 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCategoryRail(rail.category.value, "right")}
                    aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                    title={isTr ? "Sağa Kaydır" : "Scroll Right"}
                    className="w-8 h-8 rounded-full border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-200 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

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
                  className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 text-xs font-semibold text-stone-800 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  {isTr ? "Tümünü Gör" : "View All"} ({rail.category.count})
                </button>
              </div>
            </div>

            <div className="relative">
              {/* Floating Desktop Left/Right Side Arrows on Rail Hover */}
              <button
                type="button"
                onClick={() => scrollCategoryRail(rail.category.value, "left")}
                aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 dark:bg-zinc-900/95 border border-stone-200 dark:border-zinc-700 shadow-lg items-center justify-center text-stone-800 dark:text-zinc-100 opacity-0 group-hover/rail:opacity-100 transition-opacity hover:scale-105 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div
                ref={(el) => {
                  railRefs.current[rail.category.value] = el;
                }}
                className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 scroll-smooth"
              >
                {rail.items.map((item) => renderCapsuleCard(item, true))}
              </div>

              <button
                type="button"
                onClick={() => scrollCategoryRail(rail.category.value, "right")}
                aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 dark:bg-zinc-900/95 border border-stone-200 dark:border-zinc-700 shadow-lg items-center justify-center text-stone-800 dark:text-zinc-100 opacity-0 group-hover/rail:opacity-100 transition-opacity hover:scale-105 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        ))}

        {/* 3. Full Catalog Browser with Sticky Left Filter Sidebar */}
        <section id="capsule-catalog" className="space-y-4">
          <ActiveFacetBar
            filterState={filterState}
            onChangeFilter={(next) => applyFilterState(next, "auto")}
            lang={lang}
          />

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
                <div className="py-16 text-center space-y-3 bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800">
                  <p className="text-sm text-stone-500">
                    {isTr ? "Aradığınız kriterlerde ürün bulunamadı." : "No matching items."}
                  </p>
                  <button
                    type="button"
                    onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                    className="px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                  >
                    {isTr ? "Filtreleri Sıfırla" : "Reset"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                  {filteredProducts.map((item) => renderCapsuleCard(item, false))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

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

      {/* Floating Glass Capsule Thumb Dock (Mobile) — Includes Vitrin, Filtre, Kurumsal, Hesabım, Sepet */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 flex justify-center pointer-events-none">
        <nav className="pointer-events-auto h-14 px-2 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-stone-200/80 dark:border-zinc-800 shadow-2xl grid grid-cols-5 gap-1 items-center w-full max-w-md">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{isTr ? "Vitrin" : "Home"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              {isTr ? "Filtre" : "Filter"}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>{isTr ? "Kurumsal" : "About"}</span>
          </button>

          <button
            type="button"
            onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>{isTr ? "Hesabım" : "Account"}</span>
          </button>

          <button
            type="button"
            onClick={onCheckout}
            className="h-9 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center gap-1 text-xs font-bold cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">{totalBasketCount}</span>
          </button>
        </nav>
      </div>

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
