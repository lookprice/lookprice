import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, AlertCircle, ShoppingBasket, CheckCircle2, Loader2 } from 'lucide-react';
import { PublicBankAccount } from './BankTransferCheckoutBox';
import { api } from '../../services/api';
import { computeCurrencyConversion, normalizeCurrencyCode } from '../../utils/currencyConversion';
import { getCurrencySymbol } from '../../utils/thermalPrinter';
import { CheckoutSuccessView } from './checkout/CheckoutSuccessView';
import { CheckoutAccountGate } from './checkout/CheckoutAccountGate';
import { CheckoutContactAddressFields } from './checkout/CheckoutContactAddressFields';
import { CheckoutPaymentSection } from './checkout/CheckoutPaymentSection';
import { CheckoutOrderSummarySidebar } from './checkout/CheckoutOrderSummarySidebar';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
  lang: string;
  currency: string;
  customerInfo: any;
  setCustomerInfo: (info: any) => void;
  basketByBranch: Record<string, any[]>;
  basketTotal: number;
  basketSubtotal?: number;
  basketShippingTotal?: number;
  setBasket?: React.Dispatch<React.SetStateAction<any[]>>;
  paymentMethod: string;
  setPaymentMethod: (method: any) => void;
  checkoutStatus: 'idle' | 'loading' | 'success' | 'error';
  orderError: string | null;
  orderSummary: any;
  handleCheckout: (e: React.FormEvent) => void;
  iyzicoPaymentUrl: string | null;
  selectedBankAccountId?: number | null;
  setSelectedBankAccountId?: (id: number | null) => void;
  paymentReceiptData?: string | null;
  paymentReceiptName?: string | null;
  onReceiptChange?: (data: string | null, name: string | null) => void;
  onPostOrderReceiptUploaded?: (updated: { orderStatus?: string; receiptStatus?: string }) => void;
  paymentCurrency?: string;
  onChangePaymentCurrency?: (curr: string) => void;
  availablePaymentCurrencies?: string[];
  customer?: any;
  onOpenAuthModal?: (mode: 'login' | 'register') => void;
  onSocialLoginSuccess?: (data: { token: string; customer: any; provider?: string }) => void;
  onInlineLoginSuccess?: (token: string, customer: any) => void;
  theme?: {
    primaryColor?: string;
    borderFocusColor?: string;
  };
}

