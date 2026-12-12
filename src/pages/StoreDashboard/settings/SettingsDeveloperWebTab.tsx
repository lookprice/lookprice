import React, { useMemo, useState } from "react";
import {
  Check,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  Type,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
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

  const devConfig = useMemo(() => {
    return (
      branding?.developer_web_config ||
      branding?.page_layout_settings?.developer_web_config ||
      {}
    );
  }, [branding]);

  const activeThemeId: DeveloperThemeId =
    devConfig.theme && DEVELOPER_ARCHITECTURAL_THEMES[devConfig.theme as DeveloperThemeId]
      ? (devConfig.theme as DeveloperThemeId)
      : "atoll_signature";

  const customColors: DeveloperCustomColors = useMemo(
    () => resolveDeveloperColors(activeThemeId, devConfig.custom_colors),
    [activeThemeId, devConfig.custom_colors]
  );

  const customCopy: DeveloperCustomCopy = useMemo(
    () => ({
      ...DEFAULT_DEVELOPER_COPY,
      ...(devConfig.custom_copy || {}),
    }),
    [devConfig.custom_copy]
  );

  const sectionVisibility: DeveloperSectionVisibility = useMemo(
    () => ({
      ...DEFAULT_SECTION_VISIBILITY,
      ...(devConfig.section_visibility || {}),
    }),
    [devConfig.section_visibility]
  );

  const heroImageUrl: string =
    devConfig.hero_image_url || branding?.hero_image_url || "/assets/images/atoll_hero_render.jpg";
  const heroSketchUrl: string =
    devConfig.hero_sketch_url || "/assets/images/atoll_hero_sketch.jpg";
  const sketchMorphEnabled: boolean = devConfig.sketch_morph_enabled !== false;
  const sketchCardMorphEnabled: boolean = devConfig.sketch_card_morph_enabled !== false;
  const sketchMorphMode: SketchMorphMode =
    devConfig.sketch_morph_mode === "auto_sketch_filter" ? "auto_sketch_filter" : "dual_image";
  const sketchMorphDuration: number = Number(devConfig.sketch_morph_duration) || 4.5;
  const defaultWebLang: string = devConfig.default_language || "tr";

  const storeSlug = branding?.slug || "atoll-construction";
  const liveSiteUrl = `/s/${storeSlug}`;

  const patchDevConfig = (patch: Record<string, any>) => {
    setBranding((prev: any) => {
      const prevDev =
        prev?.developer_web_config || prev?.page_layout_settings?.developer_web_config || {};
      const nextDev = { ...prevDev, ...patch };
      return {
        ...prev,
        ...(patch.hero_image_url ? { hero_image_url: patch.hero_image_url } : {}),
        developer_web_config: nextDev,
        page_layout_settings: {
          ...(prev?.page_layout_settings || {}),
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
    patchDevConfig({
      custom_colors: {
        ...customColors,
        [key]: val,
      },
    });
  };

  const handleCopyChange = (key: keyof DeveloperCustomCopy, val: string) => {
    patchDevConfig({
      custom_copy: {
        ...customCopy,
        [key]: val,
      },
    });
  };

  const handleToggleSection = (key: keyof DeveloperSectionVisibility) => {
    patchDevConfig({
      section_visibility: {
        ...sectionVisibility,
        [key]: !sectionVisibility[key],
      },
    });
  };

  const handleLocalImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "hero_image_url" | "hero_sketch_url"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      patchDevConfig({ [field]: String(reader.result || "") });
      toast.success("Görsel yüklendi. Yayınlamak için 'Canlı Web Sitesine Kaydet' butonuna basın.");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAllToWeb = async () => {
    setIsSavingConfig(true);
    try {
      const fullNextDevConfig = {
        ...devConfig,
        theme: activeThemeId,
        hero_image_url: heroImageUrl,
        hero_sketch_url: heroSketchUrl,
        sketch_morph_enabled: sketchMorphEnabled,
        sketch_card_morph_enabled: sketchCardMorphEnabled,
        sketch_morph_mode: sketchMorphMode,
        sketch_morph_duration: sketchMorphDuration,
        default_language: defaultWebLang,
        custom_colors: customColors,
        custom_copy: customCopy,
        section_visibility: sectionVisibility,
      };

      const nextBranding = {
        ...branding,
        hero_image_url: heroImageUrl,
        developer_web_config: fullNextDevConfig,
        page_layout_settings: {
          ...(branding?.page_layout_settings || {}),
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

      {/* Section Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-xl border border-slate-200">
        {(
          [
            { id: "colors", label: "Tema & Tüm Renk Paleti", icon: Palette },
            { id: "sketch", label: "Eskizden Gerçeğe Animasyon", icon: Layers },
            { id: "copy", label: "Tüm Web Metinleri & KPI", icon: Type },
            { id: "identity", label: "Logo, Favicon, İletişim & Dil", icon: ImageIcon },
            { id: "sections", label: "Bölüm Aç / Kapat", icon: LayoutGrid },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeEditorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveEditorTab(tab.id)}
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
                <span>Eskizden Gerçeğe (Sketch-to-Reality) Geçiş Motoru</span>
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                GIF sıkıştırması olmadan 4K netliğinde mimari eskizden gerçek projeye geçiş animasyonunu buradan yönetin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-900">Hero Banner Eskiz→Gerçek</span>
                <input
                  type="checkbox"
                  checked={sketchMorphEnabled}
                  onChange={(e) => patchDevConfig({ sketch_morph_enabled: e.target.checked })}
                  className="w-4 h-4 accent-slate-900"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-900">Proje Kartlarında Eskiz Geçişi</span>
                <input
                  type="checkbox"
                  checked={sketchCardMorphEnabled}
                  onChange={(e) => patchDevConfig({ sketch_card_morph_enabled: e.target.checked })}
                  className="w-4 h-4 accent-slate-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Geçiş Modu</label>
                <select
                  value={sketchMorphMode}
                  onChange={(e) => patchDevConfig({ sketch_morph_mode: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  <option value="dual_image">Çift Görsel (Gerçek Eskiz Çizimi → Render)</option>
                  <option value="auto_sketch_filter">Tek Fotoğraftan Otomatik Mimari Eskiz</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Geçiş Döngü Süresi ({sketchMorphDuration} sn)
                </label>
                <input
                  type="range"
                  min={2.5}
                  max={8}
                  step={0.5}
                  value={sketchMorphDuration}
                  onChange={(e) => patchDevConfig({ sketch_morph_duration: Number(e.target.value) })}
                  className="w-full accent-slate-900 mt-2"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Gerçek Proje Fotoğrafı (Render)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={heroImageUrl}
                    onChange={(e) => patchDevConfig({ hero_image_url: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 font-mono text-[11px]"
                  />
                  <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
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
                  Hero Mimari Eskiz Çizimi (Sketch)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={heroSketchUrl}
                    onChange={(e) => patchDevConfig({ hero_sketch_url: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 font-mono text-[11px]"
                  />
                  <label className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLocalImagePick(e, "hero_sketch_url")}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Sketch-to-Reality Motion Sample */}
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-950">Eskiz → Gerçek Geçiş Kontrolü</span>
              <span className="text-[11px] font-mono text-slate-500">
                {sketchMorphEnabled ? `${sketchMorphDuration}sn Döngü Aktif` : "Animasyon Kapalı"}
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
              <label className="block font-semibold text-slate-700 mb-1">Portföy Bölümü Başlığı</label>
              <input
                value={customCopy.portfolio_heading}
                onChange={(e) => handleCopyChange("portfolio_heading", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İletişim & VIP Form Başlığı</label>
              <input
                value={customCopy.contact_title}
                onChange={(e) => handleCopyChange("contact_title", e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Alt Bilgi (Footer) Sloganı</label>
              <input
                value={customCopy.footer_tagline}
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
