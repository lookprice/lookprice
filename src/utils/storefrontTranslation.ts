import { SupportedCurrency } from "../services/currencyService";

/**
 * Checks whether the store operator has enabled the TR/EN Language Switcher on the storefront.
 * Default is FALSE (opt-in per store) so stores that do not need multi-language have zero UI/data overhead.
 */
export function isStoreMultilangEnabled(storeOrBranding: any): boolean {
  if (!storeOrBranding) return false;
  const br = storeOrBranding.branding || storeOrBranding;
  const ms = storeOrBranding.meta_settings || br?.meta_settings || {};
  return Boolean(
    ms?.storefront_multilang_enabled === true ||
      br?.storefront_multilang_enabled === true ||
      storeOrBranding?.storefront_multilang_enabled === true
  );
}

/**
 * Checks whether the store operator has enabled the Live Currency Converter on the storefront.
 * Default is FALSE (opt-in per store) so local single-currency stores have zero UI/conversion overhead.
 */
export function isStoreCurrencyConverterEnabled(storeOrBranding: any): boolean {
  if (!storeOrBranding) return false;
  const br = storeOrBranding.branding || storeOrBranding;
  const ms = storeOrBranding.meta_settings || br?.meta_settings || {};
  return Boolean(
    ms?.storefront_currency_converter_enabled === true ||
      br?.storefront_currency_converter_enabled === true ||
      storeOrBranding?.storefront_currency_converter_enabled === true
  );
}

/**
 * Returns the list of currencies enabled by the store operator for visitor conversion.
 */
export function getStoreAllowedCurrencies(storeOrBranding: any): SupportedCurrency[] {
  const defaultList: SupportedCurrency[] = ["TRY", "USD", "EUR", "GBP"];
  if (!storeOrBranding) return defaultList;
  const br = storeOrBranding.branding || storeOrBranding;
  const ms = storeOrBranding.meta_settings || br?.meta_settings || {};
  const raw =
    ms?.storefront_allowed_currencies ||
    br?.storefront_allowed_currencies ||
    storeOrBranding?.storefront_allowed_currencies;
  if (Array.isArray(raw) && raw.length > 0) {
    const valid = raw.filter((c: any) =>
      ["TRY", "USD", "EUR", "GBP"].includes(String(c).toUpperCase())
    ) as SupportedCurrency[];
    if (valid.length > 0) return valid;
  }
  return defaultList;
}

/**
 * Comprehensive Badge / Ribbon / Tag Dictionary (Turkish -> English)
 */
