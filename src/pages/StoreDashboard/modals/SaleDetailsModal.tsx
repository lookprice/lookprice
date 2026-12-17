import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X, Printer, AlertCircle, Gift } from "lucide-react";
import { toast } from "sonner";
import ShippingSlip from "../../../components/ShippingSlip";
import { api } from "../../../services/api";
import { formatDateTR } from "../../../utils/formatUtils";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { extractReceiptBrandingOptions, printThermalReceipt } from "../../../utils/thermalPrinter";
import {
  getCarrierTrackingUrl,
  resolveOrderStatusMeta,
  normalizeWhatsAppPhone,
  buildOrderStatusWhatsAppMessage
} from "../../../utils/orderStatusUtils";
import {
  BankTransferVerificationPanel,
  isSafeReceiptDataUrl
} from "./saleDetails/BankTransferVerificationPanel";
import { SaleFulfillmentSection } from "./saleDetails/SaleFulfillmentSection";
import { SaleDetailsFooterActions } from "./saleDetails/SaleDetailsFooterActions";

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

  const waHorecaNotificationText = (() => {
    const custName = selectedSale?.customer_name && selectedSale?.customer_name !== "Hızlı Satış" ? selectedSale.customer_name : '';
    const storeTitle = branding?.store_name || branding?.name || 'Restoranımız';
    const orderId = selectedSale?.id || '';
    const statusTr = statusMeta?.labelTr || 'İşleme Alındı';
    const tableName = selectedSale.restaurant_table_name || selectedSale.table_name;
    const roomName = selectedSale.hotel_room_name || selectedSale.room_number;
    const locationInfo = tableName ? ` (${tableName})` : (roomName ? ` (${roomName})` : '');
    return `Sayın ${custName || 'Misafirimiz'},\n\n${storeTitle} siparişiniz${locationInfo} güncellendi: *${statusTr}*.\n\nSipariş / Adisyon No: #${orderId}\n\nAfiyet olsun!`;
  })();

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

  const modalNode = (
    <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="bg-white rounded-none sm:rounded-3xl shadow-2xl w-full max-w-2xl h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="px-3 py-2.5 sm:px-5 sm:py-3.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3.5 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate">
              {isHoreca
                ? (lang === 'tr' ? 'Adisyon & Restoran Siparişi' : 'Restaurant Order & Bill Details')
                : (isPosSale ? (lang === 'tr' ? 'Satış Fişi Detayı' : 'POS Receipt Details') : t.saleDetails)}
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-300 font-medium uppercase tracking-wider mt-0.5 truncate">
              #{selectedSale.id} • {formatDateTR(selectedSale.created_at)} • {
                isHoreca
                  ? (selectedSale.restaurant_table_name || selectedSale.table_name ? `Masa: ${selectedSale.restaurant_table_name || selectedSale.table_name}` : (selectedSale.hotel_room_name || selectedSale.room_number ? `Oda: ${selectedSale.hotel_room_name || selectedSale.room_number}` : (lang === 'tr' ? 'Restoran Adisyonu' : 'Hospitality Bill')))
                  : (isPosSale ? (lang === 'tr' ? 'Hızlı POS Satış Fişi' : 'POS Receipt') : (lang === 'tr' ? 'Sipariş' : 'Order'))
              }
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button type="button" onClick={handleHeaderPrint} className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors cursor-pointer" title={isHoreca ? (lang === 'tr' ? 'Termal Fiş / Adisyon Yazdır' : 'Print Thermal Receipt') : (t.print || "Yazdır")}>
              <Printer className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setShowSaleDetailsModal(false)} className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 shadow-xs">
              <X className="h-4 w-4 shrink-0" />
              <span>{lang === 'tr' ? 'Kapat' : 'Close'}</span>
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 p-3 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto overscroll-contain">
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
            <BankTransferVerificationPanel
              selectedSale={selectedSale}
              lang={lang}
              effectiveBankName={effectiveBankName}
              effectiveReceiptStatus={effectiveReceiptStatus}
              safeReceiptUrl={safeReceiptUrl}
              isPdfReceipt={isPdfReceipt}
              previewReceiptOpen={previewReceiptOpen}
              setPreviewReceiptOpen={setPreviewReceiptOpen}
              bankAccounts={bankAccounts}
              loadingBanks={loadingBanks}
              chosenBankAccountId={chosenBankAccountId}
              setChosenBankAccountId={setChosenBankAccountId}
              submittingBankAction={submittingBankAction}
              onConfirmBankTransfer={handleConfirmBankTransfer}
              onRejectBankReceipt={handleRejectBankReceipt}
            />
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
          <SaleFulfillmentSection
            lang={lang}
            isHoreca={isHoreca}
            isRetail={isRetail}
            isPosSale={isPosSale}
            isPaymentFailedOrUnpaid={isPaymentFailedOrUnpaid}
            statusMeta={statusMeta}
            fulfillmentStatus={fulfillmentStatus}
            setFulfillmentStatus={setFulfillmentStatus}
            shippingCarrier={shippingCarrier}
            setShippingCarrier={setShippingCarrier}
            trackingNumber={trackingNumber}
            setTrackingNumber={setTrackingNumber}
            cancellationReason={cancellationReason}
            setCancellationReason={setCancellationReason}
            savingFulfillment={savingFulfillment}
            onSaveFulfillment={handleSaveFulfillment}
            waHorecaHref={waHorecaHref}
            waHorecaNotificationText={waHorecaNotificationText}
            waNotificationHref={waNotificationHref}
            waNotificationText={waNotificationText}
            liveCarrierTrackUrl={liveCarrierTrackUrl}
          />

          {/* Status Update Actions & Invoice Conversion Footer */}
          <SaleDetailsFooterActions
            selectedSale={selectedSale}
            lang={lang}
            isHoreca={isHoreca}
            isRetail={isRetail}
            isPortfolio={isPortfolio}
            isPosSale={isPosSale}
            isPaymentFailedOrUnpaid={isPaymentFailedOrUnpaid}
            isNonInvoiceableSale={isNonInvoiceableSale}
            effectiveStatus={effectiveStatus}
            shippingCarrier={shippingCarrier}
            trackingNumber={trackingNumber}
            setLocalSaleStatus={setLocalSaleStatus}
            setFulfillmentStatus={setFulfillmentStatus}
            handleSaleSuccess={handleSaleSuccess}
            handleThermalPrint={handleThermalPrint}
          />
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode;
};
