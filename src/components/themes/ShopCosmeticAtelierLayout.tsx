import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Moon,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Truck,
  User,
  X,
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
  extractScopedStoreFacets,
  reconcileScopedFilterState,
  filterAndSortProducts,
  createEmptyFilterState,
  countActiveFilters,
  resolveProductImage,
  resolveProductSecondaryImage,
  resolveProductStock,
  resolveProductVariants,
  resolveStoreVisualEffect,
  ShopFilterState,
} from "../../utils/shopFacetEngine";
import {
  ShopMobileFilterSheet,
  ActiveFacetBar,
} from "../showcase/ShopMobileFilterSheet";
import { ShopQuickShopDrawer } from "../showcase/ShopQuickShopDrawer";
import { StoreFooter } from "../showcase/StoreFooter";
import {
  buildBannerImageFilterStyle,
  ShopThemeLayoutProps,
  ShopHeroBannerSlide,
  ShopResilientImage,
  ShopHeaderBrand,
  InlineOptInLocaleControls,
  resolveShowHeaderStoreName,
  resolveStoreAnnouncementBar,
  resolveStoreHeroConfig,
  triggerStoreOrderTracking,
} from "./shopThemeTypes";
import { ShopDynamicEffectMedia } from "./ShopDynamicEffectMedia";

interface PharmacistScenario {
  id: string;
  code: string;
  seriesTag: string;
  concernTr: string;
  concernEn: string;
  firstNameMatch: string;
  completerNameMatch?: string;
  noteTr: string;
  noteEn: string;
}

const CORIA_PHARMACIST_SCENARIOS: PharmacistScenario[] = [
  {
    id: "dry_sensitive",
    code: "01",
    seriesTag: "Barrier Lamella",
    concernTr: "“Cildim kuru, gergin ve hassas”",
    concernEn: "“My skin feels dry, tight and sensitive”",
    firstNameMatch: "Ceramide Barrier Cream",
    completerNameMatch: "Mandarin Leaf Tonic",
    noteTr: "Sabah ve akşam uygulayın; parfümsüz formül bariyeri destekler.",
    noteEn: "Apply morning and evening; fragrance-free formula supports the skin barrier.",
  },
  {
    id: "post_shower_dry",
    code: "02",
    seriesTag: "Barrier Lamella",
    concernTr: "“Duştan sonra vücudum kuruyor”",
    concernEn: "“My body feels dry after showering”",
    firstNameMatch: "Ceramide Body Lotion",
    noteTr: "Duştan hemen sonra nemli cilde uygulayın.",
    noteEn: "Apply immediately after showering on damp skin.",
  },
  {
    id: "oily_pores",
    code: "03",
    seriesTag: "Clear Pora",
    concernTr: "“Cildim yağlı, gözeneklerim belirgin”",
    concernEn: "“My skin is oily and pores are visible”",
    firstNameMatch: "AHA BHA Toner",
    completerNameMatch: "Light Gel Cream",
    noteTr: "AHA BHA Tonik yalnızca akşam; gündüz hafif jel krem ve SPF.",
    noteEn: "AHA BHA Toner in the evening only; Light Gel Cream and SPF by day.",
  },
  {
    id: "tzone_shine",
    code: "04",
    seriesTag: "Clear Pora",
    concernTr: "“T bölgem yağlanıyor, siyah nokta var”",
    concernEn: "“My T-zone gets shiny with blackheads”",
    firstNameMatch: "Local Care Serum",
    completerNameMatch: "AHA BHA Toner",
    noteTr: "Serum sabah yalnızca gereken bölgeye; tonik akşam.",
    noteEn: "Serum in the morning on targeted zone; toner in the evening.",
  },
  {
    id: "weekly_detox",
    code: "05",
    seriesTag: "Clear Pora",
    concernTr: "“Haftada bir arındırıcı bakım istiyorum”",
    concernEn: "“I want a weekly purifying detox mask”",
    firstNameMatch: "Charcoal Clay Mask",
    completerNameMatch: "Soft Cleansing Gel",
    noteTr: "Haftada 1–2 kez 10 dakika uygulayıp durulayın.",
    noteEn: "Apply 1–2 times weekly for 10 minutes then rinse.",
  },
  {
    id: "body_pores",
    code: "06",
    seriesTag: "EpiPure",
    concernTr: "“Sırtım ve göğsüm yağlanıyor”",
    concernEn: "“My back and chest get oily”",
    firstNameMatch: "Clarifying Body Wash",
    noteTr: "Duşta köpüğü 1–2 dakika bekletip durulayın.",
    noteEn: "Lather in the shower, leave for 1–2 minutes and rinse.",
  },
  {
    id: "oily_dark_spots",
    code: "07",
    seriesTag: "Tone Lumen",
    concernTr: "“Yağlı cildimde leke görünümü de var”",
    concernEn: "“My oily skin also has dark spots”",
    firstNameMatch: "AHA BHA Toner",
    completerNameMatch: "Even Tone Drops",
    noteTr: "Cilt dengelenince Tone Lumen rutinine geçilir.",
    noteEn: "Transition into the Tone Lumen routine once oiliness balances.",
  },
  {
    id: "uneven_tone",
    code: "08",
    seriesTag: "Tone Lumen",
    concernTr: "“Leke görünümüm var, cildim yağlanmıyor”",
    concernEn: "“I have uneven tone without excess oil”",
    firstNameMatch: "Even Tone Drops",
    completerNameMatch: "Brightening Toner",
    noteTr: "Gündüz mutlaka yüksek korumalı güneş koruyucu ile kullanın.",
    noteEn: "Pair with daily broad-spectrum sun protection.",
  },
  {
    id: "dull_tired",
    code: "09",
    seriesTag: "Tone Lumen",
    concernTr: "“Cildim donuk ve yorgun görünüyor”",
    concernEn: "“My complexion looks dull and fatigued”",
    firstNameMatch: "Vitamin C Night Serum",
    completerNameMatch: "Mandarin Leaf Tonic",
    noteTr: "C Vitamini Serum akşamları uygulanır; Retinol ile üst üste sürülmez.",
    noteEn: "Apply Vitamin C Serum in the evening; do not layer directly over Retinol.",
  },
  {
    id: "fine_lines",
    code: "10",
    seriesTag: "Age Nucleus",
    concernTr: "“İnce çizgilerim belirginleşti”",
    concernEn: "“Fine lines are becoming noticeable”",
    firstNameMatch: "Q10 Renewal Serum",
    completerNameMatch: "Retinol Night Cream",
    noteTr: "Q10 Serum sabah, Retinol Gece Kremi ayrı akşam rutini olarak uygulanır.",
    noteEn: "Q10 Serum in the morning, Retinol Night Cream in the evening.",
  },
  {
    id: "sensitive_retinol",
    code: "11",
    seriesTag: "Age Nucleus",
    concernTr: "“Retinole yeni başlıyorum, cildim hassas”",
    concernEn: "“I am new to retinol with sensitive skin”",
    firstNameMatch: "Q10 Renewal Serum",
    completerNameMatch: "Ceramide Barrier Cream",
    noteTr: "Retinole haftada 2–3 akşamla kademeli geçiş yapın.",
    noteEn: "Ease into Retinol 2–3 evenings per week alongside Barrier Cream.",
  },
  {
    id: "eye_puffiness",
    code: "12",
    seriesTag: "Age Nucleus",
    concernTr: "“Göz altım şiş ve yorgun görünüyor”",
    concernEn: "“Under-eyes look puffy and tired”",
    firstNameMatch: "Caffeine Eye Roll-On",
    completerNameMatch: "Mandarin Duo",
    noteTr: "Sabahları soğuk roll-on başlık ile nazik dairesel uygulama.",
    noteEn: "Glide the cooling roller gently around the eye contour each morning.",
  },
];

