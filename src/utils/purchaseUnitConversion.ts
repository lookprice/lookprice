export const STANDARD_INVOICE_UNITS: Array<{ value: string; labelTr: string; labelEn: string }> = [
  { value: 'Adet', labelTr: 'Adet', labelEn: 'Pcs' },
  { value: 'Paket', labelTr: 'Paket', labelEn: 'Pack' },
  { value: 'Koli', labelTr: 'Koli', labelEn: 'Case' },
  { value: 'Kutu', labelTr: 'Kutu', labelEn: 'Box' },
  { value: 'Şişe', labelTr: 'Şişe', labelEn: 'Bottle' },
  { value: 'Kasa', labelTr: 'Kasa', labelEn: 'Crate' },
  { value: 'Teneke', labelTr: 'Teneke', labelEn: 'Tin' },
  { value: 'Çuval', labelTr: 'Çuval', labelEn: 'Sack' },
  { value: 'Bidon', labelTr: 'Bidon', labelEn: 'Canister' },
  { value: 'Kg', labelTr: 'Kg (Kilogram)', labelEn: 'Kg' },
  { value: 'Gr', labelTr: 'Gr (Gram)', labelEn: 'Gr' },
  { value: 'Lt', labelTr: 'Lt (Litre)', labelEn: 'Lt' },
  { value: 'Ml', labelTr: 'Ml (Mililitre)', labelEn: 'Ml' },
  { value: 'Porsiyon', labelTr: 'Porsiyon', labelEn: 'Portion' },
  { value: 'Metre', labelTr: 'Metre', labelEn: 'Meter' },
];

export const STANDARD_SYSTEM_UNITS: Array<{ value: string; labelTr: string; labelEn: string }> = [
  { value: 'Adet', labelTr: 'Adet', labelEn: 'Pcs' },
  { value: 'Gr', labelTr: 'Gr (Gram)', labelEn: 'Gr' },
  { value: 'Kg', labelTr: 'Kg (Kilogram)', labelEn: 'Kg' },
  { value: 'Ml', labelTr: 'Ml (Mililitre)', labelEn: 'Ml' },
  { value: 'Lt', labelTr: 'Lt (Litre)', labelEn: 'Lt' },
  { value: 'Porsiyon', labelTr: 'Porsiyon', labelEn: 'Portion' },
  { value: 'Paket', labelTr: 'Paket', labelEn: 'Pack' },
  { value: 'Koli', labelTr: 'Koli', labelEn: 'Case' },
  { value: 'Kutu', labelTr: 'Kutu', labelEn: 'Box' },
  { value: 'Şişe', labelTr: 'Şişe', labelEn: 'Bottle' },
  { value: 'Metre', labelTr: 'Metre', labelEn: 'Meter' },
];

const UNIT_ALIAS_MAP: Record<string, string> = {
  c62: 'Adet',
  ni: 'Adet',
  ad: 'Adet',
  adt: 'Adet',
  adet: 'Adet',
  pcs: 'Adet',
  piece: 'Adet',
  pieces: 'Adet',
  ea: 'Adet',
  unit: 'Adet',
  h87: 'Adet',
  kgm: 'Kg',
  kg: 'Kg',
  kilogram: 'Kg',
  kilo: 'Kg',
  grm: 'Gr',
  gr: 'Gr',
  g: 'Gr',
  gram: 'Gr',
  ltr: 'Lt',
  lt: 'Lt',
  l: 'Lt',
  litre: 'Lt',
  liter: 'Lt',
  mlt: 'Ml',
  ml: 'Ml',
  mililitre: 'Ml',
  milliliter: 'Ml',
  cc: 'Ml',
  pa: 'Paket',
  pk: 'Paket',
  pak: 'Paket',
  paket: 'Paket',
  pack: 'Paket',
  bx: 'Koli',
  cs: 'Koli',
  ct: 'Koli',
  koli: 'Koli',
  case: 'Koli',
  carton: 'Koli',
  kutu: 'Kutu',
  box: 'Kutu',
  bo: 'Şişe',
  bt: 'Şişe',
  sise: 'Şişe',
  'şişe': 'Şişe',
  bottle: 'Şişe',
  kasa: 'Kasa',
  cr: 'Kasa',
  crate: 'Kasa',
  teneke: 'Teneke',
  cn: 'Teneke',
  can: 'Teneke',
  cuval: 'Çuval',
  'çuval': 'Çuval',
  bg: 'Çuval',
  sack: 'Çuval',
  bidon: 'Bidon',
  porsiyon: 'Porsiyon',
  portion: 'Porsiyon',
  pr: 'Porsiyon',
  mtr: 'Metre',
  m: 'Metre',
  metre: 'Metre',
  meter: 'Metre',
};

