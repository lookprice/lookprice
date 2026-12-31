import { toast } from "sonner";
import React, { useState, useEffect, useDeferredValue, useRef, useCallback } from "react";
import { resolveEffectiveTaxInclusive } from "../utils/invoiceTaxGuard";
import { 
  Plus, 
  Search, 
  Trash2, 
  FileDown, 
  Eye, 
  X, 
  Save, 
  Calendar, 
  User as UserIcon, 
  Hash, 
  Package, 
  CreditCard, 
  Percent, 
  FileSpreadsheet, 
  FileText, 
  FileSearch, 
  CheckCircle2, 
  Edit, 
  Building2, 
  Printer, 
  CloudUpload, 
  CloudOff,
  RefreshCw, 
  Loader2, 
  XCircle,
  Truck,
  Clock,
  AlertTriangle,
  Check,
  Store,
  ChevronDown,
  Globe,
  Box,
  Tag,
  Layers,
  ShoppingBag
} from "lucide-react";
import { normalizeSearch, matchesInvoiceSearch, matchProductSearch } from "../lib/searchUtils";
import { formatDateTR, formatFileDateTR, toLocalDateInputValue } from "../utils/formatUtils";
import { getConnectedMarketplaces } from "../utils/marketplaceEStores";
import { motion, AnimatePresence } from "motion/react";
// import * as XLSX from 'xlsx';
import { useReactToPrint } from 'react-to-print';

import { SalesInvoiceStats } from "./dashboard/invoices/sales/SalesInvoiceStats";
import { SalesInvoiceTable } from "./dashboard/invoices/sales/SalesInvoiceTable";
import { SalesInvoiceDetailsModal } from "./dashboard/invoices/sales/SalesInvoiceDetailsModal";
import { SalesInvoiceHtmlModal } from "./dashboard/invoices/sales/SalesInvoiceHtmlModal";
import { QuickProductModal } from "./dashboard/invoices/sales/QuickProductModal";
import { QuickCariModal } from "./dashboard/invoices/sales/QuickCariModal";
import { SalesInvoiceFormModal } from "./dashboard/invoices/sales/SalesInvoiceFormModal";
import { SalesInvoiceWaybillModal } from "./dashboard/invoices/sales/SalesInvoiceWaybillModal";
import { calculateInvoiceTotals } from "../lib/invoiceUtils";

