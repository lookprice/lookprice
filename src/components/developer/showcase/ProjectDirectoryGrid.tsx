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
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
            style={
              isSelected
                ? { borderColor: "var(--panel-primary, #101926)" }
                : undefined
            }
            className={`rounded-xl border transition-all overflow-hidden flex flex-col justify-between bg-white ${
              isSelected
                ? "ring-2 ring-black/10 text-slate-950 shadow-sm"
                : "border-stone-200 hover:border-stone-300 text-slate-900"
            }`}
          >
            <div>
              <div
                onClick={() => onSelectSingleProject(proj)}
                className="relative h-32 w-full overflow-hidden bg-stone-100 cursor-pointer group"
              >
                <img
                  src={resolveDisplayImageUrl(
                    proj.cover_image,
                    "/assets/images/atoll_hero_render.jpg"
                  )}
                  alt={proj.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                  <span className="px-2 py-0.5 rounded bg-white/95 text-slate-950 font-mono text-[10px] font-semibold border border-stone-200 truncate">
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
                      <MapPin className="w-3 h-3 text-[#D8B46A] shrink-0" />
                      <span className="truncate">
                        {proj.sub_region} · Teslim: {proj.completion_date}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#D8B46A] shrink-0 ml-1">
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

            <div className="px-2.5 py-2 border-t border-stone-200 bg-[#FAF8F4] flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-600 font-medium truncate">
                {fileCount} Medya · {proj.total_units || 0} Ünite
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectSingleProject(proj)}
                  title={`Proje Medya & Tipleri Aç (${fileCount})`}
                  aria-label={`Proje Medya & Tipleri Aç (${fileCount})`}
                  style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                  className="w-8 h-8 hover:opacity-90 text-white rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
                >
                  <FolderOpen className="w-3.5 h-3.5" style={{ color: "var(--panel-accent, #D8B46A)" }} />
                </button>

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
                  title={isEditingThisProject ? "Düzenlemeyi Kapat" : "Projeyi Düzenle"}
                  aria-label={isEditingThisProject ? "Düzenlemeyi Kapat" : "Projeyi Düzenle"}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border transition-colors ${
                    isEditingThisProject
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white hover:bg-stone-100 text-slate-800 border-stone-300"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" style={{ color: isEditingThisProject ? "#D8B46A" : "var(--panel-accent, #8A6829)" }} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
