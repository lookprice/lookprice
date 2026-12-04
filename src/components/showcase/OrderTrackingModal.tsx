import React, { useState, useEffect } from "react";
import {
  X,
  Search,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  MapPin,
  XCircle,
  Copy,
  ExternalLink,
  UserCheck,
  Landmark,
} from "lucide-react";
import { api } from "../../services/api";
import { useVisitorCurrency } from "../../services/currencyService";
import { resolveOrderStatusMeta, getCarrierTrackingUrl } from "../../utils/orderStatusUtils";

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
  lang: string;
  initialOrderNumber?: string;
  onOpenLogin?: () => void;
}

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  isOpen,
  onClose,
  store,
  lang,
  initialOrderNumber = "",
  onOpenLogin,
}) => {
  const isTr = lang === "tr";
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderData, setOrderData] = useState<any | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (initialOrderNumber) {
      setOrderNumber(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    store?.currency_rates || store?.branding?.currency_rates
  );

  if (!isOpen) return null;

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !contact.trim()) {
      setError(
        isTr
          ? "Lütfen sipariş numaranızı ve telefon/e-posta bilginizi girin."
          : "Please enter your order number and phone or email."
      );
      return;
    }

    setLoading(true);
    setError(null);
    setOrderData(null);

    try {
      const res = await api.trackPublicOrder({
        storeId: store?.id,
        orderNumber: orderNumber.trim(),
        contact: contact.trim(),
      });
      if (res.error) {
        setError(res.error);
      } else if (res.order) {
        setOrderData(res.order);
      }
    } catch (err: any) {
      setError(
        err?.message ||
          (isTr
            ? "Sipariş sorgulanırken bir hata oluştu."
            : "Failed to track order.")
      );
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = orderData
    ? resolveOrderStatusMeta(orderData.status, orderData.paymentMethod, orderData.paymentReceiptStatus)
    : null;
  const activeStep = statusMeta ? statusMeta.stepIndex : 0;
  const resolvedCarrier = orderData?.shippingCarrier || orderData?.shippingCompany || "";
  const carrierTrackingUrl = orderData
    ? getCarrierTrackingUrl(resolvedCarrier, orderData.trackingNumber)
    : null;

  const steps = [
    {
      label: isTr ? "Sipariş Alındı" : "Order Received",
      icon: Clock,
    },
    {
      label: isTr ? "Hazırlanıyor" : "Preparing",
      icon: Package,
    },
    {
      label: isTr ? "Kargoya Verildi" : "Shipped",
      icon: Truck,
    },
    {
      label: isTr ? "Teslim Edildi" : "Delivered",
      icon: CheckCircle2,
    },
  ];

  const handleCopyTracking = async () => {
    if (!orderData?.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(String(orderData.trackingNumber));
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight text-white uppercase">
                {isTr ? "Sipariş & Kargo Takibi" : "Order & Shipment Tracking"}
              </h3>
              <p className="text-[11px] text-slate-300">
                {isTr
                  ? "Sipariş, havale onayı, iptal ve kargo durumunu anlık sorgulayın"
                  : "Track order status, receipt approval, and shipment in real time"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <form onSubmit={handleTrack} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  {isTr ? "Sipariş veya Fatura No" : "Order or Invoice No"}
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder={isTr ? "Örn: 2583 veya #2583" : "e.g. 2583"}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  {isTr ? "Telefon veya E-Posta" : "Phone or Email"}
                </label>
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={isTr ? "05XX... veya ad@mail.com" : "Phone or email used"}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{isTr ? "Siparişimi Sorgula" : "Track My Order"}</span>
            </button>
          </form>

          {onOpenLogin && (
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <UserCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  {isTr
                    ? "Sipariş numaranızı unuttunuz mu? Telefon ve şifrenizle tüm siparişlerinizi görün."
                    : "Forgot your order number? Sign in with phone & password to view all orders."}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
              >
                {isTr ? "Giriş Yap →" : "Sign In →"}
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {orderData && statusMeta && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3 gap-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {isTr ? "Sipariş No" : "Order No"}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {orderData.orderNumber}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${statusMeta.badgeClass}`}>
                      {isTr ? statusMeta.labelTr : statusMeta.labelEn}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {isTr ? "Toplam Tutar" : "Total Amount"}
                  </span>
                  <div className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                    {formatConvertedPrice(orderData.totalAmount, orderData.currency)}
                  </div>
                </div>
              </div>

              {/* Cancelled / Payment Failed Dedicated Banners OR Active 4-Step Timeline */}
              {statusMeta.isCancelled ? (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-rose-900 dark:text-rose-200">
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-black uppercase tracking-wider text-rose-800 dark:text-rose-300">
                      {isTr ? "Sipariş İptal Edildi" : "Order Cancelled"}
                    </p>
                    <p className="font-medium leading-relaxed">
                      {orderData.cancellationReason
                        ? `${isTr ? "İptal Nedeni:" : "Reason:"} ${orderData.cancellationReason}`
                        : isTr
                        ? "Bu sipariş mağaza tarafından iptal edilmiştir. Detaylar için mağaza ile iletişime geçebilirsiniz."
                        : "This order has been cancelled. Please contact the store for details."}
                    </p>
                  </div>
                </div>
              ) : statusMeta.isPaymentFailed ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-amber-950 dark:text-amber-200">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {isTr ? "Sepet Ödemesi Tamamlanmadı" : "Payment Not Completed"}
                    </p>
                    <p className="font-medium leading-relaxed">
                      {isTr
                        ? "Kart/banka güvenlik onayı tamamlanmadığı için bu işlem aktif siparişe dönüşmemiştir. Dilerseniz sepetinizden yeni bir sipariş oluşturabilirsiniz."
                        : "Payment verification was not completed so this checkout did not convert into an active order."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {orderData.paymentMethod === "bank_transfer" && statusMeta.isAwaitingPayment && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                      <Landmark className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        {isTr ? statusMeta.labelTr : statusMeta.labelEn}
                        {orderData.selectedBankAccountName ? ` (${orderData.selectedBankAccountName})` : ""}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {steps.map((step, idx) => {
                      const Icon = step.icon;
                      const done = idx <= activeStep;
                      return (
                        <div
                          key={idx}
                          className={`flex flex-col items-center text-center p-2 rounded-xl border ${
                            done
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                          }`}
                        >
                          <Icon className="w-4 h-4 mb-1" />
                          <span className="text-[10px] font-bold leading-tight">
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cargo & Delivery Details */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">
                    {isTr ? "Alıcı:" : "Recipient:"}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {orderData.customerName}
                  </span>
                </div>
                {resolvedCarrier && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">
                      {isTr ? "Kargo Firması:" : "Carrier:"}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {resolvedCarrier}
                    </span>
                  </div>
                )}
                {orderData.trackingNumber && (
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 font-medium">
                      {isTr ? "Kargo Takip Kodu:" : "Tracking Code:"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                        {orderData.trackingNumber}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTracking}
                        className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 cursor-pointer"
                        title={isTr ? "Kopyala" : "Copy"}
                      >
                        {copiedCode ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      {carrierTrackingUrl && (
                        <a
                          href={carrierTrackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold"
                        >
                          <span>{isTr ? "Kargoda Sorgula" : "Track"}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {orderData.customerAddress && (
                  <div className="flex items-start gap-1.5 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      {orderData.customerAddress}
                      {orderData.customerCity ? ` / ${orderData.customerCity}` : ""}
                    </span>
                  </div>
                )}
              </div>

              {/* Order Items */}
              {Array.isArray(orderData.items) && orderData.items.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {isTr ? "Sipariş Kalemleri" : "Order Items"}
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                    {orderData.items.map((item: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-2">
                          {item.quantity || 1}x {item.name || item.title || "Ürün"}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white shrink-0">
                          {formatConvertedPrice(
                            (Number(item.price) || 0) * (Number(item.quantity) || 1),
                            orderData.currency
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

