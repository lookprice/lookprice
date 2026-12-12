import React from "react";
import { Edit3, FolderOpen, MapPin } from "lucide-react";
import { formatGbp, resolveDisplayImageUrl } from "../developerProjectUtils";

interface ProjectDirectoryGridProps {
  projects: any[];
  activeProjectDetail: any;
  isProjectFormOpen: boolean;
  setIsProjectFormOpen: (v: boolean) => void;
  editingProjectId: number | null;
  setEditingProjectId: (v: number | null) => void;
  onSelectSingleProject: (proj: any, openSingleView?: boolean) => void;
  onOpenEditProject: (proj: any) => void;
  renderProjectEditForm: (titleLabel: string) => React.ReactNode;
}

export const ProjectDirectoryGrid: React.FC<ProjectDirectoryGridProps> = ({
  projects,
  activeProjectDetail,
  isProjectFormOpen,
  setIsProjectFormOpen,
  editingProjectId,
  setEditingProjectId,
  onSelectSingleProject,
  onOpenEditProject,
  renderProjectEditForm,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {projects.map((proj) => {
        const isSelected = Number(activeProjectDetail?.id) === Number(proj.id);
        const isEditingThisProject =
          isProjectFormOpen && Number(editingProjectId) === Number(proj.id);
        const soldPct = Math.round(
          ((proj.sold_units || 0) / Math.max(1, proj.total_units || 1)) * 100
        );
        const fileCount = Array.isArray(proj.media_vault) ? proj.media_vault.length : 0;

        return (
          <div
            key={proj.id}
            className={`rounded-xl border transition-all overflow-hidden flex flex-col justify-between ${
              isSelected
                ? "border-indigo-600 ring-2 ring-indigo-600/20 bg-white text-slate-950 shadow-sm"
                : "border-slate-200 bg-white hover:border-slate-300 text-slate-900"
            } ${isEditingThisProject ? "sm:col-span-2 lg:col-span-3" : ""}`}
          >
            <div>
              <div
                onClick={() => onSelectSingleProject(proj)}
                className="relative h-28 w-full overflow-hidden bg-slate-100 cursor-pointer"
              >
                <img
                  src={resolveDisplayImageUrl(
                    proj.cover_image,
                    "/assets/images/cyprus_sunlit_resort_hero_1794578840052.jpg"
                  )}
                  alt={proj.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                  <span className="px-2 py-0.5 rounded bg-white/95 text-slate-950 font-mono text-[10px] font-semibold border border-slate-200 truncate">
                    {proj.folder_prefix || proj.name}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500 text-slate-950 shrink-0">
                    İnşaat %{proj.construction_progress}
                  </span>
                </div>
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white leading-tight truncate">
                      {proj.name}
                    </h3>
                    <p className="text-[11px] text-slate-200 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="truncate">
                        {proj.sub_region} · Teslim: {proj.completion_date}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-amber-300 shrink-0 ml-1">
                    {formatGbp(proj.starting_price)}+
                  </span>
                </div>
              </div>

              <div className="p-2.5 space-y-1.5">
                <p className="text-[11px] text-slate-600 line-clamp-1">{proj.concept_tagline}</p>
                <div className="flex justify-between text-[10px] font-medium">
                  <span className="text-emerald-800">{proj.available_units} Müsait</span>
                  <span className="text-amber-800">{proj.optioned_units} Opsiyon</span>
                  <span className="text-slate-600">%{soldPct} Satıldı</span>
                </div>
              </div>
            </div>

            <div className="px-2.5 py-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onSelectSingleProject(proj)}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3 h-3" />
                <span>Proje Medya & Tipleri Aç ({fileCount})</span>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEditingThisProject) {
                      setIsProjectFormOpen(false);
                      setEditingProjectId(null);
                    } else {
                      onOpenEditProject(proj);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap border ${
                    isEditingThisProject
                      ? "bg-indigo-950 text-white border-indigo-950"
                      : "bg-white hover:bg-slate-100 text-slate-800 border-slate-300"
                  }`}
                >
                  <Edit3 className="w-3 h-3 text-indigo-600" />
                  <span>{isEditingThisProject ? "Düzenlemeyi Kapat" : "Düzenle"}</span>
                </button>
              </div>
            </div>

            {isEditingThisProject && (
              <div className="p-2.5 bg-indigo-50/60 border-t-2 border-indigo-400">
                {renderProjectEditForm(`Projeyi Düzenle: ${proj.name}`)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
