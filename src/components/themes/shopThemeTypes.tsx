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
}> = ({ src, alt, className = "w-full h-full object-cover", fallbackTitle, loading = "lazy" }) => {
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

/**
 * Unified Hero & Banner text configuration resolver across all 5 shopLP storefront architectures.
 * Eliminates hardcoded "Kapsül Koleksiyon" / "Sezon Seçkisi" / repetitive storeName spam.
 */
export function resolveStoreHeroConfig(store: any, lang: string = "tr"): {
  enabled: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  ctaText: string;
  bannerUrl: string;
} {
  const isTr = lang === "tr";
  const branding = store?.branding || {};
  const layout = branding?.page_layout_settings || {};
  const rawNetflix = branding?.netflix_config || layout?.netflix_config;
  let nc: any = {};
  if (typeof rawNetflix === "string") {
    try { nc = JSON.parse(rawNetflix); } catch {}
  } else if (rawNetflix && typeof rawNetflix === "object") {
    nc = rawNetflix;
  }

  let enabled = true;
  if (typeof nc.hero_enabled === "boolean") {
    enabled = nc.hero_enabled;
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
      store?.description ??
      ""
  ).trim();

  const ctaText =
    String(nc.hero_cta_text ?? branding.hero_cta_text ?? layout.hero_cta_text ?? "").trim() ||
    (isTr ? "Ürünleri Keşfet" : "Explore Products");

  const bannerUrl = String(
    nc.hero_banner_url || branding.hero_banner_url || store?.hero_image_url || ""
  ).trim();

  return {
    enabled,
    badgeText,
    title,
    subtitle,
    ctaText,
    bannerUrl,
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
