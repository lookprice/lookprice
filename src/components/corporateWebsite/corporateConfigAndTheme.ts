import { Store as StoreInfo } from "../../types";
import { getLocalizedStoreText } from "../../utils/storefrontTranslation";

export interface CorporateServiceItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  image_url: string;
  badge?: string;
  features?: string[];
  cta_text?: string;
  whatsapp_message?: string;
}

export interface CorporateCustomPage {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  content: string;
  image_url?: string;
  badge?: string;
  show_in_nav: boolean;
  bullet_points?: string[];
}

export interface CorporateGalleryImage {
  id: string;
  url: string;
  title: string;
  category?: string;
}

export interface CorporateWebsiteConfig {
  [key: string]: any;
  theme_preset?: "emerald_gold" | "royal_cobalt" | "obsidian_luxury" | "terracotta_warm" | "crimson_trust";
  default_color_mode?: "light" | "dark";
  announcement_enabled?: boolean;
  announcement_text?: string;
  nav_labels?: {
    home?: string;
    services?: string;
    about?: string;
    gallery?: string;
    faq?: string;
    blog?: string;
    contact?: string;
    cta_button?: string;
  };
  hero?: {
    [key: string]: any;
    badge_text?: string;
    badge?: string;
    title?: string;
    highlight_word?: string;
    subtitle?: string;
    primary_cta_text?: string;
    secondary_cta_text?: string;
    hero_images?: string[];
    background_images?: string[];
    stats?: Array<{ value: string; label: string; sublabel?: string }>;
  };
  services_section?: {
    enabled?: boolean;
    badge?: string;
    title?: string;
    subtitle?: string;
    items?: CorporateServiceItem[];
  };
  about_section?: {
    enabled?: boolean;
    badge?: string;
    title?: string;
    subtitle?: string;
    content?: string;
    mission_title?: string;
    mission_text?: string;
    vision_title?: string;
    vision_text?: string;
    image_url?: string;
    secondary_image_url?: string;
    experience_badge_value?: string;
    experience_badge_label?: string;
    highlights?: Array<{ title: string; description: string }>;
  };
  custom_pages?: CorporateCustomPage[];
  gallery_section?: {
    enabled?: boolean;
    badge?: string;
    title?: string;
    subtitle?: string;
    images?: CorporateGalleryImage[];
  };
  contact_section?: {
    badge?: string;
    title?: string;
    subtitle?: string;
    working_hours?: string;
    map_embed_url?: string;
    latitude?: string | number;
    longitude?: string | number;
    show_contact_form?: boolean;
  };
  floating_actions?: {
    show_whatsapp?: boolean;
    show_call_button?: boolean;
    whatsapp_welcome_text?: string;
  };
}