const BADGE_TR_TO_EN: Record<string, string> = {
  "çok satan": "Bestseller",
  "cok satan": "Bestseller",
  "çoksatan": "Bestseller",
  "çok satanlar": "Bestsellers",
  "cok satanlar": "Bestsellers",
  "en çok satan": "Top Seller",
  "en cok satan": "Top Seller",
  "öne çıkan": "Featured",
  "one cikan": "Featured",
  "öne çıkanlar": "Featured",
  "one cikanlar": "Featured",
  "yeni": "New",
  "yeni ürün": "New Arrival",
  "yeni urun": "New Arrival",
  "yeni gelen": "New Arrival",
  "yeni gelenler": "New Arrivals",
  "yeni sezon": "New Season",
  "fırsat": "Special Deal",
  "firsat": "Special Deal",
  "fırsat ürünü": "Special Offer",
  "firsat urunu": "Special Offer",
  "fırsatlar": "Deals",
  "indirim": "Discount",
  "indirimli": "On Sale",
  "özel indirim": "Special Discount",
  "kampanya": "Campaign",
  "kampanyalı": "Promo",
  "kampanyalı ürün": "Promo Item",
  "tükendi": "Sold Out",
  "tukendi": "Sold Out",
  "stokta yok": "Out of Stock",
  "stokta": "In Stock",
  "sınırlı stok": "Limited Stock",
  "sinirli stok": "Limited Stock",
  "sınırlı sayıda": "Limited Edition",
  "son ürünler": "Last Items",
  "kargo bedava": "Free Shipping",
  "ücretsiz kargo": "Free Shipping",
  "ucretsiz kargo": "Free Shipping",
  "hızlı kargo": "Fast Delivery",
  "hızlı teslimat": "Fast Delivery",
  "aynı gün kargo": "Same-Day Shipping",
  "editörün seçimi": "Editor's Pick",
  "editorun secimi": "Editor's Pick",
  "haftanın seçkisi": "Pick of the Week",
  "haftanin seckisi": "Pick of the Week",
  "ödüllü": "Award Winner",
  "ödüllü eser": "Award-Winning",
  "imzalı": "Signed Copy",
  "imzalı baskı": "Signed Edition",
  "ilk baskı": "First Edition",
  "özel baskı": "Special Edition",
  "popüler": "Popular",
  "populer": "Popular",
  "trend": "Trending",
  "şefin seçimi": "Chef's Special",
  "sefin secimi": "Chef's Special",
  "şefin önerisi": "Chef's Recommendation",
  "acılı": "Spicy",
  "vegan": "Vegan",
  "vejetaryen": "Vegetarian",
  "glutensiz": "Gluten-Free",
  "organik": "Organic",
  "doğal": "All Natural",
  "el yapımı": "Handmade",
  "yerli üretim": "Locally Made",
  "orijinal": "Authentic",
  "garantili": "Guaranteed",
  "satılık": "For Sale",
  "kiralık": "For Rent",
  "günlük kiralık": "Daily Rent",
  "devren": "Transferable",
  "takaslı": "Exchangeable",
  "takasa uygun": "Open to Trade",
  "krediye uygun": "Loan Eligible",
  "eşdeğer koçan": "Equivalent Title Deed",
  "esdeger kocan": "Equivalent Title Deed",
  "türk koçanlı": "Turkish Title Deed",
  "turk kocanli": "Turkish Title Deed",
  "türk koçan": "Turkish Title Deed",
  "tahsis koçan": "Allocated Title Deed",
  "kat irtifakı": "Floor Easement",
  "kat mülkiyeti": "Condominium Deed",
  "acil": "Urgent",
  "fiyatı düştü": "Price Reduced",
  "kelepir": "Bargain",
  "denize sıfır": "Beachfront",
  "deniz manzaralı": "Sea View",
  "havuzlu": "With Pool",
  "eşyalı": "Furnished",
  "eşyasız": "Unfurnished",
  "sıfır": "Brand New",
  "ikinci el": "Pre-Owned",
  "hatasız": "Accident-Free",
  "boyasız": "Original Paint",
  "değişensiz": "No Replaced Parts",
  "tramersiz": "Clean Record",
  "ilk sahibinden": "First Owner",
  "yetkili servis bakımlı": "Dealer Maintained",
  "otomatik": "Automatic",
  "yarı otomatik": "Semi-Automatic",
  "manuel": "Manual",
  "dizel": "Diesel",
  "benzin": "Gasoline",
  "benzinli": "Gasoline",
  "hibrit": "Hybrid",
  "elektrik": "Electric",
  "elektrikli": "Electric",
};

/**
 * Translates any storefront product/listing badge, ribbon, or tag when lang === 'en'.
 */
export function translateStoreBadge(rawBadge: string | null | undefined, lang: string): string {
  if (!rawBadge) return "";
  const trimmed = String(rawBadge).trim();
  if (!trimmed || lang === "tr") return trimmed;

  // Strip leading emoji if present, preserve it
  const emojiMatch = trimmed.match(/^([🔥⭐🏷️✨📦💎🚀⚡❤️🎉🌟👑]+\s*)/);
  const emojiPrefix = emojiMatch ? emojiMatch[1] : "";
  const cleanText = emojiPrefix ? trimmed.slice(emojiPrefix.length).trim() : trimmed;
  const lower = cleanText.toLocaleLowerCase("tr-TR");

  if (BADGE_TR_TO_EN[lower]) {
    return `${emojiPrefix}${BADGE_TR_TO_EN[lower]}`;
  }

  // Dynamic patterns: "Son 3", "Son 5 Adet", "Son 2 Ürün"
  const lastCountMatch = lower.match(/^son\s+(\d+)(?:\s+(?:adet|ürün|urun))?$/i);
  if (lastCountMatch) {
    return `${emojiPrefix}Last ${lastCountMatch[1]} Left`;
  }

  // Dynamic patterns: "%20 İndirim", "%15 İNDİRİM", "20% İndirim"
  const discountPctMatch = lower.match(/^%?\s*(\d+)\s*%?\s*(?:indirim|fırsat|firsat)$/i);
  if (discountPctMatch) {
    return `${emojiPrefix}${discountPctMatch[1]}% OFF`;
  }

  return trimmed;
}

