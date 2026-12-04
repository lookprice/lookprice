import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, AlertCircle, ShoppingBasket, Truck, MapPin, CheckCircle2,
  ShieldCheck, CreditCard, Building2,
  Loader2, RotateCcw, Plus, Minus, Trash2, FileText, Upload
} from 'lucide-react';
import { IyzicoPaymentBadges } from './IyzicoPaymentBadges';
import { BankTransferCheckoutBox, PublicBankAccount } from './BankTransferCheckoutBox';
import { api } from '../../services/api';
import { LegalDocType } from '../../utils/shopLegalGenerator';
import { getLocalizedProductName } from '../../utils/storefrontTranslation';
import { computeCurrencyConversion, normalizeCurrencyCode } from '../../utils/currencyConversion';
import { getCurrencySymbol } from '../../utils/thermalPrinter';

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
  theme?: {
    primaryColor?: string;
    borderFocusColor?: string;
  };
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
  theme
}) => {
  const [postReceiptData, setPostReceiptData] = useState<string | null>(null);
  const [postReceiptName, setPostReceiptName] = useState<string | null>(null);
  const [postBankAccountId, setPostBankAccountId] = useState<number | null>(null);
  const [uploadingPostReceipt, setUploadingPostReceipt] = useState(false);
  const [postReceiptError, setPostReceiptError] = useState<string | null>(null);

  if (!isOpen) return null;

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
  const derivedPayCurrencies = availablePaymentCurrencies && availablePaymentCurrencies.length > 0
    ? availablePaymentCurrencies
    : (baseCurrency !== 'TRY' && allowWebConversion
        ? Array.from(new Set([
            baseCurrency,
            ...publicBankAccounts.map((b) => normalizeCurrencyCode(b.currency || baseCurrency)),
            ...(isIyzicoActive ? ['TRY'] : [])
          ]))
        : [baseCurrency]);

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
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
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
                   {store?.name}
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
              <div className="flex flex-col items-center justify-center p-4 md:p-6 text-center max-w-xl mx-auto">
                 <motion.div 
                   initial={{ scale: 0 }} 
                   animate={{ scale: 1 }} 
                   transition={{ type: "spring", bounce: 0.5 }}
                   className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mb-3"
                 >
                    <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                 </motion.div>
                 <div className="flex items-center gap-2 justify-center flex-wrap mb-1.5">
                   <h3 className="text-lg md:text-xl font-black text-slate-900">
                     {orderSummary?.orderStatus === 'completed'
                       ? (lang === 'tr' ? 'Siparişiniz Tamamlandı!' : 'Order Completed!')
                       : (lang === 'tr' ? 'Siparişiniz Alındı!' : 'Order Received!')}
                   </h3>
                   {orderSummary?.saleId && (
                     <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-black">
                       #{orderSummary.saleId}
                     </span>
                   )}
                 </div>

                 <p className="text-xs text-slate-600 max-w-md mx-auto mb-4 leading-relaxed font-medium">
                   {orderSummary?.paymentMethod === 'bank_transfer'
                     ? orderSummary?.receiptStatus === 'uploaded' || orderSummary?.receiptStatus === 'verified'
                       ? (lang === 'tr'
                           ? (orderSummary?.orderStatus === 'completed'
                               ? 'Havale dekontunuz başarıyla alındı ve siparişiniz tamamlandı statüsüne geçirildi. Teşekkür ederiz.'
                               : 'Havale dekontunuz mağazaya güvenle iletildi. Yetkili kontrolü sonrasında siparişiniz onaylanacaktır.')
                           : 'Your bank transfer receipt has been received successfully. Thank you!')
                       : (lang === 'tr'
                           ? 'Siparişiniz oluşturuldu. Ödemenizi aşağıdaki banka hesaplarından birine yaptıktan sonra dekontunuzu hemen buradan ekleyerek siparişinizin hızla onaylanmasını sağlayabilirsiniz.'
                           : 'Your order is created. Transfer to one of the bank accounts below and attach your receipt right here for fast confirmation.')
                     : (lang === 'tr'
                         ? 'Siparişiniz başarıyla alındı. Teşekkür ederiz.'
                         : 'Your order has been received successfully. Thank you.')}
                 </p>

                 <div className="bg-white p-4 rounded-xl border border-slate-200 text-left w-full mb-4">
                   <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">{lang === 'tr' ? 'SİPARİŞ ÖZETİ' : 'ORDER SUMMARY'}</p>
                   <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
                     {orderSummary?.items?.map((item: any, idx: number) => (
                       <div key={`order-sum-${item.id || idx}-${idx}`} className="flex justify-between items-center text-xs font-semibold text-slate-700">
                         <span className="truncate pr-4">{item.quantity}x {getLocalizedProductName(item, lang)}</span>
                         <span className="whitespace-nowrap font-bold">{currency} {(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                       </div>
                     ))}
                   </div>
                   <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
                     <span className="text-xs font-black text-slate-900">{lang === 'tr' ? 'ÖDENECEK TOPLAM' : 'TOTAL PAYABLE'}</span>
                     <div className="text-right">
                       <span className="font-black text-base block" style={{ color: theme?.primaryColor || '#0ea5e9' }}>
                         {getCurrencySymbol(orderSummary?.payableCurrency || currency)} {Number(orderSummary?.payableTotal ?? orderSummary?.totalAmount ?? 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {orderSummary?.payableCurrency || currency}
                       </span>
                       {orderSummary?.originalCurrency && orderSummary?.payableCurrency && orderSummary.originalCurrency !== orderSummary.payableCurrency && (
                         <span className="text-[10px] font-semibold text-slate-500">
                           {lang === 'tr' ? 'Sepet:' : 'Cart:'} {Number(orderSummary?.originalTotal ?? orderSummary?.totalAmount ?? 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {orderSummary.originalCurrency}
                         </span>
                       )}
                     </div>
                   </div>
                 </div>

                 {/* Post-order gentle bank transfer details & receipt upload when customer placed order without attaching receipt yet */}
                 {orderSummary?.paymentMethod === 'bank_transfer' &&
                   orderSummary?.receiptStatus !== 'uploaded' &&
                   orderSummary?.receiptStatus !== 'verified' && (
                     <div className="w-full text-left mb-4">
                       <BankTransferCheckoutBox
                         accounts={publicBankAccounts}
                         fallbackBankDetails={ps.bank_details || ps.hotel_bank_details}
                         selectedBankAccountId={
                           postBankAccountId ?? orderSummary?.selectedBankAccountId ?? publicBankAccounts[0]?.id ?? null
                         }
                         onSelectBankAccount={(id) => setPostBankAccountId(id)}
                         receiptMode="optional"
                         approvalMode={approvalMode}
                         receiptData={postReceiptData}
                         receiptName={postReceiptName}
                         onReceiptChange={(data, name) => {
                           setPostReceiptData(data);
                           setPostReceiptName(name);
                           setPostReceiptError(null);
                         }}
                         totalAmount={Number(orderSummary?.payableTotal ?? orderSummary?.totalAmount ?? 0)}
                         currency={orderSummary?.payableCurrency || currency}
                         activePaymentCurrency={orderSummary?.payableCurrency || currency}
                         lang={lang}
                         variant="light"
                       />

                       {postReceiptError && (
                         <div className="mt-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                           <AlertCircle className="w-4 h-4 shrink-0" />
                           <span>{postReceiptError}</span>
                         </div>
                       )}

                       {postReceiptData && (
                         <button
                           type="button"
                           disabled={uploadingPostReceipt}
                           onClick={handlePostOrderReceiptSubmit}
                           className="mt-2.5 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                         >
                           {uploadingPostReceipt ? (
                             <>
                               <Loader2 className="w-4 h-4 animate-spin" />
                               <span>{lang === 'tr' ? 'Dekont Gönderiliyor...' : 'Uploading Receipt...'}</span>
                             </>
                           ) : (
                             <>
                               <Upload className="w-4 h-4" />
                               <span>{lang === 'tr' ? 'Dekontu Gönder ve Bildir' : 'Submit Payment Receipt'}</span>
                             </>
                           )}
                         </button>
                       )}
                     </div>
                   )}

                 <button 
                   type="button"
                   onClick={onClose}
                   className="mt-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold tracking-wide transition-all hover:bg-slate-800 cursor-pointer"
                 >
                   {lang === 'tr' ? 'Alışverişe Dön' : 'Return to Store'}
                 </button>
              </div>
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
                 {/* Left Column: Forms */}
                 <div className="lg:col-span-7 xl:col-span-7 flex flex-col gap-3">
                    {/* Error Banner */}
                    <AnimatePresence>
                      {orderError && (
                        <motion.div 
                          initial={{ opacity: 0, y: -10 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0 }}
                          className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <p className="text-xs font-semibold">{orderError}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Form Component */}
                    <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3">
                      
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
                            <div className="space-y-1 md:col-span-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                {lang === 'tr' ? 'E-POSTA ADRESİ' : 'EMAIL'} *
                              </label>
                              <input 
                                type="email" required
                                value={customerInfo.email}
                                onChange={e => setCustomerInfo({...customerInfo, email: e.target.value})}
                                placeholder={lang === 'tr' ? "ornek@mail.com" : "example@mail.com"}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 transition-shadow outline-none"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                {lang === 'tr' ? 'AD' : 'NAME'} *
                              </label>
                              <input 
                                type="text" required
                                value={customerInfo.name}
                                onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                              />
                            </div>
                            
                            <div className="space-y-1">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                {lang === 'tr' ? 'SOYAD' : 'SURNAME'} *
                              </label>
                              <input 
                                type="text" required
                                value={customerInfo.surname}
                                onChange={e => setCustomerInfo({...customerInfo, surname: e.target.value})}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                              />
                            </div>

                            <div className="space-y-1 md:col-span-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                {lang === 'tr' ? 'CEP TELEFONU' : 'PHONE'} *
                              </label>
                              <input 
                                type="tel" required
                                value={customerInfo.phone}
                                onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})}
                                placeholder="05xx xxx xx xx"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                              />
                            </div>
                         </div>
                      </div>

                      {/* Address conditional (if not pickup) */}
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
                              <div className="space-y-1 md:col-span-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                  {lang === 'tr' ? 'Açık Adres' : 'Full Address'} *
                                </label>
                                <textarea 
                                  required={paymentMethod !== 'store_reservation'}
                                  rows={2}
                                  value={customerInfo.address}
                                  onChange={e => setCustomerInfo({...customerInfo, address: e.target.value})}
                                  placeholder={lang === 'tr' ? "Mahalle, Sokak, No..." : "Street, Apt, etc."}
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none resize-none"
                                />
                              </div>
                              <div className="space-y-1 md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                    {lang === 'tr' ? 'İLÇE' : 'DISTRICT'} *
                                  </label>
                                  <input 
                                    type="text" required={paymentMethod !== 'store_reservation'}
                                    value={customerInfo.district || ''}
                                    onChange={e => setCustomerInfo({...customerInfo, district: e.target.value})}
                                    placeholder={lang === 'tr' ? "İlçe" : "District"}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                    {lang === 'tr' ? 'İL/ŞEHİR' : 'CITY'} *
                                  </label>
                                  <input 
                                    type="text" required={paymentMethod !== 'store_reservation'}
                                    value={customerInfo.city}
                                    onChange={e => setCustomerInfo({...customerInfo, city: e.target.value})}
                                    placeholder={lang === 'tr' ? "İl" : "City"}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                    {lang === 'tr' ? 'ÜLKE' : 'COUNTRY'} *
                                  </label>
                                  <input 
                                    type="text" required={paymentMethod !== 'store_reservation'}
                                    value={customerInfo.country}
                                    onChange={e => setCustomerInfo({...customerInfo, country: e.target.value})}
                                    placeholder={lang === 'tr' ? "Türkiye" : "Country"}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1 md:col-span-2 pt-1">
                                  <label className="flex items-center gap-2 cursor-pointer group">
                                    <div className="relative flex-shrink-0">
                                      <input
                                        type="checkbox"
                                        className="peer sr-only"
                                        checked={customerInfo.is_corporate}
                                        onChange={(e) => setCustomerInfo({...customerInfo, is_corporate: e.target.checked})}
                                      />
                                      <div className="w-4 h-4 border border-slate-300 rounded peer-checked:bg-slate-900 peer-checked:border-slate-900 transition-colors flex items-center justify-center">
                                         <svg className="w-2.5 h-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 14 14" fill="none">
                                             <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                         </svg>
                                      </div>
                                    </div>
                                    <span className="text-xs font-semibold text-slate-700 leading-snug group-hover:text-slate-900 transition-colors">
                                      {lang === 'tr' ? 'Kurumsal Fatura İstiyorum' : 'I want Corporate Invoice'}
                                    </span>
                                 </label>
                              </div>

                              {customerInfo.is_corporate && (
                                <div className="space-y-1 md:col-span-2 mt-1">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">
                                    {lang === 'tr' ? 'TC / VERGİ NO' : 'TAX ID / IDENTITY NO'} *
                                  </label>
                                  <input 
                                    type="text" required={customerInfo.is_corporate}
                                    value={customerInfo.tc_id}
                                    onChange={e => setCustomerInfo({...customerInfo, tc_id: e.target.value})}
                                    maxLength={11}
                                    placeholder={lang === 'tr' ? "11 Haneli TC veya Vergi No" : "Tax ID or Identity Number"}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-slate-900 outline-none"
                                  />
                                </div>
                              )}
                           </div>
                        </div>
                      )}

                      {/* 3. Payment Method Selection */}
                      <div className="bg-white p-3.5 md:p-4 rounded-xl border border-slate-200 shadow-2xs">
                         <div className="flex items-center justify-between mb-3">
                           <div className="flex items-center gap-2">
                             <div className="p-1.5 bg-slate-100 rounded-md text-slate-700">
                               <ShieldCheck className="w-3.5 h-3.5" />
                             </div>
                             <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                               {lang === 'tr' ? 'Ödeme Yöntemi' : 'Payment Method'}
                             </h3>
                           </div>
                         </div>
                         
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {/* 1. Iyzico (Primary Credit Card if enabled) */}
                            {isIyzicoActive && (
                              <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'credit_card' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
                                <input 
                                  type="radio" name="paymentMethod" value="credit_card" 
                                  checked={paymentMethod === 'credit_card'} 
                                  onChange={() => setPaymentMethod('credit_card')} 
                                  className="sr-only" 
                                />
                                <div className="flex items-center gap-2.5">
                                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'credit_card' ? 'border-slate-900' : 'border-slate-300'}`}>
                                    {paymentMethod === 'credit_card' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
                                  </div>
                                  <div>
                                    <span className="block text-xs font-bold text-slate-900">{lang === 'tr' ? 'Kredi / Banka Kartı (iyzico ile Öde)' : 'Credit / Debit Card (Pay with iyzico)'}</span>
                                    <span className="block text-[9px] text-slate-500 font-medium">{lang === 'tr' ? '256-Bit SSL & 3D Secure Güvenli Ödeme' : '256-Bit SSL & 3D Secure Payment'}</span>
                                  </div>
                                </div>
                              </label>
                            )}

                            {/* 2. Generic Credit Card / Other Virtual POS */}
                            {isOtherCardActive && (
                              <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'credit_card' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
                                <input 
                                  type="radio" name="paymentMethod" value="credit_card" 
                                  checked={paymentMethod === 'credit_card'} 
                                  onChange={() => setPaymentMethod('credit_card')} 
                                  className="sr-only" 
                                />
                                <div className="flex items-center gap-2.5">
                                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'credit_card' ? 'border-slate-900' : 'border-slate-300'}`}>
                                    {paymentMethod === 'credit_card' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
                                  </div>
                                  <div>
                                    <span className="block text-xs font-bold text-slate-900">{lang === 'tr' ? 'Kredi / Banka Kartı' : 'Credit / Debit Card'}</span>
                                    <span className="block text-[9px] text-slate-500 font-medium">{lang === 'tr' ? '3D Secure Güvenli Ödeme' : 'Secure Payment'}</span>
                                  </div>
                                </div>
                              </label>
                            )}

                            {/* Bank Transfer */}
                            {isBankTransferActive && (
                               <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'bank_transfer' ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
                                 <input 
                                   type="radio" name="paymentMethod" value="bank_transfer" 
                                   checked={paymentMethod === 'bank_transfer'} 
                                   onChange={() => setPaymentMethod('bank_transfer')} 
                                   className="sr-only" 
                                 />
                                 <div className="flex items-center gap-2.5">
                                   <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'bank_transfer' ? 'border-indigo-600' : 'border-slate-300'}`}>
                                     {paymentMethod === 'bank_transfer' && <div className="w-2 h-2 bg-indigo-600 rounded-full" />}
                                   </div>
                                   <div>
                                     <span className="block text-xs font-bold text-slate-900">{lang === 'tr' ? 'Banka Havalesi / EFT' : 'Bank Transfer / EFT'}</span>
                                     <span className="block text-[9px] text-slate-500 font-medium">{lang === 'tr' ? 'IBAN Kopyala & Dekont Yükle' : 'Direct IBAN Transfer'}</span>
                                   </div>
                                 </div>
                               </label>
                            )}

                            {/* Cash on Delivery */}
                            {isCodActive && (
                               <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
                                 <input 
                                   type="radio" name="paymentMethod" value="cod" 
                                   checked={paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery'} 
                                   onChange={() => setPaymentMethod('cod')} 
                                   className="sr-only" 
                                 />
                                 <div className="flex items-center gap-2.5">
                                   <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery' ? 'border-slate-900' : 'border-slate-300'}`}>
                                     {(paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery') && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
                                   </div>
                                   <div>
                                     <span className="block text-xs font-bold text-slate-900">{lang === 'tr' ? 'Kapıda Ödeme' : 'Cash on Delivery'}</span>
                                     <span className="block text-[9px] text-slate-500 font-medium">{lang === 'tr' ? 'Nakit veya Kart' : 'Cash or Card'}</span>
                                   </div>
                                 </div>
                               </label>
                            )}

                            {/* Store Reservation */}
                            {isStoreReservationActive && (
                               <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'store_reservation' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
                                 <input 
                                   type="radio" name="paymentMethod" value="store_reservation" 
                                   checked={paymentMethod === 'store_reservation'} 
                                   onChange={() => setPaymentMethod('store_reservation')} 
                                   className="sr-only" 
                                 />
                                 <div className="flex items-center gap-2.5">
                                   <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'store_reservation' ? 'border-slate-900' : 'border-slate-300'}`}>
                                     {paymentMethod === 'store_reservation' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
                                   </div>
                                   <div>
                                     <span className="block text-xs font-bold text-slate-900">{lang === 'tr' ? 'Mağazadan Teslim & Rezervasyon' : 'Store Pickup'}</span>
                                     <span className="block text-[9px] text-slate-500 font-medium">{lang === 'tr' ? 'Mağazada Öde' : 'Pay at Store'}</span>
                                   </div>
                                 </div>
                               </label>
                            )}
                         </div>

                         {/* Multi-Currency Payment Selector for Foreign-Currency Stores (USD/EUR/GBP -> TRY etc.) */}
                         {showCurrencyPicker && (
                           <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                             <div className="flex items-center justify-between gap-2 flex-wrap">
                               <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
                                 {lang === 'tr' ? 'Ödeme Para Birimi Seçin' : 'Choose Payment Currency'}
                               </span>
                               {isConverted && (
                                 <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                   1 {checkoutConversion.quoteLeftCode} = {checkoutConversion.activeDisplayRate.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {checkoutConversion.quoteRightCode}
                                 </span>
                               )}
                             </div>
                             <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                               {derivedPayCurrencies.map((currCode) => {
                                 const optConv = computeCurrencyConversion({
                                   baseAmount: basketTotal,
                                   baseCurrency,
                                   paymentCurrency: currCode,
                                   rates: storeRates,
                                 });
                                 const active = effectivePayCurrency === currCode;
                                 return (
                                   <button
                                     key={currCode}
                                     type="button"
                                     onClick={() => {
                                       onChangePaymentCurrency?.(currCode);
                                       const matchBank = publicBankAccounts.find(
                                         (b) => normalizeCurrencyCode(b.currency || baseCurrency) === currCode
                                       );
                                       if (matchBank && setSelectedBankAccountId) {
                                         setSelectedBankAccountId(matchBank.id);
                                       }
                                     }}
                                     className={`px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                                       active
                                         ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                         : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                                     }`}
                                   >
                                     <div className="text-[11px] font-black flex items-center justify-between">
                                       <span>{getCurrencySymbol(currCode)} {currCode}</span>
                                       {currCode === baseCurrency && (
                                         <span className={`text-[8px] font-bold uppercase px-1 rounded ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                           {lang === 'tr' ? 'Baz' : 'Base'}
                                         </span>
                                       )}
                                     </div>
                                     <div className={`text-[10px] font-bold mt-0.5 tabular-nums ${active ? 'text-emerald-300' : 'text-slate-600'}`}>
                                       {optConv.convertedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {getCurrencySymbol(currCode)}
                                     </div>
                                   </button>
                                 );
                               })}
                             </div>
                           </div>
                         )}

                         {/* Iyzico Automatic TRY Settlement Notice for Foreign-Currency Stores */}
                         {paymentMethod === 'credit_card' && isIyzicoActive && isConverted && (
                           <div className="mt-3 p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-[11px] font-semibold flex items-center justify-between gap-2 flex-wrap">
                             <span>
                               {lang === 'tr'
                                 ? `Kart ödemeniz güncel kur üzerinden (1 ${checkoutConversion.quoteLeftCode} = ${checkoutConversion.activeDisplayRate.toFixed(2)} ₺) TL olarak tahsil edilecektir:`
                                 : `Your card will be charged in TRY at the store rate (1 ${checkoutConversion.quoteLeftCode} = ${checkoutConversion.activeDisplayRate.toFixed(2)} TRY):`}
                             </span>
                             <span className="font-black text-indigo-950 text-xs tabular-nums">
                               {checkoutConversion.convertedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ (TRY)
                             </span>
                           </div>
                         )}

                         {/* Structured Bank Account Cards, Copy IBAN & Receipt Upload */}
                         {paymentMethod === 'bank_transfer' && isBankTransferActive && (
                           <BankTransferCheckoutBox
                             accounts={publicBankAccounts}
                             fallbackBankDetails={ps.bank_details || ps.hotel_bank_details}
                             selectedBankAccountId={selectedBankAccountId ?? publicBankAccounts[0]?.id ?? null}
                             onSelectBankAccount={(id) => {
                               setSelectedBankAccountId?.(id);
                               const picked = publicBankAccounts.find((b) => b.id === id);
                               if (picked && baseCurrency !== 'TRY' && allowWebConversion) {
                                 const pickedCurr = normalizeCurrencyCode(picked.currency || baseCurrency);
                                 if (derivedPayCurrencies.includes(pickedCurr)) {
                                   onChangePaymentCurrency?.(pickedCurr);
                                 }
                               }
                             }}
                             receiptMode={receiptMode}
                             approvalMode={approvalMode}
                             receiptData={paymentReceiptData}
                             receiptName={paymentReceiptName}
                             onReceiptChange={(data, name) => onReceiptChange?.(data, name)}
                             totalAmount={checkoutConversion.convertedAmount}
                             currency={checkoutConversion.paymentCurrency}
                             activePaymentCurrency={checkoutConversion.paymentCurrency}
                             lang={lang}
                             variant="light"
                           />
                         )}

                         {/* Official iyzico ile Öde, Visa & MasterCard Badges — ONLY when Credit Card / Virtual POS is active */}
                         {isAnyCardActive && (
                           <IyzicoPaymentBadges variant="checkout" lang={lang} className="mt-3" />
                         )}
                      </div>

                    </form>
                 </div>

                 {/* Right Column: Order Summary & Action Button */}
                 <div className="lg:col-span-5 xl:col-span-5 h-full relative">
                    <div className="sticky top-2">
                       <div className="bg-white p-3.5 md:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col mb-3">
                         <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-3">
                           {lang === 'tr' ? 'Sipariş Özeti' : 'Order Summary'}
                         </h3>
                         
                         <div className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[220px] scrollbar-none">
                            {Object.entries(basketByBranch).length === 0 || Object.values(basketByBranch).every(items => !items || items.length === 0) ? (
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
                                    <div key={`checkout-item-${branchName}-${item.id || idx}-${idx}`} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition-all">
                                      <div className="w-11 h-11 bg-white rounded-md overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                                        {item.images?.[0] || item.image_url ? (
                                          <img src={item.images?.[0] || item.image_url} alt={getLocalizedProductName(item, lang)} className="w-full h-full object-cover" />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <ShieldCheck className="w-4 h-4" />
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                                        <div className="flex items-start justify-between gap-1">
                                          <span className="text-xs font-bold text-slate-900 truncate block">{getLocalizedProductName(item, lang)}</span>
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
                                          {/* Quantity Controls */}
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

                                          {/* Line Price */}
                                          <span className="text-xs font-black text-slate-900" style={{ color: theme?.primaryColor || '#0ea5e9' }}>
                                            {currency} {((item.price || 0) * (item.quantity || 1)).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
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
                             <span>{currency} {subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                           </div>
                           <div className="flex justify-between font-medium text-slate-500">
                             <span>{lang === 'tr' ? 'Kargo' : 'Shipping'}</span>
                             {shipping > 0 ? (
                               <span className="font-bold text-slate-900">{currency} {shipping.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                             ) : (
                               <span className="text-green-600 font-bold">{lang === 'tr' ? 'Ücretsiz' : 'Free'}</span>
                             )}
                           </div>
                           <div className="flex justify-between items-end pt-2 text-sm font-black text-slate-900 border-t border-slate-100">
                             <span className="text-xs uppercase tracking-wider">{lang === 'tr' ? 'Genel Toplam' : 'Total'}</span>
                             <span className="text-base" style={{ color: theme?.primaryColor || '#0ea5e9' }}>{currency} {basketTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                           </div>
                           {isConverted && (
                             <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-0.5">
                               <div className="flex items-center justify-between gap-2">
                                 <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">
                                   {lang === 'tr' ? `Ödenecek (${checkoutConversion.paymentCurrency})` : `Payable (${checkoutConversion.paymentCurrency})`}
                                 </span>
                                 <span className="text-sm font-black text-emerald-700 tabular-nums">
                                   {checkoutConversion.convertedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {getCurrencySymbol(checkoutConversion.paymentCurrency)}
                                 </span>
                               </div>
                               <div className="text-[10px] font-semibold text-emerald-700/90 text-right">
                                 {lang === 'tr' ? 'Uygulanan Kur:' : 'Applied Rate:'} 1 {checkoutConversion.quoteLeftCode} = {checkoutConversion.activeDisplayRate.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {checkoutConversion.quoteRightCode}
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
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'pre_info' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Ön Bilgilendirme Formu
                                   </button>
                                   ,{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'sales' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Mesafeli Satış Sözleşmesi
                                   </button>
                                   ,{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'delivery_return' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Teslimat ve İade Koşulları
                                   </button>
                                   {' '}ve{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'privacy' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Gizlilik Politikası
                                   </button>
                                   {' '}metinlerini okuduğunuzu ve kabul ettiğinizi onaylarsınız.
                                 </>
                               ) : (
                                 <>
                                   By completing your order, you confirm that you have read and agreed to the{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'pre_info' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Pre-Information Form
                                   </button>
                                   ,{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'sales' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Distance Sales Agreement
                                   </button>
                                   ,{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'delivery_return' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
                                     Delivery & Return Policy
                                   </button>
                                   , and{' '}
                                   <button
                                     type="button"
                                     onClick={() => window.dispatchEvent(new CustomEvent('open-store-legal-modal', { detail: 'privacy' }))}
                                     className="font-bold text-blue-600 hover:underline cursor-pointer"
                                   >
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
                       <div className="hidden lg:block">
                         <button 
                           form="checkout-form"
                           type="submit"
                           disabled={checkoutStatus === 'loading'}
                           className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 ${checkoutStatus === 'loading' ? 'opacity-70 bg-slate-800 text-white cursor-not-allowed' : 'text-white hover:bg-opacity-90 hover:shadow-lg active:scale-[0.99]'}`}
                           style={{ backgroundColor: checkoutStatus === 'loading' ? undefined : (theme?.primaryColor || '#0ea5e9') }}
                         >
                           {checkoutStatus === 'loading' ? (
                             <>
                               <Loader2 className="w-4 h-4 animate-spin" />
                               {lang === 'tr' ? 'İşleniyor...' : 'Processing...'}
                             </>
                           ) : (
                             lang === 'tr' ? 'Siparişi Tamamla' : 'Complete Order'
                           )}
                         </button>
                       </div>
                    </div>
                 </div>
              </div>
            )}
          </div>

          {/* Action Button - Mobile Fixed Bottom */}
          {checkoutStatus !== 'success' && !iyzicoPaymentUrl && (
            <div className="lg:hidden fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-50">
               <button 
                 form="checkout-form"
                 type="submit"
                 disabled={checkoutStatus === 'loading'}
                 className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 ${checkoutStatus === 'loading' ? 'opacity-70 bg-slate-800 text-white' : 'text-white active:scale-[0.98]'}`}
                 style={{ backgroundColor: checkoutStatus === 'loading' ? undefined : (theme?.primaryColor || '#0ea5e9') }}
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
