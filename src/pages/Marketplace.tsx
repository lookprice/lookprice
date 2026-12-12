import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Car,
  ChevronDown,
  Filter,
  Grid3X3,
  Home,
  ListFilter,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { MarketplaceListingGrid } from "../components/marketplace/MarketplaceListingGrid";
import { FilterDrawer } from "../components/FilterDrawer";
import { ListingDetailModal } from "../components/marketplace/ListingDetailModal";
import { formatFuelType, formatTitleDeedType, formatTransmission } from "../utils/formatUtils";
import { useMarketplaceLogic } from "../hooks/useMarketplaceLogic";
import { api } from "../services/api";
import { EMLAK_TIPI_SUB_TIPLERI, REAL_ESTATE_REGIONS } from "../data/realEstateConfig";
import {
  computeMarketplaceStats,
  filterAndSortMarketplaceListings,
  formatCategory,
  formatLocation,
  getSquareMeters,
  getVehicleBrands,
  getVehicleCategories,
  getVehicleListings,
  getVehicleModels,
  getVehicleYears,
  SortByOption,
} from "./marketplace/marketplaceHelpers";
import { MarketplaceRealEstateFilters } from "./marketplace/MarketplaceRealEstateFilters";
import { MarketplaceVehicleFilters } from "./marketplace/MarketplaceVehicleFilters";
import { MarketplaceListTable } from "./marketplace/MarketplaceListTable";
import { MarketplaceBottomSections } from "./marketplace/MarketplaceBottomSections";

