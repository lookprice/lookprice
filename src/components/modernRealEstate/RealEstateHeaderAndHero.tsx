import React from "react";
import { Layout, Check } from "lucide-react";
import { Store } from "../../types";
import type {
  RealEstateBannerSlide,
  RealEstateLayoutConfig,
} from "./realEstateLayoutHelpers";

interface RealEstateHeaderProps {
  store: Store;
  lang: string;
  layoutConfig: RealEstateLayoutConfig;
  onLinkClick: (e: React.MouseEvent, link: any) => void;
  onOpenSellModal: () => void;
}

export const RealEstateStickyHeader: React.FC<RealEstateHeaderProps> = ({
  store,
  lang,
  layoutConfig,
  onLinkClick,
  onOpenSellModal,
}) => {
  const validQuickLinks = Array.isArray(layoutConfig.quickLinks)
    ? layoutConfig.quickLinks.filter((link: any) => {
        const lbl = String(link?.label || "").trim();
        if (!lbl) return false;
        if (link?.type === "content" && link?.content) return true;
        const lower = lbl.toLocaleLowerCase("tr-TR");
        if (
          lower.includes("iletişim") ||
          lower.includes("iletisim") ||
          lower.includes("contact") ||
          lower.includes("hakkımızda") ||
          lower.includes("hakkimizda") ||
          lower.includes("kurumsal") ||
          lower.includes("about") ||
          lower.includes("portföy") ||
          lower.includes("portfolio") ||
          lower.includes("ilan")
        ) {
          return true;
        }
        const url = String(link?.url || "").trim();
        return Boolean(url && url !== "#");
      })
    : [];

  const hasContactQuickLink = validQuickLinks.some((l: any) => {
    const lower = String(l?.label || "").toLocaleLowerCase("tr-TR");
    return lower.includes("iletişim") || lower.includes("iletisim") || lower.includes("contact");
  });

  const isLoggedIn = Boolean(localStorage.getItem("customer"));

  return (
    <div className="sticky top-0 left-0 w-full z-50 bg-slate-950/95 backdrop-blur-md text-white flex items-center justify-between px-4 sm:px-8 py-1 md:py-1.5 border-b border-slate-800 shadow-2xl">
      <div className="flex items-center gap-3">
        {store.logo_url ? (
          <img
            src={store.logo_url}
            className="h-28 md:h-36 max-w-[320px] md:max-w-[400px] object-contain drop-shadow -my-8 md:-my-10"
            alt={store.name}
          />
        ) : (
          <div className="h-10 w-10 md:h-12 md:w-12 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center shadow-lg">
            <Layout className="h-5 w-5 md:h-6 md:w-6 text-indigo-600" />
          </div>
        )}
        {!store.logo_url && (
          <span className="text-white font-black uppercase tracking-widest text-sm md:text-base drop-shadow-md">
            {store.name}
          </span>
        )}
      </div>

      <div className="hidden md:flex items-center gap-6">
        {validQuickLinks.length > 0 ? (
          validQuickLinks.slice(0, 4).map((link: any, idx: number) => (
            <a
              key={idx}
              href={link.url || "#"}
              onClick={(e) => onLinkClick(e, link)}
              className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
            >
              {link.label}
            </a>
          ))
        ) : (
          <a
            href="#portfolio"
            onClick={(e) => onLinkClick(e, { label: "PORTFÖY", url: "#portfolio" })}
            className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
          >
            {lang === "tr" ? "PORTFÖY" : "PORTFOLIO"}
          </a>
        )}
        {!hasContactQuickLink && (
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "contact" }))
            }
            className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
          >
            {lang === "tr" ? "İLETİŞİM" : "CONTACT"}
          </button>
        )}
        <button
          onClick={onOpenSellModal}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-3.5 py-2 rounded-xl text-[10px] uppercase tracking-wider shadow-lg transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
        >
          <span>{lang === "tr" ? "MÜLKÜNÜ SAT / KİRALA" : "SELL PROPERTY"}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("open-store-overlay-modal", {
                detail: isLoggedIn ? "profile" : "auth",
              })
            )
          }
          className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer ml-1 transition-colors"
        >
          {isLoggedIn
            ? lang === "tr"
              ? "HESABIM & FAVORİLER"
              : "MY ACCOUNT"
            : lang === "tr"
              ? "ÜYE GİRİŞİ"
              : "SIGN IN"}
        </button>
      </div>

      <div className="md:hidden flex items-center gap-2">
        <button
          onClick={onOpenSellModal}
          className="bg-amber-500 text-slate-950 font-black px-2.5 py-1.5 rounded-lg text-[9px] uppercase tracking-tight shadow flex items-center gap-1 active:scale-95 cursor-pointer"
        >
          <span>{lang === "tr" ? "MÜLKÜNÜ SAT / KİRALA" : "SELL / RENT"}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("open-store-overlay-modal", {
                detail: isLoggedIn ? "profile" : "auth",
              })
            )
          }
          className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer"
        >
          {isLoggedIn
            ? lang === "tr"
              ? "HESABIM"
              : "ACCOUNT"
            : lang === "tr"
              ? "GİRİŞ"
              : "SIGN IN"}
        </button>
      </div>
    </div>
  );
};

