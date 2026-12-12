import {
  BarChart3,
  Image as ImageIcon,
  Layout,
  Map,
  Newspaper,
  Search,
  Users,
} from "lucide-react";

export interface SectionConfig {
  id: string;
  label: string;
  icon: any;
  enabled: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image: string;
  image_url?: string;
}

export interface WebContent {
  hero: { title: string; subtitle: string; bgImage: string };
  stats: { value: string; label: string }[];
  trustSlogan: string;
}

export interface FooterLinkItem {
  label: string;
  url: string;
  content?: string;
  type?: "url" | "content";
}

export interface EditingLinkInfo {
  list: "quick" | "corporate";
  index: number;
}

export interface ColorPreset {
  id: string;
  name: string;
  desc: string;
  bg: string;
  primary: string;
  accent: string;
  footer: string;
  textColor: string;
  secondaryAccent: string;
}

export function isAutomotiveBranding(branding: any): boolean {
  return Boolean(
    branding?.store_type === "motor_vehicle" ||
      branding?.store_type === "automotive" ||
      branding?.store_type === "auto" ||
      branding?.store_type === "autolp" ||
      branding?.store_type === "oto" ||
      branding?.store_type === "galeri" ||
      branding?.sector === "automotive" ||
      branding?.sector === "auto" ||
      branding?.sector === "motor_vehicle" ||
      branding?.page_layout_settings?.sector === "automotive" ||
      branding?.page_layout_settings?.sector === "auto" ||
      branding?.slug?.startsWith("autolp"),
  );
}

export function getColorPresets(lang: string): ColorPreset[] {
  return [
    {
      id: "saray-platin",
      name: lang === "tr" ? "Saray Platin" : "Palace Platinum",
      desc: lang === "tr" ? "Ultra Lüks ve Elite Konutlar" : "Ultra Luxury & Elite",
      bg: "#F8FAFC",
      primary: "#0F172A",
      accent: "#D4AF37",
      footer: "#0F172A",
      textColor: "#0F172A",
      secondaryAccent: "#334155",
    },
    {
      id: "derin-toprak",
      name: lang === "tr" ? "Derin Toprak & Arazi" : "Deep Earth & Land",
      desc: lang === "tr" ? "Yatırımlık Arsa ve Doğal Yaşam" : "Investment & Nature",
      bg: "#FAF9F6",
      primary: "#1E3A1E",
      accent: "#E5D3B3",
      footer: "#162E16",
      textColor: "#1E291B",
      secondaryAccent: "#3D5A3D",
    },
    {
      id: "modern-safir",
      name: lang === "tr" ? "Modern Monokrom & Safir" : "Monochrome & Sapphire",
      desc: lang === "tr" ? "Yatırım ve Finans Odaklı" : "Investment & Finance",
      bg: "#F4F4F5",
      primary: "#27272A",
      accent: "#0284C7",
      footer: "#18181B",
      textColor: "#27272A",
      secondaryAccent: "#52525B",
    },
    {
      id: "royal-burgundy",
      name: lang === "tr" ? "Royal Burgundy & Altın" : "Royal Burgundy & Gold",
      desc: lang === "tr" ? "Prestijli Villalar ve Malikâneler" : "Prestige Mansions",
      bg: "#FFFDF9",
      primary: "#4A0E17",
      accent: "#C5A059",
      footer: "#2C080E",
      textColor: "#3A0B12",
      secondaryAccent: "#7A1C2B",
    },
    {
      id: "akdeniz-turkuaz",
      name: lang === "tr" ? "Akdeniz Turkuaz & Kum" : "Mediterranean Turquoise",
      desc: lang === "tr" ? "Sahil Konutları ve Yazlıklar" : "Coastal & Holiday Homes",
      bg: "#F0FDFA",
      primary: "#134E4A",
      accent: "#0D9488",
      footer: "#042F2E",
      textColor: "#115E59",
      secondaryAccent: "#2DD4BF",
    },
    {
      id: "zumrut-bronz",
      name: lang === "tr" ? "Zümrüt & Bronz" : "Emerald & Bronze",
      desc: lang === "tr" ? "Doğa İçinde Lüks Yaşam" : "Luxury Nature Living",
      bg: "#F0FDF4",
      primary: "#064E3B",
      accent: "#D97706",
      footer: "#022C22",
      textColor: "#064E3B",
      secondaryAccent: "#059669",
    },
    {
      id: "karbon-neon",
      name: lang === "tr" ? "Karbon & Neon Mavi" : "Carbon & Neon Blue",
      desc: lang === "tr" ? "High-Tech & Modern Mimari" : "High-Tech Architecture",
      bg: "#090D16",
      primary: "#1E293B",
      accent: "#3B82F6",
      footer: "#020617",
      textColor: "#F8FAFC",
      secondaryAccent: "#334155",
    },
    {
      id: "default",
      name: lang === "tr" ? "Orijinal LookPrice" : "Original LookPrice",
      desc: lang === "tr" ? "Klasik Güven Veren Lacivert" : "Classic Trustful Navy",
      bg: "#ffffff",
      primary: "#0F172A",
      accent: "#4f46e5",
      footer: "#1e293b",
      textColor: "#0f172a",
      secondaryAccent: "#6366f1",
    },
  ];
}

