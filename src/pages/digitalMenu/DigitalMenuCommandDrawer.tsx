import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  LayoutGrid,
  Flame,
  UtensilsCrossed,
  MapPin,
  ConciergeBell,
  ReceiptText,
  UserCheck,
  Smartphone,
  LogOut,
  Phone,
  Clock,
  Globe,
  ChevronRight,
} from "lucide-react";
import { StaffWaiter } from "../../utils/staffHelpers";
import { DigitalMenuLang, TranslateFn } from "./digitalMenuHelpers";

interface DigitalMenuCommandDrawerProps {
  open: boolean;
  onClose: () => void;
  store: any;
  lang: DigitalMenuLang;
  setLang: (lang: DigitalMenuLang) => void;
  t: TranslateFn;
  theme: string;
  activeTableId: string;
  isWaiterMode: boolean;
  activeWaiter: StaffWaiter | null;
  totalProductsCount: number;
  bestsellerCount: number;
  onGoCategories: () => void;
  onGoAllProducts: () => void;
  onGoBestsellers: () => void;
  onOpenTableSelector: () => void;
  onOpenWaiterModal: () => void;
  onExitWaiterMode: () => void;
  onTableCall: (type: "Garson Çağır" | "Hesap İste") => void;
}

export const DigitalMenuCommandDrawer: React.FC<DigitalMenuCommandDrawerProps> = ({
  open,
  onClose,
  store,
  lang,
  setLang,
  t,
  theme,
  activeTableId,
  isWaiterMode,
  activeWaiter,
  totalProductsCount,
  bestsellerCount,
  onGoCategories,
  onGoAllProducts,
  onGoBestsellers,
  onOpenTableSelector,
  onOpenWaiterModal,
  onExitWaiterMode,
  onTableCall,
}) => {
  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const storeName = String(store?.branding?.store_name || store?.name || "").trim();
  const storeLogo = String(store?.logo_url || store?.branding?.logo_url || "").trim();
  const storePhone = String(store?.branding?.phone || store?.phone || "").trim();
  const storeAddress = String(store?.branding?.address || store?.address || "").trim();
  const storeHours = String(
    store?.branding?.working_hours || store?.branding?.digital_menu_settings?.working_hours || ""
  ).trim();

  const accentText = isDark
    ? "text-amber-400"
    : isAmber
      ? "text-amber-700"
      : isEmerald
        ? "text-emerald-700"
        : "text-indigo-600";

  const accentBg = isAmber
    ? "bg-amber-600 text-white"
    : isEmerald
      ? "bg-emerald-600 text-white"
      : isDark
        ? "bg-amber-500 text-slate-950"
        : "bg-slate-900 text-white";

  const surfaceCls = isDark
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : isAmber
      ? "bg-stone-50 border-amber-200/80 text-stone-900"
      : "bg-white border-slate-200 text-slate-900";

  const rowCls = isDark
    ? "hover:bg-slate-800/90 text-slate-100"
    : isAmber
      ? "hover:bg-amber-100/60 text-stone-900"
      : "hover:bg-slate-100/80 text-slate-800";

  const dividerCls = isDark ? "border-slate-800" : isAmber ? "border-amber-200/70" : "border-slate-100";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className={`relative z-10 w-[84%] max-w-[330px] h-full border-r shadow-2xl flex flex-col overflow-y-auto ${surfaceCls}`}
          >
            {/* Header */}
            <div className={`px-4 py-4 border-b flex items-center justify-between gap-3 ${dividerCls}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                {storeLogo ? (
                  <img
                    src={storeLogo}
                    alt={storeName}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-xl object-cover border border-black/10 shrink-0"
                  />
                ) : (
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${accentBg}`}
                  >
                    {storeName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="font-semibold text-sm leading-tight truncate">{storeName}</h2>
                  <p className={`text-[11px] truncate mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    {activeTableId
                      ? `${t("Masa", "Table", "Τραπέζι")}: ${activeTableId}`
                      : t("QR Dijital Menü", "QR Digital Menu", "Ψηφιακό Μενού QR")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("Kapat", "Close", "Κλείσιμο")}
                className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${rowCls}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Active Waiter Status */}
            {isWaiterMode && activeWaiter && (
              <div className={`mx-3 mt-3 p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                isDark
                  ? "bg-indigo-950/70 border-indigo-500/40 text-indigo-100"
                  : "bg-indigo-50 border-indigo-200/80 text-indigo-950"
              }`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                    <UserCheck className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-indigo-300" : "text-indigo-600"}`} />
                    <span className="truncate">{activeWaiter.name}</span>
                  </div>
                  <p className={`text-[10.5px] mt-0.5 truncate ${isDark ? "text-indigo-300" : "text-indigo-700"}`}>
                    {t("Garson Modu Aktif", "Waiter Mode Active", "Λειτουργία Σερβιτόρου")}
                    {activeWaiter.section ? ` · ${activeWaiter.section}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onExitWaiterMode();
                    onClose();
                  }}
                  className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isDark ? "hover:bg-indigo-900 text-indigo-200" : "hover:bg-indigo-100 text-indigo-700"
                  }`}
                  title={t("Garson Modundan Çık", "Exit Waiter Mode", "Έξοδος")}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Navigation */}
            <div className="p-3 space-y-1">
              <p className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {t("Menü", "Menu", "Μενού")}
              </p>

              <button
                type="button"
                onClick={() => {
                  onGoCategories();
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer min-h-[44px] ${rowCls}`}
              >
                <span className="flex items-center gap-3">
                  <LayoutGrid className={`w-4 h-4 ${accentText}`} />
                  {t("Ana Kategoriler", "Categories", "Κατηγορίες")}
                </span>
                <ChevronRight className={`w-4 h-4 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  onGoBestsellers();
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer min-h-[44px] ${rowCls}`}
              >
                <span className="flex items-center gap-3">
                  <Flame className="w-4 h-4 text-orange-500" />
                  {t("Trendler / Öne Çıkanlar", "Trending", "Δημοφιλή")}
                </span>
                <span className={`text-[11px] tabular-nums ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  {bestsellerCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onGoAllProducts();
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer min-h-[44px] ${rowCls}`}
              >
                <span className="flex items-center gap-3">
                  <UtensilsCrossed className={`w-4 h-4 ${accentText}`} />
                  {t("Tüm Menü", "Full Menu", "Πλήρες Μενού")}
                </span>
                <span className={`text-[11px] tabular-nums ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  {totalProductsCount}
                </span>
              </button>
            </div>

            <div className={`mx-4 border-t ${dividerCls}`} />

            {/* Table & Waiter Controls */}
            <div className="p-3 space-y-1">
              <p className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {t("Masa & Servis", "Table & Service", "Τραπέζι & Εξυπηρέτηση")}
              </p>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTableSelector();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer min-h-[44px] ${rowCls}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <MapPin className={`w-4 h-4 shrink-0 ${activeTableId ? "text-emerald-500" : "text-amber-500"}`} />
                  <span className="truncate">
                    {activeTableId
                      ? `${t("Masa", "Table", "Τραπέζι")}: ${activeTableId}`
                      : t("Masa / Şezlong Seç", "Select Table / Zone", "Επιλογή Τραπεζιού")}
                  </span>
                </span>
                <ChevronRight className={`w-4 h-4 shrink-0 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
              </button>

              {!isWaiterMode && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWaiterModal();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer min-h-[44px] ${rowCls}`}
                >
                  <span className="flex items-center gap-3">
                    <Smartphone className={`w-4 h-4 ${isDark ? "text-indigo-400" : "text-indigo-600"}`} />
                    {t("Garson Girişi (PIN)", "Waiter Login (PIN)", "Είσοδος Σερβιτόρου")}
                  </span>
                  <ChevronRight className={`w-4 h-4 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1.5 px-1">
                <button
                  type="button"
                  onClick={() => {
                    onTableCall("Garson Çağır");
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer min-h-[44px] ${
                    isDark
                      ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
                      : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200"
                  }`}
                >
                  <ConciergeBell className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t("Garson Çağır", "Call Waiter", "Κλήση")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTableCall("Hesap İste");
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer min-h-[44px] ${
                    isDark
                      ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30"
                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200"
                  }`}
                >
                  <ReceiptText className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t("Hesap İste", "Request Bill", "Λογαριασμός")}</span>
                </button>
              </div>
            </div>

            <div className={`mx-4 border-t ${dividerCls}`} />

            {/* Language Selector */}
            <div className="p-3 space-y-2">
              <p className={`px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                <Globe className="w-3.5 h-3.5" />
                {t("Dil Seçimi", "Language", "Γλώσσα")}
              </p>
              <div className="grid grid-cols-3 gap-1.5 px-1">
                {(
                  [
                    { code: "tr", label: "Türkçe" },
                    { code: "en", label: "English" },
                    { code: "el", label: "Ελληνικά" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLang(item.code)}
                    className={`py-2 px-2 rounded-xl text-[11.5px] font-semibold border transition-colors cursor-pointer min-h-[40px] ${
                      lang === item.code
                        ? `${accentBg} border-transparent`
                        : isDark
                          ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Store Info Footer */}
            {(storePhone || storeAddress || storeHours) && (
              <div className={`mt-auto px-4 py-4 border-t space-y-1.5 text-[11.5px] ${dividerCls} ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                {storeAddress && (
                  <p className="flex items-start gap-2 leading-snug">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-75" />
                    <span>{storeAddress}</span>
                  </p>
                )}
                {storePhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <a href={`tel:${storePhone}`} className="hover:underline">
                      {storePhone}
                    </a>
                  </p>
                )}
                {storeHours && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span>{storeHours}</span>
                  </p>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
