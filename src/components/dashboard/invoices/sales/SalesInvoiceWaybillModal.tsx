import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Truck, 
  Save, 
  Send, 
  RefreshCw, 
  Printer, 
  User, 
  CreditCard, 
  Calendar, 
  Clock, 
  FileText,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  ArrowUp,
  ArrowDown,
  ArrowLeft
} from 'lucide-react';
import { AutocompleteSelect } from '../../../AutocompleteSelect';

interface SalesInvoiceWaybillModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
  isTr: boolean;
  storeId?: number;
  branding?: any;
  onRefresh: (updatedPatch?: any) => void;
}

export const SalesInvoiceWaybillModal: React.FC<SalesInvoiceWaybillModalProps> = ({
  isOpen,
  onClose,
  invoice,
  isTr,
  storeId,
  branding,
  onRefresh
}) => {
  const [driverName, setDriverName] = useState('');
  const [driverSurname, setDriverSurname] = useState('');
  const [driverVkn, setDriverVkn] = useState('11111111111');
  const [plateNumber, setPlateNumber] = useState('');
  const [trailerPlate, setTrailerPlate] = useState('');
  const [actualDate, setActualDate] = useState('');
  const [actualTime, setActualTime] = useState('');
  const [prefix, setPrefix] = useState('IRS');
  
  // Cargo shipping fields
  const [isCargoShipment, setIsCargoShipment] = useState(false);
  const [carrierName, setCarrierName] = useState('Aras Kargo');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [deliveryTerm, setDeliveryTerm] = useState('CFR');
  const [transportMode, setTransportMode] = useState('1');

  // Fleet drivers & vehicles for selection / automatic carryover
  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'err'; text: string } | null>(null);
  const [viewHtml, setViewHtml] = useState(false);
  const [viewPreview, setViewPreview] = useState(false);
  const [iframeHtml, setIframeHtml] = useState('');
  const [iframeLoading, setIframeLoading] = useState(false);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const effectiveStoreId = Number(storeId || invoice?.store_id || branding?.id || 0) || undefined;

  const getAuthHeaders = (withJson = false): Record<string, string> => {
    const token = localStorage.getItem('token');
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const buildStoreQuery = () => (effectiveStoreId ? `?storeId=${effectiveStoreId}` : '');

  const splitDriverFullName = (fullName: string) => {
    const clean = (fullName || '').trim();
    if (!clean) return { first: '', last: '' };
    const parts = clean.split(/\s+/);
    if (parts.length > 1) {
      const last = parts.pop() || '';
      return { first: parts.join(' '), last };
    }
    return { first: clean, last: '' };
  };

  useEffect(() => {
    if (!isOpen || !invoice) return;

    const initialDriverName = (invoice.waybill_driver_name || '').trim();
    const initialDriverSurname = (invoice.waybill_driver_surname || '').trim();
    const initialDriverVkn = (invoice.waybill_driver_vkn || '').trim();
    const initialPlate = (invoice.waybill_plate_number || '').trim();
    const configuredPrefix = (invoice.waybill_prefix || branding?.einvoice_settings?.ewaybill_prefix || 'IRS')
      .toUpperCase()
      .substring(0, 3);

    setDriverName(initialDriverName);
    setDriverSurname(initialDriverSurname);
    setDriverVkn(initialDriverVkn || '11111111111');
    setPlateNumber(initialPlate);
    setTrailerPlate(invoice.waybill_trailer_plate || '');
    
    setIsCargoShipment(!!invoice.waybill_is_cargo_shipment);
    setCarrierName(invoice.waybill_carrier_name || 'Aras Kargo');
    setTrackingNumber(invoice.waybill_tracking_number || '');
    setDeliveryTerm(invoice.waybill_delivery_term || 'CFR');
    setTransportMode(invoice.waybill_transport_mode || '1');

    if (invoice.waybill_actual_date) {
      try {
        setActualDate(new Date(invoice.waybill_actual_date).toISOString().split('T')[0]);
      } catch {
        setActualDate(new Date().toISOString().split('T')[0]);
      }
    } else {
      setActualDate(new Date().toISOString().split('T')[0]);
    }
    
    setActualTime(invoice.waybill_actual_time || new Date().toTimeString().split(' ')[0].substring(0, 5));
    setPrefix(configuredPrefix);
    setStatusMessage(null);
    setViewHtml(false);
    setViewPreview(false);
    setIframeHtml('');

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/einvoice/waybill/defaults${buildStoreQuery()}`, {
          headers: getAuthHeaders(false)
        });
        if (!res.ok || cancelled) return;
        const defs = await res.json();
        if (cancelled) return;

        const fetchedDrivers = Array.isArray(defs.drivers) ? defs.drivers : [];
        const fetchedVehicles = Array.isArray(defs.vehicles) ? defs.vehicles : [];
        const fetchedAssignments = Array.isArray(defs.assignments) ? defs.assignments : [];

        setDrivers(fetchedDrivers);
        setVehicles(fetchedVehicles);
        setAssignments(fetchedAssignments);

        if (!invoice.waybill_prefix && defs.defaultPrefix) {
          setPrefix(String(defs.defaultPrefix).toUpperCase().substring(0, 3));
        }

        // Carry over driver info if empty on the invoice draft
        if (!initialDriverName) {
          const lastDriverName = (defs.lastUsed?.driver_name || '').trim();
          const lastDriverSurname = (defs.lastUsed?.driver_surname || '').trim();
          const lastDriverVkn = (defs.lastUsed?.driver_vkn || '').trim();

          if (lastDriverName) {
            setDriverName(lastDriverName);
            setDriverSurname(lastDriverSurname);
            if (lastDriverVkn) setDriverVkn(lastDriverVkn);
          } else if (fetchedDrivers.length > 0) {
            const activeDriver = fetchedDrivers.find((d: any) => d.status === 'active') || fetchedDrivers[0];
            if (activeDriver) {
              const { first, last } = splitDriverFullName(activeDriver.name || '');
              setDriverName(first);
              setDriverSurname(last);
              const dId = String(activeDriver.national_id || activeDriver.vkn_tckn || activeDriver.tc_no || '').trim();
              if (dId) setDriverVkn(dId);
            }
          }
        }

        // Carry over vehicle plate if empty on the invoice draft
        if (!initialPlate) {
          const lastPlate = (defs.lastUsed?.plate_number || '').trim();
          const lastTrailer = (defs.lastUsed?.trailer_plate || '').trim();
          if (lastPlate) {
            setPlateNumber(lastPlate);
            if (lastTrailer && !invoice.waybill_trailer_plate) setTrailerPlate(lastTrailer);
          } else if (fetchedAssignments.length > 0 && fetchedAssignments[0]?.vehicle_plate) {
            setPlateNumber(fetchedAssignments[0].vehicle_plate);
          } else if (fetchedVehicles.length > 0) {
            const activeVehicle = fetchedVehicles.find((v: any) => v.status === 'active') || fetchedVehicles[0];
            if (activeVehicle?.plate || activeVehicle?.plate_number) {
              setPlateNumber(activeVehicle.plate || activeVehicle.plate_number);
            }
          }
        }
      } catch (err) {
        console.warn('Could not load waybill defaults:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, invoice?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !invoice) return null;

  const scrollBodyTo = (pos: 'top' | 'bottom') => {
    if ((viewHtml || viewPreview) && iframeRef.current?.contentWindow) {
      const win = iframeRef.current.contentWindow;
      win.scrollTo({
        top: pos === 'top' ? 0 : win.document.documentElement.scrollHeight || 9999,
        behavior: 'smooth'
      });
      return;
    }
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTo({
        top: pos === 'top' ? 0 : bodyScrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  const handlePrintIframe = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    }
  };

  const getCurrentWaybillPayload = () => ({
    storeId: effectiveStoreId,
    driverName,
    driverSurname,
    driverVkn,
    plateNumber,
    trailerPlate,
    actualDate,
    actualTime,
    prefix,
    isCargoShipment,
    carrierName,
    trackingNumber,
    deliveryTerm,
    transportMode
  });

  const handleSaveDraft = async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/einvoice/waybill/save/${invoice.id}${buildStoreQuery()}`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(getCurrentWaybillPayload())
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Beklenmeyen hata.");
      
      setStatusMessage({ type: 'success', text: isTr ? "İrsaliye sevk ve taşıyıcı detayları taslak olarak kaydedildi." : "Waybill draft details saved successfully." });
      onRefresh({
        waybill_driver_name: driverName,
        waybill_driver_surname: driverSurname,
        waybill_driver_vkn: driverVkn,
        waybill_plate_number: plateNumber,
        waybill_trailer_plate: trailerPlate,
        waybill_actual_date: actualDate,
        waybill_actual_time: actualTime,
        waybill_prefix: prefix,
        waybill_is_cargo_shipment: isCargoShipment,
        waybill_carrier_name: carrierName,
        waybill_tracking_number: trackingNumber,
        waybill_delivery_term: deliveryTerm,
        waybill_transport_mode: transportMode
      });
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSendToGIB = async () => {
    if (!isCargoShipment && !plateNumber.trim()) {
      setStatusMessage({ 
        type: 'err', 
        text: isTr ? "GİB kuralları gereği Araç Plaka Numarası doldurulması zorunludur." : "Vehicle Plate Number is strictly required." 
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/einvoice/waybill/send/${invoice.id}${buildStoreQuery()}`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(getCurrentWaybillPayload())
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gönderim başarısız.");

      setStatusMessage({ 
        type: 'success', 
        text: isTr 
          ? `E-İrsaliye başarıyla oluşturuldu ve MySoft üzerinden iletildi. Numara: ${data.waybillNumber}` 
          : `E-Waybill successfully issued. Number: ${data.waybillNumber}` 
      });
      onRefresh({
        waybill_number: data.waybillNumber,
        waybill_ettn: data.ettn,
        waybill_status: 'SUCCESS',
        waybill_driver_name: driverName,
        waybill_driver_surname: driverSurname,
        waybill_driver_vkn: driverVkn,
        waybill_plate_number: plateNumber,
        waybill_trailer_plate: trailerPlate,
        waybill_actual_date: actualDate,
        waybill_actual_time: actualTime,
        waybill_prefix: prefix,
        waybill_is_cargo_shipment: isCargoShipment,
        waybill_carrier_name: carrierName,
        waybill_tracking_number: trackingNumber,
        waybill_delivery_term: deliveryTerm,
        waybill_transport_mode: transportMode
      });
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/einvoice/waybill/status/${invoice.id}${buildStoreQuery()}`, {
        headers: getAuthHeaders(false)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sorgulama başarısız.");

      setStatusMessage({
        type: 'success',
        text: isTr 
          ? `GİB Servis Durumu: ${data.status} - Açıklama: ${data.message}` 
          : `GİB Status: ${data.status} (${data.message})`
      });
      onRefresh({ waybill_status: String(data.status || '').toUpperCase() });
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const loadAuthenticatedHtml = async (mode: 'preview' | 'official') => {
    if (mode === 'preview' && viewPreview) {
      setViewPreview(false);
      setIframeHtml('');
      return;
    }
    if (mode === 'official' && viewHtml) {
      setViewHtml(false);
      setIframeHtml('');
      return;
    }

    setIframeLoading(true);
    setStatusMessage(null);
    try {
      if (mode === 'preview') {
        // Save current fields silently before previewing so preview matches screen inputs
        await fetch(`/api/einvoice/waybill/save/${invoice.id}${buildStoreQuery()}`, {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify(getCurrentWaybillPayload())
        }).catch(() => {});
      }

      const url = mode === 'preview'
        ? `/api/einvoice/waybill/preview-html/${invoice.id}${buildStoreQuery()}`
        : `/api/einvoice/waybill/html/${invoice.id}${buildStoreQuery()}`;

      const res = await fetch(url, { headers: getAuthHeaders(false) });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || (isTr ? 'Belge görseli yüklenemedi.' : 'Failed to load document preview.'));
      }
      const htmlText = await res.text();
      setIframeHtml(htmlText);
      setViewPreview(mode === 'preview');
      setViewHtml(mode === 'official');
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err.message });
    } finally {
      setIframeLoading(false);
    }
  };

  const handleSelectDriver = (item: any) => {
    if (!item) {
      setDriverName('');
      setDriverSurname('');
      setDriverVkn('11111111111');
      return;
    }
    const rawDriver = item.raw || item;
    const { first, last } = splitDriverFullName(rawDriver.name || '');
    setDriverName(first);
    setDriverSurname(last);
    const idVal = String(rawDriver.national_id || rawDriver.vkn_tckn || rawDriver.tc_no || '').trim();
    if (idVal) setDriverVkn(idVal);

    // If vehicle plate is empty, check assigned vehicle for this driver
    if (!plateNumber.trim() && assignments.length > 0) {
      const assigned = assignments.find((a: any) => Number(a.driver_id) === Number(rawDriver.id) && a.vehicle_plate);
      if (assigned?.vehicle_plate) {
        setPlateNumber(assigned.vehicle_plate);
      }
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white rounded-none sm:rounded-2xl border-0 sm:border border-slate-200 shadow-2xl w-full h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden transition-all duration-200 ${
          viewHtml || viewPreview ? 'max-w-6xl sm:h-[88dvh]' : 'max-w-3xl'
        }`}
      >
        {/* Modal Header (Always Fixed at Top) */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 bg-gradient-to-r from-slate-900 to-indigo-950 flex items-center justify-between gap-2 text-white shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <Truck className="h-5 w-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-sans font-semibold text-sm sm:text-base tracking-tight text-white truncate">
                {viewHtml
                  ? isTr
                    ? 'GİB e-İrsaliye Resmi Belge Görseli'
                    : 'Official e-Waybill Document'
                  : viewPreview
                  ? isTr
                    ? 'GİB e-İrsaliye Canlı Taslak Önizleme'
                    : 'Live e-Waybill Draft Preview'
                  : isTr
                  ? 'Sevk İrsaliyesi Oluştur / e-İrsaliye Yönetimi'
                  : 'Create Waybill / e-Waybill Module'}
              </h3>
              <h4 className="text-[11px] text-indigo-200/90 font-medium tracking-wider uppercase truncate">
                {isTr
                  ? `Fatura No: #${invoice.invoice_number || invoice.id}${invoice.waybill_number ? ` • İrsaliye: ${invoice.waybill_number}` : ''}`
                  : `Invoice No: #${invoice.invoice_number || invoice.id}`}
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Dynamic Top / Bottom Quick Scroll Navigation */}
            <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-white/15">
              <button
                type="button"
                onClick={() => scrollBodyTo('top')}
                className="px-2 py-1 rounded-md hover:bg-white/15 text-white text-[11px] font-medium flex items-center gap-1 transition cursor-pointer"
                title={isTr ? 'En Üste Çık' : 'Scroll to Top'}
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{isTr ? 'Üst' : 'Top'}</span>
              </button>
              <button
                type="button"
                onClick={() => scrollBodyTo('bottom')}
                className="px-2 py-1 rounded-md hover:bg-white/15 text-white text-[11px] font-medium flex items-center gap-1 transition cursor-pointer"
                title={isTr ? 'En Alta İn' : 'Scroll to Bottom'}
              >
                <ArrowDown className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{isTr ? 'Alt' : 'Bottom'}</span>
              </button>
            </div>

            {(viewHtml || viewPreview) && (
              <>
                <button
                  type="button"
                  onClick={handlePrintIframe}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isTr ? 'Yazdır / PDF' : 'Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewHtml(false);
                    setViewPreview(false);
                    setIframeHtml('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{isTr ? 'Forma Dön' : 'Back to Form'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
              title={isTr ? 'Pencereyi Kapat (ESC)' : 'Close (ESC)'}
            >
              <X className="h-4 w-4" />
              <span>{isTr ? 'Kapat' : 'Close'}</span>
            </button>
          </div>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`px-4 sm:px-6 py-2.5 border-b flex items-start gap-2.5 shrink-0 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                : 'bg-rose-50 border-rose-100 text-rose-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs font-medium font-sans flex-1">{statusMessage.text}</div>
          </div>
        )}

        {/* Main Scrollable Body */}
        {viewHtml || viewPreview ? (
          <div ref={bodyScrollRef} className="flex-1 min-h-0 p-3 sm:p-4 bg-slate-100 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-inner flex items-center justify-center">
              {iframeLoading ? (
                <div className="flex flex-col items-center gap-2 text-slate-600">
                  <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                  <span className="text-xs font-medium">{isTr ? 'Belge yükleniyor...' : 'Loading document...'}</span>
                </div>
              ) : (
                <iframe
                  ref={iframeRef}
                  srcDoc={iframeHtml}
                  className="w-full h-full border-0"
                  title="Waybill HTML representation"
                />
              )}
            </div>
          </div>
        ) : (
          <div ref={bodyScrollRef} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
            {/* Context Invoice Banner */}
            <div className="bg-slate-50/80 rounded-2xl border border-slate-100 p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'Müşteri / Cari' : 'Customer'}</span>
                <span className="text-xs font-medium text-slate-700 truncate block">
                  {invoice.customer_name || invoice.company_title || '-'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'Vergi / TCKN' : 'Tax Registration'}</span>
                <span className="text-xs font-mono font-medium text-indigo-600">
                  {invoice.resolved_tax_number || invoice.tax_number || 'Tanımsız / Girilmemiş'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'Fatura Toplamı' : 'Grand Total'}</span>
                <span className="text-xs font-medium text-slate-900">
                  {Number(invoice.grand_total || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {invoice.currency}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">{isTr ? 'İrsaliye Durumu' : 'Waybill State'}</span>
                <span className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded text-[9px] font-medium tracking-widest uppercase border ${
                  invoice.waybill_status === 'SUCCESS' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                  invoice.waybill_status === 'QUEUED' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                  invoice.waybill_status === 'ERROR' ? 'border-rose-200 bg-rose-50 text-rose-700' :
                  'border-slate-200 bg-slate-50 text-slate-700'
                }`}>
                  {invoice.waybill_status || 'DRAFT / TASLAK'}
                </span>
              </div>
            </div>

            {/* Form Fields split */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h4 className="text-xs font-medium text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Truck className="h-4 w-4 text-slate-500" />
                  {isTr ? 'Taşıyıcı ve Sevk Araç Detayları (GİB Zorunlu Sektörel Alanlar)' : 'Carrier Logistics Details'}
                </h4>
                
                {/* Cargo Toggle */}
                <label className="inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={isCargoShipment}
                    onChange={(e) => setIsCargoShipment(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="relative w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-100 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  <span className="ms-2 text-xs font-medium text-slate-700">{isTr ? 'Kargo / Kurye ile Gönderim' : 'Cargo Shipment'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {isCargoShipment ? (
                  <>
                    {/* Cargo Carrier */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Kargo Firması' : 'Carrier'}
                      </label>
                      <input 
                        type="text"
                        value={carrierName}
                        onChange={(e) => setCarrierName(e.target.value)}
                        placeholder="Örn: Aras Kargo"
                        className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Tracking Number */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Kargo Takip No / Desi' : 'Tracking Number'}
                      </label>
                      <input 
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Örn: 1234567890"
                        className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Transport Mode */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Taşıma Türü' : 'Transport Mode'}
                      </label>
                      <select
                        value={transportMode}
                        onChange={(e) => setTransportMode(e.target.value)}
                        className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="5">{isTr ? '5 - Posta / Kargo' : '5 - Postal/Cargo'}</option>
                        <option value="1">{isTr ? '1 - Karayolu Taşımacılığı' : '1 - Road Transport'}</option>
                      </select>
                    </div>

                    {/* Delivery Term */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Teslim Şekli (Incoterm)' : 'Delivery Term'}
                      </label>
                      <select
                        value={deliveryTerm}
                        onChange={(e) => setDeliveryTerm(e.target.value)}
                        className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="CFR">CFR</option>
                        <option value="CIF">CIF</option>
                        <option value="EXW">EXW</option>
                        <option value="FOB">FOB</option>
                        <option value="CPT">CPT</option>
                        <option value="CIP">CIP</option>
                        <option value="DAT">DAT</option>
                        <option value="DAP">DAP</option>
                        <option value="DDP">DDP</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Driver Name (with Fleet Autocomplete) */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Sürücü Adı (Seçin / Yazın)' : 'Driver Name'}
                      </label>
                      {drivers.length > 0 ? (
                        <AutocompleteSelect
                          items={drivers.map(d => ({
                            id: `drv_${d.id}`,
                            value: `drv_${d.id}`,
                            label: d.name || '',
                            secondary_info: d.national_id || d.phone || '',
                            raw: d
                          }))}
                          value={driverName}
                          onSearchChange={setDriverName}
                          onSelect={handleSelectDriver}
                          displayField="label"
                          secondaryField="secondary_info"
                          type="customer"
                          placeholder="Örn: Ahmet"
                          lang={isTr ? 'tr' : 'en'}
                        />
                      ) : (
                        <input 
                          type="text"
                          value={driverName}
                          onChange={(e) => setDriverName(e.target.value)}
                          placeholder="Örn: Ahmet"
                          className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      )}
                    </div>

                    {/* Driver Surname */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Sürücü Soyadı' : 'Driver Surname'}
                      </label>
                      <input 
                        type="text"
                        value={driverSurname}
                        onChange={(e) => setDriverSurname(e.target.value)}
                        placeholder="Örn: Yılmaz"
                        className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Driver VKN / TCKN */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Sürücü TCKN / VKN' : 'Driver ID Number'}
                      </label>
                      <input 
                        type="text"
                        maxLength={11}
                        value={driverVkn}
                        onChange={(e) => setDriverVkn(e.target.value)}
                        placeholder="11111111111"
                        className="w-full text-xs font-mono font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Vehicle Plate Number (with Fleet Autocomplete) */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Çekici Araç Plakası *' : 'Vehicle Plate Number *'}
                        <span className="text-red-500 font-medium">*</span>
                      </label>
                      {vehicles.length > 0 ? (
                        <AutocompleteSelect
                          items={vehicles.map(v => ({
                            id: `veh_${v.id}`,
                            value: `veh_${v.id}`,
                            label: v.plate || v.plate_number || '',
                            secondary_info: [v.brand, v.model].filter(Boolean).join(' '),
                            raw: v
                          }))}
                          value={plateNumber}
                          onSearchChange={(val) => setPlateNumber(val.toUpperCase())}
                          onSelect={(item) => {
                            if (item) {
                              setPlateNumber((item.raw?.plate || item.raw?.plate_number || item.label || '').toUpperCase());
                            } else {
                              setPlateNumber('');
                            }
                          }}
                          displayField="label"
                          secondaryField="secondary_info"
                          type="company"
                          placeholder="Örn: 34ABC123"
                          lang={isTr ? 'tr' : 'en'}
                        />
                      ) : (
                        <input 
                          type="text"
                          value={plateNumber}
                          onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                          placeholder="Örn: 34ABC123"
                          className="w-full text-xs font-mono font-medium uppercase tracking-wider bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      )}
                    </div>

                    {/* Trailer / Dorse Plate */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-slate-400" />
                        {isTr ? 'Dorse / Treyler Plakası' : 'Trailer Plate Number'}
                      </label>
                      <input 
                        type="text"
                        value={trailerPlate}
                        onChange={(e) => setTrailerPlate(e.target.value.toUpperCase())}
                        placeholder="Örn: 34XYZ987"
                        className="w-full text-xs font-mono font-medium uppercase tracking-wider bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </>
                )}

                {/* Prefix */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400" />
                    {isTr ? 'İrsaliye Ön Eki' : 'Waybill Prefix'}
                  </label>
                  <input 
                    type="text"
                    maxLength={3}
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                    placeholder="IRS"
                    className="w-28 text-xs font-mono font-medium uppercase bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Shipping Date */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {isTr ? 'Fiili Sevk Tarihi' : 'Actual Shipping Date'}
                  </label>
                  <input 
                    type="date"
                    value={actualDate}
                    onChange={(e) => setActualDate(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Shipping Time */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {isTr ? 'Fiili Sevk Saati' : 'Actual Shipping Time'}
                  </label>
                  <input 
                    type="time"
                    value={actualTime}
                    onChange={(e) => setActualTime(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 transition-all outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

              </div>
            </div>

            {/* Help guidelines */}
            <div className="bg-indigo-50/50 rounded-2xl border border-indigo-100/50 p-4 text-[11px] text-indigo-950 font-medium flex gap-3">
              <HelpCircle className="h-5 w-5 text-indigo-600 shrink-0" />
              <div>
                <p className="font-medium mb-0.5">{isTr ? 'GİB ve Şematron Gereksinimleri:' : 'GİB Schematron Compliance guidelines:'}</p>
                <p>{isTr 
                  ? 'Fiili Sevk Tarihi girilmediği takdirde fatura tarihi geçerli sayılır. Sürücü kimlik numarası girilmezse varsayılan olarak "11111111111" atanacaktır. Araç çekici plakası girilmesi yasal bir zorunluluktur.'
                  : 'Vehicle plate number is mandatory. Driver national ID can fallback to "11111111111" if left unfilled.'
                }</p>
              </div>
            </div>

          </div>
        )}

        {/* Modal Footer Controls (Always Fixed at Bottom) */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-2 justify-between items-center shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              <X className="h-4 w-4 text-slate-500" />
              {isTr ? 'Kapat' : 'Close'}
            </button>

            {!invoice.waybill_ettn && (
              <button 
                type="button"
                disabled={loading || iframeLoading}
                onClick={() => loadAuthenticatedHtml('preview')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 border rounded-xl text-xs font-medium transition-all shadow-sm disabled:opacity-50 cursor-pointer ${
                  viewPreview ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Printer className="h-4 w-4" />
                {viewPreview ? (isTr ? 'Önizlemeyi Kapat' : 'Hide Preview') : (isTr ? 'Canlı Önizleme (Taslak)' : 'Live Preview')}
              </button>
            )}

            {invoice.waybill_ettn && (
              <button 
                type="button"
                disabled={loading || iframeLoading}
                onClick={() => loadAuthenticatedHtml('official')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 border rounded-xl text-xs font-medium transition-all shadow-sm disabled:opacity-50 cursor-pointer ${
                  viewHtml ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Printer className="h-4 w-4" />
                {viewHtml ? (isTr ? 'Belgeyi Gizle' : 'Hide Document') : (isTr ? 'Resmi İrsaliye Görseli' : 'View Official Document')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(!viewHtml && !viewPreview) && (
              <button 
                type="button"
                disabled={loading}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4 text-slate-500" />
                {isTr ? 'Taslak Kaydet' : 'Save Draft'}
              </button>
            )}

            {invoice.waybill_number && (
              <button 
                type="button"
                disabled={loading}
                onClick={handleCheckStatus}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium rounded-xl transition-all shadow-md shadow-amber-500/10 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {isTr ? 'Durum Sorgula' : 'Check Status'}
              </button>
            )}

            {!viewHtml && (
              <button 
                type="button"
                disabled={loading}
                onClick={handleSendToGIB}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white text-xs font-medium rounded-xl transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isTr ? 'Resmi İrsaliye Gönder' : 'Issue Official Waybill'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
