import { isRenderableImageUrl, resolveDisplayImageUrl } from "../developerProjectUtils";
import resortHeroSunlitAsset from "../../../assets/images/cyprus_sunlit_resort_hero_1794578840052.jpg";
import marinaLifestyleAsset from "../../../assets/images/cyprus_marina_lifestyle_1794578840217.jpg";
import penthouseInteriorSunlitAsset from "../../../assets/images/cyprus_penthouse_interior_1794578840887.jpg";
import masterplanAerialSunlitAsset from "../../../assets/images/cyprus_villa_masterplan_1794578840537.jpg";
import isometricFloorplanAsset from "../../../assets/images/lora_isometric_3d_floorplan_1794568366571.jpg";
import atollHeroRenderAsset from "../../../assets/images/atoll_hero_render_1797079534848.jpg";
import atollHeroSketchAsset from "../../../assets/images/atoll_hero_sketch_1797079536160.jpg";

export {
  resortHeroSunlitAsset,
  marinaLifestyleAsset,
  penthouseInteriorSunlitAsset,
  masterplanAerialSunlitAsset,
  isometricFloorplanAsset,
  atollHeroRenderAsset,
  atollHeroSketchAsset
};

export type DeveloperThemeId =
  | "atoll_signature"
  | "mediterranean_resort"
  | "swiss_blueprint"
  | "monolith_obsidian"
  | "cinematic_pavilion";

export interface DeveloperCustomColors {
  canvas_bg: string;
  surface_bg: string;
  card_bg: string;
  accent_color: string;
  heading_color: string;
  body_color: string;
  muted_color: string;
  button_bg: string;
  button_text: string;
  hero_overlay_bg: string;
  hero_text_color: string;
  hero_accent_color: string;
}

export interface DeveloperCustomCopy {
  header_badge: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  kpi_1_value: string;
  kpi_1_label: string;
  kpi_2_value: string;
  kpi_2_label: string;
  kpi_3_value: string;
  kpi_3_label: string;
  kpi_4_value: string;
  kpi_4_label: string;
  portfolio_eyebrow: string;
  portfolio_heading: string;
  lifestyle_heading: string;
  contact_title: string;
  contact_subtitle: string;
  office_title?: string;
  office_address?: string;
  footer_tagline: string;
}

export interface DeveloperSectionVisibility {
  show_kpi_bar: boolean;
  show_unit_matrix: boolean;
  show_payment_calculator: boolean;
  show_lifestyle_section: boolean;
  show_lead_form: boolean;
  show_b2b_agency_link: boolean;
}

export interface DeveloperThemeMeta {
  id: DeveloperThemeId;
  index: string;
  name: string;
  subtitle: string;
  inspiration: string;
  isDark: boolean;
  canvasBg: string;
  surfaceBg: string;
  cardBg: string;
  borderClass: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  headingFontClass: string;
  defaultColors: DeveloperCustomColors;
}

