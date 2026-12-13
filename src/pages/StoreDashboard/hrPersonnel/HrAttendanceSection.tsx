import React from "react";
import {
  MapPin,
  Printer,
  Trash2,
  Clock,
  FileSpreadsheet,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { fmtDate, fmtHours, fmtTime, getAuthHeaders } from "./hrUtils";

interface HrAttendanceSectionProps {
  isViewer?: boolean;
  storeId: number;
  storeSlug: string;
  portalBaseUrl: string;
  checkpoints: any[];
  overview: any;
  attendanceLogs: any[];
  attendanceMode: "day" | "month";
  setAttendanceMode: (mode: "day" | "month") => void;
  attendanceDate: string;
  setAttendanceDate: (date: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  branchFilter: string;
  setBranchFilter: (branch: string) => void;
  setEditingCheckpoint: (cp: any) => void;
  handlePrintQr: (cp: any) => void;
  handleRotateQr: (cp: any) => void;
  onOpenManualAttendance: () => void;
  handleExportAttendanceExcel: () => void;
  fetchAttendance: () => void;
  fetchOverviewAndEmployees: () => void;
}

export const HrAttendanceSection: React.FC<HrAttendanceSectionProps> = ({
  isViewer = false,
  storeId,
  storeSlug,
  portalBaseUrl,
  checkpoints,
  overview,
  attendanceLogs,
  attendanceMode,
  setAttendanceMode,
  attendanceDate,
  setAttendanceDate,
  selectedMonth,
  setSelectedMonth,
  branchFilter,
  setBranchFilter,
  setEditingCheckpoint,
  handlePrintQr,
  handleRotateQr,
  onOpenManualAttendance,
  handleExportAttendanceExcel,
  fetchAttendance,
  fetchOverviewAndEmployees,
}) => (
  <div className="space-y-4">
    {/* Store & Warehouse QR / GPS Checkpoints */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Mağaza & Depo Giriş QR Kontrol Noktaları
          </h2>
          <p className="text-[11px] text-slate-500">
            Her lokasyonun kapı QR afişini yazdırın ve GPS yarıçapını tanımlayın.
          </p>
        </div>
        {storeSlug && (
          <a
            href={portalBaseUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Mobil Portalı Aç</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {checkpoints.map((cp) => {
          const hasGps = cp.latitude !== null && cp.longitude !== null;
          return (
            <div key={cp.branch_id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {cp.label}
                  <span className="text-slate-400 font-normal"> · {cp.branch_type === "WAREHOUSE" ? "Depo" : "Mağaza / Şube"}</span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {hasGps ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      GPS Tanımlı ({cp.radius_meters} m{cp.strict_gps ? " · Katı Kural" : ""})
                    </span>
                  ) : (
                    <span className="text-amber-600">GPS tanımlanmadı (yalnızca QR doğrulama)</span>
                  )}
                  <span> · Mesai: {cp.work_start || "09:00"}–{cp.work_end || "18:00"}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!isViewer && (
                  <button
                    type="button"
                    onClick={() => setEditingCheckpoint(cp)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Konum Ayarla</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handlePrintQr(cp)}
                  className="h-8 px-2.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>QR Afişi Yazdır</span>
                </button>
                {!isViewer && (
                  <button
                    type="button"
                    title="QR kodunu yenile"
                    onClick={() => handleRotateQr(cp)}
                    className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* Live On-Site vs Not Checked In */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Şu An İşyerinde ({overview?.on_site_list?.length || 0})</h3>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400">Canlı</span>
        </div>
        {!overview?.on_site_list?.length ? (
          <p className="text-xs text-slate-500 py-3">Şu an aktif girişi bulunan personel yok.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto">
            {overview.on_site_list.map((a: any) => (
              <div key={a.id} className="py-1.5 flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {a.full_name} <span className="text-slate-400 font-normal">· {a.checkpoint_label || "Merkez"}</span>
                </span>
                <span className="tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                  {fmtTime(a.check_in_at)}
                  {a.break_started_at ? " · Molada" : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Bugün Henüz Giriş Yapmayanlar ({overview?.not_checked_in_list?.length || 0})</h3>
        </div>
        {!overview?.not_checked_in_list?.length ? (
          <p className="text-xs text-slate-500 py-3">Tüm aktif personeller bugün giriş yaptı.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto">
            {overview.not_checked_in_list.map((e: any) => (
              <div key={e.id} className="py-1.5 flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {e.full_name} <span className="text-slate-400 font-normal">· {e.branch_name}</span>
                </span>
                <span className="tabular-nums text-slate-500 shrink-0">Vardiya {e.shift_start || "09:00"}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Attendance Log Table */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setAttendanceMode("day")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${attendanceMode === "day" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
            >
              Günlük
            </button>
            <button
              type="button"
              onClick={() => setAttendanceMode("month")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${attendanceMode === "month" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
            >
              Aylık
            </button>
          </div>
          {attendanceMode === "day" ? (
            <input
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="h-8 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-xs text-slate-900 dark:text-slate-100"
            />
          ) : (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-8 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-xs text-slate-900 dark:text-slate-100"
            />
          )}
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="h-8 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">Tüm Şube / Depolar</option>
            {checkpoints.map((cp) => (
              <option key={cp.branch_id} value={cp.branch_id}>{cp.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          {!isViewer && (
            <button
              type="button"
              onClick={onOpenManualAttendance}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Manuel Puantaj</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportAttendanceExcel}
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2 font-medium">Tarih</th>
              <th className="px-3 py-2 font-medium">Personel</th>
              <th className="px-3 py-2 font-medium">Lokasyon</th>
              <th className="px-3 py-2 font-medium">Giriş / Çıkış</th>
              <th className="px-3 py-2 font-medium text-right">Çalışma</th>
              <th className="px-3 py-2 font-medium text-right">Gecikme / Mesai</th>
              <th className="px-3 py-2 font-medium">Doğrulama</th>
              <th className="px-3 py-2 font-medium text-right">Sil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {attendanceLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  Seçili dönem için puantaj kaydı bulunamadı.
                </td>
              </tr>
            ) : (
              attendanceLogs.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2 tabular-nums text-slate-600 dark:text-slate-400">{fmtDate(a.work_date)}</td>
                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                    {a.full_name}
                    <span className="text-slate-400 font-normal"> · {a.role_title}</span>
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{a.checkpoint_label || a.branch_name || "Merkez"}</td>
                  <td className="px-3 py-2 tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {fmtTime(a.check_in_at)} – {fmtTime(a.check_out_at)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtHours(a.worked_minutes)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {Number(a.late_minutes || 0) > 0 && <span className="text-amber-600 font-medium">{a.late_minutes} dk geç</span>}
                    {Number(a.late_minutes || 0) > 0 && Number(a.overtime_minutes || 0) > 0 && " · "}
                    {Number(a.overtime_minutes || 0) > 0 && <span className="text-emerald-700 font-medium">+{a.overtime_minutes} dk mesai</span>}
                    {!a.late_minutes && !a.overtime_minutes && "—"}
                  </td>
                  <td className="px-3 py-2 text-[11px] tabular-nums">
                    {a.verification_status === "qr_gps_verified" ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">QR+GPS ({a.check_in_distance_m ?? 0} m)</span>
                    ) : a.verification_status === "out_of_range" ? (
                      <span className="text-red-600 font-medium">Mesafe Dışı ({a.check_in_distance_m} m)</span>
                    ) : a.verification_status === "manual_admin" ? (
                      <span className="text-slate-500">Yönetici Manuel</span>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-400">QR Doğrulandı</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {!isViewer && (
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await fetch(`/api/store/hr/attendance/${a.id}?storeId=${storeId}`, {
                            method: "DELETE",
                            headers: getAuthHeaders(),
                          });
                          if (r.ok) {
                            toast.success("Puantaj silindi.");
                            fetchAttendance();
                            fetchOverviewAndEmployees();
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
