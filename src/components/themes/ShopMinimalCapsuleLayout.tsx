import React, { useState, useMemo } from "react";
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
} from "lucide-react";
import { Product } from "../../types";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
  getLocalizedProductDescription,
} from "../../utils/storefrontTranslation";
import {
  extractStoreFacets,
  filterAndSortProducts,
  createEmptyFilterState,
  countActiveFilters,
  resolveProductImage,
  resolveProductVariants,
  resolveColorHex,
  ShopFilterState,
} from "../../utils/shopFacetEngine";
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

  const facets = useMemo(() => extractStoreFacets(products, lang), [products, lang]);
  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filterState),
    [products, filterState]
  );

  const activeFilterCount = countActiveFilters(filterState);
  const totalBasketCount = useMemo(
    () => basket.reduce((acc, i) => acc + (i.quantity || 1), 0),
    [basket]
  );

  const announcement = useMemo(() => resolveStoreAnnouncementBar(store), [store]);
  const heroConfig = useMemo(() => resolveStoreHeroConfig(store, lang), [store, lang]);
  const showWaSupport = useMemo(() => hasStoreWhatsAppSupport(store), [store]);

  const heroProduct = useMemo(
    () => products.find((p) => resolveProductImage(p)) || products[0],
    [products]
  );

  const resolvedHeroTitle =
    heroConfig.title ||
    (heroProduct ? getLocalizedProductName(heroProduct, lang) : storeName);
  const resolvedHeroSubtitle =
    heroConfig.subtitle ||
    (heroProduct ? getLocalizedProductDescription(heroProduct, lang) : "");

  // Curated horizontal snap-scroll category rails (top 2 categories when browsing home)
  const categoryRails = useMemo(() => {
    if (activeFilterCount > 0) return [];
    return facets.categories.slice(0, 2).map((cat) => ({
      category: cat,
      items: products.filter((p) => p.category === cat.value).slice(0, 10),
    }));
  }, [facets.categories, products, activeFilterCount]);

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
        <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 flex items-center justify-center p-3">
          <ShopResilientImage
            src={displayImg}
            alt={name}
            fallbackTitle={name}
            className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto group-hover:scale-[1.03] transition-transform duration-500"
          />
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
              <img
                src={logoUrl}
                alt={storeName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-contain border border-stone-200 dark:border-zinc-800 bg-white"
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

        {/* 1. Split Editorial Hero (Customizable, zero repetitive storeName or hardcoded 'Kapsül' spam) */}
        {heroConfig.enabled && activeFilterCount === 0 && heroProduct && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white dark:bg-zinc-900/70 border border-stone-200/80 dark:border-zinc-800 rounded-3xl p-5 sm:p-8">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-4 py-2">
              {heroConfig.badgeText && (
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-zinc-400">
                  {heroConfig.badgeText}
                </p>
              )}
              <h1 className="font-serif text-2xl sm:text-4xl font-semibold leading-tight text-balance">
                {resolvedHeroTitle}
              </h1>
              {resolvedHeroSubtitle && (
                <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-400 max-w-lg leading-relaxed line-clamp-3">
                  {resolvedHeroSubtitle}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (heroConfig.title) {
                      const el = document.getElementById("capsule-catalog");
                      el?.scrollIntoView({ behavior: "smooth" });
                    } else {
                      onViewProduct(heroProduct, products);
                    }
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="min-h-[44px] px-6 rounded-xl text-white text-xs sm:text-sm font-semibold flex items-center gap-2 hover:brightness-110 cursor-pointer"
                >
                  <span>{heroConfig.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(true)}
                  className="min-h-[44px] px-5 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>{isTr ? "Özelliklere Göre Filtrele" : "Filter Catalog"}</span>
                </button>
              </div>
            </div>

            <div
              onClick={() => onViewProduct(heroProduct, products)}
              className="lg:col-span-6 aspect-[4/3] lg:h-full rounded-2xl overflow-hidden bg-stone-100 dark:bg-zinc-950 border border-stone-200/70 dark:border-zinc-800 cursor-pointer flex items-center justify-center p-4"
            >
              <ShopResilientImage
                src={heroConfig.bannerUrl || resolveProductImage(heroProduct)}
                alt={resolvedHeroTitle}
                loading="eager"
                className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto hover:scale-[1.02] transition-transform duration-700"
              />
            </div>
          </section>
        )}

        {/* Accessible Collapsible Open/Close Dropdown Filter Bar */}
        <ShopInlineFilterBar
          facets={facets}
          filterState={filterState}
          onChangeFilter={setFilterState}
          onOpenFullDrawer={() => setIsFilterOpen(true)}
          lang={lang}
          accentColor={accentColor}
          totalCount={filteredProducts.length}
        />

        {/* 2. Curated Horizontal Snap-Scroll Rails */}
        {categoryRails.map((rail) => (
          <section key={rail.category.value} className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-stone-200 dark:border-zinc-800 pb-3">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold">
                {rail.category.label}
              </h2>
              <button
                type="button"
                onClick={() =>
                  setFilterState({
                    ...filterState,
                    categories: [rail.category.value],
                  })
                }
                className="text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                {isTr ? "Tümünü Gör" : "View All"} ({rail.category.count})
              </button>
            </div>

            <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
              {rail.items.map((item) => renderCapsuleCard(item, true))}
            </div>
          </section>
        ))}

        {/* 3. Full Catalog Browser with Sticky Left Filter Sidebar */}
        <section id="capsule-catalog" className="space-y-4">
          <ActiveFacetBar filterState={filterState} onChangeFilter={setFilterState} lang={lang} />

          <div className="flex gap-6 items-start">
            <ShopDesktopFacetSidebar
              facets={facets}
              filterState={filterState}
              onChangeFilter={setFilterState}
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
                    onClick={() => setFilterState(createEmptyFilterState())}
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
        onChangeFilter={setFilterState}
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
