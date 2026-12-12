import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../services/api";
import { clearStoredTableNickname } from "../TableGrid";
import { computeCurrencyConversion, normalizeCurrencyCode } from "../../utils/currencyConversion";
import { extractReceiptBrandingOptions, getCurrencySymbol, printThermalReceipt } from "../../utils/thermalPrinter";
import type { SplitPaymentRow } from "./PosSplitPaymentModal";
import type { RunOkcTransactionParams } from "./usePosOkcBridge";

interface UsePosSplitPaymentsOptions {
  storeId?: number;
  branding?: any;
  lang: string;
  isCafeRestaurant: boolean;
  baseCurrency: string;
  cart: any[];
  setCart: React.Dispatch<React.SetStateAction<any[]>>;
  total: number;
  selectedTable: string | null;
  setSelectedTable: (t: string | null) => void;
  activeSaleId: number | null;
  setActiveSaleId: (id: number | null) => void;
  paymentMethod: "cash" | "credit_card" | "room";
  paymentCurrency: string;
  customExchangeRates: Record<string, string>;
  cashAccounts: Array<{ id: number; account_type: string; account_name: string; currency: string }>;
  selectedCashAccountId: number | null;
  setCompleting: (v: boolean) => void;
  runOkcTransaction: (params: RunOkcTransactionParams) => Promise<boolean>;
  shouldPrintThermalAfterClose: (fiscal: any) => boolean;
  resetTransactionCurrencyState: () => void;
  fetchPendingSales: (isPoll?: boolean) => Promise<void>;
  onSaleComplete?: () => void;
  setLastSaleId: (id: number | null) => void;
  setLastFiscal: (f: any) => void;
  setLastCart: (c: any[]) => void;
  setShowSuccess: (v: boolean) => void;
}

