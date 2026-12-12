import { Store } from "../../types";

export interface RealEstateBannerSlide {
  id: string;
  image_url: string;
  title: string;
  subtitle: string;
  text_position: "left" | "right" | "center" | string;
  show_store_name: boolean;
  button_text?: string;
  button_link?: string;
}

export interface RealEstateLayoutConfig {
  sections: any[];
  grid: string;
  count: number;
  banners: any[];
  quickLinks?: any[];
  corporateLinks?: any[];
}

export function getContrastColor(hex: string): string {
  if (!hex) return "#ffffff";
  const cleanHex = hex.replace("#", "");
  if (cleanHex.length !== 6) return "#ffffff";
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? "#090d16" : "#ffffff";
}

export function parseStoreLayoutConfig(store: Store): RealEstateLayoutConfig {
  let layout = (store as any).page_layout_full || store.page_layout;
  if (!layout) return { sections: [], grid: "standard", count: 6, banners: [] };
  if (typeof layout === "string") {
    try {
      layout = JSON.parse(layout);
    } catch {
      return { sections: [], grid: "standard", count: 6, banners: [] };
    }
  }

  if (Array.isArray(layout)) {
    return { sections: layout, grid: "standard", count: 6, banners: [] };
  }

  const l = layout as any;
  return {
    sections: l.sections || [],
    grid: l.grid || "standard",
    count: l.count || 6,
    banners: l.banners || [],
    quickLinks: l.quickLinks || [],
    corporateLinks: l.corporateLinks || [],
  };
}

export function resolveStoreBanners(
  store: Store,
  layoutConfig: RealEstateLayoutConfig,
  contentHero: { title: string; subtitle: string; bgImage: string }
): RealEstateBannerSlide[] {
  const rawBanners =
    (store as any).banners || (store as any).branding?.banners || layoutConfig.banners || [];

  if (!Array.isArray(rawBanners) || rawBanners.length === 0) {
    return [
      {
        id: "fallback",
        image_url: contentHero.bgImage,
        title: contentHero.title,
        subtitle: contentHero.subtitle,
        text_position: "center",
        show_store_name: true,
        button_text: undefined,
        button_link: undefined,
      },
    ];
  }

  return rawBanners.map((b: any, i: number) => {
    if (typeof b === "string") {
      return {
        id: `banner_${i}`,
        image_url: b,
        title: contentHero.title,
        subtitle: contentHero.subtitle,
        text_position: "center",
        show_store_name: true,
        button_text: undefined,
        button_link: undefined,
      };
    }
    return {
      id: b.id || `banner_${i}`,
      image_url: b.image_url || b.url || (typeof b === "string" ? b : contentHero.bgImage),
      title: b.title || contentHero.title,
      subtitle: b.subtitle || contentHero.subtitle,
      text_position: b.text_position || "center",
      show_store_name: b.show_store_name !== false,
      button_text: b.button_text,
      button_link: b.button_link,
    };
  });
}

export function isRealEstateSectionEnabled(
  layoutConfig: RealEstateLayoutConfig,
  sectionId: string
): boolean {
  if (
    !layoutConfig.sections ||
    !Array.isArray(layoutConfig.sections) ||
    layoutConfig.sections.length === 0
  )
    return true;
  const section = layoutConfig.sections.find(
    (s: any) =>
      s.id === sectionId ||
      s.type === sectionId ||
      (sectionId === "news" &&
        (s.id === "radar" ||
          s.id === "radarNews" ||
          s.id === "radar_news" ||
          s.type === "radar" ||
          s.type === "radarNews" ||
          s.type === "radar_news")) ||
      (sectionId === "radar" && (s.id === "news" || s.type === "news")) ||
      (sectionId === "financing" && (s.id === "calculator" || s.type === "calculator")) ||
      (sectionId === "calculator" && (s.id === "financing" || s.type === "financing"))
  );
  if (section === undefined) return true;
  return section.enabled !== false && section.enabled !== "false";
}

export function buildRealEstateThemeCss(colors: {
  primaryColor: string;
  accentColor: string;
  bgColor: string;
  footerColor: string;
  textColor: string;
  secondaryAccentColor: string;
}): string {
  const { primaryColor, accentColor, bgColor, footerColor, textColor, secondaryAccentColor } =
    colors;
  return `
        .store-theme-scoped {
          --store-primary: ${primaryColor};
          --store-accent: ${accentColor};
          --store-bg: ${bgColor};
          --store-footer: ${footerColor};
          --store-text: ${textColor};
          --store-secondary-accent: ${secondaryAccentColor};
          --store-text-on-accent: ${getContrastColor(accentColor)};
          --store-text-on-primary: ${getContrastColor(primaryColor)};
          --store-text-on-footer: ${getContrastColor(footerColor)};
        }
        
        .store-theme-scoped {
          background-color: var(--store-bg) !important;
          color: var(--store-text) !important;
        }
        
        .store-theme-scoped footer {
          background-color: var(--store-footer) !important;
          color: var(--store-text-on-footer) !important;
        }
        
        .store-theme-scoped .bg-amber-500,
        .store-theme-scoped .bg-amber-400 {
           background-color: var(--store-secondary-accent) !important;
           color: var(--store-text-on-accent) !important;
        }
        
        .store-theme-scoped .bg-indigo-600, 
        .store-theme-scoped .bg-indigo-700, 
        .store-theme-scoped .bg-indigo-600\\/90 {
          background-color: var(--store-accent) !important;
          color: var(--store-text-on-accent) !important;
        }
        
        .store-theme-scoped .text-indigo-600, 
        .store-theme-scoped .text-indigo-500 {
          color: var(--store-accent) !important;
        }
        
        .store-theme-scoped .border-indigo-600, 
        .store-theme-scoped .border-indigo-500 {
          border-color: var(--store-accent) !important;
        }
        
        .store-theme-scoped .bg-slate-950, 
        .store-theme-scoped .bg-slate-900, 
        .store-theme-scoped .bg-slate-900\\/95, 
        .store-theme-scoped .bg-slate-950\\/95 {
          background-color: var(--store-primary) !important;
          color: var(--store-text-on-primary) !important;
        }
        
        .store-theme-scoped .text-slate-900, 
        .store-theme-scoped .text-slate-850,
        .store-theme-scoped .text-slate-800,
        .store-theme-scoped h1,
        .store-theme-scoped h2,
        .store-theme-scoped h3 {
          color: var(--store-primary) !important;
        }
      `;
}
