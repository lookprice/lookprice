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

      let operatorUserId = 1;
      // Ensure store operator user exists (so operator can sign in to StoreDashboard immediately)
      const userCheck = await pool.query(
        `SELECT id, role, is_active FROM users WHERE LOWER(email) = 'admin@coria.com.tr' LIMIT 1`
      );
      if (userCheck.rows.length === 0) {
        const hashedDefaultPassword = bcrypt.hashSync("coria2026", 10);
        const insUser = await pool.query(
          `INSERT INTO users (email, password, role, store_id, name, full_name, is_active)
           VALUES ('admin@coria.com.tr', $1, 'storeadmin', $2, 'CORIA Operatör', 'CORIA Amanos Operatör', true)
           RETURNING id`,
          [hashedDefaultPassword, storeId]
        );
        operatorUserId = Number(insUser.rows[0]?.id || 1);
      } else {
        const existingOp = userCheck.rows[0];
        operatorUserId = Number(existingOp.id);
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

      // Seed scenario-based shopLP operational demo records (strictly non-destructive to operator hero/theme customizations)
      await seedCoriaDemoModules(storeId, operatorUserId);

      console.log(`[CORIA-SEED] Store 'coria' (id=${storeId}) & 16 botanical cosmetic products + demo modules verified.`);
      return storeId;
    } catch (err: any) {
      console.error("[CORIA-SEED] Error seeding CORIA store:", err?.message || err);
      return null;
    }
  })();

  return coriaSeedPromise;
}

const CORIA_DEFAULT_FAQS = [
  {
    q: "Mandarin Complex nedir ve hangi serilerde bulunur?",
    a: "Hatay Amanos eteklerindeki mandalina bahçelerinden elde edilen mandalina yaprağı suyu ve soğuk sıkım kabuk yağının birleşimidir. Tüm 16 CORIA ürününde cilt bakım aktifiyle sinerji içinde yer alır."
  },
  {
    q: "Barrier Lamella serisi neden parfümsüzdür?",
    a: "Hassas, kuru ve bariyeri zedelenmiş ciltlerin günlük toleransını en üst düzeyde tutmak için Barrier Lamella serisinde esansiyel kabuk yağı yerine yalnızca yatıştırıcı mandalina yaprağı suyu kullanılır."
  },
  {
    q: "Retinollü Gece Kremi ile AHA BHA Tonik aynı akşam kullanılabilir mi?",
    a: "Hayır. Cilt bariyerini korumak için AHA BHA Arındırıcı Tonik ile Retinollü Gece Kremi ayrı akşamlara bölünmeli ve gündüz yüksek koruma faktörlü güneş kremi uygulanmalıdır."
  },
  {
    q: "Eczaneler ve dermoklinikler için B2B toplu sipariş veriyor musunuz?",
    a: "Evet. Eczane ve klinik ortaklarımıza açılış tester standı, rutin öneri haritası ve vadeli/e-Fatura bazlı toptan tedarik desteği sunuyoruz."
  },
  {
    q: "Siparişler kaç günde kargoya teslim edilir?",
    a: "Hafta içi 16:00'ya kadar onaylanan online siparişler koruyucu şişe/kavanoz ambalajıyla aynı gün kargoya verilir; 1.500 TL üzeri siparişlerde kargo ücretsizdir."
  }
];

export let lastCoriaDemoStatus: {
  startedAt: string | null;
  finishedAt: string | null;
  storeId: number | null;
  currentStep: string;
  completedSteps: string[];
  error: string | null;
} = {
  startedAt: null,
  finishedAt: null,
  storeId: null,
  currentStep: "idle",
  completedSteps: [],
  error: null,
};

let coriaDemoSeedPromise: Promise<typeof lastCoriaDemoStatus> | null = null;

