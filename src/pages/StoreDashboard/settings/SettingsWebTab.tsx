import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ShopThemeStudio } from "../../../components/dashboard/ShopThemeStudio";
import { HorecaThemeStudio } from "../../../components/dashboard/HorecaThemeStudio";
import { BookstoreThemeStudio } from "../../../components/dashboard/BookstoreThemeStudio";
import { WebReviewsAndAlertsPanel } from "../../../components/dashboard/WebReviewsAndAlertsPanel";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { normalizeImageUrl } from "../../../utils/imageUtils";
import {
  Palette,
  Tag,
  FileText,
  Share2,
  BarChart3,
  Users,
  Save,
  RefreshCw,
  X,
  Instagram,
  Facebook,
  Twitter,
  MessageCircle,
  ExternalLink,
  BookOpen,
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  CheckCircle2,
  Globe,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  generateDefaultPrivacyPolicy,
  generateDefaultDeliveryAndReturnPolicy,
  generateDefaultDistanceSalesAgreement,
  generateDefaultPreInfoForm,
  resolveStoreLegalProfile,
} from "../../../utils/shopLegalGenerator";
import { IyzicoPaymentBadges } from "../../../components/showcase/IyzicoPaymentBadges";

interface SettingsWebTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  isPortfolio: boolean;
  currentUser: any;
  emails: string[];
  phones: string[];
  updateEmail: (index: number, value: string) => void;
  removeEmail: (index: number) => void;
  addEmail: () => void;
  updatePhone: (index: number, value: string) => void;
  removePhone: (index: number) => void;
  addPhone: () => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBannerUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  users: any[];
  onAddUser: () => void;
  onDeleteUser: (id: number) => void;
  onSaveBranding?: () => void;
  savingBranding?: boolean;
}

