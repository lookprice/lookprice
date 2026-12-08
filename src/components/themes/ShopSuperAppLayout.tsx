import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  SlidersHorizontal,
  LayoutGrid,
  Home,
  X,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Building2,
  MapPin,
  Truck,
  MessageCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../../types";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  translateStoreBadge,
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

  const [appTab, setAppTab] = useState<"home" | "categories" | "favorites">("home");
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
    if (heroFeaturedProducts.length <= 1 || isHeroPaused || activeFilterCount > 0 || appTab !== "home") return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroFeaturedProducts.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [heroFeaturedProducts.length, isHeroPaused, activeFilterCount, appTab]);

  const primaryHeroProduct = heroFeaturedProducts[heroIndex] || heroFeaturedProducts[0] || products[0];
  const resolvedHeroTitle =
    primaryHeroProduct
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
      {/* Slim Promo Strip (Strictly respects announcement bar active/inactive toggle) */}
      {announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-[11px] font-bold text-white truncate"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      {/* Sticky Compact Mobile-App Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              setAppTab("home");
              setFilterState(createEmptyFilterState());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left"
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
            <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap max-w-[130px] sm:max-w-none truncate">
              {storeName}
            </span>
          </button>

          {/* Search Input (Always reachable!) */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterState.searchQuery}
              onChange={(e) => {
                setFilterState({ ...filterState, searchQuery: e.target.value });
                if (appTab !== "home") setAppTab("home");
              }}
              placeholder={
                isTr ? "Ürün, marka, özellik veya kod ara..." : "Search products, brands, specs..."
              }
              className="w-full h-9 sm:h-10 pl-9 pr-8 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm outline-none focus:border-slate-900 dark:focus:border-white transition-colors"
            />
            {filterState.searchQuery && (
              <button
                type="button"
                onClick={() => setFilterState({ ...filterState, searchQuery: "" })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              aria-label={isTr ? "Sipariş Takibi" : "Track Order"}
              title={isTr ? "Sipariş Takibi" : "Track Order"}
              className="lg:hidden min-h-[38px] px-2.5 flex items-center justify-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">{isTr ? "Takip" : "Track"}</span>
            </button>

            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Theme"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-400 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            {/* Desktop Wishlist */}
            <button
              type="button"
              onClick={() => setAppTab(appTab === "favorites" ? "home" : "favorites")}
              className="hidden md:flex min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${wishlistIds.length > 0 ? "fill-rose-500 text-rose-500" : ""}`}
              />
              <span className="tabular-nums">{wishlistIds.length}</span>
            </button>

            {/* Desktop Profile */}
            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              className="hidden md:flex min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <User className="w-4 h-4" />
              <span className="whitespace-nowrap">
                {customer ? customer.name?.split(" ")[0] || (isTr ? "Hesabım" : "Account") : isTr ? "Giriş" : "Sign In"}
              </span>
            </button>

            {/* Desktop Cart */}
            <button
              type="button"
              onClick={onCheckout}
              style={{ backgroundColor: accentColor }}
              className="hidden md:flex min-h-[38px] px-3.5 rounded-xl text-white items-center gap-2 text-xs font-bold shadow-sm hover:brightness-110 cursor-pointer transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isTr ? "Sepetim" : "Cart"}</span>
              {totalBasketCount > 0 && (
                <span className="px-1.5 py-0.5 bg-white/20 rounded-md tabular-nums">
                  {totalBasketCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Locale Bar (only visible if opt-in active!) */}
      <div className="sm:hidden max-w-7xl mx-auto px-3 pt-2 flex justify-end">
        <InlineOptInLocaleControls store={store} compact />
      </div>

      {/* =================================================================== */}
      {/* APP TAB 2: DEDICATED CATEGORIES & ATTRIBUTE DIRECTORY               */}
      {/* =================================================================== */}
      {appTab === "categories" && (
        <main className="max-w-7xl mx-auto px-4 py-5 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight">
              {isTr ? "Tüm Kategoriler & Markalar" : "Browse Categories & Brands"}
            </h1>
            <button
              type="button"
              onClick={() => setAppTab("home")}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {isTr ? "Vitrine Dön" : "Back to Home"}
            </button>
          </div>

          {/* Categories Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {baseFacets.categories.map((cat) => {
              const sampleProd = products.find((p) => p.category === cat.value && resolveProductImage(p));
              const sampleImg = sampleProd ? resolveProductImage(sampleProd) : "";
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => openFilteredFromCategory(cat.value)}
                  className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3 text-left hover:border-slate-400 transition-colors cursor-pointer min-h-[68px]"
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <ShopResilientImage src={sampleImg} alt={cat.label} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-bold block truncate">{cat.label}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cat.count} {isTr ? "ürün" : "items"}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Colors Directory */}
          {baseFacets.colors.length > 0 && (
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isTr ? "Renklere Göre Keşfet" : "Shop by Color"}
              </h2>
              <div className="flex flex-wrap gap-2">
                {baseFacets.colors.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => {
                      setFilterState({ ...createEmptyFilterState(), colors: [c.value] });
                      setAppTab("home");
                    }}
                    className="min-h-[44px] px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 text-xs font-semibold cursor-pointer"
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: c.hex || "#64748b" }}
                    />
                    <span>{c.label}</span>
                    <span className="text-slate-400 tabular-nums">({c.count})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Brands Directory */}
          {baseFacets.brands.length > 0 && (
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isTr ? "Markalar" : "Brands"}
              </h2>
              <div className="flex flex-wrap gap-2">
                {baseFacets.brands.map((b) => (
                  <button
                    key={b.value}
                    type="button"
                    onClick={() => {
                      setFilterState({ ...createEmptyFilterState(), brands: [b.value] });
                      setAppTab("home");
                    }}
                    className="min-h-[44px] px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold cursor-pointer hover:border-slate-400"
                  >
                    {b.label} <span className="text-slate-400 font-normal tabular-nums">({b.count})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>
      )}

      {/* =================================================================== */}
      {/* APP TAB 3: SAVED / FAVORITES VIEW                                   */}
      {/* =================================================================== */}
      {appTab === "favorites" && (
        <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight">
              {isTr ? "Favorilerim" : "Saved Items"} ({wishlistProducts.length})
            </h1>
            <button
              type="button"
              onClick={() => setAppTab("home")}
              className="text-xs font-semibold hover:underline cursor-pointer"
              style={{ color: accentColor }}
            >
              {isTr ? "Alışverişe Devam Et" : "Continue Shopping"}
            </button>
          </div>

          {wishlistProducts.length === 0 ? (
            <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <Heart className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                {isTr ? "Henüz favori ürün eklemediniz." : "No saved items yet."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {wishlistProducts.map((p) => {
                const name = getLocalizedProductName(p, lang);
                return (
                  <div
                    key={p.id}
                    onClick={() => onViewProduct(p, wishlistProducts)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[4/5] bg-slate-100 dark:bg-slate-950 overflow-hidden">
                      <ShopResilientImage
                        src={resolveProductImage(p)}
                        alt={name}
                        fallbackTitle={name}
                      />
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(p.id, e)}
                        className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center shadow-sm cursor-pointer"
                      >
                        <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                      </button>
                    </div>
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-slate-500 truncate">{p.brand || getLocalizedProductCategory(p, lang)}</p>
                        <h3 className="text-xs sm:text-sm font-semibold line-clamp-2 mt-0.5">{name}</h3>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-bold tabular-nums">
                          {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCardBuy(p, e)}
                          style={{ backgroundColor: accentColor }}
                          className="min-h-[36px] px-3 rounded-xl text-white text-xs font-bold cursor-pointer"
                        >
                          {isTr ? "Ekle" : "Add"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* =================================================================== */}
      {/* APP TAB 1: HOME & MARKETPLACE CATALOG                               */}
      {/* =================================================================== */}
      {appTab === "home" && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-5">
          {/* Category Story Reels Strip with Web Left/Right Scroll Arrows */}
          {facets.categories.length > 0 && (
            <section className="relative group/stories">
              <button
                type="button"
                onClick={() => scrollCategoryRail("__stories__", "left")}
                aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                ref={storyStripRef}
                className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1 scroll-smooth"
              >
                <button
                  type="button"
                  onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 border-2 flex items-center justify-center bg-white dark:bg-slate-900 ${
                      activeFilterCount === 0
                        ? "border-slate-900 dark:border-white"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <LayoutGrid className="w-5 h-5" style={activeFilterCount === 0 ? { color: accentColor } : undefined} />
                  </div>
                  <span className="text-[11px] font-semibold max-w-[68px] truncate">
                    {isTr ? "Tümü" : "All"}
                  </span>
                </button>

                {facets.categories.slice(0, 14).map((cat) => {
                  const isSelected = filterState.categories.includes(cat.value);
                  const sample = products.find((p) => p.category === cat.value && resolveProductImage(p));
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() =>
                        applyFilterState(
                          {
                            ...filterState,
                            categories: isSelected
                              ? filterState.categories.filter((x) => x !== cat.value)
                              : [cat.value],
                            subCategories: [],
                          },
                          "rail"
                        )
                      }
                      className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <div
                        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 border-2 overflow-hidden bg-white dark:bg-slate-900 transition-transform active:scale-95 ${
                          isSelected ? "" : "border-slate-200 dark:border-slate-800"
                        }`}
                        style={isSelected ? { borderColor: accentColor } : undefined}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden">
                          <ShopResilientImage
                            src={sample ? resolveProductImage(sample) : ""}
                            alt={cat.label}
                          />
                        </div>
                      </div>
                      <span
                        className={`text-[11px] max-w-[72px] truncate ${
                          isSelected ? "font-bold" : "font-medium text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollCategoryRail("__stories__", "right")}
                aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </section>
          )}

          {/* Animated Multi-Product Campaign Banner Carousel */}
          {heroConfig.enabled && activeFilterCount === 0 && heroFeaturedProducts.length > 0 && primaryHeroProduct && (
            <section
              onMouseEnter={() => setIsHeroPaused(true)}
              onMouseLeave={() => setIsHeroPaused(false)}
              className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center overflow-hidden"
            >
              <div className="md:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {heroConfig.badgeText ||
                      [primaryHeroProduct.brand, getLocalizedProductCategory(primaryHeroProduct, lang)]
                        .filter(Boolean)
                        .join(" · ") ||
                      (isTr ? "Öne Çıkan Ürünler" : "Featured Products")}
                  </p>
                  {heroFeaturedProducts.length > 1 && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setHeroIndex(
                            (prev) => (prev - 1 + heroFeaturedProducts.length) % heroFeaturedProducts.length
                          )
                        }
                        aria-label={isTr ? "Önceki" : "Previous"}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroIndex((prev) => (prev + 1) % heroFeaturedProducts.length)}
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
                    key={primaryHeroProduct.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="space-y-2"
                  >
                    <h1
                      onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                      className="text-xl sm:text-3xl font-bold tracking-tight text-balance cursor-pointer hover:opacity-85"
                    >
                      {resolvedHeroTitle}
                    </h1>
                    {resolvedHeroSubtitle && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed line-clamp-2">
                        {resolvedHeroSubtitle}
                      </p>
                    )}
                    <p className="text-lg sm:text-xl font-bold tabular-nums" style={{ color: accentColor }}>
                      {formatConvertedPrice(primaryHeroProduct.price || 0, primaryHeroProduct.currency || "TRY")}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                    style={{ backgroundColor: accentColor }}
                    className="min-h-[42px] px-5 rounded-xl text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer hover:brightness-110 transition-all"
                  >
                    <span>{isTr ? "Ürünü İncele" : "View Product"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFilterSheetOpen(true)}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{heroConfig.ctaText}</span>
                  </button>
                  {facets.onSaleCount > 0 && (
                    <button
                      type="button"
                      onClick={() => applyFilterState({ ...filterState, onSaleOnly: true }, "rail")}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      {isTr ? `Fırsatlar (${facets.onSaleCount})` : `Deals (${facets.onSaleCount})`}
                    </button>
                  )}
                </div>
              </div>

              <div className="md:col-span-6 space-y-2.5">
                <div
                  onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                  className="aspect-[16/10] rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 relative cursor-pointer flex items-center justify-center p-4"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={primaryHeroProduct.id}
                      initial={{ opacity: 0, scale: 0.94, x: 16 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.96, x: -16 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <ShopResilientImage
                        src={resolveProductImage(primaryHeroProduct)}
                        alt={resolvedHeroTitle}
                        className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {heroFeaturedProducts.length > 1 && (
                  <div className="grid grid-cols-6 gap-1.5">
                    {heroFeaturedProducts.map((hp, idx) => (
                      <button
                        key={hp.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        className={`aspect-square rounded-xl overflow-hidden bg-white dark:bg-slate-950 border-2 p-1 flex items-center justify-center cursor-pointer transition-all ${
                          idx === heroIndex
                            ? "border-slate-900 dark:border-white scale-[1.03] shadow-sm"
                            : "border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <ShopResilientImage
                          src={resolveProductImage(hp)}
                          alt={getLocalizedProductName(hp, lang)}
                          className="max-w-full max-h-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Horizontal Category Product Rails with Web Left/Right Navigation */}
          {categoryRails.map((rail) => (
            <section key={rail.category.value} className="space-y-3 relative group/rail">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                    {rail.category.label}
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    ({rail.category.count})
                  </span>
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
                    {isTr ? "Tümü" : "View All"}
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
                      className="w-[180px] sm:w-[210px] shrink-0 snap-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 transition-colors"
                    >
                      <div className="aspect-square bg-white dark:bg-slate-950 p-2.5 flex items-center justify-center">
                        <ShopResilientImage
                          src={resolveProductImage(item)}
                          alt={itemName}
                          fallbackTitle={itemName}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="p-2.5 space-y-1.5 border-t border-slate-100 dark:border-slate-800">
                        <h3 className="text-xs font-semibold line-clamp-1">{itemName}</h3>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold tabular-nums">
                            {formatConvertedPrice(item.price || 0, item.currency || "TRY")}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCardBuy(item, e)}
                            style={{ backgroundColor: accentColor }}
                            className="w-6 h-6 rounded-lg text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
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

            <div className="flex-1 min-w-0 space-y-4">
              {filteredProducts.length === 0 ? (
                <div className="py-16 px-4 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {isTr ? "Seçtiğiniz filtrelere uygun ürün bulunamadı." : "No products match your filters."}
                  </p>
                  <button
                    type="button"
                    onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
                    style={{ backgroundColor: accentColor }}
                    className="min-h-[42px] px-5 rounded-xl text-white text-xs font-bold cursor-pointer"
                  >
                    {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                    {filteredProducts.slice(0, visibleCount).map((p) => {
                      const name = getLocalizedProductName(p, lang);
                      const catName = getLocalizedProductCategory(p, lang);
                      const stockCount = resolveProductStock(p);
                      const isOut =
                        stockCount <= 0 &&
                        (p as any).is_sellable !== true &&
                        (p as any).allow_backorder !== true;
                      const isWish = wishlistIds.includes(p.id);
                      const hasDisc = p.old_price && p.old_price > p.price;
                      const discPct = hasDisc
                        ? Math.round(((p.old_price! - p.price) / p.old_price!) * 100)
                        : 0;
                      const vars = resolveProductVariants(p);

                      return (
                        <article
                          key={p.id}
                          onClick={() => onViewProduct(p, filteredProducts)}
                          className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
                        >
                          <div className="relative aspect-[4/5] bg-white dark:bg-slate-950 overflow-hidden flex items-center justify-center p-2.5">
                            <ShopResilientImage
                              src={resolveProductImage(p)}
                              alt={name}
                              fallbackTitle={name}
                              className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto group-hover:scale-105 transition-transform duration-300"
                            />

                            {/* Single clean status tag */}
                            {isOut ? (
                              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-slate-900/85 text-white text-[10px] font-bold rounded-md">
                                {translateStoreBadge("Tükendi", lang)}
                              </span>
                            ) : discPct > 0 ? (
                              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded-md tabular-nums">
                                -{discPct}%
                              </span>
                            ) : p.is_bestseller ? (
                              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-bold rounded-md">
                                {translateStoreBadge("Çok Satan", lang)}
                              </span>
                            ) : null}

                            {/* Wishlist Heart */}
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(p.id, e)}
                              aria-label={isTr ? "Favorilere ekle" : "Save item"}
                              className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center shadow-xs cursor-pointer"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  isWish ? "fill-rose-500 text-rose-500" : "text-slate-600 dark:text-slate-300"
                                }`}
                              />
                            </button>
                          </div>

                          <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                            <div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {[p.brand, catName].filter(Boolean).join(" · ")}
                              </p>
                              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 mt-0.5 leading-snug">
                                {name}
                              </h3>
                              {vars.length > 0 && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                                  {vars.length} {isTr ? "seçenek" : "options"}
                                </p>
                              )}
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-sm sm:text-base font-bold tabular-nums block truncate">
                                  {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                                </span>
                                {hasDisc && (
                                  <span className="text-[11px] text-slate-400 line-through tabular-nums block">
                                    {formatConvertedPrice(p.old_price!, p.currency || "TRY")}
                                  </span>
                                )}
                              </div>

                              {!isOut && (
                                <button
                                  type="button"
                                  onClick={(e) => handleCardBuy(p, e)}
                                  style={{ backgroundColor: accentColor }}
                                  aria-label={isTr ? "Sepete Ekle" : "Add to Cart"}
                                  className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl text-white flex items-center justify-center gap-1 text-xs font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
                                >
                                  <Plus className="w-4 h-4" />
                                  <span className="hidden sm:inline">{isTr ? "Ekle" : "Add"}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {filteredProducts.length > visibleCount && (
                    <div className="pt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((v) => v + 24)}
                        className="min-h-[44px] px-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isTr
                          ? `Daha Fazla Göster (${filteredProducts.length - visibleCount})`
                          : `Load More (${filteredProducts.length - visibleCount})`}
                      </button>
                    </div>
                  )}
                </>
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
        onOpenOrderTracking={() =>
          window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }))
        }
      />

      {/* Thumb-Zone Fixed Mobile App Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() => setAppTab("home")}
          className="h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          style={appTab === "home" ? { color: accentColor } : undefined}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{isTr ? "Vitrin" : "Home"}</span>
        </button>

        <button
          type="button"
          onClick={() => setAppTab("categories")}
          className="h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          style={appTab === "categories" ? { color: accentColor } : undefined}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{isTr ? "Kategoriler" : "Categories"}</span>
        </button>

        <button
          type="button"
          onClick={onCheckout}
          className="h-full flex flex-col items-center justify-center gap-0.5 relative cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalBasketCount > 0 && (
              <span
                className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                style={{ backgroundColor: accentColor }}
              >
                {totalBasketCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold">{isTr ? "Sepet" : "Cart"}</span>
        </button>

        <button
          type="button"
          onClick={() => setAppTab("favorites")}
          className="h-full flex flex-col items-center justify-center gap-0.5 relative cursor-pointer"
          style={appTab === "favorites" ? { color: accentColor } : undefined}
        >
          <Heart className={`w-5 h-5 ${wishlistIds.length > 0 && appTab === "favorites" ? "fill-current" : ""}`} />
          <span className="text-[10px] font-semibold">{isTr ? "Favoriler" : "Saved"}</span>
        </button>

        <button
          type="button"
          onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
          className="h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer"
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{isTr ? "Hesabım" : "Account"}</span>
        </button>
      </nav>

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
