import React from "react";
import {
  Printer,
  FileSpreadsheet,
  Plus,
  Search,
  Check,
  X,
  Edit3,
  Trash2
} from "lucide-react";
import { formatMoney } from "./typesAndHelpers";

export interface ChecksNotesTabViewProps {
  isViewer?: boolean;
  isTr: boolean;
  loadingChecks: boolean;
  checksKpis: {
    portfolioCount: number;
    upcomingDueCount: number;
    receivedLabel: string;
    issuedLabel: string;
    settledLabel: string;
  };
  checkDirectionFilter: "all" | "received" | "issued";
  setCheckDirectionFilter: React.Dispatch<React.SetStateAction<"all" | "received" | "issued">>;
  checkInstrumentFilter: "all" | "check" | "promissory_note";
  setCheckInstrumentFilter: React.Dispatch<React.SetStateAction<"all" | "check" | "promissory_note">>;
  checkStatusFilter: string;
  setCheckStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  checkStartDate: string;
  setCheckStartDate: React.Dispatch<React.SetStateAction<string>>;
  checkEndDate: string;
  setCheckEndDate: React.Dispatch<React.SetStateAction<string>>;
  checkSearchQuery: string;
  setCheckSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  filteredChecksNotes: any[];
  confirmDeleteCheckId: number | null;
  setConfirmDeleteCheckId: React.Dispatch<React.SetStateAction<number | null>>;
  handlePrintChecks: () => void;
  handleExportChecksExcel: () => void;
  handleOpenCreateCheck: () => void;
  handleOpenEditCheck: (cn: any) => void;
  handleDeleteCheck: (id: number) => void;
  onStartSettleCheck: (cn: any) => void;
}

