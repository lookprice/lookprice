import React from "react";
import { Building2, Search } from "lucide-react";
import {
  PortfolioAnalysisEntry,
  PortfolioAnalysisResult,
  ViewTabMode,
  formatMoney,
  getCurrencySymbol
} from "./typesAndHelpers";

export interface PortfolioProfitTabViewProps {
  isTr: boolean;
  storeDefaultCurrency: string;
  portfolioAnalysis: PortfolioAnalysisResult;
  portfolioProfitFilter: "all" | "profit" | "loss" | "no_activity";
  setPortfolioProfitFilter: React.Dispatch<React.SetStateAction<"all" | "profit" | "loss" | "no_activity">>;
  profitTabSearch: string;
  setProfitTabSearch: React.Dispatch<React.SetStateAction<string>>;
  displayedPortfolioProfitList: PortfolioAnalysisEntry[];
  setSelectedPropertyFilter: React.Dispatch<React.SetStateAction<string>>;
  setViewTab: React.Dispatch<React.SetStateAction<ViewTabMode>>;
  handleOpenCreateModal: (preselectedPropertyId?: string | number) => void;
}

export function PortfolioProfitTabView({
  isTr,
  storeDefaultCurrency,
  portfolioAnalysis,
  portfolioProfitFilter,
  setPortfolioProfitFilter,
  profitTabSearch,
  setProfitTabSearch,
  displayedPortfolioProfitList,
  setSelectedPropertyFilter,
  setViewTab,
  handleOpenCreateModal
}: PortfolioProfitTabViewProps) {
  return (
    <div className="space-y-2.5">
      {/* Top KPI Cards for Portfolio Profit & Loss */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? `Toplam Portföy Gelirleri (${storeDefaultCurrency})` : `Total Portfolio Income (${storeDefaultCurrency})`}
          </span>
          <div className="text-sm font-semibold text-emerald-600 mt-0.5">
            +{getCurrencySymbol(storeDefaultCurrency)}{portfolioAnalysis.totalIncome.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {portfolioAnalysis.activeWithTxs.length} {isTr ? "hareket gören ilan" : "active listings"}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? `Toplam Masraf & Giderler (${storeDefaultCurrency})` : `Total Portfolio Expenses (${storeDefaultCurrency})`}
          </span>
          <div className="text-sm font-semibold text-rose-600 mt-0.5">
            -{getCurrencySymbol(storeDefaultCurrency)}{portfolioAnalysis.totalExpense.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {isTr ? "Çapraz kur dönüşümlü toplam" : "Cross-currency converted total"}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? `Net Portföy Kârı (${storeDefaultCurrency})` : `Net Portfolio Profit (${storeDefaultCurrency})`}
          </span>
          <div className={`text-sm font-semibold mt-0.5 ${
            portfolioAnalysis.totalNet >= 0 ? "text-emerald-700" : "text-rose-700"
          }`}>
            {portfolioAnalysis.totalNet < 0 ? "-" : "+"}{getCurrencySymbol(storeDefaultCurrency)}{Math.abs(portfolioAnalysis.totalNet).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {portfolioAnalysis.totalNet >= 0 ? (isTr ? "🟢 Genel Portföy Kârda" : "Overall Profitable") : (isTr ? "🔴 Masraf Ağırlıklı" : "Net Loss")}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? "Kârlı Portföy Oranı" : "Profitable Ratio"}
          </span>
          <div className="text-sm font-semibold text-slate-800 mt-0.5">
            {portfolioAnalysis.profitableCount} / {portfolioAnalysis.activeWithTxs.length || 1}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {portfolioAnalysis.lossCount > 0 ? `${portfolioAnalysis.lossCount} ${isTr ? "ilan masraf/zararda" : "in loss"}` : (isTr ? "Tüm aktifler kârda" : "All profitable")}
          </div>
        </div>
      </div>

      {/* Filter Bar for Portfolio P&L Table */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: "all", label: isTr ? "Portföyler" : "All" },
            { id: "profit", label: isTr ? "🟢 Kârda" : "Profitable" },
            { id: "loss", label: isTr ? "🔴 Zararda" : "In Loss" },
            { id: "no_activity", label: isTr ? "⚪ Hareketsiz" : "No Activity" }
          ].map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPortfolioProfitFilter(f.id as any)}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                portfolioProfitFilter === f.id
                  ? "bg-indigo-600 text-white font-semibold shadow-2xs"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder={isTr ? "Portföy ara (başlık, ref no, bölge)..." : "Search portfolio..."}
            value={profitTabSearch}
            onChange={(e) => setProfitTabSearch(e.target.value)}
            className="pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-52 font-medium"
          />
        </div>
      </div>

      {/* Portfolio P&L Listing Table */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
        <div className="overflow-x-auto">
          {displayedPortfolioProfitList.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              {isTr ? "Kriterlere uygun portföy bulunamadı." : "No properties found."}
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[760px] text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "PORTFÖY / İLAN" : "PROPERTY"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-right">{isTr ? "LİSTE DEĞERİ" : "VALUE"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-emerald-700 uppercase text-right">{isTr ? "TOPLAM GELİR (+)" : "INCOME (+)"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-rose-700 uppercase text-right">{isTr ? "TOPLAM MASRAF (-)" : "EXPENSES (-)"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-700 uppercase text-right">{isTr ? "NET KÂR / ZARAR" : "NET P&L"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-center">{isTr ? "DURUM" : "STATUS"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-center w-28">{isTr ? "AKSİYON" : "ACTION"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedPortfolioProfitList.map((item) => {
                  const sym = getCurrencySymbol(item.currency);
                  const isProfit = item.net >= 0;
                  const hasActivity = item.txCount > 0;

                  return (
                    <tr key={item.property.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2 px-2.5 align-top">
                        <div className="flex items-start gap-2">
                          {item.property.images && item.property.images[0] ? (
                            <img
                              src={item.property.images[0]}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Building2 className="w-4 h-4" />
                            </div>
                          )}
                          <div className="space-y-0.5">
                            <div className="font-semibold text-slate-800 line-clamp-1 max-w-sm">
                              {item.property.title}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                              {item.property.reference_no && (
                                <span className="font-mono bg-slate-100 px-1 py-0.2 rounded text-slate-600">
                                  #{item.property.reference_no}
                                </span>
                              )}
                              {item.property.kktc_region && (
                                <span>{item.property.kktc_region}</span>
                              )}
                              <span>• {item.txCount} {isTr ? "hareket" : "records"}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-2.5 text-right font-medium text-slate-700 align-top whitespace-nowrap">
                        {item.property.price ? formatMoney(item.property.price, item.currency) : "-"}
                      </td>

                      <td className="py-2 px-2.5 text-right font-semibold text-emerald-600 align-top whitespace-nowrap">
                        +{sym}{item.income.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2 px-2.5 text-right font-semibold text-rose-600 align-top whitespace-nowrap">
                        -{sym}{item.expense.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2 px-2.5 text-right font-semibold align-top whitespace-nowrap">
                        <span className={isProfit ? "text-emerald-700" : "text-rose-700"}>
                          {item.net < 0 ? "-" : "+"}{sym}{Math.abs(item.net).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                        </span>
                      </td>

                      <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                        {!hasActivity ? (
                          <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 text-slate-500">
                            {isTr ? "Hareket Yok" : "No Activity"}
                          </span>
                        ) : isProfit ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {isTr ? "🟢 KÂRDA" : "PROFIT"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            {isTr ? "🔴 ZARARDA" : "LOSS"}
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPropertyFilter(String(item.property.id));
                              setViewTab("statement");
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-medium transition-colors cursor-pointer"
                            title={isTr ? "Bu portföyün ekstre hareketlerini listele" : "View statement"}
                          >
                            {isTr ? "Ekstre" : "Ledger"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenCreateModal(item.property.id)}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-[10px] font-medium transition-colors cursor-pointer"
                            title={isTr ? "Bu portföye gelir/masraf kaydet" : "Add entry"}
                          >
                            + {isTr ? "Kayıt" : "Add"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
