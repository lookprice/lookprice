import React from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  Package,
  ArrowRight,
  Printer,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import { formatDateTR } from '../../../utils/formatUtils';

interface TransferHistoryTableProps {
  storeId: number;
  lang: string;
  isViewer?: boolean;
  transfersCount: number;
  filteredTransfersCount: number;
  paginatedTransfers: any[];
  historyFilter: 'all' | 'outgoing' | 'incoming' | 'pending';
  setHistoryFilter: (f: 'all' | 'outgoing' | 'incoming' | 'pending') => void;
  searchHistory: string;
  setSearchHistory: (val: string) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  onUpdateStatus: (transferId: number, newStatus: string) => void;
  onDeleteTransfer: (transferId: number) => void;
  onShowDispatchNote: (transfer: any) => void;
}

const renderStatusBadge = (status: string, lang: string) => {
  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <Clock className="h-3 w-3 text-amber-500" />
          {lang === 'tr' ? 'Talep Edildi' : 'Requested'}
        </span>
      );
    case 'accepted':
      return (
        <span className="inline-flex items-center gap-1 text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <CheckCircle2 className="h-3 w-3 text-indigo-500" />
          {lang === 'tr' ? 'Kabul Edildi' : 'Accepted'}
        </span>
      );
    case 'preparing':
      return (
        <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 border border-purple-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <Package className="h-3 w-3 text-purple-500" />
          {lang === 'tr' ? 'Hazırlanıyor' : 'Preparing'}
        </span>
      );
    case 'shipped':
      return (
        <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <Truck className="h-3 w-3 text-blue-500" />
          {lang === 'tr' ? 'Sevk Edildi / Yolda' : 'Shipped'}
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
          {lang === 'tr' ? 'Tamamlandı' : 'Completed'}
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 border border-red-200/80 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase">
          <XCircle className="h-3 w-3 text-red-500" />
          {lang === 'tr' ? 'İptal Edildi' : 'Cancelled'}
        </span>
      );
    default:
      return null;
  }
};

