import React from 'react';
import { motion } from 'motion/react';
import { 
  Split, 
  X, 
  Coffee, 
  Divide, 
  Plus, 
  Minus, 
  Banknote, 
  CreditCard, 
  CheckCircle2, 
  Trash2,
  Calculator,
  RotateCcw,
  Wallet
} from 'lucide-react';
import { getCurrencySymbol } from '../../utils/thermalPrinter';

export interface SplitPaymentRow {
  method: 'cash' | 'credit_card';
  amount: string;
  currency?: string;
  exchangeRate?: string;
  accountId?: number | null;
  accountName?: string;
}

export interface PosCashAccountOption {
  id: number;
  account_name: string;
  currency: string;
  account_type?: string;
}

interface PosSplitPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  selectedTable: string | null;
  splitTab: 'item_split' | 'amount_split';
  setSplitTab: (tab: 'item_split' | 'amount_split') => void;
  total: number;
  cart: any[];
  selectedSplitItems: Record<number, number>;
  setSelectedSplitItems: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  itemSplitMethod: 'cash' | 'credit_card';
  setItemSplitMethod: (method: 'cash' | 'credit_card') => void;
  completing: boolean;
  handlePartialItemPayment: () => void;
  splitPayments: SplitPaymentRow[];
  setSplitPayments: React.Dispatch<React.SetStateAction<SplitPaymentRow[]>>;
  handleEqualSplit: (num: number) => void;
  handleFinalizeSplitSale: () => void;
  handlePartialAmountPayment: (paidAmount: number) => void;
  touchNumpadEnabled?: boolean;
  onOpenNumpad?: (config: {
    title: string;
    subtitle?: string;
    initialValue: string;
    allowDecimal?: boolean;
    unitSuffix?: string;
    quickFillAmount?: number;
    quickFillLabel?: string;
    onConfirm: (val: string) => void;
  }) => void;
  // Multi-currency Cash Box props
  baseCurrency?: string;
  availableCashCurrencies?: string[];
  cashAccounts?: PosCashAccountOption[];
  getDefaultRate?: (currency: string) => number;
  // Item-split foreign cash state
  itemSplitCurrency?: string;
  setItemSplitCurrency?: (curr: string) => void;
  itemSplitRateInput?: string;
  setItemSplitRateInput?: (val: string) => void;
  itemSplitAccountId?: number | null;
  setItemSplitAccountId?: (id: number | null) => void;
}

