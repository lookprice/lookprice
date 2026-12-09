export const numberToTurkishWords = (number: number, currency: string = 'TRY') => {
  const units = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
  const tens = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
  const thousands = ["", "Bin", "Milyon", "Milyar", "Trilyon"];

  const convertThreeDigits = (n: number) => {
    let str = "";
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const u = n % 10;

    if (h > 0) {
      str += (h === 1 ? "" : units[h]) + "Yüz";
    }
    if (t > 0) {
      str += tens[t];
    }
    if (u > 0) {
      str += units[u];
    }
    return str;
  };

  if (number === 0) return "Sıfır";

  const parts = number.toFixed(2).split(".");
  const integerPart = parseInt(parts[0]);
  const decimalPart = parseInt(parts[1]);

  let result = "";
  let tempInteger = integerPart;
  let i = 0;

  if (tempInteger === 0) {
    result = "Sıfır";
  } else {
    while (tempInteger > 0) {
      const threeDigits = tempInteger % 1000;
      if (threeDigits > 0) {
        let partStr = convertThreeDigits(threeDigits);
        if (i === 1 && threeDigits === 1) partStr = ""; 
        result = partStr + thousands[i] + result;
      }
      tempInteger = Math.floor(tempInteger / 1000);
      i++;
    }
  }

  const currencyMap: { [key: string]: { main: string, sub: string } } = {
    'TRY': { main: 'TL', sub: 'Kr' },
    'USD': { main: 'USD', sub: 'Cent' },
    'EUR': { main: 'EUR', sub: 'Cent' },
    'GBP': { main: 'GBP', sub: 'Pence' }
  };

  const cur = currencyMap[currency] || { main: currency, sub: '' };
  result += ' ' + cur.main;

  if (decimalPart > 0) {
    result += " " + convertThreeDigits(decimalPart) + " " + cur.sub;
  }

  return result;
};

export const calculateInvoiceTotals = (items: any[], isTaxInclusive: boolean) => {
  let subtotal = 0;
  let taxTotal = 0;
  let grandTotal = 0;
  
  items.forEach(item => {
    if (item?.is_excluded) return;
    const qty = Number(String(item.quantity).replace(',', '.')) || 0;
    const price = Number(String(item.unit_price).replace(',', '.')) || 0;
    const taxRate = Number(String(item.tax_rate).replace(',', '.')) || 0;
    
    if (isTaxInclusive) {
      const lineIncl = Math.round(qty * price * 100) / 100;
      const lineExcl = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
      const lineTax = Math.round((lineIncl - lineExcl) * 100) / 100;
      
      grandTotal += lineIncl;
      taxTotal += lineTax;
      subtotal += lineExcl;
    } else {
      const lineExcl = Math.round(qty * price * 100) / 100;
      const lineTax = Math.round((lineExcl * (taxRate / 100)) * 100) / 100;
      const lineIncl = Math.round((lineExcl + lineTax) * 100) / 100;
      
      subtotal += lineExcl;
      taxTotal += lineTax;
      grandTotal += lineIncl;
    }
  });
  
  const finalGrand = Math.round(grandTotal * 100) / 100;
  const finalTax = Math.round(taxTotal * 100) / 100;
  const finalSub = isTaxInclusive 
    ? Math.round((finalGrand - finalTax) * 100) / 100 
    : Math.round(subtotal * 100) / 100;

  return {
    subtotal: finalSub,
    taxTotal: finalTax,
    grandTotal: finalGrand
  };
};

/**
 * Resolves the exact unit price string to display when opening an existing
 * purchase invoice in the edit form.
 *
 * Inspects stored (quantity * unit_price) against stored (total_price) [VAT excl.]
 * and (total_price + tax_amount) [VAT incl.] so an already VAT-inclusive unit_price
 * is NEVER multiplied by (1 + tax_rate / 100) a second time, and 4-decimal e-Fatura
 * unit prices never suffer rounding drift.
 */
export const resolvePurchaseItemEditUnitPrice = (
  item: {
    quantity?: any;
    unit_price?: any;
    tax_rate?: any;
    total_price?: any;
    tax_amount?: any;
    is_excluded?: boolean;
  },
  editIsTaxIncl: boolean
): string => {
  const qty = Number(String(item.quantity ?? 0).replace(',', '.')) || 0;
  const up = Number(String(item.unit_price ?? 0).replace(',', '.')) || 0;
  const tr = Number(String(item.tax_rate ?? 0).replace(',', '.')) || 0;
  const lineExcl = Number(String(item.total_price ?? 0).replace(',', '.')) || 0;
  const lineTax = Number(String(item.tax_amount ?? 0).replace(',', '.')) || 0;
  const lineIncl = lineExcl + lineTax;

  let resolved = up;
  if (qty > 0 && tr > 0 && lineExcl > 0) {
    const rawLineTotal = qty * up;
    const distToIncl = Math.abs(rawLineTotal - lineIncl);
    const distToExcl = Math.abs(rawLineTotal - lineExcl);
    const tolIncl = Math.max(0.15, lineIncl * 0.015);
    const tolExcl = Math.max(0.15, lineExcl * 0.015);

    const isStoredIncl = distToIncl < distToExcl && distToIncl <= tolIncl;
    const isStoredExcl = distToExcl <= distToIncl && distToExcl <= tolExcl;

    if (editIsTaxIncl) {
      if (isStoredIncl) {
        resolved = up;
      } else if (isStoredExcl) {
        resolved = lineIncl > 0 ? (lineIncl / qty) : (up * (1 + tr / 100));
      }
    } else {
      if (isStoredExcl) {
        resolved = up;
      } else if (isStoredIncl) {
        resolved = lineExcl / qty;
      }
    }
  }

  const rounded2 = Math.round(resolved * 100) / 100;
  if (Math.abs(resolved - rounded2) < 0.00005) {
    return rounded2.toFixed(2);
  }
  return String(Number(resolved.toFixed(4)));
};

/**
 * Resolves the VAT-inclusive line total for displaying/printing a saved purchase invoice item,
 * preferring authoritative stored (total_price + tax_amount) over naive re-multiplication.
 */
export const resolvePurchaseItemLineTotal = (
  item: {
    quantity?: any;
    unit_price?: any;
    tax_rate?: any;
    total_price?: any;
    tax_amount?: any;
    is_excluded?: boolean;
  },
  isTaxInclusive?: boolean
): number => {
  if (item?.is_excluded) return 0;
  const lineExcl = Number(item.total_price) || 0;
  const lineTax = Number(item.tax_amount) || 0;
  if (lineExcl > 0 || lineTax > 0) {
    return Math.round((lineExcl + lineTax) * 100) / 100;
  }
  const qty = Number(item.quantity) || 0;
  const up = Number(item.unit_price) || 0;
  const tr = Number(item.tax_rate) || 0;
  return isTaxInclusive ? (qty * up) : (qty * up * (1 + tr / 100));
};

