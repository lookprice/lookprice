import React, { useState } from "react";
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
  if (stage === 1 && (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/"))) {
    resolvedSrc = `${typeof window !== "undefined" ? window.location.origin : ""}${normalized.startsWith("/") ? "" : "/"}${normalized}`;
  } else if (stage === 2 && normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) {
    resolvedSrc = `/api/proxy-image?url=${encodeURIComponent(normalized)}`;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (stage === 0) {
          if (normalized.startsWith("/api/storage/") || normalized.startsWith("uploads/")) setStage(1);
          else if (normalized.startsWith("http") && !normalized.includes("/api/proxy-image")) setStage(2);
          else setStage(3);
        } else if (stage === 1) {
          if (normalized.startsWith("http")) setStage(2);
          else setStage(3);
        } else {
          setStage(3);
        }
      }}
    />
  );
};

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
