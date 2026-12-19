import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  CheckCircle2,
  Coffee,
  ArrowLeftRight,
  MessageSquare,
  Split,
  Building2,
  Gift,
  Printer,
  Calculator,
  PauseCircle,
  RotateCcw,
  Wallet,
  ChevronUp,
  ChevronDown,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { translateText } from "../../utils/translator";
import { getCurrencySymbol } from "../../utils/thermalPrinter";

export interface PosCartPanelProps {
  lang: string;
  isCafeRestaurant: boolean;
  selectedTable: string | null;
  cart: any[];
  setCart: React.Dispatch<React.SetStateAction<any[]>>;
  markCartAsIkram: () => void;
  updatePrice: (index: number, val: string) => void;
  updateQuantity: (index: number, delta: number) => void;
  markAsIkram: (index: number) => void;
  removeFromCart: (index: number) => void;
  updateNote: (index: number, note: string) => void;
  total: number;
  activeStaffRole: "manager" | "cashier" | "waiter";
  paymentMethod: string;
  setPaymentMethod: (method: string) => void;
  isHotelActive: boolean;
  setShowRoomTransferModal: (show: boolean) => void;
  completing: boolean;
  handleSaveToTable: () => void;
  activeSaleId: number | null;
  setIsChangingTable: (changing: boolean) => void;
  handlePrintReceipt: (saleData?: any) => void;
  executeWithIkramCheck: (action: () => void) => void;
  openSplitPaymentModal: () => void;
  handleFinalizeSale: () => void;
  cardOkcMode?: "integrated_eft_pos" | "fiscal_only_external_card" | "no_fiscal_on_card";
  setQuantity?: (index: number, qty: number) => void;
  touchNumpadEnabled?: boolean;
  onOpenNumpad?: (config: {
    title: string;
    subtitle?: string;
    initialValue: string;
    allowDecimal?: boolean;
    unitSuffix?: string;
    presetDeltas?: number[];
    onConfirm: (val: string) => void;
  }) => void;
  onParkCart?: () => void;
  parkedCount?: number;
  onOpenParkedCarts?: () => void;
  quickKeysSlot?: React.ReactNode;
  showHorecaFiscalToggle?: boolean;
  sendFiscalOnClose?: boolean;
  onToggleSendFiscalOnClose?: (next: boolean) => void;
  // Multi-currency Cash Box & Per-Transaction Rate props
  baseCurrency?: string;
  availableCashCurrencies?: string[];
  paymentCurrency?: string;
  onChangePaymentCurrency?: (curr: string) => void;
  activePaymentRate?: number;
  defaultPaymentRate?: number;
  quoteLeftCode?: string;
  quoteRightCode?: string;
  customRateInput?: string;
  onChangeCustomRateInput?: (val: string) => void;
  onResetCustomRate?: () => void;
  netPaymentAmount?: number;
  matchingCashAccounts?: Array<{ id: number; account_name: string; currency: string }>;
  selectedCashAccountId?: number | null;
  onSelectCashAccountId?: (id: number | null) => void;
}

