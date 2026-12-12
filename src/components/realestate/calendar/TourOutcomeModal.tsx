import React from 'react';
import {
  Calendar as CalendarIcon,
  Search,
  CheckCircle2,
  X,
  Eye,
  TrendingUp,
  Handshake,
  Layers,
  FileText
} from 'lucide-react';
import type { OfferLetterTargetPayload } from './RealEstateCalendarListView';

export type TourPipelineOutcome = 'analysis' | 'negotiation' | 'negative' | 'closed' | 'planned';

const QUICK_OUTCOME_CHIPS: Record<TourPipelineOutcome, string[]> = {
  analysis: [
    'Mülkü beğendi, ailesiyle değerlendirip dönüş yapacak',
    'Alternatif portföylerle karşılaştırıyor, 2 gün içinde aranacak',
    'Koçan ve ödeme planı detayları paylaşıldı, geri dönüş bekleniyor'
  ],
  negotiation: [
    'Mülkü beğendi, mal sahibine iletilmek üzere fiyat teklifi verdi',
    'Ödeme planı ve kapora şartları üzerinde pazarlık başladı',
    'Peşin ödeme indirimi talep edildi, mal sahibiyle görüşülüyor'
  ],
  negative: [
    'Bölge veya konum beklentisine uymadı',
    'Fiyat bütçenin üzerinde kaldı, anlaşma sağlanamadı',
    'Oda sayısı / m² kullanım alanı yetersiz bulundu'
  ],
  closed: [
    'Satış / Kiralama mutabakatı sağlandı, sözleşme imzalandı',
    'Kapora alındı ve işlem başarıyla kapatıldı'
  ],
  planned: [
    'İlk gösterim yapıldı, karar vericilerle 2. kez tekrar gezilecek',
    'Teknik kontrol / mimar incelemesi için ek ziyaret yapılacak'
  ]
};

interface TourOutcomeModalProps {
  completingTask: any;
  completingProperty: any | null;
  selectedOutcome: TourPipelineOutcome;
  setSelectedOutcome: (outcome: TourPipelineOutcome) => void;
  outcomeNote: string;
  setOutcomeNote: (note: string) => void;
  offerAmount: string;
  setOfferAmount: (amount: string) => void;
  depositAmount: string;
  setDepositAmount: (amount: string) => void;
  finalPrice: string;
  setFinalPrice: (price: string) => void;
  closedClient: string;
  setClosedClient: (client: string) => void;
  isSubmittingOutcome: boolean;
  onClose: () => void;
  onInspectProperty: (property: any) => void;
  onOpenOfferLetter: (target: OfferLetterTargetPayload) => void;
  onSubmit: () => void;
}

