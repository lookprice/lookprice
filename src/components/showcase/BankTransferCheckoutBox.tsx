import React, { useRef, useState } from "react";
import {
  Landmark,
  Copy,
  Check,
  Upload,
  FileText,
  X,
  AlertCircle,
  CheckCircle2,
  ShieldCheck
} from "lucide-react";

export interface PublicBankAccount {
  id: number;
  account_name: string;
  bank_name: string;
  account_number: string;
  currency: string;
}

interface BankTransferCheckoutBoxProps {
  accounts: PublicBankAccount[];
  fallbackBankDetails?: string;
  selectedBankAccountId: number | null;
  onSelectBankAccount: (id: number) => void;
  receiptMode: "optional" | "required";
  approvalMode?: "operator_approval" | "auto_complete_on_receipt";
  receiptData: string | null;
  receiptName: string | null;
  onReceiptChange: (data: string | null, name: string | null) => void;
  totalAmount?: number;
  currency?: string;
  activePaymentCurrency?: string;
  lang?: string;
  variant?: "light" | "dark";
  hideReceiptUpload?: boolean;
}

const CURRENCY_META: Record<
  string,
  { symbol: string; labelTr: string; labelEn: string; badgeClass: string; ringClass: string }
> = {
  TRY: {
    symbol: "₺",
    labelTr: "TRY • ₺ TL",
    labelEn: "TRY • ₺",
    badgeClass: "bg-emerald-600 text-white border-emerald-700",
    ringClass: "border-emerald-500"
  },
  TL: {
    symbol: "₺",
    labelTr: "TRY • ₺ TL",
    labelEn: "TRY • ₺",
    badgeClass: "bg-emerald-600 text-white border-emerald-700",
    ringClass: "border-emerald-500"
  },
  EUR: {
    symbol: "€",
    labelTr: "EUR • € EURO",
    labelEn: "EUR • €",
    badgeClass: "bg-blue-600 text-white border-blue-700",
    ringClass: "border-blue-500"
  },
  GBP: {
    symbol: "£",
    labelTr: "GBP • £ STERLİN",
    labelEn: "GBP • £",
    badgeClass: "bg-purple-600 text-white border-purple-700",
    ringClass: "border-purple-500"
  },
  USD: {
    symbol: "$",
    labelTr: "USD • $ DOLAR",
    labelEn: "USD • $",
    badgeClass: "bg-amber-600 text-white border-amber-700",
    ringClass: "border-amber-500"
  }
};

function formatIbanDisplay(raw: string): string {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "";
  const compact = cleaned.replace(/\s+/g, "");
  if (/^[A-Za-z]{2}\d{14,32}$/.test(compact)) {
    return compact.toUpperCase().replace(/(.{4})/g, "$1 ").trim();
  }
  return cleaned;
}

const ALLOWED_RECEIPT_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf"
]);
const MAX_RECEIPT_BYTES = 4 * 1024 * 1024; // 4 MB

