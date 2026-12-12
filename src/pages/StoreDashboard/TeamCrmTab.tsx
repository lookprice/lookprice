import React, { useState, useEffect, useMemo } from 'react';
import { Users, Plus, Building2, Search, LayoutGrid, List } from 'lucide-react';
import { useLanguage } from "../../contexts/LanguageContext";
import { api } from "../../services/api";
import { RealEstateCRM } from '../../components/RealEstateCRM';
import { RealEstateCalendar } from '../../components/RealEstateCalendar';
import { AutomotiveCRM } from '../../components/AutomotiveCRM';
import { AutomotiveCalendar } from '../../components/AutomotiveCalendar';
import { RealEstateModal } from '../../components/RealEstateModal';
import { ArrangeTourModal } from '../../components/ArrangeTourModal';
import { VehicleAppointmentModal } from '../../components/VehicleAppointmentModal';
import { LeadFunnelWizardModal } from '../../components/realestate/LeadFunnelWizardModal';
import { ConsultantPartnershipModal, SavedConsultantContract } from '../../components/ConsultantPartnershipModal';
import { calculateSLAStatus } from '../../utils/realEstateMatchEngine';
import { toast } from 'sonner';
import {
  AUTO_STAGES,
  RE_STAGES,
  isAutomotiveMatching,
  isRealEstateMatching,
  loadIsolatedDeals,
} from './teamCrm/teamCrmDealsHelper';
import { TeamCrmAgentsTable } from './teamCrm/TeamCrmAgentsTable';
import { TeamCrmBranchesTable } from './teamCrm/TeamCrmBranchesTable';
import { TeamCrmLeadsView } from './teamCrm/TeamCrmLeadsView';
import {
  TeamCrmAgentModal,
  TeamCrmBranchModal,
  TeamCrmDealModal,
  TeamCrmLeadMatchesModal,
} from './teamCrm/TeamCrmModals';

interface TeamCrmTabProps {
  storeId?: number;
  storeName?: string;
  branding?: any;
  isAutomotive?: boolean;
  isRealEstate?: boolean;
  initialSubTab?: 'agents' | 'branches' | 'pipeline';
  initialCrmView?: 'leads' | 'portfolio' | 'calendar';
}

