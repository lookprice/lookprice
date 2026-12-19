import React, { useState, useEffect, useRef } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { useNetwork } from "../contexts/NetworkContext";
import {
  getStoredTableNicknames,
  saveTableNickname,
  clearStoredTableNickname,
  transferStoredTableNickname,
} from "./TableGrid";
import { api } from "../services/api";
import { resolveDomainId } from "../utils/sectorCapability";
import { toast } from "sonner";
import {
  extractReceiptBrandingOptions,
  getCurrencySymbol,
  printThermalReceipt,
} from "../utils/thermalPrinter";
import { HotelRoom } from "./horeca/HotelRoomManagement";
import { PosServiceCallsBanner } from "./fastpos/PosServiceCallsBanner";
import { PosHeaderToolbar } from "./fastpos/PosHeaderToolbar";
import { PosTableGridView } from "./fastpos/PosTableGridView";
import { PosProductGridView } from "./fastpos/PosProductGridView";
import { PosOpenBillsPanel } from "./fastpos/PosOpenBillsPanel";
import { PosCartPanel } from "./fastpos/PosCartPanel";
import {
  CORE_POS_CURRENCIES,
  computeCurrencyConversion,
  normalizeCurrencyCode,
} from "../utils/currencyConversion";
import { PosModalsContainer } from "./fastpos/PosModalsContainer";
import { PosQuickKeysBar } from "./fastpos/PosQuickKeysBar";
import { HorecaPrintQueueModal } from "./fastpos/HorecaPrintQueueModal";
import {
  aggregateReportProducts,
  computeReportDatePreset,
  playPendingOrderBellSound,
  autoPrintQrOrderFallback,
  processHorecaStationPrintJobsUtil,
  printPosThermalZReport,
  printPosA4Report,
  printSingleTableQr,
  printAllTablesQrs,
} from "./fastpos/posPrintAndReportHelpers";
import {
  computeOrderedCategories,
  computeOrderedSubCategories,
  filterPosProducts,
} from "./fastpos/posCatalogHelpers";
import { usePosOkcBridge } from "./fastpos/usePosOkcBridge";
import { usePosSplitPayments } from "./fastpos/usePosSplitPayments";
import { usePosQuickKeysAndParked } from "./fastpos/usePosQuickKeysAndParked";

interface FastPosTabProps {
  storeId?: number;
  onSaleComplete?: () => void;
  branding?: any;
  activeStaffRole?: "manager" | "cashier" | "waiter";
  setShowQuickProductModal?: (show: boolean) => void;
  setQuickProductForm?: (form: any) => void;
}

