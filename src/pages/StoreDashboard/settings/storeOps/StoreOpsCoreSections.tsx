import React from "react";
import {
  Globe,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Store,
  User,
  Phone,
  Mail,
  Building,
  Clock,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Linkedin,
  Share2,
} from "lucide-react";
import { motion } from "motion/react";
import { IrpModal } from "../../../../components/IrpModal";

interface StoreOpsProfileSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  isBranchStore: boolean;
  isDeveloperProject?: boolean;
}

export const StoreOpsProfileSection: React.FC<StoreOpsProfileSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  isBranchStore,
  isDeveloperProject,
}) => (
  <motion.div
    key="profile"
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    className="space-y-4"
  >
    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <Store className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
          {isBranchStore
            ? (lang === 'tr' ? 'Şube Temel İletişim & Lokasyon Bilgileri' : 'Branch Basic Contact & Location Profile')
            : isDeveloperProject
            ? (lang === 'tr' ? 'İnşaat / Geliştirici Firma Temel Profil Bilgileri' : 'Developer Company Profile')
            : (lang === 'tr' ? 'İşletme & Mağaza Temel Profil Bilgileri' : 'Business & Store Profile')}
        </h3>
      </div>
      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
        {lang === 'tr' ? 'Sistem Profil Eşzamanlaması' : 'System Synced'}
      </span>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
      {/* Store Name */}
      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          {isBranchStore
            ? (lang === 'tr' ? 'Şube / Tabela Adı' : 'Branch Name')
            : isDeveloperProject
            ? (lang === 'tr' ? 'Kurumsal Firma Adı' : 'Company Name')
            : (lang === 'tr' ? 'Mağaza / Tabela Adı' : 'Store / Brand Name')}
        </label>
        <div className="relative">
          <Store className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={lang === 'tr' ? 'Örn: Seçkin Emlak & Otomotiv' : 'e.g. VIP Store'}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.store_name || branding.name || ""}
            onChange={(e) => {
              onBrandingChange('store_name', e.target.value);
              onBrandingChange('name', e.target.value);
            }}
          />
        </div>
      </div>

      {/* Contact Person */}
      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          {isBranchStore ? (lang === 'tr' ? 'Şube Yetkilisi Adı Soyadı' : 'Branch Manager') : (lang === 'tr' ? 'Yetkili Kişi Adı Soyadı' : 'Contact Person')}
        </label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={lang === 'tr' ? 'Örn: Serdar Erdekli' : 'e.g. John Doe'}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.contact_person || ""}
            onChange={(e) => onBrandingChange('contact_person', e.target.value)}
          />
        </div>
      </div>

      {/* Primary Phone */}
      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          {isBranchStore ? (lang === 'tr' ? 'Şube İletişim Telefonu' : 'Branch Phone') : (lang === 'tr' ? 'İşletme İletişim Telefonu' : 'Primary Phone')}
        </label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Örn: +90 548 890 23 09"
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.phone || ""}
            onChange={(e) => onBrandingChange('phone', e.target.value)}
          />
        </div>
      </div>

      {/* Primary Email */}
      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          {isBranchStore ? (lang === 'tr' ? 'Şube E-Posta Adresi' : 'Branch Email') : (lang === 'tr' ? 'İşletme E-Posta Adresi' : 'Primary Email')}
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="email"
            placeholder="Örn: bilgi@seckinmagaza.com"
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.email || ""}
            onChange={(e) => onBrandingChange('email', e.target.value)}
          />
        </div>
      </div>

      {/* Store Type (Sector) - Hidden on Branches and ProjeLP Developer Stores */}
      {!isBranchStore && !isDeveloperProject && (
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
            {lang === 'tr' ? 'Mağaza Şablon Türü (Sektör)' : 'Store Type'}
          </label>
          <div className="relative">
            <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select
              className="w-full pl-9 pr-7 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 appearance-none cursor-pointer focus:outline-none focus:border-indigo-500"
              value={branding.store_type || "product"}
              onChange={(e) => onBrandingChange('store_type', e.target.value)}
            >
              <option value="developer_project">ProjeLP - İnşaat & Geliştirici Firma</option>
              <option value="product">shopLP - Perakende / Genel Ürün Mağazası</option>
              <option value="cafe_restaurant">horecaLP - Kafeterya, Restoran & Otel</option>
              <option value="real_estate">Emlak Portföy Mağazası</option>
              <option value="automotive">Oto Galeri / Araç İlan Mağazası</option>
              <option value="corporate_website">Kurumsal Web Sitesi (Tanıtım, Hizmet & İletişim)</option>
            </select>
          </div>
        </div>
      )}

      {/* District, City, Country */}
      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'İlçe / Bölge' : 'District'}</label>
        <input
          type="text"
          placeholder="Örn: Alsancak / Beşiktaş"
          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          value={branding.district || ""}
          onChange={(e) => onBrandingChange('district', e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Şehir' : 'City'}</label>
        <input
          type="text"
          placeholder="Örn: Girne / İstanbul"
          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          value={branding.city || ""}
          onChange={(e) => onBrandingChange('city', e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Ülke' : 'Country'}</label>
        <input
          type="text"
          placeholder="Örn: KKTC / Türkiye"
          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          value={branding.country || ""}
          onChange={(e) => onBrandingChange('country', e.target.value)}
        />
      </div>

      {/* Street Address */}
      <div className="space-y-1 md:col-span-3">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          {isDeveloperProject ? (lang === 'tr' ? 'Merkez Satış Ofisi Adresi (Web Sitesinde Görünür)' : 'Sales Office Address') : (lang === 'tr' ? 'İşletme Fiziki Adresi' : 'Street Address')}
        </label>
        <div className="relative">
          <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <textarea
            rows={1}
            placeholder={lang === 'tr' ? 'Örn: Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs' : 'e.g. Main Street No:12'}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
            value={branding.address || ""}
            onChange={(e) => onBrandingChange('address', e.target.value)}
          />
        </div>
      </div>

      {/* Google Maps URLs */}
      <div className="space-y-1 md:col-span-1.5">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Google Maps Konum Linki' : 'Google Maps URL'}</label>
        <div className="relative">
          <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="https://maps.app.goo.gl/..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.google_maps_url || ""}
            onChange={(e) => onBrandingChange('google_maps_url', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1 md:col-span-2">
        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Google Maps Embed Kodu / URL' : 'Google Maps Embed'}</label>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder='https://www.google.com/maps/embed?...'
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.google_maps_embed || ""}
            onChange={(e) => onBrandingChange('google_maps_embed', e.target.value)}
          />
        </div>
      </div>

      {/* Corporate Social Media Links (Visible directly in ProjeLP Firma & İletişim) */}
      {isDeveloperProject && (
        <div className="md:col-span-3 pt-3 mt-1 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                {lang === 'tr' ? 'Kurumsal Sosyal Medya Hesapları (Web Sitesinde Görünür)' : 'Corporate Social Media Links'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-semibold">
              {lang === 'tr' ? 'İletişim ve Alt Bilgide Listelenir' : 'Visible in Footer & Contact'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              { field: 'instagram_url', key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/atolldevelopment', Icon: Instagram, iconColor: 'text-pink-500' },
              { field: 'facebook_url', key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/atolldevelopment', Icon: Facebook, iconColor: 'text-blue-600' },
              { field: 'youtube_url', key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@atolldevelopment', Icon: Youtube, iconColor: 'text-red-600' },
              { field: 'linkedin_url', key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/...', Icon: Linkedin, iconColor: 'text-sky-700' },
              { field: 'twitter_url', key: 'twitter', label: 'X (Twitter)', placeholder: 'https://x.com/atolldevelopment', Icon: Twitter, iconColor: 'text-slate-700 dark:text-slate-300' },
              { field: 'tiktok_url', key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@atolldevelopment', Icon: Globe, iconColor: 'text-emerald-600' },
            ].map(({ field, key, label, placeholder, Icon, iconColor }) => {
              const currentDevCfg = typeof branding?.developer_web_config === 'object' && branding.developer_web_config
                ? branding.developer_web_config
                : {};
              const val =
                branding?.[field] ??
                branding?.social_media?.[key] ??
                currentDevCfg?.social_links?.[key] ??
                "";
              return (
                <div key={field} className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Icon className={`w-3 h-3 ${iconColor}`} />
                    <span>{label}</span>
                  </label>
                  <input
                    type="text"
                    placeholder={placeholder}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-medium text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                    value={val}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      onBrandingChange(field, nextVal);
                      onBrandingChange('social_media', {
                        ...(branding?.social_media || {}),
                        [key]: nextVal,
                      });
                      onBrandingChange('developer_web_config', {
                        ...currentDevCfg,
                        social_links: {
                          ...(currentDevCfg?.social_links || {}),
                          [key]: nextVal,
                        },
                      });
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  </motion.div>
);

interface StoreOpsWorkingHoursSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
}

export const StoreOpsWorkingHoursSection: React.FC<StoreOpsWorkingHoursSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
}) => (
  <motion.div
    key="working_hours"
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    className="space-y-3"
  >
    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-amber-500" />
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
          {lang === 'tr' ? 'Çalışma Günleri & Saatleri Yönetimi' : 'Working Hours Schedule'}
        </h3>
      </div>
      <span className="text-[10px] text-slate-400 font-medium">
        {lang === 'tr' ? 'Web sitesi alt bilgisinde görünür' : 'Visible on storefront'}
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
      {/* Weekdays */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
        <span className="font-bold text-slate-800 dark:text-slate-200 block">
          {lang === 'tr' ? 'Pazartesi - Cuma (Hafta İçi)' : 'Mon - Fri (Weekdays)'}
        </span>
        <input
          type="text"
          placeholder="09:00 - 19:00"
          className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100"
          value={branding.working_hours?.weekdays || "09:00 - 19:00"}
          onChange={(e) => {
            const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
            onBrandingChange('working_hours', { ...currentWh, weekdays: e.target.value });
          }}
        />
      </div>

      {/* Saturday */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-800 dark:text-slate-200">
            {lang === 'tr' ? 'Cumartesi' : 'Saturday'}
          </span>
          <label className="flex items-center gap-1 cursor-pointer text-[10px] font-semibold text-slate-500">
            <input
              type="checkbox"
              checked={!!branding.working_hours?.is_saturday_closed}
              onChange={(e) => {
                const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
                onBrandingChange('working_hours', { ...currentWh, is_saturday_closed: e.target.checked });
              }}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span>{lang === 'tr' ? 'Kapalı' : 'Closed'}</span>
          </label>
        </div>
        <input
          type="text"
          disabled={branding.working_hours?.is_saturday_closed}
          placeholder="09:00 - 19:00"
          className={`w-full px-2.5 py-1.5 border rounded-lg text-xs font-semibold ${
            branding.working_hours?.is_saturday_closed
              ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 border-slate-200 dark:border-slate-800'
              : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
          }`}
          value={branding.working_hours?.is_saturday_closed ? (lang === 'tr' ? 'Kapalı' : 'Closed') : (branding.working_hours?.saturday || "09:00 - 19:00")}
          onChange={(e) => {
            const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
            onBrandingChange('working_hours', { ...currentWh, saturday: e.target.value });
          }}
        />
      </div>

      {/* Sunday */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-800 dark:text-slate-200">
            {lang === 'tr' ? 'Pazar' : 'Sunday'}
          </span>
          <label className="flex items-center gap-1 cursor-pointer text-[10px] font-semibold text-slate-500">
            <input
              type="checkbox"
              checked={branding.working_hours?.is_sunday_closed ?? true}
              onChange={(e) => {
                const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
                onBrandingChange('working_hours', { ...currentWh, is_sunday_closed: e.target.checked });
              }}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span>{lang === 'tr' ? 'Kapalı' : 'Closed'}</span>
          </label>
        </div>
        <input
          type="text"
          disabled={branding.working_hours?.is_sunday_closed ?? true}
          placeholder={lang === 'tr' ? 'Kapalı' : 'Closed'}
          className={`w-full px-2.5 py-1.5 border rounded-lg text-xs font-semibold ${
            (branding.working_hours?.is_sunday_closed ?? true)
              ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 border-slate-200 dark:border-slate-800'
              : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
          }`}
          value={(branding.working_hours?.is_sunday_closed ?? true) ? (lang === 'tr' ? 'Kapalı' : 'Closed') : (branding.working_hours?.sunday || "10:00 - 18:00")}
          onChange={(e) => {
            const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
            onBrandingChange('working_hours', { ...currentWh, sunday: e.target.value });
          }}
        />
      </div>
    </div>

    {/* Working Hours Note */}
    <div className="space-y-1 pt-1">
      <label className="text-[10.5px] font-semibold text-slate-500">
        {lang === 'tr' ? 'Özel Çalışma Notu (Resmi tatil, öğle arası vb.)' : 'Custom Hours Note'}
      </label>
      <input
        type="text"
        placeholder={lang === 'tr' ? 'Örn: Pazar günleri ve resmi tatillerde kapalıyız.' : 'e.g. Closed on public holidays'}
        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-slate-100 font-medium"
        value={branding.working_hours?.note || ""}
        onChange={(e) => {
          const currentWh = typeof branding.working_hours === 'object' ? branding.working_hours : {};
          onBrandingChange('working_hours', { ...currentWh, note: e.target.value });
        }}
      />
    </div>
  </motion.div>
);

interface StoreOpsSecuritySectionProps {
  lang: string;
  storeCode?: string;
  isIrpModalOpen: boolean;
  setIsIrpModalOpen: (open: boolean) => void;
}

export const StoreOpsSecuritySection: React.FC<StoreOpsSecuritySectionProps> = ({
  lang,
  storeCode,
  isIrpModalOpen,
  setIsIrpModalOpen,
}) => (
  <motion.div
    key="security"
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    className="space-y-3"
  >
    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
          {lang === 'tr' ? 'Kurumsal Güvenlik & Mağaza Kodu' : 'Security & Store Code'}
        </h3>
      </div>
      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
        {lang === 'tr' ? 'Aktif Korumalı' : 'Active Protection'}
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center bg-slate-900 text-white p-4 rounded-xl border border-slate-800">
      <div className="md:col-span-2 space-y-1">
        <h4 className="text-xs font-bold text-emerald-400">
          {lang === 'tr' ? 'Çok Faktörlü İzolasyon Güvenlik Kodu' : 'Multi-Tenant Isolation Code'}
        </h4>
        <p className="text-[11px] text-slate-300 leading-snug">
          {lang === 'tr'
            ? 'Personel ve yöneticileriniz giriş ekranında bu kodu kullanarak mağaza verilerinize yetkisiz erişimi engeller.'
            : 'Staff and managers use this unique code on the login screen for multi-tenant account protection.'}
        </p>
      </div>

      <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-center flex flex-col items-center justify-center gap-1">
        <span className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">
          {lang === 'tr' ? 'MAĞAZA KODU' : 'STORE CODE'}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-lg font-black tracking-widest font-mono text-white">
            {storeCode || 'LP-XXXXXX'}
          </span>
          <button
            onClick={() => {
              navigator.clipboard.writeText(storeCode || 'LP-XXXXXX');
              alert(lang === 'tr' ? 'Kopyalandı!' : 'Copied!');
            }}
            type="button"
            className="p-1 hover:bg-slate-700 rounded transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-300" />
          </button>
        </div>
      </div>
    </div>

    <div className="flex items-center gap-3 pt-1">
      <button
        type="button"
        onClick={() => setIsIrpModalOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition-colors cursor-pointer border border-rose-500/20"
      >
        <ShieldAlert className="w-3.5 h-3.5" />
        {lang === 'tr' ? 'Olay Müdahale Planı (IRP)' : 'Incident Response Plan (IRP)'}
      </button>
    </div>

    <IrpModal isOpen={isIrpModalOpen} onClose={() => setIsIrpModalOpen(false)} lang={lang} />
  </motion.div>
);
