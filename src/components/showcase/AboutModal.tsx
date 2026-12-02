import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, CheckCircle2, Building2, Phone, Mail, MapPin } from "lucide-react";
import { getLocalizedStoreText } from "../../utils/storefrontTranslation";
import { resolveStoreLegalProfile } from "../../utils/shopLegalGenerator";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  store: any;
}

const getDisplayStoreName = (store: any) => {
  const rawName = store?.branding?.store_name || store?.branding?.name || store?.name || "";
  if (!rawName || rawName.toLowerCase().includes("lookprice")) {
    const type = store?.store_type || store?.branding?.store_type;
    if (type === "real_estate") {
      return "Premium VIP Emlak";
    } else if (type === "motor_vehicle" || type === "automotive") {
      return "Seçkin Otomotiv";
    }
    return "Seçkin Mağaza";
  }
  return rawName;
};

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  lang,
  store,
}) => {
  const isTr = lang === "tr";
  const displayName = getDisplayStoreName(store);
  const legal = resolveStoreLegalProfile(store || {}, lang);

  const aboutText =
    getLocalizedStoreText(store, "about_text", lang) ||
    getLocalizedStoreText(store, "description", lang) ||
    store?.branding?.about_text ||
    store?.about_text ||
    store?.branding?.description ||
    store?.description ||
    store?.branding?.slogan ||
    store?.slogan ||
    (isTr
      ? `${displayName}, müşteri memnuniyeti, şeffaf fiyatlandırma ve güvenilir alışveriş ilkeleriyle hizmet veren kurumsal bir mağazadır.`
      : `${displayName} is an official store committed to customer satisfaction, transparent pricing, and trusted shopping.`);

  const phone =
    store?.phone ||
    store?.branding?.phone ||
    store?.contact_phone ||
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header (High contrast dark header with white text per Rule 11) */}
            <div className="bg-slate-900 dark:bg-slate-950 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {isTr ? "Kurumsal Kimlik & Hakkımızda" : "Corporate Identity & About Us"}
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                  {displayName}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              <div className="prose prose-slate dark:prose-invert max-w-none">
                <p className="text-slate-700 dark:text-slate-200 text-sm sm:text-base leading-relaxed font-medium whitespace-pre-wrap">
                  {aboutText}
                </p>
              </div>

              {/* Official Corporate & Contact Summary */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                  <div className="text-xs sm:text-sm">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                      {isTr ? "Ticari Ünvan" : "Company Name"}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {legal.companyName || displayName}
                    </span>
                  </div>
                </div>

                {phone && (
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs sm:text-sm">
                    <Phone className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <a
                      href={`tel:${String(phone).replace(/\s+/g, "")}`}
                      className="font-bold text-slate-900 dark:text-white hover:underline"
                    >
                      {phone}
                    </a>
                  </div>
                )}

                {email && (
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs sm:text-sm">
                    <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <a
                      href={`mailto:${email}`}
                      className="font-bold text-slate-900 dark:text-white hover:underline truncate"
                    >
                      {email}
                    </a>
                  </div>
                )}

                {address && (
                  <div className="flex items-start gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs sm:text-sm">
                    <MapPin className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {address}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-slate-900 dark:text-white font-bold text-xs sm:text-sm tracking-tight">
                    {isTr ? "Güvenilir Alışveriş & Resmi Mağaza" : "Trusted Shopping & Official Store"}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">
                    {displayName} {isTr ? "güvencesiyle." : "guarantee."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
