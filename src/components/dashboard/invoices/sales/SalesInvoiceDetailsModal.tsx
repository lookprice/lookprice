import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Printer, Eye } from 'lucide-react';
import { numberToTurkishWords } from '../../../../lib/invoiceUtils';
import { formatDateTR } from '../../../../utils/formatUtils';
import { resolveEffectiveTaxInclusive } from '../../../../utils/invoiceTaxGuard';

interface SalesInvoiceDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
  isTr: boolean;
  invoiceRef: React.RefObject<HTMLDivElement>;
  handlePrint: () => void;
  onEditProduct?: (item: any) => void;
  handleViewHtml?: (id: number) => void;
  branding?: any;
}

export const SalesInvoiceDetailsModal: React.FC<SalesInvoiceDetailsModalProps> = ({
  isOpen,
  onClose,
  invoice,
  isTr,
  invoiceRef,
  handlePrint,
  onEditProduct,
  handleViewHtml,
  branding
}) => {
  if (!isOpen || !invoice) return null;

  const modalNode = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          className="bg-white rounded-none sm:rounded-2xl shadow-2xl w-full max-w-4xl h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden border-0 sm:border border-slate-200"
        >
          <div className="px-3 py-2.5 sm:px-5 sm:py-3.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3.5 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate min-w-0">
              {isTr ? 'Fatura Detayı' : 'Invoice Details'}
            </h3>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {handleViewHtml && invoice.id && (
                <button
                  type="button"
                  onClick={() => handleViewHtml(invoice.id)}
                  className="px-2.5 py-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 rounded-lg text-[11px] sm:text-xs font-medium hover:bg-indigo-500/30 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{isTr ? 'E-Fatura Görseli' : 'E-Invoice View'}</span>
                  <span className="sm:hidden">HTML</span>
                </button>
              )}
              <button 
                type="button"
                onClick={handlePrint} 
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] sm:text-xs font-medium cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{isTr ? 'Yazdır' : 'Print'}</span>
              </button>
              <button 
                type="button"
                onClick={onClose} 
                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 shadow-xs"
              >
                <X className="h-4 w-4 shrink-0" />
                <span>{isTr ? 'Kapat' : 'Close'}</span>
              </button>
            </div>
          </div>
          
          <div className="flex-1 min-h-0 p-3 sm:p-6 overflow-y-auto overscroll-contain">
            {(['cancelled', 'iptal', 'iptal edildi'].includes((invoice.status || '').toLowerCase().trim()) || invoice.sale_status === 'cancelled' || ['CANCELLED', 'İPTAL', 'İPTAL EDİLDİ'].includes((invoice.integration_status || '').toUpperCase())) && (
              <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-rose-700">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-medium uppercase tracking-wider">
                    {isTr ? 'İPTAL EDİLDİ' : 'CANCELLED'}
                  </span>
                  <span className="text-xs font-medium">
                    {invoice.sale_cancellation_reason || invoice.integration_message || (isTr ? 'Bu faturaya bağlı sipariş iptal edilmiştir.' : 'The order linked to this invoice has been cancelled.')}
                  </span>
                </div>
              </div>
            )}
            <div id="print-invoice-wrapper" ref={invoiceRef} className="print-section bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'Müşteri / Cari' : 'Customer / Company'}</p>
                <p className="text-base font-medium text-slate-900">{invoice.customer_name || invoice.company_title || invoice.sale_customer_name || '-'}</p>
                {(() => {
                  const addr = (invoice.customer_address || invoice.company_address || invoice.address || '').trim();
                  const district = (invoice.customer_district || invoice.company_district || invoice.district || '').trim();
                  const city = (invoice.customer_city || invoice.company_city || invoice.city || '').trim();
                  const country = (invoice.customer_country || invoice.company_country || invoice.country || '').trim();
                  const lowerAddr = addr.toLowerCase();
                  const suffixParts = [district, city, country].filter(
                    (part) => Boolean(part) && !lowerAddr.includes(part.toLowerCase())
                  );
                  const fullAddr = [addr, suffixParts.join(' / ')].filter(Boolean).join(addr && suffixParts.length > 0 ? ' — ' : '');
                  if (!fullAddr) return null;
                  return <p className="text-xs text-slate-600 leading-relaxed">{fullAddr}</p>;
                })()}
                {(invoice.customer_phone || invoice.company_phone || invoice.phone) && (
                  <p className="text-xs text-slate-500 font-mono"><span className="font-semibold text-slate-600">{isTr ? 'Tel:' : 'Phone:'}</span> {invoice.customer_phone || invoice.company_phone || invoice.phone}</p>
                )}
                {(invoice.tax_number || invoice.company_tax_number || invoice.customer_tax_number) && (
                  <p className="text-xs text-slate-600 font-mono">
                    <span className="font-medium text-slate-700">VKN/TCKN:</span> {invoice.tax_number || invoice.company_tax_number || invoice.customer_tax_number}
                    {(invoice.tax_office || invoice.company_tax_office || invoice.customer_tax_office) && (
                      <span className="text-slate-500 ml-1">({invoice.tax_office || invoice.company_tax_office || invoice.customer_tax_office} V.D.)</span>
                    )}
                  </p>
                )}
                {(invoice.customer_email || invoice.company_email || invoice.email) && (
                  <p className="text-xs text-slate-400">{invoice.customer_email || invoice.company_email || invoice.email}</p>
                )}
              </div>
              <div className="space-y-2 text-right">
                <p className="text-sm font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'Fatura Bilgileri' : 'Invoice Info'}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">{isTr ? 'Fatura No:' : 'Inv No:'}</span> {invoice.invoice_number}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">{isTr ? 'Tarih:' : 'Date:'}</span> {formatDateTR(invoice.invoice_date)}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">{isTr ? 'Para Birimi:' : 'Currency:'}</span> {invoice.currency} {invoice.exchange_rate !== 1 && `(Kur: ${invoice.exchange_rate})`}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">{isTr ? 'Ödeme:' : 'Payment:'}</span> {invoice.payment_method}</p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden mb-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-xs font-medium text-slate-500 uppercase">{isTr ? 'Ürün' : 'Product'}</th>
                      <th className="px-4 py-3 text-xs font-medium text-slate-500 uppercase text-center">{isTr ? 'Miktar' : 'Qty'}</th>
                      <th className="px-4 py-3 text-xs font-medium text-slate-500 uppercase text-right">{isTr ? 'Birim Fiyat' : 'Unit Price'}</th>
                      <th className="px-4 py-3 text-xs font-medium text-slate-500 uppercase text-center">{isTr ? 'KDV %' : 'VAT %'}</th>
                      <th className="px-4 py-3 text-xs font-medium text-slate-500 uppercase text-right">{isTr ? 'Toplam' : 'Total'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(invoice.items || []).map((item: any, idx: number) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 max-w-[260px] sm:max-w-[360px] lg:max-w-[460px]">
                          <button 
                            type="button"
                            onClick={() => {
                              if (onEditProduct) onEditProduct(item);
                            }}
                            title={item.product_name}
                            className={`text-left text-sm font-medium text-slate-900 hover:text-indigo-600 transition-colors line-clamp-2 break-words leading-snug ${onEditProduct ? 'cursor-pointer underline decoration-indigo-200 decoration-dashed underline-offset-4' : ''}`}
                          >
                            {item.product_name}
                          </button>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">{item.barcode}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600 text-center">{Math.floor(Number(item.quantity))}</td>
                        <td className="px-4 py-3 text-sm text-slate-600 text-right">
                          {Number(item.unit_price).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600 text-center">%{item.tax_rate}</td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-800 text-right">
                          {(() => {
                            const qty = Number(item.quantity) || 1;
                            const unitPrice = Number(item.unit_price) || 0;
                            const taxRate = Number(item.tax_rate) || 0;
                            const totalPrice = Number(item.total_price) || 0;
                            const taxAmt = Number(item.tax_amount) || 0;
                            const guard = resolveEffectiveTaxInclusive(invoice, invoice.items || []);
                            let grossLine: number;
                            if (guard.wasCorrectedFromDoubleStrip) {
                              grossLine = (qty * unitPrice) * (1 + taxRate / 100);
                            } else if (guard.effectiveIsTaxInclusive) {
                              grossLine = qty * unitPrice;
                            } else {
                              grossLine = Math.abs(totalPrice - (qty * unitPrice)) < 0.05
                                ? totalPrice + taxAmt
                                : (qty * unitPrice) * (1 + taxRate / 100);
                            }
                            return `${grossLine.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${invoice.currency}`;
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col md:flex-row justify-between gap-8">
              <div className="flex-1">
                {invoice.notes && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
                    <p className="text-xs font-medium text-slate-400 uppercase mb-2">{isTr ? 'NOTLAR' : 'NOTES'}</p>
                    <p className="text-sm text-slate-700">{invoice.notes}</p>
                  </div>
                )}
                <div className="text-xs text-slate-400 font-medium italic">
                  {isTr ? 'Yalnızca:' : 'Only:'} {numberToTurkishWords(Number(invoice.grand_total), invoice.currency)}
                </div>
              </div>
              <div className="w-full md:w-64 space-y-2">
                {(() => {
                  const defaultCurr = String(branding?.default_currency || 'TRY').toUpperCase();
                  const invCurr = String(invoice.currency || defaultCurr).toUpperCase();
                  const paidCurr = String(invoice.payment_currency || '').toUpperCase().trim();
                  const paidAmt = Number(invoice.payment_amount || 0);
                  const hasAltPaid = Boolean(paidCurr && paidCurr !== invCurr && paidAmt > 0);
                  const targetCurr = hasAltPaid ? paidCurr : defaultCurr;
                  const targetSymbol = targetCurr === 'TRY' ? '₺' : targetCurr === 'USD' ? '$' : targetCurr === 'EUR' ? '€' : targetCurr === 'GBP' ? '£' : targetCurr;
                  const invGrand = Number(invoice.grand_total || 0);
                  const paidRate = Number(invoice.payment_exchange_rate || 0) || (invGrand > 0 && paidAmt > 0 ? paidAmt / invGrand : 1);
                  const rate = hasAltPaid ? paidRate : (Number(invoice.exchange_rate) || 1);
                  const showEquiv = hasAltPaid || (invCurr && invCurr !== defaultCurr && rate > 0);
                  const equivGrand = hasAltPaid ? paidAmt : invGrand * rate;
                  const equivSub = hasAltPaid && invGrand > 0 ? Number(invoice.total_amount || 0) * (paidAmt / invGrand) : Number(invoice.total_amount || 0) * rate;
                  const equivTax = hasAltPaid ? Math.max(0, equivGrand - equivSub) : Number(invoice.tax_amount || 0) * rate;

                  return (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">{isTr ? 'Ara Toplam' : 'Subtotal'}</span>
                        <div className="text-right">
                          <span className="font-medium">{Number(invoice.total_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                          {showEquiv && (
                            <span className="block text-[11px] text-slate-500 font-normal">
                              ({equivSub.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {targetSymbol})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">{isTr ? 'KDV Toplam' : 'VAT Total'}</span>
                        <div className="text-right">
                          <span className="font-medium">{Number(invoice.tax_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                          {showEquiv && (
                            <span className="block text-[11px] text-slate-500 font-normal">
                              ({equivTax.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {targetSymbol})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between text-lg font-semibold border-t border-slate-200 pt-2">
                        <span>{isTr ? 'Genel Toplam' : 'Grand Total'}</span>
                        <div className="text-right">
                          <span className="text-indigo-600 font-semibold">{Number(invoice.grand_total).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                          {showEquiv && (
                            <span className="block text-[11px] text-slate-600 font-medium">
                              ({equivGrand.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {targetSymbol}{hasAltPaid ? ` • ${isTr ? 'Tahsilat' : 'Paid'}` : ''})
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
            </div>
          </div>
          <div className="px-3 py-2.5 sm:px-5 sm:py-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-3 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 sm:px-5 sm:py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isTr ? 'Kapat' : 'Close'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
