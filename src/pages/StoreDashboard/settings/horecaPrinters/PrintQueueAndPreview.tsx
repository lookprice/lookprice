import React from "react";
import { CheckCircle2, AlertTriangle, Clock, Play, RotateCcw, Eye, X } from "lucide-react";

export interface PrintQueueAndPreviewProps {
  queueJobs: any[];
  queueCounts: {
    awaitingApproval: number;
    failed: number;
    pending: number;
    completedToday: number;
  };
  previewJob: any | null;
  setPreviewJob: (job: any | null) => void;
  onRetryOrApprove: (jobId: number, isApproval: boolean) => void;
  onDismissJob: (jobId: number) => void;
}

export const PrintQueueAndPreview: React.FC<PrintQueueAndPreviewProps> = ({
  queueJobs,
  queueCounts,
  previewJob,
  setPreviewJob,
  onRetryOrApprove,
  onDismissJob,
}) => {
  return (
    <>
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Canlı Yazdırma Kuyruğu & Son Fiş Hareketleri
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black">
            {queueCounts.awaitingApproval > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                {queueCounts.awaitingApproval} Onay Bekliyor
              </span>
            )}
            {queueCounts.failed > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 border border-rose-300">
                {queueCounts.failed} Hatalı
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
              Son 24s: {queueCounts.completedToday} Basıldı
            </span>
          </div>
        </div>

        {queueJobs.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            Henüz termal yazdırma kaydı yok. Yukarıdan &quot;Test Fişi Yazdır&quot; butonuna basarak bağlantıyı doğrulayabilirsiniz.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-200 sticky top-0 bg-white">
                <tr>
                  <th className="py-1.5 pr-2">Saat</th>
                  <th className="py-1.5 pr-2">Masa / Tip</th>
                  <th className="py-1.5 pr-2">İstasyon</th>
                  <th className="py-1.5 pr-2">Kaynak</th>
                  <th className="py-1.5 pr-2">Durum</th>
                  <th className="py-1.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queueJobs.map((job) => {
                  const isApproval = job.status === "awaiting_approval";
                  const isFailed = job.status === "failed";
                  const isDone = job.status === "completed";
                  return (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="py-1.5 pr-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(job.created_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className="font-bold text-slate-900">{job.table_label || "-"}</span>
                        <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                          job.ticket_type === "CANCELLATION"
                            ? "bg-rose-100 text-rose-800"
                            : job.ticket_type === "ADDITION"
                            ? "bg-amber-100 text-amber-900"
                            : job.ticket_type === "BILL"
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {job.ticket_type === "CANCELLATION"
                            ? "İPTAL"
                            : job.ticket_type === "ADDITION"
                            ? "İLAVE"
                            : job.ticket_type === "BILL"
                            ? "ADİSYON"
                            : job.ticket_type === "TEST"
                            ? "TEST"
                            : "YENİ"}
                        </span>
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${job.station === "kitchen" ? "bg-orange-100 text-orange-800" : "bg-sky-100 text-sky-800"}`}>
                          {job.printer_label || (job.station === "kitchen" ? "MUTFAK" : "BAR")}
                        </span>
                        <span className="ml-1 text-[10px] text-slate-400 font-mono">
                          ({job.target_printer})
                        </span>
                      </td>
                      <td className="py-1.5 pr-2 text-[11px] text-slate-600">
                        {job.source === "qr_menu" ? "QR Menü" : job.source === "waiter" ? "Garson" : job.source === "test" ? "Test" : "Kasa POS"}
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black ${
                          isDone
                            ? "bg-emerald-100 text-emerald-800"
                            : isApproval
                            ? "bg-amber-100 text-amber-900"
                            : isFailed
                            ? "bg-rose-100 text-rose-800"
                            : "bg-sky-100 text-sky-800"
                        }`}>
                          {isDone ? <CheckCircle2 className="w-3 h-3" /> : isFailed ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          <span>
                            {isDone ? "Basıldı" : isApproval ? "Onay Bekliyor" : isFailed ? "Hata" : job.status === "sent" ? "Gönderildi" : "Kuyrukta"}
                          </span>
                        </span>
                        {job.error_message && (
                          <div className="text-[10px] text-rose-700 font-semibold mt-0.5 max-w-[240px] truncate" title={job.error_message}>
                            {job.error_message}
                          </div>
                        )}
                      </td>
                      <td className="py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewJob(job)}
                            className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                            title="Fiş Önizle"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRetryOrApprove(job.id, isApproval)}
                            className={`px-2 py-1 rounded text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                              isApproval
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200"
                            }`}
                          >
                            {isApproval ? <Play className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                            <span>{isApproval ? "Onayla & Yazdır" : "Tekrar Bas"}</span>
                          </button>
                          {(isApproval || isFailed) && (
                            <button
                              type="button"
                              onClick={() => onDismissJob(job.id)}
                              className="p-1 bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-700 rounded cursor-pointer"
                              title="Gizle"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* TICKET PREVIEW MODAL */}
      {previewJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h5 className="text-xs font-black uppercase">
                  Termal Fiş Önizlemesi (#{previewJob.id})
                </h5>
                <p className="text-[10px] text-slate-300">
                  {previewJob.printer_label} · {previewJob.target_printer}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 max-h-[70vh] overflow-y-auto">
              <pre className="bg-white p-4 rounded-xl border border-slate-300 font-mono text-[11px] leading-snug text-slate-900 whitespace-pre-wrap shadow-inner">
                {previewJob.preview_text || "Önizleme verisi yok."}
              </pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
