import React from "react";
import {
  Plus,
  Printer,
  Download,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { printAssetCustodyReceipt } from "../../../utils/hrPrintHelpers";
import { ASSET_CATEGORIES, LEAVE_LABELS, fmtDate, getAuthHeaders } from "./hrUtils";

interface HrLeavesSectionProps {
  isViewer?: boolean;
  storeId: number;
  storeName: string;
  leaveSubView: "requests" | "balances";
  setLeaveSubView: (view: "requests" | "balances") => void;
  leavesData: { leaves: any[]; balances: any[] };
  onOpenLeaveModal: () => void;
  handleLeaveStatus: (id: number, status: "approved" | "rejected") => void;
  fetchLeaves: () => void;
}

export const HrLeavesSection: React.FC<HrLeavesSectionProps> = ({
  isViewer = false,
  storeId,
  storeName,
  leaveSubView,
  setLeaveSubView,
  leavesData,
  onOpenLeaveModal,
  handleLeaveStatus,
  fetchLeaves,
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
        <button
          type="button"
          onClick={() => setLeaveSubView("requests")}
          className={`px-3 py-1 rounded-md font-medium cursor-pointer ${leaveSubView === "requests" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
        >
          İzin Talepleri & Kayıtlar
        </button>
        <button
          type="button"
          onClick={() => setLeaveSubView("balances")}
          className={`px-3 py-1 rounded-md font-medium cursor-pointer ${leaveSubView === "balances" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
        >
          Yıllık İzin Bakiyeleri
        </button>
      </div>
      {!isViewer && (
        <button
          type="button"
          onClick={onOpenLeaveModal}
          className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>İzin Ekle</span>
        </button>
      )}
    </div>

    {leaveSubView === "requests" ? (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2 font-medium">Personel</th>
              <th className="px-3 py-2 font-medium">Tür & Tarih</th>
              <th className="px-3 py-2 font-medium text-right">Gün</th>
              <th className="px-3 py-2 font-medium">Açıklama / Çakışma</th>
              <th className="px-3 py-2 font-medium">Durum</th>
              <th className="px-3 py-2 font-medium text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {leavesData.leaves.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Henüz izin kaydı yok.</td></tr>
            ) : (
              leavesData.leaves.map((lv) => (
                <tr key={lv.id}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{lv.full_name}</p>
                    <p className="text-[11px] text-slate-500">{lv.branch_name || storeName}</p>
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{LEAVE_LABELS[lv.leave_type] || lv.leave_type}</p>
                    <p className="text-[11px] text-slate-500">{fmtDate(lv.start_date)} – {fmtDate(lv.end_date)}</p>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold">{lv.days_count}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                    <span>{lv.reason || "—"}</span>
                    {lv.branch_conflicts?.length > 0 && (
                      <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                        Çakışma ({lv.branch_name}): {lv.branch_conflicts.join(", ")}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2 font-medium">
                    <span className={lv.status === "approved" ? "text-emerald-700" : lv.status === "rejected" ? "text-red-600" : "text-amber-600"}>
                      {lv.status === "approved" ? "Onaylı" : lv.status === "rejected" ? "Reddedildi" : "Bekliyor"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {!isViewer && (
                      <div className="inline-flex items-center gap-1">
                        {lv.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleLeaveStatus(lv.id, "approved")}
                              className="px-2 py-1 rounded bg-emerald-700 text-white font-medium cursor-pointer"
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLeaveStatus(lv.id, "rejected")}
                              className="px-2 py-1 rounded border border-red-300 text-red-700 font-medium cursor-pointer"
                            >
                              Reddet
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/store/hr/leaves/${lv.id}?storeId=${storeId}`, { method: "DELETE", headers: getAuthHeaders() });
                            toast.success("İzin kaydı silindi.");
                            fetchLeaves();
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2 font-medium">Personel</th>
              <th className="px-3 py-2 font-medium">İşe Giriş & Kıdem</th>
              <th className="px-3 py-2 font-medium text-right">Yıllık Hak</th>
              <th className="px-3 py-2 font-medium text-right">Kullanılan</th>
              <th className="px-3 py-2 font-medium text-right">Kalan Bakiye</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {leavesData.balances.map((b) => (
              <tr key={b.employee_id}>
                <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                  {b.full_name} <span className="text-slate-400 font-normal">· {b.branch_name}</span>
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-600 dark:text-slate-400">
                  {fmtDate(b.start_date)} ({b.tenure_years} yıl)
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{b.entitled_days} gün</td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-600">{b.used_days} gün</td>
                <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                  {b.remaining_days} gün
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

interface HrDossierSectionProps {
  isViewer?: boolean;
  storeId: number;
  storeName: string;
  overview: any;
  dossierSubView: "documents" | "assets";
  setDossierSubView: (view: "documents" | "assets") => void;
  documents: any[];
  assets: any[];
  onOpenDocModal: () => void;
  onOpenAssetModal: () => void;
  handleDownloadDoc: (docId: number, fileName: string) => void;
  handleReturnAsset: (assetId: number) => void;
  fetchDossier: () => void;
  fetchOverviewAndEmployees: () => void;
}

export const HrDossierSection: React.FC<HrDossierSectionProps> = ({
  isViewer = false,
  storeId,
  storeName,
  overview,
  dossierSubView,
  setDossierSubView,
  documents,
  assets,
  onOpenDocModal,
  onOpenAssetModal,
  handleDownloadDoc,
  handleReturnAsset,
  fetchDossier,
  fetchOverviewAndEmployees,
}) => (
  <div className="space-y-4">
    {overview?.expiring_documents_list?.length > 0 && (
      <div className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs flex flex-wrap items-center gap-2 text-red-900 dark:text-red-200">
        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
        <span>
          <strong>Süresi Dolmak Üzere / Geçmiş Belgeler:</strong>{" "}
          {overview.expiring_documents_list
            .slice(0, 4)
            .map((d: any) => `${d.full_name} (${d.title} · ${fmtDate(d.expiry_date)})`)
            .join(" · ")}
        </span>
      </div>
    )}

    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setDossierSubView("documents")}
            className={`px-3 py-1 rounded-md font-medium cursor-pointer ${dossierSubView === "documents" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
          >
            Özlük Belgeleri ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setDossierSubView("assets")}
            className={`px-3 py-1 rounded-md font-medium cursor-pointer ${dossierSubView === "assets" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-500"}`}
          >
            Zimmet Takibi ({assets.length})
          </button>
        </div>
        {!isViewer && (dossierSubView === "documents" ? (
          <button
            type="button"
            onClick={onOpenDocModal}
            className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Belge Yükle</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAssetModal}
            className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Zimmet Ver</span>
          </button>
        ))}
      </div>

      {dossierSubView === "documents" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2 font-medium">Personel</th>
                <th className="px-3 py-2 font-medium">Belge</th>
                <th className="px-3 py-2 font-medium">Geçerlilik Bitiş</th>
                <th className="px-3 py-2 font-medium text-right">Dosya / İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Yüklenmiş özlük belgesi bulunmuyor.</td></tr>
              ) : (
                documents.map((doc) => {
                  const isExpired = doc.expiry_date && new Date(doc.expiry_date) < new Date();
                  const isSoon = doc.expiry_date && !isExpired && (new Date(doc.expiry_date).getTime() - Date.now()) < 30 * 86400000;
                  return (
                    <tr key={doc.id}>
                      <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{doc.full_name}</td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{doc.title}</span>
                        {doc.file_name && <span className="text-slate-400"> · {doc.file_name}</span>}
                      </td>
                      <td className="px-3 py-2 tabular-nums">
                        {doc.expiry_date ? (
                          <span className={isExpired ? "text-red-600 font-semibold" : isSoon ? "text-amber-600 font-semibold" : "text-slate-600 dark:text-slate-400"}>
                            {fmtDate(doc.expiry_date)} {isExpired ? "(Süresi Doldu)" : isSoon ? "(Yaklaşıyor)" : ""}
                          </span>
                        ) : (
                          <span className="text-slate-400">Süresiz</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {doc.has_file && (
                            <button
                              type="button"
                              onClick={() => handleDownloadDoc(doc.id, doc.file_name)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>İndir</span>
                            </button>
                          )}
                          {!isViewer && (
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/store/hr/documents/${doc.id}?storeId=${storeId}`, { method: "DELETE", headers: getAuthHeaders() });
                                toast.success("Belge silindi.");
                                fetchDossier();
                                fetchOverviewAndEmployees();
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2 font-medium">Personel</th>
                <th className="px-3 py-2 font-medium">Demirbaş / Seri No</th>
                <th className="px-3 py-2 font-medium">Teslim / Durum</th>
                <th className="px-3 py-2 font-medium text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assets.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Henüz zimmet kaydı yok.</td></tr>
              ) : (
                assets.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{a.full_name}</td>
                    <td className="px-3 py-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{a.asset_name}</span>
                      <span className="text-slate-400"> · {ASSET_CATEGORIES[a.category] || a.category}</span>
                      {a.serial_no && <span className="font-mono text-[11px] text-slate-500"> · {a.serial_no}</span>}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      <span className={a.status === "assigned" ? "text-emerald-700 font-medium" : "text-slate-500"}>
                        {a.status === "assigned" ? `Zimmetli (${fmtDate(a.assigned_date)})` : `İade (${fmtDate(a.return_date)})`}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            printAssetCustodyReceipt({
                              storeName,
                              employeeName: a.full_name,
                              employeeRole: a.role_title,
                              employeeTc: a.tc_no,
                              employeePhone: a.phone,
                              assets: assets.filter((x) => x.employee_id === a.employee_id),
                            })
                          }
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Tutanak</span>
                        </button>
                        {!isViewer && a.status === "assigned" && (
                          <button
                            type="button"
                            onClick={() => handleReturnAsset(a.id)}
                            className="px-2 py-1 rounded bg-slate-900 text-white font-medium cursor-pointer"
                          >
                            İade Al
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
      )}
    </div>
  </div>
);
