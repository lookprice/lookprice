import React from "react";
import { motion } from "motion/react";
import { Check, XCircle, Send, Share2, Printer } from "lucide-react";

interface ContractSuccessCardProps {
  decisionStatus: "approved" | "rejected";
  signed: boolean;
  sellerSigned: boolean;
  isBilateralContract: boolean;
  isOwnerAuthContract: boolean;
  firstSignerLabel: string;
  secondSignerLabel: string;
  clientName: string;
  resolvedOwnerName: string;
  sealResult: { ipAddress?: string; timestamp?: string; legalSeal?: string; otpCode?: string } | null;
  onForwardToSellerWhatsApp: () => void;
  onShareFinalContractWhatsApp: (recipient: "buyer" | "seller") => void;
  onPrintContract: () => void;
  onSendNotificationToAgent: () => void;
}

export const ContractSuccessCard: React.FC<ContractSuccessCardProps> = ({
  decisionStatus,
  signed,
  sellerSigned,
  isBilateralContract,
  isOwnerAuthContract,
  firstSignerLabel,
  secondSignerLabel,
  clientName,
  resolvedOwnerName,
  sealResult,
  onForwardToSellerWhatsApp,
  onShareFinalContractWhatsApp,
  onPrintContract,
  onSendNotificationToAgent,
}) => {
  return (
    <motion.div
      key="success-card"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-lg bg-white border-2 border-slate-300 rounded-3xl p-6 sm:p-8 text-center shadow-2xl relative overflow-y-auto max-h-[90vh] text-slate-950"
    >
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border-2 ${
          decisionStatus === "approved"
            ? "bg-emerald-50 border-emerald-500 text-emerald-600"
            : "bg-rose-50 border-rose-500 text-rose-600"
        }`}
      >
        {decisionStatus === "approved" ? <Check className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
      </div>

      <span
        className={`text-[10px] font-black tracking-wider uppercase px-3 py-1 rounded-full mb-2 inline-block ${
          decisionStatus === "approved"
            ? "bg-emerald-100 text-emerald-900"
            : "bg-rose-100 text-rose-900"
        }`}
      >
        {decisionStatus !== "approved"
          ? "DÜZELTME / RET TALEBİ KAYDEDİLDİ"
          : signed && sellerSigned
          ? `✔ SÖZLEŞME FİNALLENDİ (${firstSignerLabel.toUpperCase()} + ${secondSignerLabel.toUpperCase()} İMZALI)`
          : `✔ 1. ADIM: ${firstSignerLabel.toUpperCase()} İMZASI TAMAMLANDI`}
      </span>

      <h2 className="text-xl font-black text-slate-950 tracking-tight mb-2">
        {decisionStatus !== "approved"
          ? "Düzeltme Talebiniz Sisteme İşlendi"
          : signed && sellerSigned
          ? "Sözleşme Karşılıklı İmzalanarak Finallendi!"
          : `${firstSignerLabel} Dijital İmzası Kaydedildi!`}
      </h2>
      <p className="text-xs text-slate-700 leading-relaxed mb-5 max-w-sm mx-auto font-medium">
        {decisionStatus !== "approved"
          ? "Belirttiğiniz düzeltme/itiraz notu ilgili gayrimenkul danışmanının ekranına iletilmiştir."
          : signed && sellerSigned
          ? `Hem ${firstSignerLabel} hem ${secondSignerLabel} imzasını içeren sözleşmenin son hali sistemde mühürlenerek saklanmıştır. Aşağıdaki butonlarla son halini taraflara iletebilirsiniz.`
          : `1. Öncelikli ${firstSignerLabel} imzası tamamlandı. Sözleşmenin finallenmesi için şimdi ${secondSignerLabel} imzasına iletebilirsiniz.`}
      </p>

      <div className="bg-slate-50 border-2 border-slate-300 p-3.5 rounded-xl text-left space-y-1.5 mb-5 text-xs max-w-md mx-auto">
        <div className="flex justify-between">
          <span className="text-slate-600 font-bold">{firstSignerLabel} (1. İmza):</span>
          <span className="text-slate-950 font-black">
            {clientName} {signed ? "✔" : ""}
          </span>
        </div>
        {isBilateralContract && (
          <div className="flex justify-between">
            <span className="text-slate-600 font-bold">{secondSignerLabel} (2. Final İmza):</span>
            <span className="text-slate-950 font-black">
              {resolvedOwnerName} {sellerSigned ? "✔" : "(Bekleniyor)"}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-600 font-bold">Tarih / Saat:</span>
          <span className="text-indigo-700 font-black">{new Date().toLocaleString("tr-TR")}</span>
        </div>
        {decisionStatus === "approved" && sealResult && (
          <div className="pt-2 mt-2 border-t border-slate-200 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600 font-bold">IP Adresi & OTP:</span>
              <span className="text-emerald-800 font-mono font-black">
                IP: {sealResult.ipAddress} • OTP: #{sealResult.otpCode}
              </span>
            </div>
            <p className="text-[10px] text-slate-700 font-mono font-bold bg-emerald-50 border border-emerald-200 p-2 rounded-lg leading-snug">
              🔒 {sealResult.legalSeal}
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        {decisionStatus === "approved" && isBilateralContract && signed && !sellerSigned && (
          <button
            type="button"
            onClick={onForwardToSellerWhatsApp}
            className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" /> 2. İmza İçin{" "}
            {isOwnerAuthContract ? "Yetkiliye" : "Satıcıya"} İlet (WhatsApp)
          </button>
        )}

        {decisionStatus === "approved" && (!isBilateralContract || (signed && sellerSigned)) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onShareFinalContractWhatsApp("buyer")}
              className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl uppercase flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" /> Son Halini{" "}
              {isOwnerAuthContract ? "Mülk Sahibine" : "Alıcıya"} İlet
            </button>
            {isBilateralContract && (
              <button
                type="button"
                onClick={() => onShareFinalContractWhatsApp("seller")}
                className="py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Son Halini{" "}
                {isOwnerAuthContract ? "Yetkiliye" : "Satıcıya"} İlet
              </button>
            )}
          </div>
        )}

        {decisionStatus === "approved" && (
          <button
            type="button"
            onClick={onPrintContract}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl uppercase flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Sözleşmeyi Yazdır / PDF İndir
          </button>
        )}

        <button
          onClick={onSendNotificationToAgent}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-4 h-4" /> Danışmana WhatsApp ile Bildir
        </button>
      </div>
    </motion.div>
  );
};