export const DEVELOPER_ARCHITECTURAL_THEMES: Record<DeveloperThemeId, DeveloperThemeMeta> = {
  atoll_signature: {
    id: "atoll_signature",
    index: "00",
    name: "Atoll İmza Paleti (Traverten & Gece Lacivert)",
    subtitle: "Sıcak Akdeniz Taşı, Derin Deniz Laciverti & Şampanya Pirinç",
    inspiration: "Atoll Development Kurumsal Mimari Kimliği",
    isDark: false,
    canvasBg: "bg-[#F7F5F0]",
    surfaceBg: "bg-[#ECE7DE]",
    cardBg: "bg-white",
    borderClass: "border-stone-200",
    textPrimary: "text-[#111827]",
    textSecondary: "text-[#374151]",
    textMuted: "text-[#6B7280]",
    accentBg: "bg-[#101926] text-white hover:bg-[#1a2638]",
    accentText: "text-[#B8924A]",
    accentBorder: "border-[#B8924A]/40",
    headingFontClass: "font-serif tracking-tight",
    defaultColors: {
      canvas_bg: "#F7F5F0",
      surface_bg: "#ECE7DE",
      card_bg: "#FFFFFF",
      accent_color: "#B8924A",
      heading_color: "#111827",
      body_color: "#374151",
      muted_color: "#6B7280",
      button_bg: "#101926",
      button_text: "#FFFFFF",
      hero_overlay_bg: "#0C141F",
      hero_text_color: "#FFFFFF",
      hero_accent_color: "#D8B46A"
    }
  },
  mediterranean_resort: {
    id: "mediterranean_resort",
    index: "01",
    name: "Akdeniz Sahil & Traverten (Parlak Vitrin)",
    subtitle: "Güneşli Doğal Taş, Deniz Mavisi & Şampanya Altın",
    inspiration: "Aydınlık Sahil Resort & Prestij Mimari Vitrini",
    isDark: false,
    canvasBg: "bg-[#FAF8F4]",
    surfaceBg: "bg-[#F2EFE8]",
    cardBg: "bg-white",
    borderClass: "border-stone-200",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-700",
    textMuted: "text-slate-500",
    accentBg: "bg-slate-900 text-white hover:bg-slate-800",
    accentText: "text-[#9A7228]",
    accentBorder: "border-[#B68D40]/40",
    headingFontClass: "font-serif tracking-tight",
    defaultColors: {
      canvas_bg: "#FAF8F4",
      surface_bg: "#F2EFE8",
      card_bg: "#FFFFFF",
      accent_color: "#9A7228",
      heading_color: "#0F172A",
      body_color: "#334155",
      muted_color: "#64748B",
      button_bg: "#0F172A",
      button_text: "#FFFFFF",
      hero_overlay_bg: "#0F172A",
      hero_text_color: "#FFFFFF",
      hero_accent_color: "#E3C17A"
    }
  },
  swiss_blueprint: {
    id: "swiss_blueprint",
    index: "02",
    name: "Kurumsal Mimari Izgara",
    subtitle: "Aydınlık Beyaz & Safir Mühendislik Vurgusu",
    inspiration: "Teknik Kesit, Net Çizgi & Aydınlık Galeri",
    isDark: false,
    canvasBg: "bg-white",
    surfaceBg: "bg-slate-50",
    cardBg: "bg-white",
    borderClass: "border-slate-200",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-700",
    textMuted: "text-slate-500",
    accentBg: "bg-sky-700 text-white hover:bg-sky-800",
    accentText: "text-sky-700",
    accentBorder: "border-sky-300",
    headingFontClass: "font-sans tracking-tight",
    defaultColors: {
      canvas_bg: "#FFFFFF",
      surface_bg: "#F8FAFC",
      card_bg: "#FFFFFF",
      accent_color: "#0369A1",
      heading_color: "#0F172A",
      body_color: "#334155",
      muted_color: "#64748B",
      button_bg: "#0369A1",
      button_text: "#FFFFFF",
      hero_overlay_bg: "#0B192C",
      hero_text_color: "#FFFFFF",
      hero_accent_color: "#38BDF8"
    }
  },
  monolith_obsidian: {
    id: "monolith_obsidian",
    index: "03",
    name: "Koyu Mermer & Altın Monolit",
    subtitle: "Gece Antrasit & Şampanya Altın",
    inspiration: "Gece Rezidans & Özel Yatırım Kulübü",
    isDark: true,
    canvasBg: "bg-[#090D16]",
    surfaceBg: "bg-[#0F1624]",
    cardBg: "bg-[#131C2E]",
    borderClass: "border-white/10",
    textPrimary: "text-white",
    textSecondary: "text-slate-200",
    textMuted: "text-slate-400",
    accentBg: "bg-[#C5A059] text-slate-950 hover:bg-[#d4b06a]",
    accentText: "text-[#C5A059]",
    accentBorder: "border-[#C5A059]/40",
    headingFontClass: "font-serif tracking-tight",
    defaultColors: {
      canvas_bg: "#090D16",
      surface_bg: "#0F1624",
      card_bg: "#131C2E",
      accent_color: "#C5A059",
      heading_color: "#FFFFFF",
      body_color: "#E2E8F0",
      muted_color: "#94A3B8",
      button_bg: "#C5A059",
      button_text: "#090D16",
      hero_overlay_bg: "#05080F",
      hero_text_color: "#FFFFFF",
      hero_accent_color: "#D9B871"
    }
  },
  cinematic_pavilion: {
    id: "cinematic_pavilion",
    index: "04",
    name: "Sinematik Sahil Panoraması",
    subtitle: "Derin Kontrast & Zümrüt Kıyı Vurgusu",
    inspiration: "Sahne Geçişleri & Mekansal Deneyim",
    isDark: true,
    canvasBg: "bg-slate-950",
    surfaceBg: "bg-slate-900",
    cardBg: "bg-slate-900/95",
    borderClass: "border-slate-800",
    textPrimary: "text-white",
    textSecondary: "text-slate-200",
    textMuted: "text-slate-400",
    accentBg: "bg-emerald-500 text-slate-950 hover:bg-emerald-400",
    accentText: "text-emerald-400",
    accentBorder: "border-emerald-500/40",
    headingFontClass: "font-sans tracking-tight",
    defaultColors: {
      canvas_bg: "#020617",
      surface_bg: "#0F172A",
      card_bg: "#111B30",
      accent_color: "#10B981",
      heading_color: "#FFFFFF",
      body_color: "#E2E8F0",
      muted_color: "#94A3B8",
      button_bg: "#10B981",
      button_text: "#020617",
      hero_overlay_bg: "#020617",
      hero_text_color: "#FFFFFF",
      hero_accent_color: "#34D399"
    }
  }
};