export const TransferHistoryTable: React.FC<TransferHistoryTableProps> = ({
  storeId,
  lang,
  isViewer,
  transfersCount,
  filteredTransfersCount,
  paginatedTransfers,
  historyFilter,
  setHistoryFilter,
  searchHistory,
  setSearchHistory,
  page,
  setPage,
  totalPages,
  onUpdateStatus,
  onDeleteTransfer,
  onShowDispatchNote
}) => {
  return (
    <div className="lg:col-span-2 space-y-3">
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        {/* Table Filters Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => { setHistoryFilter('all'); setPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 ${
                historyFilter === 'all' ? 'bg-slate-900 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {lang === 'tr' ? 'Tüm Transferler' : 'All Transfers'} ({transfersCount})
            </button>
            <button
              type="button"
              onClick={() => { setHistoryFilter('outgoing'); setPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                historyFilter === 'outgoing' ? 'bg-indigo-600 text-white shadow-2xs' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <ArrowUpRight className="w-3 h-3" />
              {lang === 'tr' ? 'Giden Sevkiyatlar' : 'Outgoing'}
            </button>
            <button
              type="button"
              onClick={() => { setHistoryFilter('incoming'); setPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                historyFilter === 'incoming' ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <ArrowDownLeft className="w-3 h-3" />
              {lang === 'tr' ? 'Gelen Talepler' : 'Incoming'}
            </button>
            <button
              type="button"
              onClick={() => { setHistoryFilter('pending'); setPage(1); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                historyFilter === 'pending' ? 'bg-amber-600 text-white shadow-2xs' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3 h-3" />
              {lang === 'tr' ? 'Bekleyenler' : 'Pending'}
            </button>
          </div>

          <div className="relative sm:w-48">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder={lang === 'tr' ? 'Transfer ara...' : 'Search transfer...'}
              className="w-full pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              value={searchHistory}
              onChange={e => { setSearchHistory(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">{lang === 'tr' ? 'Çıkış ➔ Varış' : 'From ➔ To'}</th>
                <th className="px-3 py-2">{lang === 'tr' ? 'İçerik / Kalem' : 'Items'}</th>
                <th className="px-3 py-2">{lang === 'tr' ? 'Durum' : 'Status'}</th>
                <th className="px-3 py-2 text-right">{lang === 'tr' ? 'İşlemler' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTransfers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400 italic">
                    {lang === 'tr' ? 'Kriterlere uygun transfer veya sevkiyat kaydı bulunamadı.' : 'No transfer records found.'}
                  </td>
                </tr>
              ) : (
                paginatedTransfers.map(tItem => {
                  const isSender = Number(tItem.from_store_id) === Number(storeId);
                  const isReceiver = Number(tItem.to_store_id) === Number(storeId);
                  const totalQty = tItem.items?.reduce((acc: number, i: any) => acc + Number(i.quantity || 0), 0) || 0;

                  return (
                    <tr key={tItem.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-2 font-mono text-[11px] font-medium text-slate-600">
                        #{tItem.id}
                        <div className="text-[9px] text-slate-400 font-normal">
                          {formatDateTR(tItem.created_at)}
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
                            isSender ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {tItem.from_store_name}
                          </span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
                            isReceiver ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {tItem.to_store_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-800 truncate max-w-[160px]">
                          {tItem.items?.[0]?.product_name || 'Ürün'}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {tItem.items?.length || 0} {lang === 'tr' ? 'Kalem' : 'items'} ({totalQty} {lang === 'tr' ? 'Adet' : 'pcs'})
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        {renderStatusBadge(tItem.status, lang)}
                      </td>

                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!isViewer && (
                            <>
                              {/* Receiver Complete Action */}
                              {isReceiver && tItem.status === 'shipped' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(tItem.id, 'completed')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-medium transition-all shadow-2xs flex items-center gap-1"
                                  title={lang === 'tr' ? 'Teslim Al ve Stoğa İşle' : 'Complete Transfer'}
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{lang === 'tr' ? 'Teslim Al & Stoğa İşle' : 'Receive Stock'}</span>
                                </button>
                              )}

                              {/* Sender Accept & Ship Actions */}
                              {isSender && tItem.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(tItem.id, 'accepted')}
                                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-medium transition-all"
                                >
                                  {lang === 'tr' ? 'Kabul Et' : 'Accept'}
                                </button>
                              )}

                              {isSender && (tItem.status === 'accepted' || tItem.status === 'preparing') && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(tItem.id, 'shipped')}
                                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-medium transition-all shadow-2xs flex items-center gap-1"
                                >
                                  <Truck className="w-3 h-3" />
                                  <span>{lang === 'tr' ? 'Sevk Et' : 'Ship Out'}</span>
                                </button>
                              )}

                              {/* Cancel Transfer */}
                              {(tItem.status === 'pending' || tItem.status === 'accepted' || tItem.status === 'preparing') && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(tItem.id, 'cancelled')}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title={lang === 'tr' ? 'İptal Et' : 'Cancel'}
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}

                          {/* Print Dispatch Note */}
                          {(tItem.status === 'shipped' || tItem.status === 'completed') && (
                            <button
                              type="button"
                              onClick={() => onShowDispatchNote(tItem)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                              title={lang === 'tr' ? 'Sevk İrsaliyesi Bas' : 'Print Note'}
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete Record */}
                          {(tItem.status === 'completed' || tItem.status === 'cancelled') && !isViewer && (
                            <button
                              type="button"
                              onClick={() => onDeleteTransfer(tItem.id)}
                              className="p-1 text-slate-300 hover:text-red-500 rounded transition-colors"
                              title={lang === 'tr' ? 'Kaydı Sil' : 'Delete'}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              {filteredTransfersCount} {lang === 'tr' ? 'kayıt' : 'records'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 disabled:opacity-40"
              >
                {lang === 'tr' ? 'Önceki' : 'Prev'}
              </button>
              <span className="font-medium text-slate-600 px-1">
                {page} / {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 disabled:opacity-40"
              >
                {lang === 'tr' ? 'Sonraki' : 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
