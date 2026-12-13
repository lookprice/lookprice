import React, { useState, useEffect, useCallback, useMemo, useRef, useTransition } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";
import { translations } from "@/translations";
import { playHotelReservationChime } from "../../utils/hotelSound";
import { numberToTurkishWords } from "../../utils/formatUtils";
import { handleDownloadQuotationPDF } from "../../utils/dashboardUtils";
import { resolveDomainId } from "../../utils/sectorCapability";
import { useLanguage } from "../../contexts/LanguageContext";
import { useDashboardController } from "../../hooks/useDashboardController";
import { useProducts } from "../../hooks/useProducts";
import { useQuotations } from "../../hooks/useQuotations";
import { useSales } from "../../hooks/useSales";
import { useCompanies } from "../../hooks/useCompanies";
import { useRealEstate } from "../../hooks/useRealEstate";
import { api } from "../../services/api";
import { User } from "../../types";

// Modular Layout & Shell Components
import { DashboardLayout } from "./DashboardLayout";
import { DashboardModals } from "./DashboardModals";
import {
  buildDashboardNavItems,
  buildSectorNavCatalog,
  computePermittedTabIds,
  computeUrgentNotifications,
  resolveFallbackTab,
} from "./dashboard/buildDashboardNav";
import { useStaffRoleTerminal } from "./dashboard/useStaffRoleTerminal";
import { StaffRoleTerminalModal } from "./dashboard/StaffRoleTerminalModal";
import {
  DashboardAlertBanners,
  StoreAccessErrorCard,
  StoreAccessErrorState,
  StoreHydrationLoader,
} from "./dashboard/DashboardAccessAndAlerts";
import {
  exportDailySalesReportExcel,
  exportQuotationsExcel,
} from "./dashboard/dashboardHelpers";
import { DashboardTabContent } from "./dashboard/DashboardTabContent";

interface StoreDashboardProps {
  user: User;
  onLogout: () => void;
}

const PLAN_LIMITS: Record<string, number> = {
  free: 50,
  basic: 100,
  pro: 500,
  enterprise: Infinity,
};

