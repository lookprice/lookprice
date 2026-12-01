import React from 'react';
import { 
  Instagram, 
  Facebook, 
  Twitter, 
  MessageCircle, 
  Mail, 
  Phone, 
  MapPin, 
  Navigation,
  ShieldCheck, 
  Clock,
  ExternalLink,
  Youtube,
  Linkedin,
  FileText,
  Truck,
  Building2
} from 'lucide-react';
import { LookPriceFooterBadge } from '../common/LookPriceFooterBadge';
import { IyzicoPaymentBadges } from './IyzicoPaymentBadges';
import { LegalDocType, resolveStoreLegalProfile } from '../../utils/shopLegalGenerator';
import { getLocalizedStoreText } from '../../utils/storefrontTranslation';

interface StoreFooterProps {
  store: any;
  lang: string;
  setShowAboutModal?: (show: boolean) => void;
  setShowStoreLocatorModal?: (show: boolean) => void;
  onOpenProfile?: (tab?: string) => void;
  setShowAuthModal?: (show: boolean) => void;
  onOpenLegal?: (type: LegalDocType) => void;
}

const getDisplayStoreName = (store: any) => {
  const rawName = store?.branding?.store_name || store?.branding?.name || store?.name || "";
  if (!rawName || rawName.toLowerCase().includes("lookprice")) {
    const type = store?.store_type || store?.branding?.store_type;
    if (type === 'real_estate') {
      return "Premium VIP Emlak";
    } else if (type === 'motor_vehicle' || type === 'automotive') {
      return "Seçkin Otomotiv";
    }
    return "Seçkin Mağaza";
  }
  return rawName;
};

