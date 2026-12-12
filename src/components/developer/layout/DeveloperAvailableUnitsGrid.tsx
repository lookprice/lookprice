import React, { useMemo, useState } from "react";
import { Building2, Eye, MapPin, MessageCircle, RotateCcw } from "lucide-react";
import {
  DeveloperCustomColors,
  DeveloperThemeMeta,
  DisplayCurrency,
  formatGbp,
  formatInSelectedCurrency,
  getFallbackVisualForProject,
  getMasterplanGalleryForProject,
  resolveSelectedUnitVisuals
} from "./developerThemesAndHelpers";
import {
  DEVELOPER_WEBSITE_COPY_I18N,
  translateBlockName,
  translateFloorLevel,
  translateUnitType,
  translateViewDirection,
  WebLang
} from "./developerWebsiteI18n";

interface DeveloperAvailableUnitsGridProps {
  companyName: string;
  theme: DeveloperThemeMeta;
  customColors?: DeveloperCustomColors;
  webLang?: WebLang;
  projects: any[];
  units: any[];
  displayCurrency: DisplayCurrency;
  onChangeDisplayCurrency: (val: DisplayCurrency) => void;
  selectedUnitId?: number | null;
  onSelectPortfolioUnit: (proj: any, unit: any) => void;
  onWhatsAppDirect: (customText?: string) => void;
}