export const SettingsWebTab = ({
  branding,
  onBrandingChange,
  lang,
  isPortfolio,
  currentUser,
  emails,
  phones,
  updateEmail,
  removeEmail,
  addEmail,
  updatePhone,
  removePhone,
  addPhone,
  onLogoUpload,
  onFaviconUpload,
  onBannerUpload,
  users,
  onAddUser,
  onDeleteUser,
  onSaveBranding,
  savingBranding,
}: SettingsWebTabProps) => {
  const txt = (tr: string, en: string, el: string) => (lang === "tr" ? tr : lang === "el" ? el : en);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const normalizedLogoUrl = normalizeImageUrl(branding?.logo_url);
  const normalizedFaviconUrl = normalizeImageUrl(branding?.favicon_url);

  useEffect(() => {
    setLogoLoadError(false);
  }, [branding?.logo_url]);

  const domainId = resolveDomainId(branding);
  const isCafeRestaurant = domainId === 'HORECA' || domainId === 'HOTEL';
  const isBookstore = domainId === 'BOOKSTORE';
  const isCorporateWebsite = Boolean(
    String(domainId) === 'CORPORATE_WEB' ||
    branding?.store_type === 'corporate_website' ||
    branding?.store_type === 'corporate' ||
    branding?.store_type === 'website' ||
    branding?.store_type === 'weblp' ||
    branding?.page_layout_settings?.sector === 'corporate_website' ||
    branding?.page_layout_settings?.sector === 'corporate' ||
    branding?.page_layout_settings?.sector === 'weblp' ||
    branding?.sector === 'corporate_website'
  );

  const [activeSubTab, setActiveSubTab] = useState<'brand' | 'theme' | 'labels' | 'legal' | 'contact' | 'analytics' | 'reviews_alerts'>('brand');

  const subNavItems = [
    { id: 'brand', label: txt('Logo & Favicon', 'Logo & Favicon', 'Λογότυπο & Favicon'), icon: ImageIcon, show: true },
    { id: 'theme', label: txt('Vitrin & Görsel Tasarım Stüdyosu', 'Visual Theme Studio', 'Βιτρίνα & Στούντιο Σχεδίασης'), icon: Palette, show: !isCorporateWebsite },
    { id: 'legal', label: txt('Hakkımızda & Politikalar', 'About & Policies', 'Σχετικά & Πολιτικές'), icon: FileText, show: !isPortfolio && !isCafeRestaurant && !isCorporateWebsite },
    { id: 'contact', label: txt('İletişim & Sosyal Giriş', 'Contact & Social Auth', 'Επικοινωνία'), icon: Share2, show: true },
    { id: 'analytics', label: txt('SEO & Analitik', 'SEO & Analytics', 'SEO & Αναλυτικά'), icon: BarChart3, show: true },
    { id: 'reviews_alerts', label: txt('Yorumlar & Stok/Fiyat Talepleri', 'Reviews & Stock/Price Alerts', 'Κριτικές & Ειδοποιήσεις'), icon: MessageCircle, show: !isCorporateWebsite },
  ].filter(item => item.show);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto space-y-4 pb-12"
    >
      {/* Upper Horizontal Bar: Micro Sub-Nav Tabs & Top Action */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {subNavItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400 dark:text-indigo-600" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {onSaveBranding && (
          <button
            type="button"
            onClick={onSaveBranding}
            disabled={savingBranding}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 ml-auto shrink-0"
          >
            {savingBranding ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{txt('Kaydediliyor...', 'Saving...', 'Aποθήκευση...')}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{txt('Değişiklikleri Kaydet', 'Save Changes', 'Αποθήκευση')}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* SUB-TAB 0: LOGO & FAVICON & MARKA KİMLİĞİ */}
      {activeSubTab === 'brand' && (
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

          {/* 3. WEB SİTESİ KAPAK / HERO BANNER GÖRSELİ */}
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
        </div>
      )}

      {/* SUB-TAB 1: TEMA VE VİTRİN STÜDYOSU */}
      {activeSubTab === 'theme' && !isCorporateWebsite && (
        <div className="space-y-4">
          {isBookstore ? (
            <BookstoreThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
              storeId={branding?.id || branding?.slug}
            />
          ) : isCafeRestaurant ? (
            <HorecaThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
              storeId={branding?.id || branding?.slug}
            />
          ) : (
            <ShopThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
            />
          )}
        </div>
      )}

      {/* SUB-TAB 2: HAKKIMIZDA VE YASAL POLİTİKALAR */}
      {activeSubTab === 'legal' && !isPortfolio && !isCafeRestaurant && !isCorporateWebsite && (
        <div className="space-y-4">
          {/* iyzico & Sanal POS Yasal Uyumluluk Başlığı + Resmi Firma Bilgilerinden Otomatik Doldur */}
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50/70 to-slate-50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 p-4 rounded-2xl border border-blue-200/80 dark:border-indigo-900/60 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt(
                    'iyzico Sanal POS & E-Ticaret Yasal Uyumluluk Paketi',
                    'iyzico Virtual POS & E-Commerce Legal Compliance Suite',
                    'Πακέτο Νομικής Συμμόρφωσης iyzico & E-Commerce'
                  )}
                </h3>
                <span className="text-[9px] font-black px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-md border border-emerald-300 dark:border-emerald-800">
                  {txt('Aktif & Resmi Bilgilerden Beslenir', 'Active & Synced with Official Info', 'Ενεργό')}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {txt(
                  'Gizlilik Politikası, Teslimat ve İade, Mesafeli Satış Sözleşmesi, Ön Bilgilendirme Formu ile "iyzico ile Öde", Visa ve MasterCard logoları mağaza vitrininizde ve ödeme adımında resmi firma bilgilerinizden (Ünvan, Vergi Dairesi/VKN, MERSİS, Adres, Telefon) otomatik olarak beslenir.',
                  'Privacy Policy, Delivery & Return, Distance Sales Agreement, Pre-Information Form and "Pay with iyzico", Visa & MasterCard logos are automatically populated on your storefront and checkout from your official company credentials.',
                  'Οι νομικές σελίδες και τα λογότυπα πληρωμών ενημερώνονται αυτόματα από τα επίσημα στοιχεία της εταιρείας σας.'
                )}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-600 dark:text-slate-400">
                <span>
                  <strong className="text-slate-800 dark:text-slate-200">Resmi Ünvan:</strong>{" "}
                  {resolveStoreLegalProfile(branding).legalName}
                </span>
                {resolveStoreLegalProfile(branding).taxNumber && (
                  <span>
                    <strong className="text-slate-800 dark:text-slate-200">VKN / VD:</strong>{" "}
                    {[resolveStoreLegalProfile(branding).taxOffice, resolveStoreLegalProfile(branding).taxNumber].filter(Boolean).join(" / ")}
                  </span>
                )}
                <span>
                  <strong className="text-slate-800 dark:text-slate-200">Adres:</strong>{" "}
                  {resolveStoreLegalProfile(branding).address}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const privacyText = generateDefaultPrivacyPolicy(branding, lang);
                  const deliveryReturnText = generateDefaultDeliveryAndReturnPolicy(branding, lang);
                  const salesAgreementText = generateDefaultDistanceSalesAgreement(branding, lang);
                  const preInfoText = generateDefaultPreInfoForm(branding, lang);
                  onBrandingChange("legal_pages", {
                    ...(branding?.legal_pages || {}),
                    privacy_policy: privacyText,
                    kvkk: privacyText,
                    delivery_return: deliveryReturnText,
                    return_policy: deliveryReturnText,
                    shipping_policy: deliveryReturnText,
                    sales_agreement: salesAgreementText,
                    pre_info: preInfoText,
                  });
                }}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {txt(
                  'Resmi Firma Bilgilerinden Sözleşmeleri Oluştur / Yenile',
                  'Generate / Refresh Contracts from Official Info',
                  'Δημιουργία Συμβάσεων από Επίσημα Στοιχεία'
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 1. GİZLİLİK POLİTİKASI & KVKK */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('Gizlilik Politikası ve KVKK Aydınlatma Metni', 'Privacy Policy & KVKK Notice', 'Πολιτική Απορρήτου')}
                </h3>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
                  iyzico & Yasal Zorunlu
                </span>
              </div>
              <textarea
                className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
                value={
                  (typeof branding?.legal_pages?.privacy_policy === 'string'
                    ? branding?.legal_pages?.privacy_policy
                    : branding?.legal_pages?.privacy_policy?.content) ||
                  (typeof branding?.legal_pages?.kvkk === 'string'
                    ? branding?.legal_pages?.kvkk
                    : branding?.legal_pages?.kvkk?.content) ||
                  generateDefaultPrivacyPolicy(branding, lang)
                }
                onChange={(e) =>
                  onBrandingChange("legal_pages", {
                    ...branding?.legal_pages,
                    privacy_policy: e.target.value,
                    kvkk: e.target.value,
                  })
                }
              />
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
                  </p>
                  <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                    {window.location.origin}/api/public/store/{branding?.slug}/privacy
                  </code>
                </div>
                <a
                  href={`${window.location.origin}/api/public/store/${branding?.slug}/privacy`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* 2. TESLİMAT VE İADE KOŞULLARI */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('Teslimat ve İade Koşulları', 'Delivery & Return Conditions', 'Όροι Παράδοσης & Επιστροφής')}
                </h3>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
                  iyzico & Merchant Zorunlu
                </span>
              </div>
              <textarea
                className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
                value={
                  (typeof branding?.legal_pages?.delivery_return === 'string'
                    ? branding?.legal_pages?.delivery_return
                    : branding?.legal_pages?.delivery_return?.content) ||
                  (typeof branding?.legal_pages?.return_policy === 'string'
                    ? branding?.legal_pages?.return_policy
                    : branding?.legal_pages?.return_policy?.content) ||
                  generateDefaultDeliveryAndReturnPolicy(branding, lang)
                }
                onChange={(e) =>
                  onBrandingChange("legal_pages", {
                    ...branding?.legal_pages,
                    delivery_return: e.target.value,
                    return_policy: e.target.value,
                  })
                }
              />
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
                  </p>
                  <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                    {window.location.origin}/api/public/store/{branding?.slug}/delivery-return
                  </code>
                </div>
                <a
                  href={`${window.location.origin}/api/public/store/${branding?.slug}/delivery-return`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* 3. MESAFELİ SATIŞ SÖZLEŞMESİ (TARAFLAR, YASAL MEVZUAT, TESLİMAT-İADE) */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('Mesafeli Satış Sözleşmesi (Taraflar & Yasal Mevzuat)', 'Distance Sales Agreement', 'Σύμβαση Πώλησης εξ Αποστάσεως')}
                </h3>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
                  iyzico & 6502 Kanun Zorunlu
                </span>
              </div>
              <textarea
                className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
                value={
                  (typeof branding?.legal_pages?.sales_agreement === 'string'
                    ? branding?.legal_pages?.sales_agreement
                    : branding?.legal_pages?.sales_agreement?.content) ||
                  generateDefaultDistanceSalesAgreement(branding, lang)
                }
                onChange={(e) =>
                  onBrandingChange("legal_pages", {
                    ...branding?.legal_pages,
                    sales_agreement: e.target.value,
                  })
                }
              />
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
                  </p>
                  <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                    {window.location.origin}/api/public/store/{branding?.slug}/distance-sales-agreement
                  </code>
                </div>
                <a
                  href={`${window.location.origin}/api/public/store/${branding?.slug}/distance-sales-agreement`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* 4. HAKKIMIZDA METNİ VE LOGOLAR */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('Hakkımızda Metni & Ödeme Logoları Önizleme', 'About Store & Payment Logos Preview', 'Σχετικά με Εμάς & Λογότυπα')}
                </h3>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-md border border-emerald-200 dark:border-emerald-800">
                  Kurumsal & Logolar
                </span>
              </div>
              <textarea
                className="w-full h-24 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
                value={branding?.about_text || ""}
                onChange={(e) => onBrandingChange("about_text", e.target.value)}
                placeholder={txt('Mağazanız hakkında kurumsal bilgi metni yazın...', 'Write company background information...', 'Γράψτε πληροφορίες σχετικά με το κατάστημά σας...')}
              />
              <div className="pt-1">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  {txt('Vitrinde ve Ödeme Ekranında Gösterilen Resmi Logolar', 'Official Logos Displayed on Storefront & Checkout', 'Επίσημα Λογότυπα')}
                </p>
                <IyzicoPaymentBadges variant="checkout" lang={lang} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: İLETİŞİM VE SOSYAL MEDYA */}
      {activeSubTab === 'contact' && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contact Emails & Phones */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider pb-1 border-b border-slate-100 dark:border-slate-800">
                {txt('E-Posta & Telefon Yönetimi', 'Manage Emails & Phones', 'Διαχείριση Email & Tηλεφώνων')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {txt('E-Posta Adresleri', 'Emails', 'Emails')}
                    </span>
                    <button
                      type="button"
                      onClick={addEmail}
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      + {txt('Ekle', 'Add', 'Προσθήκη')}
                    </button>
                  </div>
                  {emails.map((email, idx) => (
                    <div key={idx} className="flex gap-1.5 items-center">
                      <input
                        className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                        value={email}
                        onChange={(e) => updateEmail(idx, e.target.value)}
                      />
                      {emails.length > 1 && (
                        <button type="button" onClick={() => removeEmail(idx)} className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {txt('Telefon Numaraları', 'Phones', 'Τηλέφωνα')}
                    </span>
                    <button
                      type="button"
                      onClick={addPhone}
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      + {txt('Ekle', 'Add', 'Προσθήκη')}
                    </button>
                  </div>
                  {phones.map((phone, idx) => (
                    <div key={idx} className="flex gap-1.5 items-center">
                      <input
                        className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                        value={phone}
                        onChange={(e) => updatePhone(idx, e.target.value)}
                      />
                      {phones.length > 1 && (
                        <button type="button" onClick={() => removePhone(idx)} className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider pb-1 border-b border-slate-100 dark:border-slate-800">
                {txt('Sosyal Medya Bağlantıları', 'Social Media Links', 'Σύνδεσμοι Social Media')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { icon: <Instagram className="w-3.5 h-3.5 text-pink-500" />, key: "instagram_url", label: "Instagram", placeholder: "@kullaniciadi veya https://..." },
                  { icon: <Facebook className="w-3.5 h-3.5 text-blue-600" />, key: "facebook_url", label: "Facebook", placeholder: "facebook.com/sayfa" },
                  { icon: <Twitter className="w-3.5 h-3.5 text-sky-500" />, key: "twitter_url", label: "Twitter (X)", placeholder: "@kullaniciadi" },
                  { icon: <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />, key: "whatsapp_number", label: "WhatsApp", placeholder: "+90 5XX XXX XX XX" },
                  { icon: <Globe className="w-3.5 h-3.5 text-red-500" />, key: "youtube_url", label: "YouTube", placeholder: "youtube.com/@kanal" },
                  { icon: <Share2 className="w-3.5 h-3.5 text-slate-900 dark:text-white" />, key: "tiktok_url", label: "TikTok", placeholder: "tiktok.com/@hesap" },
                  { icon: <Users className="w-3.5 h-3.5 text-blue-700" />, key: "linkedin_url", label: "LinkedIn", placeholder: "linkedin.com/company/..." },
                ].map((social) => (
                  <div key={social.key} className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="p-1 bg-white dark:bg-slate-700 rounded-lg shadow-2xs">{social.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">{social.label}</p>
                      <input
                        className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white outline-none placeholder:text-slate-300"
                        placeholder={social.placeholder}
                        value={branding?.[social.key as keyof typeof branding] || branding?.social_media?.[social.key.replace("_url", "")] || ""}
                        onChange={(e) => onBrandingChange(social.key as any, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Canlı WhatsApp Destek Balonu & KVKK Çerez Bandı + Müşteri Sosyal Giriş Ayarları */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            {/* Canlı WhatsApp & KVKK Çerez Bandı */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-emerald-500" />
                  {txt('Canlı WhatsApp Destek Balonu & KVKK Çerez Bandı', 'Live WhatsApp Widget & Cookie Banner', 'Ζωντανή Υποστήριξη WhatsApp & Cookies')}
                </h5>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-md">
                  {txt('Vitrinde Canlı', 'Live on Storefront', 'Ενεργό')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {txt('WhatsApp Destek Balonu', 'WhatsApp Floating Widget', 'WhatsApp Widget')}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      {txt('Sağ altta hızlı müşteri sohbeti', 'Floating live chat button', 'Κουμπί συνομιλίας')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={branding?.whatsapp_widget_enabled !== false}
                    onChange={(e) => onBrandingChange("whatsapp_widget_enabled", e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {txt('KVKK & Çerez Onay Bandı', 'GDPR / KVKK Cookie Banner', 'Cookie Consent Banner')}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      {txt('İlk ziyarette yasal çerez bildirimi', 'First-visit cookie consent bar', 'Ειδοποίηση cookies')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={branding?.cookie_banner_enabled !== false}
                    onChange={(e) => onBrandingChange("cookie_banner_enabled", e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {txt('WhatsApp Karşılama Mesajı', 'WhatsApp Welcome Message', 'Μήνυμα Καλωσορίσματος WhatsApp')}
                </label>
                <input
                  type="text"
                  value={branding?.whatsapp_welcome_message || ""}
                  onChange={(e) => onBrandingChange("whatsapp_welcome_message", e.target.value)}
                  placeholder={txt('Merhaba! Size nasıl yardımcı olabiliriz?', 'Hello! How can we help you today?', 'Γεια σας! Πώς μπορούμε να βοηθήσουμε;')}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Müşteri Sosyal Giriş Ayarları (Google & Facebook OAuth) */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  {txt('Google & Facebook ile Müşteri Hesap Girişi', 'Google & Facebook Customer Login', 'Σύνδεση Πελατών με Google & Facebook')}
                </h5>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-md">
                  1-Tıkla Üyelik & Giriş
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {txt('Google ile Giriş / Kayıt', 'Sign in with Google', 'Σύνδεση με Google')}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      {txt('Müşteriler Google hesabıyla bağlanır', 'Customers sign in via Google', 'Σύνδεση Google')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={branding?.social_login_settings?.google_enabled !== false}
                    onChange={(e) =>
                      onBrandingChange("social_login_settings", {
                        ...(branding?.social_login_settings || {}),
                        google_enabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {txt('Facebook ile Giriş / Kayıt', 'Sign in with Facebook', 'Σύνδεση με Facebook')}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      {txt('Müşteriler Facebook ile bağlanır', 'Customers sign in via Facebook', 'Σύνδεση Facebook')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={branding?.social_login_settings?.facebook_enabled !== false}
                    onChange={(e) =>
                      onBrandingChange("social_login_settings", {
                        ...(branding?.social_login_settings || {}),
                        facebook_enabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase">
                    {txt('Özel Google Client ID (Opsiyonel)', 'Custom Google Client ID (Optional)', 'Google Client ID')}
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    value={branding?.social_login_settings?.google_client_id || ""}
                    onChange={(e) =>
                      onBrandingChange("social_login_settings", {
                        ...(branding?.social_login_settings || {}),
                        google_client_id: e.target.value,
                      })
                    }
                    placeholder={txt('Boş bırakılırsa sistem OAuth kullanılır', 'System OAuth used if blank', 'Προαιρετικό')}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase">
                    {txt('Özel Facebook App ID (Opsiyonel)', 'Custom Facebook App ID (Optional)', 'Facebook App ID')}
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    value={branding?.social_login_settings?.facebook_app_id || ""}
                    onChange={(e) =>
                      onBrandingChange("social_login_settings", {
                        ...(branding?.social_login_settings || {}),
                        facebook_app_id: e.target.value,
                      })
                    }
                    placeholder={txt('Boş bırakılırsa hızlı sosyal giriş çalışır', 'Direct social auth if blank', 'Προαιρετικό')}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: SEO VE ANALİTİK */}
      {activeSubTab === 'analytics' && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
              {txt('Google SEO Meta & Dijital Analitik Kodları', 'Google SEO Meta & Digital Analytics', 'Google Analytics & SEO')}
            </h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
              {txt('Web Vitrini <head> İle Canlı Senkronize', 'Live Synced with Storefront <head>', 'Συγχρονισμένο')}
            </span>
          </div>

          {/* SEO Başlık, Açıklama ve Anahtar Kelimeler */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {txt('SEO Sayfa Başlığı (Meta Title)', 'SEO Meta Title', 'Τίτλος SEO')}
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                placeholder={branding?.store_name || branding?.name || "Resmi Online Mağaza"}
                value={
                  branding?.meta_settings && typeof branding.meta_settings === "object"
                    ? branding.meta_settings.meta_title || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.meta_title = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {txt('SEO Açıklaması (Meta Description)', 'SEO Meta Description', 'Περιγραφή SEO')}
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                placeholder={txt('Google arama sonuçlarında görünecek özet açıklama...', 'Summary shown in Google search results...', 'Περιγραφή...')}
                value={
                  branding?.meta_settings && typeof branding.meta_settings === "object"
                    ? branding.meta_settings.meta_description || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.meta_description = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {txt('Anahtar Kelimeler (Meta Keywords)', 'Meta Keywords', 'Λέξεις-κλειδιά')}
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                placeholder="online alışveriş, mağaza, hızlı kargo..."
                value={
                  branding?.meta_settings && typeof branding.meta_settings === "object"
                    ? branding.meta_settings.meta_keywords || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.meta_keywords = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Google Analytics ID (GA4)
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
                placeholder="G-XXXXXXXXXX"
                value={
                  branding?.meta_settings &&
                  typeof branding.meta_settings === "object" &&
                  !Array.isArray(branding.meta_settings)
                    ? branding.meta_settings.ga_measurement_id || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.ga_measurement_id = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
              <p className="text-[9px] text-slate-400">{txt("Örn: G-XXXXXXXXXX", "e.g., G-XXXXXXXXXX", "π.χ. G-XXXXXXXXXX")}</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Google Tag Manager (GTM) ID
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
                placeholder="GTM-XXXXXXX"
                value={
                  branding?.meta_settings &&
                  typeof branding.meta_settings === "object" &&
                  !Array.isArray(branding.meta_settings)
                    ? branding.meta_settings.gtm_id || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.gtm_id = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
              <p className="text-[9px] text-slate-400">{txt("Örn: GTM-XXXXXXX", "e.g., GTM-XXXXXXX", "π.χ. GTM-XXXXXXX")}</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Search Console Kodu
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
                placeholder="Content Değeri"
                value={
                  branding?.meta_settings &&
                  typeof branding.meta_settings === "object" &&
                  !Array.isArray(branding.meta_settings)
                    ? branding.meta_settings.gsc_id || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.gsc_id = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
              <p className="text-[9px] text-slate-400">{txt("google-site-verification değeri", "Site verification meta content", "Τιμή περιεχομένου επαλήθευσης")}</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Meta / Facebook Pixel ID
              </label>
              <input
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
                placeholder="123456789012345"
                value={
                  branding?.meta_settings &&
                  typeof branding.meta_settings === "object" &&
                  !Array.isArray(branding.meta_settings)
                    ? branding.meta_settings.pixel_id || ""
                    : ""
                }
                onChange={(e) => {
                  const newSettings = { ...(branding?.meta_settings || {}) };
                  newSettings.pixel_id = e.target.value;
                  onBrandingChange("meta_settings", newSettings);
                }}
              />
              <p className="text-[9px] text-slate-400">{txt("Meta Reklam Dönüşüm Pixel Kodu", "Meta Ads Pixel ID", "Meta Pixel ID")}</p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 6: MÜŞTERİ YORUMLARI VE STOK/FİYAT TALEPLERİ */}
      {activeSubTab === 'reviews_alerts' && (
        <WebReviewsAndAlertsPanel
          storeId={branding?.id ? Number(branding.id) : undefined}
          lang={lang}
        />
      )}
    </motion.div>
  );
};
