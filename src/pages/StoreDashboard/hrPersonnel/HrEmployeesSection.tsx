import React from "react";
import { Search } from "lucide-react";
import { fmtDate } from "./hrUtils";

interface HrEmployeesSectionProps {
  isViewer?: boolean;
  storeName: string;
  loading: boolean;
  checkpoints: any[];
  filteredEmployees: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  branchFilter: string;
  setBranchFilter: (branch: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  setDetailEmployeeId: (id: number | null) => void;
  onAddFirstEmployee: () => void;
  onEditEmployee: (emp: any) => void;
}

export const HrEmployeesSection: React.FC<HrEmployeesSectionProps> = ({
  isViewer = false,
  storeName,
  loading,
  checkpoints,
  filteredEmployees,
  searchQuery,
  setSearchQuery,
  branchFilter,
  setBranchFilter,
  statusFilter,
  setStatusFilter,
  setDetailEmployeeId,
  onAddFirstEmployee,
  onEditEmployee,
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-56">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ad, telefon, görev ara..."
            className="w-full h-8 pl-8 pr-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="h-8 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
        >
          <option value="all">Tüm Şube / Depolar</option>
          {checkpoints.map((cp) => (
            <option key={cp.branch_id} value={cp.branch_id}>{cp.label}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
        >
          <option value="active">Aktif Personel</option>
          <option value="inactive">İşten Ayrılanlar</option>
          <option value="all">Tümü</option>
        </select>
      </div>
      <span className="text-[11px] text-slate-500 tabular-nums">{filteredEmployees.length} kayıt</span>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th className="px-3 py-2 font-medium">Personel</th>
            <th className="px-3 py-2 font-medium">Şube / Depo</th>
            <th className="px-3 py-2 font-medium">Vardiya</th>
            <th className="px-3 py-2 font-medium text-right">Aylık Maaş</th>
            <th className="px-3 py-2 font-medium">İşe Giriş</th>
            <th className="px-3 py-2 font-medium text-right">İşlem</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Yükleniyor...</td></tr>
          ) : filteredEmployees.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center space-y-2">
                <p className="text-slate-500">Henüz personel kaydı bulunmuyor.</p>
                {!isViewer && (
                  <button
                    type="button"
                    onClick={onAddFirstEmployee}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                  >
                    İlk Personeli Ekle
                  </button>
                )}
              </td>
            </tr>
          ) : (
            filteredEmployees.map((emp) => (
              <tr
                key={emp.id}
                onClick={() => setDetailEmployeeId(emp.id)}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <td className="px-3 py-2">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{emp.full_name}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {emp.role_title} · {emp.phone}
                  </p>
                </td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                  {emp.branch_name || storeName}
                  <span className="text-slate-400"> · {emp.branch_type === "WAREHOUSE" ? "Depo" : "Mağaza"}</span>
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-700 dark:text-slate-300">
                  {emp.shift_start} – {emp.shift_end}
                </td>
                <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {Number(emp.base_salary || 0).toLocaleString("tr-TR")} {emp.salary_currency || "TRY"}
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-600 dark:text-slate-400">
                  {fmtDate(emp.start_date)}
                </td>
                <td className="px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailEmployeeId(emp.id)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Dosya
                    </button>
                    {!isViewer && (
                      <button
                        type="button"
                        onClick={() => onEditEmployee(emp)}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Düzenle
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
