import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  X,
  Printer,
  AlertCircle,
  Gift,
  Clock,
  Truck,
  CheckCircle2,
  FileText,
  Landmark,
  Download,
  XCircle,
  Loader2,
  Eye,
  MessageCircle,
  Copy,
  Save,
  ExternalLink,
  Utensils
} from "lucide-react";
import { toast } from "sonner";
import ShippingSlip from "../../../components/ShippingSlip";
import { api } from "../../../services/api";
import { formatDateTR } from "../../../utils/formatUtils";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { extractReceiptBrandingOptions, printThermalReceipt } from "../../../utils/thermalPrinter";
import {
  CARGO_CARRIERS,
  getCarrierTrackingUrl,
  resolveOrderStatusMeta,
  normalizeWhatsAppPhone,
  buildOrderStatusWhatsAppMessage
} from "../../../utils/orderStatusUtils";

interface SaleDetailsModalProps {
  showSaleDetailsModal: boolean;
  setShowSaleDetailsModal: (show: boolean) => void;
  selectedSale: any;
  handlePrint: () => void;
  shippingSlipRef: React.RefObject<HTMLDivElement | null>;
  handleSaleSuccess?: (id?: number) => void;
  branding: any;
  translations: any;
  lang: string;
}

const isSafeReceiptDataUrl = (url: unknown): url is string => {
  if (typeof url !== "string") return false;
  return /^data:(image\/(jpeg|jpg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(url.trim());
};

const downloadSafeReceipt = (dataUrl: string, rawFileName?: string) => {
  if (!isSafeReceiptDataUrl(dataUrl)) return;
  try {
    const [header, b64] = dataUrl.split(",");
    const mimeMatch = header.match(/^data:([^;]+);base64$/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const ext = mime === "application/pdf" ? "pdf" : mime.split("/")[1] || "png";
    const safeName = (rawFileName || `dekont.${ext}`).replace(/[^a-zA-Z0-9._-]/g, "_");
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  } catch {
    // ignore malformed data
  }
};

export const SaleDetailsModal: React.FC<SaleDetailsModalProps> = ({
  showSaleDetailsModal,
  setShowSaleDetailsModal,
  selectedSale,
  handlePrint,
  shippingSlipRef,
  handleSaleSuccess,
  branding,
  translations: t,
  lang
}) => {
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(false);
  const [chosenBankAccountId, setChosenBankAccountId] = useState<number | "">("");
  const [submittingBankAction, setSubmittingBankAction] = useState(false);
  const [previewReceiptOpen, setPreviewReceiptOpen] = useState(false);
  const [localReceiptStatus, setLocalReceiptStatus] = useState<string | null>(null);
  const [localBankName, setLocalBankName] = useState<string | null>(null);
  const [localSaleStatus, setLocalSaleStatus] = useState<string | null>(null);
  const [fulfillmentStatus, setFulfillmentStatus] = useState<string>("pending");
  const [shippingCarrier, setShippingCarrier] = useState<string>("");
  const [trackingNumber, setTrackingNumber] = useState<string>("");
  const [cancellationReason, setCancellationReason] = useState<string>("");
  const [savingFulfillment, setSavingFulfillment] = useState(false);

  const isBankTransferSale =
    String(selectedSale?.payment_method || "").trim().toLowerCase() === "bank_transfer";
  const resolvedStoreId = selectedSale?.store_id || branding?.id;

  useEffect(() => {
    setLocalReceiptStatus(null);
    setLocalBankName(null);
    setLocalSaleStatus(null);
    setPreviewReceiptOpen(false);
    setFulfillmentStatus(String(selectedSale?.status || "pending"));
    setShippingCarrier(String(selectedSale?.shipping_carrier || selectedSale?.shipping_company || ""));
    setTrackingNumber(String(selectedSale?.tracking_number || ""));
    setCancellationReason(String(selectedSale?.cancellation_reason || selectedSale?.cancel_reason || ""));
    if (!showSaleDetailsModal || !selectedSale || !isBankTransferSale || !resolvedStoreId) {
      setBankAccounts([]);
      setChosenBankAccountId("");
      return;
    }

    let active = true;
    setLoadingBanks(true);
    api
      .getFinancialAccounts(resolvedStoreId)
      .then((list) => {
        if (!active) return;
        const banks = (Array.isArray(list) ? list : []).filter((a: any) => {
          if (a?.account_type !== "bank") return false;
          const lowerName = String(a?.account_name || "").toLowerCase();
          return (
            !lowerName.includes("hepsiburada") &&
            !lowerName.includes("trendyol") &&
            !lowerName.includes("n11") &&
            !lowerName.includes("amazon") &&
            !lowerName.includes("pazarama")
          );
        });
        setBankAccounts(banks);
        const existingId = Number(selectedSale.selected_bank_account_id);
        if (existingId && banks.some((b: any) => Number(b.id) === existingId)) {
          setChosenBankAccountId(existingId);
        } else if (banks.length > 0) {
          setChosenBankAccountId(Number(banks[0].id));
        } else {
          setChosenBankAccountId("");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBanks(false);
      });

    return () => {
      active = false;
    };
  }, [showSaleDetailsModal, selectedSale?.id, isBankTransferSale, resolvedStoreId]);

  if (!showSaleDetailsModal || !selectedSale) return null;

  const isPosSale = (selectedSale.notes?.toLowerCase() || '').includes('hızlı pos') || selectedSale.customer_name === 'Hızlı Satış';
  const effectiveStatus = localSaleStatus || selectedSale.status;
  const normalizedStatus = String(effectiveStatus || '').trim().toLowerCase();
  const isPaymentFailedOrUnpaid = normalizedStatus === 'payment_failed' || normalizedStatus === 'checkout_initiated';
  const isCancelledSale = normalizedStatus === 'cancelled' || normalizedStatus === 'iptal' || normalizedStatus === 'canceled';
  const isNonInvoiceableSale = isCancelledSale || isPaymentFailedOrUnpaid;
  const effectiveReceiptStatus = localReceiptStatus || selectedSale.payment_receipt_status || (selectedSale.payment_receipt_url ? "uploaded" : "none");
  const effectiveBankName = localBankName || selectedSale.selected_bank_account_name || "";
  const safeReceiptUrl = isSafeReceiptDataUrl(selectedSale.payment_receipt_url)
    ? selectedSale.payment_receipt_url.trim()
    : null;
  const isPdfReceipt = Boolean(safeReceiptUrl && safeReceiptUrl.startsWith("data:application/pdf"));

  const handleConfirmBankTransfer = async () => {
    if (bankAccounts.length > 0 && !chosenBankAccountId) {
      toast.error(
        lang === "tr"
          ? "Lütfen ödemenin geldiği banka hesabını seçin."
          : "Please select the receiving bank account."
      );
      return;
    }
    setSubmittingBankAction(true);
    try {
      const resp = await api.confirmBankTransferSale(
        selectedSale.id,
        { bankAccountId: chosenBankAccountId ? Number(chosenBankAccountId) : null },
        resolvedStoreId
      );
      if (resp?.error) throw new Error(resp.error);
      setLocalReceiptStatus("verified");
      setLocalSaleStatus("completed");
      if (resp?.selectedBankAccountName) {
        setLocalBankName(resp.selectedBankAccountName);
      }
      toast.success(
        resp?.selectedBankAccountName
          ? (lang === "tr"
              ? `Ödeme onaylandı ve "${resp.selectedBankAccountName}" hesabına işlendi.`
              : `Payment verified and booked to "${resp.selectedBankAccountName}".`)
          : (lang === "tr" ? "Banka havalesi onaylandı ve sipariş tamamlandı." : "Bank transfer confirmed.")
      );
      if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
    } catch (e: any) {
      toast.error(e?.message || (lang === "tr" ? "Onay işlemi başarısız oldu." : "Confirmation failed."));
    } finally {
      setSubmittingBankAction(false);
    }
  };

  const handleRejectBankReceipt = async () => {
    setSubmittingBankAction(true);
    try {
      const resp = await api.rejectBankTransferReceipt(selectedSale.id, resolvedStoreId);
      if (resp?.error) throw new Error(resp.error);
      setLocalReceiptStatus("rejected");
      setLocalSaleStatus("pending");
      toast.info(lang === "tr" ? "Dekont reddedildi ve sipariş beklemede statüsüne alındı." : "Receipt rejected.");
      if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
    } catch (e: any) {
      toast.error(e?.message || (lang === "tr" ? "İşlem başarısız oldu." : "Action failed."));
    } finally {
      setSubmittingBankAction(false);
    }
  };

  const handleSaveFulfillment = async () => {
    setSavingFulfillment(true);
    try {
      const nextStatus =
        trackingNumber.trim() && (fulfillmentStatus === "pending" || fulfillmentStatus === "processing" || fulfillmentStatus === "preparing")
          ? "shipped"
          : fulfillmentStatus;
      const resp = await api.updateSaleStatus(
        selectedSale.id,
        {
          status: nextStatus,
          shippingCarrier: shippingCarrier.trim() || undefined,
          trackingNumber: trackingNumber.trim() || undefined,
          cancellationReason: nextStatus === "cancelled" ? (cancellationReason.trim() || undefined) : undefined,
        },
        resolvedStoreId
      );
      if (resp?.error) throw new Error(resp.error);
      setLocalSaleStatus(nextStatus);
      setFulfillmentStatus(nextStatus);
      toast.success(
        lang === "tr"
          ? "Sipariş durumu ve kargo bilgileri kaydedildi. Müşteri takip ekranı anında güncellendi."
          : "Order status and shipping details saved."
      );
      if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
    } catch (e: any) {
      toast.error(e?.message || (lang === "tr" ? "Sipariş bilgileri güncellenemedi." : "Failed to update order."));
    } finally {
      setSavingFulfillment(false);
    }
  };

  const statusMeta = resolveOrderStatusMeta(effectiveStatus, selectedSale.payment_method, effectiveReceiptStatus);
  const domainId = resolveDomainId(branding || selectedSale);
  const isHoreca = 
    domainId === "HORECA" || 
    domainId === "HOTEL" || 
    branding?.store_type === 'cafe_restaurant' || 
    branding?.store_type === 'restaurant' || 
    branding?.store_type === 'cafe' || 
    branding?.store_type === 'horeca' || 
    branding?.store_type === 'horecalp' ||
    branding?.page_layout_settings?.sector === 'cafe_restaurant' ||
    Boolean(branding?.hotel_module_enabled) ||
    Boolean(selectedSale?.restaurant_table_id) ||
    Boolean(selectedSale?.hotel_room_id);
  const isPortfolio = 
    domainId === "REAL_ESTATE" || 
    domainId === "AUTOMOTIVE" || 
    domainId === "DEVELOPER_PROJECT" ||
    branding?.store_type === 'real_estate' ||
    branding?.store_type === 'motor_vehicle' ||
    branding?.store_type === 'automotive' ||
    branding?.page_layout_settings?.sector === 'real_estate' ||
    branding?.page_layout_settings?.sector === 'automotive';
  const isRetail = !isHoreca && !isPortfolio;

  const handleThermalPrint = () => {
    try {
      const baseOptions = extractReceiptBrandingOptions(branding);
      const saleItems = Array.isArray(selectedSale?.items) ? selectedSale.items : [];
      const formattedItems = saleItems.map((item: any) => ({
        name: item.product_name || item.name || 'Ürün',
        quantity: Number(item.quantity || 1),
        price: Number(item.unit_price || item.price || 0),
        note: item.notes || item.item_notes || undefined,
      }));
      const tableName = selectedSale.restaurant_table_name || selectedSale.table_name || (selectedSale.restaurant_table_id ? `Masa ${selectedSale.restaurant_table_id}` : undefined);
      const roomName = selectedSale.hotel_room_name || selectedSale.room_number || (selectedSale.hotel_room_id ? `Oda ${selectedSale.hotel_room_id}` : undefined);

      printThermalReceipt({
        ...baseOptions,
        title: tableName ? `MASA ADİSYONU (${tableName})` : (roomName ? `ODA SERVİSİ (${roomName})` : 'RESTORAN SATIŞ FİŞİ'),
        saleId: selectedSale.id,
        date: selectedSale.created_at ? formatDateTR(selectedSale.created_at) : undefined,
        items: formattedItems,
        totalAmount: Number(selectedSale.total_amount || selectedSale.total || 0),
        currency: selectedSale.currency?.slice(0, 3) || 'TRY',
        paymentMethod: selectedSale.payment_method === 'cash' ? 'Nakit' : (selectedSale.payment_method === 'credit_card' ? 'Kredi Kartı' : selectedSale.payment_method || 'Adisyon'),
        tableNo: tableName,
        waiterName: selectedSale.waiter_name || selectedSale.cashier_name || undefined,
        customerName: selectedSale.customer_name || undefined,
        notes: selectedSale.notes || undefined,
        isCafe: true,
      });
      toast.success(lang === 'tr' ? 'Termal adisyon / fiş yazdırma penceresi açıldı.' : 'Thermal receipt print dialog opened.');
    } catch (err: any) {
      toast.error(err?.message || (lang === 'tr' ? 'Yazdırma hatası.' : 'Print error.'));
    }
  };

  const handleHeaderPrint = () => {
    if (isHoreca) {
      handleThermalPrint();
    } else {
      handlePrint();
    }
  };

  const storeDisplayName =
    branding?.store_name ||
    branding?.name ||
    (lang === "tr" ? "Seçkin Mağaza" : "Store");
  const cleanCustomDomain = String(branding?.custom_domain || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  const storeBaseTrackUrl = cleanCustomDomain
    ? `https://${cleanCustomDomain}`
    : branding?.slug
    ? `https://lookprice.net/store/${branding.slug}`
    : "";
  const storeTrackingUrl = storeBaseTrackUrl ? `${storeBaseTrackUrl}?track=${selectedSale.id}` : undefined;
  const waCustomerPhone = normalizeWhatsAppPhone(selectedSale.customer_phone);

  const waHorecaNotificationText = React.useMemo(() => {
    const custName = selectedSale?.customer_name && selectedSale?.customer_name !== "Hızlı Satış" ? selectedSale.customer_name : '';
    const storeTitle = branding?.store_name || branding?.name || 'Restoranımız';
    const orderId = selectedSale?.id || '';
    const statusTr = statusMeta?.labelTr || 'İşleme Alındı';
    const tableName = selectedSale.restaurant_table_name || selectedSale.table_name;
    const roomName = selectedSale.hotel_room_name || selectedSale.room_number;
    const locationInfo = tableName ? ` (${tableName})` : (roomName ? ` (${roomName})` : '');
    return `Sayın ${custName || 'Misafirimiz'},\n\n${storeTitle} siparişiniz${locationInfo} güncellendi: *${statusTr}*.\n\nSipariş / Adisyon No: #${orderId}\n\nAfiyet olsun!`;
  }, [selectedSale, branding, statusMeta]);

  const waHorecaHref = waCustomerPhone
    ? `https://wa.me/${waCustomerPhone}?text=${encodeURIComponent(waHorecaNotificationText)}`
    : null;

  const waNotificationText = buildOrderStatusWhatsAppMessage({
    storeName: storeDisplayName,
    orderNumber: selectedSale.id,
    customerName: selectedSale.customer_name && selectedSale.customer_name !== "Hızlı Satış" ? selectedSale.customer_name : undefined,
    status: effectiveStatus,
    paymentMethod: selectedSale.payment_method,
    receiptStatus: effectiveReceiptStatus,
    carrier: shippingCarrier || selectedSale.shipping_carrier || selectedSale.shipping_company || undefined,
    trackingNumber: trackingNumber || selectedSale.tracking_number || undefined,
    cancellationReason: cancellationReason || selectedSale.cancellation_reason || selectedSale.cancel_reason || undefined,
    storeTrackingUrl,
  });
  const waNotificationHref = waCustomerPhone
    ? `https://wa.me/${waCustomerPhone}?text=${encodeURIComponent(waNotificationText)}`
    : null;
  const liveCarrierTrackUrl = getCarrierTrackingUrl(shippingCarrier, trackingNumber);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h3 className="text-xl font-medium text-gray-900">
              {isHoreca
                ? (lang === 'tr' ? 'Adisyon & Restoran Siparişi' : 'Restaurant Order & Bill Details')
                : (isPosSale ? (lang === 'tr' ? 'Satış Fişi Detayı' : 'POS Receipt Details') : t.saleDetails)}
            </h3>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-widest mt-1">
              #{selectedSale.id} • {formatDateTR(selectedSale.created_at)} • {
                isHoreca
                  ? (selectedSale.restaurant_table_name || selectedSale.table_name ? `Masa: ${selectedSale.restaurant_table_name || selectedSale.table_name}` : (selectedSale.hotel_room_name || selectedSale.room_number ? `Oda: ${selectedSale.hotel_room_name || selectedSale.room_number}` : (lang === 'tr' ? 'Restoran Adisyonu' : 'Hospitality Bill')))
                  : (isPosSale ? (lang === 'tr' ? 'Hızlı POS Satış Fişi' : 'POS Receipt') : (lang === 'tr' ? 'Sipariş' : 'Order'))
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleHeaderPrint} className="p-2 hover:bg-gray-200 rounded-full transition-colors cursor-pointer" title={isHoreca ? (lang === 'tr' ? 'Termal Fiş / Adisyon Yazdır' : 'Print Thermal Receipt') : (t.print || "Yazdır")}>
              <Printer className="h-5 w-5 text-gray-400" />
            </button>
            <button onClick={() => setShowSaleDetailsModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors cursor-pointer">
              <X className="h-5 w-5 text-gray-400" />
            </button>
          </div>
        </div>
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {!isHoreca && (
            <div style={{ display: 'none' }}>
              <ShippingSlip ref={shippingSlipRef} sale={selectedSale} store={branding} />
            </div>
          )}
          {isPaymentFailedOrUnpaid && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-950">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {lang === 'tr' ? 'Sepet Ödemesi Gerçekleşmedi' : 'Basket Payment Not Completed'}
                </p>
                <p className="text-xs font-medium text-amber-900">
                  {lang === 'tr'
                    ? 'Ödeme tamamlanmadığı için bu işlem siparişe dönüşmemiştir. Cari, kasa veya stok düşüşü uygulanmaz ve satış faturasına dönüştürülemez.'
                    : 'Payment was not completed so this checkout did not convert into an order. No stock, ledger, or invoice action is permitted.'}
                </p>
              </div>
            </div>
          )}
          {(isCancelledSale || selectedSale.cancellation_reason || selectedSale.cancel_reason) && !isPaymentFailedOrUnpaid && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-900">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-rose-700">
                  {lang === 'tr' ? 'İptal Edilmiş Satış' : 'Cancelled Sale'}
                </p>
                <p className="text-xs font-medium text-rose-900">
                  <span className="font-medium text-rose-600">{lang === 'tr' ? 'İptal Sebebi:' : 'Cancellation Reason:'} </span>
                  {selectedSale.cancellation_reason || selectedSale.cancel_reason || selectedSale.notes || (lang === 'tr' ? 'Neden belirtilmedi' : 'No reason provided')}
                </p>
              </div>
            </div>
          )}
          {(selectedSale.notes?.toLowerCase().includes('ikram') || selectedSale.notes?.toLowerCase().includes('i̇kram') || (selectedSale.items && selectedSale.items.some((i: any) => Number(i.unit_price) === 0 || i.product_name?.toLowerCase().includes('ikram') || i.note?.toLowerCase().includes('ikram')))) && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-emerald-900">
              <Gift className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                  {lang === 'tr' ? 'İkram Tanımlı Sipariş / Adisyon' : 'Complimentary (Treat) Order'}
                </p>
                <p className="text-xs font-medium text-emerald-900">
                  <span className="font-medium text-emerald-700">{lang === 'tr' ? 'İkram / Kişi / Kurum Bilgisi:' : 'Treat Recipient Note:'} </span>
                  {selectedSale.notes || (lang === 'tr' ? 'İkram olarak uygulandı' : 'Applied as complimentary')}
                </p>
              </div>
            </div>
          )}
          <div className="p-4 bg-indigo-600 rounded-2xl text-white">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-xs font-medium opacity-80 uppercase tracking-widest">{t.total?.toUpperCase() || 'TOTAL'}</span>
                {(() => {
                  const pm = (selectedSale.payment_method || '').trim();
                  const pmLower = pm.toLowerCase();
                  const notesLower = (selectedSale.notes || '').toLowerCase();
                  const sourceLower = (selectedSale.source || '').toLowerCase();

                  let channelName = pm || 'Nakit / POS';
                  let channelClass = 'bg-white/10 text-white border-white/20';

                  if (pmLower === 'bank_transfer') {
                    channelName = lang === 'tr' ? 'Banka Havalesi / EFT' : 'Bank Transfer';
                    channelClass = 'bg-emerald-500/25 text-emerald-100 border-emerald-300/40';
                  } else if (pmLower.includes('hepsiburada') || notesLower.includes('hepsiburada')) {
                    channelName = 'Hepsiburada';
                    channelClass = 'bg-amber-500/20 text-amber-200 border-amber-400/30';
                  } else if (pmLower.includes('n11') || notesLower.includes('n11')) {
                    channelName = 'N11';
                    channelClass = 'bg-red-500/20 text-red-200 border-red-400/30';
                  } else if (pmLower.includes('amazon') || notesLower.includes('amazon')) {
                    channelName = 'Amazon';
                    channelClass = 'bg-amber-600/20 text-amber-200 border-amber-500/30';
                  } else if (pmLower.includes('trendyol') || notesLower.includes('trendyol')) {
                    channelName = 'Trendyol';
                    channelClass = 'bg-orange-500/20 text-orange-200 border-orange-400/30';
                  } else if (pmLower.includes('pazarama') || notesLower.includes('pazarama')) {
                    channelName = 'Pazarama';
                    channelClass = 'bg-purple-500/20 text-purple-200 border-purple-400/30';
                  } else if (pmLower === 'iyzico' || pmLower === 'online' || pmLower === 'web' || sourceLower === 'web' || sourceLower === 'store' || notesLower.includes('web siparişi')) {
                    const dom = branding?.custom_domain 
                      ? branding.custom_domain.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '').toLowerCase()
                      : (branding?.slug ? (branding.slug.toLowerCase() === 'gap' ? 'gapbilisim.com' : branding.slug.toLowerCase() === 'medikalist' ? 'medikalist.net' : `${branding.slug.toLowerCase()}.lookprice.net`) : 'Web Satışı');
                    channelName = dom;
                    channelClass = 'bg-blue-500/20 text-blue-200 border-blue-400/30';
                  }

                  return (
                    <div className="mt-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium border ${channelClass}`}>
                        {channelName}
                      </span>
                    </div>
                  );
                })()}
              </div>
              <div className="text-right">
                {(() => {
                  const baseCurr = (selectedSale.base_currency || selectedSale.currency || 'TRY').slice(0, 3).toUpperCase();
                  const baseAmt = Number(selectedSale.original_total) > 0 ? Number(selectedSale.original_total) : Number(selectedSale.total_amount || 0);
                  const payCurr = (selectedSale.payment_currency || selectedSale.currency || baseCurr).slice(0, 3).toUpperCase();
                  const payAmt = Number(selectedSale.payment_amount) > 0 ? Number(selectedSale.payment_amount) : Number(selectedSale.total_amount || 0);
                  const hasDiffPay = payCurr !== baseCurr && payAmt > 0;
                  return (
                    <>
                      <span className="text-xl font-medium block">
                        {baseAmt.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {baseCurr}
                      </span>
                      {hasDiffPay && (
                        <span className="text-[11px] font-semibold text-white/85 block mt-0.5 font-mono">
                          {lang === 'tr' ? 'Tahsilat:' : 'Paid:'} {payAmt.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {payCurr}
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Bank Transfer Receipt Verification & Multi-Bank Booking Panel */}
          {isBankTransferSale && !isNonInvoiceableSale && (
            <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-600 text-white">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      {lang === "tr" ? "Banka Havalesi & Dekont Kontrolü" : "Bank Transfer & Receipt Verification"}
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      {effectiveBankName
                        ? `${lang === "tr" ? "Seçili Banka:" : "Selected Bank:"} ${effectiveBankName}`
                        : lang === "tr"
                        ? "Dekontu kontrol edin ve tahsilatın geldiği banka hesabını seçerek onaylayın."
                        : "Inspect receipt and select the receiving bank account to confirm."}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide ${
                    effectiveReceiptStatus === "verified"
                      ? "bg-emerald-600 text-white"
                      : effectiveReceiptStatus === "uploaded"
                      ? "bg-amber-500 text-white"
                      : effectiveReceiptStatus === "rejected"
                      ? "bg-rose-600 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {effectiveReceiptStatus === "verified"
                    ? lang === "tr"
                      ? "Onaylandı & Kasaya İşlendi"
                      : "Verified & Booked"
                    : effectiveReceiptStatus === "uploaded"
                    ? lang === "tr"
                      ? "Dekont Yüklendi — Onay Bekliyor"
                      : "Receipt Uploaded — Pending"
                    : effectiveReceiptStatus === "rejected"
                    ? lang === "tr"
                      ? "Dekont Reddedildi"
                      : "Receipt Rejected"
                    : lang === "tr"
                    ? "Dekont Bekleniyor"
                    : "Awaiting Receipt"}
                </span>
              </div>

              {/* Uploaded Receipt Preview */}
              {safeReceiptUrl ? (
                <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {isPdfReceipt ? (
                      <div className="w-12 h-12 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPreviewReceiptOpen(true)}
                        className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-50 cursor-pointer hover:opacity-90 transition-opacity"
                        title={lang === "tr" ? "Dekontu büyüt" : "Expand receipt"}
                      >
                        <img
                          src={safeReceiptUrl}
                          alt={selectedSale.payment_receipt_name || "Dekont"}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {selectedSale.payment_receipt_name || (lang === "tr" ? "Müşteri Ödeme Dekontu" : "Customer Receipt")}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {selectedSale.payment_receipt_uploaded_at
                          ? `${lang === "tr" ? "Yüklenme:" : "Uploaded:"} ${formatDateTR(selectedSale.payment_receipt_uploaded_at)}`
                          : lang === "tr"
                          ? "Müşteri tarafından yüklendi"
                          : "Uploaded by customer"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isPdfReceipt && (
                      <button
                        type="button"
                        onClick={() => setPreviewReceiptOpen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{lang === "tr" ? "İncele" : "View"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadSafeReceipt(safeReceiptUrl, selectedSale.payment_receipt_name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-black text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{lang === "tr" ? "İndir" : "Download"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white/80 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs text-slate-600">
                  {lang === "tr"
                    ? "Müşteri henüz dekont yüklemedi. Banka hesabınızda tutarı doğruladıysanız aşağıdan ilgili bankayı seçip ödemeyi manuel olarak da onaylayabilirsiniz."
                    : "Customer has not uploaded a receipt yet. If you verified the payment in your bank account, you can select the bank below and confirm manually."}
                </div>
              )}

              {/* Receiving Bank Account Selector (Operator chooses exact bank when multiple accounts exist) */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-slate-700 uppercase tracking-wider">
                  {lang === "tr"
                    ? "Tahsilatın Geldiği Banka Hesabı (Gelir & Gider / Kasalar)"
                    : "Receiving Bank Account (Finance & Vaults)"}
                </label>
                {loadingBanks ? (
                  <div className="text-xs text-slate-500 py-1.5">
                    {lang === "tr" ? "Banka hesapları yükleniyor..." : "Loading bank accounts..."}
                  </div>
                ) : bankAccounts.length > 0 ? (
                  <select
                    value={chosenBankAccountId}
                    onChange={(e) => setChosenBankAccountId(e.target.value ? Number(e.target.value) : "")}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    {bankAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        [{String(acc.currency || "TRY").toUpperCase()}]{" "}
                        {acc.bank_name ? `${acc.bank_name} — ${acc.account_name}` : acc.account_name}
                        {acc.account_number ? ` (${acc.account_number})` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                    {lang === "tr"
                      ? "Gelir & Gider / Kasalar modülünde henüz tanımlı banka hesabı bulunmuyor. Yine de siparişi onaylayabilirsiniz; banka hesabı eklediğinizde tahsilat otomatik o hesaba işlenir."
                      : "No bank accounts defined in Finance & Vaults yet. You can still confirm the order."}
                  </p>
                )}
              </div>

              {/* Operator Confirm / Reject Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={submittingBankAction}
                  onClick={handleConfirmBankTransfer}
                  className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black tracking-wide flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {submittingBankAction ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {effectiveReceiptStatus === "verified"
                      ? lang === "tr"
                        ? "Seçili Bankaya Güncelle / Yeniden İşle"
                        : "Update Receiving Bank"
                      : bankAccounts.length > 0
                      ? lang === "tr"
                        ? "Ödemeyi Onayla & Banka Hesabına İşle"
                        : "Verify Payment & Book to Bank"
                      : lang === "tr"
                      ? "Ödemeyi Onayla & Siparişi Tamamla"
                      : "Verify & Complete Order"}
                  </span>
                </button>

                {effectiveReceiptStatus === "uploaded" && (
                  <button
                    type="button"
                    disabled={submittingBankAction}
                    onClick={handleRejectBankReceipt}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{lang === "tr" ? "Dekontu Reddet" : "Reject Receipt"}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Fullscreen Image Lightbox for Receipt */}
          {previewReceiptOpen && safeReceiptUrl && !isPdfReceipt && (
            <div
              className="fixed inset-0 z-[140] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setPreviewReceiptOpen(false)}
            >
              <div
                className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                  <span className="text-xs font-bold truncate">
                    {selectedSale.payment_receipt_name || (lang === "tr" ? "Ödeme Dekontu" : "Payment Receipt")}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadSafeReceipt(safeReceiptUrl, selectedSale.payment_receipt_name)}
                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{lang === "tr" ? "İndir" : "Download"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewReceiptOpen(false)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
                  <img
                    src={safeReceiptUrl}
                    alt={selectedSale.payment_receipt_name || "Dekont"}
                    className="max-w-full max-h-[68vh] object-contain rounded-lg shadow-md bg-white"
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* Display items */}
          <div className="space-y-4">
            {(selectedSale.items || []).map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between items-center p-3 border border-gray-100 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.product_name}</p>
                  <p className="text-xs text-gray-500">{item.quantity} x {Number(item.unit_price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {selectedSale.currency?.slice(0, 3)}</p>
                </div>
                <p className="text-sm font-semibold text-gray-900">{Number(item.total_price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {selectedSale.currency?.slice(0, 3)}</p>
              </div>
            ))}
          </div>
        
          {/* Sector-Isolated Fulfillment / Order Process Management */}
          {isHoreca ? (
            /* HorecaLP / Restaurant Hospitality Process (Zero Cargo, Native Kitchen/Bar & Service Workflow) */
            <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-900 text-white">
                    <Utensils className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      {lang === "tr" ? "Sipariş & Servis Süreci" : "Order & Service Process"}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {lang === "tr"
                        ? "Mutfak / bar hazırlık durumu ve servis aşaması."
                        : "Kitchen/bar preparation and table service status."}
                    </p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black border ${statusMeta.badgeClass}`}>
                  {lang === "tr" ? statusMeta.labelTr : statusMeta.labelEn}
                </span>
              </div>

              {!isPaymentFailedOrUnpaid && (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      {lang === "tr" ? "Servis / Adisyon Durumu" : "Service Status"}
                    </label>
                    <select
                      value={fulfillmentStatus}
                      onChange={(e) => setFulfillmentStatus(e.target.value)}
                      className="w-48 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-amber-500"
                    >
                      <option value="pending">{lang === "tr" ? "Sipariş Alındı" : "Order Received"}</option>
                      <option value="processing">{lang === "tr" ? "Hazırlanıyor (Mutfak/Bar)" : "Preparing"}</option>
                      <option value="delivered">{lang === "tr" ? "Servis Edildi / Teslim Edildi" : "Served"}</option>
                      <option value="completed">{lang === "tr" ? "Tamamlandı (Hesap Kapatıldı)" : "Completed"}</option>
                      <option value="cancelled">{lang === "tr" ? "İptal Edildi" : "Cancelled"}</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={savingFulfillment}
                    onClick={handleSaveFulfillment}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {savingFulfillment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{lang === "tr" ? "Durumu Kaydet" : "Save Status"}</span>
                  </button>
                </div>
              )}

              {!isPaymentFailedOrUnpaid && fulfillmentStatus === "cancelled" && (
                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-rose-600 uppercase tracking-wider">
                    {lang === "tr" ? "İptal Nedeni" : "Cancellation Reason"}
                  </label>
                  <input
                    type="text"
                    value={cancellationReason}
                    onChange={(e) => setCancellationReason(e.target.value)}
                    placeholder={lang === "tr" ? "Örn: Misafir iptali / Ürün tükendi" : "e.g. Guest cancelled / Out of stock"}
                    className="w-full px-3 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:border-rose-500"
                  />
                </div>
              )}

              {/* One-Click WhatsApp Guest Notification (Hospitality) */}
              <div className="pt-2 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {waHorecaHref ? (
                    <a
                      href={waHorecaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{lang === "tr" ? "Misafire WhatsApp'tan Bildir" : "Notify Guest via WhatsApp"}</span>
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lang === "tr" ? "Misafir telefon numarası kayıtlı değil." : "No guest phone on file."}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(waHorecaNotificationText);
                        toast.success(lang === "tr" ? "Bildirim mesajı kopyalandı." : "Notification text copied.");
                      } catch {
                        toast.error(lang === "tr" ? "Kopyalanamadı." : "Copy failed.");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === "tr" ? "Mesajı Kopyala" : "Copy Message"}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : isRetail && !isPosSale ? (
            /* Retail / shopLP Cargo & Order Process Management */
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-slate-900 text-white">
                    <Truck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      {lang === "tr" ? "Sipariş Süreci, Kargo & WhatsApp Bildirimi" : "Fulfillment, Shipping & WhatsApp Notify"}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {lang === "tr"
                        ? "Durum ve kargo bilgileri müşteri hesabına ve web sipariş takibine anlık yansır."
                        : "Status and cargo updates sync immediately with customer order tracking."}
                    </p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black border ${statusMeta.badgeClass}`}>
                  {lang === "tr" ? statusMeta.labelTr : statusMeta.labelEn}
                </span>
              </div>

              {!isPaymentFailedOrUnpaid && (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      {lang === "tr" ? "Sipariş Durumu" : "Order Status"}
                    </label>
                    <select
                      value={fulfillmentStatus}
                      onChange={(e) => setFulfillmentStatus(e.target.value)}
                      className="w-40 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
                    >
                      <option value="pending">{lang === "tr" ? "Sipariş Alındı" : "Order Received"}</option>
                      <option value="processing">{lang === "tr" ? "Hazırlanıyor" : "Preparing"}</option>
                      <option value="shipped">{lang === "tr" ? "Kargoya Verildi" : "Shipped"}</option>
                      <option value="delivered">{lang === "tr" ? "Teslim Edildi" : "Delivered"}</option>
                      <option value="completed">{lang === "tr" ? "Tamamlandı" : "Completed"}</option>
                      <option value="cancelled">{lang === "tr" ? "İptal Edildi" : "Cancelled"}</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      {lang === "tr" ? "Kargo Firması" : "Cargo Carrier"}
                    </label>
                    <select
                      value={shippingCarrier}
                      onChange={(e) => setShippingCarrier(e.target.value)}
                      className="w-44 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
                    >
                      <option value="">{lang === "tr" ? "— Seçiniz —" : "— Select —"}</option>
                      {CARGO_CARRIERS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      {lang === "tr" ? "Kargo Takip No" : "Tracking No"}
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder={lang === "tr" ? "Örn: 9012345678" : "Tracking code"}
                      className="w-44 sm:w-48 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingFulfillment}
                    onClick={handleSaveFulfillment}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {savingFulfillment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{lang === "tr" ? "Kaydet" : "Save"}</span>
                  </button>
                </div>
              )}

              {!isPaymentFailedOrUnpaid && fulfillmentStatus === "cancelled" && (
                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-rose-600 uppercase tracking-wider">
                    {lang === "tr" ? "İptal Nedeni (Müşteriye Gösterilir)" : "Cancellation Reason (Visible to Customer)"}
                  </label>
                  <input
                    type="text"
                    value={cancellationReason}
                    onChange={(e) => setCancellationReason(e.target.value)}
                    placeholder={lang === "tr" ? "Örn: Müşteri talebi / Stok tükendi" : "e.g. Customer request / Out of stock"}
                    className="w-full px-3 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:border-rose-500"
                  />
                </div>
              )}

              {/* One-Click WhatsApp Customer Notify & Copy Bar */}
              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {waNotificationHref ? (
                    <a
                      href={waNotificationHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{lang === "tr" ? "Müşteriye WhatsApp'tan Bildir" : "Notify Customer via WhatsApp"}</span>
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lang === "tr" ? "Müşteri telefon numarası kayıtlı değil." : "No customer phone on file."}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(waNotificationText);
                        toast.success(lang === "tr" ? "Bildirim mesajı kopyalandı." : "Notification text copied.");
                      } catch {
                        toast.error(lang === "tr" ? "Kopyalanamadı." : "Copy failed.");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === "tr" ? "Mesajı Kopyala" : "Copy Message"}</span>
                  </button>
                </div>

                {liveCarrierTrackUrl && (
                  <a
                    href={liveCarrierTrackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    <span>{lang === "tr" ? "Kargo Sorgula" : "Carrier Link"}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ) : null}

          {/* Status Update Actions & Invoice Conversion Footer */}
          <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* HORECA Action Buttons */}
              {isHoreca && (
                <>
                  {!isNonInvoiceableSale && ['pending'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.prepareSale(selectedSale.id, selectedSale.store_id);
                          setLocalSaleStatus('processing');
                          setFulfillmentStatus('processing');
                          toast.success(lang === 'tr' ? 'Sipariş hazırlanıyor olarak işaretlendi.' : 'Marked as preparing.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Hazırlanıyor Olarak İşaretle' : 'Mark as Preparing'}
                    </button>
                  )}
                  {!isNonInvoiceableSale && ['pending', 'processing', 'preparing'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.deliverSale(selectedSale.id, selectedSale.store_id);
                          setLocalSaleStatus('delivered');
                          setFulfillmentStatus('delivered');
                          toast.success(lang === 'tr' ? 'Servis edildi olarak güncellendi.' : 'Marked as served.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-blue-100 text-blue-800 hover:bg-blue-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Utensils className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Servis Edildi Yap' : 'Mark as Served'}
                    </button>
                  )}
                  {!isNonInvoiceableSale && ['pending', 'processing', 'preparing', 'delivered'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.updateSaleStatus(selectedSale.id, { status: 'completed' }, selectedSale.store_id);
                          setLocalSaleStatus('completed');
                          setFulfillmentStatus('completed');
                          toast.success(lang === 'tr' ? 'Sipariş / adisyon tamamlandı olarak kapatıldı.' : 'Order closed as completed.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Hesabı / Siparişi Tamamla' : 'Complete Order'}
                    </button>
                  )}
                </>
              )}

              {/* RETAIL (shopLP) Action Buttons */}
              {isRetail && (
                <>
                  {!isNonInvoiceableSale && ['pending', 'processing'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.prepareSale(selectedSale.id, selectedSale.store_id);
                          setLocalSaleStatus('processing');
                          setFulfillmentStatus('processing');
                          toast.success(lang === 'tr' ? 'Sipariş hazırlanıyor olarak işaretlendi.' : 'Marked as preparing.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Hazırlanıyor Olarak İşaretle' : 'Mark as Preparing'}
                    </button>
                  )}
                  {!isNonInvoiceableSale && ['pending', 'processing', 'preparing'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.updateSaleStatus(
                            selectedSale.id,
                            { status: 'shipped', shippingCarrier: shippingCarrier || undefined, trackingNumber: trackingNumber || undefined },
                            selectedSale.store_id
                          );
                          setLocalSaleStatus('shipped');
                          setFulfillmentStatus('shipped');
                          toast.success(lang === 'tr' ? 'Sipariş kargoya verildi olarak güncellendi.' : 'Marked as shipped.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-indigo-100 text-indigo-800 hover:bg-indigo-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Kargoya Verildi Yap' : 'Mark as Shipped'}
                    </button>
                  )}
                  {!isNonInvoiceableSale && ['pending', 'processing', 'preparing', 'shipped'].includes(effectiveStatus) && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.deliverSale(selectedSale.id, selectedSale.store_id);
                          setLocalSaleStatus('delivered');
                          setFulfillmentStatus('delivered');
                          toast.success(lang === 'tr' ? 'Sipariş teslim edildi olarak işaretlendi.' : 'Marked as delivered.');
                          if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                        } catch (e: any) { toast.error(e.message || "Hata"); }
                      }}
                      className="px-3 py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {lang === 'tr' ? 'Teslim Edildi Yap' : 'Mark as Delivered'}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Create Invoice Button or Sectoral Document Badge */}
            {isHoreca ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-amber-600" />
                  {lang === 'tr' ? 'Adisyon & Restoran Satış Fişi' : 'Restaurant Order Slip'}
                </span>
                <button
                  type="button"
                  onClick={handleThermalPrint}
                  className="px-3.5 py-1.5 bg-slate-900 text-white hover:bg-black text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>{lang === 'tr' ? 'Termal Fiş Yazdır' : 'Print Receipt'}</span>
                </button>
              </div>
            ) : isPortfolio ? (
              <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                {lang === 'tr' ? 'İlan / Portföy Satış Kaydı' : 'Portfolio Sale Record'}
              </span>
            ) : isNonInvoiceableSale ? (
              <button
                type="button"
                disabled
                title={
                  isPaymentFailedOrUnpaid
                    ? (lang === 'tr' ? 'Sepet ödemesi gerçekleşmediği için satış faturasına dönüştürülemez' : 'Cannot convert unpaid basket to invoice')
                    : (lang === 'tr' ? 'İptal edilmiş satış faturaya dönüştürülemez' : 'Cancelled sale cannot be converted to invoice')
                }
                className="px-4 py-2 bg-slate-200 text-slate-500 border border-slate-300 text-xs font-medium rounded-xl flex items-center gap-1.5 opacity-70 cursor-not-allowed select-none"
              >
                <FileText className="w-4 h-4 text-slate-400" />
                {lang === 'tr' ? 'Satış Faturasına Dönüştür' : 'Convert to Invoice'}
              </button>
            ) : !selectedSale.sales_invoice_id ? (
              isPosSale ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    {lang === 'tr' ? 'Kasa / POS Satış Fişi' : 'Cash Register POS Slip'}
                  </span>
                  <button 
                    onClick={async () => {
                      try {
                        const res = await api.createSaleInvoice(selectedSale.id, selectedSale.store_id);
                        if (res.error) throw new Error(res.error);
                        toast.success(lang === 'tr' ? 'Satış faturası başarıyla oluşturuldu.' : 'Invoice created successfully.');
                        if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                      } catch (e: any) { toast.error(e.message || "Hata"); }
                    }}
                    className="px-3 py-1.5 bg-slate-900 text-white hover:bg-black text-[11px] font-medium rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    {lang === 'tr' ? 'Faturaya Dönüştür' : 'Convert to Invoice'}
                  </button>
                </div>
              ) : (
                <button 
                  onClick={async () => {
                    try {
                      const res = await api.createSaleInvoice(selectedSale.id, selectedSale.store_id);
                      if (res.error) throw new Error(res.error);
                      toast.success(lang === 'tr' ? 'Satış faturası başarıyla oluşturuldu.' : 'Invoice created successfully.');
                      if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                    } catch (e: any) { toast.error(e.message || "Hata"); }
                  }}
                  className="px-4 py-2 bg-slate-900 text-white hover:bg-black text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  {lang === 'tr' ? 'Satış Faturasına Dönüştür' : 'Convert to Invoice'}
                </button>
              )
            ) : (
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                {lang === 'tr' ? 'Faturalandı:' : 'Invoiced:'} #{selectedSale.sales_invoice_number}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
