import React from "react";
import { Utensils, Building2 } from "lucide-react";
import { Store } from "../../../types";
import { getLocalizedStoreText } from "../../../utils/storefrontTranslation";

interface CafeHeaderNavProps {
  store: Store;
  lang: string;
  isTr: boolean;
  isDarkTheme: boolean;
  isAmberTheme: boolean;
  isEmeraldTheme: boolean;
  isLightTheme: boolean;
  isStoreCurrentlyOpen: boolean;
  isHotelModuleActive: boolean;
  activeMode: 'menu' | 'hotel';
  setActiveMode: (mode: 'menu' | 'hotel') => void;
}

export const CafeHeaderNav: React.FC<CafeHeaderNavProps> = ({
  store,
  lang,
  isTr,
  isDarkTheme,
  isAmberTheme,
  isEmeraldTheme,
  isLightTheme,
  isStoreCurrentlyOpen,
  isHotelModuleActive,
  activeMode,
  setActiveMode
}) => {
  return (
    <header className={`sticky top-0 z-50 backdrop-blur-md border-b transition-colors shadow-xs ${
      isDarkTheme ? "bg-slate-950/95 border-slate-800/80 text-white" :
      isAmberTheme ? "bg-stone-900/95 border-stone-800 text-amber-50" :
      isEmeraldTheme ? "bg-slate-900/95 border-emerald-950 text-emerald-50" :
      "bg-white/95 border-slate-200/90 text-slate-900"
    }`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">

        {/* Logo & Store Branding */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {(store.logo_url || store.branding?.logo_url) ? (
            <img
              src={store.logo_url || store.branding?.logo_url}
              alt={store.name}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg object-cover border border-slate-200 dark:border-slate-800 shadow-xs shrink-0"
            />
          ) : (
            <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg flex items-center justify-center font-black text-xs sm:text-sm border shrink-0 ${
              isLightTheme ? "bg-slate-100 text-slate-900 border-slate-200" : "bg-slate-900 text-slate-100 border-slate-800"
            }`}>
              {store.name?.substring(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col justify-center min-w-0">
            <span className={`block text-xs sm:text-sm font-black tracking-tight leading-tight whitespace-nowrap ${
              isLightTheme ? "text-slate-900" : "text-white"
            }`}>
              {store.name}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isStoreCurrentlyOpen ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`}></span>
              <span className={`text-[9px] sm:text-[10px] font-bold tracking-wider uppercase font-mono whitespace-nowrap ${
                isLightTheme ? "text-slate-500" : "text-slate-400"
              }`}>
                {isStoreCurrentlyOpen ? (isTr ? "Şu An Açık" : "Open Now") : (isTr ? "Şu An Kapalı" : "Closed")}
                {" • "}
                {getLocalizedStoreText(store, "slogan", lang) || (isHotelModuleActive ? (isTr ? "Resort & Gastronomi" : "Resort & Gastronomy") : (isTr ? "Gurme Lezzetler & Kafe" : "Gourmet Flavors"))}
              </span>
            </div>
          </div>
        </div>

        {/* DUAL-AURA MODE SWITCHER (RESTAURANT <---> OTEL) */}
        {isHotelModuleActive && (
          <div className={`p-1 rounded-xl border flex items-center gap-1 shrink-0 ${
            isLightTheme ? "bg-slate-100 border-slate-200" : "bg-slate-900/90 border-slate-800"
          }`}>
            <button
              onClick={() => setActiveMode('hotel')}
              title={isTr ? "Otel & Rezerve Et" : "Hotel & Rooms"}
              className={`px-2 py-1 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer ${
                activeMode === 'hotel'
                  ? (isLightTheme ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-950 shadow-xs")
                  : (isLightTheme ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-slate-100")
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{isTr ? "Otel & Rezerve Et" : "Hotel & Rooms"}</span>
            </button>

            <button
              onClick={() => setActiveMode('menu')}
              title={isTr ? "Restoran & Menü" : "Restaurant Menu"}
              className={`px-2 py-1 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer ${
                activeMode === 'menu'
                  ? (isLightTheme ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-950 shadow-xs")
                  : (isLightTheme ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-slate-100")
              }`}
            >
              <Utensils className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{isTr ? "Restoran & Menü" : "Restaurant Menu"}</span>
            </button>
          </div>
        )}

        {/* MICRO WRITTEN MENU LINKS */}
        <nav className={`hidden lg:flex items-center gap-3 xl:gap-5 text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
          isLightTheme ? "text-slate-600" : "text-slate-400"
        }`}>
          {isHotelModuleActive && (
            <a href="#rooms" onClick={() => setActiveMode('hotel')} className={isLightTheme ? "hover:text-slate-900 transition-colors" : "hover:text-white transition-colors"}>
              {isTr ? "Otel Odaları" : "Rooms & Suites"}
            </a>
          )}
          <a href="#menu" onClick={() => setActiveMode('menu')} className={isLightTheme ? "hover:text-slate-900 transition-colors" : "hover:text-white transition-colors"}>
            {isTr ? "Lezzet Menümüz" : "Our Menu"}
          </a>
          <a href="#story" className={isLightTheme ? "hover:text-slate-900 transition-colors" : "hover:text-white transition-colors"}>{isTr ? "Hikayemiz" : "Our Story"}</a>
          <a href="#hours" className={isLightTheme ? "hover:text-slate-900 transition-colors" : "hover:text-white transition-colors"}>{isTr ? "Çalışma Saatleri" : "Hours"}</a>
          <a href="#contact" className={isLightTheme ? "hover:text-slate-900 transition-colors" : "hover:text-white transition-colors"}>{isTr ? "İletişim" : "Contact"}</a>
        </nav>

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("open-store-overlay-modal", {
                detail: localStorage.getItem("customer") ? "profile" : "auth",
              })
            )
          }
          className={`px-2.5 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all cursor-pointer shrink-0 border ${
            isLightTheme
              ? "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-200"
              : "bg-slate-800/80 hover:bg-slate-700 text-white border-slate-700"
          }`}
        >
          {localStorage.getItem("customer")
            ? (isTr ? "Hesabım" : "Account")
            : (isTr ? "Giriş Yap" : "Sign In")}
        </button>
      </div>
    </header>
  );
};
