import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Zap, Droplets, DoorClosed, Star, Award, Quote, Utensils, AlertCircle, Sparkles } from "lucide-react";
import { formatAllergensText } from "../utils/allergenHelpers";

interface SectorSpecsProps {
  sector: string;
  data: any;
  onStartTour?: () => void;
  category?: string;
  name?: string;
  description?: string;
}

const INTERNAL_SYSTEM_KEYS = new Set([
  'id', 'store_id', 'barcode', 'name', 'title', 'price', 'currency', 'description', 
  'details', 'updated_at', 'created_at', 'stock_quantity', 'min_stock_level', 'unit', 
  'category', 'subcategory', 'sub_category_2', 'category_2', 'image_url', 'images', 
  'cost_price', 'cost_currency', 'tax_rate', 'brand', 'is_ecom_sync', 'product_type', 
  'price_2', 'price_2_currency', 'is_yemeksepeti_active', 'is_getir_active', 
  'is_trendyol_active', 'is_n11_active', 'website_vis', 'is_website', 'is_favorited', 
  'has_variants', 'variants', 'variants_data', 'website_order', 'pay_tr_link_min', 
  'branch_name', 'branch_slug', 'type', 'original_price', 'original_currency', 
  'seller_guarantee', 'is_active', 'sector_data', 'technical_description', 'market_story', 
  'recipe', 'materials', 'ingredients', 'allergens', 'allergens_data', 'calories', 
  'prep_time_min', 'portion_size', 'sync_group', 'labels', 'is_web_sale', 
  'is_bestseller', 'is_sellable', 'listing_intent', 'intent', 'fihrist_type', 
  'sub_sector', 'status', 'location', 'price_drop', 'price_dropped', 'seller_name', 
  'address', 'phone', 'whatsapp_number', 'store_name', 'store_type', 'store_logo', 
  'meta_title', 'meta_description', 'slug', 'current_mileage', 'paint_report', 
  'is_trade_in_available', 'hp', 'engine', 'transmission', 'fuel', 'fuel_type', 
  'mileage', 'km', 'square_meters', 'rooms', 'building_age', 'floor', 'heating', 
  'furnished', 'in_gated_community', 'dues', 'dues_currency', 'zoning_status', 
  'deed_type', 'kocan_type', 'cpu', 'ram', 'storage', 'care', 'room_count', 'sqm_gross',
  'city', 'district', 'kktc_region', 'kktc_sub_region', 'island', 'plot', 'kktc_title_type',
  'kocan', 'title_deed', 'kaks', 'gabari', 'elektrik_var', 'su_var', 'yol_var',
  'trafo_bedeli', 'kdv_status', 'is_main_road_frontage', 'commercial_devir_status',
  'monthly_rent_income', 'frontage_width', 'ceiling_height', 'water_tank_capacity',
  'subtype', 'material', 'fit', 'collection', 'acceleration',
  // Internal marketing/flags that shouldn't appear as raw spec cards
  'is_weekly_pick', 'is_featured_weekly', 'is_popular', 'weekly_pick', 'featured_weekly',
  'rating', 'synopsis', 'market_story', 'featured_quote', 'spot_quote', 'quote', 'spot',
  'curated_badges', 'curated_badge', 'badges', 'series_color'
]);

const SPEC_KEY_LABELS: Record<string, { tr: string; en: string }> = {
  isbn: { tr: "ISBN", en: "ISBN" },
  page_count: { tr: "Sayfa Sayısı", en: "Page Count" },
  pages: { tr: "Sayfa Sayısı", en: "Pages" },
  cover_type: { tr: "Kapak Türü", en: "Cover Type" },
  paper_type: { tr: "Kağıt Cinsi", en: "Paper Type" },
  publication_year: { tr: "Basım Yılı", en: "Publication Year" },
  publish_year: { tr: "Basım Yılı", en: "Publication Year" },
  edition: { tr: "Baskı Sayısı", en: "Edition" },
  edition_number: { tr: "Baskı Sayısı", en: "Edition" },
  language: { tr: "Dili", en: "Language" },
  original_language: { tr: "Orijinal Dili", en: "Original Language" },
  translator: { tr: "Çevirmen", en: "Translator" },
  dimensions: { tr: "Ebat", en: "Dimensions" },
  size: { tr: "Ebat / Boyut", en: "Size" },
  weight: { tr: "Ağırlık", en: "Weight" },
  color: { tr: "Renk", en: "Color" },
  material: { tr: "Materyal", en: "Material" },
  warranty: { tr: "Garanti Süresi", en: "Warranty" },
  origin: { tr: "Menşei", en: "Origin" },
  publisher: { tr: "Yayınevi", en: "Publisher" },
  author: { tr: "Yazar", en: "Author" },
  model: { tr: "Model", en: "Model" },
  sku: { tr: "Ürün Kodu", en: "SKU" },
  featured_quote: { tr: "Öne Çıkan Alıntı", en: "Featured Quote" },
  spot_quote: { tr: "Öne Çıkan Alıntı", en: "Featured Quote" },
  quote: { tr: "Öne Çıkan Alıntı", en: "Quote" },
  spot: { tr: "Spot / Vurgu", en: "Spotlight" },
  awards: { tr: "Ödüller & Başarılar", en: "Awards & Honors" },
  award: { tr: "Ödül", en: "Award" },
  rating: { tr: "Okur Değerlendirmesi", en: "Rating" },
  latin_name: { tr: "Özgün Ad", en: "Botanical Name" },
  tr_subtitle: { tr: "Ürün Tanımı", en: "Description" },
  meaning_note: { tr: "Kelime Anlamı", en: "Name Meaning" },
  pharmacy_question: { tr: "Danışan İhtiyacı", en: "Skincare Concern" },
  target_skin: { tr: "Hedef Cilt Tipi", en: "Target Skin Type" },
  mandarin_complex: { tr: "Mandarin Complex", en: "Mandarin Complex" },
  botanical_ingredients: { tr: "Bitkisel İçerikler", en: "Botanical Ingredients" },
  active_ingredients: { tr: "Aktif Maddeler", en: "Active Ingredients" },
  packaging: { tr: "Ambalaj & Hacim", en: "Packaging & Volume" },
  box_type: { tr: "Kutu Tipi", en: "Box Type" },
  usage_note: { tr: "Kullanım Önerisi", en: "Usage Note" },
  scent_profile: { tr: "Koku Profili", en: "Scent Profile" },
};

