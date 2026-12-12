export interface BannerItem {
  id: string;
  image_url: string;
  title?: string;
  subtitle?: string;
}

export interface HorecaConfig {
  theme: string;
  font_family: string;
  primary_color: string;
  accent_color: string;
  card_style: string;
  corner_radius: string;
  header_style: string;
  menu_title: string;
  menu_subtitle: string;
  allow_table_orders: boolean;
  allow_waiter_call: boolean;
  allow_bill_request: boolean;
  show_allergens: boolean;
  show_calories: boolean;
  estimated_prep_time: string;
  wifi_ssid: string;
  wifi_password: string;
  table_count: number;
  cover_image: string;
}

export type TxtFn = (tr: string, en: string, el: string) => string;

export const THEME_PRIMARY_COLORS: Record<string, string> = {
  dark_bistro: "#f59e0b",
  warm_amber: "#d97706",
  fresh_emerald: "#059669",
  royal_gold: "#eab308",
  cyber_neon: "#06b6d4",
  italian_trattoria: "#b91c1c",
  vintage_diner: "#db2777",
  ocean_blue: "#0284c7",
  sunset_terracotta: "#c2410c",
  nordic_minimal: "#334155",
  rose_gold_bistro: "#e11d48",
};

export const DEFAULT_HOTEL_AMENITIES = [
  "Açık Havuz",
  "SPA & Wellness",
  "Özel Plaj",
  "Ücretsiz Wi-Fi",
  "Vale & Otopark",
  "Restoran & Bar",
  "24/7 Resepsiyon",
];

export const QUICK_HOTEL_AMENITIES = [
  "Kapalı Isıtmalı Havuz",
  "Çocuk Kulübü",
  "Fitness Salonu",
  "Havaalanı Transferi",
  "Her Şey Dahil Konsept",
  "A La Carte Restoran",
  "Animasyon & Canlı Müzik",
];

export const HORECA_FONT_FAMILIES = [
  { id: "Plus Jakarta Sans", name: "Plus Jakarta Sans (Modern & Clean)" },
  { id: "Playfair Display", name: "Playfair Display (Classic Serif / Fine Dining)" },
  { id: "Inter", name: "Inter (Tech & Crisp)" },
  { id: "Lora", name: "Lora (Artistic Serif)" },
  { id: "Montserrat", name: "Montserrat (Geometric Bold)" },
  { id: "Cinzel", name: "Cinzel (Luxury Roman)" },
  { id: "Merriweather", name: "Merriweather (Readable Serif)" },
  { id: "Poppins", name: "Poppins (Friendly Rounded)" },
];

export const getBannerList = (raw: any): BannerItem[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item, idx) => {
        if (typeof item === "string") {
          return { id: `b-${idx}-${Date.now()}`, image_url: item };
        }
        if (typeof item === "object" && item.image_url) {
          return {
            id: item.id || `b-${idx}`,
            image_url: item.image_url,
            title: item.title,
            subtitle: item.subtitle,
          };
        }
        return null;
      })
      .filter(Boolean) as BannerItem[];
  }
  return [];
};

export const getPresetHeroImages = (txt: TxtFn) => [
  {
    title: txt("Lüks Restoran & Bistro", "Luxury Bistro & Fine Dining", "Πολυτελές Εστιατόριο"),
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: txt("Modern Kafe & Kahve", "Modern Cafe & Artisan Coffee", "Μοντέρνο Καφέ"),
    url: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: txt("İtalyan & Taş Fırın Pizza", "Italian Trattoria & Pizza", "Ιταλικό & Πίτσα"),
    url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: txt("Gurme Burger & Izgara", "Gourmet Grill & Burgers", "Γκουρμέ Μπέργκερ"),
    url: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: txt("Deniz Ürünleri & Akdeniz", "Mediterranean Seafood", "Θαλασσινά & Μεσόγειος"),
    url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: txt("Tatlı & Butik Fırın", "Artisan Bakery & Desserts", "Γλυκά & Αρτοποιείο"),
    url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1600&q=80",
  },
];

export const getPresetHotelHeroImages = (txt: TxtFn) => [
  {
    title: txt("Lüks Resort & Havuz", "Luxury Resort & Pool", "Πολυτελές Θέρετρο & Πισίνα"),
    url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1600",
  },
  {
    title: txt("Deniz Manzaralı Deluxe Süit", "Sea View Deluxe Suite", "Σουίτα με Θέα στη Θάλασσα"),
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=1600&q=80",
  },
  {
    title: txt("Modern Butik Otel & Teras", "Modern Boutique Hotel & Terrace", "Μπουτίκ Ξενοδοχείο"),
    url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1600&q=80",
  },
  {
    title: txt("Akdeniz Sahil Oteli", "Mediterranean Beachfront", "Παραθαλάσσιο Ξενοδοχείο"),
    url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=1600&q=80",
  },
  {
    title: txt("Doğa & Dağ Bungalow", "Nature & Mountain Bungalow", "Μπανγκαλόου στη Φύση"),
    url: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&q=80&w=1600&q=80",
  },
  {
    title: txt("Premium Spa & Wellness", "Premium Spa & Wellness Resort", "Σπα & Ευεξία"),
    url: "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=1600&q=80",
  },
];