/**
 * Storefront Row & Section Titles Dictionary (Turkish -> English)
 */
const SECTION_TITLE_TR_TO_EN: Record<string, string> = {
  "çok satanlar & popüler ürünler": "Bestsellers & Popular Products",
  "çok satanlar ve popüler ürünler": "Bestsellers & Popular Products",
  "çok satanlar": "Bestsellers",
  "çok satan eserler": "Bestselling Books",
  "çok satan eserler rafı": "Bestsellers Shelf",
  "öne çıkan koleksiyon": "Featured Collection",
  "öne çıkan ürünler": "Featured Products",
  "öne çıkanlar": "Featured",
  "haftanın seçkisi": "Picks of the Week",
  "editörün seçkisi": "Editor's Picks",
  "fırsatlar & kampanyalı ürünler": "Special Offers & Deals",
  "fırsatlar ve kampanyalı ürünler": "Special Offers & Deals",
  "fırsat ürünleri": "Special Deals",
  "fırsatlar": "Special Deals",
  "indirimli ürünler": "Discounted Products",
  "yeni gelen ürünler": "New Arrivals",
  "yeni gelenler": "New Arrivals",
  "yeni çıkanlar": "New Releases",
  "tüm ürünler": "All Products",
  "vitrin": "Showcase",
  "keşfet": "Explore",
  "premium mağaza": "Premium Store",
};

export function translateStoreSectionTitle(rawTitle: string | null | undefined, lang: string): string {
  if (!rawTitle) return "";
  const trimmed = String(rawTitle).trim();
  if (!trimmed || lang === "tr") return trimmed;

  const clean = trimmed.replace(/^[🔥⭐🏷️✨📦💎🚀⚡]+\s*/, "").trim();
  const lower = clean.toLocaleLowerCase("tr-TR");

  if (SECTION_TITLE_TR_TO_EN[lower]) {
    return SECTION_TITLE_TR_TO_EN[lower];
  }

  return translateStoreCategory(clean, lang);
}

/**
 * Category & Subcategory Dictionary (Turkish -> English)
 */
