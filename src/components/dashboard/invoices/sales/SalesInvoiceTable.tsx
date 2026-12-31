import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { 
  Building2, 
  User as UserIcon, 
  Eye, 
  Edit, 
  Trash2, 
  Printer, 
  FileSearch, 
  CloudUpload, 
  XCircle, 
  RefreshCw, 
  Truck, 
  CheckCircle, 
  Clock,
  ChevronDown,
  ChevronRight,
  Package,
  Barcode,
  Receipt,
  FileText,
  Loader2,
  Layers,
  MoreVertical
} from 'lucide-react';
import { api } from '../../../../services/api';
import { formatDateTR } from '../../../../utils/formatUtils';

interface SalesInvoiceTableProps {
  invoices: any[];
  loading: boolean;
  isTr: boolean;
  selectedIds: number[];
  setSelectedIds: React.Dispatch<React.SetStateAction<number[]>>;
  lastEditedId: number | null;
  branding: any;
  handleSendToGIB: (id: number) => void;
  handleCancelGIB: (id: number) => void;
  handleCheckEInvoiceStatus: (id: number) => void;
  handleViewHtml: (id: number) => void;
  handleEdit: (id: number) => void;
  handleViewDetails: (inv: any, print?: boolean) => void;
  handleDelete: (id: number) => void;
  handleOpenWaybillModal?: (inv: any) => void;
  handleMarketplaceShip?: (inv: any) => void;
  handleDispatchMarketplaceInvoice?: (inv: any) => void;
  dispatchingMpInvoiceId?: number | null;
  isShopLpStore?: boolean;
  page: number;
  totalPages: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  products?: any[];
  onEditProduct?: (item: any) => void;
  companies?: any[];
  onViewTransactions?: (company: any) => void;
  isViewer?: boolean;
}

