import React from 'react';
import {
  Package,
  ArrowUpCircle,
  ArrowDownCircle,
  FileText,
  ExternalLink,
  Loader2,
  Receipt,
  User,
  Scale,
  CheckCircle2,
  Edit2,
} from 'lucide-react';
import { formatDateTR, formatDateTimeTR } from '../../utils/formatUtils';
import { MovementFilterType, ProductMovement } from './types';

interface ProductMovementRowsListProps {
  loading: boolean;
  movements: ProductMovement[];
  filteredMovements: ProductMovement[];
  runningBalances: Record<number, number>;
  product: any;
  isTr: boolean;
  searchQuery: string;
  selectedFilter: MovementFilterType;
  loadingInvoiceId: number | null;
  getInvoiceDetailsFromMovement: (m: ProductMovement) => {
    type: 'purchase' | 'sales' | null;
    number: string | null;
    hasInvoice: boolean;
  };
  formatSourceBadge: (
    source: string,
    type: string,
    description?: string,
    refId?: number | null
  ) => { label: string; color: string };
  formatCurrency: (val: number, cur?: string) => string;
  onOpenInvoice: (m: ProductMovement) => void;
  onViewPurchaseHtml: (invoiceId: number) => void;
  onStartCorrection: (m: ProductMovement) => void;
}

