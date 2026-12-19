import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  X,
  AlertCircle,
  Edit3,
  Search,
  Flame,
  UserCheck,
  Smartphone,
  ConciergeBell,
  ReceiptText,
  ChevronDown,
  Check,
  LayoutGrid,
  MapPin,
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
import { DigitalMenuProductGrid } from "./digitalMenu/DigitalMenuProductGrid";
import { DigitalMenuCartDrawer } from "./digitalMenu/DigitalMenuCartDrawer";
import {
  DigitalMenuTableSelectorDrawer,
  WaiterZoneCategory,
} from "./digitalMenu/DigitalMenuTableSelectorDrawer";
import {
  DigitalMenuVariantModal,
  DigitalMenuWaiterPinModal,
} from "./digitalMenu/DigitalMenuModals";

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
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [productSearchQuery, setProductSearchQuery] = useState<string>("");
  const [variantModalProduct, setVariantModalProduct] = useState<any | null>(null);
  const [flippedProductId, setFlippedProductId] = useState<string | number | null>(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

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

  const handleWaiterAuthenticated = (waiter: StaffWaiter) => {
    setIsWaiterMode(true);
    setActiveWaiter(waiter);
    localStorage.setItem(`digitalMenuWaiterMode_${storeId}`, "true");
    localStorage.setItem(`digitalMenuWaiterUser_${storeId}`, JSON.stringify(waiter));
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
          Array.isArray(parsedCache)
            ? parsedCache.filter((p: any) => p.is_sellable !== false && p.is_web_sale !== false)
            : []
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
        const parsedProds = productsRes
          .filter((p: any) => p.is_sellable !== false && p.is_web_sale !== false)
          .map((p: any) => {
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

  const handleProductClick = (product: any) => {
    const { vars, hasVars } = parseProductVariants(product);
    if (hasVars && vars.length > 0) {
      setVariantModalProduct({ ...product, variants: vars });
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

      const rawPrice =
        selectedVariant && selectedVariant.price && parseFloat(selectedVariant.price) > 0
          ? selectedVariant.price
          : product.price;

      const displayName = selectedVariant
        ? `${product.name} (${selectedVariant.name})`
        : product.name;

      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          name: displayName,
          price: rawPrice,
          quantity: 1,
          note: "",
          selectedVariant: selectedVariant || null,
          selected_variant_name: selectedVariant ? selectedVariant.name : null,
        },
      ];
    });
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

  const categoryVisibilityMeta = React.useMemo(
    () => buildCategoryVisibilityMeta(store),
    [store]
  );

  const isPairVisible = React.useCallback(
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

  const visibleProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (p.is_web_sale === false) return false;
      const hasPrimary = Boolean(p.category && p.category.trim());
      const hasSecondary = Boolean(p.category_2 && p.category_2.trim());
      if (!hasPrimary && !hasSecondary) return true;
      const primaryOk = hasPrimary && isPairVisible(p.category, p.sub_category);
      const secondaryOk = hasSecondary && isPairVisible(p.category_2, p.sub_category_2);
      return primaryOk || secondaryOk;
    });
  }, [products, isPairVisible]);

  // Group products by category dynamically respecting operator_categories order & visibility
  const categories = React.useMemo(() => {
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

  // Group subcategories dynamically respecting operator_categories sub_categories order & visibility
  const subcategoriesMap = React.useMemo(() => {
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

  const availableSubCategories = React.useMemo(() => {
    if (selectedCategory === "all" || selectedCategory === "bestsellers") return [];
    return subcategoriesMap.get(selectedCategory.trim().toLocaleLowerCase("tr-TR")) || [];
  }, [selectedCategory, subcategoriesMap]);

  const distinctSubCategories = React.useMemo(() => {
    if (availableSubCategories.length === 0) return [];
    const catLower = selectedCategory.trim().toLocaleLowerCase("tr-TR");
    if (
      availableSubCategories.length === 1 &&
      availableSubCategories[0].trim().toLocaleLowerCase("tr-TR") === catLower
    ) {
      return [];
    }
    return availableSubCategories;
  }, [availableSubCategories, selectedCategory]);

  const categoryCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    const norm = (val?: string) => String(val || "").trim().toLocaleLowerCase("tr-TR");
    categories.forEach((cat) => {
      const catKey = norm(cat);
      const count = visibleProducts.filter(
        (p) =>
          (norm(p.category) === catKey && isPairVisible(p.category, p.sub_category)) ||
          (norm(p.category_2) === catKey && isPairVisible(p.category_2, p.sub_category_2))
      ).length;
      map.set(cat, count);
    });
    return map;
  }, [categories, visibleProducts, isPairVisible]);

  const bestsellerCount = React.useMemo(() => {
    const explicit = visibleProducts.filter((p) => p.is_bestseller);
    return explicit.length > 0 ? explicit.length : Math.min(visibleProducts.length, 6);
  }, [visibleProducts]);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handleOutsideClick = (e: PointerEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCategoryMenuOpen(false);
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [categoryMenuOpen]);

  const filteredProducts = React.useMemo(() => {
    let list = [...visibleProducts];

    if (productSearchQuery.trim()) {
      return list.filter((p) => matchProductSearch(p, productSearchQuery));
    }

    if (selectedCategory === "bestsellers") {
      const explicitBestsellers = list.filter((p) => p.is_bestseller);
      return explicitBestsellers.length > 0 ? explicitBestsellers : list.slice(0, 6);
    } else if (selectedCategory !== "all") {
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

  return (
    <div
      className={`min-h-screen flex justify-center py-0 md:py-8 digital-menu-compact transition-colors duration-300 ${
        isDark
          ? "bg-slate-950 text-slate-100"
          : isAmber
            ? "bg-stone-900 text-stone-900"
            : isEmerald
              ? "bg-emerald-950 text-slate-900"
              : "bg-slate-100/60 text-slate-900"
      }`}
    >
      <div
        className={`w-full max-w-xl md:max-w-md min-h-screen md:min-h-0 p-3.5 pb-24 relative shadow-2xl md:border md:rounded-[2.5rem] overflow-hidden transition-colors duration-300 ${
          isDark
            ? "bg-slate-900 border-slate-800 text-slate-100"
            : isAmber
              ? "bg-stone-50 border-amber-200 text-stone-900"
              : isEmerald
                ? "bg-white border-emerald-100 text-slate-900"
                : "bg-slate-50 border-slate-200 text-slate-900"
        }`}
      >
        {/* Top Right Language Switcher */}
        <div
          className={`absolute top-3.5 right-3.5 z-30 flex items-center gap-0.5 p-0.5 rounded-xl shadow-sm border ${
            isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200/90"
          }`}
        >
          {(["tr", "en", "el"] as DigitalMenuLang[]).map((code) => (
            <button
              key={code}
              onClick={() => setLang(code)}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold tracking-wide transition-all cursor-pointer ${
                lang === code
                  ? isAmber
                    ? "bg-amber-600 text-white"
                    : isEmerald
                      ? "bg-emerald-600 text-white"
                      : "bg-indigo-600 text-white"
                  : isDark
                    ? "text-slate-300 hover:text-white"
                    : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Waiter Terminal Sticky HUD */}
        {isWaiterMode && activeWaiter && (
          <div className="mb-2.5 p-2.5 bg-indigo-950 text-indigo-100 rounded-2xl border border-indigo-500/50 shadow-lg flex items-center justify-between gap-2 animate-fade-in">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white flex items-center gap-1.5 truncate">
                  <UserCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{activeWaiter.name}</span>
                  <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-indigo-800/80 text-indigo-200 font-normal">
                    {activeWaiter.section || "Saha"}
                  </span>
                </div>
                <div className="text-[10px] text-indigo-200 font-medium flex items-center gap-1 truncate mt-0.5">
                  <MapPin className="w-3 h-3 text-indigo-300 shrink-0" />
                  <span className="truncate">
                    {activeTableId
                      ? `${t("Aktif Konum", "Active Location", "Θέση")}: ${activeTableId}`
                      : t("Masa/Şezlong Seçiniz", "Select Table/Sunbed", "Επιλέξτε")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowTableSelector(true)}
                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10.5px] font-semibold transition-all flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>{t("Alan Seç", "Pick Zone", "Επιλογή")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsWaiterMode(false);
                  setActiveWaiter(null);
                  localStorage.removeItem(`digitalMenuWaiterMode_${storeId}`);
                  localStorage.removeItem(`digitalMenuWaiterUser_${storeId}`);
                }}
                className="p-1 text-indigo-300 hover:text-white hover:bg-indigo-900 rounded-md transition-all cursor-pointer"
                title={t("Garson Modundan Çık", "Exit Waiter Mode", "Έξοδος")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Streamlined Compact Brand Header + Unified Search & Animated Action Row */}
        <header
          className={`p-2.5 sm:p-3 rounded-2xl shadow-2xs mb-2.5 border space-y-2 animate-fade-in transition-colors ${
            isDark
              ? "bg-slate-800/90 border-slate-700/80 text-white"
              : isAmber
                ? "bg-white border-amber-200/80 text-stone-900"
                : isEmerald
                  ? "bg-white border-emerald-100 text-slate-900"
                  : "bg-white border-slate-200/80 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pr-24">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="h-9 w-9 rounded-xl object-cover border border-slate-100 shrink-0 shadow-2xs"
                />
              ) : (
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center font-semibold text-sm shrink-0 ${
                    isDark
                      ? "bg-slate-700 text-amber-400"
                      : isAmber
                        ? "bg-amber-100 text-amber-800"
                        : isEmerald
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-indigo-50 text-indigo-600"
                  }`}
                >
                  {store.name?.substring(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1
                  className={`text-[13.5px] font-semibold tracking-tight truncate leading-tight ${
                    isDark ? "text-white" : "text-slate-900"
                  }`}
                >
                  {store.name}
                </h1>
                <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                  {activeTableId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setManualTableInput(activeTableId);
                        setShowTableSelector(true);
                      }}
                      className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-semibold border border-rose-200/60 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span className="truncate max-w-[125px]">
                        {t("Masa", "Table", "Τρ.")}: {activeTableId}
                      </span>
                      <Edit3 className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setManualTableInput("");
                        setShowTableSelector(true);
                      }}
                      className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[10px] font-semibold border border-amber-200/70 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span>{t("Masa Seç", "Pick Table", "Τραπέζι")}</span>
                      <AlertCircle className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                    </button>
                  )}

                  {!isWaiterMode && (
                    <button
                      type="button"
                      onClick={() => setShowWaiterModal(true)}
                      className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-semibold border border-indigo-200/60 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Smartphone className="w-2.5 h-2.5 text-indigo-600 shrink-0" />
                      <span>{t("Garson", "Waiter", "Σερβ.")}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Single Row: Half-Width Search + Modern Animated Service Action Buttons */}
          <div className="flex items-center gap-1.5">
            <div className="relative w-[48%] sm:w-[50%] shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={productSearchQuery}
                onChange={(e) => setProductSearchQuery(e.target.value)}
                placeholder={t("Menüde ara...", "Search menu...", "Αναζήτηση...")}
                className={`w-full pl-7 pr-6 py-1.5 rounded-xl text-[11.5px] font-medium outline-none transition-all border ${
                  isDark
                    ? "bg-slate-900/80 border-slate-700 text-slate-100 placeholder-slate-400 focus:border-indigo-400"
                    : "bg-slate-50 border-slate-200/90 text-slate-700 placeholder-slate-400 focus:border-indigo-500 focus:bg-white"
                }`}
              />
              {productSearchQuery && (
                <button
                  type="button"
                  onClick={() => setProductSearchQuery("")}
                  aria-label={t("Aramayı temizle", "Clear search", "Καθαρισμός")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex-1 min-w-0 flex items-center gap-1.5 justify-end">
              <button
                type="button"
                onClick={() => handleTableCall("Garson Çağır")}
                title={t("Garson Çağır", "Call Waiter", "Κλήση Σερβιτόρου")}
                aria-label={t("Garson Çağır", "Call Waiter", "Κλήση Σερβιτόρου")}
                className={`flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border text-[10.5px] font-semibold transition-all cursor-pointer active:scale-95 ${
                  isDark
                    ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
                    : "bg-amber-50/90 hover:bg-amber-100 text-amber-800 border-amber-200/80"
                }`}
              >
                <motion.span
                  className="inline-flex shrink-0 origin-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [0, -16, 16, -12, 12, 0], y: [0, -1, 0, -1, 0] }
                  }
                  transition={{ duration: 0.85, repeat: Infinity, repeatDelay: 3.6, ease: "easeInOut" }}
                >
                  <ConciergeBell className="w-3.5 h-3.5 text-amber-500" />
                </motion.span>
                <span className="truncate">{t("Garson Çağır", "Call Waiter", "Σερβιτόρος")}</span>
              </button>

              <button
                type="button"
                onClick={() => handleTableCall("Hesap İste")}
                title={t("Hesap İste", "Request Bill", "Λογαριασμός")}
                aria-label={t("Hesap İste", "Request Bill", "Λογαριασμός")}
                className={`flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border text-[10.5px] font-semibold transition-all cursor-pointer active:scale-95 ${
                  isDark
                    ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30"
                    : "bg-emerald-50/90 hover:bg-emerald-100 text-emerald-800 border-emerald-200/80"
                }`}
              >
                <motion.span
                  className="inline-flex shrink-0"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: [0, -2, 0], rotate: [0, -5, 5, 0] }
                  }
                  transition={{ duration: 1.0, repeat: Infinity, repeatDelay: 4.8, ease: "easeInOut" }}
                >
                  <ReceiptText className="w-3.5 h-3.5 text-emerald-600" />
                </motion.span>
                <span className="truncate">{t("Hesap İste", "Bill", "Λογαριασμός")}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Warning alert if no table is selected */}
        {!activeTableId && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 mb-2.5 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg shrink-0">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 text-[11.5px] leading-tight">
                  {t("Masa Belirtilmedi", "No Table Specified", "Δεν έχει καθοριστεί τραπέζι")}
                </p>
                <p className="text-[10px] text-slate-500 font-medium leading-tight truncate">
                  {t("Sipariş için masa seçin.", "Select a table for ordering.", "Επιλέξτε τραπέζι.")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setManualTableInput("");
                setShowTableSelector(true);
              }}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10.5px] font-semibold transition-all shadow-xs cursor-pointer shrink-0 ml-1.5"
            >
              {t("Masa Seç", "Select Table", "Επιλογή")}
            </button>
          </div>
        )}

        {/* Single-Row Collapsible Category Dropdown + Inline Subcategories (Zero Category Inflation) */}
        <div className="mb-3 flex items-center gap-1.5 relative z-20">
          <div ref={categoryDropdownRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCategoryMenuOpen((prev) => !prev)}
              aria-expanded={categoryMenuOpen}
              aria-haspopup="listbox"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-semibold border shadow-2xs transition-all cursor-pointer max-w-[205px] ${
                productSearchQuery.trim()
                  ? isDark
                    ? "bg-slate-800 text-slate-100 border-slate-700"
                    : "bg-white text-slate-800 border-slate-200"
                  : selectedCategory !== "all"
                    ? isAmber
                      ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                      : isEmerald
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                    : isDark
                      ? "bg-slate-800 text-white border-slate-700"
                      : "bg-slate-900 text-white border-slate-900 shadow-sm"
              }`}
            >
              {productSearchQuery.trim() ? (
                <Search className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              ) : selectedCategory === "bestsellers" ? (
                <Flame className="w-3.5 h-3.5 text-orange-300 shrink-0" />
              ) : (
                <LayoutGrid className="w-3.5 h-3.5 opacity-90 shrink-0" />
              )}
              <span className="truncate">
                {productSearchQuery.trim()
                  ? t("Arama", "Search", "Αναζήτηση")
                  : selectedCategory === "all"
                    ? t("Tüm Menü", "Full Menu", "Πλήρες Μενού")
                    : selectedCategory === "bestsellers"
                      ? t("Trendler", "Trending", "Τάσεις")
                      : translateText(selectedCategory, lang)}
              </span>
              <span className="text-[10.5px] opacity-80 font-medium tabular-nums shrink-0">
                · {filteredProducts.length}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-80 shrink-0 transition-transform duration-200 ${
                  categoryMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {categoryMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  role="listbox"
                  className={`absolute left-0 top-full mt-1.5 w-60 max-w-[82vw] max-h-72 overflow-y-auto custom-scrollbar rounded-2xl shadow-xl border p-1.5 z-40 ${
                    isDark
                      ? "bg-slate-800 border-slate-700 text-slate-100"
                      : "bg-white border-slate-200 text-slate-800"
                  }`}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedCategory === "all" && !productSearchQuery}
                    onClick={() => {
                      setSelectedCategory("all");
                      setSelectedSubCategory("all");
                      setProductSearchQuery("");
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      selectedCategory === "all" && !productSearchQuery
                        ? isDark
                          ? "bg-indigo-500/20 text-indigo-300"
                          : "bg-indigo-50 text-indigo-700"
                        : isDark
                          ? "hover:bg-slate-700/70 text-slate-200"
                          : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <LayoutGrid className="w-3.5 h-3.5 opacity-75 shrink-0" />
                      <span className="truncate">{t("Tüm Menü", "Full Menu", "Πλήρες Μενού")}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10.5px] opacity-60 tabular-nums">{visibleProducts.length}</span>
                      {selectedCategory === "all" && !productSearchQuery && (
                        <Check className="w-3.5 h-3.5 text-indigo-500" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedCategory === "bestsellers" && !productSearchQuery}
                    onClick={() => {
                      setSelectedCategory("bestsellers");
                      setSelectedSubCategory("all");
                      setProductSearchQuery("");
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      selectedCategory === "bestsellers" && !productSearchQuery
                        ? isDark
                          ? "bg-orange-500/20 text-orange-300"
                          : "bg-orange-50 text-orange-700"
                        : isDark
                          ? "hover:bg-slate-700/70 text-slate-200"
                          : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="truncate">{t("Trendler", "Trending", "Τάσεις")}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10.5px] opacity-60 tabular-nums">{bestsellerCount}</span>
                      {selectedCategory === "bestsellers" && !productSearchQuery && (
                        <Check className="w-3.5 h-3.5 text-orange-500" />
                      )}
                    </span>
                  </button>

                  {categories.length > 0 && (
                    <div
                      className={`my-1 border-t ${
                        isDark ? "border-slate-700/80" : "border-slate-100"
                      }`}
                    />
                  )}

                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat && !productSearchQuery;
                    const count = categoryCounts.get(cat) || 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setSelectedSubCategory("all");
                          setProductSearchQuery("");
                          setCategoryMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? isDark
                              ? "bg-indigo-500/20 text-indigo-300"
                              : "bg-indigo-50 text-indigo-700"
                            : isDark
                              ? "hover:bg-slate-700/70 text-slate-200"
                              : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <span className="truncate">{translateText(cat, lang)}</span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10.5px] opacity-60 tabular-nums">{count}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-indigo-500" />}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Inline Subcategories / Search Status on the exact same horizontal line */}
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
            {productSearchQuery.trim() ? (
              <button
                type="button"
                onClick={() => setProductSearchQuery("")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isDark
                    ? "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className="truncate max-w-[140px]">"{productSearchQuery}"</span>
                <X className="w-3 h-3 opacity-70" />
              </button>
            ) : (
              distinctSubCategories.length > 0 && (
                <>
                  {distinctSubCategories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubCategory("all")}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        selectedSubCategory === "all"
                          ? isDark
                            ? "bg-slate-200 text-slate-900"
                            : "bg-slate-800 text-white"
                          : isDark
                            ? "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                            : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100"
                      }`}
                    >
                      {t("Tümü", "All", "Όλα")}
                    </button>
                  )}
                  {distinctSubCategories.map((sub) => {
                    const isSelected = selectedSubCategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() =>
                          setSelectedSubCategory(selectedSubCategory === sub ? "all" : sub)
                        }
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                          isSelected
                            ? isDark
                              ? "bg-slate-200 text-slate-900"
                              : "bg-slate-800 text-white"
                            : isDark
                              ? "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                              : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100"
                        }`}
                      >
                        {translateText(sub, lang)}
                      </button>
                    );
                  })}
                </>
              )
            )}
          </div>
        </div>

        {/* 2-Column 3D Flip Product Grid */}
        <DigitalMenuProductGrid
          filteredProducts={filteredProducts}
          cart={cart}
          lang={lang}
          t={t}
          flippedProductId={flippedProductId}
          setFlippedProductId={setFlippedProductId}
          handleProductClick={handleProductClick}
          updateQuantity={updateQuantity}
          removeFromCart={removeFromCart}
          storeLogoUrl={String(store?.logo_url || store?.branding?.logo_url || "").trim()}
          storeName={String(store?.branding?.store_name || store?.name || "").trim()}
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
    </div>
  );
}