export const PosCartPanel: React.FC<PosCartPanelProps> = ({
  lang,
  isCafeRestaurant,
  selectedTable,
  cart,
  setCart,
  markCartAsIkram,
  updatePrice,
  updateQuantity,
  markAsIkram,
  removeFromCart,
  updateNote,
  total,
  activeStaffRole,
  paymentMethod,
  setPaymentMethod,
  isHotelActive,
  setShowRoomTransferModal,
  completing,
  handleSaveToTable,
  activeSaleId,
  setIsChangingTable,
  handlePrintReceipt,
  executeWithIkramCheck,
  openSplitPaymentModal,
  handleFinalizeSale,
  cardOkcMode,
  setQuantity,
  touchNumpadEnabled = true,
  onOpenNumpad,
  onParkCart,
  parkedCount = 0,
  onOpenParkedCarts,
  quickKeysSlot,
  showHorecaFiscalToggle = false,
  sendFiscalOnClose = true,
  onToggleSendFiscalOnClose,
  baseCurrency = "TRY",
  availableCashCurrencies = ["TRY", "USD", "EUR", "GBP"],
  paymentCurrency = "TRY",
  onChangePaymentCurrency,
  activePaymentRate = 1,
  defaultPaymentRate = 1,
  quoteLeftCode,
  quoteRightCode,
  customRateInput = "",
  onChangeCustomRateInput,
  onResetCustomRate,
  netPaymentAmount,
  matchingCashAccounts = [],
  selectedCashAccountId = null,
  onSelectCashAccountId,
}) => {
  const baseCurrSym = getCurrencySymbol(baseCurrency);
  const payCurrSym = getCurrencySymbol(paymentCurrency);
  const isForeignPayment =
    (paymentMethod === "cash" || paymentMethod === "credit_card") &&
    paymentCurrency !== baseCurrency;
  const displayNetAmount = netPaymentAmount !== undefined ? netPaymentAmount : total;
  const hasCustomRateOverride = Boolean(
    customRateInput &&
      customRateInput.trim() !== "" &&
      Math.abs((parseFloat(customRateInput.replace(",", ".")) || 0) - defaultPaymentRate) >
        0.0001
  );
  const rateLeftLabel = quoteLeftCode || paymentCurrency;
  const rateRightSym = getCurrencySymbol(quoteRightCode || baseCurrency);

  const cartScrollRef = useRef<HTMLDivElement | null>(null);
  const currencyMenuRef = useRef<HTMLDivElement | null>(null);
  const currencyButtonRef = useRef<HTMLButtonElement | null>(null);
  const currencyPortalRef = useRef<HTMLDivElement | null>(null);
  const [cartScrollState, setCartScrollState] = useState({ canUp: false, canDown: false });
  const [expandedNoteIndex, setExpandedNoteIndex] = useState<number | null>(null);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [currencyMenuPos, setCurrencyMenuPos] = useState<{
    bottom: number;
    left: number;
  } | null>(null);
  const [showRateDrawer, setShowRateDrawer] = useState(false);

  const updateCurrencyMenuPos = useCallback(() => {
    const btn = currencyButtonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const left = Math.max(8, Math.min(rect.left, viewportW - 168));
    const bottom = Math.max(8, viewportH - rect.top + 4);
    setCurrencyMenuPos({ bottom, left });
  }, []);

  const syncCartScrollState = useCallback(() => {
    const el = cartScrollRef.current;
    if (!el) return;
    const canUp = el.scrollTop > 6;
    const canDown = el.scrollTop + el.clientHeight < el.scrollHeight - 6;
    setCartScrollState((prev) =>
      prev.canUp === canUp && prev.canDown === canDown ? prev : { canUp, canDown }
    );
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(syncCartScrollState);
    window.addEventListener("resize", syncCartScrollState);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncCartScrollState);
    };
  }, [cart.length, syncCartScrollState]);

  useEffect(() => {
    if (!isForeignPayment) {
      setShowRateDrawer(false);
    }
  }, [isForeignPayment]);

  useEffect(() => {
    if (!currencyDropdownOpen) return;
    updateCurrencyMenuPos();
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inTrigger = currencyMenuRef.current?.contains(target);
      const inPortal = currencyPortalRef.current?.contains(target);
      if (!inTrigger && !inPortal) {
        setCurrencyDropdownOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCurrencyDropdownOpen(false);
    };
    const handleReposition = () => updateCurrencyMenuPos();
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [currencyDropdownOpen, updateCurrencyMenuPos]);

  const scrollCartBy = (direction: -1 | 1) => {
    const el = cartScrollRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientHeight * 0.7));
    el.scrollBy({ top: direction * step, behavior: "smooth" });
  };

  const activeVaultLabel =
    paymentMethod === "cash"
      ? matchingCashAccounts.find((a) => a.id === selectedCashAccountId)?.account_name ||
        matchingCashAccounts[0]?.account_name ||
        (lang === "tr" ? `Kasa (${paymentCurrency})` : `Cash (${paymentCurrency})`)
      : lang === "tr"
      ? `POS / Kart (${paymentCurrency})`
      : `Card (${paymentCurrency})`;

  return (
    <div className="flex-1 min-w-0 w-full bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col lg:h-full lg:min-h-0 overflow-hidden">
      {/* Header */}
      <div className="px-2 py-1 sm:px-2.5 sm:py-1.5 border-b border-slate-100 flex items-center justify-between gap-1 sm:gap-1.5 bg-slate-50/80 shrink-0">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-600 shrink-0" />
          <h3 className="font-bold text-[11px] sm:text-sm text-slate-800 truncate">
            {isCafeRestaurant && selectedTable !== null
              ? `${selectedTable} ${lang === "tr" ? "Adisyonu" : "Bill"}`
              : lang === "tr"
              ? "Satış Sepeti"
              : "Sales Cart"}
          </h3>
        </div>
        <div className="flex items-center gap-1 flex-nowrap justify-end shrink-0">
          {(cartScrollState.canUp || cartScrollState.canDown) && (
            <div className="hidden lg:flex items-center gap-0.5 mr-0.5">
              <button
                type="button"
                onClick={() => scrollCartBy(-1)}
                disabled={!cartScrollState.canUp}
                title={lang === "tr" ? "Sepeti Yukarı Kaydır" : "Scroll Cart Up"}
                aria-label={lang === "tr" ? "Sepeti Yukarı Kaydır" : "Scroll Cart Up"}
                className="h-6 w-6 rounded-md border border-slate-300 bg-white hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollCartBy(1)}
                disabled={!cartScrollState.canDown}
                title={lang === "tr" ? "Sepeti Aşağı Kaydır" : "Scroll Cart Down"}
                aria-label={lang === "tr" ? "Sepeti Aşağı Kaydır" : "Scroll Cart Down"}
                className="h-6 w-6 rounded-md border border-slate-300 bg-white hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {onOpenParkedCarts && parkedCount > 0 && (
            <button
              type="button"
              onClick={onOpenParkedCarts}
              className="text-[10.5px] sm:text-[11px] font-black bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title={lang === "tr" ? "Askıdaki müşteri sepetlerini aç" : "Open parked carts"}
            >
              <PauseCircle className="w-3 h-3 text-amber-700" />
              <span>{parkedCount}</span>
            </button>
          )}
          {cart.length > 0 && (
            <>
              {onParkCart && (
                <button
                  type="button"
                  onClick={onParkCart}
                  className="text-[11px] font-black bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title={
                    lang === "tr"
                      ? "Müşteriyi beklet (Sepeti park et ve yeni satışa geç)"
                      : "Park customer cart"
                  }
                  aria-label={lang === "tr" ? "Beklet" : "Park"}
                >
                  <PauseCircle className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-sky-700" />
                  <span className="hidden sm:inline">{lang === "tr" ? "Beklet" : "Park"}</span>
                </button>
              )}
              {isCafeRestaurant && (
                <button
                  type="button"
                  onClick={markCartAsIkram}
                  className="text-[11px] font-bold text-amber-600 hover:text-amber-700 hover:bg-amber-50 px-1 sm:px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title={lang === "tr" ? "Tüm Sepeti İkram Yap" : "Mark Cart as Complimentary"}
                  aria-label={lang === "tr" ? "İkram" : "Gift"}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">{lang === "tr" ? "İkram" : "Gift"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-1 sm:px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title={lang === "tr" ? "Sepeti Temizle" : "Clear Cart"}
                aria-label={lang === "tr" ? "Temizle" : "Clear"}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{lang === "tr" ? "Temizle" : "Clear"}</span>
              </button>
            </>
          )}
          <span className="px-1.5 sm:px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-[10px] sm:text-[11px] font-bold whitespace-nowrap tabular-nums">
            {cart.length}
            <span className="hidden sm:inline"> {lang === "tr" ? "Kalem" : "Items"}</span>
          </span>
        </div>
      </div>

      {quickKeysSlot && (
        <div className="w-full max-w-full min-w-0 px-1 sm:px-1.5 py-0.5 sm:py-1 border-b border-slate-100 bg-slate-50/40 shrink-0 overflow-hidden">
          {quickKeysSlot}
        </div>
      )}

      {/* Roomy Scrollable Cart / Adisyon Items List */}
      <div
        ref={cartScrollRef}
        onScroll={syncCartScrollState}
        className="flex-1 overflow-y-auto pos-touch-scrollbar p-1 sm:p-1.5 space-y-1 min-h-[84px] max-h-[28dvh] lg:max-h-none lg:min-h-0"
      >
        <AnimatePresence initial={false}>
          {cart.map((item, index) => {
            const hasNoteText = Boolean(item.note && String(item.note).trim() !== "");
            const isNoteVisible = hasNoteText || expandedNoteIndex === index;
            const lineSubtotal = (parseFloat(item.price) || 0) * (Number(item.quantity) || 0);

            return (
              <motion.div
                key={
                  item.cart_item_id ||
                  `${item.id}_${item.selected_variant_name || "base"}_${index}`
                }
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="px-1.5 py-1 sm:px-2 sm:py-1.5 bg-slate-50/90 border border-slate-200/80 rounded-lg sm:rounded-xl flex flex-col gap-1 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-1 sm:gap-1.5">
                  {/* Product Title + Unit Price */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-[11px] sm:text-xs font-bold text-slate-800 truncate leading-tight">
                        {translateText(item.name, lang as any)}
                      </p>
                      <span className="text-[10.5px] sm:text-[11px] font-black text-indigo-700 font-mono tabular-nums shrink-0">
                        {lineSubtotal.toFixed(2)} {baseCurrSym}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="flex items-center bg-white border border-slate-200 rounded focus-within:border-indigo-500 transition-colors overflow-hidden">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode={touchNumpadEnabled ? "none" : "decimal"}
                          readOnly={Boolean(touchNumpadEnabled && onOpenNumpad)}
                          value={item.price}
                          onClick={() => {
                            if (touchNumpadEnabled && onOpenNumpad) {
                              onOpenNumpad({
                                title: translateText(item.name, lang as any),
                                subtitle:
                                  lang === "tr" ? "Birim Fiyat Düzenle" : "Edit Unit Price",
                                initialValue: String(item.price || "0"),
                                allowDecimal: true,
                                unitSuffix: item.currency || "₺",
                                onConfirm: (val) => updatePrice(index, val),
                              });
                            }
                          }}
                          onChange={(e) => updatePrice(index, e.target.value)}
                          className={`w-14 sm:w-16 text-[10.5px] sm:text-[11px] font-bold text-slate-800 px-1 sm:px-1.5 py-0.5 outline-none font-mono tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                            touchNumpadEnabled && onOpenNumpad
                              ? "cursor-pointer hover:bg-indigo-50/60"
                              : ""
                          }`}
                        />
                        {onOpenNumpad && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenNumpad({
                                title: translateText(item.name, lang as any),
                                subtitle:
                                  lang === "tr" ? "Birim Fiyat Düzenle" : "Edit Unit Price",
                                initialValue: String(item.price || "0"),
                                allowDecimal: true,
                                unitSuffix: item.currency || "₺",
                                onConfirm: (val) => updatePrice(index, val),
                              })
                            }
                            className="hidden sm:inline-flex px-1 py-0.5 text-indigo-600 hover:bg-indigo-50 border-l border-slate-200 cursor-pointer"
                            title={
                              lang === "tr"
                                ? "Numpad ile Fiyat Gir"
                                : "Edit price via Numpad"
                            }
                          >
                            <Calculator className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      <span className="hidden sm:inline text-[10px] font-semibold text-slate-400">
                        {item.currency || "TRY"}
                      </span>
                    </div>
                  </div>

                  {/* Stepper + Note Toggle + Ikram + Remove */}
                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                    <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        onClick={() => updateQuantity(index, -1)}
                        className="p-1 sm:p-1.5 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer touch-manipulation"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenNumpad) {
                            onOpenNumpad({
                              title: translateText(item.name, lang as any),
                              subtitle:
                                lang === "tr" ? "Miktar / Adet Girin" : "Enter Quantity",
                              initialValue: String(item.quantity || 1),
                              allowDecimal: true,
                              unitSuffix: lang === "tr" ? "Adet" : "Qty",
                              presetDeltas: [1, 2, 5, 10],
                              onConfirm: (val) => {
                                const parsed = parseFloat(val);
                                if (setQuantity) {
                                  setQuantity(
                                    index,
                                    Number.isNaN(parsed) || parsed <= 0 ? 1 : parsed
                                  );
                                } else {
                                  updateQuantity(
                                    index,
                                    (Number.isNaN(parsed) ? 1 : parsed) -
                                      Number(item.quantity || 1)
                                  );
                                }
                              },
                            });
                          }
                        }}
                        className="min-w-[1.5rem] sm:min-w-[1.8rem] px-0.5 sm:px-1 text-center text-[11px] sm:text-xs font-black text-slate-900 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer touch-manipulation tabular-nums"
                        title={
                          lang === "tr"
                            ? "Miktarı Numpad ile değiştirmek için dokunun"
                            : "Tap to enter quantity"
                        }
                      >
                        {item.quantity}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQuantity(index, 1)}
                        className="p-1 sm:p-1.5 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer touch-manipulation"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNoteIndex((prev) => (prev === index ? null : index))
                      }
                      className={`p-1 sm:p-1.5 rounded-lg transition-all cursor-pointer touch-manipulation ${
                        isNoteVisible
                          ? "bg-indigo-100 text-indigo-700"
                          : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                      }`}
                      title={
                        isCafeRestaurant
                          ? lang === "tr"
                            ? "Mutfak / Ürün Notu Ekle"
                            : "Add Kitchen Note"
                          : lang === "tr"
                          ? "Satır Notu Ekle"
                          : "Add Line Note"
                      }
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </button>

                    {isCafeRestaurant && (
                      <button
                        type="button"
                        onClick={() => markAsIkram(index)}
                        className="p-1 sm:p-1.5 text-amber-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer touch-manipulation"
                        title={
                          lang === "tr" ? "İkram Olarak İşaretle" : "Mark as Complimentary"
                        }
                      >
                        <Gift className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => removeFromCart(index)}
                      className="p-1 sm:p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer touch-manipulation"
                      title={lang === "tr" ? "Ürünü Kaldır" : "Remove Item"}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expandable Item Note Input (Hidden when empty to preserve vertical list space) */}
                {isNoteVisible && (
                  <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-0.5 shadow-2xs">
                    <MessageSquare className="w-3 h-3 text-indigo-400 shrink-0" />
                    <input
                      type="text"
                      autoFocus={expandedNoteIndex === index && !hasNoteText}
                      placeholder={
                        isCafeRestaurant
                          ? lang === "tr"
                            ? "Özel istek / Mutfağa not (örn: Demli, Açık)"
                            : "Special note for kitchen (e.g. strong, light)"
                          : lang === "tr"
                          ? "Satır notu / Seri no / Açıklama"
                          : "Line note / Serial no / Remark"
                      }
                      value={item.note || ""}
                      onChange={(e) => updateNote(index, e.target.value)}
                      className="w-full bg-transparent border-none text-[11px] font-medium text-slate-700 outline-none placeholder-slate-400"
                    />
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {cart.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-300 py-8">
            <ShoppingCart className="h-9 w-9 mb-2 opacity-20" />
            <p className="text-xs font-semibold">
              {lang === "tr" ? "Sepet henüz boş" : "Cart is empty"}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang === "tr"
                ? "Soldaki ürünlere tıklayarak ekleyin"
                : "Click products on left to add"}
            </p>
          </div>
        )}
      </div>

      {/* Compact Checkout Footer Pinned at Bottom */}
      <div className="p-1.5 sm:p-2 bg-slate-50 border-t border-slate-200 space-y-1 sm:space-y-1.5 shrink-0">
        {/* Total Amount & Payment Method Selection (Single Clean Line) */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 pb-1 sm:pb-1.5 border-b border-slate-200/70">
          <div className="min-w-0">
            <span className="text-[8.5px] sm:text-[9.5px] font-black text-slate-500 uppercase tracking-wider block leading-none">
              {lang === "tr" ? "TOPLAM TUTAR" : "TOTAL"}
            </span>
            <span className="text-sm sm:text-lg font-black text-slate-900 tracking-tight leading-tight font-mono tabular-nums whitespace-nowrap">
              {total.toFixed(2)} {baseCurrSym}
            </span>
          </div>

          {activeStaffRole !== "waiter" && (
            <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 bg-slate-900 rounded-xl shadow-inner shrink-0">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`flex items-center justify-center gap-1 py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 min-h-[28px] sm:min-h-[34px] touch-manipulation whitespace-nowrap ${
                  paymentMethod === "cash"
                    ? "bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-300 shadow-sm"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                }`}
              >
                <Banknote
                  className={`h-3.5 w-3.5 ${
                    paymentMethod === "cash" ? "text-emerald-100" : "text-emerald-400"
                  }`}
                />
                <span>{lang === "tr" ? "Nakit" : "Cash"}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("credit_card")}
                className={`flex items-center justify-center gap-1 py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 min-h-[28px] sm:min-h-[34px] touch-manipulation whitespace-nowrap ${
                  paymentMethod === "credit_card"
                    ? "bg-blue-800 hover:bg-blue-700 text-white border border-sky-300 shadow-sm"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                }`}
              >
                <CreditCard
                  className={`h-3.5 w-3.5 ${
                    paymentMethod === "credit_card" ? "text-sky-100" : "text-sky-400"
                  }`}
                />
                <span>{lang === "tr" ? "Kart" : "Card"}</span>
              </button>
              {isHotelActive && (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("room");
                    setShowRoomTransferModal(true);
                  }}
                  className={`flex items-center justify-center gap-1 py-1 px-2 sm:py-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 min-h-[28px] sm:min-h-[34px] touch-manipulation whitespace-nowrap ${
                    paymentMethod === "room"
                      ? "bg-amber-700 hover:bg-amber-600 text-white border border-amber-300 shadow-sm"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  }`}
                  title={
                    lang === "tr"
                      ? "Masa adisyonunu otele / odaya aktar"
                      : "Transfer to hotel room"
                  }
                  aria-label={lang === "tr" ? "Odaya" : "Room"}
                >
                  <Building2
                    className={`h-3.5 w-3.5 ${
                      paymentMethod === "room" ? "text-amber-100" : "text-amber-400"
                    }`}
                  />
                  <span className="hidden sm:inline">{lang === "tr" ? "Odaya" : "Room"}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Single-Row Currency Selector & Optional Rate Drawer */}
        {activeStaffRole !== "waiter" &&
          (paymentMethod === "cash" || paymentMethod === "credit_card") &&
          availableCashCurrencies.length > 1 &&
          onChangePaymentCurrency && (
            <div
              className={`bg-white rounded-xl border px-1.5 sm:px-2 py-0.5 sm:py-1 shadow-2xs space-y-1 sm:space-y-1.5 ${
                paymentMethod === "credit_card"
                  ? "border-sky-200/90"
                  : "border-emerald-200/90"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                {/* Collapsible Currency Dropdown */}
                <div className="relative flex items-center gap-1 sm:gap-1.5" ref={currencyMenuRef}>
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
                    {paymentMethod === "credit_card" ? (
                      <CreditCard className="w-3 h-3 text-blue-600" />
                    ) : (
                      <Wallet className="w-3 h-3 text-emerald-600" />
                    )}
                    <span className="hidden sm:inline">
                      {lang === "tr" ? "Tahsilat:" : "Currency:"}
                    </span>
                  </span>

                  <button
                    ref={currencyButtonRef}
                    type="button"
                    onClick={() => {
                      setCurrencyDropdownOpen((prev) => {
                        const next = !prev;
                        if (next) updateCurrencyMenuPos();
                        return next;
                      });
                    }}
                    className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap ${
                      isForeignPayment
                        ? paymentMethod === "credit_card"
                          ? "bg-blue-700 text-white border-blue-800"
                          : "bg-emerald-700 text-white border-emerald-800"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                    }`}
                  >
                    <span>
                      {payCurrSym} {paymentCurrency}
                    </span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform duration-150 ${
                        currencyDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {currencyDropdownOpen &&
                    currencyMenuPos &&
                    typeof document !== "undefined" &&
                    createPortal(
                      <div
                        ref={currencyPortalRef}
                        style={{
                          position: "fixed",
                          bottom: currencyMenuPos.bottom,
                          left: currencyMenuPos.left,
                        }}
                        className="w-40 bg-white rounded-xl border border-slate-200 shadow-2xl p-1 z-[999] space-y-0.5"
                      >
                        {availableCashCurrencies.map((curr) => {
                          const isActive = paymentCurrency === curr;
                          const sym = getCurrencySymbol(curr);
                          return (
                            <button
                              key={curr}
                              type="button"
                              onClick={() => {
                                onChangePaymentCurrency(curr);
                                setCurrencyDropdownOpen(false);
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer text-left transition-colors ${
                                isActive
                                  ? paymentMethod === "credit_card"
                                    ? "bg-blue-600 text-white"
                                    : "bg-emerald-700 text-white"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span>
                                {sym} {curr}
                              </span>
                              {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>,
                      document.body
                    )}
                </div>

                {/* Compact Right Status: Foreign Net Amount + Collapsible Rate/Vault Toggle */}
                <div className="flex items-center gap-1.5 min-w-0">
                  {isForeignPayment ? (
                    <>
                      <span className="text-[10.5px] sm:text-[11px] font-black text-emerald-700 font-mono tabular-nums whitespace-nowrap">
                        {displayNetAmount.toLocaleString(
                          lang === "tr" ? "tr-TR" : "en-US",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}{" "}
                        {payCurrSym}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowRateDrawer((prev) => !prev)}
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                          showRateDrawer || hasCustomRateOverride
                            ? "bg-amber-50 text-amber-900 border-amber-300"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                        title={
                          lang === "tr"
                            ? "Kur ve kasa detayını aç/kapat"
                            : "Toggle rate and cash vault details"
                        }
                      >
                        <span className="tabular-nums">
                          {lang === "tr" ? "Kur:" : "Rate:"} {activePaymentRate}
                        </span>
                        <ChevronDown
                          className={`w-2.5 h-2.5 transition-transform ${
                            showRateDrawer ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </>
                  ) : paymentMethod === "cash" &&
                    matchingCashAccounts.length > 1 &&
                    onSelectCashAccountId ? (
                    <select
                      value={selectedCashAccountId ?? ""}
                      onChange={(e) =>
                        onSelectCashAccountId(
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                      className="max-w-[125px] sm:max-w-[140px] bg-slate-50 border border-slate-200 rounded-lg px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-slate-800 outline-none focus:border-emerald-500"
                    >
                      {matchingCashAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.account_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="hidden sm:inline text-[10px] font-semibold text-slate-500 truncate max-w-[145px]">
                      {activeVaultLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Optional Collapsible Rate & Vault Drawer (Only opens when user taps Kur/Rate) */}
              {isForeignPayment && showRateDrawer && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-extrabold text-slate-600 whitespace-nowrap">
                      1 {rateLeftLabel} =
                    </span>
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      value={
                        customRateInput !== ""
                          ? customRateInput
                          : String(activePaymentRate)
                      }
                      onChange={(e) => onChangeCustomRateInput?.(e.target.value)}
                      className={`w-20 px-1.5 py-0.5 rounded-md border text-[11px] font-black text-right outline-none transition-colors font-mono tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                        hasCustomRateOverride
                          ? "bg-amber-50 border-amber-400 text-amber-950 focus:border-amber-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500"
                      }`}
                    />
                    <span className="text-[10px] font-black text-slate-600">
                      {rateRightSym}
                    </span>
                    {hasCustomRateOverride && onResetCustomRate && (
                      <button
                        type="button"
                        onClick={onResetCustomRate}
                        className="p-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer"
                        title={
                          lang === "tr"
                            ? `Varsayılan kura dön (${defaultPaymentRate})`
                            : `Reset rate (${defaultPaymentRate})`
                        }
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {paymentMethod === "cash" &&
                  matchingCashAccounts.length > 1 &&
                  onSelectCashAccountId ? (
                    <select
                      value={selectedCashAccountId ?? ""}
                      onChange={(e) =>
                        onSelectCashAccountId(
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                      className="max-w-[130px] bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-800 outline-none"
                    >
                      {matchingCashAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.account_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-600 truncate max-w-[130px]">
                      {activeVaultLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

        {activeStaffRole !== "waiter" &&
          paymentMethod === "credit_card" &&
          cardOkcMode &&
          cardOkcMode !== "integrated_eft_pos" && (
            <div
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center justify-between ${
                cardOkcMode === "fiscal_only_external_card"
                  ? "bg-sky-50 border-sky-200 text-sky-900"
                  : "bg-slate-100 border-slate-200 text-slate-800"
              }`}
            >
              <span>
                {cardOkcMode === "fiscal_only_external_card"
                  ? lang === "tr"
                    ? "Harici Banka POS Modu: ÖKC doğrudan mali fiş keser."
                    : "External POS: OKC prints fiscal receipt."
                  : isCafeRestaurant
                  ? lang === "tr"
                    ? "Kartlı Satışta ÖKC Kapalı: Yalnızca sistem adisyonu kapanır."
                    : "OKC skipped for card payments."
                  : lang === "tr"
                  ? "Kartlı Satışta ÖKC Kapalı: Yalnızca sistem satışı oluşur."
                  : "OKC skipped for card payments."}
              </span>
            </div>
          )}

        {activeStaffRole === "waiter" ? (
          <div className="space-y-1.5">
            <div className="p-1.5 bg-amber-50 rounded-lg border border-amber-200/60 text-amber-800 text-[10px] font-semibold flex items-center gap-1">
              <span>
                ⚠️{" "}
                {lang === "tr"
                  ? "Garson Modu: Sipariş masaya aktarılabilir."
                  : "Waiter Mode: Send order to table."}
              </span>
            </div>

            <div className={`grid ${isHotelActive ? "grid-cols-3" : "grid-cols-2"} gap-1.5`}>
              <button
                type="button"
                disabled={cart.length === 0 || completing}
                onClick={handleSaveToTable}
                className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
              >
                <Coffee className="h-3.5 w-3.5" />
                {lang === "tr" ? "Masaya Kaydet" : "Save to Table"}
              </button>

              {isCafeRestaurant && selectedTable !== null && (
                <button
                  type="button"
                  disabled={activeSaleId === null || completing}
                  onClick={() => setIsChangingTable(true)}
                  className="py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  {lang === "tr" ? "Masa Değiştir" : "Change Table"}
                </button>
              )}

              {isHotelActive && (
                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => setShowRoomTransferModal(true)}
                  className="py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  <Building2 className="h-3.5 w-3.5 text-slate-950" />
                  {lang === "tr" ? "Odaya Aktar" : "To Room"}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Action Row (Kaydet keeps text as primary active action; Fiş Yaz, Masa, Parçalı, Odaya are icon-only on mobile) */}
            {isCafeRestaurant && selectedTable !== null ? (
              <div
                className={`grid ${
                  isHotelActive ? "grid-cols-5" : "grid-cols-4"
                } gap-1`}
              >
                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={handleSaveToTable}
                  className="py-1.5 px-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/70 rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-[10.5px] transition-all flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 whitespace-nowrap"
                  title={lang === "tr" ? "Siparişi masaya kaydet (Açık tut)" : "Save to table"}
                >
                  <Coffee className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-emerald-600 shrink-0" />
                  <span>{lang === "tr" ? "Kaydet" : "Save"}</span>
                </button>

                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => handlePrintReceipt()}
                  className="py-1.5 px-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200/80 rounded-lg sm:rounded-xl font-bold text-[10.5px] transition-all flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 whitespace-nowrap"
                  title={
                    lang === "tr"
                      ? "Termal adisyon (ön hesap) fişi yazdır"
                      : "Print thermal adisyon bill slip"
                  }
                  aria-label={lang === "tr" ? "Fiş Yaz" : "Print"}
                >
                  <Printer className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-slate-600 shrink-0" />
                  <span className="hidden sm:inline">{lang === "tr" ? "Fiş Yaz" : "Print"}</span>
                </button>

                <button
                  type="button"
                  disabled={activeSaleId === null || completing}
                  onClick={() => setIsChangingTable(true)}
                  className="py-1.5 px-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 rounded-lg sm:rounded-xl font-bold text-[10.5px] transition-all flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 whitespace-nowrap"
                  title={
                    lang === "tr"
                      ? "Masa değiştir / siparişi başka masaya aktar"
                      : "Transfer table"
                  }
                  aria-label={lang === "tr" ? "Masa Değiştir" : "Transfer Table"}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-indigo-600 shrink-0" />
                  <span className="hidden sm:inline">{lang === "tr" ? "Masa" : "Table"}</span>
                </button>

                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => executeWithIkramCheck(openSplitPaymentModal)}
                  className="py-1.5 px-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-lg sm:rounded-xl font-bold text-[10.5px] transition-all flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 whitespace-nowrap"
                  title={lang === "tr" ? "Alman usulü veya parçalı ödeme yap" : "Split payment"}
                  aria-label={lang === "tr" ? "Parçalı Ödeme" : "Split Payment"}
                >
                  <Split className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-amber-600 shrink-0" />
                  <span className="hidden sm:inline">{lang === "tr" ? "Parçalı" : "Split"}</span>
                </button>

                {isHotelActive && (
                  <button
                    type="button"
                    disabled={cart.length === 0 || completing}
                    onClick={() =>
                      executeWithIkramCheck(() => setShowRoomTransferModal(true))
                    }
                    className="py-1.5 px-1 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-950 border border-amber-500/80 rounded-lg sm:rounded-xl font-black text-[10.5px] transition-all flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 shadow-2xs whitespace-nowrap"
                    title={
                      lang === "tr"
                        ? "Masa adisyonunu otele / odaya aktar"
                        : "Transfer table bill to hotel room"
                    }
                    aria-label={lang === "tr" ? "Odaya Aktar" : "Transfer to Room"}
                  >
                    <Building2 className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-slate-950 shrink-0" />
                    <span className="hidden sm:inline">{lang === "tr" ? "Odaya" : "Room"}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className={`grid ${isHotelActive ? "grid-cols-2" : "grid-cols-1"} gap-1.5`}>
                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => executeWithIkramCheck(openSplitPaymentModal)}
                  className="py-1.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95"
                >
                  <Split className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>
                    {isCafeRestaurant
                      ? lang === "tr"
                        ? "Alman Usulü / Parçalı Ödeme"
                        : "Split / Partial Payment"
                      : lang === "tr"
                      ? "Parçalı Ödeme"
                      : "Partial Payment"}
                  </span>
                </button>
                {isHotelActive && (
                  <button
                    type="button"
                    disabled={cart.length === 0 || completing}
                    onClick={() =>
                      executeWithIkramCheck(() => setShowRoomTransferModal(true))
                    }
                    className="py-1.5 px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95 shadow-2xs"
                  >
                    <Building2 className="h-3.5 w-3.5 text-slate-950 shrink-0" />
                    <span>{lang === "tr" ? "Odaya Aktar" : "Transfer to Room"}</span>
                  </button>
                )}
              </div>
            )}

            {isCafeRestaurant &&
              showHorecaFiscalToggle &&
              onToggleSendFiscalOnClose &&
              paymentMethod !== "room" && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-xl border border-slate-200 bg-white">
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-black text-slate-800 block leading-tight truncate">
                      {lang === "tr"
                        ? "Kasa Kapatmada ÖKC Mali Fiş"
                        : "Issue Fiscal OKC Receipt on Close"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSendFiscalOnClose(!sendFiscalOnClose)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all shrink-0 cursor-pointer border ${
                      sendFiscalOnClose
                        ? "bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-800"
                        : "bg-slate-200 hover:bg-slate-300 text-slate-900 border-slate-300"
                    }`}
                  >
                    {sendFiscalOnClose
                      ? lang === "tr"
                        ? "ÖKC: AÇIK"
                        : "OKC: ON"
                      : lang === "tr"
                      ? "ÖKC: KAPALI"
                      : "OKC: OFF"}
                  </button>
                </div>
              )}

            {/* Primary Big Checkout Button */}
            <button
              type="button"
              disabled={cart.length === 0 || completing}
              onClick={handleFinalizeSale}
              className="w-full py-1.5 sm:py-2 bg-slate-900 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-slate-900/10 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-98"
            >
              {completing ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isCafeRestaurant && selectedTable !== null
                      ? showHorecaFiscalToggle && sendFiscalOnClose
                        ? lang === "tr"
                          ? "Hesabı Kapat & ÖKC Fişi Kes"
                          : "Close Table & Fiscalize"
                        : lang === "tr"
                        ? "Hesabı Kapat / Öde"
                        : "Close Table & Pay"
                      : lang === "tr"
                      ? "Satışı Tamamla"
                      : "Complete Sale"}
                    {isForeignPayment && total > 0
                      ? ` (${displayNetAmount.toFixed(2)} ${payCurrSym})`
                      : ""}
                  </span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
