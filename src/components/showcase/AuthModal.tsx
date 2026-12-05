import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';

function isTrustedOAuthMessageOrigin(origin: string): boolean {
  if (!origin) return false;
  if (typeof window !== 'undefined' && origin === window.location.origin) return true;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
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

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  authMode: 'login' | 'register';
  setAuthMode: (mode: 'login' | 'register') => void;
  lang: string;
  customerInfo: any;
  setCustomerInfo: (info: any) => void;
  onLogin: (e: React.FormEvent) => void;
  onRegister: (e: React.FormEvent) => void;
  authError?: string | null;
  onClearAuthError?: () => void;
  store?: any;
  onSocialLoginSuccess?: (data: { token: string; customer: any; provider: string }) => void;
  theme?: {
    primaryColor?: string;
    borderFocusColor?: string;
  };
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  authMode,
  setAuthMode,
  lang,
  customerInfo,
  setCustomerInfo,
  onLogin,
  onRegister,
  authError,
  onClearAuthError,
  store,
  onSocialLoginSuccess,
  theme
}) => {
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);

  const isTr = lang === 'tr';
  const socialSettings = store?.social_login_settings || store?.branding?.social_login_settings || {};
  const googleEnabled = socialSettings.google_enabled !== false;
  // Facebook button stays hidden until real Facebook App ID & Secret are centrally configured and enabled
  const facebookEnabled = Boolean(socialSettings.facebook_configured && socialSettings.facebook_enabled);

  useEffect(() => {
    if (!isOpen) {
      setSocialError(null);
      setSocialLoading(null);
    }
  }, [isOpen]);

  // Listen for OAuth popup completion postMessage (from central lookprice.net OAuth bridge or same origin)
  useEffect(() => {
    if (!isOpen) return;
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('lookprice_customer_oauth');
        bc.onmessage = (event) => {
          if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
            setSocialLoading(null);
            setSocialError(null);
            if (onSocialLoginSuccess) {
              onSocialLoginSuccess({
                token: event.data.token,
                customer: event.data.customer,
                provider: event.data.provider || 'google'
              });
            }
          }
        };
      }
    } catch {}

    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthMessageOrigin(event.origin)) return;
      if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
        setSocialLoading(null);
        setSocialError(null);
        if (onSocialLoginSuccess) {
          onSocialLoginSuccess({
            token: event.data.token,
            customer: event.data.customer,
            provider: event.data.provider || 'google'
          });
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      if (bc) bc.close();
      window.removeEventListener('message', handleMessage);
    };
  }, [isOpen, onSocialLoginSuccess]);

  const handleStartSocialAuth = async (provider: 'google' | 'facebook') => {
    setSocialError(null);
    onClearAuthError?.();
    const storeId = Number(store?.id || 0);
    if (!storeId) {
      setSocialError(isTr ? 'Mağaza kimliği bulunamadı.' : 'Store ID not found.');
      return;
    }

    setSocialLoading(provider);
    try {
      const returnPath = `${window.location.pathname}${window.location.search}`;
      const isEmbeddedIframe = typeof window !== 'undefined' && window.self !== window.top;
      const requestedMode = isEmbeddedIframe ? 'popup' : 'redirect';

      const res = await api.getCustomerOAuthUrl(provider, storeId, {
        origin: window.location.origin,
        returnPath,
        mode: requestedMode
      });
      if (res?.url) {
        // Direct Web Redirection (Standard for web storefronts):
        // On standalone websites (desktop & mobile), directly redirect current browser window to Google.
        // Google will authenticate and directly redirect back to our website, with no popup!
        if (requestedMode === 'redirect' || !isEmbeddedIframe) {
          window.location.href = res.url;
          return;
        }

        const popup = window.open(
          res.url,
          `${provider}_customer_oauth`,
          'width=540,height=680,menubar=no,toolbar=no,location=no,status=no'
        );
        if (!popup) {
          // Popup blocked by browser -> seamlessly redirect in the same tab
          window.location.href = res.url;
          return;
        }
        const timer = setInterval(() => {
          if (popup.closed) {
            clearInterval(timer);
            setSocialLoading(null);
          }
        }, 700);
        return;
      }
      setSocialLoading(null);
      setSocialError(
        res?.message ||
          res?.error ||
          (isTr
            ? `${provider === 'google' ? 'Google' : 'Facebook'} ile giriş şu anda hazır değil. Lütfen telefon numaranız veya e-posta adresinizle devam edin.`
            : `${provider === 'google' ? 'Google' : 'Facebook'} sign-in is currently unavailable. Please continue with your phone or email.`)
      );
    } catch (err: any) {
      setSocialLoading(null);
      setSocialError(
        err?.message ||
          (isTr
            ? 'Sosyal giriş bağlantısı başlatılamadı. Lütfen telefon numaranız veya e-posta adresinizle giriş yapın.'
            : 'Could not start social sign-in. Please sign in with phone or email.')
      );
    }
  };

  if (!isOpen) return null;

  const displayError = socialError || authError || null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-md"
        />
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl p-6 md:p-8 w-full max-w-md relative z-10 shadow-2xl mx-auto flex flex-col max-h-[90vh] overflow-hidden text-slate-900"
        >
          <button
            onClick={onClose}
            className="absolute right-4 top-4 md:right-6 md:top-6 p-2 rounded-full hover:bg-slate-100 transition-colors z-20 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="overflow-y-auto flex-grow pr-2 -mr-2">
            <h2 className="text-xl md:text-2xl font-black text-slate-900 mb-1.5 text-center">
              {isTr ? "MÜŞTERİ HESABI" : "CUSTOMER ACCOUNT"}
            </h2>
            <p className="text-xs font-medium text-slate-500 text-center mb-5">
              {store?.branding?.store_name || store?.name
                ? `${store?.branding?.store_name || store?.name} — ${isTr ? 'Hızlı Giriş & Üyelik' : 'Quick Login & Sign Up'}`
                : (isTr ? 'Sipariş, kargo takibi ve hesap işlemlerinizi yönetin' : 'Manage your orders, shipment tracking, and account')}
            </p>

            {displayError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{displayError}</span>
              </div>
            )}

            {/* Quick Social Login Buttons at Top for Maximum Conversion */}
            {(googleEnabled || facebookEnabled) && (
              <div className="space-y-2.5 mb-5">
                {googleEnabled && (
                  <button
                    type="button"
                    disabled={socialLoading !== null}
                    onClick={() => handleStartSocialAuth('google')}
                    className="w-full py-3 px-4 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-sm rounded-xl flex items-center justify-center gap-3 transition-all cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    {socialLoading === 'google' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    ) : (
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                    )}
                    <span>{isTr ? 'Google ile Devam Et (Giriş / Kayıt)' : 'Continue with Google'}</span>
                  </button>
                )}

                {facebookEnabled && (
                  <button
                    type="button"
                    disabled={socialLoading !== null}
                    onClick={() => handleStartSocialAuth('facebook')}
                    className="w-full py-3 px-4 bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-3 transition-all cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    {socialLoading === 'facebook' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-white" />
                    ) : (
                      <svg className="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    )}
                    <span>{isTr ? 'Facebook ile Devam Et (Giriş / Kayıt)' : 'Continue with Facebook'}</span>
                  </button>
                )}

                <div className="pt-2 flex items-center justify-center gap-4">
                  <div className="flex-1 h-px bg-slate-200"></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    {isTr ? 'VEYA TELEFON / E-POSTA İLE' : 'OR WITH PHONE / EMAIL'}
                  </span>
                  <div className="flex-1 h-px bg-slate-200"></div>
                </div>
              </div>
            )}

            <>
              <div className="flex bg-slate-100 p-1 rounded-xl mb-5">
                <button
                  type="button"
                  className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${authMode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"}`}
                  onClick={() => { setAuthMode("login"); setSocialError(null); onClearAuthError?.(); }}
                >
                  {isTr ? "GİRİŞ YAP" : "LOGIN"}
                </button>
                <button
                  type="button"
                  className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${authMode === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"}`}
                  onClick={() => { setAuthMode("register"); setSocialError(null); onClearAuthError?.(); }}
                >
                  {isTr ? "KAYIT OL" : "REGISTER"}
                </button>
              </div>

              {authMode === "login" ? (
                <form onSubmit={onLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="login-identifier" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      {isTr ? "TELEFON NUMARASI VEYA E-POSTA" : "PHONE NUMBER OR E-MAIL"}
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      required
                      placeholder={isTr ? "05XX XXX XX XX veya ornek@mail.com" : "05XX XXX XX XX or example@mail.com"}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:ring-4 focus:ring-slate-100 rounded-xl text-sm font-semibold transition-all text-slate-900"
                      value={customerInfo.email}
                      onChange={(e) => {
                        onClearAuthError?.();
                        setCustomerInfo({ ...customerInfo, email: e.target.value });
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="login-password" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      {isTr ? "ŞİFRE" : "PASSWORD"}
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:ring-4 focus:ring-slate-100 rounded-xl text-sm font-semibold transition-all text-slate-900"
                      value={customerInfo.password}
                      onChange={(e) => {
                        onClearAuthError?.();
                        setCustomerInfo({ ...customerInfo, password: e.target.value });
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3.5 text-white rounded-xl font-bold text-sm tracking-wide shadow-xl transition-all cursor-pointer hover:bg-opacity-90 mt-2"
                    style={{ backgroundColor: theme?.primaryColor || '#0ea5e9' }}
                  >
                    {isTr ? "GİRİŞ YAP" : "SIGN IN"}
                  </button>
                </form>
              ) : (
                <form onSubmit={onRegister} className="space-y-3.5">
                    <div className="flex gap-4 mb-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={!customerInfo.is_corporate} onChange={() => setCustomerInfo({...customerInfo, is_corporate: false})} className="text-slate-900 focus:ring-slate-900"/>
                        <span className="text-xs font-bold text-slate-700">{isTr ? 'Bireysel' : 'Individual'}</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={customerInfo.is_corporate} onChange={() => setCustomerInfo({...customerInfo, is_corporate: true})} className="text-slate-900 focus:ring-slate-900"/>
                        <span className="text-xs font-bold text-slate-700">{isTr ? 'Kurumsal' : 'Corporate'}</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="reg-name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "ADINIZ" : "NAME"}
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.name}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="reg-surname" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "SOYADINIZ" : "SURNAME"}
                        </label>
                        <input
                          id="reg-surname"
                          type="text"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.surname}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, surname: e.target.value })}
                        />
                      </div>
                    </div>

                    {customerInfo.is_corporate && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "TC/VERGİ NUMARASI" : "TC/TAX ID"}
                        </label>
                        <input
                          type="text"
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.tc_id || ''}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, tc_id: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="reg-email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "E-POSTA" : "E-MAIL"}
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.email}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "TELEFON" : "PHONE"}
                        </label>
                        <input
                          type="tel"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.phone}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "İL" : "CITY"}
                        </label>
                        <input
                          type="text"
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.city || ''}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, city: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "ÜLKE" : "COUNTRY"}
                        </label>
                        <input
                          type="text"
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.country || ''}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, country: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                        {isTr ? "ADRES" : "ADDRESS"}
                      </label>
                      <textarea
                        rows={2}
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold resize-none text-slate-900"
                        value={customerInfo.address || ''}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="reg-password" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "ŞİFRE" : "PASSWORD"}
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.password}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, password: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="reg-passwordConfirm" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isTr ? "ŞİFRE TEKRAR" : "CONFIRM"}
                        </label>
                        <input
                          id="reg-passwordConfirm"
                          type="password"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                          value={customerInfo.passwordConfirm}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, passwordConfirm: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <label className="flex items-start gap-2.5 cursor-pointer group">
                        <input
                          type="checkbox"
                          className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          checked={customerInfo.accept_terms}
                          onChange={(e) => setCustomerInfo({...customerInfo, accept_terms: e.target.checked})}
                          required
                        />
                        <span className="text-xs font-semibold text-slate-600 leading-snug group-hover:text-slate-900 transition-colors">
                          {isTr ? 'Kişisel verilerin işlenmesine ilişkin aydınlatma metnini okudum ve kabul ediyorum.' : 'I have read and accept the clarification text on the processing of personal data.'}
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer group">
                        <input
                          type="checkbox"
                          className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          checked={customerInfo.marketing_email}
                          onChange={(e) => setCustomerInfo({...customerInfo, marketing_email: e.target.checked})}
                        />
                        <span className="text-xs font-semibold text-slate-600 leading-snug group-hover:text-slate-900 transition-colors">
                          {isTr ? 'Kampanyalardan e-posta ve SMS ile haberdar olmak istiyorum.' : 'I want to be informed about campaigns by e-mail and SMS.'}
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 text-white rounded-xl font-bold text-sm tracking-wide shadow-xl transition-all cursor-pointer hover:bg-opacity-90 mt-2"
                      style={{ backgroundColor: theme?.primaryColor || '#0ea5e9' }}
                    >
                      {isTr ? "HESAP OLUŞTUR" : "CREATE ACCOUNT"}
                    </button>
                  </form>
                )}
              </>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{isTr ? '256-Bit SSL Güvenli Müşteri Hesap Altyapısı' : '256-Bit SSL Secure Customer Account'}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

