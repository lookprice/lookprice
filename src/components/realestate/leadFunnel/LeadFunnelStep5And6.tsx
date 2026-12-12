import React from 'react';
import { Check, Handshake } from 'lucide-react';
import { LeadFunnelCriteria } from '../../../utils/realEstateMatchEngine';
import { MUST_HAVES_BY_MAIN, toggleArrayItem } from './leadFunnelConstants';

interface Step5Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
  activeMainTypeForSpecs: 'residence' | 'commercial' | 'land';
}

export const LeadFunnelStep5LegalAndFeatures: React.FC<Step5Props> = ({
  criteria,
  setCriteria,
  activeMainTypeForSpecs
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Koçan (Tapu) Tipi Tercihi */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
            1. KKTC Koçan (Tapu) Tipi Tercihi (Çoklu Seçim)
          </label>
          <button
            type="button"
            onClick={() => setCriteria(prev => ({ ...prev, kocanTypes: [] }))}
            className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
              criteria.kocanTypes.length === 0
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            Fark Etmez / Tümü
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {['Türk Koçanı', 'Eşdeğer Koçan', 'Tahsis Koçan'].map((kt) => {
            const selected = criteria.kocanTypes.includes(kt);
            return (
              <button
                key={kt}
                type="button"
                onClick={() =>
                  setCriteria(prev => ({
                    ...prev,
                    kocanTypes: toggleArrayItem(prev.kocanTypes, kt)
                  }))
                }
                className={`p-2.5 rounded-xl border text-left font-black text-xs cursor-pointer flex items-center justify-between ${
                  selected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <span>{kt}</span>
                {selected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setCriteria(prev => ({ ...prev, kocanTypes: [] }))}
            className={`p-2.5 rounded-xl border text-left font-black text-xs cursor-pointer flex items-center justify-between ${
              criteria.kocanTypes.length === 0
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            <span>Fark Etmez</span>
            {criteria.kocanTypes.length === 0 && <Check className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 2. Eşya Durumu (Sadece Konut ve İş Yeri için DOM'da görünür; Arsa ise gizlenir!) */}
      {activeMainTypeForSpecs !== 'land' && (
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
            2. Eşya Durumu Tercihi
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'any', label: 'Fark Etmez' },
              { id: 'full', label: 'Tam Eşyalı' },
              { id: 'partial', label: 'Kısmi / Beyaz Eşyalı' },
              { id: 'unfurnished', label: 'Eşyasız (Boş)' }
            ].map((f) => {
              const active = criteria.furnishedPreference === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCriteria(prev => ({ ...prev, furnishedPreference: f.id as any }))}
                  className={`py-2 px-3 rounded-xl border text-xs font-black cursor-pointer flex items-center justify-between ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{f.label}</span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Olmazsa Olmaz Özellikler (Must-Haves - Checkbox) */}
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-700 uppercase">
            3. Olmazsa Olmaz Özellikler (Must-Haves)
          </label>
          {criteria.mustHaves.length > 0 && (
            <button
              type="button"
              onClick={() => setCriteria(prev => ({ ...prev, mustHaves: [] }))}
              className="text-[10px] text-rose-600 font-black hover:underline cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MUST_HAVES_BY_MAIN[activeMainTypeForSpecs].map((mh) => {
            const checked = criteria.mustHaves.includes(mh.id);
            return (
              <label
                key={mh.id}
                onClick={() =>
                  setCriteria(prev => ({
                    ...prev,
                    mustHaves: toggleArrayItem(prev.mustHaves, mh.id)
                  }))
                }
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 cursor-pointer select-none transition-all ${
                  checked
                    ? 'bg-indigo-600 text-white border-indigo-600 font-black shadow-2xs'
                    : 'bg-white hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                    checked ? 'bg-white text-indigo-600 border-white' : 'border-slate-300 bg-slate-50'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span className="truncate">{mh.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface Step6Props {
  criteria: LeadFunnelCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<LeadFunnelCriteria>>;
  crmContacts: any[];
  agents: any[];
  stages: string[];
  stage: string;
  setStage: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  customTitle: string;
  setCustomTitle: (val: string) => void;
  isTitleManuallyEdited: boolean;
  setIsTitleManuallyEdited: (val: boolean) => void;
  autoTitle: string;
}

export const LeadFunnelStep6ProfileAndPartner: React.FC<Step6Props> = ({
  criteria,
  setCriteria,
  crmContacts,
  agents,
  stages,
  stage,
  setStage,
  notes,
  setNotes,
  customTitle,
  setCustomTitle,
  isTitleManuallyEdited,
  setIsTitleManuallyEdited,
  autoTitle
}) => {
  return (
    <div className="space-y-3.5">
      {/* Quick Select from Registered Investor Contacts (Mülk Sahibi & Yatırımcı CRM Bridge) */}
      {crmContacts.length > 0 && (
        <div className="p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black text-emerald-950 uppercase block">
              Yatırımcı Rehberinden Hızlı Seç (Mülk Sahibi & Yatırımcı CRM Bağlantısı)
            </span>
            <span className="text-[10px] text-emerald-800">
              Kayıtlı yatırımcıyı seçtiğinizde ad soyad ve telefon otomatik doldurulur.
            </span>
          </div>
          <select
            value=""
            onChange={(e) => {
              const found = crmContacts.find(c => String(c.id) === e.target.value);
              if (found) {
                setCriteria(prev => ({
                  ...prev,
                  customerName: found.name || prev.customerName,
                  customerPhone: found.phone || prev.customerPhone
                }));
                if (found.notes && !notes) {
                  setNotes(found.notes);
                }
              }
            }}
            className="px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-black text-slate-900 outline-none cursor-pointer sm:w-64"
          >
            <option value="">-- Rehberden Yatırımcı / Kişi Seçin --</option>
            {crmContacts.map((c: any) => (
              <option key={c.id} value={String(c.id)}>
                {c.name} ({c.type === 'owner' ? 'Mülk Sahibi' : 'Yatırımcı'}) {c.phone ? `· ${c.phone}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Müşteri Adı, Telefonu ve Otomatik/Özel Talep Başlığı */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Müşteri Adı Soyadı
          </label>
          <input
            type="text"
            placeholder="Örn: Ahmet Demir"
            value={criteria.customerName}
            onChange={(e) => setCriteria(prev => ({ ...prev, customerName: e.target.value }))}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Müşteri Telefonu (WhatsApp)
          </label>
          <input
            type="text"
            placeholder="+90 533 ..."
            value={criteria.customerPhone}
            onChange={(e) => setCriteria(prev => ({ ...prev, customerPhone: e.target.value }))}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Süreç Aşaması (Pipeline Statüsü)
          </label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500 cursor-pointer"
          >
            {stages.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Aciliyet & Müşteri İkamet Durumu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Taşınma / Satın Alma Aciliyeti
          </label>
          <div className="space-y-1">
            {[
              { id: 'immediate', label: 'Hemen (1 - 2 Hafta İçinde)' },
              { id: '1_3_months', label: '1 - 3 Ay İçinde' },
              { id: 'investment_no_rush', label: 'Sadece Yatırım (Acelesi Yok, Fırsat Arıyor)' },
              { id: 'any', label: 'Fark Etmez / Belirsiz' }
            ].map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, urgency: u.id as any }))}
                className={`w-full px-3 py-1.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                  criteria.urgency === u.id
                    ? 'bg-indigo-600 text-white border-indigo-600 font-black'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span>{u.label}</span>
                {criteria.urgency === u.id && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Müşteri Konum / Sunum Durumu
          </label>
          <div className="space-y-1">
            {[
              { id: 'cyprus_resident', label: 'Kıbrıs’ta İkamet Ediyor (Yerinde Gezi)' },
              { id: 'abroad_online_tour', label: 'Yurt Dışında (Online Sunum / Video Gezi İstiyor)' },
              { id: 'corporate', label: 'Kurumsal Firma / Yatırım Fonu' }
            ].map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => setCriteria(prev => ({ ...prev, clientLocationStatus: cs.id as any }))}
                className={`w-full px-3 py-1.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                  criteria.clientLocationStatus === cs.id
                    ? 'bg-slate-900 text-white border-slate-900 font-black'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span>{cs.label}</span>
                {criteria.clientLocationStatus === cs.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Talebi Getiren Paydaş (İç Danışman & Opsiyonel Dış Paydaş) */}
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-[10px] font-black text-slate-700 uppercase flex items-center gap-1.5">
            <Handshake className="w-3.5 h-3.5 text-indigo-600" />
            <span>Talebi Getiren / Sorumlu Paydaş (Komisyon & Atama)</span>
          </label>
          <div className="inline-flex p-0.5 bg-white rounded-lg border border-slate-200 text-[10px] font-black">
            <button
              type="button"
              onClick={() => setCriteria(prev => ({ ...prev, sourceType: 'internal_agent' }))}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                criteria.sourceType === 'internal_agent' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              İç Danışman
            </button>
            <button
              type="button"
              onClick={() => setCriteria(prev => ({ ...prev, sourceType: 'external_partner' }))}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                criteria.sourceType === 'external_partner' ? 'bg-amber-500 text-slate-950' : 'text-slate-600'
              }`}
            >
              + Dış Paydaş / Referans
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Sorumlu Ofis Danışmanı</label>
            <select
              value={criteria.internalAgentName}
              onChange={(e) => setCriteria(prev => ({ ...prev, internalAgentName: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="">Merkez Ofis</option>
              {agents.map((a) => (
                <option key={a.id} value={a.name}>{a.name}</option>
              ))}
            </select>
          </div>

          {criteria.sourceType === 'external_partner' && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-amber-800 mb-0.5">Dış Paydaş Adı</label>
                <input
                  type="text"
                  placeholder="Örn: Av. Mehmet Kaya"
                  value={criteria.externalPartnerName || ''}
                  onChange={(e) => setCriteria(prev => ({ ...prev, externalPartnerName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[10px] font-bold text-amber-800 mb-0.5">Paydaş Tel</label>
                  <input
                    type="text"
                    placeholder="+90 533..."
                    value={criteria.externalPartnerPhone || ''}
                    onChange={(e) => setCriteria(prev => ({ ...prev, externalPartnerPhone: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-amber-800 mb-0.5">Payı (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={criteria.externalPartnerShare || 25}
                    onChange={(e) => setCriteria(prev => ({ ...prev, externalPartnerShare: Number(e.target.value) }))}
                    className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-black text-slate-900 outline-none"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Talep Başlığı (Otomatik veya Manuel) & Özel Not */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-0.5">
            Talep Kayıt Başlığı (Otomatik Üretilir)
          </label>
          <input
            type="text"
            value={isTitleManuallyEdited ? customTitle : autoTitle}
            onChange={(e) => {
              setIsTitleManuallyEdited(true);
              setCustomTitle(e.target.value);
            }}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-0.5">
            Ek Özel Not / Revizyon Açıklaması
          </label>
          <input
            type="text"
            placeholder="Örn: Müşteri özellikle sessiz sokak ve güney cephe istiyor..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
      </div>
    </div>
  );
};