export const TourOutcomeModal: React.FC<TourOutcomeModalProps> = ({
  completingTask,
  completingProperty,
  selectedOutcome,
  setSelectedOutcome,
  outcomeNote,
  setOutcomeNote,
  offerAmount,
  setOfferAmount,
  depositAmount,
  setDepositAmount,
  finalPrice,
  setFinalPrice,
  closedClient,
  setClosedClient,
  isSubmittingOutcome,
  onClose,
  onInspectProperty,
  onOpenOfferLetter,
  onSubmit
}) => {
  return (
    <div
      className="fixed inset-0 z-[100040] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={() => !isSubmittingOutcome && onClose()}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl text-slate-900 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dark Header (Rule 11 High Contrast) */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-400 block">
                GEZİ SONUCU & PIPELINE ENTEGRASYONU
              </span>
              <h3 className="text-sm font-black text-white truncate">
                Bu Ziyaret Pipeline'da Hangi Statüde Devam Edecek?
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto">
          {/* Property Summary Strip */}
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                {completingProperty?.reference_no && (
                  <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 font-mono text-[10px] font-black rounded">
                    REF: {completingProperty.reference_no}
                  </span>
                )}
                <span className="text-xs font-black text-slate-900 truncate">
                  {completingProperty?.title || 'Portföy Gezisi'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 font-semibold mt-0.5 truncate">
                {completingTask.description}
              </p>
            </div>
            {completingProperty && (
              <button
                type="button"
                onClick={() => onInspectProperty(completingProperty)}
                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>Künye</span>
              </button>
            )}
          </div>

          {/* Pipeline Stage Selector Cards */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              1. Yeni Statü Seçin
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedOutcome('analysis')}
                className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  selectedOutcome === 'analysis'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <Search className={`w-4 h-4 shrink-0 ${selectedOutcome === 'analysis' ? 'text-amber-300' : 'text-indigo-600'}`} />
                <span className="text-xs font-black truncate">2. Analiz</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('negotiation')}
                className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  selectedOutcome === 'negotiation'
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <TrendingUp className={`w-4 h-4 shrink-0 ${selectedOutcome === 'negotiation' ? 'text-slate-950' : 'text-amber-600'}`} />
                <span className="text-xs font-black truncate">3. Pazarlık</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('negative')}
                className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  selectedOutcome === 'negative'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <X className={`w-4 h-4 shrink-0 ${selectedOutcome === 'negative' ? 'text-white' : 'text-rose-600'}`} />
                <span className="text-xs font-black truncate">4. Olumsuz</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('closed')}
                className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  selectedOutcome === 'closed'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <Handshake className={`w-4 h-4 shrink-0 ${selectedOutcome === 'closed' ? 'text-white' : 'text-emerald-600'}`} />
                <span className="text-xs font-black truncate">5. Başarılı</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('planned')}
                className={`col-span-2 p-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  selectedOutcome === 'planned'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-xs font-black">1. Geziler</span>
                </div>
              </button>
            </div>
          </div>

          {/* Conditional Financial Inputs for Negotiation or Closed */}
          {selectedOutcome === 'negotiation' && (
            <div className="space-y-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-black uppercase text-amber-900 mb-1">
                    Teklif Tutarı *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={offerAmount}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, "");
                      setOfferAmount(digits ? Number(digits).toLocaleString("tr-TR") : "");
                    }}
                    placeholder="Örn: 98.000"
                    className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-amber-900 mb-1">
                    Kapora Tutarı
                  </label>
                  <input
                    type="text"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="Örn: 5.000 GBP"
                    className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              {completingProperty && completingProperty.listing_intent !== 'rent' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenOfferLetter({
                      property: completingProperty,
                      initialOfferPrice: offerAmount || String(completingProperty.price || ''),
                      initialViewingDate: completingTask?.due_date ? String(completingTask.due_date).split('T')[0] : undefined
                    });
                  }}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-xl text-xs font-black uppercase transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>Teklif Mektubu</span>
                </button>
              )}
            </div>
          )}

          {selectedOutcome === 'closed' && (
            <div className="grid grid-cols-2 gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <div>
                <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">
                  Nihai Fiyat *
                </label>
                <input
                  type="text"
                  value={finalPrice}
                  onChange={(e) => setFinalPrice(e.target.value)}
                  placeholder="Örn: 130.000"
                  className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">
                  Alıcı / Kiracı *
                </label>
                <input
                  type="text"
                  value={closedClient}
                  onChange={(e) => setClosedClient(e.target.value)}
                  placeholder="Ad Soyad"
                  className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          )}

          {/* Quick Feedback Chips + Note Input */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
              2. Gezi Notu *
            </label>
            <div className="flex flex-wrap gap-1">
              {QUICK_OUTCOME_CHIPS[selectedOutcome].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setOutcomeNote(chip)}
                  className="px-2 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold transition cursor-pointer text-left"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="Müşteri geri bildirimi..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSubmittingOutcome}
            onClick={onClose}
            className="px-3.5 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-black cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={isSubmittingOutcome}
            onClick={onSubmit}
            className="px-4 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{isSubmittingOutcome ? 'Kaydediliyor...' : 'Kaydet'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
