import React from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { formatDateTR } from "../../../utils/formatUtils";

interface PurchaseInvoiceDetailsModalProps {
  showPurchaseInvoiceDetailsModal: boolean;
  setShowPurchaseInvoiceDetailsModal: (show: boolean) => void;
  selectedPurchaseInvoice: any;
  translations: any;
  lang: string;
}

export const PurchaseInvoiceDetailsModal: React.FC<PurchaseInvoiceDetailsModalProps> = ({
  showPurchaseInvoiceDetailsModal,
  setShowPurchaseInvoiceDetailsModal,
  selectedPurchaseInvoice,
  translations: t,
  lang
}) => {
  if (!showPurchaseInvoiceDetailsModal || !selectedPurchaseInvoice) return null;

  const modalNode = (
    <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="bg-white rounded-none sm:rounded-3xl shadow-2xl w-full max-w-2xl h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="px-3 py-2.5 sm:px-5 sm:py-3.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3.5 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate">{t.purchaseDetails || "Alış Faturası Detayları"}</h3>
            <p className="text-[10px] sm:text-xs text-slate-300 font-medium uppercase tracking-wider mt-0.5 truncate">
              #{selectedPurchaseInvoice.invoice_number || selectedPurchaseInvoice.id} • {formatDateTR(selectedPurchaseInvoice.created_at)}
            </p>
          </div>
          <button 
            type="button"
            onClick={() => setShowPurchaseInvoiceDetailsModal(false)}
            className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <X className="h-4 w-4 shrink-0" />
            <span>{lang === 'tr' ? 'Kapat' : 'Close'}</span>
          </button>
        </div>
        <div className="flex-1 min-h-0 p-3 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4 sm:space-y-6 overflow-y-auto overscroll-contain">
          <div className="p-4 bg-slate-900 rounded-2xl text-white">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium opacity-80 uppercase tracking-widest">{t.total?.toUpperCase() || 'TOTAL'}</span>
              <span className="text-xl font-medium">
                {Number(selectedPurchaseInvoice.total_amount).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {selectedPurchaseInvoice.currency?.slice(0, 3)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-400 uppercase tracking-widest">{t.supplier || "Tedarikçi"}</p>
            <p className="text-sm font-medium text-gray-900">{selectedPurchaseInvoice.supplier_name || selectedPurchaseInvoice.company_title}</p>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-medium text-gray-400 uppercase tracking-widest">{t.products || "Ürünler"}</p>
            {(selectedPurchaseInvoice.items || []).map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between items-center p-3 border border-gray-100 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.product_name}</p>
                  <p className="text-xs text-gray-500">{item.quantity} x {Number(item.unit_price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {selectedPurchaseInvoice.currency?.slice(0, 3)}</p>
                </div>
                <p className="text-sm font-semibold text-gray-900">
                  {Number(item.total_price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {selectedPurchaseInvoice.currency?.slice(0, 3)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode;
};