export const THEME_PALETTES = {
  emerald_gold: {
    name: "Zümrüt & Altın (Güven ve Doğallık)",
    primaryBg: "bg-emerald-700 hover:bg-emerald-800",
    primaryText: "text-emerald-700 dark:text-emerald-400",
    primaryBorder: "border-emerald-600/30",
    accentBg: "bg-amber-500 hover:bg-amber-600 text-slate-950",
    accentText: "text-amber-500",
    badgeBg: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    gradientHero: "from-slate-950/45 via-slate-950/15 to-transparent",
    gradientAccent: "from-emerald-600 to-teal-700",
    ringColor: "focus:ring-emerald-500",
  },
  royal_cobalt: {
    name: "Kraliyet Mavisi (Kurumsal & Prestij)",
    primaryBg: "bg-blue-700 hover:bg-blue-800",
    primaryText: "text-blue-700 dark:text-blue-400",
    primaryBorder: "border-blue-600/30",
    accentBg: "bg-sky-500 hover:bg-sky-600 text-white",
    accentText: "text-sky-400",
    badgeBg: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    gradientHero: "from-slate-950/45 via-blue-950/15 to-transparent",
    gradientAccent: "from-blue-600 to-indigo-700",
    ringColor: "focus:ring-blue-500",
  },
  obsidian_luxury: {
    name: "Obsidyen & Champagne Gold (VIP Kurumsal)",
    primaryBg: "bg-amber-600 hover:bg-amber-700",
    primaryText: "text-amber-600 dark:text-amber-400",
    primaryBorder: "border-amber-500/30",
    accentBg: "bg-amber-500 hover:bg-amber-400 text-slate-950",
    accentText: "text-amber-400",
    badgeBg: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    gradientHero: "from-neutral-950/45 via-stone-950/15 to-transparent",
    gradientAccent: "from-amber-600 to-yellow-600",
    ringColor: "focus:ring-amber-500",
  },
  terracotta_warm: {
    name: "Anadolu Toprak & Bakır (Sıcak & Samimi)",
    primaryBg: "bg-orange-700 hover:bg-orange-800",
    primaryText: "text-orange-700 dark:text-orange-400",
    primaryBorder: "border-orange-600/30",
    accentBg: "bg-amber-500 hover:bg-amber-600 text-slate-950",
    accentText: "text-amber-400",
    badgeBg: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25",
    gradientHero: "from-stone-950/45 via-orange-950/15 to-transparent",
    gradientAccent: "from-orange-600 to-amber-700",
    ringColor: "focus:ring-orange-500",
  },
  crimson_trust: {
    name: "Bordo & Antrasit (Güçlü & Resmi)",
    primaryBg: "bg-rose-700 hover:bg-rose-800",
    primaryText: "text-rose-700 dark:text-rose-400",
    primaryBorder: "border-rose-600/30",
    accentBg: "bg-rose-600 hover:bg-rose-700 text-white",
    accentText: "text-rose-400",
    badgeBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    gradientHero: "from-slate-950/45 via-rose-950/15 to-transparent",
    gradientAccent: "from-rose-600 to-red-700",
    ringColor: "focus:ring-rose-500",
  },
};

export type CorporatePalette = (typeof THEME_PALETTES)[keyof typeof THEME_PALETTES];

