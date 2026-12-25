import React from "react";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  LayoutGrid,
  Home,
  X,
  Sun,
  Moon,
  Building2,
  MapPin,
  Truck,
  MessageCircle,
} from "lucide-react";
import { ShopFilterState, createEmptyFilterState } from "../../../utils/shopFacetEngine";
import {
  ShopHeaderBrand,
  resolveShowHeaderStoreName,
  InlineOptInLocaleControls,
  triggerStoreWhatsAppSupport,
  triggerStoreOrderTracking,
} from "../shopThemeTypes";

export type SuperAppTab = "home" | "categories" | "favorites";

interface ShopSuperAppHeaderProps {
  store: any;
  storeName: string;
  logoUrl?: string;
  accentColor: string;
  isTr: boolean;
  announcement: { enabled: boolean; text: string };
  showWaSupport: boolean;
  appTab: SuperAppTab;
  setAppTab: (tab: SuperAppTab) => void;
  filterState: ShopFilterState;
  setFilterState: (next: ShopFilterState) => void;
  wishlistCount: number;
  totalBasketCount: number;
  customer: any;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
  onCheckout: () => void;
  onOpenProfile: (tab?: "profile" | "orders" | "addresses" | "favorites") => void;
  setShowAboutModal: (open: boolean) => void;
  setShowStoreLocatorModal: (open: boolean) => void;
  setShowAuthModal: (open: boolean) => void;
}

export const ShopSuperAppHeader: React.FC<ShopSuperAppHeaderProps> = ({
  store,
  storeName,
  logoUrl,
  accentColor,
  isTr,
  announcement,
  showWaSupport,
  appTab,
  setAppTab,
  filterState,
  setFilterState,
  wishlistCount,
  totalBasketCount,
  customer,
  theme = "light",
  onToggleTheme,
  onCheckout,
  onOpenProfile,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
}) => {
  return (
    <>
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
            <ShopHeaderBrand
              src={logoUrl}
              storeName={storeName}
              accentColor={accentColor}
              showStoreNameWithLogo={resolveShowHeaderStoreName(store)}
              logoClassName="h-8 sm:h-9 w-auto max-w-[165px] object-contain"
              fallbackClassName="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              nameClassName="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap max-w-[130px] sm:max-w-none truncate"
            />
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
                className={`w-4 h-4 ${wishlistCount > 0 ? "fill-rose-500 text-rose-500" : ""}`}
              />
              <span className="tabular-nums">{wishlistCount}</span>
            </button>

            {/* Desktop Profile */}
            <button
              type="button"
              onClick={() => (customer ? onOpenProfile("profile") : setShowAuthModal(true))}
              className="hidden md:flex min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <User className="w-4 h-4" />
              <span className="whitespace-nowrap">
                {customer
                  ? customer.name?.split(" ")[0] || (isTr ? "Hesabım" : "Account")
                  : isTr
                  ? "Giriş"
                  : "Sign In"}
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
    </>
  );
};

interface ShopSuperAppBottomNavProps {
  appTab: SuperAppTab;
  setAppTab: (tab: SuperAppTab) => void;
  accentColor: string;
  isTr: boolean;
  totalBasketCount: number;
  wishlistCount: number;
  customer: any;
  onCheckout: () => void;
  onOpenProfile: (tab?: "profile" | "orders" | "addresses" | "favorites") => void;
  setShowAuthModal: (open: boolean) => void;
}

export const ShopSuperAppBottomNav: React.FC<ShopSuperAppBottomNavProps> = ({
  appTab,
  setAppTab,
  accentColor,
  isTr,
  totalBasketCount,
  wishlistCount,
  customer,
  onCheckout,
  onOpenProfile,
  setShowAuthModal,
}) => {
  return (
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
        <Heart className={`w-5 h-5 ${wishlistCount > 0 && appTab === "favorites" ? "fill-current" : ""}`} />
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
  );
};
