import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { IyzicoPaymentBadges } from '../IyzicoPaymentBadges';
import { BankTransferCheckoutBox, PublicBankAccount } from '../BankTransferCheckoutBox';
import { computeCurrencyConversion, normalizeCurrencyCode } from '../../../utils/currencyConversion';
import { getCurrencySymbol } from '../../../utils/thermalPrinter';

interface CheckoutPaymentSectionProps {
  lang: string;
  paymentMethod: string;
  setPaymentMethod: (method: any) => void;
  fieldError: { field: string; message: string } | null;
  isIyzicoActive: boolean;
  isOtherCardActive: boolean;
  isAnyCardActive: boolean;
  isBankTransferActive: boolean;
  isCodActive: boolean;
  isStoreReservationActive: boolean;
  showCurrencyPicker: boolean;
  isConverted: boolean;
  checkoutConversion: any;
  derivedPayCurrencies: string[];
  effectivePayCurrency: string;
  basketTotal: number;
  baseCurrency: string;
  storeRates: any;
  allowWebConversion: boolean;
  onChangePaymentCurrency?: (curr: string) => void;
  publicBankAccounts: PublicBankAccount[];
  fallbackBankDetails?: string;
  selectedBankAccountId: number | null;
  setSelectedBankAccountId?: (id: number | null) => void;
  receiptMode: 'optional' | 'required';
  approvalMode: 'operator_approval' | 'auto_complete_on_receipt';
  paymentReceiptData: string | null;
  paymentReceiptName: string | null;
  onReceiptChange?: (data: string | null, name: string | null) => void;
}

