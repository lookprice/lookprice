import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Calendar,
  FolderOpen,
  Globe,
  Grid,
  Handshake,
  Plus,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { SuiteTab, formatGbp } from "../developerProjectUtils";
import { useLanguage } from "../../../contexts/LanguageContext";

type PanelLang = "tr" | "en" | "ru" | "de";

const PANEL_LABELS: Record<
  PanelLang,
  {
    project: string;
    allProjects: string;
    portfolio: string;
    b2bAgencies: string;
    vipLeads: string;
    dataRoom: string;
    compare: string;
    events: string;
    dashboard: string;
    newProject: string;
  }
> = {
  tr: {
    project: "Proje:",
    allProjects: "Tüm Projeler",
    portfolio: "Portföy",
    b2bAgencies: "Acenteler & Sözleşme",
    vipLeads: "VIP Web CRM",
    dataRoom: "B2B Veri Odası",
    compare: "Karşılaştır",
    events: "Etkinlikler",
    dashboard: "Özet",
    newProject: "Yeni Proje",
  },
  en: {
    project: "Project:",
    allProjects: "All Projects",
    portfolio: "Portfolio",
    b2bAgencies: "Agencies & Contracts",
    vipLeads: "VIP Web CRM",
    dataRoom: "B2B Data Room",
    compare: "Compare",
    events: "Events",
    dashboard: "KPIs",
    newProject: "New Project",
  },
  ru: {
    project: "Проект:",
    allProjects: "Все проекты",
    portfolio: "Портфель",
    b2bAgencies: "Агентства и договоры",
    vipLeads: "VIP Web CRM",
    dataRoom: "B2B База данных",
    compare: "Сравнение",
    events: "События",
    dashboard: "Сводка",
    newProject: "Новый проект",
  },
  de: {
    project: "Projekt:",
    allProjects: "Alle Projekte",
    portfolio: "Portfolio",
    b2bAgencies: "Agenturen & Verträge",
    vipLeads: "VIP Web CRM",
    dataRoom: "B2B Datenraum",
    compare: "Vergleich",
    events: "Events",
    dashboard: "KPIs",
    newProject: "Neues Projekt",
  },
};

interface DeveloperSuiteHeaderProps {
  companyDisplayName: string;
  onBackToPortfolio?: () => void;
  projects: any[];
  activeProjectDetail: any | null;
  activeTab: SuiteTab;
  setActiveTab: React.Dispatch<React.SetStateAction<SuiteTab>>;
  projectViewMode: "grid" | "single";
  setProjectViewMode: React.Dispatch<React.SetStateAction<"grid" | "single">>;
  eventsCount: number;
  agenciesCount?: number;
  pendingLeadsCount?: number;
  isDashboardOpen: boolean;
  setIsDashboardOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedProjectUnits: any[];
  projectPropertyTypesCount: number;
  selectedProjectCommonAreaMediaCount: number;
  isProjectFormOpen: boolean;
  editingProjectId: number | null;
  onSelectProject: (project: any) => void;
  onOpenCreateProject: () => void;
  isViewer?: boolean;
  permittedTabIds?: Set<string>;
}

