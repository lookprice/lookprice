import React from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, MapPin, Truck } from 'lucide-react';

interface CheckoutContactAddressFieldsProps {
  lang: string;
  customer: any;
  customerInfo: any;
  setCustomerInfo: (info: any) => void;
  paymentMethod: string;
  fieldError: { field: string; message: string } | null;
  setFieldError: React.Dispatch<React.SetStateAction<{ field: string; message: string } | null>>;
  carriedPinFromGate: boolean;
  showQuickPassword: boolean;
  setShowQuickPassword: React.Dispatch<React.SetStateAction<boolean>>;
}

export const CheckoutContactAddressFields: React.FC<CheckoutContactAddressFieldsProps> = ({
  lang,
  customer,
  customerInfo,
  setCustomerInfo,
  paymentMethod,
  fieldError,
  setFieldError,
  carriedPinFromGate,
  showQuickPassword,
  setShowQuickPassword,
}) => {
  return (
    <>
      {/* 1. Contact & Address Info */}
      <div className="bg-white p-3.5 md:p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-slate-100 rounded-md text-slate-700">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            {lang === 'tr' ? 'İletişim ve Teslimat' : 'Contact & Delivery'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div data-checkout-field="email" className="space-y-1 md:col-span-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
              {lang === 'tr' ? 'E-POSTA ADRESİ' : 'EMAIL'} *
            </label>
            <input
              type="email"
              required
              value={customerInfo.email}
              onChange={(e) => {
                setCustomerInfo({ ...customerInfo, email: e.target.value });
                if (fieldError?.field === 'email') setFieldError(null);
              }}
              placeholder={lang === 'tr' ? 'ornek@mail.com' : 'example@mail.com'}
              className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold transition-shadow outline-none ${
                fieldError?.field === 'email'
                  ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                  : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
              }`}
            />
            {fieldError?.field === 'email' && (
              <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldError.message}</span>
              </p>
            )}
          </div>

          <div data-checkout-field="name" className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
              {lang === 'tr' ? 'AD' : 'NAME'} *
            </label>
            <input
              type="text"
              required
              value={customerInfo.name}
              onChange={(e) => {
                setCustomerInfo({ ...customerInfo, name: e.target.value });
                if (fieldError?.field === 'name') setFieldError(null);
              }}
              className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                fieldError?.field === 'name'
                  ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                  : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
              }`}
            />
            {fieldError?.field === 'name' && (
              <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldError.message}</span>
              </p>
            )}
          </div>

          <div data-checkout-field="surname" className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
              {lang === 'tr' ? 'SOYAD' : 'SURNAME'} *
            </label>
            <input
              type="text"
              required
              value={customerInfo.surname}
              onChange={(e) => {
                setCustomerInfo({ ...customerInfo, surname: e.target.value });
                if (fieldError?.field === 'surname') setFieldError(null);
              }}
              className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                fieldError?.field === 'surname'
                  ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                  : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
              }`}
            />
            {fieldError?.field === 'surname' && (
              <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldError.message}</span>
              </p>
            )}
          </div>

          <div data-checkout-field="phone" className="space-y-1 md:col-span-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
              {lang === 'tr' ? 'CEP TELEFONU (GİRİŞ & SİPARİŞ TAKİBİ İÇİN)' : 'MOBILE PHONE'} *
            </label>
            <input
              type="tel"
              required
              value={customerInfo.phone}
              onChange={(e) => {
                setCustomerInfo({ ...customerInfo, phone: e.target.value });
                if (fieldError?.field === 'phone') setFieldError(null);
              }}
              placeholder="05xx xxx xx xx"
              className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                fieldError?.field === 'phone'
                  ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                  : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
              }`}
            />
            {fieldError?.field === 'phone' && (
              <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldError.message}</span>
              </p>
            )}
          </div>

          {/* Mandatory Password/PIN Creation for Unauthenticated Quick Checkout */}
          {!customer && (
            <div
              data-checkout-field="password"
              className={`md:col-span-2 mt-1 p-3 rounded-xl border space-y-2 ${
                fieldError?.field === 'password'
                  ? 'bg-red-50/70 border-red-400 ring-2 ring-red-200'
                  : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-black text-amber-950 uppercase tracking-wider">
                      {lang === 'tr' ? 'Sipariş Takip Şifresi / PIN' : 'Order Tracking Password / PIN'}
                    </p>
                    <p className="text-[10px] font-medium text-amber-900/80 leading-snug mt-0.5">
                      {lang === 'tr'
                        ? 'Sipariş durumunuzu ve kargo takip numaranızı cep telefonunuzla izleyebilmeniz için en az 4 karakterli bir şifre veya PIN belirleyin.'
                        : 'Set a password or PIN (min 4 chars) linked to your phone number to track your order anytime.'}
                    </p>
                  </div>
                </div>
                {carriedPinFromGate && (customerInfo.password || '').trim().length >= 4 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {lang === 'tr' ? 'Önceki ekrandaki PIN aktarıldı' : 'PIN carried over'}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-wider ml-0.5">
                  {lang === 'tr' ? 'ŞİFRE VEYA PIN (EN AZ 4 KARAKTER)' : 'PASSWORD OR PIN (MIN 4 CHARS)'} *
                </label>
                <div className="relative">
                  <input
                    type={showQuickPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    autoComplete="new-password"
                    value={customerInfo.password || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomerInfo({ ...customerInfo, password: val, passwordConfirm: val });
                      if (fieldError?.field === 'password') setFieldError(null);
                    }}
                    placeholder={lang === 'tr' ? 'Örn: 1234 veya şifreniz' : 'e.g. 1234 or password'}
                    className={`w-full px-3 py-2 pr-8 bg-white border rounded-lg text-xs font-semibold text-slate-900 outline-none ${
                      fieldError?.field === 'password'
                        ? 'border-red-500 ring-2 ring-red-200'
                        : 'border-amber-300 focus:ring-1 focus:ring-amber-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowQuickPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showQuickPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldError?.field === 'password' && (
                  <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Address conditional (if not pickup) */}
      {paymentMethod !== 'store_reservation' && (
        <div className="bg-white p-3.5 md:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-slate-100 rounded-md text-slate-700">
              <Truck className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              {lang === 'tr' ? 'Adres Bilgileri' : 'Address Details'}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div data-checkout-field="address" className="space-y-1 md:col-span-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                {lang === 'tr' ? 'Açık Adres' : 'Full Address'} *
              </label>
              <textarea
                required={paymentMethod !== 'store_reservation'}
                rows={2}
                value={customerInfo.address}
                onChange={(e) => {
                  setCustomerInfo({ ...customerInfo, address: e.target.value });
                  if (fieldError?.field === 'address') setFieldError(null);
                }}
                placeholder={lang === 'tr' ? 'Mahalle, Sokak, No...' : 'Street, Apt, etc.'}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none resize-none ${
                  fieldError?.field === 'address'
                    ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                    : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
                }`}
              />
              {fieldError?.field === 'address' && (
                <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldError.message}</span>
                </p>
              )}
            </div>
            <div className="space-y-1 md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div data-checkout-field="district" className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                  {lang === 'tr' ? 'İLÇE' : 'DISTRICT'} *
                </label>
                <input
                  type="text"
                  required={paymentMethod !== 'store_reservation'}
                  value={customerInfo.district || ''}
                  onChange={(e) => {
                    setCustomerInfo({ ...customerInfo, district: e.target.value });
                    if (fieldError?.field === 'district') setFieldError(null);
                  }}
                  placeholder={lang === 'tr' ? 'İlçe' : 'District'}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                    fieldError?.field === 'district'
                      ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                      : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
                  }`}
                />
                {fieldError?.field === 'district' && (
                  <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                )}
              </div>
              <div data-checkout-field="city" className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                  {lang === 'tr' ? 'İL/ŞEHİR' : 'CITY'} *
                </label>
                <input
                  type="text"
                  required={paymentMethod !== 'store_reservation'}
                  value={customerInfo.city}
                  onChange={(e) => {
                    setCustomerInfo({ ...customerInfo, city: e.target.value });
                    if (fieldError?.field === 'city') setFieldError(null);
                  }}
                  placeholder={lang === 'tr' ? 'İl' : 'City'}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                    fieldError?.field === 'city'
                      ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                      : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
                  }`}
                />
                {fieldError?.field === 'city' && (
                  <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                )}
              </div>
              <div data-checkout-field="country" className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                  {lang === 'tr' ? 'ÜLKE' : 'COUNTRY'} *
                </label>
                <input
                  type="text"
                  required={paymentMethod !== 'store_reservation'}
                  value={customerInfo.country}
                  onChange={(e) => {
                    setCustomerInfo({ ...customerInfo, country: e.target.value });
                    if (fieldError?.field === 'country') setFieldError(null);
                  }}
                  placeholder={lang === 'tr' ? 'Türkiye' : 'Country'}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                    fieldError?.field === 'country'
                      ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                      : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
                  }`}
                />
                {fieldError?.field === 'country' && (
                  <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1 md:col-span-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div className="relative flex-shrink-0">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={customerInfo.is_corporate}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, is_corporate: e.target.checked })}
                  />
                  <div className="w-4 h-4 border border-slate-300 rounded peer-checked:bg-slate-900 peer-checked:border-slate-900 transition-colors flex items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-700 leading-snug group-hover:text-slate-900 transition-colors">
                  {lang === 'tr' ? 'Kurumsal Fatura İstiyorum' : 'I want Corporate Invoice'}
                </span>
              </label>
            </div>

            {customerInfo.is_corporate && (
              <div data-checkout-field="tc_id" className="space-y-1 md:col-span-2 mt-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                  {lang === 'tr' ? 'TC / VERGİ NO' : 'TAX ID / IDENTITY NO'} *
                </label>
                <input
                  type="text"
                  required={customerInfo.is_corporate}
                  value={customerInfo.tc_id}
                  onChange={(e) => {
                    setCustomerInfo({ ...customerInfo, tc_id: e.target.value });
                    if (fieldError?.field === 'tc_id') setFieldError(null);
                  }}
                  maxLength={11}
                  placeholder={lang === 'tr' ? '11 Haneli TC veya Vergi No' : 'Tax ID or Identity Number'}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold outline-none ${
                    fieldError?.field === 'tc_id'
                      ? 'border-red-500 ring-2 ring-red-200 bg-red-50/30'
                      : 'border-slate-200 focus:ring-1 focus:ring-slate-900'
                  }`}
                />
                {fieldError?.field === 'tc_id' && (
                  <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