export function ChecksNotesTabView({
  isViewer = false,
  isTr,
  loadingChecks,
  checksKpis,
  checkDirectionFilter,
  setCheckDirectionFilter,
  checkInstrumentFilter,
  setCheckInstrumentFilter,
  checkStatusFilter,
  setCheckStatusFilter,
  checkStartDate,
  setCheckStartDate,
  checkEndDate,
  setCheckEndDate,
  checkSearchQuery,
  setCheckSearchQuery,
  filteredChecksNotes,
  confirmDeleteCheckId,
  setConfirmDeleteCheckId,
  handlePrintChecks,
  handleExportChecksExcel,
  handleOpenCreateCheck,
  handleOpenEditCheck,
  handleDeleteCheck,
  onStartSettleCheck
}: ChecksNotesTabViewProps) {
  return (
    <div className="space-y-2.5">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? "Portföydeki Alacak Çek/Senet" : "Receivable in Portfolio"}
          </span>
          <div className="text-sm font-semibold text-emerald-700 mt-0.5 truncate">
            {checksKpis.receivedLabel}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {isTr ? "Tahsil bekleyen müşteri evrakları" : "Pending customer instruments"}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? "Portföydeki Borç Çek/Senet" : "Payable in Portfolio"}
          </span>
          <div className="text-sm font-semibold text-rose-700 mt-0.5 truncate">
            {checksKpis.issuedLabel}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {isTr ? "Ödeme bekleyen keşide evrakları" : "Pending issued instruments"}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? "Yaklaşan / Vadesi Geçmiş (7 Gün)" : "Due Soon / Overdue"}
          </span>
          <div className={`text-sm font-semibold mt-0.5 ${checksKpis.upcomingDueCount > 0 ? "text-amber-600" : "text-slate-800"}`}>
            {checksKpis.upcomingDueCount} {isTr ? "Evrak" : "Items"}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {checksKpis.portfolioCount} {isTr ? "toplam portföyde" : "in portfolio"}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight block">
            {isTr ? "Tahsil / Ödeme Tamamlanan" : "Settled Volume"}
          </span>
          <div className="text-sm font-semibold text-indigo-700 mt-0.5 truncate">
            {checksKpis.settledLabel}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {isTr ? "Kasa & bankaya aktarılan toplam" : "Synced to cash/bank"}
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={checkDirectionFilter}
            onChange={(e) => setCheckDirectionFilter(e.target.value as any)}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700"
          >
            <option value="all">{isTr ? "Yön: Tümü" : "Direction: All"}</option>
            <option value="received">{isTr ? "Alınan (Müşteri)" : "Received"}</option>
            <option value="issued">{isTr ? "Verilen (Borç)" : "Issued"}</option>
          </select>

          <select
            value={checkInstrumentFilter}
            onChange={(e) => setCheckInstrumentFilter(e.target.value as any)}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700"
          >
            <option value="all">{isTr ? "Tür: Tümü" : "Type: All"}</option>
            <option value="check">{isTr ? "Çek" : "Check"}</option>
            <option value="promissory_note">{isTr ? "Kambiyo Senedi" : "Promissory Note"}</option>
          </select>

          <select
            value={checkStatusFilter}
            onChange={(e) => setCheckStatusFilter(e.target.value)}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700"
          >
            <option value="all">{isTr ? "Durum: Tümü" : "Status: All"}</option>
            <option value="portfolio">{isTr ? "Portföyde" : "Portfolio"}</option>
            <option value="collected">{isTr ? "Tahsil Edildi" : "Collected"}</option>
            <option value="paid">{isTr ? "Ödendi" : "Paid"}</option>
            <option value="endorsed">{isTr ? "Ciro Edildi" : "Endorsed"}</option>
            <option value="bounced">{isTr ? "Karşılıksız" : "Bounced"}</option>
            <option value="cancelled">{isTr ? "İptal" : "Cancelled"}</option>
          </select>

          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-0.5">
            <input
              type="date"
              value={checkStartDate}
              onChange={(e) => setCheckStartDate(e.target.value)}
              className="bg-transparent text-[11px] text-slate-700 w-24 focus:outline-none"
              title={isTr ? "Vade Başlangıç" : "Due From"}
            />
            <span className="text-slate-300">-</span>
            <input
              type="date"
              value={checkEndDate}
              onChange={(e) => setCheckEndDate(e.target.value)}
              className="bg-transparent text-[11px] text-slate-700 w-24 focus:outline-none"
              title={isTr ? "Vade Bitiş" : "Due To"}
            />
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={checkSearchQuery}
              onChange={(e) => setCheckSearchQuery(e.target.value)}
              placeholder={isTr ? "Evrak no, cari, banka ara..." : "Search doc, party..."}
              className="pl-7 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 w-44 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrintChecks}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
            title={isTr ? "Çek / Senet Ekstresi Yazdır / PDF" : "Print PDF"}
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportChecksExcel}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            title={isTr ? "Excel Olarak İndir" : "Export Excel"}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
          {!isViewer && (
            <button
              type="button"
              onClick={handleOpenCreateCheck}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isTr ? "Yeni Çek / Senet" : "New Check / Note"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Checks & Notes Table */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 shadow-xs overflow-x-auto">
        {loadingChecks ? (
          <div className="py-10 text-center text-slate-400 text-xs">{isTr ? "Yükleniyor..." : "Loading..."}</div>
        ) : filteredChecksNotes.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            {isTr ? "Kayıtlı çek veya kambiyo senedi bulunamadı. Faturalardan, Cari Hesaplardan veya 'Yeni Çek / Senet' butonundan ekleyebilirsiniz." : "No checks or promissory notes found."}
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[820px] text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Vade" : "Due Date"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Evrak / No" : "Instrument / No"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Yön" : "Dir"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Cari / İlgili" : "Party"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Banka / Keşideci" : "Bank"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-right">{isTr ? "Tutar" : "Amount"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-center">{isTr ? "Durum" : "Status"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Tahsil / Ödeme Hesabı" : "Account"}</th>
                <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase text-center">{isTr ? "İşlem" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredChecksNotes.map((cn: any) => {
                const isOverdue = cn.status === "portfolio" && cn.due_date && new Date(cn.due_date) < new Date(new Date().toISOString().split("T")[0]);
                const statusBadgeMap: Record<string, { label: string; cls: string }> = {
                  portfolio: { label: isTr ? "Portföyde" : "Portfolio", cls: "bg-amber-50 text-amber-800 border-amber-200" },
                  collected: { label: isTr ? "Tahsil Edildi" : "Collected", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                  paid: { label: isTr ? "Ödendi" : "Paid", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                  endorsed: { label: isTr ? "Ciro Edildi" : "Endorsed", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
                  bounced: { label: isTr ? "Karşılıksız" : "Bounced", cls: "bg-rose-50 text-rose-700 border-rose-200" },
                  cancelled: { label: isTr ? "İptal" : "Cancelled", cls: "bg-slate-100 text-slate-500 border-slate-200" }
                };
                const st = statusBadgeMap[cn.status] || statusBadgeMap.portfolio;

                return (
                  <tr key={cn.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2 px-2.5 whitespace-nowrap font-medium">
                      <span className={isOverdue ? "text-rose-600 font-semibold" : "text-slate-700"}>
                        {cn.due_date ? new Date(cn.due_date).toLocaleDateString("tr-TR") : "-"}
                      </span>
                      {isOverdue && (
                        <span className="block text-[9px] text-rose-600 font-semibold">{isTr ? "Vadesi Geçti" : "Overdue"}</span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-800">{cn.document_no}</span>
                      <span className="block text-[10px] text-slate-500">
                        {cn.instrument_type === "promissory_note" ? (isTr ? "Kambiyo Senedi" : "Note") : (isTr ? "Çek" : "Check")}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        cn.direction === "received"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}>
                        {cn.direction === "received" ? (isTr ? "Alınan" : "Received") : (isTr ? "Verilen" : "Issued")}
                      </span>
                    </td>
                    <td className="py-2 px-2.5">
                      <span className="font-medium text-slate-800">{cn.company_title || cn.contact_name || "-"}</span>
                      {cn.source_type && cn.source_type !== "manual" && (
                        <span className="block text-[9px] text-indigo-600">
                          {cn.source_type === "sales_invoice" ? (isTr ? "Satış Faturasından" : "From Sales Inv.") :
                           cn.source_type === "purchase_invoice" ? (isTr ? "Alış Faturasından" : "From Purchase Inv.") :
                           (isTr ? "Cari İşlemden" : "From Ledger")}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600">
                      <div>{cn.bank_name || "-"}</div>
                      {cn.drawer_name && <div className="text-[10px] text-slate-400">{cn.drawer_name}</div>}
                    </td>
                    <td className="py-2 px-2.5 text-right whitespace-nowrap font-semibold text-slate-900">
                      {formatMoney(cn.amount, cn.currency)} <span className="text-[10px] text-slate-400">{cn.currency}</span>
                    </td>
                    <td className="py-2 px-2.5 text-center whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-[11px] text-slate-600">
                      {cn.collection_account_name ? (
                        <span className="font-medium text-indigo-700">{cn.collection_account_name}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-center whitespace-nowrap">
                      {isViewer ? (
                        <span className="text-[10px] text-slate-400">—</span>
                      ) : confirmDeleteCheckId === cn.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded p-0.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteCheck(cn.id)}
                            className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-medium cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCheckId(null)}
                            className="px-1.5 py-0.5 text-slate-600 rounded text-[10px] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {cn.status === "portfolio" && (
                            <button
                              type="button"
                              onClick={() => onStartSettleCheck(cn)}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold text-white cursor-pointer ${
                                cn.direction === "received"
                                  ? "bg-emerald-600 hover:bg-emerald-700"
                                  : "bg-indigo-600 hover:bg-indigo-700"
                              }`}
                            >
                              {cn.direction === "received" ? (isTr ? "Tahsil Et" : "Collect") : (isTr ? "Öde" : "Pay")}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEditCheck(cn)}
                            className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                            title={isTr ? "Düzenle" : "Edit"}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCheckId(cn.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title={isTr ? "Sil" : "Delete"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
