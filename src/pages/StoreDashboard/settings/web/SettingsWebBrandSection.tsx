import React from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Palette,
  X,
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Globe,
} from "lucide-react";
import { normalizeImageUrl } from "../../../../utils/imageUtils";

interface SettingsWebBrandSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  normalizedLogoUrl: string;
  normalizedFaviconUrl: string;
  logoLoadError: boolean;
  setLogoLoadError: (val: boolean) => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBannerUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isShopRetail?: boolean;
  onOpenBannerStudio?: () => void;
}

export const SettingsWebBrandSection: React.FC<SettingsWebBrandSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  normalizedLogoUrl,
  normalizedFaviconUrl,
  logoLoadError,
  setLogoLoadError,
  onLogoUpload,
  onFaviconUpload,
  onBannerUpload,
  isShopRetail = false,
  onOpenBannerStudio,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  const shopBannerSummary = React.useMemo(() => {
    let nc: any = branding?.netflix_config || branding?.page_layout_settings?.netflix_config;
    if (typeof nc === "string") {
      try { nc = JSON.parse(nc); } catch { nc = {}; }
    }
    if (!nc || typeof nc !== "object") nc = {};
    const enabled =
      typeof nc.hero_enabled === "boolean"
        ? nc.hero_enabled
        : typeof branding?.show_hero_banner === "boolean"
        ? branding.show_hero_banner
        : branding?.page_layout_settings?.show_hero_banner !== false;
    const rawList =
      nc.hero_banners ?? branding?.hero_banners ?? branding?.page_layout_settings?.hero_banners;
    const list: string[] = Array.isArray(rawList)
      ? rawList
          .filter((b: any) => b && b.is_active !== false && (b.image_url || typeof b === "string"))
          .map((b: any) =>
            normalizeImageUrl(typeof b === "string" ? b : b.image_url) ||
            (typeof b === "string" ? b : b.image_url)
          )
      : [];
    if (list.length === 0 && (branding?.hero_image_url || branding?.background_image_url)) {
      const legacy = String(branding?.hero_image_url || branding?.background_image_url || "").trim();
      if (legacy) list.push(normalizeImageUrl(legacy) || legacy);
    }
    return { enabled, thumbnails: list };
  }, [branding]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. MAĞAZA LOGOSU */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>{txt('Mağaza Kurumsal Logosu', 'Store Corporate Logo', 'Εταιρικό Λογότυπο Καταστήματος')}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                {txt('Web sitenizde, üst menüde (header) ve dökümanlarda görüntülenir.', 'Displayed in your website header, invoices, and legal documents.', 'Εμφανίζεται στην κεφαλίδα του ιστότοπου και στα έγγραφα.')}
              </p>
            </div>
            {(branding?.logo_url) && (
              <button
                type="button"
                onClick={() => {
                  onBrandingChange("logo_url", "");
                }}
                className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                title={txt('Logoyu Kaldır', 'Remove Logo', 'Αφαίρεση')}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Logo Görsel Önizleme Alanı */}
          <div className="flex items-center justify-center p-4 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 min-h-[110px] relative overflow-hidden group">
            {normalizedLogoUrl && !logoLoadError ? (
              <img
                src={normalizedLogoUrl}
                alt="Logo Preview"
                className="max-h-24 max-w-full object-contain drop-shadow-xs transition-transform group-hover:scale-105 duration-200"
                onError={() => setLogoLoadError(true)}
              />
            ) : normalizedLogoUrl && logoLoadError ? (
              <div className="text-center space-y-1">
                <ImageIcon className="w-7 h-7 text-amber-400 mx-auto" />
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                  {txt('Logo görseli yüklenemedi — lütfen yeniden yükleyin', 'Logo image could not be loaded — please re-upload', 'Αδυναμία φόρτωσης λογοτύπου')}
                </p>
              </div>
            ) : (
              <div className="text-center space-y-1">
                <ImageIcon className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                  {txt('Henüz Logo Yüklenmedi', 'No Logo Uploaded', 'Δεν έχει μεταφορτωθεί λογότυπο')}
                </p>
              </div>
            )}
          </div>

          {/* Dosya Yükleme & URL Girişi */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{txt('Dosyadan Logo Yükle', 'Upload Logo File', 'Μεταφόρτωση Αρχείου')}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (onLogoUpload) {
                      onLogoUpload(e);
                    } else {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const b64 = ev.target?.result as string;
                          onBrandingChange("logo_url", b64);
                          onBrandingChange("logo", b64);
                        };
                        reader.readAsDataURL(file);
                      }
                    }
                  }}
                />
              </label>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                PNG, SVG, WebP, JPG (Max 5MB)
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {txt('Veya Doğrudan Görsel URL Linki', 'Or Direct Image URL Link', 'ή Σύνδεσμος URL Εικόνας')}
              </label>
              <input
                type="url"
                value={branding?.logo_url || ""}
                onChange={(e) => {
                  onBrandingChange("logo_url", e.target.value);
                }}
                placeholder="https://... (Doğrudan görsel linki)"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="p-2.5 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100 dark:border-indigo-900/30 text-[10px] text-indigo-700 dark:text-indigo-300 font-medium">
            💡 {txt('İpucu: Saydam (şeffaf) arka planlı PNG veya SVG formatı, hem açık hem koyu sayfa arka planlarında en profesyonel sonucu verir.', 'Tip: Transparent background PNG or SVG provides the most professional look across all theme modes.', 'Συμβουλή: Το διαφανές φόντο PNG ή SVG παρέχει το πιο επαγγελματικό αποτέλεσμα.')}
          </div>
        </div>

        {/* 2. FAVICON (TARAYICI SEKME İKONU) */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{txt('Favicon (Tarayıcı Sekme İkonu)', 'Favicon (Browser Tab Icon)', 'Favicon (Εικονίδιο Καρτέλας)')}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                {txt('Tarayıcı sekmelerinde ve mobil ana ekran kısayollarında görünür.', 'Appears in browser tabs and mobile home-screen bookmarks.', 'Εμφανίζεται στις καρτέλες του προγράμματος περιήγησης.')}
              </p>
            </div>
            {branding?.favicon_url && (
              <button
                type="button"
                onClick={() => onBrandingChange("favicon_url", "")}
                className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                title={txt('Faviconu Kaldır', 'Remove Favicon', 'Αφαίρεση')}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Gerçekçi Tarayıcı Sekmesi Simülasyonu */}
          <div className="p-3 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
              {txt('Tarayıcı Görünüm Simülasyonu', 'Browser Tab Simulation', 'Προεπισκόπηση Καρτέλας')}
            </span>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 max-w-xs shadow-2xs">
              <div className="w-4 h-4 rounded-sm flex items-center justify-center shrink-0 overflow-hidden bg-slate-50 dark:bg-slate-800">
                {normalizedFaviconUrl ? (
                  <img
                    src={normalizedFaviconUrl}
                    alt="Favicon"
                    className="w-4 h-4 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/favicon.ico";
                    }}
                  />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                )}
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {branding?.store_name || branding?.name || "Mağaza Web Vitrini"}
              </span>
              <X className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
            </div>
          </div>

          {/* Dosya Yükleme & URL Girişi */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{txt('Dosyadan Favicon Yükle', 'Upload Favicon File', 'Μεταφόρτωση Favicon')}</span>
                <input
                  type="file"
                  accept="image/png,image/x-icon,image/svg+xml,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    if (onFaviconUpload) {
                      onFaviconUpload(e);
                    } else {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          onBrandingChange("favicon_url", ev.target?.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }
                  }}
                />
              </label>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                ICO, PNG, SVG (32x32 veya 64x64px)
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {txt('Veya Doğrudan Favicon URL Linki', 'Or Direct Favicon URL Link', 'ή Σύνδεσμος URL Favicon')}
              </label>
              <input
                type="url"
                value={branding?.favicon_url || ""}
                onChange={(e) => onBrandingChange("favicon_url", e.target.value)}
                placeholder="https://.../favicon.png"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="p-2.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/30 text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
            ✨ {txt('Tavsiye: Kare (1:1 oranlı), 32x32px veya 64x64px PNG/ICO formatı tüm tarayıcılarda kristal netliğinde görünür.', 'Recommended: 1:1 square ratio, 32x32px or 64x64px PNG/ICO format appears razor sharp across all devices.', 'Συνιστάται: Τετράγωνη αναλογία 1:1, μορφή PNG/ICO 32x32px.')}
          </div>
        </div>
      </div>

      {/* 3. WEB SİTESİ KAPAK / HERO BANNER YÖNETİMİ */}
      {isShopRetail && onOpenBannerStudio ? (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>
                  {txt(
                    "Vitrin Banner & Çoklu Slider Yönetimi",
                    "Storefront Banner & Multi-Slider",
                    "Διαχείριση Banner Βιτρίνας"
                  )}
                </span>
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  shopBannerSummary.enabled
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
              >
                {shopBannerSummary.enabled ? (
                  <Eye className="w-3 h-3" />
                ) : (
                  <EyeOff className="w-3 h-3" />
                )}
                <span>
                  {shopBannerSummary.enabled
                    ? txt("Vitrinde Açık", "Visible", "Ενεργό")
                    : txt("Vitrinde Kapalı", "Hidden", "Κρυφό")}
                </span>
              </span>
              {shopBannerSummary.thumbnails.length > 0 && (
                <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                  • {shopBannerSummary.thumbnails.length}{" "}
                  {txt("Banner Görseli", "Banner(s)", "Banner")}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {txt(
                "Tek veya çoklu banner görsellerinizi, slayt sıralamanızı ve açma/kapama tercihinizi tek merkezden Vitrin Stüdyosu üzerinden yönetin.",
                "Manage single or multi-slide banners, ordering, and visibility toggle from Visual Theme Studio.",
                "Διαχειριστείτε τα banner σας από το Visual Theme Studio."
              )}
            </p>
            {shopBannerSummary.thumbnails.length > 0 && (
              <div className="flex items-center gap-1.5 pt-1">
                {shopBannerSummary.thumbnails.slice(0, 4).map((thumb, idx) => (
                  <img
                    key={idx}
                    src={thumb}
                    alt={`Banner ${idx + 1}`}
                    className="w-14 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                  />
                ))}
                {shopBannerSummary.thumbnails.length > 4 && (
                  <span className="text-[10px] font-bold text-slate-500 px-1.5">
                    +{shopBannerSummary.thumbnails.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenBannerStudio}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0 whitespace-nowrap"
          >
            <span>
              {txt(
                "Banner & Slider Ayarlarını Yönet",
                "Manage Banners & Slider",
                "Διαχείριση Banner"
              )}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>{txt('Web Sitesi Kapak / Hero Banner Görseli', 'Website Hero Banner Image', 'Εικόνα Banner Ιστότοπου')}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {txt('Ana sayfa vitrininde ve arka plan başlığında kullanılan geniş görseldir.', 'Wide banner image used on your homepage header and storefront.', 'Εικόνα banner που χρησιμοποιείται στην κεφαλίδα.')}
            </p>
          </div>
          {(branding?.hero_image_url || branding?.background_image_url) && (
            <button
              type="button"
              onClick={() => {
                onBrandingChange("hero_image_url", "");
                onBrandingChange("background_image_url", "");
              }}
              className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
              title={txt('Kapağı Kaldır', 'Remove Banner', 'Αφαίρεση')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Banner Önizleme */}
        <div className="h-32 sm:h-40 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 overflow-hidden relative group flex items-center justify-center">
          {branding?.hero_image_url || branding?.background_image_url ? (
            <img
              src={branding?.hero_image_url || branding?.background_image_url}
              alt="Hero Banner Preview"
              className="w-full h-full object-cover transition-transform group-hover:scale-102 duration-300"
            />
          ) : (
            <div className="text-center space-y-1">
              <ImageIcon className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                {txt('Özel Banner Tanımlanmadı (Varsayılan tema görseli gösterilir)', 'No Banner Defined (Default theme image shown)', 'Δεν έχει οριστεί banner')}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {txt('Banner Görsel URL Linki', 'Banner Image URL Link', 'Σύνδεσμος URL Banner')}
            </label>
            <input
              type="url"
              value={branding?.hero_image_url || branding?.background_image_url || ""}
              onChange={(e) => {
                onBrandingChange("hero_image_url", e.target.value);
                onBrandingChange("background_image_url", e.target.value);
              }}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="flex items-center justify-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs">
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{txt('Dosyadan Banner Yükle', 'Upload Banner File', 'Μεταφόρτωση Banner')}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (onBannerUpload) {
                    onBannerUpload(e);
                  } else {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const b64 = ev.target?.result as string;
                        onBrandingChange("hero_image_url", b64);
                        onBrandingChange("background_image_url", b64);
                      };
                      reader.readAsDataURL(file);
                    }
                  }
                }}
              />
            </label>
          </div>
        </div>
        </div>
      )}
    </div>
  );
};
