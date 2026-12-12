import React from "react";
import {
  Flame,
  MessageCircle,
  Moon,
  Package,
  PhoneCall,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  User,
  X,
} from "lucide-react";
import { translateStoreCategory } from "../../utils/storefrontTranslation";
import {
  StoreLogoImage,
  triggerStoreOrderTracking,
  triggerStoreWhatsAppSupport,
} from "../themes/shopThemeTypes";

interface ShopNetflixHeaderProps {
  lang: string;
  isTr: boolean;
  storeName: string;
  storeLogo?: string;
  accentColor: string;
  primaryColor: string;
  cartButtonColor: string;
  showAnnouncementBar: boolean;
  announcementText: string;
  showThemeToggle: boolean;
  hasWhatsAppSupport: boolean;
  theme: "light" | "dark";
  setTheme?: (t: "light" | "dark") => void;
  onToggleTheme?: () => void;
  activeTab: "home" | "catalog" | "bestsellers";
  setActiveTab: React.Dispatch<React.SetStateAction<"home" | "catalog" | "bestsellers">>;
  selectedCategory: string;
  setSelectedCategory: React.Dispatch<React.SetStateAction<string>>;
  selectedBadge: string;
  setSelectedBadge: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  isMobileSearchOpen: boolean;
  setIsMobileSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsFilterDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  categories: string[];
  totalBasketCount: number;
  customer: any;
  onCheckout: () => void;
  onOpenProfile: (tab?: string) => void;
  setShowAboutModal: (s: boolean) => void;
  setShowStoreLocatorModal: (s: boolean) => void;
  setShowAuthModal: (s: boolean) => void;
  openCatalogWithReset: (opts: {
    category?: string;
    subCategory?: string;
    brand?: string;
    badge?: string;
  }) => void;
}

