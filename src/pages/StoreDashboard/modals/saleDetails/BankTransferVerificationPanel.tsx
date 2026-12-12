import React from "react";
import {
  X,
  FileText,
  Landmark,
  Download,
  XCircle,
  Loader2,
  Eye,
  CheckCircle2
} from "lucide-react";
import { formatDateTR } from "../../../../utils/formatUtils";

export const isSafeReceiptDataUrl = (url: unknown): url is string => {
  if (typeof url !== "string") return false;
  return /^data:(image\/(jpeg|jpg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(url.trim());
};

export const downloadSafeReceipt = (dataUrl: string, rawFileName?: string) => {
  if (!isSafeReceiptDataUrl(dataUrl)) return;
  try {
    const [header, b64] = dataUrl.split(",");
    const mimeMatch = header.match(/^data:([^;]+);base64$/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const ext = mime === "application/pdf" ? "pdf" : mime.split("/")[1] || "png";
    const safeName = (rawFileName || `dekont.${ext}`).replace(/[^a-zA-Z0-9._-]/g, "_");
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  } catch {
    // ignore malformed data
  }
};

interface BankTransferVerificationPanelProps {
  selectedSale: any;
  lang: string;
  effectiveBankName: string;
  effectiveReceiptStatus: string;
  safeReceiptUrl: string | null;
  isPdfReceipt: boolean;
  previewReceiptOpen: boolean;
  setPreviewReceiptOpen: (open: boolean) => void;
  bankAccounts: any[];
  loadingBanks: boolean;
  chosenBankAccountId: number | "";
  setChosenBankAccountId: (id: number | "") => void;
  submittingBankAction: boolean;
  onConfirmBankTransfer: () => void;
  onRejectBankReceipt: () => void;
}

export const BankTransferVerificationPanel: React.FC<BankTransferVerificationPanelProps> = ({
  selectedSale,
  lang,
  effectiveBankName,
  effectiveReceiptStatus,
  safeReceiptUrl,
  isPdfReceipt,
  previewReceiptOpen,
  setPreviewReceiptOpen,
  bankAccounts,
  loadingBanks,
  chosenBankAccountId,
  setChosenBankAccountId,
  submittingBankAction,
  onConfirmBankTransfer,
  onRejectBankReceipt
}) => {
  return (
    <>
      <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-600 text-white">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                {lang === "tr" ? "Banka Havalesi & Dekont Kontrolü" : "Bank Transfer & Receipt Verification"}
              </h4>
              <p className="text-[11px] text-slate-600">
                {effectiveBankName
                  ? `${lang === "tr" ? "Seçili Banka:" : "Selected Bank:"} ${effectiveBankName}`
                  : lang === "tr"
                  ? "Dekontu kontrol edin ve tahsilatın geldiği banka hesabını seçerek onaylayın."
                  : "Inspect receipt and select the receiving bank account to confirm."}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide ${
              effectiveReceiptStatus === "verified"
                ? "bg-emerald-600 text-white"
                : effectiveReceiptStatus === "uploaded"
                ? "bg-amber-500 text-white"
                : effectiveReceiptStatus === "rejected"
                ? "bg-rose-600 text-white"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {effectiveReceiptStatus === "verified"
              ? lang === "tr"
                ? "Onaylandı & Kasaya İşlendi"
                : "Verified & Booked"
              : effectiveReceiptStatus === "uploaded"
              ? lang === "tr"
                ? "Dekont Yüklendi — Onay Bekliyor"
                : "Receipt Uploaded — Pending"
              : effectiveReceiptStatus === "rejected"
              ? lang === "tr"
                ? "Dekont Reddedildi"
                : "Receipt Rejected"
              : lang === "tr"
              ? "Dekont Bekleniyor"
              : "Awaiting Receipt"}
          </span>
        </div>

        {/* Uploaded Receipt Preview */}
        {safeReceiptUrl ? (
          <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {isPdfReceipt ? (
                <div className="w-12 h-12 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPreviewReceiptOpen(true)}
                  className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-50 cursor-pointer hover:opacity-90 transition-opacity"
                  title={lang === "tr" ? "Dekontu büyüt" : "Expand receipt"}
                >
                  <img
                    src={safeReceiptUrl}
                    alt={selectedSale.payment_receipt_name || "Dekont"}
                    className="w-full h-full object-cover"
                  />
                </button>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {selectedSale.payment_receipt_name || (lang === "tr" ? "Müşteri Ödeme Dekontu" : "Customer Receipt")}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selectedSale.payment_receipt_uploaded_at
                    ? `${lang === "tr" ? "Yüklenme:" : "Uploaded:"} ${formatDateTR(selectedSale.payment_receipt_uploaded_at)}`
                    : lang === "tr"
                    ? "Müşteri tarafından yüklendi"
                    : "Uploaded by customer"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isPdfReceipt && (
                <button
                  type="button"
                  onClick={() => setPreviewReceiptOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{lang === "tr" ? "İncele" : "View"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadSafeReceipt(safeReceiptUrl, selectedSale.payment_receipt_name)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-black text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === "tr" ? "İndir" : "Download"}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white/80 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs text-slate-600">
            {lang === "tr"
              ? "Müşteri henüz dekont yüklemedi. Banka hesabınızda tutarı doğruladıysanız aşağıdan ilgili bankayı seçip ödemeyi manuel olarak da onaylayabilirsiniz."
              : "Customer has not uploaded a receipt yet. If you verified the payment in your bank account, you can select the bank below and confirm manually."}
          </div>
        )}

        {/* Receiving Bank Account Selector (Operator chooses exact bank when multiple accounts exist) */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-black text-slate-700 uppercase tracking-wider">
            {lang === "tr"
              ? "Tahsilatın Geldiği Banka Hesabı (Gelir & Gider / Kasalar)"
              : "Receiving Bank Account (Finance & Vaults)"}
          </label>
          {loadingBanks ? (
            <div className="text-xs text-slate-500 py-1.5">
              {lang === "tr" ? "Banka hesapları yükleniyor..." : "Loading bank accounts..."}
            </div>
          ) : bankAccounts.length > 0 ? (
            <select
              value={chosenBankAccountId}
              onChange={(e) => setChosenBankAccountId(e.target.value ? Number(e.target.value) : "")}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {bankAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  [{String(acc.currency || "TRY").toUpperCase()}]{" "}
                  {acc.bank_name ? `${acc.bank_name} — ${acc.account_name}` : acc.account_name}
                  {acc.account_number ? ` (${acc.account_number})` : ""}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
              {lang === "tr"
                ? "Gelir & Gider / Kasalar modülünde henüz tanımlı banka hesabı bulunmuyor. Yine de siparişi onaylayabilirsiniz; banka hesabı eklediğinizde tahsilat otomatik o hesaba işlenir."
                : "No bank accounts defined in Finance & Vaults yet. You can still confirm the order."}
            </p>
          )}
        </div>

        {/* Operator Confirm / Reject Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={submittingBankAction}
            onClick={onConfirmBankTransfer}
            className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black tracking-wide flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
          >
            {submittingBankAction ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {effectiveReceiptStatus === "verified"
                ? lang === "tr"
                  ? "Seçili Bankaya Güncelle / Yeniden İşle"
                  : "Update Receiving Bank"
                : bankAccounts.length > 0
                ? lang === "tr"
                  ? "Ödemeyi Onayla & Banka Hesabına İşle"
                  : "Verify Payment & Book to Bank"
                : lang === "tr"
                ? "Ödemeyi Onayla & Siparişi Tamamla"
                : "Verify & Complete Order"}
            </span>
          </button>

          {effectiveReceiptStatus === "uploaded" && (
            <button
              type="button"
              disabled={submittingBankAction}
              onClick={onRejectBankReceipt}
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <XCircle className="w-4 h-4" />
              <span>{lang === "tr" ? "Dekontu Reddet" : "Reject Receipt"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Fullscreen Image Lightbox for Receipt */}
      {previewReceiptOpen && safeReceiptUrl && !isPdfReceipt && (
        <div
          className="fixed inset-0 z-[140] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewReceiptOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold truncate">
                {selectedSale.payment_receipt_name || (lang === "tr" ? "Ödeme Dekontu" : "Payment Receipt")}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadSafeReceipt(safeReceiptUrl, selectedSale.payment_receipt_name)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === "tr" ? "İndir" : "Download"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewReceiptOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={safeReceiptUrl}
                alt={selectedSale.payment_receipt_name || "Dekont"}
                className="max-w-full max-h-[68vh] object-contain rounded-lg shadow-md bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
