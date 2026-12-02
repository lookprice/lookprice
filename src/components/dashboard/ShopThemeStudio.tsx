import React, { useState, useMemo } from "react";
import {
  Palette,
  Sparkles,
  Film,
  Sun,
  Moon,
  Flame,
  Star,
  Tag,
  SlidersHorizontal,
  Megaphone,
  Check,
  Eye,
  RefreshCw,
  Save,
  Layers,
  CheckCircle2,
  Zap,
  ShoppingBag,
  Clock,
  LayoutGrid,
  Smartphone
} from "lucide-react";
import { DEFAULT_SHOP_THEME, ShopThemeConfig, THEME_PRESETS } from "../../utils/shopThemePresets";
import { StorefrontArchitecture, getStorefrontArchitecture } from "../../utils/shopFacetEngine";

interface ShopThemeStudioProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  onSave?: () => Promise<void> | void;
  saving?: boolean;
}

type StudioTab = "architecture" | "rows" | "hero" | "visuals" | "cards" | "announcement";

export const ShopThemeStudio: React.FC<ShopThemeStudioProps> = ({
  branding,
  onBrandingChange,
  lang,
  onSave,
  saving = false
}) => {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<StudioTab>("architecture");
  const activeArchitecture: StorefrontArchitecture = getStorefrontArchitecture({ branding });

  // Read current netflixConfig safely
  const netflixConfig = useMemo(() => {
    const raw = branding?.netflix_config || branding?.page_layout_settings?.netflix_config;
    if (typeof raw === "string") {
      try { return JSON.parse(raw); } catch { return {}; }
    }
    return (raw && typeof raw === "object") ? raw : {};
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
      announcement_bar: merged.show_announcement_bar !== false,
      announcement_text: merged.announcement_text,
      hero_badge_text: merged.hero_badge_text,
      hero_title: merged.hero_title,
      hero_subtitle: merged.hero_subtitle,
      hero_cta_text: merged.hero_cta_text,
    });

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
        featured_badge_color: preset.accent_color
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
    if (arch === "super_app" || arch === "lookbook_feed" || arch === "pro_tech" || arch === "minimal_capsule") {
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
                    : "Minimal Capsule"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                {isTr
                  ? "5 farklı mobil uygulama hisli vitrin mimarisi seçin, akıllı filtreleri ve renk atmosferini özelleştirin."
                  : "Choose from 5 distinct mobile-native storefront architectures and customize colors & catalog layout."}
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
            { id: "architecture", label: isTr ? "Vitrin Mimarisi (5 Tema)" : "Storefront Architecture (5)", icon: <Smartphone className="w-3.5 h-3.5 text-violet-500" /> },
            { id: "visuals", label: isTr ? "Tema Modu & Renkler" : "Theme & Colors", icon: <Palette className="w-3.5 h-3.5 text-indigo-500" /> },
            { id: "rows", label: isTr ? "Netflix Satırları" : "Netflix Rows", icon: <Film className="w-3.5 h-3.5 text-blue-500" /> },
            { id: "hero", label: isTr ? "Hero Ayarları" : "Hero Settings", icon: <Sparkles className="w-3.5 h-3.5 text-amber-500" /> },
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

      {/* ========================================================================= */}
      {/* TAB 0: VİTRİN MİMARİSİ SEÇİCİ (5 FARKLI MOBİL-UYGULAMA MİMARİSİ)          */}
      {/* ========================================================================= */}
      {activeTab === "architecture" && (
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span>{isTr ? "Mağaza Vitrin Mimarisi Seçimi (shopLP)" : "Select Storefront Architecture"}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isTr
                  ? "Her seçenek sadece renk değil; tamamen farklı navigasyon, akıllı çoklu özellik filtreleme (renk/beden/marka/teknik özellikler) ve mobil uygulama ergonomisi sunar."
                  : "Each option switches the complete layout architecture, bottom-sheet facet filters, and mobile-app ergonomics."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {[
              {
                id: "super_app" as StorefrontArchitecture,
                title: isTr ? "1. Super-App Pazar Yeri" : "1. Super-App Marketplace",
                reference: "Trendyol / Farfetch App",
                desc: isTr
                  ? "Kategori hikaye halkaları, sabit alt mobil uygulama menüsü (Vitrin, Kategoriler, Sepet, Favoriler, Hesabım) ve alttan kayan gelişmiş Bottom-Sheet filtreleme."
                  : "Story category reels, fixed 5-tab mobile bottom app bar, persistent wishlist, and bottom-sheet multi-facet filtering.",
                badge: isTr ? "Mobil Uygulama" : "Mobile App",
                previewClass: "from-orange-500/15 to-rose-500/10 border-orange-300/60 dark:border-orange-700/50",
                dotColor: "#f97316",
              },
              {
                id: "lookbook_feed" as StorefrontArchitecture,
                title: isTr ? "2. Lookbook & Dikey Akış" : "2. Lookbook & Vertical Feed",
                reference: "Zara / TikTok Shop App",
                desc: isTr
                  ? "Tam boy editoryal dikey kaydırmalı vitrin akışı + 3:4 koleksiyon ızgarası. Her kareden sayfadan kopmadan alttan açılan Hızlı Satın Al çekmecesi."
                  : "Full-bleed vertical editorial feed + 3:4 portrait grid with instant slide-up Quick-Shop variant drawer.",
                badge: isTr ? "Moda & Butik" : "Fashion & Editorial",
                previewClass: "from-zinc-900/10 to-stone-400/15 border-zinc-300/80 dark:border-zinc-700",
                dotColor: "#18181b",
              },
              {
                id: "pro_tech" as StorefrontArchitecture,
                title: isTr ? "3. Pro Tech & Katalog" : "3. Pro Tech & Specs",
                reference: "Apple Store / MediaMarkt",
                desc: isTr
                  ? "Kart üzerinde teknik özellik özetleri, Grid/Liste görünüm değiştirici, yan yana 3 ürün karşılaştırma tablosu ve dinamik özellik filtreleme."
                  : "Spec-rich cards, grid/technical list switcher, 3-item side-by-side comparison drawer, and instant spec filters.",
                badge: isTr ? "Teknoloji & Donanım" : "Tech & Specs",
                previewClass: "from-blue-500/15 to-cyan-500/10 border-blue-300/60 dark:border-blue-700/50",
                dotColor: "#2563eb",
              },
              {
                id: "minimal_capsule" as StorefrontArchitecture,
                title: isTr ? "4. Minimal Lüks Kapsül" : "4. Minimal Luxury Capsule",
                reference: "Aesop / Bang & Olufsen",
                desc: isTr
                  ? "Galeri ferahlığında tipografi, yatay snap-scroll koleksiyon rayları, kart üzeri canlı renk swatch değiştirici ve yüzen cam alt kapsül menü."
                  : "Editorial typography, horizontal snap-scroll collection rails, inline color swatch switching, and floating glass dock.",
                badge: isTr ? "Lüks & Tasarım" : "Luxury & Boutique",
                previewClass: "from-amber-500/10 to-stone-300/20 border-stone-300 dark:border-zinc-700",
                dotColor: "#b45309",
              },
              {
                id: "netflix" as StorefrontArchitecture,
                title: isTr ? "5. Netflix Sinematik Vitrin" : "5. Netflix Cinematic",
                reference: "Streaming Showcase",
                desc: isTr
                  ? "Tam ekran sinematik ürün hero alanı ve yatay kaydırılabilir Çok Satanlar / Öne Çıkanlar / Fırsatlar vitrin şeritleri."
                  : "Full-bleed cinematic product hero with horizontal streaming-style carousels.",
                badge: isTr ? "Klasik Sinematik" : "Classic Cinematic",
                previewClass: "from-red-600/15 to-slate-900/15 border-red-300/60 dark:border-red-800/50",
                dotColor: "#e50914",
              },
            ].map((arch) => {
              const isSelected = activeArchitecture === arch.id;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => handleSelectArchitecture(arch.id)}
                  className={`p-4 rounded-2xl border-2 text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between h-full gap-3 ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 ring-2 ring-blue-500/20 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="space-y-2.5 w-full min-w-0 flex flex-col h-full justify-between">
                    <div className="min-w-0">
                      {/* Miniature Schematic Wireframe */}
                      <div className={`h-20 rounded-xl bg-gradient-to-br ${arch.previewClass} border p-2.5 flex flex-col justify-between relative overflow-hidden mb-3`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: arch.dotColor }} />
                            <span className="w-10 h-1.5 rounded bg-slate-900/20 dark:bg-white/25" />
                          </div>
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            {arch.reference}
                          </span>
                        </div>

                        {arch.id === "super_app" && (
                          <div className="space-y-1.5">
                            <div className="flex gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                              <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                              <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                              <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                              <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                            </div>
                            <div className="h-2 rounded bg-slate-900/80 dark:bg-white/80 w-full" />
                          </div>
                        )}

                        {arch.id === "lookbook_feed" && (
                          <div className="flex gap-2 items-end h-10">
                            <div className="flex-1 h-full rounded-lg bg-slate-900/75 dark:bg-slate-800 p-1 flex flex-col justify-end">
                              <span className="w-10 h-1 rounded bg-white/80 mb-0.5" />
                              <span className="w-6 h-1.5 rounded-full bg-white" />
                            </div>
                            <div className="w-8 h-full rounded-lg bg-white/70 dark:bg-slate-900/60" />
                          </div>
                        )}

                        {arch.id === "pro_tech" && (
                          <div className="grid grid-cols-4 gap-1.5 h-10">
                            <div className="col-span-1 rounded bg-white/70 dark:bg-slate-900/60 p-1 space-y-0.5">
                              <span className="block h-1 bg-slate-400/50 rounded" />
                              <span className="block h-1 bg-slate-400/50 rounded" />
                              <span className="block h-1 bg-slate-400/50 rounded" />
                            </div>
                            <div className="col-span-3 grid grid-cols-2 gap-1">
                              <span className="rounded bg-white/85 dark:bg-slate-900/70" />
                              <span className="rounded bg-white/85 dark:bg-slate-900/70" />
                            </div>
                          </div>
                        )}

                        {arch.id === "minimal_capsule" && (
                          <div className="space-y-1">
                            <div className="grid grid-cols-2 gap-1.5 h-6">
                              <span className="rounded bg-white/80 dark:bg-slate-900/60" />
                              <span className="rounded bg-slate-900/15 dark:bg-white/15" />
                            </div>
                            <div className="mx-auto w-20 h-2 rounded-full bg-white/90 dark:bg-slate-900/90 border border-black/10" />
                          </div>
                        )}

                        {arch.id === "netflix" && (
                          <div className="space-y-1">
                            <div className="h-5 rounded bg-slate-900/80 dark:bg-black/70" />
                            <div className="flex gap-1">
                              <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                              <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                              <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                            {arch.badge}
                          </span>
                          <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight whitespace-normal break-words">
                            {arch.title}
                          </h4>
                        </div>
                        {isSelected && (
                          <span className="px-2 py-0.5 bg-blue-600 text-white rounded-md text-[10px] font-black flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>{isTr ? "Aktif" : "Active"}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-normal whitespace-normal break-words">
                      {arch.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: VİTRİN KARUSELLERİ & SIRALAMA (ROWS)                               */}
      {/* ========================================================================= */}
      {activeTab === "rows" && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>{isTr ? "Netflix Yatay Karusel Sıraları" : "Netflix Horizontal Showcase Rows"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr
                    ? "Ana sayfada alt alta dizilen Netflix tarzı yatay kaydırmalı ürün bantlarının başlıklarını ve görünürlüklerini özelleştirin."
                    : "Customize the titles and visibility of Netflix-style horizontal product rows on your homepage."}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Row 1: Bestsellers */}
              <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isTr ? "Çok Satanlar & Popüler Ürünler Sırası" : "Bestsellers & Popular Row"}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {isTr ? "En çok satan ve talep gören ürünleri ilk sırada sergiler." : "Displays top-selling and trending products."}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="🔥 Çok Satanlar & Popüler Ürünler"
                    value={netflixConfig.bestsellers_title || ""}
                    onChange={(e) => updateNetflixConfig({ bestsellers_title: e.target.value })}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={netflixConfig.show_bestsellers_row !== false}
                      onChange={(e) => updateNetflixConfig({ show_bestsellers_row: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
                  </label>
                </div>
              </div>

              {/* Row 2: Featured Collection */}
              <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
                    <Star className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isTr ? "Öne Çıkan Koleksiyon Sırası" : "Featured Collection Row"}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {isTr ? "Öne çıkan etiketi taşıyan veya vitrinde vurgulanan ürünler." : "Products marked as featured or spotlighted."}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="⭐ Öne Çıkan Koleksiyon"
                    value={netflixConfig.featured_title || ""}
                    onChange={(e) => updateNetflixConfig({ featured_title: e.target.value })}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={netflixConfig.show_featured_row !== false}
                      onChange={(e) => updateNetflixConfig({ show_featured_row: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
                  </label>
                </div>
              </div>

              {/* Row 3: Deals & Discounts */}
              <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isTr ? "Fırsatlar & Kampanyalı Ürünler Sırası" : "Deals & Discounts Row"}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {isTr ? "İndirimli veya eski fiyatı olan kampanyalı ürünler." : "Discounted items and special promotion offers."}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="🏷️ Fırsatlar & Kampanyalı Ürünler"
                    value={netflixConfig.discounted_title || ""}
                    onChange={(e) => updateNetflixConfig({ discounted_title: e.target.value })}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={netflixConfig.show_discounted_row !== false}
                      onChange={(e) => updateNetflixConfig({ show_discounted_row: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
                  </label>
                </div>
              </div>

              {/* Row 4: New Arrivals */}
              <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isTr ? "Yeni Gelen Ürünler Sırası" : "New Arrivals Row"}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {isTr ? "En son eklenen yeni ürünleri vitrinde sergiler." : "Displays recently added catalog items."}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="✨ Yeni Gelen Ürünler"
                    value={netflixConfig.new_arrivals_title || ""}
                    onChange={(e) => updateNetflixConfig({ new_arrivals_title: e.target.value })}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={netflixConfig.show_new_arrivals_row !== false}
                      onChange={(e) => updateNetflixConfig({ show_new_arrivals_row: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
                  </label>
                </div>
              </div>

              {/* Row 5: Dynamic Category Rows */}
              <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-xl">
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isTr ? "Otomatik Kategori Sıraları" : "Automatic Category Rows"}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {isTr ? "Mağazanızdaki her ana kategori için ana sayfada otomatik yatay karusel bandı açar." : "Creates separate horizontal rows for each main product category."}
                    </span>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={netflixConfig.show_category_rows !== false}
                    onChange={(e) => updateNetflixConfig({ show_category_rows: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Kategori Sıraları Aktif" : "Active"}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: HERO & BANNER KİŞİSELLEŞTİRME (TÜM TEMALAR)                        */}
      {/* ========================================================================= */}
      {activeTab === "hero" && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{isTr ? "Vitrin Banner & Hero Metinlerini Kişiselleştirme" : "Hero & Banner Text Customization"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr
                    ? "Tüm vitrin temalarındaki üst banner başlığını, etiketini ('Kapsül' vb. yerine kendi sloganınızı), alt açıklamasını ve buton yazısını yönetin."
                    : "Customize top banner badge, headline, subtitle, and button labels across all themes."}
                </p>
              </div>
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.hero_enabled !== false}
                  onChange={(e) => updateNetflixConfig({ hero_enabled: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-black text-slate-800 dark:text-white">{isTr ? "Hero / Banner Aktif" : "Hero Active"}</span>
              </label>
            </div>

            {netflixConfig.hero_enabled !== false && (
              <div className="space-y-4">
                {/* Banner Custom Text Inputs for All Themes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      {isTr ? "Banner Üst Etiketi / Rozet Metni (Opsiyonel)" : "Banner Top Badge Text (Optional)"}
                    </label>
                    <input
                      type="text"
                      value={netflixConfig.hero_badge_text ?? branding?.hero_badge_text ?? ""}
                      onChange={(e) => updateNetflixConfig({ hero_badge_text: e.target.value })}
                      placeholder={isTr ? "Boş bırakılırsa üst etiket gösterilmez (Örn: Yeni Sezon / Özel Seçki)" : "Leave blank to hide top badge"}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                    <span className="text-[10px] text-slate-500 block">
                      {isTr ? "Boş bırakırsanız mağaza adı veya 'Kapsül Koleksiyon' gibi otomatik etiketler basılmaz." : "Leave empty to avoid automatic labels."}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      {isTr ? "Banner Ana Başlığı (Opsiyonel)" : "Banner Main Headline (Optional)"}
                    </label>
                    <input
                      type="text"
                      value={netflixConfig.hero_title ?? branding?.hero_title ?? ""}
                      onChange={(e) => updateNetflixConfig({ hero_title: e.target.value })}
                      placeholder={isTr ? "Boş bırakılırsa öne çıkan ürün adı gösterilir (Mağaza adı tekrarlanmaz)" : "Leave blank to show featured product title"}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                    <span className="text-[10px] text-slate-500 block">
                      {isTr ? "Mağaza adınızın logonun altında tekrar yazılmasını önlemek için özel başlık yazabilir veya boş bırakabilirsiniz." : "Write a custom headline or leave empty."}
                    </span>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      {isTr ? "Banner Alt Açıklama / Slogan Metni (Opsiyonel)" : "Banner Subtitle / Slogan (Optional)"}
                    </label>
                    <input
                      type="text"
                      value={netflixConfig.hero_subtitle ?? netflixConfig.hero_default_description ?? branding?.hero_subtitle ?? ""}
                      onChange={(e) =>
                        updateNetflixConfig({
                          hero_subtitle: e.target.value,
                          hero_default_description: e.target.value,
                        })
                      }
                      placeholder={isTr ? "Boş bırakılırsa sadece ürün açıklaması gösterilir (sabit şablon yazı çıkmaz)" : "Leave blank to hide default template subtitle"}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      {isTr ? "Banner Aksiyon Butonu Yazısı" : "Banner CTA Button Label"}
                    </label>
                    <input
                      type="text"
                      value={netflixConfig.hero_cta_text ?? branding?.hero_cta_text ?? ""}
                      onChange={(e) => updateNetflixConfig({ hero_cta_text: e.target.value })}
                      placeholder={isTr ? "Ürünleri Keşfet" : "Explore Products"}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>{isTr ? "Otomatik Slayt Geçiş Süresi" : "Autoplay Slide Interval"}</span>
                    </label>
                    <select
                      value={netflixConfig.hero_autoplay_interval || 6}
                      onChange={(e) => updateNetflixConfig({ hero_autoplay_interval: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                    >
                      <option value={4}>{isTr ? "4 Saniyede Bir Otomatik Geç" : "4 Seconds (Fast)"}</option>
                      <option value={6}>{isTr ? "6 Saniyede Bir Otomatik Geç (Önerilen)" : "6 Seconds (Recommended)"}</option>
                      <option value={8}>{isTr ? "8 Saniyede Bir Otomatik Geç" : "8 Seconds (Relaxed)"}</option>
                      <option value={10}>{isTr ? "10 Saniyede Bir Otomatik Geç" : "10 Seconds"}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isTr ? "Hero Vurgu Rozetleri" : "Hero Highlight Badges"}</span>
                    </label>
                    <div className="flex items-center h-10 px-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={netflixConfig.show_hero_badges !== false}
                          onChange={(e) => updateNetflixConfig({ show_hero_badges: e.target.checked })}
                          className="w-4 h-4 rounded text-blue-600 accent-blue-600"
                        />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {isTr ? "Öne Çıkan, Çok Satan rozetlerini göster" : "Show Featured & Bestseller badges"}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: TEMA MODU & RENKLER (VISUALS)                                      */}
      {/* ========================================================================= */}
      {activeTab === "visuals" && (
        <div className="space-y-3">
          {/* Lighting Mode */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>{isTr ? "Aydınlatma & Tema Modu (Açık / Koyu Zemin)" : "Lighting & Theme Mode"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr
                    ? "Gap Bilişim gibi beyaz ürün arka planına sahip teknoloji mağazaları için Açık Mod önerilir."
                    : "Light Mode is recommended for stores with white background product photos."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Light Mode */}
              <button
                type="button"
                onClick={() => updateNetflixConfig({ theme_mode: "light" })}
                className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  netflixConfig.theme_mode === "light"
                    ? "bg-amber-50/70 border-amber-400 ring-2 ring-amber-400/20 shadow-xs dark:bg-amber-950/40 dark:border-amber-500"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>{isTr ? "Açık Mod (Light)" : "Light Mode"}</span>
                  </span>
                  {netflixConfig.theme_mode === "light" && <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                </div>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed whitespace-normal break-words">
                  {isTr
                    ? "Temiz beyaz zemin, yüksek kontrast. Beyaz arkaplanlı ürün fotoğraflarıyla kristal netliğinde uyum sağlar."
                    : "Clean light background. Seamless fit for white-backdrop product catalogs."}
                </p>
              </button>

              {/* Dark Mode */}
              <button
                type="button"
                onClick={() => updateNetflixConfig({ theme_mode: "dark" })}
                className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode
                    ? "bg-slate-900 text-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs dark:bg-slate-950"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-black flex items-center gap-1.5 ${
                      netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode
                        ? "text-white"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    <Moon className="w-4 h-4 text-blue-400" />
                    <span>{isTr ? "Koyu Mod (Dark Sinematik)" : "Dark Mode"}</span>
                  </span>
                  {(netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode) && (
                    <Check className="w-4 h-4 text-blue-400" />
                  )}
                </div>
                <p className="text-[10.5px] text-slate-400 leading-relaxed whitespace-normal break-words">
                  {isTr
                    ? "Netflix sinematik gece ambiyansı, antrasit zemin ve neon ışıltılı odak noktaları."
                    : "Cinematic night ambiance with deep dark background and neon glows."}
                </p>
              </button>

              {/* Auto Mode */}
              <button
                type="button"
                onClick={() => updateNetflixConfig({ theme_mode: "auto" })}
                className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  netflixConfig.theme_mode === "auto"
                    ? "bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs dark:bg-indigo-950/40 dark:border-indigo-500"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <RefreshCw className="w-4 h-4 text-indigo-500" />
                    <span>{isTr ? "Sistem / Otomatik (Auto)" : "System Auto"}</span>
                  </span>
                  {netflixConfig.theme_mode === "auto" && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                </div>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed whitespace-normal break-words">
                  {isTr
                    ? "Müşterinin telefon veya bilgisayar işletim sistemi tema tercihiyle tam otomatik senkronize çalışır."
                    : "Automatically syncs with visitor's operating system preferences."}
                </p>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_theme_toggle !== false}
                  onChange={(e) => updateNetflixConfig({ show_theme_toggle: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isTr ? "Web Vitrininde Ziyaretçi Tema Değiştirme (Güneş / Ay) Butonunu Göster" : "Show Theme Toggle (Sun/Moon) on Storefront"}
                </span>
              </label>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {isTr ? "Ziyaretçiler tek tıkla açık/koyu mod geçişi yapabilir." : "Visitors can toggle dark/light mode with 1-click."}
              </span>
            </div>
          </div>

          {/* Curated Netflix Style Presets */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-indigo-500" />
                  <span>{isTr ? "Hazır Netflix Stil & Renk Paketleri" : "Netflix Curated Color Presets"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr ? "Sektörünüze uygun sinematik paleti tek tıkla vitrininize uygulayın." : "Apply ready-to-use color schemes with 1-click."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: "netflix_cyber_blue", title: "Netflix Siber Mavi", desc: "Bilişim & Teknoloji", dot1: "#0f172a", dot2: "#3b82f6" },
                { id: "netflix_luxury_gold", title: "Netflix Asil Altın", desc: "Lüks & Premium Takı", dot1: "#0f172a", dot2: "#f59e0b" },
                { id: "netflix_original", title: "Netflix Orijinal Kırmızı", desc: "Moda, Trend & Dinamik", dot1: "#0f172a", dot2: "#e50914" },
                { id: "netflix_minimal_light", title: "Netflix Minimal Açık", desc: "Temiz Aydınlık Zemin", dot1: "#ffffff", dot2: "#4f46e5" },
              ].map((p) => {
                const isSelected = netflixConfig.preset_name === p.id || netflixConfig.accent_color === p.dot2;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyNetflixPreset(p.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? "ring-2 ring-blue-500 border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.dot1 }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.dot2 }} />
                      </div>
                      {isSelected && (
                        <span className="px-1.5 py-0.5 bg-blue-600 text-white rounded text-[8.5px] font-black uppercase tracking-wider flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" />
                          Aktif
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{p.title}</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5">{p.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Brand & Button Color Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {/* 1. Vurgu (Aksan) Rengi */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  {isTr ? "Vurgu (Aksan) Rengi" : "Accent Color"}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                  <input
                    type="color"
                    value={netflixConfig.accent_color || branding?.accent_color || "#3b82f6"}
                    onChange={(e) => {
                      updateNetflixConfig({ accent_color: e.target.value });
                      onBrandingChange("accent_color", e.target.value);
                    }}
                    className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={netflixConfig.accent_color || branding?.accent_color || "#3b82f6"}
                    onChange={(e) => {
                      updateNetflixConfig({ accent_color: e.target.value });
                      onBrandingChange("accent_color", e.target.value);
                    }}
                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* 2. Ana Marka Rengi */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  {isTr ? "Ana Marka & Atmosfer Rengi" : "Primary Brand Color"}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                  <input
                    type="color"
                    value={netflixConfig.primary_color || branding?.primary_color || "#0f172a"}
                    onChange={(e) => {
                      updateNetflixConfig({ primary_color: e.target.value });
                      onBrandingChange("primary_color", e.target.value);
                    }}
                    className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={netflixConfig.primary_color || branding?.primary_color || "#0f172a"}
                    onChange={(e) => {
                      updateNetflixConfig({ primary_color: e.target.value });
                      onBrandingChange("primary_color", e.target.value);
                    }}
                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* 3. "Sepetim" Buton Rengi */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>{isTr ? "\"Sepetim\" Buton Rengi" : "\"Cart\" Button Color"}</span>
                  {netflixConfig.cart_button_color && (
                    <button
                      type="button"
                      onClick={() => updateNetflixConfig({ cart_button_color: "" })}
                      className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                    >
                      {isTr ? "Varsayılan" : "Default"}
                    </button>
                  )}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                  <input
                    type="color"
                    value={netflixConfig.cart_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ cart_button_color: e.target.value });
                    }}
                    className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={netflixConfig.cart_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ cart_button_color: e.target.value });
                    }}
                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* 4. "İncele" Buton Rengi */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>{isTr ? "\"İncele\" Buton Rengi" : "\"View\" Button Color"}</span>
                  {netflixConfig.inspect_button_color && (
                    <button
                      type="button"
                      onClick={() => updateNetflixConfig({ inspect_button_color: "" })}
                      className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                    >
                      {isTr ? "Varsayılan" : "Default"}
                    </button>
                  )}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                  <input
                    type="color"
                    value={netflixConfig.inspect_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ inspect_button_color: e.target.value });
                    }}
                    className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={netflixConfig.inspect_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ inspect_button_color: e.target.value });
                    }}
                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* 5. "Öne Çıkan" Rozet / Buton Rengi */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>{isTr ? "\"Öne Çıkan\" Buton / Rozet Rengi" : "\"Featured\" Badge Color"}</span>
                  {netflixConfig.featured_badge_color && (
                    <button
                      type="button"
                      onClick={() => updateNetflixConfig({ featured_badge_color: "" })}
                      className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                    >
                      {isTr ? "Varsayılan" : "Default"}
                    </button>
                  )}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                  <input
                    type="color"
                    value={netflixConfig.featured_badge_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ featured_badge_color: e.target.value });
                    }}
                    className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={netflixConfig.featured_badge_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                    onChange={(e) => {
                      updateNetflixConfig({ featured_badge_color: e.target.value });
                    }}
                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* Live Mini Preview of Customized Storefront Buttons */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  {isTr ? "Canlı Buton Önizlemesi" : "Live Button Preview"}
                </label>
                <div
                  className={`rounded-xl p-2 border flex items-center justify-around gap-1.5 min-h-[42px] ${
                    netflixConfig.theme_mode === "light"
                      ? "bg-white border-slate-200 text-slate-900"
                      : "bg-slate-950 border-slate-800 text-white"
                  }`}
                >
                  <span
                    className="px-2 py-0.5 text-white rounded-md font-black text-[9px] uppercase tracking-wider flex items-center gap-1 shadow-xs"
                    style={{
                      backgroundColor:
                        netflixConfig.featured_badge_color ||
                        netflixConfig.accent_color ||
                        branding?.accent_color ||
                        "#2563eb",
                    }}
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    {isTr ? "Öne Çıkan" : "Featured"}
                  </span>

                  <span
                    className="px-2.5 py-1 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-xs"
                    style={{
                      backgroundColor:
                        netflixConfig.inspect_button_color ||
                        netflixConfig.accent_color ||
                        branding?.accent_color ||
                        "#2563eb",
                    }}
                  >
                    {isTr ? "İncele" : "View"}
                  </span>

                  <span
                    className="px-2.5 py-1 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-xs"
                    style={{
                      backgroundColor:
                        netflixConfig.cart_button_color ||
                        netflixConfig.accent_color ||
                        branding?.accent_color ||
                        "#2563eb",
                    }}
                  >
                    <ShoppingBag className="w-3 h-3" />
                    {isTr ? "Sepetim" : "Cart"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: ÜRÜN KARTLARI & SEPET ETKİLEŞİMİ (CARDS)                          */}
      {/* ========================================================================= */}
      {activeTab === "cards" && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
                  <span>{isTr ? "Ürün Kartları & Alışveriş Deneyimi" : "Product Cards & Shopping Experience"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr
                    ? "Karusellerde ve ürün kataloğunda kartların buton, rozet ve animasyon davranışlarını yönetin."
                    : "Configure button, badge, and hover animation behaviors across all product cards."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Hover Zoom */}
              <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.enable_hover_zoom !== false}
                  onChange={(e) => updateNetflixConfig({ enable_hover_zoom: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    {isTr ? "Netflix Hover Zoom Animasyonu" : "Netflix Hover Zoom Animation"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isTr ? "Fare ile kart üzerine gelindiğinde akıcı büyüme ve sinematik gölge efekti." : "Smooth card expansion on hover."}
                  </span>
                </div>
              </label>

              {/* Quick Add Cart */}
              <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_quick_add_cart !== false}
                  onChange={(e) => updateNetflixConfig({ show_quick_add_cart: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    {isTr ? "Hızlı 'Sepete Ekle' Butonu" : "Quick 'Add to Cart' Button"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isTr ? "Müşterilerin detay sayfasına girmeden tek tıkla sepete eklemesini sağlar." : "Allows 1-click cart addition directly on the card."}
                  </span>
                </div>
              </label>

              {/* Stock Badge */}
              <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_stock_badge !== false}
                  onChange={(e) => updateNetflixConfig({ show_stock_badge: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    {isTr ? "Stok Durumu & Adet Rozeti" : "Stock Status & Badge"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isTr ? "Stokta kalan adet veya 'Tükendi' ibaresini kart üzerinde gösterir." : "Displays remaining stock counts or sold out badge."}
                  </span>
                </div>
              </label>

              {/* Old Price Strikethrough */}
              <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_old_price !== false}
                  onChange={(e) => updateNetflixConfig({ show_old_price: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    {isTr ? "Eski Fiyat ve İndirim Vurgusu" : "Old Price Strikethrough"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isTr ? "İndirimli ürünlerde üstü çizili eski fiyatı ve kazancı sergiler." : "Displays original price with strikethrough."}
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: DUYURU ÇUBUĞU (ANNOUNCEMENT)                                       */}
      {/* ========================================================================= */}
      {activeTab === "announcement" && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-rose-500" />
                  <span>{isTr ? "Üst Duyuru & Kampanya Bandı" : "Top Announcement Banner"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  {isTr
                    ? "Web sitenizin en üstünde ziyaretçileri karşılayan duyuru metnini yönetin."
                    : "Manage top banner message for special campaigns or free shipping notices."}
                </p>
              </div>
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_announcement_bar !== false}
                  onChange={(e) => updateNetflixConfig({ show_announcement_bar: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-black text-slate-800 dark:text-white">{isTr ? "Duyuru Bandı Aktif" : "Banner Active"}</span>
              </label>
            </div>

            {netflixConfig.show_announcement_bar !== false && (
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                    {isTr ? "Duyuru / Kampanya Metni *" : "Announcement Text *"}
                  </label>
                  <input
                    type="text"
                    value={netflixConfig.announcement_text || branding?.announcement_text || ""}
                    onChange={(e) => updateNetflixConfig({ announcement_text: e.target.value })}
                    placeholder="Örn: 🚀 Tüm Türkiye'ye 1.000 TL Üzeri Ücretsiz Kargo & Hızlı Teslimat"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                {/* Live Preview of Announcement Bar */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">
                    {isTr ? "Canlı Görünüm Önizlemesi:" : "Live Preview:"}
                  </span>
                  <div
                    className="py-1.5 px-4 text-center text-xs font-bold text-white rounded-lg transition-all shadow-xs"
                    style={{ backgroundColor: netflixConfig.accent_color || branding?.accent_color || "#3b82f6" }}
                  >
                    {netflixConfig.announcement_text || branding?.announcement_text || "🚀 Tüm Türkiye'ye 1.000 TL Üzeri Ücretsiz Kargo & Hızlı Teslimat"}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
