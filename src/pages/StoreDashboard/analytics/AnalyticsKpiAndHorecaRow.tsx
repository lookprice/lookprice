import React from "react";
import {
  TrendingUp,
  Package,
  CreditCard,
  Receipt,
  FileText,
  Utensils,
  ShoppingBag,
  BedDouble,
  Wallet,
  Layers,
  Banknote,
} from "lucide-react";

interface AnalyticsKpiAndHorecaRowProps {
  isTr: boolean;
  isHoreca: boolean;
  activeSection: "all" | "sales" | "expenses" | "horeca_ops" | "stock" | "history";
  currencySymbol: string;
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  netVolume: number;
  profitMargin: string;
  estimatedAdisyonCount: number;
  avgAdisyonTutar: number;
  hasServiceData: boolean;
  dineInAmount: number;
  takeawayAmount: number;
  roomAmount: number;
  dineInPct: number;
  takeawayPct: number;
  roomPct: number;
  hasPaymentData: boolean;
  cardAmount: number;
  cashAmount: number;
  ticketAmount: number;
  accountAmount: number;
  cardPct: number;
  cashPct: number;
  ticketPct: number;
  accountPct: number;
}

export const AnalyticsKpiAndHorecaRow: React.FC<AnalyticsKpiAndHorecaRowProps> = ({
  isTr,
  isHoreca,
  activeSection,
  currencySymbol,
  totalSales,
  totalPurchases,
  totalExpenses,
  netVolume,
  profitMargin,
  estimatedAdisyonCount,
  avgAdisyonTutar,
  hasServiceData,
  dineInAmount,
  takeawayAmount,
  roomAmount,
  dineInPct,
  takeawayPct,
  roomPct,
  hasPaymentData,
  cardAmount,
  cashAmount,
  ticketAmount,
  accountAmount,
  cardPct,
  cashPct,
  ticketPct,
  accountPct,
}) => {
  return (
    <>
      {/* 3. EXECUTIVE COMPACT HUD STAT CARDS (4 TILES - ALWAYS VISIBLE) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        {/* KPI 1: Gross Sales */}
        <div className="p-2.5 sm:p-3 rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/50 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
              {isHoreca
                ? isTr
                  ? "Adisyon Cirosu"
                  : "Gross Revenue"
                : isTr
                ? "Satış Matrahı"
                : "Sales Matrah"}
            </span>
            <div className="p-1 rounded-md bg-indigo-600 text-white shadow-2xs">
              {isHoreca ? (
                <Receipt className="w-3 h-3" />
              ) : (
                <TrendingUp className="w-3 h-3" />
              )}
            </div>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1">
            <span className="text-sm sm:text-base font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {totalSales.toLocaleString("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              <span className="text-[9px] font-semibold text-slate-500 ml-0.5">
                {currencySymbol}
              </span>
            </span>
            <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400">
              +{profitMargin}%
            </span>
          </div>
          <div className="text-[8px] font-medium text-slate-500 truncate">
            {isHoreca
              ? `${estimatedAdisyonCount} Adisyon Kapatıldı`
              : isTr
              ? "Aktif Dönem Hacmi"
              : "Active Period"}
          </div>
        </div>

        {/* KPI 2: Average Check Size vs Purchase Matrah */}
        <div className="p-2.5 sm:p-3 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/50 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider truncate">
              {isHoreca
                ? isTr
                  ? "Ortalama Masa (RevPASH)"
                  : "Avg Check Size"
                : isTr
                ? "Alış Matrahı"
                : "Purchase Matrah"}
            </span>
            <div className="p-1 rounded-md bg-emerald-600 text-white shadow-2xs">
              {isHoreca ? (
                <Utensils className="w-3 h-3" />
              ) : (
                <Package className="w-3 h-3" />
              )}
            </div>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1">
            <span className="text-sm sm:text-base font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {isHoreca
                ? avgAdisyonTutar.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : totalPurchases.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
              <span className="text-[9px] font-semibold text-slate-500 ml-0.5">
                {currencySymbol}
              </span>
            </span>
            <span className="text-[8px] font-black uppercase text-emerald-600 dark:text-emerald-400">
              Optimal
            </span>
          </div>
          <div className="text-[8px] font-medium text-slate-500 truncate">
            {isHoreca
              ? isTr
                ? "Adisyon Başı Harcama"
                : "Check Average"
              : isTr
              ? "Tedarik / Stok Girişi"
              : "Supply Total"}
          </div>
        </div>

        {/* KPI 3: Kitchen / Operational Expenses */}
        <div className="p-2.5 sm:p-3 rounded-xl border border-amber-200/70 dark:border-amber-900/50 bg-gradient-to-br from-amber-50/50 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider truncate">
              {isHoreca
                ? isTr
                  ? "Mutfak & İşletme Gideri"
                  : "Kitchen & Expenses"
                : isTr
                ? "İşletme Giderleri"
                : "Expenses"}
            </span>
            <div className="p-1 rounded-md bg-amber-500 text-slate-950 font-black shadow-2xs">
              <CreditCard className="w-3 h-3" />
            </div>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1">
            <span className="text-sm sm:text-base font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {(totalPurchases + totalExpenses).toLocaleString("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              <span className="text-[9px] font-semibold text-slate-500 ml-0.5">
                {currencySymbol}
              </span>
            </span>
            <span className="text-[9px] font-black text-amber-600 dark:text-amber-400">
              %
              {totalSales > 0
                ? (((totalPurchases + totalExpenses) / totalSales) * 100).toFixed(0)
                : 0}
            </span>
          </div>
          <div className="text-[8px] font-medium text-slate-500 truncate">
            {isHoreca
              ? isTr
                ? "Hammadde + Personel + Gider"
                : "Food + Ops"
              : isTr
              ? "Toplam Çıkışlar"
              : "Total Outflows"}
          </div>
        </div>

        {/* KPI 4: Net Pre-Tax Profit */}
        <div className="p-2.5 sm:p-3 rounded-xl border border-slate-800 bg-slate-900 text-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider truncate">
              {isHoreca
                ? isTr
                  ? "Net İşletme Kârı"
                  : "Net Margin"
                : isTr
                ? "Net Hacim / Kâr"
                : "Net Volume"}
            </span>
            <div className="p-1 rounded-md bg-white/10 text-white shadow-2xs">
              <TrendingUp
                className={`w-3 h-3 ${
                  netVolume < 0 ? "rotate-180 text-rose-400" : "text-emerald-400"
                }`}
              />
            </div>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1">
            <span
              className={`text-sm sm:text-base font-black font-mono tracking-tight ${
                netVolume >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {netVolume.toLocaleString("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              <span className="text-[9px] font-semibold text-slate-400 ml-0.5">
                {currencySymbol}
              </span>
            </span>
            <span
              className={`text-[8px] font-black uppercase ${
                netVolume >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {netVolume >= 0
                ? isTr
                  ? "Kâr"
                  : "Gain"
                : isTr
                ? "Risk"
                : "Loss"}
            </span>
          </div>
          <div className="text-[8px] font-medium text-slate-400 truncate">
            {isTr ? "Vergi Öncesi Faaliyet Kârı" : "Pre-tax EBITDA"}
          </div>
        </div>
      </div>

      {/* 4. HORECA BREAKDOWNS (SERVICE TYPE & PAYMENT METHODS) */}
      {isHoreca &&
        (activeSection === "all" ||
          activeSection === "sales" ||
          activeSection === "expenses") && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5">
            {/* Service Mode Breakdown */}
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                    <Layers className="w-3 h-3" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      {isTr
                        ? "Servis & Sipariş Tipi Dağılımı"
                        : "Service Mode Distribution"}
                    </h3>
                  </div>
                </div>
                <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
                  {isTr ? "Canlı Oran" : "Live"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                    <Utensils className="w-2.5 h-2.5" />
                    <span className="text-[9px] font-black">%{dineInPct}</span>
                  </div>
                  <p className="text-[8px] font-bold text-slate-500 uppercase mt-0.5 truncate">
                    {isTr ? "Masa İçi" : "Dine-In"}
                  </p>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white font-mono">
                    {(hasServiceData ? dineInAmount : totalSales * 0.68).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>

                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                    <ShoppingBag className="w-2.5 h-2.5" />
                    <span className="text-[9px] font-black">%{takeawayPct}</span>
                  </div>
                  <p className="text-[8px] font-bold text-slate-500 uppercase mt-0.5 truncate">
                    {isTr ? "Gel-Al / Paket" : "Takeaway"}
                  </p>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white font-mono">
                    {(hasServiceData ? takeawayAmount : totalSales * 0.18).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>

                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                    <BedDouble className="w-2.5 h-2.5" />
                    <span className="text-[9px] font-black">%{roomPct}</span>
                  </div>
                  <p className="text-[8px] font-bold text-slate-500 uppercase mt-0.5 truncate">
                    {isTr ? "Oda Transfer" : "Room Charge"}
                  </p>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white font-mono">
                    {(hasServiceData ? roomAmount : totalSales * 0.14).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>
              </div>

              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                <div
                  className={`h-full bg-indigo-600 transition-all ${
                    dineInPct >= 75
                      ? "w-3/4"
                      : dineInPct >= 50
                      ? "w-1/2"
                      : dineInPct >= 25
                      ? "w-1/4"
                      : "w-1/6"
                  }`}
                  title={`Masa İçi %${dineInPct}`}
                />
                <div
                  className={`h-full bg-amber-500 transition-all ${
                    takeawayPct >= 50
                      ? "w-1/2"
                      : takeawayPct >= 25
                      ? "w-1/4"
                      : "w-1/6"
                  }`}
                  title={`Paket %${takeawayPct}`}
                />
                <div
                  className="h-full bg-emerald-500 flex-1 transition-all"
                  title={`Oda %${roomPct}`}
                />
              </div>
            </div>

            {/* Payment Methods Breakdown */}
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="p-1 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                    <Wallet className="w-3 h-3" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      {isTr
                        ? "Ödeme Yöntemleri & Tahsilat"
                        : "Payment Methods Breakdown"}
                    </h3>
                  </div>
                </div>
                <span className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded uppercase">
                  {isTr ? "Kasa Girişi" : "Cashflow"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1 text-[8px] font-bold text-slate-500 uppercase truncate">
                    <CreditCard className="w-2.5 h-2.5 text-indigo-500 shrink-0" />
                    <span className="truncate">{isTr ? "Kart" : "Card"}</span>
                  </div>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white mt-0.5">
                    %{cardPct}
                  </p>
                  <p className="text-[9px] font-mono text-indigo-600 dark:text-indigo-400 font-bold truncate">
                    {(hasPaymentData ? cardAmount : totalSales * 0.58).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>

                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1 text-[8px] font-bold text-slate-500 uppercase truncate">
                    <Banknote className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                    <span className="truncate">{isTr ? "Nakit" : "Cash"}</span>
                  </div>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white mt-0.5">
                    %{cashPct}
                  </p>
                  <p className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 font-bold truncate">
                    {(hasPaymentData ? cashAmount : totalSales * 0.24).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>

                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1 text-[8px] font-bold text-slate-500 uppercase truncate">
                    <Receipt className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                    <span className="truncate">
                      {isTr ? "Yemek Kartı" : "Voucher"}
                    </span>
                  </div>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white mt-0.5">
                    %{ticketPct}
                  </p>
                  <p className="text-[9px] font-mono text-amber-600 dark:text-amber-400 font-bold truncate">
                    {(hasPaymentData ? ticketAmount : totalSales * 0.12).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>

                <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1 text-[8px] font-bold text-slate-500 uppercase truncate">
                    <FileText className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                    <span className="truncate">
                      {isTr ? "Cari Hesap" : "Tab"}
                    </span>
                  </div>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white mt-0.5">
                    %{accountPct}
                  </p>
                  <p className="text-[9px] font-mono text-rose-600 dark:text-rose-400 font-bold truncate">
                    {(hasPaymentData ? accountAmount : totalSales * 0.06).toLocaleString(
                      "tr-TR",
                      { maximumFractionDigits: 0 }
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
    </>
  );
};
