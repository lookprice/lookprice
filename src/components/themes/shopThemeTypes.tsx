import React, { useState, useEffect } from "react";
import { Package } from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";
import { normalizeImageUrl } from "../../utils/imageUtils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useVisitorCurrency, CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  isStoreMultilangEnabled,
  isStoreCurrencyConverterEnabled,
  getStoreAllowedCurrencies,
} from "../../utils/storefrontTranslation";

export interface ShopThemeLayoutProps {
  store: StoreInfo | null;
  products: Product[];
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  basket: any[];
  setBasket: (b: any[]) => void;
  basketTotal: number;
  basketSubtotal: number;
  basketShippingTotal: number;
  onCheckout: () => void;
  lang: string;
  t: any;
  customer: any;
  onOpenProfile: (tab?: string) => void;
  onLogout: () => void;
  setShowAboutModal: (s: boolean) => void;
  setShowStoreLocatorModal: (s: boolean) => void;
  setShowAuthModal: (s: boolean) => void;
  theme?: "light" | "dark";
  setTheme?: (t: "light" | "dark") => void;
  onToggleTheme?: () => void;
}

/**
 * Zero-Broken-Image Product / Banner Image component with relative + proxy fallback
 * and clean styled SVG/gradient fallback frame if no image exists.
 */
export const ShopResilientImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: "lazy" | "eager";
  imgStyle?: React.CSSProperties;
}> = ({ src, alt, className = "w-full h-full object-cover", fallbackTitle, loading = "lazy", imgStyle }) => {
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const normalized = src ? normalizeImageUrl(src) || src : "";

  useEffect(() => {
    setStage(0);
  }, [src]);

  if (!normalized || stage === 3) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center p-4 text-center select-none">
        <Package className="w-8 h-8 text-slate-400 dark:text-slate-500 mb-2 shrink-0" />
        {fallbackTitle && (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 line-clamp-2 max-w-[160px]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  let resolvedSrc = normalized;
  if (stage === 1) {
    if (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/") || normalized.startsWith("/uploads/")) {
      const sep = normalized.includes("?") ? "&" : "?";
      resolvedSrc = `${normalized.startsWith("/") ? "" : "/"}${normalized}${sep}r=1`;
    } else if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) {
      resolvedSrc = `/api/proxy-image?url=${encodeURIComponent(normalized)}`;
    }
  } else if (stage === 2 && normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) {
    resolvedSrc = `/api/proxy-image?url=${encodeURIComponent(normalized)}`;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      style={imgStyle}
      className={`${className} object-center mx-auto my-auto block`}
      onError={() => {
        if (stage === 0) {
          if (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/") || normalized.startsWith("/uploads/")) setStage(1);
          else if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) setStage(2);
          else setStage(3);
        } else if (stage === 1) {
          if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) setStage(2);
          else setStage(3);
        } else {
          setStage(3);
        }
      }}
    />
  );
};

export const StoreLogoImage: React.FC<{
  src?: string | null;
  storeName: string;
  accentColor?: string;
  className?: string;
  fallbackClassName?: string;
  fallbackIcon?: React.ReactNode;
}> = ({
  src,
  storeName,
  accentColor = "#4f46e5",
  className = "w-8 h-8 rounded-lg object-contain border border-slate-200 dark:border-slate-800 bg-white",
  fallbackClassName = "w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0",
  fallbackIcon,
}) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const normalized = src ? normalizeImageUrl(src) || src : "";

  useEffect(() => {
    setStage(0);
  }, [src]);

  if (!normalized || stage === 2) {
    return (
      <div
        className={fallbackClassName}
        style={{ backgroundColor: accentColor }}
        aria-label={storeName}
      >
        {fallbackIcon || (storeName || "M").trim().charAt(0).toUpperCase()}
      </div>
    );
  }

  let resolvedSrc = normalized;
  if (stage === 1) {
    if (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/") || normalized.startsWith("/uploads/")) {
      const sep = normalized.includes("?") ? "&" : "?";
      resolvedSrc = `${normalized.startsWith("/") ? "" : "/"}${normalized}${sep}r=1`;
    } else if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) {
      resolvedSrc = `/api/proxy-image?url=${encodeURIComponent(normalized)}`;
    }
  }

  return (
    <img
      src={resolvedSrc}
      alt={storeName}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        setStage((prev) => (prev === 0 ? 1 : 2));
      }}
    />
  );
};

