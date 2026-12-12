import React, { Suspense } from "react";
import { motion } from "motion/react";
import {
  Phone,
  MessageCircle,
  MapPin,
  Mail,
  Clock,
  Instagram,
  Facebook,
  Twitter,
  Send,
  Navigation,
  Building2,
} from "lucide-react";
import { LookPriceFooterBadge } from "../common/LookPriceFooterBadge";
import {
  CorporateWebsiteConfig,
  CorporateCustomPage,
  CorporatePalette,
} from "./corporateConfigAndTheme";

const StoreMapSection = React.lazy(() =>
  import("../StoreMapSection").then((m) => ({ default: m.StoreMapSection }))
);

interface CorporateContactSectionProps {
  store: any;
  config: CorporateWebsiteConfig;
  palette: CorporatePalette;
  isDark: boolean;
  displayStoreName: string;
  allPhones: string[];
  whatsappNumber: string;
  primaryEmail: string;
  storeAddress: string;
  getWhatsAppUrl: (customMsg?: string) => string;
  resolvedMapEmbedUrl: string;
  directionsUrl: string;
  leadName: string;
  setLeadName: (v: string) => void;
  leadPhone: string;
  setLeadPhone: (v: string) => void;
  leadSubject: string;
  setLeadSubject: (v: string) => void;
  leadMessage: string;
  setLeadMessage: (v: string) => void;
  leadSubmitted: boolean;
  handleLeadFormSubmit: (e: React.FormEvent) => void;
}

