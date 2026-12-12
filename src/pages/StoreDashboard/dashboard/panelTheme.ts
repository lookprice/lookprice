export interface StorePanelTheme {
  id: string;
  label: string;
  canvasBg: string;
  surfaceBg: string;
  borderColor: string;
  primaryBg: string;
  primaryHoverBg: string;
  primaryText: string;
  accentColor: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  accentText: string;
  topHeaderBg: string;
  sidebarBg: string;
  sidebarHeaderBg: string;
}

export const PANEL_THEME_PRESETS: Record<string, StorePanelTheme> = {
  atoll_signature: {
    id: "atoll_signature",
    label: "Atoll İmza (Koyu Lacivert & Şampanya Altın)",
    canvasBg: "#F6F4EF",
    surfaceBg: "#FFFFFF",
    borderColor: "#E5E0D5",
    primaryBg: "#101926",
    primaryHoverBg: "#1A283B",
    primaryText: "#FFFFFF",
    accentColor: "#B8924A",
    accentSoftBg: "#FAF6EE",
    accentSoftBorder: "#E5D5B5",
    accentText: "#8A6829",
    topHeaderBg: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    sidebarHeaderBg: "#FAF8F4"
  },
  mediterranean_emerald: {
    id: "mediterranean_emerald",
    label: "Akdeniz Zümrüt & Keten",
    canvasBg: "#F4F7F5",
    surfaceBg: "#FFFFFF",
    borderColor: "#DCE4DF",
    primaryBg: "#0D2421",
    primaryHoverBg: "#143531",
    primaryText: "#FFFFFF",
    accentColor: "#2C7A68",
    accentSoftBg: "#F0F8F5",
    accentSoftBorder: "#C5E2D9",
    accentText: "#1E5C4E",
    topHeaderBg: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    sidebarHeaderBg: "#F6FAF8"
  },
  obsidian_bronze: {
    id: "obsidian_bronze",
    label: "Sıcak Antrasit & Bronz",
    canvasBg: "#F8F6F2",
    surfaceBg: "#FFFFFF",
    borderColor: "#E6E0D6",
    primaryBg: "#1B1917",
    primaryHoverBg: "#2C2825",
    primaryText: "#FFFFFF",
    accentColor: "#B88454",
    accentSoftBg: "#FAF4EE",
    accentSoftBorder: "#E6D2BF",
    accentText: "#8B5E34",
    topHeaderBg: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    sidebarHeaderBg: "#FAF7F2"
  },
  corporate_slate: {
    id: "corporate_slate",
    label: "Klasik Kurumsal Lacivert",
    canvasBg: "#F8FAFC",
    surfaceBg: "#FFFFFF",
    borderColor: "#E2E8F0",
    primaryBg: "#0F172A",
    primaryHoverBg: "#1E293B",
    primaryText: "#FFFFFF",
    accentColor: "#334155",
    accentSoftBg: "#F1F5F9",
    accentSoftBorder: "#CBD5E1",
    accentText: "#1E293B",
    topHeaderBg: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    sidebarHeaderBg: "#F8FAFC"
  }
};

function isValidHex(color?: string): boolean {
  return typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

export function resolveStorePanelTheme(branding: any): StorePanelTheme {
  const devCfg =
    branding?.developer_web_config ||
    branding?.page_layout_settings?.developer_web_config ||
    {};

  const requestedPresetId =
    branding?.panel_theme ||
    devCfg?.panel_theme ||
    devCfg?.theme ||
    (String(branding?.slug || "").toLowerCase().includes("atoll")
      ? "atoll_signature"
      : "corporate_slate");

  const base =
    PANEL_THEME_PRESETS[requestedPresetId] ||
    (String(branding?.store_type || branding?.sub_sector || "").toLowerCase() === "developer_project"
      ? PANEL_THEME_PRESETS.atoll_signature
      : PANEL_THEME_PRESETS.corporate_slate);

  const webColors = devCfg?.custom_colors || {};

  return {
    ...base,
    canvasBg: isValidHex(webColors.canvas_bg) ? webColors.canvas_bg : base.canvasBg,
    primaryBg: isValidHex(webColors.button_bg)
      ? webColors.button_bg
      : isValidHex(webColors.hero_overlay_bg)
      ? webColors.hero_overlay_bg
      : base.primaryBg,
    accentColor: isValidHex(webColors.accent_color) ? webColors.accent_color : base.accentColor
  };
}
