import React from "react";
import {
  Share2,
  Users,
  X,
  Instagram,
  Facebook,
  Twitter,
  MessageCircle,
  Globe,
  ShieldCheck,
} from "lucide-react";

interface SettingsWebContactSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  multilangEnabled: boolean;
  emails: string[];
  phones: string[];
  updateEmail: (index: number, value: string) => void;
  removeEmail: (index: number) => void;
  addEmail: () => void;
  updatePhone: (index: number, value: string) => void;
  removePhone: (index: number) => void;
  addPhone: () => void;
}

export const SettingsWebContactSection: React.FC<SettingsWebContactSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  multilangEnabled,
  emails,
  phones,
  updateEmail,
  removeEmail,
  addEmail,
  updatePhone,
  removePhone,
  addPhone,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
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

          <div className="space-y-1.5">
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
            {multilangEnabled && (
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded shrink-0">EN</span>
                <input
                  type="text"
                  value={branding?.whatsapp_welcome_message_en || ""}
                  onChange={(e) => onBrandingChange("whatsapp_welcome_message_en", e.target.value)}
                  placeholder="Hello! How can we help you today?"
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                />
              </div>
            )}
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
  );
};