export const ShopCosmeticAtelierLayout: React.FC<ShopThemeLayoutProps> = ({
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

  const branding = store?.branding || {};
  const layoutSettings = branding?.page_layout_settings || (store as any)?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || layoutSettings?.netflix_config;
  const netflixConfig = useMemo(() => {
    if (typeof rawNetflix === "string") {
      try {
        return JSON.parse(rawNetflix);
      } catch {
        return {};
      }
    }
    return rawNetflix && typeof rawNetflix === "object" ? rawNetflix : {};
  }, [rawNetflix]);

  const accentColor =
    netflixConfig.accent_color ||
    branding?.accent_color ||
    store?.secondary_color ||
    "#C57B2E";
  const cartButtonColor =
    netflixConfig.cart_button_color ||
    branding?.cart_button_color ||
    accentColor ||
    "#1A1410";
  const inspectButtonColor =
    netflixConfig.inspect_button_color ||
    branding?.inspect_button_color ||
    accentColor;
  const storeName = branding?.store_name || store?.name || "CORIA";
  const logoUrl = branding?.logo_url || store?.logo_url;
  const showHeaderStoreName = useMemo(() => resolveShowHeaderStoreName(store), [store]);

  const announcement = useMemo(() => resolveStoreAnnouncementBar(store), [store]);
  const heroConfig = useMemo(() => resolveStoreHeroConfig(store, lang), [store, lang]);
  const visualEffect = useMemo(() => resolveStoreVisualEffect(store), [store]);
  const bannerImgStyle = useMemo(() => buildBannerImageFilterStyle(heroConfig), [heroConfig]);
  const heroScrimRatio = Math.max(0, Math.min(0.85, (heroConfig.bannerScrimOpacity ?? 25) / 100));

  const showThemeToggle = netflixConfig.show_theme_toggle !== false && Boolean(onToggleTheme);
  const showQuickAdd = netflixConfig.show_quick_add_cart !== false;
  const showStockBadge = netflixConfig.show_stock_badge !== false;
  const showOldPrice = netflixConfig.show_old_price !== false;

  const heroImageUrl =
    heroConfig.bannerUrl ||
    branding?.hero_image_url ||
    branding?.background_image_url ||
    store?.hero_image_url ||
    store?.background_image_url ||
    "/assets/coria/coria_woman_hero.webp";

  const cosmeticSlides: ShopHeroBannerSlide[] = useMemo(() => {
    if (heroConfig.banners && heroConfig.banners.length > 0) {
      return heroConfig.banners;
    }
    return [{ id: "cosmetic_default", image_url: heroImageUrl, is_active: true }];
  }, [heroConfig.banners, heroImageUrl]);

  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);

  useEffect(() => {
    if (heroSlideIndex >= cosmeticSlides.length) {
      setHeroSlideIndex(0);
    }
  }, [cosmeticSlides.length, heroSlideIndex]);

  useEffect(() => {
    if (
      !heroConfig.enabled ||
      cosmeticSlides.length <= 1 ||
      isHeroPaused ||
      heroConfig.autoplayIntervalSec <= 0
    ) {
      return;
    }
    const ms = Math.max(2500, Math.round(heroConfig.autoplayIntervalSec * 1000));
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % cosmeticSlides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    heroConfig.enabled,
    cosmeticSlides.length,
    isHeroPaused,
    heroConfig.autoplayIntervalSec,
  ]);

  const activeHeroSlide = cosmeticSlides[heroSlideIndex] || cosmeticSlides[0];
  const activeHeroImage = activeHeroSlide?.image_url || heroImageUrl;
  const activeHeroBadge = (activeHeroSlide?.badge_text || heroConfig.badgeText || "").trim();
  const activeHeroTitle = (activeHeroSlide?.title || heroConfig.title || "").trim();
  const activeHeroSubtitle = (activeHeroSlide?.subtitle || heroConfig.subtitle || "").trim();
  const activeHeroCtaText = (
    activeHeroSlide?.cta_text ||
    (heroConfig.hasCustomCtaText ? heroConfig.ctaText : "") ||
    ""
  ).trim();
  const activeHeroCtaLink = (activeHeroSlide?.cta_link || "").trim();
  const showHeroRoutineButton = Boolean(activeHeroTitle || activeHeroSubtitle);
  const hasAnyHeroOverlay = Boolean(
    activeHeroBadge || activeHeroTitle || activeHeroSubtitle || activeHeroCtaText
  );

  const storyEyebrow = String(
    netflixConfig.editorial_story_eyebrow ||
      (isTr ? "AMANOS · MANDARİN COMPLEX BİLİMİ" : "AMANOS · MANDARIN COMPLEX SCIENCE")
  ).trim();
  const storyTitle = String(
    netflixConfig.editorial_story_title ||
      (isTr
        ? "Her Şey Hatay’daki Bir Mandalina Bahçesinde Başladı"
        : "It Began in an Orchard at the Foot of the Amanos Mountains")
  ).trim();
  const storyBody = String(
    netflixConfig.editorial_story_body ||
      (isTr
        ? "Amanos eteklerindeki ovada kış, mandalina hasadıyla geçer. Bahçelerde yıl boyu yeşil kalan mandalina yaprağının suyu ile aralık hasadının kabuk yağı her CORIA formülünde Mandarin Complex olarak bir araya gelir ve ürünün kendi bakım aktifiyle sinerji içinde çalışır."
        : "Mandarin leaf hydrosol and cold-pressed peel oil converge as Mandarin Complex across every botanical formula, pairing naturally with clinically proven actives.")
  ).trim();
  const storyImageUrl = String(
    netflixConfig.editorial_story_image_url || "/assets/coria/coria_cover_jar.webp"
  ).trim();

  const routineEyebrow = String(
    netflixConfig.editorial_routine_eyebrow ||
      (isTr ? "ECZANE ÖNERİ HARİTASI" : "PHARMACIST CONSULTATION MAP")
  ).trim();
  const routineTitle = String(
    netflixConfig.editorial_routine_title ||
      (isTr ? "Danışan Ne Diyor, Eczacı Ne Önerir?" : "Match Your Skin Concern to a Botanical Routine")
  ).trim();

  const [filterState, setFilterState] = useState<ShopFilterState>(createEmptyFilterState);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [quickShopProduct, setQuickShopProduct] = useState<Product | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(CORIA_PHARMACIST_SCENARIOS[0].id);
  const [addedRoutineFeedback, setAddedRoutineFeedback] = useState<string | null>(null);
  const [addedCardId, setAddedCardId] = useState<string | number | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | number | null>(null);

  const collectionRef = useRef<HTMLElement | null>(null);
  const scienceRef = useRef<HTMLElement | null>(null);
  const routineRef = useRef<HTMLElement | null>(null);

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

  const totalBasketCount = useMemo(
    () => basket.reduce((acc, item) => acc + (item.quantity || 1), 0),
    [basket]
  );

  // Merge configured operator_categories metadata with live faceted product counts
  const seriesCollections = useMemo(() => {
    const opCats: any[] = Array.isArray(branding?.operator_categories)
      ? branding.operator_categories
      : [];
    return baseFacets.categories.map((catFacet) => {
      const matchedOp = opCats.find(
        (c) => String(c?.name || "").trim().toLowerCase() === catFacet.value.trim().toLowerCase()
      );
      return {
        value: catFacet.value,
        label: catFacet.label,
        count: catFacet.count,
        description: matchedOp?.description || "",
        image_url: matchedOp?.image_url || "",
      };
    });
  }, [branding?.operator_categories, baseFacets.categories]);

  const activeSeriesMeta = useMemo(() => {
    if (filterState.categories.length !== 1) return null;
    return seriesCollections.find((s) => s.value === filterState.categories[0]) || null;
  }, [filterState.categories, seriesCollections]);

  const handleSelectSeries = (catValue: string | null, scrollIntoView = false) => {
    setFilterState((prev) =>
      reconcileScopedFilterState(products, {
        ...prev,
        categories: catValue ? [catValue] : [],
        subCategories: [],
      })
    );
    if (scrollIntoView && collectionRef.current) {
      collectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCardBuy = (p: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const vars = resolveProductVariants(p);
    if (vars.length > 0) {
      setQuickShopProduct(p);
    } else {
      addToBasket(p);
      setAddedCardId(p.id);
      window.setTimeout(() => setAddedCardId(null), 1100);
    }
  };

  // Match interactive pharmacist scenario to real catalog items
  const activeScenario = useMemo(
    () =>
      CORIA_PHARMACIST_SCENARIOS.find((s) => s.id === selectedScenarioId) ||
      CORIA_PHARMACIST_SCENARIOS[0],
    [selectedScenarioId]
  );

  const matchedRoutineProducts = useMemo(() => {
    const findByName = (needle?: string) => {
      if (!needle) return null;
      const low = needle.toLowerCase();
      return (
        products.find((p) => String(p.name || "").toLowerCase().includes(low)) || null
      );
    };
    const first = findByName(activeScenario.firstNameMatch);
    const second = findByName(activeScenario.completerNameMatch);
    return { first, second };
  }, [activeScenario, products]);

  const handleAddRecommendedRoutine = () => {
    const list = [matchedRoutineProducts.first, matchedRoutineProducts.second].filter(
      Boolean
    ) as Product[];
    if (list.length === 0) return;
    list.forEach((p) => addToBasket(p));
    setAddedRoutineFeedback(
      isTr
        ? `${list.length} ürün bakım rutini olarak sepete eklendi`
        : `${list.length} routine product(s) added to bag`
    );
    window.setTimeout(() => setAddedRoutineFeedback(null), 2400);
  };

  // Reset routine feedback when scenario changes
  useEffect(() => {
    setAddedRoutineFeedback(null);
  }, [selectedScenarioId]);

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className={`min-h-screen ${
        theme === "dark" ? "dark " : ""
      }bg-[#FAF6F0] dark:bg-[#120D0A] text-[#1A1410] dark:text-[#F6F1E9] font-sans pb-20 md:pb-0 transition-colors duration-200`}
    >
      {/* 1. Slim Top Announcement Strip (<= 36px) */}
      {announcement.enabled && (
        <div
          className="text-center px-4 py-1.5 text-[11px] sm:text-xs font-medium text-white tracking-wide"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      {/* 2. Three-Zone Editorial Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF6F0]/92 dark:bg-[#120D0A]/92 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Clean Brand Logo (auto-falls back to storeName only if no logo or explicitly toggled) */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 text-left"
          >
            <ShopHeaderBrand
              src={logoUrl}
              storeName={storeName}
              accentColor={accentColor}
              showStoreNameWithLogo={showHeaderStoreName}
              logoClassName="h-9 sm:h-10 w-auto max-w-[175px] object-contain"
              fallbackClassName="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              nameClassName="text-lg sm:text-xl font-semibold tracking-wider text-[#1A1410] dark:text-[#F6F1E9] whitespace-nowrap"
              nameStyle={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            />
          </button>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-stone-600 dark:text-stone-300">
            <button
              type="button"
              onClick={() => scrollToSection(collectionRef)}
              className="hover:text-[#1A1410] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTr ? "Koleksiyonlar" : "Collections"}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(scienceRef)}
              className="hover:text-[#1A1410] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTr ? "İçerik Bilimi" : "Formulation"}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(routineRef)}
              className="hover:text-[#1A1410] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTr ? "Eczacı Rehberi" : "Skin Guide"}
            </button>
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="hover:text-[#1A1410] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTr ? "Hakkımızda" : "About"}
            </button>
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              className="hover:text-[#1A1410] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTr ? "Sipariş Takibi" : "Track Order"}
            </button>
          </nav>

          {/* Zone 3: Utilities & Primary Bag Action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            <button
              type="button"
              onClick={() => setIsSearchOpen((v) => !v)}
              aria-label={isTr ? "Ürün Ara" : "Search"}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {showThemeToggle && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isTr ? "Görünüm Modu" : "Toggle Theme"}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              aria-label={isTr ? "Hesabım" : "Account"}
              className="hidden sm:flex w-9 h-9 rounded-lg items-center justify-center text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCheckout}
              style={{ backgroundColor: cartButtonColor }}
              className="h-9 px-3.5 rounded-lg text-white text-xs font-semibold flex items-center gap-1.5 hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isTr ? "Sepetim" : "Bag"}</span>
              <span className="tabular-nums font-bold">({totalBasketCount})</span>
            </button>
          </div>
        </div>

        {/* Collapsible Search Drawer */}
        {isSearchOpen && (
          <div className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#19130F] px-4 py-2.5">
            <div className="max-w-3xl mx-auto flex items-center gap-2.5">
              <Search className="w-4 h-4 text-stone-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={filterState.searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterState((prev) => ({ ...prev, searchQuery: val }));
                }}
                placeholder={
                  isTr
                    ? "Ürün adı, seri, aktif madde (Retinol, C Vitamini, Seramid...) ara..."
                    : "Search product, series or active ingredient..."
                }
                className="flex-1 bg-transparent text-sm text-[#1A1410] dark:text-[#F6F1E9] outline-none"
              />
              {filterState.searchQuery && (
                <button
                  type="button"
                  onClick={() => setFilterState((prev) => ({ ...prev, searchQuery: "" }))}
                  className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  {isTr ? "Temizle" : "Clear"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label={isTr ? "Kapat" : "Close"}
                className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 3. Dramatic Full-Bleed Woman Portrait Hero with Multi-Banner Support & Dynamic Visual Effect */}
      {heroConfig.enabled && (
        <section
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          className="relative w-full bg-[#120D0A] text-[#FBF7F1] overflow-hidden"
        >
          <div className="relative w-full min-h-[520px] sm:min-h-[580px] lg:min-h-[640px]">
            {/* Background Luminous Portrait / Banner Layer */}
            <div className="absolute inset-0">
              <ShopDynamicEffectMedia
                src={activeHeroImage}
                alt={activeHeroTitle || storeName}
                preset={visualEffect.preset}
                speedSec={visualEffect.speedSec}
                trigger={visualEffect.trigger}
                showInteractiveToggle={visualEffect.showToggle}
                accentColor={accentColor}
                surfaceTone="dark"
                className="w-full h-full"
                imgClassName="w-full h-full object-cover object-[70%_20%] sm:object-right-top"
                imgStyle={bannerImgStyle}
                cycleKey={activeHeroSlide?.id || heroSlideIndex}
                loading="eager"
              />
            </div>

            {/* Dynamic Scrim controlled by operator bannerScrimOpacity */}
            {hasAnyHeroOverlay ? (
              heroScrimRatio > 0 ? (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(90deg, rgba(18,13,10,${Math.min(0.86, heroScrimRatio * 1.45).toFixed(2)}) 0%, rgba(18,13,10,${(heroScrimRatio * 0.72).toFixed(2)}) 38%, rgba(18,13,10,${(heroScrimRatio * 0.12).toFixed(2)}) 62%, rgba(18,13,10,0) 85%)`,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                    style={{
                      background: `linear-gradient(to top, rgba(18,13,10,${Math.min(0.7, heroScrimRatio * 1.05).toFixed(2)}) 0%, rgba(18,13,10,0) 100%)`,
                    }}
                  />
                </>
              ) : null
            ) : cosmeticSlides.length > 1 && heroScrimRatio > 0 ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                style={{
                  background: `linear-gradient(to top, rgba(18,13,10,${Math.min(0.32, heroScrimRatio * 0.9).toFixed(2)}) 0%, rgba(18,13,10,0) 100%)`,
                }}
              />
            ) : null}

            {hasAnyHeroOverlay && (
              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 items-end lg:items-center min-h-[520px] sm:min-h-[580px] lg:min-h-[640px]">
                <div className="lg:col-span-7 space-y-5 max-w-2xl">
                  {activeHeroBadge && (
                    <p
                      className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em]"
                      style={{
                        color: "#F0B97A",
                        textShadow: "0 1px 8px rgba(0,0,0,0.65)",
                      }}
                    >
                      {activeHeroBadge}
                    </p>
                  )}

                  {activeHeroTitle && (
                    <h1
                      className="text-3xl sm:text-5xl lg:text-[56px] font-normal leading-[1.08] tracking-tight text-white"
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        textWrap: "balance",
                        textShadow: "0 2px 16px rgba(0,0,0,0.62)",
                      }}
                    >
                      {activeHeroTitle}
                    </h1>
                  )}

                  {activeHeroSubtitle && (
                    <p
                      className="text-sm sm:text-base text-stone-100/95 leading-relaxed max-w-xl"
                      style={{ textShadow: "0 1px 12px rgba(0,0,0,0.65)" }}
                    >
                      {activeHeroSubtitle}
                    </p>
                  )}

                  {(activeHeroCtaText || showHeroRoutineButton) && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {activeHeroCtaText && (
                        <button
                          type="button"
                          onClick={() => {
                            if (activeHeroCtaLink.startsWith("http://") || activeHeroCtaLink.startsWith("https://") || activeHeroCtaLink.startsWith("/")) {
                              window.location.assign(activeHeroCtaLink);
                            } else if (activeHeroCtaLink.startsWith("#")) {
                              const target = document.getElementById(activeHeroCtaLink.slice(1));
                              if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
                              else scrollToSection(collectionRef);
                            } else {
                              scrollToSection(collectionRef);
                            }
                          }}
                          style={{ backgroundColor: accentColor }}
                          className="min-h-[44px] px-6 py-2.5 rounded-lg text-white text-xs sm:text-sm font-semibold flex items-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer shadow-lg whitespace-nowrap"
                        >
                          <span>{activeHeroCtaText}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}

                      {showHeroRoutineButton && (
                        <button
                          type="button"
                          onClick={() => scrollToSection(routineRef)}
                          className="min-h-[44px] px-5 py-2.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-4 h-4 text-[#E6A964]" />
                          <span>{isTr ? "Eczacı Rutinini Bul" : "Find Your Routine"}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Multi-Banner Prev/Next Arrows & Slide Dots */}
            {cosmeticSlides.length > 1 && heroConfig.showArrows && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setHeroSlideIndex((prev) => (prev - 1 + cosmeticSlides.length) % cosmeticSlides.length)
                  }
                  aria-label={isTr ? "Önceki Banner" : "Previous Banner"}
                  className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/45 hover:bg-black/75 text-white border border-white/20 backdrop-blur-sm items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHeroSlideIndex((prev) => (prev + 1) % cosmeticSlides.length)
                  }
                  aria-label={isTr ? "Sonraki Banner" : "Next Banner"}
                  className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/45 hover:bg-black/75 text-white border border-white/20 backdrop-blur-sm items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {cosmeticSlides.length > 1 && heroConfig.showDots && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15">
                {cosmeticSlides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setHeroSlideIndex(idx)}
                    aria-label={`${isTr ? "Banner" : "Slide"} ${idx + 1}`}
                    style={idx === heroSlideIndex ? { backgroundColor: accentColor } : undefined}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === heroSlideIndex ? "w-6" : "w-2 bg-white/40 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Sleek Bottom Horizontal 5-Series Quick-Jump Bar */}
          {seriesCollections.length > 0 && (
            <div className="relative z-10 border-t border-white/10 bg-[#120D0A]/70 backdrop-blur-md">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                <span className="text-[11px] font-medium uppercase tracking-widest text-stone-400 shrink-0 mr-1">
                  {isTr ? "Seriler:" : "Series:"}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectSeries(null, true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    filterState.categories.length === 0
                      ? "bg-white text-[#120D0A]"
                      : "text-stone-200 hover:bg-white/10"
                  }`}
                >
                  {isTr ? `Tümü (${products.length})` : `All (${products.length})`}
                </button>
                {seriesCollections.map((s) => {
                  const isActive = filterState.categories.includes(s.value);
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => handleSelectSeries(s.value, true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "text-white shadow-sm"
                          : "text-stone-200 hover:bg-white/10"
                      }`}
                      style={isActive ? { backgroundColor: accentColor } : undefined}
                    >
                      <span>{s.label}</span>
                      <span className="text-[10px] opacity-75 tabular-nums">({s.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. Curated Collection Grid (5 Series Tabs + Dynamic Action Highlights) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16 sm:space-y-20">
        <section ref={collectionRef} id="collections" className="space-y-6 scroll-mt-20">
          {/* Header & Controls */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
            <div className="space-y-1.5 max-w-2xl">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: accentColor }}
              >
                {isTr ? "DERMOKOZMETİK KOLEKSİYON" : "BOTANICAL COLLECTION"}
              </p>
              <h2
                className="text-2xl sm:text-4xl font-normal tracking-tight text-[#1A1410] dark:text-[#F6F1E9]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {activeSeriesMeta
                  ? activeSeriesMeta.label
                  : isTr
                  ? "Beş Seri · On Altı Formül"
                  : "Five Botanical Series"}
              </h2>
              {activeSeriesMeta?.description ? (
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {activeSeriesMeta.description}
                </p>
              ) : (
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  {isTr
                    ? "Her ürün kendi bakım aktifini Mandarin Complex ile buluşturur. Detaylı içerik ve eczacı notları için karta tıklayın."
                    : "Each formulation pairs proven actives with Mandarin Complex."}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsFilterOpen(true)}
                className="min-h-[40px] px-3.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1410] text-xs font-semibold flex items-center gap-1.5 hover:border-stone-500 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isTr ? "Detaylı Filtre" : "Filters"}</span>
                {activeFilterCount > 0 && (
                  <span className="tabular-nums font-bold">({activeFilterCount})</span>
                )}
              </button>

              <select
                value={filterState.sortBy}
                onChange={(e) =>
                  setFilterState((prev) => ({
                    ...prev,
                    sortBy: e.target.value as ShopFilterState["sortBy"],
                  }))
                }
                aria-label={isTr ? "Sırala" : "Sort by"}
                className="min-h-[40px] px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1410] text-xs font-medium outline-none cursor-pointer"
              >
                <option value="default">{isTr ? "Koleksiyon Sırası" : "Featured Order"}</option>
                <option value="bestseller">{isTr ? "Öne Çıkanlar" : "Bestsellers"}</option>
                <option value="priceAsc">{isTr ? "Fiyat: Düşükten Yükseğe" : "Price: Low to High"}</option>
                <option value="priceDesc">{isTr ? "Fiyat: Yüksekten Düşüğe" : "Price: High to Low"}</option>
              </select>
            </div>
          </div>

          {/* Series Filter Bar */}
          {seriesCollections.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => handleSelectSeries(null, false)}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  filterState.categories.length === 0
                    ? "bg-[#1A1410] text-white border-[#1A1410] dark:bg-[#F6F1E9] dark:text-[#120D0A] dark:border-[#F6F1E9]"
                    : "bg-white dark:bg-[#1B1511] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-stone-400"
                }`}
              >
                {isTr ? `Tümü (${products.length})` : `All (${products.length})`}
              </button>
              {seriesCollections.map((series) => {
                const isSelected = filterState.categories.includes(series.value);
                return (
                  <button
                    key={series.value}
                    type="button"
                    onClick={() => handleSelectSeries(isSelected ? null : series.value, false)}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border flex items-center gap-2 ${
                      isSelected
                        ? "text-white border-transparent shadow-xs"
                        : "bg-white dark:bg-[#1B1511] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-stone-400"
                    }`}
                    style={isSelected ? { backgroundColor: accentColor } : undefined}
                  >
                    {series.image_url && (
                      <img
                        src={series.image_url}
                        alt=""
                        className="w-4 h-4 rounded-sm object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span>{series.label}</span>
                    <span className="text-[11px] opacity-75 tabular-nums">({series.count})</span>
                  </button>
                );
              })}
            </div>
          )}

          <ActiveFacetBar
            filterState={filterState}
            onChangeFilter={(next) => setFilterState(reconcileScopedFilterState(products, next))}
            lang={lang}
          />

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-white dark:bg-[#1B1511] border border-stone-200 dark:border-stone-800 space-y-3">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {isTr ? "Seçilen filtrelere uygun ürün bulunamadı." : "No products matched your criteria."}
              </p>
              <button
                type="button"
                onClick={() => setFilterState(createEmptyFilterState())}
                className="px-5 py-2 rounded-lg bg-[#1A1410] text-white dark:bg-white dark:text-[#120D0A] text-xs font-semibold cursor-pointer"
              >
                {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const sd: any = (product as any).sector_data || {};
                const pName = getLocalizedProductName(product, lang);
                const pCat = getLocalizedProductCategory(product, lang);
                const primaryImg = resolveProductImage(product);
                const secondaryImg = resolveProductSecondaryImage(product);
                const stock = resolveProductStock(product);
                const isOut =
                  stock <= 0 &&
                  (product as any).is_sellable !== true &&
                  (product as any).allow_backorder !== true;
                const vol = (product as any).volume_ml ? `${(product as any).volume_ml} ml` : "";
                const actives: string[] = Array.isArray(sd.active_ingredients)
                  ? sd.active_ingredients
                  : [];
                const trSubtitle = sd.tr_subtitle || getLocalizedProductDescription(product, lang);
                const oldPrice =
                  Number((product as any).old_price || sd.old_price || 0) || undefined;
                const showImg =
                  hoveredCardId === product.id && secondaryImg ? secondaryImg : primaryImg;
                const isJustAdded = addedCardId === product.id;

                return (
                  <article
                    key={product.id}
                    onMouseEnter={() => setHoveredCardId(product.id)}
                    onMouseLeave={() => setHoveredCardId(null)}
                    onClick={() => onViewProduct(product, filteredProducts)}
                    className="group bg-white dark:bg-[#1B1511] border border-stone-200/90 dark:border-stone-800 rounded-xl overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div>
                      {/* 4:5 Studio Packshot Surface */}
                      <div className="relative w-full aspect-[4/3] bg-[#F3ECE2] dark:bg-[#16100C] overflow-hidden">
                        <ShopResilientImage
                          src={showImg}
                          alt={pName}
                          fallbackTitle={pName}
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />

                        {/* Max 1 quiet understated text tag */}
                        {showStockBadge && isOut ? (
                          <span className="absolute top-3 left-3 px-2 py-0.5 bg-[#120D0A]/80 text-white text-[10px] font-medium uppercase tracking-wider rounded">
                            {isTr ? "Tükendi" : "Sold Out"}
                          </span>
                        ) : product.is_bestseller ? (
                          <span
                            className="absolute top-3 left-3 px-2 py-0.5 text-white text-[10px] font-medium uppercase tracking-wider rounded"
                            style={{ backgroundColor: accentColor }}
                          >
                            {isTr ? "Öne Çıkan" : "Featured"}
                          </span>
                        ) : null}
                      </div>

                      {/* Card Body */}
                      <div className="p-5 space-y-2.5">
                        {/* Unboxed Metadata Line (Zero Pill Discipline) */}
                        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          <span className="truncate font-medium">
                            {[pCat, vol].filter(Boolean).join(" · ")}
                          </span>
                          {sd.scent_profile && (
                            <span className="shrink-0 truncate max-w-[130px] text-stone-400 dark:text-stone-500">
                              {sd.scent_profile}
                            </span>
                          )}
                        </div>

                        <div>
                          <h3
                            className="text-xl font-semibold text-[#1A1410] dark:text-[#F6F1E9] leading-snug"
                            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                          >
                            {pName}
                          </h3>
                          {sd.latin_name && sd.latin_name !== pName && (
                            <p className="text-xs italic text-stone-500 dark:text-stone-400">
                              {sd.latin_name}
                            </p>
                          )}
                        </div>

                        {trSubtitle && (
                          <p className="text-xs sm:text-[13px] text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                            {trSubtitle}
                          </p>
                        )}

                        {actives.length > 0 && (
                          <p className="text-xs text-stone-500 dark:text-stone-400 pt-1 border-t border-stone-100 dark:border-stone-800/80 line-clamp-1">
                            <span className="font-semibold text-[#1A1410] dark:text-stone-200">
                              {isTr ? "Aktifler:" : "Actives:"}{" "}
                            </span>
                            {actives.join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Price & Action Footer */}
                    <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base sm:text-lg font-bold tabular-nums text-[#1A1410] dark:text-white">
                          {formatConvertedPrice(Number(product.price || 0), product.currency || "TRY")}
                        </span>
                        {showOldPrice && oldPrice && oldPrice > Number(product.price || 0) && (
                          <span className="text-xs text-stone-400 line-through tabular-nums">
                            {formatConvertedPrice(oldPrice, product.currency || "TRY")}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewProduct(product, filteredProducts);
                          }}
                          style={{ color: inspectButtonColor }}
                          className="min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer transition-colors"
                        >
                          {isTr ? "İncele" : "View"}
                        </button>

                        {showQuickAdd && (
                          <button
                            type="button"
                            disabled={isOut}
                            onClick={(e) => handleCardBuy(product, e)}
                            style={
                              !isOut
                                ? { backgroundColor: isJustAdded ? "#2D5A3D" : cartButtonColor }
                                : undefined
                            }
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                              isOut
                                ? "bg-stone-200 dark:bg-stone-800 text-stone-500 cursor-not-allowed"
                                : "text-white hover:brightness-110 active:scale-[0.98]"
                            }`}
                          >
                            {isJustAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{isTr ? "Eklendi" : "Added"}</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>{isTr ? "Sepete Ekle" : "Add"}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Editorial Formulation Story & Mandarin Complex Section */}
        <section
          ref={scienceRef}
          id="formulation-science"
          className="scroll-mt-20 rounded-2xl bg-white dark:bg-[#1B1511] border border-stone-200/90 dark:border-stone-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[460px] bg-[#140F0D]">
            <ShopDynamicEffectMedia
              src={storyImageUrl}
              alt={storyTitle}
              preset={visualEffect.preset}
              speedSec={visualEffect.speedSec}
              trigger="hover"
              showInteractiveToggle={visualEffect.showToggle}
              accentColor={accentColor}
              surfaceTone="dark"
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-center"
              imgStyle={bannerImgStyle}
            />
          </div>

          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: accentColor }}
              >
                {storyEyebrow}
              </p>
              <h2
                className="text-2xl sm:text-4xl font-normal leading-tight text-[#1A1410] dark:text-[#F6F1E9]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", textWrap: "balance" }}
              >
                {storyTitle}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {storyBody}
              </p>
            </div>

            {/* Mandarin Complex 3 Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-stone-200 dark:border-stone-800">
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1410] dark:text-white">
                  {isTr ? "Temizleyiciler" : "Cleansers"}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {isTr
                    ? "Mandalina yaprağı suyu · kabuk yağı"
                    : "Mandarin leaf water · peel oil"}
                </p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1410] dark:text-white">
                  {isTr ? "Krem, Serum & Tonik" : "Creams & Serums"}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {isTr
                    ? "Mandalina yaprağı suyu · kabuk yağı"
                    : "Mandarin leaf water · peel oil"}
                </p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1410] dark:text-white">
                  {isTr ? "Parfümsüz Seri" : "Fragrance-Free"}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {isTr ? "Saf mandalina yaprağı suyu" : "Pure mandarin leaf hydrosol"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Interactive Eczacı Öneri Haritası ("Danışan Ne Diyor, Eczacı Ne Önerir?") */}
        <section ref={routineRef} id="pharmacist-guide" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: accentColor }}
              >
                {routineEyebrow}
              </p>
              <h2
                className="text-2xl sm:text-4xl font-normal tracking-tight text-[#1A1410] dark:text-[#F6F1E9]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {routineTitle}
              </h2>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm">
              {isTr
                ? "Cilt ihtiyacınızı seçin; sistem ilk adımı ve tamamlayıcı ürünü canlı stoktan eşleştirsin."
                : "Select your skin concern to reveal the recommended two-step botanical regimen."}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Concern Selector List */}
            <div className="lg:col-span-5 bg-white dark:bg-[#1B1511] border border-stone-200 dark:border-stone-800 rounded-xl p-2 divide-y divide-stone-100 dark:divide-stone-800/80 max-h-[440px] overflow-y-auto">
              {CORIA_PHARMACIST_SCENARIOS.map((sc) => {
                const isSelected = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-lg transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-[#FAF6F0] dark:bg-[#261D17] text-[#1A1410] dark:text-white"
                        : "hover:bg-stone-50 dark:hover:bg-stone-900/40 text-stone-700 dark:text-stone-300"
                    }`}
                  >
                    <span
                      className="text-xs font-mono font-bold tabular-nums pt-0.5 shrink-0"
                      style={{ color: isSelected ? accentColor : undefined }}
                    >
                      {sc.code}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-medium leading-snug">
                        {isTr ? sc.concernTr : sc.concernEn}
                      </p>
                      <span className="text-[11px] text-stone-400 dark:text-stone-500">
                        {sc.seriesTag}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Matched Prescription Panel */}
            <div className="lg:col-span-7 bg-white dark:bg-[#1B1511] border border-stone-200 dark:border-stone-800 rounded-xl p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    {activeScenario.code} · {activeScenario.seriesTag}
                  </span>
                  <h3
                    className="text-xl sm:text-2xl font-semibold text-[#1A1410] dark:text-white mt-0.5"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {isTr ? activeScenario.concernTr : activeScenario.concernEn}
                  </h3>
                </div>
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  {isTr ? activeScenario.noteTr : activeScenario.noteEn}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    stepLabel: isTr ? "İlk Öneri" : "First Step",
                    item: matchedRoutineProducts.first,
                  },
                  {
                    stepLabel: isTr ? "Rutini Tamamlayan" : "Completer Step",
                    item: matchedRoutineProducts.second,
                  },
                ].map(({ stepLabel, item }, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FAF6F0] dark:bg-[#140F0C] border border-stone-200/80 dark:border-stone-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {stepLabel}
                    </span>

                    {item ? (
                      <div
                        onClick={() => onViewProduct(item, products)}
                        className="flex items-center gap-3 cursor-pointer group"
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-white dark:bg-stone-900 shrink-0">
                          <ShopResilientImage
                            src={resolveProductImage(item)}
                            alt={getLocalizedProductName(item, lang)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                            {getLocalizedProductCategory(item, lang)}
                          </p>
                          <p className="text-sm font-semibold text-[#1A1410] dark:text-white group-hover:underline truncate">
                            {getLocalizedProductName(item, lang)}
                          </p>
                          <p className="text-xs font-bold tabular-nums mt-0.5" style={{ color: accentColor }}>
                            {formatConvertedPrice(Number(item.price || 0), item.currency || "TRY")}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-400 py-3">
                        {isTr ? "Bu adımda tek ürün yeterlidir." : "Single-step regimen recommended."}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md">
                  {isTr
                    ? "Not: Retinol gece kremi ile AHA BHA tonik ve C vitamini serumu aynı akşam üst üste kullanılmaz; gündüz güneş koruyucu önerilir."
                    : "Note: Alternate Retinol Night Cream with AHA BHA Toner and Vitamin C on separate evenings."}
                </p>

                {matchedRoutineProducts.first && (
                  <button
                    type="button"
                    onClick={handleAddRecommendedRoutine}
                    style={{ backgroundColor: addedRoutineFeedback ? "#2D5A3D" : cartButtonColor }}
                    className="min-h-[42px] px-5 py-2.5 rounded-lg text-white text-xs font-semibold flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shrink-0"
                  >
                    {addedRoutineFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{addedRoutineFeedback}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          {matchedRoutineProducts.second
                            ? isTr
                              ? "2 Adımı Sepete Ekle"
                              : "Add Both to Bag"
                            : isTr
                            ? "Ürünü Sepete Ekle"
                            : "Add to Bag"}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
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

      {/* Mobile Compact Sticky Bottom Capsule Dock (<10% viewport height) */}
      <nav className="md:hidden fixed bottom-2.5 inset-x-3 z-40 h-12 rounded-xl bg-[#1A1410]/95 dark:bg-[#F6F1E9]/95 text-white dark:text-[#120D0A] backdrop-blur-md shadow-xl border border-white/10 dark:border-black/10 grid grid-cols-4 items-center px-2">
        <button
          type="button"
          onClick={() => scrollToSection(collectionRef)}
          className="h-full flex flex-col items-center justify-center text-[10px] font-medium gap-0.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isTr ? "Seriler" : "Series"}</span>
        </button>
        <button
          type="button"
          onClick={() => scrollToSection(routineRef)}
          className="h-full flex flex-col items-center justify-center text-[10px] font-medium gap-0.5 cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>{isTr ? "Rehber" : "Guide"}</span>
        </button>
        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className="h-full flex flex-col items-center justify-center text-[10px] font-medium gap-0.5 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isTr ? "Filtrele" : "Filter"}</span>
        </button>
        <button
          type="button"
          onClick={onCheckout}
          className="h-full flex flex-col items-center justify-center text-[10px] font-semibold gap-0.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span className="tabular-nums">
            {isTr ? "Sepet" : "Bag"} ({totalBasketCount})
          </span>
        </button>
      </nav>

      {/* Modals & Drawers */}
      <ShopMobileFilterSheet
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        facets={facets}
        filterState={filterState}
        onChangeFilter={(next) => setFilterState(reconcileScopedFilterState(products, next))}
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