function isTrustedCheckoutOAuthOrigin(origin: string): boolean {
  if (!origin) return false;
  if (typeof window !== 'undefined' && origin === window.location.origin) return true;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return (
      host === 'lookprice.net' ||
      host === 'www.lookprice.net' ||
      host.endsWith('.lookprice.net') ||
      host.endsWith('.run.app') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  store,
  lang,
  currency,
  customerInfo,
  setCustomerInfo,
  basketByBranch,
  basketTotal,
  basketSubtotal,
  basketShippingTotal,
  setBasket,
  paymentMethod,
  setPaymentMethod,
  checkoutStatus,
  orderError,
  orderSummary,
  handleCheckout,
  iyzicoPaymentUrl,
  selectedBankAccountId = null,
  setSelectedBankAccountId,
  paymentReceiptData = null,
  paymentReceiptName = null,
  onReceiptChange,
  onPostOrderReceiptUploaded,
  paymentCurrency,
  onChangePaymentCurrency,
  availablePaymentCurrencies,
  customer,
  onOpenAuthModal,
  onSocialLoginSuccess,
  onInlineLoginSuccess,
  theme,
}) => {
  const [postReceiptData, setPostReceiptData] = useState<string | null>(null);
  const [postReceiptName, setPostReceiptName] = useState<string | null>(null);
  const [postBankAccountId, setPostBankAccountId] = useState<number | null>(null);
  const [uploadingPostReceipt, setUploadingPostReceipt] = useState(false);
  const [postReceiptError, setPostReceiptError] = useState<string | null>(null);

  // Account-First Checkout Gate State
  const [checkoutAuthStep, setCheckoutAuthStep] = useState<'gate' | 'quick'>('gate');
  const [gateIdentifier, setGateIdentifier] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateLoginLoading, setGateLoginLoading] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [gateSocialLoading, setGateSocialLoading] = useState<'google' | 'facebook' | null>(null);
  const [showQuickPassword, setShowQuickPassword] = useState(false);
  const [fieldError, setFieldError] = useState<{ field: string; message: string } | null>(null);
  const [carriedPinFromGate, setCarriedPinFromGate] = useState(false);

  const socialSettings = store?.social_login_settings || store?.branding?.social_login_settings || {};
  const googleEnabled = socialSettings.google_enabled !== false;
  const facebookEnabled = Boolean(socialSettings.facebook_configured && socialSettings.facebook_enabled);

  const focusAndScrollToField = (fieldKey: string) => {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      const container = document.querySelector(`[data-checkout-field="${fieldKey}"]`) as HTMLElement | null;
      if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        container.classList.add('ring-2', 'ring-red-500', 'ring-offset-2', 'transition-all', 'duration-300');
        setTimeout(() => {
          container.classList.remove('ring-2', 'ring-red-500', 'ring-offset-2');
        }, 3000);
        const input = container.querySelector('input:not([type="radio"]):not([type="checkbox"]), textarea, select') as HTMLElement | null;
        if (input && typeof input.focus === 'function') {
          try {
            input.focus({ preventScroll: true });
          } catch {
            input.focus();
          }
        }
      } else {
        const errBanner = document.querySelector('[data-checkout-error-banner="true"]') as HTMLElement | null;
        errBanner?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const switchToQuickCheckout = () => {
    const idTrimmed = gateIdentifier.trim();
    const passTrimmed = gatePassword.trim();
    const updates: Record<string, any> = {};
    if (idTrimmed) {
      if (idTrimmed.includes('@')) {
        updates.email = idTrimmed;
      } else {
        updates.phone = idTrimmed;
      }
    }
    if (passTrimmed) {
      updates.password = passTrimmed;
      updates.passwordConfirm = passTrimmed;
      setCarriedPinFromGate(true);
    }
    setCustomerInfo((prev: any) => ({ ...prev, ...updates }));
    setGateError(null);
    setFieldError(null);
    setCheckoutAuthStep('quick');
  };

  useEffect(() => {
    if (isOpen && !customer) {
      const hasDraftData = Boolean(
        (customerInfo?.name && customerInfo?.phone && customerInfo?.address) ||
        customerInfo?.password
      );
      if (!hasDraftData) {
        setCheckoutAuthStep('gate');
      }
      setGateError(null);
      setGateSocialLoading(null);
    }
    if (customer) {
      setFieldError((prev) => (prev?.field === 'password' ? null : prev));
    }
  }, [isOpen, customer]);

  useEffect(() => {
    if (!orderError) return;
    const lower = orderError.toLowerCase();
    let mappedField = '';
    if (lower.includes('şifre') || lower.includes('pin') || lower.includes('password')) {
      mappedField = 'password';
    } else if (lower.includes('telefon') || lower.includes('phone')) {
      mappedField = 'phone';
    } else if (lower.includes('e-posta') || lower.includes('email') || lower.includes('mail')) {
      mappedField = 'email';
    } else if (lower.includes('ilçe') || lower.includes('district')) {
      mappedField = 'district';
    } else if (lower.includes('şehir') || lower.includes('city')) {
      mappedField = 'city';
    } else if (lower.includes('adres') || lower.includes('address')) {
      mappedField = 'address';
    } else if (lower.includes('vergi') || lower.includes('tc ')) {
      mappedField = 'tc_id';
    } else if (lower.includes('dekont') || lower.includes('receipt')) {
      mappedField = 'receipt';
    } else if (lower.includes('iyzico') || lower.includes('İyzico') || lower.includes('sanal pos') || lower.includes('ödeme')) {
      mappedField = 'payment_method';
    }

    if (mappedField) {
      setFieldError({ field: mappedField, message: orderError });
      focusAndScrollToField(mappedField);
    } else {
      focusAndScrollToField('top_error');
    }
  }, [orderError]);

  useEffect(() => {
    if (!isOpen || customer) return;
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('lookprice_customer_oauth');
        bc.onmessage = (event) => {
          if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
            setGateSocialLoading(null);
            setGateError(null);
            if (onSocialLoginSuccess) {
              onSocialLoginSuccess({
                token: event.data.token,
                customer: event.data.customer,
                provider: event.data.provider || 'google',
              });
            } else if (onInlineLoginSuccess) {
              onInlineLoginSuccess(event.data.token, event.data.customer);
            }
          }
        };
      }
    } catch {}

    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedCheckoutOAuthOrigin(event.origin)) return;
      if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
        setGateSocialLoading(null);
        setGateError(null);
        if (onSocialLoginSuccess) {
          onSocialLoginSuccess({
            token: event.data.token,
            customer: event.data.customer,
            provider: event.data.provider || 'google',
          });
        } else if (onInlineLoginSuccess) {
          onInlineLoginSuccess(event.data.token, event.data.customer);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      if (bc) bc.close();
      window.removeEventListener('message', handleMessage);
    };
  }, [isOpen, customer, onSocialLoginSuccess, onInlineLoginSuccess]);

  const handleGateSocialAuth = async (provider: 'google' | 'facebook') => {
    setGateError(null);
    const storeId = Number(store?.id || 0);
    if (!storeId) return;
    setGateSocialLoading(provider);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('modal', 'checkout');
      const returnPath = `${url.pathname}${url.search}`;
      const isEmbeddedIframe = typeof window !== 'undefined' && window.self !== window.top;
      const requestedMode = isEmbeddedIframe ? 'popup' : 'redirect';

      const res = await api.getCustomerOAuthUrl(provider, storeId, {
        origin: window.location.origin,
        returnPath,
        mode: requestedMode,
      });
      if (res?.url) {
        if (requestedMode === 'redirect' || !isEmbeddedIframe) {
          window.location.href = res.url;
          return;
        }
        const popup = window.open(
          res.url,
          `${provider}_checkout_oauth`,
          'width=540,height=680,menubar=no,toolbar=no,location=no,status=no'
        );
        if (!popup) {
          window.location.href = res.url;
          return;
        }
        const timer = setInterval(() => {
          if (popup.closed) {
            clearInterval(timer);
            setGateSocialLoading(null);
          }
        }, 700);
        return;
      }
      setGateSocialLoading(null);
      setGateError(
        res?.message ||
          res?.error ||
          (lang === 'tr' ? 'Sosyal giriş şu anda aktif değil.' : 'Social login is currently unavailable.')
      );
    } catch (err: any) {
      setGateSocialLoading(null);
      setGateError(err?.message || (lang === 'tr' ? 'Bağlantı başlatılamadı.' : 'Could not start login.'));
    }
  };

  const handleGateInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store?.id || !gateIdentifier.trim() || !gatePassword) return;
    setGateLoginLoading(true);
    setGateError(null);
    try {
      const res = await api.customerLogin({
        storeId: store.id,
        identifier: gateIdentifier.trim(),
        email: gateIdentifier.trim(),
        password: gatePassword,
      });
      if (res?.error) throw new Error(res.error);
      if (res?.token && res?.customer) {
        setGatePassword('');
        if (onInlineLoginSuccess) {
          onInlineLoginSuccess(res.token, res.customer);
        } else if (onSocialLoginSuccess) {
          onSocialLoginSuccess({ token: res.token, customer: res.customer, provider: 'password' });
        }
      }
    } catch (err: any) {
      setGateError(err?.message || (lang === 'tr' ? 'Telefon/E-posta veya şifre hatalı.' : 'Invalid credentials.'));
    } finally {
      setGateLoginLoading(false);
    }
  };

  if (!isOpen) return null;
  const isShowingAccountGate = !customer && checkoutAuthStep === 'gate';

  const ps = store?.payment_settings || {};
  const isIyzicoActive = Boolean(ps.iyzico_enabled);
  const isOtherCardActive =
    !isIyzicoActive &&
    Boolean(
      ps.credit_card_enabled === true ||
      ps.paytr_enabled ||
      ps.paypal_enabled ||
      ps.payoneer_enabled
    );
  const isAnyCardActive = isIyzicoActive || isOtherCardActive;
  const isBankTransferActive = Boolean(ps.bank_transfer_enabled);
  const isCodActive = Boolean(ps.cod_enabled);
  const isStoreReservationActive = Boolean(ps.store_reservation);
  const publicBankAccounts: PublicBankAccount[] = Array.isArray(store?.public_bank_accounts)
    ? store.public_bank_accounts
    : [];
  const receiptMode: 'optional' | 'required' =
    ps.bank_transfer_receipt_mode === 'required' ? 'required' : 'optional';
  const approvalMode: 'operator_approval' | 'auto_complete_on_receipt' =
    ps.bank_transfer_approval_mode === 'auto_complete_on_receipt'
      ? 'auto_complete_on_receipt'
      : 'operator_approval';

  const baseCurrency = normalizeCurrencyCode(store?.default_currency || currency || 'TRY');
  const storeRates = store?.currency_rates || store?.branding?.currency_rates || {};
  const allowWebConversion = ps.allow_web_currency_conversion !== false;
  const derivedPayCurrencies =
    availablePaymentCurrencies && availablePaymentCurrencies.length > 0
      ? availablePaymentCurrencies
      : baseCurrency !== 'TRY' && allowWebConversion
        ? Array.from(
            new Set([
              baseCurrency,
              ...publicBankAccounts.map((b) => normalizeCurrencyCode(b.currency || baseCurrency)),
              ...(isIyzicoActive ? ['TRY'] : []),
            ])
          )
        : [baseCurrency];

  const effectivePayCurrency =
    paymentMethod === 'credit_card' && isIyzicoActive && baseCurrency !== 'TRY'
      ? 'TRY'
      : normalizeCurrencyCode(paymentCurrency || baseCurrency);

  const checkoutConversion = computeCurrencyConversion({
    baseAmount: basketTotal,
    baseCurrency,
    paymentCurrency: effectivePayCurrency,
    rates: storeRates,
  });
  const isConverted = !checkoutConversion.isSameCurrency && basketTotal > 0;
  const showCurrencyPicker =
    baseCurrency !== 'TRY' &&
    allowWebConversion &&
    derivedPayCurrencies.length > 1 &&
    paymentMethod !== 'credit_card';

  const handlePostOrderReceiptSubmit = async () => {
    if (!orderSummary?.saleId || !postReceiptData) return;
    setUploadingPostReceipt(true);
    setPostReceiptError(null);
    try {
      const resp = await api.uploadPublicSaleReceipt(orderSummary.saleId, {
        customerPhone: orderSummary.customerPhone || customerInfo.phone,
        customerEmail: orderSummary.customerEmail || customerInfo.email,
        paymentReceiptData: postReceiptData,
        paymentReceiptName: postReceiptName || undefined,
        selectedBankAccountId:
          postBankAccountId ?? orderSummary.selectedBankAccountId ?? publicBankAccounts[0]?.id ?? null,
      });
      if (resp?.success) {
        setPostReceiptData(null);
        setPostReceiptName(null);
        onPostOrderReceiptUploaded?.({
          orderStatus: resp.orderStatus,
          receiptStatus: resp.receiptStatus || 'uploaded',
        });
      } else {
        setPostReceiptError(
          resp?.error || (lang === 'tr' ? 'Dekont yüklenemedi.' : 'Could not upload receipt.')
        );
      }
    } catch (err: any) {
      setPostReceiptError(
        err?.message || (lang === 'tr' ? 'Dekont yüklenemedi.' : 'Could not upload receipt.')
      );
    } finally {
      setUploadingPostReceipt(false);
    }
  };

  const subtotal = basketSubtotal !== undefined ? basketSubtotal : basketTotal;
  const shipping = basketShippingTotal !== undefined ? basketShippingTotal : 0;

  const updateQuantity = (cartKey: string | undefined, id: number | string, delta: number) => {
    if (!setBasket) return;
    setBasket((prev: any[]) =>
      prev
        .map((item: any) => {
          const isMatch = cartKey ? item.cart_key === cartKey : item.id === id;
          if (isMatch) {
            const newQty = (item.quantity || 1) + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeItem = (cartKey: string | undefined, id: number | string) => {
    if (!setBasket) return;
    setBasket((prev: any[]) =>
      prev.filter((item: any) => (cartKey ? item.cart_key !== cartKey : item.id !== id))
    );
  };

  const validateAndSubmitCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);

    const fail = (field: string, tr: string, en: string) => {
      setFieldError({ field, message: lang === 'tr' ? tr : en });
      focusAndScrollToField(field);
    };

    const emailVal = (customerInfo.email || '').trim();
    if (!emailVal || !emailVal.includes('@')) {
      return fail('email', 'Lütfen geçerli bir e-posta adresi girin.', 'Please enter a valid email address.');
    }
    if (!(customerInfo.name || '').trim()) {
      return fail('name', 'Lütfen adınızı girin.', 'Please enter your first name.');
    }
    if (!(customerInfo.surname || '').trim()) {
      return fail('surname', 'Lütfen soyadınızı girin.', 'Please enter your surname.');
    }
    const phoneDigits = (customerInfo.phone || '').replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      return fail('phone', 'Lütfen geçerli bir cep telefonu numarası girin (Örn: 05xx xxx xx xx).', 'Please enter a valid mobile phone number.');
    }
    const activeCustomer =
      customer ||
      (typeof window !== 'undefined' && localStorage.getItem('customer')
        ? JSON.parse(localStorage.getItem('customer') || 'null')
        : null);
    if (!activeCustomer && (customerInfo.password || '').trim().length < 4) {
      return fail(
        'password',
        'Siparişinizi takip edebilmeniz için lütfen en az 4 karakterli bir şifre veya PIN belirleyin.',
        'Please set a password or PIN of at least 4 characters to track your order.'
      );
    }
    if (paymentMethod !== 'store_reservation') {
      if (!(customerInfo.address || '').trim()) {
        return fail('address', 'Lütfen teslimat için açık adresinizi girin.', 'Please enter your full delivery address.');
      }
      if (!(customerInfo.district || '').trim()) {
        return fail('district', 'Lütfen ilçe bilgisini girin.', 'Please enter your district.');
      }
      if (!(customerInfo.city || '').trim()) {
        return fail('city', 'Lütfen il / şehir bilgisini girin.', 'Please enter your city.');
      }
      if (!(customerInfo.country || '').trim()) {
        return fail('country', 'Lütfen ülke bilgisini girin.', 'Please enter your country.');
      }
    }
    if (customerInfo.is_corporate && !(customerInfo.tc_id || '').trim()) {
      return fail('tc_id', 'Kurumsal fatura için lütfen TC veya Vergi Numaranızı girin.', 'Please enter your Tax ID for corporate invoice.');
    }
    if (paymentMethod === 'bank_transfer' && receiptMode === 'required' && !paymentReceiptData) {
      return fail(
        'payment_method',
        'Banka havalesi ile siparişi tamamlamak için lütfen ödeme dekontunuzu yükleyin.',
        'Please upload your bank transfer receipt to complete the order.'
      );
    }

    handleCheckout(e);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex md:items-center justify-center p-0 md:p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0"
        />
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="bg-slate-50 w-full h-full md:h-auto md:max-h-[88vh] md:max-w-4xl md:rounded-2xl shadow-2xl relative z-10 flex flex-col overflow-hidden will-change-transform"
        >
          {/* Header */}
          <div className="px-4 md:px-5 py-3 border-b border-slate-200 bg-white flex items-center justify-between shrink-0 sticky top-0 z-20">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-slate-100 rounded-lg">
                <ShoppingBasket className="w-4 h-4 text-slate-700" />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-black text-slate-900 leading-tight">
                  {lang === 'tr' ? 'Güvenli Ödeme' : 'Secure Checkout'}
                </h2>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  {store?.branding?.store_name || store?.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 md:p-4 scrollbar-none pb-20 md:pb-4">
            {checkoutStatus === 'success' ? (
              <CheckoutSuccessView
                orderSummary={orderSummary}
                lang={lang}
                currency={currency}
                theme={theme}
                publicBankAccounts={publicBankAccounts}
                fallbackBankDetails={ps.bank_details || ps.hotel_bank_details}
                approvalMode={approvalMode}
                postBankAccountId={postBankAccountId}
                setPostBankAccountId={setPostBankAccountId}
                postReceiptData={postReceiptData}
                postReceiptName={postReceiptName}
                setPostReceiptData={setPostReceiptData}
                setPostReceiptName={setPostReceiptName}
                postReceiptError={postReceiptError}
                setPostReceiptError={setPostReceiptError}
                uploadingPostReceipt={uploadingPostReceipt}
                handlePostOrderReceiptSubmit={handlePostOrderReceiptSubmit}
                onClose={onClose}
              />
            ) : iyzicoPaymentUrl ? (
              <div className="h-[70vh] min-h-[450px]">
                <iframe
                  src={iyzicoPaymentUrl}
                  className="w-full h-full border-none rounded-xl"
                  title="Iyzico Secure Payment"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-5xl mx-auto items-start">
                {/* Left Column: Account-First Gate OR Checkout Form */}
                <div className="lg:col-span-7 xl:col-span-7 flex flex-col gap-3">
                  {isShowingAccountGate ? (
                    <CheckoutAccountGate
                      lang={lang}
                      googleEnabled={googleEnabled}
                      facebookEnabled={facebookEnabled}
                      gateIdentifier={gateIdentifier}
                      setGateIdentifier={setGateIdentifier}
                      gatePassword={gatePassword}
                      setGatePassword={setGatePassword}
                      gateLoginLoading={gateLoginLoading}
                      gateError={gateError}
                      gateSocialLoading={gateSocialLoading}
                      handleGateSocialAuth={handleGateSocialAuth}
                      handleGateInlineLogin={handleGateInlineLogin}
                      switchToQuickCheckout={switchToQuickCheckout}
                      onOpenAuthModal={onOpenAuthModal}
                    />
                  ) : (
                    <>
                      {/* Logged-in Account Banner OR Back-to-Account-Gate Banner */}
                      {customer ? (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <div className="text-xs font-bold truncate">
                              {lang === 'tr' ? 'Hesabınızla giriş yapıldı:' : 'Signed in as:'}{' '}
                              <span className="font-black">
                                {customer.full_name ||
                                  [customer.name, customer.surname].filter(Boolean).join(' ') ||
                                  customer.email}
                              </span>
                              {customer.phone ? ` (${customer.phone})` : ''}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-indigo-50 border border-indigo-200 text-indigo-950 px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold">
                            {lang === 'tr'
                              ? 'Hızlı Sipariş — Telefon numaranız ve şifrenizle sipariş takip hesabınız otomatik açılır.'
                              : 'Quick Order — Your tracking account is created with your phone & password.'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCheckoutAuthStep('gate')}
                            className="text-[11px] font-black text-indigo-700 hover:underline cursor-pointer shrink-0"
                          >
                            {lang === 'tr' ? '← Google / Hesapla Giriş' : '← Sign In / Google'}
                          </button>
                        </div>
                      )}

                      {/* Error Banner (Top) */}
                      <AnimatePresence>
                        {(orderError || fieldError) && (
                          <motion.div
                            data-checkout-error-banner="true"
                            data-checkout-field="top_error"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="bg-red-50 border-2 border-red-300 text-red-800 p-3 rounded-xl flex flex-col gap-2 shadow-xs"
                          >
                            <div className="flex items-start gap-2.5">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                              <p className="text-xs font-bold leading-snug">
                                {fieldError?.message || orderError}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pl-6">
                              {fieldError?.field && (
                                <button
                                  type="button"
                                  onClick={() => focusAndScrollToField(fieldError.field)}
                                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                                >
                                  {lang === 'tr' ? 'İlgili Alana Git →' : 'Go to Field →'}
                                </button>
                              )}
                              {paymentMethod === 'credit_card' &&
                                isBankTransferActive &&
                                (orderError || '').toLowerCase().includes('iyzico') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPaymentMethod('bank_transfer');
                                      setFieldError(null);
                                      focusAndScrollToField('payment_method');
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                                  >
                                    {lang === 'tr'
                                      ? 'Banka Havalesi / EFT ile Devam Et →'
                                      : 'Switch to Bank Transfer →'}
                                  </button>
                                )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Form Component */}
                      <form
                        id="checkout-form"
                        noValidate
                        onSubmit={validateAndSubmitCheckout}
                        className="space-y-3"
                      >
                        <CheckoutContactAddressFields
                          lang={lang}
                          customer={customer}
                          customerInfo={customerInfo}
                          setCustomerInfo={setCustomerInfo}
                          paymentMethod={paymentMethod}
                          fieldError={fieldError}
                          setFieldError={setFieldError}
                          carriedPinFromGate={carriedPinFromGate}
                          showQuickPassword={showQuickPassword}
                          setShowQuickPassword={setShowQuickPassword}
                        />

                        <CheckoutPaymentSection
                          lang={lang}
                          paymentMethod={paymentMethod}
                          setPaymentMethod={setPaymentMethod}
                          fieldError={fieldError}
                          isIyzicoActive={isIyzicoActive}
                          isOtherCardActive={isOtherCardActive}
                          isAnyCardActive={isAnyCardActive}
                          isBankTransferActive={isBankTransferActive}
                          isCodActive={isCodActive}
                          isStoreReservationActive={isStoreReservationActive}
                          showCurrencyPicker={showCurrencyPicker}
                          isConverted={isConverted}
                          checkoutConversion={checkoutConversion}
                          derivedPayCurrencies={derivedPayCurrencies}
                          effectivePayCurrency={effectivePayCurrency}
                          basketTotal={basketTotal}
                          baseCurrency={baseCurrency}
                          storeRates={storeRates}
                          allowWebConversion={allowWebConversion}
                          onChangePaymentCurrency={onChangePaymentCurrency}
                          publicBankAccounts={publicBankAccounts}
                          fallbackBankDetails={ps.bank_details || ps.hotel_bank_details}
                          selectedBankAccountId={selectedBankAccountId}
                          setSelectedBankAccountId={setSelectedBankAccountId}
                          receiptMode={receiptMode}
                          approvalMode={approvalMode}
                          paymentReceiptData={paymentReceiptData}
                          paymentReceiptName={paymentReceiptName}
                          onReceiptChange={onReceiptChange}
                        />
                      </form>
                    </>
                  )}
                </div>

                {/* Right Column: Order Summary & Action Button */}
                <CheckoutOrderSummarySidebar
                  lang={lang}
                  currency={currency}
                  basketByBranch={basketByBranch}
                  subtotal={subtotal}
                  shipping={shipping}
                  basketTotal={basketTotal}
                  isConverted={isConverted}
                  checkoutConversion={checkoutConversion}
                  isShowingAccountGate={isShowingAccountGate}
                  checkoutStatus={checkoutStatus}
                  orderError={orderError}
                  fieldError={fieldError}
                  setFieldError={setFieldError}
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  isBankTransferActive={isBankTransferActive}
                  focusAndScrollToField={focusAndScrollToField}
                  updateQuantity={updateQuantity}
                  removeItem={removeItem}
                  onClose={onClose}
                  theme={theme}
                />
              </div>
            )}
          </div>

          {/* Action Button - Mobile Fixed Bottom */}
          {checkoutStatus !== 'success' && !iyzicoPaymentUrl && !isShowingAccountGate && (
            <div className="lg:hidden fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-50 space-y-2">
              {(orderError || fieldError) && (
                <div className="p-2 rounded-lg bg-red-50 border border-red-300 text-red-800 text-[11px] font-bold flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span className="truncate">{fieldError?.message || orderError}</span>
                  </div>
                  {fieldError?.field && (
                    <button
                      type="button"
                      onClick={() => focusAndScrollToField(fieldError.field)}
                      className="shrink-0 px-2 py-1 rounded bg-red-600 text-white text-[10px] font-black uppercase cursor-pointer"
                    >
                      {lang === 'tr' ? 'Alana Git' : 'Go'}
                    </button>
                  )}
                </div>
              )}
              <button
                form="checkout-form"
                type="submit"
                disabled={checkoutStatus === 'loading'}
                className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 ${
                  checkoutStatus === 'loading'
                    ? 'opacity-70 bg-slate-800 text-white'
                    : 'text-white active:scale-[0.98]'
                }`}
                style={{
                  backgroundColor:
                    checkoutStatus === 'loading' ? undefined : theme?.primaryColor || '#0ea5e9',
                }}
              >
                {checkoutStatus === 'loading' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {lang === 'tr' ? 'İşleniyor...' : 'Processing...'}
                  </>
                ) : (
                  <div className="flex items-center justify-between w-full px-2">
                    <span>
                      {isConverted
                        ? `${checkoutConversion.convertedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${getCurrencySymbol(checkoutConversion.paymentCurrency)}`
                        : `${currency} ${basketTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`}
                    </span>
                    <span>{lang === 'tr' ? 'Siparişi Tamamla' : 'Pay Now'}</span>
                  </div>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
