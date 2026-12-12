import * as XLSX from "xlsx";
import { toast } from "sonner";
import { getMarketplaceListingUrl } from "@/utils/marketplaceUrls";
import { formatFileDateTR } from "@/utils/formatUtils";

export interface XRayCurrencyRates {
  usdRate: number;
  eurRate: number;
  gbpRate: number;
}

export interface ProductChannelScenario {
  rawWebPrice: number;
  webCurr: string;
  webPriceTry: number;
  costPrice: number;
  costCurr: string;
  costPriceTry: number;
  hbTargetPrice: number;
  hbLivePrice: number;
  hbIsUnderpriced: boolean;
  hbPriceDiff: number;
  hbUrl: string | null;
  hbCommRate: number;
  hbFixedFee: number;
  amzTargetPrice: number;
  amzLivePrice: number;
  amzIsUnderpriced: boolean;
  amzPriceDiff: number;
  amzUrl: string | null;
  amzCommRate: number;
  amzFixedFee: number;
  tyTargetPrice: number;
  tyLivePrice: number;
  tyIsUnderpriced: boolean;
  tyCommRate: number;
  tyFixedFee: number;
  n11TargetPrice: number;
  n11LivePrice: number;
  n11IsUnderpriced: boolean;
  pzrTargetPrice: number;
  pzrLivePrice: number;
  pzrIsUnderpriced: boolean;
  hasAnyUnderpriced: boolean;
  cleanAmzAsin: string | null;
  isAmzLive: boolean;
}

export function resolveXRayRates(branding?: any): XRayCurrencyRates {
  const rates = branding?.currency_rates || {
    USD: 48.9008,
    EUR: 55.6307,
    GBP: 64.7268,
  };
  return {
    usdRate: Number(rates.USD) || 48.9008,
    eurRate: Number(rates.EUR) || 55.6307,
    gbpRate: Number(rates.GBP) || 64.7268,
  };
}

export function convertToTry(
  amount: number,
  curr: string | undefined,
  rates: XRayCurrencyRates
): number {
  const num = Number(amount) || 0;
  const c = String(curr || "TRY").toUpperCase().trim();
  if (c === "USD" || c === "$") return num * rates.usdRate;
  if (c === "EUR" || c === "€") return num * rates.eurRate;
  if (c === "GBP" || c === "£") return num * rates.gbpRate;
  return num;
}

export function formatWithCurrency(amount: number, curr?: string): string {
  const num = Number(amount) || 0;
  const c = String(curr || "TRY").toUpperCase().trim();
  const formatted = num.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (c === "USD" || c === "$") return `$${formatted}`;
  if (c === "EUR" || c === "€") return `${formatted} €`;
  if (c === "GBP" || c === "£") return `${formatted} £`;
  return `${formatted} ₺`;
}

export function isServiceProduct(p: any): boolean {
  if (!p) return false;
  const pType = String(p.product_type || "").trim().toLowerCase();
  if (pType === "service" || pType === "hizmet" || pType === "servis")
    return true;
  const cat = String(p.category || "").trim().toLocaleLowerCase("tr-TR");
  const subCat = String(p.sub_category || "").trim().toLocaleLowerCase("tr-TR");
  if (
    cat === "servis" ||
    cat === "hizmet" ||
    cat === "hizmet/servis" ||
    cat === "servis/hizmet"
  )
    return true;
  if (subCat.includes("servis") || subCat.includes("hizmet")) return true;
  return false;
}

