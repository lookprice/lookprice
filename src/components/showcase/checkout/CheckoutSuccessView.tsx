import React from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2, Upload } from 'lucide-react';
import { BankTransferCheckoutBox, PublicBankAccount } from '../BankTransferCheckoutBox';
import { getLocalizedProductName } from '../../../utils/storefrontTranslation';
import { getCurrencySymbol } from '../../../utils/thermalPrinter';

interface CheckoutSuccessViewProps {
  orderSummary: any;
  lang: string;
  currency: string;
  theme?: {
    primaryColor?: string;
    borderFocusColor?: string;
  };
  publicBankAccounts: PublicBankAccount[];
  fallbackBankDetails?: string;
  approvalMode: 'operator_approval' | 'auto_complete_on_receipt';
  postBankAccountId: number | null;
  setPostBankAccountId: (id: number | null) => void;
  postReceiptData: string | null;
  postReceiptName: string | null;
  setPostReceiptData: (data: string | null) => void;
  setPostReceiptName: (name: string | null) => void;
  postReceiptError: string | null;
  setPostReceiptError: (err: string | null) => void;
  uploadingPostReceipt: boolean;
  handlePostOrderReceiptSubmit: () => void;
  onClose: () => void;
}

export const CheckoutSuccessView: React.FC<CheckoutSuccessViewProps> = ({
  orderSummary,
  lang,
  currency,
  theme,
  publicBankAccounts,
  fallbackBankDetails,
  approvalMode,
  postBankAccountId,
  setPostBankAccountId,
  postReceiptData,
  postReceiptName,
  setPostReceiptData,
  setPostReceiptName,
  postReceiptError,
  setPostReceiptError,
  uploadingPostReceipt,
  handlePostOrderReceiptSubmit,
  onClose,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-4 md:p-6 text-center max-w-xl mx-auto">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', bounce: 0.5 }}
        className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mb-3"
      >
        <CheckCircle2 className="w-8 h-8 text-emerald-600" />
      </motion.div>
      <div className="flex items-center gap-2 justify-center flex-wrap mb-1.5">
        <h3 className="text-lg md:text-xl font-black text-slate-900">
          {orderSummary?.orderStatus === 'completed'
            ? lang === 'tr'
              ? 'Siparişiniz Tamamlandı!'
              : 'Order Completed!'
            : lang === 'tr'
              ? 'Siparişiniz Alındı!'
              : 'Order Received!'}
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
            ? lang === 'tr'
              ? orderSummary?.orderStatus === 'completed'
                ? 'Havale dekontunuz başarıyla alındı ve siparişiniz tamamlandı statüsüne geçirildi. Teşekkür ederiz.'
                : 'Havale dekontunuz mağazaya güvenle iletildi. Yetkili kontrolü sonrasında siparişiniz onaylanacaktır.'
              : 'Your bank transfer receipt has been received successfully. Thank you!'
            : lang === 'tr'
              ? 'Siparişiniz oluşturuldu. Ödemenizi aşağıdaki banka hesaplarından birine yaptıktan sonra dekontunuzu hemen buradan ekleyerek siparişinizin hızla onaylanmasını sağlayabilirsiniz.'
              : 'Your order is created. Transfer to one of the bank accounts below and attach your receipt right here for fast confirmation.'
          : lang === 'tr'
            ? 'Siparişiniz başarıyla alındı. Teşekkür ederiz.'
            : 'Your order has been received successfully. Thank you.'}
      </p>

      <div className="bg-white p-4 rounded-xl border border-slate-200 text-left w-full mb-4">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">
          {lang === 'tr' ? 'SİPARİŞ ÖZETİ' : 'ORDER SUMMARY'}
        </p>
        <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
          {orderSummary?.items?.map((item: any, idx: number) => (
            <div
              key={`order-sum-${item.id || idx}-${idx}`}
              className="flex justify-between items-center text-xs font-semibold text-slate-700"
            >
              <span className="truncate pr-4">
                {item.quantity}x {getLocalizedProductName(item, lang)}
              </span>
              <span className="whitespace-nowrap font-bold">
                {currency}{' '}
                {(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('tr-TR', {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
          <span className="text-xs font-black text-slate-900">
            {lang === 'tr' ? 'ÖDENECEK TOPLAM' : 'TOTAL PAYABLE'}
          </span>
          <div className="text-right">
            <span
              className="font-black text-base block"
              style={{ color: theme?.primaryColor || '#0ea5e9' }}
            >
              {getCurrencySymbol(orderSummary?.payableCurrency || currency)}{' '}
              {Number(orderSummary?.payableTotal ?? orderSummary?.totalAmount ?? 0).toLocaleString(
                'tr-TR',
                { minimumFractionDigits: 2 }
              )}{' '}
              {orderSummary?.payableCurrency || currency}
            </span>
            {orderSummary?.originalCurrency &&
              orderSummary?.payableCurrency &&
              orderSummary.originalCurrency !== orderSummary.payableCurrency && (
                <span className="text-[10px] font-semibold text-slate-500">
                  {lang === 'tr' ? 'Sepet:' : 'Cart:'}{' '}
                  {Number(
                    orderSummary?.originalTotal ?? orderSummary?.totalAmount ?? 0
                  ).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}{' '}
                  {orderSummary.originalCurrency}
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
              fallbackBankDetails={fallbackBankDetails}
              selectedBankAccountId={
                postBankAccountId ??
                orderSummary?.selectedBankAccountId ??
                publicBankAccounts[0]?.id ??
                null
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
                    <span>
                      {lang === 'tr' ? 'Dekontu Gönder ve Bildir' : 'Submit Payment Receipt'}
                    </span>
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
  );
};
