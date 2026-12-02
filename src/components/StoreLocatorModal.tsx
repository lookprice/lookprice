import React from "react";
import {
  X,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Clock,
  Building2,
  ExternalLink,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import { StoreLocation } from "../types";
import { StoreLocator } from "./StoreLocator";
import { resolveStoreLegalProfile } from "../utils/shopLegalGenerator";
import {
  hasStoreWhatsAppSupport,
  triggerStoreWhatsAppSupport,
} from "./themes/shopThemeTypes";

interface StoreLocatorModalProps {
  isOpen?: boolean;
  store?: any;
  locations?: StoreLocation[];
  lang?: string;
  onClose: () => void;
}

export const StoreLocatorModal: React.FC<StoreLocatorModalProps> = ({
  isOpen = true,
  store,
  locations = [],
  lang = "tr",
  onClose,
}) => {
  if (!isOpen) return null;

  const isTr = lang === "tr";
  const legal = resolveStoreLegalProfile(store || {}, lang);

  const storeName =
    store?.branding?.store_name ||
    store?.store_name ||
    store?.name ||
    legal.brandName ||
    (isTr ? "Seçkin Mağaza" : "Official Store");

  const phone =
    store?.phone ||
    store?.branding?.phone ||
    store?.contact_phone ||
    store?.whatsapp_number ||
    store?.branding?.whatsapp_number ||
    (legal.hasExplicitPhone ? legal.phone : "");

  const email =
    store?.email ||
    store?.branding?.email ||
    store?.contact_email ||
    (legal.hasExplicitEmail ? legal.email : "");

  const address =
    store?.address ||
    store?.branding?.address ||
    store?.contact_address ||
    (legal.hasExplicitAddress ? legal.address : "");

  const workingHoursText =
    store?.branding?.working_hours_text ||
    store?.working_hours_text ||
    (typeof store?.working_hours === "string" ? store.working_hours : "") ||
    (typeof store?.branding?.working_hours === "string" ? store.branding.working_hours : "");

  const hasWhatsApp = hasStoreWhatsAppSupport(store);
  const accentColor =
    store?.branding?.accent_color ||
    store?.branding?.primary_color ||
    store?.primary_color ||
    "#0f172a";

  const validLocations: StoreLocation[] = Array.isArray(locations)
    ? locations.filter((loc) => loc && (loc.name || loc.address || loc.phone))
    : Array.isArray(store?.locations)
    ? store.locations.filter((loc: any) => loc && (loc.name || loc.address || loc.phone))
    : Array.isArray(store?.branding?.locations)
    ? store.branding.locations.filter((loc: any) => loc && (loc.name || loc.address || loc.phone))
    : [];

  const mapsQueryUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${storeName} ${address}`)}`
    : "";

  return (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-[120]"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (High contrast dark header with white text per Rule 11) */}
        <div className="bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {isTr ? "Mağaza & İletişim Bilgileri" : "Store & Contact Information"}
              </h2>
              <p className="text-xs text-slate-300 truncate">{storeName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTr ? "Kapat" : "Close"}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-900 dark:text-slate-100">
          {/* Quick Action Buttons Row */}
          {(phone || hasWhatsApp || email || mapsQueryUrl) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {phone && (
                <a
                  href={`tel:${String(phone).replace(/\s+/g, "")}`}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all group"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {isTr ? "Telefon & Çağrı" : "Phone Call"}
                    </div>
                    <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                      {phone}
                    </div>
                  </div>
                </a>
              )}

              {hasWhatsApp && (
                <button
                  type="button"
                  onClick={() => triggerStoreWhatsAppSupport()}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 transition-all text-left cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {isTr ? "WhatsApp Destek" : "WhatsApp Support"}
                    </div>
                    <div className="text-sm font-black text-emerald-950 dark:text-emerald-200 truncate">
                      {isTr ? "Hemen Mesaj Gönder" : "Send Message Now"}
                    </div>
                  </div>
                </button>
              )}

              {email && (
                <a
                  href={`mailto:${email}`}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {isTr ? "E-Posta" : "Email"}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {email}
                    </div>
                  </div>
                </a>
              )}

              {mapsQueryUrl && (
                <a
                  href={mapsQueryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 hover:bg-blue-100/80 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-800/70 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Navigation className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      {isTr ? "Harita & Konum" : "Map & Directions"}
                    </div>
                    <div className="text-xs sm:text-sm font-black text-blue-950 dark:text-blue-200 flex items-center gap-1">
                      <span>{isTr ? "Yol Tarifi Al" : "Get Directions"}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </a>
              )}
            </div>
          )}

          {/* Corporate & Address Details Card */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isTr ? "Ticari Ünvan / Mağaza" : "Company / Store Name"}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {legal.companyName || storeName}
                </div>
              </div>
            </div>

            {address && (
              <div className="flex items-start gap-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60">
                <MapPin className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {isTr ? "Adres" : "Address"}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {address}
                  </div>
                </div>
              </div>
            )}

            {workingHoursText && (
              <div className="flex items-start gap-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60">
                <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {isTr ? "Çalışma Saatleri" : "Working Hours"}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    {workingHoursText}
                  </div>
                </div>
              </div>
            )}

            {(legal.taxOffice || legal.taxNumber || legal.mersisNo) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {isTr ? "Resmi Kurumsal Kayıt" : "Verified Merchant"}
                </span>
                {legal.taxOffice && (
                  <span>
                    <strong>{isTr ? "Vergi Dairesi:" : "Tax Office:"}</strong> {legal.taxOffice}
                  </span>
                )}
                {legal.taxNumber && (
                  <span>
                    <strong>{isTr ? "VKN:" : "Tax ID:"}</strong> {legal.taxNumber}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Multi-Branch Store Locator (if branches exist) */}
          {validLocations.length > 0 && (
            <div className="pt-1">
              <StoreLocator locations={validLocations} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            {isTr ? "Kapat" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
};