const formatSpecKey = (key: string, lang: string = 'tr') => {
  const cleanKey = key.toLowerCase().replace(/^sector_spec_/, '').replace(/_/g, '_').trim();
  if (SPEC_KEY_LABELS[cleanKey]) {
    return lang === 'en' ? SPEC_KEY_LABELS[cleanKey].en : SPEC_KEY_LABELS[cleanKey].tr;
  }
  const displayKey = cleanKey.replace(/_/g, ' ').replace(/-/g, ' ');
  return displayKey.charAt(0).toUpperCase() + displayKey.slice(1);
};

const formatSpecValue = (value: any, lang: string) => {
  if (typeof value === 'boolean') {
    return value ? (lang === 'tr' ? 'Evet' : 'Yes') : (lang === 'tr' ? 'Hayır' : 'No');
  }
  if (Array.isArray(value)) {
    return value.map(v => typeof v === 'object' ? '' : String(v)).filter(Boolean).join(', ');
  }
  return String(value);
};

export const SectorSpecs: React.FC<SectorSpecsProps> = ({
  sector,
  data,
  onStartTour,
  category,
  name = "",
  description = "",
}) => {
  if (!data || typeof data !== "object") return null;
  const { lang } = useLanguage();

  // Sanitize data: remove any entries matching internal system keys, undefined, null, or raw object strings
  const cleanEntries = Object.entries(data).filter(([key, value]) => {
    if (INTERNAL_SYSTEM_KEYS.has(key) && !key.startsWith('sector_spec_')) return false;
    if (value === undefined || value === null) return false;
    if (typeof value === "function") return false;

    if (Array.isArray(value)) {
      if (value.length === 0) return false;
      if (typeof value[0] === 'object' && value[0] !== null) return false;
    } else if (typeof value === "object") {
      return false;
    }

    const strVal = String(value).trim().toLowerCase();
    if (
      strVal === "" || 
      strVal === "undefined" || 
      strVal === "null" || 
      strVal === "{}" || 
      strVal === "[]" || 
      strVal === "[object object]" ||
      strVal === "false"
    ) {
      return false;
    }

    // Sector Isolation Rule: Book concept terms (Yayınevi, Yazar, Çevirmen, ISBN, Baskı, vb.)
    // MUST NEVER leak into general retail / shopLP stores unless the sector is explicitly bookstore!
    const cleanKey = key.toLowerCase().replace(/^sector_spec_/, '').replace(/_/g, '_').trim();
    const isBookSector = sector === "bookstore" || sector === "book";
    const BOOK_EXCLUSIVE_KEYS = new Set([
      'publisher', 'author', 'translator', 'cover_type', 'paper_type', 
      'publication_year', 'publish_year', 'edition', 'edition_number', 
      'isbn', 'featured_quote', 'spot_quote', 'quote', 'spot', 'award', 'awards', 'rating'
    ]);
    if (!isBookSector && BOOK_EXCLUSIVE_KEYS.has(cleanKey)) {
      return false;
    }

    return true;
  });

  const cleanData = Object.fromEntries(cleanEntries);

  if (cleanEntries.length === 0) return null;

  const getZoningStatus = (title: string, desc: string) => {
    const text = `${title} ${desc}`.toLowerCase();
    if (text.includes("sanayi imarlı") || text.includes("sanayi imar")) {
      return { tr: "Sanayi İmarlı", en: "Industrial Zoned" };
    }
    if (text.includes("ticari imarlı") || text.includes("ticari imar")) {
      return { tr: "Ticari İmarlı", en: "Commercial Zoned" };
    }
    if (text.includes("turizm imarlı") || text.includes("turizm imar") || text.includes("turistik imar")) {
      return { tr: "Turizm İmarlı", en: "Tourism Zoned" };
    }
    if (text.includes("imarsız") || text.includes("tarla") || text.includes("imar izni yok") || text.includes("imar yok")) {
      return { tr: "İmarsız (Tarla / Tarım Vasıflı)", en: "Unzoned (Agricultural Land)" };
    }
    if (text.includes("imarlı") || text.includes("imarli") || text.includes("konut imar")) {
      return { tr: "Konut İmarlı", en: "Residential Zoned" };
    }
    return { tr: "İmarlı (Arsa Vasıflı)", en: "Zoned (Building Land)" };
  };

  const getFuelLabel = (fuel: string) => {
    const labels: any = {
      gasoline: { tr: 'Benzin', en: 'Gasoline' },
      diesel: { tr: 'Dizel', en: 'Diesel' },
      lpg: { tr: 'LPG', en: 'LPG' },
      hybrid: { tr: 'Hibrit', en: 'Hybrid' },
      gasoline_hybrid: { tr: 'Hibrit (Benzin)', en: 'Hybrid (Gasoline)' },
      diesel_hybrid: { tr: 'Hibrit (Dizel)', en: 'Hybrid (Diesel)' },
      electric: { tr: 'Elektrik', en: 'Electric' }
    };
    return labels[fuel]?.[lang] || fuel;
  };

  const getTransmissionLabel = (val: string) => {
    const labels: any = {
      manual: { tr: 'Manuel', en: 'Manual' },
      automatic: { tr: 'Otomatik', en: 'Automatic' },
      semi_automatic: { tr: 'Yarı Otomatik', en: 'Semi-Auto' },
      dual_clutch: { tr: 'Çift Kavrama', en: 'Dual Clutch' }
    };
    return labels[val]?.[lang] || val;
  };

  const renderAutomotive = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {data.hp && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "BEYGİR GÜCÜ" : "HORSEPOWER"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {data.hp} HP
          </p>
        </div>
      )}
      {data.engine && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "MOTOR" : "ENGINE"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {data.engine}
          </p>
        </div>
      )}
      {data.transmission && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "ŞANZIMAN" : "TRANSMISSION"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {getTransmissionLabel(data.transmission)}
          </p>
        </div>
      )}
      {data.fuel && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "YAKIT" : "FUEL"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {getFuelLabel(data.fuel)}
          </p>
        </div>
      )}
      {data.is_trade_in_available !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "TAKAS" : "TRADE-IN"}
          </p>
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${data.is_trade_in_available ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
              {data.is_trade_in_available ? (lang === "tr" ? "KABUL EDİLİYOR" : "ACCEPTED") : (lang === "tr" ? "YOK" : "NONE")}
            </p>
          </div>
        </div>
      )}
      {data.mileage !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "KİLOMETRE" : "MILEAGE"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {Number(data.mileage).toLocaleString()} KM
          </p>
        </div>
      )}
      {data.paint_report && (
        <div className="col-span-full mt-4">
          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            {lang === "tr" ? "EKSPERTİZ / KAPORTA DURUMU" : "EXPERTISE / BODY CONDITION"}
          </h5>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {(() => {
              const report = typeof data.paint_report === 'string' ? JSON.parse(data.paint_report) : data.paint_report;
              const partsDefinition = [
                { id: 'hood', label: lang === 'tr' ? 'Kaput' : 'Hood' },
                { id: 'roof', label: lang === 'tr' ? 'Tavan' : 'Roof' },
                { id: 'trunk', label: lang === 'tr' ? 'Bagaj' : 'Trunk' },
                { id: 'fender_fl', label: lang === 'tr' ? 'Sol Ön Çam.' : 'Front-Left Fender' },
                { id: 'fender_fr', label: lang === 'tr' ? 'Sağ Ön Çam.' : 'Front-Right Fender' },
                { id: 'door_fl', label: lang === 'tr' ? 'Sol Ön Kapı' : 'Front-Left Door' },
                { id: 'door_fr', label: lang === 'tr' ? 'Sağ Ön Kapı' : 'Front-Right Door' },
                { id: 'door_rl', label: lang === 'tr' ? 'Sol Arka Kapı' : 'Rear-Left Door' },
                { id: 'door_rr', label: lang === 'tr' ? 'Sağ Arka Kapı' : 'Rear-Right Door' },
                { id: 'fender_rl', label: lang === 'tr' ? 'Sol Arka Çam.' : 'Rear-Left Fender' },
                { id: 'fender_rr', label: lang === 'tr' ? 'Sağ Arka Çam.' : 'Rear-Right Fender' }
              ];

              return partsDefinition.map(p => {
                const status = report[p.id] || 'original';
                const statusLabels: any = {
                  original: { tr: 'Orijinal', en: 'Original', color: 'bg-emerald-500' },
                  painted: { tr: 'Boyalı', en: 'Painted', color: 'bg-amber-500' },
                  replaced: { tr: 'Değişen', en: 'Replaced', color: 'bg-rose-500' }
                };
                const label = statusLabels[status] || statusLabels.original;

                return (
                  <div key={p.id} className="p-2.5 bg-white border border-slate-100 rounded-xl flex flex-col gap-1 shadow-sm">
                    <span className="text-[9px] font-bold text-slate-500 truncate">{p.label}</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${label.color}`} />
                      <span className="text-[10px] font-black uppercase text-slate-700">{lang === 'tr' ? label.tr : label.en}</span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}
      {data.acceleration && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-amber-500/20 transition-all">
          <p className="text-[8px] font-semibold text-slate-400 tracking-wide mb-1">
            {lang === "tr" ? "0-100 KM/S" : "0-100 KM/H"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-amber-600 transition-colors uppercase">
            {data.acceleration}s
          </p>
        </div>
      )}
    </div>
  );

  const renderFashion = () => (
    <div className="grid grid-cols-2 gap-3">
      {data.material && (
        <div className="p-4 bg-pink-50/50 rounded-2xl border border-pink-100 group hover:border-pink-300 transition-all">
          <p className="text-[8px] font-semibold text-pink-400 tracking-wide mb-1">
            {lang === "tr" ? "KUMAŞ / MATERYAL" : "MATERIAL"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-pink-600 transition-colors uppercase">
            {data.material}
          </p>
        </div>
      )}
      {data.fit && (
        <div className="p-4 bg-pink-50/50 rounded-2xl border border-pink-100 group hover:border-pink-300 transition-all">
          <p className="text-[8px] font-semibold text-pink-400 tracking-wide mb-1">
            {lang === "tr" ? "KESİM / KALIP" : "FIT"}
          </p>
          <p className="text-sm font-semibold text-slate-900 group-hover:text-pink-600 transition-colors uppercase">
            {data.fit}
          </p>
        </div>
      )}
      {data.collection && (
        <div className="col-span-2 p-4 bg-slate-900 rounded-2xl border border-slate-800 group hover:border-amber-500/30 transition-all">
          <p className="text-[8px] font-semibold text-slate-500 tracking-wide mb-1">
            {lang === "tr" ? "KOLEKSİYON" : "COLLECTION"}
          </p>
          <p className="text-sm font-semibold text-amber-500 group-hover:text-amber-400 transition-colors uppercase">
            {data.collection}
          </p>
        </div>
      )}
    </div>
  );

  const renderRealEstate = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {/* Imar Durumu/Zoning Status (Zorunlu Arsa Detayı) */}
      {(category === "land" || name.toLowerCase().includes("imar") || description.toLowerCase().includes("imar")) && (
        <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-150 group hover:border-indigo-300 transition-all col-span-2 shadow-sm">
          <p className="text-[8px] font-black text-indigo-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "İMAR / VASIF DURUMU" : "ZONING & LAND USE"}
          </p>
          <p className="text-sm font-black text-indigo-950 transition-colors uppercase">
            {(() => {
              const status = getZoningStatus(name, description);
              return lang === "tr" ? status.tr : status.en;
            })()}
          </p>
        </div>
      )}

      {data.subtype && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ALT TİP" : "SUBTYPE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.subtype}
          </p>
        </div>
      )}

      {data.square_meters && (
        <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 group hover:border-emerald-300 transition-all">
          <p className="text-[8px] font-black text-emerald-500 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "NET METREKARE" : "NET AREA"}
          </p>
          <p className="text-sm font-black text-emerald-900 transition-colors uppercase">
            {data.square_meters} m²
          </p>
        </div>
      )}
      {data.sqm_gross && data.listing_intent !== 'rent' && (
        <div className="p-4 bg-emerald-55/50 rounded-2xl border border-emerald-100 group hover:border-emerald-300 transition-all">
          <p className="text-[8px] font-black text-emerald-500 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "BRÜT METREKARE" : "GROSS AREA"}
          </p>
          <p className="text-sm font-black text-emerald-900 transition-colors uppercase">
            {data.sqm_gross} m²
          </p>
        </div>
      )}
      {(data.room_count || data.rooms) && category !== "land" && (
        <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 group hover:border-emerald-300 transition-all">
          <p className="text-[8px] font-black text-emerald-500 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ODA SAYISI" : "ROOM COUNT"}
          </p>
          <p className="text-sm font-black text-emerald-950 transition-colors uppercase">
            {data.room_count || data.rooms}
          </p>
        </div>
      )}
      {(data.city || data.kktc_region || data.location) && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ŞEHİR / BÖLGE" : "CITY / REGION"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.kktc_region || data.location || data.city} {data.district ? `/ ${data.district}` : ''}
          </p>
        </div>
      )}
      {data.island && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ADA / PARSEL" : "ISLAND / PLOT"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.island} / {data.plot || '---'}
          </p>
        </div>
      )}
      {(() => {
        const isRent = data.listing_intent === "rent" || data.intent === "rent" || data.fihrist_type === "kiralik" || (data.title || "").toLowerCase().includes("kiralık");
        if (isRent) return null;
        const kocanVal = data.kktc_title_type || data.kocan_type || data.deed_type || data.kocan || data.title_deed;
        if (!kocanVal) return null;
        return (
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
            <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
              {lang === "tr" ? "KOÇAN TİPİ" : "TITLE TYPE"}
            </p>
            <p className="text-sm font-black text-slate-900 transition-colors uppercase">
              {kocanVal}
            </p>
          </div>
        );
      })()}

      {data.is_trade_in_available !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "TAKAS DURUMU" : "TRADE-IN STATUS"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.is_trade_in_available ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{data.is_trade_in_available ? (lang === 'tr' ? 'Takasa Uygun' : 'Available') : (lang === 'tr' ? 'Takasa Kapalı' : 'None')}</span>
          </div>
        </div>
      )}

      {data.kktc_sub_region && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ALT BÖLGE" : "SUB-REGION"}
          </p>
          <p className="text-sm font-black text-indigo-950 transition-colors uppercase">
            {data.kktc_sub_region}
          </p>
        </div>
      )}

      {data.kaks && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "EMSAL / KAKS" : "PLOT RATIO (KAKS)"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.kaks}
          </p>
        </div>
      )}

      {data.gabari && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "GABARİ / KAT SINIRI" : "MAX HEIGHT (GABARI)"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.gabari}
          </p>
        </div>
      )}

      {data.elektrik_var !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ELEKTRİK ALTYAPISI" : "ELECTRICITY INFRASTRUCTURE"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.elektrik_var ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span className="flex items-center gap-1">
              {data.elektrik_var ? <Zap className="w-3.5 h-3.5 text-amber-500" /> : null}
              {data.elektrik_var ? (lang === 'tr' ? 'Altyapı Mevcut' : 'Available') : (lang === 'tr' ? 'Yok' : 'None')}
            </span>
          </div>
        </div>
      )}

      {data.su_var !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "SU ALTYAPISI" : "WATER INFRASTRUCTURE"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.su_var ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span className="flex items-center gap-1">
              {data.su_var ? <Droplets className="w-3.5 h-3.5 text-sky-500" /> : null}
              {data.su_var ? (lang === 'tr' ? 'Altyapı Mevcut' : 'Available') : (lang === 'tr' ? 'Yok' : 'None')}
            </span>
          </div>
        </div>
      )}

      {data.yol_var !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "KADASTRO YOLU" : "ROAD ACCESS"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.yol_var ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{data.yol_var ? (lang === 'tr' ? 'Kadastro Yolu Mevcut' : 'Road Access Available') : (lang === 'tr' ? 'Yok' : 'None')}</span>
          </div>
        </div>
      )}

      {data.trafo_bedeli !== undefined && data.listing_intent !== "rent" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "TRAFO BEDELİ" : "TRANSFORMER FEE"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.trafo_bedeli ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            <span>{data.trafo_bedeli ? (lang === 'tr' ? 'Ödendi' : 'Paid') : (lang === 'tr' ? 'Ödenmedi / Ödenecek' : 'Not Paid')}</span>
          </div>
        </div>
      )}

      {data.kdv_status && data.listing_intent !== "rent" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "KDV DURUMU" : "VAT STATUS"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.kdv_status === 'paid' ? (lang === 'tr' ? 'Ödendi' : 'Paid') : (lang === 'tr' ? 'Ödenecek' : 'To Be Paid')}
          </p>
        </div>
      )}

      {/* Commercial Specific Attributes */}
      {data.is_main_road_frontage && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 group hover:border-amber-300 transition-all">
          <p className="text-[8px] font-black text-amber-700 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "STRATEJİK KONUM" : "STRATEGIC LOCATION"}
          </p>
          <p className="text-sm font-black text-amber-950 transition-colors uppercase flex items-center gap-1.5">
            {lang === "tr" ? "Ana Yol / Cadde Üzeri" : "Main Road Frontage"}
          </p>
        </div>
      )}

      {data.commercial_devir_status && (
        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 group hover:border-blue-300 transition-all">
          <p className="text-[8px] font-black text-blue-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "DEVİR & KİRACI DURUMU" : "TRANSFER / TENANT STATUS"}
          </p>
          <p className="text-sm font-black text-blue-950 transition-colors uppercase">
            {data.commercial_devir_status === 'tenant' ? (lang === "tr" ? "Hazır Kiracılı" : "Tenant Occupied") :
             data.commercial_devir_status === 'devren' ? (lang === "tr" ? "Devren Satılık" : "Business Transfer") :
             (lang === "tr" ? "Boş / Kullanıma Hazır" : "Vacant / Ready")}
          </p>
        </div>
      )}

      {data.monthly_rent_income && data.monthly_rent_income > 0 && (
        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 group hover:border-emerald-300 transition-all">
          <p className="text-[8px] font-black text-emerald-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "AYLIK KİRA GELİRİ" : "MONTHLY RENT INCOME"}
          </p>
          <p className="text-sm font-black text-emerald-950 transition-colors uppercase">
            {data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : data.currency === 'EUR' ? '€' : '₺'}{new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(data.monthly_rent_income)} / {lang === "tr" ? "Ay" : "Mo"}
          </p>
        </div>
      )}

      {data.frontage_width && data.frontage_width > 0 && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase flex items-center gap-1">
            {lang === "tr" ? "VİTRİN / CEPHE GENİŞLİĞİ" : "FRONTAGE WIDTH"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.frontage_width} Meter (m)
          </p>
        </div>
      )}

      {data.ceiling_height && data.ceiling_height > 0 && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase flex items-center gap-1">
            {lang === "tr" ? "TAVAN / VİTRİN YÜKSEKLİĞİ" : "CEILING HEIGHT"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.ceiling_height} Meter (m)
          </p>
        </div>
      )}

      {data.water_tank_capacity && data.water_tank_capacity > 0 && (
        <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 group hover:border-sky-300 transition-all">
          <p className="text-[8px] font-black text-sky-600 tracking-widest mb-1 uppercase flex items-center gap-1">
            <Droplets className="w-3 h-3" /> {lang === "tr" ? "SU DEPOSU KAPASİTESİ" : "WATER TANK CAPACITY"}
          </p>
          <p className="text-sm font-black text-sky-950 transition-colors uppercase">
            {data.water_tank_capacity} {lang === "tr" ? "Ton Su Deposu" : "Ton Water Tank"}
          </p>
        </div>
      )}

      {data.generator_capacity_kva && data.generator_capacity_kva > 0 && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 group hover:border-amber-300 transition-all">
          <p className="text-[8px] font-black text-amber-600 tracking-widest mb-1 uppercase flex items-center gap-1">
            <Zap className="w-3 h-3" /> {lang === "tr" ? "JENERATÖR GÜCÜ" : "GENERATOR POWER"}
          </p>
          <p className="text-sm font-black text-amber-950 transition-colors uppercase">
            {data.generator_capacity_kva} kVA {lang === "tr" ? "Jeneratör" : "Generator"}
          </p>
        </div>
      )}

      {data.entrance_count && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase flex items-center gap-1">
            <DoorClosed className="w-3 h-3" /> {lang === "tr" ? "GİRİŞ / SEVKİYAT KAPISI" : "ENTRANCE COUNT"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.entrance_count}
          </p>
        </div>
      )}

      {data.ground_floor_sqm && data.ground_floor_sqm > 0 && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ZEMİN KAT METRAJI" : "GROUND FLOOR AREA"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.ground_floor_sqm} m²
          </p>
        </div>
      )}

      {data.has_basement && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "BODRUM KAT / DEPO" : "BASEMENT / STORAGE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.basement_sqm ? `${data.basement_sqm} m²` : (lang === "tr" ? "Var" : "Available")}
          </p>
        </div>
      )}

      {data.has_mezzanine && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ASMA KAT / SENDE KAT" : "MEZZANINE FLOOR"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.mezzanine_sqm ? `${data.mezzanine_sqm} m²` : (lang === "tr" ? "Var" : "Available")}
          </p>
        </div>
      )}

      {data.has_outdoor_terrace && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "AÇIK ALAN / TERAS" : "OUTDOOR TERRACE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.outdoor_sqm ? `${data.outdoor_sqm} m²` : (lang === "tr" ? "Var" : "Available")}
          </p>
        </div>
      )}

      {data.toilet_count && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "WC / TUVALET" : "TOILET COUNT"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.toilet_count}
          </p>
        </div>
      )}

      {data.has_chimney !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ENDÜSTRİYEL BACA" : "CHIMNEY / EXHAUST"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.has_chimney ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{data.has_chimney ? (lang === 'tr' ? 'Var' : 'Available') : (lang === 'tr' ? 'Yok' : 'None')}</span>
          </div>
        </div>
      )}

      {data.has_industrial_electricity !== undefined && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "SANAYİ ELEKTRİĞİ" : "THREE-PHASE POWER"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.has_industrial_electricity ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{data.has_industrial_electricity ? (lang === 'tr' ? 'Var (Trifaze)' : 'Available') : (lang === 'tr' ? 'Yok' : 'None')}</span>
          </div>
        </div>
      )}

      {data.has_parking && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "OTOPARK" : "PARKING"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.parking_capacity || (lang === 'tr' ? 'Var' : 'Available')}
          </p>
        </div>
      )}

      {data.hotel_rooms && data.hotel_rooms > 0 && (
        <div className="p-4 bg-purple-50 rounded-2xl border border-purple-100 group hover:border-purple-300 transition-all">
          <p className="text-[8px] font-black text-purple-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "OTEL ODA SAYISI" : "HOTEL ROOMS"}
          </p>
          <p className="text-sm font-black text-purple-950 transition-colors uppercase">
            {data.hotel_rooms} {lang === "tr" ? "Oda" : "Rooms"} {data.hotel_beds ? `(${data.hotel_beds} Yatak)` : ''}
          </p>
        </div>
      )}

      {data.cati_terasi !== undefined && data.listing_intent !== "rent" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ÇATI TERASI" : "ROOF TERRACE"}
          </p>
          <div className="flex items-center gap-1.5 font-black text-sm text-slate-900">
            <span className={`w-1.5 h-1.5 rounded-full ${data.cati_terasi ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{data.cati_terasi ? (lang === 'tr' ? 'Var' : 'Available') : (lang === 'tr' ? 'Yok' : 'None')}</span>
          </div>
        </div>
      )}

      {data.listing_intent === "rent" && data.deposit !== undefined && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 group hover:border-amber-300 transition-all">
          <p className="text-[8px] font-black text-amber-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "DEPOZİTO TUTARI" : "DEPOSIT AMOUNT"}
          </p>
          <p className="text-sm font-black text-amber-950 transition-colors uppercase">
            {data.deposit > 0 ? (
              `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : data.currency === 'EUR' ? '€' : '₺'}${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(data.deposit)}`
            ) : (
              lang === "tr" ? "Depozito Yok" : "No Deposit"
            )}
          </p>
        </div>
      )}

      {data.listing_intent === "rent" && data.billing_period && (
        <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 group hover:border-sky-300 transition-all">
          <p className="text-[8px] font-black text-sky-600 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ÖDEME PERİYODU" : "PAYMENT PERIOD"}
          </p>
          <p className="text-sm font-black text-sky-950 transition-colors uppercase">
            {data.billing_period === 'yearly' ? (lang === "tr" ? 'Yıllık' : 'Yearly') :
             data.billing_period === '3-monthly' ? (lang === "tr" ? '3 Aylık' : '3-Monthly') :
             data.billing_period === '6-monthly' ? (lang === "tr" ? '6 Aylık' : '6-Monthly') :
             (lang === "tr" ? 'Aylık' : 'Monthly')}
          </p>
        </div>
      )}

      {data.building_age && category !== "land" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "BİNA YAŞI" : "BUILDING AGE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.building_age}
          </p>
        </div>
      )}
      {data.floor && category !== "land" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "BULUNDUĞU KAT" : "PROPERTY FLOOR"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.floor} {data.total_floors ? `/ ${data.total_floors}` : ''}
          </p>
        </div>
      )}
      {data.facade && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "CEPHE" : "FACADE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.facade}
          </p>
        </div>
      )}
      {data.heating && category !== "land" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "ISITMA SİSTEMİ" : "HEATING"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.heating}
          </p>
        </div>
      )}
      {category !== "land" && (() => {
        const hasFurnishedField = data.furnished !== undefined || (data as any).furnished_status !== undefined;
        const nameHasFurnished = (name || "").toLowerCase().includes("eşyalı") || (description || "").toLowerCase().includes("eşyalı");
        
        if (!hasFurnishedField && !nameHasFurnished) return null;

        const isFurn = Boolean(
          data.furnished === true ||
          (data as any).furnished === "true" ||
          (data as any).furnished === "esyali" ||
          (data as any).furnished === "furnished" ||
          (data as any).furnished_status === "full" ||
          (data as any).furnished_status === "tam" ||
          nameHasFurnished
        );

        return (
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
            <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
              {lang === "tr" ? "EŞYA DURUMU" : "FURNISHED STATUS"}
            </p>
            <p className="text-sm font-black text-slate-900 transition-colors uppercase flex items-center gap-1.5">
              <span>{isFurn ? "🛋️" : "📦"}</span>
              <span>
                {isFurn 
                  ? (lang === "tr" ? "Eşyalı (Tam Eşyalı)" : "Furnished") 
                  : (lang === "tr" ? "Boş / Eşyasız" : "Unfurnished")}
              </span>
            </p>
          </div>
        );
      })()}
      {data.in_gated_community !== undefined && category !== "land" && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "SİTE İÇİ" : "GATED COMMUNITY"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.in_gated_community ? (lang === "tr" ? "Evet / Site İçi" : "Yes / Gated") : (lang === "tr" ? "Hayır" : "No")}
          </p>
        </div>
      )}
      {data.dues && category !== "land" ? (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-black text-slate-400 tracking-widest mb-1 uppercase">
            {lang === "tr" ? "AİDAT TUTARI" : "DUES FEE"}
          </p>
          <p className="text-sm font-black text-slate-900 transition-colors uppercase">
            {data.dues} {data.dues_currency || 'GBP'}
          </p>
        </div>
      ) : null}
    </div>
  );

  const renderTech = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {data.cpu && (
        <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-semibold text-indigo-400 tracking-wide mb-1">
            {lang === "tr" ? "İŞLEMCİ" : "CPU"}
          </p>
          <p className="text-sm font-semibold text-indigo-900 transition-colors uppercase">
            {data.cpu}
          </p>
        </div>
      )}
      {data.ram && (
        <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-semibold text-indigo-400 tracking-wide mb-1">
            RAM
          </p>
          <p className="text-sm font-semibold text-indigo-900 transition-colors uppercase">
            {data.ram}
          </p>
        </div>
      )}
      {data.storage && (
        <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 group hover:border-indigo-300 transition-all">
          <p className="text-[8px] font-semibold text-indigo-400 tracking-wide mb-1">
            {lang === "tr" ? "DEPOLAMA" : "STORAGE"}
          </p>
          <p className="text-sm font-semibold text-indigo-900 transition-colors uppercase">
            {data.storage}
          </p>
        </div>
      )}
    </div>
  );

  const renderHoreca = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {data.calories && (
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 text-center">
            <span className="text-[8px] font-extrabold text-amber-600 uppercase block mb-0.5">
              {lang === "tr" ? "KALORİ" : "CALORIES"}
            </span>
            <span className="text-xs font-black text-amber-950">
              {data.calories} kcal
            </span>
          </div>
        )}
        {data.prep_time_min && (
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 text-center">
            <span className="text-[8px] font-extrabold text-amber-600 uppercase block mb-0.5">
              {lang === "tr" ? "HAZIRLIK" : "PREP"}
            </span>
            <span className="text-xs font-black text-amber-950">
              ~{data.prep_time_min} {lang === "tr" ? "dk" : "min"}
            </span>
          </div>
        )}
        {data.portion_size && (
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 text-center">
            <span className="text-[8px] font-extrabold text-amber-600 uppercase block mb-0.5">
              {lang === "tr" ? "PORSİYON" : "PORTION"}
            </span>
            <span className="text-xs font-black text-amber-950 truncate block">
              {data.portion_size}
            </span>
          </div>
        )}
      </div>

      {data.allergens && (Array.isArray(data.allergens) ? data.allergens.length > 0 : String(data.allergens).trim()) && (
        <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100">
          <div className="flex items-center gap-1.5 mb-1">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span className="text-[9px] font-extrabold text-rose-700 uppercase tracking-wide">
              {lang === "tr" ? "ALERJEN & BESİN UYARILARI" : "ALLERGENS & WARNINGS"}
            </span>
          </div>
          <p className="text-xs font-semibold text-rose-950">
            {formatAllergensText(data.allergens, lang)}
          </p>
        </div>
      )}

      {(data.ingredients || data.recipe) && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 mb-1">
            <Utensils className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wide">
              {lang === "tr" ? "İÇİNDEKİLER & LEZZET NOTLARI" : "INGREDIENTS & TASTE NOTES"}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed font-normal">
            {String(data.ingredients || data.recipe)}
          </p>
        </div>
      )}
    </div>
  );

  const isSpecialSector = sector === "automotive" || sector === "fashion" || sector === "tech" || sector === "real_estate" || sector === "horeca";
  
  const hasAutomotiveData = sector === "automotive" && (data.hp || data.engine || data.transmission || data.fuel || data.is_trade_in_available !== undefined || data.mileage !== undefined || data.paint_report);
  const hasFashionData = sector === "fashion" && (data.material || data.fit || data.collection);
  const hasTechData = sector === "tech" && (data.cpu || data.ram || data.storage);
  const hasRealEstateData = sector === "real_estate" && (data.square_meters || data.rooms || data.building_age || data.floor || data.heating || data.furnished !== undefined || data.in_gated_community !== undefined || data.dues || data.zoning_status || data.deed_type || data.kocan_type || data.sqm_gross || data.kaks || data.gabari || data.commercial_devir_status || data.monthly_rent_income || data.frontage_width || data.ceiling_height || data.water_tank_capacity || data.is_main_road_frontage);
  const hasHorecaData = sector === "horeca" && (data.calories || data.prep_time_min || data.portion_size || data.allergens || data.ingredients || data.recipe);

  const hasSpecialContent = hasAutomotiveData || hasFashionData || hasTechData || hasRealEstateData || hasHorecaData;

  if (!hasSpecialContent && cleanEntries.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <h4 className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
        <span>{sector === "horeca" ? (lang === "tr" ? "GASTRONOMİ & BESİN PROFİLİ" : "CULINARY & NUTRITIONAL PROFILE") : (lang === "tr" ? "TEKNİK ÖZELLİKLER & BİLGİLER" : "TECHNICAL SPECIFICATIONS")}</span>
        <div className="flex-1 h-[1px] bg-slate-100" />
      </h4>
      {sector === "automotive" && renderAutomotive()}
      {sector === "fashion" && renderFashion()}
      {sector === "tech" && renderTech()}
      {sector === "real_estate" && renderRealEstate()}
      {sector === "horeca" && renderHoreca()}
      
      {/* Custom spec key-values for general products or custom additions */}
      {(cleanEntries.length > 0 && (!isSpecialSector || !hasSpecialContent)) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {cleanEntries.map(([key, value]: [string, any]) => (
            <div
              key={key}
              className="p-2.5 bg-slate-50/80 rounded-xl border border-slate-100/90 hover:border-slate-200 transition-colors"
            >
              <p className="text-[9px] font-semibold text-slate-400 tracking-wider mb-0.5">
                {formatSpecKey(key, lang)}
              </p>
              <p className="text-xs font-bold text-slate-800 break-words">
                {formatSpecValue(value, lang)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
