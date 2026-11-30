import { useState, useEffect, useCallback } from "react";

export type SupportedCurrency = "TRY" | "USD" | "EUR" | "GBP";

export const CURRENCY_SYMBOLS: Record<string, string> = {
  TRY: "₺",
  TL: "₺",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

// Default fallback TCMB ForexBuying rates (1 Unit in TRY)
const FALLBACK_TRY_RATES: Record<string, number> = {
  TRY: 1,
  TL: 1,
  USD: 36.2,
  EUR: 39.4,
  GBP: 46.1,
};

let cachedTryRates: Record<string, number> = { ...FALLBACK_TRY_RATES };

export function normalizeCurrencyCode(code?: string | null): SupportedCurrency {
  const clean = String(code || "TRY").trim().toUpperCase();
  if (clean === "TL" || clean === "₺" || clean === "TRY") return "TRY";
  if (clean === "USD" || clean === "$") return "USD";
  if (clean === "EUR" || clean === "€") return "EUR";
  if (clean === "GBP" || clean === "£") return "GBP";
  return "TRY";
}

export function updateCachedTryRates(storeRates?: any) {
  if (!storeRates) return;
  let parsed = storeRates;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return;
    }
  }
  if (parsed && typeof parsed === "object") {
    if (Number(parsed.USD) > 0) cachedTryRates.USD = Number(parsed.USD);
    if (Number(parsed.EUR) > 0) cachedTryRates.EUR = Number(parsed.EUR);
    if (Number(parsed.GBP) > 0) cachedTryRates.GBP = Number(parsed.GBP);
  }
}

export function getSyncExchangeRate(
  from?: string | null,
  to?: string | null,
  storeRates?: any
): number {
  const fromCode = normalizeCurrencyCode(from);
  const toCode = normalizeCurrencyCode(to);
  if (fromCode === toCode) return 1;
  if (storeRates) updateCachedTryRates(storeRates);

  const fromInTry = cachedTryRates[fromCode] || FALLBACK_TRY_RATES[fromCode] || 1;
  const toInTry = cachedTryRates[toCode] || FALLBACK_TRY_RATES[toCode] || 1;
  if (toInTry <= 0) return 1;
  return fromInTry / toInTry;
}

export function convertCurrencySync(
  amount: number,
  from?: string | null,
  to?: string | null,
  storeRates?: any
): number {
  const num = Number(amount) || 0;
  if (num === 0) return 0;
  const rate = getSyncExchangeRate(from, to, storeRates);
  return num * rate;
}

export async function getExchangeRate(from: string, to: string): Promise<number> {
  const fromCode = normalizeCurrencyCode(from);
  const toCode = normalizeCurrencyCode(to);
  if (fromCode === toCode) return 1;
  try {
    const response = await fetch(
      `https://api.frankfurter.app/latest?from=${fromCode}&to=${toCode}`
    );
    if (!response.ok) return getSyncExchangeRate(fromCode, toCode);
    const data = await response.json();
    const liveRate = Number(data?.rates?.[toCode]);
    if (liveRate > 0) {
      if (toCode === "TRY") {
        cachedTryRates[fromCode] = liveRate;
      }
      return liveRate;
    }
    return getSyncExchangeRate(fromCode, toCode);
  } catch {
    return getSyncExchangeRate(fromCode, toCode);
  }
}

const VISITOR_CURRENCY_KEY = "visitor_display_currency";

export function getVisitorCurrency(fallback?: string): SupportedCurrency {
  if (typeof window === "undefined") return normalizeCurrencyCode(fallback);
  const saved = localStorage.getItem(VISITOR_CURRENCY_KEY);
  if (saved) return normalizeCurrencyCode(saved);
  return normalizeCurrencyCode(fallback);
}

export function setVisitorCurrency(currency: SupportedCurrency) {
  if (typeof window === "undefined") return;
  const norm = normalizeCurrencyCode(currency);
  localStorage.setItem(VISITOR_CURRENCY_KEY, norm);
  window.dispatchEvent(
    new CustomEvent("visitor-currency-changed", { detail: norm })
  );
}

export function useVisitorCurrency(defaultCurrency?: string, storeRates?: any) {
  if (storeRates) updateCachedTryRates(storeRates);
  const [displayCurrency, setDisplayCurrencyState] = useState<SupportedCurrency>(() =>
    getVisitorCurrency(defaultCurrency)
  );

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(VISITOR_CURRENCY_KEY) : null;
    if (!saved && defaultCurrency) {
      setDisplayCurrencyState(normalizeCurrencyCode(defaultCurrency));
    }
  }, [defaultCurrency]);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<SupportedCurrency>;
      if (custom.detail) {
        setDisplayCurrencyState(normalizeCurrencyCode(custom.detail));
      }
    };
    window.addEventListener("visitor-currency-changed", handler);
    return () => window.removeEventListener("visitor-currency-changed", handler);
  }, []);

  const changeCurrency = useCallback((next: SupportedCurrency) => {
    const norm = normalizeCurrencyCode(next);
    setDisplayCurrencyState(norm);
    setVisitorCurrency(norm);
  }, []);

  const convertPrice = useCallback(
    (amount: number, sourceCurrency?: string | null) => {
      return convertCurrencySync(
        amount,
        sourceCurrency || defaultCurrency || "TRY",
        displayCurrency,
        storeRates
      );
    },
    [displayCurrency, defaultCurrency, storeRates]
  );

  const formatConvertedPrice = useCallback(
    (amount: number, sourceCurrency?: string | null, isPortfolio = false) => {
      const val = convertPrice(amount, sourceCurrency);
      const symbol = CURRENCY_SYMBOLS[displayCurrency] || displayCurrency;
      const decimals = isPortfolio ? 0 : 2;
      return `${symbol}${val.toLocaleString("tr-TR", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    },
    [convertPrice, displayCurrency]
  );

  return {
    displayCurrency,
    setDisplayCurrency: changeCurrency,
    convertPrice,
    formatConvertedPrice,
    symbol: CURRENCY_SYMBOLS[displayCurrency] || displayCurrency,
  };
}

// Recently Viewed Products helper (Item 7)
export function recordRecentlyViewedProduct(storeId: number | string | undefined, product: any) {
  if (typeof window === "undefined" || !storeId || !product?.id) return;
  try {
    const key = `recently_viewed_${storeId}`;
    const raw = localStorage.getItem(key);
    const list: any[] = raw ? JSON.parse(raw) : [];
    const entry = {
      id: product.id,
      barcode: product.barcode,
      name: product.name,
      price: Number(product.price) || 0,
      currency: product.currency || "TRY",
      image_url: product.image_url || (Array.isArray(product.images) ? product.images[0] : ""),
      category: product.category || "",
      type: product.type || "",
      viewedAt: Date.now(),
    };
    const filtered = list.filter((item) => String(item.id) !== String(product.id));
    const next = [entry, ...filtered].slice(0, 12);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}

export function getRecentlyViewedProducts(storeId: number | string | undefined, excludeProductId?: number | string): any[] {
  if (typeof window === "undefined" || !storeId) return [];
  try {
    const key = `recently_viewed_${storeId}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const list: any[] = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return excludeProductId
      ? list.filter((item) => String(item.id) !== String(excludeProductId))
      : list;
  } catch {
    return [];
  }
}