export function getDefaultSections(lang: string): SectionConfig[] {
  return [
    {
      id: "hero",
      label: lang === "tr" ? "Karşılama Ekranı" : "Hero Section",
      icon: ImageIcon,
      enabled: true,
    },
    {
      id: "search",
      label: lang === "tr" ? "Akıllı Filtreler" : "Smart Filters",
      icon: Search,
      enabled: true,
    },
    {
      id: "stats",
      label: lang === "tr" ? "Başarı Rakamları" : "Trust Stats",
      icon: BarChart3,
      enabled: true,
    },
    {
      id: "portfolio",
      label: lang === "tr" ? "Portföy Izgarası" : "Portfolio Grid",
      icon: Layout,
      enabled: true,
    },
    {
      id: "news",
      label:
        lang === "tr"
          ? "Bölgesel Haberler & Gelişmeler"
          : "Regional News & Updates",
      icon: Newspaper,
      enabled: true,
    },
    {
      id: "blog",
      label: lang === "tr" ? "Blog Yazıları" : "Blog Posts",
      icon: Newspaper,
      enabled: true,
    },
    {
      id: "team",
      label: lang === "tr" ? "Yönetim & Kadro" : "Team & Staff",
      icon: Users,
      enabled: true,
    },
    {
      id: "map",
      label: lang === "tr" ? "Harita Görünümü" : "Map View",
      icon: Map,
      enabled: true,
    },
  ];
}

export function getDefaultTeam(): TeamMember[] {
  return [
    {
      id: "1",
      name: "Ahmet Yılmaz",
      role: "CEO / Broker",
      image:
        "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400",
    },
    {
      id: "2",
      name: "Ayşe Kaya",
      role: "Satış Danışmanı",
      image:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400",
    },
  ];
}

export function getDefaultContent(lang: string): WebContent {
  return {
    hero: {
      title:
        lang === "tr"
          ? "Kurumsal Gayrimenkul & Yatırım Portföyü"
          : "Exclusive Real Estate & Investment Portfolio",
      subtitle:
        lang === "tr"
          ? "Yatırım hayallerinizi gerçeğe dönüştüren profesyonel gayrimenkul çözümleri."
          : "Professional real estate solutions turning your investment dreams into reality.",
      bgImage:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2000",
    },
    stats: [
      {
        value: "500+",
        label: lang === "tr" ? "Mutlu Müşteri" : "Happy Clients",
      },
      {
        value: "1.2B₺",
        label: lang === "tr" ? "Yönetilen Varlık" : "Assets Managed",
      },
      {
        value: "12",
        label: lang === "tr" ? "Yıl Tecrübe" : "Years Experience",
      },
      { value: "24", label: lang === "tr" ? "Aktif İlan" : "Active Listings" },
    ],
    trustSlogan: lang === "tr" ? "10 Yıldır Güvenle" : "Trusted for 10 Years",
  };
}