export const SalesInvoiceTable: React.FC<SalesInvoiceTableProps> = ({
  invoices,
  loading,
  isTr,
  selectedIds,
  setSelectedIds,
  lastEditedId,
  branding,
  handleSendToGIB,
  handleCancelGIB,
  handleCheckEInvoiceStatus,
  handleViewHtml,
  handleEdit,
  handleViewDetails,
  handleDelete,
  handleOpenWaybillModal,
  handleMarketplaceShip,
  handleDispatchMarketplaceInvoice,
  dispatchingMpInvoiceId = null,
  isShopLpStore = false,
  page,
  totalPages,
  setPage,
  products = [],
  onEditProduct,
  companies = [],
  onViewTransactions,
  isViewer = false,
}) => {
  const [expandedRowIds, setExpandedRowIds] = useState<number[]>([]);
  const [itemsCache, setItemsCache] = useState<Record<number, any[]>>({});
  const [loadingRowId, setLoadingRowId] = useState<number | null>(null);
  const [openActionMenuId, setOpenActionMenuId] = useState<number | null>(null);
  const [activeInvoiceForMenu, setActiveInvoiceForMenu] = useState<any | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  // Close open action menu on outside click, scroll, or escape key
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (openActionMenuId !== null) {
        const target = e.target as HTMLElement;
        if (!target.closest('.action-menu-dropdown') && !target.closest('.action-menu-trigger')) {
          setOpenActionMenuId(null);
          setActiveInvoiceForMenu(null);
          setMenuPos(null);
        }
      }
    };
    const handleScroll = () => {
      if (openActionMenuId !== null) {
        setOpenActionMenuId(null);
        setActiveInvoiceForMenu(null);
        setMenuPos(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenActionMenuId(null);
        setActiveInvoiceForMenu(null);
        setMenuPos(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('scroll', handleScroll, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openActionMenuId]);

  const isGapStore = 
    branding?.slug?.toLowerCase() === 'gap' || 
    branding?.store_name?.toUpperCase().includes('GAP');

  const isPortfolio = !isGapStore && (branding?.store_type === 'real_estate' || branding?.store_type === 'motor_vehicle' || branding?.store_type === 'portfolio' || branding?.page_layout_settings?.sector === 'real_estate' || branding?.page_layout_settings?.sector === 'automotive');

  const isMarketplaceInvoiceRow = (inv: any): boolean => {
    if (!inv) return false;
    if (inv.marketplace_invoice_channel) return true;
    if (String(inv.invoice_type || '').toLowerCase() === 'marketplace') return true;
    const pm = String(inv.payment_method || '').toLowerCase();
    const invNo = String(inv.invoice_number || '').toUpperCase();
    const notes = String(inv.notes || '').toLowerCase();
    return (
      pm.includes('trendyol') || pm.includes('hepsiburada') || pm.includes('n11') || pm.includes('pazarama') || pm.includes('amazon') ||
      invNo.startsWith('TY-') || invNo.startsWith('HB-') || invNo.startsWith('N11-') || invNo.startsWith('AMZ-') || invNo.startsWith('PZR-') || invNo.startsWith('PAZARAMA-') ||
      notes.includes('trendyol siparişi') || notes.includes('hepsiburada siparişi') || notes.includes('n11 siparişi') || notes.includes('pazarama siparişi') || notes.includes('amazon siparişi')
    );
  };

  const toggleRow = async (inv: any) => {
    const isExpanded = expandedRowIds.includes(inv.id);
    if (isExpanded) {
      setExpandedRowIds(prev => prev.filter(id => id !== inv.id));
      return;
    }

    setExpandedRowIds(prev => [...prev, inv.id]);

    // Check if items already present on inv or in cache
    if ((!inv.items || inv.items.length === 0) && !itemsCache[inv.id]) {
      try {
        setLoadingRowId(inv.id);
        const detail = await api.getSalesInvoice(inv.id);
        if (detail && detail.items) {
          setItemsCache(prev => ({ ...prev, [inv.id]: detail.items }));
        }
      } catch (err) {
        console.error("Kalemler getirilemedi:", err);
      } finally {
        setLoadingRowId(null);
      }
    }
  };

  const defaultCurrency = String(branding?.default_currency || 'TRY').toUpperCase();
  const getSymbol = (curr: string) => curr === 'TRY' ? '₺' : curr === 'USD' ? '$' : curr === 'EUR' ? '€' : curr === 'GBP' ? '£' : curr;
  const defaultSymbol = getSymbol(defaultCurrency);
  const storeRates = branding?.currency_rates || {};

  const getRateToTry = (curr: string, invRate?: any): number => {
    const clean = String(curr || 'TRY').toUpperCase();
    if (clean === 'TRY' || clean === 'TL' || clean === '₺') return 1;
    const numInvRate = Number(invRate) || 0;
    if (numInvRate > 0 && Math.abs(numInvRate - 1) > 0.00001) {
      if (defaultCurrency !== 'TRY' && numInvRate < 1) {
        const defToTry = Number(storeRates?.[defaultCurrency] || storeRates?.[defaultCurrency.toLowerCase()] || 0);
        if (defToTry > 0) return numInvRate * defToTry;
      }
      return numInvRate;
    }
    const fromStore = Number(storeRates?.[clean] || storeRates?.[clean.toLowerCase()] || 0);
    if (fromStore > 0) return fromStore;
    return 1;
  };

  const renderConvertedBaseAmount = (amount: any, invCurrency: string, rate: any, inv?: any, isGrandTotal?: boolean) => {
    const cleanInvCurr = String(invCurrency || defaultCurrency).toUpperCase();
    const num = Number(amount) || 0;

    // 1. If the invoice was paid in a different currency (e.g. 180 USD invoice paid as 9.142,85 TRY via bank transfer),
    // display the paid currency equivalent underneath even when invCurrency === defaultCurrency!
    const paidCurr = String(inv?.payment_currency || '').toUpperCase();
    const paidTotal = Number(inv?.payment_amount || 0);
    const invGrand = Number(inv?.grand_total || 0);
    if (paidCurr && paidCurr !== cleanInvCurr && paidTotal > 0 && invGrand > 0) {
      const effectivePaidRate = paidTotal / invGrand;
      const convertedVal = isGrandTotal ? paidTotal : (num * effectivePaidRate);
      const paidSym = getSymbol(paidCurr);
      return (
        <div className="text-[10px] text-slate-500 font-normal font-mono tabular-nums leading-tight mt-0.5" title={`Tahsilat Kuru: 1 ${cleanInvCurr} = ${effectivePaidRate.toFixed(4)} ${paidCurr}`}>
          ({convertedVal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {paidSym})
        </div>
      );
    }

    // 2. Standard cross-currency conversion to store's defaultCurrency via TRY pivot (never 1 TRY = 1 USD!)
    if (!cleanInvCurr || cleanInvCurr === defaultCurrency) return null;
    const invToTry = getRateToTry(cleanInvCurr, rate);
    const defToTry = getRateToTry(defaultCurrency);
    const amountInTry = cleanInvCurr === 'TRY' ? num : (num * invToTry);
    const baseVal = defaultCurrency === 'TRY' ? amountInTry : (defToTry > 0 ? (amountInTry / defToTry) : amountInTry);
    const effectiveCrossRate = num > 0 ? (baseVal / num) : (defToTry > 0 ? (invToTry / defToTry) : invToTry);

    return (
      <div className="text-[10px] text-slate-500 font-normal font-mono tabular-nums leading-tight mt-0.5" title={`Kur: 1 ${cleanInvCurr} = ${effectiveCrossRate.toFixed(4)} ${defaultCurrency}`}>
        ({baseVal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {defaultSymbol})
      </div>
    );
  };

  const formatCurrency = (amount: any, curr: string = 'TRY') => {
    const num = Number(amount) || 0;
    const symbol = getSymbol(curr);
    return `${num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${symbol}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto min-h-[360px]">
        <table className="w-full text-left border-collapse min-w-[760px] sm:min-w-[840px]">
          <thead>
            <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-medium text-slate-500 uppercase tracking-wider">
              <th className="px-2 py-2 text-center w-7">
                <input 
                  type="checkbox" 
                  checked={selectedIds.length === invoices.length && invoices.length > 0}
                  onChange={() => {
                    if (selectedIds.length === invoices.length) {
                      setSelectedIds([]);
                    } else {
                      setSelectedIds(invoices.map((inv: any) => inv.id));
                    }
                  }}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                />
              </th>
              <th className="px-1 py-2 text-center w-6">
                <span className="sr-only">Detay</span>
              </th>
              <th className="px-2 py-2">{isTr ? 'Tarih' : 'Date'}</th>
              <th className="px-2 py-2">{isTr ? 'Fatura No' : 'Invoice No'}</th>
              <th className="px-2 py-2 text-center w-[95px]">{isTr ? 'Durum' : 'Status'}</th>
              <th className="px-2 py-2 max-w-[180px]">{isTr ? 'Müşteri / Cari' : 'Customer / Company'}</th>
              <th className="px-2 py-2 text-right">{isTr ? 'Matrah' : 'Subtotal'}</th>
              <th className="px-2 py-2 text-right">{isTr ? 'KDV' : 'VAT'}</th>
              <th className="px-2 py-2 text-right">{isTr ? 'Toplam' : 'Total'}</th>
              <th className="px-1.5 py-2 text-center w-12">{isTr ? 'Döviz' : 'Curr'}</th>
              <th className="px-2 py-2 text-right w-[90px]">{isTr ? 'İşlemler' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={11} className="px-3 py-10 text-center">
                  <div className="flex justify-center"><div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>
                </td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-3 py-10 text-center text-slate-400 text-sm font-medium">
                  {isTr ? "Fatura bulunamadı" : "No invoices found"}
                </td>
              </tr>
            ) : (
              invoices.map((inv: any, idx: number) => {
                const intStatus = (inv.integration_status || '').toUpperCase();
                const rawStatus = (inv.status || '').toLowerCase().trim();
                const isQueued = ['QUEUED', 'KUYRUKTA', 'İŞLENİYOR', 'İLETİLİYOR'].includes(intStatus);
                const isRejected = ['REJECTED', 'REDDEDİLDİ'].includes(intStatus);
                const isFailed = ['HATALI', 'HATA', 'ERROR', 'FAILED'].includes(intStatus);
                const isCancelled = ['CANCELLED', 'İPTAL', 'İPTAL EDİLDİ'].includes(intStatus) || ['cancelled', 'iptal', 'iptal edildi'].includes(rawStatus) || inv.sale_status === 'cancelled';
                const isApproved = !isCancelled && (
                  ['APPROVED', 'ONAYLANDI', 'BAŞARILI', '1300', 'SUCCESS'].includes(intStatus) || 
                  (Boolean(inv.ettn) && !isRejected && !isFailed && intStatus !== 'DRAFT' && intStatus !== 'NOT_SENT')
                );
                const isUnknown = !intStatus || intStatus === 'UNKNOWN' || intStatus === 'BILINMIYOR' || intStatus === 'DRAFT' || intStatus === 'NOT_SENT';
                const isExpanded = expandedRowIds.includes(inv.id);
                const items = inv.items && inv.items.length > 0 ? inv.items : (itemsCache[inv.id] || []);
                const isRowLoading = loadingRowId === inv.id;

                return (
                  <React.Fragment key={inv.id}>
                    <tr 
                      className={`transition-colors group ${
                        openActionMenuId === inv.id ? 'relative z-30' : ''
                      } ${
                        lastEditedId === inv.id ? 'bg-indigo-100/50 ring-1 ring-inset ring-indigo-300' :
                        isExpanded ? 'bg-indigo-50/40 border-l-2 border-l-indigo-600' :
                        isCancelled ? 'bg-rose-50/60 opacity-85' :
                        isApproved ? 'bg-emerald-50/50' : 
                        isQueued ? 'bg-amber-50/50' : 
                        isFailed || isRejected ? 'bg-rose-50/50' : 
                        'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-2 py-2 text-center">
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(inv.id)}
                          onChange={() => {
                            setSelectedIds(prev => prev.includes(inv.id) ? prev.filter(i => i !== inv.id) : [...prev, inv.id]);
                          }}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="px-1 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRow(inv)}
                          className={`p-1 rounded-lg transition-all duration-200 ${
                            isExpanded 
                              ? 'bg-indigo-600 text-white shadow-xs' 
                              : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                          }`}
                          title={isExpanded ? (isTr ? "Ürün Kalemlerini Gizle" : "Hide Items") : (isTr ? "Ürün Kalemlerini Göster" : "Show Items")}
                        >
                          {isRowLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                          ) : isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200" />
                          )}
                        </button>
                      </td>
                      <td className="px-2 py-2 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {formatDateTR(inv.invoice_date)}
                      </td>
                      <td className="px-2 py-2 max-w-[155px]">
                        <div className="text-xs font-medium text-slate-900 flex items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => toggleRow(inv)}
                            className="font-mono text-xs font-normal text-indigo-700 hover:text-indigo-900 bg-indigo-50/80 hover:bg-indigo-100 px-1.5 py-0.5 rounded-md border border-indigo-200/70 truncate max-w-[145px] transition-colors cursor-pointer"
                            title={`#${inv.invoice_number || inv.document_number || inv.id}`}
                          >
                            #{inv.invoice_number || inv.document_number || inv.id}
                          </button>
                          {(inv.gi_invoice_type === 'IADE' || inv.invoice_type === 'IADE') && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[8px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
                              - İADE -
                            </span>
                          )}
                          {items && items.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[8px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                              <Package className="w-2.5 h-2.5 text-slate-400" />
                              {items.length} {isTr ? 'kalem' : 'items'}
                            </span>
                          )}
                        </div>
                        {inv.document_number && inv.invoice_number && inv.document_number !== inv.invoice_number && (
                           <div className="text-[9px] text-indigo-600 font-medium tracking-wide mt-0.5">{inv.document_number}</div>
                        )}
                        {(() => {
                          const pm = (inv.payment_method || '').trim();
                          if (!pm) return null;
                          const pmLower = pm.toLowerCase();
                          
                          if (pmLower.includes('hepsiburada') || (inv.invoice_number || '').startsWith('HB-')) {
                            return <div className="text-[9px] font-medium text-amber-600 dark:text-amber-400 mt-0.5">{pm}</div>;
                          }
                          if (pmLower.includes('n11') || (inv.invoice_number || '').startsWith('N11-')) {
                            return <div className="text-[9px] font-medium text-red-600 dark:text-red-400 mt-0.5">{pm}</div>;
                          }
                          if (pmLower.includes('amazon') || (inv.invoice_number || '').startsWith('AMZ-')) {
                            return <div className="text-[9px] font-medium text-amber-700 dark:text-amber-300 mt-0.5">{pm}</div>;
                          }
                          if (pmLower.includes('trendyol') || (inv.invoice_number || '').startsWith('TY-')) {
                            return <div className="text-[9px] font-medium text-orange-600 dark:text-orange-400 mt-0.5">{pm}</div>;
                          }
                          if (pmLower.includes('pazarama') || (inv.invoice_number || '').startsWith('PZR-') || (inv.invoice_number || '').startsWith('PAZARAMA-')) {
                            return <div className="text-[9px] font-medium text-purple-600 dark:text-purple-400 mt-0.5">{pm}</div>;
                          }
                          return <div className="text-[9px] font-medium text-slate-400 mt-0.5">{pm}</div>;
                        })()}
                      </td>
                      <td className="px-2 py-2 text-center whitespace-nowrap">
                        <div className="flex justify-center mb-0.5">
                          {isCancelled ? (
                            <div 
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-rose-100 text-rose-700 border border-rose-300 shadow-2xs"
                              title={inv.sale_cancellation_reason || inv.integration_message || (isTr ? 'Sipariş / Fatura İptal Edildi' : 'Order / Invoice Cancelled')}
                            >
                              <XCircle className="w-2.5 h-2.5 text-rose-600 shrink-0" />
                              {isTr ? 'İPTAL EDİLDİ' : 'CANCELLED'}
                            </div>
                          ) : ['draft', 'taslak'].includes(rawStatus) ? (
                            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-normal bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                              <Clock className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                              {isTr ? 'TASLAK' : 'DRAFT'}
                            </div>
                          ) : ['approved', 'completed', 'onaylandi', 'onaylandı'].includes(rawStatus) ? (
                            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-normal bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                              <CheckCircle className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                              {isTr ? 'ONAYLI' : 'APPROVED'}
                            </div>
                          ) : (
                            <span className="text-[9px] font-medium text-slate-600 uppercase">{inv.status}</span>
                          )}
                        </div>
                        {(() => {
                          let computedDocType = null;
                          const profile = (inv.invoice_profile || "").toUpperCase();
                          const type = (inv.invoice_type || "").toUpperCase();
                          const docType = (inv.e_document_type || "").toUpperCase();
                          
                          if (docType === 'E-ARSIV' || docType === 'E-ARŞİV' || profile === 'EARSIVFATURA' || profile === 'EARSIV' || type === 'EARSIVFATURA' || type === 'EARSIV') {
                            computedDocType = 'E-ARŞİV';
                          } else if (docType === 'E-FATURA' || ['TEMELFATURA', 'TICARIFATURA', 'TEMEL', 'TICARI', 'KAMUFATURA', 'IHRACAT'].includes(profile) || ['TEMELFATURA', 'TICARIFATURA', 'TEMEL', 'TICARI'].includes(type)) {
                            computedDocType = 'E-FATURA';
                          } else if (docType === 'E-IRSALIYE' || docType === 'E-İRSALİYE' || profile.includes('IRSALIYE')) {
                            computedDocType = 'E-İRSALİYE';
                          } else {
                            computedDocType = 'E-ARŞİV';
                          }

                          if (!computedDocType) return null;
                          
                          const isEFatura = computedDocType === 'E-FATURA';

                          return (
                            <div className="flex flex-col gap-0.5 mt-0.5 font-sans items-center">
                              <div className={`inline-flex px-1.5 py-0.2 rounded text-[8px] font-medium border w-fit ${
                                isEFatura ? 'border-purple-200 bg-purple-50 text-purple-700' : 
                                'border-blue-200 bg-blue-50 text-blue-700'
                              }`}>
                                {computedDocType}
                              </div>
                              {(inv.integration_status || isApproved || isUnknown || isCancelled) && (
                                <div 
                                  className={`inline-flex px-1.5 py-0.2 rounded text-[8px] font-medium border w-fit ${
                                    isCancelled ? 'border-rose-300 bg-rose-50 text-rose-700 font-medium' :
                                    isQueued ? 'border-amber-200 bg-amber-50 text-amber-700' :
                                    isApproved ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                                    isFailed ? 'border-rose-300 bg-rose-50 text-rose-700 font-medium' :
                                    isRejected ? 'border-amber-300 bg-amber-50 text-amber-800' :
                                    'border-slate-200 bg-slate-100 text-slate-600'
                                  }`}
                                  title={inv.sale_cancellation_reason || inv.integration_message || ''}
                                >
                                  {isCancelled ? (isTr ? 'SİPARİŞ İPTAL' : 'CANCELLED') :
                                   isQueued ? (isTr ? 'GİB KUYRUK' : 'QUEUED') :
                                   isApproved ? (isTr ? 'GİB ONAY' : 'APPROVED') : 
                                   isFailed ? (isTr ? 'HATALI' : 'FAILED') :
                                   isRejected ? (isTr ? 'REDDEDİLDİ' : 'REJECTED') :
                                   isUnknown ? (inv.ettn ? (isTr ? 'GİB\'E GİTTİ' : 'SENT') : (isTr ? 'GÖNDERİLMEDİ' : 'NOT SENT')) :
                                   inv.integration_status}
                                </div>
                              )}
                              {inv.waybill_number && (
                                <div className="flex flex-col gap-0.5 mt-0.5 pt-0.5 border-t border-slate-100 items-center">
                                  <div className="inline-flex px-1 py-0.2 rounded text-[8px] font-medium border border-indigo-200 bg-indigo-50 text-indigo-700">
                                    {inv.waybill_number}
                                  </div>
                                </div>
                              )}
                              {isShopLpStore && isMarketplaceInvoiceRow(inv) && !isCancelled && (
                                (() => {
                                  const mpSt = String(inv.marketplace_invoice_status || '').toLowerCase();
                                  if (mpSt === 'sent') {
                                    return (
                                      <div
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[8px] font-medium border border-emerald-200 bg-emerald-50 text-emerald-700 w-fit"
                                        title={inv.marketplace_invoice_sent_at ? `Pazaryerine iletildi (${formatDateTR(inv.marketplace_invoice_sent_at)})` : 'Fatura pazaryerine iletildi'}
                                      >
                                        {isTr ? 'E-MARKET İLETİLDİ' : 'MP SENT'}
                                      </div>
                                    );
                                  }
                                  if (mpSt === 'failed') {
                                    return (
                                      <div
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[8px] font-medium border border-rose-300 bg-rose-50 text-rose-700 w-fit"
                                        title={inv.marketplace_invoice_error || 'Pazaryeri fatura yükleme hatası'}
                                      >
                                        {isTr ? 'E-MARKET HATA' : 'MP ERROR'}
                                      </div>
                                    );
                                  }
                                  if (isApproved && inv.ettn) {
                                    return (
                                      <div
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[8px] font-medium border border-amber-200 bg-amber-50 text-amber-800 w-fit"
                                        title={isTr ? 'GİB onaylı fatura pazaryerine yüklenmeyi bekliyor' : 'Approved invoice pending marketplace upload'}
                                      >
                                        {isTr ? 'E-MARKET BEKLİYOR' : 'MP PENDING'}
                                      </div>
                                    );
                                  }
                                  return null;
                                })()
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-2 py-2">
                        {(() => {
                          const displayName = inv.customer_name || inv.company_title || inv.sale_customer_name || '-';
                          const invTax = (inv.tax_number || '').trim();
                          const normDisplayName = displayName.trim().toLowerCase();
                          const matchedCompany = (companies || []).find((c: any) => {
                            if (inv.company_id && String(c.id) === String(inv.company_id)) return true;
                            if (invTax && invTax !== '11111111111' && c.tax_number && String(c.tax_number).trim() === invTax) return true;
                            if (normDisplayName && normDisplayName !== '-' && c.title && String(c.title).trim().toLowerCase() === normDisplayName) return true;
                            return false;
                          });
                          const resolvedCompanyId = inv.company_id || matchedCompany?.id;

                          return (
                            <div className="flex items-start gap-1.5">
                              {resolvedCompanyId || (inv.tax_number && inv.tax_number.length === 10 && inv.tax_number !== '11111111111') ? (
                                <Building2 className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                              ) : (
                                <UserIcon className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0">
                                {resolvedCompanyId && onViewTransactions ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const compObj = matchedCompany || {
                                        id: resolvedCompanyId,
                                        title: displayName !== '-' ? displayName : 'Cari Hesap',
                                        tax_number: inv.tax_number,
                                        tax_office: inv.tax_office
                                      };
                                      onViewTransactions(compObj);
                                    }}
                                    className="text-xs font-normal text-left text-indigo-600 hover:text-indigo-800 hover:underline max-w-[150px] sm:max-w-[190px] lg:max-w-[240px] truncate cursor-pointer block"
                                    title={isTr ? `${displayName} — Cari hesap hareketlerini görüntüle` : `View company transactions: ${displayName}`}
                                  >
                                    {displayName}
                                  </button>
                                ) : (
                                  <div 
                                    className="text-xs font-normal text-slate-800 max-w-[150px] sm:max-w-[190px] lg:max-w-[240px] truncate"
                                    title={`${displayName}${inv.tax_number ? ` (VKN/TC: ${inv.tax_number})` : ''}${inv.address ? ` - ${inv.address}` : ''}`}
                                  >
                                    {displayName}
                                  </div>
                                )}
                                {inv.tax_number && inv.tax_number !== '11111111111' && (
                                  <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                                    <span className="font-normal text-slate-500">VKN/TC:</span> {inv.tax_number}
                                    {inv.tax_office && <span className="truncate max-w-[90px]">({inv.tax_office})</span>}
                                  </div>
                                )}
                                {(inv.address || inv.customer_address) && (inv.address || inv.customer_address) !== 'Amazon Türkiye Teslimat Adresi' && (
                                  <div className="text-[10px] text-slate-500 truncate max-w-[160px] sm:max-w-[200px] lg:max-w-[240px] mt-0.5" title={inv.address || inv.customer_address}>
                                    {inv.address || inv.customer_address}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-2 py-2 text-right whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-700 font-mono tabular-nums">
                          {Number(inv.total_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        {renderConvertedBaseAmount(inv.total_amount, inv.currency, inv.exchange_rate, inv, false)}
                      </td>
                      <td className="px-2 py-2 text-right whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-600 font-mono tabular-nums">
                          {Number(inv.tax_amount).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        {renderConvertedBaseAmount(inv.tax_amount, inv.currency, inv.exchange_rate, inv, false)}
                      </td>
                      <td className="px-2 py-2 text-right whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-900 font-mono tabular-nums">
                          {Number(inv.grand_total).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        {renderConvertedBaseAmount(inv.grand_total, inv.currency, inv.exchange_rate, inv, true)}
                      </td>
                      <td className="px-1.5 py-2 text-center text-xs font-medium text-slate-500 whitespace-nowrap">
                        {inv.currency}
                      </td>
                      <td className="px-2 py-2 text-right whitespace-nowrap relative">
                        <div className="flex items-center justify-end gap-1">
                          {/* Quick Action 1: HTML Preview */}
                          {!isPortfolio && (
                            <button 
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewHtml(inv.id);
                              }}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-indigo-200 cursor-pointer"
                              title={isTr ? "E-Fatura Görselini Aç (HTML)" : "View E-Invoice HTML"}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Quick Action 2: Print / PDF */}
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetails(inv, true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-emerald-200 cursor-pointer"
                            title={isTr ? "Yazdır / PDF" : "Print / PDF"}
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>

                          {/* Collapsible Actions Dropdown Menu Trigger */}
                          <div className="relative inline-block text-left z-40">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (openActionMenuId === inv.id) {
                                  setOpenActionMenuId(null);
                                  setActiveInvoiceForMenu(null);
                                  setMenuPos(null);
                                } else {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const spaceBelow = window.innerHeight - rect.bottom;
                                  const spaceAbove = rect.top;
                                  const estHeight = 320;
                                  let top = rect.bottom + 4;
                                  if (spaceBelow < estHeight && spaceAbove > estHeight) {
                                    top = rect.top - estHeight - 4;
                                    if (top < 10) top = 10;
                                  }
                                  const right = Math.max(10, window.innerWidth - rect.right);
                                  setMenuPos({ top, right });
                                  setOpenActionMenuId(inv.id);
                                  setActiveInvoiceForMenu(inv);
                                }
                              }}
                              className={`action-menu-trigger p-1.5 rounded-lg transition-all flex items-center gap-1 border cursor-pointer ${
                                openActionMenuId === inv.id
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                  : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/80 bg-white border-slate-200 shadow-2xs'
                              }`}
                              title={isTr ? "Tüm İşlemler Menüsü" : "All Actions Menu"}
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                              <span className="text-[10px] font-medium hidden sm:inline-block pr-0.5">{isTr ? 'İşlem' : 'More'}</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* EXPANDED ACCORDION ROW: Fatura Kalemleri & Ürün Listesi */}
                    {isExpanded && (
                      <tr className="bg-slate-50/80 border-b border-indigo-100">
                        <td colSpan={11} className="p-0">
                          <div className="p-4 md:p-5 m-2.5 my-2 bg-white rounded-xl border border-indigo-100/90 shadow-sm">
                            {/* Drawer Header */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                  <Layers className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="text-xs font-medium text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                    <span>{isTr ? 'Fatura Kalemleri & Ürün Detayları' : 'Invoice Items & Details'}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                                      {items.length} {isTr ? 'Kalem' : 'Lines'}
                                    </span>
                                  </h4>
                                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                                    {isTr ? `Fatura No: #${inv.invoice_number || inv.document_number || inv.id}` : `Invoice: #${inv.invoice_number || inv.document_number || inv.id}`}
                                    {inv.customer_name || inv.company_title ? ` • ${inv.customer_name || inv.company_title}` : ''}
                                  </p>
                                </div>
                              </div>

                              {/* Metadata Badges */}
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                {inv.ettn && (
                                  <span className="px-2 py-1 bg-slate-50 text-slate-600 rounded-md border border-slate-200 font-mono text-[10px]">
                                    ETTN: {inv.ettn}
                                  </span>
                                )}
                                {inv.waybill_number && (
                                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md border border-blue-100 font-medium text-[10px]">
                                    {isTr ? 'İrsaliye:' : 'Waybill:'} {inv.waybill_number}
                                  </span>
                                )}
                                {inv.tax_number && (
                                  <span className="px-2 py-1 bg-slate-50 text-slate-600 rounded-md border border-slate-200 font-medium text-[10px]">
                                    VKN/TC: {inv.tax_number}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Items Table */}
                            {isRowLoading ? (
                              <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs">
                                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                                {isTr ? 'Kalemler yükleniyor...' : 'Loading items...'}
                              </div>
                            ) : items.length === 0 ? (
                              <div className="py-6 text-center text-slate-400 text-xs font-medium">
                                <Package className="w-8 h-8 mx-auto text-slate-300 mb-1" />
                                {isTr ? 'Bu faturada kayıtlı ürün kalemi bulunmuyor.' : 'No items recorded in this invoice.'}
                              </div>
                            ) : (
                              <div className="mt-3 overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100/70 text-slate-600 font-medium border-y border-slate-200 text-[10px] uppercase tracking-wider">
                                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                                      <th className="py-2.5 px-3">{isTr ? 'Ürün / Hizmet Açıklaması' : 'Product / Service'}</th>
                                      <th className="py-2.5 px-3 text-right w-24">{isTr ? 'Miktar' : 'Qty'}</th>
                                      <th className="py-2.5 px-3 text-right w-28">{isTr ? 'Birim Fiyat' : 'Unit Price'}</th>
                                      <th className="py-2.5 px-3 text-center w-20">{isTr ? 'KDV %' : 'VAT %'}</th>
                                      <th className="py-2.5 px-3 text-right w-28">{isTr ? 'KDV Tutarı' : 'VAT Amt'}</th>
                                      <th className="py-2.5 px-3 text-right w-32">{isTr ? 'Satır Toplamı' : 'Line Total'}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {items.map((item: any, idx: number) => {
                                      const qty = Number(item.quantity) || 0;
                                      const unitPrice = Number(item.unit_price) || 0;
                                      const taxRate = Number(item.tax_rate) || 0;
                                      const taxAmt = Number(item.tax_amount) || ((qty * unitPrice * taxRate) / 100);
                                      const rawTotalPrice = Number(item.total_price) || 0;
                                      const lineTotal = rawTotalPrice > 0
                                        ? (Math.abs(rawTotalPrice - (qty * unitPrice)) < 0.05 && inv.is_tax_inclusive !== false ? rawTotalPrice : rawTotalPrice + taxAmt)
                                        : (qty * unitPrice);

                                      return (
                                        <tr key={item.id || idx} className="hover:bg-slate-50/80 transition-colors">
                                          <td className="py-2.5 px-3 text-center font-medium text-slate-400">
                                            {idx + 1}
                                          </td>
                                          <td className="py-2.5 px-3 max-w-[260px] sm:max-w-[340px] lg:max-w-[420px]">
                                            <div className="font-medium text-slate-800 flex items-center gap-2 flex-wrap">
                                              <button 
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  if(onEditProduct) onEditProduct(item);
                                                }}
                                                title={item.product_name || item.name || '-'}
                                                className={`text-left hover:text-indigo-600 transition-colors line-clamp-2 break-words leading-tight ${onEditProduct ? 'cursor-pointer underline decoration-indigo-200 decoration-dashed underline-offset-4' : ''}`}
                                              >
                                                {item.product_name || item.name || '-'}
                                              </button>
                                              {item.barcode && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200 shrink-0">
                                                  <Barcode className="w-3 h-3 text-slate-400" />
                                                  {item.barcode}
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                                            {qty.toLocaleString('tr-TR')}
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                                            <div>{formatCurrency(unitPrice, inv.currency)}</div>
                                            {renderConvertedBaseAmount(unitPrice, inv.currency, inv.exchange_rate)}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md font-medium text-[10px] border border-indigo-100">
                                              %{taxRate}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                                            <div>{formatCurrency(taxAmt, inv.currency)}</div>
                                            {renderConvertedBaseAmount(taxAmt, inv.currency, inv.exchange_rate)}
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900">
                                            <div>{formatCurrency(lineTotal, inv.currency)}</div>
                                            {renderConvertedBaseAmount(lineTotal, inv.currency, inv.exchange_rate)}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {/* Bottom Note & Mini Financial Summary */}
                            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                              <div className="text-slate-500 text-[11px] max-w-xl">
                                {inv.notes ? (
                                  <div className="flex items-start gap-1.5">
                                    <FileText className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                    <span><strong className="text-slate-700">{isTr ? 'Fatura Notu:' : 'Note:'}</strong> {inv.notes}</span>
                                  </div>
                                ) : (
                                  <span className="italic text-slate-400">{isTr ? 'Ek açıklama bulunmuyor' : 'No extra notes'}</span>
                                )}
                              </div>

                              <div className="flex items-center gap-4 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
                                <div>
                                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">{isTr ? 'Matrah' : 'Subtotal'}</span>
                                  <span className="font-mono font-medium text-slate-700">{formatCurrency(inv.total_amount, inv.currency)}</span>
                                  {renderConvertedBaseAmount(inv.total_amount, inv.currency, inv.exchange_rate)}
                                </div>
                                <div className="w-px h-6 bg-slate-200" />
                                <div>
                                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">{isTr ? 'KDV Toplamı' : 'VAT Total'}</span>
                                  <span className="font-mono font-medium text-indigo-700">{formatCurrency(inv.tax_amount, inv.currency)}</span>
                                  {renderConvertedBaseAmount(inv.tax_amount, inv.currency, inv.exchange_rate)}
                                </div>
                                <div className="w-px h-6 bg-slate-200" />
                                <div>
                                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">{isTr ? 'Genel Toplam' : 'Grand Total'}</span>
                                  <span className="font-mono font-medium text-slate-900">{formatCurrency(inv.grand_total, inv.currency)}</span>
                                  {renderConvertedBaseAmount(inv.grand_total, inv.currency, inv.exchange_rate)}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
            {openActionMenuId !== null && invoices.length < 4 && (
              <tr className="border-none hover:bg-transparent bg-transparent">
                <td colSpan={12} className="p-0 border-none bg-transparent">
                  <div className="h-48 bg-transparent pointer-events-none" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {totalPages > 1 && (
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-widest">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium disabled:opacity-50 hover:bg-slate-50 transition-colors"
            >
              Prev
            </button>
            <button 
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium disabled:opacity-50 hover:bg-slate-50 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Portal Action Menu Overlay */}
      {openActionMenuId !== null && activeInvoiceForMenu && menuPos && ReactDOM.createPortal(
        <div
          style={{
            position: 'fixed',
            top: `${menuPos.top}px`,
            right: `${menuPos.right}px`,
            zIndex: 99999
          }}
          className="action-menu-dropdown w-56 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 text-left animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
              {activeInvoiceForMenu.invoice_number || activeInvoiceForMenu.document_number || (isTr ? 'Fatura İşlemleri' : 'Invoice Actions')}
            </span>
            {activeInvoiceForMenu.currency && (
              <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                {activeInvoiceForMenu.currency}
              </span>
            )}
          </div>

          <div className="py-1">
            {/* View HTML */}
            {!isPortfolio && (
              <button
                type="button"
                onClick={() => {
                  const id = activeInvoiceForMenu.id;
                  setOpenActionMenuId(null);
                  setActiveInvoiceForMenu(null);
                  setMenuPos(null);
                  handleViewHtml(id);
                }}
                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>{isTr ? "E-Fatura Görselini Aç" : "View E-Invoice HTML"}</span>
              </button>
            )}

            {/* Print / PDF */}
            <button
              type="button"
              onClick={() => {
                const inv = activeInvoiceForMenu;
                setOpenActionMenuId(null);
                setActiveInvoiceForMenu(null);
                setMenuPos(null);
                handleViewDetails(inv, true);
              }}
              className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{isTr ? "Yazdır & PDF Oluştur" : "Print & PDF"}</span>
            </button>

            {/* System Record Details */}
            <button
              type="button"
              onClick={() => {
                const inv = activeInvoiceForMenu;
                setOpenActionMenuId(null);
                setActiveInvoiceForMenu(null);
                setMenuPos(null);
                handleViewDetails(inv);
              }}
              className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <FileSearch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{isTr ? "Sistem Kayıt Detayları" : "System Details"}</span>
            </button>
          </div>

          {/* GİB & Entegratör İşlemleri */}
          {(!isPortfolio && branding?.einvoice_settings?.is_active) && (
            <div className="py-1 border-t border-slate-100 bg-slate-50/50">
              {!isViewer &&
               !['draft', 'taslak', 'cancelled', 'iptal', 'iptal edildi'].includes((activeInvoiceForMenu.status || '').toLowerCase().trim()) &&
               activeInvoiceForMenu.sale_status !== 'cancelled' &&
               !['CANCELLED', 'İPTAL', 'İPTAL EDİLDİ'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) &&
               !['APPROVED', 'ONAYLANDI', 'BAŞARILI', '1300', 'SUCCESS'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) &&
               !['QUEUED', 'KUYRUKTA', 'İŞLENİYOR'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const id = activeInvoiceForMenu.id;
                      setOpenActionMenuId(null);
                      setActiveInvoiceForMenu(null);
                      setMenuPos(null);
                      handleSendToGIB(id);
                    }}
                    className="w-full px-3 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-100/70 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <CloudUpload className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>{['HATALI', 'HATA', 'ERROR', 'FAILED'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) ? (isTr ? "Tekrar GİB'e Gönder" : "Re-send to GİB") : (isTr ? "GİB'e Gönder (E-Fatura)" : "Push to GİB")}</span>
                  </button>
                  {branding?.einvoice_settings?.is_ewaybill_active && (
                    <button
                      type="button"
                      onClick={() => {
                        const inv = activeInvoiceForMenu;
                        setOpenActionMenuId(null);
                        setActiveInvoiceForMenu(null);
                        setMenuPos(null);
                        handleOpenWaybillModal && handleOpenWaybillModal(inv);
                      }}
                      className="w-full px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>{isTr ? "Sevk İrsaliyesi Oluştur" : "Create Shipment Waybill"}</span>
                    </button>
                  )}
                </>
              )}

              {!isViewer && (['APPROVED', 'ONAYLANDI', 'BAŞARILI', '1300', 'SUCCESS'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) ||
                ['QUEUED', 'KUYRUKTA', 'İŞLENİYOR'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase())) && (
                <button
                  type="button"
                  onClick={() => {
                    const id = activeInvoiceForMenu.id;
                    setOpenActionMenuId(null);
                    setActiveInvoiceForMenu(null);
                    setMenuPos(null);
                    handleCancelGIB(id);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>{isTr ? "E-Arşiv İptal Et" : "Cancel E-Archive"}</span>
                </button>
              )}

              {['QUEUED', 'KUYRUKTA', 'İŞLENİYOR'].includes((activeInvoiceForMenu.integration_status || '').toUpperCase()) && (
                <button
                  type="button"
                  onClick={() => {
                    const id = activeInvoiceForMenu.id;
                    setOpenActionMenuId(null);
                    setActiveInvoiceForMenu(null);
                    setMenuPos(null);
                    handleCheckEInvoiceStatus(id);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{isTr ? "GİB Durumunu Sorgula" : "Check GİB Status"}</span>
                </button>
              )}
            </div>
          )}

          {/* Marketplace Invoice Upload & Ship (ShopLP Only) */}
          {!isViewer && isShopLpStore && handleDispatchMarketplaceInvoice && isMarketplaceInvoiceRow(activeInvoiceForMenu) && activeInvoiceForMenu.ettn && !['cancelled', 'iptal', 'iptal edildi'].includes((activeInvoiceForMenu.status || '').toLowerCase()) && (
            <div className="py-1 border-t border-slate-100">
              <button
                type="button"
                disabled={dispatchingMpInvoiceId === activeInvoiceForMenu.id}
                onClick={() => {
                  const inv = activeInvoiceForMenu;
                  setOpenActionMenuId(null);
                  setActiveInvoiceForMenu(null);
                  setMenuPos(null);
                  handleDispatchMarketplaceInvoice(inv);
                }}
                className="w-full px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {dispatchingMpInvoiceId === activeInvoiceForMenu.id ? (
                  <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin shrink-0" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                )}
                <span>
                  {activeInvoiceForMenu.marketplace_invoice_status === 'sent'
                    ? (isTr ? "Pazaryerine Tekrar Yükle" : "Re-upload to Marketplace")
                    : activeInvoiceForMenu.marketplace_invoice_status === 'failed'
                    ? (isTr ? "Pazaryerine Tekrar Gönder" : "Retry Marketplace Upload")
                    : (isTr ? "Pazaryerine Fatura Yükle" : "Upload Invoice to Marketplace")}
                </span>
              </button>
            </div>
          )}

          {!isViewer && activeInvoiceForMenu.invoice_type === 'marketplace' && handleMarketplaceShip && (
            <div className="py-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const inv = activeInvoiceForMenu;
                  setOpenActionMenuId(null);
                  setActiveInvoiceForMenu(null);
                  setMenuPos(null);
                  handleMarketplaceShip(inv);
                }}
                className="w-full px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{isTr ? "Kargo Bildirimi Yap" : "Marketplace Ship"}</span>
              </button>
            </div>
          )}

          {/* Edit & Delete */}
          {!isViewer && (
            <div className="py-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const id = activeInvoiceForMenu.id;
                  setOpenActionMenuId(null);
                  setActiveInvoiceForMenu(null);
                  setMenuPos(null);
                  handleEdit(id);
                }}
                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{isTr ? "Faturayı Düzenle" : "Edit Invoice"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const id = activeInvoiceForMenu.id;
                  setOpenActionMenuId(null);
                  setActiveInvoiceForMenu(null);
                  setMenuPos(null);
                  handleDelete(id);
                }}
                className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>{isTr ? "Faturayı Sil" : "Delete Invoice"}</span>
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
