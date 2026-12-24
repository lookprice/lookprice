import bcrypt from "bcryptjs";
import { pool } from "../models/db";

export const CORIA_DEFAULT_NETFLIX_CONFIG = {
  storefront_architecture: "cosmetic_atelier",
  theme_mode: "light",
  show_theme_toggle: true,
  primary_color: "#1A1410",
  accent_color: "#C57B2E",
  cart_button_color: "#1A1410",
  inspect_button_color: "#C57B2E",
  featured_badge_color: "#2D5A3D",
  hero_enabled: true,
  hero_badge_text: "AMANOS DAĞLARI · MANDARİN COMPLEX",
  hero_title: "Amanos’un Doğasından Cildinin Işıltısına",
  hero_subtitle:
    "Mandalina yaprağı suyu ve soğuk sıkım kabuk yağı ile geliştirilen 5 botanik seri; eczacı rehberliğinde cildinizin gerçek ihtiyacına yanıt verir.",
  hero_cta_text: "Koleksiyonu Keşfet",
  hero_banner_url: "/assets/coria/coria_woman_hero.webp",
  hero_autoplay_interval: 6,
  hero_brightness: 125,
  hero_contrast: 106,
  hero_overlay_opacity: 20,
  hero_glow_effect: true,
  show_hero_badges: true,
  show_announcement_bar: true,
  announcement_text:
    "🌿 Amanos Dağları’ndan Mandarin Complex ile Formüle Edilen Beş Seri · 1.500 TL Üzeri Ücretsiz Kargo",
  show_quick_add_cart: true,
  show_stock_badge: true,
  show_old_price: true,
  enable_hover_zoom: true,
  // Generalized shopLP Dynamic Light & Motion Effect (no wireframe/render effect)
  visual_effect_preset: "editorial_shimmer_veil",
  visual_effect_speed_sec: 6,
  visual_effect_trigger: "auto",
  visual_effect_interactive_toggle: true,
  // Single-page editorial storytelling & pharmacist routine labels (editable via Hero Tab)
  editorial_story_eyebrow: "AMANOS · MANDARİN COMPLEX BİLİMİ",
  editorial_story_title: "Her Şey Hatay’daki Bir Mandalina Bahçesinde Başladı",
  editorial_story_body:
    "Amanos eteklerindeki ovada kış, mandalina hasadıyla geçer. Bahçelerde yıl boyu yeşil kalan mandalina yaprağının suyu ile aralık hasadının kabuk yağı her CORIA formülünde Mandarin Complex olarak bir araya gelir ve ürünün kendi bakım aktifiyle sinerji içinde çalışır.",
  editorial_story_image_url: "/assets/coria/coria_cover_jar.webp",
  editorial_routine_eyebrow: "ECZANE ÖNERİ HARİTASI",
  editorial_routine_title: "Danışan Ne Diyor, Eczacı Ne Önerir?",
};

export const CORIA_OPERATOR_CATEGORIES = [
  {
    name: "EpiPure",
    sub_categories: ["Yüz Temizleme", "Vücut Temizleme", "Makyaj Temizleme"],
    is_visible: true,
    description:
      "Cildi kurutmadan temizleyen üç ürün: yüz, vücut ve makyaj için. Taze yaprak ve mandalina kabuk yağı dengesi.",
    image_url: "/assets/coria/coria_series_epipure.webp",
    tax_rate: 20,
  },
  {
    name: "Barrier Lamella",
    sub_categories: ["Nemlendirici Tonik", "Bariyer Kremi", "Vücut Losyonu"],
    is_visible: true,
    description:
      "Cildin koruyucu katmanını destekleyen parfümsüz nem serisi. Saf mandalina yaprağı suyu ve seramid NP.",
    image_url: "/assets/coria/coria_series_barrier_lamella.webp",
    tax_rate: 20,
  },
  {
    name: "Clear Pora",
    sub_categories: ["Arındırıcı Tonik", "Lokal Serum", "Jel Krem", "Kil Maskesi"],
    is_visible: true,
    description:
      "Yağlı ve karma ciltte gözenek görünümü ve dengeli arınma için dört hedefli formül.",
    image_url: "/assets/coria/coria_series_clear_pora.webp",
    tax_rate: 20,
  },
  {
    name: "Tone Lumen",
    sub_categories: ["Ton Eşitleyici Tonik", "C Vitamini Serumu", "Leke Bakım Serumu"],
    is_visible: true,
    description:
      "Olgun mandalina özleri, C vitamini ve niasinamid ile daha eşit ve canlı görünen bir cilt tonu için üç ürün.",
    image_url: "/assets/coria/coria_series_tone_lumen.webp",
    tax_rate: 20,
  },
  {
    name: "Age Nucleus",
    sub_categories: ["Q10 Serum", "Retinol Gece Kremi", "Göz Çevresi Bakımı"],
    is_visible: true,
    description:
      "Olgun ve yorgun görünen cilt için Koenzim Q10, Retinol ve Kafein ile yenileyici hücresel bakım.",
    image_url: "/assets/coria/coria_series_age_nucleus.webp",
    tax_rate: 20,
  },
];

