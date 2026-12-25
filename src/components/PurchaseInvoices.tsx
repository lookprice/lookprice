import { toast } from "sonner";
import React, { useState, useEffect, useDeferredValue, useMemo, useRef } from "react";
import { 
  Plus, 
  Search, 
  FileDown, 
  Calendar, 
  FileSpreadsheet, 
  FileText, 
  CloudDownload, 
  Printer, 
  Loader2,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Receipt,
  Maximize2,
  Minimize2,
  Percent,
  ChevronDown,
  Layers,
  Check,
  Tag,
  XCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { normalizeSearch, matchesInvoiceSearch, matchProductSearch } from "../lib/searchUtils";
import { formatDateTR, formatFileDateTR } from "../utils/formatUtils";
// import * as XLSX from 'xlsx';
// import jsPDF from 'jspdf';
// import autoTable from 'jspdf-autotable';

import { PurchaseInvoiceStats } from "./dashboard/invoices/purchase/PurchaseInvoiceStats";
import { PurchaseInvoiceTable } from "./dashboard/invoices/purchase/PurchaseInvoiceTable";
import { PurchaseInvoiceFormModal } from "./dashboard/invoices/purchase/PurchaseInvoiceFormModal";
import { PurchaseInvoiceDetailsModal } from "./dashboard/invoices/purchase/PurchaseInvoiceDetailsModal";
import { PurchaseInvoiceApprovalModal, ExpenseCenterOption } from "./dashboard/invoices/purchase/PurchaseInvoiceApprovalModal";
import { QuickProductModal } from "./dashboard/invoices/sales/QuickProductModal";
import { QuickCariModal } from "./dashboard/invoices/sales/QuickCariModal";
import { calculateInvoiceTotals, resolvePurchaseItemEditUnitPrice, resolvePurchaseItemLineTotal } from "../lib/invoiceUtils";
import { resolveDomainId } from "../utils/sectorCapability";
import {
  deriveConversionFactor,
  extractPackMultiplierFromName,
  formatCleanNumber,
  getExactPhysicalConversionFactor,
  normalizeUnitLabel,
  parseDecimalInput,
} from "../utils/purchaseUnitConversion";

const DEFAULT_EXPENSE_CENTERS_FALLBACK: ExpenseCenterOption[] = [
  { key: "showroom", name: "Showroom" },
  { key: "service", name: "Servis / Atölye" },
  { key: "office", name: "Ofis / İdari" },
  { key: "marketing", name: "Pazarlama / Reklam" },
  { key: "personnel", name: "Personel" },
  { key: "other", name: "Diğer" },
];

export default function PurchaseInvoices({ storeId: initialStoreId, currentStoreId, role, lang, api, branding, onSave, onEditProduct, companies: propCompanies, onViewTransactions, initialFilter, onClearInitialFilter, isViewer = false }: any) {
  const storeId = initialStoreId || currentStoreId;
  const isTr = lang === 'tr';
  const domainId = resolveDomainId(branding);
  const isCafeRestaurant =
    domainId === 'HORECA' ||
    domainId === 'HOTEL' ||
    branding?.store_type === 'cafe_restaurant' ||
    branding?.page_layout_settings?.sector === 'cafe_restaurant';

  const [invoices, setInvoices] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [isHtmlFullscreen, setIsHtmlFullscreen] = useState(false);
  const [selectedHtml, setSelectedHtml] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [search, setSearch] = useState(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const urlQ = url.searchParams.get('q') || url.searchParams.get('search');
      if (urlQ) return urlQ;
      const saved = localStorage.getItem(`purchase_search_${storeId || 'default'}`);
      if (saved) return saved;
    }
    return "";
  });
  const [activeSearch, setActiveSearch] = useState(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const urlQ = url.searchParams.get('q') || url.searchParams.get('search');
      if (urlQ) return urlQ;
      const saved = localStorage.getItem(`purchase_search_${storeId || 'default'}`);
      if (saved) return saved;
    }
    return "";
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (search) {
        localStorage.setItem(`purchase_search_${storeId || 'default'}`, search);
      } else {
        localStorage.removeItem(`purchase_search_${storeId || 'default'}`);
      }
    }
  }, [search, storeId]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isBulkPrinting, setIsBulkPrinting] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() - 1, 1).toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  });

  const [page, setPage] = useState(1);
  const itemsPerPage = 15;

  const [showStats, setShowStats] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target as Node)) {
        setStatusDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [expenseCenters, setExpenseCenters] = useState<ExpenseCenterOption[]>(DEFAULT_EXPENSE_CENTERS_FALLBACK);
  const [selectedExpenseCenter, setSelectedExpenseCenter] = useState<string>('all');
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalInvoice, setApprovalInvoice] = useState<any>(null);

  const [cancelTargetInvoice, setCancelTargetInvoice] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [isCancellingInvoice, setIsCancellingInvoice] = useState<boolean>(false);

  const isCancelledPurchaseInvoice = (inv: any) => {
    const st = String(inv?.status || '').trim().toLowerCase();
    const opSt = String(inv?.operator_status || '').trim().toLowerCase();
    return ['cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi'].includes(st) || opSt === 'cancelled';
  };

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'operator_pending' | 'backdated_carryover' | 'approved' | 'expense' | 'reserved' | 'cancelled'>(() => {
    if (initialFilter && ['pending', 'operator_pending', 'backdated_carryover', 'approved', 'expense', 'reserved', 'cancelled'].includes(initialFilter)) {
      return initialFilter;
    }
    return 'all';
  });

  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(() => {
    if (initialFilter && ['pending', 'operator_pending', 'backdated_carryover', 'approved', 'expense', 'reserved', 'cancelled'].includes(initialFilter)) {
      return [initialFilter];
    }
    return [];
  });

  useEffect(() => {
    if (initialFilter && ['all', 'pending', 'operator_pending', 'backdated_carryover', 'approved', 'expense', 'reserved', 'cancelled'].includes(initialFilter)) {
      setStatusFilter(initialFilter);
      setSelectedStatuses(initialFilter === 'all' ? [] : [initialFilter]);
    }
  }, [initialFilter]);

  const toggleStatusSelection = (statusKey: string) => {
    if (statusKey === 'all') {
      setSelectedStatuses([]);
      setStatusFilter('all');
      if (onClearInitialFilter) onClearInitialFilter();
      setPage(1);
      return;
    }
    setSelectedStatuses((prev) => {
      const exists = prev.includes(statusKey);
      const next = exists ? prev.filter((k) => k !== statusKey) : [...prev, statusKey];
      setStatusFilter(next.length === 1 ? (next[0] as any) : 'all');
      return next;
    });
    setPage(1);
  };

  const filteredInvoices = useMemo(() => {
    if (!Array.isArray(invoices)) return [];
    return invoices.filter((inv: any) => {
      const cancelled = isCancelledPurchaseInvoice(inv);
      if (selectedStatuses.length > 0) {
        const matchesSelected = selectedStatuses.some((st) => {
          if (st === 'cancelled') return cancelled;
          if (cancelled) return false;
          if (st === 'pending') return inv.status === 'pending' || inv.operator_status === 'pending';
          if (st === 'operator_pending') return inv.operator_status === 'pending';
          if (st === 'backdated_carryover') return Boolean(inv.is_out_of_sequence || inv.is_prev_month_carryover);
          if (st === 'approved') return (inv.status === 'approved' || inv.status === 'completed') && inv.operator_status !== 'pending';
          if (st === 'expense') return inv.is_expense === true;
          if (st === 'reserved') return Boolean(inv.has_reserved_items || Number(inv.total_reserved_qty || 0) > 0);
          return true;
        });
        if (!matchesSelected) return false;
      } else if (statusFilter !== 'all') {
        if (statusFilter === 'cancelled' && !cancelled) return false;
        if (statusFilter !== 'cancelled' && cancelled) return false;
        if (statusFilter === 'pending' && inv.status !== 'pending' && inv.operator_status !== 'pending') return false;
        if (statusFilter === 'operator_pending' && inv.operator_status !== 'pending') return false;
        if (statusFilter === 'backdated_carryover' && !Boolean(inv.is_out_of_sequence || inv.is_prev_month_carryover)) return false;
        if (statusFilter === 'approved' && !((inv.status === 'approved' || inv.status === 'completed') && inv.operator_status !== 'pending')) return false;
        if (statusFilter === 'expense' && inv.is_expense !== true) return false;
        if (statusFilter === 'reserved' && !Boolean(inv.has_reserved_items || Number(inv.total_reserved_qty || 0) > 0)) return false;
      }

      if (selectedExpenseCenter !== 'all') {
        if (inv.expense_center !== selectedExpenseCenter) return false;
      }

      // Real-time client-side comprehensive search across all invoice fields & line items
      const query = (search || activeSearch || "").trim();
      if (query && !matchesInvoiceSearch(inv, query)) {
        return false;
      }

      return true;
    });
  }, [invoices, selectedStatuses, statusFilter, selectedExpenseCenter, search, activeSearch]);

  const totalFilteredPages = Math.max(1, Math.ceil(filteredInvoices.length / itemsPerPage));
  const safePage = Math.min(page, totalFilteredPages);

  const operatorPendingCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && i.operator_status === 'pending').length : 0, [invoices]);
  const pendingCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && (i.status === 'pending' || i.operator_status === 'pending')).length : 0, [invoices]);
  const backdatedCarryoverCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && (i.is_out_of_sequence || i.is_prev_month_carryover)).length : 0, [invoices]);
  const approvedCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && (i.status === 'approved' || i.status === 'completed') && i.operator_status !== 'pending').length : 0, [invoices]);
  const expenseCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && i.is_expense === true).length : 0, [invoices]);
  const reservedCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => !isCancelledPurchaseInvoice(i) && Boolean(i.has_reserved_items || Number(i.total_reserved_qty || 0) > 0)).length : 0, [invoices]);
  const cancelledCount = useMemo(() => Array.isArray(invoices) ? invoices.filter((i: any) => isCancelledPurchaseInvoice(i)).length : 0, [invoices]);

  const getStyledHtml = (html: string | null) => {
    if (!html) return '';
    const printStyles = `
      <style id="a4-print-styles">
        @media screen {
          html, body {
            background-color: #f1f5f9 !important;
            margin: 0 !important;
            padding: 12px !important;
          }
          body {
            width: 100% !important;
            max-width: 960px !important;
            margin: 0 auto !important;
            padding: 24px !important;
            background-color: #ffffff !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08) !important;
            box-sizing: border-box !important;
            border-radius: 8px !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
          }
          table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
            box-sizing: border-box !important;
          }
        }

        @media print {
          @page {
            size: A4 portrait !important;
            margin: 6mm 8mm 6mm 8mm !important;
          }
          html, body {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 10px !important;
            line-height: 1.25 !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            box-sizing: border-box !important;
          }
          table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            box-sizing: border-box !important;
            margin: 0 0 6px 0 !important;
          }
          table tr {
            page-break-inside: avoid !important;
          }
          td, th {
            padding: 3px 4px !important;
            font-size: 9.5px !important;
            line-height: 1.2 !important;
            box-sizing: border-box !important;
            word-break: break-word !important;
          }
          img {
            max-height: 65px !important;
            max-width: 180px !important;
            object-fit: contain !important;
          }
          h1, h2, h3, h4, p, div {
            margin-top: 2px !important;
            margin-bottom: 2px !important;
          }
        }
      </style>
    `;
    if (html.includes("</head>")) {
      return html.replace("</head>", `${printStyles}</head>`);
    } else if (html.includes("<head>")) {
      return html.replace("<head>", `<head>${printStyles}`);
    } else {
      return printStyles + html;
    }
  };

  // Form state
  const [companyId, setCompanyId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [waybillNumber, setWaybillNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const deferredProductSearch = useDeferredValue(productSearch);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'term' | 'cash' | 'credit_card' | 'bank' | 'check_promissory' | 'marketplace_vault'>('term');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('unpaid');
  const [financialAccounts, setFinancialAccounts] = useState<any[]>([]);
  const [financialAccountId, setFinancialAccountId] = useState<string>("");
  const [financialAccountName, setFinancialAccountName] = useState<string>("");
  const [checkInstrumentType, setCheckInstrumentType] = useState<'check' | 'promissory_note'>('check');
  const [checkNoteNo, setCheckNoteNo] = useState<string>("");
  const [checkDueDate, setCheckDueDate] = useState<string>("");
  const [checkBankName, setCheckBankName] = useState<string>("");
  const [currency, setCurrency] = useState(branding?.default_currency || 'TRY');
  const [exchangeRate, setExchangeRate] = useState("1");
  const [companySearch, setCompanySearch] = useState("");
  const getStoreDefaultTaxRate = () => {
    const raw = branding?.default_tax_rate ?? branding?.branding?.default_tax_rate;
    if (raw !== undefined && raw !== null && String(raw).trim() !== "" && !isNaN(Number(raw))) {
      return String(Number(raw));
    }
    return "20";
  };
  const buildEmptyQuickProductForm = (initialQuery = "") => {
    const trimmed = String(initialQuery || "").trim();
    const isBarcode = /^\d{8,14}$/.test(trimmed);
    return {
      name: trimmed,
      price: "",
      barcode: isBarcode ? trimmed : "",
      category: "",
      sub_category: "",
      tax_rate: getStoreDefaultTaxRate(),
      currency: currency || branding?.default_currency || "TRY"
    };
  };
  const [showQuickProductModal, setShowQuickProductModal] = useState(false);
  const [quickProductForm, setQuickProductForm] = useState(() => buildEmptyQuickProductForm(""));
  const [showQuickCariModal, setShowQuickCariModal] = useState(false);
  const [quickCariSearchInitial, setQuickCariSearchInitial] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTaxInclusive, setIsTaxInclusive] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<number | null>(null);
  const [editingInvoiceEttn, setEditingInvoiceEttn] = useState<string | null>(null);
  const [isExpense, setIsExpense] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState("");
  const [expenseCenter, setExpenseCenter] = useState("");
  const [lastEditedId, setLastEditedId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [purchaseHtmlLoading, setPurchaseHtmlLoading] = useState(false);
  const [purchaseIframeReady, setPurchaseIframeReady] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, activeSearch, startDate, endDate]);

  useEffect(() => {
    fetchInvoicesData(activeSearch, startDate, endDate);
  }, [storeId, activeSearch, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => setActiveSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const handleProductUpdated = (e: any) => {
      const detail = e?.detail;
      if (!detail || !detail.product) return;
      const updatedProd = detail.product;
      const productId = detail.productId || updatedProd.id;
      const linkedInvoiceItemId = detail.linkedInvoiceItemId || updatedProd._purchaseInvoiceItemId;

      setProducts((prev: any[]) => {
        const exists = prev.some(p => Number(p.id) === Number(productId));
        if (exists) {
          return prev.map(p => Number(p.id) === Number(productId) ? { ...p, ...updatedProd } : p);
        }
        return [{ ...updatedProd, id: productId }, ...prev];
      });

      setSelectedInvoice((prev: any) => {
        if (!prev || !Array.isArray(prev.items)) return prev;
        const updatedItems = prev.items.map((item: any) => {
          const isMatch = (linkedInvoiceItemId && Number(item.id) === Number(linkedInvoiceItemId)) ||
            Number(item.product_id) === Number(productId) ||
            (updatedProd.barcode && item.barcode && String(item.barcode) === String(updatedProd.barcode));
          if (isMatch) {
            return {
              ...item,
              product_id: productId,
              barcode: updatedProd.barcode || item.barcode,
              product_code: updatedProd.product_code || updatedProd.sku || item.product_code
            };
          }
          return item;
        });
        return { ...prev, items: updatedItems };
      });

      setInvoices((prev: any[]) =>
        prev.map((inv: any) => {
          if (!Array.isArray(inv.items)) return inv;
          return {
            ...inv,
            items: inv.items.map((item: any) => {
              const isMatch = (linkedInvoiceItemId && Number(item.id) === Number(linkedInvoiceItemId)) ||
                Number(item.product_id) === Number(productId) ||
                (updatedProd.barcode && item.barcode && String(item.barcode) === String(updatedProd.barcode));
              if (isMatch) {
                return {
                  ...item,
                  product_id: productId,
                  barcode: updatedProd.barcode || item.barcode,
                  product_code: updatedProd.product_code || updatedProd.sku || item.product_code
                };
              }
              return item;
            })
          };
        })
      );
    };

    window.addEventListener('lp_product_updated', handleProductUpdated);
    return () => window.removeEventListener('lp_product_updated', handleProductUpdated);
  }, []);

  const refreshExpenseCentersOnly = async () => {
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const centersRes = await api.getExpenseCenters(targetStoreId);
      if (Array.isArray(centersRes) && centersRes.length > 0) {
        setExpenseCenters(centersRes);
      }
    } catch {}
  };

  useEffect(() => {
    const onCentersUpdated = () => {
      refreshExpenseCentersOnly();
    };
    window.addEventListener('lp_expense_centers_updated', onCentersUpdated);
    return () => window.removeEventListener('lp_expense_centers_updated', onCentersUpdated);
  }, [storeId, role]);

  const fetchInvoicesData = async (searchStr?: string, sDate?: string, eDate?: string, silent = false) => {
    if (role === 'superadmin' && !storeId) return;
    if (!silent) setLoading(true);
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const effectiveSearch = searchStr !== undefined ? searchStr : (activeSearch || search || "");
      const [invRes, compRes, prodRes, centersRes, accountsRes] = await Promise.all([
        api.getPurchaseInvoices(targetStoreId, effectiveSearch, sDate || startDate, eDate || endDate),
        api.getCompanies(false, targetStoreId),
        api.getProducts("", targetStoreId),
        api.getExpenseCenters(targetStoreId).catch(() => null),
        api.getFinancialAccounts(targetStoreId).catch(() => [])
      ]);
      setInvoices(Array.isArray(invRes) ? invRes : []);
      setCompanies(Array.isArray(compRes) ? compRes : []);
      if (Array.isArray(prodRes)) {
        setProducts(prodRes);
      } else if (prodRes && (prodRes as any).error) {
        console.warn("PurchaseInvoices getProducts error:", (prodRes as any).error);
      }
      setFinancialAccounts(Array.isArray(accountsRes) ? accountsRes : []);
      if (Array.isArray(centersRes) && centersRes.length > 0) {
        setExpenseCenters(centersRes);
      }
    } catch (error) {
      console.error("Error fetching purchase invoices data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpenseCenter = async (
    data: string | { name: string; keywords?: string; linked_category?: string }
  ): Promise<ExpenseCenterOption | null> => {
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const res = await api.addExpenseCenter(data, targetStoreId);
      const created = res?.center || res;
      if (created?.key) {
        setExpenseCenters((prev) => {
          const exists = prev.some((c) => c.key === created.key);
          return exists ? prev.map((c) => (c.key === created.key ? created : c)) : [...prev, created];
        });
        window.dispatchEvent(new CustomEvent('lp_expense_centers_updated'));
        toast.success(isTr ? `"${created.name}" gider yeri kaydedildi.` : `Saved expense center "${created.name}".`);
        return created;
      }
      return null;
    } catch (err: any) {
      toast.error(err?.message || (isTr ? 'Gider yeri eklenemedi.' : 'Could not add expense center.'));
      return null;
    }
  };

  const handleUpdateExpenseCenter = async (
    key: string,
    data: { name?: string; keywords?: string; linked_category?: string }
  ): Promise<ExpenseCenterOption | null> => {
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const res = await api.updateExpenseCenter(key, data, targetStoreId);
      const updated = res?.center || res;
      if (updated?.key) {
        setExpenseCenters((prev) => prev.map((c) => (c.key === updated.key ? updated : c)));
        window.dispatchEvent(new CustomEvent('lp_expense_centers_updated'));
        toast.success(isTr ? `"${updated.name}" gider yeri kuralı güncellendi.` : `Updated expense center "${updated.name}".`);
        return updated;
      }
      return null;
    } catch (err: any) {
      toast.error(err?.message || (isTr ? 'Gider yeri güncellenemedi.' : 'Could not update expense center.'));
      return null;
    }
  };

  const handleAutoMatchExpenseCenters = async () => {
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const res = await api.autoMatchExpenseCenters(targetStoreId, false);
      if (res?.error) throw new Error(res.error);
      window.dispatchEvent(new CustomEvent('lp_expense_centers_updated'));
      await fetchInvoicesData(activeSearch, startDate, endDate, true);
      if (onSave) await onSave(true);
      toast.success(res?.message || (isTr ? 'Gider yerleri otomatik eşleştirildi.' : 'Auto-matched expense centers.'));
    } catch (err: any) {
      toast.error(err?.message || (isTr ? 'Otomatik eşleştirme başarısız oldu.' : 'Auto-match failed.'));
    }
  };

  const handleOpenApproval = async (inv: any) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const fresh = await api.getPurchaseInvoice(inv.id, targetStoreId);
      setApprovalInvoice(fresh && !fresh.error ? fresh : inv);
      setShowApprovalModal(true);
      if (inv.is_read === false) {
        await api.markPurchaseInvoiceRead(inv.id, targetStoreId);
      }
    } catch {
      setApprovalInvoice(inv);
      setShowApprovalModal(true);
    }
  };

  const handleUpdateItemReserve = async (invoiceId: number, itemId: number, qty: number, reservedFor: string) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const targetStoreId = role === 'superadmin' ? storeId : undefined;
    await api.updatePurchaseItemReserve(invoiceId, itemId, qty, reservedFor, targetStoreId);
    toast.success(qty > 0 ? (isTr ? 'Rezerve güncellendi.' : 'Reserve updated.') : (isTr ? 'Rezerve kaldırıldı.' : 'Reserve cleared.'));
    await fetchInvoicesData(activeSearch, startDate, endDate, true);
    if (onSave) await onSave(true);
  };

  const handleAddProduct = (product: any, variant?: any) => {
    const productCurrency = product.currency || branding?.default_currency || 'TRY';
    const targetCurrency = items.length === 0 ? productCurrency : currency;
    if (items.length === 0 && productCurrency !== currency) {
      setCurrency(productCurrency);
      setExchangeRate("1");
    }

    const varId = variant ? (variant.id || variant.name) : null;
    const varName = variant ? variant.name : null;
    const displayName = variant ? `${product.name} (${variant.name})` : product.name;
    const barcodeToUse = variant?.barcode || product.barcode;
    const costPriceRaw = variant?.cost_price && parseFloat(variant.cost_price) > 0 
      ? Number(variant.cost_price) 
      : (Number(product.cost_price || product.price) || 0);

    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex(item => 
        item.product_id === product.id && 
        (varId ? (item.variant_id === varId || item.variant_name === varName) : (!item.variant_id && !item.variant_name))
      );

      if (existingIndex > -1) {
        return prevItems.map((item, idx) => {
          if (idx !== existingIndex) return item;
          const nextQty = parseDecimalInput(item.quantity) + 1;
          const factor = deriveConversionFactor(item.quantity, item.system_quantity, item.conversion_factor);
          return {
            ...item,
            quantity: formatCleanNumber(nextQty) || "1",
            conversion_factor: formatCleanNumber(factor) || "1",
            system_quantity: (item.system_quantity || factor !== 1)
              ? (formatCleanNumber(nextQty * factor) || String(nextQty))
              : item.system_quantity,
          };
        });
      } else {
        const taxRate = Math.floor(Number(product.tax_rate ?? branding?.default_tax_rate ?? 20));
        // cost_price is stored as EXCLUSIVE in DB.
        let unitPrice = isTaxInclusive ? (costPriceRaw * (1 + taxRate / 100)) : costPriceRaw;

        if (productCurrency !== targetCurrency) {
          const rates = branding?.currency_rates || {};
          const fromRate = rates[productCurrency] || 1;
          const toRate = rates[targetCurrency] || 1;
          unitPrice = (unitPrice * fromRate) / toRate;
        }

        const prodSysUnit = normalizeUnitLabel(product.unit || 'Adet', 'Adet');

        return [...prevItems, {
          product_id: product.id,
          product_name: displayName,
          barcode: barcodeToUse,
          quantity: "1",
          unit_code: prodSysUnit,
          conversion_factor: "1",
          system_quantity: "1",
          system_unit_code: prodSysUnit,
          unit_price: unitPrice.toFixed(2),
          tax_rate: String(taxRate),
          variant_id: varId,
          variant_name: varName,
          is_excluded: false
        }];
      }
    });
    setProductSearch("");
    setShowProductDropdown(false);
  };

  const handleAddManualItem = () => {
    setItems((prevItems) => [
      ...prevItems,
      {
        product_id: null,
        product_name: "",
        barcode: "",
        product_code: "",
        quantity: "1",
        unit_code: "Adet",
        conversion_factor: "1",
        system_quantity: "1",
        system_unit_code: "Adet",
        unit_price: "0.00",
        tax_rate: String(branding?.default_tax_rate ?? 20),
        is_excluded: false
      }
    ]);
  };

  const updateItem = (index: number, field: string, value: any) => {
    setItems(prevItems => {
      const newItems = [...prevItems];
      const current = { ...newItems[index] };

      if (field === 'tax_rate') {
        current.tax_rate = String(value).replace(/[^0-9]/g, '').substring(0, 2);
      } else if (field === 'quantity') {
        const cleaned = String(value).replace(/[^0-9.,]/g, '');
        const factor = deriveConversionFactor(current.quantity, current.system_quantity, current.conversion_factor);
        current.quantity = cleaned;
        const qtyNum = parseDecimalInput(cleaned);
        if (isCafeRestaurant || current.system_quantity !== undefined) {
          current.conversion_factor = formatCleanNumber(factor) || "1";
          current.system_quantity = qtyNum > 0 ? (formatCleanNumber(qtyNum * factor) || "") : "";
        }
      } else if (field === 'conversion_factor') {
        const cleaned = String(value).replace(/[^0-9.,]/g, '');
        current.conversion_factor = cleaned;
        const factorNum = parseDecimalInput(cleaned);
        const qtyNum = parseDecimalInput(current.quantity);
        if (factorNum > 0 && qtyNum > 0) {
          current.system_quantity = formatCleanNumber(qtyNum * factorNum) || "";
        }
      } else if (field === 'system_quantity') {
        const cleaned = String(value).replace(/[^0-9.,]/g, '');
        current.system_quantity = cleaned;
        const sysNum = parseDecimalInput(cleaned);
        const qtyNum = parseDecimalInput(current.quantity);
        if (sysNum > 0 && qtyNum > 0) {
          current.conversion_factor = formatCleanNumber(sysNum / qtyNum) || "1";
        }
      } else if (field === 'unit_code' || field === 'system_unit_code') {
        const prevInvUnit = normalizeUnitLabel(current.unit_code || 'Adet', 'Adet');
        const prevSysUnit = normalizeUnitLabel(current.system_unit_code || current.unit_code || 'Adet', 'Adet');
        const prevFactor = deriveConversionFactor(current.quantity, current.system_quantity, current.conversion_factor);
        current[field] = value;

        const nextInvUnit = normalizeUnitLabel(field === 'unit_code' ? value : (current.unit_code || 'Adet'), 'Adet');
        const nextSysUnit = normalizeUnitLabel(field === 'system_unit_code' ? value : (current.system_unit_code || nextInvUnit), 'Adet');

        if (isCafeRestaurant && (nextInvUnit !== prevInvUnit || nextSysUnit !== prevSysUnit)) {
          const qtyNum = parseDecimalInput(current.quantity);
          const physFactor = getExactPhysicalConversionFactor(nextInvUnit, nextSysUnit);
          if (physFactor != null && physFactor !== 1) {
            current.conversion_factor = formatCleanNumber(physFactor) || "1";
            if (qtyNum > 0) current.system_quantity = formatCleanNumber(qtyNum * physFactor) || "";
          } else if (physFactor === 1 && (prevFactor === 1000 || prevFactor === 0.001)) {
            current.conversion_factor = "1";
            if (qtyNum > 0) current.system_quantity = formatCleanNumber(qtyNum) || "";
          } else if (
            ['Koli', 'Paket', 'Kutu', 'Kasa'].includes(nextInvUnit) &&
            nextSysUnit === 'Adet' &&
            prevFactor === 1
          ) {
            const detectedPack = extractPackMultiplierFromName(current.product_name);
            if (detectedPack && detectedPack > 1) {
              current.conversion_factor = String(detectedPack);
              if (qtyNum > 0) current.system_quantity = formatCleanNumber(qtyNum * detectedPack) || "";
            }
          }
        }
      } else {
        current[field] = value;
      }

      newItems[index] = current;
      return newItems;
    });
  };

  const removeItem = (index: number) => {
    setItems(prevItems => prevItems.filter((_, i) => i !== index));
  };

  const handleTaxInclusiveChange = (nextVal: boolean) => {
    if (nextVal === isTaxInclusive) return;
    // Mathematically convert every non-excluded line's unit_price so Matrah, KDV, and Genel Toplam stay consistent
    setItems((prevItems) =>
      prevItems.map((it) => {
        if (it.is_excluded) return it;
        const up = Number(String(it.unit_price ?? 0).replace(',', '.')) || 0;
        const tr = Number(String(it.tax_rate ?? 0).replace(',', '.')) || 0;
        if (up <= 0 || tr <= 0) return it;
        const mult = 1 + tr / 100;
        const converted = nextVal ? up * mult : up / mult;
        const rounded2 = Math.round(converted * 100) / 100;
        const formatted = Math.abs(converted - rounded2) < 0.00005
          ? rounded2.toFixed(2)
          : String(Number(converted.toFixed(4)));
        return { ...it, unit_price: formatted };
      })
    );
    setIsTaxInclusive(nextVal);
  };

  const resetForm = () => {
    setEditingInvoiceId(null);
    setEditingInvoiceEttn(null);
    setCompanyId("");
    setCompanySearch("");
    setInvoiceNumber("");
    setWaybillNumber("");
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    setNotes("");
    setItems([]);
    setProductSearch("");
    setPaymentMethod('term');
    setPaymentStatus('unpaid');
    setFinancialAccountId("");
    setFinancialAccountName("");
    setCheckInstrumentType('check');
    setCheckNoteNo("");
    setCheckDueDate("");
    setCheckBankName("");
    setCurrency(branding?.default_currency || 'TRY');
    setExchangeRate("1");
    setIsTaxInclusive(false);
    setIsExpense(false);
    setExpenseCategory("");
    setExpenseCenter("");
  };

  React.useEffect(() => {
    if (editingInvoiceId) return;
    if (companyId) {
      const selectedCompanyObj = (companies as any[]).find(c => String(c.id) === String(companyId));
      if (selectedCompanyObj) {
        const name = (selectedCompanyObj.title || selectedCompanyObj.name || '').toLowerCase();
        if (name.includes('tüvtürk') || name.includes('tuvturk') || name.includes('muayene')) {
          setIsExpense(true);
          setExpenseCategory('ARAC_MUAYENE');
        } else if (name.includes('enerjisa') || name.includes('elektrik')) {
          setIsExpense(true);
          setExpenseCategory('ELEKTRIK');
        } else if (name.includes('iski') || name.includes('aski') || name.includes('su')) {
          setIsExpense(true);
          setExpenseCategory('SU');
        } else if (name.includes('botaş') || name.includes('gaz')) {
          setIsExpense(true);
          setExpenseCategory('DOGALGAZ');
        } else if (name.includes('turkcell') || name.includes('vodafone') || name.includes('telekom')) {
          setIsExpense(true);
          setExpenseCategory('TELEKOM');
        } else if (name.includes('shell') || name.includes('opet') || name.includes('petrol')) {
          setIsExpense(true);
          setExpenseCategory('AKARYAKIT');
        } else if (name.includes('aras') || name.includes('yurtiçi') || name.includes('mng') || name.includes('kargo')) {
          setIsExpense(true);
          setExpenseCategory('KARGO');
        } else if (name.includes('kira') || name.includes('kiralık')) {
          setIsExpense(true);
          setExpenseCategory('KIRA');
        }
      }
    }
  }, [companyId, companies, editingInvoiceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      toast.error(isTr ? "Lütfen bir cari seçin" : "Please select a company");
      return;
    }
    if (items.length === 0) {
      toast.error(isTr ? "Lütfen en az bir ürün ekleyin" : "Please add at least one product");
      return;
    }

    setIsSubmitting(true);
    const savePromise = (async () => {
      try {
        const currentTotals = calculateInvoiceTotals(items, isTaxInclusive);
        const payload = {
          storeId: role === 'superadmin' ? storeId : undefined,
          company_id: companyId,
          invoice_number: invoiceNumber,
          waybill_number: waybillNumber,
          invoice_date: invoiceDate,
          notes,
          total_amount: currentTotals.subtotal,
          tax_amount: currentTotals.taxTotal,
          grand_total: currentTotals.grandTotal,
          items: items.map(item => {
            const qtyNum = parseDecimalInput(item.quantity);
            const rawSysQty = parseDecimalInput(item.system_quantity);
            const factorNum = parseDecimalInput(item.conversion_factor);
            const resolvedSysQty = rawSysQty > 0
              ? rawSysQty
              : (isCafeRestaurant && factorNum > 0 && qtyNum > 0 ? Number((qtyNum * factorNum).toFixed(4)) : null);
            const resolvedUnit = normalizeUnitLabel(item.unit_code || 'Adet', 'Adet');
            const resolvedSysUnit = item.system_unit_code
              ? normalizeUnitLabel(item.system_unit_code, resolvedUnit)
              : (isCafeRestaurant ? resolvedUnit : null);

            return {
              ...item,
              quantity: qtyNum,
              unit_code: resolvedUnit,
              system_quantity: resolvedSysQty,
              system_unit_code: resolvedSysUnit,
              unit_price: parseDecimalInput(item.unit_price),
              tax_rate: parseDecimalInput(item.tax_rate),
              is_excluded: Boolean(item.is_excluded)
            };
          }),
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'term' ? 'unpaid' : 'paid',
          financial_account_id: (paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card' || paymentMethod === 'marketplace_vault') && financialAccountId ? Number(financialAccountId) : null,
          financial_account_name: (paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card' || paymentMethod === 'marketplace_vault')
            ? (financialAccountName || (paymentMethod === 'cash' ? `${currency} Nakit Kasa` : null))
            : null,
          check_instrument_type: paymentMethod === 'check_promissory' ? checkInstrumentType : null,
          check_note_no: paymentMethod === 'check_promissory' ? (checkNoteNo.trim() || null) : null,
          check_due_date: paymentMethod === 'check_promissory' ? (checkDueDate || null) : null,
          check_bank_name: paymentMethod === 'check_promissory' ? (checkBankName.trim() || null) : null,
          currency,
          exchange_rate: (() => {
            const parsed = parseFloat(String(exchangeRate).replace(',', '.').trim());
            return (!isNaN(parsed) && parsed > 0) ? parsed : 1;
          })(),
          exchangeRate: (() => {
            const parsed = parseFloat(String(exchangeRate).replace(',', '.').trim());
            return (!isNaN(parsed) && parsed > 0) ? parsed : 1;
          })(),
          is_tax_inclusive: isTaxInclusive,
          is_expense: isExpense,
          expense_category: expenseCategory,
          expense_center: expenseCenter
        };

        const res = editingInvoiceId 
          ? await api.updatePurchaseInvoice(editingInvoiceId, payload, payload.storeId)
          : await api.addPurchaseInvoice(payload, payload.storeId);

        if (res.error) throw new Error(res.error);
        setShowModal(false);
        setLastEditedId(editingInvoiceId || res.id);
        await fetchInvoicesData(activeSearch || search || "", undefined, undefined, true);
        if (onSave) await onSave(true);
        resetForm();
        return res;
      } finally {
        setIsSubmitting(false);
      }
    })();

    toast.promise(savePromise, {
      loading: isTr ? "Fatura kaydediliyor..." : "Saving invoice...",
      success: isTr ? "Fatura başarıyla kaydedildi" : "Invoice saved successfully",
      error: (err) => err.message || (isTr ? "Fatura kaydedilirken hata oluştu" : "Error saving invoice")
    });
  };

  const handleQuickCariSubmit = async (data: any) => {
    try {
      const newCompany = await api.addCompany({
        title: data.title,
        representative: data.phone ? data.title + " Temsilcisi" : undefined,
        phone: data.phone,
        email: data.email,
        tax_office: data.tax_office,
        tax_number: data.tax_number,
        currency: data.currency,
        address: data.address,
        delivery_address: data.delivery_address,
        status: 'active'
      }, storeId);
      if (!newCompany || newCompany.error || !newCompany.id) {
        throw new Error(newCompany?.error || (isTr ? "Cari kaydedilemedi" : "Cari register failed"));
      }
      setCompanies((prev: any) => [...prev, newCompany]);
      setCompanyId(String(newCompany.id));
      setCompanySearch(newCompany.title || newCompany.company_title || "");
      setShowQuickCariModal(false);
      toast.success(isTr ? "Cari başarıyla kaydedildi" : "Cari successfully registered");
    } catch (err: any) {
      toast.error(err.message || (isTr ? "Cari kaydedilemedi" : "Cari register failed"));
    }
  };

  const handleDelete = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    if (!window.confirm(isTr ? "Bu faturayı silmek istediğinize emin misiniz?" : "Are you sure?")) return;
    try {
      const res = await api.deletePurchaseInvoice(id, role === 'superadmin' ? storeId : undefined);
      if (res.error) throw new Error(res.error);
      toast.success(res.softCancelled ? (res.message || (isTr ? "E-Fatura İPTAL EDİLDİ statüsüne alındı." : "Invoice cancelled.")) : (isTr ? "Fatura silindi" : "Invoice deleted"));
      fetchInvoicesData(activeSearch, startDate, endDate, true);
      if (onSave) onSave(true);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleRequestCancel = (inv: any) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setCancelReason("");
    setCancelTargetInvoice(inv);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetInvoice || isCancellingInvoice) return;
    setIsCancellingInvoice(true);
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const res = await api.cancelPurchaseInvoice(cancelTargetInvoice.id, cancelReason.trim() || undefined, targetStoreId);
      if (res?.error) throw new Error(res.error);
      toast.success(res?.message || (isTr ? "Alış faturası İPTAL EDİLDİ statüsüne alındı; stok ve cari hareketleri iptal edildi." : "Purchase invoice cancelled."));
      setCancelTargetInvoice(null);
      setCancelReason("");
      await fetchInvoicesData(activeSearch, startDate, endDate, true);
      if (showDetailsModal && selectedInvoice?.id === cancelTargetInvoice.id) {
        const updated = await api.getPurchaseInvoice(cancelTargetInvoice.id, targetStoreId);
        if (updated && !updated.error) setSelectedInvoice(updated);
      }
      if (onSave) onSave(true);
    } catch (error: any) {
      toast.error(error?.message || (isTr ? "Fatura iptal edilemedi." : "Failed to cancel invoice."));
    } finally {
      setIsCancellingInvoice(false);
    }
  };

  const handleEdit = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const data = await api.getPurchaseInvoice(id, role === 'superadmin' ? storeId : undefined);
      if (data.error) throw new Error(data.error);
      setEditingInvoiceId(id);
      const isOfficial = Boolean(data.ettn && String(data.ettn).trim() !== '');
      setEditingInvoiceEttn(isOfficial ? String(data.ettn).trim() : null);
      setCompanyId(data.company_id);
      setCompanySearch(data.company_name || "");
      setInvoiceNumber(data.invoice_number);
      setWaybillNumber(data.waybill_number || "");
      setInvoiceDate(new Date(data.invoice_date).toISOString().split('T')[0]);
      setNotes(data.notes || "");
      setPaymentMethod((data.payment_method as any) || 'term');
      setPaymentStatus(data.payment_method === 'term' ? 'unpaid' : (data.payment_status || 'unpaid'));
      setFinancialAccountId(data.financial_account_id ? String(data.financial_account_id) : "");
      setFinancialAccountName(data.financial_account_name || "");
      setCheckInstrumentType(data.check_instrument_type === 'promissory_note' ? 'promissory_note' : 'check');
      setCheckNoteNo(data.check_note_no || "");
      setCheckDueDate(data.check_due_date ? String(data.check_due_date).split('T')[0] : "");
      setCheckBankName(data.check_bank_name || "");
      setCurrency(data.currency || 'TRY');
      setExchangeRate(String(data.exchange_rate || 1));
      const editIsTaxIncl = data.is_tax_inclusive !== undefined ? Boolean(data.is_tax_inclusive) : false;
      setIsTaxInclusive(editIsTaxIncl);
      setIsExpense(!!data.is_expense);
      setExpenseCategory(data.expense_category || "");
      setExpenseCenter(data.expense_center || "");
      setItems((data.items || []).map((item: any) => {
        const displayPriceStr = resolvePurchaseItemEditUnitPrice(item, editIsTaxIncl);
        const normUnit = normalizeUnitLabel(item.unit_code || 'Adet', 'Adet');
        const matchedProd = item.product_id ? (products as any[]).find((p: any) => Number(p.id) === Number(item.product_id)) : null;
        const normSysUnit = normalizeUnitLabel(item.system_unit_code || matchedProd?.unit || normUnit, normUnit);
        const qtyVal = Number(item.quantity || 0);
        const sysQtyVal = item.system_quantity != null && Number(item.system_quantity) > 0
          ? Number(item.system_quantity)
          : qtyVal;
        const factorVal = deriveConversionFactor(qtyVal, sysQtyVal);
        return {
          id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          barcode: item.barcode,
          product_code: item.product_code || '',
          quantity: String(qtyVal),
          unit_code: normUnit,
          conversion_factor: formatCleanNumber(factorVal) || '1',
          system_quantity: item.system_quantity != null && Number(item.system_quantity) > 0
            ? String(item.system_quantity)
            : (isCafeRestaurant && qtyVal > 0 ? formatCleanNumber(qtyVal) : ''),
          system_unit_code: item.system_unit_code ? normSysUnit : (isCafeRestaurant ? normSysUnit : ''),
          unit_price: displayPriceStr,
          tax_rate: String(Math.floor(Number(item.tax_rate) || 0)),
          variant_id: item.variant_id || null,
          variant_name: item.variant_name || null,
          reserved_quantity: item.reserved_quantity || 0,
          reserved_for: item.reserved_for || '',
          is_excluded: Boolean(item.is_excluded)
        };
      }));
      setShowModal(true);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleUpdateTicariStatus = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    if (!window.confirm(isTr ? `Bu faturayı ${status === 'APPROVED' ? 'onaylamak' : 'reddetmek'} istediğinize emin misiniz?` : `Confirm ${status}?`)) return;
    try {
      const res = await api.updatePurchaseInvoiceTicariStatus(id, status, role === 'superadmin' ? storeId : undefined);
      if (res.error) throw new Error(res.error);
      toast.success(isTr ? "Durum güncellendi" : "Status updated");
      await fetchInvoicesData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleUpdatePaymentStatus = async (id: number, status: 'paid' | 'unpaid') => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const targetStoreId = role === 'superadmin' ? storeId : undefined;
      const res = await api.updatePurchaseInvoicePaymentStatus(id, status, targetStoreId);
      if (res.error) throw new Error(res.error);
      toast.success(isTr ? "Ödeme durumu güncellendi" : "Payment status updated");
      await fetchInvoicesData(activeSearch || search || "", undefined, undefined, true);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const totals = calculateInvoiceTotals(items, isTaxInclusive);

  const activeInvoicesForTotals = useMemo(() => (Array.isArray(invoices) ? invoices.filter((inv: any) => !isCancelledPurchaseInvoice(inv)) : []), [invoices]);
  const totalDeductibleTax = activeInvoicesForTotals.reduce((sum: number, inv: any) => sum + (Number(inv.tax_amount || 0) * (Number(inv.exchange_rate) || 1)), 0);
  const totalPurchaseAmount = activeInvoicesForTotals.filter((i:any)=>!i.is_expense).reduce((sum: number, inv: any) => sum + (Number(inv.total_amount || 0) * (Number(inv.exchange_rate) || 1)), 0);
  const totalExpenseAmount = activeInvoicesForTotals.filter((i:any)=>i.is_expense).reduce((sum: number, inv: any) => sum + (Number(inv.total_amount || 0) * (Number(inv.exchange_rate) || 1)), 0);
  const totalGrandTotal = activeInvoicesForTotals.reduce((sum: number, inv: any) => sum + (Number(inv.grand_total || 0) * (Number(inv.exchange_rate) || 1)), 0);

  const filteredProducts = products.filter((p: any) => matchProductSearch(p, deferredProductSearch));

  const exportToExcel = async () => {
    const XLSX = await import('xlsx');
    const targetInvoices = selectedIds.length > 0 
      ? invoices.filter((i: any) => selectedIds.includes(i.id))
      : invoices;

    if (selectedIds.length > 0) {
      toast.success(isTr ? `Seçili ${selectedIds.length} fatura Excel'e aktarılıyor...` : `Exporting ${selectedIds.length} selected invoices...`);
    }

    const data = targetInvoices.map((inv: any) => ({
      [isTr ? 'Tarih' : 'Date']: formatDateTR(inv.invoice_date),
      [isTr ? 'Fatura No' : 'Invoice No']: inv.invoice_number,
      [isTr ? 'Satıcı' : 'Supplier']: inv.company_name,
      [isTr ? 'Matrah' : 'Subtotal']: Number(inv.total_amount),
      [isTr ? 'KDV' : 'VAT']: Number(inv.tax_amount),
      [isTr ? 'Toplam' : 'Total']: Number(inv.grand_total),
      [isTr ? 'Para Birimi' : 'Currency']: inv.currency
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchase Invoices");
    XLSX.writeFile(wb, `alis_faturalari_${formatFileDateTR()}.xlsx`);
  };

  const handleBulkPrint = () => {
    if (selectedIds.length === 0) return;
    setIsBulkPrinting(true);
    toast.info(isTr ? "Toplu yazdırma hazırlanıyor..." : "Preparing bulk print...");
    setTimeout(() => {
      window.print();
      setIsBulkPrinting(false);
    }, 1000);
  };

  const handleSyncInbox = async () => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setSyncing(true);
    try {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 90);
      const res = await api.syncIncomingEInvoices(start.toISOString().split('T')[0], end.toISOString().split('T')[0], role === 'superadmin' ? storeId : undefined);
      if (res.error) throw new Error(res.error);
      const msg = isTr 
        ? `${res.importedCount || 0} yeni fatura sisteme alındı${res.updatedCount ? `, ${res.updatedCount} fatura güncellendi` : ''}!`
        : `${res.importedCount || 0} new invoices imported${res.updatedCount ? `, ${res.updatedCount} updated` : ''}!`;
      toast.success(msg);
      await fetchInvoicesData();
    } catch (error: any) {
       toast.error(error.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleViewDetails = async (inv: any) => {
    try {
      const data = await api.getPurchaseInvoice(inv.id, role === 'superadmin' ? storeId : undefined);
      if (data.error) throw new Error(data.error);
      setSelectedInvoice(data);
      setShowDetailsModal(true);
      if (inv.is_read === false) {
        await api.markPurchaseInvoiceRead(inv.id, role === 'superadmin' ? storeId : undefined);
        fetchInvoicesData(activeSearch, startDate, endDate, true);
      }
    } catch (error: any) {
      toast.error(isTr ? "Fatura detayları yüklenemedi." : "Could not load invoice details.");
      console.error(error);
    }
  };

  const handleViewHtml = async (id: number, inv?: any) => {
    setPurchaseHtmlLoading(true);
    setPurchaseIframeReady(false);
    setShowHtmlModal(true);
    try {
      const res = await api.getPurchaseInvoiceHtml(id, role === 'superadmin' ? storeId : undefined);
      if (res.html) {
        setSelectedHtml(res.html);
      } else {
        toast.error(isTr ? "Fatura görseli bulunamadı" : "Invoice image not found");
        setShowHtmlModal(false);
      }
      if (inv && inv.is_read === false) {
        await api.markPurchaseInvoiceRead(id, role === 'superadmin' ? storeId : undefined);
        fetchInvoicesData(activeSearch, startDate, endDate, true);
      }
    } catch (error: any) {
      toast.error(error.message);
      setShowHtmlModal(false);
    } finally {
      setPurchaseHtmlLoading(false);
    }
  };

  const handleConvertToStock = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const res = await api.convertPurchaseInvoiceToStock(id, role === 'superadmin' ? storeId : undefined);
      if (res.success) {
        toast.success(res.message || (isTr ? "Fatura başarıyla Stoklu Alım statüsüne geçirildi ve ürünler stoğa işlendi." : "Invoice converted to stock purchase."));
        fetchInvoicesData(activeSearch, startDate, endDate, true);
        if (onSave) await onSave(true);
        if (showDetailsModal && selectedInvoice?.id === id) {
          const updated = await api.getPurchaseInvoice(id, role === 'superadmin' ? storeId : undefined);
          setSelectedInvoice(updated);
        }
      } else {
        toast.error(res.error || (isTr ? "İşlem başarısız oldu." : "Operation failed."));
      }
    } catch (err: any) {
      toast.error(err.message || (isTr ? "Hata oluştu." : "An error occurred."));
    }
  };

  const handleConvertToExpense = async (id: number, data?: any) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const res = await api.convertPurchaseInvoiceToExpense(id, data, role === 'superadmin' ? storeId : undefined);
      if (res.success) {
        toast.success(res.message || (isTr ? "Fatura başarıyla Gider Faturasına dönüştürüldü." : "Invoice converted to expense."));
        fetchInvoicesData(activeSearch, startDate, endDate, true);
        if (onSave) await onSave(true);
        if (showDetailsModal && selectedInvoice?.id === id) {
          const updated = await api.getPurchaseInvoice(id, role === 'superadmin' ? storeId : undefined);
          setSelectedInvoice(updated);
        }
      } else {
        toast.error(res.error || (isTr ? "İşlem başarısız oldu." : "Operation failed."));
      }
    } catch (err: any) {
      toast.error(err.message || (isTr ? "Hata oluştu." : "An error occurred."));
    }
  };

  return (
    <div className="w-full max-w-full px-2 sm:px-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg sm:text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2 truncate">
          <FileDown className="h-5 w-5 text-indigo-600 shrink-0" />
          <span className="truncate">{isTr ? "Alış Faturaları" : "Purchase Invoices"}</span>
        </h2>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowStats(!showStats)}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border shadow-2xs transition-all cursor-pointer select-none ${
              showStats
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300'
            }`}
            title={isTr ? "Finansal Göstergeler & KDV Özeti" : "Financial Summary & VAT"}
          >
            <Percent className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="hidden sm:inline">{isTr ? "KDV & Finansal Özet" : "Financial Summary"}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${showStats ? 'rotate-180 text-indigo-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowToolbar(!showToolbar)}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border shadow-2xs transition-all cursor-pointer select-none ${
              showToolbar || selectedStatuses.length > 0 || Boolean(search)
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300'
            }`}
            title={isTr ? "Filtre, Arama & İşlemler" : "Filters, Search & Actions"}
          >
            <Search className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="hidden sm:inline">{isTr ? "Filtre, Arama & Ekle" : "Filter, Search & Add"}</span>
            {selectedStatuses.length > 0 && (
              <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-indigo-100 text-indigo-700">
                {selectedStatuses.length}
              </span>
            )}
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${showToolbar ? 'rotate-180 text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showStats && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <PurchaseInvoiceStats 
              isTr={isTr}
              totalDeductibleTax={totalDeductibleTax}
              totalPurchaseAmount={totalPurchaseAmount}
              totalExpenseAmount={totalExpenseAmount}
              totalGrandTotal={totalGrandTotal}
              branding={branding}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showToolbar && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-visible"
          >
            <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-0 w-full">
                {/* Multi-Select Shortened Status Filter Dropdown */}
                <div className="relative shrink-0" ref={statusDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl font-semibold text-xs border transition-all cursor-pointer ${
                      selectedStatuses.length > 0
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                    title={isTr ? "Fatura Durum Filtresi (Çoklu Seçim)" : "Invoice Status Filter (Multi-Select)"}
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline whitespace-nowrap">
                      {selectedStatuses.length === 0
                        ? (isTr ? `Tümü (${invoices.length})` : `All (${invoices.length})`)
                        : selectedStatuses.length === 1
                          ? (selectedStatuses[0] === 'backdated_carryover'
                              ? (isTr ? `Devir (${backdatedCarryoverCount})` : `Carryover (${backdatedCarryoverCount})`)
                              : selectedStatuses[0] === 'operator_pending'
                                ? (isTr ? `Onay Bekleyen (${operatorPendingCount})` : `Approval (${operatorPendingCount})`)
                                : selectedStatuses[0] === 'pending'
                                  ? (isTr ? `Bekleyen (${pendingCount})` : `Pending (${pendingCount})`)
                                  : selectedStatuses[0] === 'approved'
                                    ? (isTr ? `Onaylanan (${approvedCount})` : `Approved (${approvedCount})`)
                                    : selectedStatuses[0] === 'reserved'
                                      ? (isTr ? `Rezerveli (${reservedCount})` : `Reserved (${reservedCount})`)
                                      : selectedStatuses[0] === 'cancelled'
                                        ? (isTr ? `İptal (${cancelledCount})` : `Cancelled (${cancelledCount})`)
                                        : (isTr ? `Gider (${expenseCount})` : `Expense (${expenseCount})`))
                          : (isTr ? `${selectedStatuses.length} Durum` : `${selectedStatuses.length} Selected`)}
                    </span>
                    {selectedStatuses.length > 0 && (
                      <span className="sm:hidden px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-white/25 text-white">
                        {selectedStatuses.length}
                      </span>
                    )}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${statusDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {statusDropdownOpen && (
                    <div className="absolute left-0 top-full mt-1.5 z-50 w-64 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl space-y-1 animate-in fade-in zoom-in-95 duration-150">
                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('all')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.length === 0
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{isTr ? "Tümü" : "All"}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${selectedStatuses.length === 0 ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            {invoices.length}
                          </span>
                          {selectedStatuses.length === 0 && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('operator_pending')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('operator_pending')
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{isTr ? "Onay Bekleyenler" : "Needs Approval"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-amber-100 text-amber-900">
                            {operatorPendingCount}
                          </span>
                          {selectedStatuses.includes('operator_pending') && <Check className="w-3.5 h-3.5 text-amber-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('backdated_carryover')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('backdated_carryover')
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span>{isTr ? "Devir & Ara Tarih" : "Carryover"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-purple-100 text-purple-800">
                            {backdatedCarryoverCount}
                          </span>
                          {selectedStatuses.includes('backdated_carryover') && <Check className="w-3.5 h-3.5 text-purple-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('reserved')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('reserved')
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{isTr ? "Rezerveliler" : "With Reserve"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-amber-100 text-amber-900">
                            {reservedCount}
                          </span>
                          {selectedStatuses.includes('reserved') && <Check className="w-3.5 h-3.5 text-amber-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('pending')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('pending')
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{isTr ? "Bekleyenler" : "Pending"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-amber-100 text-amber-800">
                            {pendingCount}
                          </span>
                          {selectedStatuses.includes('pending') && <Check className="w-3.5 h-3.5 text-amber-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('approved')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('approved')
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{isTr ? "Onaylananlar" : "Approved"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-emerald-100 text-emerald-800">
                            {approvedCount}
                          </span>
                          {selectedStatuses.includes('approved') && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('expense')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('expense')
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Receipt className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{isTr ? "Giderler" : "Expenses"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-blue-100 text-blue-800">
                            {expenseCount}
                          </span>
                          {selectedStatuses.includes('expense') && <Check className="w-3.5 h-3.5 text-blue-600" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatusSelection('cancelled')}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          selectedStatuses.includes('cancelled')
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>{isTr ? "İptal Edilenler" : "Cancelled"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-rose-100 text-rose-800">
                            {cancelledCount}
                          </span>
                          {selectedStatuses.includes('cancelled') && <Check className="w-3.5 h-3.5 text-rose-600" />}
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                {/* Expense Center Filter */}
                <select
                  value={selectedExpenseCenter}
                  onChange={(e) => {
                    setSelectedExpenseCenter(e.target.value);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all outline-none cursor-pointer shrink-0 ${
                    selectedExpenseCenter !== 'all'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                  title={isTr ? "Gider Yerine Göre Filtrele" : "Filter by Expense Center"}
                >
                  <option value="all">{isTr ? "Gider Yeri: Tümü" : "Center: All"}</option>
                  {expenseCenters.map((c) => (
                    <option key={c.key} value={c.key}>{c.name}</option>
                  ))}
                </select>

                {/* Search Input */}
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder={isTr ? "Fatura no, cari, VKN, ürün, tutar, ETTN ara..." : "Search invoice no, company, tax ID, item, amount..."}
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs sm:text-sm"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setActiveSearch("");
                        try {
                          localStorage.removeItem(`purchase_search_${storeId || 'default'}`);
                        } catch {}
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 transition-colors"
                      title={isTr ? "Aramayı Temizle" : "Clear search"}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Date Pickers */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-medium text-slate-600"
                  />
                  <span className="text-slate-300">-</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-medium text-slate-600"
                  />
                </div>
              </div>

              {/* Action Buttons (Icon-only on mobile, text + icon on desktop) */}
              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                {!isViewer && branding?.einvoice_settings?.is_active && (
                  <button 
                    onClick={handleSyncInbox}
                    disabled={syncing}
                    className="p-2 sm:px-3 sm:py-1.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-xl text-xs font-medium transition-all hover:bg-indigo-100 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                    title={isTr ? "Senkronize Et" : "Sync"}
                  >
                    <CloudDownload className={`h-4 w-4 shrink-0 ${syncing ? 'animate-bounce' : ''}`} />
                    <span className="hidden sm:inline whitespace-nowrap">{isTr ? "Senkronize Et" : "Sync"}</span>
                  </button>
                )}
                <button
                  onClick={exportToExcel}
                  className="p-2 sm:px-3 sm:py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-all text-xs font-medium flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  title={isTr ? "Excel'e Aktar" : "Export to Excel"}
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">{isTr ? "Excel" : "Excel"}</span>
                </button>
                {!isViewer && (
                  <button
                    onClick={() => {
                      resetForm();
                      setShowModal(true);
                    }}
                    className="p-2 sm:px-4 sm:py-1.5 bg-slate-900 text-white rounded-xl font-medium text-xs sm:text-sm hover:bg-slate-800 transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    title={isTr ? "Fatura Ekle" : "Add Invoice"}
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline whitespace-nowrap">{isTr ? "Fatura Ekle" : "Add Invoice"}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PurchaseInvoiceTable 
        isViewer={isViewer}
        invoices={filteredInvoices.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage)}
        loading={loading}
        isTr={isTr}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        lastEditedId={lastEditedId}
        handleViewDetails={handleViewDetails}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
        handleCancel={handleRequestCancel}
        handleViewHtml={handleViewHtml}
        handleUpdateTicariStatus={handleUpdateTicariStatus}
        handleUpdatePaymentStatus={handleUpdatePaymentStatus}
        handleConvertToStock={handleConvertToStock}
        handleConvertToExpense={handleConvertToExpense}
        page={safePage}
        totalPages={Math.ceil(filteredInvoices.length / itemsPerPage)}
        setPage={setPage}
        onEditProduct={onEditProduct}
        storeId={role === 'superadmin' ? storeId : undefined}
        products={products}
        companies={propCompanies || companies}
        onViewTransactions={onViewTransactions}
        onRefresh={() => fetchInvoicesData(activeSearch, startDate, endDate, true)}
        onOpenApproval={handleOpenApproval}
        onUpdateItemReserve={handleUpdateItemReserve}
        expenseCenters={expenseCenters}
      />

      {cancelTargetInvoice && (
        <div
          className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => !isCancellingInvoice && setCancelTargetInvoice(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-rose-600 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <XCircle className="w-5 h-5 shrink-0 text-white" />
                <h3 className="text-sm font-semibold truncate">
                  {isTr ? "Alış Faturasını İptal Et / Reddet" : "Cancel / Reject Purchase Invoice"}
                </h3>
              </div>
              <button
                type="button"
                disabled={isCancellingInvoice}
                onClick={() => setCancelTargetInvoice(null)}
                className="p-1 rounded-lg hover:bg-rose-700 text-white/90 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-semibold text-slate-900">
                  {cancelTargetInvoice.invoice_number || cancelTargetInvoice.document_number || `#${cancelTargetInvoice.id}`}
                </div>
                <div className="text-slate-600 truncate">
                  {cancelTargetInvoice.company_name || cancelTargetInvoice.supplier_name || '-'}
                </div>
                <div className="font-mono font-semibold text-slate-900">
                  {Number(cancelTargetInvoice.grand_total || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {cancelTargetInvoice.currency || 'TRY'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 leading-relaxed">
                {isTr
                  ? "Bu işlem faturayı sistemden silmek yerine İPTAL EDİLDİ statüsüne alır. Bağlı tüm stok girişleri, cari hesap alacak/ödeme hareketleri ve kasa/banka kayıtları temizlenir; e-Fatura senkronizasyonu ile tekrar içeri alınması kesin olarak engellenir."
                  : "This marks the invoice as CANCELLED instead of deleting it. All linked stock entries, supplier ledger movements, and treasury transactions will be reverted, and e-Invoice sync will never re-import it."}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {isTr ? "İptal / Red Nedeni (İsteğe Bağlı)" : "Cancellation / Rejection Reason (Optional)"}
                </label>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder={isTr ? "Örn: Red çekildi / Tedarikçi iptal etti" : "e.g., Rejected / Cancelled by supplier"}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isCancellingInvoice}
                  onClick={() => setCancelTargetInvoice(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {isTr ? "Vazgeç" : "Cancel"}
                </button>
                <button
                  type="button"
                  disabled={isCancellingInvoice}
                  onClick={handleConfirmCancel}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isCancellingInvoice && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isTr ? "İptal Et & Kayıtları Temizle" : "Confirm Cancel"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PurchaseInvoiceFormModal 
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        isTr={isTr}
        editingInvoiceId={editingInvoiceId}
        isOfficialEInvoice={Boolean(editingInvoiceEttn)}
        handleSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        companies={companies}
        companyId={companyId}
        setCompanyId={setCompanyId}
        companySearch={companySearch}
        setCompanySearch={setCompanySearch}
        invoiceNumber={invoiceNumber}
        setInvoiceNumber={setInvoiceNumber}
        waybillNumber={waybillNumber}
        setWaybillNumber={setWaybillNumber}
        invoiceDate={invoiceDate}
        setInvoiceDate={setInvoiceDate}
        isExpense={isExpense}
        setIsExpense={setIsExpense}
        expenseCategory={expenseCategory}
        setExpenseCategory={setExpenseCategory}
        expenseCenter={expenseCenter}
        setExpenseCenter={setExpenseCenter}
        isTaxInclusive={isTaxInclusive}
        setIsTaxInclusive={handleTaxInclusiveChange}
        items={items}
        updateItem={updateItem}
        removeItem={removeItem}
        productSearch={productSearch}
        setProductSearch={setProductSearch}
        showProductDropdown={showProductDropdown}
        setShowProductDropdown={setShowProductDropdown}
        filteredProducts={filteredProducts}
        handleAddProduct={handleAddProduct}
        setShowQuickProductModal={setShowQuickProductModal}
        onOpenQuickProduct={(initialQuery) => {
          setQuickProductForm(buildEmptyQuickProductForm(initialQuery));
          setShowQuickProductModal(true);
        }}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        financialAccounts={financialAccounts}
        financialAccountId={financialAccountId}
        setFinancialAccountId={setFinancialAccountId}
        financialAccountName={financialAccountName}
        setFinancialAccountName={setFinancialAccountName}
        checkInstrumentType={checkInstrumentType}
        setCheckInstrumentType={setCheckInstrumentType}
        checkNoteNo={checkNoteNo}
        setCheckNoteNo={setCheckNoteNo}
        checkDueDate={checkDueDate}
        setCheckDueDate={setCheckDueDate}
        checkBankName={checkBankName}
        setCheckBankName={setCheckBankName}
        currency={currency}
        setCurrency={setCurrency}
        exchangeRate={exchangeRate}
        setExchangeRate={setExchangeRate}
        notes={notes}
        setNotes={setNotes}
        totals={totals}
        branding={branding}
        onQuickCariAdd={(searchStr) => {
          setQuickCariSearchInitial(searchStr);
          setShowQuickCariModal(true);
        }}
        onEditProduct={onEditProduct}
        expenseCenters={expenseCenters}
        onAddExpenseCenter={handleAddExpenseCenter}
        onUpdateExpenseCenter={handleUpdateExpenseCenter}
        onAutoMatchExpenseCenters={handleAutoMatchExpenseCenters}
        onAddManualItem={handleAddManualItem}
      />

      <PurchaseInvoiceDetailsModal 
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        invoice={selectedInvoice}
        isTr={isTr}
        handleViewHtml={handleViewHtml}
        onEditProduct={onEditProduct}
        handleConvertToStock={handleConvertToStock}
        handleConvertToExpense={handleConvertToExpense}
        products={products}
        storeId={role === 'superadmin' ? storeId : undefined}
        onOpenApproval={handleOpenApproval}
        expenseCenters={expenseCenters}
        onRefresh={async () => {
          await fetchInvoicesData(activeSearch, startDate, endDate, true);
          if (selectedInvoice?.id) {
            try {
              const updated = await api.getPurchaseInvoice(selectedInvoice.id, role === 'superadmin' ? storeId : undefined);
              if (updated) setSelectedInvoice(updated);
            } catch (e) {
              console.error(e);
            }
          }
        }}
      />

      <PurchaseInvoiceApprovalModal
        isOpen={showApprovalModal}
        onClose={() => {
          setShowApprovalModal(false);
          setApprovalInvoice(null);
        }}
        invoice={approvalInvoice}
        isTr={isTr}
        isCafeRestaurant={isCafeRestaurant}
        products={products}
        expenseCenters={expenseCenters}
        onAddExpenseCenter={handleAddExpenseCenter}
        handleViewHtml={handleViewHtml}
        storeId={role === 'superadmin' ? storeId : undefined}
        warehouses={Array.isArray(branding?.warehouses) ? branding.warehouses : []}
        onApproved={async () => {
          await fetchInvoicesData(activeSearch, startDate, endDate, true);
          if (onSave) await onSave(true);
        }}
      />

      {showHtmlModal && (
        <div className={`fixed inset-0 z-[150] flex items-center justify-center ${isHtmlFullscreen ? 'p-0' : 'p-2 sm:p-4'} bg-slate-900/75 backdrop-blur-sm transition-all`}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`bg-white w-full transition-all duration-200 flex flex-col overflow-hidden shadow-2xl ${
              isHtmlFullscreen 
                ? 'fixed inset-0 w-screen h-screen max-w-none max-h-none rounded-none' 
                : 'max-w-6xl h-[92vh] rounded-2xl sm:rounded-3xl border border-slate-200'
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
                <h3 className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                  {isTr ? "Fatura Resmi Önizleme (GİB HTML)" : "Official Invoice Preview (HTML)"}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button 
                  type="button"
                  onClick={() => setIsHtmlFullscreen(!isHtmlFullscreen)}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  title={isHtmlFullscreen ? (isTr ? "Pencere Boyutuna Dön" : "Exit Fullscreen") : (isTr ? "Tam Ekran Görünüm" : "Fullscreen")}
                >
                  {isHtmlFullscreen ? <Minimize2 className="h-3.5 w-3.5 text-indigo-600" /> : <Maximize2 className="h-3.5 w-3.5 text-slate-600" />}
                  <span className="hidden sm:inline font-semibold">{isHtmlFullscreen ? (isTr ? "Küçült" : "Windowed") : (isTr ? "Tam Ekran" : "Fullscreen")}</span>
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    const iframe = document.getElementById('purchase-invoice-iframe') as HTMLIFrameElement;
                    if (iframe?.contentWindow) {
                      iframe.contentWindow.focus();
                      iframe.contentWindow.print();
                    }
                  }}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isTr ? "Yazdır" : "Print"}</span>
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setShowHtmlModal(false);
                    setIsHtmlFullscreen(false);
                  }} 
                  className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-xl transition-all cursor-pointer"
                  title={isTr ? "Kapat" : "Close"}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className={`relative flex-1 overflow-auto bg-slate-100/90 ${isHtmlFullscreen ? 'p-2 sm:p-4' : 'p-3 sm:p-6'} flex justify-center`}>
              {(purchaseHtmlLoading || !purchaseIframeReady) && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/90 backdrop-blur-xs gap-4 z-10 transition-opacity duration-300">
                   <Loader2 className="h-10 w-10 text-indigo-600 animate-spin" />
                   <p className="text-sm font-medium text-slate-500 animate-pulse uppercase tracking-widest">{isTr ? 'Görsel Hazırlanıyor...' : 'Preparing Preview...'}</p>
                 </div>
              )}
              <iframe 
                id="purchase-invoice-iframe"
                srcDoc={getStyledHtml(selectedHtml)} 
                onLoad={() => setPurchaseIframeReady(true)}
                className={`w-full h-full bg-white shadow-md rounded-2xl min-h-[60vh] border-0 transition-opacity duration-300 ${
                  purchaseIframeReady && !purchaseHtmlLoading ? 'opacity-100' : 'opacity-0'
                }`}
                title="Invoice HTML Preview" 
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>
        </div>
      )}

      <QuickProductModal 
        isOpen={showQuickProductModal}
        onClose={() => {
          setShowQuickProductModal(false);
          setQuickProductForm(buildEmptyQuickProductForm(""));
        }}
        isTr={isTr}
        priceLabel={isTr ? "Fiyatı" : "Price"}
        products={products}
        branding={branding}
        quickProductForm={quickProductForm}
        setQuickProductForm={setQuickProductForm}
        handleQuickProductSubmit={async (e) => {
           e.preventDefault();
           try {
             const rawTax = quickProductForm.tax_rate;
             const resolvedTaxRate =
               rawTax !== undefined && rawTax !== null && String(rawTax).trim() !== "" && !isNaN(Number(rawTax))
                 ? Number(rawTax)
                 : Number(getStoreDefaultTaxRate());
             const payload = {
               ...quickProductForm,
               name: String(quickProductForm.name || "").trim(),
               price: String(quickProductForm.price || "").replace(",", "."),
               tax_rate: resolvedTaxRate,
               stock_quantity: 0,
               labels: ["fatura_kalem_revizyon"],
               status: 'active'
             };
             const res = await api.addProduct(payload, role === 'superadmin' ? storeId : undefined);
             if (!res || res.error || !res.id) {
               throw new Error(res?.error || (isTr ? "Ürün kaydedilemedi." : "Failed to save product."));
             }
             setProducts((p: any[]) => [...p, res]);
             handleAddProduct(res);
             if (onSave) await onSave(true);
             setQuickProductForm(buildEmptyQuickProductForm(""));
             setShowQuickProductModal(false);
             toast.success(isTr ? `"${res.name}" eklendi ve faturaya işlendi.` : `"${res.name}" added.`);
           } catch(err: any) {
             toast.error(err?.message || (isTr ? "Ürün eklenirken hata oluştu." : "Error adding product."));
           }
        }}
      />

      <QuickCariModal
        isOpen={showQuickCariModal}
        onClose={() => setShowQuickCariModal(false)}
        isTr={isTr}
        onSubmit={handleQuickCariSubmit}
        initialValue={quickCariSearchInitial}
      />

      {/* Floating Bulk Action Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div 
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[130] bg-slate-900 border border-slate-800 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-medium">{selectedIds.length}</span>
              <span className="text-sm font-medium text-slate-300">{isTr ? "Seçili Fatura" : "Selected Invoices"}</span>
            </div>
            <div className="h-5 w-px bg-slate-800" />
            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkPrint}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium transition-all flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                {isTr ? "SEÇİLENLERİ YAZDIR" : "PRINT SELECTED"}
              </button>
              <button
                onClick={exportToExcel}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-medium transition-all flex items-center gap-2"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {isTr ? "EXCEL AKTAR" : "EXPORT EXCEL"}
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="p-2 hover:bg-slate-800 rounded-xl transition-all text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden container that is only displayed during @media print printing */}
      {isBulkPrinting && (
        <div id="print-invoice-wrapper" className="print-section bg-white text-slate-900 font-sans p-6">
          {invoices.filter((inv: any) => selectedIds.includes(inv.id)).map((invoice: any, idx: number) => (
            <div key={invoice.id} className="mb-12 border-b-2 border-dashed border-slate-300 pb-12" style={{ pageBreakAfter: 'always' }}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-2xl font-medium tracking-tight text-slate-900">{branding?.store_name || "Seçkin Mağaza"}</h1>
                  <p className="text-xs text-slate-500 mt-1">{isTr ? 'Alış Faturası' : 'Purchase Invoice'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">{invoice.invoice_number}</p>
                  <p className="text-xs text-slate-500">{formatDateTR(invoice.invoice_date)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-8 text-xs">
                <div>
                  <p className="font-medium text-slate-400 uppercase tracking-widest mb-1">{isTr ? 'SATICI (TEDARİKÇİ)' : 'SUPPLIER'}</p>
                  <p className="font-medium text-slate-800 text-sm">{invoice.company_name}</p>
                  {invoice.tax_number && <p className="text-slate-500 mt-1">{isTr ? "VKN/TCKN:" : "Tax ID:"} {invoice.tax_number}</p>}
                </div>
                <div className="text-right">
                  <p className="font-medium text-slate-400 uppercase tracking-widest mb-1">{isTr ? 'FATURA DETAYI' : 'DETAILS'}</p>
                  <p className="text-slate-600"><span className="font-medium">{isTr ? 'Para Birimi:' : 'Currency:'}</span> {invoice.currency}</p>
                  <p className="text-slate-600"><span className="font-medium">{isTr ? 'Ödeme Yöntemi:' : 'Payment:'}</span> {
                    invoice.payment_method === 'cash' ? (isTr ? 'Nakit' : 'Cash')
                    : invoice.payment_method === 'bank' ? (isTr ? 'Banka Havalesi / EFT' : 'Bank Transfer')
                    : invoice.payment_method === 'credit_card' ? (isTr ? 'Kredi Kartı' : 'Credit Card')
                    : invoice.payment_method === 'check_promissory' ? (isTr ? 'Çek / Senet' : 'Check / Note')
                    : invoice.payment_method === 'marketplace_vault' ? (isTr ? 'Pazaryeri Kasası (Mahsup)' : 'Marketplace Vault')
                    : (isTr ? 'Vadeli' : 'Term')
                  }</p>
                </div>
              </div>

              <table className="w-full text-left text-xs border-collapse border border-slate-200 mb-8">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase font-medium border-b border-slate-200">
                    <th className="p-2 border border-slate-200">{isTr ? 'Ürün/Hizmet' : 'Product/Service'}</th>
                    <th className="p-2 border border-slate-200 text-center">{isTr ? 'Miktar' : 'Qty'}</th>
                    <th className="p-2 border border-slate-200 text-right">{isTr ? 'Birim Fiyat' : 'Price'}</th>
                    <th className="p-2 border border-slate-200 text-center">{isTr ? 'KDV %' : 'VAT %'}</th>
                    <th className="p-2 border border-slate-200 text-right">{isTr ? 'Toplam' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody>
                  {(invoice.items || []).map((item: any, i: number) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="p-2 border border-slate-200 font-medium">{item.product_name}</td>
                      <td className="p-2 border border-slate-200 text-center">
                        {isCafeRestaurant ? (
                          <>
                            {item.quantity} {item.unit_code || 'Adet'}
                            {item.system_quantity != null && (
                              <div className="text-[10px] text-indigo-600 mt-1">
                                {isTr ? 'Sis: ' : 'Sys: '} {item.system_quantity} {item.system_unit_code}
                              </div>
                            )}
                          </>
                        ) : (
                          item.quantity
                        )}
                      </td>
                      <td className="p-2 border border-slate-200 text-right">{Number(item.unit_price).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</td>
                      <td className="p-2 border border-slate-200 text-center">%{item.tax_rate}</td>
                      <td className="p-2 border border-slate-200 text-right font-medium">{resolvePurchaseItemLineTotal(item, Boolean(invoice.is_tax_inclusive)).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between items-start text-xs">
                <div className="max-w-md italic text-slate-500">
                  {invoice.notes && <p className="mb-2"><span className="font-medium">{isTr ? 'Not:' : 'Note:'}</span> {invoice.notes}</p>}
                </div>
                <div className="w-64 space-y-1.5 text-right font-semibold">
                  <div className="flex justify-between text-slate-500">
                    <span>{isTr ? 'Ara Toplam' : 'Subtotal'}</span>
                    <span>{Number(invoice.total_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>{isTr ? 'KDV Toplam' : 'VAT Total'}</span>
                    <span>{Number(invoice.tax_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium border-t border-slate-200 pt-2 text-indigo-600">
                    <span>{isTr ? 'Genel Toplam' : 'Grand Total'}</span>
                    <span>{Number(invoice.grand_total).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
