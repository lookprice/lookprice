import React from "react";
import {
  Search,
  ShoppingBag,
  LayoutGrid,
  List,
  X,
  Sun,
  Moon,
  User,
  Building2,
  MapPin,
  Truck,
  MessageCircle,
} from "lucide-react";
import { ShopFilterState } from "../../../utils/shopFacetEngine";
import {
  ShopHeaderBrand,
  resolveShowHeaderStoreName,
  InlineOptInLocaleControls,
  triggerStoreWhatsAppSupport,
  triggerStoreOrderTracking,
} from "../shopThemeTypes";

interface ShopProTechHeaderProps {
  store: any;
  storeName: string;
  logoUrl?: string;
  accentColor: string;
  isTr: boolean;
  announcement: { enabled: boolean; text: string };
  showWaSupport: boolean;
  filterState: ShopFilterState;
  setFilterState: (next: ShopFilterState) => void;
  onResetAndScrollTop: () => void;
  viewMode: "grid" | "list";
  setViewMode: (mode: "grid" | "list") => void;
  theme: "light" | "dark";
  onToggleTheme?: () => void;
  customer: any;
  onOpenProfile: (tab?: string) => void;
  setShowAboutModal: (open: boolean) => void;
  setShowStoreLocatorModal: (open: boolean) => void;
  setShowAuthModal: (open: boolean) => void;
  onCheckout: () => void;
  totalBasketCount: number;
}

export const ShopProTechHeader: React.FC<ShopProTechHeaderProps> = ({
  store,
  storeName,
  logoUrl,
  accentColor,
  isTr,
  announcement,
  showWaSupport,
  filterState,
  setFilterState,
  onResetAndScrollTop,
  viewMode,
  setViewMode,
  theme,
  onToggleTheme,
  customer,
  onOpenProfile,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
  onCheckout,
  totalBasketCount,
}) => {
  return (
    <>
      {announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-xs font-bold text-white truncate"
          style={{ backgroundColor: accentColor }}
        >
          {announcement.text}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetAndScrollTop}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <ShopHeaderBrand
              src={logoUrl}
              storeName={storeName}
              accentColor={accentColor}
              showStoreNameWithLogo={resolveShowHeaderStoreName(store)}
              logoClassName="h-8 sm:h-9 w-auto max-w-[165px] object-contain"
              fallbackClassName="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              nameClassName="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap max-w-[140px] sm:max-w-none truncate"
            />
          </button>

          {/* Search Command Input */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterState.searchQuery}
              onChange={(e) =>
                setFilterState({ ...filterState, searchQuery: e.target.value })
              }
              placeholder={
                isTr
                  ? "Model, SKU, marka veya teknik özellik ara..."
                  : "Search model, SKU, brand or specs..."
              }
              className="w-full h-9 sm:h-10 pl-9 pr-8 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm outline-none focus:border-slate-900 dark:focus:border-white"
            />
            {filterState.searchQuery && (
              <button
                type="button"
                onClick={() =>
                  setFilterState({ ...filterState, searchQuery: "" })
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerStoreOrderTracking}
              aria-label={isTr ? "Sipariş Takibi" : "Track Order"}
              title={isTr ? "Sipariş Takibi" : "Track Order"}
              className="lg:hidden min-h-[38px] px-2.5 flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">{isTr ? "Takip" : "Track"}</span>
            </button>

            <div className="hidden sm:block">
              <InlineOptInLocaleControls store={store} compact />
            </div>

            <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-500"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "list"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-500"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Theme"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-400 cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                customer ? onOpenProfile("profile") : setShowAuthModal(true)
              }
              className="hidden sm:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCheckout}
              style={{ backgroundColor: accentColor }}
              className="min-h-[38px] px-3.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isTr ? "Sepet" : "Cart"}
              </span>
              <span className="tabular-nums">({totalBasketCount})</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
