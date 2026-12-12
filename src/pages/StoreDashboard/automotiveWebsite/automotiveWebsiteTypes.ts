import {
  Layout,
  Map,
  Search,
  Users,
  BarChart3,
  Image as ImageIcon,
  Newspaper,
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

export const getDefaultQuickLinks = (lang: string): FooterLinkItem[] => [
  { label: lang === "tr" ? "Araç Galerimiz" : "Our Car Gallery", url: "#portfolio", type: "url" },
  { label: lang === "tr" ? "Ekspertiz Hizmetleri" : "Expertise Services", url: "#", type: "url" },
  {
    label: lang === "tr" ? "Biz Kimiz?" : "Who We Are",
    url: "",
    type: "content",
    content:
      lang === "tr"
        ? "Biz Seçkin Otomotiv ekibi olarak araç yatırımlarınıza değer katıyoruz. Profesyonel kadromuzla yanınızdayız."
        : "As the Seçkin Otomotiv team, we add value to your vehicle investments with our professional staff.",
  },
  { label: lang === "tr" ? "Takas Başvurusu" : "Trade-in Application", url: "#contact", type: "url" },
];

export const getDefaultCorporateLinks = (lang: string): FooterLinkItem[] => [
  {
    label: lang === "tr" ? "Gizlilik Politikası" : "Privacy Policy",
    url: "",
    type: "content",
    content: lang === "tr" ? "KVKK ve Gizlilik Politikası şartnameleri..." : "Privacy policy terms...",
  },
  {
    label: lang === "tr" ? "Kullanım Koşulları" : "Terms of Use",
    url: "",
    type: "content",
    content: lang === "tr" ? "Sitemizi kullanım koşulları..." : "Site terms of use...",
  },
];

export const getDefaultSections = (lang: string): SectionConfig[] => [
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
    label: lang === "tr" ? "Bölgesel Haberler & Gelişmeler" : "Regional News & Updates",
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

export const getDefaultTeam = (): TeamMember[] => [
  {
    id: "1",
    name: "Ahmet Yılmaz",
    role: "CEO / Broker",
    image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400",
  },
  {
    id: "2",
    name: "Ayşe Kaya",
    role: "Satış Danışmanı",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400",
  },
];

export const getDefaultWebContent = (lang: string): WebContent => ({
  hero: {
    title:
      lang === "tr"
        ? "Güvenilir Otomotiv & Araç Portföyü"
        : "Exclusive Vehicle & Automotive Portfolio",
    subtitle:
      lang === "tr"
        ? "Prestijli otomobiller ve güvenilir motorlu taşıt çözümleri."
        : "Professional automotive solutions and prestigious vehicle collections.",
    bgImage:
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=2000&q=80",
  },
  stats: [
    { value: "500+", label: lang === "tr" ? "Mutlu Sürücü" : "Happy Drivers" },
    { value: "1.2B₺", label: lang === "tr" ? "İşlem Hacmi" : "Transaction Volume" },
    { value: "15+", label: lang === "tr" ? "Yıllık Güven" : "Years of Trust" },
    { value: "50+", label: lang === "tr" ? "Aktif Araç" : "Active Vehicles" },
  ],
  trustSlogan: lang === "tr" ? "Hız ve Karakter" : "Speed and Character",
});