export function normalizeUnitLabel(raw?: string | null, fallback: string = 'Adet'): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLocaleLowerCase('tr-TR');
  return UNIT_ALIAS_MAP[lower] || trimmed;
}

export function parseDecimalInput(val: any): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const str = String(val ?? '').trim().replace(',', '.');
  if (!str) return 0;
  const n = Number(str);
  return Number.isFinite(n) ? n : 0;
}

export function formatCleanNumber(n: number, maxDecimals: number = 4): string {
  if (!Number.isFinite(n) || n <= 0) return '';
  const rounded = Number(n.toFixed(maxDecimals));
  return String(rounded);
}

/**
 * Extracts explicit multipack size from product descriptions such as:
 * "HEDİYEM 0,33LT PET 12'Lİ", "24'lü Bira", "12x330ml", "6 li Paket"
 */
export function extractPackMultiplierFromName(productName?: string | null): number | null {
  const name = String(productName || '').trim();
  if (!name) return null;

  // 1) "12'li", "24'lü", "6'lı", "12 li", "24 lü", "12'Lİ"
  const turkishPackMatch = name.match(/(?:^|[\s(,/.-])(\d{1,3})\s*['’]?\s*(?:l[iıuüİ]|L[IİUÜ])(?=$|[\s),.;:/-])/) ;
  if (turkishPackMatch) {
    const n = Number(turkishPackMatch[1]);
    if (n >= 2 && n <= 500) return n;
  }

  // 2) "12x330ml", "24 x 0,33lt", "6x1lt"
  const crossPackMatch = name.match(/(?:^|[\s(,/.-])(\d{1,3})\s*[x×*]\s*\d+(?:[.,]\d+)?\s*(?:ml|lt|l|cl|cc|gr|g|kg|ad|adet)?(?=$|[\s),.;:/-])/i);
  if (crossPackMatch) {
    const n = Number(crossPackMatch[1]);
    if (n >= 2 && n <= 500) return n;
  }

  return null;
}

/**
 * Returns deterministic physical conversion factors (Kg->Gr = 1000, Lt->Ml = 1000, etc.)
 */
export function getExactPhysicalConversionFactor(invoiceUnit?: string | null, systemUnit?: string | null): number | null {
  const inv = normalizeUnitLabel(invoiceUnit, '');
  const sys = normalizeUnitLabel(systemUnit, '');
  if (!inv || !sys) return null;
  if (inv === sys) return 1;
  if (inv === 'Kg' && sys === 'Gr') return 1000;
  if (inv === 'Gr' && sys === 'Kg') return 0.001;
  if (inv === 'Lt' && sys === 'Ml') return 1000;
  if (inv === 'Ml' && sys === 'Lt') return 0.001;
  return null;
}

export function deriveConversionFactor(
  invoiceQtyRaw: any,
  systemQtyRaw: any,
  explicitFactorRaw?: any
): number {
  const invQty = parseDecimalInput(invoiceQtyRaw);
  const sysQty = parseDecimalInput(systemQtyRaw);
  if (sysQty > 0 && invQty > 0) {
    return Number((sysQty / invQty).toFixed(4));
  }
  const exp = parseDecimalInput(explicitFactorRaw);
  if (exp > 0) return exp;
  return 1;
}

export function computeSystemUnitCost(params: {
  quantity: any;
  system_quantity?: any;
  unit_price: any;
  tax_rate?: any;
  total_price?: any;
  isTaxInclusive?: boolean;
  is_excluded?: boolean;
}) {
  if (params.is_excluded) {
    return { qty: 0, sysQty: 0, factor: 1, lineExcl: 0, unitCostExcl: 0 };
  }
  const qty = parseDecimalInput(params.quantity);
  const rawSysQty = parseDecimalInput(params.system_quantity);
  const sysQty = rawSysQty > 0 ? rawSysQty : qty;
  const factor = qty > 0 && sysQty > 0 ? Number((sysQty / qty).toFixed(4)) : 1;

  const up = parseDecimalInput(params.unit_price);
  const tr = parseDecimalInput(params.tax_rate);
  const storedTotalExcl = params.total_price != null ? parseDecimalInput(params.total_price) : 0;

  let lineExcl = storedTotalExcl;
  if (lineExcl <= 0 && qty > 0 && up > 0) {
    lineExcl = params.isTaxInclusive ? (qty * up) / (1 + tr / 100) : qty * up;
  }

  const unitCostExcl = sysQty > 0 && lineExcl > 0 ? lineExcl / sysQty : (params.isTaxInclusive && tr > 0 ? up / (1 + tr / 100) : up);
  return {
    qty,
    sysQty,
    factor,
    lineExcl,
    unitCostExcl: Number.isFinite(unitCostExcl) ? unitCostExcl : 0,
  };
}