export const DEFAULT_DEVELOPER_COPY: DeveloperCustomCopy = {
  header_badge: "GİRNE · ALSANCAK · LAPTA · KARAOĞLANOĞLU",
  hero_eyebrow: "KKTC MİMARİ GELİŞTİRME & SAHİL REZİDANSLARI",
  hero_title: "",
  hero_subtitle:
    "Akdeniz kıyı hattında mimari kalitesi, canlı kapı numarası müsaitliği ve şeffaf şirket içi ödeme planlarıyla öne çıkan yaşam projeleri.",
  hero_cta_primary: "Projeleri & Müsaitliği İncele",
  hero_cta_secondary: "VIP Yatırım Görüşmesi",
  kpi_1_value: "",
  kpi_1_label: "Aktif Proje Portföyü",
  kpi_2_value: "",
  kpi_2_label: "Müsait Bağımsız Bölüm",
  kpi_3_value: "%0",
  kpi_3_label: "Şirket İçi Faizsiz Vade",
  kpi_4_value: "",
  kpi_4_label: "Başlangıç Fiyatı (GBP)",
  portfolio_eyebrow: "GÜNCEL PORTFÖY & CANLI STOK",
  portfolio_heading: "Mimari Eskizden Gerçeğe: Seçkin Projelerimiz",
  lifestyle_heading: "Akdeniz Yaşam & Yatırım Standardı",
  contact_title: "Özel Yatırım & Online Sunum Talebi",
  contact_subtitle:
    "Seçtiğiniz proje veya bağımsız bölüm için güncel kat planı, ödeme takvimi ve saha turu planlayalım.",
  office_title: "Merkez Satış Ofisi",
  office_address: "Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs",
  footer_tagline: "Resmi Proje Portföyü ve Canlı Müsaitlik Vitrini"
};

export const DEFAULT_SECTION_VISIBILITY: DeveloperSectionVisibility = {
  show_kpi_bar: true,
  show_unit_matrix: true,
  show_payment_calculator: true,
  show_lifestyle_section: true,
  show_lead_form: true,
  show_b2b_agency_link: true
};

export function resolveDeveloperColors(
  themeId: DeveloperThemeId,
  customColors?: Partial<DeveloperCustomColors>
): DeveloperCustomColors {
  const base =
    DEVELOPER_ARCHITECTURAL_THEMES[themeId]?.defaultColors ||
    DEVELOPER_ARCHITECTURAL_THEMES.atoll_signature.defaultColors;
  return {
    ...base,
    ...(customColors || {})
  };
}

export type DisplayCurrency = "GBP" | "EUR" | "USD" | "TRY";

export const CURRENCY_FX_APPROX: Record<
  DisplayCurrency,
  { symbol: string; rateFromGbp: number; label: string }