export const PosSplitPaymentModal: React.FC<PosSplitPaymentModalProps> = ({
  isOpen,
  onClose,
  lang,
  selectedTable,
  splitTab,
  setSplitTab,
  total,
  cart,
  selectedSplitItems,
  setSelectedSplitItems,
  itemSplitMethod,
  setItemSplitMethod,
  completing,
  handlePartialItemPayment,
  splitPayments,
  setSplitPayments,
  handleEqualSplit,
  handleFinalizeSplitSale,
  handlePartialAmountPayment,
  touchNumpadEnabled = true,
  onOpenNumpad,
  baseCurrency = 'TRY',
  availableCashCurrencies = ['TRY'],
  cashAccounts = [],
  getDefaultRate = () => 1,
  itemSplitCurrency = 'TRY',
  setItemSplitCurrency,
  itemSplitRateInput = '',
  setItemSplitRateInput,
  itemSplitAccountId = null,
  setItemSplitAccountId,
}) => {
  if (!isOpen) return null;

  const baseSym = getCurrencySymbol(baseCurrency);
  const hasForeignCashBoxes = availableCashCurrencies.length > 1;

  const getRowCurrency = (row: SplitPaymentRow) =>
    row.method === 'credit_card' ? baseCurrency : (row.currency || baseCurrency).toUpperCase();

  const getRowRate = (row: SplitPaymentRow) => {
    const curr = getRowCurrency(row);
    if (curr === baseCurrency) return 1;
    const custom = parseFloat(String(row.exchangeRate || '').replace(',', '.'));
    if (Number.isFinite(custom) && custom > 0) return custom;
    return getDefaultRate(curr) || 1;
  };

  const getRowBaseAmount = (row: SplitPaymentRow) => {
    const amt = parseFloat(row.amount) || 0;
    const rate = getRowRate(row);
    return Math.round(amt * rate * 100) / 100;
  };

  const getCashAccountsForCurrency = (curr: string) =>
    cashAccounts.filter((a) => String(a.currency || 'TRY').toUpperCase() === curr.toUpperCase());

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-white rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-100 p-5 sm:p-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-100">
              <Split className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                {lang === 'tr' ? 'Alman Usulü / Parçalı Ödeme' : 'Split / Partial Payment'}
                {selectedTable && (
                  <span className="text-[11px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
                    {selectedTable}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 font-semibold">
                {lang === 'tr' ? 'Adisyondan erken kalkanın hesabını ödeyin veya tutarı bölüşün' : 'Pay early items or split the total bill'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-3 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setSplitTab('item_split')}
            className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              splitTab === 'item_split'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Coffee className="h-3.5 w-3.5 text-amber-500" />
            {lang === 'tr' ? '📦 Ürün Bazlı (Kişi Namına)' : '📦 Itemized Split'}
          </button>
          <button
            type="button"
            onClick={() => setSplitTab('amount_split')}
            className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              splitTab === 'amount_split'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Divide className="h-3.5 w-3.5 text-indigo-500" />
            {lang === 'tr' ? '⚖️ Tutar / Eşit Bölüşme' : '⚖️ Amount / Equal Split'}
          </button>
        </div>

        {/* Total Order Info */}
        <div className="bg-slate-50 rounded-2xl p-3 mb-3 flex items-center justify-between border border-slate-100">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {lang === 'tr' ? 'Masa Adisyon Toplamı' : 'Total Table Order'}
          </span>
          <span className="text-xl sm:text-2xl font-black text-slate-900">
            {total.toFixed(2)} {baseSym}
          </span>
        </div>

        {/* TAB 1: ITEM-BASED PARÇALI ÖDEME */}
        {splitTab === 'item_split' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                {lang === 'tr' ? 'Ödenecek Ürünleri Seçin' : 'Select Items To Pay Now'}
              </span>
              <button
                type="button"
                onClick={() => {
                  const allSelected: Record<number, number> = {};
                  cart.forEach((item, idx) => { allSelected[idx] = item.quantity; });
                  setSelectedSplitItems(allSelected);
                }}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                {lang === 'tr' ? 'Tümünü Seç' : 'Select All'}
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3 scrollbar-thin">
              {cart.map((item, idx) => {
                const itemPrice = parseFloat(item.price) || 0;
                const selectedQty = selectedSplitItems[idx] || 0;

                return (
                  <div 
                    key={idx}
                    className={`p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                      selectedQty > 0 
                        ? 'border-indigo-500 bg-indigo-50/40' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-extrabold text-xs text-slate-800 truncate">
                        {item.name}
                        {item.variant_name && (
                          <span className="ml-1 text-[10px] text-indigo-600 font-bold">
                            ({item.variant_name})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-bold">
                        {item.quantity} adet x {itemPrice.toFixed(2)} {baseSym} = {(item.quantity * itemPrice).toFixed(2)} {baseSym}
                      </div>
                    </div>

                    {/* Selector Controls */}
                    <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSplitItems(prev => {
                            const current = prev[idx] || 0;
                            if (current <= 1) {
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            }
                            return { ...prev, [idx]: current - 1 };
                          });
                        }}
                        disabled={selectedQty <= 0}
                        className="h-7 w-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-black flex items-center justify-center text-xs transition-all cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>

                      <span className="w-6 text-center text-xs font-black text-slate-900">
                        {selectedQty}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSplitItems(prev => ({
                            ...prev,
                            [idx]: Math.min((prev[idx] || 0) + 1, item.quantity)
                          }));
                        }}
                        disabled={selectedQty >= item.quantity}
                        className="h-7 w-7 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-black flex items-center justify-center text-xs transition-all cursor-pointer shadow-xs"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Calculated Paid Amount & Payment Method Selector */}
            {(() => {
              const paidTotal = Object.entries(selectedSplitItems).reduce((sum, [idxStr, qty]) => {
                const item = cart[parseInt(idxStr)];
                if (!item) return sum;
                return sum + (parseFloat(item.price) || 0) * qty;
              }, 0);

              const remainingTotal = Math.max(0, total - paidTotal);
              const activeItemCurr = itemSplitMethod === 'cash' ? (itemSplitCurrency || baseCurrency) : baseCurrency;
              const isItemForeign = activeItemCurr !== baseCurrency;
              const defItemRate = isItemForeign ? (getDefaultRate(activeItemCurr) || 1) : 1;
              const parsedCustomItemRate = parseFloat(String(itemSplitRateInput || '').replace(',', '.'));
              const effItemRate = isItemForeign && Number.isFinite(parsedCustomItemRate) && parsedCustomItemRate > 0 ? parsedCustomItemRate : defItemRate;
              const netItemForeign = isItemForeign && effItemRate > 0 ? Math.round((paidTotal / effItemRate) * 100) / 100 : paidTotal;
              const itemCurrSym = getCurrencySymbol(activeItemCurr);
              const matchingItemAccs = getCashAccountsForCurrency(activeItemCurr);

              return (
                <div className="border-t border-slate-100 pt-3 space-y-2.5">
                  <div className="bg-slate-900 text-white rounded-2xl p-3 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-400 block uppercase">
                        {lang === 'tr' ? 'Seçilen Ürünlerin Tutarı' : 'Selected Items Total'}
                      </span>
                      <span className="text-lg font-black text-amber-400">
                        {paidTotal.toFixed(2)} {baseSym}
                        {isItemForeign && paidTotal > 0 && (
                          <span className="ml-2 text-sm text-emerald-300">
                            ({netItemForeign.toFixed(2)} {itemCurrSym})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-extrabold text-slate-400 block uppercase">
                        {lang === 'tr' ? 'Kalan Adisyon Balansı' : 'Remaining Balance'}
                      </span>
                      <span className="text-sm font-bold text-slate-200">
                        {remainingTotal.toFixed(2)} {baseSym}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method Option */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      {lang === 'tr' ? 'Kısmi Ödeme Yöntemi' : 'Partial Payment Method'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setItemSplitMethod('cash')}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          itemSplitMethod === 'cash'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Banknote className="h-4 w-4" />
                        {lang === 'tr' ? 'Nakit' : 'Cash'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setItemSplitMethod('credit_card');
                          setItemSplitCurrency?.(baseCurrency);
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          itemSplitMethod === 'credit_card'
                            ? 'border-blue-500 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <CreditCard className="h-4 w-4" />
                        {lang === 'tr' ? 'Kredi Kartı' : 'Credit Card'}
                      </button>
                    </div>

                    {/* Foreign Cash Box Strip for Item Split */}
                    {itemSplitMethod === 'cash' && hasForeignCashBoxes && setItemSplitCurrency && (
                      <div className="bg-slate-50 border border-emerald-200 rounded-xl p-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            <Wallet className="w-3 h-3 text-emerald-600" />
                            {availableCashCurrencies.map((curr) => (
                              <button
                                key={curr}
                                type="button"
                                onClick={() => {
                                  setItemSplitCurrency(curr);
                                  setItemSplitRateInput?.('');
                                  const accs = getCashAccountsForCurrency(curr);
                                  setItemSplitAccountId?.(accs[0]?.id ?? null);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer ${
                                  activeItemCurr === curr
                                    ? 'bg-emerald-700 text-white border-emerald-800'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                                }`}
                              >
                                {getCurrencySymbol(curr)} {curr}
                              </button>
                            ))}
                          </div>
                          {matchingItemAccs.length > 1 && setItemSplitAccountId ? (
                            <select
                              value={itemSplitAccountId ?? ''}
                              onChange={(e) => setItemSplitAccountId(e.target.value ? Number(e.target.value) : null)}
                              className="max-w-[130px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-bold text-slate-800"
                            >
                              {matchingItemAccs.map((a) => (
                                <option key={a.id} value={a.id}>{a.account_name}</option>
                              ))}
                            </select>
                          ) : matchingItemAccs.length === 1 ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {matchingItemAccs[0].account_name}
                            </span>
                          ) : null}
                        </div>

                        {isItemForeign && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-500">1 {activeItemCurr} =</span>
                              <input
                                type="number"
                                step="0.0001"
                                min="0.0001"
                                value={itemSplitRateInput !== '' ? itemSplitRateInput : String(effItemRate)}
                                onChange={(e) => setItemSplitRateInput?.(e.target.value)}
                                className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-xs font-black text-right text-slate-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <span className="text-[10px] font-bold text-slate-500">{baseSym}</span>
                              {itemSplitRateInput !== '' && (
                                <button
                                  type="button"
                                  onClick={() => setItemSplitRateInput?.('')}
                                  className="p-0.5 rounded bg-amber-100 text-amber-900 cursor-pointer"
                                  title={lang === 'tr' ? 'Varsayılan kura dön' : 'Reset rate'}
                                >
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <span className="text-xs font-black text-emerald-800">
                              {netItemForeign.toFixed(2)} {itemCurrSym}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer text-center"
                    >
                      {lang === 'tr' ? 'İptal' : 'Cancel'}
                    </button>

                    {paidTotal > 0 && remainingTotal > 0 ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handlePartialItemPayment}
                        className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/10 active:scale-98 disabled:opacity-50"
                      >
                        {completing ? (
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Coffee className="h-4 w-4 text-emerald-200" />
                            {lang === 'tr'
                              ? `Kısmi Öde (${isItemForeign ? `${netItemForeign.toFixed(2)} ${itemCurrSym}` : `${paidTotal.toFixed(2)} ${baseSym}`})`
                              : `Pay Partial (${isItemForeign ? `${netItemForeign.toFixed(2)} ${itemCurrSym}` : `${paidTotal.toFixed(2)} ${baseSym}`})`}
                          </>
                        )}
                      </button>
                    ) : paidTotal > 0 && remainingTotal <= 0 ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handlePartialItemPayment}
                        className="py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md active:scale-98 disabled:opacity-50"
                      >
                        {completing ? (
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            {lang === 'tr'
                              ? `Tüm Hesabı Kapat (${isItemForeign ? `${netItemForeign.toFixed(2)} ${itemCurrSym}` : `${paidTotal.toFixed(2)} ${baseSym}`})`
                              : `Close All (${isItemForeign ? `${netItemForeign.toFixed(2)} ${itemCurrSym}` : `${paidTotal.toFixed(2)} ${baseSym}`})`}
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={true}
                        className="py-3 bg-slate-100 text-slate-400 font-bold rounded-xl text-xs text-center cursor-not-allowed"
                      >
                        {lang === 'tr' ? 'Ürün Seçiniz' : 'Select Items'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 2: EQUAL / AMOUNT-BASED SPLIT */}
        {splitTab === 'amount_split' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Equal Split Quick Tools */}
            <div className="mb-3">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                {lang === 'tr' ? 'Hızlı Eşit Bölüşme' : 'Quick Equal Split'}
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleEqualSplit(num)}
                    className="py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                  >
                    <Divide className="h-3 w-3 text-slate-400" />
                    {num} {lang === 'tr' ? 'Kişi' : 'People'}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Rows */}
            <div className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1 scrollbar-thin">
              <div className="flex justify-between items-center">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                  {lang === 'tr' ? 'Ödeme Kalemleri' : 'Payment Breakdowns'}
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    setSplitPayments([
                      ...splitPayments,
                      { method: 'cash', amount: '0', currency: baseCurrency, exchangeRate: '1' }
                    ])
                  }
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === 'tr' ? 'Ödeme Satırı Ekle' : 'Add Payment Row'}
                </button>
              </div>

              {splitPayments.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs font-medium">
                  {lang === 'tr' ? 'Henüz ödeme satırı eklenmedi.' : 'No payment rows added yet.'}
                </div>
              ) : (
                splitPayments.map((p, idx) => {
                  const rowCurr = getRowCurrency(p);
                  const rowSym = getCurrencySymbol(rowCurr);
                  const rowRate = getRowRate(p);
                  const isRowForeign = p.method === 'cash' && rowCurr !== baseCurrency;
                  const rowBaseEq = getRowBaseAmount(p);
                  const rowAccs = getCashAccountsForCurrency(rowCurr);
                  const defRowRate = isRowForeign ? (getDefaultRate(rowCurr) || 1) : 1;

                  const openRowNumpad = () => {
                    if (!onOpenNumpad) return;
                    const othersBaseTotal = splitPayments.reduce((s, row, rIdx) => (
                      rIdx === idx ? s : s + getRowBaseAmount(row)
                    ), 0);
                    const remainingBase = Math.max(0, Math.round((total - othersBaseTotal) * 100) / 100);
                    const remainingInRowCurr = rowRate > 0
                      ? Math.max(0, Math.round((remainingBase / rowRate) * 100) / 100)
                      : remainingBase;

                    onOpenNumpad({
                      title: p.method === 'cash'
                        ? (lang === 'tr' ? `Nakit Ödeme Tutarı (${rowCurr})` : `Cash Payment (${rowCurr})`)
                        : (lang === 'tr' ? 'Kredi Kartı Tutarı' : 'Credit Card Amount'),
                      subtitle: lang === 'tr'
                        ? `Toplam Hesap: ${total.toFixed(2)} ${baseSym}${isRowForeign ? ` • Kur: 1 ${rowCurr} = ${rowRate} ${baseSym}` : ''}`
                        : `Total Bill: ${total.toFixed(2)} ${baseSym}`,
                      initialValue: p.amount || '0',
                      allowDecimal: true,
                      unitSuffix: rowSym,
                      quickFillAmount: remainingInRowCurr > 0 ? remainingInRowCurr : undefined,
                      quickFillLabel: remainingInRowCurr > 0
                        ? (lang === 'tr'
                            ? `Kalan Tutarı Tamamla (${remainingInRowCurr.toFixed(2)} ${rowSym})`
                            : `Fill Remaining (${remainingInRowCurr.toFixed(2)} ${rowSym})`)
                        : undefined,
                      onConfirm: (val) => {
                        const newPayments = [...splitPayments];
                        newPayments[idx] = { ...newPayments[idx], amount: val };
                        setSplitPayments(newPayments);
                      }
                    });
                  };

                  return (
                    <div
                      key={idx}
                      className={`p-2 rounded-2xl border space-y-1.5 ${
                        isRowForeign ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex gap-1.5 items-center">
                        {/* Payment Method */}
                        <select
                          value={p.method}
                          onChange={(e) => {
                            const nextMethod = e.target.value as 'cash' | 'credit_card';
                            const newPayments = [...splitPayments];
                            if (nextMethod === 'credit_card') {
                              newPayments[idx] = {
                                ...newPayments[idx],
                                method: 'credit_card',
                                currency: baseCurrency,
                                exchangeRate: '1',
                                accountId: null,
                                accountName: undefined,
                              };
                            } else {
                              const curr = (newPayments[idx].currency || baseCurrency).toUpperCase();
                              const accs = getCashAccountsForCurrency(curr);
                              newPayments[idx] = {
                                ...newPayments[idx],
                                method: 'cash',
                                currency: curr,
                                accountId: accs[0]?.id ?? null,
                                accountName: accs[0]?.account_name,
                              };
                            }
                            setSplitPayments(newPayments);
                          }}
                          className="flex-1 min-w-[115px] bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="cash">{lang === 'tr' ? '💵 Nakit' : '💵 Cash'}</option>
                          <option value="credit_card">{lang === 'tr' ? '💳 Kredi Kartı' : '💳 Credit Card'}</option>
                        </select>

                        {/* Bounded Currency Selector (only for Cash when foreign cash boxes exist) */}
                        {p.method === 'cash' && hasForeignCashBoxes && (
                          <select
                            value={rowCurr}
                            onChange={(e) => {
                              const nextCurr = e.target.value.toUpperCase();
                              const nextDefRate = nextCurr === baseCurrency ? 1 : (getDefaultRate(nextCurr) || 1);
                              const accs = getCashAccountsForCurrency(nextCurr);
                              const newPayments = [...splitPayments];
                              // Auto-convert current row's remaining or existing amount to the chosen currency cleanly
                              const currentBaseVal = getRowBaseAmount(newPayments[idx]);
                              const convertedAmt = nextCurr === baseCurrency
                                ? currentBaseVal.toFixed(2)
                                : (nextDefRate > 0 ? (currentBaseVal / nextDefRate).toFixed(2) : newPayments[idx].amount);
                              newPayments[idx] = {
                                ...newPayments[idx],
                                currency: nextCurr,
                                exchangeRate: nextCurr === baseCurrency ? '1' : String(nextDefRate),
                                amount: currentBaseVal > 0 ? convertedAmt : newPayments[idx].amount,
                                accountId: accs[0]?.id ?? null,
                                accountName: accs[0]?.account_name,
                              };
                              setSplitPayments(newPayments);
                            }}
                            className="w-20 bg-emerald-50 border border-emerald-300 rounded-xl px-1.5 py-2 text-xs font-black text-emerald-900 focus:outline-none focus:border-emerald-600 shrink-0"
                          >
                            {availableCashCurrencies.map((c) => (
                              <option key={c} value={c}>
                                {getCurrencySymbol(c)} {c}
                              </option>
                            ))}
                          </select>
                        )}

                        {/* Amount input + Built-in Touch Numpad trigger */}
                        <div className="relative w-36 sm:w-40 flex items-center bg-white border border-slate-200 rounded-xl focus-within:border-indigo-500 overflow-hidden shrink-0">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            inputMode={touchNumpadEnabled ? "none" : "decimal"}
                            readOnly={Boolean(touchNumpadEnabled && onOpenNumpad)}
                            value={p.amount}
                            onClick={() => {
                              if (touchNumpadEnabled && onOpenNumpad) {
                                openRowNumpad();
                              }
                            }}
                            onChange={(e) => {
                              const newPayments = [...splitPayments];
                              newPayments[idx] = { ...newPayments[idx], amount: e.target.value };
                              setSplitPayments(newPayments);
                            }}
                            className={`w-full text-right bg-transparent pl-2 pr-1 py-2 text-xs font-extrabold text-slate-900 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                              touchNumpadEnabled && onOpenNumpad ? 'cursor-pointer hover:bg-indigo-50/50' : ''
                            }`}
                            placeholder="0.00"
                          />
                          <span className="pr-1.5 text-xs font-black text-slate-500">{rowSym}</span>
                          {onOpenNumpad && (
                            <button
                              type="button"
                              onClick={openRowNumpad}
                              className="px-2 py-2 bg-slate-100 hover:bg-indigo-50 text-indigo-700 border-l border-slate-200 cursor-pointer shrink-0"
                              title={lang === 'tr' ? "Dokunmatik Numpad Aç" : "Open Numpad"}
                            >
                              <Calculator className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Delete Button */}
                        {splitPayments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newPayments = splitPayments.filter((_, i) => i !== idx);
                              setSplitPayments(newPayments);
                            }}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer border border-transparent hover:border-rose-100 shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Foreign Currency Rate & Vault Sub-Row */}
                      {isRowForeign && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-200/70 px-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-500">1 {rowCurr} =</span>
                            <input
                              type="number"
                              step="0.0001"
                              min="0.0001"
                              value={p.exchangeRate ?? String(defRowRate)}
                              onChange={(e) => {
                                const newPayments = [...splitPayments];
                                newPayments[idx] = { ...newPayments[idx], exchangeRate: e.target.value };
                                setSplitPayments(newPayments);
                              }}
                              className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-[11px] font-black text-right text-slate-900 focus:border-emerald-600 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[10px] font-bold text-slate-500">{baseSym}</span>
                            {rowAccs.length > 1 ? (
                              <select
                                value={p.accountId ?? rowAccs[0]?.id ?? ''}
                                onChange={(e) => {
                                  const nextId = e.target.value ? Number(e.target.value) : null;
                                  const accObj = rowAccs.find((a) => a.id === nextId);
                                  const newPayments = [...splitPayments];
                                  newPayments[idx] = {
                                    ...newPayments[idx],
                                    accountId: nextId,
                                    accountName: accObj?.account_name,
                                  };
                                  setSplitPayments(newPayments);
                                }}
                                className="max-w-[115px] bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-800"
                              >
                                {rowAccs.map((a) => (
                                  <option key={a.id} value={a.id}>{a.account_name}</option>
                                ))}
                              </select>
                            ) : rowAccs.length === 1 ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-white text-emerald-800 border border-emerald-200 rounded-md">
                                {rowAccs[0].account_name}
                              </span>
                            ) : null}
                          </div>

                          <span className="text-[11px] font-black text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                            = {rowBaseEq.toFixed(2)} {baseSym}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Status & Validation calculation */}
            {(() => {
              const paidBaseAmount = splitPayments.reduce((sum, p) => sum + getRowBaseAmount(p), 0);
              const maxForeignRate = splitPayments.reduce((mx, p) => {
                const curr = getRowCurrency(p);
                return curr !== baseCurrency ? Math.max(mx, getRowRate(p)) : mx;
              }, 0);
              const matchTolerance = maxForeignRate > 0 ? Math.max(0.05, maxForeignRate * 0.006) : 0.01;
              const diff = total - paidBaseAmount;
              const isMatch = Math.abs(diff) <= matchTolerance && paidBaseAmount > 0;
              const isOverpaid = diff < -matchTolerance;
              const isPartialAmount = paidBaseAmount > 0 && diff > matchTolerance;

              return (
                <div className="border-t border-slate-100 pt-3 mb-1">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-2">
                    <span>{lang === 'tr' ? `Girilen Toplam (${baseCurrency} Karşılığı)` : `Total Entered (${baseCurrency})`}:</span>
                    <span className="font-black text-slate-900">{paidBaseAmount.toFixed(2)} {baseSym}</span>
                  </div>

                  {isMatch ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 mb-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{lang === 'tr' ? 'Tutar Tamamlandı! Tüm masanın ödemesini onaylayabilirsiniz.' : 'Total matches! You can confirm full payment.'}</span>
                    </div>
                  ) : isOverpaid ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl border border-rose-100 mb-3">
                      <X className="h-4 w-4 shrink-0 animate-bounce" />
                      <span>{lang === 'tr' ? `Fazla Ödeme: ${Math.abs(diff).toFixed(2)} ${baseSym}` : `Overpaid: ${Math.abs(diff).toFixed(2)} ${baseSym}`}</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs font-bold text-amber-800 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200 mb-3">
                      <span className="flex items-center gap-1.5">
                        <div className="h-1.5 w-1.5 bg-amber-500 rounded-full animate-ping shrink-0" />
                        <span>{lang === 'tr' ? `Kalan Tutar:` : `Remaining:`}</span>
                      </span>
                      <span>{diff.toFixed(2)} {baseSym}</span>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer text-center"
                    >
                      {lang === 'tr' ? 'İptal Et' : 'Cancel'}
                    </button>

                    {isMatch ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handleFinalizeSplitSale}
                        className="w-full py-2.5 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md"
                      >
                        {completing ? (
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            {lang === 'tr' ? 'Tüm Hesabı Kapat' : 'Close All'}
                          </>
                        )}
                      </button>
                    ) : isPartialAmount ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={() => handlePartialAmountPayment(paidBaseAmount)}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/10"
                      >
                        {completing ? (
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Coffee className="h-3.5 w-3.5 text-emerald-200" />
                            {lang === 'tr' ? `Kısmi Al & Açık Tut (${paidBaseAmount.toFixed(2)} ${baseSym})` : `Pay Partial (${paidBaseAmount.toFixed(2)} ${baseSym})`}
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={true}
                        className="w-full py-2.5 bg-slate-100 text-slate-400 font-bold rounded-xl text-xs text-center cursor-not-allowed"
                      >
                        {lang === 'tr' ? 'Tutar Giriniz' : 'Enter Amount'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
