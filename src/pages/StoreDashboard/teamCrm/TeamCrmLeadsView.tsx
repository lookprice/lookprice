import React from 'react';
import { Users, Edit2, Trash2, Sparkles } from 'lucide-react';
import { findMatchingPropertiesForLead } from '../../../utils/realEstateMatchEngine';

interface TeamCrmLeadsViewProps {
  leadsDisplayMode: 'list' | 'kanban';
  filteredDeals: any[];
  currentStages: string[];
  mobileLeadStageFilter: string;
  setMobileLeadStageFilter: (stage: string) => void;
  isRealEstate: boolean;
  isTr: boolean;
  portfolioItems: any[];
  onEditDeal: (deal: any) => void;
  onDeleteDeal: (dealId: string) => void;
  onSelectLeadMatches: (payload: { deal: any; matches: any[] }) => void;
}

export const TeamCrmLeadsView: React.FC<TeamCrmLeadsViewProps> = ({
  leadsDisplayMode,
  filteredDeals,
  currentStages,
  mobileLeadStageFilter,
  setMobileLeadStageFilter,
  isRealEstate,
  isTr,
  portfolioItems,
  onEditDeal,
  onDeleteDeal,
  onSelectLeadMatches,
}) => {
  if (leadsDisplayMode === 'list') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Mobile Cards for Leads */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredDeals.map((deal) => (
            <div key={deal.id} className="p-3 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="font-extrabold text-slate-900 text-xs leading-snug">{deal.title}</h4>
                  {isRealEstate && (() => {
                    const matchProps = findMatchingPropertiesForLead(deal, portfolioItems);
                    if (matchProps.length === 0) return null;
                    const topProp = matchProps[0];
                    return (
                      <button
                        type="button"
                        onClick={() => onSelectLeadMatches({ deal, matches: matchProps })}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer mt-1"
                        title="Bu taleple eşleşen portföyleri gör"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                        <span>{matchProps.length} Portföy Uyumlu (%{topProp.score})</span>
                      </button>
                    );
                  })()}
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{deal.description || '---'}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onEditDeal(deal)}
                    className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-indigo-600 rounded-lg border border-slate-200/60"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(isTr ? 'Bu talebi silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this deal?')) {
                        onDeleteDeal(deal.id);
                      }
                    }}
                    className="p-1.5 bg-slate-100 hover:bg-rose-50 text-rose-500 rounded-lg border border-slate-200/60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 rounded text-[10px] font-black">
                    {deal.stage}
                  </span>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded text-[10px] font-bold">
                    {deal.budget || '---'}
                  </span>
                </div>
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                  <Users className="w-3 h-3 text-slate-400" />
                  <span>{deal.agent_name || 'Atanmamış'}</span>
                </span>
              </div>
            </div>
          ))}
          {filteredDeals.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400 font-bold">
              Kayıtlı talep/fırsat bulunamadı.
            </div>
          )}
        </div>

        {/* Desktop Table for Leads */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Talep / Müşteri</th>
                <th className="py-2.5 px-3">Açıklama & Detay</th>
                <th className="py-2.5 px-3">Sorumlu</th>
                <th className="py-2.5 px-3">Bütçe</th>
                <th className="py-2.5 px-3">Aşama / Statü</th>
                <th className="py-2.5 px-3 text-right">Aksiyonlar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
              {filteredDeals.map((deal) => (
                <tr key={deal.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 font-extrabold text-slate-900">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span>{deal.title}</span>
                      {Array.isArray(deal.revision_history) && deal.revision_history.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200" title={deal.revision_history[0]?.summary}>
                          Rev.{deal.revision_history.length}
                        </span>
                      )}
                    </div>
                    {isRealEstate && (() => {
                      const matchProps = findMatchingPropertiesForLead(deal, portfolioItems);
                      if (matchProps.length === 0) return null;
                      const topProp = matchProps[0];
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectLeadMatches({ deal, matches: matchProps })}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer mt-1"
                          title="Bu taleple eşleşen portföyleri gör"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                          <span>{matchProps.length} Portföy Uyumlu (%{topProp.score})</span>
                        </button>
                      );
                    })()}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                    <p className="truncate text-[11px]">{deal.description || '---'}</p>
                    {deal.criteria && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {deal.criteria.kocanTypes?.length > 0 && (
                          <span className="px-1 py-0.2 bg-slate-100 text-slate-700 rounded text-[9px] font-bold">
                            {deal.criteria.kocanTypes.join('/')}
                          </span>
                        )}
                        {deal.criteria.urgency === 'immediate' && (
                          <span className="px-1 py-0.2 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[9px] font-black">
                            Acil (1-2 Hafta)
                          </span>
                        )}
                        {deal.criteria.sourceType === 'external_partner' && deal.criteria.externalPartnerName && (
                          <span className="px-1 py-0.2 bg-amber-50 text-amber-900 border border-amber-200 rounded text-[9px] font-black">
                            Paydaş: {deal.criteria.externalPartnerName} (%{deal.criteria.externalPartnerShare || 25})
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="flex items-center gap-1 text-[11px] text-slate-700">
                      <Users className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{deal.agent_name || 'Atanmamış'}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded text-[10px] font-bold">
                      {deal.budget || '---'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 rounded text-[10px] font-black">
                      {deal.stage}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onEditDeal(deal)}
                        className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                        title="Düzenle"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(isTr ? 'Bu talebi silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this deal?')) {
                            onDeleteDeal(deal.id);
                          }
                        }}
                        className="p-1.5 bg-slate-100 hover:bg-rose-50 text-rose-500 hover:text-rose-600 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredDeals.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400 font-bold">
                    Kayıtlı talep/fırsat bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* KANBAN VIEW FOR LEADS */
  return (
    <div className="space-y-2">
      {/* Mobile Stage Quick Filter for Leads Kanban */}
      <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setMobileLeadStageFilter('all')}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border transition-all cursor-pointer ${
            mobileLeadStageFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          Tümü ({filteredDeals.length})
        </button>
        {currentStages.map((stage) => {
          const count = filteredDeals.filter(d => d.stage === stage).length;
          const isSelected = mobileLeadStageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setMobileLeadStageFilter(stage)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight shrink-0 border transition-all flex items-center gap-1 cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <span>{stage}</span>
              <span className={`px-1 py-0.2 rounded text-[9px] font-mono ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {currentStages.map((stage, idx) => {
          const stageDeals = filteredDeals.filter(d => d.stage === stage);
          const hiddenOnMobile = mobileLeadStageFilter !== 'all' && mobileLeadStageFilter !== stage;
          return (
            <div key={idx} className={`${hiddenOnMobile ? 'hidden sm:flex' : 'flex'} bg-slate-50/70 border border-slate-200/80 rounded-xl p-2 flex-col gap-2 min-w-0`}>
              <div className="flex items-center justify-between px-1 py-0.5 border-b border-slate-200/60 pb-1">
                <span className="text-[10px] font-black uppercase text-slate-800 truncate">{stage}</span>
                <span className="text-[9px] font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded">
                  {stageDeals.length}
                </span>
              </div>

              <div className="space-y-1.5 overflow-y-auto max-h-[380px] custom-scrollbar pr-0.5">
                {stageDeals.map((deal) => (
                  <div key={deal.id} className="bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-2xs group relative">
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <p className="font-bold text-slate-900 text-xs truncate leading-tight">{deal.title}</p>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={() => onEditDeal(deal)}
                          className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Silmek istediğinize emin misiniz?')) {
                              onDeleteDeal(deal.id);
                            }
                          }}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-2 mb-2">{deal.description}</p>
                    <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 pt-1.5 border-t border-slate-100">
                      <span>{deal.agent_name || 'Atanmamış'}</span>
                      <span className="text-indigo-700 font-extrabold">{deal.budget || '---'}</span>
                    </div>
                  </div>
                ))}

                {stageDeals.length === 0 && (
                  <div className="py-4 text-center text-[10px] text-slate-400 border border-dashed border-slate-200 rounded-lg">
                    Talep yok
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
