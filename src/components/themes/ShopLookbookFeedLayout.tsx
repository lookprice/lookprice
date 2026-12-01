import React, { useState, useMemo } from "react";
import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Grid,
  Compass,
  X,
  Sun,
  Moon,
  ArrowUpRight,
  User,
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
  resolveProductSecondaryImage,
  resolveProductStock,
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
    store?.branding?.store_name || store?.name || (isTr ? "Butik" : "Boutique");

  const [viewMode, setViewMode] = useState<"feed" | "grid">("feed");
  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);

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

  // Switch automatically to grid if user enters a search query
  const effectiveView = filterState.searchQuery.trim() ? "grid" : viewMode;

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 pb-20 md:pb-0 font-sans">
      {/* Minimalist Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-stone-50/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              setFilterState(createEmptyFilterState());
              setViewMode("feed");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="font-serif text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            {storeName}
          </button>

          {/* Desktop Center Mode & Categories */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-widest">
            <button
              type="button"
              onClick={() => setViewMode("feed")}
              className={`whitespace-nowrap cursor-pointer pb-0.5 border-b-2 transition-colors ${
                effectiveView === "feed"
                  ? "border-zinc-900 dark:border-white text-zinc-900 dark:text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {isTr ? "Lookbook Akışı" : "Editorial Feed"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`whitespace-nowrap cursor-pointer pb-0.5 border-b-2 transition-colors ${
                effectiveView === "grid"
                  ? "border-zinc-900 dark:border-white text-zinc-900 dark:text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {isTr ? "Koleksiyon Izgarası" : "Collection Grid"}
            </button>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="whitespace-nowrap cursor-pointer text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1.5"
            >
              <span>{isTr ? "Filtrele" : "Filter"}</span>
              {activeFilterCount > 0 && <span className="tabular-nums">({activeFilterCount})</span>}
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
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

      {/* Horizontal Editorial Category Filter Strip */}
      <div className="max-w-7xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterState({ ...filterState, categories: [] })}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterState.categories.length === 0
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                : "bg-zinc-200/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {isTr ? "Tümü" : "All Looks"}
          </button>
          {facets.categories.map((cat) => {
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
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                    : "bg-zinc-200/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="sm:hidden shrink-0">
          <InlineOptInLocaleControls store={store} compact />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <ActiveFacetBar
          filterState={filterState}
          onChangeFilter={setFilterState}
          lang={lang}
        />
      </div>

      {/* =================================================================== */}
      {/* VIEW 1: VERTICAL LOOKBOOK EDITORIAL FEED (ZARA / TIKTOK SHOP STYLE) */}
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
                onClick={() => setFilterState(createEmptyFilterState())}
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
                  className="snap-start relative h-[74dvh] sm:h-[78vh] rounded-3xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg group"
                >
                  <div
                    onClick={() => onViewProduct(p, filteredProducts)}
                    className="w-full h-full cursor-pointer"
                  >
                    <ShopResilientImage
                      src={resolveProductImage(p)}
                      alt={name}
                      fallbackTitle={name}
                      loading={idx < 2 ? "eager" : "lazy"}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />
                  </div>

                  {/* Measured Bottom Gradient Contrast Scrim */}
                  <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  {/* Top Look Index */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white pointer-events-none">
                    <span className="text-xs font-medium tracking-widest uppercase opacity-90">
                      {String(idx + 1).padStart(2, "0")} · {[p.brand, cat].filter(Boolean).join(" / ")}
                    </span>
                    <span className="text-xs font-semibold tabular-nums opacity-90">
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
                      <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-xl">
                        {desc}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => setQuickShopProduct(p)}
                        className="min-h-[46px] px-6 rounded-full bg-white text-zinc-950 font-bold text-xs sm:text-sm flex items-center gap-2 hover:bg-zinc-100 active:scale-[0.98] transition-all cursor-pointer"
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
                        className="min-h-[46px] px-5 rounded-full bg-white/15 backdrop-blur-md text-white border border-white/25 font-semibold text-xs sm:text-sm flex items-center gap-1.5 hover:bg-white/25 cursor-pointer"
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
        /* VIEW 2: EDITORIAL 3:4 PORTRAIT COLLECTION GRID                    */
        /* ================================================================= */
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span className="tabular-nums">
              <strong className="text-zinc-900 dark:text-white">{filteredProducts.length}</strong>{" "}
              {isTr ? "parça" : "pieces"}
            </span>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isTr ? "Detaylı Filtreler" : "All Filters"}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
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
                  <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                    <ShopResilientImage
                      src={showAlt ? secondaryImg : primaryImg}
                      alt={name}
                      fallbackTitle={name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuickShopProduct(p);
                      }}
                      className="absolute bottom-3 right-3 min-h-[40px] px-3.5 rounded-full bg-white/95 dark:bg-zinc-950/90 text-zinc-950 dark:text-white text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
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
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }))
        }
      />

      {/* Mobile App Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-stone-50/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-4 items-center pb-[env(safe-area-inset-bottom)]">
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
