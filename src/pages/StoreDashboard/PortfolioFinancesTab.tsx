import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Building2,
  Plus,
  FileSpreadsheet,
  Printer,
  Coins,
  BarChart3,
  Landmark,
  FileCheck2,
  Layers,
  ArrowLeftRight
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext";
import { usePortfolioFinances, PortfolioTransaction } from "../../hooks/usePortfolioFinances";
import { useRealEstate } from "../../hooks/useRealEstate";
import { api } from "../../services/api";
import { toast } from "sonner";
import { DomainId, resolveDomainId } from "../../utils/sectorCapability";
import {
  PortfolioFinancesTabProps,
  FinancialAccount,
  DatePreset,
  ViewTabMode,
  SUPPORTED_CURRENCIES,
  LEGACY_CATEGORY_LABELS,
  ExpenseCenterItem,
  TransactionFormState,
  AccountFormState,
  CheckFormState,
  TransferFormState,
  formatMoney,
  normalizePaymentMethodHelper,
  isIyzicoVaultAccountHelper,
  isMarketplaceAccountHelper,
  buildPortfolioCategories,
  printTransactionReceipt,
  exportStatementToExcel,
  printStatementHtml,
  exportAccountStatementToExcel,
  printAccountStatementHtml,
  exportChecksToExcel,
  printChecksHtml
} from "./portfolioFinances/typesAndHelpers";
import { StatementTabView } from "./portfolioFinances/StatementTabView";
import { ChecksNotesTabView } from "./portfolioFinances/ChecksNotesTabView";
import { PortfolioProfitTabView } from "./portfolioFinances/PortfolioProfitTabView";
import { AccountsAndStatementModals } from "./portfolioFinances/AccountsAndStatementModals";
import { TransactionFormModal } from "./portfolioFinances/TransactionFormModal";
import { CheckAndTransferModals } from "./portfolioFinances/CheckAndTransferModals";

export type { FinancialAccount };