> = {
  GBP: { symbol: "£", rateFromGbp: 1, label: "GBP (£)" },
  EUR: { symbol: "€", rateFromGbp: 1.18, label: "EUR (€)" },
  USD: { symbol: "$", rateFromGbp: 1.28, label: "USD ($)" },
  TRY: { symbol: "₺", rateFromGbp: 44.5, label: "TRY (₺)" }
};

export const LEGACY_MALDIVES_LOGO_ID = "1BByvpSoIl22UNb4De-Dgna5RyN01_TbD";

export type UnitVisualTab = "exterior" | "interior" | "floorplan" | "lifestyle";

export interface MasterplanGalleryItem {
  title: string;
  url: string;
}

export interface UnitVisualSection {
  title: string;
  fallback: string;
  items: Array<{ title: string; url: string; isSynced: boolean }>;
  syncedCount: number;
}

export type SelectedUnitVisualsMap = Record<UnitVisualTab, UnitVisualSection>;

export interface FinancialBreakdown {
  downPayment: number;
  remaining: number;
  monthly: number;
  reservationDeposit: number;
  vatAmount: number;
  stampDuty: number;
  deedTransferFee: number;
  transformerFee: number;
  legalFee: number;
  totalSideCosts: number;
  turnkeyTotal: number;
  rentalYieldPct: number;
  annualRentalIncome: number;
}

export interface LeadFormState {
  fullName: string;
  phone: string;
  email: string;
  preferredProject: string;
  preferredUnit: string;
  presentationType: string;
  notes: string;
}

export const formatGbp = (val: number | string) => {
  const n = Number(val) || 0;
  return `£${new Intl.NumberFormat("tr-TR").format(Math.round(n))}`;
};

export const formatInSelectedCurrency = (
  gbpVal: number | string,
  displayCurrency: DisplayCurrency
) => {
  const base = Number(gbpVal) || 0;
  const cfg = CURRENCY_FX_APPROX[displayCurrency];
  const converted = Math.round(base * cfg.rateFromGbp);
  return `${cfg.symbol}${new Intl.NumberFormat("tr-TR").format(converted)}`;
};

export const getFallbackVisualForProject = (idx: number = 0) => {
  const cycle = [
    resortHeroSunlitAsset,
    masterplanAerialSunlitAsset,
    marinaLifestyleAsset,
    penthouseInteriorSunlitAsset
  ];
  return cycle[idx % cycle.length];
};

export const sanitizeProjectVisualUrl = (rawUrl?: string): string => {
  const raw = String(rawUrl || "").trim();
  if (!raw || raw.includes(LEGACY_MALDIVES_LOGO_ID) || !isRenderableImageUrl(raw)) return "";
  return resolveDisplayImageUrl(raw, "");
};

export const getMasterplanGalleryForProject = (
  proj: any,
  idx: number = 0
): MasterplanGalleryItem[] => {
  const items: MasterplanGalleryItem[] = [];
  const seen = new Set<string>();
  const addUnique = (title: string, rawUrl?: string) => {
    const clean = sanitizeProjectVisualUrl(rawUrl);
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    items.push({ title, url: clean });
  };

  if (proj?.cover_image) {
    addUnique(`${proj.name || "Masterplan"} — Ana Masterplan Görünümü`, proj.cover_image);
  }

  const vault: any[] = Array.isArray(proj?.media_vault) ? proj.media_vault : [];
  vault.forEach((m) => {
    const role = String(m?.media_role || "").toLowerCase();
    const cat = String(m?.category || "").toLowerCase();
    const name = String(m?.name || "").toLowerCase();
    if (
      role === "masterplan" ||
      (m?.type === "photos" && cat.includes("masterplan")) ||
      (role === "photo" && name.includes("masterplan"))
    ) {
      addUnique(m?.name || `${proj?.name || "Proje"} Masterplan`, m?.url);
    }
  });

  if (items.length === 0) {
    items.push({
      title: `${proj?.name || "Proje"} — Ana Masterplan Görünümü`,
      url: getFallbackVisualForProject(idx)
    });
  }
  return items;
};

