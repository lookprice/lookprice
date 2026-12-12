import React from "react";
import {
  Printer,
  Clock,
  Truck,
  CheckCircle2,
  FileText,
  Utensils
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../../services/api";

interface SaleDetailsFooterActionsProps {
  selectedSale: any;
  lang: string;
  isHoreca: boolean;
  isRetail: boolean;
  isPortfolio: boolean;
  isPosSale: boolean;
  isPaymentFailedOrUnpaid: boolean;
  isNonInvoiceableSale: boolean;
  effectiveStatus: string;
  shippingCarrier: string;
  trackingNumber: string;
  setLocalSaleStatus: (status: string) => void;
  setFulfillmentStatus: (status: string) => void;
  handleSaleSuccess?: (id?: number) => void;
  handleThermalPrint: () => void;
}

export const SaleDetailsFooterActions: React.FC<SaleDetailsFooterActionsProps> = ({
  selectedSale,
  lang,
  isHoreca,
  isRetail,
  isPortfolio,
  isPosSale,
  isPaymentFailedOrUnpaid,
  isNonInvoiceableSale,
  effectiveStatus,
  shippingCarrier,
  trackingNumber,
  setLocalSaleStatus,
  setFulfillmentStatus,
  handleSaleSuccess,
  handleThermalPrint
}) => {
  return (
    <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* HORECA Action Buttons */}
        {isHoreca && (
          <>
            {!isNonInvoiceableSale && ["pending"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.prepareSale(selectedSale.id, selectedSale.store_id);
                    setLocalSaleStatus("processing");
                    setFulfillmentStatus("processing");
                    toast.success(lang === "tr" ? "Sipariş hazırlanıyor olarak işaretlendi." : "Marked as preparing.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                {lang === "tr" ? "Hazırlanıyor Olarak İşaretle" : "Mark as Preparing"}
              </button>
            )}
            {!isNonInvoiceableSale && ["pending", "processing", "preparing"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.deliverSale(selectedSale.id, selectedSale.store_id);
                    setLocalSaleStatus("delivered");
                    setFulfillmentStatus("delivered");
                    toast.success(lang === "tr" ? "Servis edildi olarak güncellendi." : "Marked as served.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-blue-100 text-blue-800 hover:bg-blue-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5" />
                {lang === "tr" ? "Servis Edildi Yap" : "Mark as Served"}
              </button>
            )}
            {!isNonInvoiceableSale && ["pending", "processing", "preparing", "delivered"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.updateSaleStatus(selectedSale.id, { status: "completed" }, selectedSale.store_id);
                    setLocalSaleStatus("completed");
                    setFulfillmentStatus("completed");
                    toast.success(lang === "tr" ? "Sipariş / adisyon tamamlandı olarak kapatıldı." : "Order closed as completed.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lang === "tr" ? "Hesabı / Siparişi Tamamla" : "Complete Order"}
              </button>
            )}
          </>
        )}

        {/* RETAIL (shopLP) Action Buttons */}
        {isRetail && (
          <>
            {!isNonInvoiceableSale && ["pending", "processing"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.prepareSale(selectedSale.id, selectedSale.store_id);
                    setLocalSaleStatus("processing");
                    setFulfillmentStatus("processing");
                    toast.success(lang === "tr" ? "Sipariş hazırlanıyor olarak işaretlendi." : "Marked as preparing.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                {lang === "tr" ? "Hazırlanıyor Olarak İşaretle" : "Mark as Preparing"}
              </button>
            )}
            {!isNonInvoiceableSale && ["pending", "processing", "preparing"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.updateSaleStatus(
                      selectedSale.id,
                      { status: "shipped", shippingCarrier: shippingCarrier || undefined, trackingNumber: trackingNumber || undefined },
                      selectedSale.store_id
                    );
                    setLocalSaleStatus("shipped");
                    setFulfillmentStatus("shipped");
                    toast.success(lang === "tr" ? "Sipariş kargoya verildi olarak güncellendi." : "Marked as shipped.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-indigo-100 text-indigo-800 hover:bg-indigo-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                {lang === "tr" ? "Kargoya Verildi Yap" : "Mark as Shipped"}
              </button>
            )}
            {!isNonInvoiceableSale && ["pending", "processing", "preparing", "shipped"].includes(effectiveStatus) && (
              <button
                onClick={async () => {
                  try {
                    await api.deliverSale(selectedSale.id, selectedSale.store_id);
                    setLocalSaleStatus("delivered");
                    setFulfillmentStatus("delivered");
                    toast.success(lang === "tr" ? "Sipariş teslim edildi olarak işaretlendi." : "Marked as delivered.");
                    if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                  } catch (e: any) { toast.error(e.message || "Hata"); }
                }}
                className="px-3 py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lang === "tr" ? "Teslim Edildi Yap" : "Mark as Delivered"}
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
            {lang === "tr" ? "Adisyon & Restoran Satış Fişi" : "Restaurant Order Slip"}
          </span>
          <button
            type="button"
            onClick={handleThermalPrint}
            className="px-3.5 py-1.5 bg-slate-900 text-white hover:bg-black text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span>{lang === "tr" ? "Termal Fiş Yazdır" : "Print Receipt"}</span>
          </button>
        </div>
      ) : isPortfolio ? (
        <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-slate-500" />
          {lang === "tr" ? "İlan / Portföy Satış Kaydı" : "Portfolio Sale Record"}
        </span>
      ) : isNonInvoiceableSale ? (
        <button
          type="button"
          disabled
          title={
            isPaymentFailedOrUnpaid
              ? (lang === "tr" ? "Sepet ödemesi gerçekleşmediği için satış faturasına dönüştürülemez" : "Cannot convert unpaid basket to invoice")
              : (lang === "tr" ? "İptal edilmiş satış faturaya dönüştürülemez" : "Cancelled sale cannot be converted to invoice")
          }
          className="px-4 py-2 bg-slate-200 text-slate-500 border border-slate-300 text-xs font-medium rounded-xl flex items-center gap-1.5 opacity-70 cursor-not-allowed select-none"
        >
          <FileText className="w-4 h-4 text-slate-400" />
          {lang === "tr" ? "Satış Faturasına Dönüştür" : "Convert to Invoice"}
        </button>
      ) : !selectedSale.sales_invoice_id ? (
        isPosSale ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              {lang === "tr" ? "Kasa / POS Satış Fişi" : "Cash Register POS Slip"}
            </span>
            <button
              onClick={async () => {
                try {
                  const res = await api.createSaleInvoice(selectedSale.id, selectedSale.store_id);
                  if (res.error) throw new Error(res.error);
                  toast.success(lang === "tr" ? "Satış faturası başarıyla oluşturuldu." : "Invoice created successfully.");
                  if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
                } catch (e: any) { toast.error(e.message || "Hata"); }
              }}
              className="px-3 py-1.5 bg-slate-900 text-white hover:bg-black text-[11px] font-medium rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              {lang === "tr" ? "Faturaya Dönüştür" : "Convert to Invoice"}
            </button>
          </div>
        ) : (
          <button
            onClick={async () => {
              try {
                const res = await api.createSaleInvoice(selectedSale.id, selectedSale.store_id);
                if (res.error) throw new Error(res.error);
                toast.success(lang === "tr" ? "Satış faturası başarıyla oluşturuldu." : "Invoice created successfully.");
                if (handleSaleSuccess) handleSaleSuccess(selectedSale.id);
              } catch (e: any) { toast.error(e.message || "Hata"); }
            }}
            className="px-4 py-2 bg-slate-900 text-white hover:bg-black text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            {lang === "tr" ? "Satış Faturasına Dönüştür" : "Convert to Invoice"}
          </button>
        )
      ) : (
        <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-emerald-600" />
          {lang === "tr" ? "Faturalandı:" : "Invoiced:"} #{selectedSale.sales_invoice_number}
        </span>
      )}
    </div>
  );
};