export default function SalesInvoices({ storeId: initialStoreId, currentStoreId, role, lang, api, branding, companies: propCompanies, onViewTransactions, onSave, initialData, onCloseInitialData, products: propProducts, onEditProduct, initialStatusFilter, onClearInitialFilter, isViewer = false }: any) {
  const storeId = initialStoreId || currentStoreId;
  const isTr = lang === 'tr';
  const isTrBoolean = isTr;

  // Data States
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI States
  const [showModal, setShowModal] = useState(false);
  const lastSyncedIdRef = useRef<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showWaybillModal, setShowWaybillModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [search, setSearch] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQ = urlParams.get('q') || urlParams.get('search');
      if (urlQ) return urlQ;
      return localStorage.getItem(`sales_search_${storeId || 'default'}`) || "";
    } catch {
      return "";
    }
  });
  const [activeSearch, setActiveSearch] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQ = urlParams.get('q') || urlParams.get('search');
      if (urlQ) return urlQ;
      return localStorage.getItem(`sales_search_${storeId || 'default'}`) || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    try {
      if (search) {
        localStorage.setItem(`sales_search_${storeId || 'default'}`, search);
      } else {
        localStorage.removeItem(`sales_search_${storeId || 'default'}`);
      }
    } catch {}
  }, [search, storeId]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return toLocalDateInputValue(new Date(d.getFullYear(), d.getMonth() - 1, 1));
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    return toLocalDateInputValue(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isBulkPrinting, setIsBulkPrinting] = useState(false);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const [htmlLoading, setHtmlLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'not_sent' | 'draft' | 'rejected'>(() => {
    if (initialStatusFilter && ['not_sent', 'draft', 'rejected'].includes(initialStatusFilter)) {
      return initialStatusFilter;
    }
    return 'all';
  });

  useEffect(() => {
    if (initialStatusFilter && ['all', 'not_sent', 'draft', 'rejected'].includes(initialStatusFilter)) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  const [marketplaceFilter, setMarketplaceFilter] = useState<'all' | 'web' | 'trendyol' | 'hepsiburada' | 'amazon' | 'n11' | 'pazarama'>('all');
  const [showStats, setShowStats] = useState(false);
  const [showSearchToolbar, setShowSearchToolbar] = useState(true);
  const [showStatusFilters, setShowStatusFilters] = useState(false);
  const [page, setPage] = useState(1);
  const itemsPerPage = 15;

  // E-Marketplace Filter Eligibility (Condition 1: shopLP store, Condition 2: At least 1 marketplace API connected)
  const connectedMarketplaces = getConnectedMarketplaces(branding);
  const isShopLpStore = Boolean(
    branding?.store_type === 'shop' ||
    branding?.store_type === 'product' ||
    branding?.store_type === 'retail' ||
    (branding?.store_type !== 'cafe_restaurant' &&
     branding?.store_type !== 'real_estate' &&
     branding?.store_type !== 'motor_vehicle' &&
     branding?.store_type !== 'corporate_website' &&
     branding?.store_type !== 'portfolio' &&
     branding?.page_layout_settings?.sector !== 'cafe_restaurant' &&
     branding?.page_layout_settings?.sector !== 'real_estate' &&
     branding?.page_layout_settings?.sector !== 'automotive' &&
     branding?.page_layout_settings?.sector !== 'corporate_website')
  );
  const showMarketplaceFilter = isShopLpStore && connectedMarketplaces.hasAnyConnected;

  const [marketplaceDropdownOpen, setMarketplaceDropdownOpen] = useState(false);
  const marketplaceDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (marketplaceDropdownRef.current && !marketplaceDropdownRef.current.contains(event.target as Node)) {
        setMarketplaceDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isAmazonInv = (inv: any) => {
    const invNum = (inv.invoice_number || '').toUpperCase();
    const pMethod = (inv.payment_method || '').toLowerCase().trim();
    const notes = (inv.notes || '').toLowerCase().trim();
    const invType = (inv.invoice_type || '').toLowerCase();

    return (
      invNum.startsWith('AMZ-') ||
      pMethod === 'amazon satış' ||
      pMethod === 'amazon' ||
      (invType === 'marketplace' && (pMethod.includes('amazon') || notes.startsWith('amazon siparişi')))
    );
  };

  const isTrendyolInv = (inv: any) => {
    const invNum = (inv.invoice_number || '').toUpperCase();
    const pMethod = (inv.payment_method || '').toLowerCase().trim();
    const notes = (inv.notes || '').toLowerCase().trim();
    const invType = (inv.invoice_type || '').toLowerCase();

    return (
      invNum.startsWith('TY-') ||
      pMethod === 'trendyol satış' ||
      pMethod === 'trendyol' ||
      (invType === 'marketplace' && (pMethod.includes('trendyol') || notes.startsWith('trendyol siparişi')))
    );
  };

  const isHepsiburadaInv = (inv: any) => {
    const invNum = (inv.invoice_number || '').toUpperCase();
    const pMethod = (inv.payment_method || '').toLowerCase().trim();
    const notes = (inv.notes || '').toLowerCase().trim();
    const invType = (inv.invoice_type || '').toLowerCase();

    return (
      invNum.startsWith('HB-') ||
      pMethod === 'hepsiburada satış' ||
      pMethod === 'hepsiburada' ||
      (invType === 'marketplace' && (pMethod.includes('hepsiburada') || notes.startsWith('hepsiburada siparişi')))
    );
  };

  const isN11Inv = (inv: any) => {
    const invNum = (inv.invoice_number || '').toUpperCase();
    const pMethod = (inv.payment_method || '').toLowerCase().trim();
    const notes = (inv.notes || '').toLowerCase().trim();
    const invType = (inv.invoice_type || '').toLowerCase();

    return (
      invNum.startsWith('N11-') ||
      pMethod === 'n11 satış' ||
      pMethod === 'n11' ||
      (invType === 'marketplace' && (pMethod.includes('n11') || notes.startsWith('n11 siparişi')))
    );
  };

  const isPazaramaInv = (inv: any) => {
    const invNum = (inv.invoice_number || '').toUpperCase();
    const pMethod = (inv.payment_method || '').toLowerCase().trim();
    const notes = (inv.notes || '').toLowerCase().trim();
    const invType = (inv.invoice_type || '').toLowerCase();

    return (
      invNum.startsWith('PZR-') ||
      invNum.startsWith('PAZARAMA-') ||
      pMethod === 'pazarama satış' ||
      pMethod === 'pazarama' ||
      (invType === 'marketplace' && (pMethod.includes('pazarama') || notes.startsWith('pazarama siparişi')))
    );
  };

  const matchesMarketplaceFilter = (inv: any) => {
    if (!showMarketplaceFilter || marketplaceFilter === 'all') return true;

    if (marketplaceFilter === 'amazon') return isAmazonInv(inv);
    if (marketplaceFilter === 'trendyol') return isTrendyolInv(inv);
    if (marketplaceFilter === 'hepsiburada') return isHepsiburadaInv(inv);
    if (marketplaceFilter === 'n11') return isN11Inv(inv);
    if (marketplaceFilter === 'pazarama') return isPazaramaInv(inv);
    if (marketplaceFilter === 'web') {
      const isMp = isAmazonInv(inv) || isTrendyolInv(inv) || isHepsiburadaInv(inv) || isN11Inv(inv) || isPazaramaInv(inv);
      return !isMp;
    }
    return true;
  };
  
  // Marketplace Shipment States
  const [showMarketplaceShipModal, setShowMarketplaceShipModal] = useState(false);
  const [selectedMarketplaceInv, setSelectedMarketplaceInv] = useState<any>(null);
  const [carrierCode, setCarrierCode] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shippingSubmitting, setShippingSubmitting] = useState(false);

  // Short format dd/mm/yy for terms
  const formatDueDateShort = useCallback((dStr: string) => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length === 3) {
      const y = parts[0];
      const m = parts[1];
      const d = parts[2];
      return `${d}/${m}/${y.slice(-2)}`;
    }
    return dStr;
  }, []);

  // Full notes helper including "İrsaliye Yerine Geçer", bank details, and payment terms / late fee
  const buildFullNotesWithTerms = useCallback((currentNotes: string, targetDueDate: string, targetDueDays: number, targetLateRate: number) => {
    const parts: string[] = ["İrsaliye Yerine Geçer."];

    if (targetDueDays > 0 && targetDueDate) {
      const formattedD = formatDueDateShort(targetDueDate);
      let termLine = `Vade Tarihi: ${formattedD} - Vadeniz ${targetDueDays} Gündür.`;
      if (targetLateRate > 0) {
        termLine += ` Vadesinde ödenmeyen faturalar için %${targetLateRate} vade farkı uygulanır.`;
      }
      parts.push(termLine);
    }

    const bankDetails = branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details;
    if (bankDetails && String(bankDetails).trim()) {
      parts.push(`Banka Hesap ve IBAN Bilgileri:\n${String(bankDetails).trim()}`);
    }

    // Preserve custom lines user might have entered
    if (currentNotes) {
      const customLines = currentNotes.split('\n')
        .map(l => l.trim())
        .filter(l => l &&
          !l.includes("İrsaliye Yerine Geçer") &&
          !l.startsWith("Vade Tarihi:") &&
          !l.includes("Vadeniz") &&
          !l.includes("vade farkı uygulanır") &&
          !l.includes("Banka Hesap ve IBAN") &&
          !l.includes("IBAN:") &&
          !l.startsWith("TR")
        );
      if (customLines.length > 0) {
        parts.push(customLines.join('\n'));
      }
    }

    return parts.join("\n\n");
  }, [branding?.payment_settings?.bank_details, branding?.payment_settings?.hotel_bank_details, formatDueDateShort]);

  // Default notes helper including "İrsaliye Yerine Geçer" and store bank/IBAN details
  const getDefaultNotes = useCallback(() => {
    const parts: string[] = ["İrsaliye Yerine Geçer."];
    const bankDetails = branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details;
    if (bankDetails && String(bankDetails).trim()) {
      parts.push(`Banka Hesap ve IBAN Bilgileri:\n${String(bankDetails).trim()}`);
    }
    return parts.join("\n\n");
  }, [branding?.payment_settings?.bank_details, branding?.payment_settings?.hotel_bank_details]);

  // Form States
  const [customerId, setCustomerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [waybillNumber, setWaybillNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(() => toLocalDateInputValue());
  const [invoiceTime, setInvoiceTime] = useState(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
  const [dueDate, setDueDate] = useState("");
  const [dueDays, setDueDays] = useState<number>(0);
  const [lateInterestRate, setLateInterestRate] = useState<number>(0);
  const [notes, setNotes] = useState(() => {
    const parts: string[] = ["İrsaliye Yerine Geçer."];
    const bankDetails = branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details;
    if (bankDetails && String(bankDetails).trim()) {
      parts.push(`Banka Hesap ve IBAN Bilgileri:\n${String(bankDetails).trim()}`);
    }
    return parts.join("\n\n");
  });
  const [items, setItems] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const deferredProductSearch = useDeferredValue(productSearch);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'term' | 'cash' | 'credit_card' | 'bank' | 'check_promissory'>('term');
  const [financialAccounts, setFinancialAccounts] = useState<any[]>([]);
  const [financialAccountId, setFinancialAccountId] = useState<string>("");
  const [financialAccountName, setFinancialAccountName] = useState<string>("");
  const [checkInstrumentType, setCheckInstrumentType] = useState<'check' | 'promissory_note'>('check');
  const [checkNoteNo, setCheckNoteNo] = useState<string>("");
  const [checkDueDate, setCheckDueDate] = useState<string>("");
  const [checkBankName, setCheckBankName] = useState<string>("");
  const [currency, setCurrency] = useState(branding?.default_currency || 'TRY');
  const [exchangeRate, setExchangeRate] = useState("1");
  const [status, setStatus] = useState<'draft' | 'approved' | 'cancelled'>('draft');
  const [eDocumentType, setEDocumentType] = useState<string | null>(null);
  const [invoiceProfile, setInvoiceProfile] = useState<'TEMELFATURA' | 'TICARIFATURA' | 'EARSIVFATURA'>('TICARIFATURA');
  const [giInvoiceType, setGiInvoiceType] = useState<string>('SATIS');
  const [isReturn, setIsReturn] = useState(false);
  const [returnInvoiceNumber, setReturnInvoiceNumber] = useState("");
  const [returnInvoiceDate, setReturnInvoiceDate] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [exemptionReasonCode, setExemptionReasonCode] = useState("");
  const [exemptionReasonText, setExemptionReasonText] = useState("");
  const [withholdingTaxCode, setWithholdingTaxCode] = useState("");
  const [isCheckingTaxpayer, setIsCheckingTaxpayer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<number | null>(null);
  const [saleId, setSaleId] = useState<number | null>(null);
  const [isTaxInclusive, setIsTaxInclusive] = useState(false);
  const [editTaxNumber, setEditTaxNumber] = useState("");
  const [editTaxOffice, setEditTaxOffice] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [customerDistrict, setCustomerDistrict] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerCountry, setCustomerCountry] = useState("");
  const [paymentCurrency, setPaymentCurrency] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentExchangeRate, setPaymentExchangeRate] = useState("");
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const deferredCustomerSearch = useDeferredValue(customerSearch);
  const [lastEditedId, setLastEditedId] = useState<number | null>(null);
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

  const handleQuickCariSubmit = async (data: any) => {
    try {
      if (data.type === 'company') {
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
        setCustomerId("");
        setCustomerSearch(newCompany.title || newCompany.company_title || "");
      } else {
        const newCust = await api.addCustomer({
          name: data.title,
          phone: data.phone,
          email: data.email,
          currency: data.currency,
          address: data.address,
          status: 'active'
        }, storeId);
        if (!newCust || newCust.error || !newCust.id) {
          throw new Error(newCust?.error || (isTr ? "Müşteri kaydedilemedi" : "Customer register failed"));
        }
        setCustomers((prev: any) => [...prev, newCust]);
        setCustomerId(String(newCust.id));
        setCompanyId("");
        setCustomerSearch(newCust.name || newCust.customer_name || "");
      }
      setShowQuickCariModal(false);
      toast.success(isTr ? "Cari başarıyla kaydedildi" : "Cari successfully registered");
    } catch (err: any) {
      toast.error(err.message || (isTr ? "Cari kaydedilemedi" : "Cari register failed"));
    }
  };

  const invoiceRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: invoiceRef });

  const selectedCompany = companies.find((c: any) => String(c.id) === String(companyId));
  const selectedCustomer = customers.find((c: any) => String(c.id) === String(customerId));

  const [dispatchingMpInvoiceId, setDispatchingMpInvoiceId] = useState<number | null>(null);
  const [batchDispatchingMp, setBatchDispatchingMp] = useState(false);

  const handleDispatchMarketplaceInvoice = async (inv: any) => {
    if (!isShopLpStore || !inv?.id) return;
    setDispatchingMpInvoiceId(inv.id);
    try {
      const targetStoreId = role === 'superadmin' ? (storeId || undefined) : undefined;
      const force = inv.marketplace_invoice_status === 'sent';
      const res: any = await api.dispatchMarketplaceInvoice(inv.id, { force, storeId: targetStoreId });
      if (res?.success) {
        toast.success(res.message || (isTr ? "Fatura pazaryerine başarıyla yüklendi." : "Invoice uploaded to marketplace."));
      } else {
        toast.error(res?.message || (isTr ? "Pazaryerine fatura yüklenemedi." : "Marketplace invoice upload failed."));
      }
      fetchInvoicesData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || err?.message || (isTr ? "Pazaryerine fatura yüklenirken hata oluştu." : "Marketplace invoice upload error."));
      fetchInvoicesData();
    } finally {
      setDispatchingMpInvoiceId(null);
    }
  };

  const handleBatchDispatchMarketplaceInvoices = async () => {
    if (!isShopLpStore) return;
    setBatchDispatchingMp(true);
    try {
      const targetStoreId = role === 'superadmin' ? (storeId || undefined) : undefined;
      const res: any = await api.dispatchMarketplaceInvoicesBatch({ limit: 25, storeId: targetStoreId });
      if (res?.processed === 0) {
        toast.info(isTr ? "Pazaryerine yükleme bekleyen GİB onaylı fatura bulunamadı." : "No pending GİB-approved marketplace invoices found.");
      } else {
        toast.success(
          isTr
            ? `Pazaryeri toplu fatura gönderimi: ${res.sent || 0} iletildi, ${res.failed || 0} hatalı.`
            : `Marketplace batch invoice dispatch: ${res.sent || 0} sent, ${res.failed || 0} failed.`
        );
      }
      fetchInvoicesData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || (isTr ? "Toplu pazaryeri fatura gönderimi başarısız." : "Batch marketplace dispatch failed."));
    } finally {
      setBatchDispatchingMp(false);
    }
  };

  const handleMarketplaceShip = (inv: any) => {
    setSelectedMarketplaceInv(inv);
    setCarrierCode("");
    setTrackingNumber("");
    setShowMarketplaceShipModal(true);
  };

  const submitMarketplaceShipment = async () => {
    if (!carrierCode || !trackingNumber) {
      toast.error(isTr ? "Kargo firması ve takip numarası zorunludur." : "Carrier and tracking number are required.");
      return;
    }
    
    setShippingSubmitting(true);
    try {
      const notes = selectedMarketplaceInv?.notes || "";
      let platform = "unknown";
      if (notes.toLowerCase().includes("amazon")) platform = "amazon";
      
      if (platform === "amazon") {
        const orderIdMatch = notes.match(/Amazon Siparişi:\s*([A-Za-z0-9\-]+)/i);
        const orderIdStr = orderIdMatch ? orderIdMatch[1] : null;
        
        if (orderIdStr) {
          await api.post(`/api/integrations/amazon/orders/${orderIdStr.trim()}/ship`, {
            carrierCode,
            trackingNumber,
            storeId: role === 'superadmin' ? (storeId || undefined) : undefined
          });
          toast.success(isTr ? "Kargo bildirimi Amazon'a başarıyla iletildi." : "Shipment tracking submitted to Amazon.");
          setShowMarketplaceShipModal(false);
          fetchInvoicesData();
        } else {
          toast.error(isTr ? "Sipariş ID bulunamadı." : "Order ID not found in notes.");
        }
      } else {
        toast.error(isTr ? "Bu platform için kargo bildirimi aktif değil." : "Shipment tracking not active for this platform.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Kargo bildirimi sırasında hata oluştu.");
    } finally {
      setShippingSubmitting(false);
    }
  };

  // Data Fetching
  const fetchInvoicesData = async (searchStr?: string, sDate?: string, eDate?: string, silent = false) => {
    if (role === 'superadmin' && !storeId) return;
    if (!silent) setLoading(true);
    try {
      const effectiveSearch = searchStr !== undefined ? searchStr : (activeSearch || search || "");
      const [invRes, custRes, compRes, prodRes, accRes] = await Promise.all([
        api.getSalesInvoices(role === 'superadmin' ? storeId : undefined, effectiveSearch, sDate || startDate, eDate || endDate),
        api.getCustomers(role === 'superadmin' ? storeId : undefined),
        api.getCompanies(true, role === 'superadmin' ? storeId : undefined),
        api.getProducts("", role === 'superadmin' ? storeId : undefined),
        api.getFinancialAccounts(role === 'superadmin' ? storeId : undefined).catch(() => [])
      ]);
      setInvoices(Array.isArray(invRes) ? invRes : []);
      setCustomers(Array.isArray(custRes) ? custRes : []);
      setCompanies(Array.isArray(compRes) ? compRes : []);
      if (Array.isArray(prodRes)) {
        setProducts(prodRes);
      } else {
        if (prodRes && (prodRes as any).error) {
          console.warn("SalesInvoices getProducts error:", (prodRes as any).error);
        }
        if (Array.isArray(propProducts) && propProducts.length > 0) {
          setProducts((prev) => (prev.length > 0 ? prev : propProducts));
        }
      }
      setFinancialAccounts(Array.isArray(accRes) ? accRes : []);
    } catch (error) {
      console.error("Error fetching sales invoices data:", error);
    } finally {
      setLoading(false);
    }
  };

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

  // Synchronize product updates immediately when edited from anywhere (including details modal)
  useEffect(() => {
    const handleProductUpdated = (e: any) => {
      const updatedProduct = e.detail?.product;
      const prodId = e.detail?.productId;
      if (!updatedProduct && !prodId) return;

      const normName = updatedProduct?.name;
      const normBarcode = updatedProduct?.barcode;
      const normPrice = updatedProduct?.price;
      const normTax = updatedProduct?.tax_rate;

      // Update internal products
      setProducts((prev: any[]) =>
        prev.map((p: any) =>
          (prodId && Number(p.id) === Number(prodId)) || (normBarcode && p.barcode === normBarcode)
            ? { ...p, ...updatedProduct }
            : p
        )
      );

      // Update currently open details modal
      setSelectedInvoice((prevInv: any) => {
        if (!prevInv || !Array.isArray(prevInv.items)) return prevInv;
        let changed = false;
        const newItems = prevInv.items.map((item: any) => {
          const isMatch =
            (prodId && Number(item.product_id) === Number(prodId)) ||
            (normBarcode && item.barcode && item.barcode.trim() === normBarcode.trim());
          if (isMatch) {
            changed = true;
            return {
              ...item,
              product_name: normName || item.product_name,
              barcode: normBarcode || item.barcode,
              unit_price: normPrice !== undefined ? normPrice : item.unit_price,
              tax_rate: normTax !== undefined ? normTax : item.tax_rate
            };
          }
          return item;
        });
        return changed ? { ...prevInv, items: newItems } : prevInv;
      });

      // Silently refresh invoices list in background
      fetchInvoicesData(activeSearch, startDate, endDate, true);
    };

    window.addEventListener('lp_product_updated', handleProductUpdated);
    return () => {
      window.removeEventListener('lp_product_updated', handleProductUpdated);
    };
  }, [activeSearch, startDate, endDate]);

  // Initial Data Handling
  useEffect(() => {
    if (initialData) {
      setEditingInvoiceId(null);
      setSaleId(initialData.sale_id || null);
      setCustomerId(initialData.customer_id || "");
      setCompanyId(initialData.company_id || "");
      setCustomerSearch(initialData.customer_name || initialData.company_title || "");
      setInvoiceNumber(initialData.invoice_number || `SATIŞ-${new Date().getTime().toString().slice(-6)}`);
      let initialNotes = (initialData.notes || "").trim();
      if (!initialNotes) {
        initialNotes = getDefaultNotes();
      } else {
        if (!initialNotes.includes("İrsaliye Yerine Geçer")) {
          initialNotes = `İrsaliye Yerine Geçer.\n\n${initialNotes}`;
        }
        const bankDetails = branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details;
        if (bankDetails && String(bankDetails).trim() && !initialNotes.includes(String(bankDetails).trim().substring(0, 10))) {
          initialNotes = `${initialNotes}\n\nBanka Hesap ve IBAN Bilgileri:\n${String(bankDetails).trim()}`;
        }
      }
      setNotes(initialNotes);
      setItems(initialData.items || []);
      const defaultCurr = String(branding?.default_currency || 'TRY').toUpperCase();
      const initCurr = String(initialData.currency || defaultCurr).toUpperCase();
      setCurrency(initCurr);
      if (initCurr === defaultCurr) {
        setExchangeRate("1");
      } else {
        const passedRate = Number(initialData.exchange_rate);
        if (passedRate > 0 && (defaultCurr !== 'TRY' || Math.abs(passedRate - 1) > 0.00001)) {
          setExchangeRate(String(passedRate));
        } else {
          const rates = branding?.currency_rates || {};
          const targetTry = initCurr === 'TRY' ? 1 : Number(rates[initCurr]);
          const defTry = defaultCurr === 'TRY' ? 1 : Number(rates[defaultCurr]);
          const autoRate = targetTry > 0 && defTry > 0 ? Number((targetTry / defTry).toFixed(4)) : 0;
          setExchangeRate(autoRate > 0 ? String(autoRate) : "");
        }
      }
      setPaymentMethod(initialData.payment_method || 'term');
      setEDocumentType(initialData.e_document_type || null);
      setGiInvoiceType(initialData.gi_invoice_type || 'SATIS');
      setCustomerEmail(initialData.customer_email || "");
      setEditAddress(initialData.address || initialData.customer_address || "");
      setCustomerDistrict(initialData.customer_district || initialData.district || "");
      setCustomerCity(initialData.customer_city || initialData.city || "");
      setCustomerCountry(initialData.customer_country || initialData.country || "");
      setPaymentCurrency(initialData.payment_currency || "");
      setPaymentAmount(initialData.payment_amount ? String(initialData.payment_amount) : "");
      setPaymentExchangeRate(initialData.payment_exchange_rate ? String(initialData.payment_exchange_rate) : "");
      setExemptionReasonCode(initialData.gi_exemption_reason_code || "");
      setWithholdingTaxCode(initialData.gi_withholding_tax_code || "");
      setReturnInvoiceNumber(initialData.return_invoice_number || "");
      setReturnInvoiceDate(initialData.return_invoice_date || "");
      setIsReturn((initialData.gi_invoice_type || 'SATIS') === 'IADE');
      setIsNewCustomer(false);
      setIsTaxInclusive(initialData.is_tax_inclusive !== undefined ? initialData.is_tax_inclusive : true);
      setShowModal(true);
      if (onCloseInitialData) onCloseInitialData();
    }
  }, [initialData, branding, onCloseInitialData, getDefaultNotes]);

  // Keep default notes up-to-date with store branding bank details when modal is fresh
  useEffect(() => {
    if (!editingInvoiceId && !initialData) {
      setNotes((prev) => {
        if (!prev || prev === "İrsaliye Yerine Geçer.") {
          return getDefaultNotes();
        }
        return prev;
      });
    }
  }, [getDefaultNotes, editingInvoiceId, initialData]);

  // Taxpayer Checking
  useEffect(() => {
    const fetchTaxType = async () => {
      if (!branding?.einvoice_settings?.is_active || editingInvoiceId) return;
      let vkn = selectedCompany?.tax_number || selectedCustomer?.tax_number || "";
      if (vkn && (vkn.length === 10 || vkn.length === 11)) {
        try {
          const res = await api.checkTaxpayer(vkn, role === 'superadmin' ? storeId : undefined);
          if (res.documentType === 'E-FATURA') {
            if (invoiceProfile === 'EARSIVFATURA') setInvoiceProfile('TICARIFATURA');
            setEDocumentType('E-FATURA');
          } else {
            setInvoiceProfile('EARSIVFATURA');
            setEDocumentType('E-ARŞİV');
          }
        } catch (err) {
          setEDocumentType('E-ARŞİV');
        }
      }
    };
    fetchTaxType();
  }, [companyId, customerId, selectedCompany, selectedCustomer, editingInvoiceId]);

  // Reset lastSyncedIdRef on modal open/close
  useEffect(() => {
    if (!showModal) {
      lastSyncedIdRef.current = null;
    }
  }, [showModal]);

  // Sync selected cari details to form states
  useEffect(() => {
    const currentId = companyId ? `company-${companyId}` : customerId ? `customer-${customerId}` : "";
    if (currentId !== lastSyncedIdRef.current) {
      if (selectedCompany) {
        setEditTaxNumber(selectedCompany.tax_number || "");
        setEditTaxOffice(selectedCompany.tax_office || "");
        setEditAddress(selectedCompany.address || "");
        setCustomerDistrict(selectedCompany.district || "");
        setCustomerCity(selectedCompany.city || "");
        setCustomerCountry(selectedCompany.country || "");
        setCustomerEmail(selectedCompany.email || "");
        setCustomerSearch(selectedCompany.title || selectedCompany.company_title || "");

        // Auto assign payment terms from company
        const compDueDays = Number(selectedCompany.due_days || 0);
        const compLateRate = Number(selectedCompany.late_interest_rate || 0);
        setDueDays(compDueDays);
        setLateInterestRate(compLateRate);

        if (compDueDays > 0) {
          setPaymentMethod('term');
          const baseD = invoiceDate ? new Date(invoiceDate) : new Date();
          baseD.setDate(baseD.getDate() + compDueDays);
          const autoDueDate = baseD.toISOString().split('T')[0];
          setDueDate(autoDueDate);
          setNotes(prev => buildFullNotesWithTerms(prev, autoDueDate, compDueDays, compLateRate));
        }

        lastSyncedIdRef.current = currentId;
      } else if (selectedCustomer) {
        setEditTaxNumber(selectedCustomer.tax_number || "");
        setEditTaxOffice(selectedCustomer.tax_office || "");
        setEditAddress(selectedCustomer.address || "");
        setCustomerDistrict(selectedCustomer.district || "");
        setCustomerCity(selectedCustomer.city || "");
        setCustomerCountry(selectedCustomer.country || "");
        setCustomerEmail(selectedCustomer.email || "");
        setCustomerSearch(selectedCustomer.name || selectedCustomer.customer_name || "");
        lastSyncedIdRef.current = currentId;
      } else if (!isNewCustomer) {
        // Only clear if explicitly empty IDs and not a manual new customer form
        if (!companyId && !customerId) {
          setEditTaxNumber("");
          setEditTaxOffice("");
          setEditAddress("");
          setCustomerDistrict("");
          setCustomerCity("");
          setCustomerCountry("");
          setCustomerEmail("");
          lastSyncedIdRef.current = "";
        }
      }
    }
  }, [companyId, customerId, selectedCompany, selectedCustomer, isNewCustomer, invoiceDate, buildFullNotesWithTerms]);

  const handleCheckTaxpayer = async () => {
    if (!editTaxNumber) {
      toast.error(isTr ? "Sorgulama için Vergi/TC numarası gereklidir." : "Tax or ID number is required for checking.");
      return;
    }
    setIsCheckingTaxpayer(true);
    try {
      const res = await api.checkTaxpayer(editTaxNumber, role === 'superadmin' ? storeId : undefined);
      if (res.error) throw new Error(res.error);
      
      if (res.documentType === 'E-FATURA') {
        toast.info(isTr ? "E-Fatura Mükellefi" : "E-Invoice Taxpayer");
        setInvoiceProfile('TICARIFATURA');
        setEDocumentType('E-FATURA');
      } else {
        toast.info(isTr ? "E-Arşiv Mükellefi" : "E-Archive Taxpayer");
        setInvoiceProfile('EARSIVFATURA');
        setEDocumentType('E-ARŞİV');
      }

      if (res.title) {
        setCustomerSearch(res.title);
        toast.success(isTr ? "Cari ünvanı otomatik güncellendi!" : "Company title automatically updated!");
      }
      if (res.taxOffice) {
        setEditTaxOffice(res.taxOffice);
      }
      if (res.address) {
        setEditAddress(res.address);
      }
    } catch (err: any) {
      toast.error(isTr ? `Sorgulama hatası: ${err.message || 'Mükellef bulunamadı'}` : `Query error: ${err.message || 'Taxpayer not found'}`);
    } finally {
      setIsCheckingTaxpayer(false);
    }
  };

  // Form Handlers
  const handleAddProduct = (product: any) => {
    const defaultCurr = String(branding?.default_currency || 'TRY').toUpperCase();
    const productCurrency = String(product.currency || defaultCurr).toUpperCase();
    const targetCurrency = items.length === 0 ? productCurrency : currency;
    if (items.length === 0 && productCurrency !== currency) {
      setCurrency(productCurrency);
      if (productCurrency === defaultCurr) {
        setExchangeRate("1");
      } else {
        const rates = branding?.currency_rates || {};
        const targetTry = productCurrency === 'TRY' ? 1 : Number(rates[productCurrency]);
        const defTry = defaultCurr === 'TRY' ? 1 : Number(rates[defaultCurr]);
        const autoRate = targetTry > 0 && defTry > 0 ? Number((targetTry / defTry).toFixed(4)) : 0;
        setExchangeRate(autoRate > 0 ? String(autoRate) : "");
      }
    }
    setItems((prevItems) => {
      const existingItem = prevItems.find(item => item.product_id === product.id);
      if (existingItem) {
        return prevItems.map(item => 
          item.product_id === product.id 
            ? { ...item, quantity: String(Math.floor(Number(item.quantity) + 1)) }
            : item
        );
      } else {
        const taxRate = Math.floor(Number(product.tax_rate ?? branding?.default_tax_rate ?? 20));
        let unitPrice = isTaxInclusive 
          ? (Number(product.price) || 0)
          : (product.price_2 && Number(product.price_2) > 0 ? Number(product.price_2) : (Number(product.price) || 0) / (1 + taxRate / 100));

        if (productCurrency !== targetCurrency) {
          const rates = branding?.currency_rates || {};
          const fromRate = rates[productCurrency] || 1;
          const toRate = rates[targetCurrency] || 1;
          unitPrice = (unitPrice * fromRate) / toRate;
        }

        return [...prevItems, {
          product_id: product.id,
          product_name: product.name,
          barcode: product.barcode,
          quantity: "1",
          unit_price: unitPrice.toFixed(2),
          tax_rate: String(taxRate)
        }];
      }
    });
    setProductSearch("");
    setShowProductDropdown(false);
  };

  const updateItem = (index: number, field: string, value: any) => {
    setItems(prevItems => {
      const newItems = [...prevItems];
      if (field === 'tax_rate') {
        newItems[index][field] = value.replace(/[^0-9]/g, '').substring(0, 2);
      } else if (field === 'quantity') {
        newItems[index][field] = value.replace(/[^0-9]/g, '');
      } else {
        newItems[index][field] = value;
      }
      return newItems;
    });
  };

  const resetForm = () => {
    setEditingInvoiceId(null);
    setSaleId(null);
    setCustomerId("");
    setCompanyId("");
    setCustomerSearch("");
    setInvoiceNumber("");
    setWaybillNumber("");
    setInvoiceDate(toLocalDateInputValue());
    setInvoiceTime(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
    setDueDate("");
    setDueDays(0);
    setLateInterestRate(0);
    setNotes(getDefaultNotes());
    setItems([]);
    setProductSearch("");
    setPaymentMethod('term');
    setFinancialAccountId("");
    setFinancialAccountName("");
    setCheckInstrumentType('check');
    setCheckNoteNo("");
    setCheckDueDate("");
    setCheckBankName("");
    setCurrency(branding?.default_currency || 'TRY');
    setExchangeRate("1");
    setStatus('draft');
    setEDocumentType(null);
    setInvoiceProfile('TICARIFATURA');
    setGiInvoiceType('SATIS');
    setIsReturn(false);
    setReturnInvoiceNumber("");
    setReturnInvoiceDate("");
    setCustomerEmail("");
    setExemptionReasonCode("");
    setExemptionReasonText("");
    setWithholdingTaxCode("");
    setIsTaxInclusive(false);
    setEditTaxNumber("");
    setEditTaxOffice("");
    setEditAddress("");
    setCustomerDistrict("");
    setCustomerCity("");
    setCustomerCountry("");
    setPaymentCurrency("");
    setPaymentAmount("");
    setPaymentExchangeRate("");
    setIsNewCustomer(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId && !companyId && !isNewCustomer) {
      toast.error(isTr ? "Lütfen bir müşteri veya cari seçin" : "Please select a customer or company");
      return;
    }
    if (items.length === 0) {
      toast.error(isTr ? "Lütfen en az bir ürün ekleyin" : "Please add at least one product");
      return;
    }

    const defaultCurr = String(branding?.default_currency || 'TRY').toUpperCase();
    if (String(currency || defaultCurr).toUpperCase() !== defaultCurr) {
      const rateNum = Number(String(exchangeRate || '').replace(',', '.'));
      if (!rateNum || rateNum <= 0 || (defaultCurr === 'TRY' && Math.abs(rateNum - 1) <= 0.00001)) {
        toast.error(isTr ? "Lütfen geçerli bir döviz kuru girin. Kur 1.0000 olamaz." : "Please enter a valid exchange rate. Rate cannot be 1.0000.");
        return;
      }
    }

    if (isReturn) {
      const cleanNo = returnInvoiceNumber.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
      if (!cleanNo) {
        toast.error(isTr ? "Lütfen iade edilen fatura numarasını girin" : "Please enter the returned invoice number");
        return;
      }
      if (cleanNo.length !== 16) {
        toast.error(isTr 
          ? `İade edilen fatura numarası tam olarak 16 haneli olmalıdır (Örn: GIB2026000001234). Girilen: ${returnInvoiceNumber}`
          : `Returned invoice number must be exactly 16 characters (e.g., GIB2026000001234). Entered: ${returnInvoiceNumber}`
        );
        return;
      }
      if (!returnInvoiceDate) {
        toast.error(isTr ? "Lütfen iade edilen fatura tarihini seçin" : "Please select the returned invoice date");
        return;
      }
    }

    const isEArchive = eDocumentType === 'E-ARSIV' || eDocumentType === 'E-ARŞİV' || invoiceProfile === 'EARSIVFATURA';
    if (isEArchive && (!customerEmail || !customerEmail.trim())) {
      toast.error(isTr 
        ? "E-Arşiv faturalarında alıcı e-posta adresi zorunludur. Lütfen geçerli bir e-posta adresi giriniz." 
        : "Customer email is mandatory for E-Archive invoices."
      );
      return;
    }

    const selectedNameOrTitle = customerSearch.trim() || 
      (selectedCustomer ? (selectedCustomer.full_name || `${selectedCustomer.name || ''} ${selectedCustomer.surname || ''}`.trim()) : "") || 
      (selectedCompany ? selectedCompany.title : "");

    const payload = {
      storeId: role === 'superadmin' ? (storeId || undefined) : undefined,
      sale_id: saleId,
      customer_id: customerId || null,
      company_id: companyId || null,
      customer_name: selectedNameOrTitle,
      company_title: selectedCompany ? selectedCompany.title : selectedNameOrTitle,
      customer_title: selectedNameOrTitle,
      invoice_number: invoiceNumber,
      waybill_number: waybillNumber,
      invoice_date: invoiceDate,
      invoice_time: invoiceTime,
      due_date: paymentMethod === 'term' ? (dueDate || null) : null,
      due_days: paymentMethod === 'term' ? (dueDays || 0) : 0,
      late_interest_rate: paymentMethod === 'term' ? (lateInterestRate || 0) : 0,
      notes,
      items: items.map(item => ({
        ...item,
        quantity: Number(String(item.quantity).replace(',', '.')) || 0,
        unit_price: Number(String(item.unit_price).replace(',', '.')) || 0,
        tax_rate: Number(String(item.tax_rate).replace(',', '.')) || 0
      })),
      payment_method: paymentMethod,
      financial_account_id: (paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card') && financialAccountId ? Number(financialAccountId) : null,
      financial_account_name: (paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card')
        ? (financialAccountName || (paymentMethod === 'cash' ? `${currency} Nakit Kasa` : null))
        : null,
      check_instrument_type: paymentMethod === 'check_promissory' ? checkInstrumentType : null,
      check_note_no: paymentMethod === 'check_promissory' ? (checkNoteNo.trim() || null) : null,
      check_due_date: paymentMethod === 'check_promissory' ? (checkDueDate || null) : null,
      check_bank_name: paymentMethod === 'check_promissory' ? (checkBankName.trim() || null) : null,
      currency,
      exchange_rate: Number(String(exchangeRate || '').replace(',', '.')) || 1,
      status,
      e_document_type: eDocumentType,
      invoice_profile: invoiceProfile,
      gi_invoice_type: isReturn ? 'IADE' : giInvoiceType,
      gi_exemption_reason_code: exemptionReasonCode,
      gi_exemption_reason_text: exemptionReasonText,
      gi_withholding_tax_code: withholdingTaxCode,
      return_invoice_number: isReturn ? returnInvoiceNumber.toUpperCase().replace(/[^A-Z0-9]/g, '').trim() : null,
      return_invoice_date: isReturn ? returnInvoiceDate : null,
      customer_email: customerEmail,
      is_tax_inclusive: isTaxInclusive,
      tax_number: editTaxNumber,
      tax_office: editTaxOffice,
      address: editAddress,
      customer_district: customerDistrict,
      customer_city: customerCity,
      customer_country: customerCountry
    };

    setShowModal(false);
    const savePromise = (async () => {
      const res = editingInvoiceId 
        ? await api.updateSalesInvoice(editingInvoiceId, payload, payload.storeId)
        : await api.addSalesInvoice(payload, payload.storeId);
      if (res.error) throw new Error(res.error);
      setLastEditedId(editingInvoiceId || res.id);
      await fetchInvoicesData(activeSearch, startDate, endDate, true);
      if (onSave) await onSave(true);
      resetForm();
      return res;
    })();

    toast.promise(savePromise, {
      loading: isTr ? "Fatura kaydediliyor..." : "Saving invoice...",
      success: isTr ? "Fatura başarıyla kaydedildi" : "Invoice saved successfully",
      error: (err) => err.message || (isTr ? "Fatura kaydedilirken hata oluştu" : "Error saving invoice")
    });
  };

  const handleDelete = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    if (!window.confirm(isTr ? "Bu faturayı silmek istediğinize emin misiniz?" : "Are you sure?")) return;
    try {
      const res = await api.deleteSalesInvoice(id, role === 'superadmin' ? storeId : undefined);
      if (res.error) throw new Error(res.error);
      await fetchInvoicesData();
      if (onSave) onSave(true);
      toast.success(isTr ? "Fatura silindi" : "Invoice deleted");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleEdit = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      const data = await api.getSalesInvoice(id, role === 'superadmin' ? storeId : undefined);
      if (data.error) throw new Error(data.error);
      setEditingInvoiceId(id);
      setSaleId(data.sale_id);
      setCustomerId(data.customer_id ? String(data.customer_id) : "");
      setCompanyId(data.company_id ? String(data.company_id) : "");

      let initialSearch = data.company_title || data.customer_name || "";
      if (data.company_id) {
        const matchedComp = (companies as any[]).find(c => String(c.id) === String(data.company_id));
        if (matchedComp) {
          initialSearch = matchedComp.title || matchedComp.company_title || initialSearch;
        }
      } else if (data.customer_id) {
        const matchedCust = (customers as any[]).find(c => String(c.id) === String(data.customer_id));
        if (matchedCust) {
          initialSearch = (matchedCust.full_name && matchedCust.full_name.trim()) || [matchedCust.name, matchedCust.surname].filter(Boolean).join(' ').trim() || matchedCust.customer_name || initialSearch;
        }
      }
      setCustomerSearch(initialSearch);
      setInvoiceNumber(data.invoice_number);
      setWaybillNumber(data.waybill_number || "");
      setInvoiceDate(new Date(data.invoice_date).toISOString().split('T')[0]);
      setInvoiceTime(data.invoice_time || new Date().toLocaleTimeString('tr-TR', { hour12: false }));
      setDueDate(data.due_date ? String(data.due_date).split('T')[0] : "");
      setDueDays(Number(data.due_days || 0));
      setLateInterestRate(Number(data.late_interest_rate || 0));
      setNotes(data.notes || "");
      setPaymentMethod((data.payment_method as any) || 'term');
      setFinancialAccountId(data.financial_account_id ? String(data.financial_account_id) : "");
      setFinancialAccountName(data.financial_account_name || "");
      setCheckInstrumentType(data.check_instrument_type === 'promissory_note' ? 'promissory_note' : 'check');
      setCheckNoteNo(data.check_note_no || "");
      setCheckDueDate(data.check_due_date ? String(data.check_due_date).split('T')[0] : "");
      setCheckBankName(data.check_bank_name || "");
      const defaultCurr = String(branding?.default_currency || 'TRY').toUpperCase();
      const invCurr = String(data.currency || defaultCurr).toUpperCase();
      setCurrency(invCurr);
      const rawRateNum = Number(data.exchange_rate || 1);
      if (invCurr === defaultCurr) {
        setExchangeRate(String(rawRateNum > 0 ? rawRateNum : 1));
      } else {
        const rates = branding?.currency_rates || {};
        const targetTry = invCurr === 'TRY' ? 1 : ((rawRateNum > 0 && Math.abs(rawRateNum - 1) > 0.00001) ? rawRateNum : Number(rates[invCurr] || 0));
        const defTry = defaultCurr === 'TRY' ? 1 : Number(rates[defaultCurr] || 0);
        const crossRate = (targetTry > 0 && defTry > 0) ? Number((targetTry / defTry).toFixed(4)) : 0;
        if (defaultCurr !== 'TRY' && (Math.abs(rawRateNum - 1) < 0.001 || (invCurr === 'TRY' && rawRateNum >= 1))) {
          setExchangeRate(crossRate > 0 ? String(crossRate) : "");
        } else if (rawRateNum > 0 && Math.abs(rawRateNum - 1) > 0.0001) {
          setExchangeRate(String(rawRateNum));
        } else {
          setExchangeRate(crossRate > 0 ? String(crossRate) : "");
        }
      }
      const rawSt = (data.status || '').toLowerCase().trim();
      const normStatus = ['cancelled', 'iptal', 'iptal edildi'].includes(rawSt) || data.sale_status === 'cancelled'
        ? 'cancelled'
        : ['approved', 'completed', 'onaylandi', 'onaylandı'].includes(rawSt)
          ? 'approved'
          : 'draft';
      setStatus(normStatus);
      setEDocumentType(data.e_document_type);
      setGiInvoiceType(data.gi_invoice_type);
      setIsReturn(data.gi_invoice_type === 'IADE');
      setReturnInvoiceNumber(data.return_invoice_number || "");
      setReturnInvoiceDate(data.return_invoice_date ? new Date(data.return_invoice_date).toISOString().split('T')[0] : "");
      setExemptionReasonCode(data.gi_exemption_reason_code || "");
      setExemptionReasonText(data.gi_exemption_reason_text || data.tax_exemption_reason || "");
      setWithholdingTaxCode(data.gi_withholding_tax_code || "");
      setInvoiceProfile(data.invoice_profile);

      let resolvedTaxNumber = data.tax_number || "";
      let resolvedTaxOffice = data.tax_office || "";
      let resolvedAddress = data.address || data.customer_address || "";
      let resolvedDistrict = data.customer_district || data.district || "";
      let resolvedCity = data.customer_city || data.city || "";
      let resolvedCountry = data.customer_country || data.country || "";
      let resolvedEmail = data.customer_email || "";

      if (!resolvedTaxNumber || !resolvedTaxOffice || !resolvedAddress || !resolvedDistrict || !resolvedCity || !resolvedCountry || !resolvedEmail) {
        if (data.customer_id) {
          const matchedCari = (customers as any[]).find(c => String(c.id) === String(data.customer_id));
          if (matchedCari) {
            resolvedTaxNumber = resolvedTaxNumber || matchedCari.tax_number || "";
            resolvedTaxOffice = resolvedTaxOffice || matchedCari.tax_office || "";
            resolvedAddress = resolvedAddress || matchedCari.address || "";
            resolvedDistrict = resolvedDistrict || matchedCari.district || "";
            resolvedCity = resolvedCity || matchedCari.city || "";
            resolvedCountry = resolvedCountry || matchedCari.country || "";
            resolvedEmail = resolvedEmail || matchedCari.email || "";
          }
        } else if (data.company_id) {
          const matchedCari = (companies as any[]).find(c => String(c.id) === String(data.company_id));
          if (matchedCari) {
            resolvedTaxNumber = resolvedTaxNumber || matchedCari.tax_number || "";
            resolvedTaxOffice = resolvedTaxOffice || matchedCari.tax_office || "";
            resolvedAddress = resolvedAddress || matchedCari.address || "";
            resolvedDistrict = resolvedDistrict || matchedCari.district || "";
            resolvedCity = resolvedCity || matchedCari.city || "";
            resolvedCountry = resolvedCountry || matchedCari.country || "";
            resolvedEmail = resolvedEmail || matchedCari.email || "";
          }
        }
      }

      const combinedNotes = `${data.sale_notes || ''} | ${data.notes || ''}`;
      if (!resolvedDistrict) {
        const dM = combinedNotes.match(/İlçe:\s*([^|\n]+)/i);
        if (dM) resolvedDistrict = dM[1].trim();
      }
      if (!resolvedCity) {
        const cM = combinedNotes.match(/İl:\s*([^|\n]+)/i);
        if (cM) resolvedCity = cM[1].trim();
      }
      if (!resolvedCountry) {
        const coM = combinedNotes.match(/Ülke:\s*([^|\n]+)/i);
        if (coM) resolvedCountry = coM[1].trim();
      }
      if (!resolvedCountry && (resolvedCity || resolvedAddress)) {
        resolvedCountry = "Türkiye";
      }

      setEditTaxNumber(resolvedTaxNumber);
      setEditTaxOffice(resolvedTaxOffice);
      setEditAddress(resolvedAddress);
      setCustomerDistrict(resolvedDistrict);
      setCustomerCity(resolvedCity);
      setCustomerCountry(resolvedCountry);
      setPaymentCurrency(data.payment_currency || "");
      setPaymentAmount(data.payment_amount ? String(data.payment_amount) : "");
      setPaymentExchangeRate(data.payment_exchange_rate ? String(data.payment_exchange_rate) : "");
      setCustomerEmail(resolvedEmail);

      // Guard against double tax deduction if is_tax_inclusive was true on an invoice whose item unit_price is already net Matrah
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const taxGuard = resolveEffectiveTaxInclusive(data, rawItems);
      const effectiveIsTaxInclusive = data.is_tax_inclusive !== undefined
        ? taxGuard.effectiveIsTaxInclusive
        : false;

      setIsTaxInclusive(effectiveIsTaxInclusive);
      setItems(rawItems.map((item: any) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        barcode: item.barcode,
        quantity: String(Number(item.quantity)),
        unit_price: String(Number(item.unit_price).toFixed(2)),
        tax_rate: String(Number(item.tax_rate))
      })));
      setShowModal(true);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleViewDetails = async (inv: any, print?: boolean) => {
    try {
      const data = await api.getSalesInvoice(inv.id, role === 'superadmin' ? storeId : undefined);
      if (data.error) throw new Error(data.error);
      setSelectedInvoice(data);
      setShowDetailsModal(true);
      if (print) {
        setTimeout(() => {
          handlePrint();
        }, 500);
      }
    } catch (error: any) {
      toast.error(isTr ? "Fatura detayları yüklenemedi." : "Could not load invoice details.");
      console.error(error);
    }
  };

  const handleOpenWaybillModal = (inv: any) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setSelectedInvoice(inv);
    setShowWaybillModal(true);
  };

  const handleViewHtml = async (id: number) => {
    setHtmlLoading(true);
    setShowHtmlModal(true);
    try {
      const res = await api.getSalesInvoiceHtml(id, role === 'superadmin' ? storeId : undefined);
      if (res && res.html) setHtmlContent(res.html);
      else {
        toast.error(isTr ? "Fatura görseli bulunamadı." : "Invoice HTML not found.");
        setShowHtmlModal(false);
      }
    } catch (err) {
      toast.error(isTr ? "Görsel yükleme hatası" : "Error loading preview");
      setShowHtmlModal(false);
    } finally {
      setHtmlLoading(false);
    }
  };

  const handleSendToGIB = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const targetInvoice = invoices.find((inv: any) => inv.id === id);
    const docType = targetInvoice?.e_document_type || (targetInvoice?.invoice_profile === 'EARSIVFATURA' ? 'E-ARSIV' : 'E-FATURA');
    let customerEmail = (targetInvoice?.customer_email || targetInvoice?.email || "").trim();

    if (!customerEmail) {
      if (targetInvoice?.company_id) {
        const comp = companies.find((c: any) => c.id === targetInvoice.company_id);
        if (comp?.email) customerEmail = comp.email.trim();
      } else if (targetInvoice?.customer_id) {
        const cust = customers.find((c: any) => c.id === targetInvoice.customer_id);
        if (cust?.email) customerEmail = cust.email.trim();
      }
    }

    const isEArchive = docType === 'E-ARSIV' || docType === 'E-ARŞİV' || targetInvoice?.invoice_profile === 'EARSIVFATURA';

    if (isEArchive && !customerEmail) {
      const enteredEmail = window.prompt(
        isTr 
          ? "E-Arşiv faturalarında alıcıya ait e-posta (e-mail) bilgisi zorunludur!\nLütfen müşterinin e-posta adresini giriniz:"
          : "Customer email is mandatory for E-Archive invoices!\nPlease enter the customer's email address:"
      );
      if (!enteredEmail || !enteredEmail.trim()) {
        toast.error(
          isTr 
            ? "E-posta adresi girilmediği için fatura GİB'e gönderilemedi. Lütfen faturayı düzenleyip veya buraya geçerli bir e-posta adresi giriniz."
            : "Invoice could not be sent to GİB because customer email was not provided."
        );
        return;
      }
      try {
        await api.updateSalesInvoice(id, { customer_email: enteredEmail.trim() }, role === 'superadmin' ? storeId : undefined);
        customerEmail = enteredEmail.trim();
        toast.success(isTr ? "E-posta adresi faturaya kaydedildi." : "Email saved to invoice.");
      } catch (err: any) {
        toast.error(err.message || (isTr ? "E-posta güncellenemedi" : "Failed to update email"));
        return;
      }
    }

    if (!window.confirm(isTr ? "Faturayı GİB / Entegratöre iletmek istediğinize emin misiniz?" : "Confirm send to integrator?")) return;
    try {
      toast.info(isTr ? "GİB'e gönderiliyor..." : "Sending to GİB...");
      const res = await api.sendEInvoice(id);
      if (res.error) throw new Error(res.error);
      toast.success(isTr ? "Fatura başarıyla GİB'e iletildi!" : "Successfully pushed to GİB!");
      await fetchInvoicesData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleCancelGIB = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const reason = prompt(isTr ? "İptal nedeni:" : "Reason:");
    if (!reason) return;
    try {
      const res = await api.cancelEInvoice(id, reason);
      if (res.error) throw new Error(res.error);
      toast.success(isTr ? "Fatura iptal edildi." : "Cancelled.");
      await fetchInvoicesData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleCheckEInvoiceStatus = async (id: number) => {
    try {
      const res = await api.checkEInvoiceStatus(id);
      if (res.error) throw new Error(res.error);
      toast.success(`${isTr ? "Durum" : "Status"}: ${res.status}`);
      await fetchInvoicesData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleQuickProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rawTax = quickProductForm.tax_rate;
      const taxRate =
        rawTax !== undefined && rawTax !== null && String(rawTax).trim() !== "" && !isNaN(Number(rawTax))
          ? Number(rawTax)
          : Number(getStoreDefaultTaxRate());
      const newProduct = await api.addProduct({
        ...quickProductForm,
        name: String(quickProductForm.name || "").trim(),
        price: String(quickProductForm.price || "").replace(",", "."),
        tax_rate: taxRate,
        stock_quantity: 0,
        status: 'active'
      }, role === 'superadmin' ? storeId : undefined);
      if (!newProduct || newProduct.error || !newProduct.id) {
        throw new Error(newProduct?.error || (isTr ? "Ürün ekleme hatası" : "Product add error"));
      }
      setProducts((prev: any[]) => [...prev, newProduct]);
      handleAddProduct(newProduct);
      setQuickProductForm(buildEmptyQuickProductForm(""));
      setShowQuickProductModal(false);
    } catch (error: any) {
      toast.error(error?.message || (isTr ? "Ürün ekleme hatası" : "Product add error"));
    }
  };

  const handleExportExcel = async () => {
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
      [isTr ? 'Müşteri / Cari' : 'Customer / Company']: inv.customer_name || inv.company_title || '-',
      [isTr ? 'Matrah' : 'Subtotal']: Number(inv.total_amount),
      [isTr ? 'KDV' : 'VAT']: Number(inv.tax_amount),
      [isTr ? 'Toplam' : 'Total']: Number(inv.grand_total),
      [isTr ? 'Para Birimi' : 'Currency']: inv.currency
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoices");
    XLSX.writeFile(wb, `satis_faturalari_${formatFileDateTR()}.xlsx`);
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

  const totals = calculateInvoiceTotals(items, isTaxInclusive);
  
  const removeItem = (index: number) => {
    setItems(prevItems => prevItems.filter((_, i) => i !== index));
  };
  
  const isInvoiceCancelled = (inv: any) => {
    const rawSt = (inv?.status || '').toLowerCase().trim();
    const intSt = (inv?.integration_status || '').toUpperCase().trim();
    return ['cancelled', 'iptal', 'iptal edildi'].includes(rawSt) || ['CANCELLED', 'İPTAL', 'İPTAL EDİLDİ'].includes(intSt) || inv?.sale_status === 'cancelled';
  };

  const isInvoiceNotSentToGIB = useCallback((inv: any) => {
    if (isInvoiceCancelled(inv)) return false;
    const intSt = (inv?.integration_status || '').toUpperCase().trim();
    const hasEttn = Boolean(inv?.ettn && String(inv.ettn).trim().length > 5);
    const isApproved = ['APPROVED', 'ONAYLANDI', 'BAŞARILI', '1300', 'SUCCESS'].includes(intSt);
    const isQueued = ['QUEUED', 'KUYRUKTA', 'İŞLENİYOR', 'İLETİLİYOR'].includes(intSt);
    return !hasEttn && !isApproved && !isQueued;
  }, []);

  const notSentCount = React.useMemo(() => invoices.filter(isInvoiceNotSentToGIB).length, [invoices, isInvoiceNotSentToGIB]);
  const draftCount = React.useMemo(() => invoices.filter((inv: any) => ['draft', 'taslak'].includes((inv.status || '').toLowerCase().trim()) && !isInvoiceCancelled(inv)).length, [invoices]);
  const rejectedCount = React.useMemo(() => invoices.filter((inv: any) => ['REJECTED', 'Hata', 'İptal', 'İptal Edildi', 'Hatalı', 'CANCELLED'].includes(inv.integration_status) || isInvoiceCancelled(inv)).length, [invoices]);

  const filteredInvoices = React.useMemo(() => {
    let list = invoices;
    if (statusFilter === 'not_sent') {
      list = list.filter(isInvoiceNotSentToGIB);
    } else if (statusFilter === 'draft') {
      list = list.filter((inv: any) => ['draft', 'taslak'].includes((inv.status || '').toLowerCase().trim()) && !isInvoiceCancelled(inv));
    } else if (statusFilter === 'rejected') {
      list = list.filter((inv: any) => 
        ['REJECTED', 'Hata', 'İptal', 'İptal Edildi', 'Hatalı', 'CANCELLED'].includes(inv.integration_status) || isInvoiceCancelled(inv)
      );
    }
    if (showMarketplaceFilter && marketplaceFilter !== 'all') {
      list = list.filter(matchesMarketplaceFilter);
    }

    // Real-time client-side comprehensive search across all invoice fields & line items
    const query = (search || activeSearch || "").trim();
    if (query) {
      list = list.filter((inv: any) => matchesInvoiceSearch(inv, query));
    }

    return list;
  }, [invoices, statusFilter, isInvoiceNotSentToGIB, showMarketplaceFilter, marketplaceFilter, search, activeSearch]);

  const totalFilteredPages = Math.max(1, Math.ceil(filteredInvoices.length / itemsPerPage));
  const safePage = Math.min(page, totalFilteredPages);

  const activeValidInvoices = invoices.filter((inv: any) => !isInvoiceCancelled(inv));
  const convertInvoiceAmountToDefault = (amount: any, inv: any): number => {
    const num = Number(amount) || 0;
    const defCurr = String(branding?.default_currency || 'TRY').toUpperCase();
    const invCurr = String(inv?.currency || defCurr).toUpperCase();
    if (invCurr === defCurr) return num;
    const rates = branding?.currency_rates || {};
    const rawRate = Number(inv?.exchange_rate) || 0;
    const invToTry = invCurr === 'TRY' ? 1 : ((rawRate > 0 && Math.abs(rawRate - 1) > 0.00001) ? rawRate : (Number(rates[invCurr] || rates[invCurr.toLowerCase()] || 0) || 1));
    const defToTry = defCurr === 'TRY' ? 1 : (Number(rates[defCurr] || rates[defCurr.toLowerCase()] || 0) || 1);
    const inTry = invCurr === 'TRY' ? num : (num * invToTry);
    return defCurr === 'TRY' ? inTry : (defToTry > 0 ? (inTry / defToTry) : inTry);
  };
  const totalCalculatedTax = activeValidInvoices.reduce((sum: number, inv: any) => sum + convertInvoiceAmountToDefault(inv.tax_amount, inv), 0);
  const totalSalesAmount = activeValidInvoices.reduce((sum: number, inv: any) => sum + convertInvoiceAmountToDefault(inv.total_amount, inv), 0);
  const totalGrandTotal = activeValidInvoices.reduce((sum: number, inv: any) => sum + convertInvoiceAmountToDefault(inv.grand_total, inv), 0);

  const filteredProducts = products.filter((p: any) => matchProductSearch(p, deferredProductSearch));

  return (
    <div className="w-full px-4 sm:px-6">
      {/* Collapsible Top Toggles: Financial Summary, Search/Add Toolbar, and Status/Channel Filters */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap overflow-x-auto no-scrollbar mb-2.5">
        <button
          type="button"
          onClick={() => setShowStats(!showStats)}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border shadow-2xs transition-all cursor-pointer select-none shrink-0 ${
            showStats
              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-700 dark:text-indigo-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 hover:border-indigo-300'
          }`}
        >
          <Percent className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="hidden sm:inline">{isTr ? "Finansal Göstergeler & KDV Özeti" : "Financial Summary & VAT"}</span>
          <span className="sm:hidden">{isTr ? "KDV & Özet" : "Summary"}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${showStats ? 'rotate-180 text-indigo-600' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setShowSearchToolbar(!showSearchToolbar)}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border shadow-2xs transition-all cursor-pointer select-none shrink-0 ${
            showSearchToolbar || Boolean(search)
              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-700 dark:text-indigo-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 hover:border-indigo-300'
          }`}
        >
          <Search className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="hidden sm:inline">{isTr ? "Fatura Ara, Tarih & Ekle" : "Search, Date & Add"}</span>
          <span className="sm:hidden">{isTr ? "Ara & Ekle" : "Search & Add"}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${showSearchToolbar ? 'rotate-180 text-indigo-600' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setShowStatusFilters(!showStatusFilters)}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border shadow-2xs transition-all cursor-pointer select-none shrink-0 ${
            showStatusFilters || statusFilter !== 'all' || (showMarketplaceFilter && marketplaceFilter !== 'all')
              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-700 dark:text-indigo-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 hover:border-indigo-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="hidden sm:inline">{isTr ? "Durum & Kanallar" : "Status & Channels"}</span>
          <span className="sm:hidden">{isTr ? "Filtreler" : "Filters"}</span>
          {(notSentCount > 0 || statusFilter !== 'all') && (
            <span className="px-1.5 py-0.2 text-[10px] rounded-full font-semibold bg-blue-100 text-blue-700">
              {notSentCount}
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${showStatusFilters ? 'rotate-180 text-indigo-600' : ''}`} />
        </button>
      </div>

      <AnimatePresence>
        {showStats && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-2.5"
          >
            <SalesInvoiceStats 
              isTr={isTr}
              totalCalculatedTax={totalCalculatedTax}
              totalSalesAmount={totalSalesAmount}
              totalGrandTotal={totalGrandTotal}
              branding={branding}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showSearchToolbar && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-2.5"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2.5 bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex-1 flex flex-wrap items-center gap-2 w-full">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder={isTr ? "Fatura no, cari, VKN, ürün, tutar, ETTN ara..." : "Search invoice no, customer, tax ID, item, amount..."}
                    className="w-full pl-9 pr-9 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs sm:text-sm"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setActiveSearch("");
                        try {
                          localStorage.removeItem(`sales_search_${storeId || 'default'}`);
                        } catch {}
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 transition-colors"
                      title={isTr ? "Aramayı Temizle" : "Clear search"}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <input 
                    type="date"
                    className="flex-1 sm:flex-none px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <span className="text-slate-300">-</span>
                  <input 
                    type="date"
                    className="flex-1 sm:flex-none px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto">
                <button 
                  onClick={handleExportExcel}
                  className="p-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all shadow-2xs cursor-pointer"
                  title={isTr ? "Excel'e Aktar" : "Export to Excel"}
                >
                  <FileDown className="h-4 w-4 mx-auto" />
                </button>
                {!isViewer && (
                  <button 
                    onClick={() => {
                      resetForm();
                      setShowModal(true);
                    }}
                    className="flex-1 md:flex-none px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium text-xs sm:text-sm hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    {isTr ? "Fatura Ekle" : "Add Invoice"}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showStatusFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-visible mb-3"
          >
            <div className="flex items-center justify-between gap-1 sm:gap-1.5 flex-nowrap w-full">
              <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap min-w-0">
                <button
                  type="button"
                  onClick={() => { setStatusFilter('all'); setPage(1); }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-medium text-xs transition-all cursor-pointer shrink-0 ${
                    statusFilter === 'all' 
                      ? 'bg-slate-800 text-white shadow-xs' 
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                  title={isTr ? "Tüm Faturalar" : "All Invoices"}
                >
                  {isTr ? "Tümü" : "All"}
                </button>
                <button
                  type="button"
                  onClick={() => { setStatusFilter(statusFilter === 'not_sent' ? 'all' : 'not_sent'); setPage(1); }}
                  className={`px-2 sm:px-2.5 py-1.5 rounded-xl font-medium text-xs transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer border shrink-0 ${
                    statusFilter === 'not_sent' 
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-1 ring-blue-500' 
                      : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50 hover:border-blue-300'
                  }`}
                  title={isTr ? "GİB'e Gönderilmemiş Faturalar" : "Invoices Not Sent to GİB"}
                >
                  <CloudOff className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="hidden sm:inline font-semibold">{isTr ? "Gönderilmedi" : "Not Sent"}</span>
                  {notSentCount > 0 && (
                    <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-medium ${
                      statusFilter === 'not_sent' ? 'bg-white/25 text-white' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {notSentCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setStatusFilter(statusFilter === 'draft' ? 'all' : 'draft'); setPage(1); }}
                  className={`px-2 sm:px-2.5 py-1.5 rounded-xl font-medium text-xs transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer border shrink-0 ${
                    statusFilter === 'draft' 
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs ring-1 ring-amber-500' 
                      : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50 hover:border-amber-300'
                  }`}
                  title={isTr ? "Taslak Faturalar" : "Drafts"}
                >
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="hidden sm:inline font-semibold">{isTr ? "Taslak" : "Draft"}</span>
                  {draftCount > 0 && (
                    <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-medium ${
                      statusFilter === 'draft' ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {draftCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setStatusFilter(statusFilter === 'rejected' ? 'all' : 'rejected'); setPage(1); }}
                  className={`px-2 sm:px-2.5 py-1.5 rounded-xl font-medium text-xs transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer border shrink-0 ${
                    statusFilter === 'rejected' 
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs ring-1 ring-rose-500' 
                      : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50 hover:border-rose-300'
                  }`}
                  title={isTr ? "Reddedilenler / İptal / Hatalı" : "Rejected / Cancelled / Error"}
                >
                  <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="hidden sm:inline font-semibold">{isTr ? "İptal / Hata" : "Cancelled"}</span>
                  {rejectedCount > 0 && (
                    <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-medium ${
                      statusFilter === 'rejected' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {rejectedCount}
                    </span>
                  )}
                </button>

                {(statusFilter !== 'all' || (showMarketplaceFilter && marketplaceFilter !== 'all')) && (
                  <button
                    type="button"
                    onClick={() => { setStatusFilter('all'); setMarketplaceFilter('all'); setPage(1); }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2 py-1.5 rounded-xl transition-all cursor-pointer shrink-0"
                    title={isTr ? "Tüm Filtreleri Temizle" : "Clear All Filters"}
                  >
                    <X className="w-3 h-3 text-slate-400" />
                    <span className="hidden sm:inline">{isTr ? "Temizle" : "Clear"}</span>
                  </button>
                )}
              </div>

              {/* CONTEMPORARY E-MARKETPLACE FILTER POPOVER & BATCH INVOICE DISPATCH (ShopLP Only) */}
              {showMarketplaceFilter && (
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  {!isViewer && (
                    <button
                      type="button"
                      disabled={batchDispatchingMp}
                      onClick={handleBatchDispatchMarketplaceInvoices}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 dark:text-indigo-300 dark:border-indigo-800 font-medium text-xs rounded-xl shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                      title={isTr ? "GİB onaylı ve henüz pazaryerine yüklenmemiş faturaları topluca gönder" : "Dispatch pending GİB-approved marketplace invoices"}
                    >
                      {batchDispatchingMp ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="hidden md:inline">{isTr ? "Pazaryerine Fatura Gönder" : "Push MP Invoices"}</span>
                    </button>
                  )}
                <div className="relative shrink-0" ref={marketplaceDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setMarketplaceDropdownOpen(!marketplaceDropdownOpen)}
                    className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 text-slate-800 dark:text-slate-100 font-medium text-xs rounded-xl shadow-2xs transition-all cursor-pointer"
                  >
                    {marketplaceFilter === 'all' && <Store className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
                    {marketplaceFilter === 'web' && <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                    {marketplaceFilter === 'trendyol' && <ShoppingBag className="w-3.5 h-3.5 text-orange-500 shrink-0" />}
                    {marketplaceFilter === 'hepsiburada' && <ShoppingBag className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    {marketplaceFilter === 'amazon' && <Box className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                    {marketplaceFilter === 'n11' && <Tag className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                    {marketplaceFilter === 'pazarama' && <Store className="w-3.5 h-3.5 text-purple-500 shrink-0" />}

                    <span className="truncate max-w-[80px] sm:max-w-none">
                      {marketplaceFilter === 'all' && (isTr ? 'Kanallar' : 'Channels')}
                      {marketplaceFilter === 'web' && (isTr ? 'Web' : 'Web')}
                      {marketplaceFilter === 'trendyol' && 'Trendyol'}
                      {marketplaceFilter === 'hepsiburada' && 'Hepsiburada'}
                      {marketplaceFilter === 'amazon' && 'Amazon'}
                      {marketplaceFilter === 'n11' && 'N11'}
                      {marketplaceFilter === 'pazarama' && 'Pazarama'}
                    </span>

                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${marketplaceDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {marketplaceDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 z-50 w-56 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl space-y-1 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
                      <button
                        type="button"
                        onClick={() => { setMarketplaceFilter('all'); setPage(1); setMarketplaceDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'all' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                            <Store className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span>{isTr ? 'Tüm Kanallar' : 'All Channels'}</span>
                        </div>
                        {marketplaceFilter === 'all' && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => { setMarketplaceFilter('web'); setPage(1); setMarketplaceDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'web' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <span>{isTr ? 'Doğrudan Web' : 'Direct Web'}</span>
                        </div>
                        {marketplaceFilter === 'web' && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                      </button>

                      {connectedMarketplaces.trendyol && (
                        <button
                          type="button"
                          onClick={() => { setMarketplaceFilter('trendyol'); setPage(1); setMarketplaceDropdownOpen(false); }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'trendyol' ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-orange-100 dark:bg-orange-900/50 flex items-center justify-center">
                              <ShoppingBag className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                            </div>
                            <span>Trendyol</span>
                          </div>
                          {marketplaceFilter === 'trendyol' && <Check className="w-4 h-4 text-orange-600 dark:text-orange-400" />}
                        </button>
                      )}

                      {connectedMarketplaces.hepsiburada && (
                        <button
                          type="button"
                          onClick={() => { setMarketplaceFilter('hepsiburada'); setPage(1); setMarketplaceDropdownOpen(false); }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'hepsiburada' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
                              <ShoppingBag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <span>Hepsiburada</span>
                          </div>
                          {marketplaceFilter === 'hepsiburada' && <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                        </button>
                      )}

                      {connectedMarketplaces.amazon && (
                        <button
                          type="button"
                          onClick={() => { setMarketplaceFilter('amazon'); setPage(1); setMarketplaceDropdownOpen(false); }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'amazon' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-amber-200/60 dark:bg-amber-900/60 flex items-center justify-center">
                              <Box className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                            </div>
                            <span>Amazon</span>
                          </div>
                          {marketplaceFilter === 'amazon' && <Check className="w-4 h-4 text-amber-700 dark:text-amber-300" />}
                        </button>
                      )}

                      {connectedMarketplaces.n11 && (
                        <button
                          type="button"
                          onClick={() => { setMarketplaceFilter('n11'); setPage(1); setMarketplaceDropdownOpen(false); }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'n11' ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
                              <Tag className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                            </div>
                            <span>N11</span>
                          </div>
                          {marketplaceFilter === 'n11' && <Check className="w-4 h-4 text-red-600 dark:text-red-400" />}
                        </button>
                      )}

                      {connectedMarketplaces.pazarama && (
                        <button
                          type="button"
                          onClick={() => { setMarketplaceFilter('pazarama'); setPage(1); setMarketplaceDropdownOpen(false); }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${marketplaceFilter === 'pazarama' ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
                              <Store className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <span>Pazarama</span>
                          </div>
                          {marketplaceFilter === 'pazarama' && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SalesInvoiceTable 
        isViewer={isViewer}
        invoices={filteredInvoices.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage)}
        loading={loading}
        isTr={isTr}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        lastEditedId={lastEditedId}
        branding={branding}
        handleSendToGIB={handleSendToGIB}
        handleCancelGIB={handleCancelGIB}
        handleCheckEInvoiceStatus={handleCheckEInvoiceStatus}
        handleViewHtml={handleViewHtml}
        handleEdit={handleEdit}
        handleViewDetails={handleViewDetails}
        handleDelete={handleDelete}
        handleOpenWaybillModal={handleOpenWaybillModal}
        handleMarketplaceShip={handleMarketplaceShip}
        handleDispatchMarketplaceInvoice={isShopLpStore ? handleDispatchMarketplaceInvoice : undefined}
        dispatchingMpInvoiceId={dispatchingMpInvoiceId}
        isShopLpStore={isShopLpStore}
        page={safePage}
        totalPages={Math.ceil(filteredInvoices.length / itemsPerPage)}
        setPage={setPage}
        products={propProducts || products}
        onEditProduct={onEditProduct}
        companies={propCompanies && propCompanies.length > 0 ? propCompanies : companies}
        onViewTransactions={onViewTransactions}
      />

      <SalesInvoiceFormModal 
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        isTr={isTr}
        editingInvoiceId={editingInvoiceId}
        handleSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        status={status}
        setStatus={setStatus}
        customers={customers}
        companies={companies}
        customerId={customerId}
        setCustomerId={setCustomerId}
        companyId={companyId}
        setCompanyId={setCompanyId}
        customerSearch={customerSearch}
        setCustomerSearch={setCustomerSearch}
        invoiceNumber={invoiceNumber}
        setInvoiceNumber={setInvoiceNumber}
        waybillNumber={waybillNumber}
        setWaybillNumber={setWaybillNumber}
        invoiceDate={invoiceDate}
        setInvoiceDate={setInvoiceDate}
        invoiceTime={invoiceTime}
        setInvoiceTime={setInvoiceTime}
        invoiceProfile={invoiceProfile}
        setInvoiceProfile={(val: any) => setInvoiceProfile(val)}
        eDocumentType={eDocumentType}
        setEDocumentType={(val: any) => setEDocumentType(val)}
        giInvoiceType={giInvoiceType}
        setGiInvoiceType={setGiInvoiceType}
        exemptionReasonCode={exemptionReasonCode}
        setExemptionReasonCode={setExemptionReasonCode}
        exemptionReasonText={exemptionReasonText}
        setExemptionReasonText={setExemptionReasonText}
        withholdingTaxCode={withholdingTaxCode}
        setWithholdingTaxCode={setWithholdingTaxCode}
        isReturn={isReturn}
        setIsReturn={setIsReturn}
        returnInvoiceNumber={returnInvoiceNumber}
        setReturnInvoiceNumber={setReturnInvoiceNumber}
        returnInvoiceDate={returnInvoiceDate}
        setReturnInvoiceDate={setReturnInvoiceDate}
        isTaxInclusive={isTaxInclusive}
        setIsTaxInclusive={setIsTaxInclusive}
        editTaxOffice={editTaxOffice}
        setEditTaxOffice={setEditTaxOffice}
        editTaxNumber={editTaxNumber}
        setEditTaxNumber={setEditTaxNumber}
        handleCheckTaxpayer={handleCheckTaxpayer}
        isCheckingTaxpayer={isCheckingTaxpayer}
        customerEmail={customerEmail}
        setCustomerEmail={setCustomerEmail}
        editAddress={editAddress}
        setEditAddress={setEditAddress}
        customerDistrict={customerDistrict}
        setCustomerDistrict={setCustomerDistrict}
        customerCity={customerCity}
        setCustomerCity={setCustomerCity}
        customerCountry={customerCountry}
        setCustomerCountry={setCustomerCountry}
        paymentCurrency={paymentCurrency}
        paymentAmount={paymentAmount}
        paymentExchangeRate={paymentExchangeRate}
        selectedCompany={selectedCompany}
        selectedCustomer={selectedCustomer}
        isNewCustomer={isNewCustomer}
        productSearch={productSearch}
        setProductSearch={setProductSearch}
        showProductDropdown={showProductDropdown}
        setShowProductDropdown={setShowProductDropdown}
        filteredProducts={filteredProducts}
        handleAddProduct={handleAddProduct}
        setShowQuickProductModal={setShowQuickProductModal}
        paymentMethod={paymentMethod}
        setPaymentMethod={(val: any) => {
          setPaymentMethod(val);
          if (val === 'cash') {
            setFinancialAccountId("");
            setFinancialAccountName(`${currency} Nakit Kasa`);
          } else {
            setFinancialAccountId("");
            setFinancialAccountName("");
          }
          if (val === 'term' && dueDays > 0 && dueDate) {
            setNotes(prev => buildFullNotesWithTerms(prev, dueDate, dueDays, lateInterestRate));
          } else if (val !== 'term') {
            setNotes(prev => {
              const lines = prev.split('\n').filter(l => !l.startsWith("Vade Tarihi:") && !l.includes("Vadeniz"));
              return lines.join('\n');
            });
          }
        }}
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
        dueDate={dueDate}
        setDueDate={setDueDate}
        dueDays={dueDays}
        setDueDays={setDueDays}
        lateInterestRate={lateInterestRate}
        setLateInterestRate={setLateInterestRate}
        onUpdateTerms={(days: number, rate: number, targetDueDate?: string) => {
          const effectiveDays = days > 0 ? days : 0;
          const effectiveRate = effectiveDays > 0 ? rate : 0;
          let calcDate = targetDueDate || "";
          if (effectiveDays > 0 && !calcDate) {
            const baseD = invoiceDate ? new Date(invoiceDate) : new Date();
            baseD.setDate(baseD.getDate() + effectiveDays);
            calcDate = baseD.toISOString().split('T')[0];
          }
          if (effectiveDays === 0) {
            calcDate = "";
          }
          setDueDays(effectiveDays);
          setLateInterestRate(effectiveRate);
          setDueDate(calcDate);
          setNotes(prev => buildFullNotesWithTerms(prev, calcDate, effectiveDays, effectiveRate));
        }}
        currency={currency}
        setCurrency={setCurrency}
        exchangeRate={exchangeRate}
        setExchangeRate={setExchangeRate}
        branding={branding}
        items={items}
        updateItem={updateItem}
        removeItem={removeItem}
        notes={notes}
        setNotes={setNotes}
        totals={totals}
        onQuickCariAdd={(searchStr) => {
          setQuickCariSearchInitial(searchStr);
          setShowQuickCariModal(true);
        }}
        setQuickProductForm={setQuickProductForm}
        onEditProduct={onEditProduct}
      />

      <SalesInvoiceDetailsModal 
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        invoice={selectedInvoice}
        isTr={isTr}
        invoiceRef={invoiceRef}
        handlePrint={handlePrint}
        onEditProduct={onEditProduct}
        branding={branding}
      />

      <SalesInvoiceWaybillModal 
        isOpen={showWaybillModal}
        onClose={() => setShowWaybillModal(false)}
        invoice={selectedInvoice}
        isTr={isTr}
        storeId={storeId || branding?.id}
        branding={branding}
        onRefresh={(patch?: any) => {
          if (patch && selectedInvoice) {
            setSelectedInvoice((prev: any) => prev ? { ...prev, ...patch } : prev);
          }
          fetchInvoicesData(activeSearch, startDate, endDate);
        }}
      />

      <SalesInvoiceHtmlModal 
        isOpen={showHtmlModal}
        onClose={() => setShowHtmlModal(false)}
        htmlContent={htmlContent}
        htmlLoading={htmlLoading}
        isTr={isTr}
      />

      <QuickProductModal 
        isOpen={showQuickProductModal}
        onClose={() => {
          setShowQuickProductModal(false);
          setQuickProductForm(buildEmptyQuickProductForm(""));
        }}
        isTr={isTr}
        products={products}
        branding={branding}
        quickProductForm={quickProductForm}
        setQuickProductForm={setQuickProductForm}
        handleQuickProductSubmit={handleQuickProductSubmit}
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
                onClick={handleExportExcel}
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
                  <p className="text-xs text-slate-500 mt-1">{isTr ? 'Satış Faturası' : 'Sales Invoice'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">{invoice.invoice_number}</p>
                  <p className="text-xs text-slate-500">{formatDateTR(invoice.invoice_date)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-8 text-xs">
                <div>
                  <p className="font-medium text-slate-400 uppercase tracking-widest mb-1">{isTr ? 'ALICI (MÜŞTERİ)' : 'CUSTOMER'}</p>
                  <p className="font-medium text-slate-800 text-sm">{invoice.customer_name || invoice.company_title || invoice.sale_customer_name}</p>
                  <p className="text-slate-500 mt-1">
                    {(() => {
                      const base = (invoice.customer_address || invoice.company_address || invoice.address || '').trim();
                      const parts = [
                        invoice.customer_district || invoice.district,
                        invoice.customer_city || invoice.city,
                        invoice.customer_country || invoice.country
                      ]
                        .map((p: any) => String(p || '').trim())
                        .filter((p: string) => p && !base.toLowerCase().includes(p.toLowerCase()));
                      return [base, parts.join(' / ')].filter(Boolean).join(base && parts.length > 0 ? ' — ' : '') || '-';
                    })()}
                  </p>
                  {invoice.tax_number && <p className="text-slate-500 mt-1">{isTr ? "VKN/TCKN:" : "Tax ID:"} {invoice.tax_number}</p>}
                </div>
                <div className="text-right">
                  <p className="font-medium text-slate-400 uppercase tracking-widest mb-1">{isTr ? 'FATURA DETAYI' : 'DETAILS'}</p>
                  <p className="text-slate-600"><span className="font-medium">{isTr ? 'Para Birimi:' : 'Currency:'}</span> {invoice.currency}</p>
                  <p className="text-slate-600"><span className="font-medium">{isTr ? 'Ödeme Yöntemi:' : 'Payment:'}</span> {invoice.payment_method}</p>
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
                      <td className="p-2 border border-slate-200 text-center">{item.quantity}</td>
                      <td className="p-2 border border-slate-200 text-right">{Number(item.unit_price).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</td>
                      <td className="p-2 border border-slate-200 text-center">%{item.tax_rate}</td>
                      <td className="p-2 border border-slate-200 text-right font-medium">
                        {(() => {
                          const qty = Number(item.quantity) || 1;
                          const unitPrice = Number(item.unit_price) || 0;
                          const totalPrice = Number(item.total_price) || 0;
                          const taxAmt = Number(item.tax_amount) || 0;
                          const grossLine = Math.abs(totalPrice - (qty * unitPrice)) < 0.05 && invoice.is_tax_inclusive !== false
                            ? totalPrice
                            : totalPrice + taxAmt;
                          return `${grossLine.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${invoice.currency}`;
                        })()}
                      </td>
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

      {/* Marketplace Shipment Modal */}
      <AnimatePresence>
        {showMarketplaceShipModal && selectedMarketplaceInv && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-slate-900">
                      {isTr ? "Kargo Bildirimi (Pazar Yeri)" : "Marketplace Shipment"}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">{selectedMarketplaceInv.invoice_number}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowMarketplaceShipModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                    {isTr ? "Kargo Firması (Carrier Code)" : "Carrier Code"}
                  </label>
                  <input
                    type="text"
                    className="w-full h-11 px-4 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl text-sm transition-all"
                    placeholder="Aras, MNG, Yurtici vs."
                    value={carrierCode}
                    onChange={(e) => setCarrierCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                    {isTr ? "Takip Numarası" : "Tracking Number"}
                  </label>
                  <input
                    type="text"
                    className="w-full h-11 px-4 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl text-sm transition-all font-mono"
                    placeholder="TR123456789"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                  />
                </div>
                
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-2">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                    <p className="text-xs text-amber-800 leading-relaxed font-medium">
                      {isTr 
                        ? "Kargo bildirimini yaptıktan sonra pazar yeri tarafında siparişin durumu 'Kargolandı' olarak güncellenecektir. Hatalı bilgi gönderimi sipariş puanınızı etkileyebilir." 
                        : "Submitting tracking info will update the order status to 'Shipped' on the marketplace. Incorrect information may affect your seller metrics."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
                <button
                  onClick={() => setShowMarketplaceShipModal(false)}
                  className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-xl transition-all"
                >
                  {isTr ? "İptal" : "Cancel"}
                </button>
                <button
                  onClick={submitMarketplaceShipment}
                  disabled={shippingSubmitting || !carrierCode || !trackingNumber}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white text-sm font-medium rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center gap-2"
                >
                  {shippingSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {isTr ? "Kargolandı Olarak Bildir" : "Mark as Shipped"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
