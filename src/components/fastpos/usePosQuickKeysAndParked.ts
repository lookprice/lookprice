import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { api } from "../../services/api";
import type { PosQuickKey, QuickKeysPlacement } from "./PosQuickKeysBar";
import type { ParkedCartEntry } from "./PosParkedCartsModal";
import type { TouchNumpadConfig } from "./PosTouchNumpadModal";

interface UsePosQuickKeysAndParkedOptions {
  storeId?: number;
  branding?: any;
  lang: string;
  isCafeRestaurant: boolean;
  allProducts: any[];
  cart: any[];
  setCart: React.Dispatch<React.SetStateAction<any[]>>;
  paymentMethod: "cash" | "credit_card" | "room";
  setPaymentMethod: (m: "cash" | "credit_card" | "room") => void;
  selectedTable: string | null;
  setSelectedTable: (t: string | null) => void;
  setActiveSaleId: (id: number | null) => void;
}

export const usePosQuickKeysAndParked = ({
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
}: UsePosQuickKeysAndParkedOptions) => {
  const [quickKeys, setQuickKeys] = useState<PosQuickKey[]>(() => {
    if (Array.isArray(branding?.pos_quick_keys)) return branding.pos_quick_keys;
    try {
      const saved = localStorage.getItem(`pos_quick_keys_${storeId || "default"}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [quickKeysPlacement, setQuickKeysPlacement] = useState<QuickKeysPlacement>(() => {
    if (branding?.pos_quick_keys_position) return branding.pos_quick_keys_position;
    try {
      const saved = localStorage.getItem(`pos_quick_keys_pos_${storeId || "default"}`) as QuickKeysPlacement | null;
      return saved || "grid_top";
    } catch {
      return "grid_top";
    }
  });

  const [parkedCarts, setParkedCarts] = useState<ParkedCartEntry[]>(() => {
    if (Array.isArray(branding?.pos_parked_carts)) return branding.pos_parked_carts;
    try {
      const saved = localStorage.getItem(`pos_parked_carts_${storeId || "default"}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [touchNumpadEnabled, setTouchNumpadEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(`pos_touch_numpad_${storeId || "default"}`);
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
          localStorage.setItem(`pos_quick_keys_${storeId || "default"}`, JSON.stringify(branding.pos_quick_keys));
        } catch {}
      }
      if (branding?.pos_quick_keys_position) {
        setQuickKeysPlacement(branding.pos_quick_keys_position);
        try {
          localStorage.setItem(`pos_quick_keys_pos_${storeId || "default"}`, branding.pos_quick_keys_position);
        } catch {}
      }
    }
    if (Array.isArray(branding?.pos_parked_carts)) {
      setParkedCarts(branding.pos_parked_carts);
      try {
        localStorage.setItem(`pos_parked_carts_${storeId || "default"}`, JSON.stringify(branding.pos_parked_carts));
      } catch {}
    }
  }, [storeId, branding?.pos_quick_keys, branding?.pos_quick_keys_position, branding?.pos_parked_carts]);

  const saveQuickKeysConfig = async (nextKeys: PosQuickKey[], nextPlacement: QuickKeysPlacement) => {
    lastQuickKeysLocalSaveRef.current = Date.now();
    setQuickKeys(nextKeys);
    setQuickKeysPlacement(nextPlacement);
    if (branding && typeof branding === "object") {
      branding.pos_quick_keys = nextKeys;
      branding.pos_quick_keys_position = nextPlacement;
    }
    try {
      localStorage.setItem(`pos_quick_keys_${storeId || "default"}`, JSON.stringify(nextKeys));
      localStorage.setItem(`pos_quick_keys_pos_${storeId || "default"}`, nextPlacement);
    } catch {}
    if (storeId) {
      try {
        await api.updateBranding(
          {
            pos_quick_keys: nextKeys,
            pos_quick_keys_position: nextPlacement,
          },
          storeId
        );
      } catch (err) {
        console.error("Failed to persist pos_quick_keys:", err);
        toast.error(
          lang === "tr" ? "Hızlı tuş ayarları sunucuya kaydedilemedi." : "Failed to save quick keys to server."
        );
      }
    }
  };

  const addQuickKeyItemWithPrice = (key: PosQuickKey, resolvedPrice: number) => {
    const linkedProduct = key.productId
      ? allProducts.find((p) => Number(p.id) === Number(key.productId))
      : null;

    const resolvedTax = Number(key.tax_rate ?? linkedProduct?.tax_rate ?? branding?.default_tax_rate ?? 20);
    const formattedPrice = (Number(resolvedPrice) || 0).toFixed(2);
    setCart((prev) => {
      if (!key.askPrice) {
        const existingIdx = prev.findIndex(
          (item) =>
            item.quick_key_id === key.id &&
            String(item.price) === formattedPrice &&
            Number(item.tax_rate) === resolvedTax
        );
        if (existingIdx > -1) {
          return prev.map((it, idx) =>
            idx === existingIdx ? { ...it, quantity: Number(it.quantity || 1) + 1 } : it
          );
        }
      }
      return [
        ...prev,
        {
          id: linkedProduct ? Number(linkedProduct.id) : null,
          quick_key_id: key.id,
          cart_item_id: `qk_${key.id}_${key.askPrice ? Date.now() : "fixed"}`,
          name: key.label,
          base_name: key.label,
          quantity: 1,
          price: formattedPrice,
          tax_rate: resolvedTax,
          currency: branding?.default_currency || "TRY",
          barcode: linkedProduct?.barcode || "",
        },
      ];
    });
  };

  const handleTriggerQuickKey = (key: PosQuickKey) => {
    if (key.askPrice) {
      setNumpadConfig({
        title: key.label,
        subtitle:
          lang === "tr"
            ? `Açık ürün tutarını girin (KDV %${key.tax_rate})`
            : `Enter amount (VAT %${key.tax_rate})`,
        initialValue: "0",
        allowDecimal: true,
        unitSuffix: "₺",
        onConfirm: (val) => {
          const parsed = parseFloat(val);
          if (!Number.isNaN(parsed) && parsed > 0) {
            addQuickKeyItemWithPrice(key, parsed);
          } else {
            toast.warning(lang === "tr" ? "Geçerli bir tutar giriniz." : "Please enter a valid amount.");
          }
        },
      });
      return;
    }
    addQuickKeyItemWithPrice(key, Number(key.price || 0));
  };

  const persistParkedCarts = (nextList: ParkedCartEntry[]) => {
    setParkedCarts(nextList);
    try {
      localStorage.setItem(`pos_parked_carts_${storeId || "default"}`, JSON.stringify(nextList));
    } catch {}
    if (storeId) {
      api.updateBranding({ pos_parked_carts: nextList }, storeId).catch(() => {});
    }
  };

  const handleParkCurrentCart = () => {
    if (cart.length === 0) return;
    const idxNum = parkedCarts.length + 1;
    const nowIso = new Date().toISOString();
    const labelPrefix = selectedTable
      ? `${selectedTable}`
      : lang === "tr"
      ? `Müşteri #${idxNum}`
      : `Customer #${idxNum}`;
    const entry: ParkedCartEntry = {
      id: `park_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: labelPrefix,
      parkedAt: nowIso,
      items: cart,
      total: cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0),
      paymentMethod,
      tableName: selectedTable,
    };
    const nextList = [entry, ...parkedCarts];
    persistParkedCarts(nextList);
    setCart([]);
    setSelectedTable(null);
    setActiveSaleId(null);
    toast.success(
      lang === "tr" ? `Sepet "${entry.label}" olarak beklemeye alındı.` : `Cart parked as "${entry.label}".`
    );
  };

  const handleRestoreParkedCart = (entry: ParkedCartEntry, swapCurrent: boolean) => {
    let remaining = parkedCarts.filter((c) => c.id !== entry.id);
    if (swapCurrent && cart.length > 0) {
      const swapEntry: ParkedCartEntry = {
        id: `park_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: selectedTable
          ? `${selectedTable}`
          : lang === "tr"
          ? `Müşteri #${remaining.length + 1}`
          : `Customer #${remaining.length + 1}`,
        parkedAt: new Date().toISOString(),
        items: cart,
        total: cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * item.quantity, 0),
        paymentMethod,
        tableName: selectedTable,
      };
      remaining = [swapEntry, ...remaining];
    }
    persistParkedCarts(remaining);
    setCart(entry.items || []);
    if (entry.paymentMethod) setPaymentMethod(entry.paymentMethod);
    if (entry.tableName) {
      setSelectedTable(entry.tableName);
    } else if (isCafeRestaurant) {
      setSelectedTable(lang === "tr" ? "Tezgah / Hızlı" : "Counter");
    }
    setShowParkedModal(false);
    toast.success(lang === "tr" ? `"${entry.label}" sepete geri yüklendi.` : `Restored "${entry.label}".`);
  };

  const handleMergeParkedCart = (entry: ParkedCartEntry) => {
    setCart((prev) => [...prev, ...(entry.items || [])]);
    persistParkedCarts(parkedCarts.filter((c) => c.id !== entry.id));
    setShowParkedModal(false);
    toast.success(lang === "tr" ? `"${entry.label}" aktif sepetle birleştirildi.` : `Merged "${entry.label}".`);
  };

  const handleDeleteParkedCart = (id: string) => {
    persistParkedCarts(parkedCarts.filter((c) => c.id !== id));
  };

  const handleRenameParkedCart = (id: string, newLabel: string) => {
    persistParkedCarts(parkedCarts.map((c) => (c.id === id ? { ...c, label: newLabel } : c)));
  };

  const handleToggleTouchNumpad = () => {
    const next = !touchNumpadEnabled;
    setTouchNumpadEnabled(next);
    try {
      localStorage.setItem(`pos_touch_numpad_${storeId || "default"}`, JSON.stringify(next));
    } catch {}
    toast.info(
      next
        ? lang === "tr"
          ? "Dokunmatik POS Numpad aktif edildi."
          : "Touch POS Numpad enabled."
        : lang === "tr"
        ? "Dokunmatik Numpad otomatik açılımı kapatıldı."
        : "Touch POS Numpad auto-open disabled."
    );
  };

  return {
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
  };
};