export const StoreFooter: React.FC<StoreFooterProps> = ({
  store,
  lang,
  setShowAboutModal,
  setShowStoreLocatorModal,
  onOpenProfile,
  setShowAuthModal,
  onOpenLegal
}) => {
  const isTr = lang === "tr";
  const displayName = getDisplayStoreName(store);
  const legalProfile = resolveStoreLegalProfile(store, lang);

  const triggerLegalModal = (type: LegalDocType) => {
    if (onOpenLegal) {
      onOpenLegal(type);
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-store-legal-modal", { detail: type }));
    }
  };

  // Accurate address parsing: check locations array first, then direct store/branding address fields
  const firstLocation = (Array.isArray(store?.branding?.locations) && store?.branding?.locations[0]) ||
                        (Array.isArray(store?.locations) && store?.locations[0]) ||
                        (Array.isArray(store?.branding?.page_layout_settings?.locations) && store?.branding?.page_layout_settings?.locations[0]);
  
  const locationAddress = firstLocation?.address || "";
  const locationDistrict = firstLocation?.district || "";
  const locationCity = firstLocation?.city || "";
  
  const rawAddress = (locationAddress || store?.legal_address || store?.branding?.legal_address || store?.address || store?.branding?.address || store?.branding?.store_address || store?.branding?.branch_address || "").trim();
  const rawDistrict = (locationDistrict || store?.district || store?.branding?.district || "").trim();
  const rawCity = (locationCity || store?.city || store?.branding?.city || "").trim();
  const rawCountry = (store?.country || store?.branding?.country || "").trim();
  
  // Format clean address without duplicate words
  let fullAddress = rawAddress;
  if (rawDistrict && !fullAddress.toLowerCase().includes(rawDistrict.toLowerCase())) {
    fullAddress = fullAddress ? `${fullAddress}, ${rawDistrict}` : rawDistrict;
  }
  if (rawCity && !fullAddress.toLowerCase().includes(rawCity.toLowerCase())) {
    fullAddress = fullAddress ? `${fullAddress}, ${rawCity}` : rawCity;
  }
  if (rawCountry && !fullAddress.toLowerCase().includes(rawCountry.toLowerCase())) {
    fullAddress = fullAddress ? `${fullAddress}, ${rawCountry}` : rawCountry;
  }
  
  const displayAddressText = fullAddress || (isTr ? "İletişim kanallarımızdan bize ulaşabilirsiniz." : "Contact us for store address details.");

  const customMapUrl = store?.branding?.google_maps_url || "";
  const mapSearchQuery = fullAddress ? `${displayName} ${fullAddress}` : displayName;
  const mapSearchUrl = customMapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearchQuery)}`;

  // Dynamic Working Hours Parsing
  const wh = store?.branding?.working_hours || (store as any)?.working_hours;
  const whCustomText = store?.branding?.working_hours_text || (typeof wh === 'string' ? wh : null);

  const formatWorkingHours = () => {
    if (whCustomText && typeof whCustomText === 'string' && whCustomText.trim()) {
      return { main: whCustomText.trim(), secondary: null, note: null };
    }
    if (wh && typeof wh === 'object') {
      const weekdays = wh.weekdays || "09:00 - 19:00";
      const satText = wh.is_saturday_closed ? (isTr ? "Kapalı" : "Closed") : (wh.saturday || weekdays);
      const sunText = (wh.is_sunday_closed || !wh.sunday || wh.sunday === "Kapalı" || wh.sunday === "Closed") 
        ? (isTr ? "Kapalı" : "Closed") 
        : wh.sunday;
      
      const main = isTr 
        ? `Hafta İçi: ${weekdays}` 
        : `Weekdays: ${weekdays}`;
      const secondary = isTr
        ? `Cts: ${satText} | Pzr: ${sunText}`
        : `Sat: ${satText} | Sun: ${sunText}`;
      const note = wh.note || null;
      return { main, secondary, note };
    }
    return {
      main: isTr ? "Hafta İçi: 09:00 - 18:00" : "Mon - Fri: 09:00 - 18:00",
      secondary: isTr ? "Pazar: Kapalı" : "Sun: Closed",
      note: null
    };
  };

  const hoursInfo = formatWorkingHours();

  // Contact info (no fake dummy numbers if empty)
  const isDemo = store?.branding?.is_demo || store?.slug?.includes('demo');
  const storePhone = (store?.legal_phone || store?.branding?.legal_phone || store?.phone || store?.branding?.phone || "").trim();
  const storeEmail = (store?.legal_email || store?.branding?.legal_email || store?.email || store?.branding?.email || (Array.isArray(store?.emails) && store.emails[0]) || "").trim();
  const allPhones: string[] = Array.from(new Set([
    storePhone,
    ...(Array.isArray(store?.phones) ? store.phones : []),
    ...(Array.isArray(store?.branding?.phones) ? store.branding.phones : []),
  ].map((p: any) => String(p || "").trim()).filter(Boolean)));
  const allEmails: string[] = Array.from(new Set([
    storeEmail,
    ...(Array.isArray(store?.emails) ? store.emails : []),
    ...(Array.isArray(store?.branding?.emails) ? store.branding.emails : []),
  ].map((e: any) => String(e || "").trim()).filter(Boolean)));
  const rawWhatsapp = (store?.whatsapp_number || store?.branding?.whatsapp_number || storePhone || "").trim();
  const whatsappSanitized = rawWhatsapp.replace(/\D/g, '');
  const whatsappUrl = !isDemo && whatsappSanitized ? `https://wa.me/${whatsappSanitized.startsWith('90') ? whatsappSanitized : `90${whatsappSanitized}`}` : "";

  // Social media links
  const social = store?.branding?.social_media || {};
  const instagramUrl = social.instagram || store?.instagram_url || store?.branding?.instagram_url || "https://instagram.com";
  const facebookUrl = social.facebook || store?.facebook_url || store?.branding?.facebook_url || "https://facebook.com";
  const twitterUrl = social.twitter || social.x || store?.twitter_url || store?.branding?.twitter_url || "https://x.com";
  const youtubeUrl = social.youtube || store?.youtube_url || store?.branding?.youtube_url || "https://youtube.com";
  const tiktokUrl = social.tiktok || store?.tiktok_url || store?.branding?.tiktok_url || "";
  const linkedinUrl = social.linkedin || store?.linkedin_url || store?.branding?.linkedin_url || "https://linkedin.com";

  return (
    <footer id="store-footer" className="bg-slate-950 text-slate-300 border-t border-slate-800/80 pt-8 pb-6 select-none scroll-mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Grid - 12 Columns, Compact & High Information Density */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-7 pb-6 border-b border-slate-800/80">
          
          {/* Col 1: Store Brand, Official Company Identity & Social (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              {store?.logo_url || store?.branding?.logo_url ? (
                <img
                  src={store?.logo_url || store?.branding?.logo_url}
                  alt={displayName}
                  className="h-8 w-auto object-contain brightness-110"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md shadow-blue-600/30">
                  {displayName.charAt(0)}
                </div>
              )}
              <div>
                <span className="text-lg font-black tracking-tight text-white block leading-tight">
                  {displayName}
                </span>
                {legalProfile.legalName && legalProfile.legalName !== displayName && (
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    {legalProfile.legalName}
                  </span>
                )}
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              {getLocalizedStoreText(store, "description", lang) ||
                getLocalizedStoreText(store, "slogan", lang) || (
                (store?.store_type === 'bookstore' || store?.branding?.store_type === 'bookstore')
                  ? (isTr ? "Edebiyat, bilim, araştırma ve sanat dünyasının en seçkin eserleri, güvenli ödeme ve hızlı teslimatla kapınızda." : "Curated collection of masterworks in literature, arts, and sciences with fast and secure delivery.")
                  : (isTr ? "En kaliteli teknoloji, bilişim ve perakende ürünleri, güvenli ödeme ve hızlı teslimat güvencesiyle kapınızda." : "Premium quality technology, electronics, and retail products with secure payment and fast delivery.")
              )}
            </p>

            {/* Official Company Credentials Box (Fed from Store Legal & Tax Settings) */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/90 text-[11px] space-y-1 text-slate-300">
              <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">{legalProfile.legalName}</span>
              </div>
              {(legalProfile.taxOffice || legalProfile.taxNumber) && (
                <div className="text-[10.5px] text-slate-400 pl-5">
                  {[
                    legalProfile.taxOffice ? `${legalProfile.taxOffice} V.D.` : "",
                    legalProfile.taxNumber ? `VKN/TCKN: ${legalProfile.taxNumber}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              )}
              {legalProfile.mersisNo && (
                <div className="text-[10.5px] text-slate-400 pl-5">
                  MERSİS No: {legalProfile.mersisNo}
                </div>
              )}
            </div>

            {/* Social Media Buttons */}
            <div className="pt-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                {isTr ? "Bizi Takip Edin" : "Follow Us"}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 hover:border-transparent transition-all shadow-sm"
                  title="Instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-emerald-600 hover:border-emerald-600 transition-all shadow-sm"
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-600 transition-all shadow-sm"
                  title="Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-700 transition-all shadow-sm"
                  title="X (Twitter)"
                >
                  <Twitter className="w-4 h-4" />
                </a>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-red-600 hover:border-red-600 transition-all shadow-sm"
                  title="YouTube"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                {tiktokUrl && (
                  <a
                    href={tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-pink-600 hover:border-pink-600 transition-all shadow-sm"
                    title="TikTok"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                    </svg>
                  </a>
                )}
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-sky-600 hover:border-sky-600 transition-all shadow-sm"
                  title="LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Col 2: Adres, Harita ve Çalışma Saatleri (3 cols) */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-500" />
              <span>{isTr ? "Adres & Çalışma Saatleri" : "Location & Hours"}</span>
            </h4>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800/90 space-y-2">
              <div className="flex items-start gap-2 text-xs">
                <MapPin className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-200 font-medium leading-snug">{displayAddressText}</p>
                </div>
              </div>

              {/* Dynamic Working Hours */}
              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-amber-400/90">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{hoursInfo.main}</span>
                </div>
                {hoursInfo.secondary && (
                  <div className="text-slate-400 pl-5 text-[10px] font-medium">
                    {hoursInfo.secondary}
                  </div>
                )}
                {hoursInfo.note && (
                  <div className="text-slate-500 pl-5 text-[9.5px] italic">
                    {hoursInfo.note}
                  </div>
                )}
              </div>

              {/* Direct Google Maps Action Button */}
              <a
                href={mapSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 w-full py-1.5 px-3 bg-slate-800 hover:bg-red-600 hover:text-white text-slate-200 text-xs font-bold rounded-lg border border-slate-700/80 hover:border-red-500 transition-all flex items-center justify-center gap-1.5 shadow-sm group"
              >
                <Navigation className="w-3.5 h-3.5 text-red-400 group-hover:text-white transition-colors" />
                <span>{isTr ? "Haritada Göster & Yol Tarifi" : "View on Google Maps"}</span>
                <ExternalLink className="w-3 h-3 opacity-60 ml-0.5" />
              </a>
            </div>
          </div>

          {/* Col 3: Yasal & Sözleşmeler + İletişim & Hızlı Erişim (5 cols) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Kurumsal & Yasal Sözleşmeler (iyzico & E-Ticaret Zorunlu Başlıklar) */}
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span>{isTr ? "Kurumsal & Yasal Sözleşmeler" : "Legal & Policies"}</span>
              </h4>
              <ul className="space-y-2 text-xs font-semibold">
                {setShowAboutModal && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setShowAboutModal(true)}
                      className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                      <span>{isTr ? "Hakkımızda" : "About Us"}</span>
                    </button>
                  </li>
                )}
                {Array.isArray(store?.blog_posts) && store.blog_posts.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "blog" }))}
                      className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      <span>{isTr ? "Blog & Duyurular" : "Blog & News"}</span>
                    </button>
                  </li>
                )}
                {Array.isArray(store?.faq) && store.faq.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "faq" }))}
                      className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>{isTr ? "Sıkça Sorulan Sorular (SSS)" : "FAQ"}</span>
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "track-order" }))}
                    className="text-amber-300 hover:text-amber-200 transition-colors text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <Truck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{isTr ? "Sipariş & Kargo Takibi" : "Track My Order"}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => triggerLegalModal("privacy")}
                    className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{isTr ? "Gizlilik Politikası" : "Privacy Policy"}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => triggerLegalModal("delivery_return")}
                    className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <Truck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{isTr ? "Teslimat ve İade" : "Delivery & Return"}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => triggerLegalModal("sales")}
                    className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>{isTr ? "Mesafeli Satış Sözleşmesi" : "Distance Sales Agreement"}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => triggerLegalModal("pre_info")}
                    className="text-slate-300 hover:text-white transition-colors text-left cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-1 mr-0.5" />
                    <span>{isTr ? "Ön Bilgilendirme Formu" : "Pre-Information Form"}</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* İletişim & Müşteri Hizmetleri */}
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                  {isTr ? "İletişim" : "Contact"}
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {allPhones.slice(0, 3).map((ph, idx) => (
                    <li key={`phone-${idx}`}>
                      <a 
                        href={`tel:${ph}`} 
                        className="text-slate-300 hover:text-white font-medium flex items-center gap-1.5 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>{ph}</span>
                      </a>
                    </li>
                  ))}
                  {allEmails.slice(0, 3).map((em, idx) => (
                    <li key={`email-${idx}`}>
                      <a 
                        href={`mailto:${em}`} 
                        className="text-slate-300 hover:text-white font-medium flex items-center gap-1.5 transition-colors truncate max-w-[210px]"
                        title={em}
                      >
                        <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{em}</span>
                      </a>
                    </li>
                  ))}
                  {whatsappUrl && (
                    <li>
                      <a 
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>{isTr ? "WhatsApp Destek Hattı" : "WhatsApp Chat"}</span>
                      </a>
                    </li>
                  )}
                </ul>
              </div>

              {onOpenProfile && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {isTr ? "Müşteri İşlemleri" : "Customer Service"}
                  </h4>
                  <ul className="space-y-1 text-xs font-medium">
                    <li>
                      <button
                        type="button"
                        onClick={() => onOpenProfile('orders')}
                        className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                      >
                        {isTr ? "Sipariş & Kargo Takibi" : "Order Tracking"}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onOpenProfile('profile')}
                        className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                      >
                        {isTr ? "Üyelik & Hesabım" : "Customer Account"}
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Payment Logos & Security Band ("iyzico ile Öde", Visa, MasterCard, Troy, 256-Bit SSL) */}
        <div className="py-4 border-b border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isTr
                ? "BDDK Lisanslı Güvenli Ödeme Altyapısı — Kart bilgileriniz 256-Bit SSL ile korunur."
                : "Licensed Secure Payment Infrastructure — Protected by 256-Bit SSL."}
            </span>
          </div>
          <IyzicoPaymentBadges variant="footer" lang={lang} />
        </div>

        {/* Bottom Bar: Copyright & Official Title */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <p>
            © {new Date().getFullYear()} <strong className="text-slate-200">{legalProfile.legalName}</strong>
            {legalProfile.brandName && legalProfile.brandName !== legalProfile.legalName ? ` (${legalProfile.brandName})` : ""}. {isTr ? "Tüm hakları saklıdır." : "All rights reserved."}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <button
              type="button"
              onClick={() => triggerLegalModal("privacy")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isTr ? "Gizlilik Politikası" : "Privacy Policy"}
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => triggerLegalModal("delivery_return")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isTr ? "Teslimat ve İade" : "Delivery & Return"}
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => triggerLegalModal("sales")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isTr ? "Mesafeli Satış Sözleşmesi" : "Distance Sales Agreement"}
            </button>
          </div>
        </div>

        {/* LookPrice.net Parlak Yanıp-Sönen İmza */}
        <LookPriceFooterBadge />

      </div>
    </footer>
  );
};
