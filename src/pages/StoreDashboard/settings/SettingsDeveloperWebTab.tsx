import React, { useMemo, useState } from "react";
import {
  Check,
  ExternalLink,
  Facebook,
  Globe,
  Image as ImageIcon,
  Instagram,
  Layers,
  LayoutGrid,
  Linkedin,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Share2,
  Sliders,
  Twitter,
  Type,
  Upload,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import {
  DEFAULT_DEVELOPER_COPY,
  DEFAULT_SECTION_VISIBILITY,
  DEVELOPER_ARCHITECTURAL_THEMES,
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperSectionVisibility,
  DeveloperThemeId,
  resolveDeveloperColors,
} from "../../../components/developer/layout/developerThemesAndHelpers";
import { SketchMorphMode, SketchToRealityImage } from "../../../components/developer/layout/SketchToRealityImage";
import { PANEL_THEME_PRESETS } from "../dashboard/panelTheme";

interface SettingsDeveloperWebTabProps {
  branding: any;
  setBranding: React.Dispatch<React.SetStateAction<any>>;
  currentStoreId: number | null;
  onSaveBranding: (e?: any, overrideBranding?: any) => Promise<void> | void;
  savingBranding?: boolean;
  onLogoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const COLOR_FIELD_LABELS: Array<{ key: keyof DeveloperCustomColors; label: string; group: "surface" | "text" | "cta" }> = [
  { key: "canvas_bg", label: "Sayfa Arka Planı", group: "surface" },
  { key: "surface_bg", label: "Bölüm / Bant Rengi", group: "surface" },
  { key: "card_bg", label: "Proje Kartı Rengi", group: "surface" },
  { key: "hero_overlay_bg", label: "Hero Karartma Tonu", group: "surface" },
  { key: "heading_color", label: "Ana Başlık Rengi", group: "text" },
  { key: "body_color", label: "Gövde Metin Rengi", group: "text" },
  { key: "muted_color", label: "Alt Metin / Etiket Rengi", group: "text" },
  { key: "hero_text_color", label: "Hero Başlık & Metin", group: "text" },
  { key: "accent_color", label: "Marka Vurgu Rengi", group: "cta" },
  { key: "hero_accent_color", label: "Hero Vurgu Rengi", group: "cta" },
  { key: "button_bg", label: "Buton Arka Planı", group: "cta" },
  { key: "button_text", label: "Buton Metin Rengi", group: "cta" },
];

export const SettingsDeveloperWebTab: React.FC<SettingsDeveloperWebTabProps> = ({
  branding,
  setBranding,
  currentStoreId,
  onSaveBranding,
  savingBranding,
  onLogoUpload,
  onFaviconUpload,
}) => {
  const [activeEditorTab, setActiveEditorTab] = useState<
    "identity" | "colors" | "sketch" | "copy" | "sections"
  >("colors");
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const parseJsonObj = (raw: any): Record<string, any> => {
    if (!raw) return {};
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }
    return typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  };

  const devConfig = useMemo(() => {
    const fromTop = parseJsonObj(branding?.developer_web_config);
    if (Object.keys(fromTop).length > 0) return fromTop;
    const fromPls = parseJsonObj(branding?.page_layout_settings);
    return parseJsonObj(fromPls?.developer_web_config);
  }, [branding?.developer_web_config, branding?.page_layout_settings]);

  const activeThemeId: DeveloperThemeId =
    devConfig.theme && DEVELOPER_ARCHITECTURAL_THEMES[devConfig.theme as DeveloperThemeId]
      ? (devConfig.theme as DeveloperThemeId)
      : "atoll_signature";

  const activePanelThemeId: string =
    branding?.panel_theme || devConfig.panel_theme || activeThemeId || "atoll_signature";

  const customColors: DeveloperCustomColors = useMemo(
    () => resolveDeveloperColors(activeThemeId, devConfig.custom_colors),
    [activeThemeId, devConfig.custom_colors]
  );

  const customCopy: DeveloperCustomCopy = useMemo(
    () => ({
      ...DEFAULT_DEVELOPER_COPY,
      ...parseJsonObj(devConfig.custom_copy),
    }),
    [devConfig.custom_copy]
  );

  const socialLinks = useMemo(() => {
    const devSoc = parseJsonObj(devConfig.social_links);
    const brSoc = parseJsonObj(branding?.social_media);
    return {
      instagram: branding?.instagram_url ?? brSoc.instagram ?? devSoc.instagram ?? "",
      facebook: branding?.facebook_url ?? brSoc.facebook ?? devSoc.facebook ?? "",
      youtube: branding?.youtube_url ?? brSoc.youtube ?? devSoc.youtube ?? "",
      linkedin: branding?.linkedin_url ?? brSoc.linkedin ?? devSoc.linkedin ?? "",
      twitter: branding?.twitter_url ?? brSoc.twitter ?? devSoc.twitter ?? "",
      tiktok: branding?.tiktok_url ?? brSoc.tiktok ?? devSoc.tiktok ?? "",
    };
  }, [
    branding?.instagram_url,
    branding?.facebook_url,
    branding?.youtube_url,
    branding?.linkedin_url,
    branding?.twitter_url,
    branding?.tiktok_url,
    branding?.social_media,
    devConfig.social_links,
  ]);

  const sectionVisibility: DeveloperSectionVisibility = useMemo(
    () => ({
      ...DEFAULT_SECTION_VISIBILITY,
      ...parseJsonObj(devConfig.section_visibility),
    }),
    [devConfig.section_visibility]
  );

  const [uploadingAssetField, setUploadingAssetField] = useState<
    "hero_image_url" | "hero_sketch_url" | null
  >(null);

  const resolvedSlugLower = String(
    branding?.slug ||
      branding?.parent_slug ||
      (typeof window !== "undefined"
        ? window.location.pathname.match(/\/dashboard\/([^/?#]+)/)?.[1] || ""
        : "")
  ).toLowerCase();
  const isAtollSketchTemplate =
    resolvedSlugLower === "atoll-construction" || devConfig.website_template === "atoll_sketch";

  const heroImageUrl: string =
    devConfig.hero_image_url || branding?.hero_image_url || "/assets/images/atoll_hero_render.jpg";
  const heroSketchUrl: string =
    devConfig.hero_sketch_url || "/assets/images/atoll_hero_sketch.jpg";
  const sketchMorphEnabled: boolean =
    isAtollSketchTemplate && devConfig.sketch_morph_enabled !== false;
  const sketchCardMorphEnabled: boolean =
    isAtollSketchTemplate && devConfig.sketch_card_morph_enabled === true;
  const heroAutoPlayEnabled: boolean = devConfig.hero_autoplay_enabled !== false;
  const sketchMorphMode: SketchMorphMode =
    devConfig.sketch_morph_mode === "dual_image"
      ? "dual_image"
      : devConfig.sketch_morph_mode === "auto_sketch_filter"
      ? "auto_sketch_filter"
      : "contour_pencil_auto";
  const sketchMorphDuration: number = Number(devConfig.sketch_morph_duration) || 4.0;
  const heroSlideDuration: number = Number(devConfig.hero_slide_duration) || 4.5;
  const defaultWebLang: string = devConfig.default_language || "tr";

  const storeSlug = branding?.slug || "atoll-construction";
  const liveSiteUrl = `/s/${storeSlug}`;

  const patchDevConfig = (patchOrUpdater: Record<string, any> | ((prevDev: Record<string, any>) => Record<string, any>)) => {
    setBranding((prev: any) => {
      const prevPls = parseJsonObj(prev?.page_layout_settings);
      const prevTopDev = parseJsonObj(prev?.developer_web_config);
      const prevDev =
        Object.keys(prevTopDev).length > 0
          ? prevTopDev
          : parseJsonObj(prevPls?.developer_web_config);
      const patch =
        typeof patchOrUpdater === "function" ? patchOrUpdater(prevDev) : patchOrUpdater;
      const nextDev = { ...prevDev, ...patch };
      return {
        ...prev,
        ...(patch.hero_image_url ? { hero_image_url: patch.hero_image_url } : {}),
        developer_web_config: nextDev,
        page_layout_settings: {
          ...prevPls,
          developer_web_config: nextDev,
        },
      };
    });
  };

  const handleSelectTheme = (themeId: DeveloperThemeId) => {
    const themeMeta = DEVELOPER_ARCHITECTURAL_THEMES[themeId];
    patchDevConfig({
      theme: themeId,
      custom_colors: { ...themeMeta.defaultColors },
    });
  };

  const handleColorChange = (key: keyof DeveloperCustomColors, val: string) => {
    patchDevConfig((prevDev) => ({
      custom_colors: {
        ...resolveDeveloperColors(activeThemeId, prevDev.custom_colors),
        [key]: val,
      },
    }));
  };

  const handleCopyChange = (key: keyof DeveloperCustomCopy, val: string) => {
    patchDevConfig((prevDev) => ({
      custom_copy: {
        ...DEFAULT_DEVELOPER_COPY,
        ...parseJsonObj(prevDev.custom_copy),
        [key]: val,
      },
    }));
  };

  const handleSocialChange = (
    key: "instagram" | "facebook" | "youtube" | "linkedin" | "twitter" | "tiktok",
    val: string
  ) => {
    const topField = `${key}_url`;
    setBranding((prev: any) => {
      const prevPls = parseJsonObj(prev?.page_layout_settings);
      const prevTopDev = parseJsonObj(prev?.developer_web_config);
      const prevDev =
        Object.keys(prevTopDev).length > 0
          ? prevTopDev
          : parseJsonObj(prevPls?.developer_web_config);
      const nextSocial = {
        ...parseJsonObj(prevDev.social_links),
        ...parseJsonObj(prev?.social_media),
        [key]: val,
      };
      const nextDev = {
        ...prevDev,
        social_links: nextSocial,
      };
      return {
        ...prev,
        [topField]: val,
        social_media: {
          ...parseJsonObj(prev?.social_media),
          [key]: val,
        },
        developer_web_config: nextDev,
        page_layout_settings: {
          ...prevPls,
          developer_web_config: nextDev,
        },
      };
    });
  };

  const handleToggleSection = (key: keyof DeveloperSectionVisibility) => {
    patchDevConfig((prevDev) => {
      const curSec = {
        ...DEFAULT_SECTION_VISIBILITY,
        ...parseJsonObj(prevDev.section_visibility),
      };
      return {
        section_visibility: {
          ...curSec,
          [key]: !curSec[key],
        },
      };
    });
  };

  const handleLocalImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "hero_image_url" | "hero_sketch_url"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAssetField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await api.uploadFile(fd);
      if (upRes?.url) {
        const extraPatch =
          field === "hero_sketch_url" ? { sketch_morph_mode: "dual_image" as SketchMorphMode } : {};
        patchDevConfig({ [field]: upRes.url, ...extraPatch });
        toast.success(
          field === "hero_sketch_url"
            ? "Özel eskiz dosyası yüklendi (Çift Mod otomatik seçildi). Yayınlamak için 'Canlı Web Sitesine Kaydet' butonuna basın."
            : "Görsel yüklendi. Yayınlamak için 'Canlı Web Sitesine Kaydet' butonuna basın."
        );
        return;
      }
    } catch {
      // Fallback below for tiny images if upload route unavailable
    } finally {
      setUploadingAssetField(null);
      e.target.value = "";
    }

    if (file.type.startsWith("image/") && file.size <= 2 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        patchDevConfig({
          [field]: String(reader.result || ""),
          ...(field === "hero_sketch_url" ? { sketch_morph_mode: "dual_image" } : {}),
        });
        toast.success("Görsel yüklendi. Yayınlamak için 'Canlı Web Sitesine Kaydet' butonuna basın.");
      };
      reader.readAsDataURL(file);
    } else {
      toast.error("Dosya yüklenemedi. Lütfen tekrar deneyin.");
    }
  };

  const handleSaveAllToWeb = async () => {
    setIsSavingConfig(true);
    try {
      const resolvedOfficeAddr =
        customCopy.office_address ?? branding?.address ?? DEFAULT_DEVELOPER_COPY.office_address;
      const syncedCustomCopy = {
        ...customCopy,
        office_title: customCopy.office_title ?? DEFAULT_DEVELOPER_COPY.office_title,
        office_address: resolvedOfficeAddr,
      };

      const fullNextDevConfig = {
        ...devConfig,
        theme: activeThemeId,
        panel_theme: activePanelThemeId,
        hero_image_url: heroImageUrl,
        hero_sketch_url: heroSketchUrl,
        sketch_morph_enabled: sketchMorphEnabled,
        sketch_card_morph_enabled: sketchCardMorphEnabled,
        hero_autoplay_enabled: heroAutoPlayEnabled,
        sketch_morph_mode: sketchMorphMode,
        sketch_morph_duration: sketchMorphDuration,
        hero_slide_duration: heroSlideDuration,
        default_language: defaultWebLang,
        custom_colors: customColors,
        custom_copy: syncedCustomCopy,
        social_links: socialLinks,
        section_visibility: sectionVisibility,
      };

      const nextBranding = {
        ...branding,
        address: resolvedOfficeAddr,
        panel_theme: activePanelThemeId,
        hero_image_url: heroImageUrl,
        instagram_url: socialLinks.instagram,
        facebook_url: socialLinks.facebook,
        youtube_url: socialLinks.youtube,
        linkedin_url: socialLinks.linkedin,
        twitter_url: socialLinks.twitter,
        tiktok_url: socialLinks.tiktok,
        social_media: {
          ...parseJsonObj(branding?.social_media),
          ...socialLinks,
        },
        developer_web_config: fullNextDevConfig,
        page_layout_settings: {
          ...parseJsonObj(branding?.page_layout_settings),
          developer_web_config: fullNextDevConfig,
        },
      };

      const token = localStorage.getItem("token");
      if (currentStoreId) {
        const res = await fetch("/api/developer-projects/save-web-config", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            store_id: currentStoreId,
            developer_web_config: fullNextDevConfig,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Web yapılandırması kaydedilemedi.");
        }
      }

      await onSaveBranding(undefined, nextBranding);
      toast.success("Tüm renkler, metinler, logo ve Eskiz→Gerçek ayarları canlı web sitesine anında yayınlandı!");
    } catch (err: any) {
      toast.error(err.message || "Kaydetme hatası oluştu.");
    } finally {
      setIsSavingConfig(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar — No Useless Preview Modal; Direct Live Web Link & Save */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#B8924A]" />
            <span>Web Vitrini Tam Kontrol Merkezi (100% Panel → Canlı Web)</span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Logo, tüm sayfa & metin renkleri, Eskiz→Gerçek mimari geçiş animasyonu ve tüm başlıkları buradan yönetin; değişiklikler anında canlı sitenize yansır.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={liveSiteUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-semibold flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Canlı Web Sitesini Aç ({liveSiteUrl})</span>
          </a>
          <button
            type="button"
            onClick={handleSaveAllToWeb}
            disabled={isSavingConfig || savingBranding}
            className="px-4 py-2 rounded-lg bg-[#101926] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5 text-[#D8B46A]" />
            <span>{isSavingConfig || savingBranding ? "Yayınlanıyor..." : "Canlı Web Sitesine Kaydet"}</span>
          </button>
        </div>
      </div>

      {/* Section Navigation (Mobile Collapsible Select + Desktop Tabs) */}
      {(() => {
        const navTabs = (
          [
            { id: "colors", label: "Tema & Tüm Renk Paleti", icon: Palette },
            ...(isAtollSketchTemplate
              ? [{ id: "sketch", label: "Eskizden Gerçeğe Animasyon", icon: Layers }]
              : []),
            { id: "copy", label: "Tüm Web Metinleri & KPI", icon: Type },
            { id: "identity", label: "Logo, Favicon, İletişim & Dil", icon: ImageIcon },
            { id: "sections", label: "Bölüm Aç / Kapat", icon: LayoutGrid },
          ] as const
        );
        return (
          <div className="bg-white p-2 rounded-xl border border-slate-200">
            <div className="md:hidden">
              <select
                value={activeEditorTab}
                onChange={(e) => setActiveEditorTab(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900 outline-none"
              >
                {navTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="hidden md:flex flex-wrap items-center gap-1.5">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeEditorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveEditorTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TAB 1: THEME PRESETS & GRANULAR PER-ELEMENT COLOR PICKERS */}
      {activeEditorTab === "colors" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950">1. Kurumsal Mimari Tema Paleti</h3>
              <button
                type="button"
                onClick={() => handleSelectTheme(activeThemeId)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Seçili Temanın Varsayılan Renklerine Sıfırla</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              {(Object.keys(DEVELOPER_ARCHITECTURAL_THEMES) as DeveloperThemeId[]).map((tid) => {
                const t = DEVELOPER_ARCHITECTURAL_THEMES[tid];
                const selected = activeThemeId === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => handleSelectTheme(tid)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      selected
                        ? "border-slate-900 ring-2 ring-slate-900/15 bg-slate-50"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: t.defaultColors.canvas_bg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: t.defaultColors.button_bg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: t.defaultColors.accent_color }}
                        />
                      </div>
                      {selected && <Check className="w-4 h-4 text-slate-950" />}
                    </div>
                    <div className="text-xs font-bold text-slate-950 leading-snug">{t.name}</div>
                    <div className="text-[10px] text-slate-500 mt-1 line-clamp-2">{t.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                Yönetim Paneli Kurumsal Renk Uyumu (Firmaya Özel Panel)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Her firma yönetim panelinin üst çubuk, sol menü ve vurgu renklerini kendi web sitesiyle birebir uyumlu hale getirebilir.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {Object.values(PANEL_THEME_PRESETS).map((preset) => {
                const isSelected = activePanelThemeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setBranding((prev: any) => ({
                        ...prev,
                        panel_theme: preset.id,
                      }));
                      patchDevConfig({ panel_theme: preset.id });
                    }}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? "border-slate-900 ring-2 ring-slate-900/15 bg-slate-50"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.canvasBg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.primaryBg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-slate-950" />}
                    </div>
                    <div className="text-xs font-bold text-slate-950 leading-snug">{preset.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                2. Her Metin, Yüzey ve Buton İçin Sınırsız Renk Kontrolü
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                İsterseniz Atoll İmza Paletini koruyun, isterseniz her başlık, paragraf, arka plan ve butonun rengini tek tek seçin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COLOR_FIELD_LABELS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{item.label}</div>
                    <div className="text-[10px] font-mono text-slate-500 uppercase">
                      {customColors[item.key]}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="color"
                      value={customColors[item.key]}
                      onChange={(e) => handleColorChange(item.key, e.target.value)}
                      className="w-8 h-8 rounded cursor-pointer border border-slate-300 bg-white p-0.5"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Compact Palette Swatch Strip */}
            <div
              className="rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: customColors.canvas_bg,
                borderColor: `${customColors.accent_color}40`,
              }}
            >
              <div>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: customColors.accent_color }}
                >
                  RENK KONTRASTI ÖRNEĞİ
                </div>
                <div className="text-base font-bold mt-0.5" style={{ color: customColors.heading_color }}>
                  {customCopy.hero_title || branding?.store_name || "Atoll Development"}
                </div>
                <div className="text-xs mt-0.5" style={{ color: customColors.body_color }}>
                  Gövde metin rengi ve{" "}
                  <span style={{ color: customColors.muted_color }}>alt açıklama etiketi</span> canlı web sitenizde bu kontrastla görünür.
                </div>
              </div>
              <span
                className="px-4 py-2 rounded-lg text-xs font-bold"
                style={{
                  backgroundColor: customColors.button_bg,
                  color: customColors.button_text,
                }}
              >
                {customCopy.hero_cta_primary}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SKETCH-TO-REALITY ANIMATION CONTROLS */}
      {activeEditorTab === "sketch" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#B8924A]" />
                <span>Eskiz Çizimi & Sıralı Proje Banner Motoru</span>
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Her proje sırayla (01 → 08) kıvrımlardan kalem çizimiyle belirip gerçek görünümüne geçer. İsterseniz dışarıdan özel eskiz (GIF / Video MP4-WebM / SVG / PNG) yükleyebilirsiniz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-900">Hero Eskiz→Gerçek</span>
                <input
                  type="checkbox"
                  checked={sketchMorphEnabled}
                  onChange={(e) => patchDevConfig({ sketch_morph_enabled: e.target.checked })}
                  className="w-4 h-4 accent-slate-900 shrink-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer" title="Hız için varsayılan kapalıdır; yalnızca Banner eskiz animasyonu önerilir.">
                <span className="font-semibold text-slate-900">Portföy Kartı Eskizi (Opsiyonel)</span>
                <input
                  type="checkbox"
                  checked={sketchCardMorphEnabled}
                  onChange={(e) => patchDevConfig({ sketch_card_morph_enabled: e.target.checked })}
                  className="w-4 h-4 accent-slate-900 shrink-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-900">Sıralı Proje Gezintisi</span>
                <input
                  type="checkbox"
                  checked={heroAutoPlayEnabled}
                  onChange={(e) => patchDevConfig({ hero_autoplay_enabled: e.target.checked })}
                  className="w-4 h-4 accent-slate-900 shrink-0"
                />
              </label>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Eskiz Çizim Modu</label>
                <select
                  value={sketchMorphMode}
                  onChange={(e) => patchDevConfig({ sketch_morph_mode: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 font-medium"
                >
                  <option value="contour_pencil_auto">
                    Canlı Kıvrım & Kalem Çizimi (Her Projenin Kendi Fotoğrafından Otomatik)
                  </option>
                  <option value="dual_image">
                    Dışarıdan Özel Eskiz Dosyası (GIF / MP4-WebM Video / SVG / PNG) → Render
                  </option>
                  <option value="auto_sketch_filter">
                    Klasik Monokrom Mimari Eskiz Filtresi
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-800">
                      Eskiz Çizim Süresi
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1.5}
                        max={15}
                        step={0.5}
                        value={sketchMorphDuration}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!isNaN(v)) {
                            patchDevConfig({ sketch_morph_duration: Math.min(15, Math.max(1.5, v)) });
                          }
                        }}
                        className="w-14 px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-right font-bold"
                      />
                      <span className="text-slate-500 font-mono">sn</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={15}
                    step={0.5}
                    value={sketchMorphDuration}
                    onChange={(e) =>
                      patchDevConfig({ sketch_morph_duration: Number(e.target.value) })
                    }
                    className="w-full accent-slate-900"
                  />
                </div>

                <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-800">
                      Fotoğraf & Proje Geçişi
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1.5}
                        max={20}
                        step={0.5}
                        value={heroSlideDuration}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!isNaN(v)) {
                            patchDevConfig({ hero_slide_duration: Math.min(20, Math.max(1.5, v)) });
                          }
                        }}
                        className="w-14 px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-right font-bold"
                      />
                      <span className="text-slate-500 font-mono">sn</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={20}
                    step={0.5}
                    value={heroSlideDuration}
                    onChange={(e) =>
                      patchDevConfig({ hero_slide_duration: Number(e.target.value) })
                    }
                    className="w-full accent-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Varsayılan Hero Fotoğrafı (Portföy Boşsa Kullanılır)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={heroImageUrl}
                    onChange={(e) => patchDevConfig({ hero_image_url: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 font-mono text-[11px]"
                  />
                  <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer flex items-center gap-1 shrink-0">
                    {uploadingAssetField === "hero_image_url" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLocalImagePick(e, "hero_image_url")}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Dışarıdan Özel Eskiz Çalışması Yükle (GIF / MP4-WebM Video / SVG / PNG-JPG)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={heroSketchUrl}
                    onChange={(e) => patchDevConfig({ hero_sketch_url: e.target.value })}
                    placeholder="Örn: /api/storage/eskiz-animasyon.mp4 veya .gif / .png"
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 font-mono text-[11px]"
                  />
                  <label className="px-3 py-1.5 rounded-lg bg-[#B8924A] text-slate-950 font-semibold cursor-pointer flex items-center gap-1 shrink-0">
                    {uploadingAssetField === "hero_sketch_url" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Eskiz Yükle</span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,.gif,.svg"
                      onChange={(e) => handleLocalImagePick(e, "hero_sketch_url")}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  İpucu: Her projeye özel ayrı eskiz çizimi/videosu yüklemek için Portföy & Projeler → Projeyi Düzenle ekranındaki <strong>Eskiz Yükle</strong> butonunu da kullanabilirsiniz.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Live Sketch-to-Reality Motion Sample */}
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-950">Eskiz → Gerçek Çizim Akışı</span>
              <span className="text-[11px] font-mono text-slate-500">
                {sketchMorphEnabled
                  ? `Eskiz ${sketchMorphDuration}sn · Fotoğraf ${heroSlideDuration}sn`
                  : "Animasyon Kapalı"}
              </span>
            </div>
            <div className="aspect-video rounded-xl overflow-hidden border border-slate-200">
              <SketchToRealityImage
                renderSrc={heroImageUrl}
                sketchSrc={heroSketchUrl}
                alt="Hero Eskizden Gerçeğe"
                enabled={sketchMorphEnabled}
                mode={sketchMorphMode}
                durationSec={sketchMorphDuration}
                showInteractiveToggle={true}
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ALL WEBSITE TEXT & KPI COPY EDITOR */}
      {activeEditorTab === "copy" && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-950">Web Sitesi Tüm Metinleri & Güven KPI Kartları</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Web sitenizdeki her başlık, alt metin, buton adı ve 4 adet güven istatistik kutusu buradan serbestçe değiştirilebilir.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Üst Bölge / Konum Şeridi</label>
              <input
                value={customCopy.header_badge}
                onChange={(e) => handleCopyChange("header_badge", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hero Üst Etiketi (Eyebrow)</label>
              <input
                value={customCopy.hero_eyebrow}
                onChange={(e) => handleCopyChange("hero_eyebrow", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hero Ana Başlık (Boşsa Firma Adı Kullanılır)</label>
              <input
                value={customCopy.hero_title}
                onChange={(e) => handleCopyChange("hero_title", e.target.value)}
                placeholder={branding?.store_name || "Atoll Development"}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Birincil Buton</label>
                <input
                  value={customCopy.hero_cta_primary}
                  onChange={(e) => handleCopyChange("hero_cta_primary", e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">İkincil Buton</label>
                <input
                  value={customCopy.hero_cta_secondary}
                  onChange={(e) => handleCopyChange("hero_cta_secondary", e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Hero Alt Açıklama Paragrafı</label>
              <textarea
                rows={2}
                value={customCopy.hero_subtitle}
                onChange={(e) => handleCopyChange("hero_subtitle", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="font-bold text-slate-900">4 Adet Güven KPI İstatistik Kutusu</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(
                [
                  { vk: "kpi_1_value", lk: "kpi_1_label", ph: "8" },
                  { vk: "kpi_2_value", lk: "kpi_2_label", ph: "420+" },
                  { vk: "kpi_3_value", lk: "kpi_3_label", ph: "%0" },
                  { vk: "kpi_4_value", lk: "kpi_4_label", ph: "£89.000" },
                ] as const
              ).map((k, idx) => (
                <div key={k.vk} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">KPI #{idx + 1}</div>
                  <input
                    value={customCopy[k.vk]}
                    onChange={(e) => handleCopyChange(k.vk, e.target.value)}
                    placeholder={`Değer (örn: ${k.ph})`}
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900 font-mono font-bold"
                  />
                  <input
                    value={customCopy[k.lk]}
                    onChange={(e) => handleCopyChange(k.lk, e.target.value)}
                    placeholder="Etiket açıklaması"
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-700"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Portföy Üst Etiketi (Eyebrow)</label>
              <input
                value={customCopy.portfolio_eyebrow ?? ""}
                onChange={(e) => handleCopyChange("portfolio_eyebrow", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Portföy Bölümü Başlığı</label>
              <input
                value={customCopy.portfolio_heading ?? ""}
                onChange={(e) => handleCopyChange("portfolio_heading", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Yaşam & Kıyı Standartları Başlığı</label>
              <input
                value={customCopy.lifestyle_heading ?? ""}
                onChange={(e) => handleCopyChange("lifestyle_heading", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İletişim & VIP Form Başlığı</label>
              <input
                value={customCopy.contact_title ?? ""}
                onChange={(e) => handleCopyChange("contact_title", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">İletişim & VIP Form Alt Açıklaması</label>
              <input
                value={customCopy.contact_subtitle ?? ""}
                onChange={(e) => handleCopyChange("contact_subtitle", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Satış Ofisi Başlığı (Web Sitesinde Görünür)</label>
              <input
                value={customCopy.office_title ?? ""}
                onChange={(e) => handleCopyChange("office_title", e.target.value)}
                placeholder="Merkez Satış Ofisi"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Merkez Satış Ofisi Adresi (Web Sitesinde Görünür)</label>
              <input
                value={customCopy.office_address ?? branding?.address ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  handleCopyChange("office_address", val);
                  setBranding((prev: any) => ({ ...prev, address: val }));
                }}
                placeholder="Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Alt Bilgi (Footer) Sloganı</label>
              <input
                value={customCopy.footer_tagline ?? ""}
                onChange={(e) => handleCopyChange("footer_tagline", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LOGO, FAVICON, CONTACT & DEFAULT LANGUAGE */}
      {activeEditorTab === "identity" && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-950">Kurumsal Logo, Favicon, İletişim & Web Dili</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-16 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden p-1">
                  {branding?.logo_url ? (
                    <img src={branding.logo_url} alt="Logo" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-slate-400">Logo Yok</span>
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900">Firma Logosu</div>
                  <div className="text-[11px] text-slate-500">Web sitesi üst barında otomatik görünür</div>
                </div>
              </div>
              {onLogoUpload && (
                <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer shrink-0">
                  Logo Yükle
                  <input type="file" accept="image/*" onChange={onLogoUpload} className="hidden" />
                </label>
              )}
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden p-1">
                  {branding?.favicon_url ? (
                    <img src={branding.favicon_url} alt="Favicon" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-slate-400">İkon</span>
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900">Tarayıcı Sekme İkonu (Favicon)</div>
                  <div className="text-[11px] text-slate-500">PNG veya SVG 64x64 önerilir</div>
                </div>
              </div>
              {onFaviconUpload && (
                <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer shrink-0">
                  Favicon Yükle
                  <input type="file" accept="image/*" onChange={onFaviconUpload} className="hidden" />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kurumsal Firma Adı</label>
              <input
                value={branding?.store_name || branding?.name || ""}
                onChange={(e) =>
                  setBranding((prev: any) => ({ ...prev, store_name: e.target.value, name: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Telefon</label>
              <input
                value={branding?.phone || ""}
                onChange={(e) => setBranding((prev: any) => ({ ...prev, phone: e.target.value }))}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">WhatsApp Hattı</label>
              <input
                value={branding?.whatsapp_number || ""}
                onChange={(e) => setBranding((prev: any) => ({ ...prev, whatsapp_number: e.target.value }))}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Web Varsayılan Dili</label>
              <select
                value={defaultWebLang}
                onChange={(e) => patchDevConfig({ default_language: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 bg-white"
              >
                <option value="tr">Türkçe (TR)</option>
                <option value="en">English (EN)</option>
                <option value="ru">Русский (RU)</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block font-semibold text-slate-700 mb-1">Merkez Satış Ofisi Adresi (Canlı Web İletişim Alanı)</label>
              <input
                value={customCopy.office_address ?? branding?.address ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  handleCopyChange("office_address", val);
                  setBranding((prev: any) => ({ ...prev, address: val }));
                }}
                placeholder="Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <Share2 className="w-4 h-4 text-[#B8924A]" />
                <span>Kurumsal Sosyal Medya Linkleri</span>
              </div>
              <span className="text-[11px] text-slate-500">Web sitesi İletişim & Footer alanında tıklanabilir görünür</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(
                [
                  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/atolldevelopment", Icon: Instagram, color: "text-pink-600" },
                  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/atolldevelopment", Icon: Facebook, color: "text-blue-600" },
                  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@atolldevelopment", Icon: Youtube, color: "text-red-600" },
                  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/atoll-development", Icon: Linkedin, color: "text-sky-700" },
                  { key: "twitter", label: "X / Twitter", placeholder: "https://x.com/atolldevelopment", Icon: Twitter, color: "text-slate-800" },
                  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@atolldevelopment", Icon: Globe, color: "text-emerald-700" },
                ] as const
              ).map(({ key, label, placeholder, Icon, color }) => (
                <div key={key} className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                    <span>{label}</span>
                  </label>
                  <input
                    type="text"
                    value={socialLinks[key]}
                    onChange={(e) => handleSocialChange(key, e.target.value)}
                    placeholder={placeholder}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SECTION VISIBILITY TOGGLES */}
      {activeEditorTab === "sections" && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-950">Web Sitesi Bölüm Görünürlüğü</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                { key: "show_kpi_bar", label: "Hero Altı 4'lü Güven KPI Şeridi" },
                { key: "show_unit_matrix", label: "Canlı Kapı No & Müsaitlik Matrisi" },
                { key: "show_payment_calculator", label: "İnteraktif Ödeme Planı & KDV Simülatörü" },
                { key: "show_lifestyle_section", label: "Yaşam, Konum & Yatırım Getirisi Bölümü" },
                { key: "show_lead_form", label: "VIP Yatırımcı İletişim Formu" },
                { key: "show_b2b_agency_link", label: "Üst Barda 'Emlakçı B2B Portalı' Giriş Linki" },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
              >
                <span className="font-semibold text-slate-900">{item.label}</span>
                <input
                  type="checkbox"
                  checked={sectionVisibility[item.key]}
                  onChange={() => handleToggleSection(item.key)}
                  className="w-4 h-4 accent-slate-900"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