const FastPosTab = ({
  storeId,
  onSaleComplete,
  branding,
  activeStaffRole = "manager",
  setShowQuickProductModal,
  setQuickProductForm,
}: FastPosTabProps) => {
  const { lang } = useLanguage();
  const { isOnline } = useNetwork();
  const [searchTerm, setSearchTerm] = useState("");
  const [showCafeTools, setShowCafeTools] = useState(false);

  useEffect(() => {
    if (isOnline) {
      const pendingOffline = JSON.parse(localStorage.getItem(`pendingSales_${storeId}`) || "[]");
      if (pendingOffline.length > 0) {
        toast.info(
          lang === "tr"
            ? "İnternet bağlantısı geri geldi, bekleyen satışlar senkronize ediliyor..."
            : "Internet connection restored, syncing pending sales..."
        );
        pendingOffline.forEach(async (sale: any) => {
          try {
            await api.createPosSale(
              {
                items: sale.items,
                total: sale.total,
                paymentMethod: sale.paymentMethod,
                customerName: sale.customerName,
                notes: sale.notes,
              },
              storeId
            );
          } catch (e) {
            console.error("Sync error:", e);
          }
        });
        localStorage.removeItem(`pendingSales_${storeId}`);
      }
    }
  }, [isOnline, storeId]);

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [completing, setCompleting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "credit_card" | "room">("cash");
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSaleId, setLastSaleId] = useState<number | null>(null);
  const [lastFiscal, setLastFiscal] = useState<any>(null);
  const [lastCart, setLastCart] = useState<any[]>([]);

  // Z-Report and End-of-Day / Period Report states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStartDate, setReportStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [reportPreset, setReportPreset] = useState<"today" | "yesterday" | "week" | "month" | "custom">("today");
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const [reportSortBy, setReportSortBy] = useState<"qty" | "revenue" | "name">("qty");
  const [reportData, setReportData] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Printer Diagnostics & Auto-Print States
  const [showPrinterDiagnosticModal, setShowPrinterDiagnosticModal] = useState(false);
  const [, setPrinterDiagStep] = useState<"idle" | "testing" | "result">("idle");

  const [autoPrintOnOrder, setAutoPrintOnOrder] = useState<boolean>(() => {
    const saved = localStorage.getItem(`pos_auto_print_order_${storeId}`);
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [autoPrintOnPay, setAutoPrintOnPay] = useState<boolean>(() => {
    const saved = localStorage.getItem(`pos_auto_print_pay_${storeId}`);
    return saved !== null ? JSON.parse(saved) : true;
  });

  const handleToggleAutoPrintOrder = () => {
    const nextVal = !autoPrintOnOrder;
    setAutoPrintOnOrder(nextVal);
    localStorage.setItem(`pos_auto_print_order_${storeId}`, JSON.stringify(nextVal));
    toast.info(
      nextVal ? "Sipariş kaydedildiğinde otomatik fiş yazdırılacak." : "Otomatik sipariş yazdırımı kapatıldı."
    );
  };

  const handleToggleAutoPrintPay = () => {
    const nextVal = !autoPrintOnPay;
    setAutoPrintOnPay(nextVal);
    localStorage.setItem(`pos_auto_print_pay_${storeId}`, JSON.stringify(nextVal));
    toast.info(
      nextVal ? "Ödeme alındığında otomatik fiş yazdırılacak." : "Otomatik ödeme fişi yazdırımı kapatıldı."
    );
  };

  const hasOkcConfigured = Boolean(branding?.fiscal_active || branding?.pos_bridge_enabled);
  const horecaCloseMode: "optional_ask" | "always_okc" | "thermal_only" =
    branding?.pos_bridge_settings?.horeca_close_fiscal_mode || "optional_ask";
  const [sendFiscalOnClose, setSendFiscalOnClose] = useState<boolean>(() => {
    const mode = branding?.pos_bridge_settings?.horeca_close_fiscal_mode || "optional_ask";
    return mode !== "thermal_only";
  });

  useEffect(() => {
    if (horecaCloseMode === "thermal_only") {
      setSendFiscalOnClose(false);
    } else if (horecaCloseMode === "always_okc") {
      setSendFiscalOnClose(true);
    }
  }, [horecaCloseMode]);

  const shouldPrintThermalAfterClose = (fiscalResult: any) => {
    if (!autoPrintOnPay) return false;
    const skipAfterOkc = branding?.pos_bridge_settings?.skip_thermal_after_okc !== false;
    if (fiscalResult && skipAfterOkc) return false;
    return true;
  };

  const [showIkramNoteModal, setShowIkramNoteModal] = useState(false);
  const [ikramNote, setIkramNote] = useState("");
  const [pendingIkramAction, setPendingIkramAction] = useState<(() => void) | null>(null);

  const getFinalNote = (baseNote: string) =>
    baseNote + (ikramNote ? ` | İkram Açıklaması: ${ikramNote}` : "");

  const executeWithIkramCheck = (action: () => void) => {
    if (cart.length === 0) return;
    const hasIkram = cart.some(
      (item) =>
        parseFloat(item.price) === 0 ||
        (item.note && item.note.toLowerCase().includes("i̇kram")) ||
        (item.note && item.note.toLowerCase().includes("ikram"))
    );
    if (hasIkram) {
      if (!ikramNote || ikramNote.trim().length < 3) {
        setPendingIkramAction(() => action);
        setShowIkramNoteModal(true);
        return;
      }
    }
    action();
  };

  const isCafeRestaurant =
    branding?.store_type === "cafe_restaurant" ||
    branding?.store_type === "horeca" ||
    branding?.store_type === "horecalp" ||
    branding?.page_layout_settings?.sector === "cafe_restaurant" ||
    branding?.page_layout_settings?.sector === "horeca" ||
    Boolean(branding?.hotel_module_enabled);
  const isHotelActive = isCafeRestaurant && Boolean(branding?.hotel_module_enabled);
  const isBookstore =
    resolveDomainId(branding) === "BOOKSTORE" ||
    branding?.store_concept === "bookstore" ||
    branding?.bookstore_module_enabled === true ||
    branding?.page_layout_settings?.sector === "bookstore" ||
    branding?.page_layout_settings?.store_concept === "bookstore" ||
    branding?.active_preset === "bookstore_netflix" ||
    branding?.page_layout_settings?.active_preset === "bookstore_netflix" ||
    branding?.store_type === "bookstore";
  const includeBranchCatalog = Boolean(branding?.parent_id);
  const [showRoomTransferModal, setShowRoomTransferModal] = useState(false);

  // Happy Hours state and configuration
  const [showHappyHourModal, setShowHappyHourModal] = useState(false);
  const [happyHourConfig, setHappyHourConfig] = useState({
    startHour: 14,
    endHour: 18,
    isEnabled: true,
  });
  const [happyHourActive, setHappyHourActive] = useState(false);
  const [forceHappyHour, setForceHappyHour] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isCafeRestaurant || !happyHourConfig.isEnabled) {
      setHappyHourActive(false);
      return;
    }
    const checkHappyHour = () => {
      const currentHour = new Date().getHours();
      setHappyHourActive(currentHour >= happyHourConfig.startHour && currentHour < happyHourConfig.endHour);
    };
    checkHappyHour();
    const interval = setInterval(checkHappyHour, 10000);
    return () => clearInterval(interval);
  }, [happyHourConfig, isCafeRestaurant]);

  const isHappyHourActive = forceHappyHour !== null ? forceHappyHour : happyHourActive;

  // Cafe/Restaurant Table and Adisyon states
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [pendingSales, setPendingSales] = useState<any[]>([]);
  const knownPendingSalesRef = useRef<Map<number, number> | null>(null);
  const autoPrintedQrSignaturesRef = useRef<Set<string>>(new Set());
  const [tablesRefreshTrigger, setTablesRefreshTrigger] = useState(0);
  const lastSoundPlayedRef = useRef<number>(0);
  const [activeSaleId, setActiveSaleId] = useState<number | null>(null);

  useEffect(() => {
    const handleOpenReport = () => setShowReportModal(true);
    const handleOpenTableQr = () => setShowQrModal(true);
    window.addEventListener("open-pos-report", handleOpenReport);
    window.addEventListener("open-table-qr", handleOpenTableQr);
    return () => {
      window.removeEventListener("open-pos-report", handleOpenReport);
      window.removeEventListener("open-table-qr", handleOpenTableQr);
    };
  }, []);

  // Multi-currency Cash Boxes & Per-Transaction Exchange Rate Override
  const baseCurrency = normalizeCurrencyCode(branding?.default_currency || "TRY");
  const [storeFinancialAccounts, setStoreFinancialAccounts] = useState<
    Array<{ id: number; account_type: string; account_name: string; currency: string }>
  >([]);
  const [paymentCurrency, setPaymentCurrency] = useState<string>(baseCurrency);
  const [customExchangeRates, setCustomExchangeRates] = useState<Record<string, string>>({});
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<number | null>(null);

  const [isChangingTable, setIsChangingTable] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [allTables, setAllTables] = useState<any[]>([]);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrModalTab, setQrModalTab] = useState<"single" | "all" | "manage">("single");
  const [newTableCount, setNewTableCount] = useState<number>(branding?.page_layout_settings?.table_count || 12);
  const [savingTableCount, setSavingTableCount] = useState(false);
  const [singleQrTable, setSingleQrTable] = useState<string>("1");

  useEffect(() => {
    if (selectedTable) {
      setSingleQrTable(selectedTable);
    } else if (allTables.length > 0) {
      setSingleQrTable(allTables[0].table_number);
    }
  }, [selectedTable, allTables]);

  useEffect(() => {
    if (branding?.page_layout_settings?.table_count) {
      setNewTableCount(branding.page_layout_settings.table_count);
    }
  }, [branding]);

  const [storeTableCalls, setStoreTableCalls] = useState<any[]>([]);
  const [tableNicknames, setTableNicknames] = useState<Record<string, string>>({});
  const [activeNicknameModal, setActiveNicknameModal] = useState<string | null>(null);
  const [activeNicknameInput, setActiveNicknameInput] = useState("");

  useEffect(() => {
    if (!storeId) return;
    const loadNicks = () => {
      setTableNicknames(getStoredTableNicknames(storeId));
    };
    loadNicks();
    const handleUpdated = () => loadNicks();
    window.addEventListener(`table-nicknames-updated-${storeId}`, handleUpdated);
    return () => {
      window.removeEventListener(`table-nicknames-updated-${storeId}`, handleUpdated);
    };
  }, [storeId]);

  useEffect(() => {
    const fetchTableCalls = () => {
      try {
        const calls = JSON.parse(localStorage.getItem(`storeTableCalls_${storeId}`) || "[]");
        setStoreTableCalls(Array.isArray(calls) ? calls.filter((c: any) => c.status === "pending") : []);
      } catch (e) {
        console.error("Error reading storeTableCalls:", e);
      }
    };
    fetchTableCalls();
    const interval = setInterval(fetchTableCalls, 3000);
    return () => clearInterval(interval);
  }, [storeId]);

  const handleResolveTableCall = (callId: number) => {
    try {
      const calls = JSON.parse(localStorage.getItem(`storeTableCalls_${storeId}`) || "[]");
      const updated = calls.map((c: any) => (c.id === callId ? { ...c, status: "resolved" } : c));
      localStorage.setItem(`storeTableCalls_${storeId}`, JSON.stringify(updated));
      setStoreTableCalls(updated.filter((c: any) => c.status === "pending"));
    } catch (e) {
      console.error("Error resolving call:", e);
    }
  };

  // Product catalog states & memoized filtering
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [backendCategories, setBackendCategories] = useState<
    { category: string; sub_categories: string[] }[]
  >([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [variantModalProduct, setVariantModalProduct] = useState<any | null>(null);

  useEffect(() => {
    if (!storeId || Number(storeId) <= 0) return;
    const fetchCategories = async () => {
      try {
        const res = await api.getProductCategories(storeId);
        if (Array.isArray(res)) {
          setBackendCategories(res);
        }
      } catch (err) {
        console.error("Failed to fetch backend categories:", err);
      }
    };
    fetchCategories();
  }, [storeId]);

  const categories = React.useMemo(
    () => computeOrderedCategories(allProducts, backendCategories),
    [backendCategories, allProducts]
  );

  const subCategories = React.useMemo(
    () => computeOrderedSubCategories(selectedCategory, allProducts, backendCategories),
    [selectedCategory, backendCategories, allProducts]
  );

  const filteredProducts = React.useMemo(
    () =>
      filterPosProducts({
        allProducts,
        searchResults,
        searchTerm,
        selectedCategory,
        selectedSubCategory,
      }),
    [allProducts, searchResults, searchTerm, selectedCategory, selectedSubCategory]
  );

  const fetchPendingSales = async (_isPoll: boolean = false) => {
    if (!isCafeRestaurant || !storeId || Number(storeId) <= 0) return;
    try {
      const res = await api.getSales("pending", "", "", storeId);
      if (Array.isArray(res)) {
        setPendingSales(res);
        setTablesRefreshTrigger((prev) => prev + 1);

        const prevMap = knownPendingSalesRef.current;
        const nextMap = new Map<number, number>();
        const newlyArrivedSales: any[] = [];

        for (const sale of res) {
          const sId = Number(sale.id);
          if (!sId) continue;
          const totalQty = Array.isArray(sale.items)
            ? sale.items.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 1), 0)
            : 1;
          nextMap.set(sId, totalQty);

          if (prevMap !== null) {
            const oldQty = prevMap.get(sId);
            if (oldQty === undefined || totalQty > oldQty) {
              newlyArrivedSales.push({ sale, isAddition: oldQty !== undefined });
            }
          }
        }

        knownPendingSalesRef.current = nextMap;

        if (newlyArrivedSales.length > 0) {
          const now = Date.now();
          if (now - lastSoundPlayedRef.current > 2000) {
            lastSoundPlayedRef.current = now;
            playPendingOrderBellSound();
          }

          for (const { sale, isAddition } of newlyArrivedSales) {
            const tableName = sale.customer_name || `Sipariş #${sale.id}`;
            const isQrOrder = String(sale.notes || "").toLowerCase().includes("dijital menü");
            toast.success(
              lang === "tr"
                ? `${isQrOrder ? "📱 Dijital Menü Siparişi" : "Yeni Masa Siparişi"}: ${tableName}`
                : `New table order: ${tableName}`
            );

            const qrAutoPrintAllowed =
              branding?.pos_bridge_settings?.horeca_printers?.auto_print_qr_orders !== false &&
              autoPrintOnOrder;
            const sig = `${sale.id}_${nextMap.get(Number(sale.id)) || 1}`;
            if (isQrOrder && qrAutoPrintAllowed && !autoPrintedQrSignaturesRef.current.has(sig)) {
              autoPrintedQrSignaturesRef.current.add(sig);
              setTimeout(() => {
                autoPrintQrOrderFallback({ sale, isAddition, tableName, storeId, branding });
              }, 1400);
            }
          }
        }
      }
    } catch (e) {
      console.error("Error fetching pending sales:", e);
    }
  };

  useEffect(() => {
    if (!isCafeRestaurant || !storeId || Number(storeId) <= 0) return;
    knownPendingSalesRef.current = null;
    fetchPendingSales();
    const interval = setInterval(() => {
      fetchPendingSales(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [storeId, isCafeRestaurant]);

  // HorecaLP Kitchen & Bar Thermal Printer Queue Monitoring (Strictly horecaLP only)
  const horecaPrintersCfg = branding?.pos_bridge_settings?.horeca_printers;
  const isHorecaThermalEnabled = Boolean(isCafeRestaurant && horecaPrintersCfg?.enabled);
  const [showHorecaPrintQueue, setShowHorecaPrintQueue] = useState(false);
  const [horecaPrintCounts, setHorecaPrintCounts] = useState({
    awaitingApproval: 0,
    failed: 0,
    pending: 0,
    completedToday: 0,
  });

  useEffect(() => {
    if (!isHorecaThermalEnabled || !storeId) return;
    let active = true;
    const pollQueue = async () => {
      try {
        const res = await api.getHorecaPrintQueue(storeId);
        if (active && res?.counts) {
          setHorecaPrintCounts(res.counts);
        }
      } catch {}
    };
    pollQueue();
    const timer = setInterval(pollQueue, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [isHorecaThermalEnabled, storeId]);

  const processHorecaStationPrintJobs = async (
    horecaPrint: any,
    fallbackTableLabel: string,
    saleIdNum?: number | null,
    forceBrowserFallback = false
  ) =>
    processHorecaStationPrintJobsUtil({
      horecaPrint,
      fallbackTableLabel,
      saleIdNum,
      forceBrowserFallback,
      branding,
      autoPrintOnOrder,
      lang,
    });

  const handleReprintKitchenBar = async (saleId: number) => {
    if (!storeId) return;
    try {
      const res = await api.reprintHorecaSale(saleId, storeId);
      if (res?.dispatched > 0) {
        await processHorecaStationPrintJobs(res, selectedTable || "Masa", saleId, true);
      } else {
        toast.warning(
          lang === "tr"
            ? "Yazdırılacak aktif mutfak/bar istasyonu bulunamadı."
            : "No active kitchen/bar printer found."
        );
      }
    } catch (err: any) {
      toast.error(err?.message || "Mutfak/Bar fişi yazdırılamadı.");
    }
  };

  // Report fetching & printing wrappers
  const fetchReport = async (startDateStr: string, endDateStr?: string) => {
    try {
      setReportLoading(true);
      const endStr = endDateStr || startDateStr;
      const data = await api.getPosDailyReport(startDateStr, storeId, endStr);
      if (data && data.success) {
        setReportData({
          ...data,
          products: aggregateReportProducts(data.products || []),
        });
      } else {
        setReportData(null);
      }
    } catch (e) {
      console.error("Error fetching POS sales report:", e);
      setReportData(null);
    } finally {
      setReportLoading(false);
    }
  };

  const handleApplyPreset = (preset: "today" | "yesterday" | "week" | "month") => {
    setReportPreset(preset);
    const { start, end } = computeReportDatePreset(preset);
    setReportStartDate(start);
    setReportEndDate(end);
    fetchReport(start, end);
  };

  useEffect(() => {
    if (showReportModal) {
      fetchReport(reportStartDate, reportEndDate);
    }
  }, [showReportModal, reportStartDate, reportEndDate]);

  // Isolated thermal slip printing with direct horecaLP Bar/Kitchen bill printer support & browser fallback
  const handlePrintReceipt = (overrideOptions?: any) => {
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
    const hasOverride = Boolean(
      overrideOptions && typeof overrideOptions === "object" && !("target" in overrideOptions)
    );
    const itemsToPrint =
      hasOverride && Array.isArray(overrideOptions.items)
        ? overrideOptions.items
        : cart.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            price: it.price,
            note: it.note,
          }));

    const calculatedTotal =
      hasOverride && overrideOptions.totalAmount !== undefined
        ? Number(overrideOptions.totalAmount)
        : cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);

    const resolvedTable =
      hasOverride && overrideOptions.tableNo
        ? overrideOptions.tableNo
        : selectedTable || (baseBrandingOpts.isCafe ? "Masa" : "Hızlı Kasa");

    const resolvedPayment =
      hasOverride && overrideOptions.paymentMethod
        ? overrideOptions.paymentMethod
        : paymentMethod === "cash"
        ? "NAKİT"
        : paymentMethod === "credit_card"
        ? "KREDİ KARTI"
        : "SİPARİŞ";

    const fallbackBrowserPrint = () => {
      if (hasOverride) {
        printThermalReceipt({ ...baseBrandingOpts, ...overrideOptions });
      } else {
        printThermalReceipt({
          ...baseBrandingOpts,
          title: selectedTable ? "ADİSYON FİŞİ" : "SATIŞ FİŞİ",
          tableNo: resolvedTable,
          saleId: activeSaleId || undefined,
          items: itemsToPrint,
          totalAmount: calculatedTotal,
          paymentMethod: resolvedPayment,
        });
      }
    };

    if (isHorecaThermalEnabled && horecaPrintersCfg?.bill_printer_station !== "browser" && storeId) {
      api
        .printHorecaBill(
          {
            saleId: (hasOverride ? overrideOptions.saleId : activeSaleId) || null,
            tableLabel: resolvedTable,
            items: itemsToPrint.map((it: any) => ({
              name: it.name || it.product_name || "Ürün",
              quantity: Number(it.quantity) || 1,
              unitPrice: Number(it.price ?? it.unit_price) || 0,
              note: it.note || "",
            })),
            totalAmount: calculatedTotal,
            currency: branding?.default_currency || "TRY",
            paymentMethod: resolvedPayment,
            orderNote: hasOverride ? overrideOptions.notes || "" : "",
          },
          storeId
        )
        .then((res: any) => {
          if (res?.success && res?.delivered) {
            const stLabel = horecaPrintersCfg?.bill_printer_station === "kitchen" ? "MUTFAK" : "BAR";
            toast.success(
              lang === "tr"
                ? `Adisyon fişi ${stLabel} termal yazıcısına gönderildi.`
                : `Bill sent to ${stLabel} thermal printer.`
            );
          } else {
            fallbackBrowserPrint();
          }
        })
        .catch(() => fallbackBrowserPrint());
      return;
    }

    fallbackBrowserPrint();
  };

  const handlePrintTableBill = (sale: any) => {
    if (!sale) return;
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
    const itemsToPrint = (sale.items || []).map((it: any) => ({
      name: it.product_name || it.name,
      quantity: Math.floor(Number(it.quantity)) || 1,
      price: it.unit_price || it.price || 0,
      note: it.note || "",
    }));

    const fallbackBrowser = () => {
      printThermalReceipt({
        ...baseBrandingOpts,
        title: "ADİSYON FİŞİ",
        tableNo: sale.customer_name || "Masa",
        saleId: sale.id,
        items: itemsToPrint,
        totalAmount: parseFloat(sale.total_amount) || 0,
        paymentMethod: "SİPARİŞ / ÖDENMEDİ",
        notes: sale.notes || undefined,
      });
    };

    if (isHorecaThermalEnabled && horecaPrintersCfg?.bill_printer_station !== "browser" && storeId) {
      api
        .printHorecaBill(
          {
            saleId: sale.id,
            tableLabel: sale.customer_name || "Masa",
            items: itemsToPrint.map((it: any) => ({
              name: it.name,
              quantity: it.quantity,
              unitPrice: Number(it.price) || 0,
              note: it.note || "",
            })),
            totalAmount: parseFloat(sale.total_amount) || 0,
            currency: sale.currency || branding?.default_currency || "TRY",
            paymentMethod: "SİPARİŞ / ÖDENMEDİ",
            orderNote: sale.notes || "",
          },
          storeId
        )
        .then((res: any) => {
          if (res?.success && res?.delivered) {
            const stLabel = horecaPrintersCfg?.bill_printer_station === "kitchen" ? "MUTFAK" : "BAR";
            toast.success(
              lang === "tr"
                ? `${sale.customer_name || "Masa"} adisyonu ${stLabel} yazıcısına gönderildi.`
                : `Table bill sent to ${stLabel} printer.`
            );
          } else {
            fallbackBrowser();
          }
        })
        .catch(() => fallbackBrowser());
      return;
    }

    fallbackBrowser();
  };

  const handlePrintReport = () =>
    printPosThermalZReport({
      reportData,
      branding,
      isHotelActive,
      reportStartDate,
      reportEndDate,
    });

  const handlePrintA4Report = () =>
    printPosA4Report({
      reportData,
      branding,
      isHotelActive,
      reportStartDate,
      reportEndDate,
    });

  const handlePrintQr = () =>
    printSingleTableQr({
      tableNum: singleQrTable,
      storeId,
      branding,
      lang,
    });

  const handlePrintAllQrs = () =>
    printAllTablesQrs({
      allTables,
      storeId,
      branding,
      lang,
    });

  const handleSaveTableCount = async () => {
    if (newTableCount < 1 || newTableCount > 200) {
      toast.error(
        lang === "tr"
          ? "Lütfen 1 ile 200 arasında bir masa sayısı girin."
          : "Please enter a table count between 1 and 200."
      );
      return;
    }
    setSavingTableCount(true);
    try {
      const updatedBranding = {
        ...(branding || {}),
        page_layout_settings: {
          ...(branding?.page_layout_settings || {}),
          table_count: newTableCount,
        },
      };
      await api.updateBranding(updatedBranding, storeId);
      toast.success(
        lang === "tr" ? "Masa sayısı başarıyla güncellendi." : "Table count updated successfully."
      );

      const tablesRes = await api.getRestaurantTables(storeId!);
      if (Array.isArray(tablesRes)) {
        setAllTables(tablesRes);
        setTablesRefreshTrigger((prev) => prev + 1);
      }
    } catch (err) {
      console.error("Error updating table count:", err);
      toast.error(
        lang === "tr" ? "Masa sayısı güncellenirken hata oluştu." : "Error updating table count."
      );
    } finally {
      setSavingTableCount(false);
    }
  };

  // Product Search & Barcode Scanning
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchSeqRef = useRef(0);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);

  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    if (!storeId || Number(storeId) <= 0) return;
    const fetchAllProducts = async () => {
      try {
        const res = await api.getProducts("", storeId, includeBranchCatalog, true, 150);
        const products = Array.isArray(res) ? res : [];
        setSearchResults(products);
        setAllProducts(products);
      } catch (error) {
        console.error("Fetch all products error:", error);
      }
    };
    fetchAllProducts();
  }, [storeId, includeBranchCatalog]);

  const executeImmediateSearch = async (rawTerm: string): Promise<any[]> => {
    const trimmed = rawTerm.trim();
    if (!trimmed) return filteredProducts;
    if (!storeId || Number(storeId) <= 0) return [];

    const seq = ++searchSeqRef.current;
    setIsSearchingProducts(true);
    try {
      const res = await api.getProducts(trimmed, storeId, includeBranchCatalog, true, 150);
      const products = Array.isArray(res) ? res : [];
      if (seq === searchSeqRef.current) {
        setSearchResults(products);
      }
      return products;
    } catch (error) {
      console.error("Immediate search error:", error);
      return [];
    } finally {
      if (seq === searchSeqRef.current) {
        setIsSearchingProducts(false);
      }
    }
  };

  useEffect(() => {
    if (!storeId || Number(storeId) <= 0) return;
    const trimmed = searchTerm.trim();
    const seq = ++searchSeqRef.current;

    const fetchProducts = async () => {
      if (trimmed.length > 0) {
        const tableUrlMatch = trimmed.match(/\/digital-menu\/\d+\/(.+)/);
        if (tableUrlMatch) {
          const decodedTableNumber = decodeURIComponent(tableUrlMatch[1]);
          setSelectedTable(decodedTableNumber);
          setSearchTerm("");
          return;
        }

        setIsSearchingProducts(true);
        try {
          const res = await api.getProducts(trimmed, storeId, includeBranchCatalog, true, 150);
          if (seq !== searchSeqRef.current) return;
          const products = Array.isArray(res) ? res : [];
          setSearchResults(products);

          const exactMatch =
            (allProducts.length > 0 ? allProducts : products).find(
              (p: any) => p.barcode && p.barcode.toString().trim() === trimmed
            ) || products.find((p: any) => p.barcode && p.barcode.toString().trim() === trimmed);
          if (exactMatch) {
            addToCart(exactMatch);
            setSearchTerm("");
          }
        } catch (error) {
          console.error("Search error:", error);
        } finally {
          if (seq === searchSeqRef.current) {
            setIsSearchingProducts(false);
          }
        }
      } else {
        setIsSearchingProducts(false);
        if (selectedCategory === "all" && selectedSubCategory === "all" && allProducts.length > 0) {
          setSearchResults(allProducts);
        }
      }
    };

    const delayDebounceFn = setTimeout(fetchProducts, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, storeId, includeBranchCatalog, selectedCategory, selectedSubCategory, allProducts]);

  useEffect(() => {
    if (!storeId || Number(storeId) <= 0) return;
    if (searchTerm.trim().length > 0) return;
    if (selectedCategory === "all" && selectedSubCategory === "all") {
      if (allProducts.length > 0) {
        setSearchResults(allProducts);
      }
      return;
    }
    const fetchCategoryProducts = async () => {
      try {
        const catFilter = selectedCategory === "all" ? undefined : selectedCategory;
        const subCatFilter = selectedSubCategory === "all" ? undefined : selectedSubCategory;
        const res = await api.getProducts("", storeId, includeBranchCatalog, true, 150, catFilter, subCatFilter);
        const products = Array.isArray(res) ? res : [];
        setSearchResults(products);
      } catch (error) {
        console.error("Fetch products for category error:", error);
      }
    };
    fetchCategoryProducts();
  }, [selectedCategory, selectedSubCategory, storeId, includeBranchCatalog, searchTerm]);

  // Multi-currency & Financial Accounts
  const getExchangeRate = (currency: string) => {
    const conv = computeCurrencyConversion({
      baseAmount: 1,
      baseCurrency,
      paymentCurrency: currency,
      rates: branding?.currency_rates,
    });
    return conv.defaultDisplayRate;
  };

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    const loadAccounts = async () => {
      try {
        const res = await api.getFinancialAccounts(storeId);
        const list = Array.isArray(res) ? res : Array.isArray(res?.accounts) ? res.accounts : [];
        if (active) setStoreFinancialAccounts(list);
      } catch (e) {
        console.warn("Could not load store financial accounts for FastPOS:", e);
      }
    };
    loadAccounts();
    return () => {
      active = false;
    };
  }, [storeId]);

  const cashAccounts = storeFinancialAccounts.filter(
    (a) => String(a.account_type || "").toLowerCase() === "cash"
  );

  const availableCashCurrencies = Array.from(
    new Set([
      baseCurrency,
      ...CORE_POS_CURRENCIES,
      ...cashAccounts.map((a) => normalizeCurrencyCode(a.currency || baseCurrency)).filter(Boolean),
    ])
  );

  const matchingCashAccounts = cashAccounts.filter(
    (a) => normalizeCurrencyCode(a.currency || baseCurrency) === normalizeCurrencyCode(paymentCurrency)
  );

  useEffect(() => {
    if (paymentMethod === "room" && paymentCurrency !== baseCurrency) {
      setPaymentCurrency(baseCurrency);
    }
  }, [paymentMethod, baseCurrency, paymentCurrency]);

  useEffect(() => {
    const matching = cashAccounts.filter(
      (a) => normalizeCurrencyCode(a.currency || baseCurrency) === normalizeCurrencyCode(paymentCurrency)
    );
    if (matching.length > 0) {
      if (!selectedCashAccountId || !matching.some((m) => m.id === selectedCashAccountId)) {
        setSelectedCashAccountId(matching[0].id);
      }
    } else if (selectedCashAccountId !== null) {
      setSelectedCashAccountId(null);
    }
  }, [paymentCurrency, storeFinancialAccounts, baseCurrency]);

  useEffect(() => {
    if (cart.length === 0) {
      setPaymentCurrency(baseCurrency);
      setCustomExchangeRates({});
    }
  }, [cart.length, baseCurrency]);

  const resetTransactionCurrencyState = () => {
    setPaymentCurrency(baseCurrency);
    setCustomExchangeRates({});
  };

  // Cart item mutations
  const handleProductClick = (product: any) => {
    const pHasVars = !!product.has_variants || (Array.isArray(product.variants) && product.variants.length > 0);
    if (pHasVars && Array.isArray(product.variants) && product.variants.length > 0) {
      setVariantModalProduct(product);
    } else {
      addToCart(product);
    }
  };

  const addToCart = (product: any, selectedVariant?: any) => {
    setCart((prev) => {
      const variantName = selectedVariant ? selectedVariant.name : null;
      const existingIndex = prev.findIndex(
        (item) =>
          item.id === product.id &&
          ((!item.selectedVariant && !variantName) ||
            (item.selectedVariant && item.selectedVariant.name === variantName))
      );

      const hasHappyHourPrice =
        isHappyHourActive && product.price_2 && parseFloat(product.price_2.toString()) > 0;
      const baseProductPrice = hasHappyHourPrice ? product.price_2 : product.price;

      const rawPrice =
        selectedVariant && selectedVariant.price && parseFloat(selectedVariant.price) > 0
          ? selectedVariant.price
          : baseProductPrice;

      const prodCurr = normalizeCurrencyCode(product.currency || baseCurrency);
      const prodConv = computeCurrencyConversion({
        baseAmount: parseFloat(rawPrice || 0),
        baseCurrency: prodCurr,
        paymentCurrency: baseCurrency,
        rates: branding?.currency_rates,
      });
      const convertedPrice = prodConv.convertedAmount.toFixed(2);

      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      const displayName = selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name;

      return [
        ...prev,
        {
          ...product,
          name: displayName,
          base_name: product.name,
          quantity: 1,
          price: convertedPrice,
          currency: branding?.default_currency || "TRY",
          selectedVariant: selectedVariant || null,
          selected_variant_name: selectedVariant ? selectedVariant.name : null,
          selected_variant_id: selectedVariant ? selectedVariant.id : null,
          variant_id: selectedVariant ? selectedVariant.id || selectedVariant.name : null,
          variant_name: selectedVariant ? selectedVariant.name : null,
          variant_recipe_items: selectedVariant ? selectedVariant.recipe_items : null,
        },
      ];
    });
    setSearchTerm("");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          const newQty = Math.max(1, Math.round((Number(item.quantity || 1) + delta) * 1000) / 1000);
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );
  };

  const setQuantity = (index: number, newQty: number) => {
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          const clamped = Math.max(0.01, Math.round((Number(newQty) || 1) * 1000) / 1000);
          return { ...item, quantity: clamped };
        }
        return item;
      })
    );
  };

  const updatePrice = (index: number, newPrice: string) => {
    setCart((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, price: newPrice } : item))
    );
  };

  const markAsIkram = (index: number) => {
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          return {
            ...item,
            price: "0",
            note: item.note
              ? item.note.includes("İkram")
                ? item.note
                : `${item.note} - İkram`
              : "İkram",
          };
        }
        return item;
      })
    );
  };

  const markCartAsIkram = () => {
    setCart((prev) =>
      prev.map((item) => ({
        ...item,
        price: "0",
        note: item.note
          ? item.note.includes("İkram")
            ? item.note
            : `${item.note} - İkram`
          : "İkram",
      }))
    );
  };

  const updateNote = (index: number, note: string) => {
    setCart((prev) => prev.map((item, idx) => (idx === index ? { ...item, note } : item)));
  };

  const total = cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);
  const activeConversion = computeCurrencyConversion({
    baseAmount: total,
    baseCurrency,
    paymentCurrency:
      paymentMethod === "cash" || paymentMethod === "credit_card" ? paymentCurrency : baseCurrency,
    rates: branding?.currency_rates,
    customDisplayRate: customExchangeRates[paymentCurrency],
  });
  const defaultPaymentRate = activeConversion.defaultDisplayRate;
  const activePaymentRate = activeConversion.activeDisplayRate;
  const netPaymentAmount = activeConversion.convertedAmount;

  // Extracted Hooks: OKC Bridge, Split Payments, Quick Keys & Parked Carts
  const {
    posStatus,
    setPosStatus,
    posMessage,
    posErrorCode,
    bridgeDetected,
    bridgeHealth,
    pendingPosRecovery,
    getCardOkcMode,
    runOkcTransaction,
    handleRetryPosTx,
    handleQueryLastPosTx,
  } = usePosOkcBridge({
    storeId,
    branding,
    lang,
    isCafeRestaurant,
    horecaCloseMode,
    sendFiscalOnClose,
    setCompleting,
  });

  const {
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
  } = usePosSplitPayments({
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
  });

  const {
    quickKeys,
    quickKeysPlacement,
    parkedCarts,
    touchNumpadEnabled,
    showQuickKeysManager,
    setShowQuickKeysManager,
    showParkedModal,
    setShowParkedModal,
    numpadConfig,
    setNumpadConfig,
    saveQuickKeysConfig,
    handleTriggerQuickKey,
    handleParkCurrentCart,
    handleRestoreParkedCart,
    handleMergeParkedCart,
    handleDeleteParkedCart,
    handleRenameParkedCart,
    handleToggleTouchNumpad,
  } = usePosQuickKeysAndParked({
    storeId,
    branding,
    lang,
    isCafeRestaurant,
    allProducts,
    cart,
    setCart,
    paymentMethod,
    setPaymentMethod,
    selectedTable,
    setSelectedTable,
    setActiveSaleId,
  });

  // Sale finalization
  const processFinalizeSale = async () => {
    if (cart.length === 0) return;

    if (paymentMethod === "room") {
      setShowRoomTransferModal(true);
      return;
    }

    if (!isOnline) {
      const pendingSale = {
        id: Date.now(),
        items: cart,
        total,
        paymentMethod,
        customerName: selectedTable || "Hızlı Satış",
        notes: getFinalNote(selectedTable ? `${selectedTable} Satışı` : "Hızlı POS Modu"),
        timestamp: new Date().toISOString(),
      };
      const pendingSalesList = JSON.parse(localStorage.getItem(`pendingSales_${storeId}`) || "[]");
      localStorage.setItem(`pendingSales_${storeId}`, JSON.stringify([...pendingSalesList, pendingSale]));
      toast.info(
        lang === "tr"
          ? "İnternet bağlantısı yok, satış yerel olarak kaydedildi."
          : "No internet connection, sale saved locally."
      );
      setCart([]);
      setSelectedTable(null);
      if (onSaleComplete) onSaleComplete();
      setCompleting(false);
      return;
    }

    try {
      setCompleting(true);
      const snapshotCart = cart.map((item) => ({
        ...item,
        name: item.note ? `${item.name} (${item.note})` : item.name,
        price: parseFloat(item.price) || 0,
      }));

      const isMultiCurrMethod = paymentMethod === "cash" || paymentMethod === "credit_card";
      const effectivePayCurrency = isMultiCurrMethod ? normalizeCurrencyCode(paymentCurrency) : baseCurrency;
      const saleConv = computeCurrencyConversion({
        baseAmount: total,
        baseCurrency,
        paymentCurrency: effectivePayCurrency,
        rates: branding?.currency_rates,
        customDisplayRate: customExchangeRates[effectivePayCurrency],
      });
      const effectivePayRate = saleConv.accountingBasePerPay;
      const effectivePayAmount = saleConv.convertedAmount;
      const activeCashAcc =
        paymentMethod === "cash"
          ? matchingCashAccounts.find((a) => a.id === selectedCashAccountId) || matchingCashAccounts[0] || null
          : null;
      const formattedRateQuote = `1 ${saleConv.quoteLeftCode}=${saleConv.activeDisplayRate.toFixed(2)} ${saleConv.quoteRightCode}`;
      const receiptPayLabel =
        paymentMethod === "cash"
          ? effectivePayCurrency !== baseCurrency
            ? `NAKİT (${effectivePayAmount.toFixed(2)} ${getCurrencySymbol(effectivePayCurrency)} · ${formattedRateQuote})`
            : "NAKİT"
          : paymentMethod === "credit_card"
          ? effectivePayCurrency !== baseCurrency
            ? `KREDİ KARTI (${effectivePayAmount.toFixed(2)} ${getCurrencySymbol(effectivePayCurrency)} · ${formattedRateQuote})`
            : "KREDİ KARTI"
          : "SİPARİŞ";

      await runOkcTransaction({
        command: "SALE",
        items: snapshotCart,
        payments: [{ method: paymentMethod, amount: total }],
        totalAmount: total,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          if (activeSaleId !== null) {
            const res = await api.completeSale(
              activeSaleId,
              {
                paymentMethod,
                paymentCurrency: effectivePayCurrency,
                paymentExchangeRate: effectivePayRate,
                paymentAmount: effectivePayAmount,
                financialAccountId: activeCashAcc?.id || null,
                financialAccountName: activeCashAcc?.account_name || null,
                clientTxId,
                fiscal: fiscalResult,
                items: snapshotCart.map((item) => ({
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
            if (shouldPrintThermalAfterClose(res.fiscal || fiscalResult)) {
              handlePrintReceipt({
                saleId: activeSaleId,
                items: snapshotCart.map((it) => ({
                  name: it.name,
                  quantity: it.quantity,
                  price: it.price,
                })),
                totalAmount: total,
                paymentMethod: receiptPayLabel,
                tableNo: selectedTable || "Hızlı Kasa",
                fiscalInfo: res.fiscal || fiscalResult,
              });
            }
            if (selectedTable && storeId) {
              clearStoredTableNickname(storeId, selectedTable);
            }
            setLastSaleId(activeSaleId);
            setLastFiscal(res.fiscal || fiscalResult);
            setLastCart(snapshotCart);
            setShowSuccess(true);
            setCart([]);
            resetTransactionCurrencyState();
            setActiveSaleId(null);
            setSelectedTable(null);
            fetchPendingSales();
            if (onSaleComplete) onSaleComplete();
            if (!res.fiscal && !fiscalResult) {
              setTimeout(() => setShowSuccess(false), 3000);
            }
          } else {
            const res = await api.createPosSale(
              {
                items: snapshotCart,
                total,
                paymentMethod,
                paymentCurrency: effectivePayCurrency,
                paymentExchangeRate: effectivePayRate,
                paymentAmount: effectivePayAmount,
                financialAccountId: activeCashAcc?.id || null,
                financialAccountName: activeCashAcc?.account_name || null,
                clientTxId,
                fiscal: fiscalResult,
                customerName: selectedTable || "Hızlı Satış",
                notes: getFinalNote(selectedTable ? `${selectedTable} Satışı` : "Hızlı POS Modu"),
                currency: baseCurrency,
                exchangeRate: 1,
              },
              storeId
            );

            if (!res?.success) {
              throw new Error(res?.error || "Satış kaydedilemedi.");
            }
            if (shouldPrintThermalAfterClose(res.fiscal || fiscalResult)) {
              handlePrintReceipt({
                saleId: res.saleId,
                items: snapshotCart.map((it) => ({
                  name: it.name,
                  quantity: it.quantity,
                  price: it.price,
                })),
                totalAmount: total,
                paymentMethod: receiptPayLabel,
                tableNo: selectedTable || "Hızlı Kasa",
                fiscalInfo: res.fiscal || fiscalResult,
              });
            }
            if (selectedTable && storeId) {
              clearStoredTableNickname(storeId, selectedTable);
            }
            setLastSaleId(res.saleId);
            setLastFiscal(res.fiscal || fiscalResult);
            setLastCart(snapshotCart);
            setShowSuccess(true);
            setCart([]);
            resetTransactionCurrencyState();
            setSelectedTable(null);
            if (onSaleComplete) onSaleComplete();
            if (!res.fiscal && !fiscalResult) {
              setTimeout(() => {
                setShowSuccess(false);
                if (searchInputRef.current) searchInputRef.current.focus();
              }, 3000);
            }
          }
        },
      });
    } catch (error: any) {
      toast.error(error.message || "Satış tamamlanırken bir hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handleFinalizeSale = () => executeWithIkramCheck(processFinalizeSale);

  // Hotel Room Folio Transfer
  const handlePrintRoomSlip = (room: HotelRoom, guestName: string) => {
    const itemsToPrint = cart.map((it) => ({
      name: it.note ? `${it.name} (${it.note})` : it.name,
      quantity: it.quantity,
      price: parseFloat(it.price) || 0,
      note: it.note,
    }));

    printThermalReceipt({
      ...extractReceiptBrandingOptions(branding),
      title: "ODA HARCAMA & ADİSYON AKTARIM FİŞİ",
      tableNo: `${selectedTable || "Restoran"} ➔ Oda ${room.room_number}${guestName ? ` (${guestName})` : ""}`,
      saleId: activeSaleId || undefined,
      items: itemsToPrint,
      totalAmount: total,
      paymentMethod: `ODAYA YAZILDI (ODA ${room.room_number})`,
    });
  };

  const handleTransferToRoom = async (room: HotelRoom, notes: string, printSlip: boolean) => {
    if (cart.length === 0) return;

    if (room.status !== "occupied") {
      const errorMsg =
        lang === "tr"
          ? `Boş odaya (Oda #${room.room_number}) adisyon aktarılamaz! Bu oda şu anda boş statüsündedir ve üzerinde kayıtlı konaklayan misafir bulunmamaktadır. Lütfen önce odaya misafir check-in işlemi yapınız.`
          : `Cannot transfer bill to vacant room (Room #${room.room_number})! No checked-in guest found.`;
      toast.error(errorMsg);
      throw new Error(errorMsg);
    }

    const guestName = room.current_guest
      ? `${room.current_guest.first_name} ${room.current_guest.last_name}`
      : "";

    const folioItem = {
      id: `f-pos-${Date.now()}`,
      title: notes || `${selectedTable || "Restoran"} Adisyonu`,
      amount: total,
      date: new Date().toISOString().split("T")[0],
      category: selectedTable ? `Masa ${selectedTable}` : "Restoran / Kafe",
    };

    const storageKey = `hotel_rooms_${storeId || "default"}`;
    let currentRooms: HotelRoom[] = [];
    try {
      const localSaved = localStorage.getItem(storageKey);
      if (localSaved) currentRooms = JSON.parse(localSaved);
    } catch {}

    if (!currentRooms || currentRooms.length === 0) {
      currentRooms = branding?.hotel_rooms || [];
    }

    const updatedRooms = currentRooms.map((r) => {
      if (r.id === room.id || r.room_number === room.room_number) {
        const existingFolio = r.folio || { id: `folio-${r.id}`, total_amount: 0, items: [] };
        return {
          ...r,
          folio: {
            ...existingFolio,
            total_amount: (Number(existingFolio.total_amount) || 0) + total,
            items: [...(existingFolio.items || []), folioItem],
          },
        };
      }
      return r;
    });

    localStorage.setItem(storageKey, JSON.stringify(updatedRooms));
    window.dispatchEvent(
      new CustomEvent("hotel_rooms_updated", {
        detail: { rooms: updatedRooms, storeId },
      })
    );
    api.updateBranding({ hotel_rooms: updatedRooms }, storeId).catch(() => {});

    const customerLabel = `Oda ${room.room_number}${guestName ? ` - ${guestName}` : ""}`;
    const transferLog = `${
      selectedTable ? `${selectedTable} adisyonu` : "Restoran siparişi"
    } Oda ${room.room_number} hesabına aktarıldı. Not: ${notes}`;

    if (activeSaleId !== null) {
      await api.completeSale(
        activeSaleId,
        {
          paymentMethod: "room",
          customerName: customerLabel,
          notes: getFinalNote(transferLog),
          items: cart.map((item) => ({
            product_id: item.id,
            product_name: item.note ? `${item.name} (${item.note})` : item.name,
            unit_price: parseFloat(item.price) || 0,
            quantity: item.quantity,
          })),
        },
        storeId
      );
    } else {
      await api.createPosSale(
        {
          items: cart.map((item) => ({
            product_id: item.id,
            name: item.note ? `${item.name} (${item.note})` : item.name,
            unit_price: parseFloat(item.price) || 0,
            quantity: item.quantity,
            price: parseFloat(item.price) || 0,
          })),
          total,
          paymentMethod: "room",
          customerName: customerLabel,
          notes: getFinalNote(transferLog),
          currency: branding?.default_currency || "TRY",
          exchangeRate: 1,
        },
        storeId
      );
    }

    if (printSlip) {
      handlePrintRoomSlip(room, guestName);
    }

    if (selectedTable && storeId) {
      clearStoredTableNickname(storeId, selectedTable);
    }

    toast.success(
      lang === "tr"
        ? `✅ ${selectedTable || "Masa"} adisyonu (${total.toFixed(2)} ₺) başarıyla Oda ${room.room_number}${
            guestName ? ` (${guestName})` : ""
          } hesabına aktarıldı!`
        : `✅ Order (${total.toFixed(2)} ₺) successfully transferred to Room ${room.room_number}!`
    );

    setCart([]);
    setActiveSaleId(null);
    setSelectedTable(null);
    setPaymentMethod("cash");
    fetchPendingSales();
    if (onSaleComplete) onSaleComplete();
  };

  // Table transfer & save to table
  const normalizeTableKey = (val: string | null | undefined) =>
    String(val || "")
      .replace(/^Masa\s+/i, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "");

  const handleTableTransfer = async (targetTableNumber: string) => {
    if (!selectedTable || !targetTableNumber || !storeId) return;
    if (normalizeTableKey(selectedTable) === normalizeTableKey(targetTableNumber)) {
      setIsChangingTable(false);
      return;
    }

    try {
      setTransferLoading(true);
      const toTable = allTables.find(
        (t) => normalizeTableKey(t.table_number) === normalizeTableKey(targetTableNumber)
      );

      if (!toTable) {
        toast.error(lang === "tr" ? "Hedef masa bulunamadı." : "Target table not found.");
        return;
      }

      const fromTable = allTables.find(
        (t) => normalizeTableKey(t.table_number) === normalizeTableKey(selectedTable)
      );

      const res = await api.post("/api/store/restaurant/tables/transfer", {
        storeId,
        fromTableId: fromTable ? fromTable.id : null,
        fromTableNumber: selectedTable,
        toTableId: toTable.id,
        toTableNumber: toTable.table_number,
        saleId: activeSaleId,
      });

      if (res && res.success) {
        transferStoredTableNickname(storeId, selectedTable, toTable.table_number);
        const targetDisplay = toTable.table_number;
        toast.success(
          lang === "tr"
            ? `Adisyon Masa ${String(targetDisplay).replace(/^Masa\s+/i, "")} masasına başarıyla taşındı.`
            : `Order transferred to table ${targetDisplay} successfully.`
        );
        setIsChangingTable(false);
        setSelectedTable(null);
        setActiveSaleId(null);
        setCart([]);
        await fetchPendingSales();
        api.getRestaurantTables(storeId).then((tbls) => {
          if (Array.isArray(tbls)) setAllTables(tbls);
        }).catch(console.error);
        setTablesRefreshTrigger((prev) => prev + 1);
      } else {
        toast.error(res?.error || (lang === "tr" ? "Masa taşıma başarısız." : "Transfer failed"));
      }
    } catch (error: any) {
      toast.error(error?.message || "Error");
    } finally {
      setTransferLoading(false);
    }
  };

  useEffect(() => {
    if (!storeId || Number(storeId) <= 0) return;
    if (isChangingTable || showQrModal) {
      api.getRestaurantTables(storeId).then((tbls) => {
        if (Array.isArray(tbls)) setAllTables(tbls);
      }).catch(console.error);
    }
  }, [isChangingTable, showQrModal, storeId]);

  const handleSaveToTable = async () => {
    if (cart.length === 0 || !selectedTable) return;
    try {
      setCompleting(true);
      const cartTotal = cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);
      const itemsToSave = cart.map((it) => ({
        id: it.id,
        product_id: it.product_id || it.id,
        name: it.note ? `${it.name} (${it.note})` : it.name,
        note: it.note || "",
        category: it.category || "",
        category_2: it.category_2 || "",
        sub_category: it.sub_category || "",
        price: it.price,
        quantity: it.quantity,
        barcode: it.barcode || "",
        selectedVariant: it.selectedVariant,
        selected_variant_name: it.selectedVariant
          ? it.selectedVariant.name
          : it.selected_variant_name || null,
        variant: it.selectedVariant,
        variant_recipe_items: it.selectedVariant ? it.selectedVariant.recipe_items : null,
        recipe_items: it.selectedVariant ? it.selectedVariant.recipe_items : it.recipe_items || null,
      }));

      const targetTableLabel = selectedTable;
      if (activeSaleId !== null) {
        const res = await api.updatePendingSale(
          activeSaleId,
          {
            items: itemsToSave,
            total: cartTotal,
            customerName: selectedTable,
          },
          storeId
        );
        if (res.success) {
          await processHorecaStationPrintJobs(res.horecaPrint, targetTableLabel, activeSaleId);
          setCart([]);
          setActiveSaleId(null);
          setSelectedTable(null);
          fetchPendingSales();
        }
      } else {
        const res = await api.createPosSale(
          {
            items: itemsToSave,
            total: cartTotal,
            paymentMethod: "cash",
            customerName: selectedTable,
            notes: `${selectedTable} Adisyonu`,
            currency: branding?.default_currency || "TRY",
            exchangeRate: 1,
            status: "pending",
          },
          storeId
        );
        if (res.success) {
          await processHorecaStationPrintJobs(res.horecaPrint, targetTableLabel, res.saleId);
          setCart([]);
          setActiveSaleId(null);
          setSelectedTable(null);
          fetchPendingSales();
        }
      }
    } catch (e: any) {
      toast.error(e.message || "Adisyon kaydedilirken hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="flex flex-col space-y-1 sm:space-y-1.5 h-[calc(100dvh-64px)] lg:h-[calc(100dvh-74px)] min-h-[420px] lg:min-h-[480px]">
      {/* Customer Table Service Calls Notification Banner */}
      <PosServiceCallsBanner
        storeTableCalls={storeTableCalls}
        lang={lang}
        pendingSales={pendingSales}
        branding={branding}
        handlePrintTableBill={handlePrintTableBill}
        handleResolveTableCall={handleResolveTableCall}
      />

      {/* Main High-Density Touch-First Split Layout: Scrollable stacked flex on mobile, Balanced Split Grid on Desktop */}
      <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_445px] gap-1.5 sm:gap-2.5 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden overscroll-contain">
        {/* Left Column: Tables or Product Selection */}
        <div className="min-w-0 flex flex-col space-y-1 sm:space-y-1.5 shrink-0 lg:shrink lg:h-full lg:min-h-0 lg:overflow-hidden">
          {/* Sleek Ultra-Compact Header Bar */}
          <PosHeaderToolbar
            lang={lang}
            isCafeRestaurant={isCafeRestaurant}
            selectedTable={selectedTable}
            activeSaleId={activeSaleId}
            setSelectedTable={setSelectedTable}
            setActiveSaleId={setActiveSaleId}
            setCart={setCart}
            fetchPendingSales={fetchPendingSales}
            tableNicknames={tableNicknames}
            setActiveNicknameModal={setActiveNicknameModal}
            setActiveNicknameInput={setActiveNicknameInput}
            branding={branding}
            showCafeTools={showCafeTools}
            setShowCafeTools={setShowCafeTools}
            setShowQrModal={setShowQrModal}
            setShowReportModal={setShowReportModal}
            setPrinterDiagStep={setPrinterDiagStep}
            setShowPrinterDiagnosticModal={setShowPrinterDiagnosticModal}
            setShowHappyHourModal={setShowHappyHourModal}
            isHappyHourActive={isHappyHourActive}
            bridgeDetected={bridgeDetected}
            bridgeHealth={bridgeHealth}
            parkedCount={parkedCarts.length}
            onOpenParkedCarts={() => setShowParkedModal(true)}
            onOpenQuickKeysManager={() => setShowQuickKeysManager(true)}
            touchNumpadEnabled={touchNumpadEnabled}
            onToggleTouchNumpad={handleToggleTouchNumpad}
            horecaPrintAlertCount={horecaPrintCounts.awaitingApproval + horecaPrintCounts.failed}
            onOpenHorecaPrintQueue={
              isHorecaThermalEnabled ? () => setShowHorecaPrintQueue(true) : undefined
            }
          />

          {isCafeRestaurant && selectedTable === null ? (
            <PosTableGridView
              lang={lang}
              pendingSales={pendingSales}
              allTables={allTables}
              branding={branding}
              storeId={storeId!}
              tablesRefreshTrigger={tablesRefreshTrigger}
              setSelectedTable={setSelectedTable}
              setActiveSaleId={setActiveSaleId}
              setCart={setCart}
            />
          ) : (
            <>
              {quickKeysPlacement === "grid_top" && (
                <PosQuickKeysBar
                  lang={lang}
                  quickKeys={quickKeys}
                  placement={quickKeysPlacement}
                  onTriggerKey={handleTriggerQuickKey}
                  onOpenManager={() => setShowQuickKeysManager(true)}
                />
              )}
              <PosProductGridView
                lang={lang}
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                allProducts={allProducts}
                filteredProducts={filteredProducts}
                addToCart={addToCart}
                handleProductClick={handleProductClick}
                setShowQuickProductModal={setShowQuickProductModal}
                setQuickProductForm={setQuickProductForm}
                categories={categories}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                subCategories={subCategories}
                selectedSubCategory={selectedSubCategory}
                setSelectedSubCategory={setSelectedSubCategory}
                isHappyHourActive={isHappyHourActive}
                isBookstore={isBookstore}
                isSearching={isSearchingProducts}
                onSearchSubmit={executeImmediateSearch}
              />
              {quickKeysPlacement === "grid_bottom" && (
                <PosQuickKeysBar
                  lang={lang}
                  quickKeys={quickKeys}
                  placement={quickKeysPlacement}
                  onTriggerKey={handleTriggerQuickKey}
                  onOpenManager={() => setShowQuickKeysManager(true)}
                />
              )}
            </>
          )}
        </div>

        {/* Right Side: Cart or Open Bills Live Panel */}
        <div className="min-w-0 flex flex-col flex-1 lg:h-full lg:min-h-0 lg:overflow-hidden">
          {isCafeRestaurant && selectedTable === null ? (
            <PosOpenBillsPanel
              lang={lang}
              pendingSales={pendingSales}
              handlePrintTableBill={handlePrintTableBill}
              onReprintKitchenBar={isHorecaThermalEnabled ? handleReprintKitchenBar : undefined}
              setSelectedTable={setSelectedTable}
              setActiveSaleId={setActiveSaleId}
              setCart={setCart}
            />
          ) : (
            <PosCartPanel
              lang={lang}
              isCafeRestaurant={isCafeRestaurant}
              selectedTable={selectedTable}
              cart={cart}
              setCart={setCart}
              markCartAsIkram={markCartAsIkram}
              updatePrice={updatePrice}
              updateQuantity={updateQuantity}
              markAsIkram={markAsIkram}
              removeFromCart={removeFromCart}
              updateNote={updateNote}
              total={total}
              activeStaffRole={activeStaffRole}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod as any}
              isHotelActive={isHotelActive}
              setShowRoomTransferModal={setShowRoomTransferModal}
              completing={completing}
              handleSaveToTable={handleSaveToTable}
              activeSaleId={activeSaleId}
              setIsChangingTable={setIsChangingTable}
              handlePrintReceipt={handlePrintReceipt}
              executeWithIkramCheck={executeWithIkramCheck}
              openSplitPaymentModal={openSplitPaymentModal}
              handleFinalizeSale={handleFinalizeSale}
              cardOkcMode={
                branding?.fiscal_active || branding?.pos_bridge_enabled
                  ? getCardOkcMode()
                  : undefined
              }
              setQuantity={setQuantity}
              touchNumpadEnabled={touchNumpadEnabled}
              onOpenNumpad={(cfg) => setNumpadConfig(cfg)}
              onParkCart={handleParkCurrentCart}
              parkedCount={parkedCarts.length}
              onOpenParkedCarts={() => setShowParkedModal(true)}
              showHorecaFiscalToggle={
                isCafeRestaurant && hasOkcConfigured && horecaCloseMode === "optional_ask"
              }
              sendFiscalOnClose={sendFiscalOnClose}
              onToggleSendFiscalOnClose={setSendFiscalOnClose}
              baseCurrency={baseCurrency}
              availableCashCurrencies={availableCashCurrencies}
              paymentCurrency={paymentCurrency}
              onChangePaymentCurrency={(curr) => setPaymentCurrency(curr)}
              activePaymentRate={activePaymentRate}
              defaultPaymentRate={defaultPaymentRate}
              quoteLeftCode={activeConversion.quoteLeftCode}
              quoteRightCode={activeConversion.quoteRightCode}
              customRateInput={customExchangeRates[paymentCurrency] ?? ""}
              onChangeCustomRateInput={(val) =>
                setCustomExchangeRates((prev) => ({ ...prev, [paymentCurrency]: val }))
              }
              onResetCustomRate={() =>
                setCustomExchangeRates((prev) => {
                  const next = { ...prev };
                  delete next[paymentCurrency];
                  return next;
                })
              }
              netPaymentAmount={netPaymentAmount}
              matchingCashAccounts={matchingCashAccounts}
              selectedCashAccountId={selectedCashAccountId}
              onSelectCashAccountId={setSelectedCashAccountId}
              quickKeysSlot={
                quickKeysPlacement === "cart_top" ? (
                  <PosQuickKeysBar
                    lang={lang}
                    quickKeys={quickKeys}
                    placement={quickKeysPlacement}
                    compact
                    onTriggerKey={handleTriggerQuickKey}
                    onOpenManager={() => setShowQuickKeysManager(true)}
                  />
                ) : undefined
              }
            />
          )}
        </div>
      </div>

      <PosModalsContainer
        lang={lang}
        storeId={storeId}
        branding={branding}
        isCafeRestaurant={isCafeRestaurant}
        isHotelActive={isHotelActive}
        posStatus={posStatus}
        posMessage={posMessage}
        posErrorCode={posErrorCode}
        canQueryLastTx={Boolean(pendingPosRecovery)}
        onRetryPosTx={handleRetryPosTx}
        onQueryLastPosTx={handleQueryLastPosTx}
        setPosStatus={setPosStatus}
        showSuccess={showSuccess}
        setShowSuccess={setShowSuccess}
        lastSaleId={lastSaleId}
        lastCart={lastCart}
        paymentMethod={paymentMethod}
        lastFiscal={lastFiscal}
        handlePrintReceipt={handlePrintReceipt}
        searchInputRef={searchInputRef}
        showHappyHourModal={showHappyHourModal}
        setShowHappyHourModal={setShowHappyHourModal}
        isHappyHourActive={isHappyHourActive}
        happyHourConfig={happyHourConfig}
        setHappyHourConfig={setHappyHourConfig}
        forceHappyHour={forceHappyHour}
        setForceHappyHour={setForceHappyHour}
        allProducts={allProducts}
        showSplitModal={showSplitModal}
        setShowSplitModal={setShowSplitModal}
        selectedTable={selectedTable}
        splitTab={splitTab}
        setSplitTab={setSplitTab}
        total={total}
        cart={cart}
        selectedSplitItems={selectedSplitItems}
        setSelectedSplitItems={setSelectedSplitItems}
        partialPayMethod={partialPayMethod}
        setPartialPayMethod={setPartialPayMethod}
        completing={completing}
        handlePartialItemPayment={handlePartialItemPayment}
        splitPayments={splitPayments}
        setSplitPayments={setSplitPayments}
        handleEqualSplit={handleEqualSplit}
        handleFinalizeSplitSale={handleFinalizeSplitSale}
        handlePartialAmountPayment={handlePartialAmountPayment}
        baseCurrency={baseCurrency}
        availableCashCurrencies={availableCashCurrencies}
        cashAccounts={cashAccounts}
        getDefaultRate={getExchangeRate}
        itemSplitCurrency={itemSplitCurrency}
        setItemSplitCurrency={setItemSplitCurrency}
        itemSplitRateInput={itemSplitRateInput}
        setItemSplitRateInput={setItemSplitRateInput}
        itemSplitAccountId={itemSplitAccountId}
        setItemSplitAccountId={setItemSplitAccountId}
        showPrinterDiagnosticModal={showPrinterDiagnosticModal}
        setShowPrinterDiagnosticModal={setShowPrinterDiagnosticModal}
        autoPrintOnOrder={autoPrintOnOrder}
        autoPrintOnPay={autoPrintOnPay}
        handleToggleAutoPrintOrder={handleToggleAutoPrintOrder}
        handleToggleAutoPrintPay={handleToggleAutoPrintPay}
        showReportModal={showReportModal}
        setShowReportModal={setShowReportModal}
        reportStartDate={reportStartDate}
        setReportStartDate={setReportStartDate}
        reportEndDate={reportEndDate}
        setReportEndDate={setReportEndDate}
        reportPreset={reportPreset}
        setReportPreset={setReportPreset as any}
        reportSearchQuery={reportSearchQuery}
        setReportSearchQuery={setReportSearchQuery}
        reportSortBy={reportSortBy}
        setReportSortBy={setReportSortBy as any}
        reportData={reportData}
        reportLoading={reportLoading}
        fetchReport={fetchReport}
        handleApplyPreset={handleApplyPreset}
        handlePrintReport={handlePrintReport}
        handlePrintA4Report={handlePrintA4Report}
        showQrModal={showQrModal}
        setShowQrModal={setShowQrModal}
        allTables={allTables}
        qrModalTab={qrModalTab}
        setQrModalTab={setQrModalTab}
        singleQrTable={singleQrTable}
        setSingleQrTable={setSingleQrTable}
        newTableCount={newTableCount}
        setNewTableCount={setNewTableCount}
        savingTableCount={savingTableCount}
        handleSaveTableCount={handleSaveTableCount}
        handlePrintQr={handlePrintQr}
        handlePrintAllQrs={handlePrintAllQrs}
        isChangingTable={isChangingTable}
        setIsChangingTable={setIsChangingTable}
        transferLoading={transferLoading}
        handleTableTransfer={handleTableTransfer}
        variantModalProduct={variantModalProduct}
        setVariantModalProduct={setVariantModalProduct}
        addToCart={addToCart}
        showRoomTransferModal={showRoomTransferModal}
        setShowRoomTransferModal={setShowRoomTransferModal}
        handleTransferToRoom={handleTransferToRoom}
        showIkramNoteModal={showIkramNoteModal}
        setShowIkramNoteModal={setShowIkramNoteModal}
        ikramNote={ikramNote}
        setIkramNote={setIkramNote}
        pendingIkramAction={pendingIkramAction}
        setPendingIkramAction={setPendingIkramAction}
        activeNicknameModal={activeNicknameModal}
        setActiveNicknameModal={setActiveNicknameModal}
        activeNicknameInput={activeNicknameInput}
        setActiveNicknameInput={setActiveNicknameInput}
        tableNicknames={tableNicknames}
        saveTableNickname={(table, nick) => saveTableNickname(storeId!, table, nick)}
        clearStoredTableNickname={(table) => clearStoredTableNickname(storeId!, table)}
        showQuickKeysManager={showQuickKeysManager}
        setShowQuickKeysManager={setShowQuickKeysManager}
        quickKeys={quickKeys}
        quickKeysPlacement={quickKeysPlacement}
        onSaveQuickKeysConfig={saveQuickKeysConfig}
        showParkedModal={showParkedModal}
        setShowParkedModal={setShowParkedModal}
        parkedCarts={parkedCarts}
        onRestoreParkedCart={handleRestoreParkedCart}
        onMergeParkedCart={handleMergeParkedCart}
        onDeleteParkedCart={handleDeleteParkedCart}
        onRenameParkedCart={handleRenameParkedCart}
        numpadConfig={numpadConfig}
        setNumpadConfig={setNumpadConfig}
        touchNumpadEnabled={touchNumpadEnabled}
      />

      {isCafeRestaurant && (
        <HorecaPrintQueueModal
          open={showHorecaPrintQueue}
          onClose={() => setShowHorecaPrintQueue(false)}
          storeId={storeId}
          onQueueChanged={setHorecaPrintCounts}
        />
      )}
    </div>
  );
};

export default FastPosTab;