export const ShopNetflixHeader: React.FC<ShopNetflixHeaderProps> = ({
  lang,
  isTr,
  storeName,
  storeLogo,
  accentColor,
  primaryColor,
  cartButtonColor,
  showAnnouncementBar,
  announcementText,
  showThemeToggle,
  hasWhatsAppSupport,
  theme,
  setTheme,
  onToggleTheme,
  activeTab,
  setActiveTab,
  selectedCategory,
  setSelectedCategory,
  selectedBadge,
  setSelectedBadge,
  searchQuery,
  setSearchQuery,
  isMobileSearchOpen,
  setIsMobileSearchOpen,
  setIsFilterDrawerOpen,
  categories,
  totalBasketCount,
  customer,
  onCheckout,
  onOpenProfile,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
  openCatalogWithReset,
}) => (
  <>
    {showAnnouncementBar && (
      <aside
        aria-label={isTr ? "Duyuru ve Kampanyalar" : "Announcements"}
        className="relative z-50 text-white text-xs font-bold py-2 px-4 text-center shadow-xs flex items-center justify-center gap-2 transition-all"
        style={{ backgroundColor: accentColor }}
      >
        <span>{announcementText}</span>
      </aside>
    )}

    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200/90 dark:border-slate-800/80 px-4 sm:px-8 py-3 flex items-center justify-between transition-all shadow-xs dark:shadow-none">
      <div className="flex items-center gap-6">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => {
            setActiveTab("home");
            setSelectedCategory("all");
            setSelectedBadge("all");
          }}
        >
          <StoreLogoImage
            src={storeLogo}
            storeName={storeName}
            accentColor={accentColor || (primaryColor !== "#ffffff" ? primaryColor : "#4f46e5")}
            className="h-9 w-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
            fallbackClassName="h-9 w-9 rounded-xl flex items-center justify-center font-black text-white shadow-md shrink-0"
          />
          <div className="flex flex-col">
            <span className="font-black text-sm tracking-tight text-slate-900 dark:text-white">
              {storeName}
            </span>
            <span
              className="text-[10px] font-bold uppercase tracking-widest"
              style={{ color: accentColor }}
            >
              {isTr ? "Premium Mağaza" : "Premium Store"}
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => {
              setActiveTab("home");
              setSelectedCategory("all");
              setSelectedBadge("all");
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeTab === "home" && selectedCategory === "all" && selectedBadge === "all"
                ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white font-black"
                : "hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {isTr ? "Keşfet" : "Explore"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("catalog");
              setSelectedCategory("all");
              setSelectedBadge("all");
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeTab === "catalog" && selectedCategory === "all" && selectedBadge === "all"
                ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white font-black"
                : "hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {isTr ? "Tüm Ürünler" : "All Products"}
          </button>
          <button
            type="button"
            onClick={() => setIsFilterDrawerOpen(true)}
            className="px-3 py-1.5 rounded-lg transition-colors cursor-pointer hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{isTr ? "Filtrele & Sırala" : "Filter & Sort"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            className="px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer hover:text-slate-900 dark:hover:text-white"
          >
            {isTr ? "Kurumsal" : "About"}
          </button>
          <button
            type="button"
            onClick={() => setShowStoreLocatorModal(true)}
            className="px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer hover:text-slate-900 dark:hover:text-white"
          >
            {isTr ? "İletişim" : "Contact"}
          </button>
          <button
            type="button"
            onClick={() => triggerStoreOrderTracking()}
            className="px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
          >
            <Package className="h-3.5 w-3.5" />
            <span>{isTr ? "Sipariş Takibi" : "Track Order"}</span>
          </button>
          {hasWhatsAppSupport && (
            <button
              type="button"
              onClick={() => triggerStoreWhatsAppSupport()}
              className="px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 inline-flex items-center gap-1"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{isTr ? "Canlı Destek" : "Live Support"}</span>
            </button>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => triggerStoreOrderTracking()}
          className="lg:hidden p-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-all cursor-pointer shadow-2xs"
          title={isTr ? "Sipariş Takibi" : "Track Order"}
          aria-label={isTr ? "Sipariş Takibi" : "Track Order"}
        >
          <Package className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
          className="sm:hidden p-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-all cursor-pointer shadow-2xs"
          title={isTr ? "Ürün Ara" : "Search"}
        >
          <Search className="h-4 w-4" />
        </button>

        <div className="relative hidden sm:block w-52 lg:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={
              isTr ? "Ürün, kategori veya etiket ara..." : "Search products, tags..."
            }
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeTab === "home" && e.target.value.trim()) setActiveTab("catalog");
            }}
            className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {showThemeToggle && (
          <button
            type="button"
            onClick={() => {
              if (onToggleTheme) onToggleTheme();
              else if (setTheme) setTheme(theme === "dark" ? "light" : "dark");
            }}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-amber-400 rounded-xl border border-slate-200 dark:border-slate-800 transition-all cursor-pointer shadow-2xs"
            title={
              theme === "dark"
                ? isTr
                  ? "Açık Moda Geç"
                  : "Switch to Light Mode"
                : isTr
                ? "Koyu Moda Geç"
                : "Switch to Dark Mode"
            }
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowStoreLocatorModal(true)}
          className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl border border-slate-200 dark:border-slate-800 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
          title={isTr ? "İletişim, Adres & Çalışma Saatleri" : "Contact, Address & Hours"}
        >
          <PhoneCall className="h-4 w-4" style={{ color: accentColor }} />
          <span className="hidden xl:inline">{isTr ? "İletişim" : "Contact"}</span>
        </button>

        <button
          type="button"
          onClick={() => onCheckout()}
          style={{
            backgroundColor: cartButtonColor,
            boxShadow: `0 8px 20px -4px ${cartButtonColor}45`,
          }}
          className="relative px-3.5 py-2 hover:brightness-110 text-white rounded-xl font-bold text-xs flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="hidden sm:inline">{isTr ? "Sepetim" : "Cart"}</span>
          {totalBasketCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-950">
              {totalBasketCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (customer) onOpenProfile("profile");
            else setShowAuthModal(true);
          }}
          className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl border border-slate-200 dark:border-slate-800 transition-all cursor-pointer"
          title={customer ? customer.name || "Profilim" : "Giriş Yap"}
        >
          <User className="h-4 w-4" />
        </button>
      </div>
    </header>

    {isMobileSearchOpen && (
      <div className="sm:hidden px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 transition-all">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            autoFocus
            placeholder={isTr ? "Ürün veya marka ara..." : "Search products, brands..."}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeTab === "home" && e.target.value.trim()) setActiveTab("catalog");
            }}
            className="w-full pl-9 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsMobileSearchOpen(false)}
          className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white px-2 py-1 cursor-pointer"
        >
          {isTr ? "Kapat" : "Close"}
        </button>
      </div>
    )}

    {activeTab === "home" && !searchQuery && (
      <div className="md:hidden overflow-x-auto no-scrollbar px-3 py-1.5 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsFilterDrawerOpen(true)}
          className="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1 bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-2xs"
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>{isTr ? "Kategoriler & Filtre" : "Filters"}</span>
        </button>
        <button
          type="button"
          onClick={() => openCatalogWithReset({})}
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
        >
          {isTr ? "Tüm Ürünler" : "All"}
        </button>
        <button
          type="button"
          onClick={() => openCatalogWithReset({ badge: "bestseller" })}
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer flex items-center gap-1 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
        >
          <Flame className="h-3 w-3 text-amber-500" />
          <span>{isTr ? "Çok Satanlar" : "Bestsellers"}</span>
        </button>
        <button
          type="button"
          onClick={() => openCatalogWithReset({ badge: "discount" })}
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer flex items-center gap-1 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
        >
          <Tag className="h-3 w-3 text-rose-500" />
          <span>{isTr ? "Fırsatlar" : "Deals"}</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => openCatalogWithReset({ category: cat })}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
          >
            {translateStoreCategory(cat, lang)}
          </button>
        ))}
      </div>
    )}
  </>
);

