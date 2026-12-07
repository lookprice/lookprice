import React, { useState, useEffect, useRef } from "react";
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Minus, 
  CreditCard, 
  Banknote, 
  CheckCircle2,
  X,
  Barcode,
  Package,
  Printer,
  Calendar,
  TrendingUp,
  RefreshCw,
  FileText,
  ArrowLeft,
  Coffee,
  ArrowLeftRight,
  MessageSquare,
  QrCode,
  Clock,
  Flame,
  Scale,
  Split,
  Divide,
  Bell,
  Building2,
  Gift,
  Tag,
  UserCheck
} from "lucide-react";
import { translations } from "../translations";
import { useLanguage } from "../contexts/LanguageContext";
import { useNetwork } from "../contexts/NetworkContext";
import { translateText } from "../utils/translator";
import { 
  TableGrid, 
  getStoredTableNicknames, 
  saveTableNickname, 
  clearStoredTableNickname, 
  transferStoredTableNickname 
} from './TableGrid';
import { api } from "../services/api";
import { matchesSearch, normalizeSearch } from "../lib/searchUtils";
import { resolveDomainId } from "../utils/sectorCapability";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { extractReceiptBrandingOptions, getCurrencySymbol, printThermalReceipt, printThermalStationTickets, printThermalZReport } from "../utils/thermalPrinter";
import { formatDateTR, formatDateTimeTR } from "../utils/formatUtils";
import { RoomTransferModal } from "./horeca/RoomTransferModal";
import { HotelRoom } from "./horeca/HotelRoomManagement";
import { PosServiceCallsBanner } from "./fastpos/PosServiceCallsBanner";
import { PosHeaderToolbar } from "./fastpos/PosHeaderToolbar";
import { PosTableGridView } from "./fastpos/PosTableGridView";
import { PosProductGridView } from "./fastpos/PosProductGridView";
import { PosOpenBillsPanel } from "./fastpos/PosOpenBillsPanel";
import { PosCartPanel } from "./fastpos/PosCartPanel";
import { CORE_POS_CURRENCIES, computeCurrencyConversion, normalizeCurrencyCode } from "../utils/currencyConversion";
import type { SplitPaymentRow } from "./fastpos/PosSplitPaymentModal";
import { PosModalsContainer } from "./fastpos/PosModalsContainer";
import { normalizeDepartments, resolveDepartmentForTaxRate } from "../data/posDevices";
import { PosQuickKeysBar, PosQuickKey, QuickKeysPlacement } from "./fastpos/PosQuickKeysBar";
import { ParkedCartEntry } from "./fastpos/PosParkedCartsModal";
import { TouchNumpadConfig } from "./fastpos/PosTouchNumpadModal";
import { HorecaPrintQueueModal } from "./fastpos/HorecaPrintQueueModal";

interface FastPosTabProps {
  storeId?: number;
  onSaleComplete?: () => void;
  branding?: any;
  activeStaffRole?: 'manager' | 'cashier' | 'waiter';
  setShowQuickProductModal?: (show: boolean) => void;
  setQuickProductForm?: (form: any) => void;
}

