import React, { useState } from "react";
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  ChevronLeft,
  Download,
  CreditCard,
  Trash2,
  FileText,
  Calendar,
  Truck,
  UserCheck,
  Globe
} from "lucide-react";
import { translations } from "../../translations";
import { useLanguage } from "../../contexts/LanguageContext";
import { api } from "../../services/api";
import { formatDateTR, toLocalDateInputValue } from "../../utils/formatUtils";

const getStoreWebsiteDomain = (branding?: any) => {
  if (branding?.custom_domain) {
    return branding.custom_domain.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '').toLowerCase();
  }
  if (branding?.slug) {
    const slugLower = String(branding.slug).toLowerCase();
    if (slugLower === 'gap') return 'gapbilisim.com';
    if (slugLower === 'medikalist') return 'medikalist.net';
    if (slugLower === 'gunes' || slugLower === 'dgbooks') return 'dgbooks.net';
    return `${slugLower}.lookprice.net`;
  }
  return 'Web Satışı';
};

const renderPaymentMethod = (s: any, branding?: any, isTr: boolean = true) => {
  const pm = (s.payment_method || '').trim();
  const pmLower = pm.toLowerCase();
  const notesLower = (s.notes || '').toLowerCase();
  const sourceLower = (s.source || '').toLowerCase();

  // Hepsiburada
  if (pmLower.includes('hepsiburada') || notesLower.includes('hepsiburada')) {
    return (
      <div className="text-[9.5px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-1">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
        <span>Hepsiburada</span>
      </div>
    );
  }

  // N11
  if (pmLower.includes('n11') || notesLower.includes('n11')) {
    return (
      <div className="text-[9.5px] font-medium text-red-600 dark:text-red-400 flex items-center gap-1 mt-1">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
        <span>N11</span>
      </div>
    );
  }

  // Amazon
  if (pmLower.includes('amazon') || notesLower.includes('amazon')) {
    return (
      <div className="text-[9.5px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1 mt-1">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
        <span>Amazon</span>
      </div>
    );
  }

  // Trendyol
  if (pmLower.includes('trendyol') || notesLower.includes('trendyol')) {
    return (
      <div className="text-[9.5px] font-medium text-orange-600 dark:text-orange-400 flex items-center gap-1 mt-1">
        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
        <span>Trendyol</span>
      </div>
    );
  }

  // Pazarama
  if (pmLower.includes('pazarama') || notesLower.includes('pazarama')) {
    return (
      <div className="text-[9.5px] font-medium text-purple-600 dark:text-purple-400 flex items-center gap-1 mt-1">
        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
        <span>Pazarama</span>
      </div>
    );
  }

  // Bank Transfer (Web / Direct EFT)
  if (pmLower === 'bank_transfer') {
    const rStatus = String(s.payment_receipt_status || (s.payment_receipt_url ? 'uploaded' : 'none')).toLowerCase();
    return (
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className="text-[9.5px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
          {isTr ? 'Havale / EFT' : 'Bank Transfer'}
        </span>
        {rStatus === 'verified' ? (
          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
            {isTr ? 'Onaylı' : 'Verified'}
          </span>
        ) : rStatus === 'uploaded' ? (
          <span className="text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
            {isTr ? 'Dekont Yüklendi' : 'Receipt Ready'}
          </span>
        ) : rStatus === 'rejected' ? (
          <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
            {isTr ? 'Dekont Red' : 'Rejected'}
          </span>
        ) : (
          <span className="text-[9px] font-medium text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
            {isTr ? 'Dekont Bekleniyor' : 'Awaiting Receipt'}
          </span>
        )}
      </div>
    );
  }

  // Web Sales (iyzico, web, online, direct store showcase)
  if (pmLower === 'iyzico' || pmLower === 'online' || pmLower === 'web' || sourceLower === 'web' || sourceLower === 'store' || notesLower.includes('web siparişi')) {
    const websiteDomain = getStoreWebsiteDomain(branding);
    return (
      <div className="text-[9.5px] font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1" title={isTr ? "Doğrudan Web Mağazası Satışı" : "Direct Web Store Sale"}>
        <Globe className="w-3 h-3 text-blue-500 shrink-0" />
        <span className="lowercase">{websiteDomain}</span>
      </div>
    );
  }

  // Cash / Nakit
  if (['cash', 'nakit'].includes(pmLower)) {
    return (
      <div className="text-[9.5px] font-medium text-slate-500 flex items-center gap-1 mt-1">
        <CreditCard className="w-3 h-3 text-slate-400 shrink-0" />
        <span>{isTr ? 'Nakit' : 'Cash'}</span>
      </div>
    );
  }

  // Credit Card / Kredi Kartı
  if (['credit_card', 'card', 'kredi_karti', 'pos'].includes(pmLower)) {
    return (
      <div className="text-[9.5px] font-medium text-slate-500 flex items-center gap-1 mt-1">
        <CreditCard className="w-3 h-3 text-slate-400 shrink-0" />
        <span>{isTr ? 'Kredi Kartı' : 'Credit Card'}</span>
      </div>
    );
  }

  // Room (Hotel)
  if (pmLower === 'room') {
    return (
      <div className="text-[9.5px] font-medium text-indigo-600 flex items-center gap-1 mt-1">
        <span>{isTr ? 'Odaya Yazıldı' : 'Charged to Room'}</span>
      </div>
    );
  }

  return (
    <div className="text-[9.5px] font-medium text-slate-500 flex items-center gap-1 mt-1">
      <span>{pm || (isTr ? 'Nakit / POS' : 'Cash / POS')}</span>
    </div>
  );
};