/**
 * Resolves whether the storefront header should display the store name text beside the logo image.
 * Defaults to false when a logo exists so the logo stands alone without redundant duplication.
 */
export function resolveShowHeaderStoreName(store: any): boolean {
  if (!store) return false;
  const branding = store?.branding || {};
  const layout = branding?.page_layout_settings || (store as any)?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || (store as any)?.netflix_config || layout?.netflix_config;
  let nc: any = {};
  if (typeof rawNetflix === "string") {
    try { nc = JSON.parse(rawNetflix); } catch {}
  } else if (rawNetflix && typeof rawNetflix === "object") {
    nc = rawNetflix;
  }
  if (typeof nc.show_header_store_name === "boolean") return nc.show_header_store_name;
  if (typeof branding.show_header_store_name === "boolean") return branding.show_header_store_name;
  if (typeof layout.show_header_store_name === "boolean") return layout.show_header_store_name;
  return false;
}

/**
 * Unified Header Brand renderer across all shopLP themes.
 * When a logo URL loads cleanly, renders only the logo image (unless showStoreNameWithLogo is explicitly true).
 * Falls back to badge + storeName when no logo is set or the logo fails to load.
 */
export const ShopHeaderBrand: React.FC<{
  src?: string | null;
  storeName: string;
  accentColor?: string;
  showStoreNameWithLogo?: boolean;
  logoClassName?: string;
  fallbackClassName?: string;
  nameClassName?: string;
  nameStyle?: React.CSSProperties;
  subtitle?: string;
  subtitleClassName?: string;
  subtitleStyle?: React.CSSProperties;
  fallbackIcon?: React.ReactNode;
}> = ({
  src,
  storeName,
  accentColor = "#4f46e5",
  showStoreNameWithLogo = false,
  logoClassName = "h-9 w-auto max-w-[165px] object-contain",
  fallbackClassName = "w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0",
  nameClassName = "font-bold text-base sm:text-lg tracking-tight whitespace-nowrap",
  nameStyle,
  subtitle,
  subtitleClassName,
  subtitleStyle,
  fallbackIcon,
}) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const normalized = src ? normalizeImageUrl(src) || src : "";

  useEffect(() => {
    setStage(0);
  }, [src]);

  const hasValidLogo = Boolean(normalized) && stage < 2;

  let resolvedSrc = normalized;
  if (stage === 1 && normalized) {
    if (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/") || normalized.startsWith("/uploads/")) {
      const sep = normalized.includes("?") ? "&" : "?";
      resolvedSrc = `${normalized.startsWith("/") ? "" : "/"}${normalized}${sep}r=1`;
    } else if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) {
      resolvedSrc = `/api/proxy-image?url=${encodeURIComponent(normalized)}`;
    }
  }

  return (
    <>
      {hasValidLogo ? (
        <img
          src={resolvedSrc}
          alt={storeName}
          referrerPolicy="no-referrer"
          className={logoClassName}
          onError={() => {
            setStage((prev) => (prev === 0 ? 1 : 2));
          }}
        />
      ) : (
        <div
          className={fallbackClassName}
          style={{ backgroundColor: accentColor }}
          aria-label={storeName}
        >
          {fallbackIcon || (storeName || "M").trim().charAt(0).toUpperCase()}
        </div>
      )}

      {(!hasValidLogo || showStoreNameWithLogo) && (
        subtitle ? (
          <div className="flex flex-col">
            <span className={nameClassName} style={nameStyle}>
              {storeName}
            </span>
            <span className={subtitleClassName} style={subtitleStyle}>
              {subtitle}
            </span>
          </div>
        ) : (
          <span className={nameClassName} style={nameStyle}>
            {storeName}
          </span>
        )
      )}
    </>
  );
};