export const DeveloperAvailableUnitsGrid: React.FC<DeveloperAvailableUnitsGridProps> = ({
  companyName,
  theme,
  customColors,
  webLang = "tr",
  projects,
  units,
  displayCurrency,
  onChangeDisplayCurrency,
  selectedUnitId,
  onSelectPortfolioUnit,
  onWhatsAppDirect
}) => {
  const I18N = DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr;
  const AS = I18N.availableShowcase;
  const INV = I18N.inventory;

  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const projectMap = useMemo(() => {
    const map = new Map<number, { proj: any; idx: number }>();
    projects.forEach((p, idx) => {
      map.set(Number(p.id), { proj: p, idx });
    });
    return map;
  }, [projects]);

  const allAvailableUnits = useMemo(() => {
    return units
      .filter((u) => String(u?.status || "").toLowerCase() === "available")
      .map((u) => {
        const entry = projectMap.get(Number(u.project_id));
        return {
          unit: u,
          project: entry?.proj || null,
          projectIdx: entry?.idx ?? 0
        };
      })
      .filter((item) => Boolean(item.project));
  }, [units, projectMap]);

  const regionOptions = useMemo(() => {
    const set = new Set<string>();
    allAvailableUnits.forEach(({ project }) => {
      if (project?.sub_region) set.add(String(project.sub_region));
    });
    return Array.from(set);
  }, [allAvailableUnits]);

  const typeOptions = useMemo(() => {
    const set = new Set<string>();
    allAvailableUnits.forEach(({ unit }) => {
      if (unit?.unit_type) set.add(String(unit.unit_type));
    });
    return Array.from(set);
  }, [allAvailableUnits]);

  const filteredItems = useMemo(() => {
    return allAvailableUnits.filter(({ project, unit }) => {
      if (projectFilter !== "all" && String(project.id) !== projectFilter) return false;
      if (regionFilter !== "all" && String(project.sub_region || "") !== regionFilter) return false;
      if (typeFilter !== "all" && String(unit.unit_type || "") !== typeFilter) return false;
      return true;
    });
  }, [allAvailableUnits, projectFilter, regionFilter, typeFilter]);

  const hasActiveFilter = projectFilter !== "all" || regionFilter !== "all" || typeFilter !== "all";

  if (allAvailableUnits.length === 0) return null;

  return (
    <section
      id="portfolio-available-units"
      className="max-w-7xl mx-auto px-6 lg:px-12 pt-14 pb-6 space-y-6 scroll-mt-24"
    >
      {/* Header & RestateLP-Style Filter Controls */}
      <div
        className={`flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b pb-5 ${theme.borderClass}`}
        style={customColors ? { borderColor: `${customColors.muted_color}30` } : undefined}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${theme.accentText}`}
              style={customColors ? { color: customColors.accent_color } : undefined}
            >
              {AS.eyebrow}
            </span>
            <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              · {AS.countBadge(filteredItems.length)}
            </span>
          </div>
          <h2
            className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}
            style={customColors ? { color: customColors.heading_color } : undefined}
          >
            {AS.heading}
          </h2>
          <p className={`text-xs sm:text-sm max-w-2xl ${theme.textSecondary}`}>
            {AS.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label={AS.allProjects}
            className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
          >
            <option value="all">{AS.allProjects} ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label={AS.allRegions}
            className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
          >
            <option value="all">{AS.allRegions}</option>
            {regionOptions.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={AS.allTypes}
            className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
          >
            <option value="all">{AS.allTypes}</option>
            {typeOptions.map((ut) => (
              <option key={ut} value={ut}>
                {translateUnitType(ut, webLang)}
              </option>
            ))}
          </select>

          <select
            value={displayCurrency}
            onChange={(e) => onChangeDisplayCurrency(e.target.value as DisplayCurrency)}
            aria-label={INV.currencyTitle}
            title={INV.currencyTitle}
            className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
          >
            <option value="GBP">GBP (£)</option>
            <option value="EUR">EUR (€)</option>
            <option value="USD">USD ($)</option>
            <option value="TRY">TRY (₺)</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setProjectFilter("all");
                setRegionFilter("all");
                setTypeFilter("all");
              }}
              title={AS.resetFilters}
              aria-label={AS.resetFilters}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors hover:border-[#C5A059] ${theme.surfaceBg} ${theme.borderClass} ${theme.textPrimary}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* RestateLP-Style Responsive Available Property Grid */}
      {filteredItems.length === 0 ? (
        <div
          className={`rounded-2xl border p-10 text-center space-y-3 ${theme.cardBg} ${theme.borderClass}`}
        >
          <p className={`text-sm ${theme.textSecondary}`}>{AS.emptyText}</p>
          <button
            type="button"
            onClick={() => {
              setProjectFilter("all");
              setRegionFilter("all");
              setTypeFilter("all");
            }}
            title={AS.resetFilters}
            aria-label={AS.resetFilters}
            className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center cursor-pointer ${theme.accentBg}`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map(({ project, unit, projectIdx }) => {
            const mpGallery = getMasterplanGalleryForProject(project, projectIdx);
            const visuals = resolveSelectedUnitVisuals(project, mpGallery, unit, webLang);
            const fallbackUrl =
              mpGallery[0]?.url || getFallbackVisualForProject(projectIdx);
            const cardThumb =
              (visuals.exterior.syncedCount > 0 && visuals.exterior.items[0]?.url) ||
              (visuals.interior.syncedCount > 0 && visuals.interior.items[0]?.url) ||
              (visuals.floorplan.syncedCount > 0 && visuals.floorplan.items[0]?.url) ||
              fallbackUrl;

            const isSelected = Number(selectedUnitId) === Number(unit.id);
            const locType = translateUnitType(unit.unit_type, webLang);
            const locBlock = translateBlockName(unit.block_name, webLang);
            const locFloor = translateFloorLevel(unit.floor_level, webLang);
            const locView = translateViewDirection(unit.view_direction, webLang);

            return (
              <div
                key={`${project.id}_${unit.id}`}
                onClick={() => onSelectPortfolioUnit(project, unit)}
                className={`group rounded-2xl overflow-hidden border cursor-pointer flex flex-col justify-between transition-all duration-300 ${
                  theme.cardBg
                } ${
                  isSelected
                    ? "ring-2 ring-[#C5A059] border-[#C5A059] shadow-lg"
                    : `${theme.borderClass} hover:border-[#C5A059] hover:shadow-lg`
                }`}
                style={
                  customColors
                    ? {
                        backgroundColor: customColors.card_bg,
                        borderColor: isSelected
                          ? customColors.accent_color
                          : `${customColors.muted_color}30`
                      }
                    : undefined
                }
              >
                <div>
                  {/* 16:11 Thumbnail */}
                  <div className="relative aspect-[16/11] w-full overflow-hidden bg-stone-200">
                    <img
                      src={cardThumb}
                      alt={`${project.name} ${unit.unit_number}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        if (target.src !== fallbackUrl) {
                          target.src = fallbackUrl;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600/95 text-white text-[10px] font-bold tracking-wider uppercase shadow-sm">
                        {AS.availableBadge}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 text-amber-200 font-mono text-[11px] font-bold shadow-sm">
                        {unit.unit_number}
                      </span>
                    </div>
                    <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px]">
                      <span className="font-medium truncate flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-amber-300 shrink-0" />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <span className="font-mono text-[10px] opacity-90 shrink-0">
                        %{project.payment_plan?.down_payment_percent || 35}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2">
                    <div className="space-y-0.5">
                      <div className={`text-[11px] font-medium truncate flex items-center gap-1 ${theme.textMuted}`}>
                        <MapPin className="w-3 h-3 text-[#C5A059] shrink-0" />
                        <span className="truncate">{project.sub_region || project.region}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{locBlock}</span>
                      </div>
                      <h3
                        className={`text-sm sm:text-base font-semibold truncate ${theme.headingFontClass}`}
                        style={customColors ? { color: customColors.heading_color } : undefined}
                      >
                        {locType}
                      </h3>
                    </div>

                    <div className={`text-[11px] truncate ${theme.textSecondary}`}>
                      {locFloor} · {locView}
                    </div>
                  </div>
                </div>

                {/* Footer Price & Icon-Only Actions */}
                <div
                  className={`px-4 py-3 border-t flex items-center justify-between gap-2 ${theme.borderClass}`}
                  style={customColors ? { borderColor: `${customColors.muted_color}25` } : undefined}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-sm sm:text-base font-bold tabular-nums">
                      {displayCurrency === "GBP"
                        ? formatGbp(unit.price)
                        : formatInSelectedCurrency(unit.price, displayCurrency)}
                    </div>
                    <div className={`text-[10px] font-mono tabular-nums ${theme.textMuted}`}>
                      {unit.gross_sqm} m² {INV.grossShort}
                      {unit.terrace_sqm ? ` · +${unit.terrace_sqm} m²` : ""}
                      {displayCurrency !== "GBP" ? ` · ${formatGbp(unit.price)}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onWhatsAppDirect(
                          webLang === "en"
                            ? `Hello ${companyName}, I would like full details, floorplan, and offer for ${project.name} unit ${unit.unit_number} (${locType}, ${unit.gross_sqm} m², ${formatGbp(unit.price)}).`
                            : webLang === "ru"
                            ? `Здравствуйте, ${companyName}! Прошу прислать детали, планировку и расчёт по объекту ${project.name} — ${unit.unit_number} (${locType}, ${unit.gross_sqm} м², ${formatGbp(unit.price)}).`
                            : `Merhaba ${companyName}, ${project.name} projesindeki ${unit.unit_number} (${unit.unit_type}, ${unit.gross_sqm} m², ${formatGbp(unit.price)}) bağımsız bölümü için kat planı ve resmi teklif talep ediyorum.`
                        );
                      }}
                      title={AS.waBtnTitle}
                      aria-label={AS.waBtnTitle}
                      className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPortfolioUnit(project, unit);
                      }}
                      title={AS.inspectBtnTitle}
                      aria-label={AS.inspectBtnTitle}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                        isSelected ? "bg-[#C5A059] text-slate-950" : theme.accentBg
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
