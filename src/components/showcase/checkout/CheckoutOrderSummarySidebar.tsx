import React from 'react';
import {
  AlertCircle,
  FileText,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import { getLocalizedProductName } from '../../../utils/storefrontTranslation';
import { getCurrencySymbol } from '../../../utils/thermalPrinter';

interface CheckoutOrderSummarySidebarProps {
  lang: string;
  currency: string;
  basketByBranch: Record<string, any[]>;
  subtotal: number;
  shipping: number;
  basketTotal: number;
  isConverted: boolean;
  checkoutConversion: any;
  isShowingAccountGate: boolean;
  checkoutStatus: 'idle' | 'loading' | 'success' | 'error';
  orderError: string | null;
  fieldError: { field: string; message: string } | null;
  setFieldError: React.Dispatch<React.SetStateAction<{ field: string; message: string } | null>>;
  paymentMethod: string;
  setPaymentMethod: (method: any) => void;
  isBankTransferActive: boolean;
  focusAndScrollToField: (fieldKey: string) => void;
  updateQuantity: (cartKey: string | undefined, id: number | string, delta: number) => void;
  removeItem: (cartKey: string | undefined, id: number | string) => void;
  onClose: () => void;
  theme?: {
    primaryColor?: string;
    borderFocusColor?: string;
  };
}

export const CheckoutOrderSummarySidebar: React.FC<CheckoutOrderSummarySidebarProps> = ({
  lang,
  currency,
  basketByBranch,
  subtotal,
  shipping,
  basketTotal,
  isConverted,
  checkoutConversion,
  isShowingAccountGate,
  checkoutStatus,
  orderError,
  fieldError,
  setFieldError,
  paymentMethod,
  setPaymentMethod,
  isBankTransferActive,
  focusAndScrollToField,
  updateQuantity,
  removeItem,
  onClose,
  theme,
}) => {
  const openLegal = (doc: string) => {
    window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: doc }));
  };

  return (
    <div className="lg:col-span-5 xl:col-span-5 h-full relative">
      <div className="sticky top-2">
        <div className="bg-white p-3.5 md:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col mb-3">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-3">
            {lang === 'tr' ? 'Sipariş Özeti' : 'Order Summary'}
          </h3>

          <div className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[220px] scrollbar-none">
            {Object.entries(basketByBranch).length === 0 ||
            Object.values(basketByBranch).every((items) => !items || items.length === 0) ? (
              <div className="py-6 text-center text-slate-400 flex flex-col items-center justify-center gap-1.5">
                <ShoppingBasket className="w-8 h-8 text-slate-300 stroke-1" />
                <p className="text-xs font-bold text-slate-600">
                  {lang === 'tr' ? 'Sepetinizde ürün bulunmuyor' : 'Your cart is empty'}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {lang === 'tr' ? 'Alışverişe Devam Et' : 'Continue Shopping'}
                </button>
              </div>
            ) : (
              Object.entries(basketByBranch).map(([branchName, items]: [string, any], bIdx: number) => (
                <div key={`checkout-branch-${branchName}-${bIdx}`} className="space-y-1.5">
                  {items.map((item: any, idx: number) => (
                    <div
                      key={`checkout-item-${branchName}-${item.id || idx}-${idx}`}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition-all"
                    >
                      <div className="w-11 h-11 bg-white rounded-md overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                        {item.images?.[0] || item.image_url ? (
                          <img
                            src={item.images?.[0] || item.image_url}
                            alt={getLocalizedProductName(item, lang)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 truncate block">
                            {getLocalizedProductName(item, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.cart_key, item.id)}
                            className="text-slate-400 hover:text-red-500 transition-colors p-0.5 cursor-pointer"
                            title={lang === 'tr' ? 'Ürünü Sil' : 'Remove item'}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-1 gap-1.5">
                          <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-md p-0.5 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_key, item.id, -1)}
                              className="w-4.5 h-4.5 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-black transition-all cursor-pointer"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="text-xs font-black text-slate-900 px-1 min-w-[16px] text-center">
                              {item.quantity || 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_key, item.id, 1)}
                              className="w-4.5 h-4.5 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-black transition-all cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          <span
                            className="text-xs font-black text-slate-900"
                            style={{ color: theme?.primaryColor || '#0ea5e9' }}
                          >
                            {currency}{' '}
                            {((item.price || 0) * (item.quantity || 1)).toLocaleString('tr-TR', {
                              minimumFractionDigits: 2,
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between font-medium text-slate-500">
              <span>{lang === 'tr' ? 'Ara Toplam' : 'Subtotal'}</span>
              <span>
                {currency} {subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between font-medium text-slate-500">
              <span>{lang === 'tr' ? 'Kargo' : 'Shipping'}</span>
              {shipping > 0 ? (
                <span className="font-bold text-slate-900">
                  {currency} {shipping.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </span>
              ) : (
                <span className="text-green-600 font-bold">
                  {lang === 'tr' ? 'Ücretsiz' : 'Free'}
                </span>
              )}
            </div>
            <div className="flex justify-between items-end pt-2 text-sm font-black text-slate-900 border-t border-slate-100">
              <span className="text-xs uppercase tracking-wider">
                {lang === 'tr' ? 'Genel Toplam' : 'Total'}
              </span>
              <span className="text-base" style={{ color: theme?.primaryColor || '#0ea5e9' }}>
                {currency} {basketTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            {isConverted && (
              <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">
                    {lang === 'tr'
                      ? `Ödenecek (${checkoutConversion.paymentCurrency})`
                      : `Payable (${checkoutConversion.paymentCurrency})`}
                  </span>
                  <span className="text-sm font-black text-emerald-700 tabular-nums">
                    {checkoutConversion.convertedAmount.toLocaleString('tr-TR', {
                      minimumFractionDigits: 2,
                    })}{' '}
                    {getCurrencySymbol(checkoutConversion.paymentCurrency)}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-emerald-700/90 text-right">
                  {lang === 'tr' ? 'Uygulanan Kur:' : 'Applied Rate:'} 1{' '}
                  {checkoutConversion.quoteLeftCode} ={' '}
                  {checkoutConversion.activeDisplayRate.toLocaleString('tr-TR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })}{' '}
                  {checkoutConversion.quoteRightCode}
                </div>
              </div>
            )}
          </div>

          {/* Statutory Legal Agreements & Policies Notice */}
          <div className="mt-3 pt-3 border-t border-slate-100 bg-slate-50/80 rounded-lg p-2.5 text-[10px] text-slate-600 leading-relaxed">
            <div className="flex items-start gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                {lang === 'tr' ? (
                  <>
                    Siparişi tamamlayarak{' '}
                    <button type="button" onClick={() => openLegal('pre_info')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Ön Bilgilendirme Formu
                    </button>
                    ,{' '}
                    <button type="button" onClick={() => openLegal('sales')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Mesafeli Satış Sözleşmesi
                    </button>
                    ,{' '}
                    <button type="button" onClick={() => openLegal('delivery_return')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Teslimat ve İade Koşulları
                    </button>{' '}
                    ve{' '}
                    <button type="button" onClick={() => openLegal('privacy')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Gizlilik Politikası
                    </button>{' '}
                    metinlerini okuduğunuzu ve kabul ettiğinizi onaylarsınız.
                  </>
                ) : (
                  <>
                    By completing your order, you confirm that you have read and agreed to the{' '}
                    <button type="button" onClick={() => openLegal('pre_info')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Pre-Information Form
                    </button>
                    ,{' '}
                    <button type="button" onClick={() => openLegal('sales')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Distance Sales Agreement
                    </button>
                    ,{' '}
                    <button type="button" onClick={() => openLegal('delivery_return')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Delivery & Return Policy
                    </button>
                    , and{' '}
                    <button type="button" onClick={() => openLegal('privacy')} className="font-bold text-blue-600 hover:underline cursor-pointer">
                      Privacy Policy
                    </button>
                    .
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Button - Desktop Stick */}
        {!isShowingAccountGate && (
          <div className="hidden lg:block space-y-2">
            {(orderError || fieldError) && (
              <div className="p-2.5 rounded-xl bg-red-50 border-2 border-red-300 text-red-800 text-xs font-bold space-y-1.5 shadow-xs">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{fieldError?.message || orderError}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pl-6">
                  {fieldError?.field && (
                    <button
                      type="button"
                      onClick={() => focusAndScrollToField(fieldError.field)}
                      className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      {lang === 'tr' ? 'Eksik / Hatalı Alana Git →' : 'Go to Field →'}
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
                        className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
                      >
                        {lang === 'tr' ? 'Banka Havalesi / EFT ile Devam Et →' : 'Pay via Bank Transfer →'}
                      </button>
                    )}
                </div>
              </div>
            )}
            <button
              form="checkout-form"
              type="submit"
              disabled={checkoutStatus === 'loading'}
              className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 ${
                checkoutStatus === 'loading'
                  ? 'opacity-70 bg-slate-800 text-white cursor-not-allowed'
                  : 'text-white hover:bg-opacity-90 hover:shadow-lg active:scale-[0.99]'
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
              ) : lang === 'tr' ? (
                'Siparişi Tamamla'
              ) : (
                'Complete Order'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