export const getDefaultCorporateConfig = (
  store?: Partial<StoreInfo> | any,
  lang: string = "tr"
): CorporateWebsiteConfig => {
  const isEn = lang !== "tr";
  const storeName =
    store?.branding?.store_name && !/^lookprice$/i.test(store.branding.store_name)
      ? store.branding.store_name
      : store?.name && !/^lookprice$/i.test(store.name)
      ? store.name
      : "Seçkin Kurumsal Hizmetler";

  const defaultServices: CorporateServiceItem[] = [
    {
      id: "srv-1",
      title: "Adak, Akika & Şükür Kurbanı Hizmeti",
      subtitle: "İslami Usullere Tam Uygun & Veteriner Kontrollü",
      description:
        "Tesisimizde veteriner hekim kontrolünde yetiştirilen sağlıklı kurbanlıklarımız, İslami usullere ve hijyen kurallarına tam riayet edilerek uzman kasaplarımız tarafından hazırlanır.",
      image_url:
        "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1000&q=80",
      badge: "En Çok Tercih Edilen",
      features: [
        "Veteriner Hekim Onaylı Sağlıklı Seçenekler",
        "Hijyenik Kesimhane & İslami Usullere Tam Uygunluk",
        "Eşit Paylama, Parçalama ve Özel Paketleme",
        "Yerinde Görerek Seçim veya Görüntülü Vekalet İmkanı",
      ],
      cta_text: "Detaylı Bilgi & Fiyat Al",
      whatsapp_message: "Merhaba, Adak ve Akika hizmetleriniz hakkında detaylı bilgi almak istiyorum.",
    },
    {
      id: "srv-2",
      title: "Görüntülü Vekalet & Canlı Video Teslimat",
      subtitle: "Yurt İçi ve Yurt Dışı Uzaktan Güvenli Süreç",
      description:
        "Tesisimize gelemeyen misafirlerimiz için görüntülü görüşme veya isme özel kesim videosu ile vekalet sürecini şeffaf biçimde tamamlıyor, dilediğiniz adrese veya hayır kurumlarına ulaştırıyoruz.",
      image_url:
        "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1000&q=80",
      badge: "Video Kanıtlı Hizmet",
      features: [
        "WhatsApp Üzerinden Canlı Bağlantı veya Video Gönderimi",
        "İsme Özel Okuma ve Şeffaf Süreç Yönetimi",
        "İsteğe Göre Adrese Teslim veya Aşevi/Kurum Dağıtımı",
        "Aynı Gün İçerisinde Hızlı Organizasyon",
      ],
      cta_text: "Vekalet Sürecini Sorun",
      whatsapp_message: "Merhaba, görüntülü vekalet ve video gönderimli hizmetiniz hakkında bilgi almak istiyorum.",
    },
    {
      id: "srv-3",
      title: "Hijyenik Paketleme & Soğuk Zincir Dağıtım",
      subtitle: "Özel Muhafazalı Teslimat & Paylama Desteği",
      description:
        "Hazırlanan tüm paylar modern soğuk hava standartlarında dinlendirilir, özel gıda ambalajlarıyla hijyenik olarak paketlenir ve zamanında teslim edilir.",
      image_url:
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80",
      badge: "%100 Hijyen Standardı",
      features: [
        "Gıda Kodeksine Uygun Steril Kesim ve Paketleme",
        "İsteğe Göre Yemeklik veya Porsiyonluk Hazırlık",
        "Randevulu Sıra Beklemeden Hızlı Teslimat",
        "Misafir Ağırlama Alanı ve Ücretsiz İkramlar",
      ],
      cta_text: "Randevu & Bilgi Al",
      whatsapp_message: "Merhaba, tesisinizden randevu ve paketleme hizmetiniz hakkında bilgi almak istiyorum.",
    },
  ];

  const defaultGallery: CorporateGalleryImage[] = [
    {
      id: "gal-1",
      url: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1000&q=80",
      title: "Modern ve Doğal Tesis Alanımız",
      category: "Tesisimiz",
    },
    {
      id: "gal-2",
      url: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1000&q=80",
      title: "Veteriner Kontrollü Sağlıklı Seçenekler",
      category: "Hizmetlerimiz",
    },
    {
      id: "gal-3",
      url: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80",
      title: "Hijyenik Hazırlık ve Paketleme Standartlarımız",
      category: "Hijyen & Paketleme",
    },
  ];

  const heroImages = [
    store?.hero_image_url ||
      store?.branding?.hero_image_url ||
      "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=85",
  ];

  const heroStats = [
    { value: "15+ Yıl", label: "Sektörel Tecrübe", sublabel: "Köklü ve güvenilir geçmiş" },
    { value: "%100", label: "Müşteri Memnuniyeti", sublabel: "Şeffaf ve garantili süreç" },
    { value: "7/24", label: "Canlı Destek & İletişim", sublabel: "Her an ulaşılabilir uzman ekip" },
    { value: "10.000+", label: "Mutlu Müşteri", sublabel: "Türkiye genelinde referans" },
  ];

  const aboutContent =
    getLocalizedStoreText(store, "about_text", lang) ||
    (isEn
      ? `Since day one at ${storeName}, our top priority has been delivering transparent, reliable, and high-standard service to every client.\n\nIn our modern facilities, our experienced team manages every stage with care and strict quality standards to exceed your expectations.`
      : `${storeName} olarak kurulduğumuz ilk günden bu yana temel önceliğimiz; müşterilerimize güvene dayalı, şeffaf, sağlıklı ve kusursuz bir hizmet sunmaktır.\n\nModern tesislerimizde uzman kadromuz ile tüm süreçleri titizlikle yürütüyor, hijyen ve kalite standartlarından ödün vermeden beklentilerinizin ötesinde bir deneyim sağlıyoruz. Bizi tercih eden binlerce ailemizin memnuniyeti ve referansı en büyük motivasyon kaynağımızdır.`);

  const aboutHighlights = [
    {
      title: "Resmî & Denetimli Tesis",
      description: "Tüm süreçlerimiz veteriner hekim ve ilgili kurum standartlarına uygun yürütülür.",
    },
    {
      title: "Şeffaf ve Güvenilir Süreç",
      description: "Başlangıçtan teslimata kadar her aşamada bilgilendirme ve tam şeffaflık.",
    },
    {
      title: "Uzman & Güler Yüzlü Kadro",
      description: "Alanında deneyimli profesyonellerle hızlı, temiz ve eksiksiz hizmet.",
    },
    {
      title: "Kolay Ulaşım & Harita Konumu",
      description: "Merkezi lokasyonumuz ve geniş otopark alanımızla rahat ziyaret imkanı.",
    },
  ];

  const announcementText = `${storeName} — Profesyonel Hizmet, %100 Güven ve Kurumsal Çözüm Merkezi • 7/24 İletişim Hattımız Aktiftir`;

  const primaryPhone = store?.phone || store?.branding?.phone || "+90 548 890 23 09";
  const whatsappPhone = store?.whatsapp_number || store?.branding?.whatsapp_number || primaryPhone;
  const emailAddr = store?.email || store?.branding?.email || "info@kurumsal.com";
  const addressText = store?.address || store?.branding?.address || "Merkez Mah. Atatürk Cad. No: 12";
  const workingHours =
    store?.working_hours_text ||
    store?.branding?.working_hours_text ||
    "Pazartesi - Pazar: 07:30 - 22:00 (Haftanın 7 Günü Açık)";
  const latitudeVal = store?.latitude || store?.branding?.latitude || "";
  const longitudeVal = store?.longitude || store?.branding?.longitude || "";

  return {
    theme_preset: "emerald_gold",
    theme_palette: "emerald_gold",
    default_color_mode: "light",
    header_tagline: store?.branding?.tagline || "Kurumsal Hizmet & Tanıtım",
    typography: {
      font_family: "inter",
      heading_weight: "bold",
      body_weight: "normal",
      hero_title_size: "lg",
      section_title_size: "md",
      highlight_underline: "wavy",
    },
    custom_colors: {
      enabled: false,
      primary_color: "#059669",
      accent_color: "#f59e0b",
      hero_text_color: "#ffffff",
      hero_highlight_color: "#fbbf24",
    },
    announcement: {
      enabled: true,
      text: announcementText,
    },
    announcement_enabled: true,
    announcement_text: announcementText,
    nav_labels: {
      home: "Ana Sayfa",
      services: "Hizmetlerimiz",
      about: "Hakkımızda",
      gallery: "Galeri",
      faq: "S.S.S.",
      blog: "Blog & Duyurular",
      contact: "İletişim",
      cta_button: "Hemen Bize Ulaşın",
    },
    hero: {
      badge: "KURUMSAL GÜVEN & PROFESYONEL HİZMET",
      badge_text: "KURUMSAL GÜVEN & PROFESYONEL HİZMET",
      overlay_opacity: 15,
      title: `${storeName} İle Kaliteli ve Güvenilir Hizmet Deneyimi`,
      highlight_word: "Güvenilir Hizmet",
      subtitle:
        store?.hero_subtitle ||
        store?.branding?.hero_subtitle ||
        "Alanında uzman ekibimiz, modern tesislerimiz ve şeffaf hizmet anlayışımızla ihtiyaçlarınıza en hızlı, hijyenik ve güvenilir çözümleri sunuyoruz.",
      primary_cta_text: "Hizmetlerimizi İnceleyin",
      secondary_cta_text: "WhatsApp İletişim Hattı",
      hero_images: heroImages,
      background_images: heroImages,
      stats: heroStats,
    },
    services_section: {
      enabled: true,
      badge: "NELER YAPIYORUZ?",
      title: "Hizmetlerimiz",
      subtitle:
        "Size özel sunduğumuz tüm profesyonel hizmetlerimizde en yüksek kalite, hijyen ve güven standartlarını uyguluyoruz.",
      items: defaultServices,
    },
    services: defaultServices,
    about: {
      badge: "KURUMSAL KİMLİĞİMİZ",
      title: "Hakkımızda",
      subtitle: "Yılların verdiği tecrübe, dürüstlük ilkesi ve modern tesis altyapımızla yanınızdayız.",
      content: aboutContent,
      mission:
        "Etik değerlere, hijyen kurallarına ve müşteri memnuniyetine tam bağlılıkla; her zaman ulaşılabilir, şeffaf ve birinci sınıf hizmet sunmak.",
      vision:
        "Sektörümüzde yenilikçi uygulamalarımız, modern tesis yapımız ve sarsılmaz güven anlayışımızla bölgenin en çok tercih edilen öncü kurumu olmak.",
      image_url:
        "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=85",
      secondary_image_url:
        "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=800&q=80",
      experience_years: "15+",
      experience_text: "Yıllık Güven & Tecrübe",
      highlights: aboutHighlights,
    },
    about_section: {
      enabled: true,
      badge: "KURUMSAL KİMLİĞİMİZ",
      title: "Hakkımızda",
      subtitle: "Yılların verdiği tecrübe, dürüstlük ilkesi ve modern tesis altyapımızla yanınızdayız.",
      content: aboutContent,
      mission_title: "Misyonumuz",
      mission_text:
        "Etik değerlere, hijyen kurallarına ve müşteri memnuniyetine tam bağlılıkla; her zaman ulaşılabilir, şeffaf ve birinci sınıf hizmet sunmak.",
      vision_title: "Vizyonumuz",
      vision_text:
        "Sektörümüzde yenilikçi uygulamalarımız, modern tesis yapımız ve sarsılmaz güven anlayışımızla bölgenin en çok tercih edilen öncü kurumu olmak.",
      image_url:
        "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=85",
      secondary_image_url:
        "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=800&q=80",
      experience_badge_value: "15+",
      experience_badge_label: "Yıllık Güven & Tecrübe",
      highlights: aboutHighlights,
    },
    custom_pages: [],
    gallery_section: {
      enabled: true,
      badge: "TESİSİMİZ & ÇALIŞMALARIMIZ",
      title: "Fotoğraf Galerisi",
      subtitle: "Tesisimizden, hizmet süreçlerimizden ve çalışmalarımızdan güncel kareler.",
      images: defaultGallery,
    },
    gallery: defaultGallery,
    contact: {
      badge: "BİZE ULAŞIN",
      title: "İletişim & Harita Konumumuz",
      subtitle:
        "Sorularınız, randevu talepleriniz veya tesisimizi ziyaret etmek için aşağıdaki iletişim kanallarımızdan bize 7/24 ulaşabilirsiniz.",
      phone_primary: primaryPhone,
      phone_secondary: "",
      whatsapp: whatsappPhone,
      email: emailAddr,
      address: addressText,
      working_hours: workingHours,
      instagram_url: store?.instagram_url || store?.branding?.instagram_url || "",
      facebook_url: store?.facebook_url || store?.branding?.facebook_url || "",
      youtube_url: store?.youtube_url || store?.branding?.youtube_url || "",
      latitude: latitudeVal,
      longitude: longitudeVal,
      map_embed_url: "",
    },
    contact_section: {
      badge: "BİZE ULAŞIN",
      title: "İletişim & Harita Konumumuz",
      subtitle:
        "Sorularınız, randevu talepleriniz veya tesisimizi ziyaret etmek için aşağıdaki iletişim kanallarımızdan bize 7/24 ulaşabilirsiniz.",
      working_hours: workingHours,
      map_embed_url: "",
      latitude: latitudeVal,
      longitude: longitudeVal,
      show_contact_form: true,
    },
    seo_marketing: {
      meta_title: `${storeName} | Profesyonel Kurumsal Hizmet ve Çözüm Merkezi`,
      meta_description: `${storeName} kurumsal web sitesi; hizmetlerimiz, referanslarımız, kurumsal bilgilerimiz ve 7/24 iletişim kanallarımız.`,
      meta_keywords: "kurumsal web sitesi, profesyonel hizmet, güvenilir hizmet, iletişim, danışmanlık",
      google_analytics_id: store?.branding?.meta_settings?.ga_measurement_id || "",
      google_tag_manager_id: store?.branding?.meta_settings?.gtm_id || "",
      google_search_console_code: store?.branding?.meta_settings?.gsc_id || "",
      meta_pixel_id: store?.branding?.meta_settings?.pixel_id || "",
    },
    floating_actions: {
      show_whatsapp: true,
      show_call_button: true,
      whatsapp_welcome_text: `Merhaba ${storeName}, web siteniz üzerinden ulaşıyorum. Hizmetleriniz hakkında bilgi almak istiyorum.`,
    },
  };
};