export const BankTransferCheckoutBox: React.FC<BankTransferCheckoutBoxProps> = ({
  accounts,
  fallbackBankDetails,
  selectedBankAccountId,
  onSelectBankAccount,
  receiptMode,
  approvalMode = "operator_approval",
  receiptData,
  receiptName,
  onReceiptChange,
  totalAmount,
  currency,
  activePaymentCurrency,
  lang = "tr",
  variant = "light",
  hideReceiptUpload = false
}) => {
  const isTr = lang === "tr";
  const isDark = variant === "dark";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedActiveCurr = activePaymentCurrency
    ? (activePaymentCurrency.toUpperCase() === "TL" ? "TRY" : activePaymentCurrency.toUpperCase())
    : null;
  const sortedAccounts = normalizedActiveCurr
    ? [...accounts].sort((a, b) => {
        const ac = String(a.currency || "TRY").toUpperCase() === "TL" ? "TRY" : String(a.currency || "TRY").toUpperCase();
        const bc = String(b.currency || "TRY").toUpperCase() === "TL" ? "TRY" : String(b.currency || "TRY").toUpperCase();
        const aMatch = ac === normalizedActiveCurr ? 0 : 1;
        const bMatch = bc === normalizedActiveCurr ? 0 : 1;
        return aMatch - bMatch;
      })
    : accounts;

  const handleCopy = async (text: string, key: string) => {
    const cleanText = String(text || "").trim();
    if (!cleanText) return;
    try {
      await navigator.clipboard.writeText(cleanText);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = cleanText;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handleFileSelected = (file: File | null | undefined) => {
    setUploadError(null);
    if (!file) return;

    const mime = String(file.type || "").toLowerCase();
    if (!ALLOWED_RECEIPT_MIMES.has(mime)) {
      setUploadError(
        isTr
          ? "Sadece JPG, PNG, WEBP görsel veya PDF dekont yükleyebilirsiniz."
          : "Only JPG, PNG, WEBP image or PDF receipts are supported."
      );
      return;
    }

    if (file.size > MAX_RECEIPT_BYTES) {
      setUploadError(
        isTr
          ? "Dekont dosyası en fazla 4 MB olabilir."
          : "Receipt file size cannot exceed 4 MB."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (result) {
        onReceiptChange(result, file.name);
      }
    };
    reader.onerror = () => {
      setUploadError(
        isTr ? "Dosya okunamadı, lütfen tekrar deneyin." : "Could not read file, please try again."
      );
    };
    reader.readAsDataURL(file);
  };

  const isPdfReceipt =
    typeof receiptData === "string" && receiptData.startsWith("data:application/pdf");

  return (
    <div
      className={`mt-3 rounded-xl border p-3.5 space-y-3.5 ${
        isDark
          ? "bg-white/5 border-white/15 text-white"
          : "bg-slate-50/90 border-indigo-200/90 text-slate-900"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-slate-200/80">
        <div className="flex items-center gap-2">
          <div
            className={`p-1.5 rounded-lg ${
              isDark ? "bg-indigo-500/20 text-indigo-300" : "bg-indigo-600 text-white"
            }`}
          >
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? "text-white" : "text-slate-900"}`}>
              {isTr ? "Banka Havalesi / EFT Hesap Bilgileri" : "Bank Transfer / IBAN Details"}
            </h4>
            <p className={`text-[10px] font-medium ${isDark ? "text-white/60" : "text-slate-500"}`}>
              {accounts.length > 1
                ? isTr
                  ? "Ödeme yapacağınız para birimine uygun banka hesabını seçip IBAN bilgisini kopyalayın."
                  : "Select the matching currency bank account and copy the IBAN."
                : isTr
                ? "IBAN bilgisini tek tıkla kopyalayarak havale/EFT işleminizi kolayca tamamlayabilirsiniz."
                : "Copy the IBAN with one click to complete your bank transfer."}
            </p>
          </div>
        </div>

        {typeof totalAmount === "number" && totalAmount > 0 && (
          <button
            type="button"
            onClick={() => handleCopy(totalAmount.toFixed(2), "total_amount")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
              copiedKey === "total_amount"
                ? "bg-emerald-600 text-white border-emerald-700"
                : isDark
                ? "bg-white/10 text-white border-white/20 hover:bg-white/15"
                : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"
            }`}
            title={isTr ? "Ödenecek tutarı kopyala" : "Copy amount"}
          >
            {copiedKey === "total_amount" ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>
              {isTr ? "Tutar:" : "Amount:"}{" "}
              {totalAmount.toLocaleString(isTr ? "tr-TR" : "en-US", { minimumFractionDigits: 2 })}{" "}
              {currency || "TRY"}
            </span>
          </button>
        )}
      </div>

      {/* Structured Bank Account Cards */}
      {sortedAccounts.length > 0 ? (
        <div className="space-y-2.5">
          {sortedAccounts.map((acc) => {
            const rawCurrCode = String(acc.currency || "TRY").toUpperCase();
            const currCode = rawCurrCode === "TL" ? "TRY" : rawCurrCode;
            const isDifferentCurrency = Boolean(normalizedActiveCurr && currCode !== normalizedActiveCurr);
            const meta = CURRENCY_META[currCode] || {
              symbol: currCode,
              labelTr: currCode,
              labelEn: currCode,
              badgeClass: "bg-slate-800 text-white border-slate-900",
              ringClass: "border-slate-500"
            };
            const isSelected = selectedBankAccountId === acc.id || (selectedBankAccountId === null && sortedAccounts.length === 1);
            const rawIban = String(acc.account_number || "").trim();
            const compactIban = rawIban.replace(/\s+/g, "");
            const formattedIban = formatIbanDisplay(rawIban);
            const ibanCopyKey = `iban_${acc.id}`;
            const holderCopyKey = `holder_${acc.id}`;

            return (
              <div
                key={acc.id}
                onClick={() => onSelectBankAccount(acc.id)}
                className={`rounded-xl border-2 transition-all overflow-hidden cursor-pointer ${
                  isSelected
                    ? isDark
                      ? "bg-white/10 border-indigo-400 shadow-md"
                      : "bg-white border-indigo-600 shadow-sm ring-1 ring-indigo-600/20"
                    : isDifferentCurrency
                    ? isDark
                      ? "bg-black/30 border-white/10 opacity-65 hover:opacity-100 hover:border-white/30"
                      : "bg-white/75 border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-300"
                    : isDark
                    ? "bg-black/40 border-white/15 hover:border-white/30"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Card Top Bar: Selection + Bank Name + Sharp Currency Badge */}
                <div
                  className={`px-3 py-2 flex items-center justify-between gap-2 border-b ${
                    isDark ? "border-white/10 bg-white/5" : "border-slate-100 bg-slate-50/80"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? isDark
                            ? "border-indigo-400"
                            : "border-indigo-600"
                          : isDark
                          ? "border-white/30"
                          : "border-slate-300"
                      }`}
                    >
                      {isSelected && (
                        <div
                          className={`w-2 h-2 rounded-full ${
                            isDark ? "bg-indigo-400" : "bg-indigo-600"
                          }`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-xs font-black truncate ${
                        isDark ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {acc.bank_name || acc.account_name}
                    </span>
                  </div>

                  {/* Sharply Distinguishable Currency Badge */}
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-black tracking-wider border shadow-2xs shrink-0 ${meta.badgeClass}`}
                  >
                    {isTr ? meta.labelTr : meta.labelEn}
                  </span>
                </div>

                {/* Structured Info Grid with Crisp Dividers */}
                <div className={`divide-y ${isDark ? "divide-white/10" : "divide-slate-100"}`}>
                  {/* Row 1: Account / Recipient Name */}
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-extrabold uppercase tracking-wider ${
                          isDark ? "text-white/50" : "text-slate-400"
                        }`}
                      >
                        {isTr ? "Hesap / Alıcı Adı" : "Account / Beneficiary Name"}
                      </div>
                      <div
                        className={`text-xs font-bold truncate mt-0.5 ${
                          isDark ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {acc.account_name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(acc.account_name, holderCopyKey);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                        copiedKey === holderCopyKey
                          ? "bg-emerald-600 text-white"
                          : isDark
                          ? "bg-white/10 text-white/80 hover:bg-white/20"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                      title={isTr ? "Alıcı adını kopyala" : "Copy account name"}
                    >
                      {copiedKey === holderCopyKey ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{isTr ? "Kopyalandı" : "Copied"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{isTr ? "Kopyala" : "Copy"}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Row 2: IBAN / Account Number + Prominent One-Click Copy */}
                  <div
                    className={`px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isDark ? "bg-white/[0.03]" : "bg-indigo-50/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-extrabold uppercase tracking-wider ${
                          isDark ? "text-white/50" : "text-indigo-600/80"
                        }`}
                      >
                        IBAN / {isTr ? "HESAP NUMARASI" : "ACCOUNT NUMBER"}
                      </div>
                      <div
                        className={`text-xs sm:text-[13px] font-mono font-bold tracking-wide break-all mt-0.5 select-all ${
                          isDark ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {formattedIban || (isTr ? "IBAN belirtilmemiş" : "IBAN not set")}
                      </div>
                    </div>

                    {rawIban && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(compactIban || rawIban, ibanCopyKey);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-black tracking-wide transition-all cursor-pointer shrink-0 shadow-2xs ${
                          copiedKey === ibanCopyKey
                            ? "bg-emerald-600 text-white"
                            : "bg-indigo-600 hover:bg-indigo-700 text-white"
                        }`}
                      >
                        {copiedKey === ibanCopyKey ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{isTr ? "IBAN Kopyalandı" : "IBAN Copied"}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isTr ? "IBAN Kopyala" : "Copy IBAN"}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : fallbackBankDetails && fallbackBankDetails.trim().length > 0 ? (
        <div
          className={`rounded-xl border p-3 space-y-2 ${
            isDark ? "bg-black/40 border-white/15" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                isDark ? "text-white/60" : "text-slate-500"
              }`}
            >
              {isTr ? "Banka / IBAN Bilgileri" : "Bank / IBAN Details"}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(fallbackBankDetails, "fallback_bank")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                copiedKey === "fallback_bank"
                  ? "bg-emerald-600 text-white"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {copiedKey === "fallback_bank" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === "fallback_bank" ? (isTr ? "Kopyalandı" : "Copied") : (isTr ? "Bilgileri Kopyala" : "Copy Info")}</span>
            </button>
          </div>
          <p
            className={`text-xs font-mono whitespace-pre-line leading-relaxed ${
              isDark ? "text-white/90" : "text-slate-800"
            }`}
          >
            {fallbackBankDetails}
          </p>
        </div>
      ) : null}

      {/* Extra Store Note if both structured accounts & fallback note exist */}
      {accounts.length > 0 && fallbackBankDetails && fallbackBankDetails.trim().length > 0 && (
        <div
          className={`px-3 py-2 rounded-lg text-[11px] leading-snug border ${
            isDark
              ? "bg-white/5 border-white/10 text-white/75"
              : "bg-amber-50/70 border-amber-200/80 text-amber-900"
          }`}
        >
          <span className="font-bold">{isTr ? "Havale Notu:" : "Transfer Note:"} </span>
          {fallbackBankDetails}
        </div>
      )}

      {/* Receipt (Dekont) Upload Area */}
      {!hideReceiptUpload && (
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${
            receiptMode === "required"
              ? isDark
                ? "bg-amber-500/10 border-amber-400/40"
                : "bg-amber-50/60 border-amber-300"
              : isDark
              ? "bg-white/5 border-white/15"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Upload
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  receiptMode === "required"
                    ? isDark
                      ? "text-amber-300"
                      : "text-amber-700"
                    : isDark
                    ? "text-indigo-300"
                    : "text-indigo-600"
                }`}
              />
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-xs font-black ${isDark ? "text-white" : "text-slate-900"}`}>
                    {isTr ? "Ödeme Dekontu Yükle" : "Upload Payment Receipt"}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      receiptMode === "required"
                        ? "bg-amber-600 text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {receiptMode === "required"
                      ? isTr
                        ? "Zorunlu"
                        : "Required"
                      : isTr
                      ? "Hızlı Onay"
                      : "Fast Approval"}
                  </span>
                </div>
                <p className={`text-[10px] mt-0.5 leading-snug ${isDark ? "text-white/70" : "text-slate-600"}`}>
                  {receiptMode === "required"
                    ? isTr
                      ? "Havalenizi tamamladıktan sonra dekont görüntüsünü veya PDF dosyasını buraya ekleyerek siparişinizi tamamlayın."
                      : "Please attach your transfer receipt (image or PDF) to complete your order."
                    : approvalMode === "auto_complete_on_receipt"
                    ? isTr
                      ? "Ödemenizi yaptıysanız dekontunuzu şimdi ekleyerek siparişinizi anında tamamlayabilirsiniz. Dilerseniz siparişi oluşturduktan sonra da yükleyebilirsiniz."
                      : "Upload your receipt now for instant confirmation, or right after placing your order."
                    : isTr
                    ? "Ödemenizi yaptıysanız dekontunuzu şimdi ekleyebilirsiniz; dilerseniz siparişi oluşturduktan sonra da güvenle yükleyebilirsiniz."
                    : "You may attach your transfer receipt now for faster verification, or upload it right after placing the order."}
                </p>
              </div>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={(e) => {
              handleFileSelected(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {receiptData ? (
            <div
              className={`flex items-center justify-between gap-2.5 p-2.5 rounded-lg border ${
                isDark
                  ? "bg-emerald-500/15 border-emerald-400/40"
                  : "bg-emerald-50 border-emerald-200"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isPdfReceipt ? (
                  <div className="w-10 h-10 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                ) : (
                  <img
                    src={receiptData}
                    alt={receiptName || "Dekont"}
                    className="w-10 h-10 rounded-lg object-cover border border-emerald-300 shrink-0 bg-white"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-emerald-900"}`}>
                      {receiptName || (isTr ? "Dekont eklendi" : "Receipt attached")}
                    </span>
                  </div>
                  <p className={`text-[10px] ${isDark ? "text-emerald-200" : "text-emerald-700"}`}>
                    {isTr ? "Siparişle birlikte mağazaya güvenle iletilecektir." : "Ready to send securely with your order."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onReceiptChange(null, null)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? "bg-white/10 hover:bg-rose-500/30 text-white"
                    : "bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200"
                }`}
                title={isTr ? "Dekontu Kaldır" : "Remove receipt"}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-2.5 px-3 rounded-lg border-2 border-dashed flex items-center justify-center gap-2 text-xs font-bold transition-colors cursor-pointer ${
                isDark
                  ? "border-white/25 hover:border-indigo-400 bg-black/30 text-white/90 hover:text-white"
                  : "border-indigo-300 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-800"
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>
                {isTr
                  ? "Dekont Seç (JPG, PNG, WEBP veya PDF • Maks. 4 MB)"
                  : "Choose Receipt (JPG, PNG, WEBP or PDF • Max 4 MB)"}
              </span>
            </button>
          )}

          {uploadError && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <div className={`flex items-center gap-1.5 text-[10px] ${isDark ? "text-white/50" : "text-slate-400"}`}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
            <span>
              {isTr
                ? "Dekontunuz yalnızca ilgili mağaza yetkilisi tarafından ödeme doğrulaması için görüntülenir."
                : "Your receipt is only visible to the store operator for payment verification."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