/**
 * Unified Announcement Bar resolver across all 5 shopLP storefront architectures.
 * Respects operator active/passive toggle in ShopThemeStudio.
 */
export function resolveStoreAnnouncementBar(store: any): { enabled: boolean; text: string } {
  if (!store) return { enabled: false, text: "" };
  const branding = store?.branding || {};
  const layout = branding?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || layout?.netflix_config;
  let nc: any = {};
  if (typeof rawNetflix === "string") {
    try { nc = JSON.parse(rawNetflix); } catch {}
  } else if (rawNetflix && typeof rawNetflix === "object") {
    nc = rawNetflix;
  }

  const rawTheme = branding?.theme_config || layout?.theme_config;
  let tc: any = {};
  if (typeof rawTheme === "string") {
    try { tc = JSON.parse(rawTheme); } catch {}
  } else if (rawTheme && typeof rawTheme === "object") {
    tc = rawTheme;
  }

  // Check explicit toggle priority
  let isEnabled = true;
  if (typeof nc.show_announcement_bar === "boolean") {
    isEnabled = nc.show_announcement_bar;
  } else if (typeof branding.show_announcement_bar === "boolean") {
    isEnabled = branding.show_announcement_bar;
  } else if (typeof layout.show_announcement_bar === "boolean") {
    isEnabled = layout.show_announcement_bar;
  } else if (typeof tc?.announcement_bar?.enabled === "boolean") {
    isEnabled = tc.announcement_bar.enabled;
  }

  const text = String(
    nc.announcement_text ??
      branding.announcement_text ??
      layout.announcement_text ??
      tc?.announcement_bar?.text ??
      ""
  ).trim();

  if (!isEnabled || !text) {
    return { enabled: false, text: "" };
  }
  return { enabled: true, text };
}

export interface ShopHeroBannerSlide {
  id: string;
  image_url: string;
  title?: string;
  subtitle?: string;
  badge_text?: string;
  cta_text?: string;
  cta_link?: string;
  is_active?: boolean;
}

export const DEFAULT_HERO_BRIGHTNESS = 122;
export const DEFAULT_HERO_CONTRAST = 106;
export const DEFAULT_HERO_SCRIM_OPACITY = 25;

export interface ShopHeroConfig {
  enabled: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  ctaText: string;
  hasCustomCtaText: boolean;
  bannerUrl: string;
  banners: ShopHeroBannerSlide[];
  allBanners: ShopHeroBannerSlide[];
  hasExplicitMultiBanners: boolean;
  autoplayIntervalSec: number;
  showArrows: boolean;
  showDots: boolean;
  bannerBrightness: number;
  bannerContrast: number;
  bannerScrimOpacity: number;
}