export const mergeCorporateWebsiteConfig = (
  store: StoreInfo | any,
  lang: string = "tr"
): CorporateWebsiteConfig => {
  const defaults = getDefaultCorporateConfig(store, lang);
  const rawCorp = store?.corporate_config || store?.branding?.corporate_config || {};
  const parsedCorp =
    typeof rawCorp === "string"
      ? (() => {
          try {
            return JSON.parse(rawCorp);
          } catch {
            return {};
          }
        })()
      : rawCorp;

  const heroImagesList =
    Array.isArray(parsedCorp?.hero?.hero_images) && parsedCorp.hero.hero_images.filter(Boolean).length > 0
      ? parsedCorp.hero.hero_images.filter(Boolean)
      : Array.isArray(parsedCorp?.hero?.background_images) &&
        parsedCorp.hero.background_images.filter(Boolean).length > 0
      ? parsedCorp.hero.background_images.filter(Boolean)
      : defaults.hero?.hero_images || [];

  const heroStatsList =
    Array.isArray(parsedCorp?.hero?.stats) && parsedCorp.hero.stats.length > 0
      ? parsedCorp.hero.stats
      : defaults.hero?.stats || [];

  const servicesList =
    Array.isArray(parsedCorp?.services) && parsedCorp.services.length > 0
      ? parsedCorp.services
      : Array.isArray(parsedCorp?.services_section?.items) && parsedCorp.services_section.items.length > 0
      ? parsedCorp.services_section.items
      : defaults.services_section?.items || [];

  const galleryImagesList =
    Array.isArray(parsedCorp?.gallery) && parsedCorp.gallery.length > 0
      ? parsedCorp.gallery
      : Array.isArray(parsedCorp?.gallery_section?.images) && parsedCorp.gallery_section.images.length > 0
      ? parsedCorp.gallery_section.images
      : defaults.gallery_section?.images || [];

  const aboutHighlightsList =
    Array.isArray(parsedCorp?.about?.highlights) && parsedCorp.about.highlights.length > 0
      ? parsedCorp.about.highlights
      : Array.isArray(parsedCorp?.about_section?.highlights) && parsedCorp.about_section.highlights.length > 0
      ? parsedCorp.about_section.highlights
      : defaults.about_section?.highlights || [];

  const resolvedHeroBadge =
    parsedCorp?.hero?.badge !== undefined
      ? parsedCorp.hero.badge
      : parsedCorp?.hero?.badge_text !== undefined
      ? parsedCorp.hero.badge_text
      : defaults.hero?.badge;

  return {
    ...defaults,
    ...parsedCorp,
    header_tagline:
      parsedCorp?.header_tagline !== undefined
        ? parsedCorp.header_tagline
        : store?.branding?.tagline !== undefined
        ? store.branding.tagline
        : defaults.header_tagline,
    typography: {
      ...defaults.typography,
      ...(parsedCorp?.typography || {}),
    },
    custom_colors: {
      ...defaults.custom_colors,
      ...(parsedCorp?.custom_colors || {}),
    },
    nav_labels: { ...defaults.nav_labels, ...(parsedCorp?.nav_labels || {}) },
    hero: {
      ...defaults.hero,
      ...(parsedCorp?.hero || {}),
      badge: resolvedHeroBadge,
      badge_text: resolvedHeroBadge,
      overlay_opacity:
        parsedCorp?.hero?.overlay_opacity !== undefined
          ? Number(parsedCorp.hero.overlay_opacity)
          : defaults.hero?.overlay_opacity ?? 15,
      title: parsedCorp?.hero?.title !== undefined ? parsedCorp.hero.title : defaults.hero?.title,
      highlight_word:
        parsedCorp?.hero?.highlight_word !== undefined
          ? parsedCorp.hero.highlight_word
          : defaults.hero?.highlight_word,
      subtitle: parsedCorp?.hero?.subtitle !== undefined ? parsedCorp.hero.subtitle : defaults.hero?.subtitle,
      primary_cta_text: parsedCorp?.hero?.primary_cta_text || defaults.hero?.primary_cta_text,
      secondary_cta_text: parsedCorp?.hero?.secondary_cta_text || defaults.hero?.secondary_cta_text,
      hero_images: heroImagesList,
      background_images: heroImagesList,
      stats: heroStatsList,
    },
    services_section: {
      ...defaults.services_section,
      ...(parsedCorp?.services_section || {}),
      badge: parsedCorp?.services_section?.badge || defaults.services_section?.badge,
      title: parsedCorp?.services_section?.title || defaults.services_section?.title,
      subtitle: parsedCorp?.services_section?.subtitle || defaults.services_section?.subtitle,
      items: servicesList,
    },
    about_section: {
      ...defaults.about_section,
      ...(parsedCorp?.about_section || {}),
      badge: parsedCorp?.about?.badge || parsedCorp?.about_section?.badge || defaults.about_section?.badge,
      title: parsedCorp?.about?.title || parsedCorp?.about_section?.title || defaults.about_section?.title,
      subtitle:
        parsedCorp?.about?.subtitle || parsedCorp?.about_section?.subtitle || defaults.about_section?.subtitle,
      content:
        (lang !== "tr" ? parsedCorp?.about?.content_en || parsedCorp?.about_section?.content_en : undefined) ||
        getLocalizedStoreText(store, "about_text", lang) ||
        parsedCorp?.about?.content ||
        parsedCorp?.about_section?.content ||
        defaults.about_section?.content,
      mission_text:
        parsedCorp?.about?.mission ||
        parsedCorp?.about_section?.mission_text ||
        defaults.about_section?.mission_text,
      vision_text:
        parsedCorp?.about?.vision ||
        parsedCorp?.about_section?.vision_text ||
        defaults.about_section?.vision_text,
      image_url:
        parsedCorp?.about?.image_url ||
        parsedCorp?.about_section?.image_url ||
        defaults.about_section?.image_url,
      secondary_image_url:
        parsedCorp?.about?.secondary_image_url ||
        parsedCorp?.about_section?.secondary_image_url ||
        defaults.about_section?.secondary_image_url,
      experience_badge_value:
        parsedCorp?.about?.experience_years ||
        parsedCorp?.about_section?.experience_badge_value ||
        defaults.about_section?.experience_badge_value,
      experience_badge_label:
        parsedCorp?.about?.experience_text ||
        parsedCorp?.about_section?.experience_badge_label ||
        defaults.about_section?.experience_badge_label,
      highlights: aboutHighlightsList,
    },
    custom_pages: Array.isArray(parsedCorp?.custom_pages)
      ? parsedCorp.custom_pages
      : defaults.custom_pages || [],
    gallery_section: {
      ...defaults.gallery_section,
      ...(parsedCorp?.gallery_section || {}),
      enabled: parsedCorp?.gallery_section?.enabled !== undefined ? parsedCorp.gallery_section.enabled : true,
      title: parsedCorp?.gallery_section?.title || defaults.gallery_section?.title,
      subtitle: parsedCorp?.gallery_section?.subtitle || defaults.gallery_section?.subtitle,
      images: galleryImagesList,
    },
    contact_section: {
      ...defaults.contact_section,
      ...(parsedCorp?.contact_section || {}),
      working_hours:
        parsedCorp?.contact?.working_hours ||
        parsedCorp?.contact_section?.working_hours ||
        store?.working_hours_text ||
        store?.branding?.working_hours_text ||
        defaults.contact_section?.working_hours,
      map_embed_url:
        parsedCorp?.contact?.map_embed_url ||
        parsedCorp?.contact_section?.map_embed_url ||
        defaults.contact_section?.map_embed_url,
      latitude:
        parsedCorp?.contact?.latitude ||
        parsedCorp?.contact_section?.latitude ||
        store?.latitude ||
        store?.branding?.latitude ||
        defaults.contact_section?.latitude,
      longitude:
        parsedCorp?.contact?.longitude ||
        parsedCorp?.contact_section?.longitude ||
        store?.longitude ||
        store?.branding?.longitude ||
        defaults.contact_section?.longitude,
    },
    floating_actions: {
      ...defaults.floating_actions,
      ...(parsedCorp?.floating_actions || {}),
    },
    theme_preset:
      parsedCorp?.theme_palette || parsedCorp?.theme_preset || defaults.theme_preset || "emerald_gold",
    theme_palette:
      parsedCorp?.theme_palette || parsedCorp?.theme_preset || defaults.theme_palette || "emerald_gold",
    announcement_enabled:
      parsedCorp?.announcement?.enabled !== undefined
        ? parsedCorp.announcement.enabled
        : parsedCorp?.announcement_enabled !== undefined
        ? parsedCorp.announcement_enabled
        : defaults.announcement_enabled,
    announcement_text:
      parsedCorp?.announcement?.text || parsedCorp?.announcement_text || defaults.announcement_text,
    seo_marketing: {
      ...defaults.seo_marketing,
      ...(parsedCorp?.seo_marketing || {}),
    },
  };
};

