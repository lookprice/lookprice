export const buildCategoriesList = (
  branding: any,
  products: any[],
  editingProduct: any
): string[] => {
  const orderedOps: string[] = [];
  const seen = new Set<string>();
  // Preserve exact operator_categories order first
  if (branding?.operator_categories && Array.isArray(branding.operator_categories)) {
    branding.operator_categories.forEach((c: any) => {
      const name =
        typeof c === "string"
          ? c.trim()
          : c && typeof c === "object" && typeof c.name === "string"
          ? c.name.trim()
          : "";
      if (name && !seen.has(name)) {
        seen.add(name);
        orderedOps.push(name);
      }
    });
  }
  const extra: string[] = [];
  const addExtra = (val?: any) => {
    if (val && typeof val === "string") {
      const clean = val.trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        extra.push(clean);
      }
    }
  };
  if (products && Array.isArray(products)) {
    products.forEach((p: any) => {
      addExtra(p.category);
      addExtra(p.category_2);
    });
  }
  addExtra(editingProduct?.category);
  addExtra(editingProduct?.category_2);
  return [...orderedOps, ...extra.sort((a, b) => a.localeCompare(b, "tr"))];
};

export const buildSubCategoriesMap = (
  branding: any,
  products: any[],
  editingProduct: any
): Map<string, Set<string>> => {
  const map = new Map<string, Set<string>>();
  if (branding?.operator_categories && Array.isArray(branding.operator_categories)) {
    branding.operator_categories.forEach((c: any) => {
      if (c && typeof c === "object" && c.name && Array.isArray(c.sub_categories)) {
        const catName = String(c.name).trim();
        if (catName) {
          if (!map.has(catName)) map.set(catName, new Set());
          c.sub_categories.forEach((s: string) => {
            if (s && typeof s === "string" && s.trim()) map.get(catName)!.add(s.trim());
          });
        }
      }
    });
  }
  if (products && Array.isArray(products)) {
    products.forEach((p: any) => {
      if (p.category && p.sub_category) {
        const cat = String(p.category).trim();
        const sub = String(p.sub_category).trim();
        if (cat && sub) {
          if (!map.has(cat)) map.set(cat, new Set());
          map.get(cat)!.add(sub);
        }
      }
      if (p.category_2 && p.sub_category_2) {
        const cat2 = String(p.category_2).trim();
        const sub2 = String(p.sub_category_2).trim();
        if (cat2 && sub2) {
          if (!map.has(cat2)) map.set(cat2, new Set());
          map.get(cat2)!.add(sub2);
        }
      }
    });
  }
  if (editingProduct?.category && editingProduct?.sub_category) {
    const cat = String(editingProduct.category).trim();
    const sub = String(editingProduct.sub_category).trim();
    if (cat && sub) {
      if (!map.has(cat)) map.set(cat, new Set());
      map.get(cat)!.add(sub);
    }
  }
  return map;
};

export const getStoreDefaultTaxRateStr = (branding: any): string => {
  if (
    branding?.default_tax_rate !== undefined &&
    branding?.default_tax_rate !== null &&
    String(branding.default_tax_rate).trim() !== "" &&
    !isNaN(Number(branding.default_tax_rate))
  ) {
    return String(Number(branding.default_tax_rate));
  }
  return "20";
};

export const resolveConfiguredVatRateForCategory = (
  branding: any,
  storeDefaultTaxRateStr: string,
  catName?: string
): string => {
  const cleanCat = String(catName || "").trim().toLocaleLowerCase("tr-TR");
  if (cleanCat) {
    if (Array.isArray(branding?.category_tax_rules)) {
      const matchedRule = branding.category_tax_rules.find(
        (r: any) =>
          r &&
          String(r.category || "").trim().toLocaleLowerCase("tr-TR") === cleanCat &&
          r.taxRate !== undefined &&
          r.taxRate !== null &&
          String(r.taxRate).trim() !== "" &&
          !isNaN(Number(r.taxRate))
      );
      if (matchedRule) return String(Number(matchedRule.taxRate));
    }
    if (Array.isArray(branding?.operator_categories)) {
      const matchedOp = branding.operator_categories.find(
        (c: any) =>
          c &&
          String(c.name || "").trim().toLocaleLowerCase("tr-TR") === cleanCat &&
          c.tax_rate !== undefined &&
          c.tax_rate !== null &&
          String(c.tax_rate).trim() !== "" &&
          !isNaN(Number(c.tax_rate))
      );
      if (matchedOp) return String(Number(matchedOp.tax_rate));
    }
    if (cleanCat === "kitap") return "0";
  }
  return storeDefaultTaxRateStr;
};