interface CoriaProductSeed {
  barcode: string;
  sku: string;
  product_code: string;
  name: string;
  latin_name: string;
  tr_subtitle: string;
  meaning_note: string;
  category: string;
  sub_category: string;
  price: number;
  old_price?: number;
  cost_price: number;
  stock_quantity: number;
  volume_ml: number;
  packaging: string;
  box_type: string;
  pharmacy_question: string;
  target_skin: string;
  mandarin_complex: string;
  botanical_ingredients: string[];
  active_ingredients: string[];
  usage_note: string;
  series_color: string;
  scent_profile: string;
  is_bestseller: boolean;
  image_url: string;
  images: string[];
  labels: string[];
}

export const CORIA_PRODUCTS: CoriaProductSeed[] = [
  // ================= 1. EPIPURE =================
  {
    barcode: "8684102000017",
    sku: "COR-EPI-01",
    product_code: "COR-EPI-01",
    name: "Soft Cleansing Gel",
    latin_name: "Albedo Cleansing Gel",
    tr_subtitle: "Nazik Yüz Temizleme Jeli",
    meaning_note:
      "Albedo, mandalina kabuğunun içindeki yumuşak beyaz katmandır; nazik temizliği anlatır.",
    category: "EpiPure",
    sub_category: "Yüz Temizleme",
    price: 485,
    old_price: 560,
    cost_price: 195,
    stock_quantity: 85,
    volume_ml: 300,
    packaging: "300 ml PET şişe, disk kapak",
    box_type: "Kutusuz PET Şişe",
    pharmacy_question:
      "“Yüzümü yıkayınca cildim geriliyor. Hassas cildime hangi temizleyiciyi kullanayım?”",
    target_skin: "Tüm cilt tipleri (Hassas cilt uyumlu)",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Papatya", "Yeşil çay", "Lavanta suyu"],
    active_ingredients: ["Pantenol", "Allantoin", "Gliserin"],
    usage_note: "Sabah ve akşam nemli cilde nazikçe masaj yaparak uygulayın ve ılık suyla durulayın.",
    series_color: "#5B7843",
    scent_profile: "Hafif Botanik Mandalina",
    is_bestseller: true,
    image_url: "/assets/coria/coria_studio_cleansing_gel.webp",
    images: [
      "/assets/coria/coria_studio_cleansing_gel.webp",
      "/assets/coria/coria_series_epipure.webp",
    ],
    labels: ["Çok Satan", "Temel Rutin"],
  },
  {
    barcode: "8684102000024",
    sku: "COR-EPI-02",
    product_code: "COR-EPI-02",
    name: "Clarifying Body Wash",
    latin_name: "Purus Body Wash",
    tr_subtitle: "Arındırıcı Vücut Jeli",
    meaning_note: 'Purus, Latincede "temiz, saf" demektir.',
    category: "EpiPure",
    sub_category: "Vücut Temizleme",
    price: 460,
    cost_price: 185,
    stock_quantity: 64,
    volume_ml: 300,
    packaging: "300 ml PET şişe, disk kapak",
    box_type: "Kutusuz PET Şişe",
    pharmacy_question:
      "“Sırtım ve göğsüm yağlanıyor, gözeneklerim tıkanıyor. Vücut için ne kullanayım?”",
    target_skin: "Düzensiz ve yağlanmaya eğilimli vücut cildi; sırt ve göğüs",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Söğüt kabuğu", "Isırgan", "Çay ağacı"],
    active_ingredients: ["Salisilik asit", "Laktik asit", "Allantoin"],
    usage_note: "Duşta köpürterek 1–2 dakika bekletip durulayın.",
    series_color: "#5B7843",
    scent_profile: "Ferah Botanik",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_body_wash.webp",
    images: [
      "/assets/coria/coria_prod_body_wash.webp",
      "/assets/coria/coria_series_epipure.webp",
    ],
    labels: ["Gözenek Karşıtı"],
  },
  {
    barcode: "8684102000031",
    sku: "COR-EPI-03",
    product_code: "COR-EPI-03",
    name: "Mandarin Duo",
    latin_name: "Mandarin Duo",
    tr_subtitle: "Mandalina İki Fazlı Temizleyici",
    meaning_note: "İki faz ve mandalina; hem yağlı hem su bazlı kalıntıları tek adımda çözer.",
    category: "EpiPure",
    sub_category: "Makyaj Temizleme",
    price: 510,
    cost_price: 210,
    stock_quantity: 72,
    volume_ml: 300,
    packaging: "300 ml PET şişe, disk kapak",
    box_type: "Kutusuz PET Şişe",
    pharmacy_question:
      "“Makyajımı ve güneş kremimi cildimi kurutmadan tek seferde nasıl çıkarırım?”",
    target_skin: "Makyaj ve güneş koruyucu kullananlar",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Aynısefa yağı", "Tatlı badem yağı", "Susam yağı"],
    active_ingredients: ["E vitamini", "Bisabolol", "Allantoin"],
    usage_note: "Kullanmadan önce iki faz karışana dek çalkalayın, pamukla nazikçe uygulayın.",
    series_color: "#5B7843",
    scent_profile: "Taze Mandalina",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_mandarin_duo.webp",
    images: [
      "/assets/coria/coria_prod_mandarin_duo.webp",
      "/assets/coria/coria_series_epipure.webp",
    ],
    labels: ["Çift Fazlı", "Temel Rutin"],
  },

  // ================= 2. BARRIER LAMELLA =================
  {
    barcode: "8684102000048",
    sku: "COR-BRL-01",
    product_code: "COR-BRL-01",
    name: "Mandarin Leaf Tonic",
    latin_name: "Folia Tonic",
    tr_subtitle: "Nem Dengeleyici Tonik",
    meaning_note:
      'Folia, Latincede "yapraklar" demektir; toniğin saf mandalina yaprağı suyundan yapıldığını anlatır.',
    category: "Barrier Lamella",
    sub_category: "Nemlendirici Tonik",
    price: 540,
    old_price: 620,
    cost_price: 220,
    stock_quantity: 90,
    volume_ml: 100,
    packaging: "100 ml cam şişe, sprey başlık",
    box_type: "Kutu 1 · 100 ml cam şişe",
    pharmacy_question:
      "“Gün içinde cildim geriliyor. Makyajın üstüne de sıkabileceğim bir şey var mı?”",
    target_skin: "Kuru, normal ve hassas cilt",
    mandarin_complex: "Mandalina yaprağı suyu",
    botanical_ingredients: ["Aynısefa", "Aloe vera", "Gotu kola"],
    active_ingredients: ["Hyaluronik asit", "Pantenol", "Gliserin"],
    usage_note: "Gün içinde dilediğiniz an 20 cm mesafeden püskürtün; makyaj üstü kullanıma uygundur.",
    series_color: "#2C5E3B",
    scent_profile: "Parfümsüz",
    is_bestseller: false,
    image_url: "/assets/coria/coria_studio_tonic_mist.webp",
    images: [
      "/assets/coria/coria_studio_tonic_mist.webp",
      "/assets/coria/coria_series_barrier_lamella.webp",
    ],
    labels: ["Parfümsüz", "Temel Rutin"],
  },
  {
    barcode: "8684102000055",
    sku: "COR-BRL-02",
    product_code: "COR-BRL-02",
    name: "Ceramide Barrier Cream",
    latin_name: "Cutis Ceramide Cream",
    tr_subtitle: "Seramidli Bariyer Kremi",
    meaning_note:
      'Cutis, Latincede "deri" demektir; cildin koruyucu lameller katmanını onarır.',
    category: "Barrier Lamella",
    sub_category: "Bariyer Kremi",
    price: 790,
    old_price: 890,
    cost_price: 320,
    stock_quantity: 110,
    volume_ml: 50,
    packaging: "50 ml cam kavanoz",
    box_type: "Kutu 2 · 50 ml cam kavanoz",
    pharmacy_question:
      "“Cildim kuruyor, pul pul oluyor. Her gün kullanabileceğim bir krem var mı?”",
    target_skin: "Normal, kuru ve hassas cilt",
    mandarin_complex: "Mandalina yaprağı suyu",
    botanical_ingredients: ["Shea yağı", "Avokado yağı", "Aynısefa"],
    active_ingredients: ["Seramid NP", "Çinko oksit", "Niasinamid"],
    usage_note: "Sabah ve akşam temizlenmiş ve toniklenmiş cilde yeterli miktarda uygulayın.",
    series_color: "#2C5E3B",
    scent_profile: "Parfümsüz",
    is_bestseller: true,
    image_url: "/assets/coria/coria_studio_cream.webp",
    images: [
      "/assets/coria/coria_studio_cream.webp",
      "/assets/coria/coria_cover_jar.webp",
      "/assets/coria/coria_series_barrier_lamella.webp",
    ],
    labels: ["Çok Satan", "Parfümsüz", "Bariyer Onarıcı"],
  },
  {
    barcode: "8684102000062",
    sku: "COR-BRL-03",
    product_code: "COR-BRL-03",
    name: "Ceramide Body Lotion",
    latin_name: "Cutis Body Lotion",
    tr_subtitle: "Seramidli Vücut Losyonu",
    meaning_note: 'Cutis, Latincede "deri" demektir; duş sonrası kuruluğu yatıştırır.',
    category: "Barrier Lamella",
    sub_category: "Vücut Losyonu",
    price: 640,
    cost_price: 255,
    stock_quantity: 58,
    volume_ml: 100,
    packaging: "100 ml cam şişe, pompa / tüp seçeneği",
    box_type: "Kutu 1 · 100 ml cam şişe",
    pharmacy_question: "“Duştan sonra vücudum kuruyor ve geriliyor.”",
    target_skin: "Kuru ve çok kuru vücut cildi",
    mandarin_complex: "Mandalina yaprağı suyu",
    botanical_ingredients: ["Üzüm çekirdeği yağı", "Tatlı badem yağı", "Hindistan cevizi yağı"],
    active_ingredients: ["Seramid NP", "Gliserin", "E vitamini"],
    usage_note: "Duştan hemen sonra hafif nemli vücut cildine uygulayın.",
    series_color: "#2C5E3B",
    scent_profile: "Parfümsüz",
    is_bestseller: false,
    image_url: "/assets/coria/coria_studio_body_lotion.webp",
    images: [
      "/assets/coria/coria_studio_body_lotion.webp",
      "/assets/coria/coria_series_barrier_lamella.webp",
    ],
    labels: ["Parfümsüz"],
  },

  // ================= 3. CLEAR PORA =================
  {
    barcode: "8684102000079",
    sku: "COR-CLP-01",
    product_code: "COR-CLP-01",
    name: "AHA BHA Toner",
    latin_name: "AHA BHA Toner",
    tr_subtitle: "AHA BHA Arındırıcı Tonik",
    meaning_note: "Eczacının doğrudan etkin maddesiyle aradığı hedefli gözenek toniği.",
    category: "Clear Pora",
    sub_category: "Arındırıcı Tonik",
    price: 580,
    old_price: 650,
    cost_price: 230,
    stock_quantity: 95,
    volume_ml: 100,
    packaging: "100 ml cam şişe, pompa",
    box_type: "Kutu 1 · 100 ml cam şişe",
    pharmacy_question: "“Gözeneklerim belirgin, burnumda siyah nokta var.”",
    target_skin: "Yağlı ve karma cilt",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Huş yaprağı", "Ardıç", "Servi"],
    active_ingredients: ["Glikolik asit", "Salisilik asit", "Bisabolol"],
    usage_note: "Yalnızca akşam rutininde pamukla uygulayın; ertesi gün güneş koruyucu kullanın.",
    series_color: "#77852E",
    scent_profile: "Botanik Arındırıcı",
    is_bestseller: true,
    image_url: "/assets/coria/coria_studio_aha_toner.webp",
    images: [
      "/assets/coria/coria_studio_aha_toner.webp",
      "/assets/coria/coria_series_clear_pora.webp",
    ],
    labels: ["Çok Satan", "Gözenek & Akne"],
  },
  {
    barcode: "8684102000086",
    sku: "COR-CLP-02",
    product_code: "COR-CLP-02",
    name: "Local Care Serum",
    latin_name: "Punctum Serum",
    tr_subtitle: "Lokal Bakım Serumu",
    meaning_note:
      'Punctum, Latincede "nokta" demektir; yalnız gereken bölgeye sürülen yoğun serumu anlatır.',
    category: "Clear Pora",
    sub_category: "Lokal Serum",
    price: 620,
    cost_price: 245,
    stock_quantity: 74,
    volume_ml: 30,
    packaging: "30 ml / 50 ml cam şişe, damlalık",
    box_type: "Kutu 3 · damlalıklı şişe",
    pharmacy_question: "“T bölgem yağlanıyor, gözeneklerim belirginleşiyor.”",
    target_skin: "Yağlı ve karma ciltte gereken T bölgesi",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Adaçayı", "Biberiye", "Okaliptüs"],
    active_ingredients: ["Salisilik asit", "Niasinamid", "Allantoin"],
    usage_note: "Sabah rutininde yalnızca T bölgesine veya kusurlu alanlara bölgesel uygulayın.",
    series_color: "#77852E",
    scent_profile: "Bitkisel Okaliptüs",
    is_bestseller: false,
    image_url: "/assets/coria/coria_studio_serum.webp",
    images: [
      "/assets/coria/coria_studio_serum.webp",
      "/assets/coria/coria_series_clear_pora.webp",
    ],
    labels: ["Lokal Bakım"],
  },
  {
    barcode: "8684102000093",
    sku: "COR-CLP-03",
    product_code: "COR-CLP-03",
    name: "Light Gel Cream",
    latin_name: "Tenuis Gel Cream",
    tr_subtitle: "Hafif Nemlendirici Jel Krem",
    meaning_note:
      'Tenuis, Latincede "ince, hafif" demektir; cildi ağırlaştırmayan su bazlı nemi anlatır.',
    category: "Clear Pora",
    sub_category: "Jel Krem",
    price: 690,
    cost_price: 270,
    stock_quantity: 68,
    volume_ml: 50,
    packaging: "50 ml cam kavanoz",
    box_type: "Kutu 2 · 50 ml cam kavanoz",
    pharmacy_question: "“Cildim yağlı. Nemlendirici sürünce ağırlaşıyor, parlıyor.”",
    target_skin: "Yağlı ve karma cilt",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Mersin suyu", "Keten tohumu yağı", "Yeşil çay"],
    active_ingredients: ["Hyaluronik asit", "Pantenol", "Bisabolol"],
    usage_note: "Yağlı ciltlerde parlama yapmadan sabah-akşam hafif nem bariyeri sağlar.",
    series_color: "#77852E",
    scent_profile: "Taze Yeşil Mandalina",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_light_gel_cream.webp",
    images: [
      "/assets/coria/coria_prod_light_gel_cream.webp",
      "/assets/coria/coria_series_clear_pora.webp",
    ],
    labels: ["Oil-Free Doku"],
  },
  {
    barcode: "8684102000109",
    sku: "COR-CLP-04",
    product_code: "COR-CLP-04",
    name: "Charcoal Clay Mask",
    latin_name: "Carbo Clay Mask",
    tr_subtitle: "Kömürlü Kil Maskesi",
    meaning_note: 'Carbo, Latincede "kömür" demektir; aktif kömür ve çift kil sinerjisini anlatır.',
    category: "Clear Pora",
    sub_category: "Kil Maskesi",
    price: 560,
    cost_price: 215,
    stock_quantity: 52,
    volume_ml: 50,
    packaging: "50 ml cam kavanoz / tüp seçeneği",
    box_type: "Kutu 2 · 50 ml cam kavanoz",
    pharmacy_question: "“Haftada bir yapabileceğim arındırıcı bir maske var mı?”",
    target_skin: "Yağlı ve karma cilt; haftada bir ya da iki kez",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Gül", "Nane", "Sardunya"],
    active_ingredients: ["Aktif kömür", "Bentonit kil", "Kaolen kil"],
    usage_note: "Haftada 1–2 kez ince tabaka uygulayıp 10 dakika sonra ılık suyla durulayın.",
    series_color: "#77852E",
    scent_profile: "Nane & Kil",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_charcoal_mask.webp",
    images: [
      "/assets/coria/coria_prod_charcoal_mask.webp",
      "/assets/coria/coria_series_clear_pora.webp",
    ],
    labels: ["Haftalık Detoks"],
  },

  // ================= 4. TONE LUMEN =================
  {
    barcode: "8684102000116",
    sku: "COR-TNL-01",
    product_code: "COR-TNL-01",
    name: "Brightening Toner",
    latin_name: "Lucida Toner",
    tr_subtitle: "Ton Eşitleyici Tonik",
    meaning_note: 'Lucida, Latincede "ışıklı" demektir; canlı ve aydınlık görünen cilt tonunu anlatır.',
    category: "Tone Lumen",
    sub_category: "Ton Eşitleyici Tonik",
    price: 590,
    cost_price: 240,
    stock_quantity: 62,
    volume_ml: 100,
    packaging: "100 ml cam şişe, pompa",
    box_type: "Kutu 1 · 100 ml cam şişe",
    pharmacy_question: "“Cildim donuk, tonum eşit değil. Tonik olarak ne önerirsiniz?”",
    target_skin: "Ton eşitsizliği görünümü olan cilt",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Ölmez çiçeği", "Gül suyu", "Neroli"],
    active_ingredients: ["Laktik asit", "Niasinamid", "Pantenol"],
    usage_note: "Gündüz ve akşam pamukla uygulayın; gündüz güneş koruyucu ile destekleyin.",
    series_color: "#D17A0E",
    scent_profile: "Olgun Mandalina & Neroli",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_brightening_toner.webp",
    images: [
      "/assets/coria/coria_prod_brightening_toner.webp",
      "/assets/coria/coria_series_tone_lumen.webp",
    ],
    labels: ["Işıltı"],
  },
  {
    barcode: "8684102000123",
    sku: "COR-TNL-02",
    product_code: "COR-TNL-02",
    name: "Vitamin C Night Serum",
    latin_name: "Vesper C Serum",
    tr_subtitle: "C Vitamini Gece Serumu",
    meaning_note: 'Vesper, Latincede "akşam" demektir; gece boyunca cilde ışıltı kazandıran serumu anlatır.',
    category: "Tone Lumen",
    sub_category: "C Vitamini Serumu",
    price: 860,
    old_price: 960,
    cost_price: 345,
    stock_quantity: 88,
    volume_ml: 30,
    packaging: "30 ml / 50 ml cam şişe, damlalık",
    box_type: "Kutu 3 · damlalıklı şişe",
    pharmacy_question: "“Cildim yorgun ve ışıltısız görünüyor.”",
    target_skin: "Donuk ve yorgun görünen cilt",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Aronya", "Yeşil çay", "Ölmez çiçeği suyu"],
    active_ingredients: ["C vitamini", "E vitamini", "Hyaluronik asit"],
    usage_note: "Akşam rutininizde 3-4 damla uygulayın; Retinol gece kremi ile aynı akşam üst üste sürmeyin.",
    series_color: "#D17A0E",
    scent_profile: "Olgun Narenciye",
    is_bestseller: true,
    image_url: "/assets/coria/coria_prod_vitc_serum.webp",
    images: [
      "/assets/coria/coria_prod_vitc_serum.webp",
      "/assets/coria/coria_series_tone_lumen.webp",
    ],
    labels: ["Çok Satan", "Gece Işıltısı"],
  },
  {
    barcode: "8684102000130",
    sku: "COR-TNL-03",
    product_code: "COR-TNL-03",
    name: "Even Tone Drops",
    latin_name: "Aequa Drops",
    tr_subtitle: "Ton Eşitleyici Emülsiyon Serum",
    meaning_note: 'Aequa, Latincede "eşit" demektir; leke görünümünü hedefleyen dengeli tonu anlatır.',
    category: "Tone Lumen",
    sub_category: "Leke Bakım Serumu",
    price: 840,
    cost_price: 335,
    stock_quantity: 70,
    volume_ml: 30,
    packaging: "30 ml / 50 ml cam şişe, damlalık",
    box_type: "Kutu 3 · damlalıklı şişe",
    pharmacy_question: "“Yüzümdeki leke görünümü için ne kullanayım?”",
    target_skin: "Leke görünümü olan cilt",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Meyan kökü", "Kuşburnu yağı", "Papatya"],
    active_ingredients: ["Niasinamid", "Bisabolol", "Hyaluronik asit"],
    usage_note: "Sabah ve akşam lekeli bölgelere veya tüm yüze uygulayın; gündüz SPF kullanın.",
    series_color: "#D17A0E",
    scent_profile: "İpeksi Emülsiyon",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_even_tone_drops.webp",
    images: [
      "/assets/coria/coria_prod_even_tone_drops.webp",
      "/assets/coria/coria_series_tone_lumen.webp",
    ],
    labels: ["Leke Karşıtı"],
  },

  // ================= 5. AGE NUCLEUS =================
  {
    barcode: "8684102000147",
    sku: "COR-AGN-01",
    product_code: "COR-AGN-01",
    name: "Q10 Renewal Serum",
    latin_name: "Q10 Renewal Serum",
    tr_subtitle: "Koenzim Q10'lu Yenileyici Serum (emülsiyon serum)",
    meaning_note: "Eczanede bilinen etkin madde adı; sabah ve akşam ince çizgi karşıtı bakım.",
    category: "Age Nucleus",
    sub_category: "Q10 Serum",
    price: 920,
    old_price: 1050,
    cost_price: 380,
    stock_quantity: 78,
    volume_ml: 30,
    packaging: "30 ml / 50 ml cam şişe, damlalık",
    box_type: "Kutu 3 · damlalıklı şişe",
    pharmacy_question:
      "“İnce çizgilerim belirginleşti. Sabah da kullanabileceğim bir serum var mı?”",
    target_skin: "Olgun ve yorgun görünen cilt; sabah ve akşam",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["Akgünlük", "Argan yağı", "Gotu kola"],
    active_ingredients: ["Koenzim Q10", "E vitamini", "Hyaluronik asit"],
    usage_note: "Sabah ve akşam nemlendirici öncesi cilde nazikçe masaj yaparak uygulayın.",
    series_color: "#B45318",
    scent_profile: "Mandalina Kehribarı",
    is_bestseller: true,
    image_url: "/assets/coria/coria_prod_q10_serum.webp",
    images: [
      "/assets/coria/coria_prod_q10_serum.webp",
      "/assets/coria/coria_series_age_nucleus.webp",
    ],
    labels: ["Çok Satan", "Gündüz & Gece"],
  },
  {
    barcode: "8684102000154",
    sku: "COR-AGN-02",
    product_code: "COR-AGN-02",
    name: "Retinol Night Cream",
    latin_name: "Retinol Night Cream",
    tr_subtitle: "Retinollü Gece Kremi",
    meaning_note: "Işığa duyarlı opak cam kavanozda yoğun gece yenileme kompleksi.",
    category: "Age Nucleus",
    sub_category: "Retinol Gece Kremi",
    price: 980,
    old_price: 1120,
    cost_price: 410,
    stock_quantity: 65,
    volume_ml: 50,
    packaging: "50 ml cam kavanoz, opak",
    box_type: "Kutu 2 · 50 ml cam kavanoz",
    pharmacy_question: "“Kırışıklık görünümü için gece ne sürebilirim?”",
    target_skin: "Olgun cilt; akşam kullanımı",
    mandarin_complex: "Mandalina yaprağı suyu · Mandalina kabuk yağı",
    botanical_ingredients: ["İncir", "Kuşburnu yağı", "Kakao yağı"],
    active_ingredients: ["Retinol", "Seramid NP", "E vitamini"],
    usage_note:
      "Yalnızca akşamları kullanın. İlk kullanımda haftada 2–3 akşam ile başlayın; ertesi gün SPF sürün.",
    series_color: "#B45318",
    scent_profile: "Sıcak Kehribar",
    is_bestseller: true,
    image_url: "/assets/coria/coria_prod_retinol_cream.webp",
    images: [
      "/assets/coria/coria_prod_retinol_cream.webp",
      "/assets/coria/coria_cover_jar.webp",
      "/assets/coria/coria_series_age_nucleus.webp",
    ],
    labels: ["Çok Satan", "Gece Yenileme"],
  },
  {
    barcode: "8684102000161",
    sku: "COR-AGN-03",
    product_code: "COR-AGN-03",
    name: "Caffeine Eye Roll-On",
    latin_name: "Vigil Roll-On",
    tr_subtitle: "Göz Çevresi Roll-On",
    meaning_note: 'Vigil, Latincede "uyanık" demektir; dinlenmiş ve ferah göz çevresini anlatır.',
    category: "Age Nucleus",
    sub_category: "Göz Çevresi Bakımı",
    price: 610,
    cost_price: 245,
    stock_quantity: 92,
    volume_ml: 10,
    packaging: "10 ml cam roll-on / tüp seçeneği",
    box_type: "Kutu 3 · karton iç destekle",
    pharmacy_question: "“Sabahları göz altım şiş ve yorgun görünüyor.”",
    target_skin: "Göz çevresi",
    mandarin_complex: "Mandalina yaprağı suyu",
    botanical_ingredients: ["Kahve", "At kestanesi", "Aloe vera"],
    active_ingredients: ["Kafein", "Allantoin", "Gliserin"],
    usage_note: "Sabahları soğuk metal/cam roll-on başlığıyla göz çevresine dairesel hareketlerle sürün.",
    series_color: "#B45318",
    scent_profile: "Parfümsüz",
    is_bestseller: false,
    image_url: "/assets/coria/coria_prod_eye_rollon.webp",
    images: [
      "/assets/coria/coria_prod_eye_rollon.webp",
      "/assets/coria/coria_series_age_nucleus.webp",
    ],
    labels: ["Parfümsüz", "Sabah Ferahlığı"],
  },
];

