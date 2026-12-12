import React from "react";
import {
  Sparkles,
  Plus,
  Trash2,
  Upload,
  Layers,
  Palette,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
} from "lucide-react";
import {
  CorporateWebsiteConfig,
  CorporateServiceItem,
} from "../../../components/ModernCorporateWebsiteLayout";
import { StudioImageUploadHandler } from "./studioConfigHelpers";

interface StudioHeroTabProps {
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
  uploadingField: string | null;
  handleImageFileUpload: StudioImageUploadHandler;
}

export const StudioHeroTab: React.FC<StudioHeroTabProps> = ({
  config,
  setConfig,
  uploadingField,
  handleImageFileUpload,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600" />
          Ana Karşılama Ekranı (Hero) ve Üst Duyuru Bandı
        </h2>

        {/* Logo Altı Kurumsal Slogan & Üst Duyuru Bandı */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-emerald-50/60 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
          <div className="sm:col-span-4">
            <label className="block text-xs font-black text-emerald-900 dark:text-emerald-300">
              Logo Altı Slogan (Header Alt Başlık)
            </label>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Firma adının hemen altında görünür (Boş bırakılırsa gizlenir)
            </span>
          </div>
          <div className="sm:col-span-8 flex items-center gap-2">
            <input
              type="text"
              value={config.header_tagline ?? ""}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  header_tagline: e.target.value,
                }))
              }
              placeholder="Örn: Kurumsal Hizmet & Tanıtım (Gizlemek için silin)"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold"
            />
            {config.header_tagline && (
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({ ...prev, header_tagline: "" }))
                }
                className="px-2.5 py-2 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-200 cursor-pointer shrink-0"
                title="Sloganı Gizle / Temizle"
              >
                Gizle
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
          <div className="sm:col-span-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.announcement.enabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    announcement: {
                      ...prev.announcement,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Üst Duyuru Bandı
            </label>
          </div>
          <div className="sm:col-span-9">
            <input
              type="text"
              value={config.announcement.text}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  announcement: {
                    ...prev.announcement,
                    text: e.target.value,
                  },
                }))
              }
              placeholder="Örn: 7/24 Kesintisiz Hizmet ve Ücretsiz Danışmanlık Hattımız Aktiftir"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Banner Üstü Rozet Metni (Badge)
              </label>
              {config.hero.badge && (
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, badge: "", badge_text: "" },
                    }))
                  }
                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Rozeti Gizle / Sil
                </button>
              )}
            </div>
            <input
              type="text"
              value={config.hero.badge}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  hero: {
                    ...prev.hero,
                    badge: e.target.value,
                    badge_text: e.target.value,
                  },
                }))
              }
              placeholder="Örn: KURUMSAL GÜVEN & PROFESYONEL HİZMET (Boş bırakılırsa gizlenir)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Renkli Vurgulu Başlık Kelimesi
            </label>
            <input
              type="text"
              value={config.hero.highlight_word}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, highlight_word: e.target.value },
                }))
              }
              placeholder="Örn: Profesyonel Çözümler"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Ana Manşet Başlığı (Hero Title)
          </label>
          <input
            type="text"
            value={config.hero.title}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                hero: { ...prev.hero, title: e.target.value },
              }))
            }
            placeholder="Örn: Güvenilir, Kurumsal ve"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Ana Ekran Açıklama Metni (Alt Başlık)
          </label>
          <textarea
            rows={3}
            value={config.hero.subtitle}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                hero: { ...prev.hero, subtitle: e.target.value },
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              1. Aksiyon Butonu Yazısı
            </label>
            <input
              type="text"
              value={config.hero.primary_cta_text}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, primary_cta_text: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              2. Aksiyon Butonu Yazısı (WhatsApp)
            </label>
            <input
              type="text"
              value={config.hero.secondary_cta_text}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  hero: {
                    ...prev.hero,
                    secondary_cta_text: e.target.value,
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
            />
          </div>
        </div>

        {/* Quick Banner Typography & Brightness Bar */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-emerald-600" />
              Banner Yazı Karakteristiği (Font, Kalınlık / Bold Kontrolü & Görsel Parlaklığı)
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              Canlı Senkronize
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Yazı Fontu (Font Ailesi)
              </label>
              <select
                value={config.typography?.font_family || "Inter"}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...(prev.typography || {
                        font_family: "Inter",
                        heading_weight: "bold",
                        body_weight: "normal",
                        hero_title_size: "lg",
                        section_title_size: "md",
                        highlight_underline: "solid",
                      }),
                      font_family: e.target.value as any,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="Inter">Inter (Modern Kurumsal)</option>
                <option value="Poppins">Poppins (Yumuşak & Dinamik)</option>
                <option value="Montserrat">Montserrat (Geometrik)</option>
                <option value="Plus Jakarta Sans">Plus Jakarta (Teknoloji)</option>
                <option value="Playfair Display">Playfair Display (Klasik Serif)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Başlık Kalınlığı (Bold Seçimi)
              </label>
              <select
                value={config.typography?.heading_weight || "bold"}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...(prev.typography || {
                        font_family: "Inter",
                        heading_weight: "bold",
                        body_weight: "normal",
                        hero_title_size: "lg",
                        section_title_size: "md",
                        highlight_underline: "solid",
                      }),
                      heading_weight: e.target.value as any,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="normal">İnce / Normal (400 - Bold Yok)</option>
                <option value="medium">Orta / Medium (500 - Zarif)</option>
                <option value="semibold">Yarı Kalın / SemiBold (600)</option>
                <option value="bold">Kalın / Bold (700 - Standart)</option>
                <option value="black">Ekstra Kalın / Black (900)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Manşet Yazı Ölçüsü
              </label>
              <select
                value={config.typography?.hero_title_size || "lg"}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...(prev.typography || {
                        font_family: "Inter",
                        heading_weight: "bold",
                        body_weight: "normal",
                        hero_title_size: "lg",
                        section_title_size: "md",
                        highlight_underline: "solid",
                      }),
                      hero_title_size: e.target.value as any,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="sm">Küçük & Kibar (SM)</option>
                <option value="md">Orta & Dengeli (MD)</option>
                <option value="lg">Büyük Standart (LG)</option>
                <option value="xl">Dev Vitrin (XL)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Vurgulu Kelime Alt Çizgisi
              </label>
              <select
                value={config.typography?.highlight_underline || "solid"}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...(prev.typography || {
                        font_family: "Inter",
                        heading_weight: "bold",
                        body_weight: "normal",
                        hero_title_size: "lg",
                        section_title_size: "md",
                        highlight_underline: "solid",
                      }),
                      highlight_underline: e.target.value as any,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="none">Alt Çizgi Yok (Temiz)</option>
                <option value="solid">Düz Kurumsal Çizgi</option>
                <option value="wavy">Estetik Kavisli Çizgi</option>
              </select>
            </div>
          </div>

          {/* Banner Image Brightness / Overlay Opacity Control */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Banner Resmi Karartma / Kontrast Perdesi: %{config.hero.overlay_opacity ?? 15}
              </label>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                %0-15 arası banner resmini tam parlak ve canlı gösterir; yazılar gölgeli okunur.
              </p>
            </div>
            <div className="flex items-center gap-2 sm:w-64">
              <input
                type="range"
                min={0}
                max={75}
                step={5}
                value={config.hero.overlay_opacity ?? 15}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    hero: {
                      ...prev.hero,
                      overlay_opacity: Number(e.target.value),
                    },
                  }))
                }
                className="flex-1 accent-emerald-600 cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, overlay_opacity: 0 },
                  }))
                }
                className="px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold hover:bg-amber-200 cursor-pointer shrink-0"
              >
                %100 Tam Parlak
              </button>
            </div>
          </div>
        </div>

        {/* Hero Background Slider Images */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Arka Plan Slayt Görselleri (Otomatik Geçişli)
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingField === "hero-bg" ? "Yükleniyor..." : "Görsel Yükle"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleImageFileUpload(
                    e,
                    (url) =>
                      setConfig((prev) => ({
                        ...prev,
                        hero: {
                          ...prev.hero,
                          background_images: [
                            ...prev.hero.background_images,
                            url,
                          ],
                        },
                      })),
                    "hero-bg"
                  )
                }
              />
            </label>
          </div>

          <div className="space-y-2">
            {(config.hero?.background_images || []).map((imgUrl, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl border border-slate-200 dark:border-slate-700"
              >
                <img
                  src={imgUrl}
                  alt=""
                  className="w-14 h-10 rounded-lg object-cover shrink-0 border border-slate-300 dark:border-slate-600"
                />
                <input
                  type="text"
                  value={imgUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfig((prev) => {
                      const next = [...(prev.hero?.background_images || [])];
                      next[idx] = val;
                      return {
                        ...prev,
                        hero: { ...(prev.hero || {}), background_images: next },
                      };
                    });
                  }}
                  placeholder="Görsel URL..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {(config.hero?.background_images || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        hero: {
                          ...(prev.hero || {}),
                          background_images: (
                            prev.hero?.background_images || []
                          ).filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  hero: {
                    ...(prev.hero || {}),
                    background_images: [
                      ...(prev.hero?.background_images || []),
                      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=80",
                    ],
                  },
                }))
              }
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> URL İle Yeni Slayt Görseli Ekle
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: 4 Trust Stats Cards */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          Sayfada Öne Çıkan Rakamlar & Güven Kartları
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ana ekranın sağında ve altında animasyonlu olarak beliren 4'lü kurumsal güven göstergeleri:
        </p>

        <div className="space-y-3">
          {(config.hero?.stats || []).map((st, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-12 gap-2.5 items-center"
            >
              <div className="col-span-4">
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                  Değer / Rakam
                </label>
                <input
                  type="text"
                  value={st.value}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfig((prev) => {
                      const next = [...(prev.hero?.stats || [])];
                      next[idx] = { ...next[idx], value: val };
                      return {
                        ...prev,
                        hero: { ...(prev.hero || {}), stats: next },
                      };
                    });
                  }}
                  placeholder="15+ Yıl"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-black text-slate-900 dark:text-white"
                />
              </div>
              <div className="col-span-8">
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                  Açıklama Etiketi
                </label>
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfig((prev) => {
                      const next = [...prev.hero.stats];
                      next[idx] = { ...next[idx], label: val };
                      return {
                        ...prev,
                        hero: { ...prev.hero, stats: next },
                      };
                    });
                  }}
                  placeholder="Sektörel Tecrübe"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface StudioServicesTabProps {
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
  uploadingField: string | null;
  handleImageFileUpload: StudioImageUploadHandler;
  addService: () => void;
  updateService: (idx: number, patch: Partial<CorporateServiceItem>) => void;
  removeService: (idx: number) => void;
  moveService: (idx: number, dir: -1 | 1) => void;
}

