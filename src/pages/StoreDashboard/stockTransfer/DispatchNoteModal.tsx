import React from 'react';
import { XCircle, Printer } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDateTR } from '../../../utils/formatUtils';

interface DispatchNoteModalProps {
  dispatchNote: any | null;
  lang: string;
  onClose: () => void;
}

export const DispatchNoteModal: React.FC<DispatchNoteModalProps> = ({
  dispatchNote,
  lang,
  onClose
}) => {
  return (
    <AnimatePresence>
      {dispatchNote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4 print:p-0 print:bg-white">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white p-6 rounded-2xl max-w-2xl w-full relative shadow-2xl border border-slate-200 print:shadow-none print:border-none print:p-0"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 print:hidden"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h1 className="text-lg font-medium text-indigo-600 tracking-tight uppercase">
                  {lang === 'tr' ? 'SEVK İRSALİYESİ / TRANSFER BELGESİ' : 'STOCK DISPATCH NOTE'}
                </h1>
                <p className="text-[10px] text-slate-400 font-mono">ID: #{dispatchNote.id}</p>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-slate-800">
                  {formatDateTR(dispatchNote.created_at)}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {new Date(dispatchNote.created_at).toLocaleTimeString(lang === 'tr' ? 'tr-TR' : 'en-US')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[9px] font-medium text-slate-400 uppercase tracking-widest block mb-1">
                  {lang === 'tr' ? 'GÖNDEREN MAĞAZA' : 'SENDER STORE'}
                </span>
                <div className="font-medium text-slate-900">{dispatchNote.from_store_name}</div>
                <div className="text-[10px] text-slate-500 mt-1">
                  {lang === 'tr' ? 'Düzenleyen' : 'Issued by'}: {dispatchNote.created_by_email || 'Sistem'}
                </div>
              </div>

              <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                <span className="text-[9px] font-medium text-indigo-500 uppercase tracking-widest block mb-1">
                  {lang === 'tr' ? 'ALICI MAĞAZA' : 'RECEIVER STORE'}
                </span>
                <div className="font-medium text-indigo-950">{dispatchNote.to_store_name}</div>
                <div className="text-[10px] text-indigo-700 mt-1">
                  {lang === 'tr' ? 'Teslim Alacak' : 'Receiver'}: {dispatchNote.to_store_name}
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden mb-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 text-[10px] font-medium text-slate-500 uppercase">
                    <th className="px-3 py-2">{lang === 'tr' ? 'Barkod' : 'Barcode'}</th>
                    <th className="px-3 py-2">{lang === 'tr' ? 'Ürün Adı' : 'Product Name'}</th>
                    <th className="px-3 py-2 text-right">{lang === 'tr' ? 'Miktar' : 'Quantity'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispatchNote.items?.map((item: any, idx: number) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-mono text-[10px] text-slate-500">{item.barcode || '-'}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{item.product_name}</td>
                      <td className="px-3 py-2 font-medium text-slate-900 text-right">
                        {Math.floor(Number(item.quantity))} {lang === 'tr' ? 'Adet' : 'pcs'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {dispatchNote.notes && (
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 mb-4">
                <span className="font-medium">{lang === 'tr' ? 'Not' : 'Notes'}:</span> {dispatchNote.notes}
              </div>
            )}

            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-dashed border-slate-200 text-center text-xs">
              <div>
                <div className="h-10 border-b border-slate-200 mb-1"></div>
                <span className="text-[10px] font-medium text-slate-400 uppercase">{lang === 'tr' ? 'Teslim Eden İmza' : 'Sender Signature'}</span>
              </div>
              <div>
                <div className="h-10 border-b border-slate-200 mb-1"></div>
                <span className="text-[10px] font-medium text-slate-400 uppercase">{lang === 'tr' ? 'Teslim Alan İmza' : 'Receiver Signature'}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'tr' ? 'Yazdır' : 'Print'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