export function getDefaultQuickLinks(lang: string, storeName?: string): FooterLinkItem[] {
  return [
    { label: "Mülklerimiz", url: "#portfolio", type: "url" },
    { label: "Bölgelerimiz", url: "#", type: "url" },
    {
      label: "Biz Kimiz?",
      url: "",
      type: "content",
      content:
        lang === "tr"
          ? `Biz ${storeName || "Seçkin Mağaza"} ekibi olarak yatırımlarınıza değer katıyoruz.`
          : `As the ${storeName || "Premium Store"} team, we add value to your investments.`,
    },
    { label: "İletişim", url: "#contact", type: "url" },
  ];
}

export function getDefaultCorporateLinks(): FooterLinkItem[] {
  return [
    {
      label: "Gizlilik Politikası",
      url: "",
      type: "content",
      content: "KVKK ve Gizlilik Politikası şartnameleri...",
    },
    {
      label: "Kullanım Koşulları",
      url: "",
      type: "content",
      content: "Sitemizi kullanım koşulları...",
    },
    {
      label: "KVKK Aydınlatma",
      url: "",
      type: "content",
      content: "KVKK aydınlatma metni...",
    },
  ];
}

export function buildPortfolioSavePayload(params: {
  originalBranding: any;
  banners: any[];
  content: WebContent;
  lang: string;
  sections: SectionConfig[];
  gridLayout: string;
  featuredCount: number;
  team: TeamMember[];
  quickLinks: FooterLinkItem[];
  corporateLinks: FooterLinkItem[];
  logoUrl: string;
  faviconUrl: string;
  colorPreset: string;
  primaryColor: string;
  accentColor: string;
  bgColor: string;
  footerColor: string;
  textColor: string;
  secondaryAccentColor: string;
  storeSlug: string;
  useCustomDomain: boolean;
  customDomain: string;
}) {
  const {
    originalBranding,
    banners,
    content,
    lang,
    sections,
    gridLayout,
    featuredCount,
    team,
    quickLinks,
    corporateLinks,
    logoUrl,
    faviconUrl,
    colorPreset,
    primaryColor,
    accentColor,
    bgColor,
    footerColor,
    textColor,
    secondaryAccentColor,
    storeSlug,
    useCustomDomain,
    customDomain,
  } = params;

  const normalizedBanners = (banners || []).map((b: any, idx: number) => {
    if (typeof b === "string") {
      return {
        id: `slide_${idx}`,
        image_url: b,
        title: content.hero.title,
        subtitle: content.hero.subtitle,
        text_position: "center",
        show_store_name: true,
        button_text: lang === "tr" ? "İncele" : "Explore",
        button_link: "#portfolio",
      };
    }
    return {
      ...b,
      image_url: b.image_url || b.url || "",
    };
  });

  const updatedLayout = {
    sections: sections.map((s) => ({ id: s.id, enabled: s.enabled })),
    grid: gridLayout,
    count: featuredCount,
    banners: normalizedBanners,
    team: team,
    quickLinks,
    corporateLinks,
  };

  const firstBannerUrl =
    normalizedBanners.length > 0
      ? normalizedBanners[0].image_url
      : originalBranding.hero_image_url;

  return {
    ...originalBranding,
    logo_url: logoUrl,
    favicon_url: faviconUrl,
    page_layout: updatedLayout,
    page_layout_settings: {
      ...originalBranding.page_layout_settings,
      web_content: content,
      team: team,
      color_preset: colorPreset,
      primary_color: primaryColor,
      accent_color: accentColor,
      bg_color: bgColor,
      footer_color: footerColor,
      text_color: textColor,
      secondary_accent_color: secondaryAccentColor,
    },
    team: team,
    slogan: content.trustSlogan,
    slug: storeSlug,
    custom_domain: useCustomDomain ? customDomain : null,
    hero_image_url: firstBannerUrl,
    banners: normalizedBanners,
  };
}