export function getProductChannelScenario(
  p: any,
  branding: any,
  rates: XRayCurrencyRates
): ProductChannelScenario {
  let mpData: any = p.marketplace_data;
  if (typeof mpData === "string") {
    try {
      mpData = JSON.parse(mpData);
    } catch {
      mpData = {};
    }
  }
  mpData = mpData || {};

  const rawWebPrice = Number(p.price) || 0;
  const webCurr = String(p.currency || "TRY").toUpperCase().trim();
  const webPriceTry = convertToTry(rawWebPrice, webCurr, rates);

  const costPrice = Number(p.cost_price) || 0;
  const costCurr = String(p.cost_currency || p.currency || "TRY")
    .toUpperCase()
    .trim();
  const costPriceTry = convertToTry(costPrice, costCurr, rates);

  const calcChannelTarget = (mpSettings: any, defaultComm = 15) => {
    const s = mpSettings || {};
    const catMarkups = s.categoryMarkups || {};
    let commRate =
      s.defaultCommissionRate !== undefined && s.defaultCommissionRate !== null
        ? Number(s.defaultCommissionRate)
        : s.commissionRate !== undefined
        ? Number(s.commissionRate)
        : defaultComm;
    let fixedFee =
      s.defaultFixedFee !== undefined && s.defaultFixedFee !== null
        ? Number(s.defaultFixedFee)
        : 0;

    const cat1 = p.category ? String(p.category).trim() : "";
    const sub1 = p.sub_category ? String(p.sub_category).trim() : "";
    const subKey = cat1 && sub1 ? `${cat1} > ${sub1}` : "";

    if (subKey && catMarkups[subKey]) {
      const cm = catMarkups[subKey];
      if (
        cm.commissionRate !== undefined &&
        cm.commissionRate !== null &&
        cm.commissionRate !== ""
      )
        commRate = Number(cm.commissionRate);
      if (
        cm.fixedFee !== undefined &&
        cm.fixedFee !== null &&
        cm.fixedFee !== ""
      )
        fixedFee = Number(cm.fixedFee);
    } else if (cat1 && catMarkups[cat1]) {
      const cm = catMarkups[cat1];
      if (
        cm.commissionRate !== undefined &&
        cm.commissionRate !== null &&
        cm.commissionRate !== ""
      )
        commRate = Number(cm.commissionRate);
      if (
        cm.fixedFee !== undefined &&
        cm.fixedFee !== null &&
        cm.fixedFee !== ""
      )
        fixedFee = Number(cm.fixedFee);
    }

    const method = s.priceCalculationMethod || s.priceCalculation || "markup";
    const divisor = 1 - commRate / 100;
    const targetPrice =
      method === "margin"
        ? divisor > 0
          ? Math.round(((webPriceTry + fixedFee) / divisor) * 100) / 100
          : Math.round(webPriceTry * 100) / 100
        : Math.round((webPriceTry * (1 + commRate / 100) + fixedFee) * 100) /
          100;

    return { targetPrice, commRate, fixedFee };
  };

  // 1. Hepsiburada
  const {
    targetPrice: hbTargetPrice,
    commRate: hbCommRate,
    fixedFee: hbFixedFee,
  } = calcChannelTarget(branding?.hepsiburada_settings, 18);

  let hbLivePrice = 0;
  if (mpData?.hepsiburada?.price && Number(mpData.hepsiburada.price) > 0) {
    hbLivePrice = Number(mpData.hepsiburada.price);
  } else if (
    mpData?.hepsiburada?.attributes?.price &&
    Number(mpData.hepsiburada.attributes.price) > 0
  ) {
    hbLivePrice = Number(mpData.hepsiburada.attributes.price);
  } else if (p.is_hepsiburada_active) {
    hbLivePrice = hbTargetPrice;
  }

  const hbIsUnderpriced = Boolean(
    p.is_hepsiburada_active && hbLivePrice > 0 && hbLivePrice < hbTargetPrice - 1.0
  );
  const hbPriceDiff = Math.max(
    0,
    Math.round((hbTargetPrice - hbLivePrice) * 100) / 100
  );
  const hbUrl = getMarketplaceListingUrl(p, "hepsiburada");

  // 2. Amazon TR
  const {
    targetPrice: amzTargetPrice,
    commRate: amzCommRate,
    fixedFee: amzFixedFee,
  } = calcChannelTarget(branding?.amazon_settings, 15);

  const cleanAmzAsin =
    p.amazon_asin &&
    String(p.amazon_asin).trim().toLowerCase() !== "null" &&
    !String(p.amazon_asin).startsWith("http")
      ? String(p.amazon_asin).trim()
      : null;
  const isAmzLive = Boolean(p.is_amazon_active && cleanAmzAsin);

  let amzLivePrice = 0;
  if (mpData?.amazon?.price && Number(mpData.amazon.price) > 0) {
    amzLivePrice = Number(mpData.amazon.price);
  } else if (
    mpData?.amazon?.attributes?.price &&
    Number(mpData.amazon.attributes.price) > 0
  ) {
    amzLivePrice = Number(mpData.amazon.attributes.price);
  } else if (isAmzLive) {
    amzLivePrice = amzTargetPrice;
  }

  const amzIsUnderpriced = Boolean(
    isAmzLive && amzLivePrice > 0 && amzLivePrice < amzTargetPrice - 1.0
  );
  const amzPriceDiff = Math.max(
    0,
    Math.round((amzTargetPrice - amzLivePrice) * 100) / 100
  );
  const amzUrl = getMarketplaceListingUrl(p, "amazon");

  // 3. Trendyol
  const {
    targetPrice: tyTargetPrice,
    commRate: tyCommRate,
    fixedFee: tyFixedFee,
  } = calcChannelTarget(branding?.trendyol_settings, 15);

  let tyLivePrice = 0;
  if (mpData?.trendyol?.price && Number(mpData.trendyol.price) > 0) {
    tyLivePrice = Number(mpData.trendyol.price);
  } else if (
    mpData?.trendyol?.attributes?.price &&
    Number(mpData.trendyol.attributes.price) > 0
  ) {
    tyLivePrice = Number(mpData.trendyol.attributes.price);
  } else if (p.is_trendyol_active) {
    tyLivePrice = tyTargetPrice;
  }
  const tyIsUnderpriced = Boolean(
    p.is_trendyol_active && tyLivePrice > 0 && tyLivePrice < tyTargetPrice - 1.0
  );

  // 4. N11
  const { targetPrice: n11TargetPrice } = calcChannelTarget(
    branding?.n11_settings,
    15
  );
  let n11LivePrice = 0;
  if (mpData?.n11?.price && Number(mpData.n11.price) > 0) {
    n11LivePrice = Number(mpData.n11.price);
  } else if (
    mpData?.n11?.attributes?.price &&
    Number(mpData.n11.attributes.price) > 0
  ) {
    n11LivePrice = Number(mpData.n11.attributes.price);
  } else if (p.is_n11_active) {
    n11LivePrice = n11TargetPrice;
  }
  const n11IsUnderpriced = Boolean(
    p.is_n11_active && n11LivePrice > 0 && n11LivePrice < n11TargetPrice - 1.0
  );

  // 5. Pazarama
  const { targetPrice: pzrTargetPrice } = calcChannelTarget(
    branding?.pazarama_settings,
    0
  );
  let pzrLivePrice = 0;
  if (mpData?.pazarama?.price && Number(mpData.pazarama.price) > 0) {
    pzrLivePrice = Number(mpData.pazarama.price);
  } else if (
    mpData?.pazarama?.attributes?.price &&
    Number(mpData.pazarama.attributes.price) > 0
  ) {
    pzrLivePrice = Number(mpData.pazarama.attributes.price);
  } else if (p.is_pazarama_active) {
    pzrLivePrice = pzrTargetPrice;
  }
  const pzrIsUnderpriced = Boolean(
    p.is_pazarama_active && pzrLivePrice > 0 && pzrLivePrice < pzrTargetPrice - 1.0
  );

  const hasAnyUnderpriced =
    hbIsUnderpriced ||
    amzIsUnderpriced ||
    tyIsUnderpriced ||
    n11IsUnderpriced ||
    pzrIsUnderpriced;

  return {
    rawWebPrice,
    webCurr,
    webPriceTry,
    costPrice,
    costCurr,
    costPriceTry,
    hbTargetPrice,
    hbLivePrice,
    hbIsUnderpriced,
    hbPriceDiff,
    hbUrl,
    hbCommRate,
    hbFixedFee,
    amzTargetPrice,
    amzLivePrice,
    amzIsUnderpriced,
    amzPriceDiff,
    amzUrl,
    amzCommRate,
    amzFixedFee,
    tyTargetPrice,
    tyLivePrice,
    tyIsUnderpriced,
    tyCommRate,
    tyFixedFee,
    n11TargetPrice,
    n11LivePrice,
    n11IsUnderpriced,
    pzrTargetPrice,
    pzrLivePrice,
    pzrIsUnderpriced,
    hasAnyUnderpriced,
    cleanAmzAsin,
    isAmzLive,
  };
}

