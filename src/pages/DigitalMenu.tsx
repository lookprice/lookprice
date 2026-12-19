import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  AlertCircle,
  Search,
  Menu,
  ArrowLeft,
  Flame,
  UserCheck,
  MapPin,
  Edit3,
} from "lucide-react";
import { toast } from "sonner";
import { translateText } from "../utils/translator";
import { StaffWaiter, getStoreWaiters } from "../utils/staffHelpers";
import { matchProductSearch } from "../lib/searchUtils";
import {
  DigitalMenuLang,
  buildCategoryVisibilityMeta,
  parseProductVariants,
} from "./digitalMenu/digitalMenuHelpers";
import { getOperatorCategoryMetaMap } from "./digitalMenu/digitalMenuCategoryAssets";
import { DigitalMenuCommandDrawer } from "./digitalMenu/DigitalMenuCommandDrawer";
import { DigitalMenuCategoryCards } from "./digitalMenu/DigitalMenuCategoryCards";
import { DigitalMenuProductGrid } from "./digitalMenu/DigitalMenuProductGrid";
import { DigitalMenuProductDetailSheet } from "./digitalMenu/DigitalMenuProductDetailSheet";
import { DigitalMenuCartDrawer } from "./digitalMenu/DigitalMenuCartDrawer";
import {
  DigitalMenuTableSelectorDrawer,
  WaiterZoneCategory,
} from "./digitalMenu/DigitalMenuTableSelectorDrawer";
import {
  DigitalMenuVariantModal,
  DigitalMenuWaiterPinModal,
} from "./digitalMenu/DigitalMenuModals";

const isEligibleForDigitalMenu = (p: any): boolean => {
  if (!p) return false;
  if (String(p.product_type || "").toLowerCase() === "raw_material") return false;
  if (p.is_sellable === false) return false;
  if (p.is_digital_menu === false) return false;
  return true;
};