const CATEGORY_TR_TO_EN: Record<string, string> = {
  "genel": "General",
  "tümü": "All",
  "diğer": "Other",
  "elektronik": "Electronics",
  "bilgisayar": "Computers",
  "bilgisayar & tablet": "Computers & Tablets",
  "telefon": "Phones",
  "cep telefonu": "Mobile Phones",
  "telefon & aksesuar": "Phones & Accessories",
  "aksesuar": "Accessories",
  "aksesuarlar": "Accessories",
  "kulaklık": "Headphones",
  "ses & görüntü": "Audio & Video",
  "televizyon": "Televisions",
  "akıllı saat": "Smartwatches",
  "oyun & konsol": "Gaming & Consoles",
  "küçük ev aletleri": "Small Appliances",
  "beyaz eşya": "Home Appliances",
  "giyim": "Clothing & Apparel",
  "kadın": "Women",
  "kadın giyim": "Women's Clothing",
  "erkek": "Men",
  "erkek giyim": "Men's Clothing",
  "çocuk": "Kids",
  "çocuk giyim": "Kids' Clothing",
  "bebek": "Baby",
  "bebek & çocuk": "Baby & Kids",
  "üst giyim": "Tops",
  "alt giyim": "Bottoms",
  "dış giyim": "Outerwear",
  "elbise": "Dresses",
  "tişört": "T-Shirts",
  "gömlek": "Shirts",
  "pantolon": "Pants & Trousers",
  "ceket": "Jackets",
  "mont": "Coats",
  "kazak": "Sweaters",
  "spor giyim": "Sportswear",
  "ayakkabı": "Shoes & Footwear",
  "spor ayakkabı": "Sneakers",
  "bot & çizme": "Boots",
  "çanta": "Bags",
  "ayakkabı & çanta": "Shoes & Bags",
  "saat & gözlük": "Watches & Eyewear",
  "takı & mücevher": "Jewelry",
  "kozmetik": "Cosmetics & Beauty",
  "kişisel bakım": "Personal Care",
  "parfüm": "Perfumes & Fragrances",
  "cilt bakımı": "Skincare",
  "makyaj": "Makeup",
  "saç bakımı": "Hair Care",
  "ev & yaşam": "Home & Living",
  "ev yaşam": "Home & Living",
  "ev dekorasyon": "Home Decor",
  "dekorasyon": "Decor",
  "mobilya": "Furniture",
  "mutfak": "Kitchen & Dining",
  "mutfak gereçleri": "Kitchenware",
  "banyo": "Bath",
  "ev tekstili": "Home Textiles",
  "aydınlatma": "Lighting",
  "bahçe & yapı market": "Garden & DIY",
  "kırtasiye & ofis": "Stationery & Office",
  "kırtasiye": "Stationery",
  "ofis": "Office",
  "kitap": "Books",
  "edebiyat": "Literature",
  "roman": "Fiction & Novels",
  "hikaye & öykü": "Short Stories",
  "şiir": "Poetry",
  "tarih": "History",
  "felsefe": "Philosophy",
  "psikoloji": "Psychology",
  "kişisel gelişim": "Self-Development",
  "bilim": "Science",
  "bilim & teknoloji": "Science & Technology",
  "çocuk kitapları": "Children's Books",
  "eğitim & sınav": "Education & Test Prep",
  "akademik": "Academic",
  "sanat": "Arts",
  "ekonomi & iş dünyası": "Business & Economics",
  "yabancı dil": "Foreign Languages",
  "çizgi roman & manga": "Comics & Manga",
  "sıcak içecekler": "Hot Beverages",
  "soğuk içecekler": "Cold Beverages",
  "içecekler": "Beverages",
  "kahveler": "Coffees",
  "dünya kahveleri": "World Coffees",
  "çaylar": "Teas",
  "bitki çayları": "Herbal Teas",
  "tatlılar": "Desserts",
  "pastalar": "Cakes & Pastries",
  "unlu mamüller": "Bakery",
  "kahvaltı": "Breakfast",
  "kahvaltılıklar": "Breakfasts",
  "başlangıçlar": "Starters & Appetizers",
  "aperatifler": "Snacks & Starters",
  "atıştırmalıklar": "Snacks",
  "salatalar": "Salads",
  "çorbalar": "Soups",
  "ana yemekler": "Main Courses",
  "ızgaralar": "Grills",
  "makarnalar": "Pastas",
  "pizzalar": "Pizzas",
  "burgerler": "Burgers",
  "sandviç & tost": "Sandwiches & Toast",
  "deniz ürünleri": "Seafood",
  "konut": "Residential",
  "daire": "Apartment",
  "villa": "Villa",
  "müstakil ev": "Detached House",
  "rezidans": "Residence",
  "penthouse": "Penthouse",
  "arsa": "Land & Plot",
  "tarla": "Farmland",
  "ticari": "Commercial",
  "dükkan & mağaza": "Shop & Retail",
  "ofis & büro": "Office Space",
  "otel & turizm": "Hotel & Hospitality",
  "otomobil": "Passenger Cars",
  "arazi, suv & pickup": "SUV & Pickup",
  "motosiklet": "Motorcycles",
  "ticari araçlar": "Commercial Vehicles",
};

// Runtime memory cache for dynamically translated items
const runtimeCategoryEnCache = new Map<string, string>();
const runtimeProductEnCache = new Map<
  number | string,
  { name_en?: string; description_en?: string; category_en?: string; sub_category_en?: string }
>();

export function registerRuntimeProductTranslation(
  productId: number | string,
  data: { name_en?: string; description_en?: string; category_en?: string; sub_category_en?: string }
) {
  const existing = runtimeProductEnCache.get(productId) || {};
  runtimeProductEnCache.set(productId, { ...existing, ...data });
  if (data.category_en && data.category_en.trim()) {
    // Also memoize category if provided
  }
}