export const resolveCorporateTypography = (typography?: CorporateWebsiteConfig["typography"]) => {
  const f = typography?.font_family || "inter";
  const fontFamilyStyle =
    f === "poppins"
      ? "'Poppins', sans-serif"
      : f === "montserrat"
      ? "'Montserrat', sans-serif"
      : f === "playfair"
      ? "'Playfair Display', serif"
      : f === "jakarta"
      ? "'Plus Jakarta Sans', sans-serif"
      : "'Inter', system-ui, sans-serif";

  const hw = typography?.heading_weight || "bold";
  const headingWeightClass =
    hw === "normal"
      ? "font-normal"
      : hw === "medium"
      ? "font-medium"
      : hw === "semibold"
      ? "font-semibold"
      : hw === "black"
      ? "font-black"
      : "font-bold";

  const bw = typography?.body_weight || "normal";
  const bodyWeightClass =
    bw === "light" ? "font-light" : bw === "medium" ? "font-medium" : "font-normal";

  const hs = typography?.hero_title_size || "lg";
  const heroTitleSizeClass =
    hs === "sm"
      ? "text-lg sm:text-3xl lg:text-4xl"
      : hs === "md"
      ? "text-xl sm:text-4xl lg:text-5xl"
      : hs === "xl"
      ? "text-2xl sm:text-5xl lg:text-7xl"
      : "text-xl sm:text-4xl md:text-5xl lg:text-6xl";

  return {
    fontFamilyStyle,
    headingWeightClass,
    bodyWeightClass,
    heroTitleSizeClass,
  };
};
