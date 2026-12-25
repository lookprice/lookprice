import React, { useEffect, useState, useRef, useMemo } from 'react';
import { X, FileDown, Printer, Layers } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'sonner';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../services/api';

import { PurchaseInvoiceDetailsModal } from './dashboard/invoices/purchase/PurchaseInvoiceDetailsModal';
import { SalesInvoiceDetailsModal } from './dashboard/invoices/sales/SalesInvoiceDetailsModal';
import { SalesInvoiceHtmlModal } from './dashboard/invoices/sales/SalesInvoiceHtmlModal';

import {
  MovementFilterType,
  ProductMovement,
  ProductMovementStats,
} from './productMovement/types';
import { ProductMovementKpiAndFilters } from './productMovement/ProductMovementKpiAndFilters';
import { ProductMovementRowsList } from './productMovement/ProductMovementRowsList';
import { ProductMovementPrintableStatement } from './productMovement/ProductMovementPrintableStatement';
import { ProductMovementCorrectionModal } from './productMovement/ProductMovementCorrectionModal';

interface ProductMovementModalProps {
  product: any;
  onClose: () => void;
  branding?: any;
  storeId?: any;
  isOpen?: boolean;
  onStockUpdated?: (newStock: number) => void;
}

export const ProductMovementModal = ({
  product,
  onClose,
  branding,
  storeId,
  onStockUpdated,
}: ProductMovementModalProps) => {
  const { lang } = useLanguage();
  const isTr = lang === 'tr';
  const [movements, setMovements] = useState<ProductMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<MovementFilterType>('all');

  // Invoice view states
  const [loadingInvoiceId, setLoadingInvoiceId] = useState<number | null>(null);
  const [selectedPurchaseInvoice, setSelectedPurchaseInvoice] = useState<any>(null);
  const [showPurchaseDetails, setShowPurchaseDetails] = useState(false);
  const [selectedSalesInvoice, setSelectedSalesInvoice] = useState<any>(null);
  const [showSalesDetails, setShowSalesDetails] = useState(false);

  // HTML e-invoice preview modal state
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [htmlLoading, setHtmlLoading] = useState(false);
  const [showHtmlModal, setShowHtmlModal] = useState(false);

  // Print ref for sales invoice
  const salesInvoiceRef = useRef<HTMLDivElement>(null);
  const handlePrintSales = useReactToPrint({ contentRef: salesInvoiceRef });

  // Print ref for whole movement statement (Ekstre)
  const statementPrintRef = useRef<HTMLDivElement>(null);
  const handlePrintStatement = useReactToPrint({ contentRef: statementPrintRef });

  // Correction / Reversal modal states (Scenario 2 - Accounting Reversal)
  const [correctingMovement, setCorrectingMovement] = useState<ProductMovement | null>(null);
  const [correctionType, setCorrectionType] = useState<'full_reversal' | 'partial_difference'>('full_reversal');
  const [targetQuantity, setTargetQuantity] = useState<string>('');
  const [correctionReason, setCorrectionReason] = useState<string>('');
  const [submittingCorrection, setSubmittingCorrection] = useState<boolean>(false);

  const defaultCurrency = product?.currency || branding?.default_currency || 'TRY';

  const handleConfirmCorrection = async () => {
    if (!correctingMovement) return;
    setSubmittingCorrection(true);
    try {
      const res = await api.post(`/api/store/products/${product.id}/movements/correction`, {
        movement_id: correctingMovement.id,
        correction_type: correctionType,
        target_quantity: correctionType === 'partial_difference' ? parseFloat(targetQuantity) : undefined,
        reason: correctionReason,
        store_id: storeId || (product as any)?.store_id || branding?.id,
      });

      if (res?.error) {
        toast.error(res.error);
        return;
      }

      toast.success(
        isTr
          ? 'Ters kayıt / düzeltme hareketi başarıyla işlendi.'
          : 'Correction reversal recorded successfully.'
      );
      if (res?.new_stock !== undefined) {
        product.stock_quantity = res.new_stock;
        if (onStockUpdated) onStockUpdated(res.new_stock);
      }
      setCorrectingMovement(null);
      setTargetQuantity('');
      setCorrectionReason('');
      fetchMovements();
    } catch (err: any) {
      toast.error(err?.message || (isTr ? 'İşlem başarısız oldu' : 'Action failed'));
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const fetchMovements = () => {
    setLoading(true);
    api
      .get(`/api/store/products/${product.id}/movements`)
      .then((data) => {
        if (Array.isArray(data)) {
          setMovements(data);
          if (data.length > 0) {
            const net = data.reduce((acc: number, m: any) => {
              const q = Number(m.quantity) || 0;
              return acc + (m.type === 'in' ? q : -q);
            }, 0);
            const exactNet = Math.round(net * 10000) / 10000;
            if (Math.abs(Number(product.stock_quantity ?? 0) - exactNet) > 0.0001) {
              product.stock_quantity = exactNet;
              if (onStockUpdated) onStockUpdated(exactNet);
            }
          }
        } else {
          console.error('Expected array but got:', data);
          setMovements([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (product?.id) {
      fetchMovements();
    }
  }, [product?.id]);

  const handleExport = async () => {
    try {
      setExporting(true);
      await api.download(
        `/api/store/products/${product.id}/movements/export?lang=${lang}`,
        `${isTr ? 'urun_ekstresi' : 'product_statement'}_${(product.name || 'product').replace(/\s+/g, '_')}.xlsx`
      );
    } catch (err) {
      console.error(err);
      toast.error(isTr ? 'Dışa aktarma başarısız oldu' : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const getInvoiceDetailsFromMovement = (m: ProductMovement) => {
    let type: 'purchase' | 'sales' | null = m.invoice_type || null;
    let number: string | null = m.invoice_number || null;
    const desc = m.description || '';
    const srcLower = (m.source || '').toLowerCase();

    if (!type) {
      if (
        srcLower === 'purchase_invoice' ||
        srcLower === 'purchase' ||
        /alış faturası|fatura girişi|e-fatura içe|e-fatura detay/i.test(desc)
      ) {
        type = 'purchase';
      } else if (
        srcLower === 'sales_invoice' ||
        srcLower === 'sales' ||
        /satış faturası/i.test(desc) ||
        (['hepsiburada', 'trendyol', 'n11', 'amazon', 'pazarama', 'ciceksepeti'].includes(srcLower) &&
          (m.invoice_id || m.invoice_number))
      ) {
        type = 'sales';
      }
    }

    if (!number) {
      const match = desc.match(/(?:Faturası?|Girişi|Sorgulama|Aktarma|Güncellendi)?:\s*([A-Za-z0-9\-_#]+)/i);
      if (match) {
        number = match[1].trim();
      }
    }

    const hasInvoice = Boolean(
      m.invoice_id || (type && number) || srcLower === 'purchase_invoice' || srcLower === 'sales_invoice'
    );
    return { type, number, hasInvoice };
  };

  const handleViewPurchaseHtml = async (invoiceId: number) => {
    setHtmlLoading(true);
    setShowHtmlModal(true);
    try {
      const res = await api.getPurchaseInvoiceHtml(
        invoiceId,
        selectedPurchaseInvoice?.store_id || storeId || (product as any)?.store_id || branding?.id
      );
      if (res?.html) {
        setHtmlContent(res.html);
      } else {
        toast.error(isTr ? 'Fatura görseli bulunamadı.' : 'Invoice HTML not found.');
        setShowHtmlModal(false);
      }
    } catch (err: any) {
      toast.error(err.message || (isTr ? 'Görsel yüklenemedi' : 'Failed to load preview'));
      setShowHtmlModal(false);
    } finally {
      setHtmlLoading(false);
    }
  };

  const handleOpenInvoice = async (m: ProductMovement) => {
    const { type, number } = getInvoiceDetailsFromMovement(m);
    if (!type && !m.invoice_id) return;
    const targetStoreId = (m as any).store_id || storeId || (product as any)?.store_id || branding?.id;

    setLoadingInvoiceId(m.id);
    try {
      if (type === 'purchase' || (!type && m.source === 'purchase_invoice')) {
        let inv: any = null;
        if (m.invoice_id) {
          try {
            inv = await api.getPurchaseInvoice(m.invoice_id, targetStoreId);
          } catch (e) {
            console.warn('Direct purchase invoice fetch failed, trying search fallback', e);
          }
        }
        if ((!inv || inv.error || !inv.id) && number) {
          const list = await api.getPurchaseInvoices(targetStoreId, number);
          if (Array.isArray(list) && list.length > 0) {
            const match =
              list.find((item: any) => item.invoice_number === number || item.document_number === number) ||
              list[0];
            inv = await api.getPurchaseInvoice(match.id, match.store_id || targetStoreId);
          }
        }

        if (inv && !inv.error && inv.id) {
          setSelectedPurchaseInvoice(inv);
          setShowPurchaseDetails(true);
        } else {
          toast.error(isTr ? 'Alış faturası bulunamadı.' : 'Purchase invoice not found.');
        }
      } else if (type === 'sales' || (!type && m.source === 'sales_invoice')) {
        let inv: any = null;
        if (m.invoice_id) {
          try {
            inv = await api.getSalesInvoice(m.invoice_id, targetStoreId);
          } catch (e) {
            console.warn('Direct sales invoice fetch failed, trying search fallback', e);
          }
        }
        if ((!inv || inv.error || !inv.id) && number) {
          const list = await api.getSalesInvoices(targetStoreId, number);
          if (Array.isArray(list) && list.length > 0) {
            const match =
              list.find((item: any) => item.invoice_number === number || item.document_number === number) ||
              list[0];
            inv = await api.getSalesInvoice(match.id, match.store_id || targetStoreId);
          }
        }

        if (inv && !inv.error && inv.id) {
          setSelectedSalesInvoice(inv);
          setShowSalesDetails(true);
        } else {
          toast.error(isTr ? 'Satış faturası bulunamadı.' : 'Sales invoice not found.');
        }
      }
    } catch (err: any) {
      console.error('Open invoice error:', err);
      toast.error(err.message || (isTr ? 'Fatura açılırken hata oluştu.' : 'Failed to load invoice.'));
    } finally {
      setLoadingInvoiceId(null);
    }
  };

  // Calculations for summary stats (currency-safe + chronological running balance per row)
  const stats = useMemo<ProductMovementStats>(() => {
    let totalInQty = 0;
    let totalOutQty = 0;
    let purchaseQty = 0;
    let otherInQty = 0;
    let salesQty = 0;
    let otherOutQty = 0;
    let inCount = 0;
    let outCount = 0;
    const inByCurrency: Record<string, number> = {};
    const outByCurrency: Record<string, number> = {};
    let purchaseCount = 0;
    let salesCount = 0;
    let posCount = 0;
    let otherCount = 0;

    // Chronological running balance (oldest -> newest, tie-break by id ASC)
    const chronological = [...movements].sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      if (ta !== tb) return ta - tb;
      return Number(a.id || 0) - Number(b.id || 0);
    });
    const runningBalances: Record<number, number> = {};
    let runningAcc = 0;
    for (const m of chronological) {
      const q = Number(m.quantity) || 0;
      runningAcc = Math.round((runningAcc + (m.type === 'in' ? q : -q)) * 10000) / 10000;
      runningBalances[m.id] = runningAcc;
    }

    movements.forEach((m) => {
      const qty = Number(m.quantity) || 0;
      const price = Number(m.unit_price) || 0;
      const amount = qty * price;
      const movCurrency = String(
        m.currency || product?.cost_currency || product?.currency || branding?.default_currency || 'TRY'
      ).toUpperCase();

      const srcLower = (m.source || '').toLowerCase();
      const isReversal = Boolean(
        m.reference_movement_id || /ters kay[ıi]t|d[üu]zeltme fark/i.test(m.description || '')
      );
      const isPurchase =
        !isReversal &&
        (srcLower === 'purchase_invoice' || m.invoice_type === 'purchase' || srcLower === 'purchase');
      const isSales =
        !isReversal &&
        (srcLower === 'sales_invoice' ||
          m.invoice_type === 'sales' ||
          srcLower === 'sales' ||
          srcLower === 'web_sale' ||
          ['hepsiburada', 'trendyol', 'n11', 'amazon', 'pazarama', 'ciceksepeti'].includes(srcLower));
      const isPos =
        !isReversal &&
        (srcLower === 'pos_sale' ||
          srcLower === 'pos' ||
          (srcLower === 'sale' && !m.invoice_id && m.invoice_type !== 'sales'));

      if (m.type === 'in') {
        totalInQty = Math.round((totalInQty + qty) * 10000) / 10000;
        inCount++;
        if (isPurchase) purchaseQty = Math.round((purchaseQty + qty) * 10000) / 10000;
        else otherInQty = Math.round((otherInQty + qty) * 10000) / 10000;
        if (amount > 0) {
          inByCurrency[movCurrency] = (inByCurrency[movCurrency] || 0) + amount;
        }
      } else {
        totalOutQty = Math.round((totalOutQty + qty) * 10000) / 10000;
        outCount++;
        if (isSales || isPos) salesQty = Math.round((salesQty + qty) * 10000) / 10000;
        else otherOutQty = Math.round((otherOutQty + qty) * 10000) / 10000;
        if (amount > 0) {
          outByCurrency[movCurrency] = (outByCurrency[movCurrency] || 0) + amount;
        }
      }

      if (isPurchase) {
        purchaseCount++;
      } else if (isSales) {
        salesCount++;
      } else if (isPos) {
        posCount++;
      } else {
        otherCount++;
      }
    });

    const netStock = Math.round((totalInQty - totalOutQty) * 10000) / 10000;
    const storeDefCurr = String(branding?.default_currency || 'TRY').toUpperCase();
    const rawRates =
      branding?.currency_rates && typeof branding.currency_rates === 'object' ? branding.currency_rates : {};

    const convertMapToTarget = (byCur: Record<string, number>, targetCur: string): number | null => {
      const entries = Object.entries(byCur);
      if (entries.length === 0) return 0;
      let total = 0;
      const targetTry = targetCur === 'TRY' ? 1 : Number(rawRates[targetCur]);
      if (!(targetTry > 0)) return null;
      for (const [cur, val] of entries) {
        if (cur === targetCur) {
          total += val;
        } else {
          const srcTry = cur === 'TRY' ? 1 : Number(rawRates[cur]);
          if (!(srcTry > 0)) return null;
          total += val * (srcTry / targetTry);
        }
      }
      return total;
    };

    const inCurrencies = Object.keys(inByCurrency);
    const outCurrencies = Object.keys(outByCurrency);
    const inCurrency =
      inCurrencies.length === 1 ? inCurrencies[0] : product?.cost_currency || product?.currency || storeDefCurr;
    const outCurrency =
      outCurrencies.length === 1 ? outCurrencies[0] : product?.currency || storeDefCurr;

    const totalInAmount =
      inCurrencies.length === 1
        ? inByCurrency[inCurrencies[0]]
        : convertMapToTarget(inByCurrency, storeDefCurr) ?? 0;
    const totalOutAmount =
      outCurrencies.length === 1
        ? outByCurrency[outCurrencies[0]]
        : convertMapToTarget(outByCurrency, storeDefCurr) ?? 0;

    return {
      totalInQty,
      totalInAmount,
      totalOutQty,
      totalOutAmount,
      purchaseQty,
      otherInQty,
      salesQty,
      otherOutQty,
      inCount,
      outCount,
      runningBalances,
      inByCurrency,
      outByCurrency,
      inConvertedDefault: inCurrencies.length > 1 ? convertMapToTarget(inByCurrency, storeDefCurr) : null,
      outConvertedDefault: outCurrencies.length > 1 ? convertMapToTarget(outByCurrency, storeDefCurr) : null,
      storeDefCurr,
      inCurrency,
      outCurrency,
      netStock,
      purchaseCount,
      salesCount,
      posCount,
      otherCount,
      totalCount: movements.length,
    };
  }, [movements, product, branding]);

  // Filtered movements
  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const srcLower = (m.source || '').toLowerCase();
      const isReversal = Boolean(
        m.reference_movement_id || /ters kay[ıi]t|d[üu]zeltme fark/i.test(m.description || '')
      );
      const isPurchase =
        !isReversal &&
        (srcLower === 'purchase_invoice' || m.invoice_type === 'purchase' || srcLower === 'purchase');
      const isSales =
        !isReversal &&
        (srcLower === 'sales_invoice' ||
          m.invoice_type === 'sales' ||
          srcLower === 'sales' ||
          srcLower === 'web_sale' ||
          ['hepsiburada', 'trendyol', 'n11', 'amazon', 'pazarama', 'ciceksepeti'].includes(srcLower));
      const isPos =
        !isReversal &&
        (srcLower === 'pos_sale' ||
          srcLower === 'pos' ||
          (srcLower === 'sale' && !m.invoice_id && m.invoice_type !== 'sales'));

      // Type Filter
      if (selectedFilter === 'purchase') {
        if (!isPurchase) return false;
      } else if (selectedFilter === 'sales') {
        if (!isSales) return false;
      } else if (selectedFilter === 'pos') {
        if (!isPos) return false;
      } else if (selectedFilter === 'other') {
        if (isPurchase || isSales || isPos) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const desc = (m.description || '').toLowerCase();
        const cust = (m.customer_info || '').toLowerCase();
        const invNum = (m.invoice_number || '').toLowerCase();
        const src = (m.source || '').toLowerCase();
        if (!desc.includes(q) && !cust.includes(q) && !invNum.includes(q) && !src.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [movements, selectedFilter, searchQuery]);

  const formatCurrency = (val: number, cur = defaultCurrency) => {
    return `${Number(val || 0).toLocaleString(isTr ? 'tr-TR' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${cur}`;
  };

  const formatSourceBadge = (source: string, type: string, description?: string, refId?: number | null) => {
    if (refId || (description && /ters kay[ıi]t|d[üu]zeltme fark/i.test(description))) {
      return {
        label: isTr ? 'Düzeltme & Ters Kayıt' : 'Correction / Reversal',
        color: 'bg-purple-100 text-purple-800 border-purple-200',
      };
    }
    const srcLower = (source || '').toLowerCase();
    switch (srcLower) {
      case 'purchase_invoice':
      case 'purchase':
        return {
          label: isTr ? 'Alış Faturası' : 'Purchase Invoice',
          color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        };
      case 'sales_invoice':
      case 'sales':
        return {
          label: isTr ? 'Satış Faturası' : 'Sales Invoice',
          color: 'bg-blue-100 text-blue-800 border-blue-200',
        };
      case 'pos_sale':
      case 'pos':
      case 'sale':
        return {
          label: isTr ? 'POS / Kasa Satışı' : 'POS Sale',
          color: 'bg-violet-100 text-violet-800 border-violet-200',
        };
      case 'web_sale':
        return {
          label: isTr ? 'E-Ticaret / Web Satışı' : 'Web Sale',
          color: 'bg-sky-100 text-sky-800 border-sky-200',
        };
      case 'initial_stock':
        return {
          label: isTr ? 'Dönem Başı Mal Mevcudu' : 'Opening Stock',
          color: 'bg-amber-100 text-amber-800 border-amber-200',
        };
      case 'manual_adjustment':
      case 'stock_revision_virman':
        return {
          label: isTr ? 'Stok Hareket Virmanı' : 'Stock Revision Virman',
          color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        };
      default:
        if (['hepsiburada', 'trendyol', 'n11', 'amazon', 'pazarama', 'ciceksepeti'].includes(srcLower)) {
          return {
            label: `Pazaryeri (${srcLower.toUpperCase()})`,
            color: 'bg-orange-100 text-orange-800 border-orange-200',
          };
        }
        return {
          label: type === 'in' ? (isTr ? 'Stok Girişi' : 'Stock In') : isTr ? 'Stok Çıkışı' : 'Stock Out',
          color:
            type === 'in'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200',
        };
    }
  };

  const handleStartCorrection = (m: ProductMovement) => {
    setCorrectingMovement(m);
    setCorrectionType('full_reversal');
    setTargetQuantity(String(m.quantity || ''));
    setCorrectionReason('');
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
        <div className="bg-white rounded-none sm:rounded-2xl shadow-2xl w-full max-w-6xl xl:max-w-7xl h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden border border-slate-200">
          {/* HEADER */}
          <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                <Layers className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs sm:text-sm font-medium uppercase tracking-wide text-white truncate">
                    {isTr ? 'Ürün Ekstresi' : 'Product Statement'}
                  </h2>
                  <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                    #{product.id}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5 truncate">
                  <span className="font-medium text-white truncate max-w-md sm:max-w-xl">
                    {product.name}
                  </span>
                  {product.barcode && (
                    <span className="font-mono bg-slate-800 px-1.5 py-0.2 rounded text-slate-300 text-[10px] hidden sm:inline border border-slate-700">
                      {product.barcode}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handlePrintStatement}
                disabled={movements.length === 0}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg transition-all text-xs font-medium border border-slate-700 disabled:opacity-40 cursor-pointer"
                title={isTr ? 'Yazdır / PDF Ekstre' : 'Print Statement'}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{isTr ? 'Yazdır' : 'Print'}</span>
              </button>

              <button
                type="button"
                onClick={handleExport}
                disabled={exporting || movements.length === 0}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all text-xs font-medium shadow-2xs disabled:opacity-40 cursor-pointer"
                title={isTr ? 'Excel Olarak İndir' : 'Export Excel'}
              >
                <FileDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{exporting ? '...' : 'Excel'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-300 hover:text-white cursor-pointer ml-1"
                title={isTr ? 'Kapat' : 'Close'}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <ProductMovementKpiAndFilters
            product={product}
            stats={stats}
            isTr={isTr}
            selectedFilter={selectedFilter}
            onSelectFilter={setSelectedFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            formatCurrency={formatCurrency}
          />

          <ProductMovementRowsList
            loading={loading}
            movements={movements}
            filteredMovements={filteredMovements}
            runningBalances={stats.runningBalances}
            product={product}
            isTr={isTr}
            searchQuery={searchQuery}
            selectedFilter={selectedFilter}
            loadingInvoiceId={loadingInvoiceId}
            getInvoiceDetailsFromMovement={getInvoiceDetailsFromMovement}
            formatSourceBadge={formatSourceBadge}
            formatCurrency={formatCurrency}
            onOpenInvoice={handleOpenInvoice}
            onViewPurchaseHtml={handleViewPurchaseHtml}
            onStartCorrection={handleStartCorrection}
          />

          {/* FOOTER */}
          <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span className="font-medium">
              {isTr ? 'Gösterilen Hareket:' : 'Shown Movements:'}{' '}
              <strong className="text-slate-800">{filteredMovements.length}</strong> / {movements.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-medium transition-all cursor-pointer"
            >
              {isTr ? 'Kapat' : 'Close'}
            </button>
          </div>
        </div>
      </div>

      <ProductMovementPrintableStatement
        statementPrintRef={statementPrintRef}
        branding={branding}
        product={product}
        movements={movements}
        stats={stats}
        isTr={isTr}
        formatCurrency={formatCurrency}
      />

      {/* Purchase Invoice Details Modal */}
      <PurchaseInvoiceDetailsModal
        isOpen={showPurchaseDetails}
        onClose={() => setShowPurchaseDetails(false)}
        invoice={selectedPurchaseInvoice}
        isTr={isTr}
        handleViewHtml={handleViewPurchaseHtml}
      />

      {/* Sales Invoice Details Modal */}
      <SalesInvoiceDetailsModal
        isOpen={showSalesDetails}
        onClose={() => setShowSalesDetails(false)}
        invoice={selectedSalesInvoice}
        isTr={isTr}
        invoiceRef={salesInvoiceRef}
        handlePrint={handlePrintSales}
      />

      {/* E-Invoice HTML Preview Modal */}
      <SalesInvoiceHtmlModal
        isOpen={showHtmlModal}
        onClose={() => setShowHtmlModal(false)}
        htmlContent={htmlContent}
        htmlLoading={htmlLoading}
        isTr={isTr}
      />

      <ProductMovementCorrectionModal
        correctingMovement={correctingMovement}
        product={product}
        isTr={isTr}
        correctionType={correctionType}
        onChangeCorrectionType={setCorrectionType}
        targetQuantity={targetQuantity}
        onChangeTargetQuantity={setTargetQuantity}
        correctionReason={correctionReason}
        onChangeCorrectionReason={setCorrectionReason}
        submittingCorrection={submittingCorrection}
        onClose={() => setCorrectingMovement(null)}
        onConfirm={handleConfirmCorrection}
      />
    </>
  );
};

export default ProductMovementModal;
