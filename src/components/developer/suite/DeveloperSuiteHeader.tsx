import React, { useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Calendar,
  FolderOpen,
  Globe,
  Grid,
  Handshake,
  Plus,
  Presentation,
  ShieldCheck,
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
    dataRoom: string;
    compare: string;
    events: string;
    brochure: string;
    dashboard: string;
    newProject: string;
  }
> = {
  tr: {
    project: "Proje:",
    allProjects: "Tüm Projeler",
    portfolio: "Portföy",
    b2bAgencies: "Acenteler & Sözleşme",
    dataRoom: "B2B Veri Odası",
    compare: "Karşılaştır",
    events: "Etkinlikler",
    brochure: "Sunum Broşürü",
    dashboard: "Özet",
    newProject: "Yeni Proje",
  },
  en: {
    project: "Project:",
    allProjects: "All Projects",
    portfolio: "Portfolio",
    b2bAgencies: "Agencies & Contracts",
    dataRoom: "B2B Data Room",
    compare: "Compare",
    events: "Events",
    brochure: "Pitch Brochure",
    dashboard: "KPIs",
    newProject: "New Project",
  },
  ru: {
    project: "Проект:",
    allProjects: "Все проекты",
    portfolio: "Портфель",
    b2bAgencies: "Агентства и договоры",
    dataRoom: "B2B База данных",
    compare: "Сравнение",
    events: "События",
    brochure: "Презентация",
    dashboard: "Сводка",
    newProject: "Новый проект",
  },
  de: {
    project: "Projekt:",
    allProjects: "Alle Projekte",
    portfolio: "Portfolio",
    b2bAgencies: "Agenturen & Verträge",
    dataRoom: "B2B Datenraum",
    compare: "Vergleich",
    events: "Events",
    brochure: "Präsentation",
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
  isDashboardOpen: boolean;
  setIsDashboardOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedProjectUnits: any[];
  projectPropertyTypesCount: number;
  selectedProjectCommonAreaMediaCount: number;
  isProjectFormOpen: boolean;
  editingProjectId: number | null;
  onSelectProject: (project: any) => void;
  onOpenCreateProject: () => void;
  renderProjectEditForm: (titleLabel: string) => React.ReactNode;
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
  isDashboardOpen,
  setIsDashboardOpen,
  selectedProjectUnits,
  projectPropertyTypesCount,
  selectedProjectCommonAreaMediaCount,
  isProjectFormOpen,
  editingProjectId,
  onSelectProject,
  onOpenCreateProject,
  renderProjectEditForm,
}) => {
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

  return (
    <div className="bg-white text-slate-900 rounded-xl p-2.5 border border-slate-200 shadow-2xs space-y-2">
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          {onBackToPortfolio && (
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium border border-slate-300 cursor-pointer shrink-0 whitespace-nowrap"
            >
              ← Geri
            </button>
          )}

          <h2 className="text-sm font-semibold tracking-tight text-slate-950 whitespace-nowrap pr-1.5 border-r border-slate-200">
            {companyDisplayName}
          </h2>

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
              className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-medium outline-none cursor-pointer"
            >
              {projects.map((p, idx) => (
                <option key={p.id} value={p.id} className="bg-white text-slate-900">
                  {idx + 1}. {p.name} ({p.available_units} Müsait)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("showcase");
              setProjectViewMode((prev) => (prev === "grid" ? "single" : "grid"));
            }}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              activeTab === "showcase" && projectViewMode === "grid"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>
              {L.allProjects} ({projects.length})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("showcase");
              setProjectViewMode("single");
            }}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              (activeTab === "showcase" && projectViewMode === "single") ||
              activeTab === "inventory"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{L.portfolio}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("leads_contracts")}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              activeTab === "leads_contracts"
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-200"
            }`}
          >
            <Handshake className="w-3.5 h-3.5" />
            <span>
              {L.b2bAgencies} {agenciesCount > 0 ? `(${agenciesCount})` : ""}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("b2b_portal_preview")}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              activeTab === "b2b_portal_preview"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{L.dataRoom}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("compare")}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              activeTab === "compare"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{L.compare}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("events")}
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
              activeTab === "events"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {L.events} ({eventsCount})
            </span>
          </button>

          <a
            href="/sunum/atoll"
            target="_blank"
            rel="noreferrer"
            className="px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap border bg-[#101926] hover:bg-slate-800 text-[#D8B46A] border-[#101926]"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{L.brochure}</span>
          </a>

          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-1.5 py-0.5">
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
            className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 border transition-colors ${
              isDashboardOpen
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{L.dashboard}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateProject}
            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{L.newProject}</span>
          </button>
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

          <div className="bg-indigo-50/70 rounded-lg px-2.5 py-1.5 border border-indigo-200">
            <div className="text-[10px] text-indigo-900 font-medium">Başlangıç & Ödeme Planı</div>
            <div className="text-sm font-semibold text-indigo-950 font-mono tabular-nums">
              {formatGbp(activeProjectDetail?.starting_price || 0)}
            </div>
            <div className="text-[10px] text-indigo-800 truncate">
              %{activeProjectDetail?.payment_plan?.down_payment_percent || 35} Peşin ·{" "}
              {activeProjectDetail?.payment_plan?.installment_months || 36} Ay %0 Taksit
            </div>
          </div>
        </div>
      )}

      {isProjectFormOpen && !editingProjectId && renderProjectEditForm("Yeni Proje Klasörü Tanımla")}
    </div>
  );
};
