import React, { useCallback, useEffect, useRef, useState } from "react";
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
  ChevronDown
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
  activeStaffRole: 'manager' | 'cashier' | 'waiter';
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
  cardOkcMode?: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card';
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
  baseCurrency = 'TRY',
  availableCashCurrencies = ['TRY', 'USD', 'EUR', 'GBP'],
  paymentCurrency = 'TRY',
  onChangePaymentCurrency,
  activePaymentRate = 1,
  defaultPaymentRate = 1,
  quoteLeftCode,
  quoteRightCode,
  customRateInput = '',
  onChangeCustomRateInput,
  onResetCustomRate,
  netPaymentAmount,
  matchingCashAccounts = [],
  selectedCashAccountId = null,
  onSelectCashAccountId
}) => {
  const baseCurrSym = getCurrencySymbol(baseCurrency);
  const payCurrSym = getCurrencySymbol(paymentCurrency);
  const isForeignPayment = (paymentMethod === 'cash' || paymentMethod === 'credit_card') && paymentCurrency !== baseCurrency;
  const displayNetAmount = netPaymentAmount !== undefined ? netPaymentAmount : total;
  const hasCustomRateOverride = Boolean(customRateInput && customRateInput.trim() !== '' && Math.abs((parseFloat(customRateInput.replace(',', '.')) || 0) - defaultPaymentRate) > 0.0001);
  const rateLeftLabel = quoteLeftCode || paymentCurrency;
  const rateRightSym = getCurrencySymbol(quoteRightCode || baseCurrency);

  const cartScrollRef = useRef<HTMLDivElement | null>(null);
  const [cartScrollState, setCartScrollState] = useState({ canUp: false, canDown: false });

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

  const scrollCartBy = (direction: -1 | 1) => {
    const el = cartScrollRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientHeight * 0.7));
    el.scrollBy({ top: direction * step, behavior: "smooth" });
  };

  return (
    <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full min-h-0 overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-1.5 bg-slate-50/80 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShoppingCart className="h-4 w-4 text-indigo-600 shrink-0" />
          <h3 className="font-bold text-xs sm:text-sm text-slate-800 truncate">
            {isCafeRestaurant && selectedTable !== null ? `${selectedTable} ${lang === 'tr' ? 'Adisyonu' : 'Bill'}` : (lang === 'tr' ? 'Satış Sepeti' : 'Sales Cart')}
          </h3>
        </div>
        <div className="flex items-center gap-1 flex-wrap justify-end shrink-0">
          {(cartScrollState.canUp || cartScrollState.canDown) && (
            <div className="flex items-center gap-1 mr-0.5">
              <button
                type="button"
                onClick={() => scrollCartBy(-1)}
                disabled={!cartScrollState.canUp}
                title={lang === 'tr' ? "Sepeti Yukarı Kaydır" : "Scroll Cart Up"}
                aria-label={lang === 'tr' ? "Sepeti Yukarı Kaydır" : "Scroll Cart Up"}
                className="h-7 w-7 rounded-md border border-slate-300 bg-white hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCartBy(1)}
                disabled={!cartScrollState.canDown}
                title={lang === 'tr' ? "Sepeti Aşağı Kaydır" : "Scroll Cart Down"}
                aria-label={lang === 'tr' ? "Sepeti Aşağı Kaydır" : "Scroll Cart Down"}
                className="h-7 w-7 rounded-md border border-slate-300 bg-white hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
          {onOpenParkedCarts && parkedCount > 0 && (
            <button
              type="button"
              onClick={onOpenParkedCarts}
              className="text-xs font-black bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 px-2 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
              title={lang === 'tr' ? "Askıdaki müşteri sepetlerini aç" : "Open parked carts"}
            >
              <PauseCircle className="w-3.5 h-3.5 text-amber-700" />
              <span>{lang === 'tr' ? `Askıda (${parkedCount})` : `Parked (${parkedCount})`}</span>
            </button>
          )}
          {cart.length > 0 && (
            <>
              {onParkCart && (
                <button
                  type="button"
                  onClick={onParkCart}
                  className="text-xs font-black bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 px-2 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                  title={lang === 'tr' ? "Müşteriyi beklet (Sepeti park et ve yeni satışa geç)" : "Park customer cart"}
                >
                  <PauseCircle className="w-3.5 h-3.5 text-sky-700" />
                  <span>{lang === 'tr' ? "Beklet" : "Park"}</span>
                </button>
              )}
              {isCafeRestaurant && (
                <button 
                  onClick={markCartAsIkram} 
                  className="text-xs font-bold text-amber-500 hover:text-amber-700 hover:bg-amber-50 px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer" 
                  title={lang === 'tr' ? "Tüm Sepeti İkram Yap" : "Mark Cart as Complimentary"}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">{lang === 'tr' ? "İkram" : "Gift"}</span>
                </button>
              )}
              <button 
                onClick={() => setCart([])} 
                className="text-xs font-bold text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-1.5 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer" 
                title={lang === 'tr' ? "Sepeti Temizle" : "Clear Cart"}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{lang === 'tr' ? "Temizle" : "Clear"}</span>
              </button>
            </>
          )}
          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-[11px] font-bold whitespace-nowrap">
            {cart.length} {lang === 'tr' ? 'Kalem' : 'Items'}
          </span>
        </div>
      </div>

      {quickKeysSlot && (
        <div className="p-1.5 border-b border-slate-100 bg-slate-50/40 shrink-0">
          {quickKeysSlot}
        </div>
      )}

      {/* Scrollable Cart Items — Touch Ergonomic 18px Scrollbar */}
      <div
        ref={cartScrollRef}
        onScroll={syncCartScrollState}
        className="flex-1 overflow-y-auto pos-touch-scrollbar p-2 space-y-1.5 min-h-0"
      >
        <AnimatePresence initial={false}>
          {cart.map((item, index) => (
            <motion.div 
              key={item.cart_item_id || `${item.id}_${item.selected_variant_name || 'base'}_${index}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-2 bg-slate-50 border border-slate-100 rounded-xl space-y-1 flex flex-col shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0 mr-1.5">
                  <p className="text-xs font-semibold text-slate-800 truncate">{translateText(item.name, lang as any)}</p>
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
                              subtitle: lang === 'tr' ? "Birim Fiyat Düzenle" : "Edit Unit Price",
                              initialValue: String(item.price || "0"),
                              allowDecimal: true,
                              unitSuffix: item.currency || '₺',
                              onConfirm: (val) => updatePrice(index, val)
                            });
                          }
                        }}
                        onChange={(e) => updatePrice(index, e.target.value)}
                        className={`w-18 text-xs font-bold text-slate-800 px-1.5 py-0.5 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                          touchNumpadEnabled && onOpenNumpad ? 'cursor-pointer hover:bg-indigo-50/60' : ''
                        }`}
                      />
                      {onOpenNumpad && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenNumpad({
                              title: translateText(item.name, lang as any),
                              subtitle: lang === 'tr' ? "Birim Fiyat Düzenle" : "Edit Unit Price",
                              initialValue: String(item.price || "0"),
                              allowDecimal: true,
                              unitSuffix: item.currency || '₺',
                              onConfirm: (val) => updatePrice(index, val)
                            })
                          }
                          className="px-1 py-0.5 text-indigo-600 hover:bg-indigo-50 border-l border-slate-200 cursor-pointer"
                          title={lang === 'tr' ? "Numpad ile Fiyat Gir" : "Edit price via Numpad"}
                        >
                          <Calculator className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{item.currency || 'TRY'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                    <button 
                      onClick={() => updateQuantity(index, -1)}
                      className="p-2 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer touch-manipulation"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenNumpad) {
                          onOpenNumpad({
                            title: translateText(item.name, lang as any),
                            subtitle: lang === 'tr' ? "Miktar / Adet Girin" : "Enter Quantity",
                            initialValue: String(item.quantity || 1),
                            allowDecimal: true,
                            unitSuffix: lang === 'tr' ? "Adet" : "Qty",
                            presetDeltas: [1, 2, 5, 10],
                            onConfirm: (val) => {
                              const parsed = parseFloat(val);
                              if (setQuantity) {
                                setQuantity(index, Number.isNaN(parsed) || parsed <= 0 ? 1 : parsed);
                              } else {
                                updateQuantity(index, (Number.isNaN(parsed) ? 1 : parsed) - Number(item.quantity || 1));
                              }
                            }
                          });
                        }
                      }}
                      className="min-w-[2.1rem] px-1 text-center text-xs font-black text-slate-900 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer touch-manipulation"
                      title={lang === 'tr' ? "Miktarı Numpad ile değiştirmek için dokunun" : "Tap to enter quantity"}
                    >
                      {item.quantity}
                    </button>
                    <button 
                      onClick={() => updateQuantity(index, 1)}
                      className="p-2 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer touch-manipulation"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {isCafeRestaurant && (
                    <button
                      onClick={() => markAsIkram(index)}
                      className="p-1.5 text-amber-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer touch-manipulation"
                      title={lang === 'tr' ? 'İkram Olarak İşaretle' : 'Mark as Complimentary'}
                    >
                      <Gift className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button 
                    onClick={() => removeFromCart(index)}
                    className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer touch-manipulation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Item level special request/note input (sector-isolated placeholder) */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-0.5 shadow-2xs">
                <MessageSquare className="w-3 h-3 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder={
                    isCafeRestaurant
                      ? (lang === 'tr' ? 'Özel istek / Mutfağa not (örn: Demli, Açık)' : 'Special note for kitchen (e.g. strong, light)')
                      : (lang === 'tr' ? 'Satır notu / Seri no / Açıklama (opsiyonel)' : 'Line note / Serial no / Remark (optional)')
                  }
                  value={item.note || ''}
                  onChange={(e) => updateNote(index, e.target.value)}
                  className="w-full bg-transparent border-none text-[11px] font-medium text-slate-600 outline-none placeholder-slate-400"
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {cart.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-300 py-10">
            <ShoppingCart className="h-10 w-10 mb-2 opacity-20" />
            <p className="text-xs font-semibold">{lang === 'tr' ? 'Sepet henüz boş' : 'Cart is empty'}</p>
            <p className="text-[11px] text-slate-400 mt-1">{lang === 'tr' ? 'Soldaki ürünlere tıklayarak ekleyin' : 'Click products on left to add'}</p>
          </div>
        )}
      </div>

      {/* Checkout Footer Pinned at Bottom */}
      <div className="p-2.5 bg-slate-50 border-t border-slate-200 space-y-1.5 shrink-0">
        {/* Total Amount & Payment Method Selection Row */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-slate-200/60">
          <div className="shrink-0">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">{lang === 'tr' ? 'TOPLAM TUTAR' : 'TOTAL AMOUNT'}</span>
            <span className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none font-mono tabular-nums">{total.toFixed(2)} {baseCurrSym}</span>
          </div>

          {activeStaffRole !== 'waiter' && (
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl shadow-inner shrink-0">
              <button 
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-95 min-h-[40px] touch-manipulation ${
                  paymentMethod === 'cash' 
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-2 border-emerald-300 shadow-md shadow-emerald-950/50' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                <Banknote className={`h-4 w-4 ${paymentMethod === 'cash' ? 'text-emerald-100' : 'text-emerald-400'}`} />
                <span>{lang === 'tr' ? 'Nakit' : 'Cash'}</span>
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod('credit_card')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-95 min-h-[40px] touch-manipulation ${
                  paymentMethod === 'credit_card' 
                    ? 'bg-blue-800 hover:bg-blue-700 text-white border-2 border-sky-300 shadow-md shadow-blue-950/50' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                <CreditCard className={`h-4 w-4 ${paymentMethod === 'credit_card' ? 'text-sky-100' : 'text-sky-400'}`} />
                <span>{lang === 'tr' ? 'Kart' : 'Card'}</span>
              </button>
              {isHotelActive && (
                <button 
                  type="button"
                  onClick={() => {
                    setPaymentMethod('room');
                    setShowRoomTransferModal(true);
                  }}
                  className={`flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 min-h-[40px] touch-manipulation ${
                    paymentMethod === 'room' 
                      ? 'bg-amber-700 hover:bg-amber-600 text-white border-2 border-amber-300 shadow-md' 
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                  title={lang === 'tr' ? "Masa adisyonunu otele / odaya aktar" : "Transfer to hotel room"}
                >
                  <Building2 className={`h-4 w-4 ${paymentMethod === 'room' ? 'text-amber-100' : 'text-amber-400'}`} />
                  <span>{lang === 'tr' ? 'Odaya Yaz' : 'Room'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Always-Visible Multi-Currency Collection Strip (Cash & Card) + Per-Transaction Rate */}
        {activeStaffRole !== 'waiter' && (paymentMethod === 'cash' || paymentMethod === 'credit_card') && availableCashCurrencies.length > 1 && onChangePaymentCurrency && (
          <div className={`bg-white rounded-xl border px-2.5 py-2 space-y-1.5 shadow-2xs ${paymentMethod === 'credit_card' ? 'border-sky-200/90' : 'border-emerald-200/90'}`}>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider mr-0.5 flex items-center gap-1">
                  {paymentMethod === 'credit_card' ? (
                    <CreditCard className="w-3 h-3 text-blue-600" />
                  ) : (
                    <Wallet className="w-3 h-3 text-emerald-600" />
                  )}
                  {lang === 'tr' ? 'Tahsilat:' : 'Collect:'}
                </span>
                {availableCashCurrencies.map((curr) => {
                  const isActive = paymentCurrency === curr;
                  const sym = getCurrencySymbol(curr);
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => onChangePaymentCurrency(curr)}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-black transition-all cursor-pointer border ${
                        isActive
                          ? paymentMethod === 'credit_card'
                            ? 'bg-blue-700 text-white border-blue-800 shadow-2xs'
                            : 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                      }`}
                    >
                      {sym} {curr}
                    </button>
                  );
                })}
              </div>

              {/* Vault selector for Cash (or general vault chip when no custom vault defined) */}
              {paymentMethod === 'cash' ? (
                matchingCashAccounts.length > 1 && onSelectCashAccountId ? (
                  <select
                    value={selectedCashAccountId ?? ''}
                    onChange={(e) => onSelectCashAccountId(e.target.value ? Number(e.target.value) : null)}
                    className="max-w-[140px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-bold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    {matchingCashAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.account_name}
                      </option>
                    ))}
                  </select>
                ) : matchingCashAccounts.length === 1 ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 truncate max-w-[145px]">
                    {matchingCashAccounts[0].account_name}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-[145px]">
                    {lang === 'tr' ? `Nakit Kasa (${paymentCurrency})` : `Cash (${paymentCurrency})`}
                  </span>
                )
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 truncate max-w-[145px]">
                  {lang === 'tr' ? `POS / Kart (${paymentCurrency})` : `Card (${paymentCurrency})`}
                </span>
              )}
            </div>

            {isForeignPayment && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                {/* Per-transaction editable exchange rate (bounded compact input, human-readable quote) */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold text-slate-600 whitespace-nowrap">
                    1 {rateLeftLabel} =
                  </span>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      value={customRateInput !== '' ? customRateInput : String(activePaymentRate)}
                      onChange={(e) => onChangeCustomRateInput?.(e.target.value)}
                      className={`w-22 px-2 py-0.5 rounded-lg border text-xs font-black text-right outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                        hasCustomRateOverride
                          ? 'bg-amber-50 border-amber-400 text-amber-950 focus:border-amber-600'
                          : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                      }`}
                      title={lang === 'tr' ? 'Sadece bu satış için serbest kur tanımlayabilirsiniz' : 'Editable rate for this transaction only'}
                    />
                    <span className="ml-1 text-[10px] font-black text-slate-600">{rateRightSym}</span>
                  </div>
                  {hasCustomRateOverride && onResetCustomRate && (
                    <button
                      type="button"
                      onClick={onResetCustomRate}
                      className="p-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors cursor-pointer"
                      title={lang === 'tr' ? `Varsayılan kura dön (${defaultPaymentRate})` : `Reset to default rate (${defaultPaymentRate})`}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Net Foreign Currency Collection Display */}
                <div className="flex items-center gap-1.5 bg-slate-900 text-white px-2.5 py-1 rounded-lg shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-300 uppercase">
                    {lang === 'tr' ? 'Tahsilat:' : 'Collect:'}
                  </span>
                  <span className="text-xs font-black text-emerald-300 tabular-nums">
                    {displayNetAmount.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {payCurrSym}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeStaffRole !== 'waiter' && paymentMethod === 'credit_card' && cardOkcMode && cardOkcMode !== 'integrated_eft_pos' && (
          <div className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center justify-between ${
            cardOkcMode === 'fiscal_only_external_card'
              ? 'bg-sky-50 border-sky-200 text-sky-900'
              : 'bg-slate-100 border-slate-200 text-slate-800'
          }`}>
            <span>
              {cardOkcMode === 'fiscal_only_external_card'
                ? (lang === 'tr' ? 'Harici Banka POS Modu: Kart çekimini dış POS’tan yapın; ÖKC kart beklemeden direkt mali fiş keser.' : 'External POS: ÖKC prints fiscal receipt without waiting for card.')
                : (isCafeRestaurant
                    ? (lang === 'tr' ? 'Kartlı Satışta ÖKC Kapalı: Yalnızca sistem fişi/adisyon kapanır.' : 'ÖKC skipped for card payments.')
                    : (lang === 'tr' ? 'Kartlı Satışta ÖKC Kapalı: Yalnızca sistem satış kaydı oluşturulur.' : 'ÖKC skipped for card payments.'))}
            </span>
          </div>
        )}

        {activeStaffRole === 'waiter' ? (
          /* Waiter specific view */
          <div className="space-y-1.5">
            <div className="p-1.5 bg-amber-50 rounded-lg border border-amber-200/60 text-amber-800 text-[10px] font-semibold flex items-center gap-1">
              <span>⚠️ {lang === 'tr' ? 'Garson Modu: Sipariş masaya aktarılabilir.' : 'Waiter Mode: Send order to table.'}</span>
            </div>

            <div className={`grid ${isHotelActive ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
              <button
                disabled={cart.length === 0 || completing}
                onClick={handleSaveToTable}
                className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
              >
                <Coffee className="h-3.5 w-3.5" />
                {lang === 'tr' ? 'Masaya Kaydet' : 'Save to Table'}
              </button>

              {isCafeRestaurant && selectedTable !== null && (
                <button
                  disabled={activeSaleId === null || completing}
                  onClick={() => setIsChangingTable(true)}
                  className="py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  {lang === 'tr' ? 'Masa Değiştir' : 'Change Table'}
                </button>
              )}

              {isHotelActive && (
                <button
                  disabled={cart.length === 0 || completing}
                  onClick={() => setShowRoomTransferModal(true)}
                  className="py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  <Building2 className="h-3.5 w-3.5 text-slate-950" />
                  {lang === 'tr' ? 'Odaya Aktar' : 'To Room'}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Manager & Cashier View */
          <>
            {/* Compact Toolbar Row for Table / Auxiliary Actions */}
            {isCafeRestaurant && selectedTable !== null ? (
              <div className={`grid ${isHotelActive ? 'grid-cols-5' : 'grid-cols-4'} gap-1.5`}>
                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={handleSaveToTable}
                  className="py-2 px-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/70 rounded-xl font-bold text-[11px] transition-all flex flex-col sm:flex-row items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95"
                  title={lang === 'tr' ? "Siparişi masaya kaydet (Açık tut)" : "Save to table"}
                >
                  <Coffee className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{lang === 'tr' ? 'Kaydet' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => handlePrintReceipt()}
                  className="py-2 px-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200/80 rounded-xl font-bold text-[11px] transition-all flex flex-col sm:flex-row items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95"
                  title={lang === 'tr' ? "Müşteri / garson için termal adisyon (ön hesap) fişi yazdır" : "Print thermal adisyon bill slip"}
                >
                  <Printer className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                  <span className="truncate">{lang === 'tr' ? 'Fiş Yaz' : 'Print'}</span>
                </button>

                <button
                  type="button"
                  disabled={activeSaleId === null || completing}
                  onClick={() => setIsChangingTable(true)}
                  className="py-2 px-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 rounded-xl font-bold text-[11px] transition-all flex flex-col sm:flex-row items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95"
                  title={lang === 'tr' ? "Masa değiştir / siparişi başka masaya aktar" : "Transfer table"}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">{lang === 'tr' ? 'Masa Değiş' : 'Transfer'}</span>
                </button>

                <button 
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => executeWithIkramCheck(openSplitPaymentModal)}
                  className="py-2 px-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-xl font-bold text-[11px] transition-all flex flex-col sm:flex-row items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95"
                  title={lang === 'tr' ? "Alman usulü veya parçalı ödeme yap" : "Split payment"}
                >
                  <Split className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span className="truncate">{lang === 'tr' ? 'Parçalı' : 'Split'}</span>
                </button>
                {isHotelActive && (
                  <button 
                    type="button"
                    disabled={cart.length === 0 || completing}
                    onClick={() => executeWithIkramCheck(() => setShowRoomTransferModal(true))}
                    className="py-2 px-1 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-950 border border-amber-500/80 rounded-xl font-black text-[11px] transition-all flex flex-col sm:flex-row items-center justify-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 shadow-xs"
                    title={lang === 'tr' ? "Masa adisyonunu otele / odaya aktar" : "Transfer table bill to hotel room"}
                  >
                    <Building2 className="h-3.5 w-3.5 text-slate-950 shrink-0" />
                    <span className="truncate">{lang === 'tr' ? 'Odaya Aktar' : 'To Room'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className={`grid ${isHotelActive ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                <button 
                  type="button"
                  disabled={cart.length === 0 || completing}
                  onClick={() => executeWithIkramCheck(openSplitPaymentModal)}
                  className="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95"
                >
                  <Split className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>
                    {isCafeRestaurant
                      ? (lang === 'tr' ? 'Alman Usulü / Parçalı Ödeme' : 'Split / Partial Payment')
                      : (lang === 'tr' ? 'Parçalı Ödeme' : 'Partial Payment')}
                  </span>
                </button>
                {isHotelActive && (
                  <button 
                    type="button"
                    disabled={cart.length === 0 || completing}
                    onClick={() => executeWithIkramCheck(() => setShowRoomTransferModal(true))}
                    className="py-2 px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95 shadow-xs"
                  >
                    <Building2 className="h-3.5 w-3.5 text-slate-950 shrink-0" />
                    <span>{lang === 'tr' ? 'Odaya Aktar' : 'Transfer to Room'}</span>
                  </button>
                )}
              </div>
            )}

            {isCafeRestaurant && showHorecaFiscalToggle && onToggleSendFiscalOnClose && paymentMethod !== 'room' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
                <div className="min-w-0">
                  <span className="text-[11px] font-black text-slate-800 block leading-tight">
                    {lang === 'tr' ? 'Kasa Kapatmada ÖKC Mali Fiş' : 'Issue Fiscal OKC Receipt on Close'}
                  </span>
                  <span className="text-[9.5px] font-medium text-slate-500 block truncate">
                    {sendFiscalOnClose
                      ? (lang === 'tr' ? 'Açık: Hesap kapatmada ÖKC mali fiş basar' : 'ON: Prints fiscal receipt on OKC')
                      : (lang === 'tr' ? 'Kapalı: Sadece normal termal / sistem kapanışı' : 'OFF: Normal thermal printer close only')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSendFiscalOnClose(!sendFiscalOnClose)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all shrink-0 cursor-pointer border ${
                    sendFiscalOnClose
                      ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-800'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-900 border-slate-300'
                  }`}
                >
                  {sendFiscalOnClose
                    ? (lang === 'tr' ? 'ÖKC Fişi: AÇIK' : 'OKC: ON')
                    : (lang === 'tr' ? 'ÖKC Fişi: KAPALI' : 'OKC: OFF')}
                </button>
              </div>
            )}

            {/* Primary Big Checkout Button */}
            <button 
              disabled={cart.length === 0 || completing}
              onClick={handleFinalizeSale}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-slate-900/10 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              {completing ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isCafeRestaurant && selectedTable !== null 
                      ? (showHorecaFiscalToggle && sendFiscalOnClose
                          ? (lang === 'tr' ? 'Hesabı Kapat & ÖKC Fişi Kes' : 'Close Table & Fiscalize')
                          : (lang === 'tr' ? 'Hesabı Kapat / Öde' : 'Close Table & Pay')) 
                      : (lang === 'tr' ? 'Satışı Tamamla' : 'Complete Sale')}
                    {isForeignPayment && total > 0 ? ` (${displayNetAmount.toFixed(2)} ${payCurrSym})` : ''}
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