export const CorporateContactSection: React.FC<CorporateContactSectionProps> = ({
  store,
  config,
  palette,
  isDark,
  displayStoreName,
  allPhones,
  whatsappNumber,
  primaryEmail,
  storeAddress,
  getWhatsAppUrl,
  resolvedMapEmbedUrl,
  directionsUrl,
  leadName,
  setLeadName,
  leadPhone,
  setLeadPhone,
  leadSubject,
  setLeadSubject,
  leadMessage,
  setLeadMessage,
  leadSubmitted,
  handleLeadFormSubmit,
}) => {
  return (
    <section
      id="iletisim"
      className={`py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t ${
        isDark ? "bg-slate-900/70 border-slate-800" : "bg-white border-slate-200"
      }`}
    >
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          {config.contact_section?.badge && (
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{config.contact_section.badge}</span>
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
            {config.contact_section?.title || "İletişim & Konum Bilgilerimiz"}
          </h2>
          {config.contact_section?.subtitle && (
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              {config.contact_section.subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Contact Credentials & Quick Lead Form */}
          <div className="lg:col-span-5 space-y-5">
            <div
              className={`p-6 sm:p-7 rounded-3xl border space-y-5 ${
                isDark ? "bg-slate-900 border-slate-800" : "bg-stone-50 border-slate-200/90"
              }`}
            >
              <h3 className="text-lg font-black flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-500" />
                <span>Doğrudan İletişim Kanallarımız</span>
              </h3>

              <div className="space-y-3.5">
                {allPhones.map((ph, idx) => (
                  <a
                    key={idx}
                    href={`tel:${ph}`}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all ${
                      isDark
                        ? "bg-slate-950 border-slate-800 hover:border-emerald-500/50"
                        : "bg-white border-slate-200 hover:border-emerald-500 shadow-2xs"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Telefon Hattımız {allPhones.length > 1 ? `#${idx + 1}` : ""}
                      </span>
                      <span className="text-sm sm:text-base font-black">{ph}</span>
                    </div>
                  </a>
                ))}

                {whatsappNumber && (
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/30 hover:bg-[#25D366]/15 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                        7/24 WhatsApp Destek & Bilgi
                      </span>
                      <span className="text-sm sm:text-base font-black">
                        WhatsApp Üzerinden Mesaj Gönderin
                      </span>
                    </div>
                  </a>
                )}

                {storeAddress && (
                  <div
                    className={`flex items-start gap-3.5 p-3.5 rounded-2xl border ${
                      isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Tesis & Merkez Adresimiz
                      </span>
                      <span className="text-xs sm:text-sm font-bold leading-relaxed block mt-0.5">
                        {storeAddress}
                      </span>
                    </div>
                  </div>
                )}

                {config.contact_section?.working_hours && (
                  <div
                    className={`flex items-start gap-3.5 p-3.5 rounded-2xl border ${
                      isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Çalışma Saatlerimiz
                      </span>
                      <span className="text-xs sm:text-sm font-bold block mt-0.5">
                        {config.contact_section.working_hours}
                      </span>
                    </div>
                  </div>
                )}

                {primaryEmail && (
                  <a
                    href={`mailto:${primaryEmail}`}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border ${
                      isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        E-Posta Adresimiz
                      </span>
                      <span className="text-xs sm:text-sm font-bold">{primaryEmail}</span>
                    </div>
                  </a>
                )}
              </div>
            </div>

            {/* Quick Callback / Message Form */}
            {config.contact_section?.show_contact_form !== false && (
              <form
                onSubmit={handleLeadFormSubmit}
                className={`p-6 sm:p-7 rounded-3xl border space-y-4 ${
                  isDark ? "bg-slate-900 border-slate-800" : "bg-stone-50 border-slate-200/90"
                }`}
              >
                <div>
                  <h4 className="text-base font-black">Hızlı Bilgi & Geri Arama Formu</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bilgilerinizi bırakın veya doğrudan WhatsApp üzerinden bize iletin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Adınız Soyadınız"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark
                        ? "bg-slate-950 border-slate-800 text-white"
                        : "bg-white border-slate-200 text-slate-900"
                    }`}
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Telefon Numaranız"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark
                        ? "bg-slate-950 border-slate-800 text-white"
                        : "bg-white border-slate-200 text-slate-900"
                    }`}
                  />
                </div>

                <input
                  type="text"
                  placeholder="İlgilendiğiniz Hizmet / Konu"
                  value={leadSubject}
                  onChange={(e) => setLeadSubject(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none ${
                    isDark
                      ? "bg-slate-950 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900"
                  }`}
                />

                <textarea
                  rows={3}
                  required
                  placeholder="Mesajınız veya sorunuz..."
                  value={leadMessage}
                  onChange={(e) => setLeadMessage(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none resize-none ${
                    isDark
                      ? "bg-slate-950 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900"
                  }`}
                />

                <button
                  type="submit"
                  className={`w-full py-3.5 px-6 rounded-xl text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all ${palette.primaryBg}`}
                >
                  <Send className="w-4 h-4" />
                  <span>Mesajı Gönder & İletişime Geç</span>
                </button>

                {leadSubmitted && (
                  <p className="text-xs font-bold text-emerald-500 text-center">
                    ✓ Mesajınız iletildi! En kısa sürede dönüş yapılacaktır.
                  </p>
                )}
              </form>
            )}
          </div>

          {/* Right Interactive Google Map */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className={`rounded-3xl overflow-hidden border shadow-xl ${
                isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
              }`}
            >
              <div className="p-4 sm:px-6 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black">{displayStoreName} — Harita Konumu</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Google Haritalar üzerinden yol tarifi alabilirsiniz
                    </p>
                  </div>
                </div>

                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all shadow-xs"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Yol Tarifi Al</span>
                </a>
              </div>

              <div className="w-full h-[420px] sm:h-[500px] bg-slate-100 dark:bg-slate-950 relative">
                <iframe
                  title={`${displayStoreName} Google Harita`}
                  src={resolvedMapEmbedUrl}
                  width="100%"
                  height="100%"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>

            {store?.locations && store.locations.length > 0 && (
              <Suspense fallback={null}>
                <StoreMapSection store={store} />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

interface CorporateFooterAndFloatingProps {
  store: any;
  config: CorporateWebsiteConfig;
  palette: CorporatePalette;
  displayStoreName: string;
  logoUrl: string;
  primaryPhone: string;
  allPhones: string[];
  whatsappNumber: string;
  primaryEmail: string;
  storeAddress: string;
  getWhatsAppUrl: (customMsg?: string) => string;
  scrollToSection: (sectionId: string) => void;
  setActiveCustomPage: (page: CorporateCustomPage | null) => void;
}

export const CorporateFooterAndFloating: React.FC<CorporateFooterAndFloatingProps> = ({
  store,
  config,
  palette,
  displayStoreName,
  logoUrl,
  primaryPhone,
  allPhones,
  whatsappNumber,
  primaryEmail,
  storeAddress,
  getWhatsAppUrl,
  scrollToSection,
  setActiveCustomPage,
}) => {
  return (
    <>
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800/80">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img src={logoUrl} alt={displayStoreName} className="h-11 w-auto object-contain rounded-lg" />
              ) : (
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${palette.gradientAccent} text-white flex items-center justify-center font-black`}
                >
                  {displayStoreName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-lg font-black text-white">{displayStoreName}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
              {config.hero?.subtitle ||
                `${displayStoreName}, kaliteli, güvenilir ve kurumsal hizmet anlayışıyla yanınızda.`}
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {(store?.instagram_url || store?.branding?.instagram_url) && (
                <a
                  href={store?.instagram_url || store?.branding?.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {(store?.facebook_url || store?.branding?.facebook_url) && (
                <a
                  href={store?.facebook_url || store?.branding?.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {(store?.twitter_url || store?.branding?.twitter_url) && (
                <a
                  href={store?.twitter_url || store?.branding?.twitter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Twitter className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">Hızlı Menü</h4>
            <ul className="space-y-2 text-xs font-semibold">
              <li>
                <button onClick={() => scrollToSection("hero")} className="hover:text-white cursor-pointer">
                  {config.nav_labels?.home || "Ana Sayfa"}
                </button>
              </li>
              {config.services_section?.enabled !== false && (
                <li>
                  <button
                    onClick={() => scrollToSection("hizmetlerimiz")}
                    className="hover:text-white cursor-pointer"
                  >
                    {config.nav_labels?.services || "Hizmetlerimiz"}
                  </button>
                </li>
              )}
              {config.about_section?.enabled !== false && (
                <li>
                  <button
                    onClick={() => scrollToSection("hakkimizda")}
                    className="hover:text-white cursor-pointer"
                  >
                    {config.nav_labels?.about || "Hakkımızda"}
                  </button>
                </li>
              )}
              {(config.custom_pages || []).map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => {
                      setActiveCustomPage(p);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-white cursor-pointer"
                  >
                    {p.title}
                  </button>
                </li>
              ))}
              <li>
                <button
                  onClick={() => scrollToSection("iletisim")}
                  className="hover:text-white cursor-pointer"
                >
                  {config.nav_labels?.contact || "İletişim & Harita"}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white">İletişim Bilgilerimiz</h4>
            <div className="space-y-2.5 text-xs">
              {allPhones.map((ph, idx) => (
                <p key={idx} className="flex items-center gap-2 text-slate-200 font-bold">
                  <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`tel:${ph}`} className="hover:text-white transition-colors">
                    {ph}
                  </a>
                </p>
              ))}
              {whatsappNumber && (
                <p className="flex items-center gap-2 text-slate-200 font-bold">
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    WhatsApp: +90 {whatsappNumber.replace(/^90/, "")}
                  </a>
                </p>
              )}
              {primaryEmail && (
                <p className="flex items-center gap-2 text-slate-300">
                  <Mail className="w-4 h-4 text-purple-400 shrink-0" />
                  <a href={`mailto:${primaryEmail}`} className="hover:text-white transition-colors">
                    {primaryEmail}
                  </a>
                </p>
              )}
              {storeAddress && (
                <p className="flex items-start gap-2 text-slate-300">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{storeAddress}</span>
                </p>
              )}
              {config.contact_section?.working_hours && (
                <p className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{config.contact_section.working_hours}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} <strong className="text-slate-300">{displayStoreName}</strong>. Tüm
            hakları saklıdır.
          </p>
          <p className="text-[11px]">Kurumsal Web & Dijital Hizmet Altyapısı</p>
        </div>

        <LookPriceFooterBadge />
      </footer>

      {/* FLOATING CALL & WHATSAPP ACTION BUTTONS */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-row items-center gap-2.5">
        {config.floating_actions?.show_call_button !== false && primaryPhone && (
          <motion.a
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            href={`tel:${primaryPhone}`}
            title={`Hemen Ara: ${primaryPhone}`}
            aria-label="Hemen Ara"
            className="w-12 h-12 rounded-full bg-slate-900 hover:bg-slate-800 text-amber-400 border border-white/15 shadow-2xl flex items-center justify-center transition-colors"
          >
            <Phone className="w-5 h-5" />
          </motion.a>
        )}

        {config.floating_actions?.show_whatsapp !== false && whatsappNumber && (
          <motion.a
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            title="WhatsApp İletişim"
            aria-label="WhatsApp İletişim"
            className="w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-2xl shadow-emerald-600/40 flex items-center justify-center transition-colors"
          >
            <MessageCircle className="w-6 h-6" />
          </motion.a>
        )}
      </div>
    </>
  );
};
