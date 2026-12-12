import React from "react";
import {
  Plus,
  Trash2,
  Upload,
  MapPin,
  Phone,
  Image as ImageIcon,
} from "lucide-react";
import { CorporateWebsiteConfig } from "../../../components/ModernCorporateWebsiteLayout";
import { StudioImageUploadHandler } from "./studioConfigHelpers";

interface StudioGalleryTabProps {
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
  uploadingField: string | null;
  handleImageFileUpload: StudioImageUploadHandler;
  addGalleryImage: (url?: string) => void;
}

export const StudioGalleryTab: React.FC<StudioGalleryTabProps> = ({
  config,
  setConfig,
  uploadingField,
  handleImageFileUpload,
  addGalleryImage,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-emerald-600" />
              Fotoğraf Galerisi & Görsel Tanıtım
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              İşletmenize, tesisinize veya çalışmalarınıza ait fotoğrafları ekleyin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black cursor-pointer">
              <Upload className="w-4 h-4" />
              {uploadingField === "gallery-new"
                ? "Yükleniyor..."
                : "Bilgisayardan Fotoğraf Yükle"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleImageFileUpload(
                    e,
                    (url) => addGalleryImage(url),
                    "gallery-new"
                  )
                }
              />
            </label>
            <button
              type="button"
              onClick={() => addGalleryImage()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> URL Ekle
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="flex items-center">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.gallery_section.enabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    gallery_section: {
                      ...prev.gallery_section,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="rounded border-slate-300 text-emerald-600"
              />
              Galeri Bölümünü Sitede Göster
            </label>
          </div>
          <div>
            <input
              type="text"
              value={config.gallery_section.title}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  gallery_section: {
                    ...prev.gallery_section,
                    title: e.target.value,
                  },
                }))
              }
              placeholder="Galeri Başlığı"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <input
              type="text"
              value={config.gallery_section.subtitle}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  gallery_section: {
                    ...prev.gallery_section,
                    subtitle: e.target.value,
                  },
                }))
              }
              placeholder="Galeri Alt Açıklaması"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(config.gallery || []).map((item, idx) => (
          <div
            key={item.id || idx}
            className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 space-y-2.5"
          >
            <div className="relative h-40 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
              <img
                src={item.url}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    gallery: (prev.gallery || []).filter((_, i) => i !== idx),
                  }))
                }
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={item.title}
              onChange={(e) => {
                const val = e.target.value;
                setConfig((prev) => {
                  const next = [...prev.gallery];
                  next[idx] = { ...next[idx], title: val };
                  return { ...prev, gallery: next };
                });
              }}
              placeholder="Fotoğraf Başlığı"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={item.url}
              onChange={(e) => {
                const val = e.target.value;
                setConfig((prev) => {
                  const next = [...prev.gallery];
                  next[idx] = { ...next[idx], url: val };
                  return { ...prev, gallery: next };
                });
              }}
              placeholder="Görsel URL..."
              className="w-full px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-600 dark:text-slate-400"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

interface StudioContactTabProps {
  config: CorporateWebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<CorporateWebsiteConfig>>;
}

export const StudioContactTab: React.FC<StudioContactTabProps> = ({
  config,
  setConfig,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Phone className="w-5 h-5 text-emerald-600" />
          İletişim Bilgileri & Sosyal Medya
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              1. Telefon Numarası (Ana Hat)
            </label>
            <input
              type="text"
              value={config.contact.phone_primary}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    phone_primary: e.target.value,
                  },
                }))
              }
              placeholder="+90 532 000 00 00"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              2. Yedek / Sabit Telefon
            </label>
            <input
              type="text"
              value={config.contact.phone_secondary}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    phone_secondary: e.target.value,
                  },
                }))
              }
              placeholder="+90 212 000 00 00"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              WhatsApp Hattı
            </label>
            <input
              type="text"
              value={config.contact.whatsapp}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, whatsapp: e.target.value },
                }))
              }
              placeholder="905320000000"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Kurumsal E-Posta Adresi
            </label>
            <input
              type="email"
              value={config.contact.email}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, email: e.target.value },
                }))
              }
              placeholder="iletisim@alanadiniz.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Açık Adres
          </label>
          <textarea
            rows={2}
            value={config.contact.address}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                contact: { ...prev.contact, address: e.target.value },
              }))
            }
            placeholder="Mahalle, Cadde, Sokak, No, İlçe / İl"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Çalışma Saatleri Bilgilendirmesi
          </label>
          <input
            type="text"
            value={config.contact.working_hours}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                contact: {
                  ...prev.contact,
                  working_hours: e.target.value,
                },
              }))
            }
            placeholder="Pazartesi - Pazar: 08:00 - 22:00 (7/24 Kesintisiz Destek)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Instagram Linki
            </label>
            <input
              type="text"
              value={config.contact.instagram_url}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    instagram_url: e.target.value,
                  },
                }))
              }
              placeholder="https://instagram.com/..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Facebook Linki
            </label>
            <input
              type="text"
              value={config.contact.facebook_url}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    facebook_url: e.target.value,
                  },
                }))
              }
              placeholder="https://facebook.com/..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              YouTube Linki
            </label>
            <input
              type="text"
              value={config.contact.youtube_url}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: {
                    ...prev.contact,
                    youtube_url: e.target.value,
                  },
                }))
              }
              placeholder="https://youtube.com/..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Right Column: Google Map Integration */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-600" />
          Google Harita (Konum & Yol Tarifi) Ayarları
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          İster Enlem/Boylam koordinatı girin, ister Google Maps "Haritayı yerleştir (iframe)" linkini yapıştırın. Açık adresiniz üzerinden de harita otomatik oluşturulur.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Enlem (Latitude)
            </label>
            <input
              type="text"
              value={config.contact.latitude}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, latitude: e.target.value },
                }))
              }
              placeholder="Örn: 41.0082"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Boylam (Longitude)
            </label>
            <input
              type="text"
              value={config.contact.longitude}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contact: { ...prev.contact, longitude: e.target.value },
                }))
              }
              placeholder="Örn: 28.9784"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Google Harita Embed URL (İsteğe Bağlı)
          </label>
          <input
            type="text"
            value={config.contact.map_embed_url}
            onChange={(e) => {
              let raw = e.target.value.trim();
              const srcMatch = raw.match(/src=["']([^"']+)["']/i);
              if (srcMatch?.[1]) raw = srcMatch[1];
              setConfig((prev) => ({
                ...prev,
                contact: { ...prev.contact, map_embed_url: raw },
              }));
            }}
            placeholder="https://www.google.com/maps/embed?pb=... veya <iframe> kodu yapıştırın"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
          />
        </div>

        {/* Live Map Preview */}
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 h-56 bg-slate-100 dark:bg-slate-800">
          <iframe
            title="Harita Önizleme"
            src={
              config.contact.map_embed_url ||
              (config.contact.latitude && config.contact.longitude
                ? `https://maps.google.com/maps?q=${config.contact.latitude},${config.contact.longitude}&hl=tr&z=15&output=embed`
                : `https://maps.google.com/maps?q=${encodeURIComponent(
                    config.contact.address || "İstanbul, Türkiye"
                  )}&hl=tr&z=14&output=embed`)
            }
            className="w-full h-full border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
};