export default function PortfolioFinancesTab({
  storeId,
  isAutomotive = false,
  isRealEstate = false,
  domainId,
  branding,
  isViewer = false,
}: PortfolioFinancesTabProps) {
  const { lang } = useLanguage();
  const isTr = lang === "tr";

  const resolvedDomain: DomainId = domainId || resolveDomainId(branding);
  const activeAutomotive = Boolean(isAutomotive || resolvedDomain === "AUTOMOTIVE");
  const activeRealEstate = Boolean(isRealEstate || resolvedDomain === "REAL_ESTATE" || resolvedDomain === "DEVELOPER_PROJECT");
  const isPortfolioSector = activeAutomotive || activeRealEstate;
  const isHorecaSector = resolvedDomain === "HORECA" || resolvedDomain === "HOTEL";
  const isHotelSector = resolvedDomain === "HOTEL";
  const isCorporateSector = resolvedDomain === "CORPORATE";
  const isBookstoreSector = resolvedDomain === "BOOKSTORE";
  const isShopLPSector = resolvedDomain === "RETAIL";
  const defaultSectorCurrency = activeRealEstate ? "GBP" : "TRY";

  const { properties } = useRealEstate(activeRealEstate ? storeId : undefined);
  const { transactions, loading: loadingFinances, addTransaction, updateTransaction, deleteTransaction, fetchTransactions } = usePortfolioFinances(storeId);

  const [viewTab, setViewTab] = useState<ViewTabMode>("statement");

  useEffect(() => {
    if (!isPortfolioSector && viewTab === "portfolio_profit") {
      setViewTab("statement");
    }
  }, [isPortfolioSector, viewTab]);

  // Financial Accounts & HR employees
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [showAccountsModal, setShowAccountsModal] = useState(false);
  const [showAccountsSummary, setShowAccountsSummary] = useState(true);
  const [hrEmployees, setHrEmployees] = useState<Array<{ id: number; full_name: string; role_title?: string; salary_currency?: string }>>([]);

  useEffect(() => {
    if (!storeId) return;
    const token = localStorage.getItem("token");
    fetch(`/api/store/hr/employees?storeId=${storeId}&status=active`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setHrEmployees(Array.isArray(rows) ? rows : []))
      .catch(() => setHrEmployees([]));
  }, [storeId]);

  // Store default currency & exchange rates for cross-currency portfolio P&L
  const [storeDefaultCurrency, setStoreDefaultCurrency] = useState<string>(
    (branding?.default_currency || branding?.currency || defaultSectorCurrency).toUpperCase()
  );
  const [storeCurrencyRates, setStoreCurrencyRates] = useState<Record<string, number>>(() => {
    const base: Record<string, number> = { USD: 34.50, EUR: 37.80, GBP: 45.20, TRY: 1 };
    const raw = branding?.currency_rates || {};
    if (typeof raw === "object" && raw !== null) {
      Object.keys(raw).forEach(k => {
        const v = parseFloat(raw[k]);
        if (!isNaN(v) && v > 0 && Math.abs(v - 1) > 0.00001) base[k.toUpperCase()] = v;
      });
    }
    base.TRY = 1;
    return base;
  });

  useEffect(() => {
    if (branding?.default_currency || branding?.currency) {
      setStoreDefaultCurrency((branding.default_currency || branding.currency).toUpperCase());
    }
    if (branding?.currency_rates && typeof branding.currency_rates === "object") {
      setStoreCurrencyRates(prev => {
        const next = { ...prev };
        Object.keys(branding.currency_rates).forEach(k => {
          const v = parseFloat(branding.currency_rates[k]);
          if (!isNaN(v) && v > 0 && Math.abs(v - 1) > 0.00001) next[k.toUpperCase()] = v;
        });
        next.TRY = 1;
        return next;
      });
    }
  }, [branding?.default_currency, branding?.currency, branding?.currency_rates]);

  useEffect(() => {
    if (!storeId) return;
    const fetchStore = typeof (api as any).getStoreInfo === "function"
      ? (api as any).getStoreInfo
      : typeof (api as any).getStoreConfig === "function"
      ? (api as any).getStoreConfig
      : null;

    if (!fetchStore) return;

    fetchStore(storeId)
      .then((info: any) => {
        if (!info) return;
        const defCur = (info.default_currency || info.currency || defaultSectorCurrency).toUpperCase();
        setStoreDefaultCurrency(defCur);
        const rawRates = info.currency_rates || {};
        const parsedRates: Record<string, number> = { USD: 34.50, EUR: 37.80, GBP: 45.20, TRY: 1 };
        if (typeof rawRates === "object" && rawRates !== null) {
          Object.keys(rawRates).forEach(k => {
            const v = parseFloat(rawRates[k]);
            if (!isNaN(v) && v > 0 && Math.abs(v - 1) > 0.00001) parsedRates[k.toUpperCase()] = v;
          });
        }
        parsedRates["TRY"] = 1;
        setStoreCurrencyRates(parsedRates);
      })
      .catch((err: any) => console.error("Error fetching store currency info:", err));
  }, [storeId, defaultSectorCurrency]);

  const convertPortfolioCurrency = useCallback((amount: number, fromCurr: string, toCurr: string) => {
    const val = Number(amount) || 0;
    const f = (fromCurr || storeDefaultCurrency).toUpperCase();
    const t = (toCurr || storeDefaultCurrency).toUpperCase();
    if (f === t || val === 0) return val;
    const fromTry = f === "TRY" ? 1 : (storeCurrencyRates[f] || 35);
    const toTry = t === "TRY" ? 1 : (storeCurrencyRates[t] || 35);
    return Number(((val * fromTry) / toTry).toFixed(2));
  }, [storeDefaultCurrency, storeCurrencyRates]);

  // Vehicles for automotive finances
  const [vehicles, setVehicles] = useState<any[]>([]);
  useEffect(() => {
    if (activeAutomotive && storeId) {
      api.getVehicles(storeId)
        .then(res => setVehicles(Array.isArray(res) ? res : []))
        .catch(err => console.error("Error fetching vehicles for finances:", err));
    }
  }, [storeId, activeAutomotive]);

  const fetchAccounts = useCallback(async () => {
    if (!storeId) return;
    setLoadingAccounts(true);
    try {
      const res = await api.getFinancialAccounts(storeId);
      if (Array.isArray(res)) setAccounts(res);
    } catch (err) {
      console.error("Error fetching financial accounts:", err);
    } finally {
      setLoadingAccounts(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Shared Expense Centers
  const [expenseCenters, setExpenseCenters] = useState<ExpenseCenterItem[]>([]);
  const [expenseCenterFilter, setExpenseCenterFilter] = useState<string>("all");
  const [autoMatchingCenters, setAutoMatchingCenters] = useState(false);
  const [addingExpenseCenterInModal, setAddingExpenseCenterInModal] = useState(false);
  const [editingExpenseCenterInModal, setEditingExpenseCenterInModal] = useState(false);
  const [modalCenterName, setModalCenterName] = useState("");
  const [modalCenterKeywords, setModalCenterKeywords] = useState("");
  const [modalCenterLinkedCat, setModalCenterLinkedCat] = useState("");
  const [savingModalCenter, setSavingModalCenter] = useState(false);

  const fetchExpenseCenters = useCallback(async () => {
    if (!storeId) return;
    try {
      const res = await api.getExpenseCenters(storeId);
      if (Array.isArray(res)) setExpenseCenters(res);
    } catch {}
  }, [storeId]);

  useEffect(() => {
    fetchExpenseCenters();
    const onCentersUpdated = () => fetchExpenseCenters();
    window.addEventListener("lp_expense_centers_updated", onCentersUpdated);
    return () => window.removeEventListener("lp_expense_centers_updated", onCentersUpdated);
  }, [fetchExpenseCenters]);

  const getExpenseCenterLabel = useCallback((key?: string | null) => {
    if (!key) return "";
    const found = expenseCenters.find((c) => c.key === key);
    return found ? found.name : key;
  }, [expenseCenters]);

  // shopLP Marketplace Vaults Sync & Virman
  const [syncingMarketplaces, setSyncingMarketplaces] = useState(false);
  const marketplaceSyncedStoreRef = React.useRef<number | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferForm, setTransferForm] = useState<TransferFormState>({
    from_key: "",
    to_key: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    reference_no: "",
    title: "",
    description: ""
  });

  const isIyzicoEnabledInSettings = Boolean(
    (branding as any)?.payment_settings?.iyzico_enabled === true ||
    String((branding as any)?.payment_settings?.iyzico_enabled).toLowerCase() === "true"
  );

  const handleSyncMarketplaces = useCallback(async (silent = false) => {
    if (!storeId || (!isShopLPSector && !isIyzicoEnabledInSettings)) return;
    setSyncingMarketplaces(true);
    try {
      const res = await api.syncMarketplaceVaults(storeId);
      await Promise.all([fetchAccounts(), fetchTransactions()]);
      if (!silent) {
        const orderSynced = Number(res?.syncedOrders ?? res?.ordersSynced ?? 0);
        const expSynced = Number(res?.syncedExpenseInvoices ?? res?.expensesSynced ?? 0);
        const vaultsCount = Array.isArray(res?.ensuredVaults) ? res.ensuredVaults.length : Number(res?.vaultsCreated ?? 0);
        toast.success(
          isTr
            ? `Pazaryeri ve İyzico kasaları güncellendi (${vaultsCount} kasa, ${orderSynced} sipariş, ${expSynced} gider faturası).`
            : `Marketplace & Iyzico vaults synced (${vaultsCount} vaults, ${orderSynced} orders, ${expSynced} expenses).`
        );
      }
    } catch (err: any) {
      if (!silent) {
        toast.error(err?.message || (isTr ? "Kasalar senkronize edilemedi." : "Failed to sync vaults."));
      }
    } finally {
      setSyncingMarketplaces(false);
    }
  }, [storeId, isShopLPSector, isIyzicoEnabledInSettings, fetchAccounts, fetchTransactions, isTr]);

  useEffect(() => {
    if (!storeId || (!isShopLPSector && !isIyzicoEnabledInSettings)) return;
    if (marketplaceSyncedStoreRef.current === storeId) return;
    marketplaceSyncedStoreRef.current = storeId;
    handleSyncMarketplaces(true);
  }, [storeId, isShopLPSector, isIyzicoEnabledInSettings, handleSyncMarketplaces]);

  // Modal & Edit States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTx, setEditingTx] = useState<PortfolioTransaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [showCharts, setShowCharts] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    if (!openDropdown) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest("[data-dropdown-root]")) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [openDropdown]);

  // Account modal states
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null);
  const [accountFormData, setAccountFormData] = useState<AccountFormState>({
    account_type: "bank",
    account_name: "",
    bank_name: "",
    account_number: "",
    currency: "TRY",
    initial_balance: "0",
    show_on_website: false
  });

  // Statement modal states
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [statementTarget, setStatementTarget] = useState<{ accountId?: number; cashCurrency?: string; label: string } | null>(null);
  const [statementStartDate, setStatementStartDate] = useState<string>("");
  const [statementEndDate, setStatementEndDate] = useState<string>("");
  const [statementLoading, setStatementLoading] = useState(false);
  const [statementData, setStatementData] = useState<any | null>(null);

  // Checks & Promissory Notes states
  const [checksNotes, setChecksNotes] = useState<any[]>([]);
  const [loadingChecks, setLoadingChecks] = useState(false);
  const [companiesList, setCompaniesList] = useState<any[]>([]);
  const [checkDirectionFilter, setCheckDirectionFilter] = useState<"all" | "received" | "issued">("all");
  const [checkStatusFilter, setCheckStatusFilter] = useState<string>("all");
  const [checkInstrumentFilter, setCheckInstrumentFilter] = useState<"all" | "check" | "promissory_note">("all");
  const [checkStartDate, setCheckStartDate] = useState<string>("");
  const [checkEndDate, setCheckEndDate] = useState<string>("");
  const [checkSearchQuery, setCheckSearchQuery] = useState<string>("");
  const [showCheckModal, setShowCheckModal] = useState(false);
  const [editingCheck, setEditingCheck] = useState<any | null>(null);
  const [confirmDeleteCheckId, setConfirmDeleteCheckId] = useState<number | null>(null);
  const [checkFormData, setCheckFormData] = useState<CheckFormState>({
    direction: "received",
    instrument_type: "check",
    document_no: "",
    company_id: "",
    contact_name: "",
    bank_name: "",
    branch_name: "",
    drawer_name: "",
    issue_date: new Date().toISOString().split("T")[0],
    due_date: new Date().toISOString().split("T")[0],
    amount: "",
    currency: defaultSectorCurrency,
    exchange_rate: "1",
    status: "portfolio",
    collection_account_id: "",
    collection_account_name: "",
    notes: ""
  });
  const [settlingCheck, setSettlingCheck] = useState<any | null>(null);
  const [settleAccountId, setSettleAccountId] = useState<string>("");
  const [settleAccountName, setSettleAccountName] = useState<string>("");
  const [settleDate, setSettleDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [settleNotes, setSettleNotes] = useState<string>("");
  const [settlingSubmitting, setSettlingSubmitting] = useState(false);

  const fetchChecksNotes = useCallback(async () => {
    if (!storeId) return;
    setLoadingChecks(true);
    try {
      const res = await api.getChecksNotes({}, storeId);
      setChecksNotes(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Error fetching checks/notes:", err);
    } finally {
      setLoadingChecks(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchChecksNotes();
    if (storeId) {
      api.getCompanies(true, storeId)
        .then(res => setCompaniesList(Array.isArray(res) ? res : []))
        .catch(() => {});
    }
  }, [fetchChecksNotes, storeId]);

  // Filter States
  const normalizedDefaultCurrency = useMemo(
    () => (storeDefaultCurrency || defaultSectorCurrency || "TRY").toUpperCase(),
    [storeDefaultCurrency, defaultSectorCurrency]
  );
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currencyFilter, setCurrencyFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [selectedCashCurrencies, setSelectedCashCurrencies] = useState<string[]>(() => [
    (branding?.default_currency || branding?.currency || defaultSectorCurrency || "TRY").toUpperCase()
  ]);
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const userTouchedVaultSelectionRef = React.useRef<boolean>(false);
  const [bankSearchQuery, setBankSearchQuery] = useState<string>("");
  const [showPassiveCashCurrencies, setShowPassiveCashCurrencies] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const LEDGER_PAGE_SIZE = 25;
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState<string>("all");
  const [portfolioProfitFilter, setPortfolioProfitFilter] = useState<"all" | "profit" | "loss" | "no_activity">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [portfolioSearch, setPortfolioSearch] = useState("");
  const [profitTabSearch, setProfitTabSearch] = useState("");

  useEffect(() => {
    userTouchedVaultSelectionRef.current = false;
    setSelectedAccountIds([]);
    setSelectedCashCurrencies([normalizedDefaultCurrency]);
    setCurrentPage(1);
  }, [storeId]);

  useEffect(() => {
    if (!userTouchedVaultSelectionRef.current) {
      setSelectedCashCurrencies([normalizedDefaultCurrency]);
      setSelectedAccountIds([]);
    }
  }, [normalizedDefaultCurrency]);

  const selectSingleCashVault = useCallback((cur: string) => {
    userTouchedVaultSelectionRef.current = true;
    setSelectedCashCurrencies([cur]);
    setSelectedAccountIds([]);
    setCurrencyFilter("all");
    setMethodFilter("all");
    setOpenDropdown(null);
  }, []);

  const toggleMultiCashVault = useCallback((cur: string) => {
    userTouchedVaultSelectionRef.current = true;
    setSelectedCashCurrencies(prev =>
      prev.includes(cur) ? prev.filter(c => c !== cur) : [...prev, cur]
    );
    setCurrencyFilter("all");
    setMethodFilter("all");
  }, []);

  const selectSingleAccountVault = useCallback((accId: string) => {
    userTouchedVaultSelectionRef.current = true;
    setSelectedAccountIds([accId]);
    setSelectedCashCurrencies([]);
    setCurrencyFilter("all");
    setMethodFilter("all");
    setOpenDropdown(null);
  }, []);

  const toggleMultiAccountVault = useCallback((accId: string) => {
    userTouchedVaultSelectionRef.current = true;
    setSelectedAccountIds(prev =>
      prev.includes(accId) ? prev.filter(id => id !== accId) : [...prev, accId]
    );
    setCurrencyFilter("all");
    setMethodFilter("all");
  }, []);

  const clearAllVaultSelections = useCallback(() => {
    userTouchedVaultSelectionRef.current = true;
    setSelectedCashCurrencies([]);
    setSelectedAccountIds([]);
    setCurrencyFilter("all");
    setMethodFilter("all");
    setOpenDropdown(null);
  }, []);

  const categories = useMemo(
    () =>
      buildPortfolioCategories({
        activeAutomotive,
        activeRealEstate,
        isHorecaSector,
        isHotelSector,
        isCorporateSector,
        isBookstoreSector,
        isShopLPSector,
        isTr
      }),
    [activeAutomotive, activeRealEstate, isHorecaSector, isHotelSector, isCorporateSector, isBookstoreSector, isShopLPSector, isTr]
  );

  const [formData, setFormData] = useState<TransactionFormState>({
    type: "income",
    category: categories.income[0]?.id || "other",
    title: "",
    amount: "",
    currency: defaultSectorCurrency,
    date: new Date().toISOString().split("T")[0],
    property_id: "",
    payment_method: "cash",
    account_id: "",
    account_name: "",
    reference_no: "",
    contact_name: "",
    description: "",
    employee_id: "",
    payroll_item_type: "salary",
    expense_center: ""
  });

  const paymentMethods = useMemo(() => [
    { id: "cash", label: isTr ? "Nakit Kasa" : "Cash" },
    { id: "bank_transfer", label: isTr ? "Banka Havale / EFT" : "Bank Transfer" },
    { id: "credit_card", label: isTr ? "Kredi Kartı" : "Credit Card" },
    { id: "check_promissory", label: isTr ? "Çek / Senet" : "Check / Note" },
    ...(isShopLPSector ? [{ id: "marketplace_vault", label: isTr ? "Pazaryeri Kasası" : "Marketplace Vault" }] : [])
  ], [isTr, isShopLPSector]);

  const handleSelectDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    const toIsoDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      const today = toIsoDate(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === "this_week") {
      const dayOfWeek = now.getDay() || 7;
      const monday = new Date(now);
      monday.setDate(now.getDate() - dayOfWeek + 1);
      setStartDate(toIsoDate(monday));
      setEndDate(toIsoDate(now));
    } else if (preset === "this_month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toIsoDate(firstDay));
      setEndDate(toIsoDate(now));
    } else if (preset === "last_month") {
      const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(toIsoDate(firstDayLastMonth));
      setEndDate(toIsoDate(lastDayLastMonth));
    } else if (preset === "this_year") {
      const firstDayYear = new Date(now.getFullYear(), 0, 1);
      setStartDate(toIsoDate(firstDayYear));
      setEndDate(toIsoDate(now));
    }
  };

  const normalizePaymentMethod = useCallback(normalizePaymentMethodHelper, []);
  const isIyzicoVaultAccount = useCallback(isIyzicoVaultAccountHelper, []);
  const isMarketplaceAccount = useCallback(isMarketplaceAccountHelper, []);

  const handleOpenCreateModal = (preselectedPropertyId?: string | number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingTx(null);
    setPortfolioSearch("");
    const defaultCur = currencyFilter !== "all"
      ? currencyFilter
      : (selectedCashCurrencies.length === 1 ? selectedCashCurrencies[0] : (storeDefaultCurrency || defaultSectorCurrency));
    setAddingExpenseCenterInModal(false);
    setEditingExpenseCenterInModal(false);
    setFormData({
      type: "income",
      category: categories.income[0]?.id || "other",
      title: "",
      amount: "",
      currency: defaultCur,
      date: new Date().toISOString().split("T")[0],
      property_id: isPortfolioSector ? (preselectedPropertyId ? String(preselectedPropertyId) : (selectedPropertyFilter !== "all" ? selectedPropertyFilter : "")) : "",
      payment_method: "cash",
      account_id: "",
      account_name: `${defaultCur} Nakit Kasa`,
      reference_no: "",
      contact_name: "",
      description: "",
      employee_id: "",
      payroll_item_type: "salary",
      expense_center: ""
    });
    setShowAddModal(true);
  };

  const handleOpenEditModal = (tx: PortfolioTransaction) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingTx(tx);
    setPortfolioSearch("");
    setAddingExpenseCenterInModal(false);
    setEditingExpenseCenterInModal(false);
    const txDateStr = tx.date ? new Date(tx.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0];
    const txCurr = tx.currency || storeDefaultCurrency || defaultSectorCurrency;
    const txMethod = normalizePaymentMethod(tx.payment_method);
    const resolvedAccName = (txMethod === "cash" && !tx.account_id)
      ? `${txCurr} Nakit Kasa`
      : (tx.account_name || "");
    setFormData({
      type: tx.type,
      category: tx.category,
      title: tx.title || "",
      amount: String(tx.amount || ""),
      currency: txCurr,
      date: txDateStr,
      property_id: isPortfolioSector && tx.property_id ? String(tx.property_id) : "",
      payment_method: txMethod,
      account_id: tx.account_id ? String(tx.account_id) : "",
      account_name: resolvedAccName,
      reference_no: tx.reference_no || "",
      contact_name: tx.contact_name || "",
      description: tx.description || "",
      employee_id: tx.employee_id ? String(tx.employee_id) : "",
      payroll_item_type: tx.payroll_item_type || "salary",
      expense_center: tx.expense_center || ""
    });
    setShowAddModal(true);
  };

  const filteredPortfolioItems = useMemo(() => {
    const searchLower = portfolioSearch.toLowerCase().trim();
    if (activeAutomotive) {
      if (!searchLower) return vehicles;
      return vehicles.filter(v =>
        (v.plate && v.plate.toLowerCase().includes(searchLower)) ||
        (v.brand && v.brand.toLowerCase().includes(searchLower)) ||
        (v.model && v.model.toLowerCase().includes(searchLower)) ||
        (v.year && String(v.year).includes(searchLower))
      );
    } else {
      if (!searchLower) return properties;
      return properties.filter(p =>
        (p.title && p.title.toLowerCase().includes(searchLower)) ||
        (p.location && p.location.toLowerCase().includes(searchLower)) ||
        (p.reference_no && p.reference_no.toLowerCase().includes(searchLower)) ||
        (p.id && String(p.id).includes(searchLower))
      );
    }
  }, [portfolioSearch, activeAutomotive, vehicles, properties]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const numericAmount = Number(String(formData.amount).replace(/,/g, "."));
    if (!formData.title.trim() || !numericAmount || numericAmount <= 0) {
      toast.error(isTr ? "Lütfen geçerli bir işlem başlığı ve tutar girin." : "Please enter a valid title and positive amount.");
      return;
    }

    const normMethod = normalizePaymentMethod(formData.payment_method);
    let resolvedAccountId: number | null = formData.account_id ? (Number(formData.account_id) || null) : null;
    let resolvedAccountName = (formData.account_name || "").trim();

    if (normMethod === "cash") {
      const matchedCashAcc = resolvedAccountId
        ? accounts.find(a => Number(a.id) === resolvedAccountId && a.account_type === "cash")
        : null;
      if (matchedCashAcc) {
        resolvedAccountId = matchedCashAcc.id;
        resolvedAccountName = matchedCashAcc.account_name;
      } else {
        resolvedAccountId = null;
        resolvedAccountName = `${formData.currency} Nakit Kasa`;
      }
    } else if (normMethod === "bank_transfer") {
      const foundAcc = resolvedAccountId
        ? accounts.find(a => Number(a.id) === resolvedAccountId && a.account_type === "bank")
        : null;
      if (foundAcc) {
        resolvedAccountId = foundAcc.id;
        resolvedAccountName = foundAcc.account_name;
      } else {
        resolvedAccountId = null;
        if (!resolvedAccountName || /^(GBP|EUR|USD|TRY)?\s*(Nakit\s+Kasa|Cash\s*Vault|Cash)$/i.test(resolvedAccountName)) {
          resolvedAccountName = isTr ? "Banka Hesabı" : "Bank Account";
        }
      }
    } else if (normMethod === "credit_card") {
      const foundCard = resolvedAccountId
        ? accounts.find(a => Number(a.id) === resolvedAccountId && a.account_type === "credit_card")
        : null;
      if (foundCard) {
        resolvedAccountId = foundCard.id;
        resolvedAccountName = foundCard.account_name;
      } else {
        resolvedAccountId = null;
        if (!resolvedAccountName || /^(GBP|EUR|USD|TRY)?\s*(Nakit\s+Kasa|Cash\s*Vault|Cash)$/i.test(resolvedAccountName)) {
          resolvedAccountName = isTr ? "Kredi Kartı" : "Credit Card";
        }
      }
    } else if (normMethod === "check_promissory") {
      resolvedAccountId = null;
      resolvedAccountName = isTr ? "Çek / Senet Portföyü" : "Check / Note Portfolio";
    } else if (normMethod === "marketplace_vault") {
      const foundMp = resolvedAccountId
        ? accounts.find(a => Number(a.id) === resolvedAccountId && a.account_type === "marketplace")
        : null;
      if (foundMp) {
        resolvedAccountId = foundMp.id;
        resolvedAccountName = foundMp.account_name;
      } else {
        resolvedAccountId = null;
        if (!resolvedAccountName || /^(GBP|EUR|USD|TRY)?\s*(Nakit\s+Kasa|Cash\s*Vault|Cash)$/i.test(resolvedAccountName)) {
          resolvedAccountName = isTr ? "Pazaryeri Kasası" : "Marketplace Vault";
        }
      }
    }

    const payload = {
      type: formData.type,
      category: formData.category,
      title: formData.title.trim(),
      amount: numericAmount,
      currency: formData.currency,
      date: new Date(formData.date).toISOString(),
      property_id: formData.property_id ? Number(formData.property_id) : null,
      payment_method: normMethod,
      account_id: resolvedAccountId,
      account_name: resolvedAccountName,
      reference_no: formData.reference_no.trim(),
      contact_name: formData.contact_name.trim(),
      description: formData.description.trim(),
      employee_id: formData.type === "expense" && formData.category === "staff_payroll" && formData.employee_id ? Number(formData.employee_id) : null,
      payroll_item_type: formData.type === "expense" && formData.category === "staff_payroll" && formData.employee_id ? formData.payroll_item_type : null,
      expense_center: formData.type === "expense" ? (formData.expense_center || null) : null
    };

    try {
      if (editingTx) {
        await updateTransaction(editingTx.id, payload);
        toast.success(isTr ? "Finansal işlem güncellendi." : "Financial record updated.");
      } else {
        await addTransaction(payload);
        toast.success(isTr ? "Finansal işlem kaydedildi." : "Financial record saved.");
      }
      setShowAddModal(false);
      setEditingTx(null);
    } catch {
      toast.error(isTr ? "İşlem kaydedilirken hata oluştu." : "Error saving financial record.");
    }
  };

  const handleSaveModalExpenseCenter = async () => {
    const trimmed = modalCenterName.trim();
    if (!trimmed) return;
    setSavingModalCenter(true);
    try {
      let saved: any = null;
      if (editingExpenseCenterInModal && formData.expense_center) {
        saved = await api.updateExpenseCenter(
          formData.expense_center,
          { name: trimmed, keywords: modalCenterKeywords.trim(), linked_category: modalCenterLinkedCat.trim() },
          storeId
        );
      } else {
        saved = await api.addExpenseCenter(
          { name: trimmed, keywords: modalCenterKeywords.trim(), linked_category: modalCenterLinkedCat.trim() },
          storeId
        );
      }
      const center = saved?.center || saved;
      if (center?.key) {
        await fetchExpenseCenters();
        window.dispatchEvent(new CustomEvent("lp_expense_centers_updated"));
        setFormData((p) => {
          const linkedExists = center.linked_category && categories.expense.some((c) => c.id === center.linked_category);
          return {
            ...p,
            expense_center: center.key,
            category: linkedExists ? center.linked_category : p.category
          };
        });
        setAddingExpenseCenterInModal(false);
        setEditingExpenseCenterInModal(false);
        setModalCenterName("");
        setModalCenterKeywords("");
        setModalCenterLinkedCat("");
        toast.success(isTr ? `"${center.name}" gider yeri kaydedildi.` : `Saved expense center "${center.name}".`);
      }
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Gider yeri kaydedilemedi." : "Could not save expense center."));
    } finally {
      setSavingModalCenter(false);
    }
  };

  const handleAutoMatchCenters = async () => {
    setAutoMatchingCenters(true);
    try {
      const res = await api.autoMatchExpenseCenters(storeId, false);
      if (res?.error) throw new Error(res.error);
      window.dispatchEvent(new CustomEvent("lp_expense_centers_updated"));
      await Promise.all([fetchExpenseCenters(), fetchTransactions()]);
      toast.success(res?.message || (isTr ? "Gider yerleri otomatik eşleştirildi." : "Expense centers auto-matched."));
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Otomatik eşleştirme başarısız." : "Auto-match failed."));
    } finally {
      setAutoMatchingCenters(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      await deleteTransaction(id);
      setConfirmDeleteId(null);
      toast.success(isTr ? "Kayıt başarıyla silindi." : "Record deleted successfully.");
    } catch {
      toast.error(isTr ? "Kayıt silinirken hata oluştu." : "Error deleting record.");
    }
  };

  const getCategoryLabel = useCallback((type: "income" | "expense", id: string) => {
    const list = type === "income" ? categories.income : categories.expense;
    const found = list.find(c => c.id === id)?.label;
    if (found) return found;
    const fallback = LEGACY_CATEGORY_LABELS[id];
    return fallback ? (isTr ? fallback.tr : fallback.en) : id;
  }, [categories, isTr]);

  const getPaymentMethodLabel = useCallback((method?: string) => {
    const norm = normalizePaymentMethod(method);
    const found = paymentMethods.find(m => m.id === norm);
    return found ? found.label : (isTr ? "Nakit Kasa" : "Cash");
  }, [normalizePaymentMethod, paymentMethods, isTr]);

  const accountTypeMap = useMemo(() => {
    const m = new Map<string, FinancialAccount["account_type"]>();
    accounts.forEach(a => m.set(String(a.id), isMarketplaceAccount(a) ? "marketplace" : a.account_type));
    return m;
  }, [accounts, isMarketplaceAccount]);

  const isCashVaultTx = useCallback((t: PortfolioTransaction) => {
    const normMethod = normalizePaymentMethod(t.payment_method);
    if (normMethod !== "cash") return false;
    const accKey = t.account_id ? String(t.account_id) : "";
    if (accKey) {
      const accType = accountTypeMap.get(accKey);
      if (accType !== "cash") return false;
    }
    const rawAccName = String(t.account_name || "").toLowerCase();
    if (/(hepsiburada|trendyol|n11|amazon|pazarama|iyzico|İyzico)\s*kasas/i.test(rawAccName)) return false;
    return true;
  }, [accountTypeMap, normalizePaymentMethod]);

  const getResolvedAccountName = useCallback((t: PortfolioTransaction) => {
    const method = normalizePaymentMethod(t.payment_method);
    const cur = (t.currency || storeDefaultCurrency || "GBP").toUpperCase();
    const rawName = (t.account_name || "").trim();
    const matchedAcc = t.account_id ? accounts.find(a => String(a.id) === String(t.account_id)) : undefined;
    if (matchedAcc) return matchedAcc.account_name;
    if (method === "cash") {
      if (!rawName || /^(GBP|EUR|USD|TRY)\s+(Nakit\s+Kasa|Cash)$/i.test(rawName) || rawName === "Nakit Kasa" || rawName === "Cash") {
        return `${cur} ${isTr ? "Nakit Kasa" : "Cash"}`;
      }
      return rawName;
    }
    if (rawName && !/^(GBP|EUR|USD|TRY)?\s*(Nakit\s+Kasa|Cash\s*Vault|Cash)$/i.test(rawName)) {
      return rawName;
    }
    return getPaymentMethodLabel(method);
  }, [accounts, storeDefaultCurrency, isTr, normalizePaymentMethod, getPaymentMethodLabel]);

  const handlePrintReceipt = (t: PortfolioTransaction) => {
    printTransactionReceipt({
      tx: t,
      activeRealEstate,
      activeAutomotive,
      properties,
      branding,
      isTr,
      getCategoryLabel,
      getPaymentMethodLabel,
      getResolvedAccountName
    });
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountFormData.account_name.trim()) {
      toast.error(isTr ? "Lütfen hesap adı belirtin." : "Please specify an account name.");
      return;
    }
    try {
      if (editingAccount) {
        await api.updateFinancialAccount(editingAccount.id, accountFormData, storeId);
        toast.success(isTr ? "Hesap bilgileri güncellendi." : "Account updated.");
      } else {
        await api.addFinancialAccount(accountFormData, storeId);
        toast.success(isTr ? "Yeni hesap başarıyla tanımlandı." : "New account added.");
      }
      await fetchAccounts();
      setEditingAccount(null);
      setAccountFormData({
        account_type: "bank",
        account_name: "",
        bank_name: "",
        account_number: "",
        currency: "TRY",
        initial_balance: "0",
        show_on_website: false
      });
    } catch {
      toast.error(isTr ? "Hesap kaydedilirken hata oluştu." : "Error saving account.");
    }
  };

  const handleToggleAccountWebsite = async (acc: FinancialAccount) => {
    if (acc.account_type !== "bank") return;
    const nextVal = !acc.show_on_website;
    try {
      await api.updateFinancialAccount(
        acc.id,
        {
          account_type: acc.account_type,
          account_name: acc.account_name,
          bank_name: acc.bank_name || "",
          account_number: acc.account_number || "",
          currency: acc.currency,
          initial_balance: acc.initial_balance || 0,
          show_on_website: nextVal
        },
        storeId
      );
      toast.success(
        nextVal
          ? (isTr ? "Banka hesabı web sitesi sepetinde gösterilecek." : "Bank account enabled on website checkout.")
          : (isTr ? "Banka hesabı web sitesi sepetinden gizlendi." : "Bank account hidden from website checkout.")
      );
      await fetchAccounts();
    } catch {
      toast.error(isTr ? "Web görünürlüğü güncellenemedi." : "Failed to update website visibility.");
    }
  };

  const handleDeleteAccount = async (id: number) => {
    if (!confirm(isTr ? "Bu hesabı silmek istediğinize emin misiniz?" : "Delete this account?")) return;
    try {
      await api.deleteFinancialAccount(id, storeId);
      toast.success(isTr ? "Hesap silindi." : "Account deleted.");
      await fetchAccounts();
    } catch {
      toast.error(isTr ? "Hesap silinirken hata oluştu." : "Error deleting account.");
    }
  };

  // Portfolio Profit & Loss Analysis Engine
  const portfolioAnalysis = useMemo(() => {
    const propertyMap: Record<string, {
      property: any;
      income: number;
      expense: number;
      net: number;
      txCount: number;
      transactions: any[];
      currency: string;
    }> = {};

    properties.forEach(p => {
      propertyMap[String(p.id)] = {
        property: p,
        income: 0,
        expense: 0,
        net: 0,
        txCount: 0,
        transactions: [],
        currency: (p.currency || storeDefaultCurrency || "GBP").toUpperCase()
      };
    });

    if (activeAutomotive) {
      vehicles.forEach(v => {
        propertyMap[String(v.id)] = {
          property: v,
          income: 0,
          expense: 0,
          net: 0,
          txCount: 0,
          transactions: [],
          currency: (v.currency || storeDefaultCurrency || "TRY").toUpperCase()
        };
      });
    }

    transactions.forEach(t => {
      if (t.property_id) {
        const key = String(t.property_id);
        if (!propertyMap[key]) {
          propertyMap[key] = {
            property: {
              id: t.property_id,
              title: t.property_title || (isTr ? `İlan #${t.property_id}` : `Property #${t.property_id}`),
              reference_no: "",
              currency: (storeDefaultCurrency || t.currency || "GBP").toUpperCase()
            },
            income: 0,
            expense: 0,
            net: 0,
            txCount: 0,
            transactions: [],
            currency: (storeDefaultCurrency || t.currency || "GBP").toUpperCase()
          };
        }
        const propCurr = (propertyMap[key].currency || storeDefaultCurrency || "GBP").toUpperCase();
        const txCurr = (t.currency || propCurr).toUpperCase();
        const rawAmt = Number(t.amount) || 0;
        const convertedAmt = txCurr === propCurr ? rawAmt : convertPortfolioCurrency(rawAmt, txCurr, propCurr);

        if (t.type === "income") propertyMap[key].income = Number((propertyMap[key].income + convertedAmt).toFixed(2));
        else propertyMap[key].expense = Number((propertyMap[key].expense + convertedAmt).toFixed(2));

        propertyMap[key].net = Number((propertyMap[key].income - propertyMap[key].expense).toFixed(2));
        propertyMap[key].txCount += 1;
        propertyMap[key].transactions.push({ ...t, convertedAmount: convertedAmt, portfolioCurrency: propCurr });
      }
    });

    const propertyList = Object.values(propertyMap);
    const activeWithTxs = propertyList.filter(p => p.txCount > 0);

    const totalIncome = Number(activeWithTxs.reduce((sum, p) => sum + convertPortfolioCurrency(p.income, p.currency, storeDefaultCurrency), 0).toFixed(2));
    const totalExpense = Number(activeWithTxs.reduce((sum, p) => sum + convertPortfolioCurrency(p.expense, p.currency, storeDefaultCurrency), 0).toFixed(2));
    const totalNet = Number((totalIncome - totalExpense).toFixed(2));
    const profitableCount = activeWithTxs.filter(p => p.net > 0).length;
    const lossCount = activeWithTxs.filter(p => p.net < 0).length;

    return { propertyMap, propertyList, activeWithTxs, totalIncome, totalExpense, totalNet, profitableCount, lossCount };
  }, [properties, vehicles, transactions, activeAutomotive, isTr, storeDefaultCurrency, convertPortfolioCurrency]);

  // Chronological Running Balances & Date-Range Statement Data
  const statementAnalysis = useMemo(() => {
    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endTs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

    const chronological = [...transactions].sort((a, b) => {
      const da = a.date ? new Date(a.date).getTime() : 0;
      const db = b.date ? new Date(b.date).getTime() : 0;
      if (da !== db) return da - db;
      return (a.id || 0) - (b.id || 0);
    });

    const summaryByCurrency: Record<string, any> = {};
    SUPPORTED_CURRENCIES.forEach(cur => {
      const cashInit = accounts
        .filter(a => a.account_type === "cash" && (a.currency || "TRY").toUpperCase() === cur)
        .reduce((s, a) => s + Number(a.initial_balance || 0), 0);
      summaryByCurrency[cur] = {
        openingBalance: cashInit,
        periodIncome: 0,
        periodExpense: 0,
        periodNet: 0,
        closingBalance: cashInit,
        allTimeIncome: 0,
        allTimeExpense: 0,
        allTimeNet: 0,
        txCount: 0
      };
    });

    const summaryByAccount: Record<string, any> = {};
    accounts.forEach(acc => {
      const accKey = String(acc.id);
      const initBal = Number(acc.initial_balance || 0);
      summaryByAccount[accKey] = {
        account_id: acc.id,
        account_name: acc.account_name,
        account_type: acc.account_type,
        currency: acc.currency,
        openingBalance: initBal,
        periodIncome: 0,
        periodExpense: 0,
        closingBalance: initBal,
        txCount: 0
      };
    });

    const cashRunningTracker: Record<string, number> = {};
    SUPPORTED_CURRENCIES.forEach(cur => {
      cashRunningTracker[cur] = summaryByCurrency[cur]?.openingBalance || 0;
    });
    const accountRunningTracker: Record<string, number> = {};
    accounts.forEach(acc => {
      accountRunningTracker[String(acc.id)] = Number(acc.initial_balance || 0);
    });
    const unlinkedMethodTracker: Record<string, number> = {};
    const enrichedWithRunning: Array<PortfolioTransaction & { runningBalance: number }> = [];

    for (const tx of chronological) {
      const cur = (tx.currency || "GBP").toUpperCase();
      if (!summaryByCurrency[cur]) {
        summaryByCurrency[cur] = {
          openingBalance: 0,
          periodIncome: 0,
          periodExpense: 0,
          periodNet: 0,
          closingBalance: 0,
          allTimeIncome: 0,
          allTimeExpense: 0,
          allTimeNet: 0,
          txCount: 0
        };
      }
      if (cashRunningTracker[cur] === undefined) cashRunningTracker[cur] = 0;

      const amt = Number(tx.amount) || 0;
      const delta = tx.type === "income" ? amt : -amt;
      const txTime = tx.date ? new Date(tx.date).getTime() : 0;
      const isBeforeStart = startTs !== null && txTime < startTs;
      const isAfterEnd = endTs !== null && txTime > endTs;

      const accKey = tx.account_id ? String(tx.account_id) : "";
      const normMethod = normalizePaymentMethod(tx.payment_method);
      const isCashTx = isCashVaultTx(tx);

      if (isCashTx) {
        if (tx.type === "income") summaryByCurrency[cur].allTimeIncome += amt;
        else summaryByCurrency[cur].allTimeExpense += amt;
        summaryByCurrency[cur].allTimeNet = summaryByCurrency[cur].allTimeIncome - summaryByCurrency[cur].allTimeExpense;

        if (isBeforeStart) summaryByCurrency[cur].openingBalance += delta;
        else if (!isAfterEnd) {
          if (tx.type === "income") summaryByCurrency[cur].periodIncome += amt;
          else summaryByCurrency[cur].periodExpense += amt;
          summaryByCurrency[cur].txCount += 1;
        }
      }

      if (accKey && summaryByAccount[accKey]) {
        const accType = String(summaryByAccount[accKey].account_type || "").toLowerCase();
        const isCompatibleWithAccount = accType === "cash" ? isCashTx : !isCashTx;
        if (isCompatibleWithAccount) {
          if (isBeforeStart) summaryByAccount[accKey].openingBalance += delta;
          else if (!isAfterEnd) {
            if (tx.type === "income") summaryByAccount[accKey].periodIncome += amt;
            else summaryByAccount[accKey].periodExpense += amt;
            summaryByAccount[accKey].txCount += 1;
          }
        }
      }

      let instrumentRunning = 0;
      if (isCashTx) {
        if (!isAfterEnd) {
          cashRunningTracker[cur] += delta;
          instrumentRunning = cashRunningTracker[cur];
        }
      } else if (accKey) {
        if (accountRunningTracker[accKey] === undefined) accountRunningTracker[accKey] = 0;
        if (!isAfterEnd) {
          accountRunningTracker[accKey] += delta;
          instrumentRunning = accountRunningTracker[accKey];
        }
      } else {
        const methodKey = `${normMethod}:${cur}`;
        if (unlinkedMethodTracker[methodKey] === undefined) unlinkedMethodTracker[methodKey] = 0;
        if (!isAfterEnd) {
          unlinkedMethodTracker[methodKey] += delta;
          instrumentRunning = unlinkedMethodTracker[methodKey];
        }
      }

      if (!isBeforeStart && !isAfterEnd) {
        enrichedWithRunning.push({ ...tx, runningBalance: instrumentRunning });
      }
    }

    Object.keys(summaryByCurrency).forEach(cur => {
      const s = summaryByCurrency[cur];
      s.periodNet = s.periodIncome - s.periodExpense;
      s.closingBalance = s.openingBalance + s.periodNet;
    });

    Object.keys(summaryByAccount).forEach(accKey => {
      const s = summaryByAccount[accKey];
      s.closingBalance = s.openingBalance + (s.periodIncome - s.periodExpense);
    });

    return {
      summaryByCurrency,
      summaryByAccount,
      periodTransactionsDesc: [...enrichedWithRunning].reverse(),
      periodTransactionsAsc: enrichedWithRunning
    };
  }, [transactions, startDate, endDate, accounts, isCashVaultTx, normalizePaymentMethod]);

  const { activeCashCurrencies, passiveCashCurrencies } = useMemo(() => {
    const allCurs = new Set<string>([...SUPPORTED_CURRENCIES, normalizedDefaultCurrency]);
    Object.keys(statementAnalysis.summaryByCurrency).forEach(c => allCurs.add(c.toUpperCase()));
    const cashAccCurrencies = new Set(
      accounts.filter(a => a.account_type === "cash").map(a => (a.currency || "TRY").toUpperCase())
    );
    const active: string[] = [];
    const passive: string[] = [];
    Array.from(allCurs).forEach(cur => {
      const s = statementAnalysis.summaryByCurrency[cur];
      const hasActivity = Boolean(
        cur === normalizedDefaultCurrency ||
        selectedCashCurrencies.includes(cur) ||
        cashAccCurrencies.has(cur) ||
        (s && (
          s.txCount > 0 ||
          s.allTimeIncome > 0 ||
          s.allTimeExpense > 0 ||
          Math.abs(s.openingBalance) > 0.001 ||
          Math.abs(s.closingBalance) > 0.001
        ))
      );
      if (hasActivity) active.push(cur);
      else passive.push(cur);
    });
    const orderRank = (c: string) => {
      if (c === normalizedDefaultCurrency) return -1;
      const idx = ["TRY", "USD", "EUR", "GBP"].indexOf(c);
      return idx === -1 ? 99 : idx;
    };
    active.sort((a, b) => orderRank(a) - orderRank(b) || a.localeCompare(b));
    passive.sort((a, b) => orderRank(a) - orderRank(b) || a.localeCompare(b));
    return { activeCashCurrencies: active, passiveCashCurrencies: passive };
  }, [statementAnalysis.summaryByCurrency, accounts, normalizedDefaultCurrency, selectedCashCurrencies]);

  const bankCardAccounts = useMemo(
    () => accounts.filter(a => !isMarketplaceAccount(a) && (a.account_type === "bank" || a.account_type === "credit_card")),
    [accounts, isMarketplaceAccount]
  );

  const marketplaceVaultAccounts = useMemo(() => {
    const mpOrder: Record<string, number> = { hepsiburada: 0, trendyol: 1, n11: 2, amazon: 3, pazarama: 4, iyzico: 5 };
    return accounts
      .filter(a => isShopLPSector ? isMarketplaceAccount(a) : isIyzicoVaultAccount(a))
      .sort((a, b) => {
        const ka = String(a.account_number || a.account_name || "").toLowerCase();
        const kb = String(b.account_number || b.account_name || "").toLowerCase();
        const oa = Object.entries(mpOrder).find(([k]) => ka.includes(k))?.[1] ?? 99;
        const ob = Object.entries(mpOrder).find(([k]) => kb.includes(k))?.[1] ?? 99;
        return oa !== ob ? oa - ob : a.id - b.id;
      });
  }, [accounts, isShopLPSector, isMarketplaceAccount, isIyzicoVaultAccount]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const hasVaultFilter = selectedCashCurrencies.length > 0 || selectedAccountIds.length > 0;
    return statementAnalysis.periodTransactionsDesc.filter(t => {
      const normMethod = normalizePaymentMethod(t.payment_method);
      const txCurr = (t.currency || "TRY").toUpperCase();
      const matchesType = typeFilter === "all" || t.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
      const matchesExpenseCenter = expenseCenterFilter === "all" || (t.expense_center || "") === expenseCenterFilter;
      const matchesCurrency = currencyFilter === "all" || txCurr === currencyFilter;
      const matchesMethod = methodFilter === "all" || (methodFilter === "cash" ? isCashVaultTx(t) : normMethod === methodFilter);
      const matchesVault = !hasVaultFilter || (
        (selectedCashCurrencies.length > 0 && isCashVaultTx(t) && selectedCashCurrencies.includes(txCurr)) ||
        (selectedAccountIds.length > 0 && t.account_id != null && selectedAccountIds.includes(String(t.account_id)) && (
          accountTypeMap.get(String(t.account_id)) === "cash" ? isCashVaultTx(t) : !isCashVaultTx(t)
        ))
      );
      const matchesProperty = selectedPropertyFilter === "all" || String(t.property_id) === selectedPropertyFilter;
      const matchesSearch = !q ||
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.property_title && t.property_title.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.contact_name && t.contact_name.toLowerCase().includes(q)) ||
        (t.account_name && t.account_name.toLowerCase().includes(q)) ||
        (t.reference_no && t.reference_no.toLowerCase().includes(q)) ||
        (t.expense_center && getExpenseCenterLabel(t.expense_center).toLowerCase().includes(q)) ||
        getCategoryLabel(t.type, t.category).toLowerCase().includes(q);

      return matchesType && matchesCategory && matchesExpenseCenter && matchesCurrency && matchesMethod && matchesVault && matchesProperty && matchesSearch;
    });
  }, [statementAnalysis.periodTransactionsDesc, typeFilter, categoryFilter, expenseCenterFilter, currencyFilter, methodFilter, selectedCashCurrencies, selectedAccountIds, selectedPropertyFilter, searchQuery, normalizePaymentMethod, isCashVaultTx, accountTypeMap, getExpenseCenterLabel, getCategoryLabel]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / LEDGER_PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedTransactions = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * LEDGER_PAGE_SIZE;
    return filteredTransactions.slice(startIdx, startIdx + LEDGER_PAGE_SIZE);
  }, [filteredTransactions, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, typeFilter, categoryFilter, expenseCenterFilter, currencyFilter, methodFilter, selectedCashCurrencies, selectedAccountIds, selectedPropertyFilter, searchQuery]);

  const filteredTotalsByCurrency = useMemo(() => {
    const isConsolidatedView = selectedAccountIds.length === 0 && selectedCashCurrencies.length === 0 && methodFilter === "all";
    const map: Record<string, { income: number; expense: number; net: number; count: number }> = {};
    filteredTransactions.forEach(t => {
      const cur = t.currency || "GBP";
      if (!map[cur]) map[cur] = { income: 0, expense: 0, net: 0, count: 0 };
      map[cur].count += 1;
      if (isConsolidatedView && t.category === "transfer") return;
      const amt = Number(t.amount) || 0;
      if (t.type === "income") map[cur].income += amt;
      else map[cur].expense += amt;
      map[cur].net = map[cur].income - map[cur].expense;
    });
    return map;
  }, [filteredTransactions, selectedAccountIds, selectedCashCurrencies, methodFilter]);

  const handleOpenTransferModal = (opts?: FinancialAccount | { account?: FinancialAccount; cashCurrency?: string; preferMarketplace?: boolean }) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const isAccountObj = opts && "id" in opts;
    const sourceAcc = isAccountObj ? (opts as FinancialAccount) : (opts as any)?.account;
    const sourceCashCurr = !isAccountObj ? (opts as any)?.cashCurrency : undefined;
    const preferMarketplace = !isAccountObj && Boolean((opts as any)?.preferMarketplace);

    const mpAccounts = isShopLPSector ? accounts.filter(a => isMarketplaceAccount(a)) : [];
    const bankAccounts = accounts.filter(a => !isMarketplaceAccount(a) && a.account_type === "bank");

    if (sourceCashCurr) {
      const cur = sourceCashCurr.toUpperCase();
      const matchedBank = bankAccounts.find(b => b.currency.toUpperCase() === cur) || bankAccounts[0] || null;
      const cashBal = statementAnalysis.summaryByCurrency[cur]?.closingBalance ?? 0;
      setTransferForm({
        from_key: `cash:${cur}`,
        to_key: matchedBank ? `acc:${matchedBank.id}` : "",
        amount: cashBal > 0 ? String(Number(cashBal.toFixed(2))) : "",
        date: new Date().toISOString().split("T")[0],
        reference_no: "",
        title: matchedBank ? `${cur} Nakit Kasa → ${matchedBank.account_name} Virmanı` : `${cur} Nakit Kasa Banka Yatırma`,
        description: ""
      });
      setTransferModalOpen(true);
      return;
    }

    const src = sourceAcc || (preferMarketplace ? (mpAccounts[0] || bankAccounts[0] || null) : null);
    if (src) {
      const srcIsMp = isMarketplaceAccount(src);
      const srcCurrency = (src.currency || "TRY").toUpperCase();
      const matchedBank = bankAccounts.find(b => b.currency.toUpperCase() === srcCurrency && b.id !== src.id) || bankAccounts.find(b => b.id !== src.id) || null;
      const srcBalance = statementAnalysis.summaryByAccount[String(src.id)]?.closingBalance ?? Number(src.initial_balance || 0);
      setTransferForm({
        from_key: `acc:${src.id}`,
        to_key: srcIsMp
          ? (matchedBank ? `acc:${matchedBank.id}` : `cash:${srcCurrency}`)
          : `cash:${srcCurrency}`,
        amount: srcBalance > 0 ? String(Number(srcBalance.toFixed(2))) : "",
        date: new Date().toISOString().split("T")[0],
        reference_no: "",
        title: srcIsMp ? `${src.account_name} Hakediş Virmanı` : `${src.account_name} Virmanı`,
        description: ""
      });
      setTransferModalOpen(true);
      return;
    }

    const defCur = (storeDefaultCurrency || "TRY").toUpperCase();
    const matchedBank = bankAccounts.find(b => b.currency.toUpperCase() === defCur) || bankAccounts[0] || null;
    const fallbackFrom = matchedBank ? `cash:${matchedBank.currency.toUpperCase()}` : `cash:${defCur}`;
    setTransferForm({
      from_key: fallbackFrom,
      to_key: matchedBank ? `acc:${matchedBank.id}` : "",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      reference_no: "",
      title: "",
      description: ""
    });
    setTransferModalOpen(true);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const amt = Number(String(transferForm.amount).replace(/,/g, "."));
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error(isTr ? "Lütfen geçerli bir aktarım tutarı girin." : "Please enter a valid transfer amount.");
      return;
    }
    if (!transferForm.from_key || !transferForm.to_key || transferForm.from_key === transferForm.to_key) {
      toast.error(isTr ? "Kaynak ve hedef hesap farklı olmalıdır." : "Source and destination accounts must differ.");
      return;
    }
    const parseKey = (k: string) => {
      if (k.startsWith("acc:")) return { accountId: Number(k.slice(4)), cashCurrency: null };
      if (k.startsWith("cash:")) return { accountId: null, cashCurrency: k.slice(5) };
      return { accountId: null, cashCurrency: null };
    };
    const src = parseKey(transferForm.from_key);
    const dst = parseKey(transferForm.to_key);
    const srcAcc = src.accountId ? accounts.find(a => a.id === src.accountId) : null;
    const currency = (srcAcc?.currency || src.cashCurrency || "TRY").toUpperCase();

    setTransferSubmitting(true);
    try {
      await api.transferFinancialAccounts(
        {
          from_account_id: src.accountId,
          from_cash_currency: src.cashCurrency,
          to_account_id: dst.accountId,
          to_cash_currency: dst.cashCurrency,
          amount: amt,
          currency,
          date: transferForm.date ? new Date(transferForm.date).toISOString() : new Date().toISOString(),
          title: transferForm.title.trim() || undefined,
          reference_no: transferForm.reference_no.trim() || undefined,
          description: transferForm.description.trim() || undefined
        },
        storeId
      );
      toast.success(isTr ? "Hakediş / hesap virmanı başarıyla kaydedildi." : "Transfer recorded successfully.");
      setTransferModalOpen(false);
      await Promise.all([fetchAccounts(), fetchTransactions()]);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Virman işlemi başarısız oldu." : "Transfer failed."));
    } finally {
      setTransferSubmitting(false);
    }
  };

  const loadAccountStatement = useCallback(async (
    target: { accountId?: number; cashCurrency?: string; label: string },
    sDate?: string,
    eDate?: string
  ) => {
    setStatementLoading(true);
    try {
      const data = await api.getFinancialAccountStatement(
        {
          accountId: target.accountId,
          cashCurrency: target.cashCurrency,
          startDate: sDate || undefined,
          endDate: eDate || undefined
        },
        storeId
      );
      setStatementData(data);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Hesap ekstresi yüklenemedi." : "Failed to load account statement."));
    } finally {
      setStatementLoading(false);
    }
  }, [storeId, isTr]);

  const handleOpenAccountStatement = (target: { accountId?: number; cashCurrency?: string; label: string }) => {
    setStatementTarget(target);
    setStatementStartDate(startDate || "");
    setStatementEndDate(endDate || "");
    setStatementData(null);
    setStatementModalOpen(true);
    loadAccountStatement(target, startDate || "", endDate || "");
  };

  const filteredChecksNotes = useMemo(() => {
    const q = checkSearchQuery.toLowerCase().trim();
    const sTs = checkStartDate ? new Date(`${checkStartDate}T00:00:00`).getTime() : null;
    const eTs = checkEndDate ? new Date(`${checkEndDate}T23:59:59`).getTime() : null;
    return checksNotes.filter((cn: any) => {
      if (checkDirectionFilter !== "all" && cn.direction !== checkDirectionFilter) return false;
      if (checkStatusFilter !== "all" && cn.status !== checkStatusFilter) return false;
      if (checkInstrumentFilter !== "all" && cn.instrument_type !== checkInstrumentFilter) return false;
      if (sTs || eTs) {
        const dueTs = cn.due_date ? new Date(cn.due_date).getTime() : 0;
        if (sTs && dueTs < sTs) return false;
        if (eTs && dueTs > eTs) return false;
      }
      if (q) {
        const hay = `${cn.document_no || ""} ${cn.contact_name || ""} ${cn.company_title || ""} ${cn.bank_name || ""} ${cn.drawer_name || ""} ${cn.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [checksNotes, checkDirectionFilter, checkStatusFilter, checkInstrumentFilter, checkStartDate, checkEndDate, checkSearchQuery]);

  const checksKpis = useMemo(() => {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 86400000);
    const portfolioReceivedByCur: Record<string, number> = {};
    const portfolioIssuedByCur: Record<string, number> = {};
    const settledByCur: Record<string, number> = {};
    let portfolioCount = 0;
    let upcomingDueCount = 0;

    checksNotes.forEach((cn: any) => {
      const cur = (cn.currency || "TRY").toUpperCase();
      const amt = Number(cn.amount || 0);
      if (cn.status === "portfolio") {
        portfolioCount += 1;
        if (cn.direction === "received") portfolioReceivedByCur[cur] = (portfolioReceivedByCur[cur] || 0) + amt;
        else portfolioIssuedByCur[cur] = (portfolioIssuedByCur[cur] || 0) + amt;
        if (cn.due_date) {
          const dd = new Date(cn.due_date);
          if (!isNaN(dd.getTime()) && dd <= in7Days) upcomingDueCount += 1;
        }
      } else if (cn.status === "collected" || cn.status === "paid") {
        settledByCur[cur] = (settledByCur[cur] || 0) + amt;
      }
    });

    const formatCurMap = (m: Record<string, number>) => {
      const entries = Object.entries(m).filter(([, v]) => v > 0);
      if (entries.length === 0) return formatMoney(0, storeDefaultCurrency || "TRY");
      return entries.map(([c, v]) => formatMoney(v, c)).join(" • ");
    };

    return {
      portfolioCount,
      upcomingDueCount,
      receivedLabel: formatCurMap(portfolioReceivedByCur),
      issuedLabel: formatCurMap(portfolioIssuedByCur),
      settledLabel: formatCurMap(settledByCur)
    };
  }, [checksNotes, storeDefaultCurrency]);

  const handleOpenCreateCheck = () => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingCheck(null);
    setCheckFormData({
      direction: "received",
      instrument_type: "check",
      document_no: "",
      company_id: "",
      contact_name: "",
      bank_name: "",
      branch_name: "",
      drawer_name: "",
      issue_date: new Date().toISOString().split("T")[0],
      due_date: new Date().toISOString().split("T")[0],
      amount: "",
      currency: storeDefaultCurrency || defaultSectorCurrency,
      exchange_rate: "1",
      status: "portfolio",
      collection_account_id: "",
      collection_account_name: "",
      notes: ""
    });
    setShowCheckModal(true);
  };

  const handleOpenEditCheck = (cn: any) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingCheck(cn);
    setCheckFormData({
      direction: cn.direction === "issued" ? "issued" : "received",
      instrument_type: cn.instrument_type === "promissory_note" ? "promissory_note" : "check",
      document_no: cn.document_no || "",
      company_id: cn.company_id ? String(cn.company_id) : "",
      contact_name: cn.contact_name || "",
      bank_name: cn.bank_name || "",
      branch_name: cn.branch_name || "",
      drawer_name: cn.drawer_name || "",
      issue_date: cn.issue_date ? String(cn.issue_date).split("T")[0] : new Date().toISOString().split("T")[0],
      due_date: cn.due_date ? String(cn.due_date).split("T")[0] : new Date().toISOString().split("T")[0],
      amount: String(cn.amount || ""),
      currency: (cn.currency || "TRY").toUpperCase(),
      exchange_rate: String(cn.exchange_rate || 1),
      status: cn.status || "portfolio",
      collection_account_id: cn.collection_account_id ? String(cn.collection_account_id) : "",
      collection_account_name: cn.collection_account_name || "",
      notes: cn.notes || ""
    });
    setShowCheckModal(true);
  };

  const handleSaveCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const amt = Number(String(checkFormData.amount).replace(/,/g, "."));
    if (!checkFormData.document_no.trim() || !amt || amt <= 0 || !checkFormData.due_date) {
      toast.error(isTr ? "Evrak numarası, geçerli tutar ve vade tarihi zorunludur." : "Document no, positive amount and due date are required.");
      return;
    }
    const payload = {
      ...checkFormData,
      amount: amt,
      company_id: checkFormData.company_id ? Number(checkFormData.company_id) : null,
      exchange_rate: Number(String(checkFormData.exchange_rate).replace(/,/g, ".")) || 1,
      collection_account_id: checkFormData.collection_account_id ? Number(checkFormData.collection_account_id) : null
    };
    try {
      if (editingCheck) {
        await api.updateCheckNote(editingCheck.id, payload, storeId);
        toast.success(isTr ? "Çek / Senet kaydı güncellendi." : "Check/Note updated.");
      } else {
        await api.addCheckNote(payload, storeId);
        toast.success(isTr ? "Çek / Senet portföye kaydedildi." : "Check/Note recorded.");
      }
      setShowCheckModal(false);
      setEditingCheck(null);
      await Promise.all([fetchChecksNotes(), fetchTransactions()]);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Çek / Senet kaydedilemedi." : "Failed to save check/note."));
    }
  };

  const handleSettleCheckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    if (!settlingCheck) return;
    setSettlingSubmitting(true);
    try {
      const targetStatus = settlingCheck.direction === "received" ? "collected" : "paid";
      const cur = (settlingCheck.currency || "TRY").toUpperCase();
      await api.updateCheckNoteStatus(
        settlingCheck.id,
        {
          status: targetStatus,
          collection_account_id: settleAccountId ? Number(settleAccountId) : null,
          collection_account_name: settleAccountId ? settleAccountName : `${cur} Nakit Kasa`,
          collected_at: settleDate,
          notes: settleNotes
        },
        storeId
      );
      toast.success(
        settlingCheck.direction === "received"
          ? (isTr ? "Çek / Senet tahsil edildi ve kasaya/bankaya işlendi." : "Collected and synced to treasury.")
          : (isTr ? "Çek / Senet ödendi ve kasadan/bankadan düşüldü." : "Paid and synced to treasury.")
      );
      setSettlingCheck(null);
      await Promise.all([fetchChecksNotes(), fetchTransactions()]);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Tahsil / Ödeme işlemi başarısız." : "Settlement failed."));
    } finally {
      setSettlingSubmitting(false);
    }
  };

  const handleDeleteCheck = async (id: number) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    try {
      await api.deleteCheckNote(id, storeId);
      setConfirmDeleteCheckId(null);
      toast.success(isTr ? "Çek / Senet silindi ve bağlı kasa hareketi temizlendi." : "Deleted check/note.");
      await Promise.all([fetchChecksNotes(), fetchTransactions()]);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Silme başarısız." : "Delete failed."));
    }
  };

  const displayedPortfolioProfitList = useMemo(() => {
    const q = profitTabSearch.toLowerCase().trim();
    return portfolioAnalysis.propertyList.filter(p => {
      const titleMatch = !q ||
        (p.property.title && p.property.title.toLowerCase().includes(q)) ||
        (p.property.reference_no && p.property.reference_no.toLowerCase().includes(q)) ||
        (p.property.location && p.property.location.toLowerCase().includes(q));
      if (!titleMatch) return false;
      if (portfolioProfitFilter === "profit") return p.net > 0;
      if (portfolioProfitFilter === "loss") return p.net < 0;
      if (portfolioProfitFilter === "no_activity") return p.txCount === 0;
      return true;
    });
  }, [portfolioAnalysis.propertyList, profitTabSearch, portfolioProfitFilter]);

  return (
    <div className="space-y-2">
      {/* 1. Header & Action Bar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 shadow-xs flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Coins className="w-3.5 h-3.5" />
              </div>
              <h2 className="text-xs font-semibold text-slate-800 tracking-tight truncate">
                {isTr ? "Gelir - Gider & Kasa Takibi" : "Ledger & Finances"}
              </h2>
            </div>

            {/* Action Buttons on Mobile Top Row */}
            <div className="flex sm:hidden items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowCharts(prev => !prev)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  showCharts
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
                title={isTr ? "Grafik Dağılım Analizi" : "Charts"}
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => printStatementHtml({ filteredTransactions, startDate, endDate, isPortfolioSector, isTr, getCategoryLabel, getExpenseCenterLabel, getResolvedAccountName })}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                title={isTr ? "PDF Ekstre İndir / Yazdır" : "Print PDF Statement"}
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
              </button>

              <button
                type="button"
                onClick={() => exportStatementToExcel({ transactions, filteredTransactions, statementAnalysis, portfolioAnalysis, startDate, endDate, isPortfolioSector, isTr, getCategoryLabel, getExpenseCenterLabel, getResolvedAccountName, getPaymentMethodLabel })}
                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-2xs cursor-pointer"
                title={isTr ? "Excel (XLSX) Formatında Dışa Aktar" : "Export Excel"}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </button>

              {!isViewer && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenTransferModal()}
                    className="flex items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                    title={isTr ? "Kasa / Banka / Pazaryeri Virman Yap" : "Transfer / Virman"}
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>{isTr ? "Virman" : "Transfer"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAccountsModal(true)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    title={isTr ? "Banka Hesapları & Kredi Kartlarını Yönet" : "Manage Accounts"}
                  >
                    <Landmark className="w-3 h-3 text-slate-600" />
                    <span>{isTr ? "Hesaplar" : "Accounts"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreateModal()}
                    className="flex items-center gap-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-1 px-2 rounded-lg shadow-2xs transition-colors text-[11px] cursor-pointer"
                    title={isTr ? "Yeni Gelir veya Gider Kaydet" : "Record Entry"}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isTr ? "Yeni" : "New"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* View Mode Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200/70 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setViewTab("statement")}
              className={`px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer min-w-0 ${
                viewTab === "statement"
                  ? "bg-white text-indigo-600 shadow-2xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3 h-3 shrink-0" />
              <span className="truncate">{isTr ? "Kasa & Hesap Ekstresi" : "Ledger"}</span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab("checks_notes")}
              className={`px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer min-w-0 ${
                viewTab === "checks_notes"
                  ? "bg-white text-indigo-600 shadow-2xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileCheck2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{isTr ? "Çek & Senetler" : "Checks & Notes"}</span>
              {checksKpis.portfolioCount > 0 && (
                <span className="px-1 py-0.2 rounded text-[10px] bg-amber-100 text-amber-800 shrink-0 font-semibold">
                  {checksKpis.portfolioCount}
                </span>
              )}
            </button>

            {isPortfolioSector && (
              <button
                type="button"
                onClick={() => setViewTab("portfolio_profit")}
                className={`px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer min-w-0 ${
                  viewTab === "portfolio_profit"
                    ? "bg-white text-indigo-600 shadow-2xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{isTr ? "Portföy Kâr / Zarar" : "Portfolio P&L"}</span>
                {portfolioAnalysis.activeWithTxs.length > 0 && (
                  <span className="px-1 py-0.2 rounded text-[10px] bg-indigo-100 text-indigo-700 shrink-0">
                    {portfolioAnalysis.activeWithTxs.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons on Desktop */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCharts(prev => !prev)}
            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showCharts
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
            title={isTr ? "Grafik Dağılım Analizi" : "Charts"}
          >
            <BarChart3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => printStatementHtml({ filteredTransactions, startDate, endDate, isPortfolioSector, isTr, getCategoryLabel, getExpenseCenterLabel, getResolvedAccountName })}
            className="p-1.5 rounded-lg text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
            title={isTr ? "PDF Ekstre İndir / Yazdır" : "Print PDF Statement"}
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
          </button>

          <button
            type="button"
            onClick={() => exportStatementToExcel({ transactions, filteredTransactions, statementAnalysis, portfolioAnalysis, startDate, endDate, isPortfolioSector, isTr, getCategoryLabel, getExpenseCenterLabel, getResolvedAccountName, getPaymentMethodLabel })}
            className="p-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-2xs cursor-pointer"
            title={isTr ? "Excel (XLSX) Formatında Dışa Aktar" : "Export Excel"}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>

          {!isViewer && (
            <>
              <button
                type="button"
                onClick={() => handleOpenTransferModal()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                title={isTr ? "Nakit Kasa ↔ Banka / Hesaplar Arası Virman Yap" : "Internal Transfer / Virman"}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isTr ? "Virman" : "Transfer"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAccountsModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                title={isTr ? "Banka Hesapları & Kredi Kartlarını Yönet" : "Manage Accounts"}
              >
                <Landmark className="w-3.5 h-3.5 text-slate-600" />
                <span>{isTr ? "Hesaplar" : "Accounts"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenCreateModal()}
                className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-1 px-2.5 rounded-lg shadow-2xs transition-colors text-xs cursor-pointer"
                title={isTr ? "Yeni Gelir veya Gider Kaydet" : "Record Entry"}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isTr ? "Yeni" : "New"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* VIEW TAB 1: KASA & HESAP EKSTRESİ */}
      {viewTab === "statement" && (
        <StatementTabView
          isViewer={isViewer}
          isTr={isTr}
          isPortfolioSector={isPortfolioSector}
          isShopLPSector={isShopLPSector}
          isIyzicoEnabledInSettings={isIyzicoEnabledInSettings}
          activeAutomotive={activeAutomotive}
          normalizedDefaultCurrency={normalizedDefaultCurrency}
          loadingFinances={loadingFinances}
          datePreset={datePreset}
          handleSelectDatePreset={handleSelectDatePreset}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          setDatePreset={setDatePreset}
          currencyFilter={currencyFilter}
          setCurrencyFilter={setCurrencyFilter}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          expenseCenterFilter={expenseCenterFilter}
          setExpenseCenterFilter={setExpenseCenterFilter}
          methodFilter={methodFilter}
          setMethodFilter={setMethodFilter}
          selectedPropertyFilter={selectedPropertyFilter}
          setSelectedPropertyFilter={setSelectedPropertyFilter}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showAccountsSummary={showAccountsSummary}
          setShowAccountsSummary={setShowAccountsSummary}
          selectedCashCurrencies={selectedCashCurrencies}
          setSelectedCashCurrencies={setSelectedCashCurrencies}
          selectedAccountIds={selectedAccountIds}
          setSelectedAccountIds={setSelectedAccountIds}
          accounts={accounts}
          bankCardAccounts={bankCardAccounts}
          marketplaceVaultAccounts={marketplaceVaultAccounts}
          activeCashCurrencies={activeCashCurrencies}
          passiveCashCurrencies={passiveCashCurrencies}
          showPassiveCashCurrencies={showPassiveCashCurrencies}
          setShowPassiveCashCurrencies={setShowPassiveCashCurrencies}
          openDropdown={openDropdown}
          setOpenDropdown={setOpenDropdown}
          bankSearchQuery={bankSearchQuery}
          setBankSearchQuery={setBankSearchQuery}
          syncingMarketplaces={syncingMarketplaces}
          handleSyncMarketplaces={handleSyncMarketplaces}
          statementAnalysis={statementAnalysis}
          portfolioAnalysis={portfolioAnalysis}
          properties={properties}
          vehicles={vehicles}
          categories={categories}
          expenseCenters={expenseCenters}
          autoMatchingCenters={autoMatchingCenters}
          handleAutoMatchCenters={handleAutoMatchCenters}
          filteredTransactions={filteredTransactions}
          paginatedTransactions={paginatedTransactions}
          filteredTotalsByCurrency={filteredTotalsByCurrency}
          totalPages={totalPages}
          safeCurrentPage={safeCurrentPage}
          setCurrentPage={setCurrentPage}
          ledgerPageSize={LEDGER_PAGE_SIZE}
          confirmDeleteId={confirmDeleteId}
          setConfirmDeleteId={setConfirmDeleteId}
          isMarketplaceAccount={isMarketplaceAccount}
          normalizePaymentMethod={normalizePaymentMethod}
          getCategoryLabel={getCategoryLabel}
          getExpenseCenterLabel={getExpenseCenterLabel}
          getResolvedAccountName={getResolvedAccountName}
          selectSingleCashVault={selectSingleCashVault}
          toggleMultiCashVault={toggleMultiCashVault}
          selectSingleAccountVault={selectSingleAccountVault}
          toggleMultiAccountVault={toggleMultiAccountVault}
          clearAllVaultSelections={clearAllVaultSelections}
          markUserTouchedVaultSelection={() => { userTouchedVaultSelectionRef.current = true; }}
          resetVaultSelectionToDefault={() => {
            userTouchedVaultSelectionRef.current = false;
            setSelectedAccountIds([]);
            setSelectedCashCurrencies([normalizedDefaultCurrency]);
          }}
          handleOpenTransferModal={handleOpenTransferModal}
          handleOpenAccountStatement={handleOpenAccountStatement}
          setShowAccountsModal={(v) => {
            if (isViewer) return;
            setShowAccountsModal(v);
          }}
          handleOpenCreateModal={handleOpenCreateModal}
          handleOpenEditModal={handleOpenEditModal}
          handleDelete={handleDelete}
          handlePrintReceipt={handlePrintReceipt}
        />
      )}

      {/* VIEW TAB 2: KAMBİYO SENETLERİ & ÇEK PORTFÖYÜ */}
      {viewTab === "checks_notes" && (
        <ChecksNotesTabView
          isViewer={isViewer}
          isTr={isTr}
          loadingChecks={loadingChecks}
          checksKpis={checksKpis}
          checkDirectionFilter={checkDirectionFilter}
          setCheckDirectionFilter={setCheckDirectionFilter}
          checkInstrumentFilter={checkInstrumentFilter}
          setCheckInstrumentFilter={setCheckInstrumentFilter}
          checkStatusFilter={checkStatusFilter}
          setCheckStatusFilter={setCheckStatusFilter}
          checkStartDate={checkStartDate}
          setCheckStartDate={setCheckStartDate}
          checkEndDate={checkEndDate}
          setCheckEndDate={setCheckEndDate}
          checkSearchQuery={checkSearchQuery}
          setCheckSearchQuery={setCheckSearchQuery}
          filteredChecksNotes={filteredChecksNotes}
          confirmDeleteCheckId={confirmDeleteCheckId}
          setConfirmDeleteCheckId={setConfirmDeleteCheckId}
          handlePrintChecks={() => printChecksHtml(filteredChecksNotes, isTr)}
          handleExportChecksExcel={() => exportChecksToExcel(filteredChecksNotes, isTr)}
          handleOpenCreateCheck={handleOpenCreateCheck}
          handleOpenEditCheck={handleOpenEditCheck}
          handleDeleteCheck={handleDeleteCheck}
          onStartSettleCheck={(cn) => {
            if (isViewer) {
              toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
              return;
            }
            setSettlingCheck(cn);
            setSettleAccountId("");
            setSettleAccountName(`${(cn.currency || "TRY").toUpperCase()} Nakit Kasa`);
            setSettleDate(new Date().toISOString().split("T")[0]);
            setSettleNotes(cn.notes || "");
          }}
        />
      )}

      {/* VIEW TAB 3: PORTFÖY KÂR / ZARAR ANALİZİ */}
      {viewTab === "portfolio_profit" && (
        <PortfolioProfitTabView
          isTr={isTr}
          storeDefaultCurrency={storeDefaultCurrency}
          portfolioAnalysis={portfolioAnalysis}
          portfolioProfitFilter={portfolioProfitFilter}
          setPortfolioProfitFilter={setPortfolioProfitFilter}
          profitTabSearch={profitTabSearch}
          setProfitTabSearch={setProfitTabSearch}
          displayedPortfolioProfitList={displayedPortfolioProfitList}
          setSelectedPropertyFilter={setSelectedPropertyFilter}
          setViewTab={setViewTab}
          handleOpenCreateModal={handleOpenCreateModal}
        />
      )}

      {/* Modals 6 & 8: Accounts Management + Account Statement */}
      <AccountsAndStatementModals
        isTr={isTr}
        isShopLPSector={isShopLPSector}
        showAccountsModal={showAccountsModal}
        setShowAccountsModal={setShowAccountsModal}
        editingAccount={editingAccount}
        setEditingAccount={setEditingAccount}
        accountFormData={accountFormData}
        setAccountFormData={setAccountFormData}
        handleSaveAccount={handleSaveAccount}
        accounts={accounts}
        loadingAccounts={loadingAccounts}
        handleToggleAccountWebsite={handleToggleAccountWebsite}
        handleOpenAccountStatement={handleOpenAccountStatement}
        handleDeleteAccount={handleDeleteAccount}
        statementModalOpen={statementModalOpen}
        setStatementModalOpen={setStatementModalOpen}
        statementTarget={statementTarget}
        statementStartDate={statementStartDate}
        setStatementStartDate={setStatementStartDate}
        statementEndDate={statementEndDate}
        setStatementEndDate={setStatementEndDate}
        statementLoading={statementLoading}
        statementData={statementData}
        loadAccountStatement={loadAccountStatement}
        handlePrintAccountStatement={() => statementTarget && printAccountStatementHtml({ statementData, statementTarget, statementStartDate, statementEndDate, isTr })}
        handleExportAccountStatementExcel={() => statementTarget && exportAccountStatementToExcel({ statementData, statementTarget, statementStartDate, statementEndDate, isTr, getPaymentMethodLabel })}
      />

      {/* Modal 7: Add / Edit Transaction */}
      <TransactionFormModal
        isTr={isTr}
        isHorecaSector={isHorecaSector}
        isCorporateSector={isCorporateSector}
        isShopLPSector={isShopLPSector}
        isPortfolioSector={isPortfolioSector}
        activeAutomotive={activeAutomotive}
        activeRealEstate={activeRealEstate}
        storeDefaultCurrency={storeDefaultCurrency}
        showAddModal={showAddModal}
        setShowAddModal={setShowAddModal}
        editingTx={editingTx}
        setEditingTx={setEditingTx}
        formData={formData}
        setFormData={setFormData}
        handleSubmit={handleSubmit}
        categories={categories}
        paymentMethods={paymentMethods}
        openDropdown={openDropdown}
        setOpenDropdown={setOpenDropdown}
        expenseCenters={expenseCenters}
        addingExpenseCenterInModal={addingExpenseCenterInModal}
        setAddingExpenseCenterInModal={setAddingExpenseCenterInModal}
        editingExpenseCenterInModal={editingExpenseCenterInModal}
        setEditingExpenseCenterInModal={setEditingExpenseCenterInModal}
        modalCenterName={modalCenterName}
        setModalCenterName={setModalCenterName}
        modalCenterKeywords={modalCenterKeywords}
        setModalCenterKeywords={setModalCenterKeywords}
        modalCenterLinkedCat={modalCenterLinkedCat}
        setModalCenterLinkedCat={setModalCenterLinkedCat}
        savingModalCenter={savingModalCenter}
        handleSaveModalExpenseCenter={handleSaveModalExpenseCenter}
        hrEmployees={hrEmployees}
        accounts={accounts}
        setShowAccountsModal={setShowAccountsModal}
        filteredPortfolioItems={filteredPortfolioItems}
        properties={properties}
        portfolioAnalysis={portfolioAnalysis}
        convertPortfolioCurrency={convertPortfolioCurrency}
      />

      {/* Modals 9, 10, 11: Checks & Notes, Settlement, and Transfer / Virman */}
      <CheckAndTransferModals
        isTr={isTr}
        isShopLPSector={isShopLPSector}
        accounts={accounts}
        companiesList={companiesList}
        statementAnalysis={statementAnalysis}
        isMarketplaceAccount={isMarketplaceAccount}
        showCheckModal={showCheckModal}
        setShowCheckModal={setShowCheckModal}
        editingCheck={editingCheck}
        checkFormData={checkFormData}
        setCheckFormData={setCheckFormData}
        handleSaveCheck={handleSaveCheck}
        settlingCheck={settlingCheck}
        setSettlingCheck={setSettlingCheck}
        settleAccountId={settleAccountId}
        setSettleAccountId={setSettleAccountId}
        setSettleAccountName={setSettleAccountName}
        settleDate={settleDate}
        setSettleDate={setSettleDate}
        settleNotes={settleNotes}
        setSettleNotes={setSettleNotes}
        settlingSubmitting={settlingSubmitting}
        handleSettleCheckSubmit={handleSettleCheckSubmit}
        transferModalOpen={transferModalOpen}
        setTransferModalOpen={setTransferModalOpen}
        transferForm={transferForm}
        setTransferForm={setTransferForm}
        transferSubmitting={transferSubmitting}
        handleTransferSubmit={handleTransferSubmit}
      />
    </div>
  );
}
