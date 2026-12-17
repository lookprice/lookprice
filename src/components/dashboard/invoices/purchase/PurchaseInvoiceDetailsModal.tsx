import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Printer, 
  Building2, 
  Calendar, 
  Hash, 
  Package, 
  User as UserIcon, 
  Info, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Eye,
  CreditCard,
  Layers,
  RefreshCw,
  Edit3,
  Link2,
  Unlink,
  Search,
  Sparkles,
  Tag,
  Check
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { api } from '../../../../services/api';
import { formatDateTR } from '../../../../utils/formatUtils';
import type { ExpenseCenterOption } from './PurchaseInvoiceApprovalModal';
import { computeSystemUnitCost, normalizeUnitLabel } from '../../../../utils/purchaseUnitConversion';

interface PurchaseInvoiceDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
  isTr: boolean;
  handleViewHtml?: (id: number) => void;
  onEditProduct?: (item: any) => void;
  handleConvertToStock?: (id: number) => void;
  handleConvertToExpense?: (id: number) => void;
  onRefresh?: () => void;
  storeId?: number;
  products?: any[];
  onOpenApproval?: (inv: any) => void;
  expenseCenters?: ExpenseCenterOption[];
}

export const PurchaseInvoiceDetailsModal: React.FC<PurchaseInvoiceDetailsModalProps> = ({
  isOpen,
  onClose,
  invoice,
  isTr,
  handleViewHtml,
  onEditProduct,
  handleConvertToStock,
  handleConvertToExpense,
  onRefresh,
  storeId,
  products = [],
  onOpenApproval,
  expenseCenters = []
}) => {
  const [syncing, setSyncing] = useState(false);
  const [matchingItemId, setMatchingItemId] = useState<number | null>(null);
  const [matchSearch, setMatchSearch] = useState<string>("");
  const [isUpdatingMatch, setIsUpdatingMatch] = useState<boolean>(false);
  const [reservingItemId, setReservingItemId] = useState<number | null>(null);
  const [reserveQtyInput, setReserveQtyInput] = useState<string>("");
  const [reserveForInput, setReserveForInput] = useState<string>("");
  const [isSavingReserve, setIsSavingReserve] = useState<boolean>(false);
  if (!isOpen || !invoice) return null;

  const resolveExpenseCenterLabel = (key?: string | null) => {
    if (!key) return '';
    const found = expenseCenters.find((c) => c.key === key);
    return found ? found.name : key;
  };

  const handleSaveReserve = async (itemId: number, qtyNum: number, reservedForStr: string) => {
    setIsSavingReserve(true);
    try {
      await api.updatePurchaseItemReserve(invoice.id, itemId, qtyNum, reservedForStr, storeId);
      toast.success(qtyNum > 0 ? (isTr ? 'Rezerve güncellendi.' : 'Reserve updated.') : (isTr ? 'Rezerve kaldırıldı.' : 'Reserve cleared.'));
      setReservingItemId(null);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err?.message || (isTr ? 'Rezerve güncellenemedi.' : 'Failed to update reserve.'));
    } finally {
      setIsSavingReserve(false);
    }
  };

  const handleMatchProduct = async (itemId: number, targetProductId: number | null) => {
    setIsUpdatingMatch(true);
    try {
      const res = await api.matchPurchaseInvoiceItemProduct(invoice.id, itemId, targetProductId, storeId);
      if (res?.success) {
        toast.success(res.message || (isTr ? "Ürün eşleştirmesi güncellendi." : "Product match updated."));
        setMatchingItemId(null);
        setMatchSearch("");
        if (onRefresh) onRefresh();
      } else {
        toast.error(res?.error || (isTr ? "Eşleştirme güncellenemedi." : "Failed to update match."));
      }
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Hata oluştu." : "Error occurred."));
    } finally {
      setIsUpdatingMatch(false);
    }
  };

  const handleReSync = async () => {
    if (!invoice.ettn) return;
    const confirmMsg = isTr 
      ? 'Bu faturanın tüm kalemleri resmi e-fatura detaylarıyla yeniden taranacak ve ürün stokları hassas olarak senkronize edilecek. Devam edilsin mi?'
      : 'Re-sync all invoice items and stocks from official e-invoice?';
    if (!window.confirm(confirmMsg)) return;

    try {
      setSyncing(true);
      const res = await api.reSyncPurchaseInvoiceMatching(invoice.id, storeId);
      toast.success(res?.message || (isTr ? 'Fatura kalemleri ve stoklar başarıyla senkronize edildi.' : 'Invoice items synchronized.'));
      if (onRefresh) onRefresh();
      onClose();
    } catch (err: any) {
      toast.error(err.message || (isTr ? 'Senkronizasyon hatası' : 'Sync error'));
    } finally {
      setSyncing(false);
    }
  };

  const isCancelled =
    ['cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi'].includes(String(invoice?.status || '').trim().toLowerCase()) ||
    String(invoice?.operator_status || '').trim().toLowerCase() === 'cancelled';

  const modalNode = (
    <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-4xl h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] rounded-none sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border-0 sm:border border-slate-200"
      >
        <div className="px-3 py-2.5 sm:px-5 sm:py-3.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3.5 border-b border-slate-800 bg-slate-900 text-white shrink-0 space-y-2">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight flex items-center gap-1.5 truncate">
                  <Info className="h-4 w-4 text-indigo-400 shrink-0" />
                  <span className="truncate">{isTr ? "Fatura Detayları" : "Invoice Details"}</span>
                </h3>
                {isCancelled ? (
                  <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white border border-rose-500 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {isTr ? "İPTAL EDİLDİ" : "CANCELLED"}
                  </span>
                ) : (
                  <>
                    {invoice.operator_status === 'pending' && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {isTr ? "ONAY BEKLİYOR" : "PENDING"}
                      </span>
                    )}
                    {invoice.is_expense ? (
                      <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium uppercase tracking-wider bg-amber-500/20 text-amber-200 border border-amber-400/40 flex items-center gap-1">
                        💼 {isTr ? `GİDER` : `EXPENSE`}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium uppercase tracking-wider bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 flex items-center gap-1">
                        📦 {isTr ? "STOKLU" : "STOCK"}
                      </span>
                    )}
                  </>
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-300 mt-0.5 truncate">
                {invoice.invoice_number}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors shrink-0 cursor-pointer shadow-xs"
            >
              <X className="h-4 w-4 shrink-0" />
              <span>{isTr ? "Kapat" : "Close"}</span>
            </button>
          </div>

          {(onOpenApproval || (invoice.is_expense && handleConvertToStock && invoice.operator_status !== 'pending') || (!invoice.is_expense && handleConvertToExpense && invoice.operator_status !== 'pending') || (invoice.ettn && invoice.operator_status !== 'pending') || handleViewHtml) && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-800/80">
               {onOpenApproval && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenApproval(invoice);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1 shadow-xs cursor-pointer ${
                      invoice.operator_status === 'pending'
                        ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                        : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 hover:bg-indigo-500/30'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    {invoice.operator_status === 'pending'
                      ? (isTr ? "İncele & Onayla" : "Review & Approve")
                      : (isTr ? "Eşleştirme / Rezerve" : "Match / Reserve")}
                  </button>
               )}
               {invoice.is_expense && handleConvertToStock && invoice.operator_status !== 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleConvertToStock(invoice.id)}
                    className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] sm:text-xs font-medium hover:bg-emerald-500 transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                    title={isTr ? "Bu faturayı Stoklu Alım statüsüne geçir ve ürün stoklarını sisteme ekle" : "Convert to Stock Purchase"}
                  >
                    <Package className="h-3.5 w-3.5 shrink-0" />
                    {isTr ? "Stoklu Alıma Çevir" : "To Stock"}
                  </button>
               )}
               {!invoice.is_expense && handleConvertToExpense && invoice.operator_status !== 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleConvertToExpense(invoice.id)}
                    className="px-2.5 py-1.5 bg-amber-600 text-white rounded-lg text-[11px] sm:text-xs font-medium hover:bg-amber-500 transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                    title={isTr ? "Bu faturayı Gider Faturasına dönüştür ve stokları geri çek" : "Convert to Expense Invoice"}
                  >
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    {isTr ? "Gidere Çevir" : "To Expense"}
                  </button>
               )}
               {invoice.ettn && invoice.operator_status !== 'pending' && (
                  <button
                    type="button"
                    onClick={handleReSync}
                    disabled={syncing}
                    className="px-2.5 py-1.5 bg-slate-800 text-slate-100 border border-slate-700 rounded-lg text-[11px] sm:text-xs font-medium hover:bg-slate-700 transition-all flex items-center gap-1 shadow-xs disabled:opacity-50 cursor-pointer"
                    title={isTr ? "Resmi e-fatura detaylarından kalemleri ve stokları yeniden senkronize et" : "Re-sync from official invoice"}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
                    {isTr ? "Eşleştirmeyi Yenile" : "Re-Sync"}
                  </button>
               )}
               {handleViewHtml && (
                  <button
                    type="button"
                    onClick={() => handleViewHtml(invoice.id)}
                    className="px-2.5 py-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 rounded-lg text-[11px] sm:text-xs font-medium hover:bg-indigo-500/30 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    {isTr ? "E-Fatura Görseli" : "E-Invoice View"}
                  </button>
               )}
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 mb-6 sm:mb-10">
            <div className="space-y-4 sm:space-y-6">
              <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-100 relative overflow-hidden group">
                <Building2 className="absolute -right-4 -bottom-4 h-24 w-24 text-slate-200/50 group-hover:scale-110 transition-transform duration-500" />
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mb-2 block">{isTr ? "SATICI (TEDARİKÇİ)" : "SUPPLIER"}</label>
                <p className="text-lg font-medium text-slate-900 tracking-tight relative z-10">{invoice.company_name}</p>
                <div className="mt-4 space-y-2 relative z-10">
                   <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                     <Hash className="h-4 w-4 text-indigo-400" />
                     {invoice.tax_number || '-'} {invoice.tax_office ? ` / ${invoice.tax_office}` : ''}
                   </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mb-1 block">{isTr ? "FATURA TARİHİ" : "INVOICE DATE"}</label>
                    <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                       <Calendar className="h-4 w-4 text-indigo-400" />
                       {formatDateTR(invoice.invoice_date)}
                    </p>
                 </div>
                 <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mb-1 block">{isTr ? "ÖDEME ŞEKLİ" : "PAYMENT"}</label>
                    <p className="text-sm font-medium text-slate-800 flex items-center gap-2 uppercase">
                       <CreditCard className="h-4 w-4 text-indigo-400" />
                       {invoice.payment_method === 'cash' ? (isTr ? 'Nakit' : 'Cash') : (isTr ? 'Vadeli' : 'Term')}
                    </p>
                 </div>
                 {invoice.is_expense && invoice.expense_center && (
                    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 col-span-2">
                       <label className="text-[10px] font-medium text-amber-500 uppercase tracking-widest mb-1 block">{isTr ? "GİDER YERİ" : "EXPENSE CENTER"}</label>
                       <p className="text-sm font-medium text-amber-700 flex items-center gap-2 uppercase">
                          <CheckCircle2 className="h-4 w-4" />
                          {resolveExpenseCenterLabel(invoice.expense_center)}
                       </p>
                    </div>
                 )}
              </div>
            </div>

            <div className="flex flex-col justify-between">
               <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl shadow-slate-900/20">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center opacity-60">
                      <span className="text-[10px] font-medium uppercase tracking-widest">{isTr ? "MATRAH" : "SUBTOTAL"}</span>
                      <span className="text-sm font-medium">{Number(invoice.total_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                    </div>
                    <div className="flex justify-between items-center opacity-60">
                      <span className="text-[10px] font-medium uppercase tracking-widest">{isTr ? "KDV TOPLAM" : "VAT TOTAL"}</span>
                      <span className="text-sm font-medium">{Number(invoice.tax_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-800 flex justify-between items-end">
                       <span className="text-xs font-medium text-indigo-400 uppercase tracking-widest">{isTr ? "GENEL TOPLAM" : "TOTAL"}</span>
                       <span className="text-3xl font-semibold tracking-tighter">{Number(invoice.grand_total).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} <span className="text-sm font-medium text-slate-400 uppercase">{invoice.currency}</span></span>
                    </div>
                    {invoice.currency !== 'TRY' && (
                      <div className="pt-2 border-t border-slate-800/80 flex justify-between items-center text-emerald-400">
                        <span className="text-[10px] font-semibold uppercase tracking-wider">
                          {isTr ? `TL Karşılığı (Kur: ${Number(invoice.exchange_rate || 1).toFixed(4)} ₺)` : `TRY Equiv (Rate: ${Number(invoice.exchange_rate || 1).toFixed(4)})`}
                        </span>
                        <span className="text-sm font-bold font-mono">
                          ₺ {(Number(invoice.grand_total) * Number(invoice.exchange_rate || 1)).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  </div>
               </div>

               <div className="mt-6 p-4 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mb-2 block">{isTr ? "NOTLAR" : "NOTES"}</label>
                  <p className="text-sm font-medium text-slate-600 italic">
                    {invoice.notes || (isTr ? "Not eklenmemiş." : "No notes.")}
                  </p>
               </div>
            </div>
          </div>

          <div className="space-y-4">
             <h4 className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em]">{isTr ? "KALEM DETAYLARI" : "ITEM DETAILS"}</h4>
             <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                     <thead>
                        <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest">
                           <th className="p-4 font-medium">{isTr ? "ÜRÜN / HİZMET" : "PRODUCT"}</th>
                           <th className="p-4 font-medium text-center">{isTr ? "FATURA MİKTARI / BİRİMİ" : "INVOICE QTY / UNIT"}</th>
                           <th className="p-4 font-medium text-center">{isTr ? "SİSTEM MİKTARI / BİRİMİ" : "SYSTEM QTY / UNIT"}</th>
                           <th className="p-4 font-medium text-right">{isTr ? "BİRİM FİYAT" : "UNIT PRICE"}</th>
                           <th className="p-4 font-medium text-center">{isTr ? "KDV %" : "VAT %"}</th>
                           <th className="p-4 font-medium text-right">{isTr ? "TOPLAM" : "TOTAL"}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                        {invoice.items?.map((item: any, idx: number) => {
                          const isExcluded = Boolean(item.is_excluded);
                          const invQty = Number(item.quantity || 0);
                          const invUnit = normalizeUnitLabel(item.unit_code || (isTr ? 'Adet' : 'Pcs'), isTr ? 'Adet' : 'Pcs');
                          const sysQty = item.system_quantity != null && Number(item.system_quantity) > 0 ? Number(item.system_quantity) : invQty;
                          const sysUnit = normalizeUnitLabel(item.system_unit_code || invUnit, invUnit);
                          const costInfo = computeSystemUnitCost({
                            quantity: invQty,
                            system_quantity: sysQty,
                            unit_price: item.unit_price,
                            tax_rate: item.tax_rate,
                            total_price: item.total_price,
                            isTaxInclusive: Boolean(invoice.is_tax_inclusive),
                            is_excluded: isExcluded,
                          });
                          const hasConversion = !isExcluded && (Math.abs(sysQty - invQty) > 0.001 || sysUnit !== invUnit);
                          const itemTotal = isExcluded
                            ? 0
                            : ((item.total_price != null || item.tax_amount != null)
                              ? (Number(item.total_price || 0) + Number(item.tax_amount || 0))
                              : (Number(item.quantity) * Number(item.unit_price) * (1 + Number(item.tax_rate) / 100)));
                          const matchedProd = item.product_id
                            ? products.find((p: any) => Number(p.id) === Number(item.product_id))
                            : null;
                          const matchedName = item.matched_product_name || matchedProd?.name || null;
                          const isPickerOpen = matchingItemId === item.id;
                          const searchLower = matchSearch.trim().toLocaleLowerCase('tr-TR');
                          const candidateProducts = isPickerOpen
                            ? products
                                .filter((p: any) => {
                                  if (!searchLower) return true;
                                  const n = (p.name || '').toLocaleLowerCase('tr-TR');
                                  const b = (p.barcode || '').toLocaleLowerCase('tr-TR');
                                  const c = (p.product_code || p.sku || '').toLocaleLowerCase('tr-TR');
                                  return n.includes(searchLower) || b.includes(searchLower) || c.includes(searchLower);
                                })
                                .slice(0, 12)
                            : [];

                          return (
                            <tr key={idx} className={`${isExcluded ? 'bg-slate-100/75 opacity-75' : 'hover:bg-slate-50'} transition-colors`}>
                               <td className="p-4 whitespace-normal">
                                  <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <button 
                                        type="button"
                                        onClick={() => {
                                          if (onEditProduct && !isExcluded) {
                                            onEditProduct({
                                              ...item,
                                              inv_currency: invoice.currency || 'TRY',
                                              currency: item.currency || invoice.currency || 'TRY',
                                              cost_currency: item.cost_currency || invoice.currency || 'TRY'
                                            });
                                          }
                                        }}
                                        className={`text-left text-sm font-medium tracking-tight hover:text-indigo-600 transition-colors ${isExcluded ? 'line-through text-slate-500' : 'text-slate-900'} ${onEditProduct && !isExcluded ? 'cursor-pointer underline decoration-indigo-200 decoration-dashed underline-offset-4' : ''}`}
                                      >
                                        {item.product_name}
                                      </button>
                                      {isExcluded && (
                                        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-200 text-slate-700 border border-slate-300 rounded">
                                          {isTr ? 'Bilgi Satırı (Toplamdan Hariç)' : 'Informational (Excluded)'}
                                        </span>
                                      )}
                                      {onEditProduct && !isExcluded && (
                                        <button
                                          type="button"
                                          onClick={() => onEditProduct({
                                            ...item,
                                            inv_currency: invoice.currency || 'TRY',
                                            currency: item.currency || invoice.currency || 'TRY',
                                            cost_currency: item.cost_currency || invoice.currency || 'TRY'
                                          })}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100 transition-colors"
                                          title={isTr ? "Ürün kartını düzenle, yeni kart aç veya eşleştirmeyi revize et" : "Edit product or revise matching"}
                                        >
                                          <Edit3 className="w-2.5 h-2.5" />
                                          {isTr ? "Kartı Düzenle" : "Edit Card"}
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-[10px] font-medium text-slate-400 uppercase">
                                      {item.barcode ? `Barkod: ${item.barcode}` : (isTr ? 'Barkod Yok' : 'No Barcode')}{item.product_code ? ` • Kod: ${item.product_code}` : ''}
                                    </p>

                                    {!invoice.is_expense && !isExcluded && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {item.product_id ? (
                                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-medium">
                                            <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                                            <span>
                                              {isTr ? 'Eşleşen Envanter:' : 'Matched Inventory:'}{' '}
                                              <strong className="font-medium text-emerald-950">{matchedName || `#${item.product_id}`}</strong>
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (isPickerOpen) {
                                                  setMatchingItemId(null);
                                                } else {
                                                  setMatchingItemId(item.id);
                                                  setMatchSearch(item.product_code || item.product_name?.split(' ').slice(0, 2).join(' ') || '');
                                                }
                                              }}
                                              className="ml-1 px-1.5 py-0.5 bg-white hover:bg-indigo-50 text-indigo-600 border border-emerald-200 rounded text-[9px] font-medium inline-flex items-center gap-0.5 transition-colors"
                                            >
                                              <RefreshCw className="h-2.5 w-2.5" />
                                              {isTr ? 'Değiştir' : 'Change'}
                                            </button>
                                            <button
                                              type="button"
                                              disabled={isUpdatingMatch}
                                              onClick={() => handleMatchProduct(item.id, null)}
                                              className="px-1.5 py-0.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded text-[9px] font-medium inline-flex items-center gap-0.5 transition-colors"
                                            >
                                              <Unlink className="h-2.5 w-2.5" />
                                              {isTr ? 'Bağı Kopar' : 'Unlink'}
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-medium flex-wrap">
                                            <span>{isTr ? 'Envanterde Eşleşen Ürün Yok' : 'Unmatched in Inventory'}</span>
                                            {(item.suggested_product_name || item.suggested_product_id) && (
                                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-semibold">
                                                {isTr ? 'Önerilen:' : 'Suggested:'} {item.suggested_product_name || `#${item.suggested_product_id}`}
                                              </span>
                                            )}
                                            {item.match_note && (
                                              <span className="text-[9px] text-slate-600 italic">({item.match_note})</span>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (isPickerOpen) {
                                                  setMatchingItemId(null);
                                                } else {
                                                  setMatchingItemId(item.id);
                                                  setMatchSearch(item.product_code || item.product_name?.split(' ').slice(0, 2).join(' ') || '');
                                                }
                                              }}
                                              className="ml-1 px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[9px] font-medium inline-flex items-center gap-0.5 transition-colors"
                                            >
                                              <Link2 className="h-2.5 w-2.5" />
                                              {isTr ? 'Envanterden Eşleştir' : 'Link Product'}
                                            </button>
                                          </div>
                                        )}

                                        {Number(item.reserved_quantity || 0) > 0 && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-semibold">
                                            <Tag className="w-2.5 h-2.5" />
                                            {isTr ? `Rezerve: ${Number(item.reserved_quantity)}` : `Reserved: ${Number(item.reserved_quantity)}`}
                                            {item.reserved_for ? ` • ${isTr ? 'Kime:' : 'For:'} ${item.reserved_for}` : ''}
                                          </span>
                                        )}

                                        {item.id && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (reservingItemId === item.id) {
                                                setReservingItemId(null);
                                              } else {
                                                setReservingItemId(item.id);
                                                setReserveQtyInput(String(Number(item.reserved_quantity || 0) > 0 ? Number(item.reserved_quantity) : Number(item.quantity || 1)));
                                                setReserveForInput(item.reserved_for || '');
                                              }
                                            }}
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                              reservingItemId === item.id || Number(item.reserved_quantity || 0) > 0
                                                ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                                            }`}
                                          >
                                            <Tag className="w-2.5 h-2.5" />
                                            {isTr ? 'Rezerve' : 'Reserve'}
                                          </button>
                                        )}
                                      </div>
                                    )}

                                    {reservingItemId === item.id && (
                                      <div className="mt-1 p-2 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center gap-2 max-w-xl">
                                        <div className="flex items-center gap-1">
                                          <span className="text-[10px] font-semibold text-amber-900">{isTr ? 'Miktar:' : 'Qty:'}</span>
                                          <input
                                            type="number"
                                            min="0"
                                            max={Number(item.quantity || 999999)}
                                            value={reserveQtyInput}
                                            onChange={(e) => setReserveQtyInput(e.target.value)}
                                            className="w-20 px-2 py-1 text-xs bg-white border border-amber-300 rounded-lg text-slate-900 font-medium outline-none"
                                          />
                                        </div>
                                        <div className="flex items-center gap-1 flex-1 min-w-[160px]">
                                          <span className="text-[10px] font-semibold text-amber-900">{isTr ? 'Kime?' : 'For?'}</span>
                                          <input
                                            type="text"
                                            value={reserveForInput}
                                            onChange={(e) => setReserveForInput(e.target.value)}
                                            placeholder={isTr ? 'Müşteri / firma adı...' : 'Customer name...'}
                                            className="flex-1 px-2 py-1 text-xs bg-white border border-amber-300 rounded-lg text-slate-900 outline-none"
                                          />
                                        </div>
                                        <button
                                          type="button"
                                          disabled={isSavingReserve}
                                          onClick={() => handleSaveReserve(item.id, Number(reserveQtyInput) || 0, reserveForInput)}
                                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                        >
                                          <Check className="w-3 h-3" />
                                          {isTr ? 'Kaydet' : 'Save'}
                                        </button>
                                        {Number(item.reserved_quantity || 0) > 0 && (
                                          <button
                                            type="button"
                                            disabled={isSavingReserve}
                                            onClick={() => handleSaveReserve(item.id, 0, '')}
                                            className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-medium cursor-pointer"
                                          >
                                            {isTr ? 'Kaldır' : 'Clear'}
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => setReservingItemId(null)}
                                          className="px-1.5 py-1 text-[10px] text-slate-500 hover:text-slate-800"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    )}

                                    {isPickerOpen && (
                                      <div className="mt-1 p-2.5 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 max-w-xl">
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                          <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-300">
                                            {isTr ? 'Envanterden Doğru Ürünü Seçin' : 'Select Inventory Product to Match'}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => setMatchingItemId(null)}
                                            className="text-[10px] text-slate-400 hover:text-white font-medium"
                                          >
                                            {isTr ? 'Kapat ✕' : 'Close ✕'}
                                          </button>
                                        </div>
                                        <div className="relative mb-2">
                                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                          <input
                                            type="text"
                                            value={matchSearch}
                                            onChange={(e) => setMatchSearch(e.target.value)}
                                            placeholder={isTr ? 'Ürün adı, model kodu veya barkod ara...' : 'Search product name, code or barcode...'}
                                            className="w-full pl-8 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                                            autoFocus
                                          />
                                        </div>
                                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-950">
                                          {candidateProducts.length === 0 ? (
                                            <div className="p-3 text-center text-[11px] text-slate-400">
                                              {isTr ? 'Aramaya uygun envanter ürünü bulunamadı.' : 'No matching inventory product found.'}
                                            </div>
                                          ) : (
                                            candidateProducts.map((p: any) => (
                                              <button
                                                key={p.id}
                                                type="button"
                                                disabled={isUpdatingMatch}
                                                onClick={() => handleMatchProduct(item.id, p.id)}
                                                className="w-full px-2.5 py-1.5 text-left hover:bg-indigo-950/80 transition-colors flex items-center justify-between gap-2"
                                              >
                                                <div className="min-w-0">
                                                  <div className="text-[11px] font-medium text-slate-100 truncate">{p.name}</div>
                                                  <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2">
                                                    {p.barcode && <span>Barkod: {p.barcode}</span>}
                                                    {(p.product_code || p.sku) && <span>Kod: {p.product_code || p.sku}</span>}
                                                    <span>Stok: {p.stock_quantity ?? 0}</span>
                                                  </div>
                                                </div>
                                                <span className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[10px] font-medium shrink-0">
                                                  {isTr ? 'Seç & Eşleştir' : 'Select'}
                                                </span>
                                              </button>
                                            ))
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                               </td>
                               <td className="p-4 text-center font-medium text-slate-700 text-sm">
                                  {invQty.toLocaleString('tr-TR', { maximumFractionDigits: 4 })} <span className="text-xs text-slate-400 font-medium">({invUnit})</span>
                               </td>
                               <td className="p-4 text-center font-medium text-slate-700 text-sm">
                                  <div>
                                    {sysQty.toLocaleString('tr-TR', { maximumFractionDigits: 4 })} <span className="text-xs text-indigo-600 font-medium">({sysUnit})</span>
                                  </div>
                                  {hasConversion && (
                                    <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                                      ×{Number(costInfo.factor.toFixed(4))}
                                    </div>
                                  )}
                               </td>
                               <td className="p-4 text-right font-medium text-slate-700 text-sm">
                                  <div>{Number(item.unit_price).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>
                                  {hasConversion && (
                                    <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                                      {isTr ? 'Maliyet:' : 'Cost:'} {costInfo.unitCostExcl.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}/{sysUnit}
                                    </div>
                                  )}
                               </td>
                               <td className="p-4 text-center font-medium text-indigo-600 text-sm">
                                  %{Number(item.tax_rate)}
                               </td>
                               <td className="p-4 text-right font-semibold text-slate-800 text-sm">
                                  {itemTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                </td>
                             </tr>
                          );
                        })}
                     </tbody>
                  </table>
                </div>
             </div>
          </div>
        </div>

        <div className="px-3 py-2.5 sm:px-6 sm:py-3.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 shrink-0">
           <button
             type="button"
             onClick={onClose}
             className="px-4 py-2 sm:px-6 sm:py-2 bg-white border border-slate-300 text-slate-700 rounded-xl font-medium text-xs sm:text-sm hover:bg-slate-100 transition-all shadow-2xs cursor-pointer"
           >
             {isTr ? "Kapat" : "Close"}
           </button>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
