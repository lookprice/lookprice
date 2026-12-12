import React from "react";
import { Plus, Trash2, Upload, FileText, Award } from "lucide-react";
import {
  CorporateWebsiteConfig,
  CorporateCustomPage,
} from "../../../components/ModernCorporateWebsiteLayout";
import { StudioImageUploadHandler } from "./studioConfigHelpers";

interface StudioAboutTabProps {
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
  uploadingField: string | null;
  handleImageFileUpload: StudioImageUploadHandler;
}

export const StudioAboutTab: React.FC<StudioAboutTabProps> = ({
  config,
  setConfig,
  uploadingField,
  handleImageFileUpload,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-emerald-600" />
          "Hakkımızda" Yazısı, Misyon & Vizyon Özelleştirme
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Bölüm Rozeti
            </label>
            <input
              type="text"
              value={config.about.badge}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: { ...prev.about, badge: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Hakkımızda Ana Başlığı
            </label>
            <input
              type="text"
              value={config.about.title}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: { ...prev.about, title: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Kısa Özet Сümlesi (Alt Başlık)
          </label>
          <input
            type="text"
            value={config.about.subtitle}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                about: { ...prev.about, subtitle: e.target.value },
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Detaylı Hakkımızda Metni (Paragraflar halinde yazabilirsiniz)
          </label>
          <textarea
            rows={7}
            value={config.about.content}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                about: { ...prev.about, content: e.target.value },
              }))
            }
            placeholder="Firmanızın tarihçesini, çalışma ilkelerini ve müşterilerinize sunduğunuz güveni buraya detaylıca yazın..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Misyonumuz
            </label>
            <textarea
              rows={3}
              value={config.about.mission}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: { ...prev.about, mission: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Vizyonumuz
            </label>
            <textarea
              rows={3}
              value={config.about.vision}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: { ...prev.about, vision: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">
          Hakkımızda Görseli & Tecrübe Rozeti
        </h3>

        <div className="relative h-48 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
          <img
            src={config.about.image_url}
            alt="Hakkımızda"
            className="w-full h-full object-cover"
          />
          <label className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {uploadingField === "about-img" ? "Yükleniyor..." : "Görsel Yükle"}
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
                      about: { ...prev.about, image_url: url },
                    })),
                  "about-img"
                )
              }
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Görsel URL Adresi
          </label>
          <input
            type="text"
            value={config.about.image_url}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                about: { ...prev.about, image_url: e.target.value },
              }))
            }
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Tecrübe Yılı / Değer
            </label>
            <input
              type="text"
              value={config.about.experience_years}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: {
                    ...prev.about,
                    experience_years: e.target.value,
                  },
                }))
              }
              placeholder="15+ Yıl"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-black text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Tecrübe Alt Yazısı
            </label>
            <input
              type="text"
              value={config.about.experience_text}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  about: { ...prev.about, experience_text: e.target.value },
                }))
              }
              placeholder="Güven ve Tecrübe"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Öne Çıkan Kurumsal İlkeler (Neden Biz?)
          </label>
          {(config.about?.highlights || []).map((hl, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5"
            >
              <input
                type="text"
                value={hl.title}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfig((prev) => {
                    const next = [...(prev.about?.highlights || [])];
                    next[idx] = { ...next[idx], title: val };
                    return {
                      ...prev,
                      about: { ...(prev.about || {}), highlights: next },
                    };
                  });
                }}
                placeholder="Başlık"
                className="w-full px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={hl.description}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfig((prev) => {
                    const next = [...prev.about.highlights];
                    next[idx] = { ...next[idx], description: val };
                    return {
                      ...prev,
                      about: { ...prev.about, highlights: next },
                    };
                  });
                }}
                placeholder="Açıklama"
                className="w-full px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface StudioPagesTabProps {
  config: CorporateWebsiteConfig;
  uploadingField: string | null;
  handleImageFileUpload: StudioImageUploadHandler;
  addCustomPage: () => void;
  updateCustomPage: (idx: number, patch: Partial<CorporateCustomPage>) => void;
  removeCustomPage: (idx: number) => void;
}

export const StudioPagesTab: React.FC<StudioPagesTabProps> = ({
  config,
  uploadingField,
  handleImageFileUpload,
  addCustomPage,
  updateCustomPage,
  removeCustomPage,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            Web Sitesi Ek Sayfaları (Menüye Otomatik Eklenir)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Örn: "Kurban Rehberi", "Vekalet & Kesim Süreci", "Sertifikalarımız", "Çiftliğimiz" gibi dilediğiniz kadar özel sayfa ekleyebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={addCustomPage}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Yeni Sayfa Oluştur
        </button>
      </div>

      {(config.custom_pages || []).length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Henüz ek bir sayfa eklenmemiş
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Ana sayfa, Hizmetlerimiz, Hakkımızda ve İletişim haricinde üst menüde yer almasını istediğiniz özel sayfaları buradan ekleyebilirsiniz.
          </p>
          <button
            type="button"
            onClick={addCustomPage}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> İlk Özel Sayfayı Ekle
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {(config.custom_pages || []).map((pg, idx) => (
            <div
              key={pg.id || idx}
              className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-black">
                    Sayfa #{idx + 1}
                  </span>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pg.show_in_nav}
                      onChange={(e) =>
                        updateCustomPage(idx, {
                          show_in_nav: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Üst Menüde Göster
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => removeCustomPage(idx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Sayfayı Sil
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-4 space-y-2">
                  <div className="relative h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    {pg.image_url ? (
                      <img
                        src={pg.image_url}
                        alt={pg.title}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                    <label className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-slate-900/85 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingField === `pg-${idx}`
                        ? "Yükleniyor..."
                        : "Sayfa Görseli Yükle"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(
                            e,
                            (url) => updateCustomPage(idx, { image_url: url }),
                            `pg-${idx}`
                          )
                        }
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={pg.image_url || ""}
                    onChange={(e) =>
                      updateCustomPage(idx, { image_url: e.target.value })
                    }
                    placeholder="Görsel URL..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Menü ve Sayfa Başlığı
                      </label>
                      <input
                        type="text"
                        value={pg.title}
                        onChange={(e) =>
                          updateCustomPage(idx, { title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Üst Rozet
                      </label>
                      <input
                        type="text"
                        value={pg.badge || ""}
                        onChange={(e) =>
                          updateCustomPage(idx, { badge: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Sayfa Alt Başlığı
                    </label>
                    <input
                      type="text"
                      value={pg.subtitle || ""}
                      onChange={(e) =>
                        updateCustomPage(idx, { subtitle: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Sayfa İçeriği
                    </label>
                    <textarea
                      rows={4}
                      value={pg.content}
                      onChange={(e) =>
                        updateCustomPage(idx, { content: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Önemli Maddeler (Virgülle ayırarak yazın)
                    </label>
                    <input
                      type="text"
                      value={(pg.bullet_points || []).join(", ")}
                      onChange={(e) =>
                        updateCustomPage(idx, {
                          bullet_points: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