export const TeamCrmTab = ({ storeId, storeName, branding, isAutomotive = false, isRealEstate = true, initialSubTab, initialCrmView }: TeamCrmTabProps) => {
  const { lang } = useLanguage();
  const isTr = lang === 'tr';
  const [agents, setAgents] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<any>(null);
  const [editingBranch, setEditingBranch] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<'agents' | 'branches' | 'pipeline'>(initialSubTab || 'pipeline');
  const [isSaving, setIsSaving] = useState(false);
  const [activeContractAgent, setActiveContractAgent] = useState<any | null>(null);

  const consultantContractsStorageKey = `re_consultant_contracts_${storeId || 'default'}`;
  const [consultantContracts, setConsultantContracts] = useState<Record<string, SavedConsultantContract>>(() => {
    try {
      const raw = localStorage.getItem(`re_consultant_contracts_${storeId || 'default'}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const handleSaveConsultantContract = (contractData: SavedConsultantContract) => {
    setConsultantContracts((prev) => {
      const updated = {
        ...prev,
        [String(contractData.agentId)]: contractData
      };
      try {
        localStorage.setItem(consultantContractsStorageKey, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
    toast.success(`${contractData.agentName} için Danışman İş Ortaklığı Sözleşmesi kaydedildi.`);
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Broker / Yöneticisi',
    branch_id: '',
    image_url: ''
  });

  const [branchFormData, setBranchFormData] = useState({
    name: '',
    address: '',
    phone: '',
    slug: ''
  });

  const [portfolioItems, setPortfolioItems] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [crmView, setCrmView] = useState<'leads' | 'portfolio' | 'calendar'>(initialCrmView || 'leads');
  const [leadsDisplayMode, setLeadsDisplayMode] = useState<'list' | 'kanban'>('list');
  const [mobileLeadStageFilter, setMobileLeadStageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTourProperty, setActiveTourProperty] = useState<any>(null);
  const [activeTourLead, setActiveTourLead] = useState<any>(null);
  const [selectedLeadMatches, setSelectedLeadMatches] = useState<any>(null);
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);
  const [isAutoAppointmentModalOpen, setIsAutoAppointmentModalOpen] = useState(false);
  const [filterSlaOnly, setFilterSlaOnly] = useState(false);

  useEffect(() => {
    if (initialSubTab) setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialCrmView) setCrmView(initialCrmView);
  }, [initialCrmView]);

  const currentStages = isAutomotive ? AUTO_STAGES : RE_STAGES;
  const storageKey = isAutomotive
    ? `autolp_crm_deals_${storeId || 'default'}`
    : `restatelp_crm_deals_${storeId || 'default'}`;

  const [deals, setDeals] = useState<any[]>(() => loadIsolatedDeals(isAutomotive, storeId, storageKey));

  // Reload isolated deals when storeId or sector changes
  useEffect(() => {
    setDeals(loadIsolatedDeals(isAutomotive, storeId, storageKey));
  }, [storeId, isAutomotive, storageKey]);

  // Persist strictly to the isolated storageKey
  useEffect(() => {
    if (deals && Array.isArray(deals)) {
      localStorage.setItem(storageKey, JSON.stringify(deals));
    }
  }, [deals, storageKey]);

  const [showDealModal, setShowDealModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<any>(null);
  const [dealFormData, setDealFormData] = useState({
    title: '',
    description: '',
    agent_name: '',
    budget: '',
    stage: currentStages[0]
  });

  const [editingProperty, setEditingProperty] = useState<any>(null);
  const [isRealEstateModalOpen, setIsRealEstateModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
    const handleTourEvent = () => fetchData();
    window.addEventListener('real-estate-tour-scheduled', handleTourEvent);
    window.addEventListener('real-estate-tour-completed', handleTourEvent);
    return () => {
      window.removeEventListener('real-estate-tour-scheduled', handleTourEvent);
      window.removeEventListener('real-estate-tour-completed', handleTourEvent);
    };
  }, [storeId, isAutomotive]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [agentsData, branchesData, itemsData, tasksData] = await Promise.all([
        api.getConsultants(storeId),
        api.getBranches(storeId),
        isAutomotive ? api.getVehicles(storeId) : api.getProperties(storeId),
        api.getTasks(storeId)
      ]);
      setAgents(Array.isArray(agentsData) ? agentsData : []);
      setBranches(Array.isArray(branchesData) ? branchesData : []);
      setPortfolioItems(Array.isArray(itemsData) ? itemsData : []);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const res = editingAgent
        ? await api.updateConsultant(editingAgent.id, formData, storeId)
        : await api.addConsultant(formData, storeId);

      if (res && !res.error) {
        setShowModal(false);
        setEditingAgent(null);
        setFormData({ name: '', email: '', phone: '', role: 'Broker / Yöneticisi', branch_id: '', image_url: '' });
        fetchData();
        toast.success(isTr ? 'Personel kaydı kaydedildi' : 'Agent saved');
      }
    } catch (error) {
      console.error('Failed to save agent:', error);
      toast.error(isTr ? 'Personel kaydedilemedi' : 'Failed to save agent');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBranch = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const res = editingBranch
        ? await api.updateBranch(editingBranch.id, branchFormData, storeId)
        : await api.addBranch(branchFormData, storeId);

      if (res && !res.error) {
        setShowBranchModal(false);
        setEditingBranch(null);
        setBranchFormData({ name: '', address: '', phone: '', slug: '' });
        fetchData();
        toast.success(isTr ? 'Şube kaydı kaydedildi' : 'Branch saved');
      }
    } catch (error) {
      console.error('Failed to save branch:', error);
      toast.error(isTr ? 'Şube kaydedilemedi' : 'Failed to save branch');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBranch = async (id: number) => {
    if (!window.confirm(isTr ? 'Bu şubeyi silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this branch?')) return;
    try {
      const res = await api.deleteBranch(id, storeId);
      if (res && !res.error) {
        fetchData();
        toast.success(isTr ? 'Şube silindi' : 'Branch deleted');
      }
    } catch (error) {
      console.error('Failed to delete branch:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(isTr ? 'Bu danışmanı silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this agent?')) return;
    try {
      const res = await api.deleteConsultant(id, storeId);
      if (res && !res.error) {
        fetchData();
        toast.success(isTr ? 'Danışman silindi' : 'Agent deleted');
      }
    } catch (error) {
      console.error('Failed to delete agent:', error);
    }
  };

  const handleSaveDeal = () => {
    if (!dealFormData.title) return;

    if (editingDeal) {
      setDeals(prev => prev.map(d => d.id === editingDeal.id ? {
        ...editingDeal,
        ...dealFormData,
        updated_at: new Date().toISOString(),
        sector: isAutomotive ? 'automotive' : 'real_estate',
        store_id: storeId
      } : d));
      toast.success(isTr ? 'Talep revizyonu kaydedildi' : 'Lead updated');
    } else {
      const newDeal = {
        ...dealFormData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        sector: isAutomotive ? 'automotive' : 'real_estate',
        store_id: storeId,
        id: 'd' + Date.now()
      };
      setDeals(prev => [newDeal, ...prev]);
      toast.success(isTr ? 'Yeni talep eklendi' : 'New lead added');
    }
    setShowDealModal(false);
    setEditingDeal(null);
    setDealFormData({ title: '', description: '', agent_name: '', budget: '', stage: currentStages[0] });
  };

  const handleSaveWizardDeal = (dealPayload: any) => {
    if (editingDeal) {
      setDeals(prev => prev.map(d => d.id === editingDeal.id ? dealPayload : d));
      toast.success(isTr ? 'Talep revizyonu başarıyla kaydedildi ✓' : 'Lead revision saved');
    } else {
      setDeals(prev => [dealPayload, ...prev]);
      toast.success(isTr ? 'Yeni müşteri talebi eklendi ✓' : 'New lead added');
    }
    setShowDealModal(false);
    setEditingDeal(null);
  };

  const openEdit = (agent: any) => {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      email: agent.email || '',
      phone: agent.phone || '',
      role: agent.role || (isAutomotive ? 'Satış Danışmanı / Temsilcisi' : 'Broker / Yöneticisi'),
      branch_id: agent.branch_id || '',
      image_url: agent.image_url || ''
    });
    setShowModal(true);
  };

  const handleOpenEditDeal = (deal: any) => {
    setEditingDeal(deal);
    setDealFormData({
      title: deal.title,
      description: deal.description || '',
      agent_name: deal.agent_name || '',
      budget: deal.budget || '',
      stage: deal.stage
    });
    setShowDealModal(true);
  };

  const handleDeleteDeal = (dealId: string) => {
    setDeals(prev => prev.filter(d => d.id !== dealId));
    toast.success(isTr ? 'Talep silindi' : 'Lead deleted');
  };

  const filteredAgents = agents.filter(a =>
    a.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDeals = deals
    .filter(d => isAutomotive ? isAutomotiveMatching(d) : isRealEstateMatching(d))
    .filter(d => !filterSlaOnly || calculateSLAStatus(d).isStagnant)
    .filter(d =>
      d.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.agent_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.budget?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const stagnantDealsCount = useMemo(() => {
    return deals
      .filter(d => isAutomotive ? isAutomotiveMatching(d) : isRealEstateMatching(d))
      .filter(d => calculateSLAStatus(d).isStagnant).length;
  }, [deals, isAutomotive]);

  return (
    <div className="space-y-3 font-sans text-slate-800">
      {/* SECTOR-ADAPTIVE CONTROL BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-slate-200/90 rounded-2xl p-2.5 md:p-3 shadow-2xs">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white flex items-center justify-center font-black shadow-xs shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs md:text-sm font-black uppercase text-slate-900 tracking-tight leading-tight flex items-center gap-2">
              <span>{isAutomotive ? 'Oto Galeri & Ekip HUB' : 'Team & Network HUB'}</span>
              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-indigo-50 text-indigo-700 rounded border border-indigo-200/60">
                {isAutomotive ? 'AUTOLP CRM' : 'RESTATED CRM'}
              </span>
            </span>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 mt-0.5">
              <span className="flex items-center gap-1 text-indigo-700 font-extrabold">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                <span>{agents.length} {isAutomotive ? 'Satış Temsilcisi / Personel' : (isTr ? 'Personel & Danışman' : 'Staff')}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1 text-slate-600">
                <Building2 className="w-3 h-3 text-slate-400" />
                <span>{branches.length} {isAutomotive ? 'Galeri / Şube' : (isTr ? 'Şube' : 'Branches')}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Subtabs & Compact Trigger */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center flex-wrap">
          <div className="bg-slate-100/90 p-0.5 rounded-xl flex items-center border border-slate-200/80">
            <button
              onClick={() => setActiveSubTab('agents')}
              className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                activeSubTab === 'agents' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isAutomotive ? 'Temsilciler' : (isTr ? 'Danışmanlar' : 'Agents')}
            </button>
            <button
              onClick={() => setActiveSubTab('branches')}
              className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                activeSubTab === 'branches' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isTr ? 'Şubeler' : 'Branches'}
            </button>
            <button
              onClick={() => setActiveSubTab('pipeline')}
              className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                activeSubTab === 'pipeline' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isTr ? 'CRM (Pipeline)' : 'Pipeline'}
            </button>
          </div>

          <button
            onClick={() => {
              if (activeSubTab === 'agents') {
                setEditingAgent(null);
                setFormData({ name: '', email: '', phone: '', role: isAutomotive ? 'Satış Danışmanı / Temsilcisi' : 'Broker / Yöneticisi', branch_id: '', image_url: '' });
                setShowModal(true);
              } else if (activeSubTab === 'branches') {
                setEditingBranch(null);
                setBranchFormData({ name: '', address: '', phone: '', slug: '' });
                setShowBranchModal(true);
              } else {
                if (isAutomotive) {
                  setIsAutoAppointmentModalOpen(true);
                } else {
                  setEditingDeal(null);
                  setDealFormData({ title: '', description: '', agent_name: '', budget: '', stage: 'Yeni Talep / Aday' });
                  setShowDealModal(true);
                }
              }
            }}
            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-[11px] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>
              {activeSubTab === 'agents' ? (isTr ? '+ Personel' : '+ Agent') :
               activeSubTab === 'branches' ? (isTr ? '+ Şube' : '+ Branch') :
               isAutomotive ? '+ Randevu / Fırsat' :
               (isTr ? '+ Talep/Fırsat' : '+ Lead')}
            </span>
          </button>
        </div>
      </div>

      {/* COMPACT SEARCH & FILTER BAR (Only for agents and branches) */}
      {activeSubTab !== 'pipeline' && (
        <div className="flex items-center justify-between gap-2 bg-slate-50/80 p-2 rounded-xl border border-slate-200/80">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder={activeSubTab === 'agents' ? "Danışman adı, e-posta veya görev ara..." : "Şube adı veya şehir ara..."}
              className="w-full pl-8 pr-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-2xl border border-slate-200">
          <div className="w-7 h-7 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2" />
          <span className="text-xs font-bold text-slate-500">Yükleniyor...</span>
        </div>
      ) : activeSubTab === 'agents' ? (
        <TeamCrmAgentsTable
          filteredAgents={filteredAgents}
          branches={branches}
          portfolioItems={portfolioItems}
          selectedAgentId={selectedAgentId}
          setSelectedAgentId={setSelectedAgentId}
          isRealEstate={isRealEstate}
          isAutomotive={isAutomotive}
          consultantContracts={consultantContracts}
          setActiveContractAgent={setActiveContractAgent}
          openEdit={openEdit}
          handleDelete={handleDelete}
          onEditProperty={(item) => {
            setEditingProperty(item);
            setIsRealEstateModalOpen(true);
          }}
        />
      ) : activeSubTab === 'branches' ? (
        <TeamCrmBranchesTable
          branches={branches}
          agents={agents}
          onEditBranch={(branch) => {
            setEditingBranch(branch);
            setBranchFormData({ name: branch.name, address: branch.address || '', phone: branch.phone || '', slug: branch.slug || '' });
            setShowBranchModal(true);
          }}
          onDeleteBranch={handleDeleteBranch}
        />
      ) : activeSubTab === 'pipeline' ? (
        <div className="space-y-2.5">
          {/* Pipeline Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/90 p-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar shrink-0">
              <button
                onClick={() => setCrmView('leads')}
                className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1 rounded-md text-[10px] sm:text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer whitespace-nowrap ${
                  crmView === 'leads' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isTr ? 'Müşteri Talepleri' : 'Lead Pipeline'}
              </button>
              <button
                onClick={() => setCrmView('portfolio')}
                className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1 rounded-md text-[10px] sm:text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  crmView === 'portfolio' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{isAutomotive ? 'Araç Satış Pipeline' : (isTr ? 'Portföy Süreçleri (Geziler)' : 'Portfolio Pipeline')}</span>
                {tasks.filter((t: any) => !t.is_completed && (t.task_type === 'tour' || !t.task_type)).length > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[9px] font-mono font-black">
                    {tasks.filter((t: any) => !t.is_completed && (t.task_type === 'tour' || !t.task_type)).length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setCrmView('calendar')}
                className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1 rounded-md text-[10px] sm:text-[11px] font-black uppercase tracking-tight transition-all cursor-pointer whitespace-nowrap ${
                  crmView === 'calendar' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isTr ? 'Randevu Takvimi' : 'Calendar'}
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-between sm:justify-end shrink-0 self-start sm:self-center">
              {crmView === 'leads' && (
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shrink-0">
                  <button
                    onClick={() => setLeadsDisplayMode('list')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      leadsDisplayMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    <span>Liste</span>
                  </button>
                  <button
                    onClick={() => setLeadsDisplayMode('kanban')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      leadsDisplayMode === 'kanban' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Kanban</span>
                  </button>
                  {isRealEstate && (
                    <button
                      onClick={() => setFilterSlaOnly(prev => !prev)}
                      className={`px-2 py-0.5 rounded text-[10px] font-black transition-all cursor-pointer flex items-center gap-1 ${
                        filterSlaOnly ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-700 hover:bg-rose-50'
                      }`}
                      title="7 günden fazla süredir hareketsiz kalan talepleri listeler"
                    >
                      <span>⚠️ SLA ({stagnantDealsCount})</span>
                    </button>
                  )}
                </div>
              )}

              {isAutomotive && (crmView === 'portfolio' || crmView === 'calendar') && (
                <button
                  onClick={() => setIsAutoAppointmentModalOpen(true)}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-lg text-[11px] transition-all flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>+ Yeni Araç Randevusu</span>
                </button>
              )}

              {crmView === 'portfolio' && !isAutomotive && (
                <button
                  onClick={() => {
                    setActiveTourProperty(null);
                    setIsTourModalOpen(true);
                  }}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-lg text-[11px] transition-all flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>+ Yeni Gezi Planla</span>
                </button>
              )}

              {crmView !== 'calendar' && (
                <div className="relative flex-1 sm:w-60 sm:flex-none">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder={crmView === 'leads' ? "Talep veya bütçe ara..." : (isAutomotive ? "Araç veya müşteri ara..." : "Portföy veya ref ara...")}
                    className="w-full pl-8 pr-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {crmView === 'leads' ? (
            <TeamCrmLeadsView
              leadsDisplayMode={leadsDisplayMode}
              filteredDeals={filteredDeals}
              currentStages={currentStages}
              mobileLeadStageFilter={mobileLeadStageFilter}
              setMobileLeadStageFilter={setMobileLeadStageFilter}
              isRealEstate={isRealEstate}
              isTr={isTr}
              portfolioItems={portfolioItems}
              onEditDeal={handleOpenEditDeal}
              onDeleteDeal={handleDeleteDeal}
              onSelectLeadMatches={setSelectedLeadMatches}
            />
          ) : crmView === 'portfolio' ? (
            isAutomotive ? (
              <AutomotiveCRM
                storeId={storeId!}
                vehicles={portfolioItems}
                tasks={tasks}
                onOpenCalendar={() => setCrmView('calendar')}
                onRefresh={fetchData}
                searchQuery={searchQuery}
                hideHeader={true}
              />
            ) : (
              <RealEstateCRM
                storeId={storeId!}
                properties={portfolioItems}
                tasks={tasks}
                deals={deals}
                onOpenCalendar={() => setCrmView('calendar')}
                onOpenTourModal={(p, lead) => {
                  setActiveTourProperty(p);
                  setActiveTourLead(lead || null);
                  setIsTourModalOpen(true);
                }}
                onEditProperty={(p) => {
                  setEditingProperty(p);
                  setIsRealEstateModalOpen(true);
                }}
                onRefresh={fetchData}
                searchQuery={searchQuery}
                hideHeader={true}
              />
            )
          ) : (
            isAutomotive ? (
              <AutomotiveCalendar
                storeId={storeId!}
                vehicles={portfolioItems}
                onClose={() => setCrmView('portfolio')}
                hideHeader={true}
              />
            ) : (
              <RealEstateCalendar
                storeId={storeId!}
                properties={portfolioItems}
                onClose={() => setCrmView('portfolio')}
                hideHeader={true}
                onEditProperty={(p) => {
                  setEditingProperty(p);
                  setIsRealEstateModalOpen(true);
                }}
                onScheduleTour={(p) => {
                  setActiveTourProperty(p);
                  setIsTourModalOpen(true);
                }}
                onRefreshProperties={fetchData}
              />
            )
          )}
        </div>
      ) : null}

      {/* MODALS */}
      <TeamCrmAgentModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingAgent(null); }}
        editingAgent={editingAgent}
        formData={formData}
        setFormData={setFormData}
        branches={branches}
        isTr={isTr}
        isRealEstate={isRealEstate}
        isAutomotive={isAutomotive}
        isSaving={isSaving}
        onSave={handleSave}
        onOpenContract={(agentDraft) => setActiveContractAgent(agentDraft)}
      />

      <TeamCrmBranchModal
        isOpen={showBranchModal}
        onClose={() => { setShowBranchModal(false); setEditingBranch(null); }}
        editingBranch={editingBranch}
        branchFormData={branchFormData}
        setBranchFormData={setBranchFormData}
        isTr={isTr}
        isSaving={isSaving}
        onSave={handleSaveBranch}
      />

      {showDealModal && isRealEstate && !isAutomotive ? (
        <LeadFunnelWizardModal
          isOpen={showDealModal}
          onClose={() => {
            setShowDealModal(false);
            setEditingDeal(null);
          }}
          editingDeal={editingDeal}
          agents={agents}
          portfolioItems={portfolioItems}
          stages={currentStages}
          storeId={storeId}
          onSaveDeal={handleSaveWizardDeal}
          onSelectMatchedProperty={(prop, customerName) => {
            setShowDealModal(false);
            setEditingDeal(null);
            setActiveTourProperty(prop);
            setActiveTourLead({ customerName, name: customerName });
            setIsTourModalOpen(true);
          }}
        />
      ) : (
        <TeamCrmDealModal
          isOpen={showDealModal}
          onClose={() => { setShowDealModal(false); setEditingDeal(null); }}
          editingDeal={editingDeal}
          dealFormData={dealFormData}
          setDealFormData={setDealFormData}
          agents={agents}
          currentStages={currentStages}
          isTr={isTr}
          isAutomotive={isAutomotive}
          onSave={handleSaveDeal}
        />
      )}

      {isRealEstateModalOpen && (
        <RealEstateModal
          isOpen={isRealEstateModalOpen}
          onClose={() => {
            setIsRealEstateModalOpen(false);
            setEditingProperty(null);
          }}
          property={editingProperty}
          userRole="admin"
          onSave={async (updatedProp) => {
            try {
              setPortfolioItems(prev => prev.map(p => p.id === updatedProp.id ? updatedProp : p));
              setIsRealEstateModalOpen(false);
              setEditingProperty(null);
            } catch (err) {
              console.error("Error saving property in CRM:", err);
            }
          }}
        />
      )}

      {isTourModalOpen && (
        <ArrangeTourModal
          onClose={() => {
            setIsTourModalOpen(false);
            setActiveTourProperty(null);
            setActiveTourLead(null);
          }}
          property={activeTourProperty}
          propertiesList={portfolioItems}
          storeId={storeId}
          initialLead={activeTourLead}
          onSave={() => {
            setIsTourModalOpen(false);
            setActiveTourProperty(null);
            setActiveTourLead(null);
            fetchData();
          }}
        />
      )}

      {isAutoAppointmentModalOpen && (
        <VehicleAppointmentModal
          isOpen={isAutoAppointmentModalOpen}
          onClose={() => setIsAutoAppointmentModalOpen(false)}
          storeId={storeId!}
          vehicles={portfolioItems}
          onSuccess={() => {
            fetchData();
          }}
        />
      )}

      <TeamCrmLeadMatchesModal
        selectedLeadMatches={selectedLeadMatches}
        onClose={() => setSelectedLeadMatches(null)}
        portfolioItems={portfolioItems}
        onScheduleTour={(prop, customerName) => {
          setActiveTourProperty(prop);
          setActiveTourLead({ customerName, name: customerName });
          setIsTourModalOpen(true);
        }}
      />

      {activeContractAgent && (
        <ConsultantPartnershipModal
          isOpen={Boolean(activeContractAgent)}
          onClose={() => setActiveContractAgent(null)}
          agent={activeContractAgent}
          storeName={storeName}
          branding={branding}
          savedContract={consultantContracts[String(activeContractAgent.id)] || null}
          onSaveContract={handleSaveConsultantContract}
        />
      )}
    </div>
  );
};

export default TeamCrmTab;
