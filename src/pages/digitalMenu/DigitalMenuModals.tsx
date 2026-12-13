import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, X, Sparkles, ShieldCheck, AlertTriangle } from "lucide-react";
import { translateText } from "../../utils/translator";
import { StaffWaiter, getStoreWaiters } from "../../utils/staffHelpers";
import { DigitalMenuLang, TranslateFn } from "./digitalMenuHelpers";

interface DigitalMenuVariantModalProps {
  variantModalProduct: any | null;
  setVariantModalProduct: (prod: any | null) => void;
  addToCart: (product: any, selectedVariant?: any) => void;
  lang: DigitalMenuLang;
  t: TranslateFn;
}

export const DigitalMenuVariantModal: React.FC<DigitalMenuVariantModalProps> = ({
  variantModalProduct,
  setVariantModalProduct,
  addToCart,
  lang,
  t,
}) => {
  return (
    <AnimatePresence>
      {variantModalProduct && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={() => setVariantModalProduct(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-2 sm:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] max-w-xl bg-white rounded-[2.5rem] shadow-2xl border border-slate-100/80 z-50 max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-indigo-50/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black shadow-md">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base leading-tight">
                    {translateText(variantModalProduct.name, lang)}
                  </h3>
                  <p className="text-xs text-indigo-600 font-bold mt-0.5">
                    {t(
                      "Lütfen seçenek seçiniz",
                      "Please select an option",
                      "Παρακαλώ επιλέξτε μια επιλογή"
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setVariantModalProduct(null)}
                className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              <p className="text-xs font-black text-slate-400 uppercase tracking-wider">
                {t("Seçenekler", "Options", "Επιλογές")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(variantModalProduct.variants || []).map((v: any, idx: number) => {
                  const varPrice =
                    v.price && parseFloat(v.price) > 0 ? v.price : variantModalProduct.price;

                  return (
                    <div
                      key={v.id || idx}
                      className="p-4 rounded-2xl border-2 border-slate-100 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/30 transition-all flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <span className="text-sm font-black text-slate-800 block">
                          {translateText(v.name, lang)}
                        </span>
                        <span className="text-xs font-extrabold text-indigo-600 mt-0.5 block">
                          {varPrice} ₺
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          addToCart(variantModalProduct, v);
                          setVariantModalProduct(null);
                        }}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs transition-all shadow-sm active:scale-95 cursor-pointer shrink-0 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t("Ekle", "Add", "Προσθήκη")}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setVariantModalProduct(null)}
                className="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-all text-xs cursor-pointer"
              >
                {t("Kapat", "Close", "Κλείσιμο")}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

interface DigitalMenuWaiterPinModalProps {
  showWaiterModal: boolean;
  setShowWaiterModal: (open: boolean) => void;
  store: any;
  storeId?: string;
  waiterPinInput: string;
  setWaiterPinInput: (pin: string) => void;
  waiterPinError: boolean;
  setWaiterPinError: (err: boolean) => void;
  selectedWaiterForPin: StaffWaiter | null;
  setSelectedWaiterForPin: (waiter: StaffWaiter | null) => void;
  onWaiterAuthenticated: (waiter: StaffWaiter) => void;
  t: TranslateFn;
}

export const DigitalMenuWaiterPinModal: React.FC<DigitalMenuWaiterPinModalProps> = ({
  showWaiterModal,
  setShowWaiterModal,
  store,
  waiterPinInput,
  setWaiterPinInput,
  waiterPinError,
  setWaiterPinError,
  selectedWaiterForPin,
  setSelectedWaiterForPin,
  onWaiterAuthenticated,
  t,
}) => {
  const closeModal = () => {
    setShowWaiterModal(false);
    setWaiterPinInput("");
    setWaiterPinError(false);
  };

  const verifyPin = (pinToVerify: string, requireExactMatch = false) => {
    const waiters = getStoreWaiters(store?.branding || store);
    const targetWaiter = selectedWaiterForPin || waiters.find((w) => w.pin === pinToVerify);
    const isValid = requireExactMatch
      ? Boolean(targetWaiter && targetWaiter.pin === pinToVerify)
      : Boolean(targetWaiter && (targetWaiter.pin === pinToVerify || !selectedWaiterForPin));

    if (isValid && targetWaiter) {
      onWaiterAuthenticated(targetWaiter);
      setShowWaiterModal(false);
      setWaiterPinInput("");
      setWaiterPinError(false);
    } else {
      setWaiterPinError(true);
      setWaiterPinInput("");
    }
  };

  const handleDigitClick = (digit: string) => {
    if (waiterPinInput.length >= 4) return;
    setWaiterPinError(false);
    const newVal = waiterPinInput + digit;
    setWaiterPinInput(newVal);
    if (newVal.length === 4) {
      verifyPin(newVal, false);
    }
  };

  return (
    <AnimatePresence>
      {showWaiterModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50"
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pointer-events-none">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl max-w-[340px] w-full overflow-hidden text-slate-100 pointer-events-auto flex flex-col"
            >
              {/* Modal Header */}
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                      {t("Garson El Terminali Girişi", "Waiter Terminal Login", "Είσοδος Σερβιτόρου")}
                    </div>
                    <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest">
                      {t("PIN ile Yetkilendirme", "PIN Authorization", "Εξουσιοδότηση PIN")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-3.5 space-y-3">
                {/* Waiter Roster Quick Selector */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {t("Personel Seçimi", "Select Staff", "Επιλογή Προσωπικού")}
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                    {getStoreWaiters(store?.branding || store)
                      .filter((w) => w.active)
                      .map((w) => {
                        const isSelected = selectedWaiterForPin?.id === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              setSelectedWaiterForPin(w);
                              setWaiterPinInput("");
                              setWaiterPinError(false);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-left shrink-0 transition-all text-xs font-bold cursor-pointer ${
                              isSelected
                                ? "bg-indigo-500/20 border-indigo-400 text-indigo-300 ring-1 ring-indigo-500/40"
                                : "bg-slate-800/60 border-slate-700/60 text-slate-400 hover:border-slate-600"
                            }`}
                          >
                            <div className="text-[11px] font-extrabold text-slate-200">{w.name}</div>
                            <div className="text-[9px] text-slate-400 font-normal">
                              {w.section || "Saha"}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* PIN Display */}
                <div className="py-1 flex flex-col items-center justify-center space-y-1.5">
                  <div className="flex gap-2.5 justify-center">
                    {Array.from({ length: 4 }).map((_, idx) => {
                      const hasChar = waiterPinInput.length > idx;
                      return (
                        <motion.div
                          key={idx}
                          animate={waiterPinError ? { x: [0, -8, 8, -8, 8, 0] } : {}}
                          transition={{ duration: 0.35 }}
                          className={`w-4 h-4 rounded-md border-2 transition-all flex items-center justify-center ${
                            hasChar
                              ? "bg-indigo-500 border-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.6)] scale-105"
                              : "border-slate-700 bg-slate-950/60"
                          }`}
                        >
                          {hasChar && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </motion.div>
                      );
                    })}
                  </div>
                  {waiterPinError && (
                    <p className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{t("Hatalı PIN Kodu!", "Invalid PIN!", "Λανθασμένο PIN!")}</span>
                    </p>
                  )}
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleDigitClick(String(num))}
                      className="h-10 bg-slate-800 hover:bg-slate-700 active:scale-95 text-base font-black text-slate-100 rounded-xl border border-slate-700/80 transition-all flex items-center justify-center cursor-pointer"
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setWaiterPinInput("");
                      setWaiterPinError(false);
                    }}
                    className="h-10 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/60 text-rose-300 rounded-xl text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                  >
                    {t("SİL", "CLR", "ΔΙΑΓ")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigitClick("0")}
                    className="h-10 bg-slate-800 hover:bg-slate-700 active:scale-95 text-base font-black text-slate-100 rounded-xl border border-slate-700/80 transition-all flex items-center justify-center cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyPin(waiterPinInput, true)}
                    className="h-10 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center shadow-md shadow-emerald-700/30 cursor-pointer"
                  >
                    {t("GİRİŞ", "ENTER", "ΕΙΣ")}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
