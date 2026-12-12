import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  History,
  Save
} from 'lucide-react';
import { REAL_ESTATE_REGIONS } from '../../data/realEstateConfig';
import {
  LeadFunnelCriteria,
  LeadRevisionEntry,
  findMatchingPropertiesForLead,
  parseLeadCriteria
} from '../../utils/realEstateMatchEngine';
import { api } from '../../services/api';
import {
  WIZARD_STEPS,
  POPULAR_SUBREGIONS,
  DEFAULT_CRITERIA,
  formatNum
} from './leadFunnel/leadFunnelConstants';
import { LeadFunnelStep1Intent, LeadFunnelStep2Location } from './leadFunnel/LeadFunnelStep1And2';
import { LeadFunnelStep3Budget, LeadFunnelStep4Metrics } from './leadFunnel/LeadFunnelStep3And4';
import { LeadFunnelStep5LegalAndFeatures, LeadFunnelStep6ProfileAndPartner } from './leadFunnel/LeadFunnelStep5And6';

interface LeadFunnelWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingDeal?: any | null;
  initialContact?: { id?: string | number; name?: string; phone?: string; notes?: string } | null;
  agents: any[];
  portfolioItems: any[];
  stages: string[];
  storeId?: number;
  onSaveDeal: (dealPayload: any) => void;
  onSelectMatchedProperty?: (property: any, customerName: string) => void;
}

