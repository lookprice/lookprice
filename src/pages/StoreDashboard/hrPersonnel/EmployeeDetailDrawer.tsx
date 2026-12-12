import React, { useState } from "react";
import {
  X,
  Copy,
  Check,
  KeyRound,
  Printer,
  FileText,
  Download,
  RefreshCw,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { printAssetCustodyReceipt } from "../../../utils/hrPrintHelpers";
import { getAuthHeaders } from "./hrModalAuth";

export function EmployeeDetailDrawer({
  storeId,
  storeName,
  portalBaseUrl,
  employeeId,
  onClose,
  onEdit,
  onRefreshParent,
}: {
  storeId: number;
  storeName: string;
  portalBaseUrl: string;
  employeeId: number;
  onClose: () => void;
  onEdit: (emp: any) => void;
  onRefreshParent: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [resetPinResult, setResetPinResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/store/hr/employees/${employeeId}/detail?storeId=${storeId}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Detay yüklenemedi.");
      setDetail(data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadDetail();
  }, [employeeId, storeId]);

  const handleResetPin = async () => {
    try {
      const res = await fetch(
        `/api/store/hr/employees/${employeeId}/reset-pin?storeId=${storeId}`,
        {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({}),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "PIN sıfırlanamadı.");
      setResetPinResult(data.pin);
      toast.success(`Yeni 4 haneli PIN oluşturuldu: ${data.pin}`);
      onRefreshParent();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDownloadDoc = async (docId: number, fileName: string) => {
    try {
      const res = await fetch(`/api/store/hr/documents/${docId}/download?storeId=${storeId}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Dosya indirilemedi.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || `belge-${docId}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const copyInviteText = () => {
    if (!detail?.employee) return;
    const text = `${storeName} Personel Giriş Portalı\nLink: ${portalBaseUrl}\nTelefon: ${detail.employee.phone}${resetPinResult ? `\nPIN: ${resetPinResult}` : ""}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Personel giriş bilgileri kopyalandı.");
    setTimeout(() => setCopied(false), 2000);
  };

  const emp = detail?.employee;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {emp?.full_name || "Personel Kartı"}
            </h3>
            {emp && (
              <p className="text-[11px] text-slate-500 truncate">
                {emp.role_title} · {emp.branch_name || "Merkez"} · {emp.phone}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {emp && (
              <button
                type="button"
                onClick={() => onEdit(emp)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Düzenle
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading || !detail ? (
          <div className="flex-1 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-slate-400 animate-spin" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
            {/* Self-Service PIN & Portal Access */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Mobil Self-Servis Erişimi
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetPin}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Yeni PIN Üret</span>
                  </button>
                  <button
                    type="button"
                    onClick={copyInviteText}
                    className="px-2.5 py-1 rounded-md bg-slate-900 dark:bg-indigo-600 text-white font-medium flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Bilgi Kopyala</span>
                  </button>
                </div>
              </div>
              {resetPinResult && (
                <p className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                  Yeni PIN: {resetPinResult} (Sadece bir kez gösterilir — personelle paylaşın)
                </p>
              )}
              <p className="text-[11px] text-slate-500 font-mono truncate">{portalBaseUrl}</p>
            </div>

            {/* Key Summary Numbers */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500">Aylık Net Maaş</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {Number(emp.base_salary || 0).toLocaleString("tr-TR")} {emp.salary_currency}
                </p>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500">Kalan Yıllık İzin</p>
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                  {detail.leave_balance.remaining_days} / {detail.leave_balance.entitled_days} gün
                </p>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500">Vardiya</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {emp.shift_start} – {emp.shift_end}
                </p>
              </div>
            </div>

            {/* Dossier Documents */}
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Özlük Belgeleri ({detail.documents.length})</span>
              </h4>
              {detail.documents.length === 0 ? (
                <p className="text-slate-500">Yüklenmiş özlük belgesi yok.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {detail.documents.map((d: any) => (
                    <div key={d.id} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {d.title}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {d.expiry_date
                            ? `Geçerlilik: ${new Date(d.expiry_date).toLocaleDateString("tr-TR")}`
                            : "Süresiz"}
                        </p>
                      </div>
                      {d.stored_path && (
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(d.id, d.file_name)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>İndir</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assigned Assets + Print Custody Form */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-slate-500" />
                  <span>Zimmetli Demirbaşlar ({detail.assets.length})</span>
                </h4>
                {detail.assets.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      printAssetCustodyReceipt({
                        storeName,
                        employeeName: emp.full_name,
                        employeeRole: emp.role_title,
                        employeeTc: emp.tc_no,
                        employeePhone: emp.phone,
                        assets: detail.assets,
                      })
                    }
                    className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Zimmet Tutanağı Yazdır</span>
                  </button>
                )}
              </div>
              {detail.assets.length === 0 ? (
                <p className="text-slate-500">Zimmetli demirbaş bulunmuyor.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {detail.assets.map((a: any) => (
                    <div key={a.id} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {a.asset_name}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {a.serial_no || "Seri no yok"}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-medium ${
                          a.status === "assigned" ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {a.status === "assigned" ? "Zimmetli" : "İade Edildi"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Payroll / Advances */}
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                Son Maaş & Avans Hareketleri
              </h4>
              {detail.payroll.length === 0 ? (
                <p className="text-slate-500">Ödeme kaydı bulunmuyor.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {detail.payroll.slice(0, 8).map((p: any) => (
                    <div key={p.id} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">{p.period_month}</p>
                      </div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                        {Number(p.amount || 0).toLocaleString("tr-TR")} {p.currency}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