export const ProductMovementRowsList: React.FC<ProductMovementRowsListProps> = ({
  loading,
  movements,
  filteredMovements,
  runningBalances,
  product,
  isTr,
  searchQuery,
  selectedFilter,
  loadingInvoiceId,
  getInvoiceDetailsFromMovement,
  formatSourceBadge,
  formatCurrency,
  onOpenInvoice,
  onViewPurchaseHtml,
  onStartCorrection,
}) => {
  return (
    <div className="p-3 overflow-y-auto flex-1 space-y-1.5 bg-slate-50/50">
      {loading ? (
        <div className="text-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mx-auto mb-2" />
          <div className="text-xs font-medium text-slate-500">
            {isTr
              ? 'Ürün hareketleri ve fatura eşleşmeleri kontrol ediliyor...'
              : 'Checking product movements and invoice links...'}
          </div>
        </div>
      ) : filteredMovements.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200">
          <Package className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <div className="text-xs font-medium text-slate-700">
            {isTr ? 'Kayıtlı Hareket Bulunamadı' : 'No Movements Found'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery || selectedFilter !== 'all'
              ? isTr
                ? 'Seçili filtrelere uygun hareket kaydı bulunamadı.'
                : 'No movements match the current filter.'
              : isTr
              ? 'Bu ürüne ait henüz alış faturası, satış veya stok devri kaydedilmemiştir.'
              : 'No invoices or sales recorded for this product yet.'}
          </div>
        </div>
      ) : (
        filteredMovements.map((m) => {
          const { type: invType, number: invNumber, hasInvoice } = getInvoiceDetailsFromMovement(m);
          const badge = formatSourceBadge(m.source, m.type, m.description, m.reference_movement_id);
          const rowTotal = (Number(m.quantity) || 0) * (Number(m.unit_price) || 0);

          const isManualAdjust = m.source === 'manual_adjustment' || m.source === 'initial_stock';
          const isReversalEntry = Boolean(
            m.reference_movement_id || /ters kay[ıi]t|d[üu]zeltme fark/i.test(m.description || '')
          );
          const relatedReversals = movements.filter((other) => other.reference_movement_id === m.id);
          const isAlreadyReversed = relatedReversals.length > 0;
          const origEffect = m.type === 'in' ? Number(m.quantity || 0) : -Number(m.quantity || 0);
          const reversalEffect = relatedReversals.reduce(
            (sum, r) => sum + (r.type === 'in' ? Number(r.quantity || 0) : -Number(r.quantity || 0)),
            0
          );
          const isFullyReversed = isAlreadyReversed && Math.abs(origEffect + reversalEffect) < 0.0001;
          const rowRunningBalance = runningBalances[m.id];

          return (
            <div
              key={m.id}
              className="py-1.5 px-3 bg-white hover:bg-slate-50/90 rounded-xl border border-slate-200/80 hover:border-slate-300 shadow-2xs transition-colors flex items-center justify-between gap-3 text-xs"
            >
              {/* Left: Direction Icon + Date + Badge + Description & Context */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {/* Direction Icon */}
                {m.type === 'in' ? (
                  <div
                    className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0"
                    title={isTr ? 'Stok Girişi' : 'Stock In'}
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                  </div>
                ) : (
                  <div
                    className="w-6 h-6 rounded-md bg-rose-50 text-rose-600 border border-rose-200/70 flex items-center justify-center shrink-0"
                    title={isTr ? 'Stok Çıkışı' : 'Stock Out'}
                  >
                    <ArrowDownCircle className="h-3.5 w-3.5" />
                  </div>
                )}

                {/* Date Time */}
                <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                  {m.source === 'purchase_invoice' ||
                  m.source === 'sales_invoice' ||
                  m.invoice_type === 'purchase' ||
                  m.invoice_type === 'sales'
                    ? formatDateTR(m.created_at)
                    : formatDateTimeTR(m.created_at)}
                </span>

                {/* Badge */}
                <span
                  className={`text-[10px] font-medium px-1.5 py-0.5 rounded border uppercase tracking-wider whitespace-nowrap shrink-0 ${badge.color}`}
                >
                  {badge.label}
                </span>

                {/* Description and Document Info (Inline) */}
                <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
                  <span className="text-xs font-medium text-slate-800 truncate" title={m.description}>
                    {m.description}
                  </span>

                  {/* Customer Info */}
                  {m.customer_info && (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 truncate shrink-0 max-w-[180px]"
                      title={m.customer_info}
                    >
                      <User className="h-3 w-3 text-slate-400 shrink-0" />
                      <span className="truncate">{m.customer_info}</span>
                    </span>
                  )}

                  {/* Unit Price & Total Amount if present */}
                  {m.unit_price != null && Number(m.unit_price) > 0 && (
                    <span className="hidden lg:inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                      <span>{isTr ? 'Birim:' : 'Unit:'}</span>
                      <span className="text-slate-800 font-medium">
                        {formatCurrency(m.unit_price, m.currency)}
                      </span>
                      {rowTotal > 0 && (
                        <>
                          <span className="text-slate-300">|</span>
                          <span>{isTr ? 'Tutar:' : 'Total:'}</span>
                          <span className="text-indigo-700 font-medium">
                            {formatCurrency(rowTotal, m.currency)}
                          </span>
                        </>
                      )}
                    </span>
                  )}

                  {/* Reversal Reference Note if this is a reversal */}
                  {isReversalEntry && m.reference_movement_id && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200/60 shrink-0">
                      <Scale className="w-2.5 h-2.5 text-purple-600" />
                      <span>Ref #{m.reference_movement_id}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Actions + Reversal Pen Icon + Quantity */}
              <div className="flex items-center gap-2.5 shrink-0">
                {/* Direct Invoice Action Buttons (compact icons) */}
                {hasInvoice && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(m)}
                      disabled={loadingInvoiceId === m.id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-all border cursor-pointer ${
                        invType === 'purchase'
                          ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200'
                      }`}
                      title={
                        invType === 'purchase'
                          ? isTr
                            ? 'Alış Faturasını Aç'
                            : 'Open Purchase Invoice'
                          : isTr
                          ? 'Satış Faturasını Aç'
                          : 'Open Sales Invoice'
                      }
                    >
                      {loadingInvoiceId === m.id ? (
                        <Loader2 className="h-3 w-3 animate-spin text-current" />
                      ) : (
                        <FileText className="h-3 w-3 text-current" />
                      )}
                      <span className="font-mono">
                        {invNumber ||
                          (invType === 'purchase'
                            ? isTr
                              ? 'Alış Faturası'
                              : 'Purchase'
                            : isTr
                            ? 'Satış Faturası'
                            : 'Sales')}
                      </span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                    </button>

                    {invType === 'purchase' && m.invoice_id && (
                      <button
                        type="button"
                        onClick={() => onViewPurchaseHtml(m.invoice_id!)}
                        className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-200 transition-colors cursor-pointer"
                        title={
                          isTr
                            ? 'Orijinal e-Fatura HTML görselini görüntüle'
                            : 'View e-Invoice HTML'
                        }
                      >
                        <Receipt className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Reversal Tag if already reversed */}
                {isAlreadyReversed && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200"
                    title={
                      isTr
                        ? 'Bu hareket için ters kayıt/düzeltme oluşturuldu'
                        : 'Corrected via reversal'
                    }
                  >
                    <CheckCircle2 className="w-3 h-3 text-amber-600" />
                    <span className="hidden sm:inline">{isTr ? 'Düzeltildi' : 'Reversed'}</span>
                  </span>
                )}

                {/* Kalem İkonu ile Hata Düzeltme / Ters Kayıt Revizesi */}
                {isManualAdjust && !isReversalEntry && !isFullyReversed && (
                  <button
                    type="button"
                    onClick={() => onStartCorrection(m)}
                    className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-lg transition-all cursor-pointer shadow-2xs active:scale-95"
                    title={
                      isTr
                        ? 'Hata Düzeltme / Ters Kayıt (Miktar Revizesi)'
                        : 'Correction / Reversal'
                    }
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                )}

                {/* Movement Quantity: Single-Line, Clean Font */}
                <div
                  className={`font-mono font-semibold text-xs sm:text-sm whitespace-nowrap min-w-[68px] text-right ${
                    m.type === 'in' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {m.type === 'in' ? `+${m.quantity}` : `-${m.quantity}`}{' '}
                  <span className="text-[11px] font-normal text-slate-500">
                    {product.unit || 'Adet'}
                  </span>
                </div>

                {/* Chronological Running Balance (Bakiye) */}
                {rowRunningBalance !== undefined && (
                  <div
                    className={`hidden sm:inline-flex items-center justify-end font-mono text-[11px] font-medium px-2 py-0.5 rounded-md border min-w-[78px] whitespace-nowrap ${
                      rowRunningBalance < -0.0001
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : Math.abs(rowRunningBalance) <= 0.0001
                        ? 'bg-slate-100 text-slate-700 border-slate-200'
                        : 'bg-indigo-50/70 text-indigo-800 border-indigo-200/80'
                    }`}
                    title={
                      isTr
                        ? 'Bu hareket sonrası kronolojik kümülatif stok bakiyesi'
                        : 'Chronological cumulative stock balance after this movement'
                    }
                  >
                    {isTr ? 'Bak:' : 'Bal:'} {rowRunningBalance > 0 ? `+${rowRunningBalance}` : rowRunningBalance}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