export const LeadFunnelWizardModal: React.FC<LeadFunnelWizardModalProps> = ({
  isOpen,
  onClose,
  editingDeal,
  initialContact,
  agents,
  portfolioItems,
  stages,
  storeId,
  onSaveDeal,
  onSelectMatchedProperty
}) => {
  const [step, setStep] = useState<number>(1);
  const [criteria, setCriteria] = useState<LeadFunnelCriteria>(DEFAULT_CRITERIA);
  const [customTitle, setCustomTitle] = useState<string>('');
  const [isTitleManuallyEdited, setIsTitleManuallyEdited] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [stage, setStage] = useState<string>(stages[0] || 'Yeni Talep / Aday');
  const [subRegionSearch, setSubRegionSearch] = useState<string>('');
  const [showAllSubRegions, setShowAllSubRegions] = useState<boolean>(false);
  const [showRevisions, setShowRevisions] = useState<boolean>(false);
  const [crmContacts, setCrmContacts] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const fetchFn = typeof api.getRealEstateContacts === 'function'
      ? () => api.getRealEstateContacts(undefined, storeId)
      : typeof (api as any).getContacts === 'function'
      ? () => (api as any).getContacts(storeId)
      : () => Promise.resolve([]);
    fetchFn()
      .then((res: any) => {
        if (Array.isArray(res)) setCrmContacts(res);
      })
      .catch(() => {});
  }, [isOpen, storeId]);

  // Initialize from editingDeal or initialContact or reset for new lead
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setShowRevisions(false);

    if (editingDeal) {
      const existingCriteria: Partial<LeadFunnelCriteria> | undefined = editingDeal.criteria;
      if (existingCriteria && Object.keys(existingCriteria).length > 0) {
        setCriteria({
          ...DEFAULT_CRITERIA,
          ...existingCriteria,
          internalAgentName: existingCriteria.internalAgentName || editingDeal.agent_name || ''
        });
      } else {
        // Hydrate legacy deal into structured 6-step criteria using NLP parser
        const parsed = parseLeadCriteria(editingDeal);
        const extractedNameMatch = (editingDeal.title || '').match(/\(([^)]+)\)/);
        const extractedName = extractedNameMatch ? extractedNameMatch[1] : '';
        const detectedCities = Object.keys(REAL_ESTATE_REGIONS).filter(city =>
          parsed.locations.some(l => l.toLowerCase() === city.toLowerCase())
        );

        setCriteria({
          ...DEFAULT_CRITERIA,
          intent: (parsed.intent as any) || 'sale',
          mainType: (parsed.mainType as any) || 'residence',
          cities: detectedCities.length > 0 ? detectedCities : ['Girne'],
          subRegions: parsed.locations
            .filter(l => !detectedCities.some(c => c.toLowerCase() === l.toLowerCase()))
            .map(l => l.charAt(0).toUpperCase() + l.slice(1)),
          currency: (parsed.currency as any) || 'GBP',
          minBudget: 0,
          maxBudget: parsed.maxBudget || (parsed.intent === 'rent' ? 1000 : 180000),
          roomCounts: parsed.roomCounts || [],
          furnishedPreference: (parsed.furnished as any) || 'any',
          customerName: extractedName,
          internalAgentName: editingDeal.agent_name || (agents[0]?.name || '')
        });
      }
      setCustomTitle(editingDeal.title || '');
      setIsTitleManuallyEdited(true);
      setNotes(editingDeal.description || '');
      setStage(editingDeal.stage || stages[0] || 'Yeni Talep / Aday');
    } else {
      setCriteria({
        ...DEFAULT_CRITERIA,
        customerName: initialContact?.name || '',
        customerPhone: initialContact?.phone || '',
        internalAgentName: agents[0]?.name || ''
      });
      setCustomTitle('');
      setIsTitleManuallyEdited(false);
      setNotes(initialContact?.notes || '');
      setStage(stages[0] || 'Yeni Talep / Aday');
    }
  }, [isOpen, editingDeal, initialContact]);

  // Budget Slider Range Bounds based on Intent & Currency
  const budgetBounds = useMemo(() => {
    const isRent = criteria.intent === 'rent';
    const curr = criteria.currency;
    if (isRent) {
      if (curr === 'TRY') return { min: 0, max: 150000, step: 2500 };
      return { min: 0, max: 5000, step: 50 };
    } else {
      if (curr === 'TRY') return { min: 0, max: 50000000, step: 250000 };
      return { min: 0, max: 1500000, step: 5000 };
    }
  }, [criteria.intent, criteria.currency]);

  // Sqm Slider Range Bounds based on Main Type
  const sqmBounds = useMemo(() => {
    if (criteria.mainType === 'land') {
      return { min: 0, max: 10000, step: 100 };
    }
    if (criteria.mainType === 'commercial') {
      return { min: 0, max: 2000, step: 20 };
    }
    return { min: 30, max: 600, step: 10 };
  }, [criteria.mainType]);

  // Available sub-regions for selected cities
  const availableSubRegions = useMemo(() => {
    const activeCities = criteria.cities.length > 0 ? criteria.cities : Object.keys(REAL_ESTATE_REGIONS);
    const popular: string[] = [];
    const all: string[] = [];

    activeCities.forEach(c => {
      (POPULAR_SUBREGIONS[c] || []).forEach(sr => {
        if (!popular.includes(sr)) popular.push(sr);
      });
      ((REAL_ESTATE_REGIONS as any)[c] || []).forEach((sr: string) => {
        if (!all.includes(sr)) all.push(sr);
      });
    });

    if (subRegionSearch.trim()) {
      const q = subRegionSearch.toLowerCase().trim();
      return all.filter(sr => sr.toLowerCase().includes(q));
    }
    return showAllSubRegions ? all : popular;
  }, [criteria.cities, subRegionSearch, showAllSubRegions]);

  // Auto-generate clean descriptive title & summary from funnel selections
  const generatedSummary = useMemo(() => {
    const intentLabel =
      criteria.intent === 'rent'
        ? 'Kiralık'
        : criteria.intent === 'investment'
        ? 'Yatırımlık'
        : criteria.intent === 'sale'
        ? 'Satılık'
        : 'Satılık/Kiralık';

    const typeLabel =
      criteria.subTypes.length > 0
        ? criteria.subTypes.slice(0, 2).join('/')
        : criteria.mainType === 'land'
        ? 'Arsa'
        : criteria.mainType === 'commercial'
        ? 'Ticari Mülk'
        : 'Konut';

    const locLabel =
      criteria.subRegions.length > 0
        ? criteria.subRegions.slice(0, 2).join(', ')
        : criteria.cities.length > 0
        ? criteria.cities.join(', ')
        : 'KKTC Geneli';

    const roomPart =
      criteria.mainType === 'residence' && criteria.roomCounts.length > 0
        ? `${criteria.roomCounts.join('/')} `
        : '';

    const clientPart = criteria.customerName.trim() ? ` (${criteria.customerName.trim()})` : '';
    const autoTitle = `${locLabel} ${roomPart}${intentLabel} ${typeLabel} Talebi${clientPart}`.replace(/\s+/g, ' ').trim();

    const currSymbol =
      criteria.currency === 'GBP'
        ? '£'
        : criteria.currency === 'EUR'
        ? '€'
        : criteria.currency === 'USD'
        ? '$'
        : '₺';

    const budgetLabel =
      criteria.maxBudget > 0
        ? criteria.minBudget > 0
          ? `${currSymbol}${formatNum(criteria.minBudget)} - ${currSymbol}${formatNum(criteria.maxBudget)}`
          : `Maks ${currSymbol}${formatNum(criteria.maxBudget)}`
        : 'Esnek Bütçe';

    const detailParts: string[] = [];
    if (criteria.cities.length > 0) detailParts.push(`İlçe: ${criteria.cities.join(', ')}`);
    if (criteria.subRegions.length > 0) detailParts.push(`Semt: ${criteria.subRegions.join(', ')}`);
    if (criteria.mainType === 'residence' && criteria.roomCounts.length > 0) detailParts.push(`Oda: ${criteria.roomCounts.join(', ')}`);
    if (criteria.minSqm > 0 || criteria.maxSqm > 0) detailParts.push(`Alan: ${criteria.minSqm || 0}-${criteria.maxSqm || '∞'} m²`);
    if (criteria.kocanTypes.length > 0) detailParts.push(`Koçan: ${criteria.kocanTypes.join(', ')}`);
    if (criteria.mainType !== 'land' && criteria.furnishedPreference !== 'any') {
      const fMap: Record<string, string> = { full: 'Tam Eşyalı', partial: 'Kısmi Eşyalı', unfurnished: 'Eşyasız' };
      detailParts.push(`Eşya: ${fMap[criteria.furnishedPreference] || ''}`);
    }
    if (criteria.paymentMethod !== 'any') {
      const pMap: Record<string, string> = {
        cash: 'Peşin',
        bank_credit: 'Krediye Uygun',
        developer_installment: 'Şirket İçi Taksit',
        exchange: 'Takaslı'
      };
      detailParts.push(`Ödeme: ${pMap[criteria.paymentMethod]}`);
    }
    if (criteria.budgetTolerance > 0) detailParts.push(`Esneme: +%${criteria.budgetTolerance}`);
    if (notes.trim()) detailParts.push(`Not: ${notes.trim()}`);

    return {
      autoTitle,
      budgetLabel,
      autoDescription: detailParts.join(' • ')
    };
  }, [criteria, notes]);

  // Live Smart Portfolio Matches
  const liveMatches = useMemo(() => {
    const tempDeal = {
      id: editingDeal?.id || 'preview',
      title: isTitleManuallyEdited && customTitle.trim() ? customTitle : generatedSummary.autoTitle,
      description: generatedSummary.autoDescription,
      budget: generatedSummary.budgetLabel,
      criteria
    };
    return findMatchingPropertiesForLead(tempDeal, portfolioItems, 50);
  }, [criteria, generatedSummary, customTitle, isTitleManuallyEdited, portfolioItems, editingDeal]);

  if (!isOpen) return null;

  const handleFinalSave = () => {
    const finalTitle = (isTitleManuallyEdited && customTitle.trim()) ? customTitle.trim() : generatedSummary.autoTitle;
    const finalDescription = generatedSummary.autoDescription || notes.trim() || 'KKTC Emlak Talebi';
    const finalAgent = criteria.internalAgentName || editingDeal?.agent_name || agents[0]?.name || 'Merkez';

    const prevRevisions: LeadRevisionEntry[] = Array.isArray(editingDeal?.revision_history)
      ? editingDeal.revision_history
      : [];

    const newRevisionEntry: LeadRevisionEntry = {
      id: 'rev_' + Date.now(),
      timestamp: new Date().toISOString(),
      actor: finalAgent,
      summary: editingDeal
        ? `Revizyon: ${generatedSummary.budgetLabel} • ${stage}`
        : `İlk Kayıt: ${generatedSummary.budgetLabel} • ${stage}`,
      stage,
      budgetSummary: generatedSummary.budgetLabel
    };

    const payload = {
      ...(editingDeal || {}),
      id: editingDeal?.id || 'd_' + Date.now(),
      title: finalTitle,
      description: finalDescription,
      agent_name: finalAgent,
      budget: generatedSummary.budgetLabel,
      stage,
      sector: 'real_estate',
      store_id: storeId,
      criteria,
      updated_at: new Date().toISOString(),
      created_at: editingDeal?.created_at || new Date().toISOString(),
      revision_history: [newRevisionEntry, ...prevRevisions]
    };

    onSaveDeal(payload);
  };

  const currSymbol =
    criteria.currency === 'GBP'
      ? '£'
      : criteria.currency === 'EUR'
      ? '€'
      : criteria.currency === 'USD'
      ? '$'
      : '₺';

  const activeMainTypeForSpecs: 'residence' | 'commercial' | 'land' =
    criteria.mainType === 'commercial'
      ? 'commercial'
      : criteria.mainType === 'land'
      ? 'land'
      : 'residence';

  const revisionList: LeadRevisionEntry[] = Array.isArray(editingDeal?.revision_history)
    ? editingDeal.revision_history
    : [];

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* TOP DARK HEADER (Rule 11 High Contrast) */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center font-black shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-tight text-white truncate">
                  {editingDeal ? 'Talep Revizyon & Kriter Güncelleme' : 'Yeni Müşteri Talebi (Akıllı Huni Sihirbazı)'}
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black bg-indigo-600 text-white">
                  Adım {step}/6
                </span>
              </div>
              <p className="text-[10px] text-slate-300 truncate mt-0.5">
                {generatedSummary.autoTitle} • {generatedSummary.budgetLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {editingDeal && revisionList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowRevisions(prev => !prev)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                title="Talep revizyon tarihçesini göster/gizle"
              >
                <History className="w-3 h-3" />
                <span>Revizyonlar ({revisionList.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* REVISION HISTORY DRAWER (If toggled on existing deal) */}
        {showRevisions && revisionList.length > 0 && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 max-h-28 overflow-y-auto space-y-1 shrink-0">
            <div className="text-[10px] font-black uppercase text-amber-900 flex items-center justify-between">
              <span>Kayıtlı Talep Revizyon Tarihçesi</span>
              <button type="button" onClick={() => setShowRevisions(false)} className="text-amber-700 hover:underline cursor-pointer">Kapat</button>
            </div>
            {revisionList.map((rev) => (
              <div key={rev.id} className="flex items-center justify-between text-[10px] bg-white px-2 py-1 rounded border border-amber-200/80 text-slate-700 font-bold">
                <span className="truncate">{rev.summary} ({rev.actor})</span>
                <span className="font-mono text-[9px] text-slate-500 shrink-0 ml-2">
                  {new Date(rev.timestamp).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 6-STEP CLICKABLE WIZARD PROGRESS BAR */}
        <div className="bg-slate-50 border-b border-slate-200 px-2.5 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {WIZARD_STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-black transition-all flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : isDone
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{s.short}</span>
              </button>
            );
          })}
        </div>

        {/* WIZARD STEP BODY */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-4 text-xs font-bold text-slate-800 custom-scrollbar">
          {step === 1 && (
            <LeadFunnelStep1Intent criteria={criteria} setCriteria={setCriteria} />
          )}

          {step === 2 && (
            <LeadFunnelStep2Location
              criteria={criteria}
              setCriteria={setCriteria}
              availableSubRegions={availableSubRegions}
              subRegionSearch={subRegionSearch}
              setSubRegionSearch={setSubRegionSearch}
              showAllSubRegions={showAllSubRegions}
              setShowAllSubRegions={setShowAllSubRegions}
            />
          )}

          {step === 3 && (
            <LeadFunnelStep3Budget
              criteria={criteria}
              setCriteria={setCriteria}
              currSymbol={currSymbol}
              budgetBounds={budgetBounds}
            />
          )}

          {step === 4 && (
            <LeadFunnelStep4Metrics
              criteria={criteria}
              setCriteria={setCriteria}
              activeMainTypeForSpecs={activeMainTypeForSpecs}
              sqmBounds={sqmBounds}
            />
          )}

          {step === 5 && (
            <LeadFunnelStep5LegalAndFeatures
              criteria={criteria}
              setCriteria={setCriteria}
              activeMainTypeForSpecs={activeMainTypeForSpecs}
            />
          )}

          {step === 6 && (
            <LeadFunnelStep6ProfileAndPartner
              criteria={criteria}
              setCriteria={setCriteria}
              crmContacts={crmContacts}
              agents={agents}
              stages={stages}
              stage={stage}
              setStage={setStage}
              notes={notes}
              setNotes={setNotes}
              customTitle={customTitle}
              setCustomTitle={setCustomTitle}
              isTitleManuallyEdited={isTitleManuallyEdited}
              setIsTitleManuallyEdited={setIsTitleManuallyEdited}
              autoTitle={generatedSummary.autoTitle}
            />
          )}

          {/* CANLI AKILLI PORTFÖY EŞLEŞME ÖNİZLEMESİ */}
          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-indigo-950 font-black text-[11px]">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Canlı Akıllı Portföy Eşleşmesi: {liveMatches.length} Uygun Portföy</span>
              </div>
              {liveMatches.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-black">
                  En Yüksek Uyum: %{liveMatches[0].score}
                </span>
              )}
            </div>

            {liveMatches.length === 0 ? (
              <p className="text-[10px] text-slate-500 font-semibold">
                Seçilen daraltılmış kriterlere (%50+ uyum) şu an portföyde tam uyan ilan yok. Yeni mülk eklendiğinde sistem otomatik eşleştirecektir.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto custom-scrollbar">
                {liveMatches.slice(0, 4).map((m, idx) => {
                  const prop = portfolioItems.find(p => p.id === m.propertyId);
                  return (
                    <div
                      key={idx}
                      className="p-1.5 bg-white rounded-lg border border-indigo-100 flex items-center justify-between gap-2 text-[10px]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-black text-slate-900 truncate">{m.propertyTitle}</p>
                        <p className="text-slate-500 font-mono truncate">
                          {m.propertyRef || 'REF'} • {m.propertyPrice?.toLocaleString('tr-TR')} {m.propertyCurrency}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-black">
                          %{m.score}
                        </span>
                        {onSelectMatchedProperty && prop && (
                          <button
                            type="button"
                            onClick={() => onSelectMatchedProperty(prop, criteria.customerName || generatedSummary.autoTitle)}
                            className="px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-black cursor-pointer"
                            title="Bu portföye hemen yer gösterme planla"
                          >
                            Gezi
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* FOOTER NAVIGATION & INSTANT SAVE / REVISION BAR */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold cursor-pointer"
            >
              İptal
            </button>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(prev => Math.max(1, prev - 1))}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Önceki Adım</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Hızlı Kaydet / Revizyon Kaydet (Her adımda aktif!) */}
            {(editingDeal || step === 6) && (
              <button
                type="button"
                onClick={handleFinalSave}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{editingDeal ? 'Talep Revizyonunu Kaydet' : 'Talebi Kaydet'}</span>
              </button>
            )}

            {step < 6 && (
              <button
                type="button"
                onClick={() => setStep(prev => Math.min(6, prev + 1))}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1 shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <span>Sonraki Adım ({step + 1}/6)</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