export const DeveloperSuiteHeader: React.FC<DeveloperSuiteHeaderProps> = ({
  companyDisplayName,
  onBackToPortfolio,
  projects,
  activeProjectDetail,
  activeTab,
  setActiveTab,
  projectViewMode,
  setProjectViewMode,
  eventsCount,
  agenciesCount = 0,
  pendingLeadsCount = 0,
  isDashboardOpen,
  setIsDashboardOpen,
  selectedProjectUnits,
  projectPropertyTypesCount,
  selectedProjectCommonAreaMediaCount,
  isProjectFormOpen,
  editingProjectId,
  onSelectProject,
  onOpenCreateProject,
  isViewer = false,
  permittedTabIds,
}) => {
  const isNavAllowed = (navId: string) => !permittedTabIds || permittedTabIds.has(navId);
  const { lang, setLang } = useLanguage();
  const [panelLang, setPanelLang] = useState<PanelLang>(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("projelp_panel_lang") : null;
    if (stored === "tr" || stored === "en" || stored === "ru" || stored === "de") return stored;
    return lang === "en" ? "en" : "tr";
  });

  const L = PANEL_LABELS[panelLang] || PANEL_LABELS.tr;

  const handlePanelLangChange = (next: PanelLang) => {
    setPanelLang(next);
    try {
      localStorage.setItem("projelp_panel_lang", next);
    } catch {}
    if (next === "tr" || next === "en") {
      setLang(next);
    }
  };

  const activeStyle = {
    backgroundColor: "var(--panel-primary, #101926)",
    color: "#FFFFFF",
    borderColor: "var(--panel-primary, #101926)",
  };

  const mobileSuiteValue =
    activeTab === "showcase" && projectViewMode === "grid"
      ? "all_projects"
      : activeTab === "showcase" || activeTab === "inventory"
      ? "portfolio"
      : activeTab;

  const handleMobileSuiteSelect = (val: string) => {
    if (val === "all_projects") {
      setActiveTab("showcase");
      setProjectViewMode("grid");
    } else if (val === "portfolio") {
      setActiveTab("showcase");
      setProjectViewMode("single");
    } else {
      setActiveTab(val as SuiteTab);
    }
  };

  return (
    <div className="bg-white text-slate-900 rounded-xl p-2.5 border border-[#E5E0D5] shadow-2xs space-y-2 min-w-0 max-w-full overflow-hidden">
      {/* Mobile Header Layout (< md): Clean Collapsible Dropdowns, Zero Overflow */}
      <div className="md:hidden space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {onBackToPortfolio && (
              <button
                type="button"
                onClick={onBackToPortfolio}
                title="Geri"
                aria-label="Geri"
                className="w-8 h-8 rounded-lg bg-[#FAF8F4] hover:bg-stone-200 text-slate-800 border border-[#E5E0D5] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-sm font-semibold tracking-tight text-slate-950 truncate">
              {companyDisplayName}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={panelLang}
              onChange={(e) => handlePanelLangChange(e.target.value as PanelLang)}
              aria-label="Panel Dili"
              className="px-2 py-1.5 bg-[#FAF8F4] border border-[#E5E0D5] rounded-lg text-[11px] font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="tr">TR</option>
              <option value="en">EN</option>
              <option value="ru">RU</option>
              <option value="de">DE</option>
            </select>
            <button
              type="button"
              onClick={() => setIsDashboardOpen((prev) => !prev)}
              title={L.dashboard}
              aria-label={L.dashboard}
              style={isDashboardOpen ? activeStyle : undefined}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0 border transition-colors ${
                isDashboardOpen
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            {!isViewer && (
              <button
                type="button"
                onClick={onOpenCreateProject}
                title={L.newProject}
                aria-label={L.newProject}
                style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
                className="w-8 h-8 hover:opacity-90 rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
              >
                <Plus className="w-4 h-4" style={{ color: "var(--panel-accent, #D8B46A)" }} />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={activeProjectDetail?.id || ""}
            onChange={(e) => {
              const target = projects.find((p) => Number(p.id) === Number(e.target.value));
              if (target) {
                onSelectProject(target);
              }
            }}
            aria-label={L.project}
            style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
            className="w-full px-2.5 py-2 rounded-lg text-xs font-medium outline-none cursor-pointer"
          >
            {projects.map((p, idx) => (
              <option key={p.id} value={p.id} className="bg-white text-slate-900">
                {idx + 1}. {p.name} ({p.available_units} Müsait)
              </option>
            ))}
          </select>

          <select
            value={mobileSuiteValue}
            onChange={(e) => handleMobileSuiteSelect(e.target.value)}
            aria-label="Modül Bölümü Seçin"
            className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold bg-[#FAF8F4] text-slate-900 border border-[#E5E0D5] outline-none cursor-pointer"
          >
            {isNavAllowed("dev_showcase") && (
              <>
                <option value="all_projects">
                  {L.allProjects} ({projects.length})
                </option>
                <option value="portfolio">{L.portfolio}</option>
              </>
            )}
            {isNavAllowed("dev_vip_leads") && (
              <option value="vip_leads">
                {L.vipLeads} {pendingLeadsCount > 0 ? `(${pendingLeadsCount})` : ""}
              </option>
            )}
            {isNavAllowed("dev_leads") && (
              <option value="leads_contracts">
                {L.b2bAgencies} {agenciesCount > 0 ? `(${agenciesCount})` : ""}
              </option>
            )}
            {isNavAllowed("dev_portal") && (
              <option value="b2b_portal_preview">{L.dataRoom}</option>
            )}
            {isNavAllowed("dev_compare") && (
              <option value="compare">{L.compare}</option>
            )}
            {isNavAllowed("dev_events") && (
              <option value="events">
                {L.events} ({eventsCount})
              </option>
            )}
          </select>
        </div>
      </div>

      {/* Desktop Header Layout (md+) */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 shrink-0">
          {onBackToPortfolio && (
            <button
              type="button"
              onClick={onBackToPortfolio}
              title="Geri"
              aria-label="Geri"
              className="w-8 h-8 rounded-lg bg-[#FAF8F4] hover:bg-stone-200 text-slate-800 border border-[#E5E0D5] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium uppercase text-slate-500 whitespace-nowrap">
              {L.project}
            </span>
            <select
              value={activeProjectDetail?.id || ""}
              onChange={(e) => {
                const target = projects.find((p) => Number(p.id) === Number(e.target.value));
                if (target) {
                  onSelectProject(target);
                }
              }}
              style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium outline-none cursor-pointer"
            >
              {projects.map((p, idx) => (
                <option key={p.id} value={p.id} className="bg-white text-slate-900">
                  {idx + 1}. {p.name} ({p.available_units} Müsait)
                </option>
              ))}
            </select>
          </div>

          {isNavAllowed("dev_showcase") && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("showcase");
                setProjectViewMode((prev) => (prev === "grid" ? "single" : "grid"));
              }}
              style={activeTab === "showcase" && projectViewMode === "grid" ? activeStyle : undefined}
              className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "showcase" && projectViewMode === "grid"
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>
                {L.allProjects} ({projects.length})
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(isNavAllowed("dev_showcase") || isNavAllowed("dev_inventory")) && (
            <button
              type="button"
              onClick={() => {
                setActiveTab(isNavAllowed("dev_showcase") ? "showcase" : "inventory");
                setProjectViewMode("single");
              }}
              style={
                (activeTab === "showcase" && projectViewMode === "single") ||
                activeTab === "inventory"
                  ? activeStyle
                  : undefined
              }
              className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                (activeTab === "showcase" && projectViewMode === "single") ||
                activeTab === "inventory"
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{L.portfolio}</span>
            </button>
          )}

          {isNavAllowed("dev_vip_leads") && (
            <button
              type="button"
              onClick={() => setActiveTab("vip_leads")}
              style={
                activeTab === "vip_leads"
                  ? activeStyle
                  : undefined
              }
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "vip_leads"
                  ? "shadow-2xs"
                  : "bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border-[#E5D5B5]"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{L.vipLeads}</span>
              {pendingLeadsCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-amber-600 text-white text-[10px] font-mono tabular-nums font-bold">
                  {pendingLeadsCount}
                </span>
              )}
            </button>
          )}

          {isNavAllowed("dev_leads") && (
            <button
              type="button"
              onClick={() => setActiveTab("leads_contracts")}
              style={
                activeTab === "leads_contracts"
                  ? activeStyle
                  : undefined
              }
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "leads_contracts"
                  ? "shadow-2xs"
                  : "bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border-[#E5D5B5]"
              }`}
            >
              <Handshake className="w-3.5 h-3.5" />
              <span>
                {L.b2bAgencies} {agenciesCount > 0 ? `(${agenciesCount})` : ""}
              </span>
            </button>
          )}

          {isNavAllowed("dev_portal") && (
            <button
              type="button"
              onClick={() => setActiveTab("b2b_portal_preview")}
              style={activeTab === "b2b_portal_preview" ? activeStyle : undefined}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "b2b_portal_preview"
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{L.dataRoom}</span>
            </button>
          )}

          {isNavAllowed("dev_compare") && (
            <button
              type="button"
              onClick={() => setActiveTab("compare")}
              style={activeTab === "compare" ? activeStyle : undefined}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "compare"
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{L.compare}</span>
            </button>
          )}

          {isNavAllowed("dev_events") && (
            <button
              type="button"
              onClick={() => setActiveTab("events")}
              style={activeTab === "events" ? activeStyle : undefined}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                activeTab === "events"
                  ? "shadow-2xs"
                  : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {L.events} ({eventsCount})
              </span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-[#FAF8F4] border border-[#E5E0D5] rounded-lg px-1.5 py-1">
            <Globe className="w-3 h-3 text-slate-500" />
            <select
              value={panelLang}
              onChange={(e) => handlePanelLangChange(e.target.value as PanelLang)}
              aria-label="Panel Dili"
              className="bg-transparent text-[11px] font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="tr">TR</option>
              <option value="en">EN</option>
              <option value="ru">RU</option>
              <option value="de">DE</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setIsDashboardOpen((prev) => !prev)}
            title={L.dashboard}
            aria-label={L.dashboard}
            style={isDashboardOpen ? activeStyle : undefined}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0 border transition-colors ${
              isDashboardOpen
                ? "shadow-2xs"
                : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-[#E5E0D5]"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          {!isViewer && (
            <button
              type="button"
              onClick={onOpenCreateProject}
              title={L.newProject}
              aria-label={L.newProject}
              style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
              className="px-2.5 py-1 hover:opacity-90 rounded-lg flex items-center gap-1 text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" style={{ color: "var(--panel-accent, #D8B46A)" }} />
              <span>{L.newProject}</span>
            </button>
          )}
        </div>
      </div>

      {isDashboardOpen && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
            <div className="text-[10px] text-slate-600 font-medium">Aktif Proje</div>
            <div className="text-sm font-semibold text-slate-950 font-mono tabular-nums truncate">
              {activeProjectDetail ? activeProjectDetail.name : `${projects.length} Proje`}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              Toplam {projects.length} Proje Klasörü
            </div>
          </div>

          <div className="bg-emerald-50/70 rounded-lg px-2.5 py-1.5 border border-emerald-200">
            <div className="text-[10px] text-emerald-800 font-medium">Bağımsız Bölümler</div>
            <div className="text-sm font-semibold text-emerald-900 font-mono tabular-nums">
              {selectedProjectUnits.filter((u) => u.status === "available").length} Müsait{" "}
              <span className="text-xs text-slate-600 font-normal">
                / {selectedProjectUnits.length} Kapı No
              </span>
            </div>
            <div className="text-[10px] text-emerald-800 truncate">
              {
                selectedProjectUnits.filter(
                  (u) => u.status === "optioned" || u.status === "negotiation"
                ).length
              }{" "}
              Opsiyon · {selectedProjectUnits.filter((u) => u.status === "sold").length} Satıldı
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
            <div className="text-[10px] text-slate-700 font-medium">Medya & Teknik Paftalar</div>
            <div className="text-sm font-semibold text-slate-950 font-mono tabular-nums">
              {(activeProjectDetail?.media_vault || []).length} Dosya
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {projectPropertyTypesCount} Mülk Tipi · {selectedProjectCommonAreaMediaCount} Ortak
              Medya
            </div>
          </div>

          <div className="bg-[#FAF8F4] rounded-lg px-2.5 py-1.5 border border-[#E5D5B5]">
            <div className="text-[10px] text-[#7A5B22] font-medium">Başlangıç & Ödeme Planı</div>
            <div className="text-sm font-semibold text-slate-950 font-mono tabular-nums">
              {formatGbp(activeProjectDetail?.starting_price || 0)}
            </div>
            <div className="text-[10px] text-slate-600 truncate">
              %{activeProjectDetail?.payment_plan?.down_payment_percent || 35} Peşin ·{" "}
              {activeProjectDetail?.payment_plan?.installment_months || 36} Ay %0 Taksit
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
