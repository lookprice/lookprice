import React from "react";
import { Plus, Trash2, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { PAYROLL_LABELS, fmtDate, getAuthHeaders } from "./hrUtils";

interface HrPayrollSectionProps {
  isViewer?: boolean;
  storeId: number;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  payrollData: any;
  onOpenPayrollModal: (prefill: any | null) => void;
  handleExportPayrollExcel: () => void;
  fetchPayroll: () => void;
  fetchOverviewAndEmployees: () => void;
}

export const HrPayrollSection: React.FC<HrPayrollSectionProps> = ({
  isViewer = false,
  storeId,
  selectedMonth,
  setSelectedMonth,
  payrollData,
  onOpenPayrollModal,
  handleExportPayrollExcel,
  fetchPayroll,
  fetchOverviewAndEmployees,
}) => (
  <div className="space-y-4">
    {/* Pending Mobile Advance Requests */}
    {payrollData?.pending_requests?.length > 0 && (
      <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5 space-y-2">
        <h3 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
          Onay Bekleyen Mobil Avans Talepleri ({payrollData.pending_requests.length})
        </h3>
        <div className="divide-y divide-amber-200/60 dark:divide-amber-800/60">
          {payrollData.pending_requests.map((req: any) => (
            <div key={req.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{req.full_name}</span>
                <span className="text-slate-600 dark:text-slate-400"> · {req.description || "Avans talebi"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {Number(req.amount || 0).toLocaleString("tr-TR")} {req.currency}
                </span>
                {!isViewer && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPayrollModal({
                          employee_id: req.employee_id,
                          item_type: "advance",
                          amount: Number(req.amount),
                          currency: req.currency,
                          pending_ledger_id: req.id,
                        })
                      }
                      className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-medium cursor-pointer"
                    >
                      Onayla & Öde
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/store/hr/payroll/ledger/${req.id}/status?storeId=${storeId}`, {
                          method: "PUT",
                          headers: getAuthHeaders({ "Content-Type": "application/json" }),
                          body: JSON.stringify({ status: "rejected" }),
                        });
                        toast.success("Avans talebi reddedildi.");
                        fetchPayroll();
                        fetchOverviewAndEmployees();
                      }}
                      className="px-2.5 py-1 rounded-md border border-red-300 text-red-700 font-medium cursor-pointer"
                    >
                      Reddet
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Monthly Payroll Sheet */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-8 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs tabular-nums text-slate-900 dark:text-slate-100"
          />
          <span className="text-xs text-slate-500">
            Gelir & Gider / Kasa ile çift yönlü senkronize
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportPayrollExcel}
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel Bordro</span>
          </button>
          {!isViewer && (
            <button
              type="button"
              onClick={() => onOpenPayrollModal(null)}
              className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ödeme / Avans Gir</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2 font-medium">Personel</th>
              <th className="px-3 py-2 font-medium text-right">Puantaj</th>
              <th className="px-3 py-2 font-medium text-right">Sabit + Destek</th>
              <th className="px-3 py-2 font-medium text-right">Avans</th>
              <th className="px-3 py-2 font-medium text-right">Ödenen Maaş</th>
              <th className="px-3 py-2 font-medium text-right">Net Kalan</th>
              <th className="px-3 py-2 font-medium text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {(payrollData?.sheet || []).length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Aktif personel bulunamadı.</td></tr>
            ) : (
              payrollData.sheet.map((row: any) => (
                <tr key={row.employee_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{row.full_name}</p>
                    <p className="text-[11px] text-slate-500">{row.role_title} · {row.branch_name}</p>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                    {row.worked_days} gün{row.overtime_minutes > 0 ? ` · +${Math.round(row.overtime_minutes / 60)}s` : ""}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-900 dark:text-slate-100">
                    {(row.base_salary + row.meal_transport).toLocaleString("tr-TR")} {row.currency}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-amber-700 dark:text-amber-400">
                    {row.paid_advances > 0 ? `-${row.paid_advances.toLocaleString("tr-TR")}` : "0"}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                    {row.paid_salary.toLocaleString("tr-TR")}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {row.is_settled ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Kapandı</span>
                    ) : (
                      `${row.remaining_net_payable.toLocaleString("tr-TR")} ${row.currency}`
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {!isViewer && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPayrollModal({
                              employee_id: row.employee_id,
                              item_type: "advance",
                              amount: 0,
                              currency: row.currency,
                            })
                          }
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Avans
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPayrollModal({
                              employee_id: row.employee_id,
                              item_type: "salary",
                              amount: row.remaining_net_payable > 0 ? row.remaining_net_payable : row.base_salary,
                              currency: row.currency,
                            })
                          }
                          className="px-2 py-1 rounded bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer"
                        >
                          Öde
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>

    {/* Ledger Entries for Period */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Dönem Ödeme & Gider Hareketleri ({selectedMonth})
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2 font-medium">Tarih</th>
              <th className="px-3 py-2 font-medium">Personel & Kalem</th>
              <th className="px-3 py-2 font-medium">Hesap / Finans Bağlantısı</th>
              <th className="px-3 py-2 font-medium text-right">Tutar</th>
              <th className="px-3 py-2 font-medium text-right">Sil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {(payrollData?.ledger || []).length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">Bu dönem için ödeme hareketi yok.</td></tr>
            ) : (
              payrollData.ledger.map((item: any) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 tabular-nums text-slate-500">{fmtDate(item.payment_date || item.created_at)}</td>
                  <td className="px-3 py-2">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{item.full_name}</span>
                    <span className="text-slate-400"> · {PAYROLL_LABELS[item.item_type] || item.item_type}</span>
                    {item.description && <span className="text-slate-500"> · {item.description}</span>}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400">
                    {item.account_name || item.payment_method}
                    {item.portfolio_transaction_id ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium"> · Finans #{item.portfolio_transaction_id}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {Number(item.amount || 0).toLocaleString("tr-TR")} {item.currency}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {!isViewer && (
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await fetch(`/api/store/hr/payroll/ledger/${item.id}?storeId=${storeId}`, {
                            method: "DELETE",
                            headers: getAuthHeaders(),
                          });
                          if (r.ok) {
                            toast.success("Ödeme ve bağlı finans gideri silindi.");
                            fetchPayroll();
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
