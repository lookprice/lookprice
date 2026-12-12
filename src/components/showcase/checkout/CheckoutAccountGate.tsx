import React from 'react';
import { AlertCircle, ArrowRight, Loader2, Lock, UserCheck } from 'lucide-react';

interface CheckoutAccountGateProps {
  lang: string;
  googleEnabled: boolean;
  facebookEnabled: boolean;
  gateIdentifier: string;
  setGateIdentifier: (v: string) => void;
  gatePassword: string;
  setGatePassword: (v: string) => void;
  gateLoginLoading: boolean;
  gateError: string | null;
  gateSocialLoading: 'google' | 'facebook' | null;
  handleGateSocialAuth: (provider: 'google' | 'facebook') => void;
  handleGateInlineLogin: (e: React.FormEvent) => void;
  switchToQuickCheckout: () => void;
  onOpenAuthModal?: (mode: 'login' | 'register') => void;
}

export const CheckoutAccountGate: React.FC<CheckoutAccountGateProps> = ({
  lang,
  googleEnabled,
  facebookEnabled,
  gateIdentifier,
  setGateIdentifier,
  gatePassword,
  setGatePassword,
  gateLoginLoading,
  gateError,
  gateSocialLoading,
  handleGateSocialAuth,
  handleGateInlineLogin,
  switchToQuickCheckout,
  onOpenAuthModal,
}) => {
  return (
    <div className="space-y-3">
      {/* Priority 1: Account Sign-In / Google Sign-In */}
      <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {lang === 'tr' ? 'Hesabınızla Hızlı & Güvenli Devam Edin' : 'Continue with Your Account'}
            </h3>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-relaxed">
              {lang === 'tr'
                ? 'Sipariş durumunuzu, havale dekont onayınızı ve kargo takip numaranızı mobilden veya bilgisayardan anlık izlemek için giriş yapın.'
                : 'Sign in to track payment approval, order status, and shipment details from mobile or desktop.'}
            </p>
          </div>
        </div>

        {gateError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{gateError}</span>
            </div>
            {(gateIdentifier.trim() || gatePassword.trim()) && (
              <button
                type="button"
                onClick={switchToQuickCheckout}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>
                  {lang === 'tr'
                    ? 'Bu Telefon ve Şifre/PIN ile Hızlı Siparişe Geç'
                    : 'Continue Quick Checkout with These Details'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {(googleEnabled || facebookEnabled) && (
          <div className="space-y-2">
            {googleEnabled && (
              <button
                type="button"
                disabled={gateSocialLoading !== null}
                onClick={() => handleGateSocialAuth('google')}
                className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs disabled:opacity-60"
              >
                {gateSocialLoading === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                )}
                <span>{lang === 'tr' ? 'Google ile Tek Tıkla Devam Et' : 'Continue with Google'}</span>
              </button>
            )}

            {facebookEnabled && (
              <button
                type="button"
                disabled={gateSocialLoading !== null}
                onClick={() => handleGateSocialAuth('facebook')}
                className="w-full py-2.5 px-4 bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs disabled:opacity-60"
              >
                {gateSocialLoading === 'facebook' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                )}
                <span>{lang === 'tr' ? 'Facebook ile Devam Et' : 'Continue with Facebook'}</span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
            {lang === 'tr' ? 'VEYA TELEFON / E-POSTA İLE GİRİŞ' : 'OR SIGN IN WITH PHONE / EMAIL'}
          </span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <form onSubmit={handleGateInlineLogin} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                {lang === 'tr' ? 'TELEFON VEYA E-POSTA' : 'PHONE OR EMAIL'}
              </label>
              <input
                type="text"
                required
                value={gateIdentifier}
                onChange={(e) => setGateIdentifier(e.target.value)}
                placeholder="05XX XXX XX XX / e-posta"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-slate-900 outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                {lang === 'tr' ? 'ŞİFRE / PIN' : 'PASSWORD / PIN'}
              </label>
              <input
                type="password"
                required
                value={gatePassword}
                onChange={(e) => setGatePassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-slate-900 outline-none"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="submit"
              disabled={gateLoginLoading}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {gateLoginLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{lang === 'tr' ? 'Giriş Yap ve Devam Et' : 'Sign In & Continue'}</span>
            </button>
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer px-2 py-1"
              >
                {lang === 'tr' ? 'Yeni Hesap Oluştur →' : 'Create Account →'}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Priority 2: Quick Checkout with Mandatory Phone + Password */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            {lang === 'tr' ? 'Üyeliksiz / Hızlı Sipariş' : 'Quick Checkout'}
          </h4>
          <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
            {lang === 'tr'
              ? 'Tek adımda telefon numaranız ve belirleyeceğiniz şifre/PIN ile sipariş takip hesabınız otomatik oluşturulur.'
              : 'Your tracking account will be automatically created using your phone number and a PIN/password.'}
          </p>
        </div>
        <button
          type="button"
          onClick={switchToQuickCheckout}
          className="w-full sm:w-auto shrink-0 px-4 py-2.5 rounded-xl border-2 border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>{lang === 'tr' ? 'Hızlı Siparişle Devam Et' : 'Continue Quick Order'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
