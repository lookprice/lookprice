import React from "react";
import {
  TrendingUp,
  AlertTriangle,
  CreditCard,
  Clock,
  Flame,
  Coffee,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
} from "recharts";

interface AnalyticsChartsAndTablesProps {
  analytics: any;
  isTr: boolean;
  isHoreca: boolean;
  activeSection: "all" | "sales" | "expenses" | "horeca_ops" | "stock" | "history";
  currencySymbol: string;
  dailySalesData: any[];
  topMenuItems: any[];
  complimentaryAmount: number;
  complimentaryCount: number;
  cancelledAmount: number;
  cancelledCount: number;
  hourlyData: any[];
}

export const AnalyticsChartsAndTables: React.FC<AnalyticsChartsAndTablesProps> = ({
  analytics,
  isTr,
  isHoreca,
  activeSection,
  currencySymbol,
  dailySalesData,
  topMenuItems,
  complimentaryAmount,
  complimentaryCount,
  cancelledAmount,
  cancelledCount,
  hourlyData,
}) => {
  return (
    <>
      {/* 5. CHARTS: SALES TREND & EXPENSE BREAKDOWN */}
      {(activeSection === "all" ||
        activeSection === "sales" ||
        activeSection === "expenses") && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5">
          {/* Sales Trend Chart */}
          {(activeSection === "all" || activeSection === "sales") && (
            <div
              className={`bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5 ${
                activeSection === "sales" ? "lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <TrendingUp className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {isHoreca
                        ? isTr
                          ? "Günlük Adisyon & Ciro Akışı"
                          : "Daily Revenue Stream"
                        : isTr
                        ? "Satış & Gelir Trendi"
                        : "Sales Trend"}
                    </span>
                  </h3>
                </div>
                <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
                  {isTr ? "Trend" : "Real-Time"}
                </span>
              </div>

              <div className="h-36 sm:h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={dailySalesData}
                    margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                      strokeOpacity={0.6}
                    />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fill: "#64748b", fontWeight: 700 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fill: "#64748b", fontWeight: 700 }}
                      tickFormatter={(val) =>
                        `${val > 1000 ? (val / 1000).toFixed(0) + "k" : val}`
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "6px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorSales)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Expense Categories Breakdown */}
          {(activeSection === "all" || activeSection === "expenses") && (
            <div
              className={`bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5 ${
                activeSection === "expenses" ? "lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CreditCard className="w-3 h-3 text-rose-500" />
                    <span>
                      {isHoreca
                        ? isTr
                          ? "Mutfak & Operasyonel Giderler"
                          : "Kitchen & Ops Expenses"
                        : isTr
                        ? "Gider Dağılımı"
                        : "Expense Breakdown"}
                    </span>
                  </h3>
                </div>
                <span className="text-[8px] font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded uppercase">
                  {isTr ? "Giderler" : "Expenses"}
                </span>
              </div>

              <div className="space-y-1.5 h-36 sm:h-40 overflow-y-auto pr-1">
                {analytics.expense_categories?.length > 0 ? (
                  analytics.expense_categories.map((expense: any, idx: number) => {
                    const totalExpense = analytics.monthly_expense_amount || 1;
                    const percentage = Math.round(
                      (expense.amount / totalExpense) * 100
                    );

                    const categoryNames: Record<string, string> = {
                      mutfak: isTr ? "Mutfak / Gıda Hammadde" : "Kitchen / Food",
                      temizlik: isTr
                        ? "Temizlik & Ambalaj"
                        : "Cleaning & Packaging",
                      elektrik: isTr ? "Elektrik" : "Electricity",
                      su: isTr ? "Su / Buz Hizmetleri" : "Water & Ice",
                      dogalgaz: isTr ? "Doğalgaz / Tüp" : "Gas & Propane",
                      internet: isTr
                        ? "İnternet / POS / Yazılım"
                        : "Internet / POS",
                      kira: isTr ? "Kira" : "Rent",
                      personel: isTr ? "Personel & Maaşlar" : "Salaries",
                      kargo: isTr ? "Lojistik & Tedarik" : "Logistics",
                      diger: isTr ? "Diğer Operasyonel" : "Other",
                    };

                    return (
                      <div key={idx} className="group text-[10px]">
                        <div className="flex justify-between items-end mb-0.5">
                          <span className="font-bold text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                            {categoryNames[expense.category] ||
                              expense.category ||
                              (isTr ? "Genel Gider" : "General")}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-black font-mono text-slate-900 dark:text-white">
                              {Number(expense.amount).toLocaleString("tr-TR")}{" "}
                              {currencySymbol}
                            </span>
                            <span className="font-black text-rose-600 dark:text-rose-400">
                              %{percentage}
                            </span>
                          </div>
                        </div>
                        <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                    <CreditCard className="w-4 h-4 text-slate-400 mb-0.5" />
                    <p className="text-[9px] font-bold text-slate-400 uppercase">
                      {isTr ? "Kayıtlı Gider Bulunmuyor" : "No Expenses Recorded"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. MENU STARS & AUDIT & HOURLY RUSH (HORECA ONLY) */}
      {isHoreca && (activeSection === "all" || activeSection === "horeca_ops") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-2.5">
          {/* Top Menu Items */}
          <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                  <Coffee className="w-3 h-3" />
                </div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  {isTr ? "Menü Yıldızları" : "Menu Stars"}
                </h3>
              </div>
              <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
                {isTr ? "En Çok Satan" : "Top Items"}
              </span>
            </div>

            <div className="space-y-1 max-h-36 sm:max-h-40 overflow-y-auto pr-1">
              {topMenuItems.length > 0 ? (
                topMenuItems.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 font-mono shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </p>
                        <p className="text-[8px] text-slate-400 uppercase font-semibold">
                          {item.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-black text-slate-900 dark:text-white font-mono">
                        {Number(item.revenue || 0).toLocaleString("tr-TR", {
                          maximumFractionDigits: 0,
                        })}
                      </p>
                      <p className="text-[8px] font-semibold text-slate-400">
                        {item.count} Adet
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-3 text-center border border-dashed border-slate-200 rounded-lg text-slate-400 text-[10px]">
                  {isTr ? "Kayıtlı menü satışı yok" : "No menu item sales"}
                </div>
              )}
            </div>
          </div>

          {/* Adisyon Audit & Security */}
          <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-3 h-3" />
                </div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  {isTr ? "İkram / İptal Denetimi" : "Audit & Security"}
                </h3>
              </div>
              <span className="text-[8px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950 px-1.5 py-0.5 rounded uppercase">
                {isTr ? "Denetim" : "Audit"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="p-2 bg-amber-50/60 dark:bg-amber-950/40 rounded-lg border border-amber-200/70 dark:border-amber-800/70 space-y-0.5">
                <span className="text-[8px] font-bold text-amber-700 dark:text-amber-400 uppercase">
                  {isTr ? "Masa İkram" : "Complimentary"}
                </span>
                <p className="text-xs font-black font-mono text-slate-900 dark:text-white">
                  {complimentaryAmount.toLocaleString("tr-TR")} {currencySymbol}
                </p>
                <p className="text-[8px] text-amber-800 dark:text-amber-300 font-medium truncate">
                  {complimentaryCount > 0
                    ? `${complimentaryCount} Kalem`
                    : "Kayıt Yok"}
                </p>
              </div>

              <div className="p-2 bg-rose-50/60 dark:bg-rose-950/40 rounded-lg border border-rose-200/70 dark:border-rose-800/70 space-y-0.5">
                <span className="text-[8px] font-bold text-rose-700 dark:text-rose-400 uppercase">
                  {isTr ? "İptal Edilen" : "Cancelled"}
                </span>
                <p className="text-xs font-black font-mono text-slate-900 dark:text-white">
                  {cancelledAmount.toLocaleString("tr-TR")} {currencySymbol}
                </p>
                <p className="text-[8px] text-rose-800 dark:text-rose-300 font-medium truncate">
                  {cancelledCount > 0 ? `${cancelledCount} İptal` : "Kayıt Yok"}
                </p>
              </div>
            </div>

            <div className="p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200/60 dark:border-slate-700/60 text-[9px] text-slate-600 dark:text-slate-300 leading-tight">
              💡{" "}
              {isTr
                ? "Garson yetkisi azami iskonto sınırı devrededir; iptaller arşivlenir."
                : "Audit logs track cashier discounts."}
            </div>
          </div>

          {/* Hourly Traffic & Happy Hour Signal */}
          <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-rose-500 animate-pulse" />
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  {isTr ? "Saatlik Rush & Kampanya" : "Hourly Traffic"}
                </h3>
              </div>
              <span className="text-[8px] font-black text-rose-600 bg-rose-50 border border-rose-100 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800 px-1.5 py-0.5 rounded flex items-center gap-1">
                <Flame className="w-2.5 h-2.5 text-rose-500" />
                <span>Radar</span>
              </span>
            </div>

            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={hourlyData}
                  margin={{ top: 2, right: 2, left: -25, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                    strokeOpacity={0.6}
                  />
                  <XAxis
                    dataKey="hour"
                    stroke="#64748b"
                    fontSize={8}
                    fontWeight="bold"
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={8}
                    fontWeight="bold"
                    tickFormatter={(v) =>
                      `${v > 1000 ? (v / 1000).toFixed(0) + "k" : v}`
                    }
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-1.5 rounded-md text-[9px] font-semibold border border-slate-800">
                            <p className="font-bold text-indigo-300">
                              {data.hour} — {data.label}
                            </p>
                            <p className="font-mono text-emerald-400 font-bold">
                              {Number(data.revenue || 0).toLocaleString("tr-TR")}{" "}
                              {currencySymbol}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="revenue" radius={[3, 3, 0, 0]}>
                    {hourlyData.map((entry: any, index: number) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isCandidate ? "#f43f5e" : "#4f46e5"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="p-1.5 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50 rounded-lg text-[9px] text-rose-950 dark:text-rose-100 flex items-center justify-between">
              <span className="font-bold">14:00 - 17:30 Sakin Saatler</span>
              <span className="font-mono font-bold text-rose-600">
                %20 Happy Hour Önerilir
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 7. LOW STOCK ALERTS & ACCOUNTS RECEIVABLE */}
      {(activeSection === "all" || activeSection === "stock") && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5">
          {/* Critical Stock */}
          <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded-md bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-3 h-3" />
                </div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  {isHoreca
                    ? isTr
                      ? "Mutfak Stok & Kritik Hammadde"
                      : "Kitchen Low Stock"
                    : isTr
                    ? "Kritik Stok Uyarısı"
                    : "Low Stock Alert"}
                </h3>
              </div>
              <span className="text-[8px] font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded uppercase">
                {isTr ? "Kritik Eşik" : "Alert"}
              </span>
            </div>

            <div className="space-y-1 max-h-36 sm:max-h-40 overflow-y-auto pr-1">
              {analytics.low_stock_products?.length > 0 ? (
                analytics.low_stock_products.map((product: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-800/80"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate text-[11px]">
                          {product.name}
                        </p>
                        <p className="text-[8px] text-slate-400 font-semibold">
                          {isTr ? "Min Seviye" : "Min Level"}:{" "}
                          {product.min_stock_level}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-black text-rose-600 font-mono">
                        {product.stock_quantity}
                      </p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase">
                        {isTr ? "Kalan" : "Left"}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-slate-400 text-[10px] font-semibold">
                  {isTr
                    ? "Kritik eşikte hammadde veya ürün bulunmuyor"
                    : "All stock levels are optimal"}
                </div>
              )}
            </div>
          </div>

          {/* Top Accounts Receivable */}
          <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                  <CreditCard className="w-3 h-3" />
                </div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  {isHoreca
                    ? isTr
                      ? "Şirket & Cari Adisyon Bakiyeleri"
                      : "Company Tab Balances"
                    : isTr
                    ? "En Yüksek Cari Alacaklar"
                    : "Top Accounts Receivable"}
                </h3>
              </div>
              <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
                {isTr ? "Cari" : "Receivables"}
              </span>
            </div>

            <div className="space-y-1 max-h-36 sm:max-h-40 overflow-y-auto pr-1">
              {analytics.top_companies?.length > 0 ? (
                analytics.top_companies.map((company: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-800/80"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate text-[11px]">
                        {company.title}
                      </p>
                      <p className="text-[8px] text-slate-400 font-semibold">
                        Cari #{company.id}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 font-mono">
                        {Number(company.balance).toLocaleString("tr-TR")}{" "}
                        {currencySymbol}
                      </p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase">
                        {isTr ? "Bakiye" : "Balance"}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-slate-400 text-[10px] font-semibold">
                  {isTr
                    ? "Açık veresiye veya şirket borcu bulunmuyor"
                    : "No outstanding accounts"}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 8. RETAIL TELEMETRY & SCAN TRENDS (RETAIL ONLY) */}
      {!isHoreca && (activeSection === "all" || activeSection === "sales") && (
        <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
            <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                {isTr
                  ? "Ziyaretçi Etkileşimi & Tıklama Takibi (LookPrice Telemetry)"
                  : "Visitor Telemetry & Clicks"}
              </span>
            </h3>
            <span className="text-[8px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
              {isTr ? "Canlı Takip" : "Real-Time"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <div className="p-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 rounded-lg">
              <p className="text-[8px] font-bold text-slate-500 uppercase">
                {isTr ? "Sayfa Gösterimi" : "Impressions"}
              </p>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                {analytics?.total_impressions || 0}
              </p>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 rounded-lg">
              <p className="text-[8px] font-bold text-slate-500 uppercase">
                {isTr ? "Detay İnceleme" : "Detail Views"}
              </p>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                {analytics?.total_detail_views || 0}
              </p>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 rounded-lg">
              <p className="text-[8px] font-bold text-slate-500 uppercase">
                WhatsApp Clicks
              </p>
              <p className="text-xs sm:text-sm font-black text-emerald-600 font-mono mt-0.5">
                {analytics?.whatsapp_clicks || 0}
              </p>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 rounded-lg">
              <p className="text-[8px] font-bold text-slate-500 uppercase">
                {isTr ? "Telefon Aramaları" : "Phone Calls"}
              </p>
              <p className="text-xs sm:text-sm font-black text-blue-600 font-mono mt-0.5">
                {analytics?.phone_clicks || 0}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 9. MONTHLY PERFORMANCE HISTORY TABLE */}
      {(activeSection === "all" || activeSection === "history") && (
        <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white">
                {isHoreca
                  ? isTr
                    ? "Aylık Ciro ve Performans Geçmişi"
                    : "Monthly Performance Log"
                  : isTr
                  ? "Aylık Performans Geçmişi"
                  : "Monthly Performance Log"}
              </h3>
            </div>
            <span className="text-[8px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded uppercase">
              {isTr ? "Dönemler" : "History"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="pb-1 text-[8px] font-black text-slate-400 uppercase tracking-wider">
                    {isTr ? "Dönem" : "Period"}
                  </th>
                  <th className="pb-1 text-[8px] font-black text-slate-400 uppercase tracking-wider text-right">
                    {isHoreca
                      ? isTr
                        ? "Brüt Ciro"
                        : "Revenue"
                      : isTr
                      ? "Satış Matrahı"
                      : "Sales"}
                  </th>
                  <th className="pb-1 text-[8px] font-black text-slate-400 uppercase tracking-wider text-right">
                    {isHoreca
                      ? isTr
                        ? "Mutfak/Alım"
                        : "Supply"
                      : isTr
                      ? "Alış Matrahı"
                      : "Purchases"}
                  </th>
                  <th className="pb-1 text-[8px] font-black text-slate-400 uppercase tracking-wider text-right">
                    {isTr ? "Giderler" : "Expenses"}
                  </th>
                  <th className="pb-1 text-[8px] font-black text-slate-400 uppercase tracking-wider text-right">
                    {isHoreca
                      ? isTr
                        ? "Net Marj"
                        : "Net Margin"
                      : isTr
                      ? "Net Hacim"
                      : "Net Volume"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {analytics.monthly_history?.map((h: any, idx: number) => (
                  <tr
                    key={idx}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                      idx === 0 ? "bg-indigo-50/30 dark:bg-indigo-950/20" : ""
                    }`}
                  >
                    <td className="py-1.5 font-bold text-slate-900 dark:text-white text-[11px]">
                      {h.period}
                      {idx === 0 && (
                        <span className="ml-1.5 py-0.2 px-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[8px] rounded font-black uppercase">
                          {isTr ? "Aktif" : "Active"}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-[11px] font-bold text-slate-900 dark:text-white text-right font-mono">
                      {Number(h.sales_matrah || 0).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 text-right font-mono">
                      {Number(h.purchase_matrah || 0).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400 text-right font-mono">
                      {Number(h.expense_total || 0).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td
                      className={`py-1.5 text-[11px] font-bold text-right font-mono ${
                        (h.net_volume || 0) >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {Number(h.net_volume || 0).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
                {(!analytics.monthly_history ||
                  analytics.monthly_history.length === 0) && (
                  <tr>
                    <td
                      className="py-4 text-center text-slate-400 text-[10px] font-bold uppercase tracking-wider"
                      colSpan={5}
                    >
                      {isTr ? "Geçmiş Dönem Verisi Yok" : "No History Data"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};