export const getHorecaThemes = (txt: TxtFn) => [
  {
    id: "modern_light",
    name: txt("Modern & Ferah (Açık)", "Clean & Modern (Light)", "Μοντέρνο & Καθαρό"),
    desc: txt("Beyaz ve açık gri tonlarında minimalist menü.", "Minimalist menu with crisp white & subtle slate.", "Μινιμαλιστικό μενού."),
    tag: "Popüler",
  },
  {
    id: "dark_bistro",
    name: txt("Koyu Gurme & Bistro", "Dark Bistro & Lounge", "Σκοτεινό Μπιστρό"),
    desc: txt("Siyah ve antrasit arka plan, şık altın/amber vurgular.", "Deep black & charcoal tones with warm gold.", "Αριστοκρατικό μαύρο φόντο."),
    tag: "Fine Dining",
  },
  {
    id: "warm_amber",
    name: txt("Sıcak Ahşap & Kahve", "Warm Amber & Cafe", "Ζεστό Καφέ"),
    desc: txt("Sıcak amber ve kahve tonları.", "Cozy amber & roasted coffee tones.", "Ζεστό κεχριμπάρι."),
    tag: "Kafe & Bakery",
  },
  {
    id: "fresh_emerald",
    name: txt("Taze Yeşil & Botanik", "Fresh Botanical", "Φρέσκο Βοτανικό"),
    desc: txt("Organik ve ferah zümrüt yeşili konsept.", "Organic emerald green for wholesome dining.", "Οργανικό σμαραγδί."),
    tag: "Sağlıklı",
  },
  {
    id: "royal_gold",
    name: txt("Kraliyet Altın & Siyah", "Royal Gold & Black", "Βασιλικό Χρυσό"),
    desc: txt("Lüks oteller ve prestijli restoranlar için altın detaylar.", "Luxury gold accents for elite venues.", "Πολυτελές χρυσό."),
    tag: "Lüks",
  },
  {
    id: "cyber_neon",
    name: txt("Neon Cyberpunk Bistro", "Cyber Neon Bistro", "Cyber Neon"),
    desc: txt("Koyu zemin üzerinde canlı turkuaz ve fuşya neonlar.", "Vibrant cyan & magenta neon glows.", "Neon στυλ."),
    tag: "Modern Bar",
  },
  {
    id: "italian_trattoria",
    name: txt("İtalyan Trattoria", "Italian Trattoria", "Ιταλική Τρατορία"),
    desc: txt("Sıcak terracotta ve klasik İtalyan bistro havası.", "Warm terracotta and rustic Italian vibes.", "Ιταλική ατμόσφαιρα."),
    tag: "Pizzeria",
  },
  {
    id: "vintage_diner",
    name: txt("Vintage Retro Diner", "Vintage Retro Diner", "Retro Diner"),
    desc: txt("50'ler nostaljik amerikan lokantası konsepti.", "Classic retro 1950s diner palette.", "Vintage στυλ."),
    tag: "Burger & Shake",
  },
  {
    id: "ocean_blue",
    name: txt("Okyanus Mavisi", "Ocean Blue & Marine", "Ωκεανός"),
    desc: txt("Deniz ürünleri ve ferah yazlık mekanlar için mavi tonlar.", "Crisp marine blue for seafood & coastal dining.", "Θαalassinό."),
    tag: "Balık & Deniz",
  },
  {
    id: "sunset_terracotta",
    name: txt("Gün Batımı Terracotta", "Sunset Terracotta", "Ηλιοβασίλεμα"),
    desc: txt("Sıcak turuncu ve gün batımı gradyanları.", "Warm sunset orange and earthy tones.", "Ζεστά χρώματα."),
    tag: "Terrace Bar",
  },
  {
    id: "nordic_minimal",
    name: txt("İskandinav Minimal", "Nordic Minimal", "Σκανδιναβικό"),
    desc: txt("Soğuk gri, taş ve yalın İskandinav tasarımı.", "Scandi clean stone & slate minimalism.", "Minimal."),
    tag: "Butik Kafe",
  },
  {
    id: "rose_gold_bistro",
    name: txt("Rose Gold & Kadife", "Rose Gold & Velvet", "Rose Gold"),
    desc: txt("Zarif gül kurusu ve şık tasarım detayları.", "Sophisticated rose gold and velvet accents.", "Zarif."),
    tag: "Patisserie",
  },
];