export function clampHeroNumeric(raw: any, fallback: number, min: number, max: number): number {
  if (raw === undefined || raw === null || String(raw).trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function buildBannerImageFilterStyle(
  heroConfig: Pick<ShopHeroConfig, "bannerBrightness" | "bannerContrast">
): React.CSSProperties {
  const b = (clampHeroNumeric(heroConfig?.bannerBrightness, DEFAULT_HERO_BRIGHTNESS, 75, 155) / 100).toFixed(2);
  const c = (clampHeroNumeric(heroConfig?.bannerContrast, DEFAULT_HERO_CONTRAST, 80, 140) / 100).toFixed(2);
  return {
    filter: `brightness(${b}) contrast(${c})`,
  };
}

function parseRawHeroBanners(raw: any): ShopHeroBannerSlide[] {
  let list: any[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  const seen = new Set<string>();
  return list
    .map((item, idx): ShopHeroBannerSlide | null => {
      if (typeof item === "string") {
        const cleanUrl = normalizeImageUrl(item.trim()) || item.trim();
        if (!cleanUrl) return null;
        return {
          id: `banner_${idx + 1}`,
          image_url: cleanUrl,
          is_active: true,
        };
      }
      if (!item || typeof item !== "object") return null;
      const rawUrl = String(item.image_url || item.url || item.image || "").trim();
      const cleanUrl = rawUrl ? normalizeImageUrl(rawUrl) || rawUrl : "";
      if (!cleanUrl) return null;
      let id = String(item.id || `banner_${idx + 1}`).trim() || `banner_${idx + 1}`;
      while (seen.has(id)) {
        id = `${id}_${idx}`;
      }
      seen.add(id);
      return {
        id,
        image_url: cleanUrl,
        title: typeof item.title === "string" ? item.title : "",
        subtitle: typeof item.subtitle === "string" ? item.subtitle : "",
        badge_text: typeof item.badge_text === "string" ? item.badge_text : "",
        cta_text: typeof item.cta_text === "string" ? item.cta_text : "",
        cta_link: typeof item.cta_link === "string" ? item.cta_link : "",
        is_active: item.is_active !== false,
      };
    })
    .filter((b): b is ShopHeroBannerSlide => Boolean(b));
}

/**
 * Unified Hero & Banner configuration resolver across all 6 shopLP storefront architectures.
 * Eliminates hardcoded "Kapsül Koleksiyon" / "Sezon Seçkisi" / repetitive storeName spam
 * and supports both single hero images and multi-banner slides.
 */
export function resolveStoreHeroConfig(store: any, lang: string = "tr"): ShopHeroConfig {
  const isTr = lang === "tr";
  const branding = store?.branding || {};
  const layout = branding?.page_layout_settings || (store as any)?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || (store as any)?.netflix_config || layout?.netflix_config;
  let nc: any = {};
  if (typeof rawNetflix === "string") {
    try { nc = JSON.parse(rawNetflix); } catch {}
  } else if (rawNetflix && typeof rawNetflix === "object") {
    nc = rawNetflix;
  }

  let enabled = true;
  if (typeof nc.hero_enabled === "boolean") {
    enabled = nc.hero_enabled;
  } else if (typeof branding.show_hero_banner === "boolean") {
    enabled = branding.show_hero_banner;
  } else if (typeof layout.show_hero_banner === "boolean") {
    enabled = layout.show_hero_banner;
  }

  const badgeText = String(
    nc.hero_badge_text ?? branding.hero_badge_text ?? layout.hero_badge_text ?? ""
  ).trim();

  const title = String(
    nc.hero_title ?? branding.hero_title ?? layout.hero_title ?? ""
  ).trim();

  const subtitle = String(
    nc.hero_subtitle ??
      nc.hero_default_description ??
      branding.hero_subtitle ??
      layout.hero_subtitle ??
      ""
  ).trim();

  const rawCta = String(
    nc.hero_cta_text ?? branding.hero_cta_text ?? layout.hero_cta_text ?? ""
  ).trim();
  const hasCustomCtaText = Boolean(rawCta);
  const ctaText = rawCta || (isTr ? "Ürünleri Keşfet" : "Explore Products");

  const rawBannerCandidates =
    nc.hero_banners ??
    branding.hero_banners ??
    layout.hero_banners ??
    store?.hero_banners;
  const allBanners = parseRawHeroBanners(rawBannerCandidates);
  const banners = allBanners.filter((b) => b.is_active !== false && Boolean(b.image_url));

  const fallbackSingleUrl = String(
    nc.hero_banner_url || branding.hero_banner_url || branding.hero_image_url || store?.hero_image_url || ""
  ).trim();
  const normalizedFallbackSingle = fallbackSingleUrl
    ? normalizeImageUrl(fallbackSingleUrl) || fallbackSingleUrl
    : "";
  const bannerUrl = banners[0]?.image_url || normalizedFallbackSingle;

  const rawInterval = nc.hero_autoplay_interval ?? branding.hero_autoplay_interval ?? layout.hero_autoplay_interval;
  const parsedInterval =
    rawInterval !== undefined && rawInterval !== null && String(rawInterval).trim() !== ""
      ? Number(rawInterval)
      : 6;
  const autoplayIntervalSec =
    Number.isFinite(parsedInterval) && parsedInterval >= 0 ? parsedInterval : 6;

  const bannerBrightness = clampHeroNumeric(
    nc.hero_brightness ?? branding.hero_brightness ?? layout.hero_brightness,
    DEFAULT_HERO_BRIGHTNESS,
    75,
    155
  );
  const bannerContrast = clampHeroNumeric(
    nc.hero_contrast ?? branding.hero_contrast ?? layout.hero_contrast,
    DEFAULT_HERO_CONTRAST,
    80,
    140
  );
  const bannerScrimOpacity = clampHeroNumeric(
    nc.hero_overlay_opacity ?? branding.hero_overlay_opacity ?? layout.hero_overlay_opacity,
    DEFAULT_HERO_SCRIM_OPACITY,
    0,
    85
  );

  return {
    enabled,
    badgeText,
    title,
    subtitle,
    ctaText,
    hasCustomCtaText,
    bannerUrl,
    banners,
    allBanners,
    hasExplicitMultiBanners: banners.length > 0,
    autoplayIntervalSec,
    showArrows: nc.hero_show_arrows !== false,
    showDots: nc.hero_show_dots !== false,
    bannerBrightness,
    bannerContrast,
    bannerScrimOpacity,
  };
}

export function hasStoreWhatsAppSupport(store: any): boolean {
  if (!store) return false;
  const isDemo = store?.branding?.is_demo || store?.slug?.includes("demo");
  if (isDemo) return false;
  const enabled =
    store?.branding?.whatsapp_widget_enabled !== false &&
    store?.whatsapp_widget_enabled !== false;
  const rawWa = String(
    store?.whatsapp_number ||
      store?.branding?.whatsapp_number ||
      store?.phone ||
      store?.branding?.phone ||
      ""
  ).replace(/\D/g, "");
  return enabled && rawWa.length >= 7;
}

export function triggerStoreWhatsAppSupport() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-store-whatsapp-support"));
  }
}

export function triggerStoreOrderTracking() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }));
  }
}