export async function seedCoriaDemoModules(storeId: number, operatorUserId: number): Promise<typeof lastCoriaDemoStatus> {
  if (coriaDemoSeedPromise) return coriaDemoSeedPromise;
  coriaDemoSeedPromise = (async () => {
  lastCoriaDemoStatus = {
    startedAt: new Date().toISOString(),
    finishedAt: null,
    storeId,
    currentStep: "init",
    completedSteps: [],
    error: null,
  };
  const step = (name: string) => {
    lastCoriaDemoStatus.currentStep = name;
  };
  const doneStep = (name: string) => {
    lastCoriaDemoStatus.completedSteps.push(name);
  };
  try {
    step("load_store_branding");
    const storeRowRes = await pool.query(`SELECT branding, name FROM stores WHERE id = $1 LIMIT 1`, [storeId]);
    if (storeRowRes.rows.length === 0) {
      lastCoriaDemoStatus.error = "store_not_found";
      return lastCoriaDemoStatus;
    }

    let curBranding: any = storeRowRes.rows[0].branding || {};
    if (typeof curBranding === "string") {
      try { curBranding = JSON.parse(curBranding); } catch { curBranding = {}; }
    }
    if (curBranding?.coria_demo_seeded_v1 === true) {
      if (curBranding?.coria_ledger_repaired_v1 !== true) {
        await repairCoriaLedgerIfNeeded(storeId);
      }
      lastCoriaDemoStatus.currentStep = "already_seeded";
      lastCoriaDemoStatus.finishedAt = new Date().toISOString();
      return lastCoriaDemoStatus;
    }
    doneStep("load_store_branding");

    step("init_schemas");
    // Ensure all module schemas exist before inserting demo rows (seed runs before route-level lazy init)
    const { initPurchaseInvoiceSchema } = await import("./store/invoices");
    const { ensureTreasurySchema } = await import("./store/treasurySync");
    const { initTasksNotesSchema, DEFAULT_WORKFLOW_STATES } = await import("./store/tasksNotes");
    const { ensureHrSchema } = await import("../src/services/backend/hrService");
    const { ensureStorefrontGlobalTables, invalidateStorePublicCache } = await import("./publicModules/shared");
    const { ensureSystemLocationsForStore, recomputeLocationPathsRecursive } = await import("../src/services/backend/warehouseService");

    await initPurchaseInvoiceSchema();
    await ensureTreasurySchema(pool);
    await initTasksNotesSchema();
    await ensureHrSchema(pool);
    await ensureStorefrontGlobalTables();
    doneStep("init_schemas");
    step("warehouse_locations");

    // Load seeded products map keyed by barcode
    const prodRes = await pool.query(
      `SELECT id, barcode, sku, name, price, cost_price, stock_quantity, category, tax_rate
       FROM products WHERE store_id = $1`,
      [storeId]
    );
    const byBarcode = new Map<string, any>();
    for (const row of prodRes.rows) {
      if (row.barcode) byBarcode.set(String(row.barcode), row);
    }
    const getP = (barcode: string) => byBarcode.get(barcode);

    // Helper count query
    const countOf = async (sql: string, params: any[] = [storeId]) => {
      const r = await pool.query(sql, params);
      return Number(r.rows[0]?.cnt || 0);
    };

    // ------------------------------------------------------------------
    // 1. DEPO & RAF LOKASYONLARI (Warehouse Bins & Initial Putaway)
    // ------------------------------------------------------------------
    await pool.query(
      `UPDATE stores SET use_bin_locations = true WHERE id = $1 AND COALESCE(use_bin_locations, false) = false`,
      [storeId]
    );
    await ensureSystemLocationsForStore(pool, storeId);

    const stdLocCount = await countOf(
      `SELECT COUNT(*) AS cnt FROM storage_locations WHERE store_id = $1 AND system_role = 'STANDARD'`,
      [storeId]
    );
    if (stdLocCount === 0) {
      const shelves = [
        { code: "A1", name: "Koridor A · EpiPure & Clear Pora Rafı", type: "SHELF", tags: ["Günlük Stok", "Hızlı Tüketim"], sort: 10 },
        { code: "A2", name: "Koridor A · Barrier Lamella Rafı", type: "SHELF", tags: ["Hassas Cilt", "Cam Şişe"], sort: 20 },
        { code: "B1", name: "Koridor B · Tone Lumen & Age Nucleus Vitrin", type: "DISPLAY", tags: ["Kırılabilir", "Yüksek Değer"], sort: 30 },
      ];
      for (const sh of shelves) {
        const barcode = `LOC-S${storeId}-${sh.code}`;
        await pool.query(
          `INSERT INTO storage_locations (
            root_store_id, store_id, parent_id, system_role, location_type,
            name, code, full_code, full_path, barcode, tags, is_sellable, is_pickable, sort_order
          ) VALUES ($1, $2, NULL, 'STANDARD', $3, $4, $5, $6, $7, $8, $9::jsonb, true, true, $10)
          ON CONFLICT (root_store_id, barcode) DO NOTHING`,
          [
            storeId, storeId, sh.type, sh.name, sh.code,
            `S${storeId}-${sh.code}`, `CORIA > ${sh.name}`, barcode, JSON.stringify(sh.tags), sh.sort
          ]
        );
      }
      await recomputeLocationPathsRecursive(pool, storeId);
    }

    const locStockCount = await countOf(
      `SELECT COUNT(*) AS cnt FROM product_location_stocks WHERE store_id = $1`,
      [storeId]
    );
    if (locStockCount === 0) {
      const shelfRes = await pool.query(
        `SELECT id, code FROM storage_locations WHERE store_id = $1`,
        [storeId]
      );
      const locByCode = new Map<string, number>();
      shelfRes.rows.forEach((r: any) => locByCode.set(String(r.code), Number(r.id)));
      const fallbackLocId = locByCode.get("A1") || locByCode.get("DEF");

      if (fallbackLocId) {
        for (const p of prodRes.rows) {
          const cat = String(p.category || "");
          let targetCode = "A1";
          if (cat.includes("Barrier")) targetCode = "A2";
          else if (cat.includes("Tone") || cat.includes("Age")) targetCode = "B1";
          const locId = locByCode.get(targetCode) || fallbackLocId;
          const qty = Number(p.stock_quantity || 0);
          if (qty > 0) {
            await pool.query(
              `INSERT INTO product_location_stocks (
                root_store_id, store_id, product_id, variant_key, location_id, quantity, reserved_quantity, is_primary
              ) VALUES ($1, $2, $3, '', $4, $5, 0, true)
              ON CONFLICT (root_store_id, product_id, variant_key, location_id) DO NOTHING`,
              [storeId, storeId, p.id, locId, qty]
            );
            await pool.query(
              `INSERT INTO stock_location_movements (
                root_store_id, store_id, product_id, variant_key, from_location_id, to_location_id,
                quantity, movement_type, reference_type, note, performed_by
              ) VALUES ($1, $2, $3, '', NULL, $4, $5, 'PUTAWAY', 'CORIA_SEED', 'Amanos parti başlangıç raf yerleşimi', $6)`,
              [storeId, storeId, p.id, locId, qty, operatorUserId]
            );
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 2. KASA / BANKA / SANAL POS HESAPLARI & MASRAF MERKEZLERİ
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM store_financial_accounts WHERE store_id = $1`)) === 0) {
      const accounts = [
        { type: "cash", name: "Merkez Mağaza Nakit Kasası", bank: "Merkez Kasa", accNo: "KASA-01", cur: "TRY", bal: 18500 },
        { type: "bank", name: "Garanti BBVA Ticari Vadesiz (TRY)", bank: "Garanti BBVA", accNo: "TR42 0006 2000 4120 0006 8491 12", cur: "TRY", bal: 145000 },
        { type: "pos", name: "iyzico / İş Bankası Sanal POS", bank: "İş Bankası Sanal POS", accNo: "POS-884102", cur: "TRY", bal: 32400 },
        { type: "bank", name: "Yapı Kredi İhracat Döviz (EUR)", bank: "Yapı Kredi", accNo: "TR19 0006 7010 0000 0091 2248 04", cur: "EUR", bal: 4200 },
      ];
      for (const a of accounts) {
        await pool.query(
          `INSERT INTO store_financial_accounts (store_id, account_type, account_name, bank_name, account_number, currency, initial_balance)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [storeId, a.type, a.name, a.bank, a.accNo, a.cur, a.bal]
        );
      }
    }
    const accRows = (await pool.query(`SELECT id, account_name, account_type, currency FROM store_financial_accounts WHERE store_id = $1`, [storeId])).rows;
    const cashAcc = accRows.find((a: any) => a.account_type === "cash") || accRows[0];
    const bankAcc = accRows.find((a: any) => a.account_type === "bank" && a.currency === "TRY") || accRows[0];
    const posAcc = accRows.find((a: any) => a.account_type === "pos") || bankAcc;

    const expenseCenters = [
      { key: "arge_lab", name: "Ar-Ge & Dermatolojik Test Laboratuvarı", keywords: "laboratuvar,test,stabilite,dermatoloji,analiz", linked: "ar_ge" },
      { key: "eticaret_kargo", name: "E-Ticaret & Koruyucu Kargo Operasyonu", keywords: "kargo,yurtiçi,sevkiyat,paket", linked: "kargo" },
      { key: "ambalaj_baski", name: "Cam Şişe, Kavanoz & Mukavva Kutu Baskı", keywords: "ambalaj,şişe,kavanoz,kutu,matbaa", linked: "uretim" },
    ];
    for (const ec of expenseCenters) {
      await pool.query(
        `INSERT INTO store_expense_centers (store_id, key, name, keywords, linked_category, is_active)
         VALUES ($1, $2, $3, $4, $5, true)
         ON CONFLICT (store_id, key) DO NOTHING`,
        [storeId, ec.key, ec.name, ec.keywords, ec.linked]
      );
    }

    // ------------------------------------------------------------------
    // 3. CARİ HESAPLAR (Tedarikçi + Gider Firması + B2B Eczane & Klinik)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM companies WHERE store_id = $1`)) === 0) {
      const companiesSeed = [
        {
          title: "Amanos Botanik Ekstrakt San. Tic. A.Ş.",
          tax_office: "İskenderun",
          tax_number: "0680912450",
          city: "Hatay",
          address: "Organize Sanayi Bölgesi 2. Cadde No:14 Dörtyol / Hatay",
          delivery_address: "Amanos Lojistik Deposu, Dörtyol / Hatay",
          phone: "+90 326 712 44 10",
          email: "satis@amanosbotanik.com.tr",
          contact_person: "Kemal Mansuroğlu",
          is_expense: false,
          expense_category: null,
          expense_center: null,
          due_days: 30,
        },
        {
          title: "VitroCam Kozmetik Ambalaj Ltd. Şti.",
          tax_office: "Tuzla",
          tax_number: "9250481120",
          city: "İstanbul",
          address: "Kimya Sanayicileri OSB Fidan Sk. No:8 Tuzla / İstanbul",
          delivery_address: "Tuzla OSB B Kapısı, İstanbul",
          phone: "+90 216 593 18 22",
          email: "siparis@vitrocamambalaj.com",
          contact_person: "Melis Karaca",
          is_expense: false,
          expense_category: null,
          expense_center: null,
          due_days: 45,
        },
        {
          title: "Akdeniz Dermotest ve Stabilite Lab. A.Ş.",
          tax_office: "Seyhan",
          tax_number: "0190845231",
          city: "Adana",
          address: "Çukurova Teknokent B Blok Kat:2 Sarıçam / Adana",
          delivery_address: "Çukurova Teknokent B Blok Kat:2 Sarıçam / Adana",
          phone: "+90 322 455 90 12",
          email: "finans@akdenizdermotest.com",
          contact_person: "Dr. Selim Erdem",
          is_expense: true,
          expense_category: "ar_ge",
          expense_center: "arge_lab",
          due_days: 15,
        },
        {
          title: "Nişantaşı Botanik Eczanesi",
          tax_office: "Şişli",
          tax_number: "6310482910",
          city: "İstanbul",
          address: "Teşvikiye Mah. Vali Konağı Cad. No:64/A Şişli / İstanbul",
          delivery_address: "Teşvikiye Mah. Vali Konağı Cad. No:64/A Şişli / İstanbul",
          phone: "+90 212 248 61 90",
          email: "eczane@nisantasibotanik.com",
          contact_person: "Ecz. Seda Demirtaş",
          is_expense: false,
          expense_category: null,
          expense_center: null,
          due_days: 30,
        },
        {
          title: "Kadıköy Sahil Eczanesi",
          tax_office: "Kadıköy",
          tax_number: "4820194735",
          city: "İstanbul",
          address: "Caddebostan Mah. Bağdat Cad. No:298/B Kadıköy / İstanbul",
          delivery_address: "Caddebostan Mah. Bağdat Cad. No:298/B Kadıköy / İstanbul",
          phone: "+90 216 385 74 20",
          email: "siparis@kadikoysahileczanesi.com",
          contact_person: "Ecz. Tarık Aksoy",
          is_expense: false,
          expense_category: null,
          expense_center: null,
          due_days: 45,
        },
        {
          title: "Alsancak Dermoklinik Sağ. Hiz. Ltd. Şti.",
          tax_office: "Kordon",
          tax_number: "0540738291",
          city: "İzmir",
          address: "Kültür Mah. Plevne Blv. No:21 Kat:1 Konak / İzmir",
          delivery_address: "Kültür Mah. Plevne Blv. No:21 Kat:1 Konak / İzmir",
          phone: "+90 232 464 33 18",
          email: "satinalma@alsancakdermo.com",
          contact_person: "Uzm. Dr. Aylin Tuna",
          is_expense: false,
          expense_category: null,
          expense_center: null,
          due_days: 15,
        },
      ];
      for (const c of companiesSeed) {
        await pool.query(
          `INSERT INTO companies (
            store_id, title, tax_office, tax_number, city, address, delivery_address,
            phone, email, contact_person, is_expense, expense_category, expense_center, due_days, currency
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'TRY')`,
          [
            storeId, c.title, c.tax_office, c.tax_number, c.city, c.address, c.delivery_address,
            c.phone, c.email, c.contact_person, c.is_expense, c.expense_category, c.expense_center, c.due_days
          ]
        );
      }
    }

    const companyRows = (await pool.query(`SELECT * FROM companies WHERE store_id = $1`, [storeId])).rows;
    const findCompany = (substr: string) => companyRows.find((c: any) => String(c.title || "").includes(substr));
    const supAmanos = findCompany("Amanos Botanik");
    const supVitro = findCompany("VitroCam");
    const expLab = findCompany("Dermotest");
    const phNisantasi = findCompany("Nişantaşı");
    const phKadikoy = findCompany("Kadıköy");
    const clAlsancak = findCompany("Alsancak");

    // ------------------------------------------------------------------
    // 4. BİREYSEL WEB MÜŞTERİLERİ (`customers`)
    // ------------------------------------------------------------------
    const webCustomers = [
      { full_name: "Zeynep Aydın", name: "Zeynep", surname: "Aydın", email: "zeynep.aydin@ornekmail.com", phone: "+90 532 418 72 19", city: "İstanbul", address: "Vişnezade Mah. Şair Nedim Cad. No:32/4 Beşiktaş / İstanbul" },
      { full_name: "Elif Yılmaz", name: "Elif", surname: "Yılmaz", email: "elif.yilmaz@ornekmail.com", phone: "+90 533 642 15 80", city: "Ankara", address: "Kavaklıdere Mah. Tunalı Hilmi Cad. No:88/7 Çankaya / Ankara" },
      { full_name: "Beren Kaya", name: "Beren", surname: "Kaya", email: "beren.kaya@ornekmail.com", phone: "+90 544 791 33 04", city: "İzmir", address: "Bostanlı Mah. Cemal Gürsel Cad. No:192/3 Karşıyaka / İzmir" },
      { full_name: "Canan Arslan", name: "Canan", surname: "Arslan", email: "canan.arslan@ornekmail.com", phone: "+90 535 908 41 26", city: "Bursa", address: "Özlüce Mah. Ahmet Taner Kışlalı Blv. No:18/A Nilüfer / Bursa" },
    ];
    for (const wc of webCustomers) {
      await pool.query(
        `INSERT INTO customers (store_id, email, full_name, name, surname, phone, city, country, address)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'TR', $8)
         ON CONFLICT (store_id, email) DO NOTHING`,
        [storeId, wc.email, wc.full_name, wc.name, wc.surname, wc.phone, wc.city, wc.address]
      );
    }
    const custRows = (await pool.query(`SELECT id, full_name, email, phone, address, city FROM customers WHERE store_id = $1`, [storeId])).rows;
    const custZeynep = custRows.find((c: any) => c.email === "zeynep.aydin@ornekmail.com");

    // ------------------------------------------------------------------
    // 5. TEKLİF YÖNETİMİ (`quotations` & `quotation_items`)
    // ------------------------------------------------------------------
    let convertedQuotationId: number | null = null;
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM quotations WHERE store_id = $1`)) === 0) {
      const pCream = getP("8684102000055");
      const pGel = getP("8684102000017");
      const pVitC = getP("8684102000123");
      const pQ10 = getP("8684102000147");
      const pRetinol = getP("8684102000154");
      const pBright = getP("8684102000116");
      const pEye = getP("8684102000161");

      if (phNisantasi && pCream && pGel && pVitC) {
        const q1Items = [
          { p: pCream, qty: 12, unitPrice: 640 },
          { p: pGel, qty: 12, unitPrice: 390 },
          { p: pVitC, qty: 10, unitPrice: 700 },
        ];
        const q1Total = q1Items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
        const q1Ins = await pool.query(
          `INSERT INTO quotations (
            store_id, customer_name, customer_title, tax_number, tax_office,
            total_amount, currency, status, notes, company_id,
            expiry_date, due_date, payment_method, is_sale,
            customer_response_status, customer_response_note, is_response_read, is_tax_inclusive
          ) VALUES (
            $1, $2, $2, $3, $4,
            $5, 'TRY', 'approved', 'Eczane açılış ahşap standı + temel rutin ilk dolum siparişi. Eczane öneri haritası broşürleri dahildir.', $6,
            CURRENT_DATE + INTERVAL '7 days', CURRENT_DATE + INTERVAL '30 days', 'Havale / EFT', true,
            'approved', 'Stand ölçüsü vitrinimize uyuyor, faturayı kesip sevk edebilirsiniz.', true, true
          ) RETURNING id`,
          [storeId, phNisantasi.title, phNisantasi.tax_number, phNisantasi.tax_office, q1Total, phNisantasi.id]
        );
        convertedQuotationId = Number(q1Ins.rows[0].id);
        for (const it of q1Items) {
          await pool.query(
            `INSERT INTO quotation_items (quotation_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, total_price)
             VALUES ($1, $2, $3, $4, $5, 'Adet', $6, 20, $7)`,
            [convertedQuotationId, it.p.id, it.p.name, it.p.barcode, it.qty, it.unitPrice, it.qty * it.unitPrice]
          );
        }
      }

      if (phKadikoy && pQ10 && pRetinol && pBright && pEye) {
        const q2Items = [
          { p: pQ10, qty: 15, unitPrice: 745 },
          { p: pRetinol, qty: 15, unitPrice: 790 },
          { p: pBright, qty: 12, unitPrice: 480 },
          { p: pEye, qty: 18, unitPrice: 495 },
        ];
        const q2Total = q2Items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
        const q2Ins = await pool.query(
          `INSERT INTO quotations (
            store_id, customer_name, customer_title, tax_number, tax_office,
            total_amount, currency, status, notes, company_id,
            expiry_date, due_date, payment_method, is_sale, is_tax_inclusive
          ) VALUES (
            $1, $2, $2, $3, $4,
            $5, 'TRY', 'pending', 'Age Nucleus & Tone Lumen sonbahar eczane vitrin kampanya paketi (%18 B2B iskonto uygulanmıştır).', $6,
            CURRENT_DATE + INTERVAL '14 days', CURRENT_DATE + INTERVAL '45 days', 'Çek', false, true
          ) RETURNING id`,
          [storeId, phKadikoy.title, phKadikoy.tax_number, phKadikoy.tax_office, q2Total, phKadikoy.id]
        );
        const q2Id = Number(q2Ins.rows[0].id);
        for (const it of q2Items) {
          await pool.query(
            `INSERT INTO quotation_items (quotation_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, total_price)
             VALUES ($1, $2, $3, $4, $5, 'Adet', $6, 20, $7)`,
            [q2Id, it.p.id, it.p.name, it.p.barcode, it.qty, it.unitPrice, it.qty * it.unitPrice]
          );
        }
      }
    }

    // ------------------------------------------------------------------
    // 6. ALIŞ & GİDER FATURALARI (`purchase_invoices` + `current_account_transactions`)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM purchase_invoices WHERE store_id = $1`)) === 0) {
      const pCream = getP("8684102000055");
      const pGel = getP("8684102000017");
      const pVitC = getP("8684102000123");
      const pRetinol = getP("8684102000154");

      // Purchase Invoice #1: Paid Raw Botanical Formula Batch
      if (supAmanos && pCream && pGel) {
        const sub1 = 40 * 320 + 40 * 195; // 20.600
        const tax1 = sub1 * 0.2;          // 4.120
        const grand1 = sub1 + tax1;       // 24.720
        const pi1 = await pool.query(
          `INSERT INTO purchase_invoices (
            store_id, company_id, invoice_number, document_number, tax_number, tax_office, address,
            invoice_date, total_amount, tax_amount, grand_total, currency, exchange_rate,
            notes, supplier_name, status, operator_status, is_expense, is_tax_inclusive,
            payment_method, payment_status, financial_account_id, financial_account_name, is_read
          ) VALUES (
            $1, $2, 'AMB202600000142', 'AMB202600000142', $3, $4, $5,
            CURRENT_DATE - INTERVAL '12 days', $6, $7, $8, 'TRY', 1,
            'Mandarin Complex Parti #2026-09 dolum ve bitmiş ürün alımı', $9, 'paid', 'completed', false, false,
            'Havale / EFT', 'paid', $10, $11, true
          ) RETURNING id`,
          [
            storeId, supAmanos.id, supAmanos.tax_number, supAmanos.tax_office, supAmanos.address,
            sub1, tax1, grand1, supAmanos.title, bankAcc?.id || null, bankAcc?.account_name || null
          ]
        );
        const pi1Id = Number(pi1.rows[0].id);
        await pool.query(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
           VALUES
           ($1, $2, $3, $4, 40, 'Adet', 320, 20, 2560, 12800),
           ($1, $5, $6, $7, 40, 'Adet', 195, 20, 1560, 7800)`,
          [pi1Id, pCream.id, pCream.name, pCream.barcode, pGel.id, pGel.name, pGel.barcode]
        );
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, purchase_invoice_id, type, amount, currency, description, payment_method, transaction_date, financial_account_id, financial_account_name)
           VALUES ($1, $2, $4, 'credit', $3, 'TRY', 'Alış Faturası: AMB202600000142', 'Açık Hesap', CURRENT_TIMESTAMP - INTERVAL '12 days', NULL, NULL),
                  ($1, $2, $4, 'debt', $3, 'TRY', 'Havale Ödemesi: AMB202600000142', 'Havale / EFT', CURRENT_TIMESTAMP - INTERVAL '11 days', $5, $6)`,
          [storeId, supAmanos.id, grand1, pi1Id, bankAcc?.id || null, bankAcc?.account_name || null]
        );
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id, company_id)
           VALUES ($1, 'expense', 'mal_alimi', $2, $3, 'TRY', CURRENT_TIMESTAMP - INTERVAL '11 days', 'Tedarikçi fatura ödemesi', 'transfer', 'AMB202600000142', $4, $5, $6, 'purchase_invoice', $7, $8)`,
          [storeId, `Alış Fatura Ödemesi · ${supAmanos.title}`, grand1, supAmanos.title, bankAcc?.id || null, bankAcc?.account_name || null, pi1Id, supAmanos.id]
        );
      }

      // Purchase Invoice #2: Pending Open-Term Packaging & Serum Lot
      if (supVitro && pVitC && pRetinol) {
        const sub2 = 30 * 345 + 25 * 410; // 20.600
        const tax2 = sub2 * 0.2;          // 4.120
        const grand2 = sub2 + tax2;       // 24.720
        const pi2 = await pool.query(
          `INSERT INTO purchase_invoices (
            store_id, company_id, invoice_number, document_number, tax_number, tax_office, address,
            invoice_date, due_date, total_amount, tax_amount, grand_total, currency, exchange_rate,
            notes, supplier_name, status, operator_status, is_expense, is_tax_inclusive, payment_method, payment_status, is_read
          ) VALUES (
            $1, $2, 'VTR202600000319', 'VTR202600000319', $3, $4, $5,
            CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '40 days', $6, $7, $8, 'TRY', 1,
            '30 ml damlalıklı kehribar şişe & 50 ml opak kavanoz + dolum serisi (45 gün vadeli)', $9, 'pending', 'completed', false, false, 'Açık Hesap (Vadeli)', 'unpaid', true
          ) RETURNING id`,
          [
            storeId, supVitro.id, supVitro.tax_number, supVitro.tax_office, supVitro.address,
            sub2, tax2, grand2, supVitro.title
          ]
        );
        const pi2Id = Number(pi2.rows[0].id);
        await pool.query(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
           VALUES
           ($1, $2, $3, $4, 30, 'Adet', 345, 20, 2070, 10350),
           ($1, $5, $6, $7, 25, 'Adet', 410, 20, 2050, 10250)`,
          [pi2Id, pVitC.id, pVitC.name, pVitC.barcode, pRetinol.id, pRetinol.name, pRetinol.barcode]
        );
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, purchase_invoice_id, type, amount, currency, description, payment_method, due_date, transaction_date)
           VALUES ($1, $2, $4, 'credit', $3, 'TRY', 'Alış Faturası (Vadeli): VTR202600000319', 'Açık Hesap (Vadeli)', CURRENT_DATE + INTERVAL '40 days', CURRENT_TIMESTAMP - INTERVAL '5 days')`,
          [storeId, supVitro.id, grand2, pi2Id]
        );
      }

      // Purchase Invoice #3: Paid Expense Invoice (Dermatological Lab Testing, is_expense = true)
      if (expLab) {
        const sub3 = 18000;
        const tax3 = 3600;
        const grand3 = 21600;
        const pi3 = await pool.query(
          `INSERT INTO purchase_invoices (
            store_id, company_id, invoice_number, document_number, tax_number, tax_office, address,
            invoice_date, total_amount, tax_amount, grand_total, currency, exchange_rate,
            notes, supplier_name, status, operator_status, is_expense, expense_category, expense_center,
            is_tax_inclusive, payment_method, payment_status, financial_account_id, financial_account_name, is_read
          ) VALUES (
            $1, $2, 'DMT202600000084', 'DMT202600000084', $3, $4, $5,
            CURRENT_DATE - INTERVAL '8 days', $6, $7, $8, 'TRY', 1,
            '5 Seri Dermatolojik Patch Test & Challenge Stabilite Analiz Raporu', $9, 'paid', 'completed', true, 'ar_ge', 'arge_lab',
            false, 'Havale / EFT', 'paid', $10, $11, true
          ) RETURNING id`,
          [
            storeId, expLab.id, expLab.tax_number, expLab.tax_office, expLab.address,
            sub3, tax3, grand3, expLab.title, bankAcc?.id || null, bankAcc?.account_name || null
          ]
        );
        const pi3Id = Number(pi3.rows[0].id);
        await pool.query(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
           VALUES ($1, NULL, 'Dermatolojik Patch Testi & 5 Seri Mikrobiyolojik Stabilite Analizi', 'HZM-LAB-01', 1, 'Adet', 18000, 20, 3600, 18000)`,
          [pi3Id]
        );
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, purchase_invoice_id, type, amount, currency, description, payment_method, transaction_date, financial_account_id, financial_account_name)
           VALUES ($1, $2, $4, 'credit', $3, 'TRY', 'Gider Faturası: DMT202600000084', 'Açık Hesap', CURRENT_TIMESTAMP - INTERVAL '8 days', NULL, NULL),
                  ($1, $2, $4, 'debt', $3, 'TRY', 'Havale Ödemesi: DMT202600000084', 'Havale / EFT', CURRENT_TIMESTAMP - INTERVAL '7 days', $5, $6)`,
          [storeId, expLab.id, grand3, pi3Id, bankAcc?.id || null, bankAcc?.account_name || null]
        );
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id, company_id, expense_center)
           VALUES ($1, 'expense', 'ar_ge', 'Ar-Ge Laboratuvar Gideri · Akdeniz Dermotest', $2, 'TRY', CURRENT_TIMESTAMP - INTERVAL '7 days', 'Stabilite ve patch test faturası', 'transfer', 'DMT202600000084', $3, $4, $5, 'purchase_invoice', $6, $7, 'arge_lab')`,
          [storeId, grand3, expLab.title, bankAcc?.id || null, bankAcc?.account_name || null, pi3Id, expLab.id]
        );
      }
    }

    // ------------------------------------------------------------------
    // 7. SİPARİŞLER & HIZLI POS SATIŞLARI (`sales`, `sale_items`, `sale_payments`)
    // ------------------------------------------------------------------
    let zeynepSaleId: number | null = null;
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM sales WHERE store_id = $1`)) === 0) {
      const pCream = getP("8684102000055");
      const pVitC = getP("8684102000123");
      const pTonic = getP("8684102000048");
      const pGel = getP("8684102000017");
      const pQ10 = getP("8684102000147");
      const pEye = getP("8684102000161");
      const pLight = getP("8684102000093");
      const pBright = getP("8684102000116");
      const pRetinol = getP("8684102000154");
      const pMask = getP("8684102000109");
      const pDuo = getP("8684102000031");

      // Web Order #1 (Delivered + Paid by Credit Card) -> Zeynep Aydın: 790 + 860 + 540 + 485 = 2.675 TL
      if (pCream && pVitC && pTonic && pGel) {
        const total1 = 790 + 860 + 540 + 485; // 2675
        const s1 = await pool.query(
          `INSERT INTO sales (
            store_id, total_amount, currency, status, customer_name, customer_phone, customer_address,
            customer_district, customer_city, customer_country, payment_method, notes, created_at
          ) VALUES (
            $1, $2, 'TRY', 'delivered', 'Zeynep Aydın', '+90 532 418 72 19', 'Vişnezade Mah. Şair Nedim Cad. No:32/4',
            'Beşiktaş', 'İstanbul', 'TR', 'Kredi Kartı', 'Yurtiçi Kargo Takip: YK842100918TR · Teslim edildi.', CURRENT_TIMESTAMP - INTERVAL '6 days'
          ) RETURNING id`,
          [storeId, total1]
        );
        zeynepSaleId = Number(s1.rows[0].id);
        for (const p of [pCream, pVitC, pTonic, pGel]) {
          const up = Number(p.price);
          const taxA = Number((up - up / 1.2).toFixed(2));
          await pool.query(
            `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency)
             VALUES ($1, $2, $3, $4, 1, $5, 20, $6, $5, 'TRY')`,
            [zeynepSaleId, p.id, p.name, p.barcode, up, taxA]
          );
        }
        await pool.query(
          `INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, 'Kredi Kartı', $2)`,
          [zeynepSaleId, total1]
        );
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id)
           VALUES ($1, 'income', 'satis', 'Web Siparişi #${zeynepSaleId} · Zeynep Aydın', $2, 'TRY', CURRENT_TIMESTAMP - INTERVAL '6 days', 'Online kredi kartı tahsilatı', 'credit_card', 'WEB-${zeynepSaleId}', 'Zeynep Aydın', $3, $4, 'sale', $5)`,
          [storeId, total1, posAcc?.id || null, posAcc?.account_name || null, zeynepSaleId]
        );
      }

      // Web Order #2 (Shipped) -> Elif Yılmaz: Q10 (920) + Eye (610) = 1.530 TL
      if (pQ10 && pEye) {
        const total2 = 920 + 610; // 1530
        const s2 = await pool.query(
          `INSERT INTO sales (
            store_id, total_amount, currency, status, customer_name, customer_phone, customer_address,
            customer_district, customer_city, customer_country, payment_method, notes, created_at
          ) VALUES (
            $1, $2, 'TRY', 'shipped', 'Elif Yılmaz', '+90 533 642 15 80', 'Kavaklıdere Mah. Tunalı Hilmi Cad. No:88/7',
            'Çankaya', 'Ankara', 'TR', 'Kredi Kartı', 'Yurtiçi Kargo Takip: YK842910442TR · Hediye kutulu ve kırılabilir etiketli sevk.', CURRENT_TIMESTAMP - INTERVAL '2 days'
          ) RETURNING id`,
          [storeId, total2]
        );
        const s2Id = Number(s2.rows[0].id);
        for (const p of [pQ10, pEye]) {
          const up = Number(p.price);
          const taxA = Number((up - up / 1.2).toFixed(2));
          await pool.query(
            `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency)
             VALUES ($1, $2, $3, $4, 1, $5, 20, $6, $5, 'TRY')`,
            [s2Id, p.id, p.name, p.barcode, up, taxA]
          );
        }
        await pool.query(`INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, 'Kredi Kartı', $2)`, [s2Id, total2]);
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id)
           VALUES ($1, 'income', 'satis', 'Web Siparişi #${s2Id} · Elif Yılmaz', $2, 'TRY', CURRENT_TIMESTAMP - INTERVAL '2 days', 'Online kredi kartı tahsilatı', 'credit_card', 'WEB-${s2Id}', 'Elif Yılmaz', $3, $4, 'sale', $5)`,
          [storeId, total2, posAcc?.id || null, posAcc?.account_name || null, s2Id]
        );
      }

      // Web Order #3 (Preparing) -> Beren Kaya: Light Gel Cream (690) + Brightening Toner (590) = 1.280 TL
      if (pLight && pBright) {
        const total3 = 690 + 590;
        const s3 = await pool.query(
          `INSERT INTO sales (
            store_id, total_amount, currency, status, customer_name, customer_phone, customer_address,
            customer_district, customer_city, customer_country, payment_method, notes, created_at
          ) VALUES (
            $1, $2, 'TRY', 'preparing', 'Beren Kaya', '+90 544 791 33 04', 'Bostanlı Mah. Cemal Gürsel Cad. No:192/3',
            'Karşıyaka', 'İzmir', 'TR', 'Havale / EFT', 'Eft onayı alındı, ambalaj masasında hazırlanıyor.', CURRENT_TIMESTAMP - INTERVAL '1 day'
          ) RETURNING id`,
          [storeId, total3]
        );
        const s3Id = Number(s3.rows[0].id);
        for (const p of [pLight, pBright]) {
          const up = Number(p.price);
          const taxA = Number((up - up / 1.2).toFixed(2));
          await pool.query(
            `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency)
             VALUES ($1, $2, $3, $4, 1, $5, 20, $6, $5, 'TRY')`,
            [s3Id, p.id, p.name, p.barcode, up, taxA]
          );
        }
        await pool.query(`INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, 'Havale / EFT', $2)`, [s3Id, total3]);
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id)
           VALUES ($1, 'income', 'satis', 'Web Siparişi #${s3Id} · Beren Kaya', $2, 'TRY', CURRENT_TIMESTAMP - INTERVAL '1 day', 'Havale / EFT siparişi', 'transfer', 'WEB-${s3Id}', 'Beren Kaya', $3, $4, 'sale', $5)`,
          [storeId, total3, bankAcc?.id || null, bankAcc?.account_name || null, s3Id]
        );
      }

      // Web Order #4 (Pending) -> Canan Arslan: Retinol (980) + Charcoal Clay Mask (560) = 1.540 TL
      if (pRetinol && pMask) {
        const total4 = 980 + 560;
        const s4 = await pool.query(
          `INSERT INTO sales (
            store_id, total_amount, currency, status, customer_name, customer_phone, customer_address,
            customer_district, customer_city, customer_country, payment_method, notes, created_at
          ) VALUES (
            $1, $2, 'TRY', 'pending', 'Canan Arslan', '+90 535 908 41 26', 'Özlüce Mah. Ahmet Taner Kışlalı Blv. No:18/A',
            'Nilüfer', 'Bursa', 'TR', 'Kapıda Ödeme', 'Yeni web siparişi — onay ve kargo barkodu bekleniyor.', CURRENT_TIMESTAMP - INTERVAL '3 hours'
          ) RETURNING id`,
          [storeId, total4]
        );
        const s4Id = Number(s4.rows[0].id);
        for (const p of [pRetinol, pMask]) {
          const up = Number(p.price);
          const taxA = Number((up - up / 1.2).toFixed(2));
          await pool.query(
            `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency)
             VALUES ($1, $2, $3, $4, 1, $5, 20, $6, $5, 'TRY')`,
            [s4Id, p.id, p.name, p.barcode, up, taxA]
          );
        }
      }

      // Fast POS In-Store Sale #5 (Completed) -> Showroom Visitor: Mandarin Duo (510) + Ceramide Cream (790) = 1.300 TL
      if (pDuo && pCream) {
        const total5 = 510 + 790;
        const s5 = await pool.query(
          `INSERT INTO sales (
            store_id, total_amount, currency, status, customer_name, customer_phone, customer_address,
            payment_method, notes, created_at
          ) VALUES (
            $1, $2, 'TRY', 'completed', 'Showroom Misafiri (Hızlı POS)', '', 'Amanos Deneyim Mağazası',
            'Nakit', '[POS] Hızlı Kasa Perakende Satış · Nakit Tahsilat', CURRENT_TIMESTAMP - INTERVAL '5 hours'
          ) RETURNING id`,
          [storeId, total5]
        );
        const s5Id = Number(s5.rows[0].id);
        for (const p of [pDuo, pCream]) {
          const up = Number(p.price);
          const taxA = Number((up - up / 1.2).toFixed(2));
          await pool.query(
            `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency)
             VALUES ($1, $2, $3, $4, 1, $5, 20, $6, $5, 'TRY')`,
            [s5Id, p.id, p.name, p.barcode, up, taxA]
          );
        }
        await pool.query(`INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, 'Nakit', $2)`, [s5Id, total5]);
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id)
           VALUES ($1, 'income', 'pos_satis', 'Hızlı POS Satışı #${s5Id}', $2, 'TRY', CURRENT_TIMESTAMP - INTERVAL '5 hours', 'Showroom nakit perakende satışı', 'cash', 'POS-${s5Id}', 'Showroom Misafiri', $3, $4, 'sale', $5)`,
          [storeId, total5, cashAcc?.id || null, cashAcc?.account_name || null, s5Id]
        );
      }
    }

    // ------------------------------------------------------------------
    // 8. SATIŞ FATURALARI, E-İRSALİYE & ÇEK PORTFÖYÜ
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM sales_invoices WHERE store_id = $1`)) === 0) {
      const pCream = getP("8684102000055");
      const pGel = getP("8684102000017");
      const pVitC = getP("8684102000123");
      const pQ10 = getP("8684102000147");
      const pRetinol = getP("8684102000154");
      const pAHA = getP("8684102000079");
      const pEven = getP("8684102000130");
      const pTonic = getP("8684102000048");

      // Sales Invoice #1 + E-Waybill: Nişantaşı Botanik Eczanesi (Paid + Invoiced Waybill)
      if (phNisantasi && pCream && pGel && pVitC) {
        const net1 = 19360;
        const tax1 = 3872;
        const grand1 = 23232; // B2B 19.360 net + %20 KDV = 23.232
        const si1 = await pool.query(
          `INSERT INTO sales_invoices (
            store_id, company_id, customer_name, company_title, invoice_number, waybill_number,
            tax_number, tax_office, address, customer_city, customer_country, customer_email,
            invoice_date, invoice_time, total_amount, tax_amount, grand_total, currency, exchange_rate,
            notes, payment_method, invoice_type, status, quotation_id, is_tax_inclusive,
            financial_account_id, financial_account_name, waybill_driver_name, waybill_driver_surname,
            waybill_driver_vkn, waybill_plate_number, waybill_prefix, waybill_actual_date, waybill_actual_time
          ) VALUES (
            $1, $2, $3, $3, 'COR202600000018', 'CRS202600000012',
            $4, $5, $6, 'İstanbul', 'TR', $7,
            CURRENT_DATE - INTERVAL '9 days', '11:20', $8, $9, $10, 'TRY', 1,
            'B2B Eczane İlk Sipariş & Teşhir Standı Sevkiyatı (İrsaliye: CRS202600000012)', 'Havale / EFT', 'e-fatura', 'sent', $11, false,
            $12, $13, 'Murat', 'Şahin', '19482716304', '34 COR 412', 'CRS', CURRENT_DATE - INTERVAL '9 days', '10:30'
          ) RETURNING id`,
          [
            storeId, phNisantasi.id, phNisantasi.title, phNisantasi.tax_number, phNisantasi.tax_office,
            phNisantasi.address, phNisantasi.email, net1, tax1, grand1, convertedQuotationId,
            bankAcc?.id || null, bankAcc?.account_name || null
          ]
        );
        const si1Id = Number(si1.rows[0].id);
        const lines1 = [
          { p: pCream, qty: 12, unitPrice: 640 },  // 7680
          { p: pGel, qty: 12, unitPrice: 390 },    // 4680
          { p: pVitC, qty: 10, unitPrice: 700 },   // 7000 -> total 19360
        ];
        for (const l of lines1) {
          const lineNet = l.qty * l.unitPrice;
          const lineTax = Number((lineNet * 0.2).toFixed(2));
          await pool.query(
            `INSERT INTO sales_invoice_items (sales_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
             VALUES ($1, $2, $3, $4, $5, $6, 'Adet', $7, 20, $8, $9)`,
            [si1Id, l.p.id, l.p.name, l.p.barcode, l.p.sku, l.qty, l.unitPrice, lineTax, lineNet]
          );
        }
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, sales_invoice_id, type, amount, currency, description, payment_method, transaction_date, financial_account_id, financial_account_name)
           VALUES ($1, $2, $4, 'debt', $3, 'TRY', 'Satış Faturası: COR202600000018', 'Açık Hesap', CURRENT_TIMESTAMP - INTERVAL '9 days', NULL, NULL),
                  ($1, $2, $4, 'credit', $3, 'TRY', 'Tahsilat (Havale): COR202600000018', 'Havale / EFT', CURRENT_TIMESTAMP - INTERVAL '8 days', $5, $6)`,
          [storeId, phNisantasi.id, grand1, si1Id, bankAcc?.id || null, bankAcc?.account_name || null]
        );
        await pool.query(
          `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id, company_id)
           VALUES ($1, 'income', 'fatura_tahsilat', $2, $3, 'TRY', CURRENT_TIMESTAMP - INTERVAL '8 days', 'B2B Eczane e-Fatura tahsilatı', 'transfer', 'COR202600000018', $4, $5, $6, 'sales_invoice', $7, $8)`,
          [storeId, `Fatura Tahsilatı · ${phNisantasi.title}`, grand1, phNisantasi.title, bankAcc?.id || null, bankAcc?.account_name || null, si1Id, phNisantasi.id]
        );

        // Matching E-Waybill
        if ((await countOf(`SELECT COUNT(*) AS cnt FROM e_waybills WHERE store_id = $1`)) === 0) {
          const ewIns = await pool.query(
            `INSERT INTO e_waybills (
              store_id, company_id, waybill_number, waybill_date, waybill_time, actual_date, actual_time,
              prefix, scenario, waybill_type, driver_name, driver_surname, driver_vkn, plate_number,
              notes, status, is_invoiced, invoice_id, total_amount, tax_amount, grand_total, currency,
              delivery_address, delivery_term, transport_mode
            ) VALUES (
              $1, $2, 'CRS202600000012', CURRENT_DATE - INTERVAL '9 days', '10:30', CURRENT_DATE - INTERVAL '9 days', '10:45',
              'CRS', 'TEMEL IRSALİYE', 'SEVK', 'Murat', 'Şahin', '19482716304', '34 COR 412',
              'Nişantaşı Botanik Eczanesi vitrin dolum ve teşhir sevkiyatı', 'sent', true, $3, $4, $5, $6, 'TRY',
              $7, 'DAP', 'Karayolu'
            ) RETURNING id`,
            [storeId, phNisantasi.id, si1Id, net1, tax1, grand1, phNisantasi.delivery_address || phNisantasi.address]
          );
          const ewId = Number(ewIns.rows[0].id);
          for (const l of lines1) {
            const lineNet = l.qty * l.unitPrice;
            const lineTax = Number((lineNet * 0.2).toFixed(2));
            await pool.query(
              `INSERT INTO e_waybill_items (waybill_id, product_id, product_name, barcode, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
               VALUES ($1, $2, $3, $4, $5, 'Adet', $6, 20, $7, $8)`,
              [ewId, l.p.id, l.p.name, l.p.barcode, l.qty, l.unitPrice, lineTax, lineNet]
            );
          }
        }
      }

      // Sales Invoice #2 + Portfolio Check: Kadıköy Sahil Eczanesi
      if (phKadikoy && pQ10 && pRetinol) {
        const net2 = 34425; // 25 * 745 (18.625) + 20 * 790 (15.800)
        const tax2 = 6885;  // %20 KDV
        const grand2 = 41310;
        const si2 = await pool.query(
          `INSERT INTO sales_invoices (
            store_id, company_id, customer_name, company_title, invoice_number,
            tax_number, tax_office, address, customer_city, customer_country, customer_email,
            invoice_date, invoice_time, due_date, due_days, total_amount, tax_amount, grand_total,
            currency, exchange_rate, notes, payment_method, invoice_type, status, is_tax_inclusive,
            check_note_no, check_due_date, check_instrument_type, check_bank_name
          ) VALUES (
            $1, $2, $3, $3, 'COR202600000019',
            $4, $5, $6, 'İstanbul', 'TR', $7,
            CURRENT_DATE - INTERVAL '4 days', '15:10', CURRENT_DATE + INTERVAL '45 days', 45, $8, $9, $10,
            'TRY', 1, 'Age Nucleus & Retinol sonbahar stok alımı · 45 gün vadeli müşteri çeki alındı.', 'Çek', 'e-fatura', 'sent', false,
            'ÇK-884210', CURRENT_DATE + INTERVAL '45 days', 'check', 'Akbank'
          ) RETURNING id`,
          [
            storeId, phKadikoy.id, phKadikoy.title, phKadikoy.tax_number, phKadikoy.tax_office,
            phKadikoy.address, phKadikoy.email, net2, tax2, grand2
          ]
        );
        const si2Id = Number(si2.rows[0].id);
        await pool.query(
          `INSERT INTO sales_invoice_items (sales_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
           VALUES
           ($1, $2, $3, $4, $5, 25, 'Adet', 745, 20, 3725, 18625),
           ($1, $6, $7, $8, $9, 20, 'Adet', 790, 20, 3160, 15800)`,
          [si2Id, pQ10.id, pQ10.name, pQ10.barcode, pQ10.sku, pRetinol.id, pRetinol.name, pRetinol.barcode, pRetinol.sku]
        );
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, sales_invoice_id, type, amount, currency, description, payment_method, due_date, transaction_date)
           VALUES ($1, $2, $4, 'debt', $3, 'TRY', 'Satış Faturası: COR202600000019', 'Çek', CURRENT_DATE + INTERVAL '45 days', CURRENT_TIMESTAMP - INTERVAL '4 days')`,
          [storeId, phKadikoy.id, grand2, si2Id]
        );
        if ((await countOf(`SELECT COUNT(*) AS cnt FROM store_checks_notes WHERE store_id = $1`)) === 0) {
          await pool.query(
            `INSERT INTO store_checks_notes (
              store_id, direction, instrument_type, document_no, company_id, contact_name,
              bank_name, branch_name, drawer_name, issue_date, due_date, amount, currency,
              status, source_type, source_id, notes
            ) VALUES (
              $1, 'received', 'check', 'ÇK-884210', $2, $3,
              'Akbank', 'Caddebostan Şubesi', $3, CURRENT_DATE - INTERVAL '4 days', CURRENT_DATE + INTERVAL '45 days',
              $4, 'TRY', 'portfolio', 'sales_invoice', $5, 'Kadıköy Sahil Eczanesi COR202600000019 faturası karşılığı portföy çeki'
            )`,
            [storeId, phKadikoy.id, phKadikoy.title, grand2, si2Id]
          );
        }
      }

      // Sales Invoice #3: Alsancak Dermoklinik (Open Account / Unpaid Receivable)
      if (clAlsancak && pAHA && pEven) {
        const net3 = 12910; // 10 * 475 (4.750) + 12 * 680 (8.160)
        const tax3 = 2582;  // %20 KDV
        const grand3 = 15492;
        const si3 = await pool.query(
          `INSERT INTO sales_invoices (
            store_id, company_id, customer_name, company_title, invoice_number,
            tax_number, tax_office, address, customer_city, customer_country, customer_email,
            invoice_date, invoice_time, due_date, due_days, total_amount, tax_amount, grand_total,
            currency, exchange_rate, notes, payment_method, invoice_type, status, is_tax_inclusive
          ) VALUES (
            $1, $2, $3, $3, 'COR202600000020',
            $4, $5, $6, 'İzmir', 'TR', $7,
            CURRENT_DATE - INTERVAL '2 days', '14:05', CURRENT_DATE + INTERVAL '13 days', 15, $8, $9, $10,
            'TRY', 1, 'Klinik bakım protokolü için leke & gözenek seti (15 gün vadeli açık hesap)', 'Açık Hesap (Vadeli)', 'e-fatura', 'sent', false
          ) RETURNING id`,
          [
            storeId, clAlsancak.id, clAlsancak.title, clAlsancak.tax_number, clAlsancak.tax_office,
            clAlsancak.address, clAlsancak.email, net3, tax3, grand3
          ]
        );
        const si3Id = Number(si3.rows[0].id);
        await pool.query(
          `INSERT INTO sales_invoice_items (sales_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
           VALUES
           ($1, $2, $3, $4, $5, 10, 'Adet', 475, 20, 950, 4750),
           ($1, $6, $7, $8, $9, 12, 'Adet', 680, 20, 1632, 8160)`,
          [si3Id, pAHA.id, pAHA.name, pAHA.barcode, pAHA.sku, pEven.id, pEven.name, pEven.barcode, pEven.sku]
        );
        await pool.query(
          `INSERT INTO current_account_transactions (store_id, company_id, sales_invoice_id, type, amount, currency, description, payment_method, due_date, transaction_date)
           VALUES ($1, $2, $4, 'debt', $3, 'TRY', 'Satış Faturası (Açık Hesap): COR202600000020', 'Açık Hesap (Vadeli)', CURRENT_DATE + INTERVAL '13 days', CURRENT_TIMESTAMP - INTERVAL '2 days')`,
          [storeId, clAlsancak.id, grand3, si3Id]
        );
      }

      // Sales Invoice #4: Retail E-Archive for Web Order #1 (Zeynep Aydın)
      if (custZeynep && pCream && pVitC && pTonic && pGel) {
        const grand4 = 2675;
        const net4 = Number((grand4 / 1.2).toFixed(2));
        const tax4 = Number((grand4 - net4).toFixed(2));
        const si4 = await pool.query(
          `INSERT INTO sales_invoices (
            store_id, sale_id, customer_id, customer_name, invoice_number,
            tax_number, tax_office, address, customer_district, customer_city, customer_country, customer_email,
            invoice_date, invoice_time, total_amount, tax_amount, grand_total, currency, exchange_rate,
            notes, payment_method, invoice_type, status, is_tax_inclusive,
            financial_account_id, financial_account_name
          ) VALUES (
            $1, $2, $3, 'Zeynep Aydın', 'CRA202600000007',
            '11111111111', 'Nihai Tüketici', $4, 'Beşiktaş', 'İstanbul', 'TR', $5,
            CURRENT_DATE - INTERVAL '6 days', '16:42', $6, $7, $8, 'TRY', 1,
            'Web e-Ticaret siparişi e-Arşiv faturası', 'Kredi Kartı', 'e-arsiv', 'sent', true,
            $9, $10
          ) RETURNING id`,
          [
            storeId, zeynepSaleId, custZeynep.id, custZeynep.address, custZeynep.email,
            net4, tax4, grand4, posAcc?.id || null, posAcc?.account_name || null
          ]
        );
        const si4Id = Number(si4.rows[0].id);
        for (const p of [pCream, pVitC, pTonic, pGel]) {
          const lineGrand = Number(p.price);
          const lineNet = Number((lineGrand / 1.2).toFixed(2));
          const lineTax = Number((lineGrand - lineNet).toFixed(2));
          await pool.query(
            `INSERT INTO sales_invoice_items (sales_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, unit_price, tax_rate, tax_amount, total_price)
             VALUES ($1, $2, $3, $4, $5, 1, 'Adet', $6, 20, $7, $8)`,
            [si4Id, p.id, p.name, p.barcode, p.sku, lineGrand, lineTax, lineNet]
          );
        }
      }
    }

    // ------------------------------------------------------------------
    // 9. PERSONEL & İK (`hr_employees`)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM hr_employees WHERE store_id = $1`)) === 0) {
      const staff = [
        {
          code: "COR-001", name: "Seda Demirtaş", phone: "05324001020", norm: "5324001020",
          email: "seda@coria.com.tr", role: "Eczane Kanalı Satış Müdürü", dept: "Satış & Eczane",
          salary: 58000, meal: 4500, transport: 2500
        },
        {
          code: "COR-002", name: "Dr. Kerem Mansuroğlu", phone: "05334001030", norm: "5334001030",
          email: "kerem@coria.com.tr", role: "Kozmetik Formülasyon & Ar-Ge Uzmanı", dept: "Ar-Ge & Kalite",
          salary: 64000, meal: 4500, transport: 2500
        },
        {
          code: "COR-003", name: "İrem Aksoy", phone: "05354001040", norm: "5354001040",
          email: "irem@coria.com.tr", role: "Depo & E-Ticaret Operasyon Uzmanı", dept: "Lojistik & Operasyon",
          salary: 38500, meal: 4500, transport: 2500
        },
      ];
      for (const st of staff) {
        await pool.query(
          `INSERT INTO hr_employees (
            store_id, employee_code, full_name, phone, phone_normalized, email,
            role_title, department, employment_type, start_date, status,
            shift_start, shift_end, base_salary, salary_currency, meal_allowance, transport_allowance
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, 'full_time', CURRENT_DATE - INTERVAL '180 days', 'active',
            '09:00', '18:00', $9, 'TRY', $10, $11
          )`,
          [storeId, st.code, st.name, st.phone, st.norm, st.email, st.role, st.dept, st.salary, st.meal, st.transport]
        );
      }
    }

    // ------------------------------------------------------------------
    // 10. GÖREVLER & OPERATÖR NOTLARI (`task_workflow_states`, `operator_tasks`, `operator_notes`)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM task_workflow_states WHERE store_id = $1`)) === 0) {
      for (const wf of DEFAULT_WORKFLOW_STATES) {
        await pool.query(
          `INSERT INTO task_workflow_states (
            store_id, state_key, label_tr, label_en, color, default_completion, is_terminal, is_system, sort_order, allowed_transitions
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
          ON CONFLICT (store_id, state_key) DO NOTHING`,
          [storeId, wf.state_key, wf.label_tr, wf.label_en, wf.color, wf.default_completion, wf.is_terminal, wf.is_system, wf.sort_order, JSON.stringify(wf.allowed_transitions)]
        );
      }
    }

    if ((await countOf(`SELECT COUNT(*) AS cnt FROM operator_tasks WHERE store_id = $1`)) === 0) {
      const tasks = [
        {
          title: "Kadıköy Sahil Eczanesi sonbahar teklif onayı takibi",
          description: "Age Nucleus & Tone Lumen kampanya teklifi için Ecz. Tarık Aksoy ile görüşülecek.",
          state_key: "in_progress", priority: "high", completion: 60, category: "B2B Satış", dueDays: 2
        },
        {
          title: "VitroCam 50 ml opak kavanoz parti kalite kontrolü",
          description: "VTR202600000319 faturası ile gelen Retinol kavanozlarının sızdırmazlık testi.",
          state_key: "not_started", priority: "urgent", completion: 0, category: "Depo & Kalite", dueDays: 1
        },
        {
          title: "Elif Yılmaz web siparişi kargo teslimat teyidi",
          description: "Yurtiçi Kargo YK842910442TR takip numarasının müşteriye SMS ile paylaşımı.",
          state_key: "waiting", priority: "normal", completion: 50, category: "E-Ticaret", dueDays: 3
        },
        {
          title: "Nişantaşı Botanik Eczanesi vitrin tester standı kurulumu",
          description: "EpiPure, Barrier Lamella ve Age Nucleus tester setleri eczaneye teslim edildi.",
          state_key: "completed", priority: "normal", completion: 100, category: "B2B Satış", dueDays: -2
        },
      ];
      for (const t of tasks) {
        await pool.query(
          `INSERT INTO operator_tasks (
            store_id, user_id, assigned_to_user_id, visibility, title, description,
            state_key, priority, completion_percent, due_date, category, completed_at
          ) VALUES (
            $1, $2, $2, 'store', $3, $4,
            $5, $6, $7, CURRENT_TIMESTAMP + ($8 * INTERVAL '1 day'), $9,
            CASE WHEN $5 = 'completed' THEN CURRENT_TIMESTAMP - INTERVAL '1 day' ELSE NULL END
          )`,
          [storeId, operatorUserId, t.title, t.description, t.state_key, t.priority, t.completion, t.dueDays, t.category]
        );
      }
    }

    if ((await countOf(`SELECT COUNT(*) AS cnt FROM operator_notes WHERE store_id = $1`)) === 0) {
      const notes = [
        {
          title: "Eczacı Öneri Haritası — Çapraz Kullanım Kuralları",
          content: "• Retinollü Gece Kremi ile AHA BHA Tonik aynı akşam kullanılmaz; ayrı akşamlara bölünür.\n• C Vitamini Gece Serumu ile Retinollü Gece Kremi üst üste sürülmez.\n• Asitli tonik, retinol veya C vitamini önerilen danışana gündüz mutlaka güneş koruyucu hatırlatılır.\n• Hamilelik/emzirme döneminde retinollü ürün önerilmez.",
          color: "amber", folder: "Eczane Eğitim", pinned: true
        },
        {
          title: "Amanos Aralık Hasat & Mandarin Complex Parti Notu",
          content: "Lot #2026-AR mandalina yaprağı suyu distilasyonu ve soğuk sıkım kabuk yağı ekstraksiyonu Hatay Dörtyol laboratuvar onayından geçti. Barrier Lamella serisinde esansiyel kabuk yağı kullanılmamaktadır.",
          color: "emerald", folder: "Üretim & Formül", pinned: true
        },
        {
          title: "Eczane B2B Açılış Standı Teslimat Checklist",
          content: "Her yeni eczane noktasına: 1 adet ahşap vitrin standı, 5 seri tester etiket seti ve 'Danışan Ne Diyor, Eczacı Ne Önerir?' basılı kartelası fatura ekinde gönderilir.",
          color: "blue", folder: "B2B Satış", pinned: false
        },
      ];
      for (const n of notes) {
        await pool.query(
          `INSERT INTO operator_notes (store_id, user_id, visibility, title, content, color, folder_name, is_pinned)
           VALUES ($1, $2, 'store', $3, $4, $5, $6, $7)`,
          [storeId, operatorUserId, n.title, n.content, n.color, n.folder, n.pinned]
        );
      }
    }

    // ------------------------------------------------------------------
    // 11. BLOG YAZILARI (`blog_posts`)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM blog_posts WHERE store_id = $1`)) === 0) {
      const posts = [
        {
          title: "Mandarin Complex Nedir? Amanos Bahçelerinden Cilt Bariyerine",
          excerpt: "Hatay'daki mandalina bahçelerinden laboratuvar formüllerine uzanan mandalina yaprağı suyu ve soğuk sıkım kabuk yağı bilimi.",
          content: "Amanos Dağları'nın eteğindeki mandalina bahçelerinde yaprak yıl boyu yeşil kalır, meyve aralıkta olgunlaşır. CORIA formüllerinde mandalina yaprağı suyu yatıştırıcı bir baz oluştururken, soğuk sıkım mandalina kabuk yağı cildin aktif bileşenlerle uyumunu güçlendirir. Barrier Lamella gibi hassas serilerde ise parfümsüz konfor için yalnızca mandalina yaprağı suyu tercih edilir.",
          image_url: "/assets/coria/coria_cover_jar.webp"
        },
        {
          title: "Eczane Öneri Haritası: Cilt Tipine Göre 3 Adımlı CORIA Rutini",
          excerpt: "Kuru, karma, akne eğilimli veya leke sorunu yaşayan ciltler için temizle–nemlendir–destekle üçlüsü.",
          content: "Temel rutinde ilk adım Soft Cleansing Gel (veya güneş kremi/makyaj varsa öncesinde Mandarin Duo) ile cildi germeden arındırmaktır. Kuru ve hassas ciltlerde Ceramide Barrier Cream ve gün içi Mandarin Leaf Tonic nem bariyerini onarırken; yağlı ve gözenekli ciltlerde Light Gel Cream ağırlık yapmadan denge sağlar.",
          image_url: "/assets/coria/coria_lotion_box.webp"
        },
        {
          title: "Retinol, C Vitamini ve AHA/BHA Aynı Rutinde Nasıl Dengelenir?",
          excerpt: "Aktif içeriklerden maksimum verim alırken cilt bariyerini korumanın eczacı onaylı altın kuralları.",
          content: "Vitamin C Night Serum yorgun ve donuk cilde ışıltı verirken, Retinol Night Cream ince çizgi bakımında akşamları devreye girer. Ancak bu iki güçlü aktifi aynı akşam üst üste sürmemek, AHA BHA Arındırıcı Tonik ile Retinol'ü dönüşümlü akşamlara yaymak ve gündüz yüksek SPF koruması sağlamak sağlıklı sonuçların anahtarıdır.",
          image_url: "/assets/coria/coria_serum_green.webp"
        },
      ];
      for (const bp of posts) {
        await pool.query(
          `INSERT INTO blog_posts (store_id, title, excerpt, content, image_url, status)
           VALUES ($1, $2, $3, $4, $5, 'published')`,
          [storeId, bp.title, bp.excerpt, bp.content, bp.image_url]
        );
      }
    }

    // ------------------------------------------------------------------
    // 12. ÜRÜN DEĞERLENDİRMELERİ (`store_product_reviews`)
    // ------------------------------------------------------------------
    if ((await countOf(`SELECT COUNT(*) AS cnt FROM store_product_reviews WHERE store_id = $1`)) === 0) {
      const reviews = [
        { barcode: "8684102000055", name: "Zeynep A.", email: "zeynep.aydin@ornekmail.com", rating: 5, comment: "Kış aylarında yanaklarım hep pul pul olurdu. Parfümsüz olması harika, 3 günde gerginlik hissini tamamen aldı.", reply: "Güzel deneyiminiz için teşekkür ederiz Zeynep Hanım. Barrier Lamella serisi hassas bariyer onarımı için geliştirildi." },
        { barcode: "8684102000123", name: "Elif Y.", email: "elif.yilmaz@ornekmail.com", rating: 5, comment: "Yapışkan his bırakmıyor, sabah aynaya baktığımda cildim gerçekten daha dinlenmiş ve aydınlık görünüyor.", reply: "Değerli yorumunuz için teşekkürler! Gündüz güneş koruyucu ile desteklemeyi unutmayın." },
        { barcode: "8684102000017", name: "Selin K.", email: "selin.k@ornekmail.com", rating: 5, comment: "Hassas cildimi hiç germeyen nadir yüz temizleme jellerinden. Doğal mandalina yaprağı ferahlığı çok hoş.", reply: null },
        { barcode: "8684102000079", name: "Deniz M.", email: "deniz.m@ornekmail.com", rating: 5, comment: "Burun üzerindeki siyah nokta görünümünü 2 haftada ciddi şekilde azalttı, cildi soymadan arındırıyor.", reply: null },
        { barcode: "8684102000147", name: "Dr. Aylin T.", email: "satinalma@alsancakdermo.com", rating: 5, comment: "Emülsiyon dokusu sabah rutini ve makyaj altı için çok konforlu, ince çizgi bakımında hastalarımızdan yüksek memnuniyet alıyoruz.", reply: "Nazik geri bildiriminiz bizim için çok kıymetli Hocam." },
      ];
      for (const rv of reviews) {
        const pr = getP(rv.barcode);
        if (pr) {
          await pool.query(
            `INSERT INTO store_product_reviews (store_id, product_id, product_name, customer_name, customer_email, rating, comment, operator_reply, is_approved, helpful_count)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, 4)`,
            [storeId, String(pr.id), pr.name, rv.name, rv.email, rv.rating, rv.comment, rv.reply]
          );
        }
      }
    }

    // ------------------------------------------------------------------
    // 13. SSS (FAQ) & SEED FLAG — NEVER OVERWRITE OPERATOR HERO/HEADER SETTINGS
    // ------------------------------------------------------------------
    const hasFaq = Array.isArray(curBranding?.faq) && curBranding.faq.length > 0;
    if (!hasFaq) {
      await pool.query(
        `UPDATE stores
         SET branding = jsonb_set(
           jsonb_set(
             jsonb_set(COALESCE(branding, '{}'::jsonb), '{faq}', $1::jsonb, true),
             '{coria_demo_seeded_v1}', 'true'::jsonb, true
           ),
           '{coria_ledger_repaired_v1}', 'true'::jsonb, true
         )
         WHERE id = $2`,
        [JSON.stringify(CORIA_DEFAULT_FAQS), storeId]
      );
    } else {
      await pool.query(
        `UPDATE stores
         SET branding = jsonb_set(
           jsonb_set(COALESCE(branding, '{}'::jsonb), '{coria_demo_seeded_v1}', 'true'::jsonb, true),
           '{coria_ledger_repaired_v1}', 'true'::jsonb, true
         )
         WHERE id = $1`,
        [storeId]
      );
    }

    await invalidateStorePublicCache(storeId, "coria");
    doneStep("faq_and_flag");
    lastCoriaDemoStatus.currentStep = "done";
    lastCoriaDemoStatus.finishedAt = new Date().toISOString();
    console.log(`[CORIA-SEED] Scenario-based demo modules populated for CORIA (store_id=${storeId}).`);
    return lastCoriaDemoStatus;
  } catch (err: any) {
    lastCoriaDemoStatus.error = err?.message || String(err);
    lastCoriaDemoStatus.finishedAt = new Date().toISOString();
    console.error("[CORIA-SEED] Error in seedCoriaDemoModules:", lastCoriaDemoStatus.currentStep, err?.message || err);
    return lastCoriaDemoStatus;
  }
  })();
  try {
    return await coriaDemoSeedPromise;
  } finally {
    coriaDemoSeedPromise = null;
  }
}

