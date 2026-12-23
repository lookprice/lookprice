export interface TaxGuardInvoiceLike {
  is_tax_inclusive?: boolean | null;
  total_amount?: number | string | null;
  tax_amount?: number | string | null;
  grand_total?: number | string | null;
}

export interface TaxGuardItemLike {
  quantity?: number | string | null;
  unit_price?: number | string | null;
  tax_rate?: number | string | null;
  vat_rate?: number | string | null;
  vat_percent?: number | string | null;
  kdv_rate?: number | string | null;
  tax_amount?: number | string | null;
  total_price?: number | string | null;
  discount_amount?: number | string | null;
  discount?: number | string | null;
}

export interface EffectiveTaxInclusiveResult {
  effectiveIsTaxInclusive: boolean;
  wasCorrectedFromDoubleStrip: boolean;
  sumRawLines: number;
  sumIfNetGross: number;
  invMatrah: number;
  invGrand: number;
}

function parseLocaleNum(val: any, fallback = 0): number {
  if (val === null || val === undefined || val === "") return fallback;
  const parsed = Number(String(val).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Deterministically guards against double VAT deduction when an invoice header has
 * `is_tax_inclusive = true` even though its line `unit_price` values are ALREADY
 * VAT-exclusive net Matrah prices (e.g. legacy marketplace-synced invoices).
 *
 * Returns `effectiveIsTaxInclusive = false` ONLY when:
 * 1. Header has distinct Matrah (`total_amount`) and Grand Total (`grand_total`) with VAT > 0.05
 * 2. Sum of raw line amounts (`qty * unit_price - discount`) matches header `total_amount` (Matrah)
 * 3. Adding each line's VAT rate (`rawLine * (1 + taxRate / 100)`) matches header `grand_total`
 * 4. Raw line sum is decisively closer to Matrah than to Grand Total (`distToMatrah * 2 < distToGrand`)
 */
export function resolveEffectiveTaxInclusive(
  invoice: TaxGuardInvoiceLike | null | undefined,
  items: TaxGuardItemLike[] | null | undefined
): EffectiveTaxInclusiveResult {
  const rawIsTaxInclusive = Boolean(invoice?.is_tax_inclusive);
  const invMatrah = parseLocaleNum(invoice?.total_amount, 0);
  const invGrand = parseLocaleNum(invoice?.grand_total, 0);

  if (!rawIsTaxInclusive || !Array.isArray(items) || items.length === 0) {
    return {
      effectiveIsTaxInclusive: rawIsTaxInclusive,
      wasCorrectedFromDoubleStrip: false,
      sumRawLines: 0,
      sumIfNetGross: 0,
      invMatrah,
      invGrand,
    };
  }

  let sumRawLines = 0;
  let sumIfNetGross = 0;
  let hasPositiveVatLine = false;

  for (const item of items) {
    const qty = parseLocaleNum(item.quantity, 1) || 1;
    const price = parseLocaleNum(item.unit_price, 0);
    const disc = parseLocaleNum(item.discount_amount ?? item.discount, 0);
    const taxRate = parseLocaleNum(
      item.tax_rate ?? item.vat_rate ?? item.vat_percent ?? item.kdv_rate,
      0
    );
    const rawLine = qty * price - disc;
    sumRawLines += rawLine;
    sumIfNetGross += rawLine * (1 + taxRate / 100);
    if (taxRate > 0) hasPositiveVatLine = true;
  }

  const hasDistinctHeaderTax =
    invGrand > 0 && invMatrah > 0 && Math.abs(invGrand - invMatrah) > 0.05;

  if (!hasDistinctHeaderTax || !hasPositiveVatLine) {
    return {
      effectiveIsTaxInclusive: true,
      wasCorrectedFromDoubleStrip: false,
      sumRawLines,
      sumIfNetGross,
      invMatrah,
      invGrand,
    };
  }

  const tolMatrah = Math.max(0.2, items.length * 0.05);
  const tolGross = Math.max(0.3, items.length * 0.08);
  const distToMatrah = Math.abs(sumRawLines - invMatrah);
  const distToGrand = Math.abs(sumRawLines - invGrand);
  const distIfNetGrossToGrand = Math.abs(sumIfNetGross - invGrand);

  const itemsAreAlreadyNetMatrah =
    distToMatrah <= tolMatrah &&
    distIfNetGrossToGrand <= tolGross &&
    distToMatrah * 2 < distToGrand;

  if (itemsAreAlreadyNetMatrah) {
    return {
      effectiveIsTaxInclusive: false,
      wasCorrectedFromDoubleStrip: true,
      sumRawLines,
      sumIfNetGross,
      invMatrah,
      invGrand,
    };
  }

  return {
    effectiveIsTaxInclusive: true,
    wasCorrectedFromDoubleStrip: false,
    sumRawLines,
    sumIfNetGross,
    invMatrah,
    invGrand,
  };
}
