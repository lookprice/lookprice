import React from "react";
import { Palette, Code } from "lucide-react";
import { CorporateWebsiteConfig } from "../../../components/ModernCorporateWebsiteLayout";

interface StudioThemeAndSeoTabProps {
  branding: any;
  setBranding: (branding: any) => void;
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
  onLogoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const StudioThemeAndSeoTab: React.FC<StudioThemeAndSeoTabProps> = ({
  branding,
  setBranding,
  config,
  setConfig,
  onLogoUpload,
  onFaviconUpload,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Palette className="w-5 h-5 text-emerald-600" />
          Firma Adı, Logo & Renk Paleti
        </h2>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Web Sitesinde Görünecek Firma Adı
          </label>
          <input
            type="text"
            value={branding?.store_name || branding?.name || ""}
            onChange={(e) =>
              setBranding({
                ...branding,
                store_name: e.target.value,
                name: e.target.value,
              })
            }
            placeholder="Örn: Özçelik Adak & Kurban Satış Merkezi"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
          />
        </div>

        {onLogoUpload && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {branding?.logo_url ? (
                  <img
                    src={branding.logo_url}
                    alt="Logo"
                    className="w-12 h-12 rounded-lg object-contain bg-white p-1 border"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                    Logo
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Site Logosu
                  </div>
                  <div className="text-[11px] text-slate-500">
                    PNG, SVG veya JPG
                  </div>
                </div>
              </div>
              <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer">
                Yükle
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onLogoUpload}
                />
              </label>
            </div>

            {onFaviconUpload && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {branding?.favicon_url ? (
                    <img
                      src={branding.favicon_url}
                      alt="Favicon"
                      className="w-10 h-10 rounded-lg object-contain bg-white p-1 border"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                      İkon
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Sekme İkonu (Favicon)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tarayıcı ikonu
                    </div>
                  </div>
                </div>
                <label className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer">
                  Yükle
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onFaviconUpload}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            Web Sitesi Renk Teması
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                id: "emerald_gold",
                name: "Zümrüt Yeşili & Altın (Doğal / Adak / Hizmet)",
                dot: "bg-emerald-600",
              },
              {
                id: "royal_cobalt",
                name: "Kraliyet Mavisi (Kurumsal / Mühendislik / Lojistik)",
                dot: "bg-blue-600",
              },
              {
                id: "obsidian_luxury",
                name: "Obsidyen & Kehribar (VIP / Mimari / Danışmanlık)",
                dot: "bg-amber-600",
              },
              {
                id: "terracotta_warm",
                name: "Toprak & Turuncu (Üretim / Çiftlik / Gıda)",
                dot: "bg-orange-600",
              },
              {
                id: "crimson_trust",
                name: "Kurumsal Kırmızı (Güvenlik / Enerji / Sağlık)",
                dot: "bg-rose-600",
              },
            ].map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    theme_palette: pal.id as any,
                  }))
                }
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                  config.theme_palette === pal.id
                    ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-white ring-2 ring-emerald-500/30"
                    : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span className={`w-4 h-4 rounded-full shrink-0 ${pal.dot}`} />
                <span className="line-clamp-1">{pal.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Color Pickers (Kişiselleştirilebilir Renk Kombinasyonu) */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <label className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.custom_colors?.enabled)}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      custom_colors: {
                        ...(prev.custom_colors || {
                          enabled: false,
                          primary_color: "#059669",
                          accent_color: "#10b981",
                          hero_text_color: "#ffffff",
                          hero_highlight_color: "#6ee7b7",
                        }),
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Özel Renk Kombinasyonu Kullan (Serbest Renk Seçici)
              </label>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Hazır temalar yerine buton, vurgu ve başlık renklerini dilediğiniz renk koduyla kişiselleştirin.
              </p>
            </div>
          </div>

          {config.custom_colors?.enabled && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Ana Kurumsal Renk
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.custom_colors.primary_color || "#059669"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          primary_color: e.target.value,
                        },
                      }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                  />
                  <input
                    type="text"
                    value={config.custom_colors.primary_color || "#059669"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          primary_color: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  İkincil Vurgu Rengi
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.custom_colors.accent_color || "#10b981"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          accent_color: e.target.value,
                        },
                      }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                  />
                  <input
                    type="text"
                    value={config.custom_colors.accent_color || "#10b981"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          accent_color: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Manşet Başlık Rengi
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.custom_colors.hero_text_color || "#ffffff"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          hero_text_color: e.target.value,
                        },
                      }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                  />
                  <input
                    type="text"
                    value={config.custom_colors.hero_text_color || "#ffffff"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          hero_text_color: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Vurgulu Kelime Rengi
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={
                      config.custom_colors.hero_highlight_color || "#6ee7b7"
                    }
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          hero_highlight_color: e.target.value,
                        },
                      }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                  />
                  <input
                    type="text"
                    value={
                      config.custom_colors.hero_highlight_color || "#6ee7b7"
                    }
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        custom_colors: {
                          ...prev.custom_colors!,
                          hero_highlight_color: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Google & Meta Integrations */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Code className="w-5 h-5 text-emerald-600" />
          Google & Meta (Facebook/Instagram) Hizmet Tanımlamaları
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Web sitenizin Google aramalarında üst sıralara çıkması ve reklam dönüşümlerini ölçümleyebilmesi için kodlarınızı buraya tanımlayın.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Google Analytics 4 (GA4) Ölçüm Kimliği
            </label>
            <input
              type="text"
              value={config.seo_marketing.google_analytics_id}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    google_analytics_id: e.target.value.trim(),
                  },
                }))
              }
              placeholder="G-XXXXXXXXXX"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Google Tag Manager (GTM) Kimliği
            </label>
            <input
              type="text"
              value={config.seo_marketing.google_tag_manager_id}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    google_tag_manager_id: e.target.value.trim(),
                  },
                }))
              }
              placeholder="GTM-XXXXXXX"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Meta (Facebook / Instagram) Pixel ID
            </label>
            <input
              type="text"
              value={config.seo_marketing.meta_pixel_id}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    meta_pixel_id: e.target.value.trim(),
                  },
                }))
              }
              placeholder="123456789012345"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Google Search Console Doğrulama Kodu
            </label>
            <input
              type="text"
              value={config.seo_marketing.google_search_console_code}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    google_search_console_code: e.target.value.trim(),
                  },
                }))
              }
              placeholder="google-site-verification içeriği"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Google Arama Başlığı (SEO Meta Title)
            </label>
            <input
              type="text"
              value={config.seo_marketing.meta_title}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    meta_title: e.target.value,
                  },
                }))
              }
              placeholder="Örn: Özçelik Adak ve Kurban Satışı | İstanbul İslami Usullere Uygun Kesim"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Google Arama Açıklaması (SEO Meta Description)
            </label>
            <textarea
              rows={2}
              value={config.seo_marketing.meta_description}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    meta_description: e.target.value,
                  },
                }))
              }
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Anahtar Kelimeler (Meta Keywords)
            </label>
            <input
              type="text"
              value={config.seo_marketing.meta_keywords}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  seo_marketing: {
                    ...prev.seo_marketing,
                    meta_keywords: e.target.value,
                  },
                }))
              }
              placeholder="adak kurban, akika kurbanı, kurumsal hizmet..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
