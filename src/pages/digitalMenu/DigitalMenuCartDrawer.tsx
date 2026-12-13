import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingBasket,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  X,
  MessageSquare,
  Banknote,
  CreditCard,
} from "lucide-react";
import { translateText } from "../../utils/translator";
import { DigitalMenuLang, TranslateFn } from "./digitalMenuHelpers";

interface DigitalMenuCartDrawerProps {
  cart: any[];
  totalCartPrice: number;
  showCart: boolean;
  setShowCart: (open: boolean) => void;
  orderSuccess: boolean;
  isWaiterMode: boolean;
  lang: DigitalMenuLang;
  t: TranslateFn;
  updateQuantity: (index: number, delta: number) => void;
  updateNote: (index: number, note: string) => void;
  removeFromCart: (index: number) => void;
  placeOrder: (waiterPaymentChoice?: "open" | "cash" | "credit_card") => void;
}

export const DigitalMenuCartDrawer: React.FC<DigitalMenuCartDrawerProps> = ({
  cart,
  totalCartPrice,
  showCart,
  setShowCart,
  orderSuccess,
  isWaiterMode,
  lang,
  t,
  updateQuantity,
  updateNote,
  removeFromCart,
  placeOrder,
}) => {
  return (
    <>
      {/* Floating Order Cart Bar */}
      {cart.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[calc(36rem-2rem)] bg-white p-4 rounded-2xl shadow-xl border border-indigo-100 flex justify-between items-center z-40"
        >
          <button
            onClick={() => setShowCart(true)}
            className="flex items-center gap-2.5 text-left outline-none"
          >
            <div className="relative bg-indigo-50 p-2.5 rounded-xl text-indigo-600">
              <ShoppingBasket className="h-6 w-6" />
              <span className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-400 font-bold leading-none">
                {t("Toplam Tutar", "Total Amount", "Συνολικό Ποσό")}
              </span>
              <span className="text-base font-black text-slate-800">
                {totalCartPrice.toFixed(2)} ₺
              </span>
            </div>
          </button>

          <button
            onClick={() => setShowCart(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-100"
          >
            {t("Siparişi İncele", "Review Order", "Επανεξέταση Παραγγελίας")}
          </button>
        </motion.div>
      )}

      {/* Cart Review Slide-up Drawer */}
      <AnimatePresence>
        {showCart && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCart(false)}
              className="fixed inset-0 bg-black z-50"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-2 sm:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] max-w-xl bg-white rounded-[2.5rem] shadow-2xl border border-slate-100/80 z-50 max-h-[85vh] flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">
                    {t("Siparişinizi İnceleyin", "Review Your Order", "Ελέγξτε την Παραγγελία σας")}
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    {t(
                      "Özel isteklerinizi ürün bazında belirtebilirsiniz",
                      "You can specify special requests on a per-product basis",
                      "Μπορείτε να καθορίσετε ειδικά αιτήματα ανά προϊόν"
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {cart.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm leading-tight">
                          {translateText(item.name, lang)}
                        </h4>
                        <span className="text-xs text-indigo-600 font-bold mt-1 block">
                          {(Number(item.price) * item.quantity).toFixed(2)} ₺
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                          <button
                            onClick={() => updateQuantity(idx, -1)}
                            className="p-1.5 hover:bg-slate-50 text-slate-600 transition-colors"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold text-slate-800">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(idx, 1)}
                            className="p-1.5 hover:bg-slate-50 text-slate-600 transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(idx)}
                          className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Special Request / Notes section for Kitchen */}
                    <div className="flex items-center gap-2 bg-white border border-slate-150 rounded-xl px-3 py-1.5 shadow-sm">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={item.note}
                        onChange={(e) => updateNote(idx, e.target.value)}
                        placeholder={t(
                          "Özel istek / Not ekleyin (örn: Açık, demli, bol soslu)",
                          "Add special request / Note (e.g., Light, strong, extra sauce)",
                          "Προσθήκη ειδικού αιτήματος / Σημείωση (π.χ. Ελαφρύ, δυνατό, επιπλέον σάλτσα)"
                        )}
                        className="w-full bg-transparent border-none text-xs font-medium text-slate-600 outline-none placeholder-slate-400"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 sm:p-6 bg-slate-50/70 border-t border-slate-100 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs sm:text-sm font-bold text-slate-500">
                    {t("Sipariş Toplamı", "Order Total", "Σύνολο Παραγγελίας")}
                  </span>
                  <span className="text-lg sm:text-xl font-black text-slate-800">
                    {totalCartPrice.toFixed(2)} ₺
                  </span>
                </div>

                {isWaiterMode ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => placeOrder("open")}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-md shadow-emerald-700/20 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {t(
                        "Mutfağa / Bara İlet (Açık Adisyon)",
                        "Send to Kitchen/Bar (Open Tab)",
                        "Αποστολή στην Κουζίνα"
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        onClick={() => placeOrder("cash")}
                        className="py-2.5 px-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("Şezlongda Nakit Alındı", "Paid Cash on Spot", "Πληρωμή Μετρητά")}</span>
                      </button>
                      <button
                        onClick={() => placeOrder("credit_card")}
                        className="py-2.5 px-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("Mobil POS ile Alındı", "Paid by Mobile POS", "Πληρωμή POS")}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => placeOrder("open")}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-100 cursor-pointer"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    {t(
                      "Siparişi Onayla ve Gönder",
                      "Confirm and Send Order",
                      "Επιβεβαίωση και Αποστολή Παραγγελίας"
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modern Toast/Notification for successful orders */}
      <AnimatePresence>
        {orderSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-[calc(36rem-3rem)] bg-emerald-600 text-white p-4 rounded-2xl shadow-2xl z-50 flex items-center gap-3 border border-emerald-500"
          >
            <CheckCircle2 className="w-6 h-6 text-white shrink-0" />
            <div>
              <p className="font-extrabold text-sm">
                {t("Siparişiniz Alındı!", "Order Received!", "Λήφθηκε η Παραγγελία!")}
              </p>
              <p className="text-xs text-emerald-100 mt-0.5">
                {t(
                  "Siparişiniz başarıyla mutfağa ve kasaya iletildi.",
                  "Your order was successfully sent to the kitchen and checkout.",
                  "Η παραγγελία σας στάλθηκε επιτυχώς στην κουζίνα και στο ταμείο."
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
