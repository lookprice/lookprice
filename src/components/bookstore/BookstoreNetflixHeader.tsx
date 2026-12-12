import React from "react";
import {
  Search,
  ShoppingBag,
  Sparkles,
  BookOpen,
  Heart,
  User,
  Flame,
  X,
} from "lucide-react";
import { BookstoreThemeConfig } from "../../data/bookstoreThemePresets";

interface BookstoreNetflixHeaderProps {
  isTr: boolean;
  storeName: string;
  storeLogo?: string | null;
  themeConfig: BookstoreThemeConfig;
  activeTab: "home" | "catalog" | "bestsellers";
  isSearchActive: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  setActiveTab: (tab: "home" | "catalog" | "bestsellers") => void;
  setSelectedCategory: (cat: string) => void;
  setSelectedBadge: (badge: string) => void;
  resetAllFiltersAndGoHome: () => void;
  favCount: number;
  basketItemCount: number;
  customer: any;
  onOpenProfile: (tab?: string) => void;
  onCheckout: () => void;
  setShowAboutModal: (s: boolean) => void;
  setShowStoreLocatorModal: (s: boolean) => void;
  setShowAuthModal: (s: boolean) => void;
}

export const BookstoreNetflixHeader: React.FC<BookstoreNetflixHeaderProps> = ({
  isTr,
  storeName,
  storeLogo,
  themeConfig,
  activeTab,
  isSearchActive,
  searchQuery,
  setSearchQuery,
  setActiveTab,
  setSelectedCategory,
  setSelectedBadge,
  resetAllFiltersAndGoHome,
  favCount,
  basketItemCount,
  customer,
  onOpenProfile,
  onCheckout,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
}) => {
  return (
    <>
      {/* Top Announcement Bar if enabled */}
      {themeConfig.show_announcement_bar && themeConfig.announcement_text && (
        <div
          style={{
            backgroundColor:
              themeConfig.announcement_bg_style === "dark"
                ? "#0f172a"
                : themeConfig.announcement_bg_style === "gold"
                  ? "#d97706"
                  : themeConfig.primary_color || "#e50914",
            color: themeConfig.announcement_bg_style === "dark" ? "#fcd34d" : "#ffffff",
          }}
          className="px-4 py-2 text-center text-xs font-black tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all z-50 relative"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0 animate-pulse" />
          <span>{themeConfig.announcement_text}</span>
        </div>
      )}

      {/* Netflix Sticky Navbar */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
          {/* Brand Logo & Store Name */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 cursor-pointer" onClick={resetAllFiltersAndGoHome}>
              {storeLogo ? (
                <img src={storeLogo} alt={storeName} className="h-8 md:h-9 object-contain" />
              ) : (
                <div
                  className="flex items-center gap-2 font-black tracking-tighter text-xl sm:text-2xl"
                  style={{ color: themeConfig.primary_color || "#ef4444" }}
                >
                  <BookOpen className="w-7 h-7" />
                  <span className="text-white tracking-normal font-extrabold text-base sm:text-lg">{storeName}</span>
                </div>
              )}
            </div>

            {/* Navigation Links */}
            <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-bold text-slate-300">
              <button
                type="button"
                onClick={resetAllFiltersAndGoHome}
                className={`transition-colors hover:text-white cursor-pointer ${
                  activeTab === "home" && !isSearchActive ? "text-white font-black" : "text-slate-400"
                }`}
              >
                {isTr ? "Ana Sayfa" : "Home"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("catalog");
                }}
                className={`transition-colors hover:text-white cursor-pointer ${
                  activeTab === "catalog" || isSearchActive ? "text-white font-black" : "text-slate-400"
                }`}
              >
                {isTr ? "Kitap Kataloğu" : "Browse All"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("catalog");
                  setSelectedCategory("all");
                  setSelectedBadge("bestseller");
                }}
                className="text-slate-400 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" style={{ color: themeConfig.primary_color || "#ef4444" }} />
                <span>{themeConfig.title_bestsellers || (isTr ? "Çok Satanlar" : "Bestsellers")}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {isTr ? "Kurumsal" : "About"}
              </button>
              <button
                type="button"
                onClick={() => setShowStoreLocatorModal(true)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {isTr ? "İletişim" : "Contact"}
              </button>
            </nav>
          </div>

          {/* Search Bar & Actions */}
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder={isTr ? "Kitap, yazar, yayınevi veya ISBN ara..." : "Search books, authors..."}
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val && activeTab !== "catalog") {
                    setActiveTab("catalog");
                    if (typeof window !== "undefined" && window.scrollY > 120) {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }
                }}
                className="w-44 sm:w-64 md:w-72 pl-9 pr-8 py-1.5 bg-slate-900/90 border border-slate-800 rounded-full text-xs text-white placeholder-slate-500 focus:outline-none transition-all"
                style={{
                  borderColor: searchQuery ? themeConfig.primary_color : undefined,
                }}
              />
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Favorites Button */}
            <button
              type="button"
              onClick={() => {
                if (customer) {
                  onOpenProfile("favorites");
                } else {
                  setShowAuthModal(true);
                }
              }}
              className="relative p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-rose-500 hover:border-rose-500/40 transition-all cursor-pointer"
              title={isTr ? "Favorilerim" : "My Favorites"}
            >
              <Heart className={`w-4 h-4 ${favCount > 0 ? "text-rose-500 fill-rose-500/30" : ""}`} />
              {favCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-md">
                  {favCount}
                </span>
              )}
            </button>

            {/* Account Profile Button */}
            {customer ? (
              <button
                type="button"
                onClick={() => onOpenProfile("profile")}
                className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <User className="w-4 h-4" style={{ color: themeConfig.primary_color || "#ef4444" }} />
                <span className="hidden sm:inline max-w-[90px] truncate">{customer.name || customer.email}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer"
                title={isTr ? "Giriş Yap" : "Login"}
              >
                <User className="w-4 h-4" />
              </button>
            )}

            {/* Shopping Bag Button */}
            <button
              type="button"
              onClick={onCheckout}
              style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
              className="relative p-2 rounded-full text-white transition-all shadow-md cursor-pointer hover:opacity-90"
              title={isTr ? "Sepetim" : "Cart"}
            >
              <ShoppingBag className="w-4 h-4" />
              {basketItemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-white text-slate-950 font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                  {basketItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
