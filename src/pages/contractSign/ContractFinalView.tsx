import React from "react";
import { motion } from "motion/react";
import { Printer, Share2, Send } from "lucide-react";
import { sanitizeContractHtml } from "../../utils/sanitizeHtml";

interface ContractFinalViewProps {
  id?: string;
  itemData: any;
  dynamicContractTitle: string;
  firstSignerLabel: string;
  secondSignerLabel: string;
  isOwnerAuthContract: boolean;
  sealResult: { ipAddress?: string; timestamp?: string; legalSeal?: string; otpCode?: string } | null;
  renderedContractHtml: string;
  onPrint: () => void;
  onShareFinalWhatsApp: (recipient: "buyer" | "seller") => void;
}

export const ContractFinalView: React.FC<ContractFinalViewProps> = ({
  id,
  itemData,
  dynamicContractTitle,
  firstSignerLabel,
  secondSignerLabel,
  isOwnerAuthContract,
  sealResult,
  renderedContractHtml,
  onPrint,
  onShareFinalWhatsApp,
}) => {
  return (
    <motion.div
      key="final-view"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl bg-white border-2 border-emerald-600 rounded-2xl overflow-hidden shadow-2xl p-4 sm:p-6 space-y-4"
    >
      <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded">
            ✔ FİNAL İMZALI SÖZLEŞME ({firstSignerLabel.toUpperCase()} + {secondSignerLabel.toUpperCase()} ONAYLI)
          </span>
          <h1 className="text-base sm:text-lg font-black text-white mt-1">
            {dynamicContractTitle} • Ref: {itemData.reference_no || `LP-${id}`}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="px-3 py-2 bg-white text-slate-950 hover:bg-slate-100 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Yazdır / PDF İndir
          </button>
          <button
            type="button"
            onClick={() => onShareFinalWhatsApp("buyer")}
            className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />{" "}
            {isOwnerAuthContract ? "Mülk Sahibine İlet (WA)" : "Alıcıya İlet (WA)"}
          </button>
          <button
            type="button"
            onClick={() => onShareFinalWhatsApp("seller")}
            className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />{" "}
            {isOwnerAuthContract ? "Yetkiliye İlet (WA)" : "Satıcıya İlet (WA)"}
          </button>
        </div>
      </div>

      {sealResult?.legalSeal && (
        <div className="p-3 bg-emerald-50 border-2 border-emerald-400 rounded-xl text-xs font-mono font-bold text-emerald-950">
          🔒 {sealResult.legalSeal}
        </div>
      )}

      <div className="bg-white border-2 border-slate-300 rounded-xl p-4 overflow-y-auto max-h-[72vh]">
        <div dangerouslySetInnerHTML={{ __html: sanitizeContractHtml(renderedContractHtml) }} />
      </div>
    </motion.div>
  );
};