export function registerRuntimeCategoryTranslation(trCat: string, enCat: string) {
  if (trCat && enCat) {
    runtimeCategoryEnCache.set(trCat.trim().toLocaleLowerCase("tr-TR"), enCat.trim());
  }
}

export function translateStoreCategory(rawCat: string | null | undefined, lang: string): string {
  if (!rawCat) return "";
  const trimmed = String(rawCat).trim();
  if (!trimmed || lang === "tr") return trimmed;

  const lower = trimmed.toLocaleLowerCase("tr-TR");
  if (CATEGORY_TR_TO_EN[lower]) return CATEGORY_TR_TO_EN[lower];
  if (runtimeCategoryEnCache.has(lower)) return runtimeCategoryEnCache.get(lower)!;

  return trimmed;
}

/**
 * Word/phrase level smart fallback translator for product titles & descriptions
 * when an explicit database translation hasn't been generated yet.
 */
const PRODUCT_TERM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bKadın\b/gi, "Women's"],
  [/\bErkek\b/gi, "Men's"],
  [/\bÇocuk\b/gi, "Kids'"],
  [/\bBebek\b/gi, "Baby"],
  [/\bSiyah\b/gi, "Black"],
  [/\bBeyaz\b/gi, "White"],
  [/\bKırmızı\b/gi, "Red"],
  [/\bMavi\b/gi, "Blue"],
  [/\bLacivert\b/gi, "Navy Blue"],
  [/\bYeşil\b/gi, "Green"],
  [/\bSarı\b/gi, "Yellow"],
  [/\bGri\b/gi, "Gray"],
  [/\bPembe\b/gi, "Pink"],
  [/\bMor\b/gi, "Purple"],
  [/\bKahverengi\b/gi, "Brown"],
  [/\bBej\b/gi, "Beige"],
  [/\bTuruncu\b/gi, "Orange"],
  [/\bAltın\b/gi, "Gold"],
  [/\bGümüş\b/gi, "Silver"],
  [/\bBüyük Boy\b/gi, "Large Size"],
  [/\bOrta Boy\b/gi, "Medium Size"],
  [/\bKüçük Boy\b/gi, "Small Size"],
  [/\bAhşap\b/gi, "Wooden"],
  [/\bPaslanmaz Çelik\b/gi, "Stainless Steel"],
  [/\bÇelik\b/gi, "Steel"],
  [/\bCam\b/gi, "Glass"],
  [/\bDeri\b/gi, "Leather"],
  [/\bHakiki Deri\b/gi, "Genuine Leather"],
  [/\bPamuklu\b/gi, "Cotton"],
  [/\b%100 Pamuk\b/gi, "100% Cotton"],
  [/\bOrganik\b/gi, "Organic"],
  [/\bDoğal\b/gi, "Natural"],
  [/\bEl Yapımı\b/gi, "Handmade"],
  [/\bSu Geçirmez\b/gi, "Waterproof"],
  [/\bKablosuz\b/gi, "Wireless"],
  [/\bŞarjlı\b/gi, "Rechargeable"],
  [/\bTaşınabilir\b/gi, "Portable"],
  [/\bKatlanabilir\b/gi, "Foldable"],
  [/\bKatlanır\b/gi, "Foldable"],
  [/\bÇanta\b/gi, "Bag"],
  [/\bSırt Çantası\b/gi, "Backpack"],
  [/\bOmuz Çantası\b/gi, "Shoulder Bag"],
  [/\bEl Çantası\b/gi, "Handbag"],
  [/\bAyakkabı\b/gi, "Shoes"],
  [/\bSpor Ayakkabı\b/gi, "Sneakers"],
  [/\bGömlek\b/gi, "Shirt"],
  [/\bTişört\b/gi, "T-Shirt"],
  [/\bPantolon\b/gi, "Trousers"],
  [/\bElbise\b/gi, "Dress"],
  [/\bCeket\b/gi, "Jacket"],
  [/\bMont\b/gi, "Coat"],
  [/\bKazak\b/gi, "Sweater"],
  [/\bSaat\b/gi, "Watch"],
  [/\bGözlük\b/gi, "Glasses"],
  [/\bGüneş Gözlüğü\b/gi, "Sunglasses"],
  [/\bKulaklık\b/gi, "Headphones"],
  [/\bHoparlör\b/gi, "Speaker"],
  [/\bŞarj Aleti\b/gi, "Charger"],
  [/\bKılıf\b/gi, "Case"],
  [/\bMasa\b/gi, "Table"],
  [/\bSandalye\b/gi, "Chair"],
  [/\bKoltuk\b/gi, "Armchair"],
  [/\bLamba\b/gi, "Lamp"],
  [/\bHalı\b/gi, "Carpet"],
  [/\bYastık\b/gi, "Pillow"],
  [/\bNevresim Takımı\b/gi, "Duvet Cover Set"],
  [/\bKahve Makinesi\b/gi, "Coffee Maker"],
  [/\bTermos\b/gi, "Thermos"],
  [/\bBardak\b/gi, "Cup"],
  [/\bKupa\b/gi, "Mug"],
  [/\bSeti\b/gi, "Set"],
  [/\bTakımı\b/gi, "Set"],
  [/\bAdet\b/gi, "Pcs"],
  [/\bSatılık\b/gi, "For Sale"],
  [/\bKiralık\b/gi, "For Rent"],
  [/\bLüks\b/gi, "Luxury"],
  [/\bDeniz Manzaralı\b/gi, "Sea View"],
  [/\bHavuzlu\b/gi, "With Pool"],
  [/\bBahçeli\b/gi, "With Garden"],
  [/\bMüstakil\b/gi, "Detached"],
  [/\bDaire\b/gi, "Apartment"],
  [/\bOda\b/gi, "Room"],
  [/\bYatak Odası\b/gi, "Bedroom"],
];

