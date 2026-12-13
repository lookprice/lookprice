import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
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
  Wallet,
  ChevronDown,
  Check,
  Search,
} from "lucide-react";
import { getCurrencySymbol } from "../../utils/thermalPrinter";
import { computeCurrencyConversion, normalizeCurrencyCode } from "../../utils/currencyConversion";

export interface SplitPaymentRow {
  method: "cash" | "credit_card";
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
  splitTab: "item_split" | "amount_split";
  setSplitTab: (tab: "item_split" | "amount_split") => void;
  total: number;
  cart: any[];
  selectedSplitItems: Record<number, number>;
  setSelectedSplitItems: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  itemSplitMethod: "cash" | "credit_card";
  setItemSplitMethod: (method: "cash" | "credit_card") => void;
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
  handleEqualSplit,
  handleFinalizeSplitSale,
  handlePartialAmountPayment,
  touchNumpadEnabled = true,
  onOpenNumpad,
  baseCurrency = "TRY",
  currencyRates = null,
  availableCashCurrencies = ["TRY", "USD", "EUR", "GBP"],
  cashAccounts = [],
  itemSplitCurrency = "TRY",
  setItemSplitCurrency,
  itemSplitRateInput = "",
  setItemSplitRateInput,
  itemSplitAccountId = null,
  setItemSplitAccountId,
}) => {
  const [itemSearch, setItemSearch] = useState("");
  const [itemCurrMenuOpen, setItemCurrMenuOpen] = useState(false);
  const [itemRateDrawerOpen, setItemRateDrawerOpen] = useState(false);
  const [amountCurrMenuOpen, setAmountCurrMenuOpen] = useState(false);

  const itemCurrMenuRef = useRef<HTMLDivElement | null>(null);
  const amountCurrMenuRef = useRef<HTMLDivElement | null>(null);

  // Enforce amount_split on shopLP stores (!isCafeRestaurant)
  useEffect(() => {
    if (!isCafeRestaurant && splitTab !== "amount_split") {
      setSplitTab("amount_split");
    }
  }, [isCafeRestaurant, splitTab, setSplitTab]);

  useEffect(() => {
    if (!isOpen) {
      setItemSearch("");
      setItemCurrMenuOpen(false);
      setItemRateDrawerOpen(false);
      setAmountCurrMenuOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!itemCurrMenuOpen && !amountCurrMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        itemCurrMenuOpen &&
        itemCurrMenuRef.current &&
        !itemCurrMenuRef.current.contains(e.target as Node)
      ) {
        setItemCurrMenuOpen(false);
      }
      if (
        amountCurrMenuOpen &&
        amountCurrMenuRef.current &&
        !amountCurrMenuRef.current.contains(e.target as Node)
      ) {
        setAmountCurrMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [itemCurrMenuOpen, amountCurrMenuOpen]);

  if (!isOpen) return null;

  const normBaseCurr = normalizeCurrencyCode(baseCurrency);
  const baseSym = getCurrencySymbol(normBaseCurr);
  const hasMultipleCurrencies = availableCashCurrencies.length > 1;
  const effectiveSplitTab = isCafeRestaurant ? splitTab : "amount_split";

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

  const convertBaseToRowAmount = (
    baseAmt: number,
    rowCurr: string,
    customRateStr?: string
  ) => {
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
    cashAccounts.filter(
      (a) => normalizeCurrencyCode(a.currency || "TRY") === normalizeCurrencyCode(curr)
    );

  // Determine active shared currency across all amount_split rows
  const sharedActiveCurrency = (() => {
    if (splitPayments.length === 0) return normBaseCurr;
    const firstCurr = getRowCurrency(splitPayments[0]);
    const allSame = splitPayments.every((r) => getRowCurrency(r) === firstCurr);
    return allSame ? firstCurr : "";
  })();

  const handleApplyCurrencyToAllRows = (targetCurrRaw: string) => {
    const targetCurr = normalizeCurrencyCode(targetCurrRaw);
    const targetConv = computeCurrencyConversion({
      baseAmount: total,
      baseCurrency: normBaseCurr,
      paymentCurrency: targetCurr,
      rates: currencyRates,
    });
    const rateStr =
      targetCurr === normBaseCurr ? "1" : String(targetConv.defaultDisplayRate);
    const targetCashAccs = getCashAccountsForCurrency(targetCurr);

    if (splitPayments.length === 0) {
      setSplitPayments([
        {
          method: "cash",
          amount: targetConv.convertedAmount.toFixed(2),
          currency: targetCurr,
          exchangeRate: rateStr,
          accountId: targetCashAccs[0]?.id ?? null,
          accountName: targetCashAccs[0]?.account_name,
        },
      ]);
      return;
    }

    const rowBases = splitPayments.map((r) => getRowBaseAmount(r));
    const sumBases = rowBases.reduce((s, v) => s + v, 0);
    const matchesTotal = Math.abs(sumBases - total) <= 0.5 && sumBases > 0;
    const targetTotalInCurr = targetConv.convertedAmount;

    let runningConvertedSum = 0;
    const updatedRows: SplitPaymentRow[] = splitPayments.map((row, rIdx) => {
      const isLast = rIdx === splitPayments.length - 1;
      let nextAmtNum = convertBaseToRowAmount(rowBases[rIdx], targetCurr, rateStr);
      if (matchesTotal && isLast && splitPayments.length > 1) {
        nextAmtNum = Math.max(
          0,
          Math.round((targetTotalInCurr - runningConvertedSum) * 100) / 100
        );
      } else {
        runningConvertedSum += nextAmtNum;
      }

      return {
        ...row,
        currency: targetCurr,
        exchangeRate: rateStr,
        amount: nextAmtNum.toFixed(2),
        accountId:
          row.method === "cash" ? targetCashAccs[0]?.id ?? null : null,
        accountName:
          row.method === "cash" ? targetCashAccs[0]?.account_name : undefined,
      };
    });

    setSplitPayments(updatedRows);
  };

  const selectedItemsTotalCount = Object.values(selectedSplitItems).reduce(
    (s, q) => s + (Number(q) || 0),
    0
  );
  const selectedRowsCount = Object.values(selectedSplitItems).filter(
    (q) => (Number(q) || 0) > 0
  ).length;

  const filteredIndexedCart = cart
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (!itemSearch.trim()) return true;
      const q = itemSearch.trim().toLowerCase();
      return (
        String(item.name || "").toLowerCase().includes(q) ||
        String(item.variant_name || "").toLowerCase().includes(q) ||
        String(item.note || "").toLowerCase().includes(q)
      );
    });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-3 sm:p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.94, y: 16 }}
        className={`bg-white rounded-2xl w-full shadow-2xl overflow-hidden flex flex-col border border-slate-200 p-4 sm:p-5 h-[88vh] max-h-[88vh] ${
          effectiveSplitTab === "item_split" ? "max-w-4xl" : "max-w-2xl"
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-100 shrink-0">
              <Split className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2 truncate">
                <span>
                  {isCafeRestaurant
                    ? lang === "tr"
                      ? "Alman Usulü / Parçalı Ödeme"
                      : "Split / Partial Payment"
                    : lang === "tr"
                    ? "Parçalı Ödeme"
                    : "Partial Payment"}
                </span>
                {isCafeRestaurant && selectedTable && (
                  <span className="text-[11px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100 shrink-0">
                    {selectedTable}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {isCafeRestaurant
                  ? lang === "tr"
                    ? "Ödenecek ürünleri işaretleyin veya adisyon tutarını bölüştürün"
                    : "Select items to pay individually or split the bill amount"
                  : lang === "tr"
                  ? "Satış tutarını farklı ödeme yöntemleri veya para birimlerine bölüştürün"
                  : "Split the sale total across payment methods or currencies"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-all cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        {isCafeRestaurant ? (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-3 text-xs font-extrabold shrink-0">
            <button
              type="button"
              onClick={() => setSplitTab("item_split")}
              className={`py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                effectiveSplitTab === "item_split"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/70"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Coffee className="h-3.5 w-3.5 text-amber-500" />
              <span>
                {lang === "tr"
                  ? "Ürün Bazlı (Kişi Namına)"
                  : "Itemized Split"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSplitTab("amount_split")}
              className={`py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                effectiveSplitTab === "amount_split"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/70"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Divide className="h-3.5 w-3.5 text-indigo-500" />
              <span>
                {lang === "tr" ? "Tutar Bölüştürme" : "Amount Split"}
              </span>
            </button>
          </div>
        ) : (
          <div className="p-1 bg-slate-100 rounded-xl mb-3 text-xs font-extrabold shrink-0">
            <div className="py-1.5 px-3 rounded-lg bg-white text-slate-900 shadow-xs border border-slate-200/60 flex items-center justify-center gap-1.5">
              <Divide className="h-3.5 w-3.5 text-indigo-500" />
              <span>
                {lang === "tr" ? "Tutar Bölüştürme" : "Amount Split"}
              </span>
            </div>
          </div>
        )}

        {/* TAB 1: ITEM-BASED PARÇALI ÖDEME (2-Column Spacious Cashier Workspace) */}
        {isCafeRestaurant &&
          effectiveSplitTab === "item_split" &&
          (() => {
            const paidTotal = Object.entries(selectedSplitItems).reduce(
              (sum, [idxStr, qty]) => {
                const item = cart[parseInt(idxStr, 10)];
                if (!item) return sum;
                return sum + (parseFloat(item.price) || 0) * qty;
              },
              0
            );
            const remainingTotal = Math.max(0, total - paidTotal);
            const activeItemCurr = normalizeCurrencyCode(
              itemSplitCurrency || normBaseCurr
            );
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
              <div className="flex-1 grid grid-cols-1 md:grid-cols-[1.25fr_0.95fr] gap-3.5 min-h-0">
                {/* LEFT COLUMN: Dedicated Tall Scrollable Product Selector */}
                <div className="flex flex-col min-h-[240px] md:min-h-0 bg-slate-50/80 border border-slate-200 rounded-2xl p-2.5 sm:p-3 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 mb-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wide truncate">
                        {lang === "tr"
                          ? "Ödenecek Ürünleri Seçin"
                          : "Select Items To Pay"}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold tabular-nums shrink-0">
                        {cart.length} {lang === "tr" ? "kalem" : "items"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {selectedRowsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedSplitItems({})}
                          className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          {lang === "tr" ? "Temizle" : "Clear"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const allSelected: Record<number, number> = {};
                          cart.forEach((item, idx) => {
                            allSelected[idx] = item.quantity;
                          });
                          setSelectedSplitItems(allSelected);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        {lang === "tr" ? "Tümünü Seç" : "Select All"}
                      </button>
                    </div>
                  </div>

                  {/* Quick item filter when table has many items */}
                  {cart.length > 5 && (
                    <div className="relative mb-2 shrink-0">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        placeholder={
                          lang === "tr"
                            ? "Adisyonda ürün ara..."
                            : "Search items in bill..."
                        }
                        className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                      />
                      {itemSearch && (
                        <button
                          type="button"
                          onClick={() => setItemSearch("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Tall Ergonomic Scrollable Product List */}
                  <div className="flex-1 overflow-y-auto pos-touch-scrollbar space-y-1.5 pr-1 min-h-0">
                    {filteredIndexedCart.map(({ item, idx }) => {
                      const itemPrice = parseFloat(item.price) || 0;
                      const maxQty = Number(item.quantity) || 1;
                      const selectedQty = selectedSplitItems[idx] || 0;
                      const isSelected = selectedQty > 0;
                      const isFullSelected = selectedQty >= maxQty;
                      const selectedLineAmount = selectedQty * itemPrice;

                      const handleRowTap = () => {
                        setSelectedSplitItems((prev) => {
                          const cur = prev[idx] || 0;
                          if (maxQty <= 1) {
                            if (cur > 0) {
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            }
                            return { ...prev, [idx]: maxQty };
                          }
                          if (cur < maxQty) {
                            return {
                              ...prev,
                              [idx]: Math.min(maxQty, cur + 1),
                            };
                          }
                          const next = { ...prev };
                          delete next[idx];
                          return next;
                        });
                      };

                      return (
                        <div
                          key={idx}
                          className={`px-2.5 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-50/70 shadow-2xs"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          {/* Clickable Product Info + Visual Selection Box */}
                          <button
                            type="button"
                            onClick={handleRowTap}
                            className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer touch-manipulation"
                          >
                            <div
                              className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? "bg-indigo-600 border-indigo-600 text-white"
                                  : "bg-slate-50 border-slate-300 text-transparent"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs sm:text-[13px] text-slate-900 truncate leading-tight">
                                {item.name}
                                {item.variant_name && (
                                  <span className="ml-1 text-[11px] text-indigo-600 font-semibold">
                                    ({item.variant_name})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5 flex-wrap mt-0.5 tabular-nums">
                                <span>
                                  {maxQty} {lang === "tr" ? "adet" : "qty"} ×{" "}
                                  {itemPrice.toFixed(2)} {baseSym}
                                </span>
                                {isSelected && (
                                  <span className="text-indigo-700 font-black">
                                    · {lang === "tr" ? "Seçilen:" : "Selected:"}{" "}
                                    {selectedLineAmount.toFixed(2)} {baseSym}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Tactile Stepper Controls + One-Tap "Tümü" */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {maxQty > 1 && !isFullSelected && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedSplitItems((prev) => ({
                                    ...prev,
                                    [idx]: maxQty,
                                  }))
                                }
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 text-[10px] font-black border border-slate-200 cursor-pointer touch-manipulation"
                                title={
                                  lang === "tr"
                                    ? `Tamamını seç (${maxQty})`
                                    : `Select all (${maxQty})`
                                }
                              >
                                {lang === "tr" ? "Tümü" : "All"}
                              </button>
                            )}

                            <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSplitItems((prev) => {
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
                                className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-slate-700 font-black flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>

                              <span className="min-w-[2.4rem] text-center text-xs font-black text-slate-900 tabular-nums">
                                {selectedQty}
                                <span className="text-slate-400 font-semibold">
                                  /{maxQty}
                                </span>
                              </span>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSplitItems((prev) => ({
                                    ...prev,
                                    [idx]: Math.min(
                                      (prev[idx] || 0) + 1,
                                      maxQty
                                    ),
                                  }));
                                }}
                                disabled={selectedQty >= maxQty}
                                className="h-8 w-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-35 text-white font-black flex items-center justify-center transition-all cursor-pointer shadow-2xs touch-manipulation"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {filteredIndexedCart.length === 0 && (
                      <div className="py-10 text-center text-xs text-slate-400 font-medium">
                        {lang === "tr"
                          ? "Aramaya uygun ürün bulunamadı."
                          : "No matching items found."}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Summary, Payment Method, Collapsible Currency & Action */}
                <div className="flex flex-col justify-between gap-2.5 min-h-0 overflow-y-auto pr-0.5">
                  <div className="space-y-2.5">
                    {/* Table Total vs Remaining Balance */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">
                          {lang === "tr" ? "Masa Toplamı" : "Table Total"}
                        </span>
                        <span className="text-sm sm:text-base font-black text-slate-900 font-mono tabular-nums">
                          {total.toFixed(2)} {baseSym}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">
                          {lang === "tr" ? "Kalan Bakiye" : "Remaining"}
                        </span>
                        <span className="text-sm sm:text-base font-black text-slate-700 font-mono tabular-nums">
                          {remainingTotal.toFixed(2)} {baseSym}
                        </span>
                      </div>
                    </div>

                    {/* Selected Items Highlight Box */}
                    <div className="bg-slate-900 text-white rounded-2xl p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold text-slate-400 block uppercase">
                          {lang === "tr"
                            ? "Seçilen Ürünlerin Tutarı"
                            : "Selected Items Total"}
                        </span>
                        <div className="text-xl font-black text-amber-400 font-mono tabular-nums mt-0.5">
                          {paidTotal.toFixed(2)} {baseSym}
                        </div>
                        {isItemForeign && paidTotal > 0 && (
                          <div className="text-xs font-bold text-emerald-300 font-mono tabular-nums">
                            = {netItemForeign.toFixed(2)} {itemCurrSym}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold tabular-nums inline-block">
                          {selectedItemsTotalCount}{" "}
                          {lang === "tr" ? "adet" : "qty"}
                        </span>
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                        {lang === "tr"
                          ? "Kısmi Ödeme Yöntemi"
                          : "Partial Payment Method"}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setItemSplitMethod("cash")}
                          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            itemSplitMethod === "cash"
                              ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-2xs"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <Banknote className="h-4 w-4" />
                          {lang === "tr" ? "Nakit" : "Cash"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemSplitMethod("credit_card")}
                          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            itemSplitMethod === "credit_card"
                              ? "border-blue-600 bg-blue-50 text-blue-800 shadow-2xs"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <CreditCard className="h-4 w-4" />
                          {lang === "tr" ? "Kredi Kartı" : "Credit Card"}
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Currency Selector for Item Split */}
                    {hasMultipleCurrencies && setItemSplitCurrency && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className="relative flex items-center gap-1.5"
                            ref={itemCurrMenuRef}
                          >
                            <span className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-1">
                              <Wallet className="w-3 h-3 text-emerald-600" />
                              {lang === "tr" ? "Para Birimi:" : "Currency:"}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setItemCurrMenuOpen((prev) => !prev)
                              }
                              className={`px-2 py-1 rounded-lg text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-colors ${
                                isItemForeign
                                  ? "bg-emerald-700 text-white border-emerald-800"
                                  : "bg-white text-slate-800 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              <span>
                                {itemCurrSym} {activeItemCurr}
                              </span>
                              <ChevronDown
                                className={`w-3 h-3 transition-transform ${
                                  itemCurrMenuOpen ? "rotate-180" : ""
                                }`}
                              />
                            </button>

                            {itemCurrMenuOpen && (
                              <div className="absolute left-0 bottom-full mb-1 w-36 bg-white rounded-xl border border-slate-200 shadow-xl p-1 z-50 space-y-0.5">
                                {availableCashCurrencies.map((currRaw) => {
                                  const curr = normalizeCurrencyCode(currRaw);
                                  const isActive = activeItemCurr === curr;
                                  return (
                                    <button
                                      key={curr}
                                      type="button"
                                      onClick={() => {
                                        setItemSplitCurrency(curr);
                                        setItemSplitRateInput?.("");
                                        const accs =
                                          getCashAccountsForCurrency(curr);
                                        setItemSplitAccountId?.(
                                          accs[0]?.id ?? null
                                        );
                                        setItemCurrMenuOpen(false);
                                      }}
                                      className={`w-full px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer ${
                                        isActive
                                          ? "bg-emerald-700 text-white"
                                          : "text-slate-700 hover:bg-slate-100"
                                      }`}
                                    >
                                      <span>
                                        {getCurrencySymbol(curr)} {curr}
                                      </span>
                                      {isActive && (
                                        <Check className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isItemForeign && (
                              <button
                                type="button"
                                onClick={() =>
                                  setItemRateDrawerOpen((prev) => !prev)
                                }
                                className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer tabular-nums"
                              >
                                <span>
                                  {lang === "tr" ? "Kur:" : "Rate:"}{" "}
                                  {itemConv.activeDisplayRate}
                                </span>
                                <ChevronDown
                                  className={`w-2.5 h-2.5 transition-transform ${
                                    itemRateDrawerOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            )}

                            {itemSplitMethod === "cash" &&
                              (matchingItemAccs.length > 1 &&
                              setItemSplitAccountId ? (
                                <select
                                  value={itemSplitAccountId ?? ""}
                                  onChange={(e) =>
                                    setItemSplitAccountId(
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null
                                    )
                                  }
                                  className="max-w-[120px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-bold text-slate-800"
                                >
                                  {matchingItemAccs.map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.account_name}
                                    </option>
                                  ))}
                                </select>
                              ) : matchingItemAccs.length === 1 ? (
                                <span className="text-[10px] font-bold text-emerald-800 truncate max-w-[115px]">
                                  {matchingItemAccs[0].account_name}
                                </span>
                              ) : null)}
                          </div>
                        </div>

                        {isItemForeign && itemRateDrawerOpen && (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-500">
                                1 {itemConv.quoteLeftCode} =
                              </span>
                              <input
                                type="number"
                                step="0.0001"
                                min="0.0001"
                                value={
                                  itemSplitRateInput !== ""
                                    ? itemSplitRateInput
                                    : String(itemConv.activeDisplayRate)
                                }
                                onChange={(e) =>
                                  setItemSplitRateInput?.(e.target.value)
                                }
                                className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-xs font-black text-right text-slate-900 font-mono tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <span className="text-[10px] font-bold text-slate-500">
                                {quoteRightSym}
                              </span>
                              {itemSplitRateInput !== "" && (
                                <button
                                  type="button"
                                  onClick={() => setItemSplitRateInput?.("")}
                                  className="p-0.5 rounded bg-amber-100 text-amber-900 cursor-pointer"
                                  title={
                                    lang === "tr"
                                      ? "Varsayılan kura dön"
                                      : "Reset rate"
                                  }
                                >
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <span className="text-xs font-black text-emerald-800 font-mono tabular-nums">
                              {netItemForeign.toFixed(2)} {itemCurrSym}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 shrink-0">
                    <button
                      type="button"
                      onClick={onClose}
                      className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer text-center"
                    >
                      {lang === "tr" ? "İptal" : "Cancel"}
                    </button>

                    {paidTotal > 0 && remainingTotal > 0 ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handlePartialItemPayment}
                        className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/10 active:scale-98 disabled:opacity-50"
                      >
                        {completing ? (
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Coffee className="h-4 w-4 text-emerald-200 shrink-0" />
                            <span className="truncate">
                              {lang === "tr"
                                ? `Kısmi Öde (${
                                    isItemForeign
                                      ? `${netItemForeign.toFixed(2)} ${itemCurrSym}`
                                      : `${paidTotal.toFixed(2)} ${baseSym}`
                                  })`
                                : `Pay Partial (${
                                    isItemForeign
                                      ? `${netItemForeign.toFixed(2)} ${itemCurrSym}`
                                      : `${paidTotal.toFixed(2)} ${baseSym}`
                                  })`}
                            </span>
                          </>
                        )}
                      </button>
                    ) : paidTotal > 0 && remainingTotal <= 0 ? (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handlePartialItemPayment}
                        className="py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-md active:scale-98 disabled:opacity-50"
                      >
                        {completing ? (
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                            <span className="truncate">
                              {lang === "tr"
                                ? `Hesabı Kapat (${
                                    isItemForeign
                                      ? `${netItemForeign.toFixed(2)} ${itemCurrSym}`
                                      : `${paidTotal.toFixed(2)} ${baseSym}`
                                  })`
                                : `Close All (${
                                    isItemForeign
                                      ? `${netItemForeign.toFixed(2)} ${itemCurrSym}`
                                      : `${paidTotal.toFixed(2)} ${baseSym}`
                                  })`}
                            </span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={true}
                        className="py-2.5 bg-slate-100 text-slate-400 font-bold rounded-xl text-xs text-center cursor-not-allowed"
                      >
                        {lang === "tr" ? "Ürün Seçiniz" : "Select Items"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* TAB 2: TUTAR BÖLÜŞTÜRME (AMOUNT SPLIT) */}
        {effectiveSplitTab === "amount_split" && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Compact Top Total + Equal Split Shortcuts + Collapsible Currency Selector */}
            <div className="bg-slate-50 rounded-xl p-2.5 mb-2.5 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  {isCafeRestaurant
                    ? lang === "tr"
                      ? "Masa Adisyon Toplamı"
                      : "Total Table Order"
                    : lang === "tr"
                    ? "Satış / Sepet Toplamı"
                    : "Sale / Cart Total"}
                </span>
                <span className="text-lg font-black text-slate-900 font-mono tabular-nums">
                  {total.toFixed(2)} {baseSym}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Equal Split Quick Buttons */}
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                  {[2, 3, 4].map((parts) => (
                    <button
                      key={parts}
                      type="button"
                      onClick={() => handleEqualSplit(parts)}
                      className="px-2 py-1 rounded-md text-[10.5px] font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer transition-colors"
                      title={
                        lang === "tr"
                          ? `Tutarı ${parts} eşit parçaya böl`
                          : `Split into ${parts} equal parts`
                      }
                    >
                      {parts}x
                    </button>
                  ))}
                </div>

                {/* Collapsible Currency Dropdown */}
                {hasMultipleCurrencies && (
                  <div className="relative" ref={amountCurrMenuRef}>
                    <button
                      type="button"
                      onClick={() => setAmountCurrMenuOpen((prev) => !prev)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-colors ${
                        sharedActiveCurrency &&
                        sharedActiveCurrency !== normBaseCurr
                          ? "bg-emerald-700 text-white border-emerald-800"
                          : "bg-white text-slate-800 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Wallet className="w-3 h-3" />
                      <span>
                        {sharedActiveCurrency
                          ? `${getCurrencySymbol(sharedActiveCurrency)} ${sharedActiveCurrency}`
                          : lang === "tr"
                          ? "Karışık"
                          : "Mixed"}
                      </span>
                      <ChevronDown
                        className={`w-3 h-3 transition-transform ${
                          amountCurrMenuOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {amountCurrMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl border border-slate-200 shadow-xl p-1 z-50 space-y-0.5">
                        {availableCashCurrencies.map((currRaw) => {
                          const curr = normalizeCurrencyCode(currRaw);
                          const isActive = sharedActiveCurrency === curr;
                          return (
                            <button
                              key={curr}
                              type="button"
                              onClick={() => {
                                handleApplyCurrencyToAllRows(curr);
                                setAmountCurrMenuOpen(false);
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer ${
                                isActive
                                  ? "bg-emerald-700 text-white"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span>
                                {getCurrencySymbol(curr)} {curr}
                              </span>
                              {isActive && <Check className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Rows */}
            <div className="flex-1 overflow-y-auto pos-touch-scrollbar space-y-2 mb-2.5 pr-1 min-h-0">
              <div className="flex justify-between items-center">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                  {lang === "tr" ? "Ödeme Kalemleri" : "Payment Breakdowns"}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const activeCurr =
                      sharedActiveCurrency ||
                      (splitPayments[0]
                        ? getRowCurrency(splitPayments[0])
                        : normBaseCurr);
                    const conv = computeCurrencyConversion({
                      baseAmount: 1,
                      baseCurrency: normBaseCurr,
                      paymentCurrency: activeCurr,
                      rates: currencyRates,
                      customDisplayRate: splitPayments[0]?.exchangeRate,
                    });
                    const accs = getCashAccountsForCurrency(activeCurr);
                    const currentPaidBase = splitPayments.reduce(
                      (s, r) => s + getRowBaseAmount(r),
                      0
                    );
                    const remBase = Math.max(
                      0,
                      Math.round((total - currentPaidBase) * 100) / 100
                    );
                    const remInCurr =
                      remBase > 0
                        ? convertBaseToRowAmount(
                            remBase,
                            activeCurr,
                            String(conv.activeDisplayRate)
                          )
                        : 0;

                    setSplitPayments([
                      ...splitPayments,
                      {
                        method: "cash",
                        amount: remInCurr.toFixed(2),
                        currency: activeCurr,
                        exchangeRate:
                          activeCurr === normBaseCurr
                            ? "1"
                            : String(conv.activeDisplayRate),
                        accountId: accs[0]?.id ?? null,
                        accountName: accs[0]?.account_name,
                      },
                    ]);
                  }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === "tr" ? "Ödeme Satırı Ekle" : "Add Payment Row"}
                </button>
              </div>

              {splitPayments.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs font-medium">
                  {lang === "tr"
                    ? "Henüz ödeme satırı eklenmedi."
                    : "No payment rows added yet."}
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
                    const othersBaseTotal = splitPayments.reduce(
                      (s, row, rIdx) =>
                        rIdx === idx ? s : s + getRowBaseAmount(row),
                      0
                    );
                    const remainingBase = Math.max(
                      0,
                      Math.round((total - othersBaseTotal) * 100) / 100
                    );
                    const remainingInRowCurr = convertBaseToRowAmount(
                      remainingBase,
                      rowCurr,
                      String(rowConv.activeDisplayRate)
                    );

                    onOpenNumpad({
                      title:
                        p.method === "cash"
                          ? lang === "tr"
                            ? `Nakit Ödeme Tutarı (${rowCurr})`
                            : `Cash Payment (${rowCurr})`
                          : lang === "tr"
                          ? `Kredi Kartı Tutarı (${rowCurr})`
                          : `Credit Card Amount (${rowCurr})`,
                      subtitle:
                        lang === "tr"
                          ? `Toplam: ${total.toFixed(2)} ${baseSym}${
                              isRowForeign
                                ? ` • Kur: 1 ${rowConv.quoteLeftCode} = ${rowConv.activeDisplayRate} ${quoteRightSym}`
                                : ""
                            }`
                          : `Total: ${total.toFixed(2)} ${baseSym}`,
                      initialValue: p.amount || "0",
                      allowDecimal: true,
                      unitSuffix: rowSym,
                      quickFillAmount:
                        remainingInRowCurr > 0 ? remainingInRowCurr : undefined,
                      quickFillLabel:
                        remainingInRowCurr > 0
                          ? lang === "tr"
                            ? `Kalan Tutarı Tamamla (${remainingInRowCurr.toFixed(
                                2
                              )} ${rowSym})`
                            : `Fill Remaining (${remainingInRowCurr.toFixed(
                                2
                              )} ${rowSym})`
                          : undefined,
                      onConfirm: (val) => {
                        const newPayments = [...splitPayments];
                        newPayments[idx] = { ...newPayments[idx], amount: val };
                        setSplitPayments(newPayments);
                      },
                    });
                  };

                  return (
                    <div
                      key={idx}
                      className={`p-2 rounded-xl border space-y-1.5 ${
                        isRowForeign
                          ? "bg-emerald-50/40 border-emerald-200"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <div className="flex gap-1.5 items-center">
                        <select
                          value={p.method}
                          onChange={(e) => {
                            const nextMethod = e.target.value as
                              | "cash"
                              | "credit_card";
                            const newPayments = [...splitPayments];
                            const curr = getRowCurrency(newPayments[idx]);
                            if (nextMethod === "credit_card") {
                              newPayments[idx] = {
                                ...newPayments[idx],
                                method: "credit_card",
                                currency: curr,
                                accountId: null,
                                accountName: undefined,
                              };
                            } else {
                              const accs = getCashAccountsForCurrency(curr);
                              newPayments[idx] = {
                                ...newPayments[idx],
                                method: "cash",
                                currency: curr,
                                accountId: accs[0]?.id ?? null,
                                accountName: accs[0]?.account_name,
                              };
                            }
                            setSplitPayments(newPayments);
                          }}
                          className="flex-1 min-w-[115px] bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="cash">
                            {lang === "tr" ? "💵 Nakit" : "💵 Cash"}
                          </option>
                          <option value="credit_card">
                            {lang === "tr"
                              ? "💳 Kredi Kartı"
                              : "💳 Credit Card"}
                          </option>
                        </select>

                        {hasMultipleCurrencies && (
                          <select
                            value={rowCurr}
                            onChange={(e) => {
                              const nextCurr = normalizeCurrencyCode(
                                e.target.value
                              );
                              const nextConv = computeCurrencyConversion({
                                baseAmount: 1,
                                baseCurrency: normBaseCurr,
                                paymentCurrency: nextCurr,
                                rates: currencyRates,
                              });
                              const nextRateStr =
                                nextCurr === normBaseCurr
                                  ? "1"
                                  : String(nextConv.defaultDisplayRate);
                              const accs = getCashAccountsForCurrency(nextCurr);
                              const newPayments = [...splitPayments];
                              const currentBaseVal = getRowBaseAmount(
                                newPayments[idx]
                              );
                              const convertedAmt =
                                currentBaseVal > 0
                                  ? convertBaseToRowAmount(
                                      currentBaseVal,
                                      nextCurr,
                                      nextRateStr
                                    ).toFixed(2)
                                  : newPayments[idx].amount;
                              newPayments[idx] = {
                                ...newPayments[idx],
                                currency: nextCurr,
                                exchangeRate: nextRateStr,
                                amount: convertedAmt,
                                accountId:
                                  newPayments[idx].method === "cash"
                                    ? accs[0]?.id ?? null
                                    : null,
                                accountName:
                                  newPayments[idx].method === "cash"
                                    ? accs[0]?.account_name
                                    : undefined,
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
                              newPayments[idx] = {
                                ...newPayments[idx],
                                amount: e.target.value,
                              };
                              setSplitPayments(newPayments);
                            }}
                            className={`w-full text-right bg-transparent pl-2 pr-1 py-2 text-xs font-extrabold text-slate-900 font-mono tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                              touchNumpadEnabled && onOpenNumpad
                                ? "cursor-pointer hover:bg-indigo-50/50"
                                : ""
                            }`}
                            placeholder="0.00"
                          />
                          <span className="pr-1.5 text-xs font-black text-slate-500">
                            {rowSym}
                          </span>
                          {onOpenNumpad && (
                            <button
                              type="button"
                              onClick={openRowNumpad}
                              className="px-2 py-2 bg-slate-100 hover:bg-indigo-50 text-indigo-700 border-l border-slate-200 cursor-pointer shrink-0"
                              title={
                                lang === "tr"
                                  ? "Dokunmatik Numpad Aç"
                                  : "Open Numpad"
                              }
                            >
                              <Calculator className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {splitPayments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newPayments = splitPayments.filter(
                                (_, i) => i !== idx
                              );
                              setSplitPayments(newPayments);
                            }}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer border border-transparent hover:border-rose-100 shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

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
                              value={
                                p.exchangeRate ??
                                String(rowConv.defaultDisplayRate)
                              }
                              onChange={(e) => {
                                const newPayments = [...splitPayments];
                                newPayments[idx] = {
                                  ...newPayments[idx],
                                  exchangeRate: e.target.value,
                                };
                                setSplitPayments(newPayments);
                              }}
                              className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-[11px] font-black text-right text-slate-900 font-mono tabular-nums focus:border-emerald-600 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[10px] font-bold text-slate-600">
                              {quoteRightSym}
                            </span>
                            {p.method === "cash" &&
                              (rowAccs.length > 1 ? (
                                <select
                                  value={p.accountId ?? rowAccs[0]?.id ?? ""}
                                  onChange={(e) => {
                                    const nextId = e.target.value
                                      ? Number(e.target.value)
                                      : null;
                                    const accObj = rowAccs.find(
                                      (a) => a.id === nextId
                                    );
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
                                    <option key={a.id} value={a.id}>
                                      {a.account_name}
                                    </option>
                                  ))}
                                </select>
                              ) : rowAccs.length === 1 ? (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-white text-emerald-800 border border-emerald-200 rounded-md">
                                  {rowAccs[0].account_name}
                                </span>
                              ) : null)}
                          </div>

                          <span className="text-[11px] font-black text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200 font-mono tabular-nums">
                            = {rowBaseEq.toFixed(2)} {baseSym}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Status & Footer Actions */}
            {(() => {
              const paidBaseAmount =
                Math.round(
                  splitPayments.reduce(
                    (sum, p) => sum + getRowBaseAmount(p),
                    0
                  ) * 100
                ) / 100;
              const hasForeignRow = splitPayments.some(
                (p) => getRowCurrency(p) !== normBaseCurr
              );
              const matchTolerance = hasForeignRow ? 0.08 : 0.02;
              const diff = Math.round((total - paidBaseAmount) * 100) / 100;
              const isMatch =
                Math.abs(diff) <= matchTolerance && paidBaseAmount > 0;
              const isOverpaid = diff < -matchTolerance;
              const isPartialAmount =
                paidBaseAmount > 0 && diff > matchTolerance;

              return (
                <div className="border-t border-slate-100 pt-2.5 shrink-0">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-2">
                    <span>
                      {lang === "tr"
                        ? `Girilen Toplam (${normBaseCurr} Karşılığı)`
                        : `Total Entered (${normBaseCurr})`}
                      :
                    </span>
                    <span className="font-black text-slate-900 font-mono tabular-nums">
                      {paidBaseAmount.toFixed(2)} {baseSym}
                    </span>
                  </div>

                  {isMatch ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 mb-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {isCafeRestaurant
                          ? lang === "tr"
                            ? "Tutar Tamamlandı! Tüm masanın ödemesini onaylayabilirsiniz."
                            : "Total matches! You can confirm full payment."
                          : lang === "tr"
                          ? "Tutar Tamamlandı! Satış ödemesini onaylayabilirsiniz."
                          : "Total matches! You can confirm the sale payment."}
                      </span>
                    </div>
                  ) : isOverpaid ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl border border-rose-100 mb-2.5">
                      <X className="h-4 w-4 shrink-0" />
                      <span>
                        {lang === "tr"
                          ? `Fazla Ödeme: ${Math.abs(diff).toFixed(2)} ${baseSym}`
                          : `Overpaid: ${Math.abs(diff).toFixed(2)} ${baseSym}`}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs font-bold text-amber-800 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200 mb-2.5">
                      <span>
                        {lang === "tr" ? "Kalan Tutar:" : "Remaining:"}
                      </span>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span>
                          {diff.toFixed(2)} {baseSym}
                        </span>
                        {sharedActiveCurrency &&
                          sharedActiveCurrency !== normBaseCurr &&
                          (() => {
                            const remForeign = convertBaseToRowAmount(
                              diff,
                              sharedActiveCurrency,
                              splitPayments[0]?.exchangeRate
                            );
                            return (
                              <span className="text-emerald-800">
                                ({remForeign.toFixed(2)}{" "}
                                {getCurrencySymbol(sharedActiveCurrency)})
                              </span>
                            );
                          })()}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer text-center"
                    >
                      {lang === "tr" ? "İptal Et" : "Cancel"}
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
                              ? lang === "tr"
                                ? "Tüm Hesabı Kapat"
                                : "Close All"
                              : lang === "tr"
                              ? "Satışı Tamamla"
                              : "Complete Sale"}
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
                            {lang === "tr"
                              ? `Kısmi Al & Açık Tut (${paidBaseAmount.toFixed(
                                  2
                                )} ${baseSym})`
                              : `Pay Partial (${paidBaseAmount.toFixed(
                                  2
                                )} ${baseSym})`}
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
                          ? lang === "tr"
                            ? `Kalan Tutarı Tamamlayın (${diff.toFixed(
                                2
                              )} ${baseSym})`
                            : `Complete Remaining (${diff.toFixed(
                                2
                              )} ${baseSym})`
                          : lang === "tr"
                          ? "Tutar Giriniz"
                          : "Enter Amount"}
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
