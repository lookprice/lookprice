export type SupportedCurrency = "TRY" | "USD" | "EUR" | "GBP";

export const CORE_POS_CURRENCIES: SupportedCurrency[] = ["TRY", "USD", "EUR", "GBP"];

const FALLBACK_TRY_PER_UNIT: Record<string, number> = {
  TRY: 1,
  TL: 1,
  USD: 38.0,
  EUR: 41.0,
  GBP: 49.0,
};

export function normalizeCurrencyCode(raw?: string | null): string {
  const token = String(raw || "TRY").trim().toUpperCase();
  if (token === "TL" || token === "₺" || token === "TRL") return "TRY";
  if (token === "$") return "USD";
  if (token === "€") return "EUR";
  if (token === "£") return "GBP";
  return token || "TRY";
}

export function getTryPerUnit(currency: string, rates?: Record<string, any> | null): number {
  const code = normalizeCurrencyCode(currency);
  if (code === "TRY") return 1;
  if (rates && typeof rates === "object") {
    const rawVal = rates[code] ?? rates[code.toLowerCase()];
    const parsed = parseFloat(String(rawVal ?? "").replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return FALLBACK_TRY_PER_UNIT[code] || 1;
}

export interface CurrencyConversionResult {
  baseCurrency: string;
  paymentCurrency: string;
  isSameCurrency: boolean;
  /**
   * Human-friendly rate shown to operator / customer:
   * - If base=USD, pay=TRY => mode='multiply', displayRate=38.50 ("1 USD = 38.50 TRY")
   * - If base=TRY, pay=USD => mode='divide',   displayRate=38.50 ("1 USD = 38.50 TRY")
   * - If base=USD, pay=GBP => mode='divide',   displayRate=1.2727 ("1 GBP = 1.2727 USD")
   */
  quoteMode: "multiply" | "divide";
  quoteLeftCode: string;
  quoteRightCode: string;
  defaultDisplayRate: number;
  activeDisplayRate: number;
  /** Converted payable total in paymentCurrency (rounded to 2 decimals) */
  convertedAmount: number;
  /**
   * Accounting exchange rate stored in DB such that:
   * convertedAmount * accountingBasePerPay ≈ baseAmount
   */
  accountingBasePerPay: number;
}

export function computeCurrencyConversion(params: {
  baseAmount: number;
  baseCurrency: string;
  paymentCurrency: string;
  rates?: Record<string, any> | null;
  customDisplayRate?: number | string | null;
}): CurrencyConversionResult {
  const baseCurr = normalizeCurrencyCode(params.baseCurrency);
  const payCurr = normalizeCurrencyCode(params.paymentCurrency);
  const safeBaseAmount = Number.isFinite(Number(params.baseAmount)) ? Number(params.baseAmount) : 0;

  if (baseCurr === payCurr) {
    const rounded = Math.round(safeBaseAmount * 100) / 100;
    return {
      baseCurrency: baseCurr,
      paymentCurrency: payCurr,
      isSameCurrency: true,
      quoteMode: "multiply",
      quoteLeftCode: baseCurr,
      quoteRightCode: payCurr,
      defaultDisplayRate: 1,
      activeDisplayRate: 1,
      convertedAmount: rounded,
      accountingBasePerPay: 1,
    };
  }

  const baseTry = getTryPerUnit(baseCurr, params.rates);
  const payTry = getTryPerUnit(payCurr, params.rates);

  // When paying in TRY for a foreign-base store (e.g. USD -> TRY), show "1 USD = 38.50 TRY" and multiply.
  // Otherwise (e.g. TRY -> USD or USD -> GBP), show "1 PAY = X BASE" and divide.
  const quoteMode: "multiply" | "divide" = payCurr === "TRY" ? "multiply" : "divide";
  const quoteLeftCode = quoteMode === "multiply" ? baseCurr : payCurr;
  const quoteRightCode = quoteMode === "multiply" ? payCurr : baseCurr;

  const rawDefaultDisplayRate =
    quoteMode === "multiply"
      ? baseTry / payTry // e.g., 38.50 / 1 = 38.50
      : payTry / baseTry; // e.g., 38.50 / 1 = 38.50 or 49 / 38.5 = 1.2727

  const defaultDisplayRate = Math.round(rawDefaultDisplayRate * 10000) / 10000;

  let activeDisplayRate = defaultDisplayRate;
  if (params.customDisplayRate !== undefined && params.customDisplayRate !== null && String(params.customDisplayRate).trim() !== "") {
    const parsed = parseFloat(String(params.customDisplayRate).replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) {
      activeDisplayRate = parsed;
    }
  }

  const rawConverted =
    quoteMode === "multiply"
      ? safeBaseAmount * activeDisplayRate
      : activeDisplayRate > 0
      ? safeBaseAmount / activeDisplayRate
      : safeBaseAmount;

  const convertedAmount = Math.round(rawConverted * 100) / 100;

  // Accounting rate satisfies: convertedAmount * accountingBasePerPay === baseAmount
  const accountingBasePerPay =
    quoteMode === "multiply"
      ? activeDisplayRate > 0
        ? Number((1 / activeDisplayRate).toFixed(6))
        : 1
      : Number(activeDisplayRate.toFixed(6));

  return {
    baseCurrency: baseCurr,
    paymentCurrency: payCurr,
    isSameCurrency: false,
    quoteMode,
    quoteLeftCode,
    quoteRightCode,
    defaultDisplayRate,
    activeDisplayRate,
    convertedAmount,
    accountingBasePerPay,
  };
}
