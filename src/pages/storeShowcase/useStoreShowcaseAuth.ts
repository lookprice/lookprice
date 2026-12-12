import React, { useState, useEffect, useCallback } from "react";
import { api } from "../../services/api";
import { Store as StoreInfo } from "../../types";
import { bookstoreInteraction } from "../../services/bookstoreInteractionService";

interface UseStoreShowcaseAuthParams {
  store: StoreInfo | null;
  slug?: string;
  lang: string;
  setBasket: React.Dispatch<React.SetStateAction<any[]>>;
  onOpenOrderTrackingFromUrl: (orderNo: string) => void;
}

export const useStoreShowcaseAuth = ({
  store,
  slug,
  lang,
  setBasket,
  onOpenOrderTrackingFromUrl
}: UseStoreShowcaseAuthParams) => {
  const [customer, setCustomer] = useState<any>(null);
  const [, setCustomerToken] = useState<string | null>(localStorage.getItem("customerToken"));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState<string | null>(null);

  const [customerInfo, setCustomerInfo] = useState({
    name: "", surname: "", phone: "", address: "", district: "", email: "", password: "", passwordConfirm: "",
    country: "", city: "", tc_id: "", is_corporate: false, marketing_email: false, marketing_sms: false,
    accept_terms: false, createAccount: false,
  });

  // Restore saved checkout draft and logged-in customer
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem("lookprice_checkout_customer_draft");
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        setCustomerInfo(prev => ({
          ...prev,
          name: draft.name || prev.name || '',
          surname: draft.surname || prev.surname || '',
          email: draft.email || prev.email || '',
          phone: draft.phone || prev.phone || '',
          address: draft.address || prev.address || '',
          district: draft.district || prev.district || '',
          city: draft.city || prev.city || '',
          country: draft.country || prev.country || 'Türkiye',
          tc_id: draft.tc_id || prev.tc_id || '',
          is_corporate: Boolean(draft.is_corporate ?? prev.is_corporate),
        }));
      }
    } catch {}

    const savedCustomer = localStorage.getItem("customer");
    if (savedCustomer) {
      try {
        const parsed = JSON.parse(savedCustomer);
        setCustomer(parsed);
        const fullParts = String(parsed.full_name || parsed.name || '').trim().split(/\s+/).filter(Boolean);
        const resolvedName = parsed.name || (fullParts.length > 1 ? fullParts.slice(0, -1).join(' ') : (fullParts[0] || ''));
        const resolvedSurname = parsed.surname || (fullParts.length > 1 ? fullParts[fullParts.length - 1] : '');
        const cleanEmail = parsed.email && !String(parsed.email).endsWith('.local') ? parsed.email : '';
        setCustomerInfo(prev => ({
          ...prev,
          name: resolvedName || prev.name || '',
          surname: resolvedSurname || prev.surname || '',
          email: cleanEmail || prev.email || '',
          phone: parsed.phone || prev.phone || '',
          address: parsed.address || prev.address || '',
          district: parsed.district || prev.district || '',
          city: parsed.city || prev.city || '',
          country: parsed.country || prev.country || 'Türkiye',
          tc_id: parsed.tc_id || prev.tc_id || '',
          is_corporate: Boolean(parsed.is_corporate ?? prev.is_corporate),
        }));
      } catch {}
    }
  }, [slug]);

  // Persist safe customer checkout draft
  useEffect(() => {
    try {
      const { password, passwordConfirm, ...safeDraft } = customerInfo;
      localStorage.setItem("lookprice_checkout_customer_draft", JSON.stringify(safeDraft));
    } catch {}
  }, [
    customerInfo.name,
    customerInfo.surname,
    customerInfo.email,
    customerInfo.phone,
    customerInfo.address,
    customerInfo.district,
    customerInfo.city,
    customerInfo.country,
    customerInfo.tc_id,
    customerInfo.is_corporate
  ]);

  // Fetch cart & sync favorites on login
  useEffect(() => {
    const fetchCartAndFavorites = async () => {
      if (customer && store) {
        bookstoreInteraction.syncFavoritesWithAccount(store.id).catch(() => {});
        const res = await api.getCustomerCart(customer.id);
        if (res.items && res.items.length > 0) {
          setBasket(res.items);
        }
      }
    };
    fetchCartAndFavorites();
  }, [customer, store, setBasket]);

  const applyAuthenticatedCustomer = useCallback(async (token: string, customerObj: any) => {
    localStorage.setItem("customerToken", token);
    localStorage.setItem("customer", JSON.stringify(customerObj));
    setCustomerToken(token);
    setCustomer(customerObj);
    setShowAuthModal(false);
    setAuthError(null);

    if (store?.id) {
      bookstoreInteraction.syncFavoritesWithAccount(store.id).catch(() => {});
    }

    try {
      const cartRes = await api.getCustomerCart(customerObj.id);
      if (cartRes.items && cartRes.items.length > 0) {
        setBasket((prev: any[]) => (prev && prev.length > 0 ? prev : cartRes.items));
      }
    } catch {}

    const fullParts = String(customerObj.full_name || customerObj.name || '').trim().split(/\s+/).filter(Boolean);
    const resolvedName = customerObj.name || (fullParts.length > 1 ? fullParts.slice(0, -1).join(' ') : (fullParts[0] || ''));
    const resolvedSurname = customerObj.surname || (fullParts.length > 1 ? fullParts[fullParts.length - 1] : '');
    const cleanEmail = customerObj.email && !String(customerObj.email).endsWith('.local') ? customerObj.email : '';

    setCustomerInfo(prev => ({
      ...prev,
      name: resolvedName || prev.name || '',
      surname: resolvedSurname || prev.surname || '',
      email: cleanEmail || prev.email || '',
      phone: customerObj.phone || prev.phone || '',
      address: customerObj.address || prev.address || '',
      district: customerObj.district || prev.district || '',
      city: customerObj.city || prev.city || '',
      country: customerObj.country || prev.country || 'Türkiye',
      tc_id: (customerObj.tc_id && customerObj.tc_id !== '11111111111' ? customerObj.tc_id : '') || prev.tc_id || '',
      is_corporate: Boolean(customerObj.is_corporate ?? prev.is_corporate),
    }));
  }, [store?.id, setBasket]);

  // Exchange single-use cross-domain/mobile OAuth handoff code (?social_auth_code=...) & support ?track= deep-link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const socialAuthCode = params.get("social_auth_code");
    const trackParam = params.get("track");

    if (socialAuthCode) {
      params.delete("social_auth_code");
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash || ''}`;
      window.history.replaceState({}, '', nextUrl);
      api.exchangeCustomerOAuthCode(socialAuthCode)
        .then((res: any) => {
          if (res?.token && res?.customer) {
            applyAuthenticatedCustomer(res.token, res.customer);
          }
        })
        .catch(() => {});
    }

    if (trackParam) {
      onOpenOrderTrackingFromUrl(trackParam.replace(/^#/, '').trim());
    }

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('lookprice_customer_oauth');
        bc.onmessage = (event) => {
          if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
            applyAuthenticatedCustomer(event.data.token, event.data.customer);
          }
        };
      }
    } catch {}

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'lookprice_social_auth_sync' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.data?.token && parsed?.data?.customer) {
            applyAuthenticatedCustomer(parsed.data.token, parsed.data.customer);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [applyAuthenticatedCustomer, onOpenOrderTrackingFromUrl]);

  const handleSocialLoginSuccess = useCallback((data: { token: string; customer: any }) => {
    if (data?.token && data?.customer) {
      applyAuthenticatedCustomer(data.token, data.customer);
    }
  }, [applyAuthenticatedCustomer]);

  const handleCustomerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setAuthError(null);
    try {
      const identifier = String(customerInfo.email || '').trim();
      const res = await api.customerLogin({
        storeId: store.id,
        identifier,
        email: identifier,
        password: customerInfo.password,
      });
      if (res.error) throw new Error(res.error);
      if (res.token) {
        await applyAuthenticatedCustomer(res.token, res.customer);
      }
    } catch (err: any) {
      setAuthError(err.message || (lang === "tr" ? "Giriş başarısız. Bilgilerinizi kontrol edin." : "Login failed."));
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setAuthError(null);
    if (!customerInfo.password || customerInfo.password.length < 6) {
      setAuthError(lang === "tr" ? "Şifre en az 6 karakter olmalıdır." : "Password must be at least 6 characters.");
      return;
    }
    if (customerInfo.password !== customerInfo.passwordConfirm) {
      setAuthError(lang === "tr" ? "Girdiğiniz şifreler eşleşmiyor." : "Passwords do not match.");
      return;
    }
    try {
      const res = await api.customerRegister({
        storeId: store.id,
        name: customerInfo.name,
        surname: customerInfo.surname,
        email: customerInfo.email,
        password: customerInfo.password,
        phone: customerInfo.phone,
        address: customerInfo.address,
        city: customerInfo.city,
        country: customerInfo.country,
        tc_id: customerInfo.tc_id,
        is_corporate: customerInfo.is_corporate,
        marketing_email: customerInfo.marketing_email,
        marketing_sms: customerInfo.marketing_sms,
      });
      if (res.error) throw new Error(res.error);
      if (res.token && res.customer) {
        await applyAuthenticatedCustomer(res.token, res.customer);
      } else {
        setAuthMode("login");
      }
    } catch (err: any) {
      setAuthError(err.message || (lang === "tr" ? "Kayıt başarısız." : "Registration failed."));
    }
  };

  return {
    customer,
    setCustomer,
    customerInfo,
    setCustomerInfo,
    showAuthModal,
    setShowAuthModal,
    authMode,
    setAuthMode,
    authError,
    setAuthError,
    applyAuthenticatedCustomer,
    handleSocialLoginSuccess,
    handleCustomerLogin,
    handleCustomerRegister
  };
};