export const usePosSplitPayments = ({
  storeId,
  branding,
  lang,
  isCafeRestaurant,
  baseCurrency,
  cart,
  setCart,
  total,
  selectedTable,
  setSelectedTable,
  activeSaleId,
  setActiveSaleId,
  paymentMethod,
  paymentCurrency,
  customExchangeRates,
  cashAccounts,
  selectedCashAccountId,
  setCompleting,
  runOkcTransaction,
  shouldPrintThermalAfterClose,
  resetTransactionCurrencyState,
  fetchPendingSales,
  onSaleComplete,
  setLastSaleId,
  setLastFiscal,
  setLastCart,
  setShowSuccess,
}: UsePosSplitPaymentsOptions) => {
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitPayments, setSplitPayments] = useState<SplitPaymentRow[]>([]);
  const [splitTab, setSplitTab] = useState<"item_split" | "amount_split">("item_split");
  const [selectedSplitItems, setSelectedSplitItems] = useState<Record<number, number>>({});
  const [partialPayMethod, setPartialPayMethod] = useState<"cash" | "credit_card">("cash");
  const [itemSplitCurrency, setItemSplitCurrency] = useState<string>(baseCurrency);
  const [itemSplitRateInput, setItemSplitRateInput] = useState<string>("");
  const [itemSplitAccountId, setItemSplitAccountId] = useState<number | null>(null);

  const openSplitPaymentModal = () => {
    if (cart.length === 0) return;
    const initCurr =
      paymentMethod === "cash" || paymentMethod === "credit_card"
        ? normalizeCurrencyCode(paymentCurrency || baseCurrency)
        : normalizeCurrencyCode(baseCurrency);
    const initConv = computeCurrencyConversion({
      baseAmount: total,
      baseCurrency,
      paymentCurrency: initCurr,
      rates: branding?.currency_rates,
      customDisplayRate: customExchangeRates[initCurr],
    });
    const convertedTotal = initConv.convertedAmount;
    const half = (Math.floor((convertedTotal / 2) * 100) / 100).toFixed(2);
    const secondHalf = (Math.round((convertedTotal - parseFloat(half)) * 100) / 100).toFixed(2);
    const rateStr = initCurr === normalizeCurrencyCode(baseCurrency) ? "1" : String(initConv.activeDisplayRate);
    const defaultCashAcc =
      cashAccounts.find(
        (a) => a.id === selectedCashAccountId && normalizeCurrencyCode(a.currency || baseCurrency) === initCurr
      ) || cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === initCurr);

    setSplitPayments([
      {
        method: "cash",
        amount: half,
        currency: initCurr,
        exchangeRate: rateStr,
        accountId: defaultCashAcc?.id ?? null,
        accountName: defaultCashAcc?.account_name,
      },
      {
        method: "credit_card",
        amount: secondHalf,
        currency: initCurr,
        exchangeRate: rateStr,
      },
    ]);
    setSelectedSplitItems({});
    setSplitTab(isCafeRestaurant ? "item_split" : "amount_split");
    setPartialPayMethod(paymentMethod === "credit_card" ? "credit_card" : "cash");
    setItemSplitCurrency(initCurr);
    setItemSplitRateInput(customExchangeRates[initCurr] ?? "");
    setItemSplitAccountId(defaultCashAcc?.id ?? null);
    setShowSplitModal(true);
  };

  const buildNormalizedSplitPayments = (targetBaseTotal?: number) => {
    const rows = splitPayments
      .map((p) => {
        const rawAmt = parseFloat(p.amount) || 0;
        const curr = normalizeCurrencyCode(p.currency || baseCurrency);
        const rowConv = computeCurrencyConversion({
          baseAmount: 1,
          baseCurrency,
          paymentCurrency: curr,
          rates: branding?.currency_rates,
          customDisplayRate: p.exchangeRate,
        });
        const rate = rowConv.accountingBasePerPay;
        const baseAmount = Math.round(rawAmt * rate * 100) / 100;
        const acc =
          p.method === "cash"
            ? cashAccounts.find(
                (a) => a.id === p.accountId && normalizeCurrencyCode(a.currency || baseCurrency) === curr
              ) ||
              cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === curr) ||
              null
            : null;
        return {
          method: p.method,
          amount: rawAmt,
          currency: curr,
          exchangeRate: rate,
          baseAmount,
          accountId: acc?.id ?? null,
          accountName: acc?.account_name ?? p.accountName ?? null,
        };
      })
      .filter((r) => r.amount > 0);

    // Absorb tiny foreign-currency rounding cents into the last row's baseAmount when closing full bill
    if (targetBaseTotal !== undefined && rows.length > 0) {
      const sumBase = rows.reduce((s, r) => s + r.baseAmount, 0);
      const diff = Math.round((targetBaseTotal - sumBase) * 100) / 100;
      if (Math.abs(diff) > 0 && Math.abs(diff) <= 1) {
        rows[rows.length - 1].baseAmount = Math.round((rows[rows.length - 1].baseAmount + diff) * 100) / 100;
      }
    }
    return rows;
  };

  const handlePartialItemPayment = async () => {
    if (cart.length === 0) return;

    const paidItems: any[] = [];
    const remainingItems: any[] = [];

    cart.forEach((item, index) => {
      const payQty = selectedSplitItems[index] || 0;
      if (payQty > 0) {
        paidItems.push({
          ...item,
          id: item.id,
          product_id: item.id,
          quantity: payQty,
          name: item.note ? `${item.name} (${item.note})` : item.name,
          price: parseFloat(item.price) || 0,
        });
      }
      const remQty = item.quantity - payQty;
      if (remQty > 0) {
        remainingItems.push({
          ...item,
          quantity: remQty,
        });
      }
    });

    const paidTotal = paidItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const remainingTotal = remainingItems.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);

    if (paidItems.length === 0 || paidTotal <= 0) {
      toast.error(
        lang === "tr" ? "Lütfen ödenecek en az 1 ürün ve adet seçin!" : "Please select at least 1 item to pay!"
      );
      return;
    }

    try {
      setCompleting(true);

      const effItemCurr =
        partialPayMethod === "cash" || partialPayMethod === "credit_card"
          ? normalizeCurrencyCode(itemSplitCurrency || baseCurrency)
          : baseCurrency;
      const itemConv = computeCurrencyConversion({
        baseAmount: paidTotal,
        baseCurrency,
        paymentCurrency: effItemCurr,
        rates: branding?.currency_rates,
        customDisplayRate: itemSplitRateInput,
      });
      const effItemRate = itemConv.accountingBasePerPay;
      const effItemNetAmount = itemConv.convertedAmount;
      const matchedItemCashAcc =
        partialPayMethod === "cash"
          ? cashAccounts.find(
              (a) => a.id === itemSplitAccountId && normalizeCurrencyCode(a.currency || baseCurrency) === effItemCurr
            ) ||
            cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === effItemCurr) ||
            null
          : null;
      const partialReceiptLabel =
        partialPayMethod === "cash"
          ? effItemCurr !== baseCurrency
            ? `NAKİT (${effItemNetAmount.toFixed(2)} ${getCurrencySymbol(effItemCurr)} @ ${itemConv.activeDisplayRate})`
            : "NAKİT"
          : effItemCurr !== baseCurrency
          ? `KREDİ KARTI (${effItemNetAmount.toFixed(2)} ${getCurrencySymbol(effItemCurr)} @ ${itemConv.activeDisplayRate})`
          : "KREDİ KARTI";

      await runOkcTransaction({
        command: "PARTIAL_PAYMENT",
        items: paidItems,
        payments: [{ method: partialPayMethod, amount: paidTotal }],
        totalAmount: paidTotal,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          const resCreate = await api.createPosSale(
            {
              items: paidItems,
              total: paidTotal,
              paymentMethod: partialPayMethod,
              paymentCurrency: effItemCurr,
              paymentExchangeRate: effItemRate,
              paymentAmount: effItemNetAmount,
              financialAccountId: matchedItemCashAcc?.id || null,
              financialAccountName: matchedItemCashAcc?.account_name || null,
              clientTxId,
              fiscal: fiscalResult,
              customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : "Parçalı Satış",
              notes: selectedTable ? `${selectedTable} Alman Usulü / Parçalı Ödeme` : "Parçalı POS Satışı",
              currency: baseCurrency,
              exchangeRate: 1,
            },
            storeId
          );

          if (!resCreate?.success) {
            throw new Error(resCreate?.error || "Kısmi ödeme kaydedilemedi.");
          }

          if (shouldPrintThermalAfterClose(resCreate.fiscal || fiscalResult)) {
            printThermalReceipt({
              ...extractReceiptBrandingOptions(branding),
              title: "PARÇALI ÖDEME FİŞİ",
              tableNo: selectedTable || "Hızlı Kasa",
              saleId: resCreate.saleId,
              items: paidItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
              totalAmount: paidTotal,
              paymentMethod: partialReceiptLabel,
              fiscalInfo: resCreate.fiscal || fiscalResult,
              notes:
                remainingItems.length > 0
                  ? `Masada Kalan Adisyon Tutarı: ${remainingTotal.toFixed(2)} ₺`
                  : "Adisyon Tamamen Kapatıldı",
            });
          }

          if (remainingItems.length > 0) {
            if (activeSaleId !== null) {
              await api.updatePendingSale(
                activeSaleId,
                {
                  items: remainingItems.map((item) => ({
                    id: item.id,
                    name: item.name,
                    quantity: item.quantity,
                    price: parseFloat(item.price) || 0,
                    barcode: item.barcode || "",
                  })),
                  total: remainingTotal,
                  customerName: selectedTable,
                },
                storeId
              );
            } else if (selectedTable !== null) {
              const resPending = await api.createPosSale(
                {
                  items: remainingItems,
                  total: remainingTotal,
                  paymentMethod: "cash",
                  customerName: selectedTable,
                  notes: `${selectedTable} Adisyonu (Parçalı Ödeme Sonrası)`,
                  currency: baseCurrency,
                  exchangeRate: 1,
                  status: "pending",
                },
                storeId
              );

              if (resPending.success && resPending.saleId) {
                setActiveSaleId(resPending.saleId);
              }
            }

            setCart(remainingItems);
            toast.success(
              lang === "tr"
                ? `✅ ${paidTotal.toFixed(2)} ₺ kısmi ödeme alındı! Adisyon ${remainingTotal.toFixed(2)} ₺ tutarla AÇIK tutuluyor.`
                : `✅ ${paidTotal.toFixed(2)} ₺ paid! Table remains open with ${remainingTotal.toFixed(2)} ₺ remaining.`
            );
          } else {
            if (activeSaleId !== null) {
              await api.completeSale(
                activeSaleId,
                {
                  paymentMethod: partialPayMethod,
                  paymentCurrency: effItemCurr,
                  paymentExchangeRate: effItemRate,
                  paymentAmount: effItemNetAmount,
                  financialAccountId: matchedItemCashAcc?.id || null,
                  financialAccountName: matchedItemCashAcc?.account_name || null,
                  clientTxId,
                  fiscal: fiscalResult,
                  items: paidItems,
                },
                storeId
              );
            }
            if (selectedTable && storeId) {
              clearStoredTableNickname(storeId, selectedTable);
            }
            setCart([]);
            resetTransactionCurrencyState();
            setActiveSaleId(null);
            setSelectedTable(null);
            toast.success(
              lang === "tr"
                ? "🎉 Masanın tüm hesabı ödendi ve adisyon kapatıldı!"
                : "🎉 All items paid and table adisyon is closed!"
            );
          }

          setShowSplitModal(false);
          fetchPendingSales();
          if (onSaleComplete) onSaleComplete();
        },
      });
    } catch (err: any) {
      toast.error(err.message || "İşlem sırasında bir hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handlePartialAmountPayment = async (amountToPay: number) => {
    if (amountToPay <= 0 || amountToPay >= total) return;
    const remainingAmount = Math.round((total - amountToPay) * 100) / 100;

    try {
      setCompleting(true);

      const normalizedRows = buildNormalizedSplitPayments();
      const singleRow = normalizedRows.length === 1 ? normalizedRows[0] : null;
      const effectiveMethod = singleRow
        ? singleRow.method
        : normalizedRows.length > 1
        ? "multiple"
        : partialPayMethod;
      const okcPayments =
        normalizedRows.length > 0
          ? normalizedRows.map((r) => ({ method: r.method, amount: r.baseAmount }))
          : [{ method: partialPayMethod, amount: amountToPay }];

      const partialItem = {
        name: `${selectedTable || "Masa"} Parçalı Tahsilat`,
        quantity: 1,
        price: amountToPay,
        tax_rate: Number(branding?.default_tax_rate ?? 10),
      };

      await runOkcTransaction({
        command: "PARTIAL_PAYMENT",
        items: [partialItem],
        payments: okcPayments,
        totalAmount: amountToPay,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          let createdSaleId: number | null = null;
          let finalFiscal = fiscalResult;

          if (normalizedRows.length > 1) {
            const resPending = await api.createPosSale(
              {
                items: [partialItem],
                total: amountToPay,
                paymentMethod: "multiple",
                customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : "Parçalı Satış",
                notes: selectedTable ? `${selectedTable} Parçalı Tutar Tahsilatı` : "Parçalı Tutar Ödemesi",
                currency: baseCurrency,
                exchangeRate: 1,
                status: "pending",
              },
              storeId
            );
            if (!resPending?.success || !resPending.saleId) {
              throw new Error(resPending?.error || "Kısmi ödeme kaydedilemedi.");
            }
            const resComplete = await api.completeSale(
              resPending.saleId,
              {
                paymentMethod: "multiple",
                payments: normalizedRows,
                clientTxId,
                fiscal: fiscalResult,
              },
              storeId
            );
            if (!resComplete?.success) {
              throw new Error(resComplete?.error || "Kısmi ödeme tamamlanamadı.");
            }
            createdSaleId = resPending.saleId;
            finalFiscal = resComplete.fiscal || fiscalResult;
          } else {
            const resCreate = await api.createPosSale(
              {
                items: [partialItem],
                total: amountToPay,
                paymentMethod: effectiveMethod,
                paymentCurrency: singleRow?.currency || baseCurrency,
                paymentExchangeRate: singleRow?.exchangeRate || 1,
                paymentAmount: singleRow?.amount || amountToPay,
                financialAccountId: singleRow?.accountId || null,
                financialAccountName: singleRow?.accountName || null,
                clientTxId,
                fiscal: fiscalResult,
                customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : "Parçalı Satış",
                notes: selectedTable ? `${selectedTable} Parçalı Tutar Tahsilatı` : "Parçalı Tutar Ödemesi",
                currency: baseCurrency,
                exchangeRate: 1,
              },
              storeId
            );
            if (!resCreate?.success) {
              throw new Error(resCreate?.error || "Kısmi ödeme kaydedilemedi.");
            }
            createdSaleId = resCreate.saleId;
            finalFiscal = resCreate.fiscal || fiscalResult;
          }

          if (shouldPrintThermalAfterClose(finalFiscal)) {
            const payLabel = singleRow
              ? singleRow.method === "cash"
                ? singleRow.currency !== baseCurrency
                  ? `NAKİT (${singleRow.amount.toFixed(2)} ${getCurrencySymbol(singleRow.currency)} @ ${singleRow.exchangeRate})`
                  : "NAKİT"
                : "KREDİ KARTI"
              : "PARÇALI ÖDEME";
            printThermalReceipt({
              ...extractReceiptBrandingOptions(branding),
              title: "PARÇALI ÖDEME FİŞİ",
              tableNo: selectedTable || "Hızlı Kasa",
              saleId: createdSaleId || undefined,
              items: [{ name: "Adisyondan Kısmi Tahsilat", quantity: 1, price: amountToPay }],
              totalAmount: amountToPay,
              paymentMethod: payLabel,
              fiscalInfo: finalFiscal,
              notes: `Masada Kalan Adisyon Tutarı: ${remainingAmount.toFixed(2)} ₺`,
            });
          }

          if (activeSaleId !== null) {
            await api.updatePendingSale(
              activeSaleId,
              {
                items: cart.map((item) => ({
                  id: item.id,
                  name: item.name,
                  quantity: item.quantity,
                  price: parseFloat(item.price) || 0,
                  barcode: item.barcode || "",
                })),
                total: remainingAmount,
                customerName: selectedTable,
              },
              storeId
            );
          }

          toast.success(
            lang === "tr"
              ? `✅ ${amountToPay.toFixed(2)} ₺ ödeme alındı! Adisyon kalan ${remainingAmount.toFixed(2)} ₺ tutarla AÇIK tutuluyor.`
              : `✅ ${amountToPay.toFixed(2)} ₺ paid! Table remains open with ${remainingAmount.toFixed(2)} ₺ remaining.`
          );

          setShowSplitModal(false);
          fetchPendingSales();
          if (onSaleComplete) onSaleComplete();
        },
      });
    } catch (err: any) {
      toast.error(err.message || "İşlem sırasında hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handleEqualSplit = (parts: number) => {
    if (parts <= 0) return;
    const activeCurr = splitPayments[0]?.currency
      ? normalizeCurrencyCode(splitPayments[0].currency)
      : normalizeCurrencyCode(paymentCurrency || baseCurrency);
    const activeRate = splitPayments[0]?.exchangeRate || customExchangeRates[activeCurr];
    const conv = computeCurrencyConversion({
      baseAmount: total,
      baseCurrency,
      paymentCurrency: activeCurr,
      rates: branding?.currency_rates,
      customDisplayRate: activeRate,
    });
    const convertedTotal = conv.convertedAmount;
    const partAmount = (Math.floor((convertedTotal / parts) * 100) / 100).toFixed(2);
    const rateStr = activeCurr === normalizeCurrencyCode(baseCurrency) ? "1" : String(conv.activeDisplayRate);
    const defaultCashAcc = cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === activeCurr);
    const newPayments: SplitPaymentRow[] = [];
    for (let i = 0; i < parts; i++) {
      const isLast = i === parts - 1;
      const amt = isLast
        ? (Math.round((convertedTotal - parseFloat(partAmount) * (parts - 1)) * 100) / 100).toFixed(2)
        : partAmount;
      const isCash = i % 2 === 0;
      newPayments.push({
        method: isCash ? "cash" : "credit_card",
        amount: amt,
        currency: activeCurr,
        exchangeRate: rateStr,
        accountId: isCash ? defaultCashAcc?.id ?? null : null,
        accountName: isCash ? defaultCashAcc?.account_name : undefined,
      });
    }
    setSplitPayments(newPayments);
  };

  const handleFinalizeSplitSale = async () => {
    try {
      setCompleting(true);

      const payloadPayments = buildNormalizedSplitPayments(total);
      const splitBaseTotal = payloadPayments.reduce((s, p) => s + p.baseAmount, 0) || total;
      const okcPayments = payloadPayments.map((p) => ({
        method: p.method,
        amount: p.baseAmount,
      }));

      const currentCart = cart.map((item) => ({
        ...item,
        name: item.note ? `${item.name} (${item.note})` : item.name,
        price: parseFloat(item.price) || 0,
      }));

      await runOkcTransaction({
        command: "SALE",
        items: currentCart,
        payments: okcPayments,
        totalAmount: splitBaseTotal,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          if (activeSaleId !== null) {
            const res = await api.completeSale(
              activeSaleId,
              {
                paymentMethod: "multiple",
                payments: payloadPayments,
                clientTxId,
                fiscal: fiscalResult,
                items: currentCart.map((item) => ({
                  product_id: item.id,
                  product_name: item.name,
                  unit_price: item.price,
                  quantity: item.quantity,
                })),
              },
              storeId
            );

            if (!res?.success) {
              throw new Error(res?.error || "Adisyon kapatılamadı.");
            }
            if (selectedTable && storeId) {
              clearStoredTableNickname(storeId, selectedTable);
            }
            setLastSaleId(activeSaleId);
            setLastFiscal(res.fiscal || fiscalResult);
            setLastCart(currentCart);
            setShowSuccess(true);
            setCart([]);
            resetTransactionCurrencyState();
            setActiveSaleId(null);
            setSelectedTable(null);
            setShowSplitModal(false);
            fetchPendingSales();
            if (onSaleComplete) onSaleComplete();
          } else {
            const resCreate = await api.createPosSale(
              {
                items: currentCart,
                total: splitBaseTotal,
                paymentMethod: "multiple",
                customerName: selectedTable || "Hızlı Satış",
                notes: selectedTable ? `${selectedTable} Satışı` : "Hızlı POS Modu (Parçalı)",
                currency: baseCurrency,
                exchangeRate: 1,
                status: "pending",
              },
              storeId
            );

            if (resCreate.success && resCreate.saleId) {
              const resComplete = await api.completeSale(
                resCreate.saleId,
                {
                  paymentMethod: "multiple",
                  payments: payloadPayments,
                  clientTxId,
                  fiscal: fiscalResult,
                },
                storeId
              );

              if (!resComplete?.success) {
                throw new Error(resComplete?.error || "Parçalı ödeme tamamlanamadı.");
              }
              if (selectedTable && storeId) {
                clearStoredTableNickname(storeId, selectedTable);
              }
              setLastSaleId(resCreate.saleId);
              setLastFiscal(resComplete.fiscal || fiscalResult);
              setLastCart(currentCart);
              setShowSuccess(true);
              setCart([]);
              resetTransactionCurrencyState();
              setSelectedTable(null);
              setShowSplitModal(false);
              if (onSaleComplete) onSaleComplete();
            }
          }
        },
      });
    } catch (error: any) {
      toast.error(
        error.message ||
          (lang === "tr" ? "Parçalı ödeme tamamlanırken hata oluştu." : "Error completing split payment.")
      );
    } finally {
      setCompleting(false);
    }
  };

  return {
    showSplitModal,
    setShowSplitModal,
    splitPayments,
    setSplitPayments,
    splitTab,
    setSplitTab,
    selectedSplitItems,
    setSelectedSplitItems,
    partialPayMethod,
    setPartialPayMethod,
    itemSplitCurrency,
    setItemSplitCurrency,
    itemSplitRateInput,
    setItemSplitRateInput,
    itemSplitAccountId,
    setItemSplitAccountId,
    openSplitPaymentModal,
    handlePartialItemPayment,
    handlePartialAmountPayment,
    handleEqualSplit,
    handleFinalizeSplitSale,
  };
};