interface RealEstateHeroSliderProps {
  store: Store;
  banners: RealEstateBannerSlide[];
  activeBannerIndex: number;
  setActiveBannerIndex: (idx: number) => void;
  fallbackTitle: string;
  fallbackSubtitle: string;
}

export const RealEstateHeroSlider: React.FC<RealEstateHeroSliderProps> = ({
  store,
  banners,
  activeBannerIndex,
  setActiveBannerIndex,
  fallbackTitle,
  fallbackSubtitle,
}) => {
  if (!banners || banners.length === 0) return null;
  const activeSlide = banners[activeBannerIndex] || banners[0];
  const rawName =
    (store as any)?.branding?.store_name || (store as any)?.branding?.name || store?.name || "";
  const displayName =
    rawName && !rawName.toLowerCase().includes("lookprice") ? rawName : "Seçkin Emlak";

  return (
    <div className="relative mb-6 sm:mb-8 min-h-[280px] h-[320px] sm:h-[420px] md:h-[500px] w-full overflow-hidden rounded-2xl sm:rounded-3xl shadow-2xl border border-white/10 group">
      {banners.map((slide, idx) => {
        const isActive = activeBannerIndex === idx;
        return (
          <div
            key={`${slide.id}_${idx}`}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
            style={{
              backgroundImage: `url(${slide.image_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: "brightness(1.05) contrast(1.08) saturate(1.1)",
              zIndex: isActive ? 1 : 0,
            }}
          />
        );
      })}
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/15 sm:bg-gradient-to-b sm:from-slate-950/60 sm:via-slate-950/30 sm:to-slate-950/85"
        style={{ zIndex: 2 }}
      />

      {activeSlide && (
        <div
          className={`relative w-full h-full flex items-end sm:items-center px-4 sm:px-8 md:px-16 py-6 sm:py-12 ${
            activeSlide.text_position === "left"
              ? "justify-start text-left"
              : activeSlide.text_position === "right"
                ? "justify-end text-right"
                : "justify-center text-center"
          }`}
          style={{ zIndex: 10 }}
        >
          <div
            className={`max-w-3xl flex flex-col space-y-2.5 sm:space-y-4 ${
              activeSlide.text_position === "left"
                ? "items-start"
                : activeSlide.text_position === "right"
                  ? "items-end"
                  : "items-center"
            }`}
          >
            {activeSlide.show_store_name !== false && (
              <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-slate-950/55 sm:bg-amber-500/20 backdrop-blur-xl px-2.5 py-1 sm:px-4 sm:py-1.5 rounded-full border border-amber-400/40">
                <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
                <span className="text-[10px] sm:text-[12px] font-black text-amber-300 uppercase tracking-widest">
                  {displayName}
                </span>
              </div>
            )}
            <h1 className="text-xl sm:text-3xl md:text-5xl lg:text-6xl font-black text-white uppercase tracking-tight sm:tracking-tighter leading-tight sm:leading-[0.95] drop-shadow-2xl line-clamp-2 sm:line-clamp-3">
              {activeSlide.title || fallbackTitle}
            </h1>
            <p className="text-slate-100 sm:text-slate-200 text-xs sm:text-sm md:text-base font-medium max-w-xl leading-relaxed italic drop-shadow line-clamp-2 sm:line-clamp-3">
              "{activeSlide.subtitle || fallbackSubtitle}"
            </p>
            {activeSlide.button_text && (
              <a
                href={activeSlide.button_link || "#listings-section"}
                className="px-4 py-2 sm:px-8 sm:py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-xl transition-all hover:scale-105"
              >
                {activeSlide.button_text}
              </a>
            )}
          </div>
        </div>
      )}

      {banners.length > 1 && (
        <div className="absolute bottom-3 right-4 sm:bottom-6 sm:right-6 z-20 flex gap-1.5 sm:gap-2">
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveBannerIndex(idx)}
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-300 ${
                idx === activeBannerIndex
                  ? "bg-amber-400 scale-125 shadow-md"
                  : "bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
