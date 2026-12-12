import React from 'react';
import { Check, Home, Building2, Compass, Sparkles } from 'lucide-react';
import { REAL_ESTATE_REGIONS } from '../../../data/realEstateConfig';
import { LeadFunnelCriteria } from '../../../utils/realEstateMatchEngine';
import { SUBTYPES_BY_MAIN, toggleArrayItem } from './leadFunnelConstants';

interface Step1Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
}

export const LeadFunnelStep1Intent: React.FC<Step1Props> = ({ criteria, setCriteria }) => {
  return (
    <div className="space-y-4">
      {/* 1. İşlem Türü */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
          1. İşlem Türü (Main Intent)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'sale', label: 'Satılık', desc: 'Tapu / Mülkiyet Alımı' },
            { id: 'rent', label: 'Kiralık', desc: 'Aylık / Yıllık Kiralama' },
            { id: 'investment', label: 'Yatırımlık (Al-Sat)', desc: 'Fırsat / Kira Getirili' },
            { id: 'any', label: 'Fark Etmez / Tümü', desc: 'Her İkisine Açık' }
          ].map((item) => {
            const active = criteria.intent === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const nextMaxBudget = item.id === 'rent' ? 1200 : 180000;
                  setCriteria(prev => ({
                    ...prev,
                    intent: item.id as any,
                    minBudget: 0,
                    maxBudget: prev.intent !== item.id ? nextMaxBudget : prev.maxBudget
                  }));
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <div className="font-black text-xs flex items-center justify-between">
                  <span>{item.label}</span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {item.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Ana Emlak Tipi */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
          2. Ana Emlak Tipi (Sonraki Adımlardaki Metrikleri Otomatik Şekillendirir)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'residence', label: 'Konut / Yaşam', icon: Home, desc: 'Daire, Villa, Penthouse...' },
            { id: 'commercial', label: 'İş Yeri / Ticari', icon: Building2, desc: 'Dükkan, Ofis, Depo, Otel...' },
            { id: 'land', label: 'Arsa / Arazi', icon: Compass, desc: 'İmarlı Arsa, Tarla, Proje...' },
            { id: 'any', label: 'Fark Etmez / Tümü', icon: Sparkles, desc: 'Tüm Kategoriler' }
          ].map((cat) => {
            const Icon = cat.icon;
            const active = criteria.mainType === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setCriteria(prev => ({
                    ...prev,
                    mainType: cat.id as any,
                    subTypes: [],
                    mustHaves: [],
                    minSqm: cat.id === 'land' ? 300 : 50,
                    maxSqm: cat.id === 'land' ? 2500 : 250
                  }))
                }
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-indigo-600'}`} />
                  {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="font-black text-xs mt-1">{cat.label}</div>
                <div className={`text-[10px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>{cat.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Alt Emlak Tipi (Ana Tipe Göre Dinamik Açılır - Çoklu Seçim) */}
      {criteria.mainType !== 'any' && (
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-black text-slate-700 uppercase">
              3. Alt Emlak Tipi ({criteria.mainType === 'residence' ? 'Konut' : criteria.mainType === 'commercial' ? 'İş Yeri / Ticari' : 'Arsa / Arazi'} Alt Kırılımları - Çoklu Seçim)
            </label>
            <button
              type="button"
              onClick={() => setCriteria(prev => ({ ...prev, subTypes: [] }))}
              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
                criteria.subTypes.length === 0
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              ✓ Fark Etmez / Tümü
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SUBTYPES_BY_MAIN[criteria.mainType].map((sub) => {
              const selected = criteria.subTypes.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() =>
                    setCriteria(prev => ({
                      ...prev,
                      subTypes: toggleArrayItem(prev.subTypes, sub)
                    }))
                  }
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center gap-1 ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-black'
                      : 'bg-white hover:bg-indigo-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                  <span>{sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface Step2Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
  availableSubRegions: string[];
  subRegionSearch: string;
  setSubRegionSearch: (val: string) => void;
  showAllSubRegions: boolean;
  setShowAllSubRegions: React.Dispatch<React.SetStateAction<boolean>>;
}

export const LeadFunnelStep2Location: React.FC<Step2Props> = ({
  criteria,
  setCriteria,
  availableSubRegions,
  subRegionSearch,
  setSubRegionSearch,
  showAllSubRegions,
  setShowAllSubRegions
}) => {
  return (
    <div className="space-y-4">
      {/* 1. KKTC İlçe Seçimi */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
            1. KKTC İlçe (City) Seçimi
          </label>
          <button
            type="button"
            onClick={() => setCriteria(prev => ({ ...prev, cities: [], subRegions: [] }))}
            className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
              criteria.cities.length === 0
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            Fark Etmez / Tüm KKTC
          </button>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {Object.keys(REAL_ESTATE_REGIONS).map((city) => {
            const selected = criteria.cities.includes(city);
            return (
              <button
                key={city}
                type="button"
                onClick={() =>
                  setCriteria(prev => ({
                    ...prev,
                    cities: toggleArrayItem(prev.cities, city)
                  }))
                }
                className={`py-2 px-2.5 rounded-xl border text-center font-black text-xs transition-all cursor-pointer ${
                  selected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Alt Bölge / Semt Çoklu Seçim */}
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-[10px] font-black text-slate-700 uppercase">
            2. Alt Bölge / Semt (Çoklu Seçim - Multi-Select)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Semt ara (Alsancak, Gönyeli...)"
              value={subRegionSearch}
              onChange={(e) => setSubRegionSearch(e.target.value)}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 outline-none focus:border-indigo-500 w-44"
            />
            <button
              type="button"
              onClick={() => setCriteria(prev => ({ ...prev, subRegions: [] }))}
              className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer border ${
                criteria.subRegions.length === 0
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Fark Etmez (Tüm Semtler)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto custom-scrollbar p-0.5">
          {availableSubRegions.map((sr) => {
            const selected = criteria.subRegions.includes(sr);
            return (
              <button
                key={sr}
                type="button"
                onClick={() =>
                  setCriteria(prev => ({
                    ...prev,
                    subRegions: toggleArrayItem(prev.subRegions, sr)
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 ${
                  selected
                    ? 'bg-indigo-600 text-white border-indigo-600 font-black shadow-2xs'
                    : 'bg-white hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                {selected && <Check className="w-3 h-3" />}
                <span>{sr}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[10px]">
          <span className="text-slate-500">
            {criteria.subRegions.length > 0
              ? `Seçili Semtler: ${criteria.subRegions.join(', ')}`
              : 'Belirli semt seçilmedi (Seçili ilçedeki tüm semtler taranır)'}
          </span>
          <button
            type="button"
            onClick={() => setShowAllSubRegions(prev => !prev)}
            className="text-indigo-600 hover:underline font-black cursor-pointer"
          >
            {showAllSubRegions ? 'Popüler Semtleri Göster' : 'Tüm Köy & Mahalleleri Göster'}
          </button>
        </div>
      </div>

      {/* 3. Çevre Toleransı (Fuzzy Match İçin) */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
          3. Çevre Toleransı (Fuzzy Match & Mesafe Yarıçapı)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { id: 'strict', label: 'Sadece Seçili Bölgeler', desc: 'Tam semt uyumu aranır' },
            { id: 'nearby_10km', label: 'Yakın Çevre Olabilir (± 10 km)', desc: 'Komşu semtler puan alır (Önerilen)' },
            { id: 'district_wide', label: 'İlçe Geneli Olabilir', desc: 'Tüm ilçe alternatifleri dahil edilir' }
          ].map((tol) => {
            const active = criteria.locationTolerance === tol.id;
            return (
              <button
                key={tol.id}
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, locationTolerance: tol.id as any }))}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <div className="font-black text-xs flex items-center justify-between">
                  <span>{tol.label}</span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {tol.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