/**
 * Compact inline opt-in Language & Currency controls for mobile/desktop storefront headers.
 * Renders nothing if store has disabled both features (zero overhead / zero clutter).
 */
export const InlineOptInLocaleControls: React.FC<{ store: any; compact?: boolean }> = ({
  store,
  compact = false,
}) => {
  const { lang, setLang } = useLanguage();
  const multilangEnabled = isStoreMultilangEnabled(store);
  const currencyEnabled = isStoreCurrencyConverterEnabled(store);
  const allowedCurrencies = getStoreAllowedCurrencies(store);
  const { displayCurrency, setDisplayCurrency } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    store?.currency_rates || store?.branding?.currency_rates
  );

  if (!multilangEnabled && !currencyEnabled) return null;

  return (
    <div className="flex items-center gap-1.5 text-xs font-medium shrink-0">
      {multilangEnabled && (
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
          {(["tr", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                lang === l
                  ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      )}

      {currencyEnabled && (
        <select
          aria-label="Currency"
          value={displayCurrency}
          onChange={(e) => setDisplayCurrency(e.target.value as any)}
          className={`${
            compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"
          } bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg font-bold outline-none cursor-pointer`}
        >
          {allowedCurrencies.map((c) => (
            <option key={c} value={c}>
              {CURRENCY_SYMBOLS[c]} {c}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