interface ShopNetflixMobileBottomBarProps {
  isTr: boolean;
  activeTab: "home" | "catalog" | "bestsellers";
  selectedCategory: string;
  selectedBadge: string;
  isFilterDrawerOpen: boolean;
  activeFilterCount: number;
  totalBasketCount: number;
  customer: any;
  onGoHome: () => void;
  onOpenCatalog: () => void;
  onOpenFilters: () => void;
  onCheckout: () => void;
  onOpenProfile: (tab?: string) => void;
  setShowAuthModal: (s: boolean) => void;
}

export const ShopNetflixMobileBottomBar: React.FC<ShopNetflixMobileBottomBarProps> = ({
  isTr,
  activeTab,
  selectedCategory,
  selectedBadge,
  isFilterDrawerOpen,
  activeFilterCount,
  totalBasketCount,
  customer,
  onGoHome,
  onOpenCatalog,
  onOpenFilters,
  onCheckout,
  onOpenProfile,
  setShowAuthModal,
}) => (
  <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800/90 px-2 py-2 flex items-center justify-around shadow-2xl pb-safe">
    <button
      type="button"
      onClick={onGoHome}
      className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
        activeTab === "home" && selectedCategory === "all" && selectedBadge === "all"
          ? "text-blue-600 dark:text-blue-400 font-black"
          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
      }`}
    >
      <Sparkles className="h-4.5 w-4.5" />
      <span className="text-[10px]">{isTr ? "Vitrin" : "Home"}</span>
    </button>
    <button
      type="button"
      onClick={onOpenCatalog}
      className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
        activeTab === "catalog" && !isFilterDrawerOpen
          ? "text-blue-600 dark:text-blue-400 font-black"
          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
      }`}
    >
      <Package className="h-4.5 w-4.5" />
      <span className="text-[10px]">{isTr ? "Ürünler" : "Catalog"}</span>
    </button>
    <button
      type="button"
      onClick={onOpenFilters}
      className={`relative flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
        isFilterDrawerOpen || activeFilterCount > 0
          ? "text-blue-600 dark:text-blue-400 font-black"
          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
      }`}
    >
      <div className="relative">
        <SlidersHorizontal className="h-4.5 w-4.5" />
        {activeFilterCount > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-blue-600 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
            {activeFilterCount}
          </span>
        )}
      </div>
      <span className="text-[10px]">{isTr ? "Filtrele" : "Filter"}</span>
    </button>
    <button
      type="button"
      onClick={onCheckout}
      className="relative flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
    >
      <div className="relative">
        <ShoppingBag className="h-4.5 w-4.5" />
        {totalBasketCount > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-rose-500 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
            {totalBasketCount}
          </span>
        )}
      </div>
      <span className="text-[10px]">{isTr ? "Sepetim" : "Cart"}</span>
    </button>
    <button
      type="button"
      onClick={() => {
        if (customer) onOpenProfile("profile");
        else setShowAuthModal(true);
      }}
      className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
    >
      <User className="h-4.5 w-4.5" />
      <span className="text-[10px]">
        {customer
          ? customer.name?.split(" ")[0] || (isTr ? "Hesabım" : "Profile")
          : isTr
          ? "Giriş"
          : "Login"}
      </span>
    </button>
  </nav>
);