let coriaSeedPromise: Promise<number | null> | null = null;

export async function ensureCoriaStoreSeed(): Promise<number | null> {
  if (coriaSeedPromise) return coriaSeedPromise;
  coriaSeedPromise = (async () => {
    try {
      const defaultBranding = {
        store_name: "CORIA",
        name: "CORIA",
        slug: "coria",
        contact_person: "CORIA Amanos Laboratuvarı & Eczane Direktörlüğü",
        phone: "+90 326 614 20 26",
        whatsapp_number: "903266142026",
        address: "Amanos Dağları Etekleri, Dörtyol / Hatay",
        email: "iletisim@coria.com.tr",
        country: "TR",
        default_currency: "TRY",
        language: "tr",
        store_type: "product",
        sub_sector: "cosmetics",
        store_concept: "cosmetics",
        logo_url: "/assets/coria/coria_logo.svg",
        hero_image_url: "/assets/coria/coria_woman_hero.webp",
        background_image_url: "/assets/coria/coria_woman_hero.webp",
        primary_color: "#1A1410",
        accent_color: "#C57B2E",
        cart_button_color: "#1A1410",
        inspect_button_color: "#C57B2E",
        featured_badge_color: "#2D5A3D",
        storefront_architecture: "cosmetic_atelier",
        hero_badge_text: CORIA_DEFAULT_NETFLIX_CONFIG.hero_badge_text,
        hero_title: CORIA_DEFAULT_NETFLIX_CONFIG.hero_title,
        hero_subtitle: CORIA_DEFAULT_NETFLIX_CONFIG.hero_subtitle,
        hero_cta_text: CORIA_DEFAULT_NETFLIX_CONFIG.hero_cta_text,
        announcement_text: CORIA_DEFAULT_NETFLIX_CONFIG.announcement_text,
        show_announcement_bar: true,
        theme_mode: "light",
        description:
          "CORIA'nın hikâyesi Amanos Dağları'nın eteğindeki bir mandalina bahçesinde başlar. Beş botanik seri ve on altı dermokozmetik formül.",
        instagram_url: "https://www.instagram.com/",
        social_media: {
          instagram: "https://www.instagram.com/",
          facebook: "",
          youtube: "",
          linkedin: "",
        },
        operator_categories: CORIA_OPERATOR_CATEGORIES,
        netflix_config: CORIA_DEFAULT_NETFLIX_CONFIG,
        theme_config: {
          architecture: "cosmetic_atelier",
          announcement_bar: {
            enabled: true,
            text: CORIA_DEFAULT_NETFLIX_CONFIG.announcement_text,
          },
        },
        page_layout_settings: {
          sector: "shop",
          storefront_architecture: "cosmetic_atelier",
          theme_mode: "light",
          theme_default: "light",
          show_hero_banner: true,
          show_announcement_bar: true,
          announcement_bar: true,
          announcement_text: CORIA_DEFAULT_NETFLIX_CONFIG.announcement_text,
          hero_badge_text: CORIA_DEFAULT_NETFLIX_CONFIG.hero_badge_text,
          hero_title: CORIA_DEFAULT_NETFLIX_CONFIG.hero_title,
          hero_subtitle: CORIA_DEFAULT_NETFLIX_CONFIG.hero_subtitle,
          hero_cta_text: CORIA_DEFAULT_NETFLIX_CONFIG.hero_cta_text,
          netflix_config: CORIA_DEFAULT_NETFLIX_CONFIG,
        },
      };

      const existingRes = await pool.query(
        `SELECT id, branding FROM stores WHERE LOWER(slug) = 'coria' LIMIT 1`
      );

      let storeId: number | null = null;

      if (existingRes.rows.length === 0) {
        const ins = await pool.query(
          `INSERT INTO stores (
            name, slug, address, contact_person, phone, country, email,
            subscription_end, logo_url, primary_color, background_image_url,
            default_currency, language, plan, store_type, sub_sector,
            status, is_approved, description, branding, page_layout_settings
          ) VALUES (
            'CORIA', 'coria', 'Amanos Dağları Etekleri, Dörtyol / Hatay',
            'CORIA Amanos Laboratuvarı & Eczane Direktörlüğü', '+90 326 614 20 26',
            'TR', 'iletisim@coria.com.tr',
            CURRENT_DATE + INTERVAL '365 days',
            '/assets/coria/coria_logo.svg', '#1A1410', '/assets/coria/coria_woman_hero.webp',
            'TRY', 'tr', 'pro', 'product', 'cosmetics',
            'approved', true, $1, $2::jsonb, $3::jsonb
          ) RETURNING id`,
          [
            defaultBranding.description,
            JSON.stringify(defaultBranding),
            JSON.stringify(defaultBranding.page_layout_settings),
          ]
        );
        storeId = Number(ins.rows[0]?.id || 0) || null;
      } else {
        storeId = Number(existingRes.rows[0].id);
        // Ensure categories and default settings exist if store had incomplete branding, preserving operator customizations
        let curBranding: any = existingRes.rows[0].branding || {};
        if (typeof curBranding === "string") {
          try { curBranding = JSON.parse(curBranding); } catch { curBranding = {}; }
        }
        const hasCats = Array.isArray(curBranding?.operator_categories) && curBranding.operator_categories.length > 0;
        const hasArch = Boolean(
          curBranding?.storefront_architecture ||
          curBranding?.page_layout_settings?.storefront_architecture
        );
        const hasLegacyRenderEffect =
          curBranding?.visual_effect_preset === "botanical_contour_glow" ||
          curBranding?.netflix_config?.visual_effect_preset === "botanical_contour_glow" ||
          curBranding?.page_layout_settings?.visual_effect_preset === "botanical_contour_glow" ||
          curBranding?.page_layout_settings?.netflix_config?.visual_effect_preset === "botanical_contour_glow";

        if (!hasCats || !hasArch || hasLegacyRenderEffect) {
          const cleanEffect = (val: any) =>
            val === "botanical_contour_glow" ? "editorial_shimmer_veil" : val;
          const nextNetflixConfig = {
            ...CORIA_DEFAULT_NETFLIX_CONFIG,
            ...(curBranding?.netflix_config || {}),
            ...(hasLegacyRenderEffect
              ? { visual_effect_preset: "editorial_shimmer_veil", visual_effect_speed_sec: 6 }
              : {}),
          };
          const mergedBranding = {
            ...defaultBranding,
            ...curBranding,
            store_type: curBranding?.store_type || "product",
            sub_sector: curBranding?.sub_sector || "cosmetics",
            storefront_architecture:
              curBranding?.storefront_architecture || "cosmetic_atelier",
            visual_effect_preset: cleanEffect(
              curBranding?.visual_effect_preset || "editorial_shimmer_veil"
            ),
            operator_categories: hasCats
              ? curBranding.operator_categories
              : CORIA_OPERATOR_CATEGORIES,
            netflix_config: nextNetflixConfig,
            page_layout_settings: {
              ...defaultBranding.page_layout_settings,
              ...(curBranding?.page_layout_settings || {}),
              visual_effect_preset: cleanEffect(
                curBranding?.page_layout_settings?.visual_effect_preset || "editorial_shimmer_veil"
              ),
              netflix_config: nextNetflixConfig,
            },
          };
          await pool.query(
            `UPDATE stores SET branding = $1::jsonb, page_layout_settings = $2::jsonb WHERE id = $3`,
            [
              JSON.stringify(mergedBranding),
              JSON.stringify(mergedBranding.page_layout_settings),
              storeId,
            ]
          );
        }
      }

      if (!storeId) return null;

      // Ensure store operator user exists (so operator can sign in to StoreDashboard immediately)
      const userCheck = await pool.query(
        `SELECT id, role, is_active FROM users WHERE LOWER(email) = 'admin@coria.com.tr' LIMIT 1`
      );
      if (userCheck.rows.length === 0) {
        const hashedDefaultPassword = bcrypt.hashSync("coria2026", 10);
        await pool.query(
          `INSERT INTO users (email, password, role, store_id, name, full_name, is_active)
           VALUES ('admin@coria.com.tr', $1, 'storeadmin', $2, 'CORIA Operatör', 'CORIA Amanos Operatör', true)`,
          [hashedDefaultPassword, storeId]
        );
      } else {
        const existingOp = userCheck.rows[0];
        if (existingOp.role === "admin" || existingOp.is_active === false) {
          await pool.query(
            `UPDATE users
             SET role = CASE WHEN role = 'admin' THEN 'storeadmin' ELSE role END,
                 store_id = COALESCE(store_id, $1),
                 is_active = true
             WHERE id = $2`,
            [storeId, existingOp.id]
          );
        }
      }

      // Idempotently upsert all 16 CORIA catalog products
      for (const p of CORIA_PRODUCTS) {
        const existingProd = await pool.query(
          `SELECT id FROM products WHERE store_id = $1 AND barcode = $2 LIMIT 1`,
          [storeId, p.barcode]
        );
        const fullDesc = `${p.tr_subtitle}. ${p.meaning_note} ${p.pharmacy_question}`;
        const sectorData = {
          latin_name: p.latin_name,
          tr_subtitle: p.tr_subtitle,
          meaning_note: p.meaning_note,
          pharmacy_question: p.pharmacy_question,
          target_skin: p.target_skin,
          mandarin_complex: p.mandarin_complex,
          botanical_ingredients: p.botanical_ingredients,
          active_ingredients: p.active_ingredients,
          packaging: p.packaging,
          box_type: p.box_type,
          usage_note: p.usage_note,
          series_color: p.series_color,
          scent_profile: p.scent_profile,
          specifications: {
            Seri: p.category,
            "Özgün Ad": p.latin_name,
            "Cilt Tipi": p.target_skin,
            Hacim: `${p.volume_ml} ml`,
            Ambalaj: p.packaging,
            "Mandarin Complex": p.mandarin_complex,
            "Aktif Maddeler": p.active_ingredients.join(", "),
            "Bitkisel İçerikler": p.botanical_ingredients.join(", "),
            "Koku Profili": p.scent_profile,
          },
        };

        if (existingProd.rows.length === 0) {
          await pool.query(
            `INSERT INTO products (
              store_id, barcode, sku, product_code, name, price, currency,
              cost_price, cost_currency, tax_rate, description, stock_quantity, min_stock_level,
              unit, volume_ml, category, sub_category, brand, origin_country,
              image_url, images, labels, sector_data,
              status, is_sellable, is_web_sale, is_digital_menu, is_bestseller
            ) VALUES (
              $1, $2, $3, $4, $5, $6, 'TRY',
              $7, 'TRY', 20, $8, $9, 10,
              'Adet', $10, $11, $12, 'CORIA Amanos', 'TR',
              $13, $14::jsonb, $15::jsonb, $16::jsonb,
              'active', true, true, false, $17
            )`,
            [
              storeId,
              p.barcode,
              p.sku,
              p.product_code,
              p.name,
              p.price,
              p.cost_price,
              fullDesc,
              p.stock_quantity,
              p.volume_ml,
              p.category,
              p.sub_category,
              p.image_url,
              JSON.stringify(p.images),
              JSON.stringify(p.labels),
              JSON.stringify(sectorData),
              p.is_bestseller,
            ]
          );
        }
      }

      console.log(`[CORIA-SEED] Store 'coria' (id=${storeId}) & 16 botanical cosmetic products verified.`);
      return storeId;
    } catch (err: any) {
      console.error("[CORIA-SEED] Error seeding CORIA store:", err?.message || err);
      return null;
    }
  })();

  return coriaSeedPromise;
}