interface PosTabProps {
  sales: any[];
  loading: boolean;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  startDate: string;
  onStartDateChange: (date: string) => void;
  endDate: string;
  onEndDateChange: (date: string) => void;
  onViewDetails: (sale: any) => void;
  onDeleteSale: (id: number) => void;
  onExportReport: () => void;
  isViewer?: boolean;
  activeStoreId?: number;
  onRefreshSales?: () => void;
  branding?: any;
}

const PosTab = ({ 
  sales, 
  loading, 
  statusFilter, 
  onStatusFilterChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onViewDetails,
  onDeleteSale,
  isViewer = false,
  onExportReport,
  activeStoreId,
  onRefreshSales,
  branding
}: PosTabProps) => {
  const { lang } = useLanguage();
  const t = translations[lang].dashboard;
  const isTr = lang === 'tr';

  const isHoreca = branding?.store_type === 'cafe_restaurant' || 
                   branding?.store_type === 'restaurant' || 
                   branding?.store_type === 'cafe' || 
                   branding?.page_layout_settings?.sector === 'cafe_restaurant' || 
                   branding?.sector === 'cafe_restaurant';

  const [page, setPage] = useState(1);
  const itemsPerPage = 15;

  const paginatedSales = sales.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );
  const totalPages = Math.ceil(sales.length / itemsPerPage);

  const handleSetLast30Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);
    onStartDateChange(toLocalDateInputValue(start));
    onEndDateChange(toLocalDateInputValue(end));
  };

  const handleSetThisMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    onStartDateChange(toLocalDateInputValue(start));
    onEndDateChange(toLocalDateInputValue(end));
  };

  const handleClearDates = () => {
    onStartDateChange('');
    onEndDateChange('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
            <button onClick={handleSetLast30Days} className="px-2.5 py-1 bg-white shadow-xs text-indigo-700 rounded-lg text-[11px] font-bold transition-all border border-slate-200">
              {isTr ? 'Son 30 Gün' : '30D'}
            </button>
            <button onClick={handleSetThisMonth} className="px-2.5 py-1 hover:bg-white text-slate-700 rounded-lg text-[11px] font-bold transition-all">
              {isTr ? 'Bu Ay' : 'Month'}
            </button>
            <button onClick={handleClearDates} className="px-2.5 py-1 hover:bg-white text-slate-700 rounded-lg text-[11px] font-bold transition-all">
              {isTr ? 'Tümü' : 'All'}
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1.5 rounded-xl border border-slate-200">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-0.5" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="bg-transparent border-none p-0 text-[11px] font-bold text-slate-900 focus:ring-0 outline-none cursor-pointer w-24"
            />
            <span className="text-slate-300">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="bg-transparent border-none p-0 text-[11px] font-bold text-slate-900 focus:ring-0 outline-none cursor-pointer w-24"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-7 py-1.5 text-[11px] font-bold text-slate-900 hover:bg-slate-100 focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500/30 appearance-none shadow-xs cursor-pointer transition-all"
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
            >
              <option value="all">{t.all}</option>
              <option value="pending">{t.pending}</option>
              <option value="completed">{t.completed}</option>
              <option value="payment_failed">{isTr ? 'Sepet Ödemesi Gerçekleşmedi' : 'Payment Failed'}</option>
              <option value="cancelled">{t.cancelled}</option>
            </select>
            <ChevronRight className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 rotate-90 pointer-events-none" />
          </div>
        </div>

        <button 
          onClick={onExportReport}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-sm active:scale-95 group"
        >
          <Download className="h-3.5 w-3.5 group-hover:translate-y-0.5 transition-transform" /> 
          <span>{t.cashReport}</span>
        </button>
      </div>

      <div className="os-panel overflow-hidden">
        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.orderCode}</th>
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.date}</th>
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{isHoreca ? (lang === 'tr' ? 'Masa' : 'Table') : (lang === 'tr' ? 'Müşteri / Cari' : 'Customer / Account')}</th>
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t.amount}</th>
                <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center w-[50px]">{t.status}</th>
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'İptal / İkram Notu' : 'Cancel / Treat Note'}</th>
                <th className="px-3.5 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-24 text-center">
                    <div className="animate-spin h-10 w-10 border-4 border-slate-900 border-t-transparent rounded-full mx-auto mb-5"></div>
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{t.loading}</p>
                  </td>
                </tr>
              ) : paginatedSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-24 text-center text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] italic">
                    {t.noSales}
                  </td>
                </tr>
              ) : (
                paginatedSales.map((s) => (
                  <tr 
                    key={s.id} 
                    className="hover:bg-slate-50/50 transition-colors group cursor-default"
                  >
                    <td className="px-3.5 py-4">
                      <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50/70 px-2 py-0.5 rounded-md border border-indigo-200/70">#{s.id}</span>
                    </td>
                    <td className="px-3.5 py-4">
                      <div className="text-xs font-semibold text-slate-800">{formatDateTR(s.created_at)}</div>
                      <div className="text-[10px] text-slate-500 font-medium mt-0.5 tabular-nums flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5 text-slate-400" />
                        {new Date(s.created_at).toLocaleTimeString(lang === 'tr' ? 'tr-TR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="px-3.5 py-4 text-xs font-medium text-slate-800 max-w-[160px] truncate">
                      {s.customer_name?.toLowerCase().includes('garson') || s.customer_name === 'Masa Siparişi' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100 text-[10px]" title={s.customer_name}>
                          <UserCheck className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span>{lang === 'tr' ? 'Garson' : 'Waiter'}</span>
                        </span>
                      ) : (
                        s.customer_name || (isHoreca ? (lang === 'tr' ? 'Masa' : 'Table') : (lang === 'tr' ? 'Bireysel Müşteri' : 'Individual Customer'))
                      )}
                    </td>
                    <td className="px-3.5 py-4 whitespace-nowrap">
                      {(() => {
                        const baseCurr = (s.base_currency || s.currency || 'TRY').substring(0, 3).toUpperCase();
                        const baseAmt = Number(s.original_total) > 0 ? Number(s.original_total) : Number(s.total_amount || 0);
                        const payCurr = (s.payment_currency || s.currency || baseCurr).substring(0, 3).toUpperCase();
                        const payAmt = Number(s.payment_amount) > 0 ? Number(s.payment_amount) : Number(s.total_amount || 0);
                        const hasDiffPayCurr = payCurr !== baseCurr && payAmt > 0;
                        return (
                          <>
                            <div className="text-xs font-bold text-slate-900 font-mono tabular-nums">
                              {baseAmt.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-500 font-medium ml-0.5">{baseCurr}</span>
                            </div>
                            {hasDiffPayCurr && (
                              <div className="text-[10px] font-medium text-slate-500 font-mono tabular-nums mt-0.5">
                                {isTr ? 'Tahsilat:' : 'Paid:'} {payAmt.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {payCurr}
                              </div>
                            )}
                          </>
                        );
                      })()}
                      {renderPaymentMethod(s, branding, isTr)}
                    </td>
                    <td className="px-2 py-4 text-center">
                      <div
                        className="flex justify-center"
                        title={(s.status === 'payment_failed' || s.status === 'checkout_initiated')
                          ? (isTr ? 'Sepet Ödemesi Gerçekleşmedi' : 'Basket Payment Not Completed')
                          : (t[s.status] || s.status)}
                      >
                        {s.status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (s.status === 'cancelled' || s.status === 'payment_failed' || s.status === 'checkout_initiated') ? (
                          <XCircle className="w-5 h-5 text-rose-500" />
                        ) : s.status === 'processing' ? (
                          <Clock className="w-5 h-5 text-blue-500 animate-pulse" />
                        ) : s.status === 'shipped' ? (
                          <Truck className="w-5 h-5 text-indigo-500" />
                        ) : (
                          <Clock className="w-5 h-5 text-amber-500" />
                        )}
                      </div>
                      {s.sales_invoice_id && (
                        <div className="mt-1 flex items-center justify-center">
                          <span className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100" title={`${lang === 'tr' ? 'Faturalandı' : 'Invoiced'}: ${s.sales_invoice_number}`}>
                            #{s.sales_invoice_number}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-4 max-w-[200px]">
                      {(s.status === 'payment_failed' || s.status === 'checkout_initiated') ? (
                        <div title={s.notes || ''}>
                          <p className="text-[10.5px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 leading-tight">
                            {isTr ? 'Sepet Ödemesi Gerçekleşmedi' : 'Basket Payment Failed'}
                          </p>
                        </div>
                      ) : s.status === 'cancelled' ? (
                        <div title={s.cancellation_reason || s.cancel_reason || s.notes || ''}>
                          <p className="text-[11px] font-bold text-rose-600 truncate bg-rose-50/80 px-2.5 py-1.5 rounded-lg border border-rose-100">
                            {s.cancellation_reason || s.cancel_reason || s.notes || (lang === 'tr' ? 'Belirtilmedi' : 'N/A')}
                          </p>
                        </div>
                      ) : (s.notes?.toLowerCase().includes('ikram') || s.notes?.toLowerCase().includes('i̇kram')) ? (
                        <div title={s.notes}>
                          <p className="text-[11px] font-bold text-emerald-700 truncate bg-emerald-50/80 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                            🎁 {s.notes}
                          </p>
                        </div>
                      ) : String(s.payment_method || '').toLowerCase() === 'bank_transfer' ? (
                        <button
                          type="button"
                          onClick={() => onViewDetails(s)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer truncate max-w-full ${
                            s.payment_receipt_status === 'verified'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : s.payment_receipt_status === 'uploaded' || s.payment_receipt_url
                              ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700 shadow-2xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                          title={s.selected_bank_account_name || (lang === 'tr' ? 'Dekont ve Banka Onayı' : 'Inspect Receipt & Bank')}
                        >
                          {s.payment_receipt_status === 'verified'
                            ? `✓ ${s.selected_bank_account_name || (lang === 'tr' ? 'Banka Onaylı' : 'Bank Verified')}`
                            : s.payment_receipt_status === 'uploaded' || s.payment_receipt_url
                            ? (lang === 'tr' ? 'Dekontu İncele & Onayla' : 'Review & Approve Receipt')
                            : (lang === 'tr' ? 'Havale Detayı / Banka Seç' : 'Transfer / Select Bank')}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300 font-medium ml-2">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-4 text-right">
                      <div className="flex justify-end items-center space-x-1.5">
                        {!s.sales_invoice_id && !['cancelled', 'payment_failed', 'checkout_initiated'].includes(s.status) && (
                          (s.notes?.toLowerCase()?.includes('hızlı pos') || s.customer_name === 'Hızlı Satış') ? (
                            <span 
                              className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-md border border-slate-200"
                              title={lang === 'tr' ? 'Yazarkasa / POS Satış Fişi' : 'Cash Register POS Slip'}
                            >
                              {lang === 'tr' ? 'Satış Fişi' : 'Receipt'}
                            </span>
                          ) : (
                            <button 
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (!window.confirm(lang === 'tr' ? 'Bu sipariş için satış faturası oluşturulsun mu?' : 'Create sales invoice for this order?')) return;
                                try {
                                  const res = await api.createSaleInvoice(s.id, activeStoreId);
                                  if (res.error) throw new Error(res.error);
                                  alert(lang === 'tr' ? 'Satış faturası oluşturuldu.' : 'Invoice created.');
                                  if (onRefreshSales) onRefreshSales();
                                  else window.location.reload();
                                } catch (err: any) {
                                  alert(err.message || 'Hata');
                                }
                              }}
                              className="px-2.5 py-1.5 bg-slate-900 hover:bg-black text-white text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 shadow-sm active:scale-95"
                              title={lang === 'tr' ? 'Satış Faturasına Dönüştür' : 'Convert to Invoice'}
                            >
                              <FileText className="h-3.5 w-3.5 text-emerald-400" />
                              <span className="hidden sm:inline">{lang === 'tr' ? 'Faturalandır' : 'Invoice'}</span>
                            </button>
                          )
                        )}
                        <button 
                          onClick={() => onViewDetails(s)}
                          className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-transparent hover:border-slate-200 active:scale-90"
                          title={t.viewDetails}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        {!isViewer && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSale(s.id);
                            }}
                            className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100 active:scale-90"
                            title={t.delete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em]">
              {sales.length} {lang === 'tr' ? 'SATIŞ KAYDI' : 'RECORDS'}
            </p>
            <div className="flex items-center space-x-2">
              <button 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-2 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition-all shadow-sm"
                title={t.prev}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="text-[10px] font-black text-slate-900 tabular-nums tracking-widest flex items-center bg-white px-3 py-2 border border-slate-200 rounded-xl shadow-inner">
                <span className="text-slate-400 mr-1.5">INDEX</span>
                <span className="font-mono font-black">{page} <span className="text-slate-300 mx-0.5">/</span> {totalPages}</span>
              </div>
              <button 
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                className="p-2 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition-all shadow-sm"
                title={t.next}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PosTab;
