import React from "react";
import { RefreshCw, CheckCircle2, FileText } from "lucide-react";

interface IntegratorOmsTabProps {
  fetchingOrders: boolean;
  ordersResult: any;
  simulatingOrder: boolean;
  simulatedOrderResult: any;
  onFetchLiveOrders: () => void;
  onSimulateTestOrder: () => void;
}

export const IntegratorOmsTab: React.FC<IntegratorOmsTabProps> = ({
  fetchingOrders,
  ordersResult,
  simulatingOrder,
  simulatedOrderResult,
  onFetchLiveOrders,
  onSimulateTestOrder,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h3 className="font-bold text-base text-slate-900">
          Hepsiburada Sipariş Yönetimi (OMS) & Fatura Akış Testi
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Canlı OMS havuzundan paket çekme veya LookPrice sisteminde uçtan uca
          test siparişi simülasyonu
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onFetchLiveOrders}
          disabled={fetchingOrders}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          <RefreshCw
            className={`w-4 h-4 ${fetchingOrders ? "animate-spin" : ""}`}
          />
          {fetchingOrders
            ? "Sorgulanıyor..."
            : "Hepsiburada SIT Siparişlerini Çek (Canlı OMS)"}
        </button>

        <button
          onClick={onSimulateTestOrder}
          disabled={simulatingOrder}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          {simulatingOrder
            ? "İşleniyor..."
            : "Test Siparişi Simüle Et (Uçtan Uca)"}
        </button>
      </div>

      {ordersResult && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900">
              OMS Canlı Yanıtı ({ordersResult.env?.toUpperCase()}):
            </span>
            <span className="text-xs font-bold px-2.5 py-1 bg-indigo-100 text-indigo-700 rounded-lg">
              Toplam: {ordersResult.total ?? 0} Kayıt
            </span>
          </div>
          {ordersResult.orders && ordersResult.orders.length > 0 ? (
            <div className="space-y-2">
              {ordersResult.orders.map((ord: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1"
                >
                  <p className="font-bold text-slate-800">
                    Sipariş / Paket No:{" "}
                    {ord.orderNumber || ord.id || ord.packageNumber}
                  </p>
                  <p className="text-slate-600">
                    Alıcı:{" "}
                    {ord.customer ||
                      ord.recipientName ||
                      "Hepsiburada Müşterisi"}
                  </p>
                  <p className="text-slate-500">
                    Durum:{" "}
                    <span className="font-bold text-indigo-600">
                      {ord.status || "Açık"}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              Hepsiburada SIT havuzunda şu an açık bekleyen sipariş bulunamadı (0
              adet).
            </p>
          )}
        </div>
      )}

      {simulatedOrderResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-emerald-800 font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Hepsiburada Test Siparişi Başarıyla Oluşturuldu</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
              <p className="text-[10px] text-slate-400 uppercase font-bold">
                Sipariş No
              </p>
              <p className="font-mono font-bold text-slate-900 text-xs mt-0.5">
                #{simulatedOrderResult.testOrderId}
              </p>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
              <p className="text-[10px] text-slate-400 uppercase font-bold">
                Fatura No
              </p>
              <p className="font-mono font-bold text-indigo-600 text-xs mt-0.5">
                {simulatedOrderResult.invoiceNumber}
              </p>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
              <p className="text-[10px] text-slate-400 uppercase font-bold">
                Müşteri
              </p>
              <p className="font-bold text-slate-900 text-xs mt-0.5 truncate">
                {simulatedOrderResult.customerName}
              </p>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
              <p className="text-[10px] text-slate-400 uppercase font-bold">
                Tutar
              </p>
              <p className="font-bold text-emerald-600 text-xs mt-0.5">
                {simulatedOrderResult.grandTotal} TRY
              </p>
            </div>
          </div>
          <p className="text-xs text-emerald-700 pt-1">
            ✓ Bu sipariş LookPrice veritabanında otomatik olarak{" "}
            <strong>Cari Hesap</strong>, <strong>Satış Kaydı</strong> ve{" "}
            <strong>Satış Faturası</strong> oluşturdu.
          </p>
        </div>
      )}
    </div>
  );
};