export const getLocationDistancesForRegion = (
  subRegion?: string,
  webLang: "tr" | "en" | "ru" = "tr"
) => {
  const sub = String(subRegion || "").toLowerCase();
  if (sub.includes("edremit") || sub.includes("merkez") || sub.includes("karaoğlan") || sub.includes("karaoglan")) {
    if (webLang === "en") {
      return [
        { label: "Kyrenia Ancient Harbour", distance: "7 Minutes" },
        { label: "Escape & Kervansaray Beach", distance: "5 Minutes" },
        { label: "International Schools & Universities", distance: "4 Minutes" },
        { label: "Ercan International Airport", distance: "38 Minutes" }
      ];
    }
    if (webLang === "ru") {
      return [
        { label: "Старая гавань Кирении", distance: "7 минут" },
        { label: "Пляжи Escape и Kervansaray", distance: "5 минут" },
        { label: "Международные школы и вузы", distance: "4 минуты" },
        { label: "Международный аэропорт Эрджан", distance: "38 минут" }
      ];
    }
    return [
      { label: "Girne Antik Liman", distance: "7 Dakika" },
      { label: "Escape & Kervansaray Plajı", distance: "5 Dakika" },
      { label: "Uluslararası Okullar & Kolejler", distance: "4 Dakika" },
      { label: "Ercan Uluslararası Havalimanı", distance: "38 Dakika" }
    ];
  }
  if (sub.includes("tatlısu") || sub.includes("bahçeli")) {
    if (webLang === "en") {
      return [
        { label: "Private Sandy Beach & Club", distance: "Walking (150m)" },
        { label: "Korineum Golf & Resort", distance: "12 Minutes" },
        { label: "Kyrenia Center & Marina", distance: "25 Minutes" },
        { label: "Ercan International Airport", distance: "42 Minutes" }
      ];
    }
    if (webLang === "ru") {
      return [
        { label: "Частный пляж и Beach Club", distance: "Пешком (150 м)" },
        { label: "Гольф-клуб Korineum", distance: "12 минут" },
        { label: "Центр Кирении и марина", distance: "25 минут" },
        { label: "Международный аэропорт Эрджан", distance: "42 минуты" }
      ];
    }
    return [
      { label: "Özel Kumsal & Beach Club", distance: "Yürüme Mesafesi (150m)" },
      { label: "Korineum Golf & Resort", distance: "12 Dakika" },
      { label: "Girne Merkez & Yat Limanı", distance: "25 Dakika" },
      { label: "Ercan Uluslararası Havalimanı", distance: "42 Dakika" }
    ];
  }
  if (webLang === "en") {
    return [
      { label: "Private Coastal Path & Beaches", distance: "3–5 Minutes" },
      { label: "British Colleges & Universities", distance: "5 Minutes" },
      { label: "Kyrenia Center & Marina", distance: "12 Minutes" },
      { label: "Ercan International Airport", distance: "40 Minutes" }
    ];
  }
  if (webLang === "ru") {
    return [
      { label: "Набережная и пляжные клубы", distance: "3–5 минут" },
      { label: "Британские школы и колледжи", distance: "5 минут" },
      { label: "Центр Кирении и марина", distance: "12 минут" },
      { label: "Международный аэропорт Эрджан", distance: "40 минут" }
    ];
  }
  return [
    { label: "Sahil Yürüyüş Yolu & Plajlar", distance: "3–5 Dakika" },
    { label: "Uluslararası Kolejler", distance: "5 Dakika" },
    { label: "Girne Merkez & Yat Limanı", distance: "12 Dakika" },
    { label: "Ercan Uluslararası Havalimanı", distance: "40 Dakika" }
  ];
};