export function exportXRayReportToExcel(
  filteredProducts: any[],
  branding: any,
  rates: XRayCurrencyRates,
  storeName: string,
  isTr: boolean
) {
  try {
    const { usdRate, eurRate, gbpRate } = rates;
    const dataToExport = filteredProducts.map((p, idx) => {
      const sc = getProductChannelScenario(p, branding, rates);

      const costRateApplied =
        sc.costCurr === "USD"
          ? usdRate
          : sc.costCurr === "EUR"
          ? eurRate
          : sc.costCurr === "GBP"
          ? gbpRate
          : 1.0;
      const webRateApplied =
        sc.webCurr === "USD"
          ? usdRate
          : sc.webCurr === "EUR"
          ? eurRate
          : sc.webCurr === "GBP"
          ? gbpRate
          : 1.0;

      const webPriceTryFormatted = sc.webPriceTry.toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const hbTargetFormatted = sc.hbTargetPrice.toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const amzTargetFormatted = sc.amzTargetPrice.toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const tyTargetFormatted = sc.tyTargetPrice.toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      const hbFormulaExplanation = `(${webPriceTryFormatted} ₺ + ${sc.hbFixedFee} ₺) / (1 - %${sc.hbCommRate}) = ${hbTargetFormatted} ₺`;
      const amzFormulaExplanation = `(${webPriceTryFormatted} ₺ + ${sc.amzFixedFee} ₺) / (1 - %${sc.amzCommRate}) = ${amzTargetFormatted} ₺`;
      const tyFormulaExplanation = `(${webPriceTryFormatted} ₺ + ${sc.tyFixedFee} ₺) / (1 - %${sc.tyCommRate}) = ${tyTargetFormatted} ₺`;

      return {
        "Sıra No": idx + 1,
        "Ürün Adı": p.name || "",
        "Barkod (EAN)": p.barcode || "",
        "SKU / Ürün Kodu": p.sku || p.product_code || "",
        Kategori: p.category || "Genel",
        "Reel Depo Stoğu": parseFloat(p.stock_quantity || 0),
        Birim: p.unit || "Adet",
        "Alış Maliyeti (Orijinal Tutar)": sc.costPrice,
        "Alış Para Birimi": sc.costCurr,
        "Alış TCMB Kuru (₺)": costRateApplied,
        "Alış Maliyeti (₺ Karşılığı)": Math.round(sc.costPriceTry * 100) / 100,
        "Web Satış Bedeli (Orijinal Tutar)": sc.rawWebPrice,
        "Web Para Birimi": sc.webCurr,
        "Web TCMB Kuru (₺)": webRateApplied,
        "Web Satış Bedeli (₺ Karşılığı)": Math.round(sc.webPriceTry * 100) / 100,
        "Hepsiburada Durumu": p.is_hepsiburada_active
          ? "Satışta (Aktif)"
          : "Pasif",
        "Hepsiburada SKU": p.hepsiburada_sku || "",
        "Hepsiburada Komisyon Oranı (%)": `%${sc.hbCommRate}`,
        "Hepsiburada Sabit Hizmet Bedeli (₺)": `${sc.hbFixedFee} ₺`,
        "Hepsiburada Fiyat Formülü Hesabı": hbFormulaExplanation,
        "Hepsiburada Hedef Satış Fiyatı (₺)": sc.hbTargetPrice,
        "Hepsiburada Canlı / Pazaryeri Fiyatı (₺)": sc.hbLivePrice,
        "Hepsiburada Fiyat Durumu": sc.hbIsUnderpriced
          ? `⚠️ Düşük Fiyat (-${sc.hbPriceDiff} ₺)`
          : p.is_hepsiburada_active
          ? "Uyumlu"
          : "Pasif",
        "Hepsiburada Stok": p.is_hepsiburada_active
          ? parseFloat(p.stock_quantity || 0)
          : 0,
        "Amazon TR Durumu": sc.isAmzLive ? "Satışta (Aktif)" : "Pasif",
        "Amazon ASIN Kodu": sc.cleanAmzAsin || p.amazon_asin || "",
        "Amazon Komisyon Oranı (%)": `%${sc.amzCommRate}`,
        "Amazon Sabit Hizmet Bedeli (₺)": `${sc.amzFixedFee} ₺`,
        "Amazon TR Fiyat Formülü Hesabı": amzFormulaExplanation,
        "Amazon TR Hedef Satış Fiyatı (₺)": sc.amzTargetPrice,
        "Amazon TR Canlı / Pazaryeri Fiyatı (₺)": sc.amzLivePrice,
        "Amazon TR Fiyat Durumu": sc.amzIsUnderpriced
          ? `⚠️ Düşük Fiyat (-${sc.amzPriceDiff} ₺)`
          : sc.isAmzLive
          ? "Uyumlu"
          : "Pasif",
        "Amazon Stok": sc.isAmzLive ? parseFloat(p.stock_quantity || 0) : 0,
        "Trendyol Durumu": p.is_trendyol_active ? "Satışta (Aktif)" : "Pasif",
        "Trendyol Komisyon Oranı (%)": `%${sc.tyCommRate}`,
        "Trendyol Fiyat Formülü Hesabı": tyFormulaExplanation,
        "Trendyol Hedef Satış Fiyatı (₺)": sc.tyTargetPrice,
        "Trendyol Canlı / Pazaryeri Fiyatı (₺)": sc.tyLivePrice,
        "Trendyol Fiyat Durumu": sc.tyIsUnderpriced
          ? "⚠️ Düşük Fiyat"
          : p.is_trendyol_active
          ? "Uyumlu"
          : "Pasif",
        "Trendyol Stok": p.is_trendyol_active
          ? parseFloat(p.stock_quantity || 0)
          : 0,
        "N11 Durumu": p.is_n11_active ? "Satışta (Aktif)" : "Pasif",
        "N11 Canlı Satış Fiyatı (₺)": sc.n11LivePrice,
        "Pazarama Durumu": p.is_pazarama_active ? "Satışta (Aktif)" : "Pasif",
        "Pazarama Canlı Satış Fiyatı (₺)": sc.pzrLivePrice,
      };
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    ws["!cols"] = [
      { wch: 8 }, { wch: 36 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 10 },
      { wch: 20 }, { wch: 14 }, { wch: 16 }, { wch: 20 },
      { wch: 22 }, { wch: 14 }, { wch: 16 }, { wch: 22 },
      { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 42 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 14 },
      { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 42 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 14 },
      { wch: 18 }, { wch: 18 }, { wch: 42 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 14 },
      { wch: 14 }, { wch: 20 }, { wch: 14 }, { wch: 20 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ürün Röntgeni ve Strateji");
    XLSX.writeFile(
      wb,
      `Urun_Rontgeni_Strateji_Raporu_${storeName.replace(/\s+/g, "_")}_${formatFileDateTR()}.xlsx`
    );
    toast.success(
      isTr
        ? "Ürün Röntgeni & Dövizli Formül Strateji Raporu Excel olarak indirildi!"
        : "Product X-Ray & Multi-Currency Strategy report downloaded successfully!"
    );
  } catch (e: any) {
    toast.error(
      isTr
        ? "Excel dışa aktarma hatası: " + e.message
        : "Export error: " + e.message
    );
  }
}