export default function StoreDashboard({ user, onLogout }: StoreDashboardProps) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const isTr = lang === 'tr';
  const t = translations[lang].dashboard;

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPasswordBanner, setShowPasswordBanner] = useState(false);
  const [dismissedWebSales, setDismissedWebSales] = useState(false);
  const [dismissedHotelReservations, setDismissedHotelReservations] = useState(false);
  const [dismissedReconDispute, setDismissedReconDispute] = useState(false);
  const [dismissedQuotationAlert, setDismissedQuotationAlert] = useState(false);
  const [dismissedOwnerLeads, setDismissedOwnerLeads] = useState(false);
  const [companiesInitialOpenRecon, setCompaniesInitialOpenRecon] = useState(false);
  const [companiesInitialReconFilter, setCompaniesInitialReconFilter] = useState<'all' | 'confirmed' | 'disputed' | 'pending'>('all');
  const [salesInvoicesInitialFilter, setSalesInvoicesInitialFilter] = useState<string>('all');
  const [purchaseInvoicesInitialFilter, setPurchaseInvoicesInitialFilter] = useState<string>('all');
  const [teamCrmInitialSubTab, setTeamCrmInitialSubTab] = useState<'agents' | 'branches' | 'pipeline' | undefined>('pipeline');
  const [teamCrmInitialView, setTeamCrmInitialView] = useState<'leads' | 'portfolio' | 'calendar' | undefined>(undefined);
  const [realEstateCrmInitialFilter, setRealEstateCrmInitialFilter] = useState<'all' | 'new' | 'owner' | 'investor'>('all');
  const [storeAccessError, setStoreAccessError] = useState<StoreAccessErrorState | null>(null);

  const { activeTab, setActiveTab, branding, setBranding } = useDashboardController(user, slug);

  const domainId = resolveDomainId({ ...branding, slug: slug || branding?.slug || user?.store_slug });
  const isRealEstate = domainId === 'REAL_ESTATE';
  const isAutomotive = domainId === 'AUTOMOTIVE';
  const isDeveloperProject = domainId === 'DEVELOPER_PROJECT';
  const isPortfolio = isRealEstate || isAutomotive || isDeveloperProject;
  const isCafeRestaurant = domainId === 'HORECA' || domainId === 'HOTEL';
  const isHotelModuleActive = domainId === 'HOTEL';
  const isShopLp = domainId === 'RETAIL' || domainId === 'BOOKSTORE';
  const isCorporateWebsite = domainId === 'CORPORATE';

  const [isPending, startTransition] = useTransition();
  const [includeBranches, setIncludeBranches] = useState(false);
  const [branches, setBranches] = useState<any[]>([]);
  const [initialProductModalTab, setInitialProductModalTab] = useState<'general' | 'variants' | 'placement'>('general');

  const {
    products, setProducts,
    loading, setLoading,
    showProductModal, setShowProductModal,
    showBulkPriceModal, setShowBulkPriceModal,
    bulkPriceForm, setBulkPriceForm,
    editingProduct, setEditingProduct,
    showImportModal, setShowImportModal,
    isImporting,
    importFile,
    importColumns,
    mapping, setMapping,
    convertCurrency, setConvertCurrency,
    handleAddProduct,
    handleDeleteProduct,
    handleDeleteAllProducts,
    handleBulkDelete,
    handleBulkWebSale,
    handleBulkCategoryAssign,
    handleApplyTaxRule,
    handleBulkPriceSubmit,
    handleFileSelect,
    handleImport,
    handleExportProducts,
    handleBulkRecalculatePrice2,
    handleBulkAdd,
    handleBulkRename,
    handleReformatProductNames,
    fetchData: fetchProductsData,
    productsError, setProductsError,
    currentStoreId,
  } = useProducts(user, slug, includeBranches, branding, PLAN_LIMITS, lang);

  const staffTerminal = useStaffRoleTerminal({
    user,
    slug,
    branding,
    setBranding,
    currentStoreId,
    isTr,
  });

  const {
    quotationList,
    showQuotationModal, setShowQuotationModal,
    showQuickProductModal, setShowQuickProductModal,
    quickProductForm, setQuickProductForm,
    quotationItems, setQuotationItems,
    editingQuotation, setEditingQuotation,
    setQuotationSearch,
    quotationStatusFilter, setQuotationStatusFilter,
    selectedQuotationDetails, setSelectedQuotationDetails,
    showQuotationDetailsModal, setShowQuotationDetailsModal,
    isTaxInclusive, setIsTaxInclusive,
    quotationNotes, setQuotationNotes,
    fetchQuotations,
    handleQuickAddProduct,
    handleAddQuotation,
    handleApproveQuotation,
    handleCancelQuotation,
    handleDeleteQuotation,
  } = useQuotations(currentStoreId, fetchProductsData, branding, lang);

  const normalizedRouteSlug = slug ? slug.trim().toLowerCase() : '';
  const normalizedBrandingSlug = String(branding?.slug || '').trim().toLowerCase();
  const normalizedResolvedRouteSlug = String(branding?.__resolvedRouteSlug || '').trim().toLowerCase();
  const effectiveStoreId: number | undefined =
    currentStoreId ||
    (branding?.id &&
    !branding?.__isHydrating &&
    (!normalizedRouteSlug ||
      normalizedBrandingSlug === normalizedRouteSlug ||
      normalizedResolvedRouteSlug === normalizedRouteSlug)
      ? Number(branding.id)
      : undefined) ||
    (!normalizedRouteSlug && user?.store_id ? Number(user.store_id) : undefined);

  const isStoreIdentityReady = !normalizedRouteSlug
    ? Boolean(effectiveStoreId && branding?.id && !branding?.__isHydrating)
    : Boolean(
        effectiveStoreId &&
          branding?.id &&
          !branding?.__isHydrating &&
          (normalizedBrandingSlug === normalizedRouteSlug || normalizedResolvedRouteSlug === normalizedRouteSlug) &&
          Number(effectiveStoreId) === Number(branding.id)
      );

  const {
    sales,
    salesLoading,
    salesStatusFilter, setSalesStatusFilter,
    salesStartDate, setSalesStartDate,
    salesEndDate, setSalesEndDate,
    selectedSale, setSelectedSale,
    showSaleDetailsModal, setShowSaleDetailsModal,
    showSaleModal, setShowSaleModal,
    isConfirmingSale,
    selectedQuotation, setSelectedQuotation,
    dueDate, setDueDate,
    saleNotes, setSaleNotes,
    createCompanyFromSale, setCreateCompanyFromSale,
    fetchSales,
    handleCancelPendingSale,
    handleConfirmSale,
    handleExportSales,
  } = useSales(user, currentStoreId, branding, lang, fetchProductsData);

  const {
    companies,
    showCompanyModal, setShowCompanyModal,
    editingCompany, setEditingCompany,
    selectedCompany, setSelectedCompany,
    showTransactionModal, setShowTransactionModal,
    includeZeroBalance, setIncludeZeroBalance,
    companyTransactions,
    openingBalances,
    transactionLoading,
    transactionStartDate, setTransactionStartDate,
    transactionEndDate, setTransactionEndDate,
    showAddTransactionModal, setShowAddTransactionModal,
    newTransactionType, setNewTransactionType,
    newTransactionAmount, setNewTransactionAmount,
    newTransactionDescription, setNewTransactionDescription,
    newTransactionDate, setNewTransactionDate,
    newTransactionPaymentMethod, setNewTransactionPaymentMethod,
    newTransactionCurrency, setNewTransactionCurrency,
    newTransactionExchangeRate, setNewTransactionExchangeRate,
    selectedCurrency, setSelectedCurrency,
    fetchCompanies,
    handleAddCompany,
    handleDeleteCompany,
    handleExportCompanies,
    handleFetchTransactions,
    handleDeleteTransaction,
    handleEditTransaction,
    handleExportTransactionsPDF,
    handleExportTransactionsExcel,
    handleAddTransaction,
  } = useCompanies(user, currentStoreId, lang, branding);

  const {
    properties,
    contacts,
    loading: realEstateLoading,
    saveProperty,
    saveContact,
    deleteProperty,
    deleteContact,
  } = useRealEstate(currentStoreId);

  const webOwnerLeadsCount = useMemo(() => {
    if (!Array.isArray(contacts)) return 0;
    return contacts.filter(
      c => c.notes && (c.notes.includes('[MÜLK SAHİBİ BAŞVURUSU]') || c.notes.includes('[ARAÇ SAHİBİ BAŞVURUSU]'))
    ).length;
  }, [contacts]);

  const [analytics, setAnalytics] = useState<any>(null);
  const [realEstateStatusFilter, setRealEstateStatusFilter] = useState("all");
  const shippingSlipRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: shippingSlipRef });
  const [selectedPurchaseInvoice, setSelectedPurchaseInvoice] = useState<any>(null);
  const qrPrintRef = useRef<HTMLDivElement>(null);
  const handlePrintQR = useReactToPrint({ contentRef: qrPrintRef });
  const [showPurchaseInvoiceDetailsModal, setShowPurchaseInvoiceDetailsModal] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(() => {
    return localStorage.getItem('desktopSidebarCollapsed') !== 'false';
  });

  const companyList = Array.isArray(companies) ? companies : [];
  const prevDevSidebarModeRef = useRef<boolean | null>(null);

  // Sync browser document title & favicon with active store branding
  useEffect(() => {
    if (branding?.__isHydrating) {
      document.title = `Mağaza Yükleniyor... - Bulut Panel`;
      return;
    }
    const rawStoreName = (branding?.store_name || "").trim();
    const rawName = (branding?.name || "").trim();
    const storeName =
      rawStoreName && !/^lookprice$/i.test(rawStoreName)
        ? rawStoreName
        : rawName && !/^lookprice$/i.test(rawName)
        ? rawName
        : "Seçkin Mağaza";

    document.title = `${storeName} - Bulut Panel`;

    const faviconUrl = branding?.favicon_url || branding?.logo_url || branding?.logo;
    if (faviconUrl) {
      const link = (document.querySelector("link[rel~='icon']") as HTMLLinkElement) || document.createElement("link");
      link.rel = "icon";
      link.href = faviconUrl;
      document.head.appendChild(link);
    }
  }, [branding]);

  useEffect(() => {
    if (!isStoreIdentityReady) return;
    setSidebarOpen(false);
    setDesktopSidebarCollapsed(localStorage.getItem('desktopSidebarCollapsed') !== 'false');
    prevDevSidebarModeRef.current = isDeveloperProject;
  }, [isDeveloperProject, isStoreIdentityReady]);

  useEffect(() => {
    if (!isStoreIdentityReady || prevDevSidebarModeRef.current !== isDeveloperProject) return;
    localStorage.setItem('desktopSidebarCollapsed', desktopSidebarCollapsed.toString());
  }, [desktopSidebarCollapsed, isDeveloperProject, isStoreIdentityReady]);

  useEffect(() => {
    if (editingQuotation) {
      setIsTaxInclusive(!!editingQuotation.is_tax_inclusive);
      setQuotationNotes(editingQuotation.notes || "");
    } else {
      setIsTaxInclusive(true);
    }
  }, [editingQuotation]);

  useEffect(() => {
    if (showQuotationModal) {
      const trDahil = '*Fiyatlarımıza Vergiler Dahildir!';
      const trHaric = '*Fiyatlarımıza KDV Dahil Değildir. Vergi Oranı Ürün Satırında Belirtilmiştir.';
      const enDahil = '*Prices Include Taxes!';
      const enHaric = '*Prices Exclude VAT. Tax Rates are Specified in Product Lines.';

      const isDefault =
        quotationNotes === '' ||
        quotationNotes === trDahil ||
        quotationNotes === trHaric ||
        quotationNotes === enDahil ||
        quotationNotes === enHaric;

      if (isDefault) {
        setQuotationNotes(isTaxInclusive ? (lang === 'tr' ? trDahil : enDahil) : (lang === 'tr' ? trHaric : enHaric));
      }
    }
  }, [isTaxInclusive, showQuotationModal, lang, editingQuotation]);

  const [showCancelReasonModal, setShowCancelReasonModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);
  const [saleToCancel, setSaleToCancel] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const handleCancelSale = async () => {
    if (!saleToCancel || !cancelReason) return;
    await handleCancelPendingSale(saleToCancel, cancelReason);
    setShowCancelReasonModal(false);
    setCancelReason("");
    setSaleToCancel(null);
  };

  const [dailyReportData, setDailyReportData] = useState<{ summary: any[]; details: any[] }>({ summary: [], details: [] });
  const [reportStartDate, setReportStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportLoading, setReportLoading] = useState(false);

  const isViewer = user.role === 'viewer';
  const effectiveSlug = branding.parent_store_slug || branding.parent_slug || branding.slug || slug || user.store_slug;
  const currentScanSlug = branding.slug || slug || user.store_slug || effectiveSlug;
  const publicUrl = `${window.location.origin}/s/${effectiveSlug}`;
  const scanUrl = `${window.location.origin}/scan/${currentScanSlug}`;

  const hasDashboardInitialLoaded = useRef(false);
  const dashboardFetchSeqRef = useRef(0);
  const lastDashboardSlugRef = useRef(slug);

  useEffect(() => {
    if (lastDashboardSlugRef.current !== slug) {
      lastDashboardSlugRef.current = slug;
      hasDashboardInitialLoaded.current = false;
      setStoreAccessError(null);
      setAnalytics(null);
      setUsers([]);
      setBranches([]);
      setSelectedPurchaseInvoice(null);
      setSelectedSale(null);
    }
  }, [slug]);

  const fetchAnalytics = async (start?: string, end?: string) => {
    if (!currentStoreId || !isStoreIdentityReady || storeAccessError) return;
    try {
      const res = await api.getAnalytics(currentStoreId, start, end);
      setAnalytics(res && !res.error ? res : null);
    } catch (error) {
      console.error("Fetch analytics error:", error);
    }
  };

  const fetchData = useCallback(async (isSilent = false) => {
    const seq = ++dashboardFetchSeqRef.current;
    const silent = isSilent || hasDashboardInitialLoaded.current;
    try {
      if (!silent) setLoading(true);

      let targetStoreId: number | undefined = slug ? undefined : (user.store_id || undefined);
      let resolvedBranding: any = null;

      if (slug) {
        const storeInfo = await api.getBranding(undefined, slug);
        if (dashboardFetchSeqRef.current !== seq) return;

        if (storeInfo && storeInfo.id) {
          targetStoreId = storeInfo.id;
          resolvedBranding = {
            ...storeInfo,
            __resolvedRouteSlug: slug.trim().toLowerCase(),
            __isHydrating: false,
          };
          setStoreAccessError(null);
          setBranding(resolvedBranding);
        } else {
          const errCode = storeInfo?.error;
          if (errCode === 'unauthorized_store_context') {
            setStoreAccessError({
              type: 'mismatch',
              message: storeInfo.message || 'Aktif oturumunuz farklı bir mağaza hesabına ait.',
              activeStoreSlug: storeInfo.active_store_slug || user?.store_slug || null,
            });
          } else if (errCode === 'Store not found' || String(errCode || '').toLowerCase().includes('not found')) {
            setStoreAccessError({
              type: 'not_found',
              message: isTr ? 'İstenen mağaza bulunamadı.' : 'Requested store not found.',
            });
          } else {
            setStoreAccessError({
              type: 'error',
              message: errCode || (isTr ? 'Mağaza bilgileri yüklenemedi.' : 'Failed to load store data.'),
            });
          }
          if (!silent) setLoading(false);
          return;
        }
      } else if (user.role === 'superadmin' && !targetStoreId) {
        navigate("/admin", { replace: true });
        return;
      }

      if (targetStoreId === undefined || targetStoreId === null) {
        setProductsError(isTr ? 'Mağaza kimliği belirlenemediği için ürünler yüklenemedi.' : 'Store ID could not be resolved.');
        if (!silent) setLoading(false);
        return;
      }

      const [productsRes, brandingOrUsersRes, usersOrBranchesRes, branchesMaybeRes] = resolvedBranding
        ? await Promise.all([
            api.getProducts("", targetStoreId, includeBranches),
            api.getUsers(targetStoreId),
            api.getBranches(targetStoreId),
            Promise.resolve(null),
          ])
        : await Promise.all([
            api.getProducts("", targetStoreId, includeBranches),
            api.getBranding(targetStoreId),
            api.getUsers(targetStoreId),
            api.getBranches(targetStoreId),
          ]);

      if (dashboardFetchSeqRef.current !== seq) return;

      if (Array.isArray(productsRes)) {
        setProducts(productsRes);
        setProductsError(null);
      } else {
        const errMsg = String(
          productsRes?.error ||
          productsRes?.message ||
          (isTr ? 'Ürün listesi alınamadı.' : 'Failed to load products.')
        );
        setProductsError(errMsg);
      }

      if (!resolvedBranding) {
        if (brandingOrUsersRes && !brandingOrUsersRes.error) {
          setBranding({ ...brandingOrUsersRes, __isHydrating: false });
        }
        setUsers(Array.isArray(usersOrBranchesRes) ? usersOrBranchesRes : []);
        setBranches(Array.isArray(branchesMaybeRes) ? branchesMaybeRes : []);
      } else {
        setUsers(Array.isArray(brandingOrUsersRes) ? brandingOrUsersRes : []);
        setBranches(Array.isArray(usersOrBranchesRes) ? usersOrBranchesRes : []);
      }

      hasDashboardInitialLoaded.current = true;
    } catch (error: any) {
      console.error("Fetch error in StoreDashboard:", error);
      setProductsError(error?.message || (isTr ? 'Ürünler yüklenirken bağlantı hatası oluştu.' : 'Connection error while loading products.'));
    } finally {
      if (dashboardFetchSeqRef.current === seq && !silent) {
        setLoading(false);
      }
    }
  }, [includeBranches, user.role, user.store_id, user?.store_slug, slug, setProducts, setProductsError, setBranding, setLoading, navigate, isTr]);

  const fetchDailySalesReport = async () => {
    if (!currentStoreId) return;
    try {
      setReportLoading(true);
      const res = await api.getDailySalesReport(reportStartDate, reportEndDate, currentStoreId);
      setDailyReportData(res && res.summary ? res : { summary: [], details: [] });
    } catch (error) {
      console.error("Fetch daily report error:", error);
      setDailyReportData({ summary: [], details: [] });
    } finally {
      setReportLoading(false);
    }
  };

  const handleDownloadDailyReportExcel = () =>
    exportDailySalesReportExcel({ dailyReportData, reportStartDate, reportEndDate, t });

  const [notifications, setNotifications] = useState<any>({
    transfers: 0,
    service: 0,
    quotations: 0,
    sales: 0,
    web_sales: 0,
    hotel_reservations: 0,
    fleet: 0,
    sales_invoices: 0,
    purchase_invoices: 0,
  });

  const prevHotelResCount = useRef<number>(0);

  const fetchNotifications = useCallback(async () => {
    if (!currentStoreId || !isStoreIdentityReady || storeAccessError) return;
    try {
      const data = await api.getNotifications(currentStoreId);
      setNotifications(data);

      const newHotelCount = Number(data?.hotel_reservations || 0);
      if (newHotelCount > prevHotelResCount.current && newHotelCount > 0) {
        setDismissedHotelReservations(false);
        playHotelReservationChime();
      }
      prevHotelResCount.current = newHotelCount;
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [currentStoreId, isStoreIdentityReady, storeAccessError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!isStoreIdentityReady || storeAccessError) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, isHotelModuleActive ? 30000 : 300000);
    return () => clearInterval(interval);
  }, [fetchNotifications, isHotelModuleActive, isStoreIdentityReady, storeAccessError]);

  // Real-time custom event listeners for hotel reservations
  useEffect(() => {
    const handleHotelReservationCreated = (e: any) => {
      if (e.detail?.storeId === currentStoreId) {
        setDismissedHotelReservations(false);
        playHotelReservationChime();
        fetchNotifications();
      }
    };

    const handleHotelReservationsUpdated = (e: any) => {
      if (e.detail?.storeId === currentStoreId) {
        fetchNotifications();
      }
    };

    const handleHotelRoomsUpdated = (e: any) => {
      if (e.detail?.storeId === currentStoreId) {
        fetchNotifications();
        if (e.detail?.rooms && Array.isArray(e.detail.rooms)) {
          setBranding((prev: any) => prev ? { ...prev, hotel_rooms: e.detail.rooms } : prev);
        }
      }
    };

    window.addEventListener('hotel_reservation_created', handleHotelReservationCreated);
    window.addEventListener('hotel_reservations_updated', handleHotelReservationsUpdated);
    window.addEventListener('hotel_rooms_updated', handleHotelRoomsUpdated);

    return () => {
      window.removeEventListener('hotel_reservation_created', handleHotelReservationCreated);
      window.removeEventListener('hotel_reservations_updated', handleHotelReservationsUpdated);
      window.removeEventListener('hotel_rooms_updated', handleHotelRoomsUpdated);
    };
  }, [currentStoreId, fetchNotifications, setBranding]);

  useEffect(() => {
    if (currentStoreId && isStoreIdentityReady && !storeAccessError) {
      fetchQuotations();
      fetchCompanies();
    }
  }, [fetchQuotations, fetchCompanies, currentStoreId, isStoreIdentityReady, storeAccessError]);

  useEffect(() => {
    if ((activeTab === 'analytics' || activeTab === 'notifications') && !analytics && currentStoreId && isStoreIdentityReady && !storeAccessError) {
      fetchAnalytics();
    }
  }, [activeTab, analytics, currentStoreId, isStoreIdentityReady, storeAccessError]);

  useEffect(() => {
    if (activeTab === 'pos' && isStoreIdentityReady && !storeAccessError) {
      fetchSales();
    }
  }, [activeTab, fetchSales, isStoreIdentityReady, storeAccessError]);

  const handleFetchPurchaseInvoiceDetails = async (id: number) => {
    try {
      const res = await api.getPurchaseInvoice(id, currentStoreId);
      setSelectedPurchaseInvoice(res);
      setShowPurchaseInvoiceDetailsModal(true);
    } catch (error) {
      console.error("Fetch purchase invoice details error:", error);
    }
  };

  const handleFetchSalesInvoiceDetails = async (id: number) => {
    try {
      const res = await api.getSalesInvoice(id, currentStoreId);
      setSelectedSale(res);
      setShowSaleDetailsModal(true);
    } catch (error) {
      console.error("Fetch sales invoice details error:", error);
    }
  };

  const handleSaleSuccess = async (saleId?: any) => {
    await fetchData();
    if (saleId) {
      handleFetchSalesInvoiceDetails(saleId);
    }
  };

  const onBrandingChange = (field: string, value: any) => {
    setBranding((prev: any) => ({ ...prev, [field]: value }));
  };

  const [savingBranding, setSavingBranding] = useState(false);

  const handleSaveBranding = async (_e?: any, overrideBranding?: any) => {
    const targetStoreId = user.role === 'superadmin' ? currentStoreId : undefined;
    setSavingBranding(true);
    try {
      await api.updateBranding(overrideBranding || branding, targetStoreId);
      await fetchData();
      toast.success(t.saveSuccess || (lang === 'tr' ? "Başarıyla kaydedildi" : "Saved successfully"));
    } catch {
      toast.error(lang === 'tr' ? "Ayarlar kaydedilirken bir hata oluştu" : "An error occurred while saving settings");
    } finally {
      setSavingBranding(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'favicon' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.uploadFile(formData);
      const urlField = type === 'logo' ? 'logo_url' : type === 'favicon' ? 'favicon_url' : 'hero_image_url';
      onBrandingChange(urlField, res.url);
      toast.success(lang === 'tr' ? 'Dosya yüklendi' : 'File uploaded');
    } catch {
      toast.error("Yükleme hatası");
    }
  };

  const quotationPrintRef = useRef<HTMLDivElement>(null);
  const onDownloadQuotationPDF = async (quotation: any) => {
    let qData = quotation;
    if (!quotation.items || quotation.items.length === 0) {
      try {
        const response = await api.getQuotation(quotation.id, currentStoreId);
        qData = response.id ? response : (response.data || response);
      } catch (error) {
        console.error("Fetch quotation error for PDF:", error);
      }
    }
    handleDownloadQuotationPDF(qData, branding, lang);
  };

  const handleExportQuotations = () => exportQuotationsExcel({ quotationList, lang, t });

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStoreId = user?.role === 'superadmin' ? currentStoreId : undefined;
    const formData = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(formData.entries());
    try {
      await api.addUser(data, targetStoreId);
      setShowUserModal(false);
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.error || "Hata oluştu");
    }
  };

  const handleDeleteUser = async (id: number) => {
    const targetStoreId = user?.role === 'superadmin' ? currentStoreId : undefined;
    if (window.confirm(t.confirmDelete)) {
      try {
        await api.deleteUser(id, targetStoreId);
        fetchData();
      } catch {
        alert("Hata oluştu");
      }
    }
  };

  const { totalUrgentNotifications, hasCriticalNotifications } = useMemo(
    () => computeUrgentNotifications({ notifications, isPortfolio, webOwnerLeadsCount }),
    [notifications, isPortfolio, webOwnerLeadsCount]
  );

  const isBranchStore = Boolean(branding?.parent_id);

  const navItems = useMemo(
    () =>
      buildDashboardNavItems({
        lang,
        t,
        branding,
        notifications,
        isCorporateWebsite,
        isDeveloperProject,
        isPortfolio,
        isRealEstate,
        isAutomotive,
        isCafeRestaurant,
        isHotelModuleActive,
        isShopLp,
        isBranchStore,
        activeStaffRole: staffTerminal.activeStaffRole,
        webOwnerLeadsCount,
        totalUrgentNotifications,
        hasCriticalNotifications,
        user,
      }),
    [
      lang,
      t,
      branding,
      notifications,
      isCorporateWebsite,
      isDeveloperProject,
      isPortfolio,
      isRealEstate,
      isAutomotive,
      isCafeRestaurant,
      isHotelModuleActive,
      isShopLp,
      isBranchStore,
      staffTerminal.activeStaffRole,
      webOwnerLeadsCount,
      totalUrgentNotifications,
      hasCriticalNotifications,
      user,
    ]
  );

  const sectorCatalog = useMemo(
    () =>
      buildSectorNavCatalog({
        lang,
        t,
        branding,
        notifications,
        isCorporateWebsite,
        isDeveloperProject,
        isPortfolio,
        isRealEstate,
        isAutomotive,
        isCafeRestaurant,
        isHotelModuleActive,
        isShopLp,
        isBranchStore,
        webOwnerLeadsCount,
        totalUrgentNotifications,
        hasCriticalNotifications,
      }),
    [
      lang,
      t,
      branding,
      notifications,
      isCorporateWebsite,
      isDeveloperProject,
      isPortfolio,
      isRealEstate,
      isAutomotive,
      isCafeRestaurant,
      isHotelModuleActive,
      isShopLp,
      isBranchStore,
      webOwnerLeadsCount,
      totalUrgentNotifications,
      hasCriticalNotifications,
    ]
  );

  const permittedTabIds = useMemo(() => computePermittedTabIds(navItems, user), [navItems, user]);

  useEffect(() => {
    const handleOpenReconFromAnywhere = () => {
      if (permittedTabIds.has("companies")) {
        setActiveTab("companies");
      }
    };
    window.addEventListener('open-recon-center', handleOpenReconFromAnywhere);
    return () => window.removeEventListener('open-recon-center', handleOpenReconFromAnywhere);
  }, [permittedTabIds, setActiveTab]);

  // Bulletproof fallback redirection for unauthorized/unrelated tabs (Zero-Stale Tab Protocol)
  useEffect(() => {
    if (!isStoreIdentityReady || storeAccessError) return;
    if (permittedTabIds.size > 0 && !permittedTabIds.has(activeTab)) {
      const fallback = resolveFallbackTab({
        permittedTabIds,
        isCorporateWebsite,
        isDeveloperProject,
        isPortfolio,
        isAutomotive,
        isRealEstate,
        isCafeRestaurant,
      });
      if (fallback) {
        setActiveTab(fallback);
      }
    }
  }, [
    isStoreIdentityReady,
    storeAccessError,
    permittedTabIds,
    activeTab,
    setActiveTab,
    isCorporateWebsite,
    isDeveloperProject,
    isPortfolio,
    isAutomotive,
    isRealEstate,
    isCafeRestaurant,
  ]);

  return (
    <DashboardLayout
      lang={lang}
      loading={loading}
      sidebarProps={{
        navItems,
        activeTab,
        setActiveTab: (tab: string) => {
          if (tab === 'team-crm') {
            setTeamCrmInitialSubTab('pipeline');
          }
          setActiveTab(tab);
        },
        branding,
        publicUrl,
        scanUrl,
        isPortfolio,
        isRealEstate,
        isAutomotive,
        isDeveloperProject,
        isCafeRestaurant,
        isCorporateWebsite,
        currentStoreId: effectiveStoreId,
        onLogout,
        setShowQrModal,
        activeStaffRole: staffTerminal.activeStaffRole,
        onOpenRoleModal: staffTerminal.openRoleModal,
        sidebarOpen,
        setSidebarOpen,
        desktopSidebarCollapsed,
        setDesktopSidebarCollapsed,
        translations: t,
        startTransition,
        totalUrgentNotifications,
        hasCriticalNotifications,
        permittedTabIds,
        onRefreshNotifications: fetchData,
      }}
    >
      <div className={activeTab === 'fast-pos' && !storeAccessError && isStoreIdentityReady ? "h-full w-full" : "w-full"}>
        {storeAccessError ? (
          <StoreAccessErrorCard
            storeAccessError={storeAccessError}
            user={user}
            slug={slug}
            isTr={isTr}
            onNavigate={(path) => navigate(path)}
            onLogout={onLogout}
          />
        ) : !isStoreIdentityReady ? (
          <StoreHydrationLoader isTr={isTr} />
        ) : (
          <>
            <DashboardAlertBanners
              user={user}
              t={t}
              isTr={isTr}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              isCorporateWebsite={isCorporateWebsite}
              isHotelModuleActive={isHotelModuleActive}
              isAutomotive={isAutomotive}
              notifications={notifications}
              webOwnerLeadsCount={webOwnerLeadsCount}
              showPasswordBanner={showPasswordBanner}
              setShowPasswordBanner={setShowPasswordBanner}
              showPasswordModal={showPasswordModal}
              setShowPasswordModal={setShowPasswordModal}
              dismissedWebSales={dismissedWebSales}
              setDismissedWebSales={setDismissedWebSales}
              dismissedHotelReservations={dismissedHotelReservations}
              setDismissedHotelReservations={setDismissedHotelReservations}
              dismissedReconDispute={dismissedReconDispute}
              setDismissedReconDispute={setDismissedReconDispute}
              dismissedQuotationAlert={dismissedQuotationAlert}
              setDismissedQuotationAlert={setDismissedQuotationAlert}
              dismissedOwnerLeads={dismissedOwnerLeads}
              setDismissedOwnerLeads={setDismissedOwnerLeads}
              onOpenReconDisputes={() => {
                setCompaniesInitialOpenRecon(true);
                setCompaniesInitialReconFilter('disputed');
                setActiveTab("companies");
              }}
              onOpenQuotationResponses={(statusFilter) => {
                setQuotationStatusFilter(statusFilter);
                setActiveTab("quotations");
              }}
              onOpenOwnerLeads={() => {
                setRealEstateCrmInitialFilter('new');
                setActiveTab("real_estate_crm");
              }}
              permittedTabIds={permittedTabIds}
            />

            <DashboardTabContent
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              permittedTabIds={permittedTabIds}
              sectorCatalog={sectorCatalog}
              isPending={isPending}
              lang={lang}
              isTr={isTr}
              t={t}
              user={user}
              isViewer={isViewer}
              branding={branding}
              setBranding={setBranding}
              onBrandingChange={onBrandingChange}
              handleSaveBranding={handleSaveBranding}
              savingBranding={savingBranding}
              handleFileUpload={handleFileUpload}
              currentStoreId={effectiveStoreId}
              domainId={domainId}
              isPortfolio={isPortfolio}
              isRealEstate={isRealEstate}
              isAutomotive={isAutomotive}
              isDeveloperProject={isDeveloperProject}
              isCafeRestaurant={isCafeRestaurant}
              isHotelModuleActive={isHotelModuleActive}
              isShopLp={isShopLp}
              isCorporateWebsite={isCorporateWebsite}
              activeStaffRole={staffTerminal.activeStaffRole}
              products={products}
              loading={loading}
              productsError={productsError}
              includeBranches={includeBranches}
              setIncludeBranches={setIncludeBranches}
              branches={branches}
              fetchProductsData={fetchProductsData}
              fetchData={fetchData}
              setInitialProductModalTab={setInitialProductModalTab}
              setEditingProduct={setEditingProduct}
              setShowProductModal={setShowProductModal}
              setShowImportModal={setShowImportModal}
              setShowBulkPriceModal={setShowBulkPriceModal}
              setShowQrModal={setShowQrModal}
              handleDeleteAllProducts={handleDeleteAllProducts}
              handleBulkDelete={handleBulkDelete}
              handleBulkWebSale={handleBulkWebSale}
              handleBulkCategoryAssign={handleBulkCategoryAssign}
              handleDeleteProduct={handleDeleteProduct}
              handleExportProducts={handleExportProducts}
              handleApplyTaxRule={handleApplyTaxRule}
              handleBulkRecalculatePrice2={handleBulkRecalculatePrice2}
              handleBulkAdd={handleBulkAdd}
              handleBulkRename={handleBulkRename}
              handleReformatProductNames={handleReformatProductNames}
              bulkPriceForm={bulkPriceForm}
              setBulkPriceForm={setBulkPriceForm}
              handleBulkPriceSubmit={handleBulkPriceSubmit}
              properties={properties}
              contacts={contacts}
              realEstateLoading={realEstateLoading}
              saveProperty={saveProperty}
              deleteProperty={deleteProperty}
              saveContact={saveContact}
              deleteContact={deleteContact}
              realEstateStatusFilter={realEstateStatusFilter}
              setRealEstateStatusFilter={setRealEstateStatusFilter}
              teamCrmInitialSubTab={teamCrmInitialSubTab}
              setTeamCrmInitialSubTab={setTeamCrmInitialSubTab}
              teamCrmInitialView={teamCrmInitialView}
              setTeamCrmInitialView={setTeamCrmInitialView}
              realEstateCrmInitialFilter={realEstateCrmInitialFilter}
              setRealEstateCrmInitialFilter={setRealEstateCrmInitialFilter}
              analytics={analytics}
              fetchAnalytics={fetchAnalytics}
              notifications={notifications}
              fetchNotifications={fetchNotifications}
              sales={sales}
              salesLoading={salesLoading}
              salesStatusFilter={salesStatusFilter}
              setSalesStatusFilter={setSalesStatusFilter}
              salesStartDate={salesStartDate}
              setSalesStartDate={setSalesStartDate}
              salesEndDate={salesEndDate}
              setSalesEndDate={setSalesEndDate}
              setSelectedSale={setSelectedSale}
              setShowSaleDetailsModal={setShowSaleDetailsModal}
              setSaleToCancel={setSaleToCancel}
              showCancelReasonModal={showCancelReasonModal}
              setShowCancelReasonModal={setShowCancelReasonModal}
              cancelReason={cancelReason}
              setCancelReason={setCancelReason}
              handleCancelSale={handleCancelSale}
              handleExportSales={handleExportSales}
              fetchSales={fetchSales}
              handleSaleSuccess={handleSaleSuccess}
              setShowQuickProductModal={setShowQuickProductModal}
              setQuickProductForm={setQuickProductForm}
              salesInvoicesInitialFilter={salesInvoicesInitialFilter}
              setSalesInvoicesInitialFilter={setSalesInvoicesInitialFilter}
              purchaseInvoicesInitialFilter={purchaseInvoicesInitialFilter}
              setPurchaseInvoicesInitialFilter={setPurchaseInvoicesInitialFilter}
              handleFetchSalesInvoiceDetails={handleFetchSalesInvoiceDetails}
              handleFetchPurchaseInvoiceDetails={handleFetchPurchaseInvoiceDetails}
              quotationList={quotationList}
              setSelectedQuotationDetails={setSelectedQuotationDetails}
              setShowQuotationDetailsModal={setShowQuotationDetailsModal}
              onDownloadQuotationPDF={onDownloadQuotationPDF}
              handleApproveQuotation={handleApproveQuotation}
              handleCancelQuotation={handleCancelQuotation}
              setSelectedQuotation={setSelectedQuotation}
              setShowSaleModal={setShowSaleModal}
              setEditingQuotation={setEditingQuotation}
              setQuotationItems={setQuotationItems}
              setShowQuotationModal={setShowQuotationModal}
              handleDeleteQuotation={handleDeleteQuotation}
              setQuotationSearch={setQuotationSearch}
              quotationStatusFilter={quotationStatusFilter}
              setQuotationStatusFilter={setQuotationStatusFilter}
              handleExportQuotations={handleExportQuotations}
              companyList={companyList}
              setSelectedCompany={setSelectedCompany}
              setShowTransactionModal={setShowTransactionModal}
              setEditingCompany={setEditingCompany}
              setShowCompanyModal={setShowCompanyModal}
              handleDeleteCompany={handleDeleteCompany}
              handleExportCompanies={handleExportCompanies}
              includeZeroBalance={includeZeroBalance}
              setIncludeZeroBalance={setIncludeZeroBalance}
              fetchCompanies={fetchCompanies}
              companiesInitialOpenRecon={companiesInitialOpenRecon}
              setCompaniesInitialOpenRecon={setCompaniesInitialOpenRecon}
              companiesInitialReconFilter={companiesInitialReconFilter}
              setCompaniesInitialReconFilter={setCompaniesInitialReconFilter}
              users={users}
              setShowUserModal={setShowUserModal}
              handleDeleteUser={handleDeleteUser}
            />
          </>
        )}
      </div>

      <DashboardModals
        showQrModal={showQrModal}
        setShowQrModal={setShowQrModal}
        branding={branding}
        scanUrl={scanUrl}
        publicUrl={publicUrl}
        isPortfolio={isPortfolio}
        isCafeRestaurant={isCafeRestaurant}
        isShopLp={isShopLp}
        translations={t}
        handlePrintQR={handlePrintQR}
        qrPrintRef={qrPrintRef}
        showPurchaseInvoiceDetailsModal={showPurchaseInvoiceDetailsModal}
        setShowPurchaseInvoiceDetailsModal={setShowPurchaseInvoiceDetailsModal}
        selectedPurchaseInvoice={selectedPurchaseInvoice}
        lang={lang}
        showSaleDetailsModal={showSaleDetailsModal}
        setShowSaleDetailsModal={setShowSaleDetailsModal}
        selectedSale={selectedSale}
        handlePrint={handlePrint}
        shippingSlipRef={shippingSlipRef}
        showQuotationDetailsModal={showQuotationDetailsModal}
        setShowQuotationDetailsModal={setShowQuotationDetailsModal}
        selectedQuotationDetails={selectedQuotationDetails}
        onDownloadQuotationPDF={onDownloadQuotationPDF}
        numberToTurkishWords={numberToTurkishWords}
        quotationPrintRef={quotationPrintRef}
        showDailyReportModal={showDailyReportModal}
        setShowDailyReportModal={setShowDailyReportModal}
        dailyReportData={dailyReportData}
        reportStartDate={reportStartDate}
        setReportStartDate={setReportStartDate}
        reportEndDate={reportEndDate}
        setReportEndDate={setReportEndDate}
        fetchDailySalesReport={fetchDailySalesReport}
        reportLoading={reportLoading}
        handleDownloadDailyReportExcel={handleDownloadDailyReportExcel}
        showTransactionModal={showTransactionModal}
        setShowTransactionModal={setShowTransactionModal}
        selectedCompany={selectedCompany}
        companyTransactions={companyTransactions}
        selectedCurrency={selectedCurrency}
        setSelectedCurrency={setSelectedCurrency}
        transactionStartDate={transactionStartDate}
        setTransactionStartDate={setTransactionStartDate}
        transactionEndDate={transactionEndDate}
        setTransactionEndDate={setTransactionEndDate}
        handleFetchTransactions={handleFetchTransactions}
        transactionLoading={transactionLoading}
        handleExportTransactionsPDF={handleExportTransactionsPDF}
        handleExportTransactionsExcel={handleExportTransactionsExcel}
        openingBalances={openingBalances}
        companies={companyList}
        setShowAddTransactionModal={setShowAddTransactionModal}
        handleEditTransaction={handleEditTransaction}
        handleDeleteTransaction={handleDeleteTransaction}
        showAddTransactionModal={showAddTransactionModal}
        newTransactionType={newTransactionType}
        setNewTransactionType={setNewTransactionType}
        newTransactionAmount={newTransactionAmount}
        setNewTransactionAmount={setNewTransactionAmount}
        newTransactionCurrency={newTransactionCurrency}
        setNewTransactionCurrency={setNewTransactionCurrency}
        newTransactionExchangeRate={newTransactionExchangeRate}
        setNewTransactionExchangeRate={setNewTransactionExchangeRate}
        newTransactionPaymentMethod={newTransactionPaymentMethod}
        setNewTransactionPaymentMethod={setNewTransactionPaymentMethod}
        newTransactionDescription={newTransactionDescription}
        setNewTransactionDescription={setNewTransactionDescription}
        newTransactionDate={newTransactionDate}
        setNewTransactionDate={setNewTransactionDate}
        handleAddTransaction={handleAddTransaction}
        showSaleModal={showSaleModal}
        setShowSaleModal={setShowSaleModal}
        selectedQuotation={selectedQuotation}
        handleConfirmSale={handleConfirmSale}
        isConfirmingSale={isConfirmingSale}
        dueDate={dueDate}
        setDueDate={setDueDate}
        saleNotes={saleNotes}
        setSaleNotes={setSaleNotes}
        createCompanyFromSale={createCompanyFromSale}
        setCreateCompanyFromSale={setCreateCompanyFromSale}
        showBulkPriceModal={showBulkPriceModal}
        setShowBulkPriceModal={setShowBulkPriceModal}
        bulkPriceForm={bulkPriceForm}
        setBulkPriceForm={setBulkPriceForm}
        handleBulkPriceSubmit={handleBulkPriceSubmit}
        products={products}
        showProductModal={showProductModal}
        setShowProductModal={(open) => {
          setShowProductModal(open);
          if (!open) setInitialProductModalTab('general');
        }}
        editingProduct={editingProduct}
        setEditingProduct={setEditingProduct}
        handleAddProduct={handleAddProduct}
        initialProductModalTab={initialProductModalTab}
        onPlacementChanged={fetchProductsData}
        showCompanyModal={showCompanyModal}
        setShowCompanyModal={setShowCompanyModal}
        editingCompany={editingCompany}
        setEditingCompany={setEditingCompany}
        handleAddCompany={handleAddCompany}
        showUserModal={showUserModal}
        setShowUserModal={setShowUserModal}
        handleAddUser={handleAddUser}
        showQuotationModal={showQuotationModal}
        setShowQuotationModal={setShowQuotationModal}
        editingQuotation={editingQuotation}
        setEditingQuotation={setEditingQuotation}
        quotationItems={quotationItems}
        setQuotationItems={setQuotationItems}
        handleAddQuotation={handleAddQuotation}
        isTaxInclusive={isTaxInclusive}
        setIsTaxInclusive={setIsTaxInclusive}
        quotationNotes={quotationNotes}
        setQuotationNotes={setQuotationNotes}
        showQuickProductModal={showQuickProductModal}
        setShowQuickProductModal={setShowQuickProductModal}
        quickProductForm={quickProductForm}
        setQuickProductForm={setQuickProductForm}
        handleQuickAddProduct={handleQuickAddProduct}
        showImportModal={showImportModal}
        setShowImportModal={setShowImportModal}
        isImporting={isImporting}
        importFile={importFile}
        importColumns={importColumns}
        mapping={mapping}
        setMapping={setMapping}
        convertCurrency={convertCurrency}
        setConvertCurrency={setConvertCurrency}
        handleFileSelect={handleFileSelect}
        handleImport={handleImport}
      />

      <StaffRoleTerminalModal
        lang={lang}
        branding={branding}
        publicUrl={publicUrl}
        showRoleModal={staffTerminal.showRoleModal}
        onClose={staffTerminal.closeRoleModal}
        activeStaffRole={staffTerminal.activeStaffRole}
        modalRole={staffTerminal.modalRole}
        setModalRole={staffTerminal.setModalRole}
        modalSelectedWaiterId={staffTerminal.modalSelectedWaiterId}
        setModalSelectedWaiterId={staffTerminal.setModalSelectedWaiterId}
        pinValue={staffTerminal.pinValue}
        setPinValue={staffTerminal.setPinValue}
        pinError={staffTerminal.pinError}
        setPinError={staffTerminal.setPinError}
        isEditingPins={staffTerminal.isEditingPins}
        setIsEditingPins={staffTerminal.setIsEditingPins}
        staffConfigTab={staffTerminal.staffConfigTab}
        setStaffConfigTab={staffTerminal.setStaffConfigTab}
        editableWaiters={staffTerminal.editableWaiters}
        setEditableWaiters={staffTerminal.setEditableWaiters}
        waiterList={staffTerminal.waiterList}
        managerPin={staffTerminal.managerPin}
        setManagerPin={staffTerminal.setManagerPin}
        cashierPin={staffTerminal.cashierPin}
        setCashierPin={staffTerminal.setCashierPin}
        onVerifyRolePin={staffTerminal.handleVerifyRolePin}
        onSaveStaffConfig={staffTerminal.handleSaveStaffConfig}
      />
    </DashboardLayout>
  );
}