export const computeFinancialBreakdown = (params: {
  simulatorBudget: number;
  customDownPct: number;
  customMonths: number;
  buyerDeedRate: 6 | 12;
  includeLegalFee: boolean;
  activeProject: any;
}): FinancialBreakdown => {
  const {
    simulatorBudget,
    customDownPct,
    customMonths,
    buyerDeedRate,
    includeLegalFee,
    activeProject
  } = params;

  const downPayment = Math.round((simulatorBudget * customDownPct) / 100);
  const remaining = Math.max(0, simulatorBudget - downPayment);
  const monthly = Math.round(remaining / Math.max(1, customMonths));
  const reservationDeposit =
    Number(activeProject?.payment_plan?.reservation_deposit_gbp) || 5000;

  // Side Costs & Taxes (KKTC Residential Property Acquisition Standard)
  const vatAmount = Math.round(simulatorBudget * 0.05); // %5 KDV
  const stampDuty = Math.round(simulatorBudget * 0.005); // %0.5 Damga Pulu
  const deedTransferFee = Math.round((simulatorBudget * buyerDeedRate) / 100); // %6 veya %12 Tapu Devir Harcı
  const transformerFee = simulatorBudget >= 450000 ? 3500 : 2500; // Trafo & Altyapı
  const legalFee = includeLegalFee ? 1500 : 0; // Sözleşme & Hukuki Takip
  const totalSideCosts = vatAmount + stampDuty + deedTransferFee + transformerFee + legalFee;
  const turnkeyTotal = simulatorBudget + totalSideCosts;

  const rentalYieldPct =
    Number(activeProject?.investment_metrics?.annual_rental_yield_percent) || 9.0;
  const annualRentalIncome = Math.round((simulatorBudget * rentalYieldPct) / 100);

  return {
    downPayment,
    remaining,
    monthly,
    reservationDeposit,
    vatAmount,
    stampDuty,
    deedTransferFee,
    transformerFee,
    legalFee,
    totalSideCosts,
    turnkeyTotal,
    rentalYieldPct,
    annualRentalIncome
  };
};

