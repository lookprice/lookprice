import React, { useState, useMemo, useEffect } from "react";
import {
  Palette,
  Sparkles,
  Film,
  Megaphone,
  Eye,
  RefreshCw,
  Save,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { DEFAULT_SHOP_THEME, ShopThemeConfig, THEME_PRESETS } from "../../utils/shopThemePresets";
import { StorefrontArchitecture, getStorefrontArchitecture } from "../../utils/shopFacetEngine";
import { ShopArchitectureTab } from "./shopTheme/ShopArchitectureTab";
import { ShopRowsTab, ShopHeroTab } from "./shopTheme/ShopRowsAndHeroTabs";
import {
  ShopVisualsTab,
  ShopCardsTab,
  ShopAnnouncementTab,
} from "./shopTheme/ShopVisualsCardsAnnouncementTabs";

export type StudioTab = "architecture" | "rows" | "hero" | "visuals" | "cards" | "announcement";

interface ShopThemeStudioProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  onSave?: () => Promise<void> | void;
  saving?: boolean;
  requestedTab?: StudioTab | null;
  onConsumeRequestedTab?: () => void;
}

export const ShopThemeStudio: React.FC<ShopThemeStudioProps> = ({
  branding,
  onBrandingChange,
  lang,
  onSave,
  saving = false,
  requestedTab = null,
  onConsumeRequestedTab,
}) => {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<StudioTab>("architecture");
  const activeArchitecture: StorefrontArchitecture = getStorefrontArchitecture({ branding });

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
      onConsumeRequestedTab?.();
    }
  }, [requestedTab, onConsumeRequestedTab]);

  // Read current netflixConfig safely
  const netflixConfig = useMemo(() => {
    const raw = branding?.netflix_config || branding?.page_layout_settings?.netflix_config;
    if (typeof raw === "string") {
      try { return JSON.parse(raw); } catch { return {}; }
    }
    return raw && typeof raw === "object" ? raw : {};
  }, [branding?.netflix_config, branding?.page_layout_settings?.netflix_config]);

  // Read current themeConfig safely
  const themeConfig: ShopThemeConfig = useMemo(() => {
    const raw = branding?.theme_config || branding?.page_layout_settings?.theme_config;
    if (typeof raw === "string") {
      try { return { ...DEFAULT_SHOP_THEME, ...JSON.parse(raw) }; } catch { return DEFAULT_SHOP_THEME; }
    } else if (raw && typeof raw === "object") {
      return { ...DEFAULT_SHOP_THEME, ...raw };
    }
    return DEFAULT_SHOP_THEME;
  }, [branding?.theme_config, branding?.page_layout_settings?.theme_config]);

  // Helper to update Netflix Configuration & persist to page_layout_settings
  const updateNetflixConfig = (updates: any) => {
    const merged = { ...netflixConfig, ...updates };
    onBrandingChange("netflix_config", merged);

    const curLayout = branding?.page_layout_settings || {};
    const nextThemeConfig = {
      ...themeConfig,
      announcement_bar: {
        ...(themeConfig?.announcement_bar || {}),
        enabled: merged.show_announcement_bar !== false,
        text: merged.announcement_text ?? themeConfig?.announcement_bar?.text ?? "",
      },
    };
    onBrandingChange("theme_config", nextThemeConfig);

    onBrandingChange("page_layout_settings", {
      ...curLayout,
      netflix_config: merged,
      theme_config: nextThemeConfig,
      theme_default: merged.theme_mode || curLayout.theme_default,
      theme_mode: merged.theme_mode || curLayout.theme_mode,
      show_hero_banner: merged.hero_enabled !== false,
      show_announcement_bar: merged.show_announcement_bar !== false,
      show_header_store_name: Boolean(merged.show_header_store_name),
      announcement_bar: merged.show_announcement_bar !== false,
      announcement_text: merged.announcement_text,
      hero_badge_text: merged.hero_badge_text,
      hero_title: merged.hero_title,
      hero_subtitle: merged.hero_subtitle,
      hero_cta_text: merged.hero_cta_text,
      hero_banners: merged.hero_banners,
      hero_autoplay_interval: merged.hero_autoplay_interval,
      hero_show_arrows: merged.hero_show_arrows !== false,
      hero_show_dots: merged.hero_show_dots !== false,
      hero_brightness: merged.hero_brightness,
      hero_contrast: merged.hero_contrast,
      hero_overlay_opacity: merged.hero_overlay_opacity,
      visual_effect_preset: merged.visual_effect_preset,
      visual_effect_speed_sec: merged.visual_effect_speed_sec,
      visual_effect_trigger: merged.visual_effect_trigger,
      visual_effect_interactive_toggle: merged.visual_effect_interactive_toggle,
      editorial_story_eyebrow: merged.editorial_story_eyebrow,
      editorial_story_title: merged.editorial_story_title,
      editorial_story_body: merged.editorial_story_body,
      editorial_story_image_url: merged.editorial_story_image_url,
      editorial_routine_eyebrow: merged.editorial_routine_eyebrow,
      editorial_routine_title: merged.editorial_routine_title,
    });

    if (updates.show_header_store_name !== undefined) {
      onBrandingChange("show_header_store_name", Boolean(updates.show_header_store_name));
    }
    if (updates.hero_enabled !== undefined) {
      onBrandingChange("show_hero_banner", updates.hero_enabled);
    }
    if (updates.hero_banners !== undefined) {
      onBrandingChange("hero_banners", updates.hero_banners);
      const list = Array.isArray(updates.hero_banners) ? updates.hero_banners : [];
      const firstActive = list.find((b: any) => b && b.is_active !== false && b.image_url);
      if (firstActive?.image_url) {
        onBrandingChange("hero_image_url", firstActive.image_url);
      } else if (list.length === 0) {
        onBrandingChange("hero_image_url", "");
      }
    }
    if (updates.visual_effect_preset !== undefined) {
      onBrandingChange("visual_effect_preset", updates.visual_effect_preset);
    }
    if (updates.visual_effect_speed_sec !== undefined) {
      onBrandingChange("visual_effect_speed_sec", updates.visual_effect_speed_sec);
    }
    if (updates.visual_effect_trigger !== undefined) {
      onBrandingChange("visual_effect_trigger", updates.visual_effect_trigger);
    }
    if (updates.visual_effect_interactive_toggle !== undefined) {
      onBrandingChange("visual_effect_interactive_toggle", updates.visual_effect_interactive_toggle);
    }
    if (updates.show_announcement_bar !== undefined) {
      onBrandingChange("show_announcement_bar", updates.show_announcement_bar);
    }
    if (updates.announcement_text !== undefined) {
      onBrandingChange("announcement_text", updates.announcement_text);
    }
    if (updates.hero_badge_text !== undefined) {
      onBrandingChange("hero_badge_text", updates.hero_badge_text);
    }
    if (updates.hero_title !== undefined) {
      onBrandingChange("hero_title", updates.hero_title);
    }
    if (updates.hero_subtitle !== undefined) {
      onBrandingChange("hero_subtitle", updates.hero_subtitle);
    }
    if (updates.hero_cta_text !== undefined) {
      onBrandingChange("hero_cta_text", updates.hero_cta_text);
    }
    if (updates.hero_brightness !== undefined) {
      onBrandingChange("hero_brightness", updates.hero_brightness);
    }
    if (updates.hero_contrast !== undefined) {
      onBrandingChange("hero_contrast", updates.hero_contrast);
    }
    if (updates.hero_overlay_opacity !== undefined) {
      onBrandingChange("hero_overlay_opacity", updates.hero_overlay_opacity);
    }
    if (updates.theme_mode !== undefined) {
      onBrandingChange("theme_mode", updates.theme_mode);
      try {
        if (branding?.slug) localStorage.removeItem(`store_theme_${branding.slug}`);
        if (branding?.id) localStorage.removeItem(`store_theme_${branding.id}`);
      } catch {}
    }
    if (updates.primary_color !== undefined) {
      onBrandingChange("primary_color", updates.primary_color);
    }
    if (updates.accent_color !== undefined) {
      onBrandingChange("accent_color", updates.accent_color);
    }
    if (updates.cart_button_color !== undefined) {
      onBrandingChange("cart_button_color", updates.cart_button_color);
    }
    if (updates.inspect_button_color !== undefined) {
      onBrandingChange("inspect_button_color", updates.inspect_button_color);
    }
    if (updates.featured_badge_color !== undefined) {
      onBrandingChange("featured_badge_color", updates.featured_badge_color);
    }
  };

  // Helper for applying curated Netflix style presets
  const handleApplyNetflixPreset = (presetKey: string) => {
    const preset = THEME_PRESETS[presetKey];
    if (preset) {
      const netflixUpdates: any = {
        preset_name: presetKey,
        theme_mode: preset.netflix_theme_mode || (preset.background_mode === "dark" ? "dark" : "light"),
        hero_enabled: true,
        hero_autoplay_interval: preset.netflix_hero_timer || 6,
        hero_glow_effect: preset.netflix_hero_glow !== false,
        card_density: preset.netflix_card_density || "standard",
        enable_hover_zoom: true,
        show_quick_add_cart: true,
        show_stock_badge: true,
        show_old_price: true,
        show_bestsellers_row: preset.netflix_show_bestsellers !== false,
        show_featured_row: preset.netflix_show_featured !== false,
        show_discounted_row: preset.netflix_show_discounted !== false,
        show_new_arrivals_row: preset.netflix_show_new_arrivals !== false,
        primary_color: preset.primary_color,
        accent_color: preset.accent_color,
        cart_button_color: preset.accent_color,
        inspect_button_color: preset.accent_color,
        featured_badge_color: preset.accent_color,
      };
      updateNetflixConfig(netflixUpdates);
      onBrandingChange("primary_color", preset.primary_color);
      onBrandingChange("accent_color", preset.accent_color);
      onBrandingChange("cart_button_color", preset.accent_color);
      onBrandingChange("inspect_button_color", preset.accent_color);
      onBrandingChange("featured_badge_color", preset.accent_color);
    }
  };

  const handleSelectArchitecture = (arch: StorefrontArchitecture) => {
    const mergedThemeConfig = {
      ...themeConfig,
      architecture: arch,
    };
    const curLayout = branding?.page_layout_settings || {};
    onBrandingChange("storefront_architecture", arch);
    onBrandingChange("theme_config", mergedThemeConfig);
    onBrandingChange("page_layout_settings", {
      ...curLayout,
      storefront_architecture: arch,
      theme_config: mergedThemeConfig,
    });

    // Apply tasteful recommended default lighting mode per architecture if none explicitly forced
    if (
      arch === "super_app" ||
      arch === "lookbook_feed" ||
      arch === "pro_tech" ||
      arch === "minimal_capsule" ||
      arch === "cosmetic_atelier"
    ) {
      if (!netflixConfig.theme_mode) {
        updateNetflixConfig({ theme_mode: "light" });
      }
    }
  };

  return (
    <div className="space-y-3">
      {/* Studio Header & Sub-Navigation */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                  {isTr ? "Yeni Nesil Vitrin & Görsel Tasarım Stüdyosu" : "Next-Gen Storefront Architecture Studio"}
                </h2>
                <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 rounded-full text-[9px] font-black uppercase tracking-wider">
                  {activeArchitecture === "netflix"
                    ? "Netflix"
                    : activeArchitecture === "super_app"
                    ? "Super-App"
                    : activeArchitecture === "lookbook_feed"
                    ? "Lookbook"
                    : activeArchitecture === "pro_tech"
                    ? "Pro Tech"
                    : activeArchitecture === "cosmetic_atelier"
                    ? (isTr ? "Kozmetik Atölye" : "Cosmetic Atelier")
                    : "Minimal Capsule"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                {isTr
                  ? "6 farklı mobil uygulama hisli vitrin mimarisi seçin, akıllı filtreleri, dinamik efektleri ve renk atmosferini özelleştirin."
                  : "Choose from 6 distinct storefront architectures and customize visual transition effects, colors & catalog layout."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onSave && (
              <button
                type="button"
                onClick={onSave}
                disabled={saving}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer active:scale-95"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isTr ? "Değişiklikleri Kaydet" : "Save Changes"}</span>
              </button>
            )}
            <a
              href={`/s/${branding?.slug || ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span>{isTr ? "Canlı Vitrini Aç" : "Live Store"}</span>
            </a>
          </div>
        </div>

        {/* Compact Sub-Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
          {[
            { id: "architecture", label: isTr ? "Vitrin Mimarisi (6 Tema)" : "Storefront Architecture (6)", icon: <Smartphone className="w-3.5 h-3.5 text-violet-500" /> },
            { id: "visuals", label: isTr ? "Tema Modu & Renkler" : "Theme & Colors", icon: <Palette className="w-3.5 h-3.5 text-indigo-500" /> },
            { id: "rows", label: isTr ? "Netflix Satırları" : "Netflix Rows", icon: <Film className="w-3.5 h-3.5 text-blue-500" /> },
            { id: "hero", label: isTr ? "Banner & Hero Ayarları" : "Banner & Hero", icon: <Sparkles className="w-3.5 h-3.5 text-amber-500" /> },
            { id: "cards", label: isTr ? "Kart & Sepet" : "Cards & Shopping", icon: <ShoppingBag className="w-3.5 h-3.5 text-emerald-500" /> },
            { id: "announcement", label: isTr ? "Duyuru Çubuğu" : "Announcement Bar", icon: <Megaphone className="w-3.5 h-3.5 text-rose-500" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as StudioTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTab === "architecture" && (
        <ShopArchitectureTab
          isTr={isTr}
          activeArchitecture={activeArchitecture}
          onSelectArchitecture={handleSelectArchitecture}
        />
      )}

      {activeTab === "rows" && (
        <ShopRowsTab
          isTr={isTr}
          netflixConfig={netflixConfig}
          updateNetflixConfig={updateNetflixConfig}
        />
      )}

      {activeTab === "hero" && (
        <ShopHeroTab
          isTr={isTr}
          branding={branding}
          netflixConfig={netflixConfig}
          updateNetflixConfig={updateNetflixConfig}
          activeArchitecture={activeArchitecture}
        />
      )}

      {activeTab === "visuals" && (
        <ShopVisualsTab
          isTr={isTr}
          branding={branding}
          netflixConfig={netflixConfig}
          updateNetflixConfig={updateNetflixConfig}
          onBrandingChange={onBrandingChange}
          onApplyNetflixPreset={handleApplyNetflixPreset}
        />
      )}

      {activeTab === "cards" && (
        <ShopCardsTab
          isTr={isTr}
          netflixConfig={netflixConfig}
          updateNetflixConfig={updateNetflixConfig}
        />
      )}

      {activeTab === "announcement" && (
        <ShopAnnouncementTab
          isTr={isTr}
          branding={branding}
          netflixConfig={netflixConfig}
          updateNetflixConfig={updateNetflixConfig}
        />
      )}
    </div>
  );
};
