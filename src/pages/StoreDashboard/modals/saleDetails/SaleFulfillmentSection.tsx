import React from "react";
import {
  Truck,
  Loader2,
  MessageCircle,
  Copy,
  Save,
  ExternalLink,
  Utensils
} from "lucide-react";
import { toast } from "sonner";
import { CARGO_CARRIERS } from "../../../../utils/orderStatusUtils";

interface SaleFulfillmentSectionProps {
  lang: string;
  isHoreca: boolean;
  isRetail: boolean;
  isPosSale: boolean;
  isPaymentFailedOrUnpaid: boolean;
  statusMeta: { badgeClass: string; labelTr: string; labelEn: string };
  fulfillmentStatus: string;
  setFulfillmentStatus: (status: string) => void;
  shippingCarrier: string;
  setShippingCarrier: (carrier: string) => void;
  trackingNumber: string;
  setTrackingNumber: (num: string) => void;
  cancellationReason: string;
  setCancellationReason: (reason: string) => void;
  savingFulfillment: boolean;
  onSaveFulfillment: () => void;
  waHorecaHref: string | null;
  waHorecaNotificationText: string;
  waNotificationHref: string | null;
  waNotificationText: string;
  liveCarrierTrackUrl: string | null;
}

export const SaleFulfillmentSection: React.FC<SaleFulfillmentSectionProps> = ({
  lang,
  isHoreca,
  isRetail,
  isPosSale,
  isPaymentFailedOrUnpaid,
  statusMeta,
  fulfillmentStatus,
  setFulfillmentStatus,
  shippingCarrier,
  setShippingCarrier,
  trackingNumber,
  setTrackingNumber,
  cancellationReason,
  setCancellationReason,
  savingFulfillment,
  onSaveFulfillment,
  waHorecaHref,
  waHorecaNotificationText,
  waNotificationHref,
  waNotificationText,
  liveCarrierTrackUrl
}) => {
  if (isHoreca) {
    /* HorecaLP / Restaurant Hospitality Process (Zero Cargo, Native Kitchen/Bar & Service Workflow) */
    return (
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
              onClick={onSaveFulfillment}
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
    );
  }

  if (isRetail && !isPosSale) {
    /* Retail / shopLP Cargo & Order Process Management */
    return (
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
              onClick={onSaveFulfillment}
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
    );
  }

  return null;
};
