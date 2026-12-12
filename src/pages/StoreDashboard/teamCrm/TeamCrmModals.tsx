import React from 'react';
import { motion } from 'motion/react';
import { Building2, Calendar, Sparkles, FileSignature } from 'lucide-react';
import { toast } from 'sonner';

interface AgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAgent: any;
  formData: {
    name: string;
    email: string;
    phone: string;
    role: string;
    branch_id: string;
    image_url: string;
  };
  setFormData: React.Dispatch<React.SetStateAction<{
    name: string;
    email: string;
    phone: string;
    role: string;
    branch_id: string;
    image_url: string;
  }>>;
  branches: any[];
  isTr: boolean;
  isRealEstate: boolean;
  isAutomotive: boolean;
  isSaving: boolean;
  onSave: () => void;
  onOpenContract: (agentDraft: any) => void;
}

export const TeamCrmAgentModal: React.FC<AgentModalProps> = ({
  isOpen,
  onClose,
  editingAgent,
  formData,
  setFormData,
  branches,
  isTr,
  isRealEstate,
  isAutomotive,
  isSaving,
  onSave,
  onOpenContract,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 bg-slate-900/40 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white max-w-md w-full rounded-2xl shadow-xl p-4 border border-slate-200 relative overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
            {editingAgent ? (isTr ? 'Personel Düzenle' : 'Edit Staff') : (isTr ? 'Yeni Personel Kaydı' : 'Agent Registration')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
        </div>

        <div className="space-y-2.5 text-xs font-bold">
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Ad Soyad' : 'Full Name'}</label>
            <input
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
              placeholder="Ali Veli"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Email</label>
              <input
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
                placeholder="ali@sirket.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Telefon' : 'Phone'}</label>
              <input
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
                placeholder="+90 533..."
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Görev' : 'Role'}</label>
              <select
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 cursor-pointer"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option>Broker / Yöneticisi</option>
                <option>Kıdemli Danışman</option>
                <option>Satış Temsilcisi</option>
                <option>Asistan</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Şube' : 'Branch'}</label>
              <select
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 cursor-pointer"
                value={formData.branch_id}
                onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
              >
                <option value="">{isTr ? 'Merkez Ofis' : 'Headquarters'}</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Profil Görseli (URL)' : 'Profile Image'}</label>
            <input
              type="text"
              placeholder="https://..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
            />
          </div>

          {isRealEstate && !isAutomotive && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!formData.name.trim()) {
                    toast.error("Sözleşme hazırlamak için önce Danışman Adı Soyadı giriniz.");
                    return;
                  }
                  const targetId = editingAgent?.id || `draft-${Date.now()}`;
                  const branchName = branches.find(b => String(b.id) === String(formData.branch_id))?.name || 'Merkez Ofis';
                  onOpenContract({
                    id: targetId,
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    role: formData.role,
                    branch: branchName
                  });
                }}
                className="w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSignature className="w-4 h-4 text-indigo-600" />
                <span>İş Ortaklığı Sözleşmesi</span>
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex gap-2">
            <button
              disabled={isSaving}
              onClick={onClose}
              className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
            >
              İptal
            </button>
            <button
              disabled={isSaving}
              onClick={onSave}
              className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface BranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBranch: any;
  branchFormData: {
    name: string;
    address: string;
    phone: string;
    slug: string;
  };
  setBranchFormData: React.Dispatch<React.SetStateAction<{
    name: string;
    address: string;
    phone: string;
    slug: string;
  }>>;
  isTr: boolean;
  isSaving: boolean;
  onSave: () => void;
}