export const Marketplace = () => {
  const {
    isFilterDrawerOpen, setIsFilterDrawerOpen,
    listings, setListings,
    portalNews, setPortalNews,
    loading, setLoading,
    searchQuery, setSearchQuery,
    mainTab, setMainTab,
    reFihristTab, setReFihristTab,
    vehFihristTab, setVehFihristTab,
    rePropertyType, setRePropertyType,
    reSubPropertyType, setReSubPropertyType,
    reSubPropertyTypes, setReSubPropertyTypes,
    reSubRegions, setReSubRegions,
    reRooms, setReRooms,
    activeTags, setActiveTags,
    viewMode, setViewMode,
    activeSubSector,
    activeVehicleCategory, setActiveVehicleCategory,
    activeVehicleBrand, setActiveVehicleBrand,
    activeVehicleModel, setActiveVehicleModel,
    activeVehicleFuel, setActiveVehicleFuel,
    activeVehicleTransmission, setActiveVehicleTransmission,
    activeVehicleYear, setActiveVehicleYear,
    activeVehicleBodyType, setActiveVehicleBodyType,
    activeVehicleTradeIn, setActiveVehicleTradeIn,
    minPrice, setMinPrice,
    maxPrice, setMaxPrice,
    minYear,
    maxYear,
    reRegion, setReRegion,
    reType, setReType,
    isDarkMode, setIsDarkMode,
  } = useMarketplaceLogic();

  const navigate = useNavigate();
  const [reFurnished, setReFurnished] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<string>("all");
  const [reKocanType, setReKocanType] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortByOption>("newest");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState<boolean>(false);
  const [isVehicleMobileFiltersOpen, setIsVehicleMobileFiltersOpen] = useState<boolean>(false);

  // Derived Vehicle Options from AutoLP stores portfolio
  const vehicleListings = React.useMemo(() => getVehicleListings(listings), [listings]);
  const vehicleCategories = React.useMemo(() => getVehicleCategories(vehicleListings), [vehicleListings]);
  const vehicleBrands = React.useMemo(
    () => getVehicleBrands(vehicleListings, activeVehicleCategory),
    [vehicleListings, activeVehicleCategory]
  );
  const vehicleModels = React.useMemo(
    () => getVehicleModels(vehicleListings, activeVehicleCategory, activeVehicleBrand),
    [vehicleListings, activeVehicleCategory, activeVehicleBrand]
  );
  const vehicleYears = React.useMemo(() => getVehicleYears(vehicleListings), [vehicleListings]);

  // Pagination state: limit initially to 12
  const [visibleCount, setVisibleCount] = useState<number>(12);

  // Reset pagination on filter change
  useEffect(() => {
    setVisibleCount(12);
  }, [
    mainTab, reFihristTab, vehFihristTab, searchQuery, viewMode, activeSubSector,
    activeVehicleCategory, activeVehicleBrand, activeVehicleModel, activeVehicleFuel,
    activeVehicleTransmission, activeVehicleYear, activeVehicleBodyType, activeVehicleTradeIn,
    minPrice, maxPrice, minYear, maxYear, reRegion, reSubRegions, reType, reRooms,
    reFurnished, priceRange, reKocanType, sortBy, rePropertyType, activeTags,
  ]);

  // Modal / Detail / Video Story States
  const [selectedListing, setSelectedListing] = useState<any | null>(null);
  const [activeDetailImageIndex, setActiveDetailImageIndex] = useState(0);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [selectedStory, setSelectedStory] = useState<any | null>(null);
  const [showFeaturedStores, setShowFeaturedStores] = useState<boolean>(false);

  // Close story modal on Escape key
  useEffect(() => {
    if (!selectedStory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedStory(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedStory]);

  // Portal Settings from Backend
  const [portalSettings, setPortalSettings] = useState<any>({
    portal_title: "Doğrulanmış Emlak ve Otomotiv Portföy Pazaryeri",
    portal_description: "Doğrulanmış kurumsal emlak ofisleri ve oto galerilerin güncel ilanlarını tek çatı altında fihrist düzeninde keşfedin.",
    primary_color: "#2563eb",
    footer_text: "© 2026 Enrakipsiz.com — Tüm hakları saklıdır.",
  });
  const [featuredStores, setFeaturedStores] = useState<any[]>([]);

  // Toggle Theme
  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem("enrakipsiz_theme", next ? "dark" : "light");
      return next;
    });
  };

  // Sync Theme class on document.documentElement
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  // Custom Logo and Favicon resolution
  const customLogo = portalSettings?.portal_logo_url || localStorage.getItem("enrakipsiz_portal_logo") || "/enrakipsiz-logo.svg";
  const customFavicon = portalSettings?.favicon_url || localStorage.getItem("enrakipsiz_portal_favicon") || "/enrakipsiz-favicon.svg";

  useEffect(() => {
    if (customFavicon) {
      const link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (link) {
        link.href = customFavicon;
      }
    }
  }, [customFavicon]);

  useEffect(() => {
    document.title = portalSettings?.seo_title || "EnRakipsiz | Seçkin Emlak ve Otomotiv Portföy Pazaryeri";
    setLoading(true);
    Promise.all([
      api.getMarketplaceListings().catch(() => []),
      api.getPublicEnrakipsizRadarNews().catch(() => []),
      api.getPublicEnrakipsizPortal().catch(() => null),
    ])
      .then(([listingsRes, newsRes, portalRes]) => {
        setListings(listingsRes || []);
        setPortalNews(newsRes || []);
        if (portalRes && !portalRes.error) {
          if (portalRes.settings) {
            setPortalSettings(portalRes.settings);
          }
          if (portalRes.featured_stores) {
            setFeaturedStores(portalRes.featured_stores);
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Deep-link & SEO Query Parameter synchronization for Google Search & AI Direct Links (/p/re_ID, /p/v_ID, ?region=, ?brand=, ?tab=, ?q=)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const regionParam = params.get("region");
    const brandParam = params.get("brand");
    const tabParam = params.get("tab");
    const qParam = params.get("q");

    if (regionParam) {
      setMainTab("real_estate");
      setReRegion(regionParam);
    }
    if (brandParam) {
      setMainTab("vehicle");
      setActiveVehicleBrand(brandParam);
    }
    if (tabParam === "arac" || tabParam === "vehicle") {
      setMainTab("vehicle");
    } else if (tabParam === "emlak" || tabParam === "real_estate") {
      setMainTab("real_estate");
    }
    if (qParam) {
      setSearchQuery(qParam);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !Array.isArray(listings) || listings.length === 0) return;
    const pathMatch = window.location.pathname.match(/^\/p\/([^\/\?]+)/);
    const listingParam = new URLSearchParams(window.location.search).get("listing") || new URLSearchParams(window.location.search).get("product");
    const targetId = pathMatch ? decodeURIComponent(pathMatch[1]).trim().toLowerCase() : (listingParam ? listingParam.trim().toLowerCase() : "");
    if (!targetId) return;

    const found = listings.find((item: any) => {
      const itemId = String(item.id || "").trim().toLowerCase();
      const dbId = String(item.db_id || "").trim().toLowerCase();
      return (
        itemId === targetId ||
        `re_${itemId}` === targetId ||
        `v_${itemId}` === targetId ||
        (dbId && (`re_${dbId}` === targetId || `v_${dbId}` === targetId || dbId === targetId))
      );
    });
    if (found && (!selectedListing || String(selectedListing.id) !== String(found.id))) {
      if (found.listing_type === "vehicle") setMainTab("vehicle");
      else if (found.listing_type === "real_estate") setMainTab("real_estate");
      setSelectedListing(found);
    }
  }, [listings]);

  const handleCloseModal = () => {
    if (selectedListing) {
      setSelectedListing(null);
      if (window.location.pathname.startsWith("/p/")) {
        navigate("/", { replace: true });
      } else if (window.history.state && window.history.state.marketplaceModal) {
        window.history.back();
      }
    }
  };

  useEffect(() => {
    if (!selectedListing) {
      document.title = portalSettings?.seo_title || "EnRakipsiz | Seçkin Emlak ve Otomotiv Portföy Pazaryeri";
      return;
    }

    setActiveDetailImageIndex(0);
    const priceStr = selectedListing.price ? `${Number(selectedListing.price).toLocaleString("tr-TR")} ${selectedListing.currency || ""}` : "";
    document.title = `${selectedListing.title}${priceStr ? ` - ${priceStr}` : ""} | EnRakipsiz`;

    const listingPathId = String(selectedListing.id || "").startsWith("v_") || String(selectedListing.id || "").startsWith("re_")
      ? selectedListing.id
      : `${selectedListing.listing_type === "vehicle" ? "v_" : "re_"}${selectedListing.id}`;

    const modalState = { marketplaceModal: true, listingId: selectedListing.id };
    if (!window.location.pathname.startsWith("/p/")) {
      window.history.pushState(modalState, "", `/p/${listingPathId}`);
    }

    const handlePopState = () => {
      setSelectedListing(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCloseModal();
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedListing?.id]);

  // Filter & Sort Logic
  const filteredListings = filterAndSortMarketplaceListings(listings, {
    mainTab,
    searchQuery,
    reFihristTab,
    vehFihristTab,
    rePropertyType,
    reSubPropertyType,
    reSubPropertyTypes,
    activeTags,
    minPrice,
    maxPrice,
    reRegion,
    reSubRegions,
    reType,
    reRooms,
    priceRange,
    reFurnished,
    reKocanType,
    activeVehicleCategory,
    activeVehicleBrand,
    activeVehicleModel,
    activeVehicleTransmission,
    activeVehicleFuel,
    activeVehicleYear,
    activeVehicleBodyType,
    activeVehicleTradeIn,
    sortBy,
  });

  const stats = React.useMemo(() => computeMarketplaceStats(listings), [listings]);

  const bgCanvas = isDarkMode ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900";
  const cardBg = isDarkMode ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200 shadow-md";
  const headerBg = isDarkMode ? "bg-slate-900/95 border-slate-800" : "bg-white/95 border-slate-200 shadow-sm";

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden font-sans transition-colors duration-300 ${bgCanvas}`}>

      {/* Dynamic SEO Headings (sr-only for search engines) */}
      <h1 className="sr-only">
        Doğrulanmış Emlak ve Otomotiv Portföy Pazaryeri — Enrakipsiz
      </h1>

      {/* Top Navbar Header */}
      <nav className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${headerBg}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

          {/* Official Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group transition-transform hover:scale-[1.01]">
            <div className="h-10 md:h-12 flex items-center px-3 py-1 rounded-xl bg-white border border-slate-200/90 shadow-md shadow-slate-900/10">
              <img
                src={customLogo}
                alt="Enrakipsiz Logo"
                className="h-8 md:h-10 w-auto object-contain max-w-full"
                onError={(e: any) => {
                  e.target.onerror = null;
                  e.target.src = "/enrakipsiz-logo.svg";
                }}
              />
            </div>
          </Link>

          {/* Quick Search Bar */}
          <div className="flex-1 max-w-md hidden md:block relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İlan başlığı, şehir, marka veya mağaza ara..."
              className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl outline-none transition-all ${
                isDarkMode
                  ? "bg-slate-950 border border-slate-800 text-white focus:border-blue-500"
                  : "bg-slate-100 border border-slate-300 text-slate-900 focus:border-blue-600"
              }`}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                isDarkMode
                  ? "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700"
                  : "bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300"
              }`}
              title={isDarkMode ? "Gündüz Moduna Geç" : "Koyu Moda Geç"}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden lg:inline">{isDarkMode ? "Aydınlık Mod" : "Koyu Mod"}</span>
            </button>

            {/* Merchant Access */}
            <a
              href="https://lookprice.net/login"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800 transition"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Mağaza Girişi</span>
            </a>
          </div>
        </div>
      </nav>

      {/* 📁 PHYSICAL FILE FOLDER TAB SYSTEM */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">

        {/* Top Tier Primary Folder Tabs (EMLAK vs ARAÇLAR) */}
        <div className="grid grid-cols-2 w-full items-end gap-2 border-b-4 border-blue-600 pt-2 px-2 select-none">

          {/* EMLAK PRIMARY TAB */}
          <button
            onClick={() => {
              setMainTab("real_estate");
              setReFihristTab("satilik");
            }}
            className={`flex items-center justify-center gap-2 px-3 md:px-8 py-3.5 rounded-t-2xl font-black text-xs sm:text-sm md:text-base transition-all duration-200 border-t-2 border-x-2 relative cursor-pointer ${
              mainTab === "real_estate"
                ? "bg-blue-600 text-white border-blue-500 shadow-2xl translate-y-1 z-10"
                : "bg-slate-800/90 hover:bg-slate-700/90 text-slate-300 border-slate-700 hover:text-white"
            }`}
          >
            <Home className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
            <span className="uppercase tracking-wider truncate">EMLAK</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black shrink-0 ${
              mainTab === "real_estate" ? "bg-white/20 text-white" : "bg-slate-900 text-slate-400"
            }`}>
              {stats.properties}
            </span>
          </button>

          {/* ARAÇLAR PRIMARY TAB */}
          <button
            onClick={() => {
              setMainTab("vehicle");
              setVehFihristTab("latest");
            }}
            className={`flex items-center justify-center gap-2 px-3 md:px-8 py-3.5 rounded-t-2xl font-black text-xs sm:text-sm md:text-base transition-all duration-200 border-t-2 border-x-2 relative cursor-pointer ${
              mainTab === "vehicle"
                ? "bg-rose-600 text-white border-rose-500 shadow-2xl translate-y-1 z-10"
                : "bg-slate-800/90 hover:bg-slate-700/90 text-slate-300 border-slate-700 hover:text-white"
            }`}
          >
            <Car className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
            <span className="uppercase tracking-wider truncate">ARAÇLAR</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black shrink-0 ${
              mainTab === "vehicle" ? "bg-white/20 text-white" : "bg-slate-900 text-slate-400"
            }`}>
              {stats.vehicles}
            </span>
          </button>

        </div>

        {/* Secondary Folder File Sub-Tabs Panel */}
        <div className={`p-4 md:p-6 rounded-b-3xl border-x-2 border-b-2 shadow-2xl transition-colors ${
          mainTab === "real_estate"
            ? "bg-slate-900 border-blue-600"
            : "bg-slate-900 border-rose-600"
        }`}>

          {/* SUB-FIHRIST FOLDER TABS BAR FOR EMLAK */}
          {mainTab === "real_estate" && (
            <MarketplaceRealEstateFilters
              isMobileFiltersOpen={isMobileFiltersOpen}
              reFihristTab={reFihristTab}
              setReFihristTab={setReFihristTab}
              rePropertyType={rePropertyType}
              setRePropertyType={setRePropertyType}
              reSubPropertyType={reSubPropertyType}
              setReSubPropertyType={setReSubPropertyType}
              reSubPropertyTypes={reSubPropertyTypes}
              setReSubPropertyTypes={setReSubPropertyTypes}
              reRegion={reRegion}
              setReRegion={setReRegion}
              reSubRegions={reSubRegions}
              setReSubRegions={setReSubRegions}
              reRooms={reRooms}
              setReRooms={setReRooms}
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              reFurnished={reFurnished}
              setReFurnished={setReFurnished}
              reKocanType={reKocanType}
              setReKocanType={setReKocanType}
              activeTags={activeTags}
              setActiveTags={setActiveTags}
              setSearchQuery={setSearchQuery}
            />
          )}

          {/* SUB-FIHRIST FOLDER TABS BAR FOR VEHICLE & VEHICLE PORTFOLIO FILTER BAR */}
          {mainTab === "vehicle" && (
            <MarketplaceVehicleFilters
              isVehicleMobileFiltersOpen={isVehicleMobileFiltersOpen}
              vehicleCategories={vehicleCategories}
              vehicleBrands={vehicleBrands}
              vehicleModels={vehicleModels}
              vehicleYears={vehicleYears}
              activeVehicleCategory={activeVehicleCategory}
              setActiveVehicleCategory={setActiveVehicleCategory}
              activeVehicleBrand={activeVehicleBrand}
              setActiveVehicleBrand={setActiveVehicleBrand}
              activeVehicleModel={activeVehicleModel}
              setActiveVehicleModel={setActiveVehicleModel}
              activeVehicleTransmission={activeVehicleTransmission}
              setActiveVehicleTransmission={setActiveVehicleTransmission}
              activeVehicleFuel={activeVehicleFuel}
              setActiveVehicleFuel={setActiveVehicleFuel}
              activeVehicleYear={activeVehicleYear}
              setActiveVehicleYear={setActiveVehicleYear}
              activeVehicleBodyType={activeVehicleBodyType}
              setActiveVehicleBodyType={setActiveVehicleBodyType}
              activeVehicleTradeIn={activeVehicleTradeIn}
              setActiveVehicleTradeIn={setActiveVehicleTradeIn}
            />
          )}

          {/* TOOLBAR BAR (4 VIEW SWITCHER + SORTING + COUNT) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 mb-6">

            {/* View Mode Switcher & Filter Icon Buttons */}
            <div className="flex items-center gap-2 bg-white dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              {/* Model 1: Rich Cards */}
              <button
                onClick={() => setViewMode("rich")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "rich"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-850"
                }`}
                title="Vitrin Kart Modeli (Bento Grid)"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="hidden md:inline">Vitrin</span>
              </button>

              {/* Model 3: Detailed List */}
              <button
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "list"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-850"
                }`}
                title="Detaylı Tablo Liste Modeli"
              >
                <ListFilter className="w-4 h-4" />
                <span className="hidden md:inline">Detaylı Liste</span>
              </button>

              <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

              {/* Toggle Filters Icon Button */}
              <button
                onClick={() => {
                  if (mainTab === "real_estate") {
                    setIsMobileFiltersOpen(prev => !prev);
                  } else {
                    setIsVehicleMobileFiltersOpen(prev => !prev);
                  }
                }}
                className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  (mainTab === "real_estate" ? isMobileFiltersOpen : isVehicleMobileFiltersOpen)
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-850"
                }`}
                title={(mainTab === "real_estate" ? isMobileFiltersOpen : isVehicleMobileFiltersOpen) ? "Filtreleri Gizle" : "Filtreleri Aç"}
              >
                <Filter className="w-4 h-4" />
              </button>

              {/* Advanced Filters Icon Button */}
              <button
                onClick={() => setIsFilterDrawerOpen(true)}
                className="p-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-850 transition-all cursor-pointer flex items-center justify-center"
                title="Gelişmiş Filtreler"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>

            {/* Sort & Count */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400">
                <strong className="text-white">{filteredListings.length}</strong> ilan gösteriliyor
              </span>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortByOption)}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:border-blue-500"
              >
                <option value="newest">En Yeniler İlk</option>
                <option value="price_asc">Fiyat (Önce En Düşük)</option>
                <option value="price_desc">Fiyat (Önce En Yüksek)</option>
              </select>
            </div>

          </div>

          {/* LISTINGS CONTAINER (RENDERS ACCORDING TO VIEW MODE) */}
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4" />
              <p className="text-slate-400 font-medium text-sm">Fihrist klasörleri taranıyor...</p>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="py-20 text-center bg-slate-950/60 rounded-3xl border border-slate-800 max-w-2xl mx-auto">
              <SlidersHorizontal className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="font-bold text-white text-lg mb-1">Bu Klasörde İlan Bulunamadı</h3>
              <p className="text-slate-400 text-sm px-6 max-w-md mx-auto">
                Seçtiğiniz fihrist ayraçında aktif ilan bulunmuyor. Lütfen diğer sekmeleri inceleyin veya filtreleri sıfırlayın.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setMinPrice("");
                  setMaxPrice("");
                  setReRegion("all");
                  setReType("all");
                  setActiveVehicleBrand("all");
                }}
                className="mt-6 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition"
              >
                Filtreleri Temizle
              </button>
            </div>
          ) : (
            <div>
              {/* MODEL 1: RICH BENTO GRID (3 COLUMN) */}
              {viewMode === "rich" && (
                <MarketplaceListingGrid
                  listings={filteredListings}
                  visibleCount={visibleCount}
                  viewMode={viewMode}
                  isDarkMode={isDarkMode}
                  cardBg={cardBg}
                  setSelectedListing={setSelectedListing}
                  mainTab={mainTab}
                  rePropertyType={rePropertyType}
                />
              )}

              {/* MODEL 3: DETAILED STRUCTURED TABLE VIEW */}
              {viewMode === "list" && (
                <MarketplaceListTable
                  listings={filteredListings}
                  visibleCount={visibleCount}
                  isDarkMode={isDarkMode}
                  mainTab={mainTab}
                  rePropertyType={rePropertyType}
                  reFihristTab={reFihristTab}
                  onSelectListing={setSelectedListing}
                />
              )}

              {/* PAGINATION / DAHA FAZLA GÖSTER BUTTON */}
              {filteredListings.length > visibleCount && (
                <div className="mt-10 text-center flex flex-col items-center justify-center gap-2">
                  <span className="text-xs text-slate-400 font-bold">
                    Toplam {filteredListings.length} ilandan {Math.min(visibleCount, filteredListings.length)} adedi gösteriliyor
                  </span>
                  <button
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-black shadow-xl shadow-blue-600/20 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer border border-blue-400/30"
                  >
                    <span>Daha Fazla İlan Göster (+12)</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

        <MarketplaceBottomSections
          featuredStores={featuredStores}
          showFeaturedStores={showFeaturedStores}
          setShowFeaturedStores={setShowFeaturedStores}
          cardBg={cardBg}
          selectedStory={selectedStory}
          setSelectedStory={setSelectedStory}
          isDarkMode={isDarkMode}
          portalNews={portalNews}
        />

        {/* Right side pull-tab trigger for filter drawer */}
        <div
          className="fixed right-0 top-1/2 -translate-y-1/2 z-50 cursor-pointer group"
          onMouseEnter={() => setIsFilterDrawerOpen(true)}
          onClick={() => setIsFilterDrawerOpen(true)}
        >
          <div className={`flex items-center gap-2 py-4 px-2.5 ${mainTab === 'vehicle' ? 'bg-rose-600 hover:bg-rose-500 border-rose-400/50' : 'bg-blue-600 hover:bg-blue-500 border-blue-400/50'} text-white rounded-l-2xl shadow-2xl transition-all duration-300 border-l border-t border-b group-hover:pl-4 group-hover:scale-105`}>
            <Filter className="w-5 h-5 text-white shrink-0 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-widest [writing-mode:vertical-lr] rotate-180 hidden sm:inline">
              DETAYLI FİLTRE
            </span>
          </div>
        </div>

        {/* GLOBAL FILTER DRAWER FOR BOTH EMLAK AND ARAÇLAR */}
        <FilterDrawer
          isOpen={isFilterDrawerOpen}
          onClose={() => setIsFilterDrawerOpen(false)}
          activeSector={mainTab === 'vehicle' ? 'araclar' : 'emlak'}
          reFihristTab={reFihristTab}
          setReFihristTab={setReFihristTab}
          rePropertyType={rePropertyType}
          setRePropertyType={setRePropertyType}
          reSubPropertyTypes={reSubPropertyTypes}
          setReSubPropertyTypes={setReSubPropertyTypes}
          reRegion={reRegion}
          setReRegion={setReRegion}
          reSubRegions={reSubRegions}
          setReSubRegions={setReSubRegions}
          reRooms={reRooms}
          setReRooms={setReRooms}
          priceRange={priceRange}
          setPriceRange={setPriceRange}
          minPrice={minPrice}
          setMinPrice={setMinPrice}
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
          reFurnished={reFurnished}
          setReFurnished={setReFurnished}
          reKocanType={reKocanType}
          setReKocanType={setReKocanType}
          activeTags={activeTags}
          setActiveTags={setActiveTags}
          EMLAK_TIPI_SUB_TIPLERI={EMLAK_TIPI_SUB_TIPLERI}
          REAL_ESTATE_REGIONS={REAL_ESTATE_REGIONS}
          activeVehicleCategory={activeVehicleCategory}
          setActiveVehicleCategory={setActiveVehicleCategory}
          activeVehicleBrand={activeVehicleBrand}
          setActiveVehicleBrand={setActiveVehicleBrand}
          activeVehicleModel={activeVehicleModel}
          setActiveVehicleModel={setActiveVehicleModel}
          activeVehicleTransmission={activeVehicleTransmission}
          setActiveVehicleTransmission={setActiveVehicleTransmission}
          activeVehicleFuel={activeVehicleFuel}
          setActiveVehicleFuel={setActiveVehicleFuel}
          activeVehicleYear={activeVehicleYear}
          setActiveVehicleYear={setActiveVehicleYear}
          activeVehicleBodyType={activeVehicleBodyType}
          setActiveVehicleBodyType={setActiveVehicleBodyType}
          activeVehicleTradeIn={activeVehicleTradeIn}
          setActiveVehicleTradeIn={setActiveVehicleTradeIn}
          vehicleBrands={vehicleBrands}
          vehicleModels={vehicleModels}
          vehicleYears={vehicleYears}
        />

      </main>

      {/* FULLSCREEN IMAGE LIGHTBOX */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-[110] bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-6 right-6 p-3 rounded-full bg-slate-900 border border-slate-700 text-white hover:bg-rose-600 transition z-10"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedImage}
            alt="Büyük Görsel"
            className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl border border-slate-800"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* QUICK DETAIL MODAL (SOFT, PASTEL & LIGHT THEME) */}
      <ListingDetailModal
        selectedListing={selectedListing}
        handleCloseModal={handleCloseModal}
        activeDetailImageIndex={activeDetailImageIndex}
        setActiveDetailImageIndex={setActiveDetailImageIndex}
        formatCategory={formatCategory}
        formatLocation={formatLocation}
        getSquareMeters={getSquareMeters}
        formatTitleDeedType={formatTitleDeedType}
        formatFuelType={formatFuelType}
        formatTransmission={formatTransmission}
      />

      {/* FOOTER */}
      <footer className="bg-slate-950 border-t border-slate-850 py-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center">
          <div className="h-10 px-4 py-1.5 bg-white rounded-xl border border-slate-800 flex items-center justify-center mb-3">
            <img
              src={customLogo}
              alt="Enrakipsiz Logo"
              className="h-7 w-auto object-contain"
              onError={(e: any) => {
                e.target.onerror = null;
                e.target.src = "/enrakipsiz-logo.svg";
              }}
            />
          </div>
          <p className="font-bold text-slate-300 mb-1">ENRAKİPSİZ PORTAL SİSTEMİ</p>
          <p className="max-w-md mx-auto leading-relaxed mb-6">
            Otomotiv ve Gayrimenkul Portföy Yönetimi. Tüm hakları saklıdır. © 2026 Enrakipsiz.com.
          </p>
          <div className="flex justify-center gap-6 font-semibold">
            <Link to="/" className="hover:text-blue-400">Ana Sayfa</Link>
            <a href="https://lookprice.net/login" className="hover:text-blue-400">Mağaza Paneli</a>
            <a href="https://lookprice.net/register" className="hover:text-blue-400">Mağaza Açın</a>
          </div>
        </div>
      </footer>

    </div>
  );
};