const FastPosTab = ({ storeId, onSaleComplete, branding, activeStaffRole = 'manager', setShowQuickProductModal, setQuickProductForm }: FastPosTabProps) => {
  const { lang } = useLanguage();
  const { isOnline } = useNetwork();
  const t = translations[lang].dashboard;
  const [searchTerm, setSearchTerm] = useState("");

  const [showCafeTools, setShowCafeTools] = useState(false);

  useEffect(() => {
    if (isOnline) {
      const pendingSales = JSON.parse(localStorage.getItem(`pendingSales_${storeId}`) || '[]');
      if (pendingSales.length > 0) {
        toast.info(lang === 'tr' ? "İnternet bağlantısı geri geldi, bekleyen satışlar senkronize ediliyor..." : "Internet connection restored, syncing pending sales...");
        pendingSales.forEach(async (sale: any) => {
          try {
            await api.createPosSale({
              items: sale.items,
              total: sale.total,
              paymentMethod: sale.paymentMethod,
              customerName: sale.customerName,
              notes: sale.notes
            }, storeId);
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
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'credit_card' | 'room'>('cash');
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSaleId, setLastSaleId] = useState<number | null>(null);
  const [lastFiscal, setLastFiscal] = useState<any>(null);
  const [lastCart, setLastCart] = useState<any[]>([]);
  const [posStatus, setPosStatus] = useState<'idle' | 'waiting' | 'approved' | 'failed'>('idle');
  const [posMessage, setPosMessage] = useState("");
  const [posErrorCode, setPosErrorCode] = useState<string | null>(null);
  const [bridgeDetected, setBridgeDetected] = useState<boolean | null>(null);
  const [bridgeHealth, setBridgeHealth] = useState<any>(null);
  const [pendingPosRecovery, setPendingPosRecovery] = useState<{
    clientTxId: string;
    commandPayload: {
      command: 'SALE' | 'PARTIAL_PAYMENT';
      items: any[];
      payments: Array<{ method: string; amount: number }>;
      totalAmount: number;
      tableNumber?: string | null;
      saleId?: number | null;
    };
    onFiscalApproved: (fiscal: any, clientTxId: string) => Promise<void>;
  } | null>(null);

  // Barcode-free Quick Keys, Parked Carts, & Built-in Touch Numpad states
  const [quickKeys, setQuickKeys] = useState<PosQuickKey[]>(() => {
    if (Array.isArray(branding?.pos_quick_keys)) return branding.pos_quick_keys;
    try {
      const saved = localStorage.getItem(`pos_quick_keys_${storeId || 'default'}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [quickKeysPlacement, setQuickKeysPlacement] = useState<QuickKeysPlacement>(() => {
    if (branding?.pos_quick_keys_position) return branding.pos_quick_keys_position;
    try {
      const saved = localStorage.getItem(`pos_quick_keys_pos_${storeId || 'default'}`) as QuickKeysPlacement | null;
      return saved || 'grid_top';
    } catch {
      return 'grid_top';
    }
  });

  const [parkedCarts, setParkedCarts] = useState<ParkedCartEntry[]>(() => {
    if (Array.isArray(branding?.pos_parked_carts)) return branding.pos_parked_carts;
    try {
      const saved = localStorage.getItem(`pos_parked_carts_${storeId || 'default'}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [touchNumpadEnabled, setTouchNumpadEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(`pos_touch_numpad_${storeId || 'default'}`);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [showQuickKeysManager, setShowQuickKeysManager] = useState(false);
  const [showParkedModal, setShowParkedModal] = useState(false);
  const [numpadConfig, setNumpadConfig] = useState<TouchNumpadConfig | null>(null);
  const lastQuickKeysLocalSaveRef = useRef<number>(0);

  useEffect(() => {
    const recentlySavedLocally = Date.now() - lastQuickKeysLocalSaveRef.current < 5000;
    if (!recentlySavedLocally) {
      if (Array.isArray(branding?.pos_quick_keys)) {
        setQuickKeys(branding.pos_quick_keys);
        try {
          localStorage.setItem(`pos_quick_keys_${storeId || 'default'}`, JSON.stringify(branding.pos_quick_keys));
        } catch {}
      }
      if (branding?.pos_quick_keys_position) {
        setQuickKeysPlacement(branding.pos_quick_keys_position);
        try {
          localStorage.setItem(`pos_quick_keys_pos_${storeId || 'default'}`, branding.pos_quick_keys_position);
        } catch {}
      }
    }
    if (Array.isArray(branding?.pos_parked_carts)) {
      setParkedCarts(branding.pos_parked_carts);
      try {
        localStorage.setItem(`pos_parked_carts_${storeId || 'default'}`, JSON.stringify(branding.pos_parked_carts));
      } catch {}
    }
  }, [storeId, branding?.pos_quick_keys, branding?.pos_quick_keys_position, branding?.pos_parked_carts]);

  // Z-Report and End-of-Day / Period Report states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStartDate, setReportStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportPreset, setReportPreset] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const [reportSortBy, setReportSortBy] = useState<'qty' | 'revenue' | 'name'>('qty');
  const [reportData, setReportData] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Printer Diagnostics & Auto-Print States
  const [showPrinterDiagnosticModal, setShowPrinterDiagnosticModal] = useState(false);
  const [printerDiagScenario, setPrinterDiagScenario] = useState<'success' | 'ip_conflict' | 'offline' | 'paper_jam'>('success');
  const [printerDiagStep, setPrinterDiagStep] = useState<'idle' | 'testing' | 'result'>('idle');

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
    toast.info(nextVal ? "Sipariş kaydedildiğinde otomatik fiş yazdırılacak." : "Otomatik sipariş yazdırımı kapatıldı.");
  };

  const handleToggleAutoPrintPay = () => {
    const nextVal = !autoPrintOnPay;
    setAutoPrintOnPay(nextVal);
    localStorage.setItem(`pos_auto_print_pay_${storeId}`, JSON.stringify(nextVal));
    toast.info(nextVal ? "Ödeme alındığında otomatik fiş yazdırılacak." : "Otomatik ödeme fişi yazdırımı kapatıldı.");
  };

  const hasOkcConfigured = Boolean(branding?.fiscal_active || branding?.pos_bridge_enabled);
  const horecaCloseMode: 'optional_ask' | 'always_okc' | 'thermal_only' =
    branding?.pos_bridge_settings?.horeca_close_fiscal_mode || 'optional_ask';
  const [sendFiscalOnClose, setSendFiscalOnClose] = useState<boolean>(() => {
    const mode = branding?.pos_bridge_settings?.horeca_close_fiscal_mode || 'optional_ask';
    return mode !== 'thermal_only';
  });

  useEffect(() => {
    if (horecaCloseMode === 'thermal_only') {
      setSendFiscalOnClose(false);
    } else if (horecaCloseMode === 'always_okc') {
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
  const [ikramNote, setIkramNote] = useState('');
  const [pendingIkramAction, setPendingIkramAction] = useState<(() => void) | null>(null);

  const getFinalNote = (baseNote: string) => baseNote + (ikramNote ? ` | İkram Açıklaması: ${ikramNote}` : '');

  const executeWithIkramCheck = (action: () => void) => {
    if (cart.length === 0) return;
    const hasIkram = cart.some(item => parseFloat(item.price) === 0 || (item.note && item.note.toLowerCase().includes('i̇kram')) || (item.note && item.note.toLowerCase().includes('ikram')));
    if (hasIkram) {
      if (!ikramNote || ikramNote.trim().length < 3) {
        setPendingIkramAction(() => action);
        setShowIkramNoteModal(true);
        return;
      }
    }
    action();
  };

  const isCafeRestaurant = branding?.store_type === 'cafe_restaurant' || branding?.store_type === 'horeca' || branding?.store_type === 'horecalp' || branding?.page_layout_settings?.sector === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'horeca' || Boolean(branding?.hotel_module_enabled);
  const isHotelActive = isCafeRestaurant && Boolean(branding?.hotel_module_enabled);
  const isBookstore = resolveDomainId(branding) === 'BOOKSTORE' || branding?.store_concept === 'bookstore' || branding?.bookstore_module_enabled === true || branding?.page_layout_settings?.sector === 'bookstore' || branding?.page_layout_settings?.store_concept === 'bookstore' || branding?.active_preset === 'bookstore_netflix' || branding?.page_layout_settings?.active_preset === 'bookstore_netflix' || branding?.store_type === 'bookstore';
  const includeBranchCatalog = Boolean(branding?.parent_id);
  const [showRoomTransferModal, setShowRoomTransferModal] = useState(false);

  // Happy Hours state and configuration
  const [showHappyHourModal, setShowHappyHourModal] = useState(false);
  const [happyHourConfig, setHappyHourConfig] = useState({
    startHour: 14,
    endHour: 18,
    isEnabled: true
  });
  const [happyHourActive, setHappyHourActive] = useState(false);
  const [forceHappyHour, setForceHappyHour] = useState<boolean | null>(null);

  // Automatically check for happy hour schedule
  useEffect(() => {
    if (!isCafeRestaurant || !happyHourConfig.isEnabled) {
      setHappyHourActive(false);
      return;
    }
    const checkHappyHour = () => {
      const now = new Date();
      const currentHour = now.getHours();
      if (currentHour >= happyHourConfig.startHour && currentHour < happyHourConfig.endHour) {
        setHappyHourActive(true);
      } else {
        setHappyHourActive(false);
      }
    };
    checkHappyHour();
    const interval = setInterval(checkHappyHour, 10000); // Check every 10 seconds for instant feedback
    return () => clearInterval(interval);
  }, [happyHourConfig]);

  const isHappyHourActive = forceHappyHour !== null ? forceHappyHour : happyHourActive;

  // Cafe/Restaurant Table and Adisyon states
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  useEffect(() => {
    const handleOpenReport = () => setShowReportModal(true);
    const handleOpenTableQr = () => setShowQrModal(true);
    window.addEventListener('open-pos-report', handleOpenReport);
    window.addEventListener('open-table-qr', handleOpenTableQr);
    return () => {
      window.removeEventListener('open-pos-report', handleOpenReport);
      window.removeEventListener('open-table-qr', handleOpenTableQr);
    };
  }, []);
  const [pendingSales, setPendingSales] = useState<any[]>([]);
  const [prevPendingCount, setPrevPendingCount] = useState<number | null>(null);
  const knownPendingSalesRef = useRef<Map<number, number> | null>(null);
  const autoPrintedQrSignaturesRef = useRef<Set<string>>(new Set());
  const [tablesRefreshTrigger, setTablesRefreshTrigger] = useState(0);
  const [loadingPending, setLoadingPending] = useState(false);
  const lastSoundPlayedRef = useRef<number>(0);
  const [activeSaleId, setActiveSaleId] = useState<number | null>(null);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitPayments, setSplitPayments] = useState<SplitPaymentRow[]>([]);
  const [splitTab, setSplitTab] = useState<'item_split' | 'amount_split'>('item_split');
  const [selectedSplitItems, setSelectedSplitItems] = useState<Record<number, number>>({});
  const [partialPayMethod, setPartialPayMethod] = useState<'cash' | 'credit_card'>('cash');
  // Multi-currency Cash Boxes (from Gelir & Gider / Kasalar) & Per-Transaction Exchange Rate Override
  const baseCurrency = normalizeCurrencyCode(branding?.default_currency || 'TRY');
  const [storeFinancialAccounts, setStoreFinancialAccounts] = useState<Array<{ id: number; account_type: string; account_name: string; currency: string }>>([]);
  const [paymentCurrency, setPaymentCurrency] = useState<string>(baseCurrency);
  const [customExchangeRates, setCustomExchangeRates] = useState<Record<string, string>>({});
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<number | null>(null);
  const [itemSplitCurrency, setItemSplitCurrency] = useState<string>(baseCurrency);
  const [itemSplitRateInput, setItemSplitRateInput] = useState<string>('');
  const [itemSplitAccountId, setItemSplitAccountId] = useState<number | null>(null);
  const [isChangingTable, setIsChangingTable] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [allTables, setAllTables] = useState<any[]>([]);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrModalTab, setQrModalTab] = useState<'single' | 'all' | 'manage'>('single');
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
  const [activeNicknameInput, setActiveNicknameInput] = useState('');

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
        const calls = JSON.parse(localStorage.getItem(`storeTableCalls_${storeId}`) || '[]');
        setStoreTableCalls(Array.isArray(calls) ? calls.filter((c: any) => c.status === 'pending') : []);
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
      const calls = JSON.parse(localStorage.getItem(`storeTableCalls_${storeId}`) || '[]');
      const updated = calls.map((c: any) => c.id === callId ? { ...c, status: 'resolved' } : c);
      localStorage.setItem(`storeTableCalls_${storeId}`, JSON.stringify(updated));
      setStoreTableCalls(updated.filter((c: any) => c.status === 'pending'));
    } catch (e) {
      console.error("Error resolving call:", e);
    }
  };

  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [backendCategories, setBackendCategories] = useState<{ category: string, sub_categories: string[] }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [variantModalProduct, setVariantModalProduct] = useState<any | null>(null);

  useEffect(() => {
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

  const categories = React.useMemo(() => {
    const catsInProducts = new Set<string>();
    allProducts.forEach(p => {
      if (p.category && p.category.trim()) catsInProducts.add(p.category.trim());
      if (p.category_2 && p.category_2.trim()) catsInProducts.add(p.category_2.trim());
    });
    if (backendCategories.length > 0) {
      const ordered: string[] = [];
      const added = new Set<string>();
      backendCategories.forEach(bc => {
        if (bc.category && catsInProducts.has(bc.category) && !added.has(bc.category)) {
          added.add(bc.category);
          ordered.push(bc.category);
        }
      });
      catsInProducts.forEach(c => {
        if (!added.has(c)) {
          added.add(c);
          ordered.push(c);
        }
      });
      if (ordered.length > 0) {
        return ordered;
      }
    }
    return Array.from(catsInProducts);
  }, [backendCategories, allProducts]);

  const subCategories = React.useMemo(() => {
    if (selectedCategory === "all") return [];
    const subsInProducts = new Set<string>();
    allProducts.forEach(p => {
      if (p.category === selectedCategory || p.category_2 === selectedCategory) {
        if (p.category === selectedCategory && p.sub_category && p.sub_category.trim()) subsInProducts.add(p.sub_category.trim());
        if (p.category_2 === selectedCategory && p.sub_category_2 && p.sub_category_2.trim()) subsInProducts.add(p.sub_category_2.trim());
      }
    });
    if (backendCategories.length > 0) {
      const match = backendCategories.find(bc => bc.category === selectedCategory);
      if (match && Array.isArray(match.sub_categories)) {
        const ordered: string[] = [];
        const added = new Set<string>();
        match.sub_categories.forEach(s => {
          if (s && subsInProducts.has(s) && !added.has(s)) {
            added.add(s);
            ordered.push(s);
          }
        });
        subsInProducts.forEach(s => {
          if (!added.has(s)) {
            added.add(s);
            ordered.push(s);
          }
        });
        if (ordered.length > 0) return ordered;
      }
    }
    return Array.from(subsInProducts);
  }, [selectedCategory, backendCategories, allProducts]);

  const filteredProducts = React.useMemo(() => {
    const trimmed = searchTerm.trim();

    if (trimmed.length > 0) {
      const mergedMap = new Map<any, any>();
      allProducts.forEach((p: any) => {
        if (p?.id !== undefined) mergedMap.set(p.id, p);
      });
      searchResults.forEach((p: any) => {
        if (p?.id !== undefined) mergedMap.set(p.id, p);
      });
      const sourceList = mergedMap.size > 0 ? Array.from(mergedMap.values()) : (allProducts.length > 0 ? allProducts : searchResults);
      let list = sourceList.filter((p) => {
        const basicMatch = matchesSearch(p, trimmed, [
          "name",
          "barcode",
          "sku",
          "product_code",
          "category",
          "sub_category",
          "category_2",
          "sub_category_2",
          "description",
          "brand",
          "author",
          "sector_data.author",
          "sector_data.writer",
          "sector_data.translator",
          "sector_data.publisher"
        ]);
        if (basicMatch) return true;

        if (Array.isArray(p.variants)) {
          const normTerm = normalizeSearch(trimmed);
          const varMatch = p.variants.some((v: any) => 
            normalizeSearch(v.name || '').includes(normTerm) || 
            normalizeSearch(v.barcode || '').includes(normTerm)
          );
          if (varMatch) return true;
        }

        if (Array.isArray(p.labels)) {
          const normTerm = normalizeSearch(trimmed);
          const labelMatch = p.labels.some((lbl: any) => normalizeSearch(String(lbl)).includes(normTerm));
          if (labelMatch) return true;
        }

        return false;
      });

      if (list.length === 0 && searchResults.length > 0) {
        list = searchResults;
      }

      return list;
    }

    let list = (selectedCategory !== "all" || searchTerm.trim().length > 0) ? searchResults : (allProducts.length > 0 ? allProducts : searchResults);
    if (selectedCategory !== "all") {
      list = list.filter((p) => p.category === selectedCategory || p.category_2 === selectedCategory);
      if (selectedSubCategory !== "all") {
        list = list.filter((p) => 
          (p.category === selectedCategory && p.sub_category === selectedSubCategory) ||
          (p.category_2 === selectedCategory && p.sub_category_2 === selectedSubCategory)
        );
      }
    }
    return list;
  }, [allProducts, searchResults, searchTerm, selectedCategory, selectedSubCategory]);

  const fetchPendingSales = async (isPoll: boolean = false) => {
    if (!isCafeRestaurant) return;
    try {
      if (!isPoll) setLoadingPending(true);
      const res = await api.getSales('pending', '', '', storeId);
      if (Array.isArray(res)) {
        setPendingSales(res);
        setTablesRefreshTrigger(prev => prev + 1);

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
          // Play a "bell" style alert sound
          const now = Date.now();
          if (now - lastSoundPlayedRef.current > 2000) {
            lastSoundPlayedRef.current = now;
            try {
              const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
              if (AudioContextClass) {
                const audioCtx = new AudioContextClass();
                const gainNode = audioCtx.createGain();
                gainNode.connect(audioCtx.destination);
                
                gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.01);
                gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.5);

                const baseFreq = 440;
                const harmonics = [1, 2, 3, 4.1, 5.2];
                
                harmonics.forEach((ratio) => {
                  const osc = audioCtx.createOscillator();
                  osc.connect(gainNode);
                  osc.type = 'sine';
                  osc.frequency.setValueAtTime(baseFreq * ratio, audioCtx.currentTime);
                  osc.start();
                  osc.stop(audioCtx.currentTime + 2.5);
                });
              }
            } catch (soundErr) {
              console.log("Audio play blocked by browser policies:", soundErr);
            }
          }

          for (const { sale, isAddition } of newlyArrivedSales) {
            const tableName = sale.customer_name || `Sipariş #${sale.id}`;
            const isQrOrder = String(sale.notes || '').toLowerCase().includes('dijital menü');
            toast.success(
              lang === 'tr'
                ? `${isQrOrder ? '📱 Dijital Menü Siparişi' : 'Yeni Masa Siparişi'}: ${tableName}`
                : `New table order: ${tableName}`
            );

            // Auto-print fallback for QR Digital Menu orders if hardware bridge did not already print it
            const qrAutoPrintAllowed =
              branding?.pos_bridge_settings?.horeca_printers?.auto_print_qr_orders !== false &&
              autoPrintOnOrder;
            const sig = `${sale.id}_${nextMap.get(Number(sale.id)) || 1}`;
            if (isQrOrder && qrAutoPrintAllowed && !autoPrintedQrSignaturesRef.current.has(sig)) {
              autoPrintedQrSignaturesRef.current.add(sig);
              setTimeout(async () => {
                try {
                  let saleJobs: any[] = [];
                  if (storeId) {
                    const qRes = await api.getHorecaPrintQueue(storeId).catch(() => null);
                    if (Array.isArray(qRes?.jobs)) {
                      saleJobs = qRes.jobs.filter(
                        (j: any) => Number(j.sale_id) === Number(sale.id)
                      );
                    }
                  }
                  const bridgeHandled = saleJobs.some(
                    (j: any) => j.status === 'sent' || j.status === 'completed'
                  );
                  if (!bridgeHandled) {
                    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
                    if (saleJobs.length > 0) {
                      const pages = saleJobs.map((j: any) => {
                        const parsedItems = Array.isArray(j.items_json)
                          ? j.items_json
                          : typeof j.items_json === 'string'
                          ? (() => { try { return JSON.parse(j.items_json); } catch { return []; } })()
                          : [];
                        return {
                          stationLabel: j.printer_label || (j.station === 'bar' ? 'BAR' : 'MUTFAK'),
                          ticketTitle: isAddition ? "QR İLAVE SİPARİŞ" : "QR DİJİTAL MENÜ SİPARİŞİ",
                          storeName: baseBrandingOpts.storeName,
                          tableNo: j.table_label || tableName,
                          saleId: sale.id,
                          paperWidthMm: baseBrandingOpts.paperWidthMm,
                          items: parsedItems.map((it: any) => ({
                            name: it.name || it.product_name || 'Ürün',
                            quantity: Number(it.quantity) || 1,
                            note: it.note || ''
                          }))
                        };
                      });
                      printThermalStationTickets(pages);
                    } else {
                      const itemsToPrint = (sale.items || []).map((it: any) => ({
                        name: it.product_name || it.name || 'Ürün',
                        quantity: Math.floor(Number(it.quantity)) || 1,
                        price: it.unit_price || it.price || 0,
                        note: it.note || ''
                      }));
                      printThermalReceipt({
                        ...baseBrandingOpts,
                        title: isAddition ? "DİJİTAL MENÜ İLAVE SİPARİŞ" : "DİJİTAL MENÜ SİPARİŞ FİŞİ",
                        tableNo: tableName,
                        saleId: sale.id,
                        items: itemsToPrint,
                        totalAmount: parseFloat(sale.total_amount) || 0,
                        paymentMethod: "QR DİJİTAL MENÜ / AÇIK MASA",
                        notes: sale.notes || undefined
                      });
                    }
                  }
                } catch {}
              }, 1400);
            }
          }
        }
        setPrevPendingCount(res.length);
      }
    } catch (e) {
      console.error("Error fetching pending sales:", e);
    } finally {
      if (!isPoll) setLoadingPending(false);
    }
  };

  useEffect(() => {
    if (!isCafeRestaurant) return;
    knownPendingSalesRef.current = null;
    fetchPendingSales();
    
    // Poll for updates every 10 seconds so Digital Menu / Waiter orders arrive promptly
    const interval = setInterval(() => {
      fetchPendingSales(true);
    }, 10000);
    
    return () => clearInterval(interval);
  }, [storeId, isCafeRestaurant]);

  // HorecaLP Kitchen & Bar Thermal Printer Queue Monitoring (Strictly horecaLP only)
  const horecaPrintersCfg = branding?.pos_bridge_settings?.horeca_printers;
  const isHorecaThermalEnabled = Boolean(isCafeRestaurant && horecaPrintersCfg?.enabled);
  const [showHorecaPrintQueue, setShowHorecaPrintQueue] = useState(false);
  const [horecaPrintCounts, setHorecaPrintCounts] = useState({ awaitingApproval: 0, failed: 0, pending: 0, completedToday: 0 });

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
  ) => {
    const jobs: any[] = Array.isArray(horecaPrint?.jobs) ? horecaPrint.jobs : [];
    if (jobs.length === 0) return;

    const localBridgePort = Number(
      branding?.pos_bridge_settings?.bridge_port || branding?.pos_bridge_port || 1616
    );
    const deliveredJobs: any[] = [];
    const undeliveredJobs: any[] = [];

    for (const job of jobs) {
      if (job.delivered) {
        deliveredJobs.push(job);
        continue;
      }
      let localDelivered = false;
      if (job.dispatchPayload) {
        try {
          const localRes = await fetch(`http://127.0.0.1:${localBridgePort}/printer/raw`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(job.dispatchPayload),
            signal: AbortSignal.timeout ? AbortSignal.timeout(3500) : undefined
          });
          if (localRes.ok) {
            localDelivered = true;
          }
        } catch {}
      }
      if (localDelivered) {
        deliveredJobs.push({ ...job, delivered: true });
      } else {
        undeliveredJobs.push(job);
      }
    }

    if (deliveredJobs.length > 0) {
      const labels = deliveredJobs
        .map((j) => j.stationLabel || (j.station === "bar" ? "BAR" : "MUTFAK"))
        .join(" + ");
      toast.success(
        lang === "tr"
          ? `Sipariş fişleri ayrıştırılarak yazdırıldı (${labels})`
          : `Order tickets printed separately (${labels})`
      );
    }

    if (undeliveredJobs.length > 0 && (autoPrintOnOrder || forceBrowserFallback)) {
      const baseBrandingOpts = extractReceiptBrandingOptions(branding);
      const pages = undeliveredJobs.map((j) => ({
        stationLabel: j.stationLabel || (j.station === "bar" ? "BAR" : "MUTFAK"),
        ticketTitle:
          j.ticketType === "ADDITION"
            ? "İLAVE SİPARİŞ"
            : j.ticketType === "CANCELLATION"
            ? "İPTAL FİŞİ"
            : "YENİ SİPARİŞ",
        storeName: baseBrandingOpts.storeName,
        tableNo: j.tableLabel || fallbackTableLabel,
        saleId: saleIdNum || undefined,
        paperWidthMm: baseBrandingOpts.paperWidthMm,
        items: (Array.isArray(j.items) ? j.items : []).map((it: any) => ({
          name: it.name || "Ürün",
          quantity: Number(it.quantity) || 1,
          note: it.note || ""
        }))
      }));
      printThermalStationTickets(pages);
    }
  };

  const handleReprintKitchenBar = async (saleId: number) => {
    if (!storeId) return;
    try {
      const res = await api.reprintHorecaSale(saleId, storeId);
      if (res?.dispatched > 0) {
        await processHorecaStationPrintJobs(res, selectedTable || "Masa", saleId, true);
      } else {
        toast.warning(lang === 'tr' ? "Yazdırılacak aktif mutfak/bar istasyonu bulunamadı." : "No active kitchen/bar printer found.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Mutfak/Bar fişi yazdırılamadı.");
    }
  };

  const fetchReport = async (startDateStr: string, endDateStr?: string) => {
    try {
      setReportLoading(true);
      const endStr = endDateStr || startDateStr;
      const data = await api.getPosDailyReport(startDateStr, storeId, endStr);
      if (data && data.success) {
        // Aggregate identical products regardless of notes appended in parentheses, numeric prefixes, or casing
        const aggregatedMap = new Map<string, { product_name: string; total_quantity: number; total_revenue: number }>();
        (data.products || []).forEach((p: any) => {
          let cleanName = (p.product_name || '').trim();
          // Strip leading numeric indexing if present (e.g. "1. ", "3. ", "14. ")
          cleanName = cleanName.replace(/^[0-9]+[.)\s-]+/, '').trim();
          // Strip trailing parenthetical notes repeatedly (e.g. "(Özgür)", "(Selçuk 1 ...)", "(İkram)")
          while (/\s*\([^)]*\)\s*$/.test(cleanName)) {
            cleanName = cleanName.replace(/\s*\([^)]*\)\s*$/, '').trim();
          }
          if (!cleanName) cleanName = (p.product_name || '').trim();

          const key = cleanName.toLowerCase();
          const qty = Number(p.total_quantity) || 0;
          const rev = Number(p.total_revenue) || 0;
          if (aggregatedMap.has(key)) {
            const existing = aggregatedMap.get(key)!;
            existing.total_quantity += qty;
            existing.total_revenue += rev;
          } else {
            aggregatedMap.set(key, {
              product_name: cleanName,
              total_quantity: qty,
              total_revenue: rev
            });
          }
        });
        const aggregatedProducts = Array.from(aggregatedMap.values()).sort((a, b) => b.total_quantity - a.total_quantity);
        setReportData({
          ...data,
          products: aggregatedProducts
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

  const handleApplyPreset = (preset: 'today' | 'yesterday' | 'week' | 'month') => {
    setReportPreset(preset);
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];

    if (preset === 'today') {
      const d = formatDate(today);
      setReportStartDate(d);
      setReportEndDate(d);
      fetchReport(d, d);
    } else if (preset === 'yesterday') {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const d = formatDate(y);
      setReportStartDate(d);
      setReportEndDate(d);
      fetchReport(d, d);
    } else if (preset === 'week') {
      const w = new Date(today);
      w.setDate(w.getDate() - 6);
      const start = formatDate(w);
      const end = formatDate(today);
      setReportStartDate(start);
      setReportEndDate(end);
      fetchReport(start, end);
    } else if (preset === 'month') {
      const m = new Date(today.getFullYear(), today.getMonth(), 1);
      const start = formatDate(m);
      const end = formatDate(today);
      setReportStartDate(start);
      setReportEndDate(end);
      fetchReport(start, end);
    }
  };

  useEffect(() => {
    if (showReportModal) {
      fetchReport(reportStartDate, reportEndDate);
    }
  }, [showReportModal, reportStartDate, reportEndDate]);

  // Isolated thermal slip printing with direct horecaLP Bar/Kitchen bill printer support & browser fallback
  const handlePrintReceipt = (overrideOptions?: any) => {
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
    const hasOverride = Boolean(overrideOptions && typeof overrideOptions === 'object' && !('target' in overrideOptions));
    const itemsToPrint = hasOverride && Array.isArray(overrideOptions.items)
      ? overrideOptions.items
      : cart.map(it => ({
          name: it.name,
          quantity: it.quantity,
          price: it.price,
          note: it.note
        }));

    const calculatedTotal = hasOverride && overrideOptions.totalAmount !== undefined
      ? Number(overrideOptions.totalAmount)
      : cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);

    const resolvedTable = hasOverride && overrideOptions.tableNo
      ? overrideOptions.tableNo
      : (selectedTable || (baseBrandingOpts.isCafe ? "Masa" : "Hızlı Kasa"));

    const resolvedPayment = hasOverride && overrideOptions.paymentMethod
      ? overrideOptions.paymentMethod
      : (paymentMethod === 'cash' ? 'NAKİT' : (paymentMethod === 'credit_card' ? 'KREDİ KARTI' : 'SİPARİŞ'));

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
          paymentMethod: resolvedPayment
        });
      }
    };

    if (isHorecaThermalEnabled && horecaPrintersCfg?.bill_printer_station !== 'browser' && storeId) {
      api.printHorecaBill({
        saleId: (hasOverride ? overrideOptions.saleId : activeSaleId) || null,
        tableLabel: resolvedTable,
        items: itemsToPrint.map((it: any) => ({
          name: it.name || it.product_name || 'Ürün',
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.price ?? it.unit_price) || 0,
          note: it.note || ''
        })),
        totalAmount: calculatedTotal,
        currency: branding?.default_currency || 'TRY',
        paymentMethod: resolvedPayment,
        orderNote: hasOverride ? (overrideOptions.notes || '') : ''
      }, storeId)
        .then((res: any) => {
          if (res?.success && res?.delivered) {
            const stLabel = horecaPrintersCfg?.bill_printer_station === 'kitchen' ? 'MUTFAK' : 'BAR';
            toast.success(lang === 'tr' ? `Adisyon fişi ${stLabel} termal yazıcısına gönderildi.` : `Bill sent to ${stLabel} thermal printer.`);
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
      note: it.note || ''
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
        notes: sale.notes || undefined
      });
    };

    if (isHorecaThermalEnabled && horecaPrintersCfg?.bill_printer_station !== 'browser' && storeId) {
      api.printHorecaBill({
        saleId: sale.id,
        tableLabel: sale.customer_name || "Masa",
        items: itemsToPrint.map((it: any) => ({
          name: it.name,
          quantity: it.quantity,
          unitPrice: Number(it.price) || 0,
          note: it.note || ''
        })),
        totalAmount: parseFloat(sale.total_amount) || 0,
        currency: sale.currency || branding?.default_currency || 'TRY',
        paymentMethod: "SİPARİŞ / ÖDENMEDİ",
        orderNote: sale.notes || ''
      }, storeId)
        .then((res: any) => {
          if (res?.success && res?.delivered) {
            const stLabel = horecaPrintersCfg?.bill_printer_station === 'kitchen' ? 'MUTFAK' : 'BAR';
            toast.success(lang === 'tr' ? `${sale.customer_name || 'Masa'} adisyonu ${stLabel} yazıcısına gönderildi.` : `Table bill sent to ${stLabel} printer.`);
          } else {
            fallbackBrowser();
          }
        })
        .catch(() => fallbackBrowser());
      return;
    }

    fallbackBrowser();
  };

  const handlePrintReport = () => {
    if (!reportData) return;
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);

    const paymentsToUse = (!isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0)
      ? reportData.restaurant_payments
      : (reportData.payments || []);

    const getBaseVal = (p: any) => Number(p.base_total_amount ?? p.total_amount) || 0;
    const cashAmount = paymentsToUse
      .filter((p: any) => ['cash', 'nakit'].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
    const cardAmount = paymentsToUse
      .filter((p: any) => ['credit_card', 'card', 'kredi_karti', 'pos'].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
    const otherAmount = paymentsToUse
      .filter((p: any) => !['cash', 'nakit', 'credit_card', 'card', 'kredi_karti', 'pos'].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
    const totalAmount = (!isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0)
      ? paymentsToUse.reduce((s: number, p: any) => s + getBaseVal(p), 0)
      : (reportData.grand_total || paymentsToUse.reduce((s: number, p: any) => s + getBaseVal(p), 0) || 0);
    const isRange = reportStartDate !== reportEndDate;
    const dateLabel = isRange ? `${formatDateTR(reportStartDate)} - ${formatDateTR(reportEndDate)}` : formatDateTR(reportStartDate);
    const totalItems = reportData.products?.reduce((sum: number, p: any) => sum + (Number(p.total_quantity) || 0), 0) || 0;

    printThermalZReport({
      ...baseBrandingOpts,
      title: isRange ? "SATIŞ & CİRO DÖNEM RAPORU" : "GÜN SONU Z RAPORU",
      reportDate: dateLabel,
      isRange: isRange,
      cashTotal: cashAmount,
      cardTotal: cardAmount,
      otherTotal: otherAmount,
      grandTotal: totalAmount,
      saleCount: reportData.total_sales || 0,
      totalItemsSold: totalItems,
      products: reportData.products || [],
      currencyBreakdown: Array.isArray(reportData.cash_vault_breakdown) ? reportData.cash_vault_breakdown : []
    });
  };

  const handlePrintA4Report = () => {
    if (!reportData) return;
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
    const currSym = getCurrencySymbol(baseBrandingOpts.currency);
    const isRange = reportStartDate !== reportEndDate;
    const dateLabel = isRange ? `${formatDateTR(reportStartDate)} — ${formatDateTR(reportEndDate)}` : formatDateTR(reportStartDate);
    const storeTitle = baseBrandingOpts.storeName;

    const paymentsToUse = (!isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0)
      ? reportData.restaurant_payments
      : (reportData.payments || []);

    const getBaseVal = (p: any) => Number(p.base_total_amount ?? p.total_amount) || 0;
    const cashAmount = paymentsToUse
      .filter((p: any) => ['cash', 'nakit'].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
    const cardAmount = paymentsToUse
      .filter((p: any) => ['credit_card', 'card', 'kredi_karti', 'pos'].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
    const grandTotal = (!isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0)
      ? paymentsToUse.reduce((sum: number, p: any) => sum + getBaseVal(p), 0)
      : (reportData.grand_total || paymentsToUse.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0);
    const totalItems = reportData.products?.reduce((sum: number, p: any) => sum + (Number(p.total_quantity) || 0), 0) || 0;

    const vaultRowsHtml = Array.isArray(reportData.cash_vault_breakdown) && reportData.cash_vault_breakdown.length > 0
      ? reportData.cash_vault_breakdown.map((v: any, idx: number) => {
          const vCurr = String(v.currency || baseBrandingOpts.currency || 'TRY').toUpperCase();
          const vSym = getCurrencySymbol(vCurr);
          return `
            <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background-color: #f8fafc;' : ''}">
              <td style="padding: 7px 12px; font-weight: 700; color: #0f172a;">${v.account_name || `${vCurr} Kasa`}</td>
              <td style="padding: 7px 12px; text-align: center; font-weight: 700; color: #475569;">${vCurr}</td>
              <td style="padding: 7px 12px; text-align: center; color: #475569;">${v.tx_count || 0} İşlem</td>
              <td style="padding: 7px 12px; text-align: right; font-weight: 800; color: #059669;">${Number(v.total_amount || 0).toFixed(2)} ${vSym}</td>
              <td style="padding: 7px 12px; text-align: right; font-weight: 700; color: #334155;">${Number(v.base_total_amount ?? v.total_amount ?? 0).toFixed(2)} ${currSym}</td>
            </tr>
          `;
        }).join('')
      : '';

    const hotelRows = isHotelActive ? (reportData.hotel_sales || []).map((s: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background-color: #f8fafc;' : ''}">
        <td style="padding: 8px 12px; font-weight: bold; color: #1e293b; text-align: left;">${idx + 1}. Oda ${s.customer_name?.replace(/Oda\s*/i, '') || s.customer_name}</td>
        <td style="padding: 8px 12px; text-align: left; color: #1e293b; font-size: 13px;">${s.notes || ''}</td>
        <td style="padding: 8px 12px; text-align: center; text-transform: uppercase; font-size: 13px;">${s.payment_method === 'cash' ? 'Nakit' : (s.payment_method === 'credit_card' ? 'Kredi Kartı' : s.payment_method || 'Kredi Kartı')}</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 800; color: #0f172a;">${s.total_amount?.toFixed(2)} ${s.currency === 'TRY' ? '₺' : s.currency}</td>
      </tr>
    `).join('') : '';

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "100px";
    iframe.style.height = "100px";
    iframe.style.border = "none";
    iframe.style.opacity = "0.01";
    iframe.style.zIndex = "-999";
    document.body.appendChild(iframe);

    const productRows = (reportData.products || []).map((p: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background-color: #f8fafc;' : ''}">
        <td style="padding: 8px 12px; font-weight: bold; color: #1e293b; text-align: left;">${idx + 1}. ${p.product_name}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: 700; color: #4f46e5;">${p.total_quantity} Adet</td>
        <td style="padding: 8px 12px; text-align: right; color: #64748b;">${(p.total_revenue / p.total_quantity).toFixed(2)} ${currSym}</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 800; color: #0f172a;">${(p.total_revenue || 0).toFixed(2)} ${currSym}</td>
      </tr>
    `).join('');

    const legalMetaParts = [
      baseBrandingOpts.legalName && baseBrandingOpts.legalName.toLowerCase() !== storeTitle.toLowerCase()
        ? `Resmi Ünvan: ${baseBrandingOpts.legalName}`
        : '',
      baseBrandingOpts.branchName ? `Şube: ${baseBrandingOpts.branchName}` : '',
      baseBrandingOpts.taxOffice || baseBrandingOpts.taxNumber
        ? `V.D. ${baseBrandingOpts.taxOffice || '-'} / VKN: ${baseBrandingOpts.taxNumber || '-'}`
        : '',
      baseBrandingOpts.mersis ? `Mersis: ${baseBrandingOpts.mersis}` : '',
      baseBrandingOpts.storeAddress ? `Adres: ${baseBrandingOpts.storeAddress}` : '',
      baseBrandingOpts.storePhone ? `Tel: ${baseBrandingOpts.storePhone}` : ''
    ].filter(Boolean);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${storeTitle} - ${isRange ? 'Dönem Satış Raporu' : 'Gün Sonu Raporu'}</title>
          <style>
            @media print {
              @page { size: A4 portrait; margin: 12mm; }
              body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.4; margin: 0; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background-color: #f1f5f9; padding: 10px 12px; text-align: left; font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase; border-bottom: 2px solid #cbd5e1; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px;">
            <div>
              <h1 style="font-size: 22px; margin: 0; color: #1e1b4b; font-weight: 900; text-transform: uppercase;">${storeTitle}</h1>
              ${legalMetaParts.length > 0 ? `<p style="margin: 4px 0 0 0; font-size: 11px; font-weight: 600; color: #475569; max-width: 480px;">${legalMetaParts.join(' • ')}</p>` : ''}
              <p style="margin: 6px 0 0 0; font-size: 14px; font-weight: 700; color: #6366f1;">${isRange ? 'DÖNEMLİK SATIŞ & CİRO RAPORU' : 'GÜN SONU Z RAPORU'}</p>
            </div>
            <div style="text-align: right; font-size: 12px; color: #64748b;">
              <p style="margin: 0; font-weight: 800; color: #0f172a; font-size: 13px;">Tarih: ${dateLabel}</p>
              <p style="margin: 3px 0 0 0;">Yazdırma: ${formatDateTimeTR(new Date())}</p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Toplam Ciro</span>
              <p style="font-size: 18px; font-weight: 900; color: #4f46e5; margin: 4px 0 0 0;">${grandTotal.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Nakit Tahsilat</span>
              <p style="font-size: 18px; font-weight: 900; color: #059669; margin: 4px 0 0 0;">${cashAmount.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Kredi Kartı / POS</span>
              <p style="font-size: 18px; font-weight: 900; color: #2563eb; margin: 4px 0 0 0;">${cardAmount.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Toplam Satılan Adet</span>
              <p style="font-size: 18px; font-weight: 900; color: #0f172a; margin: 4px 0 0 0;">${totalItems} Adet</p>
            </div>
          </div>

          ${vaultRowsHtml ? `
          <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 18px 0 5px 0; text-transform: uppercase;">Kasa & Döviz Bazlı Tahsilat Dökümü</h3>
          <table style="margin-bottom: 18px;">
            <thead>
              <tr>
                <th style="width: 34%;">Kasa / Ödeme Kanalı</th>
                <th style="width: 12%; text-align: center;">Para Birimi</th>
                <th style="width: 14%; text-align: center;">İşlem Adedi</th>
                <th style="width: 20%; text-align: right;">Tahsil Edilen</th>
                <th style="width: 20%; text-align: right;">Ana Para Karşılığı</th>
              </tr>
            </thead>
            <tbody>
              ${vaultRowsHtml}
            </tbody>
          </table>
          ` : ''}

          <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 25px 0 5px 0; text-transform: uppercase;">Satılan Ürün Dağılımı ve Gelir Tablosu</h3>
          <table>
            <thead>
              <tr>
                <th style="width: 45%;">Ürün Adı</th>
                <th style="width: 15%; text-align: center;">Satılan Adet</th>
                <th style="width: 20%; text-align: right;">Birim Fiyat (Ort.)</th>
                <th style="width: 20%; text-align: right;">Toplam Tutar</th>
              </tr>
            </thead>
            <tbody>
              ${productRows || '<tr><td colspan="4" style="text-align:center; padding: 20px; color: #94a3b8;">Kayıt bulunamadı.</td></tr>'}
            </tbody>
            <tfoot>
              <tr style="background: #f1f5f9; font-weight: 900; border-top: 2px solid #94a3b8;">
                <td style="padding: 10px 12px;">GENEL TOPLAM</td>
                <td style="padding: 10px 12px; text-align: center; color: #4f46e5;">${totalItems} Adet</td>
                <td style="padding: 10px 12px; text-align: right;">—</td>
                <td style="padding: 10px 12px; text-align: right; color: #4f46e5; font-size: 15px;">${grandTotal.toFixed(2)} ₺</td>
              </tr>
            </tfoot>
          </table>

          ${isHotelActive && reportData.hotel_sales && reportData.hotel_sales.length > 0 ? `
            <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 30px 0 5px 0; text-transform: uppercase;">Otel Oda Satış Detayları</h3>
            <table>
              <thead>
                <tr>
                  <th style="width: 25%;">Oda / Misafir</th>
                  <th style="width: 35%;">Açıklama / Detay</th>
                  <th style="width: 20%; text-align: center;">Ödeme Türü</th>
                  <th style="width: 20%; text-align: right;">Tahsil Edilen Tutar</th>
                </tr>
              </thead>
              <tbody>
                ${hotelRows}
              </tbody>
            </table>
          ` : ''}

          <div style="margin-top: 50px; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; padding-top: 20px; border-top: 1px dashed #cbd5e1;">
            <div>
              <p style="font-weight: 700; margin: 0 0 40px 0;">Kasiyer / Yetkili</p>
              <p style="margin: 0;">İmza: _______________________</p>
            </div>
            <div style="text-align: right;">
              <p style="font-weight: 700; margin: 0 0 40px 0;">Mağaza / İşletme Onayı</p>
              <p style="margin: 0;">İmza: _______________________</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.error("A4 print error:", e);
        }
        setTimeout(() => {
          try { iframe.remove(); } catch (e) {}
        }, 1000);
      }, 400);
    }
  };

  const handlePrintSingleQr = (tableNum: string) => {
    const cleanNum = tableNum.replace(/Masa/gi, '').trim();
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(window.location.origin + "/digital-menu/" + storeId + "/" + cleanNum)}`;
    const storeTitle = branding?.store_name || branding?.name || 'Seçkin Restoran';
    
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "100px";
    iframe.style.height = "100px";
    iframe.style.border = "none";
    iframe.style.opacity = "0.01";
    iframe.style.zIndex = "-999";
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Masa ${cleanNum} QR Kodu</title>
            <style>
              @media print {
                @page { margin: 0; size: auto; }
                html, body { background: white !important; color: black !important; margin: 0 !important; width: 100% !important; visibility: visible !important; }
              }
              body { 
                font-family: system-ui, -apple-system, sans-serif; 
                display: flex; 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                text-align: center; 
                padding: 40px; 
                color: #0f172a; 
                background: white;
              }
              .card { 
                border: 3px solid #e2e8f0; 
                border-radius: 24px; 
                padding: 40px; 
                max-width: 320px; 
                box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); 
                display: flex;
                flex-direction: column;
                align-items: center;
              }
              .logo { 
                font-size: 18px;
                font-weight: 800;
                color: #0f172a;
                text-transform: uppercase;
                margin-bottom: 4px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 280px;
              }
              h2 { 
                font-size: 32px; 
                font-weight: 900; 
                color: #e11d48;
                margin: 6px 0; 
                text-transform: uppercase; 
                letter-spacing: -0.5px; 
              }
              p.menu-sub { 
                font-size: 12px; 
                color: #64748b; 
                margin: 0 0 20px 0; 
                font-weight: 700; 
                letter-spacing: 1.5px;
              }
              .qr-container {
                background: #f8fafc;
                padding: 16px;
                border-radius: 20px;
                border: 1px solid #e2e8f0;
                margin-bottom: 20px;
              }
              .qr-container img { 
                width: 200px; 
                height: 200px; 
                display: block;
              }
              p.instructions {
                font-size: 12px;
                color: #475569;
                font-weight: 600;
                line-height: 1.4;
                margin: 0 0 16px 0;
                max-width: 240px;
              }
              .footer { 
                font-size: 9px; 
                color: #94a3b8; 
                text-transform: uppercase; 
                font-weight: 800; 
                letter-spacing: 1px; 
              }
            </style>
          </head>
          <body>
            <div class="card">
              <div class="logo">${storeTitle}</div>
              <h2>MASA ${cleanNum}</h2>
              <p class="menu-sub">DİJİTAL MENÜ</p>
              <div class="qr-container">
                <img src="${qrUrl}" alt="Masa ${cleanNum}" />
              </div>
              <p class="instructions">
                ${lang === 'tr' ? 'Menüyü incelemek ve sipariş vermek için QR kodu cep telefonunuzla taratın.' : 'Scan the QR code with your phone to view menu and order.'}
              </p>
              <div class="footer">POWERED BY LOOKPRICE</div>
            </div>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.error("Print error:", e);
        }
        setTimeout(() => {
          try { iframe.remove(); } catch (e) {}
        }, 1000);
      }, 500);
    }
  };

  const handlePrintAllQrs = () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "100px";
    iframe.style.height = "100px";
    iframe.style.border = "none";
    iframe.style.opacity = "0.01";
    iframe.style.zIndex = "-999";
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      
      const tablesHtml = allTables.map((table) => {
        const cleanNum = table.table_number.replace(/Masa/gi, '').trim();
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(window.location.origin + "/digital-menu/" + storeId + "/" + cleanNum)}`;
        return `
          <div class="qr-card">
            <div class="logo-text">${branding?.store_name || branding?.name || 'Seçkin Restoran'}</div>
            <div class="table-title">MASA ${cleanNum}</div>
            <div class="subtitle">DİJİTAL MENÜ</div>
            <div class="qr-container">
              <img src="${qrUrl}" alt="Masa ${cleanNum}" />
            </div>
            <div class="instructions">
              ${lang === 'tr' ? 'Menüyü incelemek ve sipariş vermek için QR kodu cep telefonunuzla taratın.' : 'Scan the QR code with your phone to view menu and order.'}
            </div>
            <div class="footer-powered">POWERED BY LOOKPRICE</div>
          </div>
        `;
      }).join('');

      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Tüm Masalar QR Kodları</title>
            <style>
              @media print {
                @page { margin: 0; size: auto; }
                html, body {
                  margin: 0;
                  padding: 0;
                  background: white;
                  visibility: visible !important;
                }
                .page {
                  page-break-after: always;
                }
              }
              body { 
                font-family: system-ui, -apple-system, sans-serif; 
                background-color: #f8fafc;
                margin: 0;
                padding: 20px;
                display: flex;
                flex-wrap: wrap;
                gap: 24px;
                justify-content: center;
              }
              .qr-card { 
                background: white;
                border: 3px solid #e2e8f0; 
                border-radius: 20px; 
                padding: 30px; 
                width: 280px; 
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
                text-align: center;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: space-between;
                box-sizing: border-box;
                page-break-inside: avoid;
              }
              .logo-text { 
                font-size: 16px;
                font-weight: 800;
                color: #0f172a;
                text-transform: uppercase;
                margin-bottom: 4px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 240px;
              }
              .table-title { 
                font-size: 26px; 
                font-weight: 900; 
                color: #e11d48;
                margin: 4px 0;
                letter-spacing: -0.5px; 
              }
              .subtitle {
                font-size: 11px;
                font-weight: 700;
                color: #64748b;
                letter-spacing: 1.5px;
                text-transform: uppercase;
                margin-bottom: 12px;
              }
              .qr-container { 
                background-color: #f8fafc;
                padding: 12px;
                border-radius: 16px;
                border: 1px solid #f1f5f9;
                margin-bottom: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
              }
              .qr-container img {
                width: 180px; 
                height: 180px; 
                display: block;
              }
              .instructions { 
                font-size: 11px; 
                color: #475569; 
                margin: 0 0 12px 0; 
                font-weight: 600; 
                line-height: 1.4;
                max-width: 220px;
              }
              .footer-powered { 
                font-size: 8px; 
                color: #94a3b8; 
                text-transform: uppercase; 
                font-weight: 800; 
                letter-spacing: 1px; 
              }
            </style>
          </head>
          <body>
            ${tablesHtml}
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.error("Print error:", e);
        }
        setTimeout(() => {
          try { iframe.remove(); } catch (e) {}
        }, 1000);
      }, 600);
    }
  };

  const handleSaveTableCount = async () => {
    if (newTableCount < 1 || newTableCount > 200) {
      toast.error(lang === 'tr' ? "Lütfen 1 ile 200 arasında bir masa sayısı girin." : "Please enter a table count between 1 and 200.");
      return;
    }
    setSavingTableCount(true);
    try {
      const updatedBranding = {
        ...(branding || {}),
        page_layout_settings: {
          ...(branding?.page_layout_settings || {}),
          table_count: newTableCount
        }
      };
      await api.updateBranding(updatedBranding, storeId);
      toast.success(lang === 'tr' ? "Masa sayısı başarıyla güncellendi." : "Table count updated successfully.");
      
      // Refresh the table list from server
      const tablesRes = await api.getRestaurantTables(storeId!);
      if (Array.isArray(tablesRes)) {
        setAllTables(tablesRes);
        setTablesRefreshTrigger(prev => prev + 1);
      }
    } catch (err) {
      console.error("Error updating table count:", err);
      toast.error(lang === 'tr' ? "Masa sayısı güncellenirken hata oluştu." : "Error updating table count.");
    } finally {
      setSavingTableCount(false);
    }
  };

  const handlePrintQr = () => {
    handlePrintSingleQr(singleQrTable);
  };

  useEffect(() => {
    const checkBridge = async () => {
      try {
        const bridgeIp = branding?.pos_bridge_ip || '127.0.0.1';
        const bridgePort = branding?.pos_bridge_port || '1616';
        const [cloudStatus, localHealthRes] = await Promise.all([
          storeId ? api.getPosBridgeStatus(storeId).catch(() => null) : Promise.resolve(null),
          fetch(`http://${bridgeIp}:${bridgePort}/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(1200)
          }).then(async (r) => (r.ok ? await r.json().catch(() => ({ ok: true })) : null)).catch(() => null)
        ]);

        const agentOnline = Boolean(cloudStatus?.agent?.online || localHealthRes?.ok);
        setBridgeHealth(cloudStatus?.agent ? {
          ...cloudStatus.agent,
          online: agentOnline,
          simulated: Boolean(branding?.pos_bridge_settings?.allow_simulation && !agentOnline)
        } : (localHealthRes?.ok ? {
          online: true,
          pcMode: true,
          paperOk: true,
          transport: 'local_http'
        } : null));
        setBridgeDetected(agentOnline);
      } catch (e) {
        setBridgeDetected(false);
        setBridgeHealth(null);
      }
    };

    if (branding?.pos_bridge_enabled || branding?.fiscal_active) {
      checkBridge();
      const interval = setInterval(checkBridge, 10000);
      return () => clearInterval(interval);
    } else {
      setBridgeDetected(null);
      setBridgeHealth(null);
    }
  }, [storeId, branding?.pos_bridge_enabled, branding?.fiscal_active, branding?.pos_bridge_ip, branding?.pos_bridge_port, branding?.pos_bridge_settings?.allow_simulation]);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const searchSeqRef = useRef(0);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);

  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    const fetchAllProducts = async () => {
      setLoading(true);
      try {
        const res = await api.getProducts("", storeId, includeBranchCatalog, true, 150);
        const products = Array.isArray(res) ? res : [];
        setSearchResults(products);
        setAllProducts(products);
      } catch (error) {
        console.error("Fetch all products error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAllProducts();
  }, [storeId, includeBranchCatalog]);

  const executeImmediateSearch = async (rawTerm: string): Promise<any[]> => {
    const trimmed = rawTerm.trim();
    if (!trimmed) return filteredProducts;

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
    const trimmed = searchTerm.trim();
    const seq = ++searchSeqRef.current;

    const fetchProducts = async () => {
      if (trimmed.length > 0) {
        // Check if scanned value is a table QR code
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

          // If exact barcode match, add to cart immediately
          const exactMatch = (allProducts.length > 0 ? allProducts : products).find(
            (p: any) => p.barcode && p.barcode.toString().trim() === trimmed
          ) || products.find(
            (p: any) => p.barcode && p.barcode.toString().trim() === trimmed
          );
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
        if (selectedCategory === "all" && selectedSubCategory === "all") {
          if (allProducts.length > 0) {
            setSearchResults(allProducts);
          } else {
            try {
              const res = await api.getProducts("", storeId, includeBranchCatalog, true, 150);
              if (seq !== searchSeqRef.current) return;
              const products = Array.isArray(res) ? res : [];
              setSearchResults(products);
              setAllProducts(products);
            } catch (error) {
              console.error("Fetch products reset error:", error);
            }
          }
        }
      }
    };

    const delayDebounceFn = setTimeout(fetchProducts, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, storeId, includeBranchCatalog, selectedCategory, selectedSubCategory]);

  useEffect(() => {
    const fetchCategoryProducts = async () => {
      if (searchTerm.trim().length > 0) return;

      setLoading(true);
      try {
        const catFilter = selectedCategory === "all" ? undefined : selectedCategory;
        const subCatFilter = selectedSubCategory === "all" ? undefined : selectedSubCategory;
        const res = await api.getProducts("", storeId, includeBranchCatalog, true, 150, catFilter, subCatFilter);
        const products = Array.isArray(res) ? res : [];
        setSearchResults(products);
      } catch (error) {
        console.error("Fetch products for category error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategoryProducts();
  }, [selectedCategory, selectedSubCategory, storeId, includeBranchCatalog, searchTerm]);

  const getExchangeRate = (currency: string) => {
    const conv = computeCurrencyConversion({
      baseAmount: 1,
      baseCurrency,
      paymentCurrency: currency,
      rates: branding?.currency_rates,
    });
    return conv.defaultDisplayRate;
  };

  // Load Store Financial Accounts (Cash Boxes / Döviz Kasaları) for FastPOS
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    const loadAccounts = async () => {
      try {
        const res = await api.getFinancialAccounts(storeId);
        const list = Array.isArray(res) ? res : (Array.isArray(res?.accounts) ? res.accounts : []);
        if (active) setStoreFinancialAccounts(list);
      } catch (e) {
        console.warn("Could not load store financial accounts for FastPOS:", e);
      }
    };
    loadAccounts();
    return () => { active = false; };
  }, [storeId]);

  const cashAccounts = storeFinancialAccounts.filter(
    (a) => String(a.account_type || '').toLowerCase() === 'cash'
  );

  // Always offer store's base currency + core POS currencies (TRY, USD, EUR, GBP) + any extra cash box currency
  const availableCashCurrencies = Array.from(
    new Set([
      baseCurrency,
      ...CORE_POS_CURRENCIES,
      ...cashAccounts.map((a) => normalizeCurrencyCode(a.currency || baseCurrency)).filter(Boolean)
    ])
  );

  const matchingCashAccounts = cashAccounts.filter(
    (a) => normalizeCurrencyCode(a.currency || baseCurrency) === normalizeCurrencyCode(paymentCurrency)
  );

  // Only force baseCurrency back for Room transfers; both Cash and Credit Card support multi-currency collection
  useEffect(() => {
    if (paymentMethod === 'room' && paymentCurrency !== baseCurrency) {
      setPaymentCurrency(baseCurrency);
    }
  }, [paymentMethod, baseCurrency, paymentCurrency]);

  // Auto-select matching cash account when paymentCurrency or cashAccounts change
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

  // Reset per-transaction exchange rate override when cart becomes empty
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

  const handleProductClick = (product: any) => {
    const pHasVars = !!product.has_variants || (Array.isArray(product.variants) && product.variants.length > 0);
    if (pHasVars && Array.isArray(product.variants) && product.variants.length > 0) {
      setVariantModalProduct(product);
    } else {
      addToCart(product);
    }
  };

  const addToCart = (product: any, selectedVariant?: any) => {
    setCart(prev => {
      const variantName = selectedVariant ? selectedVariant.name : null;
      const existingIndex = prev.findIndex(item => 
        item.id === product.id && 
        ((!item.selectedVariant && !variantName) || (item.selectedVariant && item.selectedVariant.name === variantName))
      );

      const hasHappyHourPrice = isHappyHourActive && product.price_2 && parseFloat(product.price_2.toString()) > 0;
      const baseProductPrice = hasHappyHourPrice ? product.price_2 : product.price;

      const rawPrice = selectedVariant && selectedVariant.price && parseFloat(selectedVariant.price) > 0 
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
          idx === existingIndex 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      
      const displayName = selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name;

      return [...prev, { 
        ...product, 
        name: displayName,
        base_name: product.name,
        quantity: 1,
        price: convertedPrice,
        currency: branding?.default_currency || 'TRY',
        selectedVariant: selectedVariant || null,
        selected_variant_name: selectedVariant ? selectedVariant.name : null,
        selected_variant_id: selectedVariant ? selectedVariant.id : null,
        variant_id: selectedVariant ? (selectedVariant.id || selectedVariant.name) : null,
        variant_name: selectedVariant ? selectedVariant.name : null,
        variant_recipe_items: selectedVariant ? selectedVariant.recipe_items : null
      }];
    });
    setSearchTerm("");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, idx) => idx !== index));
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        const newQty = Math.max(1, Math.round((Number(item.quantity || 1) + delta) * 1000) / 1000);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const setQuantity = (index: number, newQty: number) => {
    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        const clamped = Math.max(0.01, Math.round((Number(newQty) || 1) * 1000) / 1000);
        return { ...item, quantity: clamped };
      }
      return item;
    }));
  };

  const saveQuickKeysConfig = async (nextKeys: PosQuickKey[], nextPlacement: QuickKeysPlacement) => {
    lastQuickKeysLocalSaveRef.current = Date.now();
    setQuickKeys(nextKeys);
    setQuickKeysPlacement(nextPlacement);
    if (branding && typeof branding === "object") {
      branding.pos_quick_keys = nextKeys;
      branding.pos_quick_keys_position = nextPlacement;
    }
    try {
      localStorage.setItem(`pos_quick_keys_${storeId || 'default'}`, JSON.stringify(nextKeys));
      localStorage.setItem(`pos_quick_keys_pos_${storeId || 'default'}`, nextPlacement);
    } catch {}
    if (storeId) {
      try {
        await api.updateBranding({
          pos_quick_keys: nextKeys,
          pos_quick_keys_position: nextPlacement
        }, storeId);
      } catch (err) {
        console.error("Failed to persist pos_quick_keys:", err);
        toast.error(lang === 'tr' ? "Hızlı tuş ayarları sunucuya kaydedilemedi." : "Failed to save quick keys to server.");
      }
    }
  };

  const addQuickKeyItemWithPrice = (key: PosQuickKey, resolvedPrice: number) => {
    const linkedProduct = key.productId
      ? allProducts.find((p) => Number(p.id) === Number(key.productId))
      : null;

    const resolvedTax = Number(key.tax_rate ?? linkedProduct?.tax_rate ?? branding?.default_tax_rate ?? 20);
    const formattedPrice = (Number(resolvedPrice) || 0).toFixed(2);
    setCart(prev => {
      if (!key.askPrice) {
        const existingIdx = prev.findIndex(
          item => item.quick_key_id === key.id && String(item.price) === formattedPrice && Number(item.tax_rate) === resolvedTax
        );
        if (existingIdx > -1) {
          return prev.map((it, idx) => idx === existingIdx ? { ...it, quantity: Number(it.quantity || 1) + 1 } : it);
        }
      }
      return [
        ...prev,
        {
          id: linkedProduct ? Number(linkedProduct.id) : null,
          quick_key_id: key.id,
          cart_item_id: `qk_${key.id}_${key.askPrice ? Date.now() : 'fixed'}`,
          name: key.label,
          base_name: key.label,
          quantity: 1,
          price: formattedPrice,
          tax_rate: resolvedTax,
          currency: branding?.default_currency || 'TRY',
          barcode: linkedProduct?.barcode || '',
        }
      ];
    });
  };

  const handleTriggerQuickKey = (key: PosQuickKey) => {
    if (key.askPrice) {
      setNumpadConfig({
        title: key.label,
        subtitle: lang === 'tr' ? `Açık ürün tutarını girin (KDV %${key.tax_rate})` : `Enter amount (VAT %${key.tax_rate})`,
        initialValue: "0",
        allowDecimal: true,
        unitSuffix: "₺",
        onConfirm: (val) => {
          const parsed = parseFloat(val);
          if (!Number.isNaN(parsed) && parsed > 0) {
            addQuickKeyItemWithPrice(key, parsed);
          } else {
            toast.warning(lang === 'tr' ? "Geçerli bir tutar giriniz." : "Please enter a valid amount.");
          }
        }
      });
      return;
    }
    addQuickKeyItemWithPrice(key, Number(key.price || 0));
  };

  const persistParkedCarts = (nextList: ParkedCartEntry[]) => {
    setParkedCarts(nextList);
    try {
      localStorage.setItem(`pos_parked_carts_${storeId || 'default'}`, JSON.stringify(nextList));
    } catch {}
    if (storeId) {
      api.updateBranding({ pos_parked_carts: nextList }, storeId).catch(() => {});
    }
  };

  const handleParkCurrentCart = () => {
    if (cart.length === 0) return;
    const idxNum = parkedCarts.length + 1;
    const nowIso = new Date().toISOString();
    const labelPrefix = selectedTable ? `${selectedTable}` : (lang === 'tr' ? `Müşteri #${idxNum}` : `Customer #${idxNum}`);
    const entry: ParkedCartEntry = {
      id: `park_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: labelPrefix,
      parkedAt: nowIso,
      items: cart,
      total: cart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * item.quantity), 0),
      paymentMethod,
      tableName: selectedTable
    };
    const nextList = [entry, ...parkedCarts];
    persistParkedCarts(nextList);
    setCart([]);
    setSelectedTable(null);
    setActiveSaleId(null);
    toast.success(lang === 'tr' ? `Sepet "${entry.label}" olarak beklemeye alındı.` : `Cart parked as "${entry.label}".`);
  };

  const handleRestoreParkedCart = (entry: ParkedCartEntry, swapCurrent: boolean) => {
    let remaining = parkedCarts.filter((c) => c.id !== entry.id);
    if (swapCurrent && cart.length > 0) {
      const swapEntry: ParkedCartEntry = {
        id: `park_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: selectedTable ? `${selectedTable}` : (lang === 'tr' ? `Müşteri #${remaining.length + 1}` : `Customer #${remaining.length + 1}`),
        parkedAt: new Date().toISOString(),
        items: cart,
        total: cart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * item.quantity), 0),
        paymentMethod,
        tableName: selectedTable
      };
      remaining = [swapEntry, ...remaining];
    }
    persistParkedCarts(remaining);
    setCart(entry.items || []);
    if (entry.paymentMethod) setPaymentMethod(entry.paymentMethod);
    if (entry.tableName) {
      setSelectedTable(entry.tableName);
    } else if (isCafeRestaurant) {
      setSelectedTable(lang === 'tr' ? 'Tezgah / Hızlı' : 'Counter');
    }
    setShowParkedModal(false);
    toast.success(lang === 'tr' ? `"${entry.label}" sepete geri yüklendi.` : `Restored "${entry.label}".`);
  };

  const handleMergeParkedCart = (entry: ParkedCartEntry) => {
    setCart(prev => [...prev, ...(entry.items || [])]);
    persistParkedCarts(parkedCarts.filter((c) => c.id !== entry.id));
    setShowParkedModal(false);
    toast.success(lang === 'tr' ? `"${entry.label}" aktif sepetle birleştirildi.` : `Merged "${entry.label}".`);
  };

  const handleDeleteParkedCart = (id: string) => {
    persistParkedCarts(parkedCarts.filter((c) => c.id !== id));
  };

  const handleRenameParkedCart = (id: string, newLabel: string) => {
    persistParkedCarts(parkedCarts.map((c) => c.id === id ? { ...c, label: newLabel } : c));
  };

  const handleToggleTouchNumpad = () => {
    const next = !touchNumpadEnabled;
    setTouchNumpadEnabled(next);
    try {
      localStorage.setItem(`pos_touch_numpad_${storeId || 'default'}`, JSON.stringify(next));
    } catch {}
    toast.info(next
      ? (lang === 'tr' ? "Dokunmatik POS Numpad aktif edildi." : "Touch POS Numpad enabled.")
      : (lang === 'tr' ? "Dokunmatik Numpad otomatik açılımı kapatıldı." : "Touch POS Numpad auto-open disabled.")
    );
  };

  const updatePrice = (index: number, newPrice: string) => {
    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { ...item, price: newPrice };
      }
      return item;
    }));
  };

  const markAsIkram = (index: number) => {
    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { 
          ...item, 
          price: "0", 
          note: item.note ? (item.note.includes('İkram') ? item.note : `${item.note} - İkram`) : 'İkram'
        };
      }
      return item;
    }));
  };

  const markCartAsIkram = () => {
    setCart(prev => prev.map((item) => ({
      ...item,
      price: "0",
      note: item.note ? (item.note.includes('İkram') ? item.note : `${item.note} - İkram`) : 'İkram'
    })));
  };

  const updateNote = (index: number, note: string) => {
    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { ...item, note };
      }
      return item;
    }));
  };

  const total = cart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * item.quantity), 0);
  const activeConversion = computeCurrencyConversion({
    baseAmount: total,
    baseCurrency,
    paymentCurrency: (paymentMethod === 'cash' || paymentMethod === 'credit_card') ? paymentCurrency : baseCurrency,
    rates: branding?.currency_rates,
    customDisplayRate: customExchangeRates[paymentCurrency],
  });
  const defaultPaymentRate = activeConversion.defaultDisplayRate;
  const activePaymentRate = activeConversion.activeDisplayRate;
  const netPaymentAmount = activeConversion.convertedAmount;

  const getCardOkcMode = (): 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card' => {
    const settings = branding?.pos_bridge_settings || {};
    if (settings.card_okc_mode) return settings.card_okc_mode;
    return settings.fiscal_on_card === false ? 'no_fiscal_on_card' : 'integrated_eft_pos';
  };

  const shouldExecuteOkcForPayments = (paymentsList: Array<{ method: string; amount: number }>) => {
    const fiscalOn = Boolean(branding?.fiscal_active || branding?.pos_bridge_enabled);
    if (!fiscalOn) return false;

    if (isCafeRestaurant) {
      if (horecaCloseMode === 'thermal_only') return false;
      if (horecaCloseMode === 'optional_ask' && !sendFiscalOnClose) return false;
    }

    const settings = branding?.pos_bridge_settings || {};
    const cardMode = getCardOkcMode();
    const hasCard = paymentsList.some(p => p.method === 'credit_card' || p.method === 'card');
    const hasCash = paymentsList.some(p => p.method === 'cash');

    if (hasCard && cardMode !== 'no_fiscal_on_card') return true;
    if (hasCash && settings.fiscal_on_cash !== false) return true;
    return false;
  };

  const runOkcTransaction = async ({
    clientTxId: existingTxId,
    command,
    items,
    payments,
    totalAmount,
    tableNumber = null,
    saleId = null,
    onFiscalApproved
  }: {
    clientTxId?: string;
    command: 'SALE' | 'PARTIAL_PAYMENT';
    items: any[];
    payments: Array<{ method: string; amount: number }>;
    totalAmount: number;
    tableNumber?: string | null;
    saleId?: number | null;
    onFiscalApproved: (fiscal: any, txId: string) => Promise<void>;
  }): Promise<boolean> => {
    const txId = existingTxId || `lp-${storeId || 0}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (!shouldExecuteOkcForPayments(payments)) {
      await onFiscalApproved(null, txId);
      return true;
    }

    const cardMode = getCardOkcMode();
    const settings = branding?.pos_bridge_settings || {};
    const effectivePayments = payments
      .filter((p) => {
        const isCard = p.method === 'credit_card' || p.method === 'card';
        if (isCard && cardMode === 'no_fiscal_on_card') return false;
        if (!isCard && settings.fiscal_on_cash === false) return false;
        return true;
      })
      .map((p) => {
        const isCard = p.method === 'credit_card' || p.method === 'card';
        return {
          ...p,
          ...(isCard ? { fiscalOnly: cardMode === 'fiscal_only_external_card' } : {})
        };
      });

    if (effectivePayments.length === 0) {
      await onFiscalApproved(null, txId);
      return true;
    }

    const okcTotalAmount = Number(
      effectivePayments.reduce((s, p) => s + Number(p.amount || 0), 0).toFixed(2)
    ) || totalAmount;

    const departments = normalizeDepartments(branding?.fiscal_departments);
    const mappedItems = (items || []).map((item: any) => {
      const vatRate = item.tax_rate !== undefined && item.tax_rate !== null
        ? Number(item.tax_rate)
        : Number(branding?.default_tax_rate ?? 20);
      const dept = resolveDepartmentForTaxRate(vatRate, departments, item.category || item.name);
      return {
        name: item.note ? `${item.name} (${item.note})` : item.name,
        quantity: Number(item.quantity || 1),
        price: parseFloat(item.price) || 0,
        tax_rate: dept.vatRate,
        deptId: dept.dept,
        barcode: item.barcode || ''
      };
    });

    const hasCardInOkc = effectivePayments.some(p => p.method === 'credit_card' || p.method === 'card');
    setPosErrorCode(null);
    setPosStatus('waiting');
    setPosMessage(
      hasCardInOkc
        ? (cardMode === 'fiscal_only_external_card'
            ? (lang === 'tr'
                ? `Harici Banka POS tahsilatı — ÖKC cihazı sadece yazarkasa olarak (${okcTotalAmount.toFixed(2)} TL) Kredi Kartlı mali fiş kesiyor (kart beklenmiyor)...`
                : `External Bank POS mode — Printing fiscal receipt on cash register without card prompt (${okcTotalAmount.toFixed(2)})...`)
            : (lang === 'tr'
                ? `ÖKC cihazına ${okcTotalAmount.toFixed(2)} TL tutar gönderildi. Kartı cihaza okutun / şifre bekleniyor...`
                : `Sent ${okcTotalAmount.toFixed(2)} to POS terminal. Please tap/insert card...`))
        : (lang === 'tr'
            ? `ÖKC mali fiş kesiliyor (${okcTotalAmount.toFixed(2)} TL)...`
            : `Printing fiscal receipt (${okcTotalAmount.toFixed(2)})...`)
    );

    const payload = {
      command,
      clientTxId: txId,
      items: mappedItems,
      payments: effectivePayments,
      totalAmount: okcTotalAmount,
      cardMode,
      currency: branding?.default_currency || 'TRY',
      tableNumber,
      saleId,
      simulate: Boolean(branding?.pos_bridge_settings?.allow_simulation),
      deviceIp: branding?.fiscal_ip || '127.0.0.1',
      devicePort: Number(branding?.fiscal_port || 4444),
      timeoutMs: 25000
    };

    let bridgeRes = await api.sendPosBridgeCommand(payload, storeId);

    // Fallback to direct localhost HTTP Edge Agent if cloud relay unreachable
    if ((!bridgeRes || bridgeRes.error_code === 'BRIDGE_OFFLINE') && !branding?.pos_bridge_settings?.allow_simulation) {
      const bridgeIp = branding?.pos_bridge_ip || '127.0.0.1';
      const bridgePort = branding?.pos_bridge_port || '1616';
      try {
        const localRes = await fetch(`http://${bridgeIp}:${bridgePort}/pos/sale`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            amount: okcTotalAmount,
            ip: branding?.fiscal_ip,
            port: Number(branding?.fiscal_port || 4444),
            brand: branding?.fiscal_brand,
            terminalId: branding?.fiscal_terminal_id
          }),
          signal: AbortSignal.timeout(15000)
        });
        if (localRes.ok) {
          const localData = await localRes.json();
          if (localData?.success || localData?.status === 'approved') {
            bridgeRes = {
              success: true,
              fiscal: localData.fiscal || {
                success: true,
                receiptNo: localData.receiptNo,
                zNo: localData.zNo,
                ekuNo: localData.ekuNo,
                authCode: localData.authCode,
                brand: branding?.fiscal_brand || 'Hugin T300',
                terminal: branding?.fiscal_terminal_id || 'LOCAL',
                clientTxId: txId
              }
            };
          } else {
            bridgeRes = localData;
          }
        }
      } catch {
        // Keep original bridgeRes error
      }
    }

    if (!bridgeRes || bridgeRes.success !== true) {
      const errCode = bridgeRes?.error_code || 'OKC_CONNECTION_ERROR';
      const errMsg = bridgeRes?.message || bridgeRes?.error || (isCafeRestaurant
        ? (lang === 'tr' ? 'ÖKC cihazından onay alınamadı. Adisyon açık bırakıldı.' : 'POS terminal did not approve. Order kept open.')
        : (lang === 'tr' ? 'ÖKC cihazından onay alınamadı. Sepet korundu.' : 'POS terminal did not approve. Cart kept open.'));
      setPendingPosRecovery({
        clientTxId: txId,
        commandPayload: { command, items, payments, totalAmount, tableNumber, saleId },
        onFiscalApproved
      });
      setPosErrorCode(errCode);
      setPosStatus('failed');
      setPosMessage(errMsg);
      return false;
    }

    setPendingPosRecovery(null);
    setPosErrorCode(null);
    setPosStatus('approved');
    setPosMessage(
      lang === 'tr'
        ? `Mali Onay Alındı! Fiş No: ${bridgeRes?.fiscal?.receiptNo || 'OK'}`
        : `Fiscal Approved! Receipt: ${bridgeRes?.fiscal?.receiptNo || 'OK'}`
    );
    await new Promise(resolve => setTimeout(resolve, 450));

    await onFiscalApproved(bridgeRes.fiscal, txId);
    setPosStatus('idle');
    return true;
  };

  const handleRetryPosTx = async () => {
    if (!pendingPosRecovery) return;
    setCompleting(true);
    try {
      await runOkcTransaction({
        clientTxId: pendingPosRecovery.clientTxId,
        ...pendingPosRecovery.commandPayload,
        onFiscalApproved: pendingPosRecovery.onFiscalApproved
      });
    } catch (err: any) {
      toast.error(err?.message || "Tekrar deneme başarısız.");
    } finally {
      setCompleting(false);
    }
  };

  const handleQueryLastPosTx = async () => {
    if (!pendingPosRecovery) return;
    setCompleting(true);
    setPosStatus('waiting');
    setPosMessage(lang === 'tr' ? "Son işlem ÖKC cihazından sorgulanıyor (LAST_TX)..." : "Querying last transaction from POS (LAST_TX)...");
    try {
      const res = await api.sendPosBridgeCommand({
        command: 'LAST_TX',
        clientTxId: pendingPosRecovery.clientTxId,
        deviceIp: branding?.fiscal_ip || '127.0.0.1',
        devicePort: Number(branding?.fiscal_port || 4444),
        timeoutMs: 15000
      }, storeId);

      if (res?.success && res?.fiscal) {
        setPosStatus('approved');
        setPosMessage(lang === 'tr' ? `Son İşlem Kurtarıldı! Fiş No: ${res.fiscal.receiptNo}` : `Transaction Recovered! Receipt: ${res.fiscal.receiptNo}`);
        const recovery = pendingPosRecovery;
        setPendingPosRecovery(null);
        await new Promise(resolve => setTimeout(resolve, 450));
        await recovery.onFiscalApproved(res.fiscal, recovery.clientTxId);
        setPosStatus('idle');
      } else {
        setPosErrorCode(res?.error_code || 'LAST_TX_NOT_FOUND');
        setPosStatus('failed');
        setPosMessage(res?.message || (lang === 'tr' ? "ÖKC cihazında tamamlanmış bir fiş bulunamadı. Güvenle tekrar deneyebilirsiniz." : "No completed fiscal receipt found on POS."));
      }
    } catch (err: any) {
      setPosStatus('failed');
      setPosMessage(err?.message || "Son işlem sorgulaması başarısız.");
    } finally {
      setCompleting(false);
    }
  };

  const processFinalizeSale = async () => {
    if (cart.length === 0) return;

    if (paymentMethod === 'room') {
      setShowRoomTransferModal(true);
      return;
    }

    if (!isOnline) {
      const pendingSale = {
        id: Date.now(),
        items: cart,
        total,
        paymentMethod,
        customerName: selectedTable || 'Hızlı Satış',
        notes: getFinalNote(selectedTable ? `${selectedTable} Satışı` : 'Hızlı POS Modu'),
        timestamp: new Date().toISOString()
      };
      const pendingSalesList = JSON.parse(localStorage.getItem(`pendingSales_${storeId}`) || '[]');
      localStorage.setItem(`pendingSales_${storeId}`, JSON.stringify([...pendingSalesList, pendingSale]));
      toast.info(lang === 'tr' ? "İnternet bağlantısı yok, satış yerel olarak kaydedildi." : "No internet connection, sale saved locally.");
      setCart([]);
      setSelectedTable(null);
      if (onSaleComplete) onSaleComplete();
      setCompleting(false);
      return;
    }

    try {
      setCompleting(true);
      const snapshotCart = cart.map(item => ({
        ...item,
        name: item.note ? `${item.name} (${item.note})` : item.name,
        price: parseFloat(item.price) || 0
      }));

      const isMultiCurrMethod = paymentMethod === 'cash' || paymentMethod === 'credit_card';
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
      const activeCashAcc = paymentMethod === 'cash'
        ? matchingCashAccounts.find((a) => a.id === selectedCashAccountId) || matchingCashAccounts[0] || null
        : null;
      const formattedRateQuote = `1 ${saleConv.quoteLeftCode}=${saleConv.activeDisplayRate.toFixed(2)} ${saleConv.quoteRightCode}`;
      const receiptPayLabel = paymentMethod === 'cash'
        ? (effectivePayCurrency !== baseCurrency
            ? `NAKİT (${effectivePayAmount.toFixed(2)} ${getCurrencySymbol(effectivePayCurrency)} · ${formattedRateQuote})`
            : 'NAKİT')
        : (paymentMethod === 'credit_card'
            ? (effectivePayCurrency !== baseCurrency
                ? `KREDİ KARTI (${effectivePayAmount.toFixed(2)} ${getCurrencySymbol(effectivePayCurrency)} · ${formattedRateQuote})`
                : 'KREDİ KARTI')
            : 'SİPARİŞ');

      await runOkcTransaction({
        command: 'SALE',
        items: snapshotCart,
        payments: [{ method: paymentMethod, amount: total }],
        totalAmount: total,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          if (activeSaleId !== null) {
            const res = await api.completeSale(activeSaleId, {
              paymentMethod,
              paymentCurrency: effectivePayCurrency,
              paymentExchangeRate: effectivePayRate,
              paymentAmount: effectivePayAmount,
              financialAccountId: activeCashAcc?.id || null,
              financialAccountName: activeCashAcc?.account_name || null,
              clientTxId,
              fiscal: fiscalResult,
              items: snapshotCart.map(item => ({
                product_id: item.id,
                product_name: item.name,
                unit_price: item.price,
                quantity: item.quantity
              }))
            }, storeId);

            if (!res?.success) {
              throw new Error(res?.error || "Adisyon kapatılamadı.");
            }
            if (shouldPrintThermalAfterClose(res.fiscal || fiscalResult)) {
              handlePrintReceipt({
                saleId: activeSaleId,
                items: snapshotCart.map(it => ({ name: it.name, quantity: it.quantity, price: it.price })),
                totalAmount: total,
                paymentMethod: receiptPayLabel,
                tableNo: selectedTable || "Hızlı Kasa",
                fiscalInfo: res.fiscal || fiscalResult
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
            const res = await api.createPosSale({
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
              customerName: selectedTable || 'Hızlı Satış',
              notes: getFinalNote(selectedTable ? `${selectedTable} Satışı` : 'Hızlı POS Modu'),
              currency: baseCurrency,
              exchangeRate: 1
            }, storeId);

            if (!res?.success) {
              throw new Error(res?.error || "Satış kaydedilemedi.");
            }
            if (shouldPrintThermalAfterClose(res.fiscal || fiscalResult)) {
              handlePrintReceipt({
                saleId: res.saleId,
                items: snapshotCart.map(it => ({ name: it.name, quantity: it.quantity, price: it.price })),
                totalAmount: total,
                paymentMethod: receiptPayLabel,
                tableNo: selectedTable || "Hızlı Kasa",
                fiscalInfo: res.fiscal || fiscalResult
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
        }
      });
    } catch (error: any) {
      toast.error(error.message || "Satış tamamlanırken bir hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handleFinalizeSale = () => executeWithIkramCheck(processFinalizeSale);

  const handlePrintRoomSlip = (room: HotelRoom, guestName: string, notes: string) => {
    const itemsToPrint = cart.map(it => ({
      name: it.note ? `${it.name} (${it.note})` : it.name,
      quantity: it.quantity,
      price: parseFloat(it.price) || 0,
      note: it.note
    }));

    printThermalReceipt({
      ...extractReceiptBrandingOptions(branding),
      title: "ODA HARCAMA & ADİSYON AKTARIM FİŞİ",
      tableNo: `${selectedTable || 'Restoran'} ➔ Oda ${room.room_number}${guestName ? ` (${guestName})` : ''}`,
      saleId: activeSaleId || undefined,
      items: itemsToPrint,
      totalAmount: total,
      paymentMethod: `ODAYA YAZILDI (ODA ${room.room_number})`
    });
  };

  const handleTransferToRoom = async (room: HotelRoom, notes: string, printSlip: boolean) => {
    if (cart.length === 0) return;

    if (room.status !== 'occupied') {
      const errorMsg = lang === 'tr' 
        ? `Boş odaya (Oda #${room.room_number}) adisyon aktarılamaz! Bu oda şu anda boş statüsündedir ve üzerinde kayıtlı konaklayan misafir bulunmamaktadır. Lütfen önce odaya misafir check-in işlemi yapınız.`
        : `Cannot transfer bill to vacant room (Room #${room.room_number})! No checked-in guest found.`;
      toast.error(errorMsg);
      alert(`⚠️ ${errorMsg}`);
      throw new Error(errorMsg);
    }

    const guestName = room.current_guest 
      ? `${room.current_guest.first_name} ${room.current_guest.last_name}` 
      : '';

    const folioItem = {
      id: `f-pos-${Date.now()}`,
      title: notes || `${selectedTable || 'Restoran'} Adisyonu`,
      amount: total,
      date: new Date().toISOString().split('T')[0],
      category: selectedTable ? `Masa ${selectedTable}` : 'Restoran / Kafe'
    };

    const storageKey = `hotel_rooms_${storeId || 'default'}`;
    let currentRooms: HotelRoom[] = [];
    try {
      const localSaved = localStorage.getItem(storageKey);
      if (localSaved) currentRooms = JSON.parse(localSaved);
    } catch (e) {}

    if (!currentRooms || currentRooms.length === 0) {
      currentRooms = branding?.hotel_rooms || [];
    }

    const updatedRooms = currentRooms.map(r => {
      if (r.id === room.id || r.room_number === room.room_number) {
        const existingFolio = r.folio || { id: `folio-${r.id}`, total_amount: 0, items: [] };
        return {
          ...r,
          folio: {
            ...existingFolio,
            total_amount: (Number(existingFolio.total_amount) || 0) + total,
            items: [...(existingFolio.items || []), folioItem]
          }
        };
      }
      return r;
    });

    localStorage.setItem(storageKey, JSON.stringify(updatedRooms));
    window.dispatchEvent(new CustomEvent('hotel_rooms_updated', { 
      detail: { rooms: updatedRooms, storeId } 
    }));
    api.updateBranding({ hotel_rooms: updatedRooms }, storeId).catch(() => {});

    const customerLabel = `Oda ${room.room_number}${guestName ? ` - ${guestName}` : ''}`;
    const transferLog = `${selectedTable ? `${selectedTable} adisyonu` : 'Restoran siparişi'} Oda ${room.room_number} hesabına aktarıldı. Not: ${notes}`;

    if (activeSaleId !== null) {
      await api.completeSale(activeSaleId, {
        paymentMethod: 'room',
        customerName: customerLabel,
        notes: getFinalNote(transferLog),
        items: cart.map(item => ({
          product_id: item.id,
          product_name: item.note ? `${item.name} (${item.note})` : item.name,
          unit_price: parseFloat(item.price) || 0,
          quantity: item.quantity
        }))
      }, storeId);
    } else {
      await api.createPosSale({
        items: cart.map(item => ({
          product_id: item.id,
          name: item.note ? `${item.name} (${item.note})` : item.name,
          unit_price: parseFloat(item.price) || 0,
          quantity: item.quantity,
          price: parseFloat(item.price) || 0
        })),
        total,
        paymentMethod: 'room',
        customerName: customerLabel,
        notes: getFinalNote(transferLog),
        currency: branding?.default_currency || 'TRY',
        exchangeRate: 1
      }, storeId);
    }

    if (printSlip) {
      handlePrintRoomSlip(room, guestName, notes);
    }

    if (selectedTable && storeId) {
      clearStoredTableNickname(storeId, selectedTable);
    }

    toast.success(
      lang === 'tr' 
        ? `✅ ${selectedTable || 'Masa'} adisyonu (${total.toFixed(2)} ₺) başarıyla Oda ${room.room_number}${guestName ? ` (${guestName})` : ''} hesabına aktarıldı!` 
        : `✅ Order (${total.toFixed(2)} ₺) successfully transferred to Room ${room.room_number}!`
    );

    setCart([]);
    setActiveSaleId(null);
    setSelectedTable(null);
    setPaymentMethod('cash');
    fetchPendingSales();
    if (onSaleComplete) onSaleComplete();
  };

  const openSplitPaymentModal = () => {
    if (cart.length === 0) return;
    const initCurr = (paymentMethod === 'cash' || paymentMethod === 'credit_card')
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
    const rateStr = initCurr === normalizeCurrencyCode(baseCurrency) ? '1' : String(initConv.activeDisplayRate);
    const defaultCashAcc =
      cashAccounts.find((a) => a.id === selectedCashAccountId && normalizeCurrencyCode(a.currency || baseCurrency) === initCurr) ||
      cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === initCurr);

    setSplitPayments([
      {
        method: 'cash',
        amount: half,
        currency: initCurr,
        exchangeRate: rateStr,
        accountId: defaultCashAcc?.id ?? null,
        accountName: defaultCashAcc?.account_name
      },
      {
        method: 'credit_card',
        amount: secondHalf,
        currency: initCurr,
        exchangeRate: rateStr
      }
    ]);
    setSelectedSplitItems({});
    setSplitTab(isCafeRestaurant ? 'item_split' : 'amount_split');
    setPartialPayMethod(paymentMethod === 'credit_card' ? 'credit_card' : 'cash');
    setItemSplitCurrency(initCurr);
    setItemSplitRateInput(customExchangeRates[initCurr] ?? '');
    setItemSplitAccountId(defaultCashAcc?.id ?? null);
    setShowSplitModal(true);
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
          price: parseFloat(item.price) || 0
        });
      }
      const remQty = item.quantity - payQty;
      if (remQty > 0) {
        remainingItems.push({
          ...item,
          quantity: remQty
        });
      }
    });

    const paidTotal = paidItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const remainingTotal = remainingItems.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * item.quantity), 0);

    if (paidItems.length === 0 || paidTotal <= 0) {
      toast.error(lang === 'tr' ? "Lütfen ödenecek en az 1 ürün ve adet seçin!" : "Please select at least 1 item to pay!");
      return;
    }

    try {
      setCompleting(true);

      const effItemCurr = (partialPayMethod === 'cash' || partialPayMethod === 'credit_card')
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
      const matchedItemCashAcc = partialPayMethod === 'cash'
        ? cashAccounts.find((a) => a.id === itemSplitAccountId && normalizeCurrencyCode(a.currency || baseCurrency) === effItemCurr) ||
          cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === effItemCurr) ||
          null
        : null;
      const partialReceiptLabel = partialPayMethod === 'cash'
        ? (effItemCurr !== baseCurrency
            ? `NAKİT (${effItemNetAmount.toFixed(2)} ${getCurrencySymbol(effItemCurr)} @ ${itemConv.activeDisplayRate})`
            : 'NAKİT')
        : (effItemCurr !== baseCurrency
            ? `KREDİ KARTI (${effItemNetAmount.toFixed(2)} ${getCurrencySymbol(effItemCurr)} @ ${itemConv.activeDisplayRate})`
            : 'KREDİ KARTI');

      await runOkcTransaction({
        command: 'PARTIAL_PAYMENT',
        items: paidItems,
        payments: [{ method: partialPayMethod, amount: paidTotal }],
        totalAmount: paidTotal,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          const resCreate = await api.createPosSale({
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
            customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : 'Parçalı Satış',
            notes: selectedTable ? `${selectedTable} Alman Usulü / Parçalı Ödeme` : 'Parçalı POS Satışı',
            currency: baseCurrency,
            exchangeRate: 1
          }, storeId);

          if (!resCreate?.success) {
            throw new Error(resCreate?.error || "Kısmi ödeme kaydedilemedi.");
          }

          if (shouldPrintThermalAfterClose(resCreate.fiscal || fiscalResult)) {
            printThermalReceipt({
              ...extractReceiptBrandingOptions(branding),
              title: "PARÇALI ÖDEME FİŞİ",
              tableNo: selectedTable || "Hızlı Kasa",
              saleId: resCreate.saleId,
              items: paidItems.map(i => ({ name: i.name, quantity: i.quantity, price: i.price })),
              totalAmount: paidTotal,
              paymentMethod: partialReceiptLabel,
              fiscalInfo: resCreate.fiscal || fiscalResult,
              notes: remainingItems.length > 0 ? `Masada Kalan Adisyon Tutarı: ${remainingTotal.toFixed(2)} ₺` : 'Adisyon Tamamen Kapatıldı'
            });
          }

          if (remainingItems.length > 0) {
            if (activeSaleId !== null) {
              await api.updatePendingSale(activeSaleId, {
                items: remainingItems.map(item => ({
                  id: item.id,
                  name: item.name,
                  quantity: item.quantity,
                  price: parseFloat(item.price) || 0,
                  barcode: item.barcode || ''
                })),
                total: remainingTotal,
                customerName: selectedTable
              }, storeId);
            } else if (selectedTable !== null) {
              const resPending = await api.createPosSale({
                items: remainingItems,
                total: remainingTotal,
                paymentMethod: 'cash',
                customerName: selectedTable,
                notes: `${selectedTable} Adisyonu (Parçalı Ödeme Sonrası)`,
                currency: baseCurrency,
                exchangeRate: 1,
                status: 'pending'
              }, storeId);

              if (resPending.success && resPending.saleId) {
                setActiveSaleId(resPending.saleId);
              }
            }

            setCart(remainingItems);
            toast.success(
              lang === 'tr'
                ? `✅ ${paidTotal.toFixed(2)} ₺ kısmi ödeme alındı! Adisyon ${remainingTotal.toFixed(2)} ₺ tutarla AÇIK tutuluyor.`
                : `✅ ${paidTotal.toFixed(2)} ₺ paid! Table remains open with ${remainingTotal.toFixed(2)} ₺ remaining.`
            );
          } else {
            if (activeSaleId !== null) {
              await api.completeSale(activeSaleId, {
                paymentMethod: partialPayMethod,
                paymentCurrency: effItemCurr,
                paymentExchangeRate: effItemRate,
                paymentAmount: effItemNetAmount,
                financialAccountId: matchedItemCashAcc?.id || null,
                financialAccountName: matchedItemCashAcc?.account_name || null,
                clientTxId,
                fiscal: fiscalResult,
                items: paidItems
              }, storeId);
            }
            if (selectedTable && storeId) {
              clearStoredTableNickname(storeId, selectedTable);
            }
            setCart([]);
            resetTransactionCurrencyState();
            setActiveSaleId(null);
            setSelectedTable(null);
            toast.success(
              lang === 'tr'
                ? "🎉 Masanın tüm hesabı ödendi ve adisyon kapatıldı!"
                : "🎉 All items paid and table adisyon is closed!"
            );
          }

          setShowSplitModal(false);
          fetchPendingSales();
          if (onSaleComplete) onSaleComplete();
        }
      });
    } catch (err: any) {
      toast.error(err.message || "İşlem sırasında bir hata oluştu.");
    } finally {
      setCompleting(false);
    }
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
        const acc = p.method === 'cash'
          ? cashAccounts.find((a) => a.id === p.accountId && normalizeCurrencyCode(a.currency || baseCurrency) === curr) ||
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
          accountName: acc?.account_name ?? p.accountName ?? null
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

  const handlePartialAmountPayment = async (amountToPay: number) => {
    if (amountToPay <= 0 || amountToPay >= total) return;
    const remainingAmount = Math.round((total - amountToPay) * 100) / 100;

    try {
      setCompleting(true);

      const normalizedRows = buildNormalizedSplitPayments();
      const singleRow = normalizedRows.length === 1 ? normalizedRows[0] : null;
      const effectiveMethod = singleRow ? singleRow.method : (normalizedRows.length > 1 ? 'multiple' : partialPayMethod);
      const okcPayments = normalizedRows.length > 0
        ? normalizedRows.map((r) => ({ method: r.method, amount: r.baseAmount }))
        : [{ method: partialPayMethod, amount: amountToPay }];

      const partialItem = {
        name: `${selectedTable || 'Masa'} Parçalı Tahsilat`,
        quantity: 1,
        price: amountToPay,
        tax_rate: Number(branding?.default_tax_rate ?? 10)
      };

      await runOkcTransaction({
        command: 'PARTIAL_PAYMENT',
        items: [partialItem],
        payments: okcPayments,
        totalAmount: amountToPay,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          let createdSaleId: number | null = null;
          let finalFiscal = fiscalResult;

          if (normalizedRows.length > 1) {
            const resPending = await api.createPosSale({
              items: [partialItem],
              total: amountToPay,
              paymentMethod: 'multiple',
              customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : 'Parçalı Satış',
              notes: selectedTable ? `${selectedTable} Parçalı Tutar Tahsilatı` : 'Parçalı Tutar Ödemesi',
              currency: baseCurrency,
              exchangeRate: 1,
              status: 'pending'
            }, storeId);
            if (!resPending?.success || !resPending.saleId) {
              throw new Error(resPending?.error || "Kısmi ödeme kaydedilemedi.");
            }
            const resComplete = await api.completeSale(resPending.saleId, {
              paymentMethod: 'multiple',
              payments: normalizedRows,
              clientTxId,
              fiscal: fiscalResult
            }, storeId);
            if (!resComplete?.success) {
              throw new Error(resComplete?.error || "Kısmi ödeme tamamlanamadı.");
            }
            createdSaleId = resPending.saleId;
            finalFiscal = resComplete.fiscal || fiscalResult;
          } else {
            const resCreate = await api.createPosSale({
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
              customerName: selectedTable ? `${selectedTable} (Kısmi Ödeme)` : 'Parçalı Satış',
              notes: selectedTable ? `${selectedTable} Parçalı Tutar Tahsilatı` : 'Parçalı Tutar Ödemesi',
              currency: baseCurrency,
              exchangeRate: 1
            }, storeId);
            if (!resCreate?.success) {
              throw new Error(resCreate?.error || "Kısmi ödeme kaydedilemedi.");
            }
            createdSaleId = resCreate.saleId;
            finalFiscal = resCreate.fiscal || fiscalResult;
          }

          if (shouldPrintThermalAfterClose(finalFiscal)) {
            const payLabel = singleRow
              ? (singleRow.method === 'cash'
                  ? (singleRow.currency !== baseCurrency
                      ? `NAKİT (${singleRow.amount.toFixed(2)} ${getCurrencySymbol(singleRow.currency)} @ ${singleRow.exchangeRate})`
                      : 'NAKİT')
                  : 'KREDİ KARTI')
              : 'PARÇALI ÖDEME';
            printThermalReceipt({
              ...extractReceiptBrandingOptions(branding),
              title: "PARÇALI ÖDEME FİŞİ",
              tableNo: selectedTable || "Hızlı Kasa",
              saleId: createdSaleId || undefined,
              items: [{ name: "Adisyondan Kısmi Tahsilat", quantity: 1, price: amountToPay }],
              totalAmount: amountToPay,
              paymentMethod: payLabel,
              fiscalInfo: finalFiscal,
              notes: `Masada Kalan Adisyon Tutarı: ${remainingAmount.toFixed(2)} ₺`
            });
          }

          if (activeSaleId !== null) {
            await api.updatePendingSale(activeSaleId, {
              items: cart.map(item => ({
                id: item.id,
                name: item.name,
                quantity: item.quantity,
                price: parseFloat(item.price) || 0,
                barcode: item.barcode || ''
              })),
              total: remainingAmount,
              customerName: selectedTable
            }, storeId);
          }

          toast.success(
            lang === 'tr'
              ? `✅ ${amountToPay.toFixed(2)} ₺ ödeme alındı! Adisyon kalan ${remainingAmount.toFixed(2)} ₺ tutarla AÇIK tutuluyor.`
              : `✅ ${amountToPay.toFixed(2)} ₺ paid! Table remains open with ${remainingAmount.toFixed(2)} ₺ remaining.`
          );

          setShowSplitModal(false);
          fetchPendingSales();
          if (onSaleComplete) onSaleComplete();
        }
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
    const rateStr = activeCurr === normalizeCurrencyCode(baseCurrency) ? '1' : String(conv.activeDisplayRate);
    const defaultCashAcc = cashAccounts.find((a) => normalizeCurrencyCode(a.currency || baseCurrency) === activeCurr);
    const newPayments: SplitPaymentRow[] = [];
    for (let i = 0; i < parts; i++) {
      const isLast = i === parts - 1;
      const amt = isLast ? (Math.round((convertedTotal - (parseFloat(partAmount) * (parts - 1))) * 100) / 100).toFixed(2) : partAmount;
      const isCash = i % 2 === 0;
      newPayments.push({
        method: isCash ? 'cash' : 'credit_card',
        amount: amt,
        currency: activeCurr,
        exchangeRate: rateStr,
        accountId: isCash ? (defaultCashAcc?.id ?? null) : null,
        accountName: isCash ? defaultCashAcc?.account_name : undefined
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
        amount: p.baseAmount
      }));

      const currentCart = cart.map(item => ({
        ...item,
        name: item.note ? `${item.name} (${item.note})` : item.name,
        price: parseFloat(item.price) || 0
      }));

      await runOkcTransaction({
        command: 'SALE',
        items: currentCart,
        payments: okcPayments,
        totalAmount: splitBaseTotal,
        tableNumber: selectedTable,
        saleId: activeSaleId,
        onFiscalApproved: async (fiscalResult, clientTxId) => {
          if (activeSaleId !== null) {
            const res = await api.completeSale(activeSaleId, {
              paymentMethod: 'multiple',
              payments: payloadPayments,
              clientTxId,
              fiscal: fiscalResult,
              items: currentCart.map(item => ({
                product_id: item.id,
                product_name: item.name,
                unit_price: item.price,
                quantity: item.quantity
              }))
            }, storeId);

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
            const resCreate = await api.createPosSale({
              items: currentCart,
              total: splitBaseTotal,
              paymentMethod: 'multiple',
              customerName: selectedTable || 'Hızlı Satış',
              notes: selectedTable ? `${selectedTable} Satışı` : 'Hızlı POS Modu (Parçalı)',
              currency: baseCurrency,
              exchangeRate: 1,
              status: 'pending'
            }, storeId);

            if (resCreate.success && resCreate.saleId) {
              const resComplete = await api.completeSale(resCreate.saleId, {
                paymentMethod: 'multiple',
                payments: payloadPayments,
                clientTxId,
                fiscal: fiscalResult
              }, storeId);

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
        }
      });
    } catch (error: any) {
      toast.error(error.message || (lang === 'tr' ? "Parçalı ödeme tamamlanırken hata oluştu." : "Error completing split payment."));
    } finally {
      setCompleting(false);
    }
  };

  const handleTableTransfer = async (targetTableNumber: string) => {
    if (!selectedTable || !targetTableNumber) return;
    if (selectedTable === targetTableNumber) {
      setIsChangingTable(false);
      return;
    }

    try {
      setTransferLoading(true);
      const toTable = allTables.find(t => t.table_number === targetTableNumber);

      if (!toTable) {
        toast.error(lang === 'tr' ? "Hedef masa bulunamadı." : "Target table not found.");
        return;
      }

      const fromTable = allTables.find(t => t.table_number === selectedTable);

      const res = await api.post("/api/store/restaurant/tables/transfer", {
        fromTableId: fromTable ? fromTable.id : null,
        toTableId: toTable.id,
        saleId: activeSaleId
      });

      if (res && res.success) {
        if (storeId) {
          transferStoredTableNickname(storeId, selectedTable, targetTableNumber);
        }
        toast.success(lang === 'tr' ? `Adisyon ${targetTableNumber} masasına başarıyla taşındı.` : `Order transferred to table ${targetTableNumber} successfully.`);
        setIsChangingTable(false);
        setSelectedTable(null);
        setActiveSaleId(null);
        setCart([]);
        fetchPendingSales();
      } else {
        toast.error(res?.error || "Transfer failed");
      }
    } catch (error: any) {
      toast.error(error.message || "Error");
    } finally {
      setTransferLoading(false);
    }
  };

  useEffect(() => {
    if (isChangingTable || showQrModal) {
      api.getRestaurantTables(storeId!).then(setAllTables).catch(console.error);
    }
  }, [isChangingTable, showQrModal, storeId]);

  const handleSaveToTable = async () => {
    if (cart.length === 0 || !selectedTable) return;
    try {
      setCompleting(true);
      const total = cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0);
      const itemsToSave = cart.map(it => ({
        id: it.id,
        product_id: it.product_id || it.id,
        name: it.note ? `${it.name} (${it.note})` : it.name,
        note: it.note || '',
        category: it.category || '',
        category_2: it.category_2 || '',
        sub_category: it.sub_category || '',
        price: it.price,
        quantity: it.quantity,
        barcode: it.barcode || '',
        selectedVariant: it.selectedVariant,
        selected_variant_name: it.selectedVariant ? it.selectedVariant.name : (it.selected_variant_name || null),
        variant: it.selectedVariant,
        variant_recipe_items: it.selectedVariant ? it.selectedVariant.recipe_items : null,
        recipe_items: it.selectedVariant ? it.selectedVariant.recipe_items : (it.recipe_items || null)
      }));

      const targetTableLabel = selectedTable;
      if (activeSaleId !== null) {
        const res = await api.updatePendingSale(activeSaleId, {
          items: itemsToSave,
          total,
          customerName: selectedTable
        }, storeId);
        if (res.success) {
          await processHorecaStationPrintJobs(res.horecaPrint, targetTableLabel, activeSaleId);
          setCart([]);
          setActiveSaleId(null);
          setSelectedTable(null);
          fetchPendingSales();
        }
      } else {
        const res = await api.createPosSale({
          items: itemsToSave,
          total,
          paymentMethod: 'cash',
          customerName: selectedTable,
          notes: `${selectedTable} Adisyonu`,
          currency: branding?.default_currency || 'TRY',
          exchangeRate: 1,
          status: 'pending'
        }, storeId);
        if (res.success) {
          await processHorecaStationPrintJobs(res.horecaPrint, targetTableLabel, res.saleId);
          setCart([]);
          setActiveSaleId(null);
          setSelectedTable(null);
          fetchPendingSales();
        }
      }
    } catch (e: any) {
      alert(e.message || "Adisyon kaydedilirken hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handleChangeTable = async (newTableName: string) => {
    if (!selectedTable || activeSaleId === null) return;
    try {
      setCompleting(true);
      const res = await api.updatePendingSale(activeSaleId, {
        items: cart.map(it => ({
          id: it.id,
          name: it.note ? `${it.name} (${it.note})` : it.name,
          price: it.price,
          quantity: it.quantity,
          barcode: it.barcode || ''
        })),
        total,
        customerName: newTableName
      }, storeId);
      if (res.success) {
        setSelectedTable(newTableName);
        fetchPendingSales();
        setIsChangingTable(false);
      }
    } catch (e: any) {
      alert(e.message || "Masa değiştirilirken hata oluştu.");
    } finally {
      setCompleting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col space-y-2 h-[calc(100vh-80px)] min-h-[600px]">
      {/* Customer Table Service Calls Notification Banner */}
      <PosServiceCallsBanner
        storeTableCalls={storeTableCalls}
        lang={lang}
        pendingSales={pendingSales}
        branding={branding}
        handlePrintTableBill={handlePrintTableBill}
        handleResolveTableCall={handleResolveTableCall}
      />

      {/* Main High-Density Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
        {/* Left Column: Tables or Product Selection */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col space-y-2 h-full min-h-0 overflow-hidden">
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
            onOpenHorecaPrintQueue={isHorecaThermalEnabled ? () => setShowHorecaPrintQueue(true) : undefined}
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
              {quickKeysPlacement === 'grid_top' && (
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
              {quickKeysPlacement === 'grid_bottom' && (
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
          <div className="lg:col-span-5 xl:col-span-5 flex flex-col h-full min-h-0 overflow-hidden">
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
                cardOkcMode={(branding?.fiscal_active || branding?.pos_bridge_enabled) ? getCardOkcMode() : undefined}
                setQuantity={setQuantity}
                touchNumpadEnabled={touchNumpadEnabled}
                onOpenNumpad={(cfg) => setNumpadConfig(cfg)}
                onParkCart={handleParkCurrentCart}
                parkedCount={parkedCarts.length}
                onOpenParkedCarts={() => setShowParkedModal(true)}
                showHorecaFiscalToggle={isCafeRestaurant && hasOkcConfigured && horecaCloseMode === 'optional_ask'}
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
                customRateInput={customExchangeRates[paymentCurrency] ?? ''}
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
                  quickKeysPlacement === 'cart_top' ? (
                    <PosQuickKeysBar
                      lang={lang}
                      quickKeys={quickKeys}
                      placement={quickKeysPlacement}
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
