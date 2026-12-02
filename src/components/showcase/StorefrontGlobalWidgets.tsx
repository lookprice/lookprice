import React, { useState, useEffect } from "react";
import { MessageCircle, X, Send, ShieldCheck, Globe, Truck } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  useVisitorCurrency,
  CURRENCY_SYMBOLS,
} from "../../services/currencyService";
import {
  isStoreMultilangEnabled,
  isStoreCurrencyConverterEnabled,
  getStoreAllowedCurrencies,
  getLocalizedStoreText,
} from "../../utils/storefrontTranslation";

interface StorefrontGlobalWidgetsProps {
  store: any;
  lang?: string;
  onOpenPrivacy?: () => void;
  onOpenOrderTracking?: () => void;
  hasMobileBottomNav?: boolean;
}

export const StorefrontGlobalWidgets: React.FC<StorefrontGlobalWidgetsProps> = ({
  store,
  onOpenPrivacy,
  onOpenOrderTracking,
  hasMobileBottomNav = false,
}) => {
  const { lang, setLang } = useLanguage();
  const isTr = lang === "tr";
  const [isWaPopupOpen, setIsWaPopupOpen] = useState(false);
  const [waCustomText, setWaCustomText] = useState("");
  const [cookieAccepted, setCookieAccepted] = useState(true);

  const multilangEnabled = isStoreMultilangEnabled(store);
  const currencyConverterEnabled = isStoreCurrencyConverterEnabled(store);
  const allowedCurrencies = getStoreAllowedCurrencies(store);
  const storeDefaultCurrency = store?.default_currency || store?.currency || "TRY";

  const { displayCurrency, setDisplayCurrency } = useVisitorCurrency(
    storeDefaultCurrency,
    store?.currency_rates || store?.branding?.currency_rates
  );

  // If multi-language is disabled for this store, ensure storefront language stays TR (zero translation overhead)
  useEffect(() => {
    if (store && !multilangEnabled && lang !== "tr") {
      setLang("tr");
    }
  }, [store, multilangEnabled, lang, setLang]);

  // If currency converter is disabled for this store, keep visitor display currency synced to store default currency
  useEffect(() => {
    if (store && !currencyConverterEnabled) {
      const normalizedDefault = String(storeDefaultCurrency).toUpperCase() as any;
      if (displayCurrency !== normalizedDefault && ["TRY", "USD", "EUR", "GBP"].includes(normalizedDefault)) {
        setDisplayCurrency(normalizedDefault);
      }
    }
  }, [store, currencyConverterEnabled, storeDefaultCurrency, displayCurrency, setDisplayCurrency]);

  const storeId = store?.id || store?.slug || "default";
  const cookieStorageKey = `lp_cookie_consent_${storeId}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(cookieStorageKey);
      setCookieAccepted(saved === "accepted");
    } catch {
      setCookieAccepted(true);
    }
  }, [cookieStorageKey]);

  const handleAcceptCookies = () => {
    try {
      localStorage.setItem(cookieStorageKey, "accepted");
    } catch {}
    setCookieAccepted(true);
  };

  // Listen for header/footer trigger to open the WhatsApp Live Support modal
  useEffect(() => {
    const handleOpenWa = () => setIsWaPopupOpen(true);
    window.addEventListener("open-store-whatsapp-support", handleOpenWa);
    return () => window.removeEventListener("open-store-whatsapp-support", handleOpenWa);
  }, []);

  if (!store) return null;

  const isDemo = store?.branding?.is_demo || store?.slug?.includes("demo");
  const whatsappWidgetEnabled =
    store?.branding?.whatsapp_widget_enabled !== false &&
    store?.whatsapp_widget_enabled !== false;

  const rawWa = (
    store?.whatsapp_number ||
    store?.branding?.whatsapp_number ||
    store?.phone ||
    store?.branding?.phone ||
    ""
  ).trim();
  const cleanWa = rawWa.replace(/\D/g, "");
  const formattedWa = cleanWa
    ? cleanWa.startsWith("90") || cleanWa.length > 10
      ? cleanWa
      : `90${cleanWa}`
    : "";

  const displayName =
    store?.branding?.store_name || store?.name || (isTr ? "Müşteri Destek" : "Customer Support");

  const welcomeMessage =
    getLocalizedStoreText(store, "whatsapp_welcome_message", lang) ||
    (isTr
      ? `Merhaba! 👋 ${displayName} canlı destek hattına hoş geldiniz. Size nasıl yardımcı olabiliriz?`
      : `Hello! 👋 Welcome to ${displayName} live support. How can we help you today?`);

  const cookieBannerEnabled =
    store?.branding?.cookie_banner_enabled !== false &&
    store?.cookie_banner_enabled !== false;

  const isPortfolio =
    store?.store_type === "real_estate" ||
    store?.store_type === "motor_vehicle" ||
    store?.store_type === "automotive";

  // Only show locale switcher pill on portfolio/horeca layouts if enabled (shopLP themes already have InlineOptInLocaleControls in the header)
  const showFloatingLocaleDock = isPortfolio && (multilangEnabled || currencyConverterEnabled);

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formattedWa) return;
    const textToSend =
      waCustomText.trim() ||
      (isTr
        ? `Merhaba ${displayName}, web siteniz üzerinden bilgi almak istiyorum.`
        : `Hello ${displayName}, I would like to get information from your website.`);
    const url = `https://wa.me/${formattedWa}?text=${encodeURIComponent(textToSend)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setIsWaPopupOpen(false);
    setWaCustomText("");
  };

  return (
    <>
      {/* Opt-In Language & Currency Switcher (Portfolio only; ShopLP renders this in the top header) */}
      {showFloatingLocaleDock && (
        <div className="fixed top-20 right-4 z-[104] hidden md:flex flex-wrap items-center gap-1.5 bg-slate-900/95 text-white backdrop-blur-md px-2.5 py-1.5 rounded-full border border-slate-700/80 shadow-xl text-[11px] font-bold">
          {multilangEnabled && (
            <div
              className={`flex items-center gap-0.5 ${
                currencyConverterEnabled ? "pr-1.5 border-r border-slate-700" : ""
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-indigo-400 mr-1 shrink-0" />
              <button
                type="button"
                onClick={() => setLang("tr")}
                className={`px-1.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                  lang === "tr"
                    ? "bg-indigo-600 text-white font-black"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-1.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                  lang === "en"
                    ? "bg-indigo-600 text-white font-black"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                EN
              </button>
            </div>
          )}

          {currencyConverterEnabled && (
            <div className="flex items-center gap-0.5">
              {allowedCurrencies.map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setDisplayCurrency(curr)}
                  title={isTr ? `${curr} para birimine çevir` : `Convert prices to ${curr}`}
                  className={`px-1.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                    displayCurrency === curr
                      ? "bg-emerald-500 text-slate-950 font-black"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {CURRENCY_SYMBOLS[curr]} {curr}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* KVKK & Cookie Consent Banner */}
      {cookieBannerEnabled && !cookieAccepted && (
        <div
          className={`fixed ${
            hasMobileBottomNav ? "bottom-20 md:bottom-6" : "bottom-6"
          } left-3 right-3 md:left-6 md:right-auto md:max-w-md z-[105] bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl border border-slate-700/80 shadow-2xl`}
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-slate-200 flex-1">
              <p className="font-bold text-white mb-1">
                {isTr ? "Çerez ve KVKK Aydınlatma Bildirimi" : "Cookie & Privacy Notice"}
              </p>
              <p className="text-slate-300 text-[11px]">
                {isTr
                  ? "Size daha iyi bir alışveriş ve gezinme deneyimi sunabilmek için çerezleri kullanıyoruz."
                  : "We use cookies to provide you with a better browsing and shopping experience."}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptCookies}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[11px] rounded-lg transition-colors cursor-pointer"
                >
                  {isTr ? "Kabul Et" : "Accept"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenPrivacy) onOpenPrivacy();
                    else {
                      window.dispatchEvent(
                        new CustomEvent("open-store-legal-modal", {
                          detail: "privacy_policy",
                        })
                      );
                    }
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
                >
                  {isTr ? "Gizlilik & KVKK" : "Privacy Policy"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Live Support Popup Modal (Triggered from Header / Footer or Portfolio Quick Action) */}
      {!isDemo && whatsappWidgetEnabled && formattedWa && isWaPopupOpen && (
        <div className="fixed inset-0 z-[160] flex items-end sm:items-center justify-center sm:justify-end p-4 bg-slate-950/30 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200 sm:mr-4">
            <div className="bg-emerald-600 px-4 py-3 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black truncate">{displayName}</div>
                  <div className="text-[10px] text-emerald-100 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    <span>{isTr ? "Çevrimiçi • Hızlı Yanıt" : "Online • Fast Reply"}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWaPopupOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60">
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl rounded-tl-xs border border-slate-200/80 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 shadow-2xs leading-relaxed">
                {welcomeMessage}
              </div>
            </div>

            <form
              onSubmit={handleSendWhatsApp}
              className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                autoFocus
                value={waCustomText}
                onChange={(e) => setWaCustomText(e.target.value)}
                placeholder={isTr ? "Mesajınızı yazın..." : "Type your message..."}
                className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors cursor-pointer shrink-0"
                title={isTr ? "WhatsApp ile Gönder" : "Send via WhatsApp"}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