export const resolveSelectedUnitVisuals = (
  activeProject: any,
  activeProjectMasterplanGallery: MasterplanGalleryItem[],
  selectedUnit: any,
  webLang: "tr" | "en" | "ru" = "tr"
): SelectedUnitVisualsMap => {
  const vault: any[] = Array.isArray(activeProject?.media_vault) ? activeProject.media_vault : [];
  const normUnitNo = String(selectedUnit?.unit_number || "").trim().toLowerCase();
  const normUnitType = String(selectedUnit?.unit_type || "").trim().toLowerCase();
  const isSharedMatch = (m: any) => {
    const t = String(m?.unit_type_match || "").trim().toLowerCase();
    return !t || t === "__common_area__" || t === "common_areas" || t === "all";
  };

  const resolveSectionGallery = (
    role: UnitVisualTab,
    defaultTitle: string,
    fallbackImg: string
  ): UnitVisualSection => {
    const results: Array<{ title: string; url: string; isSynced: boolean }> = [];
    const seen = new Set<string>();
    const pushUnique = (itemTitle: string, rawUrl?: string, isSynced = true) => {
      const clean = sanitizeProjectVisualUrl(rawUrl);
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      results.push({ title: itemTitle, url: clean, isSynced });
    };

    // Priority 1: Unit-number specific items matching role (interior also surfaces window_view)
    if (normUnitNo) {
      vault.forEach((m) => {
        const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
        const mRole = String(m?.media_role || "").toLowerCase();
        const matchesRole =
          mRole === role || (role === "interior" && mRole === "window_view");
        if (mUnitNo === normUnitNo && matchesRole) {
          const prefix =
            mRole === "window_view" ? "Pencere / Teras Manzarası: " : "";
          pushUnique(
            m?.name ? `${prefix}${m.name}` : prefix || defaultTitle,
            m?.url,
            true
          );
        }
      });
    }

    // Priority 2: Property-type specific items matching role
    if (normUnitType) {
      vault.forEach((m) => {
        const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
        const mUnitType = String(m?.unit_type_match || "").trim().toLowerCase();
        const mRole = String(m?.media_role || "").toLowerCase();
        if (!mUnitNo && mUnitType === normUnitType && mRole === role) {
          pushUnique(m?.name || defaultTitle, m?.url, true);
        }
      });

      // Legacy fallback for exterior if property type has generic "photo" uploads
      if (role === "exterior" && results.length === 0) {
        vault.forEach((m) => {
          const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
          const mUnitType = String(m?.unit_type_match || "").trim().toLowerCase();
          const mRole = String(m?.media_role || "").toLowerCase();
          if (!mUnitNo && mUnitType === normUnitType && (mRole === "photo" || m?.type === "photos")) {
            pushUnique(m?.name || defaultTitle, m?.url, true);
          }
        });
      }
    }

    // Priority 3: Shared/Common items matching role (e.g., Sahil & Havuz or Project Masterplan cover for exterior)
    vault.forEach((m) => {
      const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
      const mRole = String(m?.media_role || "").toLowerCase();
      if (!mUnitNo && isSharedMatch(m) && mRole === role) {
        pushUnique(m?.name || defaultTitle, m?.url, true);
      }
    });

    if (role === "exterior" && results.length === 0) {
      activeProjectMasterplanGallery.forEach((mp) => {
        if (sanitizeProjectVisualUrl(mp.url)) {
          pushUnique(mp.title, mp.url, true);
        }
      });
    }

    const syncedCount = results.length;
    if (results.length === 0) {
      results.push({ title: defaultTitle, url: fallbackImg, isSynced: false });
    }

    return {
      title: results[0].title,
      fallback: fallbackImg,
      items: results,
      syncedCount
    };
  };

  const projectName = activeProject?.name || (webLang === "en" ? "Project" : webLang === "ru" ? "Проект" : "Proje");
  const titles = {
    tr: {
      ext: `${projectName} — Dış Cephe & Çevre Mimarisi`,
      int: `${selectedUnit?.unit_type || "Ünite"} — İç Mekan & Deniz Manzaralı Teras`,
      flr: `${selectedUnit?.unit_number || ""} — 3B Ölçekli Kat Kesiti & Yerleşim Planı`,
      life: `${activeProject?.sub_region || "Sahil Hattı"} — Özel Beach Club & Marina`,
    },
    en: {
      ext: `${projectName} — Exterior Architecture & Grounds`,
      int: `${selectedUnit?.unit_type || "Residence"} — Interior & Sea View Terrace`,
      flr: `${selectedUnit?.unit_number || ""} — 3D Scaled Floorplan & Layout`,
      life: `${activeProject?.sub_region || "Coastline"} — Private Beach Club & Marina`,
    },
    ru: {
      ext: `${projectName} — Экстерьер и архитектура`,
      int: `${selectedUnit?.unit_type || "Апартаменты"} — Интерьер и терраса с видом на море`,
      flr: `${selectedUnit?.unit_number || ""} — 3D планировка этажа`,
      life: `${activeProject?.sub_region || "Побережье"} — Частный пляж и марина`,
    },
  }[webLang];

  return {
    exterior: resolveSectionGallery("exterior", titles.ext, resortHeroSunlitAsset),
    interior: resolveSectionGallery("interior", titles.int, penthouseInteriorSunlitAsset),
    floorplan: resolveSectionGallery("floorplan", titles.flr, isometricFloorplanAsset),
    lifestyle: resolveSectionGallery("lifestyle", titles.life, marinaLifestyleAsset)
  };
};

export const getStatusBadgeStyle = (
  status: string,
  isDark: boolean,
  webLang: "tr" | "en" | "ru" = "tr"
) => {
  const labels = {
    tr: { available: "Müsait", negotiation: "Sonuçlanmakta", optioned: "Opsiyonlu", sold: "Satıldı" },
    en: { available: "Available", negotiation: "In Negotiation", optioned: "Optioned", sold: "Sold" },
    ru: { available: "Свободно", negotiation: "В переговорах", optioned: "На опционе", sold: "Продано" }
  }[webLang];

  switch (status) {
    case "available":
      return {
        label: labels.available,
        className: isDark
          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
          : "bg-emerald-50 text-emerald-800 border-emerald-200"
      };
    case "negotiation":
      return {
        label: labels.negotiation,
        className: isDark
          ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
          : "bg-sky-50 text-sky-800 border-sky-200"
      };
    case "optioned":
      return {
        label: labels.optioned,
        className: isDark
          ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
          : "bg-amber-50 text-amber-800 border-amber-200"
      };
    default:
      return {
        label: labels.sold,
        className: isDark
          ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
          : "bg-rose-50 text-rose-800 border-rose-200"
      };
  }
};
