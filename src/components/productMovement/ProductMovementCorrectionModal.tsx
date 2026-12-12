import React from 'react';
import { X, Loader2, RotateCcw, Scale, Info } from 'lucide-react';
import { formatDateTimeTR } from '../../utils/formatUtils';
import { ProductMovement } from './types';

interface ProductMovementCorrectionModalProps {
  correctingMovement: ProductMovement | null;
  product: any;
  isTr: boolean;
  correctionType: 'full_reversal' | 'partial_difference';
  onChangeCorrectionType: (t: 'full_reversal' | 'partial_difference') => void;
  targetQuantity: string;
  onChangeTargetQuantity: (v: string) => void;
  correctionReason: string;
  onChangeCorrectionReason: (v: string) => void;
  submittingCorrection: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ProductMovementCorrectionModal: React.FC<ProductMovementCorrectionModalProps> = ({
  correctingMovement,
  product,
  isTr,
  correctionType,
  onChangeCorrectionType,
  targetQuantity,
  onChangeTargetQuantity,
  correctionReason,
  onChangeCorrectionReason,
  submittingCorrection,
  onClose,
  onConfirm,
}) => {
  if (!correctingMovement) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold tracking-tight text-white flex items-center gap-1.5">
                <span>{isTr ? 'Hata Düzeltme & Ters Kayıt' : 'Stock Correction & Reversal'}</span>
                <span className="font-mono text-[10px] text-purple-300 font-medium bg-purple-900/50 px-1.5 py-0.2 rounded border border-purple-500/30">
                  Ref #{correctingMovement.id}
                </span>
              </h3>
              <p className="text-[10px] text-slate-400">
                {isTr
                  ? 'Muhasebe denetim izini koruyarak karşı ters kayıt oluşturma'
                  : 'Creates an offsetting reversal entry preserving audit history'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submittingCorrection}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 overflow-y-auto space-y-3.5 text-xs">
          {/* Original Movement Summary Card */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                {isTr ? 'Düzeltilecek Orijinal Kayıt' : 'Target Movement'}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {formatDateTimeTR(correctingMovement.created_at)}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {correctingMovement.description}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
              <span className="text-[11px] text-slate-500 font-normal">
                {isTr ? 'Kayıtlı İşlem Yönü & Miktar:' : 'Recorded Effect:'}
              </span>
              <span
                className={`text-sm font-semibold font-mono ${
                  correctingMovement.type === 'in'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {correctingMovement.type === 'in' ? '+' : '-'}
                {correctingMovement.quantity} {product.unit || 'Adet'}
              </span>
            </div>
          </div>

          {/* Correction Mode Options */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-purple-600" />
              <span>{isTr ? 'Düzeltme Yöntemini Seçin:' : 'Select Correction Mode:'}</span>
            </label>

            {/* Option 1: Full Reversal */}
            <div
              onClick={() => onChangeCorrectionType('full_reversal')}
              className={`p-3 rounded-xl border transition-all cursor-pointer ${
                correctionType === 'full_reversal'
                  ? 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-400 shadow-2xs'
                  : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-purple-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="correctionType"
                  checked={correctionType === 'full_reversal'}
                  onChange={() => onChangeCorrectionType('full_reversal')}
                  className="mt-0.5 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <div className="space-y-0.5 flex-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>
                      {isTr
                        ? 'Tam Ters Kayıt (Hareketi Sıfırla / İptal Et)'
                        : 'Full Reversal (Nullify Entry)'}
                    </span>
                    <span className="text-[10px] font-mono font-black text-purple-700 dark:text-purple-300">
                      {correctingMovement.type === 'in'
                        ? `-${correctingMovement.quantity}`
                        : `+${correctingMovement.quantity}`}{' '}
                      {product.unit || 'Adet'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {isTr
                      ? `Bu hareketin stoğa yaptığı etkiyi tam karşı yönde (${
                          correctingMovement.type === 'in' ? 'Stok Çıkışı' : 'Stok Girişi'
                        }) yeni bir ters kayıt atarak tamamen sıfırlar.`
                      : `Creates an offsetting entry in the exact opposite direction to fully cancel out the quantity.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Option 2: Partial Difference */}
            <div
              onClick={() => onChangeCorrectionType('partial_difference')}
              className={`p-3 rounded-xl border transition-all cursor-pointer ${
                correctionType === 'partial_difference'
                  ? 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-400 shadow-2xs'
                  : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-purple-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="correctionType"
                  checked={correctionType === 'partial_difference'}
                  onChange={() => onChangeCorrectionType('partial_difference')}
                  className="mt-0.5 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <div className="space-y-1 flex-1">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isTr
                      ? 'Hedef Miktar ile Dengeleme (Fark Kaydı)'
                      : 'Target Adjustment (Difference Entry)'}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {isTr
                      ? 'Bu işlem aslında ne kadar olmalıydı? Doğru hedef miktarı yazın; sistem aradaki farkı otomatik hesaplayıp telafi kaydı atar.'
                      : 'Enter the intended correct amount. The system will automatically compute and log the difference.'}
                  </p>

                  {correctionType === 'partial_difference' && (
                    <div className="pt-2 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {isTr ? 'Olması Gereken Doğru Miktar:' : 'Correct Intended Amount:'}
                        </label>
                        <div className="relative w-32">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={targetQuantity}
                            onChange={(e) => onChangeTargetQuantity(e.target.value)}
                            placeholder="0"
                            className="w-full px-2.5 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                          />
                          <span className="absolute right-2 top-1 text-[10px] text-slate-400 font-bold">
                            {product.unit || 'Adet'}
                          </span>
                        </div>
                      </div>

                      {/* Live Difference Preview */}
                      {targetQuantity !== '' &&
                        !isNaN(parseFloat(targetQuantity)) &&
                        (() => {
                          const origQty = parseFloat(String(correctingMovement.quantity || '0')) || 0;
                          const origType = correctingMovement.type;
                          const origEffect = origType === 'in' ? origQty : -origQty;
                          const targetNum = parseFloat(targetQuantity) || 0;
                          const desiredEffect = origType === 'in' ? targetNum : -targetNum;
                          const differenceEffect = desiredEffect - origEffect;

                          if (Math.abs(differenceEffect) < 0.001) {
                            return (
                              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                                ⚠️{' '}
                                {isTr
                                  ? 'Hedef miktar mevcut miktar ile aynıdır; fark bulunmuyor.'
                                  : 'Target quantity matches existing entry.'}
                              </div>
                            );
                          }

                          const isAddingStock = differenceEffect > 0;
                          return (
                            <div className="p-2 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-950 dark:text-indigo-200 space-y-0.5">
                              <div className="font-bold flex items-center gap-1">
                                <Scale className="w-3.5 h-3.5 text-indigo-600" />
                                <span>
                                  {isTr
                                    ? 'Oluşturulacak Otomatik Dengeleme:'
                                    : 'Generated Offset Entry:'}
                                </span>
                              </div>
                              <div className="font-mono text-xs font-black text-indigo-700 dark:text-indigo-300">
                                {isAddingStock
                                  ? `+${Math.abs(differenceEffect)}`
                                  : `-${Math.abs(differenceEffect)}`}{' '}
                                {product.unit || 'Adet'}{' '}
                                {isAddingStock
                                  ? isTr
                                    ? '(Stok Girişi)'
                                    : '(Stock In)'
                                  : isTr
                                  ? '(Stok Çıkışı)'
                                  : '(Stock Out)'}
                              </div>
                            </div>
                          );
                        })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Reason / Note input */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {isTr ? 'Gerekçe / Düzeltme Notu (Opsiyonel):' : 'Reason / Note (Optional):'}
            </label>
            <input
              type="text"
              value={correctionReason}
              onChange={(e) => onChangeCorrectionReason(e.target.value)}
              placeholder={
                isTr
                  ? 'Örn: Sayım esnasında sehven fazla girilmişti'
                  : 'e.g., Keying error during manual stock take'
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-0 outline-none text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submittingCorrection}
            className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            {isTr ? 'Vazgeç' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={
              submittingCorrection ||
              (correctionType === 'partial_difference' &&
                (!targetQuantity || isNaN(parseFloat(targetQuantity))))
            }
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer active:scale-95"
          >
            {submittingCorrection ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{isTr ? 'İşleniyor...' : 'Processing...'}</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {isTr
                    ? 'Ters Kaydı Onayla & Stoğu Güncelle'
                    : 'Confirm Reversal & Update Stock'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
