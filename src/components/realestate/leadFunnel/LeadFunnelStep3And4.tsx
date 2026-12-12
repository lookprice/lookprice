import React from 'react';
import { Check } from 'lucide-react';
import { LeadFunnelCriteria } from '../../../utils/realEstateMatchEngine';
import { formatNum, toggleArrayItem } from './leadFunnelConstants';

interface Step3Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
  currSymbol: string;
  budgetBounds: { min: number; max: number; step: number };
}

export const LeadFunnelStep3Budget: React.FC<Step3Props> = ({
  criteria,
  setCriteria,
  currSymbol,
  budgetBounds
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Para Birimi Seçimi */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">
            1. Para Birimi (KKTC Döviz Bazlı)
          </label>
          <div className="inline-flex p-0.5 bg-slate-100 rounded-xl border border-slate-200">
            {[
              { id: 'GBP', label: 'GBP (£)' },
              { id: 'EUR', label: 'EUR (€)' },
              { id: 'USD', label: 'USD ($)' },
              { id: 'TRY', label: 'TRY (₺)' }
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, currency: c.id as any }))}
                className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  criteria.currency === c.id
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hızlı Bütçe Sıfırlama / Fark Etmez */}
        <button
          type="button"
          onClick={() => setCriteria(prev => ({ ...prev, minBudget: 0, maxBudget: 0 }))}
          className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
            criteria.maxBudget === 0
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          Bütçe Fark Etmez / Açık Uçlu
        </button>
      </div>

      {/* 2. Çift Başlıklı Range Slider (Dual-Thumb Range Slider) + Binlik Ayraçlı Kutular */}
      <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-slate-500">
            2. Bütçe Aralığı (Dokunmatik Kaydırıcı & Binlik Ayraçlı Giriş)
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-black">
            {criteria.maxBudget > 0
              ? `${currSymbol}${formatNum(criteria.minBudget)} — ${currSymbol}${formatNum(criteria.maxBudget)}`
              : 'Esnek / Sınırsız Bütçe'}
          </span>
        </div>

        {/* Dual Sliders for Mobile / Field Ergonomics */}
        <div className="space-y-2 pt-1">
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
              <span>Minimum Bütçe Kaydırıcı: <strong>{currSymbol}{formatNum(criteria.minBudget)}</strong></span>
              <span>Maks: {currSymbol}{formatNum(budgetBounds.max)}</span>
            </div>
            <input
              type="range"
              min={budgetBounds.min}
              max={budgetBounds.max}
              step={budgetBounds.step}
              value={Math.min(criteria.minBudget, budgetBounds.max)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCriteria(prev => ({
                  ...prev,
                  minBudget: val,
                  maxBudget: prev.maxBudget > 0 && val > prev.maxBudget ? val : prev.maxBudget
                }));
              }}
              className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
              <span>Maksimum Bütçe Kaydırıcı: <strong className="text-indigo-700">{currSymbol}{formatNum(criteria.maxBudget)}</strong></span>
              <span>Adım: {currSymbol}{formatNum(budgetBounds.step)}</span>
            </div>
            <input
              type="range"
              min={budgetBounds.min}
              max={budgetBounds.max}
              step={budgetBounds.step}
              value={Math.min(criteria.maxBudget, budgetBounds.max)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCriteria(prev => ({
                  ...prev,
                  maxBudget: val,
                  minBudget: val > 0 && prev.minBudget > val ? val : prev.minBudget
                }));
              }}
              className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Formatted Direct Input Boxes */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Minimum Bütçe ({currSymbol})</label>
            <input
              type="text"
              placeholder="0"
              value={criteria.minBudget ? formatNum(criteria.minBudget) : ''}
              onChange={(e) => {
                const raw = parseInt(e.target.value.replace(/\D/g, ''), 10) || 0;
                setCriteria(prev => ({ ...prev, minBudget: raw }));
              }}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Maksimum Bütçe ({currSymbol})</label>
            <input
              type="text"
              placeholder="Örn: 150.000"
              value={criteria.maxBudget ? formatNum(criteria.maxBudget) : ''}
              onChange={(e) => {
                const raw = parseInt(e.target.value.replace(/\D/g, ''), 10) || 0;
                setCriteria(prev => ({ ...prev, maxBudget: raw }));
              }}
              className="w-full px-3 py-1.5 bg-white border border-indigo-300 rounded-xl text-xs font-mono font-black text-indigo-900 outline-none focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* 3. Ödeme / Kredi Durumu & 4. Bütçe Esneme Payı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
            3. Ödeme / Kredi Durumu
          </label>
          <div className="space-y-1.5">
            {[
              { id: 'any', label: 'Fark Etmez / Tümü' },
              { id: 'cash', label: 'Peşin (Nakit Hazır)' },
              { id: 'bank_credit', label: 'Banka Kredisine Uygun' },
              { id: 'developer_installment', label: 'Şirket İçi Taksit (Geliştirici Projesi)' },
              { id: 'exchange', label: 'Takas Teklifli (Araç / Emlak Takası)' }
            ].map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, paymentMethod: pm.id as any }))}
                className={`w-full px-3 py-1.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                  criteria.paymentMethod === pm.id
                    ? 'bg-slate-900 text-white border-slate-900 font-black'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <span>{pm.label}</span>
                {criteria.paymentMethod === pm.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
              4. Bütçe Esneme Payı (Tolerans)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { val: 0, label: 'Kesin Bütçe (%0)' },
                { val: 5, label: '%5 Esneyebilir' },
                { val: 10, label: '%10 Esneyebilir' },
                { val: 15, label: '%15 Fırsat Payı' }
              ].map((tol) => (
                <button
                  key={tol.val}
                  type="button"
                  onClick={() => setCriteria(prev => ({ ...prev, budgetTolerance: tol.val as any }))}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-black cursor-pointer ${
                    criteria.budgetTolerance === tol.val
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {tol.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">
              5. Trafo & KDV Tercihi (KKTC Özel)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'any', label: 'Fark Etmez' },
                { id: 'paid_only', label: 'Trafo/KDV Ödenmiş' }
              ].map((tk) => (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setCriteria(prev => ({ ...prev, trafoKdvPreference: tk.id as any }))}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    criteria.trafoKdvPreference === tk.id
                      ? 'bg-slate-900 text-white border-slate-900 font-black'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {tk.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface Step4Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
  activeMainTypeForSpecs: 'residence' | 'commercial' | 'land';
  sqmBounds: { min: number; max: number; step: number };
}

export const LeadFunnelStep4Metrics: React.FC<Step4Props> = ({
  criteria,
  setCriteria,
  activeMainTypeForSpecs,
  sqmBounds
}) => {
  return (
    <div className="space-y-4">
      {/* Ortak m² Range Slider */}
      <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-slate-600">
            1. Metrekare (m²) Aralığı {activeMainTypeForSpecs === 'land' ? '(1 KKTC Dönümü = 1.338 m²)' : ''}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-black">
            {criteria.minSqm} m² — {criteria.maxSqm} m²
            {activeMainTypeForSpecs === 'land' && criteria.maxSqm > 0
              ? ` (~${(criteria.maxSqm / 1338).toFixed(1)} Dönüm)`
              : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
              <span>Min m²: <strong>{criteria.minSqm} m²</strong></span>
            </div>
            <input
              type="range"
              min={sqmBounds.min}
              max={sqmBounds.max}
              step={sqmBounds.step}
              value={Math.min(criteria.minSqm, sqmBounds.max)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCriteria(prev => ({
                  ...prev,
                  minSqm: val,
                  maxSqm: val > prev.maxSqm ? val : prev.maxSqm
                }));
              }}
              className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
              <span>Max m²: <strong className="text-indigo-700">{criteria.maxSqm} m²</strong></span>
            </div>
            <input
              type="range"
              min={sqmBounds.min}
              max={sqmBounds.max}
              step={sqmBounds.step}
              value={Math.min(criteria.maxSqm, sqmBounds.max)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCriteria(prev => ({
                  ...prev,
                  maxSqm: val,
                  minSqm: prev.minSqm > val ? val : prev.minSqm
                }));
              }}
              className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* KONUT İSE: ODA SAYISI, BİNA YAŞI, KAT TERCİHİ, MAKS BİNA KATI */}
      {activeMainTypeForSpecs === 'residence' && (
        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                2. Oda Sayısı (Çoklu Seçim)
              </label>
              <button
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, roomCounts: [] }))}
                className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
                  criteria.roomCounts.length === 0
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                Fark Etmez / Tümü
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {['Studio (1+0)', '1+1', '2+1', '3+1', '4+1 ve üzeri'].map((rm) => {
                const selected = criteria.roomCounts.includes(rm);
                return (
                  <button
                    key={rm}
                    type="button"
                    onClick={() =>
                      setCriteria(prev => ({
                        ...prev,
                        roomCounts: toggleArrayItem(prev.roomCounts, rm)
                      }))
                    }
                    className={`py-2 px-2 rounded-xl border text-xs font-black cursor-pointer transition-all ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {rm}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Bina Yaşı */}
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                3. Bina Yaşı Tercihi
              </label>
              <select
                value={criteria.buildingAge}
                onChange={(e) => setCriteria(prev => ({ ...prev, buildingAge: e.target.value as any }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="any">Fark Etmez</option>
                <option value="0">Sıfır / Projeden</option>
                <option value="1-5">1 - 5 Yaş</option>
                <option value="5-10">5 - 10 Yaş</option>
                <option value="10+">10+ Yaş</option>
              </select>
            </div>

            {/* Kat Tercihi */}
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                4. Kat Tercihi
              </label>
              <select
                value={criteria.floorPreference}
                onChange={(e) => setCriteria(prev => ({ ...prev, floorPreference: e.target.value as any }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="any">Fark Etmez</option>
                <option value="ground_garden">Zemin / Bahçe Katı</option>
                <option value="middle">Ara Kat</option>
                <option value="top_penthouse">En Üst Kat / Penthouse</option>
                <option value="detached">Müstakil / Dubleks</option>
              </select>
            </div>

            {/* Maksimum Bina Katı */}
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                5. Bina Kat Sayısı (Mimari)
              </label>
              <select
                value={criteria.maxTotalFloors}
                onChange={(e) => setCriteria(prev => ({ ...prev, maxTotalFloors: e.target.value as any }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="any">Fark Etmez</option>
                <option value="2-3">Yatay Mimari (Maks 3 Kat)</option>
                <option value="4-6">Orta Katlı (4-6 Kat)</option>
                <option value="7+">Yüksek Katlı / Rezidans (7+)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* İŞ YERİ / TİCARİ İSE: DEVİR/KİRACI VE KONUM KRİTERİ */}
      {activeMainTypeForSpecs === 'commercial' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">
              2. Kullanım / Devir & Kiracı Durumu
            </label>
            <div className="space-y-1.5">
              {[
                { id: 'any', label: 'Fark Etmez / Tümü' },
                { id: 'empty', label: 'Boş / Hemen Kullanıma Hazır' },
                { id: 'tenant', label: 'Hazır Kurumsal Kiracılı (Kira Getirili)' },
                { id: 'devren', label: 'Devren Kiralık / Satılık İşletme' }
              ].map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setCriteria(prev => ({ ...prev, commercialUsage: u.id as any }))}
                  className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-black flex items-center justify-between cursor-pointer ${
                    criteria.commercialUsage === u.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{u.label}</span>
                  {criteria.commercialUsage === u.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">
              3. Ticari Konum & Vitrin Kriteri
            </label>
            <div className="space-y-1.5">
              {[
                { id: 'any', label: 'Fark Etmez / Tümü' },
                { id: 'main_road', label: 'Ana Cadde / Bulvar Üzeri' },
                { id: 'corner', label: 'Köşe Başı / Yüksek Vitrin' },
                { id: 'industrial', label: 'Sanayi / Depo & Lojistik Bölgesi' },
                { id: 'plaza', label: 'Plaza / İş Merkezi İçi' }
              ].map((cl) => (
                <button
                  key={cl.id}
                  type="button"
                  onClick={() => setCriteria(prev => ({ ...prev, commercialLocationType: cl.id as any }))}
                  className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-black flex items-center justify-between cursor-pointer ${
                    criteria.commercialLocationType === cl.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{cl.label}</span>
                  {criteria.commercialLocationType === cl.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ARSA / ARAZİ İSE: İMAR DURUMU, KAKS/EMSAL, GABARİ */}
      {activeMainTypeForSpecs === 'land' && (
        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase">
                2. Arsa İmar Durumu (Zoning - Çoklu Seçim)
              </label>
              <button
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, landZoning: [] }))}
                className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
                  (criteria.landZoning || []).length === 0
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                Fark Etmez / Tümü
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Konut İmarlı', 'Ticari İmarlı', 'Turizm İmarlı', 'Sanayi İmarlı', 'Tarla / Tarım', 'Zeytinlik'].map((z) => {
                const selected = (criteria.landZoning || []).includes(z);
                return (
                  <button
                    key={z}
                    type="button"
                    onClick={() =>
                      setCriteria(prev => ({
                        ...prev,
                        landZoning: toggleArrayItem(prev.landZoning || [], z)
                      }))
                    }
                    className={`px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {z}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                3. İmar Oranı (KAKS / Emsal)
              </label>
              <select
                value={criteria.landKaks || 'any'}
                onChange={(e) => setCriteria(prev => ({ ...prev, landKaks: e.target.value as any }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="any">Fark Etmez</option>
                <option value="20-35">%20 - %35 (Villa İmarlı)</option>
                <option value="50-90">%50 - %90 (Apartman İmarlı)</option>
                <option value="100+">%100 ve Üzeri (Yüksek Yoğunluk)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                4. Gabari / Kat İzni
              </label>
              <select
                value={criteria.landGabari || 'any'}
                onChange={(e) => setCriteria(prev => ({ ...prev, landGabari: e.target.value as any }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="any">Fark Etmez</option>
                <option value="2_floors">Maks 2 Kat (Villa Bölgesi)</option>
                <option value="3_4_floors">3 - 4 Kat İmarlı</option>
                <option value="5_plus_floors">5+ Kat Çok Katlı İmarlı</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
