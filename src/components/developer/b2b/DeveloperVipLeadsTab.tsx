import React, { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Edit3,
  Globe,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";

export type PipelineStageKey =
  | "new"
  | "contacted"
  | "presentation_scheduled"
  | "site_tour"
  | "offer_sent"
  | "closed_won"
  | "archived";

export const PIPELINE_STAGES: Array<{
  key: PipelineStageKey;
  label: string;
  tone: string;
}> = [
  {
    key: "new",
    label: "Yeni Talep",
    tone: "bg-amber-50 text-amber-900 border-amber-200",
  },
  {
    key: "contacted",
    label: "İletişime Geçildi",
    tone: "bg-sky-50 text-sky-900 border-sky-200",
  },
  {
    key: "presentation_scheduled",
    label: "Online Sunum Planlandı",
    tone: "bg-indigo-50 text-indigo-900 border-indigo-200",
  },
  {
    key: "site_tour",
    label: "Saha Turu / Ziyaret",
    tone: "bg-violet-50 text-violet-900 border-violet-200",
  },
  {
    key: "offer_sent",
    label: "Teklif / Opsiyon",
    tone: "bg-cyan-50 text-cyan-900 border-cyan-200",
  },
  {
    key: "closed_won",
    label: "Satış Tamamlandı",
    tone: "bg-emerald-50 text-emerald-900 border-emerald-200",
  },
  {
    key: "archived",
    label: "İptal / Arşiv",
    tone: "bg-slate-100 text-slate-700 border-slate-300",
  },
];

function resolvePipelineStage(r: any): PipelineStageKey {
  const raw = String(r?.pipeline_stage || "").trim();
  if (PIPELINE_STAGES.some((s) => s.key === raw)) {
    return raw as PipelineStageKey;
  }
  if (r?.status === "converted_to_sale") return "closed_won";
  if (r?.status === "rejected") return "archived";
  if (r?.status === "approved") return "contacted";
  return "new";
}

function extractPhoneDigits(contactLine?: string): string {
  const firstPart = String(contactLine || "").split("·")[0] || "";
  return firstPart.replace(/[^0-9]/g, "");
}

function extractPrimaryPhoneText(contactLine?: string): string {
  return String(contactLine || "").split("·")[0]?.trim() || "-";
}

function extractEmailText(contactLine?: string): string {
  const parts = String(contactLine || "").split("·");
  return parts.length > 1 ? parts.slice(1).join("·").trim() : "";
}

interface DeveloperVipLeadsTabProps {
  storeId: number;
  requests: any[];
  internalStaff?: any[];
  onRefresh: () => Promise<void> | void;
  onOpenAgencies?: () => void;
}

export const DeveloperVipLeadsTab: React.FC<DeveloperVipLeadsTabProps> = ({
  storeId,
  requests,
  internalStaff = [],
  onRefresh,
  onOpenAgencies,
}) => {
  const [sourceFilter, setSourceFilter] = useState<"all" | "website_vip_lead" | "b2b_agency">("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  // Process Detail / Follow-up Edit Modal
  const [editingLead, setEditingLead] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<{
    pipeline_stage: PipelineStageKey;
    status: "pending" | "approved" | "rejected" | "converted_to_sale";
    assigned_advisor: string;
    follow_up_date: string;
    notes: string;
  }>({
    pipeline_stage: "new",
    status: "pending",
    assigned_advisor: "",
    follow_up_date: "",
    notes: "",
  });

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const kpis = useMemo(() => {
    const total = requests.length;
    const webVipCount = requests.filter((r) => r.request_type === "website_vip_lead").length;
    const newOrPending = requests.filter(
      (r) => resolvePipelineStage(r) === "new" || r.status === "pending"
    ).length;
    const activeFollowUp = requests.filter((r) =>
      ["contacted", "presentation_scheduled", "site_tour", "offer_sent"].includes(
        resolvePipelineStage(r)
      )
    ).length;
    const closedWon = requests.filter((r) => resolvePipelineStage(r) === "closed_won").length;
    return { total, webVipCount, newOrPending, activeFollowUp, closedWon };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (sourceFilter === "website_vip_lead" && r.request_type !== "website_vip_lead") {
        return false;
      }
      if (sourceFilter === "b2b_agency" && r.request_type === "website_vip_lead") {
        return false;
      }
      const stage = resolvePipelineStage(r);
      if (stageFilter !== "all" && stage !== stageFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.investor_name || "").toLowerCase().includes(q) ||
        String(r.investor_phone_masked || "").toLowerCase().includes(q) ||
        String(r.project_name || "").toLowerCase().includes(q) ||
        String(r.unit_code || "").toLowerCase().includes(q) ||
        String(r.agency_name || "").toLowerCase().includes(q) ||
        String(r.assigned_advisor || "").toLowerCase().includes(q) ||
        String(r.notes || "").toLowerCase().includes(q)
      );
    });
  }, [requests, sourceFilter, stageFilter, searchQuery]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      toast.success("Yatırımcı talepleri güncellendi.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const patchLead = async (
    reqId: number,
    payload: {
      status?: string;
      pipeline_stage?: PipelineStageKey;
      assigned_advisor?: string;
      follow_up_date?: string;
      notes?: string;
    },
    successMsg: string
  ) => {
    setSavingId(reqId);
    try {
      const res = await fetch(`/api/developer-projects/requests/${reqId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ store_id: storeId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Talep güncellenemedi.");
      toast.success(successMsg);
      await onRefresh();
      return true;
    } catch (err: any) {
      toast.error(err.message || "İşlem sırasında hata oluştu.");
      return false;
    } finally {
      setSavingId(null);
    }
  };

  const openEditModal = (r: any) => {
    setEditingLead(r);
    setEditForm({
      pipeline_stage: resolvePipelineStage(r),
      status: (r.status || "pending") as
        | "pending"
        | "approved"
        | "rejected"
        | "converted_to_sale",
      assigned_advisor: String(r.assigned_advisor || ""),
      follow_up_date: String(r.follow_up_date || ""),
      notes: String(r.notes || ""),
    });
  };

  const handleSaveProcessModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    const ok = await patchLead(
      editingLead.id,
      {
        pipeline_stage: editForm.pipeline_stage,
        status: editForm.status,
        assigned_advisor: editForm.assigned_advisor,
        follow_up_date: editForm.follow_up_date,
        notes: editForm.notes,
      },
      "Süreç durumu ve danışman notları kaydedildi."
    );
    if (ok) setEditingLead(null);
  };

  return (
    <div className="space-y-3 min-w-0 max-w-full">
      {/* Header & Pipeline KPIs */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-3 min-w-0 max-w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-600" />
              <span>06. VIP Yatırımcı Web Talepleri & B2B Süreç Takip Merkezi</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Web sitesindeki Özel Yatırım & Online Sunum formundan gelen tüm VIP talepleri ve B2B acente opsiyonlarını buradan yönetip takip edin.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenAgencies && (
              <button
                type="button"
                onClick={onOpenAgencies}
                title="Emlak Ofisleri & Sözleşmelere Git"
                aria-label="Emlak Ofisleri & Sözleşmelere Git"
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 flex items-center justify-center cursor-pointer"
              >
                <Globe className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              title="Talepleri Yenile"
              aria-label="Talepleri Yenile"
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Pipeline Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <div className="text-[11px] font-medium text-slate-500">Toplam Talep</div>
            <div className="text-lg font-bold text-slate-950 font-mono tabular-nums">
              {kpis.total}
            </div>
          </div>
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg px-3 py-2">
            <div className="text-[11px] font-medium text-indigo-800">Doğrudan Web VIP</div>
            <div className="text-lg font-bold text-indigo-950 font-mono tabular-nums">
              {kpis.webVipCount}
            </div>
          </div>
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
            <div className="text-[11px] font-medium text-amber-800">Yeni / Dönüş Bekleyen</div>
            <div className="text-lg font-bold text-amber-950 font-mono tabular-nums">
              {kpis.newOrPending}
            </div>
          </div>
          <div className="bg-sky-50/70 border border-sky-200 rounded-lg px-3 py-2">
            <div className="text-[11px] font-medium text-sky-800">Sunum & Tur Sürecinde</div>
            <div className="text-lg font-bold text-sky-950 font-mono tabular-nums">
              {kpis.activeFollowUp}
            </div>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
            <div className="text-[11px] font-medium text-emerald-800">Satışa Dönüşen</div>
            <div className="text-lg font-bold text-emerald-950 font-mono tabular-nums">
              {kpis.closedWon}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-2 border-t border-slate-200">
          {/* Mobile collapsible filters */}
          <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
            <select
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as "all" | "website_vip_lead" | "b2b_agency")
              }
              aria-label="Talep Kaynağı Filtresi"
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white border border-slate-900 outline-none"
            >
              <option value="all" className="bg-white text-slate-900">
                Kaynak: Tümü ({requests.length})
              </option>
              <option value="website_vip_lead" className="bg-white text-slate-900">
                Doğrudan Web VIP Formu ({kpis.webVipCount})
              </option>
              <option value="b2b_agency" className="bg-white text-slate-900">
                B2B Acente Lead & Opsiyon ({requests.length - kpis.webVipCount})
              </option>
            </select>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              aria-label="Süreç Aşaması Filtresi"
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 border border-slate-300 outline-none"
            >
              <option value="all">Aşama: Tümü</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  Aşama: {st.label}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop segmented filters */}
          <div className="hidden md:flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSourceFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                sourceFilter === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Tümü ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("website_vip_lead")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                sourceFilter === "website_vip_lead"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Web VIP Formu ({kpis.webVipCount})
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("b2b_agency")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                sourceFilter === "b2b_agency"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              B2B Acente Talepleri ({Math.max(0, requests.length - kpis.webVipCount)})
            </button>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              aria-label="Süreç Aşaması Filtresi"
              className="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 text-slate-900 border border-slate-200 outline-none cursor-pointer"
            >
              <option value="all">Tüm Süreç Aşamaları</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Yatırımcı, telefon, proje ara..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 outline-none focus:border-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Leads Pipeline Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                <th className="px-3 py-2 font-semibold">Tarih & Kaynak</th>
                <th className="px-3 py-2 font-semibold">Yatırımcı & İletişim</th>
                <th className="px-3 py-2 font-semibold">Proje & Ünite</th>
                <th className="px-3 py-2 font-semibold">Süreç Aşaması</th>
                <th className="px-3 py-2 font-semibold">Danışman & Takip</th>
                <th className="px-3 py-2 font-semibold text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRequests.map((r) => {
                const stage = resolvePipelineStage(r);
                const stageMeta =
                  PIPELINE_STAGES.find((s) => s.key === stage) || PIPELINE_STAGES[0];
                const phoneDigits = extractPhoneDigits(r.investor_phone_masked);
                const phoneText = extractPrimaryPhoneText(r.investor_phone_masked);
                const emailText = extractEmailText(r.investor_phone_masked);
                const presentationMode =
                  r.presentation_mode ||
                  (r.request_type === "website_vip_lead" ? r.investor_nationality : "");
                const isWebLead = r.request_type === "website_vip_lead";

                return (
                  <tr key={r.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                        {r.created_at
                          ? new Date(r.created_at).toLocaleString("tr-TR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {isWebLead
                          ? r.agency_name?.includes("Mülk İlanı")
                            ? "Mülk İlanı Teklifi"
                            : "Web VIP Formu"
                          : r.agency_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isWebLead
                          ? r.agency_name?.includes("Mülk İlanı")
                            ? "Doğrudan Portföy İçi Talep"
                            : "06. Yatırımcı İlişkileri"
                          : r.request_type === "unit_option"
                          ? "72s Opsiyon Talebi"
                          : r.request_type === "inspection_trip"
                          ? "Inspection Trip"
                          : "Müşteri Zimmetleme"}
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-950">{r.investor_name}</div>
                      <div className="font-mono text-[11px] text-slate-700 tabular-nums mt-0.5">
                        {phoneText}
                        {emailText && (
                          <span className="font-sans text-slate-500"> · {emailText}</span>
                        )}
                      </div>
                      {presentationMode && (
                        <div className="text-[11px] text-indigo-800 font-medium mt-0.5">
                          Sunum: {presentationMode}
                        </div>
                      )}
                      {r.notes && (
                        <div className="text-[11px] text-slate-600 mt-1 max-w-xs line-clamp-2">
                          {r.notes}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900">
                        {r.project_name || "Genel Portföy"}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {r.unit_code || "Proje İlgisi"}
                      </div>
                      {Number(r.budget_gbp) > 0 && (
                        <div className="font-mono text-[11px] text-slate-700 tabular-nums mt-0.5">
                          £{Number(r.budget_gbp).toLocaleString("tr-TR")}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5">
                      <select
                        value={stage}
                        disabled={savingId === r.id}
                        onChange={(e) =>
                          patchLead(
                            r.id,
                            { pipeline_stage: e.target.value as PipelineStageKey },
                            "Süreç aşaması güncellendi."
                          )
                        }
                        aria-label="Süreç Aşaması"
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border outline-none cursor-pointer ${stageMeta.tone}`}
                      >
                        {PIPELINE_STAGES.map((st) => (
                          <option
                            key={st.key}
                            value={st.key}
                            className="bg-white text-slate-900"
                          >
                            {st.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1 text-[11px] text-slate-500">
                        Karar:{" "}
                        <span className="font-medium text-slate-800">
                          {r.status === "converted_to_sale"
                            ? "Satışa Dönüştü"
                            : r.status === "approved"
                            ? "Onaylı / Takipte"
                            : r.status === "rejected"
                            ? "Reddedildi / Arşiv"
                            : "Yeni / Bekliyor"}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="text-slate-900 font-medium">
                        {r.assigned_advisor || "Atanmadı"}
                      </div>
                      {r.follow_up_date && (
                        <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5 font-mono tabular-nums">
                          <CalendarClock className="w-3 h-3 text-amber-600 shrink-0" />
                          <span>{r.follow_up_date}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {phoneDigits.length >= 7 && (
                          <>
                            <a
                              href={`tel:+${phoneDigits}`}
                              title="Telefonla Ara"
                              aria-label="Telefonla Ara"
                              className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 flex items-center justify-center"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(
                                `Merhaba ${r.investor_name}, ${
                                  r.project_name || "projemiz"
                                } hakkındaki VIP yatırım talebinizle ilgili size ulaşıyoruz.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              title="WhatsApp İletişim"
                              aria-label="WhatsApp İletişim"
                              className="w-7 h-7 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          title="Süreç Takibi & Danışman Notu Düzenle"
                          aria-label="Süreç Takibi & Danışman Notu Düzenle"
                          className="w-7 h-7 rounded-md bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {r.status !== "approved" && r.status !== "converted_to_sale" && (
                          <button
                            type="button"
                            disabled={savingId === r.id}
                            onClick={() =>
                              patchLead(
                                r.id,
                                {
                                  status: "approved",
                                  pipeline_stage:
                                    stage === "new" ? "contacted" : stage,
                                },
                                "Talep onaylandı ve sürece alındı."
                              )
                            }
                            title="Talebi Onayla / Sürece Al"
                            aria-label="Talebi Onayla / Sürece Al"
                            className="w-7 h-7 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {r.status !== "rejected" && (
                          <button
                            type="button"
                            disabled={savingId === r.id}
                            onClick={() =>
                              patchLead(
                                r.id,
                                { status: "rejected", pipeline_stage: "archived" },
                                "Talep arşivlendi."
                              )
                            }
                            title="Reddet / Arşivle"
                            aria-label="Reddet / Arşivle"
                            className="w-7 h-7 rounded-md bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800 border border-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <div className="font-medium text-slate-700">
                      Seçili filtreye uygun yatırımcı talebi bulunamadı.
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Web sitesindeki 06. VIP Yatırımcı İlişkileri formundan gelen talepler anlık olarak buraya düşer.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Viewport-Fit Process Tracking & Advisor Follow-Up Modal */}
      {editingLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold">
                  VIP Yatırımcı Süreç Takibi · {editingLead.investor_name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                aria-label="Kapat"
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProcessModal} className="p-4 space-y-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1">
                <div className="font-bold text-slate-950">
                  {editingLead.project_name || "Genel Portföy"} ·{" "}
                  <span className="font-mono text-slate-700">
                    {editingLead.unit_code || "Proje İlgisi"}
                  </span>
                </div>
                <div className="text-slate-700 font-mono">
                  {editingLead.investor_phone_masked}
                </div>
                {(editingLead.presentation_mode || editingLead.investor_nationality) && (
                  <div className="text-indigo-800 font-medium">
                    Sunum Tercihi:{" "}
                    {editingLead.presentation_mode || editingLead.investor_nationality}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Süreç Aşaması
                  </label>
                  <select
                    value={editForm.pipeline_stage}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        pipeline_stage: e.target.value as PipelineStageKey,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white outline-none"
                  >
                    {PIPELINE_STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Onay / Karar Durumu
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        status: e.target.value as
                          | "pending"
                          | "approved"
                          | "rejected"
                          | "converted_to_sale",
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white outline-none"
                  >
                    <option value="pending">Bekliyor</option>
                    <option value="approved">Onaylandı / Aktif Takip</option>
                    <option value="converted_to_sale">Satışa Dönüştü</option>
                    <option value="rejected">Reddedildi / Arşiv</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sorumlu Satış Danışmanı
                  </label>
                  <input
                    type="text"
                    list="developer-advisors-list"
                    value={editForm.assigned_advisor}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, assigned_advisor: e.target.value }))
                    }
                    placeholder="Danışman adı seçin veya yazın"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white outline-none"
                  />
                  <datalist id="developer-advisors-list">
                    {internalStaff.map((s) => (
                      <option key={s.id} value={s.full_name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sonraki Sunum / Takip Tarihi
                  </label>
                  <input
                    type="date"
                    value={editForm.follow_up_date}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, follow_up_date: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Görüşme & Süreç Takip Notları
                </label>
                <textarea
                  rows={4}
                  value={editForm.notes}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Yatırımcı beklentileri, sunulan üniteler, Zoom/saha turu planı..."
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={savingId === editingLead.id}
                  className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Süreci Kaydet</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