function parseSectorTranslations(product: any): {
  name_en?: string;
  description_en?: string;
  category_en?: string;
  sub_category_en?: string;
} {
  if (!product) return {};
  let sd = product.sector_data;
  if (typeof sd === "string") {
    try {
      sd = JSON.parse(sd);
    } catch {
      sd = {};
    }
  }
  const enObj = sd?.translations?.en || {};
  const memObj = runtimeProductEnCache.get(product.id) || {};
  return {
    name_en:
      product.name_en ||
      enObj.name ||
      enObj.name_en ||
      sd?.name_en ||
      memObj.name_en ||
      undefined,
    description_en:
      product.description_en ||
      enObj.description ||
      enObj.description_en ||
      sd?.description_en ||
      memObj.description_en ||
      undefined,
    category_en:
      product.category_en ||
      enObj.category ||
      enObj.category_en ||
      sd?.category_en ||
      memObj.category_en ||
      undefined,
    sub_category_en:
      product.sub_category_en ||
      enObj.sub_category ||
      enObj.sub_category_en ||
      sd?.sub_category_en ||
      memObj.sub_category_en ||
      undefined,
  };
}

export function getLocalizedProductName(product: any, lang: string): string {
  if (!product) return "";
  const rawName = String(product.name || product.title || "").trim();
  if (!rawName || lang === "tr") return rawName;

  const tr = parseSectorTranslations(product);
  if (tr.name_en && tr.name_en.trim()) {
    return tr.name_en.trim();
  }

  // Fallback term replacement
  let result = rawName;
  for (const [pattern, replacement] of PRODUCT_TERM_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function getLocalizedProductDescription(product: any, lang: string): string {
  if (!product) return "";
  const rawDesc = String(product.description || "").trim();
  if (!rawDesc || lang === "tr") return rawDesc;

  const tr = parseSectorTranslations(product);
  if (tr.description_en && tr.description_en.trim()) {
    return tr.description_en.trim();
  }

  let result = rawDesc;
  for (const [pattern, replacement] of PRODUCT_TERM_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function getLocalizedProductCategory(product: any, lang: string): string {
  if (!product) return "";
  const rawCat = String(product.category || "").trim();
  if (!rawCat || lang === "tr") return rawCat;

  const tr = parseSectorTranslations(product);
  if (tr.category_en && tr.category_en.trim()) {
    return tr.category_en.trim();
  }

  return translateStoreCategory(rawCat, lang);
}

export function getLocalizedProductSubCategory(product: any, lang: string): string {
  if (!product) return "";
  const rawSub = String(product.sub_category || "").trim();
  if (!rawSub || lang === "tr") return rawSub;

  const tr = parseSectorTranslations(product);
  if (tr.sub_category_en && tr.sub_category_en.trim()) {
    return tr.sub_category_en.trim();
  }

  return translateStoreCategory(rawSub, lang);
}

/**
 * Returns a shallow clone of `product` with localized `name`, `description`, and `labels`
 * while preserving `original_category` / `original_sub_category` for filtering integrity.
 */
export function localizeProductForDisplay(product: any, lang: string): any {
  if (!product || lang === "tr") return product;
  const localizedName = getLocalizedProductName(product, lang);
  const localizedDescription = getLocalizedProductDescription(product, lang);
  const localizedCategory = getLocalizedProductCategory(product, lang);
  const localizedSubCategory = getLocalizedProductSubCategory(product, lang);

  let localizedLabels = product.labels;
  if (Array.isArray(product.labels)) {
    localizedLabels = product.labels.map((l: string) => translateStoreBadge(l, lang));
  }

  return {
    ...product,
    original_name: product.name,
    original_category: product.category,
    original_sub_category: product.sub_category,
    name: localizedName || product.name,
    description: localizedDescription || product.description,
    display_category: localizedCategory || product.category,
    display_sub_category: localizedSubCategory || product.sub_category,
    labels: localizedLabels,
  };
}

export type StoreTranslatableField =
  | "about_text"
  | "description"
  | "slogan"
  | "whatsapp_welcome_message"
  | "hero_title"
  | "hero_subtitle"
  | "meta_title"
  | "meta_description";

/**
 * Resolves a store-level text field (`about_text`, `description`, `slogan`, `hero_title`, etc.)
 * checking `<field>_en` when `lang === "en"`. Falls back cleanly to the primary field.
 */
export function getLocalizedStoreText(
  storeOrBranding: any,
  field: StoreTranslatableField,
  lang: string
): string {
  if (!storeOrBranding) return "";
  const br = storeOrBranding.branding && typeof storeOrBranding.branding === "object"
    ? storeOrBranding.branding
    : {};
  const ms = (storeOrBranding.meta_settings && typeof storeOrBranding.meta_settings === "object"
    ? storeOrBranding.meta_settings
    : br?.meta_settings) || {};

  if (lang === "en") {
    const enKey = `${field}_en`;
    const enVal =
      storeOrBranding[enKey] ||
      br[enKey] ||
      ms[enKey] ||
      br?.en_translations?.[field] ||
      storeOrBranding?.en_translations?.[field];
    if (typeof enVal === "string" && enVal.trim()) {
      return enVal.trim();
    }
  }

  const baseVal =
    storeOrBranding[field] ||
    br[field] ||
    ms[field];
  return typeof baseVal === "string" ? baseVal.trim() : "";
}

/**
 * Localizes FAQ items when `lang === "en"` using `question_en` / `answer_en` if present.
 */
export function getLocalizedFaqItems<T extends { question?: string; answer?: string; question_en?: string; answer_en?: string }>(
  faq: T[] | null | undefined,
  lang: string
): T[] {
  if (!Array.isArray(faq)) return [];
  if (lang === "tr") return faq;
  return faq.map((item) => ({
    ...item,
    question: (item.question_en && item.question_en.trim()) ? item.question_en.trim() : (item.question || ""),
    answer: (item.answer_en && item.answer_en.trim()) ? item.answer_en.trim() : (item.answer || ""),
  }));
}

/**
 * Localizes a blog post object when `lang === "en"` using `title_en` / `excerpt_en` / `content_en` if present.
 */
export function getLocalizedBlogPost<T extends Record<string, any>>(
  post: T | null | undefined,
  lang: string
): T {
  if (!post || lang === "tr") return post as T;
  return {
    ...post,
    title: (post.title_en && String(post.title_en).trim()) || post.title,
    excerpt: (post.excerpt_en && String(post.excerpt_en).trim()) || post.excerpt,
    content: (post.content_en && String(post.content_en).trim()) || post.content,
  };
}