export const CheckoutPaymentSection: React.FC<CheckoutPaymentSectionProps> = ({
  lang,
  paymentMethod,
  setPaymentMethod,
  fieldError,
  isIyzicoActive,
  isOtherCardActive,
  isAnyCardActive,
  isBankTransferActive,
  isCodActive,
  isStoreReservationActive,
  showCurrencyPicker,
  isConverted,
  checkoutConversion,
  derivedPayCurrencies,
  effectivePayCurrency,
  basketTotal,
  baseCurrency,
  storeRates,
  allowWebConversion,
  onChangePaymentCurrency,
  publicBankAccounts,
  fallbackBankDetails,
  selectedBankAccountId,
  setSelectedBankAccountId,
  receiptMode,
  approvalMode,
  paymentReceiptData,
  paymentReceiptName,
  onReceiptChange,
}) => {
  return (
    <div
      data-checkout-field="payment_method"
      className={`bg-white p-3.5 md:p-4 rounded-xl border shadow-2xs ${
        fieldError?.field === 'payment_method'
          ? 'border-red-500 ring-2 ring-red-200'
          : 'border-slate-200'
      }`}
    >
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
              type="radio"
              name="paymentMethod"
              value="credit_card"
              checked={paymentMethod === 'credit_card'}
              onChange={() => setPaymentMethod('credit_card')}
              className="sr-only"
            />
            <div className="flex items-center gap-2.5">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'credit_card' ? 'border-slate-900' : 'border-slate-300'}`}>
                {paymentMethod === 'credit_card' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {lang === 'tr' ? 'Kredi / Banka Kartı (iyzico ile Öde)' : 'Credit / Debit Card (Pay with iyzico)'}
                </span>
                <span className="block text-[9px] text-slate-500 font-medium">
                  {lang === 'tr' ? '256-Bit SSL & 3D Secure Güvenli Ödeme' : '256-Bit SSL & 3D Secure Payment'}
                </span>
              </div>
            </div>
          </label>
        )}

        {/* 2. Generic Credit Card / Other Virtual POS */}
        {isOtherCardActive && (
          <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'credit_card' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
            <input
              type="radio"
              name="paymentMethod"
              value="credit_card"
              checked={paymentMethod === 'credit_card'}
              onChange={() => setPaymentMethod('credit_card')}
              className="sr-only"
            />
            <div className="flex items-center gap-2.5">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'credit_card' ? 'border-slate-900' : 'border-slate-300'}`}>
                {paymentMethod === 'credit_card' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {lang === 'tr' ? 'Kredi / Banka Kartı' : 'Credit / Debit Card'}
                </span>
                <span className="block text-[9px] text-slate-500 font-medium">
                  {lang === 'tr' ? '3D Secure Güvenli Ödeme' : 'Secure Payment'}
                </span>
              </div>
            </div>
          </label>
        )}

        {/* Bank Transfer */}
        {isBankTransferActive && (
          <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'bank_transfer' ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
            <input
              type="radio"
              name="paymentMethod"
              value="bank_transfer"
              checked={paymentMethod === 'bank_transfer'}
              onChange={() => setPaymentMethod('bank_transfer')}
              className="sr-only"
            />
            <div className="flex items-center gap-2.5">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'bank_transfer' ? 'border-indigo-600' : 'border-slate-300'}`}>
                {paymentMethod === 'bank_transfer' && <div className="w-2 h-2 bg-indigo-600 rounded-full" />}
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {lang === 'tr' ? 'Banka Havalesi / EFT' : 'Bank Transfer / EFT'}
                </span>
                <span className="block text-[9px] text-slate-500 font-medium">
                  {lang === 'tr' ? 'IBAN Kopyala & Dekont Yükle' : 'Direct IBAN Transfer'}
                </span>
              </div>
            </div>
          </label>
        )}

        {/* Cash on Delivery */}
        {isCodActive && (
          <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
            <input
              type="radio"
              name="paymentMethod"
              value="cod"
              checked={paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery'}
              onChange={() => setPaymentMethod('cod')}
              className="sr-only"
            />
            <div className="flex items-center gap-2.5">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery' ? 'border-slate-900' : 'border-slate-300'}`}>
                {(paymentMethod === 'cod' || paymentMethod === 'cash_on_delivery') && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {lang === 'tr' ? 'Kapıda Ödeme' : 'Cash on Delivery'}
                </span>
                <span className="block text-[9px] text-slate-500 font-medium">
                  {lang === 'tr' ? 'Nakit veya Kart' : 'Cash or Card'}
                </span>
              </div>
            </div>
          </label>
        )}

        {/* Store Reservation */}
        {isStoreReservationActive && (
          <label className={`relative p-2.5 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'store_reservation' ? 'border-slate-900 bg-slate-50 shadow-2xs' : 'border-slate-200 hover:border-slate-300'}`}>
            <input
              type="radio"
              name="paymentMethod"
              value="store_reservation"
              checked={paymentMethod === 'store_reservation'}
              onChange={() => setPaymentMethod('store_reservation')}
              className="sr-only"
            />
            <div className="flex items-center gap-2.5">
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === 'store_reservation' ? 'border-slate-900' : 'border-slate-300'}`}>
                {paymentMethod === 'store_reservation' && <div className="w-2 h-2 bg-slate-900 rounded-full" />}
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {lang === 'tr' ? 'Mağazadan Teslim & Rezervasyon' : 'Store Pickup'}
                </span>
                <span className="block text-[9px] text-slate-500 font-medium">
                  {lang === 'tr' ? 'Mağazada Öde' : 'Pay at Store'}
                </span>
              </div>
            </div>
          </label>
        )}
      </div>

      {/* Multi-Currency Payment Selector for Foreign-Currency Stores */}
      {showCurrencyPicker && (
        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
              {lang === 'tr' ? 'Ödeme Para Birimi Seçin' : 'Choose Payment Currency'}
            </span>
            {isConverted && (
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                1 {checkoutConversion.quoteLeftCode} ={' '}
                {checkoutConversion.activeDisplayRate.toLocaleString('tr-TR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 4,
                })}{' '}
                {checkoutConversion.quoteRightCode}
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
                    <span>
                      {getCurrencySymbol(currCode)} {currCode}
                    </span>
                    {currCode === baseCurrency && (
                      <span
                        className={`text-[8px] font-bold uppercase px-1 rounded ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {lang === 'tr' ? 'Baz' : 'Base'}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] font-bold mt-0.5 tabular-nums ${
                      active ? 'text-emerald-300' : 'text-slate-600'
                    }`}
                  >
                    {optConv.convertedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}{' '}
                    {getCurrencySymbol(currCode)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Iyzico Automatic TRY Settlement Notice */}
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
          fallbackBankDetails={fallbackBankDetails}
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

      {/* Official iyzico ile Öde, Visa & MasterCard Badges */}
      {isAnyCardActive && <IyzicoPaymentBadges variant="checkout" lang={lang} className="mt-3" />}
    </div>
  );
};
