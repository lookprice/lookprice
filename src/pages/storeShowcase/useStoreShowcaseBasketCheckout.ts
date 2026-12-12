import React, { useState, useEffect, useMemo } from "react";
import { getExchangeRate } from "../../services/currencyService";
import { api } from "../../services/api";
import { Product, Store as StoreInfo } from "../../types";
import { normalizeCurrencyCode } from "../../utils/currencyConversion";

export interface BasketItem extends Product {
  quantity: number;
}

export type ShowcasePaymentMethod =
  | "credit_card"
  | "bank_transfer"
  | "cod"
  | "cash_on_delivery"
  | "payoneer"
  | "paypal"
  | "iyzico"
  | "store_reservation";

interface UseStoreShowcaseBasketCheckoutParams {
  store: StoreInfo | null;
  slug?: string;
  lang: string;
  basket: BasketItem[];
  setBasket: React.Dispatch<React.SetStateAction<BasketItem[]>>;
  customer: any;
  customerInfo: any;
  applyAuthenticatedCustomer: (token: string, customerObj: any) => Promise<void>;
}

export const useStoreShowcaseBasketCheckout = ({
  store,
  slug,
  lang,
  basket,
  setBasket,
  customer,
  customerInfo,
  applyAuthenticatedCustomer
}: UseStoreShowcaseBasketCheckoutParams) => {
  const [isBasketOpen, setIsBasketOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const [paymentMethod, setPaymentMethod] = useState<ShowcasePaymentMethod>("credit_card");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<number | null>(null);
  const [checkoutPaymentCurrency, setCheckoutPaymentCurrency] = useState<string>("TRY");
  const [paymentReceiptData, setPaymentReceiptData] = useState<string | null>(null);
  const [paymentReceiptName, setPaymentReceiptName] = useState<string | null>(null);
  const [orderSummary, setOrderSummary] = useState<any>(null);
  const [iyzicoPaymentUrl] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const [basketTotal, setBasketTotal] = useState(0);
  const [basketSubtotal, setBasketSubtotal] = useState(0);
  const [basketShippingTotal, setBasketShippingTotal] = useState(0);
  const [basketItemPrices, setBasketItemPrices] = useState<Record<string | number, number>>({});

  // Load persisted basket for slug
  useEffect(() => {
    if (slug) {
      const savedBasket = localStorage.getItem(`basket_${slug}`);
      if (savedBasket) {
        try { setBasket(JSON.parse(savedBasket)); } catch {}
      }
    }
  }, [slug]);

  // Persist basket to localStorage
  useEffect(() => {
    if (slug) {
      localStorage.setItem(`basket_${slug}`, JSON.stringify(basket));
    }
  }, [basket, slug]);

  // Sync cart with DB on change when logged in
  useEffect(() => {
    if (customer && store && basket.length > 0) {
      api.saveCustomerCart({
        customerId: customer.id,
        storeId: store.id,
        items: basket
      });
    }
  }, [basket, customer, store]);

  const basketByBranch = useMemo(() => {
    const groups: Record<string, BasketItem[]> = {};
    basket.forEach((item) => {
      const branch = item.branch_name || store?.name || "Ana Şube";
      if (!groups[branch]) groups[branch] = [];
      groups[branch].push(item);
    });
    return groups;
  }, [basket, store?.name]);

  const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);

  const storeBaseCurrency = normalizeCurrencyCode(store?.default_currency || store?.currency || "TRY");

  const availableWebPayCurrencies = useMemo(() => {
    if (!store) return [storeBaseCurrency];
    const ps = store.payment_settings || {};
    const allowConv = ps.allow_web_currency_conversion !== false;
    if (storeBaseCurrency === "TRY" || !allowConv) return [storeBaseCurrency];
    const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
    return Array.from(
      new Set([
        storeBaseCurrency,
        ...publicBanks.map((b: any) => normalizeCurrencyCode(b.currency || storeBaseCurrency)),
        ...(ps.iyzico_enabled ? ["TRY"] : []),
      ])
    );
  }, [store, storeBaseCurrency]);

  // Sync default payment method & payment currency strictly with active payment_settings from store panel
  useEffect(() => {
    if (!store) return;
    const ps = store.payment_settings || {};
    const cardEnabled = Boolean(
      ps.iyzico_enabled ||
      ps.credit_card_enabled === true ||
      ps.paytr_enabled ||
      ps.paypal_enabled ||
      ps.payoneer_enabled
    );
    const bankEnabled = Boolean(ps.bank_transfer_enabled);
    const codEnabled = Boolean(ps.cod_enabled);
    const reservationEnabled = Boolean(ps.store_reservation);

    const isCurrentValid =
      ((paymentMethod === "credit_card" || paymentMethod === "iyzico" || paymentMethod === "paypal" || paymentMethod === "payoneer") && cardEnabled) ||
      (paymentMethod === "bank_transfer" && bankEnabled) ||
      ((paymentMethod === "cod" || paymentMethod === "cash_on_delivery") && codEnabled) ||
      (paymentMethod === "store_reservation" && reservationEnabled);

    if (!isCurrentValid) {
      if (cardEnabled) setPaymentMethod("credit_card");
      else if (bankEnabled) setPaymentMethod("bank_transfer");
      else if (codEnabled) setPaymentMethod("cod");
      else if (reservationEnabled) setPaymentMethod("store_reservation");
    }

    if (!availableWebPayCurrencies.includes(checkoutPaymentCurrency)) {
      setCheckoutPaymentCurrency(storeBaseCurrency);
    }

    const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
    if (publicBanks.length > 0 && (selectedBankAccountId === null || !publicBanks.some((b: any) => b.id === selectedBankAccountId))) {
      setSelectedBankAccountId(publicBanks[0].id);
    }
  }, [store, paymentMethod, selectedBankAccountId, availableWebPayCurrencies, checkoutPaymentCurrency, storeBaseCurrency]);

  const addToBasket = (product: Product & { selectedVariant?: any; selected_variant_name?: string; selected_variant_id?: any }) => {
    setBasket((prev) => {
      const variantObj = product.selectedVariant || null;
      const variantName = product.selected_variant_name || (variantObj ? variantObj.name : null);
      const variantId = product.selected_variant_id || (variantObj ? variantObj.id : null);
      const variantPrice = product.price;

      const cartKey = `${product.id}_${variantName || 'default'}_${product.branch_name || 'main'}`;

      const existingIndex = prev.findIndex((item: any) =>
        (item.cart_key ? item.cart_key === cartKey : (item.id === product.id && item.selected_variant_name === variantName))
      );

      if (existingIndex > -1) {
        return prev.map((item: any, idx: number) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      const displayName = variantName ? `${product.name} (${variantName})` : product.name;

      return [...prev, {
        ...product,
        cart_key: cartKey,
        title: displayName,
        name: displayName,
        price: variantPrice,
        quantity: 1,
        selectedVariant: variantObj,
        selected_variant_name: variantName,
        selected_variant_id: variantId,
        variant_barcode: variantObj?.barcode || null
      }];
    });
  };

  useEffect(() => {
    const calculateTotal = async () => {
      if (!store?.currency) return;
      let subtotal = 0;
      let maxShippingCost = 0;
      const newPrices: Record<string | number, number> = {};

      for (const item of basket) {
        const itemPrice = Number(item.price) || 0;
        let shippingCost = 0;
        let matchedProfile: any = null;

        if (item.shipping_profile_id && store.shipping_profiles) {
          matchedProfile = store.shipping_profiles.find((p: any) => String(p.id) === String(item.shipping_profile_id));
        }

        if (!matchedProfile && store.shipping_profiles) {
          const itemCat = String(item.category || "").trim().toLowerCase();
          const itemSubcat = String(item.sub_category || "").trim().toLowerCase();
          for (const p of store.shipping_profiles) {
            if (p.sub_categories_str && itemSubcat) {
              const subcats = p.sub_categories_str.split(",").map((s: string) => s.trim().toLowerCase()).filter(Boolean);
              if (subcats.includes(itemSubcat)) { matchedProfile = p; break; }
            }
            if (p.categories_str && itemCat) {
              const cats = p.categories_str.split(",").map((s: string) => s.trim().toLowerCase()).filter(Boolean);
              if (cats.includes(itemCat)) matchedProfile = p;
            }
          }
        }

        if (matchedProfile) {
          let profileCost = Number(matchedProfile.cost) || 0;
          if (matchedProfile.currency && matchedProfile.currency !== store.currency) {
            const sRate = await getExchangeRate(matchedProfile.currency, store.currency);
            profileCost = profileCost * sRate;
          }
          shippingCost = profileCost;
        }

        if (shippingCost > maxShippingCost) maxShippingCost = shippingCost;
        let convertedItemPrice = itemPrice;
        if (item.currency && item.currency !== store.currency) {
          const rate = await getExchangeRate(item.currency, store.currency);
          convertedItemPrice = itemPrice * rate;
        }
        const itemKey = (item as any).cart_key || item.id;
        newPrices[itemKey] = convertedItemPrice;
        subtotal += convertedItemPrice * item.quantity;
      }

      setBasketItemPrices(newPrices);
      setBasketSubtotal(subtotal);
      setBasketShippingTotal(maxShippingCost);
      setBasketTotal(subtotal + maxShippingCost);
    };
    calculateTotal();
  }, [basket, store?.currency, store?.shipping_profiles]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || basket.length === 0) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const selectedLocation = formData.get("selected_store_location");

    if (paymentMethod === "store_reservation" && ((store?.locations && store.locations.length > 0) || (store?.branches && store.branches.length > 0)) && !selectedLocation) {
      setOrderError(lang === "tr" ? "Lütfen bir mağaza seçin." : "Please select a store.");
      return;
    }

    if (
      paymentMethod === "bank_transfer" &&
      store?.payment_settings?.bank_transfer_receipt_mode === "required" &&
      !paymentReceiptData
    ) {
      setOrderError(
        lang === "tr"
          ? "Banka havalesi ile siparişi tamamlamak için lütfen ödeme dekontunuzu yükleyin."
          : "Please upload your bank transfer receipt to complete the order."
      );
      return;
    }

    const activeCustomer = customer || (typeof window !== "undefined" && localStorage.getItem("customer") ? JSON.parse(localStorage.getItem("customer") || "null") : null);
    if (!activeCustomer) {
      const phoneDigits = String(customerInfo.phone || "").replace(/\D/g, "");
      if (phoneDigits.length < 10) {
        setOrderError(
          lang === "tr"
            ? "Siparişinizi ve kargonuzu takip edebilmeniz için lütfen geçerli bir cep telefonu numarası girin."
            : "Please enter a valid mobile phone number to track your order."
        );
        return;
      }
      if (!customerInfo.password || String(customerInfo.password).trim().length < 4) {
        setOrderError(
          lang === "tr"
            ? "Sipariş takip hesabınız için lütfen en az 4 karakterli bir şifre / PIN belirleyin."
            : "Please set a password or PIN of at least 4 characters for your order tracking account."
        );
        return;
      }
    }

    setCheckoutStatus("loading");
    setOrderError(null);
    setOrderSummary(null);
    try {
      const itemsWithConvertedPrices = await Promise.all(basket.map(async (item: any) => {
        let finalPrice = Number(item.price) || 0;
        if (item.currency && item.currency !== store.currency) {
          const rate = await getExchangeRate(item.currency, store.currency);
          finalPrice = finalPrice * rate;
        }
        return {
          productId: item.id,
          name: item.name,
          barcode: item.variant_barcode || item.barcode,
          quantity: item.quantity,
          price: finalPrice,
          original_price: Number(item.price) || 0,
          original_currency: item.currency || store.currency || "TRY",
          tax_rate: item.tax_rate !== undefined && item.tax_rate !== null && item.tax_rate !== "" ? Number(item.tax_rate) : undefined,
          branch_name: item.branch_name,
          branch_id: item.store_id,
          selected_variant_id: item.selected_variant_id || item.selectedVariant?.id || null,
          selected_variant_name: item.selected_variant_name || item.selectedVariant?.name || null,
        };
      }));

      if (basketShippingTotal > 0) {
        itemsWithConvertedPrices.push({
          productId: null as any, name: lang === "tr" ? "Kargo Ücreti" : "Shipping Fee", barcode: "SHIPPING",
          quantity: 1, price: basketShippingTotal,
          original_price: basketShippingTotal,
          original_currency: store.currency || "TRY",
          tax_rate: store?.default_tax_rate !== undefined && store?.default_tax_rate !== null ? Number(store.default_tax_rate) : undefined,
          branch_name: "", branch_id: 0,
          selected_variant_id: null, selected_variant_name: null,
        });
      }

      const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
      const effectiveBankAccountId =
        paymentMethod === "bank_transfer"
          ? (selectedBankAccountId ?? publicBanks[0]?.id ?? null)
          : null;

      const effectiveCheckoutPayCurr =
        paymentMethod === "credit_card" && Boolean(store?.payment_settings?.iyzico_enabled) && storeBaseCurrency !== "TRY"
          ? "TRY"
          : checkoutPaymentCurrency;

      const res = await api.createPublicSale({
        storeId: store.id, items: itemsWithConvertedPrices,
        customerName: `${customerInfo.name} ${customerInfo.surname}`.trim(),
        customerPhone: customerInfo.phone, customerEmail: customerInfo.email,
        customerPassword: !customer ? customerInfo.password : undefined,
        customerAddress: paymentMethod === "store_reservation" ? `Mağazadan Teslim: ${selectedLocation}` : customerInfo.address,
        customerDistrict: customerInfo.district,
        customerCity: customerInfo.city, customerCountry: customerInfo.country, customerTcId: customerInfo.tc_id,
        total: basketTotal, currency: storeBaseCurrency, paymentCurrency: effectiveCheckoutPayCurr, paymentMethod: paymentMethod,
        createAccount: !customer ? true : customerInfo.createAccount, customerId: customer?.id,
        selectedBankAccountId: effectiveBankAccountId,
        paymentReceiptData: paymentMethod === "bank_transfer" ? paymentReceiptData : null,
        paymentReceiptName: paymentMethod === "bank_transfer" ? paymentReceiptName : null,
      });

      if (res.error) throw new Error(res.error);

      if (res.authToken && res.customer) {
        await applyAuthenticatedCustomer(res.authToken, res.customer);
      }

      if (res.paymentProvider === "iyzico" && res.initializeUrl) {
        const initRes = await fetch(res.initializeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ saleId: res.saleId, paymentMethod: "iyzico" }),
        });
        const initData = await initRes.json();
        if (initData.success && (initData.paymentPageUrl || initData.payWithIyzicoPageUrl)) {
          const redirectUrl = initData.paymentPageUrl || initData.payWithIyzicoPageUrl;
          window.location.href = redirectUrl;
          return;
        } else {
          const detailedErr = initData.details ? `${initData.error || ''} (${initData.details})`.trim() : (initData.error || (lang === "tr" ? "İyzico Sanal POS hizmetimiz şu anda bakım / güncelleme aşamasındadır. Lütfen Banka Havalesi veya Kapıda Ödeme gibi alternatif ödeme yöntemlerimizi tercih ediniz." : "Iyzico payment could not be initialized. Please choose an alternative payment method."));
          throw new Error(detailedErr);
        }
      }

      if (res.redirectUrl) { window.location.href = res.redirectUrl; return; }
      setOrderSummary({
        saleId: res.saleId,
        items: itemsWithConvertedPrices,
        totalAmount: basketTotal,
        payableTotal: res.payableTotal ?? basketTotal,
        payableCurrency: res.payableCurrency || effectiveCheckoutPayCurr,
        originalTotal: res.originalTotal ?? basketTotal,
        originalCurrency: res.originalCurrency || storeBaseCurrency,
        appliedDisplayRate: res.appliedDisplayRate,
        paymentMethod,
        orderStatus: res.orderStatus || "pending",
        receiptStatus: res.receiptStatus || (paymentReceiptData ? "uploaded" : "none"),
        customerPhone: customerInfo.phone,
        customerEmail: customerInfo.email,
        selectedBankAccountId: effectiveBankAccountId,
      });
      setCheckoutStatus("success");
      setBasket([]);
      setPaymentReceiptData(null);
      setPaymentReceiptName(null);
      if (paymentMethod !== "bank_transfer") {
        setTimeout(() => { setIsCheckoutModalOpen(false); setCheckoutStatus("idle"); }, 3500);
      }
    } catch (err: any) {
      setCheckoutStatus("error");
      console.error("Checkout error:", err);
      let userMessage = err.message || (lang === "tr" ? "Ödeme işlemi sırasında bir hata oluştu." : "An error occurred during payment.");
      if (!userMessage || userMessage.toLowerCase().includes("failed to fetch")) {
        userMessage = lang === "tr"
          ? "İyzico Sanal POS hizmetimiz şu anda bakım / güncelleme aşamasındadır. Lütfen Banka Havalesi veya Kapıda Ödeme gibi alternatif ödeme yöntemlerimizi tercih ediniz."
          : "Our virtual POS payment service is currently under maintenance. Please choose an alternative payment method such as Bank Transfer or Cash on Delivery.";
      }
      setOrderError(userMessage);
    }
  };

  return {
    basket,
    setBasket,
    isBasketOpen,
    setIsBasketOpen,
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    checkoutStatus,
    setCheckoutStatus,
    basketByBranch,
    basketCount,
    basketTotal,
    basketSubtotal,
    basketShippingTotal,
    basketItemPrices,
    paymentMethod,
    setPaymentMethod,
    selectedBankAccountId,
    setSelectedBankAccountId,
    checkoutPaymentCurrency,
    setCheckoutPaymentCurrency,
    availableWebPayCurrencies,
    paymentReceiptData,
    setPaymentReceiptData,
    paymentReceiptName,
    setPaymentReceiptName,
    orderSummary,
    setOrderSummary,
    iyzicoPaymentUrl,
    orderError,
    setOrderError,
    addToBasket,
    handleCheckout
  };
};