export default function DigitalMenuPage() {
  const { storeId, tableId } = useParams();
  const [searchParams] = useSearchParams();
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [allTables, setAllTables] = useState<any[]>([]);
  const [activeTableId, setActiveTableId] = useState<string>("");
  const [showTableSelector, setShowTableSelector] = useState(false);
  const [manualTableInput, setManualTableInput] = useState("");
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<any[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  // Navigation & View State: Opens on rich editorial category cards!
  const [viewMode, setViewMode] = useState<"categories" | "products">("categories");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [productSearchQuery, setProductSearchQuery] = useState<string>("");
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [detailProduct, setDetailProduct] = useState<any | null>(null);
  const [variantModalProduct, setVariantModalProduct] = useState<any | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Waiter Terminal Modes & State
  const [isWaiterMode, setIsWaiterMode] = useState<boolean>(() => {
    return localStorage.getItem(`digitalMenuWaiterMode_${storeId}`) === "true";
  });
  const [activeWaiter, setActiveWaiter] = useState<StaffWaiter | null>(() => {
    try {
      const raw = localStorage.getItem(`digitalMenuWaiterUser_${storeId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [showWaiterModal, setShowWaiterModal] = useState(false);
  const [waiterPinInput, setWaiterPinInput] = useState("");
  const [waiterPinError, setWaiterPinError] = useState(false);
  const [selectedWaiterForPin, setSelectedWaiterForPin] = useState<StaffWaiter | null>(null);
  const [waiterZoneCategory, setWaiterZoneCategory] = useState<WaiterZoneCategory>("tables");

  const [lang, setLang] = useState<DigitalMenuLang>("tr");

  const t = (trText: string, enText: string, elText: string) => {
    if (lang === "en") return enText;
    if (lang === "el") return elText;
    return trText;
  };

  useEffect(() => {
    if (tableId) {
      setActiveTableId(tableId);
      setManualTableInput(tableId);
    }
  }, [tableId]);

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);

  const handleWaiterAuthenticated = (waiter: StaffWaiter) => {
    setIsWaiterMode(true);
    setActiveWaiter(waiter);
    localStorage.setItem(`digitalMenuWaiterMode_${storeId}`, "true");
    localStorage.setItem(`digitalMenuWaiterUser_${storeId}`, JSON.stringify(waiter));
  };

  const handleExitWaiterMode = () => {
    setIsWaiterMode(false);
    setActiveWaiter(null);
    localStorage.removeItem(`digitalMenuWaiterMode_${storeId}`);
    localStorage.removeItem(`digitalMenuWaiterUser_${storeId}`);
  };

  // URL Auto-Authentication for Waiters (WhatsApp Link Flow)
  useEffect(() => {
    const urlGarsonPin = searchParams.get("garson_pin");
    const urlGarsonId = searchParams.get("garson_id");
    const urlMode = searchParams.get("mode");

    if (store && (urlGarsonPin || urlMode === "waiter")) {
      const waiters = getStoreWaiters(store?.branding || store);
      let matchedWaiter: StaffWaiter | undefined;

      if (urlGarsonId) {
        matchedWaiter = waiters.find(
          (w) => w.id === urlGarsonId && (urlGarsonPin ? w.pin === urlGarsonPin : true)
        );
      } else if (urlGarsonPin) {
        matchedWaiter = waiters.find((w) => w.pin === urlGarsonPin);
      }

      if (matchedWaiter) {
        setIsWaiterMode(true);
        setActiveWaiter(matchedWaiter);
        localStorage.setItem(`digitalMenuWaiterMode_${storeId}`, "true");
        localStorage.setItem(`digitalMenuWaiterUser_${storeId}`, JSON.stringify(matchedWaiter));
      } else if (urlMode === "waiter" && !isWaiterMode) {
        setShowWaiterModal(true);
      }
    }
  }, [store, searchParams, storeId, isWaiterMode]);

  const fetchMenuData = useCallback(async (isSilentRefresh = false) => {
    if (!storeId) return;

    const cachedStore = localStorage.getItem(`digitalMenuStore_${storeId}`);
    const cachedProducts = localStorage.getItem(`digitalMenuProducts_${storeId}`);

    if (!isSilentRefresh && cachedStore && cachedProducts) {
      try {
        setStore(JSON.parse(cachedStore));
        const parsedCache = JSON.parse(cachedProducts);
        setProducts(
          Array.isArray(parsedCache) ? parsedCache.filter(isEligibleForDigitalMenu) : []
        );
        setLoading(false);
      } catch {}
    }

    try {
      const [storeRes, productsRes, tablesRes] = await Promise.all([
        api.getPublicDigitalMenuInfo(storeId),
        api.getPublicDigitalMenuProducts(storeId),
        api.getPublicDigitalMenuTables(storeId).catch(() => []),
      ]);

      if (storeRes && !storeRes.error && storeRes.id) {
        setStore(storeRes);
        localStorage.setItem(`digitalMenuStore_${storeId}`, JSON.stringify(storeRes));
      } else if (storeRes?.error) {
        console.error("Digital menu store info error:", storeRes.error);
      }

      if (Array.isArray(productsRes)) {
        const parsedProds = productsRes.filter(isEligibleForDigitalMenu).map((p: any) => {
          const { vars, hasVars } = parseProductVariants(p);
          return {
            ...p,
            has_variants: hasVars,
            variants: vars,
          };
        });
        setProducts(parsedProds);
        localStorage.setItem(`digitalMenuProducts_${storeId}`, JSON.stringify(parsedProds));
      } else {
        console.error("Digital menu products fetch failed:", productsRes);
      }

      if (Array.isArray(tablesRes)) {
        setAllTables(tablesRes);
      }
      setLoading(false);
    } catch (error) {
      console.error("Fetch digital menu error:", error);
      if (!isSilentRefresh && !cachedStore) {
        setLoading(false);
      }
    }
  }, [storeId]);

  useEffect(() => {
    fetchMenuData(false);
  }, [fetchMenuData]);

  useEffect(() => {
    if (!storeId) return;
    const handleFocusRefresh = () => {
      if (document.visibilityState === "visible") {
        fetchMenuData(true);
      }
    };
    window.addEventListener("focus", handleFocusRefresh);
    document.addEventListener("visibilitychange", handleFocusRefresh);
    return () => {
      window.removeEventListener("focus", handleFocusRefresh);
      document.removeEventListener("visibilitychange", handleFocusRefresh);
    };
  }, [storeId, fetchMenuData]);

  const addToCart = (product: any, selectedVariant?: any, addQty = 1, noteText = "") => {
    const cleanQty = Math.max(1, Number(addQty) || 1);
    const cleanNote = String(noteText || "").trim();

    setCart((prev) => {
      const variantName = selectedVariant ? selectedVariant.name : null;
      const existingIndex = prev.findIndex(
        (item) =>
          item.id === product.id &&
          ((!item.selectedVariant && !variantName) ||
            (item.selectedVariant && item.selectedVariant.name === variantName)) &&
          String(item.note || "").trim() === cleanNote
      );

      const rawPrice =
        selectedVariant && selectedVariant.price && parseFloat(selectedVariant.price) > 0
          ? selectedVariant.price
          : product.price;

      const displayName = selectedVariant
        ? `${product.name} (${selectedVariant.name})`
        : product.name;

      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + cleanQty } : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          name: displayName,
          price: rawPrice,
          quantity: cleanQty,
          note: cleanNote,
          selectedVariant: selectedVariant || null,
          selected_variant_name: selectedVariant ? selectedVariant.name : null,
        },
      ];
    });
  };

  const handleProductClick = (product: any) => {
    const { vars, hasVars } = parseProductVariants(product);
    if (hasVars && vars.length > 0) {
      setVariantModalProduct({ ...product, variants: vars });
    } else {
      addToCart(product);
    }
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const updateNote = (index: number, note: string) => {
    setCart((prev) => prev.map((item, idx) => (idx === index ? { ...item, note } : item)));
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const placeOrder = async (waiterPaymentChoice: "open" | "cash" | "credit_card" = "open") => {
    if (cart.length === 0) return;
    if (!activeTableId) {
      toast.warning(
        t(
          "Lütfen siparişiniz için bir masa seçin veya 'Garson Masası' seçeneğini işaretleyin.",
          "Please select a table for your order or check the 'Waiter Table' option.",
          "Επιλέξτε ένα τραπέζι για την παραγγελία σας ή επιλέξτε την επιλογή 'Τραπέζι Σερβιτόρου'."
        )
      );
      setShowTableSelector(true);
      setShowCart(false);
      return;
    }
    try {
      const resolvedStoreId = Number(store?.id || storeId);
      const isPaidOnSpot = isWaiterMode && waiterPaymentChoice !== "open";
      const orderData = {
        storeId: resolvedStoreId,
        tableNumber: activeTableId,
        customerName: activeTableId
          ? `${activeTableId}`
          : isWaiterMode && activeWaiter
            ? `Garson: ${activeWaiter.name}`
            : "Masa Siparişi",
        waiterName: isWaiterMode && activeWaiter ? activeWaiter.name : undefined,
        waiterId: isWaiterMode && activeWaiter ? activeWaiter.id : undefined,
        orderSource: isWaiterMode ? "Garson Terminali" : "Dijital Menü",
        paymentMethod: isPaidOnSpot ? waiterPaymentChoice : "cash",
        notes: isPaidOnSpot
          ? `Şezlongda / Masada Mobil Tahsil Edildi (${
              waiterPaymentChoice === "cash" ? "Nakit" : "Kredi Kartı / POS"
            })`
          : undefined,
        items: cart.map((p) => ({
          productId: p.id,
          name: p.note.trim() ? `${p.name} (${p.note.trim()})` : p.name,
          price: p.price,
          quantity: p.quantity,
          selectedVariant: p.selectedVariant || null,
          selected_variant_name:
            p.selected_variant_name || (p.selectedVariant ? p.selectedVariant.name : null),
        })),
        total: cart.reduce((sum, p) => sum + Number(p.price) * p.quantity, 0),
        status: isPaidOnSpot ? "completed" : "pending",
      };
      await api.createPublicPosSale(orderData, resolvedStoreId);
      setCart([]);
      setShowCart(false);
      setOrderSuccess(true);
      setTimeout(() => setOrderSuccess(false), 5000);
    } catch (error) {
      console.error("Order error:", error);
      toast.error(
        t(
          "Sipariş verilirken bir hata oluştu. Lütfen tekrar deneyin.",
          "An error occurred while placing the order. Please try again.",
          "Παρουσιάστηκε σφάλμα κατά την παραγγελία. Παρακαλώ δοκιμάστε ξανά."
        )
      );
    }
  };

  const handleTableCall = (callType: "Garson Çağır" | "Hesap İste") => {
    const tableToUse = activeTableId || "Garson Masası";
    const existingCalls = JSON.parse(localStorage.getItem(`storeTableCalls_${storeId}`) || "[]");
    const newCall = {
      id: Date.now(),
      tableId: tableToUse,
      type: callType,
      timestamp: new Date().toISOString(),
      status: "pending",
    };
    localStorage.setItem(`storeTableCalls_${storeId}`, JSON.stringify([newCall, ...existingCalls]));
    toast.success(
      t(
        `"${callType}" talebiniz masanız (${tableToUse}) adına kasaya ve hızlı POS terminaline iletildi. Garsonumuz yönlendiriliyor!`,
        `Your "${callType}" request for table (${tableToUse}) has been sent to the cashier. Our waiter is on the way!`,
        `Το αίτημά σας "${callType}" για το τραπέζι (${tableToUse}) στάλθηκε στο ταμείο.`
      )
    );
  };

  const totalCartPrice = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const categoryVisibilityMeta = useMemo(() => buildCategoryVisibilityMeta(store), [store]);
  const operatorCategoryMetaMap = useMemo(() => getOperatorCategoryMetaMap(store), [store]);

  const isPairVisible = useCallback(
    (cat?: string, sub?: string) => {
      const cleanCat = (cat || "").trim();
      if (!cleanCat) return true;
      const catKey = cleanCat.toLocaleLowerCase("tr-TR");
      if (categoryVisibilityMeta.hiddenCats.has(catKey)) return false;
      const cleanSub = (sub || "").trim();
      if (cleanSub) {
        const hiddenSubs = categoryVisibilityMeta.hiddenSubsByCat.get(catKey);
        if (hiddenSubs && hiddenSubs.has(cleanSub.toLocaleLowerCase("tr-TR"))) return false;
      }
      return true;
    },
    [categoryVisibilityMeta]
  );

  // Digital menu shows ALL eligible sellable items (NOT filtered by is_web_sale!)
  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (!isEligibleForDigitalMenu(p)) return false;
      const hasPrimary = Boolean(p.category && p.category.trim());
      const hasSecondary = Boolean(p.category_2 && p.category_2.trim());
      if (!hasPrimary && !hasSecondary) return true;
      const primaryOk = hasPrimary && isPairVisible(p.category, p.sub_category);
      const secondaryOk = hasSecondary && isPairVisible(p.category_2, p.sub_category_2);
      return primaryOk || secondaryOk;
    });
  }, [products, isPairVisible]);

  // Ordered categories respecting operator_categories config
  const categories = useMemo(() => {
    const prodCatsMap = new Map<string, string>();
    visibleProducts.forEach((p) => {
      if (p.category && p.category.trim() && isPairVisible(p.category, p.sub_category)) {
        const clean = p.category.trim();
        const key = clean.toLocaleLowerCase("tr-TR");
        if (!prodCatsMap.has(key)) prodCatsMap.set(key, clean);
      }
      if (p.category_2 && p.category_2.trim() && isPairVisible(p.category_2, p.sub_category_2)) {
        const clean = p.category_2.trim();
        const key = clean.toLocaleLowerCase("tr-TR");
        if (!prodCatsMap.has(key)) prodCatsMap.set(key, clean);
      }
    });

    const ordered: string[] = [];
    const addedKeys = new Set<string>();
    categoryVisibilityMeta.orderedCats.forEach((opCat) => {
      const key = opCat.toLocaleLowerCase("tr-TR");
      const matched = prodCatsMap.get(key);
      if (matched && !addedKeys.has(key)) {
        addedKeys.add(key);
        ordered.push(matched);
      }
    });

    prodCatsMap.forEach((origName, key) => {
      if (!addedKeys.has(key)) {
        addedKeys.add(key);
        ordered.push(origName);
      }
    });

    return ordered;
  }, [visibleProducts, categoryVisibilityMeta, isPairVisible]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, any[]>();
    const norm = (val?: string) => String(val || "").trim().toLocaleLowerCase("tr-TR");
    categories.forEach((cat) => {
      const catKey = norm(cat);
      const list = visibleProducts.filter(
        (p) =>
          (norm(p.category) === catKey && isPairVisible(p.category, p.sub_category)) ||
          (norm(p.category_2) === catKey && isPairVisible(p.category_2, p.sub_category_2))
      );
      map.set(catKey, list);
    });
    return map;
  }, [categories, visibleProducts, isPairVisible]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((cat) => {
      const catKey = cat.trim().toLocaleLowerCase("tr-TR");
      map.set(cat, (productsByCategory.get(catKey) || []).length);
    });
    return map;
  }, [categories, productsByCategory]);

  const subcategoriesMap = useMemo(() => {
    const rawMap = new Map<string, string[]>();
    const rawSubSeen = new Map<string, Set<string>>();
    visibleProducts.forEach((p) => {
      const addSub = (cat: string, sub: string) => {
        if (!cat || !sub) return;
        const trimmedCat = cat.trim();
        const trimmedSub = sub.trim();
        if (!trimmedCat || !trimmedSub) return;
        if (!isPairVisible(trimmedCat, trimmedSub)) return;
        const catKey = trimmedCat.toLocaleLowerCase("tr-TR");
        const subKey = trimmedSub.toLocaleLowerCase("tr-TR");
        const subs = rawMap.get(catKey) || [];
        const seen = rawSubSeen.get(catKey) || new Set<string>();
        if (!seen.has(subKey)) {
          seen.add(subKey);
          subs.push(trimmedSub);
          rawMap.set(catKey, subs);
          rawSubSeen.set(catKey, seen);
        }
      };
      if (p.category && p.sub_category) addSub(p.category, p.sub_category);
      if (p.category_2 && p.sub_category_2) addSub(p.category_2, p.sub_category_2);
    });

    const orderedMap = new Map<string, string[]>();
    rawMap.forEach((subs, catKey) => {
      const opSubs = categoryVisibilityMeta.subOrderByCat.get(catKey) || [];
      const subByLower = new Map<string, string>();
      subs.forEach((s) => {
        const k = s.toLocaleLowerCase("tr-TR");
        if (!subByLower.has(k)) subByLower.set(k, s);
      });
      const finalSubs: string[] = [];
      const used = new Set<string>();
      opSubs.forEach((os) => {
        const k = os.toLocaleLowerCase("tr-TR");
        const matched = subByLower.get(k);
        if (matched && !used.has(k)) {
          used.add(k);
          finalSubs.push(matched);
        }
      });
      subs.forEach((s) => {
        const k = s.toLocaleLowerCase("tr-TR");
        if (!used.has(k)) {
          used.add(k);
          finalSubs.push(s);
        }
      });
      orderedMap.set(catKey, finalSubs);
    });

    return orderedMap;
  }, [visibleProducts, categoryVisibilityMeta, isPairVisible]);

  const distinctSubCategories = useMemo(() => {
    if (selectedCategory === "all" || selectedCategory === "bestsellers") return [];
    const list = subcategoriesMap.get(selectedCategory.trim().toLocaleLowerCase("tr-TR")) || [];
    if (list.length === 1 && list[0].trim().toLocaleLowerCase("tr-TR") === selectedCategory.trim().toLocaleLowerCase("tr-TR")) {
      return [];
    }
    return list;
  }, [selectedCategory, subcategoriesMap]);

  const bestsellerCount = useMemo(() => {
    const explicit = visibleProducts.filter((p) => p.is_bestseller);
    return explicit.length > 0 ? explicit.length : Math.min(visibleProducts.length, 6);
  }, [visibleProducts]);

  const filteredProducts = useMemo(() => {
    let list = [...visibleProducts];
    if (productSearchQuery.trim()) {
      return list.filter((p) => matchProductSearch(p, productSearchQuery));
    }
    if (selectedCategory === "bestsellers") {
      const explicit = list.filter((p) => p.is_bestseller);
      return explicit.length > 0 ? explicit : list.slice(0, 6);
    }
    if (selectedCategory !== "all") {
      const norm = (val?: string) => String(val || "").trim().toLocaleLowerCase("tr-TR");
      const selCatKey = norm(selectedCategory);
      list = list.filter(
        (p) =>
          (norm(p.category) === selCatKey && isPairVisible(p.category, p.sub_category)) ||
          (norm(p.category_2) === selCatKey && isPairVisible(p.category_2, p.sub_category_2))
      );
      if (selectedSubCategory !== "all") {
        const selSubKey = norm(selectedSubCategory);
        list = list.filter(
          (p) =>
            (norm(p.category) === selCatKey && norm(p.sub_category) === selSubKey) ||
            (norm(p.category_2) === selCatKey && norm(p.sub_category_2) === selSubKey)
        );
      }
    }
    return list;
  }, [visibleProducts, productSearchQuery, selectedCategory, selectedSubCategory, isPairVisible]);

  const openCategory = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedSubCategory("all");
    setProductSearchQuery("");
    setViewMode("products");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBackToCategories = () => {
    setProductSearchQuery("");
    setSearchOpen(false);
    setSelectedSubCategory("all");
    setViewMode("categories");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isShowingProducts = viewMode === "products" || Boolean(productSearchQuery.trim());

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 font-medium">
          {t("Menü yükleniyor...", "Loading menu...", "Φόρτωση μενού...")}
        </p>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-2" />
        <p className="text-slate-800 font-bold text-lg">
          {t("Mağaza bulunamadı.", "Store not found.", "Το κατάστημα δεν βρέθηκε.")}
        </p>
        <p className="text-slate-500 text-sm mt-1">
          {t(
            "QR kodu taratarak tekrar giriş yapmayı deneyebilirsiniz.",
            "You can try to log in again by scanning the QR code.",
            "Μπορείτε να δοκιμάσετε να συνδεθείτε ξανά σαρώνοντας τον κωδικό QR."
          )}
        </p>
      </div>
    );
  }

  const activeTheme =
    store?.branding?.digital_menu_settings?.theme ||
    (store as any)?.digital_menu_settings?.theme ||
    store?.branding?.theme ||
    (store as any)?.theme ||
    "modern_light";
  const isDark = activeTheme === "dark_bistro";
  const isAmber = activeTheme === "warm_amber";
  const isEmerald = activeTheme === "fresh_emerald";

  const storeName = String(store?.branding?.store_name || store?.name || "").trim();
  const storeLogoUrl = String(store?.logo_url || store?.branding?.logo_url || "").trim();

  const pageShellCls = isDark
    ? "bg-slate-950 text-slate-100"
    : isAmber
      ? "bg-[#f3ece2] text-stone-900"
      : isEmerald
        ? "bg-[#f0f7f4] text-slate-900"
        : "bg-slate-100 text-slate-900";

  const surfaceBgCls = isDark
    ? "bg-slate-900/95 border-slate-800"
    : isAmber
      ? "bg-[#f7f2eb]/95 border-amber-200/70"
      : isEmerald
        ? "bg-[#f7fbf9]/95 border-emerald-200/60"
        : "bg-slate-50/95 border-slate-200/80";

  const iconBtnCls = isDark
    ? "hover:bg-slate-800 text-slate-100"
    : isAmber
      ? "hover:bg-amber-200/40 text-stone-800"
      : isEmerald
        ? "hover:bg-emerald-100/70 text-slate-800"
        : "hover:bg-slate-200/70 text-slate-800";

  const activeChipCls = isAmber
    ? "bg-amber-600 text-white border-amber-600"
    : isEmerald
      ? "bg-emerald-600 text-white border-emerald-600"
      : isDark
        ? "bg-amber-500 text-slate-950 border-amber-500"
        : "bg-slate-900 text-white border-slate-900";

  const inactiveChipCls = isDark
    ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
    : isAmber
      ? "bg-white text-stone-700 border-amber-200/90 hover:bg-amber-50"
      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100";

  const currentHeading = productSearchQuery.trim()
    ? t("Arama Sonuçları", "Search Results", "Αποτελέσματα")
    : selectedCategory === "all"
      ? t("Tüm Menü", "Full Menu", "Πλήρες Μενού")
      : selectedCategory === "bestsellers"
        ? t("Trendler", "Trending", "Δημοφιλή")
        : translateText(selectedCategory, lang);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${pageShellCls}`}>
      {/* Sticky Minimal Top Header Bar (☰ Hamburger | Brand + Table | Search) */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${surfaceBgCls}`}>
        <div className="max-w-5xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t("Menüyü aç", "Open menu", "Άνοιγμα μενού")}
              className={`h-10 w-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${iconBtnCls}`}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goBackToCategories}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              {storeLogoUrl ? (
                <img
                  src={storeLogoUrl}
                  alt={storeName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-xl object-cover border border-black/10 shrink-0"
                />
              ) : (
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                    isDark
                      ? "bg-amber-500 text-slate-950"
                      : isAmber
                        ? "bg-amber-700 text-white"
                        : isEmerald
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-900 text-white"
                  }`}
                >
                  {storeName.substring(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-[15px] font-semibold tracking-tight leading-tight truncate">
                  {storeName}
                </h1>
                <p
                  className={`text-[11px] leading-tight truncate ${
                    isDark ? "text-slate-400" : isAmber ? "text-stone-600" : "text-slate-500"
                  }`}
                >
                  {activeTableId
                    ? `${t("Masa", "Table", "Τρ.")}: ${activeTableId}`
                    : t("Dijital Menü", "Digital Menu", "Ψηφιακό Μενού")}
                </p>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                const next = !prev;
                if (!next) setProductSearchQuery("");
                return next;
              });
            }}
            aria-label={t("Menüde ara", "Search menu", "Αναζήτηση")}
            className={`h-10 w-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${iconBtnCls}`}
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
        </div>

        {/* Collapsible Search Row */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="max-w-5xl mx-auto px-3 sm:px-5 pb-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                    placeholder={t(
                      "Ürün veya kategori ara...",
                      "Search dish or category...",
                      "Αναζήτηση πιάτου ή κατηγορίας..."
                    )}
                    className={`w-full pl-9 pr-9 py-2.5 rounded-xl text-[13.5px] border outline-none transition-colors ${
                      isDark
                        ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400 focus:border-amber-400"
                        : "bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500"
                    }`}
                  />
                  {productSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setProductSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={t("Temizle", "Clear", "Καθαρισμός")}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Container */}
      <main className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28 space-y-4">
        {/* Waiter Terminal Active HUD */}
        {isWaiterMode && activeWaiter && (
          <div className="p-2.5 px-3 bg-indigo-950 text-indigo-100 rounded-2xl border border-indigo-500/40 shadow-sm flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-white truncate">
                  {activeWaiter.name}
                  {activeWaiter.section ? ` · ${activeWaiter.section}` : ""}
                </p>
                <p className="text-[10.5px] text-indigo-200 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {activeTableId || t("Masa/Şezlong seçilmedi", "No zone selected", "Χωρίς επιλογή")}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowTableSelector(true)}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                {t("Masa", "Table", "Τρ.")}
              </button>
              <button
                type="button"
                onClick={handleExitWaiterMode}
                className="p-1.5 text-indigo-300 hover:text-white rounded-lg cursor-pointer"
                title={t("Garson Modundan Çık", "Exit Waiter Mode", "Έξοδος")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* VIEW 1: Editorial Photo-Blend Category Cards (Opening Screen) */}
        {!isShowingProducts ? (
          <DigitalMenuCategoryCards
            categories={categories}
            categoryCounts={categoryCounts}
            productsByCategory={productsByCategory}
            operatorCategoryMetaMap={operatorCategoryMetaMap}
            totalVisibleCount={visibleProducts.length}
            bestsellerCount={bestsellerCount}
            storeLogoUrl={storeLogoUrl}
            storeName={storeName}
            lang={lang}
            t={t}
            theme={activeTheme}
            onSelectCategory={openCategory}
          />
        ) : (
          /* VIEW 2: Selected Category / Search Dish List */
          <div className="space-y-3">
            {/* Back + Heading Row */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goBackToCategories}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12.5px] font-semibold transition-colors cursor-pointer min-h-[40px] ${inactiveChipCls}`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("Kategoriler", "Categories", "Κατηγορίες")}</span>
              </button>

              <div className="text-right min-w-0 flex-1">
                <h2 className="text-[16px] sm:text-[18px] font-semibold tracking-tight truncate">
                  {currentHeading}
                </h2>
                <p
                  className={`text-[11px] tabular-nums ${
                    isDark ? "text-slate-400" : isAmber ? "text-stone-600" : "text-slate-500"
                  }`}
                >
                  {filteredProducts.length} {t("ürün", "items", "προϊόντα")}
                </p>
              </div>
            </div>

            {/* Sibling Category Quick Switch Strip */}
            {!productSearchQuery.trim() && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("bestsellers");
                    setSelectedSubCategory("all");
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-[12px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer min-h-[36px] ${
                    selectedCategory === "bestsellers" ? activeChipCls : inactiveChipCls
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>{t("Trendler", "Trending", "Δημοφιλή")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSelectedSubCategory("all");
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[36px] ${
                    selectedCategory === "all" ? activeChipCls : inactiveChipCls
                  }`}
                >
                  {t("Tümü", "All", "Όλα")}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedSubCategory("all");
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[36px] ${
                      selectedCategory === cat ? activeChipCls : inactiveChipCls
                    }`}
                  >
                    {translateText(cat, lang)}
                  </button>
                ))}
              </div>
            )}

            {/* Subcategory Filter Chips (when category has >1 distinct sub) */}
            {!productSearchQuery.trim() && distinctSubCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                {distinctSubCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubCategory("all")}
                    className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedSubCategory === "all" ? activeChipCls : inactiveChipCls
                    }`}
                  >
                    {t("Tümü", "All", "Όλα")}
                  </button>
                )}
                {distinctSubCategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() =>
                      setSelectedSubCategory(selectedSubCategory === sub ? "all" : sub)
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedSubCategory === sub ? activeChipCls : inactiveChipCls
                    }`}
                  >
                    {translateText(sub, lang)}
                  </button>
                ))}
              </div>
            )}

            {/* Clean Horizontal Dish List */}
            <DigitalMenuProductGrid
              filteredProducts={filteredProducts}
              cart={cart}
              lang={lang}
              t={t}
              onOpenDetail={(prod) => setDetailProduct(prod)}
              handleProductClick={handleProductClick}
              updateQuantity={updateQuantity}
              removeFromCart={removeFromCart}
              storeLogoUrl={storeLogoUrl}
              storeName={storeName}
              theme={activeTheme}
            />
          </div>
        )}
      </main>

      {/* Slide-over ☰ Hamburger Command Menu Drawer */}
      <DigitalMenuCommandDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        store={store}
        lang={lang}
        setLang={setLang}
        t={t}
        theme={activeTheme}
        activeTableId={activeTableId}
        isWaiterMode={isWaiterMode}
        activeWaiter={activeWaiter}
        totalProductsCount={visibleProducts.length}
        bestsellerCount={bestsellerCount}
        onGoCategories={goBackToCategories}
        onGoAllProducts={() => openCategory("all")}
        onGoBestsellers={() => openCategory("bestsellers")}
        onOpenTableSelector={() => {
          setManualTableInput(activeTableId || "");
          setShowTableSelector(true);
        }}
        onOpenWaiterModal={() => setShowWaiterModal(true)}
        onExitWaiterMode={handleExitWaiterMode}
        onTableCall={handleTableCall}
      />

      {/* Full Product Detail Bottom Sheet (Allergens, Nutrition, Recipe, Gallery, Variants, Notes) */}
      <DigitalMenuProductDetailSheet
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToCart={addToCart}
        storeLogoUrl={storeLogoUrl}
        storeName={storeName}
        lang={lang}
        t={t}
        theme={activeTheme}
      />

      {/* Floating Cart Bar, Slide-up Cart Review Drawer & Order Success Banner */}
      <DigitalMenuCartDrawer
        cart={cart}
        totalCartPrice={totalCartPrice}
        showCart={showCart}
        setShowCart={setShowCart}
        orderSuccess={orderSuccess}
        isWaiterMode={isWaiterMode}
        lang={lang}
        t={t}
        updateQuantity={updateQuantity}
        updateNote={updateNote}
        removeFromCart={removeFromCart}
        placeOrder={placeOrder}
      />

      {/* Table / Sunbed / VIP Zone Selector Drawer */}
      <DigitalMenuTableSelectorDrawer
        showTableSelector={showTableSelector}
        setShowTableSelector={setShowTableSelector}
        activeTableId={activeTableId}
        setActiveTableId={setActiveTableId}
        manualTableInput={manualTableInput}
        setManualTableInput={setManualTableInput}
        tableSearchQuery={tableSearchQuery}
        setTableSearchQuery={setTableSearchQuery}
        waiterZoneCategory={waiterZoneCategory}
        setWaiterZoneCategory={setWaiterZoneCategory}
        allTables={allTables}
        t={t}
      />

      {/* Variant Selection Modal */}
      <DigitalMenuVariantModal
        variantModalProduct={variantModalProduct}
        setVariantModalProduct={setVariantModalProduct}
        addToCart={addToCart}
        lang={lang}
        t={t}
      />

      {/* Waiter Terminal PIN Login Modal */}
      <DigitalMenuWaiterPinModal
        showWaiterModal={showWaiterModal}
        setShowWaiterModal={setShowWaiterModal}
        store={store}
        storeId={storeId}
        waiterPinInput={waiterPinInput}
        setWaiterPinInput={setWaiterPinInput}
        waiterPinError={waiterPinError}
        setWaiterPinError={setWaiterPinError}
        selectedWaiterForPin={selectedWaiterForPin}
        setSelectedWaiterForPin={setSelectedWaiterForPin}
        onWaiterAuthenticated={handleWaiterAuthenticated}
        t={t}
      />
    </div>
  );
}