export const buildAvailableVatPresets = (
  storeDefaultTaxRateStr: string,
  branding: any,
  productTaxRate: string
): string[] => {
  const rateSet = new Set<string>();
  rateSet.add(storeDefaultTaxRateStr);
  if (Array.isArray(branding?.category_tax_rules)) {
    branding.category_tax_rules.forEach((r: any) => {
      if (r?.taxRate !== undefined && r?.taxRate !== null && !isNaN(Number(r.taxRate))) {
        rateSet.add(String(Number(r.taxRate)));
      }
    });
  }
  ["20", "18", "16", "10", "8", "5", "1", "0"].forEach((r) => rateSet.add(r));
  if (productTaxRate.trim() !== "" && !isNaN(Number(productTaxRate))) {
    rateSet.add(String(Number(productTaxRate)));
  }
  return Array.from(rateSet).sort((a, b) => Number(b) - Number(a));
};

export const parseJsonArrayField = <T = any>(raw: any): T[] => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return [];
};

export const parseJsonObjectField = (raw: any): Record<string, any> => {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {}
  }
  return {};
};

export const triggerFormInputValue = (selector: string, val?: string) => {
  if (!val) return;
  const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | null;
  if (el) {
    el.value = val;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
};

export const applySingleProductFallbackValues = (
  form: HTMLFormElement | null,
  variants: any[]
) => {
  if (!form || variants.length === 0) return;

  const priceInput = form.querySelector('input[name="price"]') as HTMLInputElement | null;
  const stockInput = form.querySelector('input[name="stock_quantity"]') as HTMLInputElement | null;
  const barcodeInput = form.querySelector('input[name="barcode"]') as HTMLInputElement | null;
  const skuInput = form.querySelector('input[name="product_code"]') as HTMLInputElement | null;

  if (priceInput) {
    const curPrice = parseFloat(String(priceInput.value || "").replace(",", "."));
    if (!curPrice || curPrice <= 0) {
      const validPrices = variants
        .map((v: any) => parseFloat(String(v?.price ?? "").replace(",", ".")))
        .filter((p: number) => !isNaN(p) && p > 0);
      if (validPrices.length > 0) {
        priceInput.value = String(Math.min(...validPrices));
      }
    }
  }

  if (stockInput) {
    const curStock = parseFloat(String(stockInput.value || "").replace(",", "."));
    if (isNaN(curStock) || curStock <= 0) {
      const totalVarStock = variants.reduce(
        (acc: number, v: any) => acc + (Number(v?.stock_quantity ?? v?.stock) || 0),
        0
      );
      if (totalVarStock > 0) {
        stockInput.value = String(totalVarStock);
      }
    }
  }

  if (barcodeInput) {
    const curBarcode = String(barcodeInput.value || "").trim();
    if ((!curBarcode || curBarcode.startsWith("VAR-")) && variants.length === 1 && variants[0]?.barcode) {
      barcodeInput.value = String(variants[0].barcode).trim().replace(/-1$/, "");
    }
  }

  if (skuInput && !String(skuInput.value || "").trim() && variants.length === 1 && variants[0]?.sku) {
    const candidateSku = String(variants[0].sku).trim();
    if (!candidateSku.endsWith("-V1")) {
      skuInput.value = candidateSku;
    }
  }
};

export const dispatchReturnToMarketplaceIfNeeded = () => {
  if (typeof window !== "undefined" && sessionStorage.getItem("returnToMarketplaceModal") === "true") {
    sessionStorage.removeItem("returnToMarketplaceModal");
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("reopenMarketplaceModal"));
    }, 50);
  }
};
