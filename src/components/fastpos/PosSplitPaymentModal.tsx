import React, { useEffect } from 'react';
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
import { computeCurrencyConversion, normalizeCurrencyCode } from '../../utils/currencyConversion';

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
  isCafeRestaurant?: boolean;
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
  // Multi-currency Cash Box & Cross-rate props
  baseCurrency?: string;
  currencyRates?: Record<string, any> | null;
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
  isCafeRestaurant = false,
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
  handleFinalizeSplitSale,
  handlePartialAmountPayment,
  touchNumpadEnabled = true,
  onOpenNumpad,
  baseCurrency = 'TRY',
  currencyRates = null,
  availableCashCurrencies = ['TRY', 'USD', 'EUR', 'GBP'],
  cashAccounts = [],
  itemSplitCurrency = 'TRY',
  setItemSplitCurrency,
  itemSplitRateInput = '',
  setItemSplitRateInput,
  itemSplitAccountId = null,
  setItemSplitAccountId,
}) => {
  // Enforce amount_split on shopLP stores (!isCafeRestaurant)
  useEffect(() => {
    if (!isCafeRestaurant && splitTab !== 'amount_split') {
      setSplitTab('amount_split');
    }
  }, [isCafeRestaurant, splitTab, setSplitTab]);

  if (!isOpen) return null;

  const normBaseCurr = normalizeCurrencyCode(baseCurrency);
  const baseSym = getCurrencySymbol(normBaseCurr);
  const hasMultipleCurrencies = availableCashCurrencies.length > 1;
  const effectiveSplitTab = isCafeRestaurant ? splitTab : 'amount_split';

  const getRowCurrency = (row: SplitPaymentRow) =>
    normalizeCurrencyCode(row.currency || normBaseCurr);

  const getRowConversion = (row: SplitPaymentRow) => {
    const curr = getRowCurrency(row);
    return computeCurrencyConversion({
      baseAmount: 1,
      baseCurrency: normBaseCurr,
      paymentCurrency: curr,
      rates: currencyRates,
      customDisplayRate: row.exchangeRate,
    });
  };

  const getRowBaseAmount = (row: SplitPaymentRow) => {
    const amt = parseFloat(row.amount) || 0;
    const conv = getRowConversion(row);
    return Math.round(amt * conv.accountingBasePerPay * 100) / 100;
  };

  const convertBaseToRowAmount = (baseAmt: number, rowCurr: string, customRateStr?: string) => {
    const conv = computeCurrencyConversion({
      baseAmount: Math.max(0, baseAmt),
      baseCurrency: normBaseCurr,
      paymentCurrency: normalizeCurrencyCode(rowCurr),
      rates: currencyRates,
      customDisplayRate: customRateStr,
    });
    return conv.convertedAmount;
  };

  const getCashAccountsForCurrency = (curr: string) =>
    cashAccounts.filter((a) => normalizeCurrencyCode(a.currency || 'TRY') === normalizeCurrencyCode(curr));

  // Determine the active currency across all rows (if all rows share the same currency)
  const sharedActiveCurrency = (() => {
    if (splitPayments.length === 0) return normBaseCurr;
    const firstCurr = getRowCurrency(splitPayments[0]);
    const allSame = splitPayments.every((r) => getRowCurrency(r) === firstCurr);
    return allSame ? firstCurr : '';
  })();

  const handleApplyCurrencyToAllRows = (targetCurrRaw: string) => {
    const targetCurr = normalizeCurrencyCode(targetCurrRaw);
    const targetConv = computeCurrencyConversion({
      baseAmount: total,
      baseCurrency: normBaseCurr,
      paymentCurrency: targetCurr,
      rates: currencyRates,
    });
    const rateStr = targetCurr === normBaseCurr ? '1' : String(targetConv.defaultDisplayRate);
    const targetCashAccs = getCashAccountsForCurrency(targetCurr);

    if (splitPayments.length === 0) {
      setSplitPayments([
        {
          method: 'cash',
          amount: targetConv.convertedAmount.toFixed(2),
          currency: targetCurr,
          exchangeRate: rateStr,
          accountId: targetCashAccs[0]?.id ?? null,
          accountName: targetCashAccs[0]?.account_name,
        },
      ]);
      return;
    }

    // Convert each row's current base equivalent to targetCurr (preserving exact total on last row if sum matches total)
    const rowBases = splitPayments.map((r) => getRowBaseAmount(r));
    const sumBases = rowBases.reduce((s, v) => s + v, 0);
    const matchesTotal = Math.abs(sumBases - total) <= 0.5 && sumBases > 0;
    const targetTotalInCurr = targetConv.convertedAmount;

    let runningConvertedSum = 0;
    const updatedRows: SplitPaymentRow[] = splitPayments.map((row, rIdx) => {
      const isLast = rIdx === splitPayments.length - 1;
      let nextAmtNum = convertBaseToRowAmount(rowBases[rIdx], targetCurr, rateStr);
      if (matchesTotal && isLast && splitPayments.length > 1) {
        nextAmtNum = Math.max(0, Math.round((targetTotalInCurr - runningConvertedSum) * 100) / 100);
      } else {
        runningConvertedSum += nextAmtNum;
      }

      return {
        ...row,
        currency: targetCurr,
        exchangeRate: rateStr,
        amount: nextAmtNum.toFixed(2),
        accountId: row.method === 'cash' ? (targetCashAccs[0]?.id ?? null) : null,
        accountName: row.method === 'cash' ? targetCashAccs[0]?.account_name : undefined,
      };
    });

    setSplitPayments(updatedRows);
  };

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
                {isCafeRestaurant
                  ? (lang === 'tr' ? 'Alman Usulü / Parçalı Ödeme' : 'Split / Partial Payment')
                  : (lang === 'tr' ? 'Parçalı Ödeme' : 'Partial Payment')}
                {isCafeRestaurant && selectedTable && (
                  <span className="text-[11px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
                    {selectedTable}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 font-semibold">
                {isCafeRestaurant
                  ? (lang === 'tr' ? 'Adisyondan erken kalkanın hesabını ödeyin veya tutarı bölüşün' : 'Pay early items or split the total bill')
                  : (lang === 'tr' ? 'Satış tutarını farklı ödeme yöntemleri veya para birimlerine bölüştürün' : 'Split the sale total across payment methods or currencies')}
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

        {/* Navigation Tabs: Hide 'Ürün Bazlı (Kişi Namına)' for shopLP (!isCafeRestaurant) */}
        {isCafeRestaurant ? (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-3 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setSplitTab('item_split')}
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                effectiveSplitTab === 'item_split'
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
                effectiveSplitTab === 'amount_split'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Divide className="h-3.5 w-3.5 text-indigo-500" />
              {lang === 'tr' ? '⚖️ Tutar Bölüştürme' : '⚖️ Amount Split'}
            </button>
          </div>
        ) : (
          <div className="p-1 bg-slate-100 rounded-2xl mb-3 text-xs font-extrabold">
            <div className="py-2 px-3 rounded-xl bg-white text-slate-900 shadow-xs border border-slate-200/60 flex items-center justify-center gap-1.5">
              <Divide className="h-3.5 w-3.5 text-indigo-500" />
              <span>{lang === 'tr' ? '⚖️ Tutar Bölüştürme' : '⚖️ Amount Split'}</span>
            </div>
          </div>
        )}

        {/* Total Order Info + Currency Selector Strip Under Total */}
        <div className="bg-slate-50 rounded-2xl p-3 mb-3 space-y-2.5 border border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isCafeRestaurant
                ? (lang === 'tr' ? 'Masa Adisyon Toplamı' : 'Total Table Order')
                : (lang === 'tr' ? 'Satış / Sepet Toplamı' : 'Sale / Cart Total')}
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {total.toFixed(2)} {baseSym}
            </span>
          </div>

          {/* Currency Selector Strip under Total (for Tutar Bölüştürme) */}
          {effectiveSplitTab === 'amount_split' && hasMultipleCurrencies && (
            <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider mr-1 flex items-center gap-1">
                  <Wallet className="w-3 h-3 text-emerald-600" />
                  {lang === 'tr' ? 'Para Birimi:' : 'Currency:'}
                </span>
                {availableCashCurrencies.map((currRaw) => {
                  const curr = normalizeCurrencyCode(currRaw);
                  const isActive = sharedActiveCurrency === curr;
                  const sym = getCurrencySymbol(curr);
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => handleApplyCurrencyToAllRows(curr)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                          : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
                      }`}
                      title={lang === 'tr' ? `Tüm ödeme satırlarını ${curr} para birimine çevir` : `Convert all payment rows to ${curr}`}
                    >
                      {sym} {curr}
                    </button>
                  );
                })}
              </div>

              {sharedActiveCurrency && sharedActiveCurrency !== normBaseCurr && (() => {
                const headerConv = computeCurrencyConversion({
                  baseAmount: total,
                  baseCurrency: normBaseCurr,
                  paymentCurrency: sharedActiveCurrency,
                  rates: currencyRates,
                  customDisplayRate: splitPayments[0]?.exchangeRate,
                });
                const activeSym = getCurrencySymbol(sharedActiveCurrency);
                const quoteRightSym = getCurrencySymbol(headerConv.quoteRightCode);
                return (
                  <div className="flex items-center gap-2 text-[11px] font-black text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                    <span className="text-slate-500">
                      1 {headerConv.quoteLeftCode} = {headerConv.activeDisplayRate} {quoteRightSym}
                    </span>
                    <span className="text-emerald-700">
                      • {headerConv.convertedAmount.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {activeSym}
                    </span>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* TAB 1: ITEM-BASED PARÇALI ÖDEME (Only accessible in HorecaLP) */}
        {isCafeRestaurant && effectiveSplitTab === 'item_split' && (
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
              const activeItemCurr = normalizeCurrencyCode(itemSplitCurrency || normBaseCurr);
              const itemConv = computeCurrencyConversion({
                baseAmount: paidTotal,
                baseCurrency: normBaseCurr,
                paymentCurrency: activeItemCurr,
                rates: currencyRates,
                customDisplayRate: itemSplitRateInput,
              });
              const isItemForeign = !itemConv.isSameCurrency;
              const netItemForeign = itemConv.convertedAmount;
              const itemCurrSym = getCurrencySymbol(activeItemCurr);
              const quoteRightSym = getCurrencySymbol(itemConv.quoteRightCode);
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
                        onClick={() => setItemSplitMethod('credit_card')}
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

                    {/* Multi-Currency Strip for Item Split */}
                    {hasMultipleCurrencies && setItemSplitCurrency && (
                      <div className="bg-slate-50 border border-emerald-200 rounded-xl p-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            <Wallet className="w-3 h-3 text-emerald-600" />
                            {availableCashCurrencies.map((currRaw) => {
                              const curr = normalizeCurrencyCode(currRaw);
                              return (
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
                              );
                            })}
                          </div>
                          {itemSplitMethod === 'cash' && (
                            matchingItemAccs.length > 1 && setItemSplitAccountId ? (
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
                            ) : null
                          )}
                        </div>

                        {isItemForeign && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-500">1 {itemConv.quoteLeftCode} =</span>
                              <input
                                type="number"
                                step="0.0001"
                                min="0.0001"
                                value={itemSplitRateInput !== '' ? itemSplitRateInput : String(itemConv.activeDisplayRate)}
                                onChange={(e) => setItemSplitRateInput?.(e.target.value)}
                                className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-xs font-black text-right text-slate-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <span className="text-[10px] font-bold text-slate-500">{quoteRightSym}</span>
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

        {/* TAB 2: TUTAR BÖLÜŞTÜRME (AMOUNT SPLIT) */}
        {effectiveSplitTab === 'amount_split' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Payment Rows */}
            <div className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1 scrollbar-thin">
              <div className="flex justify-between items-center">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                  {lang === 'tr' ? 'Ödeme Kalemleri' : 'Payment Breakdowns'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const activeCurr = sharedActiveCurrency || (splitPayments[0] ? getRowCurrency(splitPayments[0]) : normBaseCurr);
                    const conv = computeCurrencyConversion({
                      baseAmount: 1,
                      baseCurrency: normBaseCurr,
                      paymentCurrency: activeCurr,
                      rates: currencyRates,
                      customDisplayRate: splitPayments[0]?.exchangeRate,
                    });
                    const accs = getCashAccountsForCurrency(activeCurr);
                    const currentPaidBase = splitPayments.reduce((s, r) => s + getRowBaseAmount(r), 0);
                    const remBase = Math.max(0, Math.round((total - currentPaidBase) * 100) / 100);
                    const remInCurr = remBase > 0 ? convertBaseToRowAmount(remBase, activeCurr, String(conv.activeDisplayRate)) : 0;

                    setSplitPayments([
                      ...splitPayments,
                      {
                        method: 'cash',
                        amount: remInCurr.toFixed(2),
                        currency: activeCurr,
                        exchangeRate: activeCurr === normBaseCurr ? '1' : String(conv.activeDisplayRate),
                        accountId: accs[0]?.id ?? null,
                        accountName: accs[0]?.account_name,
                      },
                    ]);
                  }}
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
                  const rowConv = getRowConversion(p);
                  const isRowForeign = !rowConv.isSameCurrency;
                  const rowBaseEq = getRowBaseAmount(p);
                  const rowAccs = getCashAccountsForCurrency(rowCurr);
                  const quoteRightSym = getCurrencySymbol(rowConv.quoteRightCode);

                  const openRowNumpad = () => {
                    if (!onOpenNumpad) return;
                    const othersBaseTotal = splitPayments.reduce((s, row, rIdx) => (
                      rIdx === idx ? s : s + getRowBaseAmount(row)
                    ), 0);
                    const remainingBase = Math.max(0, Math.round((total - othersBaseTotal) * 100) / 100);
                    const remainingInRowCurr = convertBaseToRowAmount(
                      remainingBase,
                      rowCurr,
                      String(rowConv.activeDisplayRate)
                    );

                    onOpenNumpad({
                      title: p.method === 'cash'
                        ? (lang === 'tr' ? `Nakit Ödeme Tutarı (${rowCurr})` : `Cash Payment (${rowCurr})`)
                        : (lang === 'tr' ? `Kredi Kartı Tutarı (${rowCurr})` : `Credit Card Amount (${rowCurr})`),
                      subtitle: lang === 'tr'
                        ? `Toplam: ${total.toFixed(2)} ${baseSym}${isRowForeign ? ` • Kur: 1 ${rowConv.quoteLeftCode} = ${rowConv.activeDisplayRate} ${quoteRightSym}` : ''}`
                        : `Total: ${total.toFixed(2)} ${baseSym}`,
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
                      className={`p-2.5 rounded-2xl border space-y-1.5 ${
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
                            const curr = getRowCurrency(newPayments[idx]);
                            if (nextMethod === 'credit_card') {
                              newPayments[idx] = {
                                ...newPayments[idx],
                                method: 'credit_card',
                                currency: curr,
                                accountId: null,
                                accountName: undefined,
                              };
                            } else {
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

                        {/* Bounded Currency Selector (available for both Cash and Credit Card per operator requirement) */}
                        {hasMultipleCurrencies && (
                          <select
                            value={rowCurr}
                            onChange={(e) => {
                              const nextCurr = normalizeCurrencyCode(e.target.value);
                              const nextConv = computeCurrencyConversion({
                                baseAmount: 1,
                                baseCurrency: normBaseCurr,
                                paymentCurrency: nextCurr,
                                rates: currencyRates,
                              });
                              const nextRateStr = nextCurr === normBaseCurr ? '1' : String(nextConv.defaultDisplayRate);
                              const accs = getCashAccountsForCurrency(nextCurr);
                              const newPayments = [...splitPayments];
                              const currentBaseVal = getRowBaseAmount(newPayments[idx]);
                              const convertedAmt = currentBaseVal > 0
                                ? convertBaseToRowAmount(currentBaseVal, nextCurr, nextRateStr).toFixed(2)
                                : newPayments[idx].amount;
                              newPayments[idx] = {
                                ...newPayments[idx],
                                currency: nextCurr,
                                exchangeRate: nextRateStr,
                                amount: convertedAmt,
                                accountId: newPayments[idx].method === 'cash' ? (accs[0]?.id ?? null) : null,
                                accountName: newPayments[idx].method === 'cash' ? accs[0]?.account_name : undefined,
                              };
                              setSplitPayments(newPayments);
                            }}
                            className="w-22 bg-emerald-50 border border-emerald-300 rounded-xl px-1.5 py-2 text-xs font-black text-emerald-900 focus:outline-none focus:border-emerald-600 shrink-0"
                          >
                            {availableCashCurrencies.map((c) => {
                              const code = normalizeCurrencyCode(c);
                              return (
                                <option key={code} value={code}>
                                  {getCurrencySymbol(code)} {code}
                                </option>
                              );
                            })}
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

                      {/* Foreign Currency Cross-Rate & Vault Sub-Row */}
                      {isRowForeign && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-200/70 px-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-600">
                              1 {rowConv.quoteLeftCode} =
                            </span>
                            <input
                              type="number"
                              step="0.0001"
                              min="0.0001"
                              value={p.exchangeRate ?? String(rowConv.defaultDisplayRate)}
                              onChange={(e) => {
                                const newPayments = [...splitPayments];
                                newPayments[idx] = { ...newPayments[idx], exchangeRate: e.target.value };
                                setSplitPayments(newPayments);
                              }}
                              className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-[11px] font-black text-right text-slate-900 focus:border-emerald-600 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[10px] font-bold text-slate-600">{quoteRightSym}</span>
                            {p.method === 'cash' && (
                              rowAccs.length > 1 ? (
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
                              ) : null
                            )}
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
              const paidBaseAmount = Math.round(splitPayments.reduce((sum, p) => sum + getRowBaseAmount(p), 0) * 100) / 100;
              const hasForeignRow = splitPayments.some((p) => getRowCurrency(p) !== normBaseCurr);
              const matchTolerance = hasForeignRow ? 0.08 : 0.02;
              const diff = Math.round((total - paidBaseAmount) * 100) / 100;
              const isMatch = Math.abs(diff) <= matchTolerance && paidBaseAmount > 0;
              const isOverpaid = diff < -matchTolerance;
              const isPartialAmount = paidBaseAmount > 0 && diff > matchTolerance;

              return (
                <div className="border-t border-slate-100 pt-3 mb-1">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-2">
                    <span>{lang === 'tr' ? `Girilen Toplam (${normBaseCurr} Karşılığı)` : `Total Entered (${normBaseCurr})`}:</span>
                    <span className="font-black text-slate-900">{paidBaseAmount.toFixed(2)} {baseSym}</span>
                  </div>

                  {isMatch ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 mb-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {isCafeRestaurant
                          ? (lang === 'tr' ? 'Tutar Tamamlandı! Tüm masanın ödemesini onaylayabilirsiniz.' : 'Total matches! You can confirm full payment.')
                          : (lang === 'tr' ? 'Tutar Tamamlandı! Satış ödemesini onaylayabilirsiniz.' : 'Total matches! You can confirm the sale payment.')}
                      </span>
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
                      <div className="flex items-center gap-2">
                        <span>{diff.toFixed(2)} {baseSym}</span>
                        {sharedActiveCurrency && sharedActiveCurrency !== normBaseCurr && (() => {
                          const remForeign = convertBaseToRowAmount(
                            diff,
                            sharedActiveCurrency,
                            splitPayments[0]?.exchangeRate
                          );
                          return (
                            <span className="text-emerald-800">
                              ({remForeign.toFixed(2)} {getCurrencySymbol(sharedActiveCurrency)})
                            </span>
                          );
                        })()}
                      </div>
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
                            {isCafeRestaurant
                              ? (lang === 'tr' ? 'Tüm Hesabı Kapat' : 'Close All')
                              : (lang === 'tr' ? 'Satışı Tamamla' : 'Complete Sale')}
                          </>
                        )}
                      </button>
                    ) : isPartialAmount && isCafeRestaurant ? (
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
                        {isPartialAmount && !isCafeRestaurant
                          ? (lang === 'tr' ? `Kalan Tutarı Tamamlayın (${diff.toFixed(2)} ${baseSym})` : `Complete Remaining (${diff.toFixed(2)} ${baseSym})`)
                          : (lang === 'tr' ? 'Tutar Giriniz' : 'Enter Amount')}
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