export const StudioServicesTab: React.FC<StudioServicesTabProps> = ({
  config,
  setConfig,
  uploadingField,
  handleImageFileUpload,
  addService,
  updateService,
  removeService,
  moveService,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              "Hizmetlerimiz" Bölümü Başlıkları & Hizmet Kartları
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Müşterilerinizin web sitenizde inceleyeceği tüm hizmetleri, resimleri ve maddeleriyle özelleştirin.
            </p>
          </div>
          <button
            type="button"
            onClick={addService}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Yeni Hizmet Kartı Ekle
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Üst Etiket (Rozet)
            </label>
            <input
              type="text"
              value={config.services_section.badge}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  services_section: {
                    ...prev.services_section,
                    badge: e.target.value,
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Bölüm Ana Başlığı
            </label>
            <input
              type="text"
              value={config.services_section.title}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  services_section: {
                    ...prev.services_section,
                    title: e.target.value,
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Bölüm Alt Açıklaması
            </label>
            <input
              type="text"
              value={config.services_section.subtitle}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  services_section: {
                    ...prev.services_section,
                    subtitle: e.target.value,
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(config.services || []).map((srv, idx) => (
          <div
            key={srv.id || idx}
            className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center">
                  {idx + 1}
                </span>
                <span className="font-black text-sm text-slate-900 dark:text-white">
                  {srv.title || "Hizmet Kartı"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveService(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Yukarı Taşı"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveService(idx, 1)}
                  disabled={idx === (config.services || []).length - 1}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Aşağı Taşı"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeService(idx)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="Hizmeti Sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  <img
                    src={srv.image_url}
                    alt={srv.title}
                    className="w-full h-full object-cover"
                  />
                  <label className="absolute bottom-2 right-2 px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer backdrop-blur-xs">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === `srv-${idx}`
                      ? "Yükleniyor..."
                      : "Resim Değiştir"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageFileUpload(
                          e,
                          (url) => updateService(idx, { image_url: url }),
                          `srv-${idx}`
                        )
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={srv.image_url}
                  onChange={(e) =>
                    updateService(idx, { image_url: e.target.value })
                  }
                  placeholder="Görsel URL..."
                  className="mt-1.5 w-full px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-700 dark:text-slate-300"
                />
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-8">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                      Hizmet Başlığı
                    </label>
                    <input
                      type="text"
                      value={srv.title}
                      onChange={(e) =>
                        updateService(idx, { title: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                      Üst Rozet
                    </label>
                    <input
                      type="text"
                      value={srv.badge || ""}
                      onChange={(e) =>
                        updateService(idx, { badge: e.target.value })
                      }
                      placeholder="Örn: Popüler"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                    Kısa Alt Başlık
                  </label>
                  <input
                    type="text"
                    value={srv.subtitle}
                    onChange={(e) =>
                      updateService(idx, { subtitle: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                    Detaylı Hizmet Açıklaması
                  </label>
                  <textarea
                    rows={3}
                    value={srv.description}
                    onChange={(e) =>
                      updateService(idx, { description: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Hizmet Maddeleri (Her satıra veya virgülle ayırarak yazın)
              </label>
              <input
                type="text"
                value={(srv.features || []).join(", ")}
                onChange={(e) =>
                  updateService(idx, {
                    features: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Örn: Veteriner Kontrolü, Ücretsiz Kesim, Vekaletli Video Gönderimi"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
