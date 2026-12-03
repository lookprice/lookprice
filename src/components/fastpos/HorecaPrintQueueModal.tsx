import React, { useEffect, useState, useCallback } from "react";
import { Printer, X, RefreshCw, Play, RotateCcw, CheckCircle2, AlertTriangle, Clock, ChefHat, Wine } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../services/api";

interface HorecaPrintQueueModalProps {
  open: boolean;
  onClose: () => void;
  storeId?: number;
  onQueueChanged?: (counts: { awaitingApproval: number; failed: number; pending: number; completedToday: number }) => void;
}

export const HorecaPrintQueueModal: React.FC<HorecaPrintQueueModalProps> = ({
  open,
  onClose,
  storeId,
  onQueueChanged,
}) => {
  const [jobs, setJobs] = useState<any[]>([]);
  const [counts, setCounts] = useState({ awaitingApproval: 0, failed: 0, pending: 0, completedToday: 0 });
  const [loading, setLoading] = useState(false);

  const fetchQueue = useCallback(async () => {
    if (!storeId) return;
    try {
      setLoading(true);
      const res = await api.getHorecaPrintQueue(storeId);
      if (Array.isArray(res?.jobs)) setJobs(res.jobs);
      if (res?.counts) {
        setCounts(res.counts);
        onQueueChanged?.(res.counts);
      }
    } catch (err: any) {
      toast.error(err?.message || "Yazıcı kuyruğu alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [storeId, onQueueChanged]);

  useEffect(() => {
    if (open) fetchQueue();
  }, [open, fetchQueue]);

  if (!open) return null;

  const handleAction = async (jobId: number, isApproval: boolean) => {
    if (!storeId) return;
    try {
      const res = await api.retryHorecaPrintJob(jobId, storeId);
      if (res?.success) {
        toast.success(isApproval ? "Sipariş onaylandı ve yazıcıya gönderildi!" : "Fiş tekrar yazıcıya gönderildi.");
        fetchQueue();
      } else {
        toast.error(res?.error || "Yazdırma başlatılamadı.");
      }
    } catch (err: any) {
      toast.error(err?.message || "İşlem başarısız.");
    }
  };

  const handleDismiss = async (jobId: number) => {
    if (!storeId) return;
    try {
      await api.dismissHorecaPrintJob(jobId, storeId);
      fetchQueue();
    } catch {
      toast.error("Kayıt gizlenemedi.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* High-contrast dark header */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Mutfak & Bar Yazıcı Kuyruğu</h3>
              <p className="text-[11px] text-slate-300">
                Onay bekleyen QR siparişleri ve hatalı fişleri tek tıkla yazdırabilirsiniz.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchQueue}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Yenile"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 text-[11px] font-black shrink-0">
          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">
            Onay Bekleyen: {counts.awaitingApproval}
          </span>
          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">
            Hatalı: {counts.failed}
          </span>
          <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800">
            Kuyrukta: {counts.pending}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
            Son 24s Basılan: {counts.completedToday}
          </span>
        </div>

        {/* Scrollable Job List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {jobs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Henüz mutfak/bar yazdırma kaydı bulunmuyor.
            </div>
          ) : (
            jobs.map((job) => {
              const isApproval = job.status === "awaiting_approval";
              const isFailed = job.status === "failed";
              const isDone = job.status === "completed";
              const isKitchen = job.station === "kitchen";
              const items = Array.isArray(job.items_json) ? job.items_json : [];

              return (
                <div
                  key={job.id}
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                    isApproval
                      ? "bg-amber-50/70 border-amber-300"
                      : isFailed
                      ? "bg-rose-50/70 border-rose-300"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black ${
                        isKitchen ? "bg-orange-100 text-orange-800" : "bg-sky-100 text-sky-800"
                      }`}>
                        {isKitchen ? <ChefHat className="w-3 h-3" /> : <Wine className="w-3 h-3" />}
                        {job.printer_label || (isKitchen ? "MUTFAK" : "BAR")}
                      </span>
                      <span className="font-black text-xs text-slate-900">{job.table_label || "Masa"}</span>
                      <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-black text-slate-700">
                        {job.ticket_type === "CANCELLATION"
                          ? "İPTAL FİŞİ"
                          : job.ticket_type === "ADDITION"
                          ? "İLAVE"
                          : job.ticket_type === "BILL"
                          ? "ADİSYON"
                          : job.ticket_type === "TEST"
                          ? "TEST"
                          : "YENİ SİPARİŞ"}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(job.created_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-black ${
                        isDone
                          ? "bg-emerald-100 text-emerald-800"
                          : isApproval
                          ? "bg-amber-200 text-amber-950"
                          : isFailed
                          ? "bg-rose-200 text-rose-950"
                          : "bg-sky-100 text-sky-800"
                      }`}>
                        {isDone ? <CheckCircle2 className="w-3 h-3" /> : isFailed ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {isDone ? "Basıldı" : isApproval ? "Onay Bekliyor" : isFailed ? "Hata" : "Gönderildi"}
                      </span>
                    </div>
                    {items.length > 0 && (
                      <p className="text-[11px] text-slate-700 font-medium mt-1 truncate">
                        {items.map((it: any) => `${it.quantity}x ${it.name}`).join(" · ")}
                      </p>
                    )}
                    {job.error_message && (
                      <p className="text-[10px] text-rose-700 font-bold mt-0.5">{job.error_message}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAction(job.id, isApproval)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer ${
                        isApproval
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-indigo-600 hover:bg-indigo-700 text-white"
                      }`}
                    >
                      {isApproval ? <Play className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                      <span>{isApproval ? "Onayla & Yazdır" : "Tekrar Bas"}</span>
                    </button>
                    {(isApproval || isFailed) && (
                      <button
                        type="button"
                        onClick={() => handleDismiss(job.id)}
                        className="p-1.5 rounded-lg bg-white hover:bg-rose-100 text-slate-500 hover:text-rose-700 border border-slate-200 cursor-pointer"
                        title="Gizle"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
