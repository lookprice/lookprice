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
} from "lucide-react";
import { Product } from "../../types";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  translateStoreCategory,
  getLocalizedProductName,
  getLocalizedProductCategory,
  getLocalizedStoreText,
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
  ActiveFacetBar,
} from "../showcase/ShopMobileFilterSheet";
import { ShopQuickShopDrawer } from "../showcase/ShopQuickShopDrawer";
import { StoreFooter } from "../showcase/StoreFooter";
import {
  ShopThemeLayoutProps,
  ShopResilientImage,
  InlineOptInLocaleControls,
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
    store?.branding?.store_name || store?.name || (isTr ? "Atölye" : "Atelier");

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

  const heroTitle = getLocalizedStoreText(store, "hero_title", lang) || storeName;
  const heroSubtitle =
    getLocalizedStoreText(store, "hero_subtitle", lang) ||
    (isTr
      ? "Zamansız formlar, doğal dokular ve özenli işçilik."
      : "Timeless forms, tactile materials, and intentional craftsmanship.");

  const heroProduct = useMemo(
    () => products.find((p) => resolveProductImage(p)) || products[0],
    [products]
  );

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
        <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-stone-200/70 dark:bg-zinc-900">
          <ShopResilientImage
            src={displayImg}
            alt={name}
            fallbackTitle={name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickShopProduct(p);
            }}
            className="absolute bottom-3 left-3 right-3 min-h-[42px] rounded-xl bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md text-zinc-900 dark:text-white text-xs font-semibold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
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
      {/* Gallery Top Header */}
      <header className="sticky top-0 z-40 bg-[#faf9f6]/90 dark:bg-[#0b0c10]/90 backdrop-blur-md border-b border-stone-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              setFilterState(createEmptyFilterState());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            {storeName}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {facets.categories.slice(0, 4).map((cat) => {
              const active = filterState.categories.includes(cat.value);
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() =>
                    setFilterState({
                      ...filterState,
                      categories: active ? [] : [cat.value],
                    })
                  }
                  className={`whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-white transition-colors ${
                    active ? "text-zinc-900 dark:text-white underline underline-offset-4" : ""
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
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
              className="hidden sm:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full hover:bg-stone-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <User className="w-4 h-4" />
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
                placeholder={isTr ? "Koleksiyonda ara..." : "Search collection..."}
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

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-12">
        {/* Mobile Opt-In Locale Bar */}
        <div className="sm:hidden flex justify-end">
          <InlineOptInLocaleControls store={store} compact />
        </div>

        {/* 1. Split Editorial Hero (only when no active filters) */}
        {activeFilterCount === 0 && heroProduct && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2">
              <p className="text-xs font-medium uppercase tracking-widest text-stone-500 dark:text-zinc-400">
                {storeName} · {isTr ? "Kapsül Koleksiyon" : "Capsule Collection"}
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight text-balance">
                {heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-400 max-w-lg leading-relaxed">
                {heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("capsule-catalog");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="min-h-[46px] px-6 rounded-xl text-white text-xs sm:text-sm font-semibold flex items-center gap-2 hover:brightness-110 cursor-pointer"
                >
                  <span>{isTr ? "Koleksiyonu Keşfet" : "Explore Collection"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(true)}
                  className="min-h-[46px] px-5 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-stone-100 dark:hover:bg-zinc-900"
                >
                  {isTr ? "Özelliklere Göre Filtrele" : "Filter Catalog"}
                </button>
              </div>
            </div>

            <div
              onClick={() => onViewProduct(heroProduct, products)}
              className="lg:col-span-6 aspect-[4/3] lg:h-full rounded-3xl overflow-hidden bg-stone-200 dark:bg-zinc-900 cursor-pointer"
            >
              <ShopResilientImage
                src={store?.branding?.hero_banner_url || store?.hero_image_url || resolveProductImage(heroProduct)}
                alt={heroTitle}
                loading="eager"
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-700"
              />
            </div>
          </section>
        )}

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

        {/* 3. Full Catalog Browser */}
        <section id="capsule-catalog" className="space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-3">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold">
                {isTr ? "Tüm Parçalar" : "Complete Archive"}
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums mt-0.5">
                {filteredProducts.length} {isTr ? "ürün" : "items"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs font-semibold flex items-center gap-2 cursor-pointer hover:border-zinc-400"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{isTr ? "Filtre & Sırala" : "Filter & Sort"}</span>
              {activeFilterCount > 0 && <span className="tabular-nums">({activeFilterCount})</span>}
            </button>
          </div>

          <ActiveFacetBar filterState={filterState} onChangeFilter={setFilterState} lang={lang} />

          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center space-y-3">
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
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-8">
              {filteredProducts.map((item) => renderCapsuleCard(item, false))}
            </div>
          )}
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
        onOpenOrderTracking={() =>
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }))
        }
      />

      {/* Floating Glass Capsule Thumb Dock (Mobile) */}
      <div className="md:hidden fixed bottom-3 left-4 right-4 z-40 flex justify-center pointer-events-none">
        <nav className="pointer-events-auto h-13 px-2 rounded-2xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border border-stone-200/80 dark:border-zinc-800 shadow-2xl grid grid-cols-3 gap-1 items-center w-full max-w-sm">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="h-full flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{isTr ? "Vitrin" : "Gallery"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="h-full flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{isTr ? "Filtre" : "Filter"} {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
          </button>

          <button
            type="button"
            onClick={onCheckout}
            className="h-9 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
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