async function repairCoriaLedgerIfNeeded(storeId: number): Promise<void> {
  try {
    const { ensureTreasurySchema } = await import("./store/treasurySync");
    await ensureTreasurySchema(pool);

    const accRows = (await pool.query(`SELECT id, account_name, account_type, currency FROM store_financial_accounts WHERE store_id = $1`, [storeId])).rows;
    const bankAcc = accRows.find((a: any) => a.account_type === "bank" && a.currency === "TRY") || accRows[0];

    // 1. Ensure payment_method & payment_status are explicitly set on seeded purchase invoices
    await pool.query(
      `UPDATE purchase_invoices
       SET payment_method = 'Havale / EFT', payment_status = 'paid'
       WHERE store_id = $1 AND invoice_number IN ('AMB202600000142', 'DMT202600000084')`,
      [storeId]
    );
    await pool.query(
      `UPDATE purchase_invoices
       SET payment_method = 'Açık Hesap (Vadeli)', payment_status = 'unpaid'
       WHERE store_id = $1 AND invoice_number = 'VTR202600000319'`,
      [storeId]
    );

    // 2. Remove unlinked duplicate current_account_transactions rows where an identical linked row exists
    const piRows = (await pool.query(`SELECT id, company_id, invoice_number, grand_total, supplier_name, is_expense, expense_category, expense_center FROM purchase_invoices WHERE store_id = $1 AND invoice_number IN ('AMB202600000142', 'DMT202600000084', 'VTR202600000319')`, [storeId])).rows;
    for (const pi of piRows) {
      await pool.query(
        `DELETE FROM current_account_transactions
         WHERE store_id = $1 AND company_id = $2
           AND purchase_invoice_id IS NULL
           AND (description LIKE '%' || $3 || '%')`,
        [storeId, pi.company_id, pi.invoice_number]
      );
      if (pi.invoice_number === "AMB202600000142" || pi.invoice_number === "DMT202600000084") {
        const hasDebt = await pool.query(
          `SELECT 1 FROM current_account_transactions WHERE store_id = $1 AND purchase_invoice_id = $2 AND type = 'debt' LIMIT 1`,
          [storeId, pi.id]
        );
        if (hasDebt.rows.length === 0) {
          await pool.query(
            `INSERT INTO current_account_transactions (store_id, company_id, purchase_invoice_id, type, amount, currency, description, payment_method, transaction_date, financial_account_id, financial_account_name)
             VALUES ($1, $2, $3, 'debt', $4, 'TRY', $5, 'Havale / EFT', CURRENT_TIMESTAMP - INTERVAL '7 days', $6, $7)`,
            [storeId, pi.company_id, pi.id, pi.grand_total, `Havale Ödemesi: ${pi.invoice_number}`, bankAcc?.id || null, bankAcc?.account_name || null]
          );
        }
        const hasPt = await pool.query(
          `SELECT 1 FROM portfolio_transactions WHERE store_id = $1 AND source_type = 'purchase_invoice' AND source_id = $2 LIMIT 1`,
          [storeId, pi.id]
        );
        if (hasPt.rows.length === 0) {
          const isExp = Boolean(pi.is_expense);
          await pool.query(
            `INSERT INTO portfolio_transactions (store_id, type, category, title, amount, currency, date, description, payment_method, reference_no, contact_name, account_id, account_name, source_type, source_id, company_id, expense_center)
             VALUES ($1, 'expense', $2, $3, $4, 'TRY', CURRENT_TIMESTAMP - INTERVAL '7 days', $5, 'transfer', $6, $7, $8, $9, 'purchase_invoice', $10, $11, $12)`,
            [
              storeId,
              isExp ? (pi.expense_category || "ar_ge") : "mal_alimi",
              isExp ? `Ar-Ge Laboratuvar Gideri · ${pi.supplier_name}` : `Alış Fatura Ödemesi · ${pi.supplier_name}`,
              pi.grand_total,
              isExp ? "Stabilite ve patch test faturası" : "Tedarikçi fatura ödemesi",
              pi.invoice_number,
              pi.supplier_name,
              bankAcc?.id || null,
              bankAcc?.account_name || null,
              pi.id,
              pi.company_id,
              pi.expense_center || null
            ]
          );
        }
      }
    }

    const siRows = (await pool.query(`SELECT id, company_id, invoice_number, grand_total FROM sales_invoices WHERE store_id = $1 AND invoice_number IN ('COR202600000018', 'COR202600000019', 'COR202600000020')`, [storeId])).rows;
    for (const si of siRows) {
      await pool.query(
        `DELETE FROM current_account_transactions
         WHERE store_id = $1 AND company_id = $2
           AND sales_invoice_id IS NULL
           AND (description LIKE '%' || $3 || '%')`,
        [storeId, si.company_id, si.invoice_number]
      );
      if (si.invoice_number === "COR202600000018") {
        await pool.query(
          `UPDATE sales_invoices SET payment_method = 'Havale / EFT' WHERE id = $1`,
          [si.id]
        );
      }
    }

    await pool.query(
      `UPDATE stores
       SET branding = jsonb_set(COALESCE(branding, '{}'::jsonb), '{coria_ledger_repaired_v1}', 'true'::jsonb, true)
       WHERE id = $1`,
      [storeId]
    );
    console.log(`[CORIA-SEED] Ledger repair completed cleanly for CORIA (store_id=${storeId}).`);
  } catch (err: any) {
    console.error("[CORIA-SEED] Ledger repair error:", err?.message || err);
  }
}
