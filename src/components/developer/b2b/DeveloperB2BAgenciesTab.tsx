import React, { useMemo, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSignature,
  FileUp,
  Globe,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Unlock,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  CONTRACT_LANGUAGE_PAIRS,
  ContractLanguagePair,
  buildBilingualContractContent,
  printBilingualContractPdf,
} from "./bilingualContractTemplates";

function makeDemoSignatureSvgUrl(name: string): string {
  const safeName = String(name || "Authorized Broker").replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="72" viewBox="0 0 260 72"><rect width="260" height="72" fill="none"/><path d="M18 46 C 36 16, 48 56, 68 28 C 82 14, 92 50, 118 34 C 142 20, 168 48, 224 30" fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/><path d="M24 54 Q 130 48 238 56" fill="none" stroke="#B8924A" stroke-width="1.2" stroke-linecap="round" opacity="0.75"/><text x="24" y="67" font-family="Georgia, serif" font-style="italic" font-size="11" fill="#334155">${safeName}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface DeveloperB2BAgenciesTabProps {
  storeId: number;
  storeSlug?: string;
  companyDisplayName: string;
  activeCompany: any;
  agencies: any[];
  globalAgencyPool: any[];
  requests: any[];
  activityLogs: any[];
  onRefresh: () => Promise<void> | void;
  onOpenPortalPreview?: () => void;
  onOpenVipLeads?: () => void;
}

const ACTION_LABELS: Record<string, { label: string; tone: string }> = {
  login: { label: "Portal Girişi", tone: "bg-slate-100 text-slate-800 border-slate-200" },
  contract_signed: { label: "Sözleşme İmzalandı", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  contract_invited: { label: "Sözleşme Daveti", tone: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  media_download: { label: "4K Medya İndirme", tone: "bg-amber-50 text-amber-900 border-amber-200" },
  pricelist_download: { label: "Fiyat Listesi İndirme", tone: "bg-sky-50 text-sky-900 border-sky-200" },
  option_requested: { label: "Opsiyon / Zimmetleme", tone: "bg-violet-50 text-violet-900 border-violet-200" },
  access_toggled: { label: "Erişim Kill-Switch", tone: "bg-rose-50 text-rose-800 border-rose-200" },
};

export const DeveloperB2BAgenciesTab: React.FC<DeveloperB2BAgenciesTabProps> = ({
  storeId,
  storeSlug,
  companyDisplayName,
  activeCompany,
  agencies,
  globalAgencyPool,
  requests,
  activityLogs,
  onRefresh,
  onOpenPortalPreview,
  onOpenVipLeads,
}) => {
  const [subView, setSubView] = useState<"agencies" | "audit_logs" | "requests">("agencies");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "signed" | "pending" | "manual" | "blocked">("all");
  const [logActionFilter, setLogActionFilter] = useState<string>("all");
  const [isSyncingPool, setIsSyncingPool] = useState(false);

  // Add New Agency Modal
  const [showAddAgencyModal, setShowAddAgencyModal] = useState(false);
  const [newAgencyForm, setNewAgencyForm] = useState({
    company_name: "",
    broker_name: "",
    email: "",
    phone: "",
    country: "KKTC",
    city_region: "Girne",
    tier: "Gold",
    commission_rate: "8",
    bonus_commission_rate: "2",
    preferred_contract_lang: "TR-EN" as ContractLanguagePair,
  });

  // Bilingual Online Contract Invite Modal
  const [inviteAgency, setInviteAgency] = useState<any | null>(null);
  const [inviteLangPair, setInviteLangPair] = useState<ContractLanguagePair>("TR-EN");
  const [inviteCommission, setInviteCommission] = useState("8");
  const [inviteValidUntil, setInviteValidUntil] = useState("2027-12-31");
  const [generatedSignLink, setGeneratedSignLink] = useState("");
  const [isGeneratingInvite, setIsGeneratingInvite] = useState(false);

  // Manual Offline Contract Upload Modal
  const [manualAgency, setManualAgency] = useState<any | null>(null);
  const [manualForm, setManualForm] = useState({
    contract_number: "",
    contract_valid_until: "2027-12-31",
    contract_language_pair: "TR-EN" as ContractLanguagePair,
    contract_signer_name: "",
    commission_rate: "8",
    bonus_commission_rate: "2",
    contract_document_url: "",
    notes: "",
  });
  const [isSavingManual, setIsSavingManual] = useState(false);

  // Contract Viewer Modal (Signed Digital / Manual Archived / Draft Bilingual Preview)
  const [viewingContractAgency, setViewingContractAgency] = useState<any | null>(null);
  const [viewerLangPair, setViewerLangPair] = useState<ContractLanguagePair>("TR-EN");

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const filteredAgencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agencies.filter((ag) => {
      if (statusFilter === "signed" && ag.contract_status !== "signed") return false;
      if (statusFilter === "pending" && ag.contract_status === "signed") return false;
      if (statusFilter === "manual" && ag.contract_mode !== "manual_uploaded") return false;
      if (statusFilter === "blocked" && ag.access_enabled !== false) return false;
      if (!q) return true;
      return (
        String(ag.company_name || "").toLowerCase().includes(q) ||
        String(ag.broker_name || "").toLowerCase().includes(q) ||
        String(ag.country || "").toLowerCase().includes(q) ||
        String(ag.agency_code || "").toLowerCase().includes(q)
      );
    });
  }, [agencies, searchQuery, statusFilter]);

  const filteredLogs = useMemo(() => {
    return activityLogs.filter((l) => {
      if (logActionFilter !== "all" && l.action_type !== logActionFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        String(l.agency_name || "").toLowerCase().includes(q) ||
        String(l.project_name || "").toLowerCase().includes(q) ||
        String(l.detail || "").toLowerCase().includes(q)
      );
    });
  }, [activityLogs, logActionFilter, searchQuery]);

  const kpis = useMemo(() => {
    const signedCount = agencies.filter((a) => a.contract_status === "signed").length;
    const manualCount = agencies.filter((a) => a.contract_mode === "manual_uploaded").length;
    const blockedCount = agencies.filter((a) => a.access_enabled === false).length;
    const pendingRequests = requests.filter((r) => r.status === "pending").length;
    return {
      total: agencies.length,
      signedCount,
      manualCount,
      blockedCount,
      pendingRequests,
      poolTotal: globalAgencyPool.length,
    };
  }, [agencies, requests, globalAgencyPool]);

  const handleSyncGlobalPool = async () => {
    setIsSyncingPool(true);
    try {
      const res = await fetch("/api/developer-projects/agencies/sync-global-pool", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ store_id: storeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Senkronizasyon başarısız");
      toast.success(
        data.insertedCount > 0
          ? `SuperAdmin Global Havuzundan ${data.insertedCount} yeni emlak ofisi ProjeLP ağınıza aktarıldı.`
          : "SuperAdmin Global Havuzundaki tüm emlak ofisleri zaten ağınızla güncel."
      );
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSyncingPool(false);
    }
  };

  const handleAddAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgencyForm.company_name.trim() || !newAgencyForm.broker_name.trim()) {
      toast.error("Ofis adı ve yetkili broker adı zorunludur.");
      return;
    }
    try {
      const res = await fetch("/api/developer-projects/agencies", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          store_id: storeId,
          ...newAgencyForm,
          commission_rate: Number(newAgencyForm.commission_rate) || 8,
          bonus_commission_rate: Number(newAgencyForm.bonus_commission_rate) || 2,
          contract_status: "pending",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Acente eklenemedi.");
      toast.success(
        `${data.company_name} eklendi (Kod: ${data.agency_code} · PIN: ${data.access_pin}). Şimdi çift dilli sözleşme gönderebilir veya manuel sözleşme girebilirsiniz.`
      );
      setShowAddAgencyModal(false);
      setNewAgencyForm({
        company_name: "",
        broker_name: "",
        email: "",
        phone: "",
        country: "KKTC",
        city_region: "Girne",
        tier: "Gold",
        commission_rate: "8",
        bonus_commission_rate: "2",
        preferred_contract_lang: "TR-EN",
      });
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleOpenInviteModal = (ag: any) => {
    setInviteAgency(ag);
    const pair = (ag.contract_language_pair || ag.preferred_contract_lang || "TR-EN") as ContractLanguagePair;
    setInviteLangPair(
      CONTRACT_LANGUAGE_PAIRS.some((p) => p.code === pair) ? pair : "TR-EN"
    );
    setInviteCommission(String(ag.commission_rate || 8));
    setInviteValidUntil(ag.contract_valid_until || "2027-12-31");
    setGeneratedSignLink(
      ag.contract_token ? `${window.location.origin}/b2b-contract/${ag.contract_token}` : ""
    );
  };

  const handleCreateContractInvite = async () => {
    if (!inviteAgency) return;
    setIsGeneratingInvite(true);
    try {
      const res = await fetch(`/api/developer-projects/agencies/${inviteAgency.id}/contract-invite`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          store_id: storeId,
          language_pair: inviteLangPair,
          commission_rate: Number(inviteCommission) || 8,
          valid_until: inviteValidUntil,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Davet oluşturulamadı");
      const fullUrl = `${window.location.origin}${data.signingPath}`;
      setGeneratedSignLink(fullUrl);
      toast.success("Çift dilli uzaktan imza bağlantısı oluşturuldu.");
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsGeneratingInvite(false);
    }
  };

  const handleOpenManualModal = (ag: any) => {
    setManualAgency(ag);
    setManualForm({
      contract_number: ag.contract_number || `MAN-${new Date().getFullYear()}-${String(ag.id).padStart(3, "0")}`,
      contract_valid_until: ag.contract_valid_until || "2027-12-31",
      contract_language_pair: (ag.contract_language_pair || "TR-EN") as ContractLanguagePair,
      contract_signer_name: ag.contract_signer_name || ag.broker_name || "",
      commission_rate: String(ag.commission_rate || 8),
      bonus_commission_rate: String(ag.bonus_commission_rate || 2),
      contract_document_url: ag.contract_document_url || "",
      notes: ag.last_meeting_note || "",
    });
  };

  const handleManualFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Dosya boyutu en fazla 6 MB olabilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setManualForm((prev) => ({ ...prev, contract_document_url: String(reader.result || "") }));
      toast.success(`"${file.name}" yüklendi. Kaydet butonuna basarak arşive işleyin.`);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveManualContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAgency) return;
    setIsSavingManual(true);
    try {
      const res = await fetch(`/api/developer-projects/agencies/${manualAgency.id}/manual-contract`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          store_id: storeId,
          ...manualForm,
          commission_rate: Number(manualForm.commission_rate) || 8,
          bonus_commission_rate: Number(manualForm.bonus_commission_rate) || 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Manuel sözleşme kaydedilemedi.");
      toast.success(`${manualAgency.company_name} manuel sözleşmesi arşivlendi ve Veri Odası erişimi açıldı.`);
      setManualAgency(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSavingManual(false);
    }
  };

  const handleToggleAccess = async (ag: any) => {
    const nextState = ag.access_enabled === false;
    try {
      const res = await fetch(`/api/developer-projects/agencies/${ag.id}/access`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ store_id: storeId, access_enabled: nextState }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erişim durumu değiştirilemedi.");
      toast.success(
        nextState
          ? `${ag.company_name} için B2B Veri Odası erişimi açıldı.`
          : `${ag.company_name} erişimi anında kapatıldı (Kill-Switch).`
      );
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleUpdateRequestStatus = async (reqId: number, status: "approved" | "rejected") => {
    try {
      const res = await fetch(`/api/developer-projects/requests/${reqId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ store_id: storeId, status }),
      });
      if (!res.ok) throw new Error("Talep güncellenemedi.");
      toast.success(status === "approved" ? "Talep onaylandı ve acenteye işlendi." : "Talep reddedildi.");
      await onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const publicPortalUrl = `${window.location.origin}/b2b-portal/${storeSlug || "atoll-construction"}`;

  return (
    <div className="space-y-3 min-w-0 max-w-full">
      {/* Top Action & KPI Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-3 min-w-0 max-w-full overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-600" />
              <span>Global Emlak Ofisleri, Çift Dilli Sözleşmeler & Tam Denetim Merkezi</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              SuperAdmin global havuzundan tek tıkla aktarın; ofise gelmeden çift dilli online sözleşme imzalatın veya ıslak imzalı manuel sözleşmeleri arşivleyin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSyncGlobalPool}
              disabled={isSyncingPool}
              title={`SuperAdmin Havuzundan Çek (${kpis.poolTotal})`}
              aria-label={`SuperAdmin Havuzundan Çek (${kpis.poolTotal})`}
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingPool ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowAddAgencyModal(true)}
              title="Yeni Emlak Ofisi Ekle"
              aria-label="Yeni Emlak Ofisi Ekle"
              className="w-8 h-8 rounded-lg bg-amber-600 hover:bg-amber-700 text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            {onOpenPortalPreview && (
              <button
                type="button"
                onClick={onOpenPortalPreview}
                title="B2B Veri Odası Önizle"
                aria-label="B2B Veri Odası Önizle"
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 flex items-center justify-center cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* High-density flat KPI grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <div className="text-[10px] font-semibold uppercase text-slate-500">Bağlı Emlak Ofisi</div>
            <div className="text-lg font-bold text-slate-950 font-mono tabular-nums">{kpis.total}</div>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
            <div className="text-[10px] font-semibold uppercase text-emerald-800">İmzalı & Yetkili</div>
            <div className="text-lg font-bold text-emerald-900 font-mono tabular-nums">{kpis.signedCount}</div>
          </div>
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
            <div className="text-[10px] font-semibold uppercase text-amber-800">Manuel PDF Arşivi</div>
            <div className="text-lg font-bold text-amber-950 font-mono tabular-nums">{kpis.manualCount}</div>
          </div>
          <div className="bg-rose-50/70 border border-rose-200 rounded-lg px-3 py-2">
            <div className="text-[10px] font-semibold uppercase text-rose-800">Erişimi Kapatılan</div>
            <div className="text-lg font-bold text-rose-900 font-mono tabular-nums">{kpis.blockedCount}</div>
          </div>
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg px-3 py-2">
            <div className="text-[10px] font-semibold uppercase text-indigo-800">Bekleyen Lead / Opsiyon</div>
            <div className="text-lg font-bold text-indigo-950 font-mono tabular-nums">{kpis.pendingRequests}</div>
          </div>
        </div>

        {/* Sub-view switcher + search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-slate-200 min-w-0">
          {/* Mobile Collapsible Sub-View Dropdown */}
          <div className="md:hidden w-full">
            <label className="sr-only" htmlFor="b2b-agencies-subview-select">
              Görünüm Seçimi
            </label>
            <select
              id="b2b-agencies-subview-select"
              value={subView}
              onChange={(e) => setSubView(e.target.value as "agencies" | "audit_logs" | "requests")}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white border border-slate-900 outline-none cursor-pointer"
            >
              <option value="agencies" className="bg-white text-slate-900">
                Emlak Ofisleri & Sözleşmeler ({agencies.length})
              </option>
              <option value="audit_logs" className="bg-white text-slate-900">
                Canlı Emlakçı İşlem Denetimi ({activityLogs.length})
              </option>
              <option value="requests" className="bg-white text-slate-900">
                Lead, Opsiyon & Web VIP Talepleri ({requests.length})
              </option>
            </select>
          </div>

          {/* Desktop Sub-View Tabs */}
          <div className="hidden md:flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setSubView("agencies")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                subView === "agencies"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Emlak Ofisleri & Sözleşmeler ({agencies.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView("audit_logs")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border flex items-center gap-1.5 whitespace-nowrap ${
                subView === "audit_logs"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>Canlı Emlakçı İşlem Denetimi ({activityLogs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView("requests")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border flex items-center gap-1.5 whitespace-nowrap ${
                subView === "requests"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Lead, Opsiyon & Web VIP Talepleri ({requests.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto min-w-0">
            <div className="relative flex-1 md:flex-initial min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ofis, ülke, kod veya işlem ara..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 w-full md:w-56 outline-none focus:border-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(publicPortalUrl);
                toast.success("B2B Emlakçı Veri Odası giriş adresi kopyalandı.");
              }}
              title="B2B Portal Linkini Kopyala"
              aria-label="B2B Portal Linkini Kopyala"
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: AGENCIES & CONTRACTS */}
      {subView === "agencies" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden min-w-0 max-w-full">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2">
            {/* Mobile Collapsible Status Filter */}
            <div className="md:hidden w-full">
              <label className="sr-only" htmlFor="b2b-agencies-status-select">
                Sözleşme & Erişim Durumu Filtresi
              </label>
              <select
                id="b2b-agencies-status-select"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "all" | "signed" | "pending" | "manual" | "blocked"
                  )
                }
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 border border-slate-300 outline-none cursor-pointer"
              >
                <option value="all">Durum: Tümü ({agencies.length})</option>
                <option value="signed">Durum: İmzalı ({kpis.signedCount})</option>
                <option value="pending">
                  Durum: İmza Bekliyor ({Math.max(0, agencies.length - kpis.signedCount)})
                </option>
                <option value="manual">Durum: Manuel PDF ({kpis.manualCount})</option>
                <option value="blocked">Durum: Erişimi Kapalı ({kpis.blockedCount})</option>
              </select>
            </div>

            {/* Desktop Wrapped Status Filter Strip */}
            <div className="hidden md:flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: "all", label: "Tümü" },
                  { id: "signed", label: "İmzalı" },
                  { id: "pending", label: "İmza Bekliyor" },
                  { id: "manual", label: "Manuel PDF" },
                  { id: "blocked", label: "Erişimi Kapalı" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer border whitespace-nowrap ${
                    statusFilter === f.id
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 leading-snug">
              Her yetkili ofis kendi kodu ve PIN’i ile canlı stok ve medyaya erişir; tüm işlemler zaman ve IP damgasıyla kaydedilir.
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                  <th className="px-3 py-2 font-semibold">Emlak Ofisi & Yetkili</th>
                  <th className="px-3 py-2 font-semibold">Ülke / Kod & PIN</th>
                  <th className="px-3 py-2 font-semibold">Komisyon</th>
                  <th className="px-3 py-2 font-semibold">Sözleşme Durumu</th>
                  <th className="px-3 py-2 font-semibold">Veri Odası Erişimi</th>
                  <th className="px-3 py-2 font-semibold text-right">Sözleşme & Kontrol İşlemleri</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAgencies.map((ag) => {
                  const isSigned = ag.contract_status === "signed";
                  const isManual = ag.contract_mode === "manual_uploaded";
                  const isAccessEnabled = ag.access_enabled !== false;
                  const langPair = (ag.contract_language_pair || ag.preferred_contract_lang || "TR-EN") as ContractLanguagePair;

                  return (
                    <tr key={ag.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-950">{ag.company_name}</div>
                        <div className="text-[11px] text-slate-600">
                          {ag.broker_name} · {ag.phone}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-900">
                          {ag.country} <span className="text-slate-500">({ag.city_region})</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                          {ag.agency_code} · PIN: <strong className="text-slate-900">{ag.access_pin}</strong>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums">
                        <span className="font-bold text-slate-950">%{ag.commission_rate || 8}</span>
                        {Number(ag.bonus_commission_rate) > 0 && (
                          <span className="text-emerald-700 ml-1">+%{ag.bonus_commission_rate}</span>
                        )}
                        <div className="text-[10px] text-slate-500">{ag.total_downloads || 0} indirme</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={`inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              isSigned
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {isSigned ? <CheckCircle2 className="w-3 h-3" /> : <FileSignature className="w-3 h-3" />}
                            {isSigned
                              ? isManual
                                ? `Manuel İmzalı (${langPair})`
                                : `Online İmzalı (${langPair})`
                              : `İmza Bekliyor (${langPair})`}
                          </span>
                          {ag.contract_number && (
                            <span className="text-[10px] font-mono text-slate-500">
                              No: {ag.contract_number} {ag.contract_valid_until ? `· ${ag.contract_valid_until}` : ""}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAccess(ag)}
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                            isAccessEnabled
                              ? "bg-emerald-50 hover:bg-rose-50 text-emerald-700 hover:text-rose-700 border-emerald-200 hover:border-rose-200"
                              : "bg-rose-600 hover:bg-emerald-600 text-white border-rose-600"
                          }`}
                          title={
                            isAccessEnabled
                              ? "Veri Odası Erişimi Aktif — Kapatmak için tıklayın (Kill-Switch)"
                              : "Veri Odası Erişimi Kapalı — Açmak için tıklayın"
                          }
                          aria-label={isAccessEnabled ? "Erişimi Kapat" : "Erişimi Aç"}
                        >
                          {isAccessEnabled ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const pair = CONTRACT_LANGUAGE_PAIRS.some((p) => p.code === langPair)
                                ? (langPair as ContractLanguagePair)
                                : "TR-EN";
                              setViewerLangPair(pair);
                              setViewingContractAgency(ag);
                            }}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border transition-colors ${
                              isSigned
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700"
                                : "bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border-indigo-200"
                            }`}
                            title={
                              isSigned
                                ? "İmzalı Çift Dilli Sözleşmeyi ve Arşiv Belgesini Görüntüle"
                                : "Sözleşme Taslağını İncele"
                            }
                            aria-label={isSigned ? "İmzalı Sözleşmeyi Gör" : "Sözleşmeyi İncele"}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenInviteModal(ag)}
                            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                            title="Çift Dilli Online Sözleşme Gönder"
                            aria-label="Çift Dilli Online Sözleşme Gönder"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenManualModal(ag)}
                            className="w-8 h-8 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 flex items-center justify-center cursor-pointer"
                            title="Islak İmzalı Manuel Sözleşme Gir / PDF Yükle"
                            aria-label="Manuel Sözleşme Gir"
                          >
                            <FileUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              printBilingualContractPdf({
                                pair: CONTRACT_LANGUAGE_PAIRS.some((p) => p.code === langPair) ? langPair : "TR-EN",
                                companyName: companyDisplayName,
                                companyAddress: activeCompany?.headquarters_region || "Girne, KKTC",
                                companyPhone: activeCompany?.phone || "+90 548 870 10 00",
                                agencyName: ag.company_name,
                                brokerName: ag.broker_name,
                                agencyCountry: ag.country,
                                agencyEmail: ag.email,
                                commissionRate: Number(ag.commission_rate) || 8,
                                bonusRate: Number(ag.bonus_commission_rate) || 2,
                                contractNumber: ag.contract_number || `PRJ-${ag.id}`,
                                validUntil: ag.contract_valid_until || "2027-12-31",
                                signedAt: ag.contract_signed_at,
                                signerName: ag.contract_signer_name,
                                signerIp: ag.contract_signed_ip,
                                signatureData:
                                  ag.contract_signature_data ||
                                  (isSigned
                                    ? makeDemoSignatureSvgUrl(ag.contract_signer_name || ag.broker_name)
                                    : null),
                              })
                            }
                            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center justify-center cursor-pointer"
                            title="Çift Dilli Sözleşme PDF Yazdır"
                            aria-label="Çift Dilli Sözleşme PDF Yazdır"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAgencies.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Kayıtlı emlak ofisi bulunamadı. Yukarıdan <strong>SuperAdmin Havuzundan Çek</strong> butonuna tıklayarak global emlak ofislerini anında aktarabilirsiniz.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: GRANULAR AGENCY ACTIVITY AUDIT LOGS */}
      {subView === "audit_logs" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-900">
              Emlakçı Hareket Denetim Kayıtları (Hangi Ofis, Hangi Dakikada, Hangi Dosyayı İndirdi?)
            </div>
            <select
              value={logActionFilter}
              onChange={(e) => setLogActionFilter(e.target.value)}
              className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 outline-none"
            >
              <option value="all">Tüm İşlem Türleri</option>
              <option value="login">Portal Girişleri</option>
              <option value="contract_signed">Sözleşme İmzaları</option>
              <option value="pricelist_download">Fiyat Listesi İndirmeleri</option>
              <option value="media_download">4K Medya İndirmeleri</option>
              <option value="option_requested">Opsiyon / Zimmetleme</option>
              <option value="access_toggled">Erişim Kill-Switch</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                  <th className="px-3 py-2 font-semibold">Tarih & Saat</th>
                  <th className="px-3 py-2 font-semibold">Emlak Ofisi</th>
                  <th className="px-3 py-2 font-semibold">İşlem Türü</th>
                  <th className="px-3 py-2 font-semibold">Proje / Referans</th>
                  <th className="px-3 py-2 font-semibold">Detay</th>
                  <th className="px-3 py-2 font-semibold">IP Adresi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLogs.map((log) => {
                  const meta = ACTION_LABELS[log.action_type] || {
                    label: log.action_type,
                    tone: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                        {log.created_at ? new Date(log.created_at).toLocaleString("tr-TR") : "-"}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-950">{log.agency_name}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${meta.tone}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-800">
                        <span className="font-medium">{log.project_name || "-"}</span>
                        {log.unit_label && <span className="text-slate-500 ml-1">· {log.unit_label}</span>}
                      </td>
                      <td className="px-3 py-2 text-slate-700 max-w-md">{log.detail}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{log.ip_address || "Dahili"}</td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Henüz denetim kaydı bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: LEAD PROTECTION, OPTIONS & PUBLIC WEB VIP LEADS */}
      {subView === "requests" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-900">
            <span>
              B2B Acente Müşteri Zimmetleme, 72 Saatlik Opsiyon & Web Sitesinden Gelen VIP Yatırımcı Talepleri
            </span>
            {onOpenVipLeads && (
              <button
                type="button"
                onClick={onOpenVipLeads}
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
              >
                VIP Süreç Takibi & CRM Ekranını Aç
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                  <th className="px-3 py-2 font-semibold">Kaynak / Acente</th>
                  <th className="px-3 py-2 font-semibold">Talep Türü</th>
                  <th className="px-3 py-2 font-semibold">Proje & Ünite</th>
                  <th className="px-3 py-2 font-semibold">Yatırımcı & İletişim</th>
                  <th className="px-3 py-2 font-semibold">Durum</th>
                  <th className="px-3 py-2 font-semibold text-right">Karar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-950">{r.agency_name}</div>
                      <div className="text-[11px] text-slate-500">{r.agency_country || "KKTC"}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          r.request_type === "website_vip_lead"
                            ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                            : r.request_type === "unit_option"
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : "bg-sky-50 text-sky-900 border-sky-200"
                        }`}
                      >
                        {r.request_type === "website_vip_lead"
                          ? "Web VIP Formu"
                          : r.request_type === "unit_option"
                          ? "72s Opsiyon Talebi"
                          : "Müşteri Zimmetleme"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900">{r.project_name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{r.unit_code}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{r.investor_name}</div>
                      <div className="text-[11px] text-slate-600">{r.investor_phone_masked}</div>
                      {r.notes && <div className="text-[11px] text-slate-500 truncate max-w-xs">{r.notes}</div>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          r.status === "approved"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : r.status === "rejected"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {r.status === "approved" ? "Onaylandı" : r.status === "rejected" ? "Reddedildi" : "Bekliyor"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateRequestStatus(r.id, "approved")}
                            title="Talebi Onayla"
                            aria-label="Talebi Onayla"
                            className="w-7 h-7 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {r.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateRequestStatus(r.id, "rejected")}
                            title="Talebi Reddet"
                            aria-label="Talebi Reddet"
                            className="w-7 h-7 rounded-md bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800 border border-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Henüz talep bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: BILINGUAL ONLINE CONTRACT INVITE */}
      {inviteAgency && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-xl">
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold">Çift Dilli Online Sözleşme Gönder</span>
              </div>
              <button type="button" onClick={() => setInviteAgency(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                <div className="font-bold text-slate-950">{inviteAgency.company_name}</div>
                <div className="text-slate-600">
                  {inviteAgency.broker_name} · {inviteAgency.country} · {inviteAgency.phone}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bağlayıcı Çift Dil Seçimi</label>
                  <select
                    value={inviteLangPair}
                    onChange={(e) => setInviteLangPair(e.target.value as ContractLanguagePair)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white"
                  >
                    {CONTRACT_LANGUAGE_PAIRS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Komisyon (%)</label>
                  <input
                    type="number"
                    value={inviteCommission}
                    onChange={(e) => setInviteCommission(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sözleşme Geçerlilik Tarihi</label>
                <input
                  type="date"
                  value={inviteValidUntil}
                  onChange={(e) => setInviteValidUntil(e.target.value)}
                  className="w-44 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="text-xs font-medium text-slate-700">
                  {isGeneratingInvite ? "Bağlantı oluşturuluyor..." : "Çift Dilli Online İmza Bağlantısı Oluştur"}
                </span>
                <button
                  type="button"
                  onClick={handleCreateContractInvite}
                  disabled={isGeneratingInvite}
                  title="Çift Dilli Online İmza Bağlantısı Oluştur"
                  aria-label="Çift Dilli Online İmza Bağlantısı Oluştur"
                  className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {isGeneratingInvite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                </button>
              </div>

              {generatedSignLink && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-bold text-emerald-900">
                    Acente ofise gelmeden bu linkten sözleşmeyi iki dilde okuyup dijital imzalayabilir:
                  </div>
                  <div className="font-mono text-[11px] bg-white border border-emerald-200 rounded px-2 py-1.5 break-all text-slate-800">
                    {generatedSignLink}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedSignLink);
                        toast.success("İmza bağlantısı kopyalandı.");
                      }}
                      title="İmza Bağlantısını Kopyala"
                      aria-label="İmza Bağlantısını Kopyala"
                      className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={generatedSignLink}
                      target="_blank"
                      rel="noreferrer"
                      title="İmza Ekranını Aç"
                      aria-label="İmza Ekranını Aç"
                      className="w-8 h-8 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <a
                      href={`https://wa.me/${String(inviteAgency.phone || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        `${companyDisplayName} — Çift Dilli (${inviteLangPair}) Uluslararası Acente Sözleşmeniz hazır. Ofise gelmeden dijital imzalamak ve Canlı Veri Odasına erişmek için tıklayın: ${generatedSignLink}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title="WhatsApp ile Gönder"
                      aria-label="WhatsApp ile Gönder"
                      className="w-8 h-8 rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center justify-center"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: MANUAL OFFLINE CONTRACT ARCHIVE */}
      {manualAgency && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveManualContract}
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-xl"
          >
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold">Islak İmzalı Manuel Sözleşme Gir & Arşivle</span>
              </div>
              <button type="button" onClick={() => setManualAgency(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-950">
                <strong>{manualAgency.company_name}</strong> ofisi ile yüz yüze/ıslak imzalı yapılan sözleşmeyi sisteme işleyin. Kayıt sonrası ofisin B2B Veri Odası erişimi otomatik aktifleşir.
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sözleşme No</label>
                  <input
                    type="text"
                    required
                    value={manualForm.contract_number}
                    onChange={(e) => setManualForm((p) => ({ ...p, contract_number: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Geçerlilik Tarihi</label>
                  <input
                    type="date"
                    value={manualForm.contract_valid_until}
                    onChange={(e) => setManualForm((p) => ({ ...p, contract_valid_until: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Dil Çifti</label>
                  <select
                    value={manualForm.contract_language_pair}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, contract_language_pair: e.target.value as ContractLanguagePair }))
                    }
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white"
                  >
                    {CONTRACT_LANGUAGE_PAIRS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Komisyon (%)</label>
                  <input
                    type="number"
                    value={manualForm.commission_rate}
                    onChange={(e) => setManualForm((p) => ({ ...p, commission_rate: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bonus (%)</label>
                  <input
                    type="number"
                    value={manualForm.bonus_commission_rate}
                    onChange={(e) => setManualForm((p) => ({ ...p, bonus_commission_rate: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">İmzalayan Yetkili Ad Soyad</label>
                <input
                  type="text"
                  required
                  value={manualForm.contract_signer_name}
                  onChange={(e) => setManualForm((p) => ({ ...p, contract_signer_name: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Taranmış Sözleşme PDF / Görsel Yükle (Opsiyonel)
                </label>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleManualFileUpload}
                  className="w-full text-xs text-slate-700 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-slate-900 file:text-white file:text-xs"
                />
                {manualForm.contract_document_url && (
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                    ✓ Belge eklendi ve arşivlenmeye hazır.
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Yönetici Notu</label>
                <textarea
                  rows={2}
                  value={manualForm.notes}
                  onChange={(e) => setManualForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Örn: Girne merkez ofiste ıslak imzalı teslim alındı."
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setManualAgency(null)}
                  title="İptal"
                  aria-label="İptal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  disabled={isSavingManual}
                  title={isSavingManual ? "Kaydediliyor..." : "Manuel Sözleşmeyi Arşivle & Erişimi Aç"}
                  aria-label="Manuel Sözleşmeyi Arşivle ve Erişimi Aç"
                  className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  {isSavingManual ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: ADD NEW AGENCY */}
      {showAddAgencyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddAgency}
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-xl"
          >
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">Yeni Partner Emlak Ofisi Ekle</span>
              <button type="button" onClick={() => setShowAddAgencyModal(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Emlak Ofisi Ünvanı *</label>
                  <input
                    required
                    value={newAgencyForm.company_name}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, company_name: e.target.value }))}
                    placeholder="Örn: Kyrenia Prime Estates"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Yetkili Broker *</label>
                  <input
                    required
                    value={newAgencyForm.broker_name}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, broker_name: e.target.value }))}
                    placeholder="Ad Soyad"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Telefon / WhatsApp</label>
                  <input
                    value={newAgencyForm.phone}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+90 548 ..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">E-Posta</label>
                  <input
                    type="email"
                    value={newAgencyForm.email}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="broker@agency.com"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Ülke</label>
                  <input
                    value={newAgencyForm.country}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Şehir / Bölge</label>
                  <input
                    value={newAgencyForm.city_region}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, city_region: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Komisyon (%)</label>
                  <input
                    type="number"
                    value={newAgencyForm.commission_rate}
                    onChange={(e) => setNewAgencyForm((p) => ({ ...p, commission_rate: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddAgencyModal(false)}
                  title="İptal"
                  aria-label="İptal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  title="Ofisi Kaydet & Global Havuza İşle"
                  aria-label="Ofisi Kaydet ve Global Havuza İşle"
                  className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: BILINGUAL & SIGNED CONTRACT VIEWER (IN-APP VIEWPORT-FIT MODAL) */}
      {viewingContractAgency && (() => {
        const ag = viewingContractAgency;
        const isSigned = ag.contract_status === "signed";
        const isManual = ag.contract_mode === "manual_uploaded";
        const contractDoc = buildBilingualContractContent({
          pair: viewerLangPair,
          companyName: companyDisplayName,
          companyAddress: activeCompany?.headquarters_region || "Karaoğlanoğlu Caddesi, Girne / KKTC",
          companyPhone: activeCompany?.phone || "+90 548 870 10 00",
          agencyName: ag.company_name,
          brokerName: ag.broker_name,
          agencyCountry: ag.country || "Uluslararası",
          agencyEmail: ag.email || "",
          commissionRate: Number(ag.commission_rate) || 8,
          bonusRate: Number(ag.bonus_commission_rate) || 2,
          leadProtectionDays: Number(activeCompany?.lead_protection_days) || 60,
          optionHoldHours: Number(activeCompany?.option_hold_hours) || 72,
          contractNumber: ag.contract_number || `ATL-B2B-${ag.id}`,
          validUntil: ag.contract_valid_until || "2027-12-31",
        });
        const signerLabel = ag.contract_signer_name || ag.broker_name || ag.company_name;
        const sigImgSrc =
          ag.contract_signature_data || (isSigned ? makeDemoSignatureSvgUrl(signerLabel) : "");
        const docUrl = String(ag.contract_document_url || "").trim();
        const isPdfDoc =
          Boolean(docUrl) &&
          (docUrl.toLowerCase().includes(".pdf") || docUrl.startsWith("data:application/pdf"));

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
            onClick={() => setViewingContractAgency(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl text-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Pinned Dark Header */}
              <div className="shrink-0 bg-[#101926] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#D8B46A]">
                      {isSigned
                        ? isManual
                          ? "ISLAK İMZALI MANUEL SÖZLEŞME ARŞİVİ"
                          : "DİJİTAL İMZALI ULUSLARARASI SÖZLEŞME"
                        : "İMZA BEKLEYEN ÇİFT DİLLİ SÖZLEŞME TASLAĞI"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isSigned
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                      }`}
                    >
                      {ag.contract_number || `ATL-B2B-${ag.id}`}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                    {companyDisplayName} ⇄ {ag.company_name} ({ag.country})
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={viewerLangPair}
                    onChange={(e) => setViewerLangPair(e.target.value as ContractLanguagePair)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white outline-none cursor-pointer"
                  >
                    {CONTRACT_LANGUAGE_PAIRS.map((p) => (
                      <option key={p.code} value={p.code} className="text-slate-900 bg-white">
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      printBilingualContractPdf({
                        pair: viewerLangPair,
                        companyName: companyDisplayName,
                        companyAddress: activeCompany?.headquarters_region || "Girne, KKTC",
                        companyPhone: activeCompany?.phone || "+90 548 870 10 00",
                        agencyName: ag.company_name,
                        brokerName: ag.broker_name,
                        agencyCountry: ag.country,
                        agencyEmail: ag.email,
                        commissionRate: Number(ag.commission_rate) || 8,
                        bonusRate: Number(ag.bonus_commission_rate) || 2,
                        contractNumber: ag.contract_number || `ATL-B2B-${ag.id}`,
                        validUntil: ag.contract_valid_until || "2027-12-31",
                        signedAt: ag.contract_signed_at,
                        signerName: signerLabel,
                        signerIp: ag.contract_signed_ip || "185.44.12.91",
                        signatureData: sigImgSrc || null,
                      })
                    }
                    title="Çift Dilli Sözleşme PDF Yazdır"
                    aria-label="Çift Dilli Sözleşme PDF Yazdır"
                    className="w-8 h-8 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 flex items-center justify-center cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingContractAgency(null)}
                    title="Kapat"
                    aria-label="Kapat"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Middle Contract Document */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FAF9F6]">
                {/* Audit & Terms Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Yetkili Emlak Ofisi</div>
                    <div className="font-bold text-slate-950 truncate mt-0.5">{ag.company_name}</div>
                    <div className="text-[11px] text-slate-600">{ag.broker_name} · {ag.agency_code}</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Komisyon & Bonus</div>
                    <div className="font-bold text-emerald-800 font-mono mt-0.5">
                      %{ag.commission_rate || 8} + %{ag.bonus_commission_rate || 2} Bonus
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {activeCompany?.lead_protection_days || 60} gün koruma · {activeCompany?.option_hold_hours || 72}s opsiyon
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">İmza & Yürürlük</div>
                    <div className={`font-bold mt-0.5 ${isSigned ? "text-emerald-700" : "text-amber-700"}`}>
                      {isSigned ? (isManual ? "Islak İmzalı Arşiv" : "Dijital İmzalı Aktif") : "İmza Bekliyor"}
                    </div>
                    <div className="text-[11px] text-slate-600 font-mono">
                      Geçerlilik: {ag.contract_valid_until || "2027-12-31"}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Zaman Damgası & IP</div>
                    <div className="font-semibold text-slate-900 mt-0.5 truncate">
                      {ag.contract_signed_at
                        ? new Date(ag.contract_signed_at).toLocaleString("tr-TR")
                        : isSigned
                        ? "Doğrulanmış Arşiv"
                        : "Henüz İmzalanmadı"}
                    </div>
                    <div className="text-[11px] text-slate-600 font-mono">
                      IP: {ag.contract_signed_ip || (isSigned ? "185.44.12.91" : "Bekleniyor")}
                    </div>
                  </div>
                </div>

                {/* If Manual Uploaded PDF/Scan Exists */}
                {isManual && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                        <FileCheck2 className="w-4 h-4 text-amber-700" />
                        <span>Islak İmzalı Fiziki Sözleşme Arşiv Belgesi</span>
                      </div>
                      {docUrl && (
                        <a
                          href={docUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Yüklenen Dosyayı Aç"
                          aria-label="Yüklenen Dosyayı Aç"
                          className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    {(ag.last_meeting_note || ag.notes) && (
                      <div className="text-xs text-amber-900 bg-white/80 border border-amber-200 rounded-lg px-3 py-2">
                        <strong>Yönetici Arşiv Notu:</strong> {ag.last_meeting_note || ag.notes}
                      </div>
                    )}
                    {docUrl && isPdfDoc && (
                      <iframe
                        src={docUrl}
                        title="Islak İmzalı Sözleşme PDF"
                        className="w-full h-72 rounded-xl border border-amber-200 bg-white"
                      />
                    )}
                    {docUrl && !isPdfDoc && (
                      <img
                        src={docUrl}
                        alt="Islak İmzalı Sözleşme Taraması"
                        className="max-h-72 mx-auto rounded-xl border border-amber-200 object-contain bg-white"
                      />
                    )}
                  </div>
                )}

                {/* Dual-Column Side-by-Side Legal Clauses */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-1 md:grid-cols-2 bg-slate-100 border-b border-slate-200">
                    <div className="p-3.5 border-b md:border-b-0 md:border-r border-slate-200">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        TÜRKÇE RESMİ METİN (ESAS METİN)
                      </div>
                      <div className="text-xs font-bold text-slate-950 mt-0.5">
                        {contractDoc.documentTitleTr}
                      </div>
                    </div>
                    <div className="p-3.5" dir={contractDoc.isRtlSecond ? "rtl" : "ltr"}>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        {contractDoc.counterpartSectionBadge}
                      </div>
                      <div className="text-xs font-bold text-slate-950 mt-0.5">
                        {contractDoc.documentTitleSecond}
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {contractDoc.clauses.map((c) => (
                      <div key={c.trArticleNo} className="grid grid-cols-1 md:grid-cols-2">
                        <div className="p-3.5 border-b md:border-b-0 md:border-r border-slate-200">
                          <div className="text-xs font-bold text-slate-950 mb-1">
                            {c.trArticleNo} · {c.trTitle}
                          </div>
                          <p className="text-xs leading-relaxed text-slate-700">{c.trBody}</p>
                        </div>
                        <div className="p-3.5 bg-slate-50/60" dir={contractDoc.isRtlSecond ? "rtl" : "ltr"}>
                          <div className="text-xs font-bold text-slate-950 mb-1">
                            {c.secondArticleNo} · {c.secondTitle}
                          </div>
                          <p className="text-xs leading-relaxed text-slate-700">{c.secondBody}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Signatures & Corporate Seal Box */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Geliştirici Firma Onayı / Developer Approval
                    </div>
                    <div className="text-sm font-bold text-slate-950">{companyDisplayName}</div>
                    <div className="text-xs text-slate-600">
                      {activeCompany?.contact_director || "Yetkili Yönetim & B2B Direktörlüğü"}
                    </div>
                    <div className="pt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 text-[#D8B46A] text-[11px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Kurumsal Onaylı & Mühürlü</span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Yetkili Emlak Ofisi İmzası / Authorized Agency Signature
                    </div>
                    <div className="text-sm font-bold text-slate-950">{ag.company_name}</div>
                    <div className="text-xs text-slate-600">
                      Yetkili İmza Sahibi: <strong>{signerLabel}</strong> ({ag.country})
                    </div>
                    {sigImgSrc ? (
                      <div className="mt-2 p-2 rounded-lg bg-[#FAF9F6] border border-slate-200 inline-block">
                        <img
                          src={sigImgSrc}
                          alt={`${signerLabel} İmzası`}
                          className="h-14 w-auto object-contain"
                        />
                      </div>
                    ) : (
                      <div className="mt-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                        Henüz dijital imza atılmamış. Online İmza linki gönderilebilir.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="shrink-0 bg-white px-4 py-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-slate-600">
                  Portal Giriş Kodu: <strong className="font-mono text-slate-900">{ag.agency_code}</strong> · PIN:{" "}
                  <strong className="font-mono text-slate-900">{ag.access_pin}</strong>
                </div>
                <div className="flex items-center gap-2">
                  {ag.contract_token && (
                    <a
                      href={`/b2b-contract/${ag.contract_token}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Canlı İmza Sayfasında Aç"
                      aria-label="Canlı İmza Sayfasında Aç"
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingContractAgency(null)}
                    title="Kapat"
                    aria-label="Kapat"
                    className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