export const TeamCrmBranchModal: React.FC<BranchModalProps> = ({
  isOpen,
  onClose,
  editingBranch,
  branchFormData,
  setBranchFormData,
  isTr,
  isSaving,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 bg-slate-900/40 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white max-w-md w-full rounded-2xl shadow-xl p-4 border border-slate-200 relative overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
            {editingBranch ? (isTr ? 'Şube Düzenle' : 'Edit Branch') : (isTr ? 'Yeni Şube Kaydı' : 'Branch Registration')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
        </div>

        <div className="space-y-2.5 text-xs font-bold">
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Şube Adı' : 'Branch Name'}</label>
            <input
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
              placeholder="Merkez Ofis"
              value={branchFormData.name}
              onChange={(e) => setBranchFormData({ ...branchFormData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Telefon' : 'Phone'}</label>
              <input
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
                placeholder="+90..."
                value={branchFormData.phone}
                onChange={(e) => setBranchFormData({ ...branchFormData, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Kod / Slug</label>
              <input
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
                placeholder="lefkosa"
                value={branchFormData.slug}
                onChange={(e) => setBranchFormData({ ...branchFormData, slug: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Adres' : 'Address'}</label>
            <textarea
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 min-h-[60px]"
              placeholder="Şube adresi..."
              value={branchFormData.address}
              onChange={(e) => setBranchFormData({ ...branchFormData, address: e.target.value })}
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex gap-2">
            <button disabled={isSaving} onClick={onClose} className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer">İptal</button>
            <button disabled={isSaving} onClick={onSave} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50">{isSaving ? 'Kaydediliyor...' : 'Kaydet'}</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface DealModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingDeal: any;
  dealFormData: {
    title: string;
    description: string;
    agent_name: string;
    budget: string;
    stage: string;
  };
  setDealFormData: React.Dispatch<React.SetStateAction<{
    title: string;
    description: string;
    agent_name: string;
    budget: string;
    stage: string;
  }>>;
  agents: any[];
  currentStages: string[];
  isTr: boolean;
  isAutomotive: boolean;
  onSave: () => void;
}

export const TeamCrmDealModal: React.FC<DealModalProps> = ({
  isOpen,
  onClose,
  editingDeal,
  dealFormData,
  setDealFormData,
  agents,
  currentStages,
  isTr,
  isAutomotive,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 bg-slate-900/40 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white max-w-md w-full rounded-2xl shadow-xl p-4 border border-slate-200 relative overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
            {editingDeal ? (isTr ? 'Talebi Düzenle' : 'Edit Lead') : (isTr ? 'Yeni Müşteri Talebi' : 'New Lead')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
        </div>

        <div className="space-y-2.5 text-xs font-bold">
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? (isAutomotive ? 'Başlık / Müşteri (Araç Talebi)' : 'Başlık / Müşteri') : 'Title / Client'}</label>
            <input
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
              placeholder={isAutomotive ? "Örn: 2022+ BMW 320i veya Mercedes C200 arayışı" : "Örn: 3+1 Daire Arayışı (Ahmet Bey)"}
              value={dealFormData.title}
              onChange={(e) => setDealFormData({ ...dealFormData, title: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Açıklama & İhtiyaç' : 'Description'}</label>
            <textarea
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 min-h-[60px]"
              placeholder={isAutomotive ? "Örn: Otomatik vites, düşük km, servis bakımlı araç talebi..." : "Bölge, oda sayısı, alım tarihi detayları..."}
              value={dealFormData.description}
              onChange={(e) => setDealFormData({ ...dealFormData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? (isAutomotive ? 'Danışman / Temsilci' : 'Sorumlu') : 'Agent'}</label>
              <select
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 cursor-pointer"
                value={dealFormData.agent_name}
                onChange={(e) => setDealFormData({ ...dealFormData, agent_name: e.target.value })}
              >
                <option value="">{isTr ? 'Seçiniz' : 'Select'}</option>
                {agents.map(a => (
                  <option key={a.id} value={a.name}>{a.name}</option>
                ))}
                <option value="Merkez">Merkez</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Bütçe / Durum' : 'Budget'}</label>
              <input
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500"
                placeholder={isAutomotive ? "Örn: 1.450.000 TL" : "Örn: £150,000 Bütçe"}
                value={dealFormData.budget}
                onChange={(e) => setDealFormData({ ...dealFormData, budget: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{isTr ? 'Süreç Aşaması' : 'Stage'}</label>
            <select
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs mt-0.5 outline-none focus:border-indigo-500 cursor-pointer"
              value={dealFormData.stage}
              onChange={(e) => setDealFormData({ ...dealFormData, stage: e.target.value })}
            >
              {currentStages.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex gap-2">
            <button onClick={onClose} className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer">İptal</button>
            <button onClick={onSave} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-2xs active:scale-95 cursor-pointer">Kaydet</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface LeadMatchesModalProps {
  selectedLeadMatches: { deal: any; matches: any[] } | null;
  onClose: () => void;
  portfolioItems: any[];
  onScheduleTour: (prop: any, customerName: string) => void;
}

export const TeamCrmLeadMatchesModal: React.FC<LeadMatchesModalProps> = ({
  selectedLeadMatches,
  onClose,
  portfolioItems,
  onScheduleTour,
}) => {
  if (!selectedLeadMatches) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white max-w-xl w-full rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black truncate">Akıllı Portföy Eşleşmeleri</h3>
              <p className="text-[10px] text-slate-400 truncate">Talep: {selectedLeadMatches.deal.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-3 overflow-y-auto space-y-2 flex-1 custom-scrollbar bg-slate-50/50">
          {selectedLeadMatches.matches.map((m: any, idx: number) => {
            const prop = portfolioItems.find((p: any) => p.id === m.propertyId);
            return (
              <div key={idx} className="p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                      {prop?.images?.[0] ? (
                        <img src={prop.images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Building2 className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase font-mono ${
                          m.tier === 'high' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          %{m.score} UYUM • {m.tier === 'high' ? 'Yüksek Uyum' : 'Olası'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 font-bold">REF: {m.propertyRef || '---'}</span>
                      </div>
                      <p className="text-xs font-black text-slate-900 truncate mt-0.5">{m.propertyTitle}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-indigo-700 font-mono">
                      {m.propertyPrice?.toLocaleString('tr-TR')} {m.propertyCurrency}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {m.reasons.map((r: string, rIdx: number) => (
                    <span key={rIdx} className="text-[9px] bg-slate-50 px-1.5 py-0.2 rounded border border-slate-200 text-slate-600 font-semibold truncate">
                      {r}
                    </span>
                  ))}
                  {m.tolerancesApplied.map((t: string, tIdx: number) => (
                    <span key={tIdx} className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded border border-indigo-100 font-bold">
                      ⚡ {t}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      const customerName = m.customerName || selectedLeadMatches.deal.title;
                      onClose();
                      if (prop) {
                        onScheduleTour(prop, customerName);
                      }
                    }}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Calendar className="w-3 h-3" />
                    <span>Yer Gösterme Planla</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
