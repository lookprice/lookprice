import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Play
} from "lucide-react";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  computeAdaptivePortfolioPinPositions,
  resolveProjectCoordinates
} from "./developerMapHelpers";
import {
  getYouTubeThumbnailUrl,
  isRenderableImageUrl,
  isYouTubeUrl,
  printUnitTypeDossierPdf,
  resolveDisplayImageUrl
} from "../developerProjectUtils";
import { resolveTechnicalSectionsForProject } from "../developerTechnicalSpecs";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperThemeMeta,
  formatGbp,
  getFallbackVisualForProject,
  getMasterplanGalleryForProject,
  LEGACY_MALDIVES_LOGO_ID,
  MasterplanGalleryItem,
  masterplanAerialSunlitAsset
} from "./developerThemesAndHelpers";
import { SketchMorphMode } from "./SketchToRealityImage";
import {
  DEVELOPER_WEBSITE_COPY_I18N,
  translateMediaLabel,
  translateUnitType,
  WebLang
} from "./developerWebsiteI18n";

interface DeveloperMasterplanSectionProps {
  companyName: string;
  theme: DeveloperThemeMeta;
  webLang?: WebLang;
  customColors?: DeveloperCustomColors;
  customCopy?: DeveloperCustomCopy;
  sketchCardMorphEnabled?: boolean;
  sketchMorphMode?: SketchMorphMode;
  sketchMorphDuration?: number;
  cardInteractiveClass: string;
  loading: boolean;
  projects: any[];
  filteredProjects: any[];
  regions: string[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  activeProject: any;
  projectUnits?: any[];
  activeCompany?: any;
  activeProjectMasterplanGallery: MasterplanGalleryItem[];
  masterplanSlideIndex: number;
  onChangeMasterplanSlideIndex: React.Dispatch<React.SetStateAction<number>>;
  locationDistances: Array<{ label: string; distance: string }>;
  onSelectProject: (proj: any, shouldScrollToDossier?: boolean) => void;
  onOpenMediaModal: (payload: any, galleryIndex?: number) => void;
  onWhatsAppDirect: (customText?: string) => void;
}

export const DeveloperMasterplanSection: React.FC<DeveloperMasterplanSectionProps> = ({
  companyName,
  theme,
  webLang = "tr",
  customColors,
  customCopy,
  sketchCardMorphEnabled: _sketchCardMorphEnabled = false,
  sketchMorphMode: _sketchMorphMode = "dual_image",
  sketchMorphDuration: _sketchMorphDuration = 4.5,
  cardInteractiveClass,
  loading,
  projects,
  filteredProjects,
  regions,
  selectedRegion,
  onSelectRegion,
  activeProject,
  projectUnits = [],
  activeCompany,
  activeProjectMasterplanGallery,
  masterplanSlideIndex,
  onChangeMasterplanSlideIndex,
  locationDistances,
  onSelectProject,
  onOpenMediaModal,
  onWhatsAppDirect
}) => {
  const I18N = DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr;
  const P = I18N.portfolio;
  const [showPortfolioMap, setShowPortfolioMap] = useState(true);
  const [docUnitFilter, setDocUnitFilter] = useState<string>("all");
  const [specExpandedState, setSpecExpandedState] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    setDocUnitFilter("all");
  }, [activeProject?.id]);

  const techSections = useMemo(
    () => (activeProject ? resolveTechnicalSectionsForProject(activeProject) : []),
    [activeProject]
  );

  const areAllSpecsOpen = useMemo(
    () => techSections.every((s) => specExpandedState[s.code] !== false),
    [techSections, specExpandedState]
  );

  const toggleAllTechSpecs = () => {
    const nextOpen = !areAllSpecsOpen;
    const nextMap: Record<string, boolean> = {};
    techSections.forEach((s) => {
      nextMap[s.code] = nextOpen;
    });
    setSpecExpandedState(nextMap);
  };

  const docFilterOptions = useMemo(() => {
    const docs: any[] = Array.isArray(activeProject?.media_vault) ? activeProject.media_vault : [];
    const seen = new Set<string>();
    let hasGeneral = false;
    docs.forEach((d) => {
      const m = String(d?.unit_type_match || "").trim();
      if (!m || m === "__common_area__") {
        hasGeneral = true;
      } else {
        seen.add(m);
      }
    });
    const out: Array<{ value: string; label: string }> = [{ value: "all", label: P.allDocUnits }];
    if (hasGeneral) {
      out.push({ value: "__common_area__", label: P.generalProjectDoc });
    }
    Array.from(seen).forEach((ut) => {
      out.push({ value: ut, label: translateUnitType(ut, webLang) });
    });
    return out;
  }, [activeProject?.media_vault, P.allDocUnits, P.generalProjectDoc, webLang]);

  const triggerDocPdfDossier = (doc: any) => {
    if (!activeProject) return;
    const unitMatch = String(doc?.unit_type_match || "").trim();
    const isSpecific = Boolean(unitMatch && unitMatch !== "__common_area__");
    const matchingUnits = isSpecific
      ? projectUnits.filter(
          (u: any) =>
            String(u?.unit_type || "").trim().toLowerCase() === unitMatch.toLowerCase()
        )
      : projectUnits;
    printUnitTypeDossierPdf({
      project: activeProject,
      docName: translateMediaLabel(doc?.name, webLang),
      unitType: isSpecific ? translateUnitType(unitMatch, webLang) : undefined,
      grossSqm: Number(doc?.gross_sqm) || undefined,
      netSqm: Number(doc?.net_sqm) || undefined,
      terraceSqm: Number(doc?.terrace_sqm) || undefined,
      floorplanUrl: doc?.url,
      matchingUnits,
      companyDisplayName: companyName,
      activeCompany,
      webLang
    });
  };
  const adaptivePinsByProjectId = useMemo(
    () => computeAdaptivePortfolioPinPositions(filteredProjects),
    [filteredProjects]
  );

  const activeCoords = activeProject ? resolveProjectCoordinates(activeProject) : null;
  const activeMapEmbedUrl = activeCoords
    ? buildGoogleMapsEmbedUrl(
        activeCoords.lat,
        activeCoords.lng,
        activeProject?.name,
        activeProject?.map_embed_url
      )
    : "";
  const activeDirectionsUrl = activeCoords
    ? buildGoogleMapsDirectionsUrl(activeCoords.lat, activeCoords.lng)
    : "";

  return (
    <section id="masterplan-portfolio" className="max-w-7xl mx-auto px-6 lg:px-12 py-16 space-y-10">
      <div
        className={`flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6 ${theme.borderClass}`}
        style={customColors ? { borderColor: `${customColors.muted_color}30` } : undefined}
      >
        <div className="space-y-1.5">
          <div
            className={`text-xs font-semibold tracking-wider uppercase ${theme.accentText}`}
            style={customColors ? { color: customColors.accent_color } : undefined}
          >
            {customCopy?.portfolio_eyebrow || I18N.defaults.portfolio_eyebrow}
          </div>
          <h2
            className={`text-2xl lg:text-4xl font-semibold ${theme.headingFontClass}`}
            style={customColors ? { color: customColors.heading_color } : undefined}
          >
            {customCopy?.portfolio_heading || I18N.defaults.portfolio_heading}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label
            className={`text-xs font-medium ${theme.textMuted}`}
            style={customColors ? { color: customColors.muted_color } : undefined}
          >
            {P.regionLabel}
          </label>
          <select
            value={selectedRegion}
            onChange={e => onSelectRegion(e.target.value)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
            style={
              customColors
                ? {
                    backgroundColor: customColors.card_bg,
                    color: customColors.heading_color,
                    borderColor: `${customColors.muted_color}35`
                  }
                : undefined
            }
          >
            <option value="all">{P.allRegions} ({projects.length})</option>
            {regions.map(reg => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(sk => (
            <div key={sk} className={`rounded-2xl border h-80 animate-pulse ${theme.cardBg} ${theme.borderClass}`} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((proj, idx) => {
            const isSelected = Number(proj.id) === Number(activeProject?.id);
            const chapterNum = String(idx + 1).padStart(2, "0");
            const fallbackSrc = getFallbackVisualForProject(idx);
            const projGallery = getMasterplanGalleryForProject(proj, idx);
            const cardCoverUrl = projGallery[0]?.url || fallbackSrc;
            return (
              <div
                key={proj.id}
                onClick={() => onSelectProject(proj, true)}
                className={`group overflow-hidden border rounded-2xl cursor-pointer flex flex-col justify-between ${
                  theme.cardBg
                } ${cardInteractiveClass} ${
                  isSelected
                    ? "ring-2 ring-[#C5A059] border-[#C5A059]"
                    : `${theme.borderClass} hover:border-[#C5A059]/70`
                }`}
                style={
                  customColors
                    ? {
                        backgroundColor: customColors.card_bg,
                        borderColor: isSelected ? customColors.accent_color : `${customColors.muted_color}30`
                      }
                    : undefined
                }
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden bg-stone-200">
                    <img
                      src={cardCoverUrl}
                      alt={proj.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        if (target.src !== fallbackSrc) {
                          target.src = fallbackSrc;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                    <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-xs text-white font-mono">
                      <span className="font-semibold text-amber-200">{chapterNum}. {P.projectLabel}</span>
                      <span className="bg-slate-950/65 backdrop-blur-xs px-2 py-0.5 rounded text-[11px]">
                        {P.constructionLabel} %{proj.construction_progress}
                      </span>
                    </div>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between text-white gap-2">
                      <div>
                        <div className="text-[11px] text-white/85">{proj.sub_region}</div>
                        <h3 className={`text-lg font-semibold leading-tight ${theme.headingFontClass}`}>
                          {proj.name}
                        </h3>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-[10px] text-white/80">{P.startingLabel}</div>
                        <div className="text-sm font-semibold text-amber-300 tabular-nums">
                          {formatGbp(proj.starting_price)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${theme.textMuted}`}>
                      <span>{P.deliveryLabel}: {proj.completion_date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.available_units} {P.availableSuffix}</span>
                      <span aria-hidden="true">·</span>
                      <span>%{proj.payment_plan?.down_payment_percent || 35} {P.downPaymentSuffix}</span>
                    </div>

                    <p className={`text-xs leading-relaxed line-clamp-2 ${theme.textSecondary}`}>
                      {proj.concept_tagline || proj.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`px-5 py-3 border-t ${theme.borderClass} flex items-center justify-between text-xs font-medium`}
                >
                  <span className={isSelected ? `${theme.accentText} font-semibold` : theme.textSecondary}>
                    {isSelected ? P.activeMasterplan : P.inspectPlan}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs">
                    <span>{isSelected ? P.openInShowcase : P.inspectShort}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Portfolio-Wide Coastal Location Map */}
      {!loading && filteredProjects.length > 0 && activeProject && activeCoords && (
        <div
          id="portfolio-location-map"
          className={`rounded-2xl border overflow-hidden shadow-sm ${theme.cardBg} ${theme.borderClass}`}
          style={
            customColors
              ? {
                  backgroundColor: customColors.card_bg,
                  borderColor: `${customColors.muted_color}30`
                }
              : undefined
          }
        >
          <div
            className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.borderClass}`}
            style={customColors ? { borderColor: `${customColors.muted_color}25` } : undefined}
          >
            <div>
              <div
                className={`text-[11px] font-semibold tracking-wider uppercase flex items-center gap-1.5 ${theme.accentText}`}
                style={customColors ? { color: customColors.accent_color } : undefined}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{P.mapSectionEyebrow}</span>
              </div>
              <h3
                className={`text-lg sm:text-xl font-semibold mt-0.5 ${theme.headingFontClass}`}
                style={customColors ? { color: customColors.heading_color } : undefined}
              >
                {P.mapSectionTitle}
              </h3>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>{P.mapSectionSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPortfolioMap((p) => !p)}
              title={showPortfolioMap ? P.hideMapBtn : P.showMapBtn}
              aria-label={showPortfolioMap ? P.hideMapBtn : P.showMapBtn}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 transition-colors hover:border-[#C5A059] ${theme.surfaceBg} ${theme.borderClass}`}
            >
              {showPortfolioMap ? <EyeOff className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
            </button>
          </div>

          {showPortfolioMap && (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left 5 cols: Spacious Adaptive North Cyprus Coastal Pin Locator & Selector */}
              <div
                className={`lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r space-y-4 ${theme.surfaceBg} ${theme.borderClass}`}
                style={customColors ? { borderColor: `${customColors.muted_color}25` } : undefined}
              >
                {/* Coastal Pin Locator Plot — Spacious & Collision-Free */}
                <div className="relative h-64 sm:h-72 rounded-xl overflow-hidden border border-slate-700/70 bg-gradient-to-b from-[#0D2235] via-[#122D46] to-[#0A1826] text-white p-3.5">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
                      backgroundSize: "20px 20px"
                    }}
                  />
                  {/* Stylized North Cyprus Coastline + Besparmak Ridge SVG */}
                  <svg
                    viewBox="0 0 400 220"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0,78 Q62,56 125,68 T248,58 T340,66 L400,52 L400,220 L0,220 Z"
                      fill="#B8924A"
                      fillOpacity="0.16"
                      stroke="#E3C17A"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M0,128 Q90,110 190,122 T400,115"
                      fill="none"
                      stroke="#E3C17A"
                      strokeOpacity="0.28"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                  </svg>

                  {/* Top HUD */}
                  <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-white/80">
                    <span>{P.selectPinHint}</span>
                    <span className="text-[#E3C17A] font-semibold tracking-wider">KKTC · GIRNE COAST</span>
                  </div>

                  {/* Clean Circular Numbered Pins (No Overlapping Pills) */}
                  {filteredProjects.map((proj, pIdx) => {
                    const pos = adaptivePinsByProjectId[String(proj.id)] || { xPct: 50, yPct: 45 };
                    const isSelected = Number(proj.id) === Number(activeProject.id);
                    const pinNo = String(pIdx + 1).padStart(2, "0");
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onSelectProject(proj, false)}
                        style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                        title={`${pinNo}. ${proj.name} (${proj.sub_region}) · ${formatGbp(proj.starting_price)}+`}
                        aria-label={`${pinNo}. ${proj.name}`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 flex items-center justify-center rounded-full font-mono text-xs font-bold shadow-lg border ${
                          isSelected
                            ? "w-9 h-9 bg-[#C5A059] text-slate-950 border-white ring-4 ring-[#C5A059]/40 scale-115 z-30"
                            : "w-7 h-7 bg-white/95 text-slate-900 border-slate-900/20 hover:bg-[#E3C17A] hover:text-slate-950 hover:scale-110 z-20"
                        }`}
                      >
                        {pinNo}
                      </button>
                    );
                  })}

                  {/* Non-Blocking Docked Active Pin Info Bar */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 rounded-lg bg-slate-950/85 backdrop-blur-md border border-white/15 px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#C5A059] text-slate-950 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {String(
                          Math.max(0, filteredProjects.findIndex((p) => Number(p.id) === Number(activeProject.id))) + 1
                        ).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {activeProject.name}
                        </div>
                        <div className="text-[10px] text-slate-300 truncate">
                          {activeProject.sub_region} · {formatGbp(activeProject.starting_price)}+
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectProject(activeProject, true)}
                      title={P.inspectShort}
                      aria-label={P.inspectShort}
                      className="w-7 h-7 rounded-md bg-white/15 hover:bg-[#C5A059] text-white hover:text-slate-950 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Clickable Project Coordinates List */}
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {filteredProjects.map((proj, pIdx) => {
                    const pCoords = resolveProjectCoordinates(proj);
                    const isSelected = Number(proj.id) === Number(activeProject.id);
                    const pinNo = String(pIdx + 1).padStart(2, "0");
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onSelectProject(proj, false)}
                        className={`w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? "bg-[#101926] text-white border-[#C5A059] shadow-xs"
                            : `${theme.cardBg} ${theme.borderClass} hover:border-[#C5A059]/60`
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 ${
                              isSelected ? "bg-[#C5A059] text-slate-950" : "bg-stone-200 text-slate-800"
                            }`}
                          >
                            {pinNo}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{proj.name}</div>
                            <div
                              className={`text-[11px] truncate ${
                                isSelected ? "text-slate-300" : theme.textMuted
                              }`}
                            >
                              {proj.sub_region} · {formatGbp(proj.starting_price)}+
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono shrink-0 px-2 py-0.5 rounded tabular-nums ${
                            isSelected ? "bg-white/10 text-amber-200" : "bg-stone-100 text-slate-600"
                          }`}
                        >
                          {pCoords.lat.toFixed(3)}, {pCoords.lng.toFixed(3)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 7 cols: Live Embedded Google Map for Selected Project */}
              <div className="lg:col-span-7 flex flex-col justify-between bg-stone-100 min-h-[380px]">
                <div className="relative flex-1 min-h-[320px]">
                  <iframe
                    key={`${activeProject.id}_${activeCoords.lat}_${activeCoords.lng}`}
                    title={`${activeProject.name} Map`}
                    src={activeMapEmbedUrl}
                    className="w-full h-full min-h-[320px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <div className="px-5 py-3.5 bg-[#101926] text-white flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#E3C17A] font-medium flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {activeCoords.isExact ? P.exactCoordsLabel : P.regionCoordsLabel} ·{" "}
                        {activeCoords.lat.toFixed(4)}, {activeCoords.lng.toFixed(4)}
                      </span>
                    </div>
                    <div className="text-sm font-semibold truncate">
                      {activeProject.name} — {activeProject.sub_region}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectProject(activeProject, true)}
                      title={P.inspectShort}
                      aria-label={P.inspectShort}
                      className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <a
                      href={activeDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={P.directionsBtn}
                      aria-label={P.directionsBtn}
                      className="w-9 h-9 rounded-lg bg-[#C5A059] hover:bg-[#d3b06b] text-slate-950 flex items-center justify-center transition-colors"
                    >
                      <Navigation className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Selected Project Dossier + Konum & Masterplan Hakimiyeti */}
      {activeProject && (
        <div
          id="selected-project-dossier"
          className={`rounded-2xl border p-6 lg:p-8 space-y-6 scroll-mt-24 ${theme.cardBg} ${theme.borderClass} shadow-sm`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: Project Sunlit Architectural Visual + Multi-Image Masterplan Carousel + Progress + ROI */}
            <div className="lg:col-span-5 space-y-4">
              {(() => {
                const localizedGallery = activeProjectMasterplanGallery.map((mp) => ({
                  ...mp,
                  title: translateMediaLabel(mp.title, webLang),
                }));
                const mpCount = localizedGallery.length;
                const safeMpIdx = mpCount > 0 ? masterplanSlideIndex % mpCount : 0;
                const currentMpSlide =
                  localizedGallery[safeMpIdx] || {
                    title: `${activeProject.name} — ${P.mainMasterplanSuffix}`,
                    url: masterplanAerialSunlitAsset
                  };
                return (
                  <div className="space-y-2.5">
                    <div
                      onClick={() => {
                        onOpenMediaModal(
                          {
                            name: currentMpSlide.title,
                            category: activeProject.sub_region,
                            type: "photos",
                            cover: currentMpSlide.url,
                            gallery: localizedGallery,
                            projectName: activeProject.name
                          },
                          safeMpIdx
                        );
                      }}
                      className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-stone-200 cursor-pointer group"
                    >
                      <img
                        src={currentMpSlide.url}
                        alt={currentMpSlide.title}
                        referrerPolicy="no-referrer"
                        onError={e => {
                          (e.currentTarget as HTMLImageElement).src = masterplanAerialSunlitAsset;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {mpCount > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeMasterplanSlideIndex((prev) => (prev - 1 + mpCount) % mpCount);
                            }}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                            title={P.prevMasterplan}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeMasterplanSlideIndex((prev) => (prev + 1) % mpCount);
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                            title={P.nextMasterplan}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-slate-950/75 text-white font-mono text-[11px] font-medium">
                            {safeMpIdx + 1} / {mpCount}
                          </span>
                        </>
                      )}
                      <div
                        title={P.fullScreenInspect}
                        aria-label={P.fullScreenInspect}
                        className="absolute bottom-3 right-3 w-8 h-8 rounded-lg bg-white/95 text-slate-900 flex items-center justify-center shadow-sm"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </div>
                    </div>

                    {mpCount > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        {localizedGallery.map((mpImg, mpIdx) => (
                          <button
                            key={`${mpImg.url}_${mpIdx}`}
                            type="button"
                            onClick={() => onChangeMasterplanSlideIndex(mpIdx)}
                            className={`relative w-16 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                              mpIdx === safeMpIdx
                                ? "border-[#C5A059] ring-1 ring-[#C5A059]"
                                : "border-stone-200 opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={mpImg.url}
                              alt={mpImg.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Construction Progress & Delivery Proof */}
              <div className={`p-4 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-2.5`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{P.progressGuarantee}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    %{activeProject.construction_progress} · {activeProject.completion_date}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Number(activeProject.construction_progress) || 0)}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <div className={theme.textMuted}>{P.annualYield}</div>
                    <div className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      %{activeProject.investment_metrics?.annual_rental_yield_percent || "9.2"} GBP
                    </div>
                  </div>
                  <div>
                    <div className={theme.textMuted}>{P.appreciation}</div>
                    <div className="font-mono font-semibold tabular-nums">
                      +%{activeProject.investment_metrics?.capital_appreciation_percent || "38"}
                    </div>
                  </div>
                  <div>
                    <div className={theme.textMuted}>{P.avgOccupancy}</div>
                    <div className="font-mono font-semibold tabular-nums">
                      %{activeProject.investment_metrics?.short_term_occupancy_percent || "84"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Dossier Header, Location Distance Matrix & Media Vault */}
            <div className="lg:col-span-7 space-y-5">
              <div className={`space-y-4 border-b pb-5 ${theme.borderClass}`}>
                <div className="space-y-1.5 min-w-0">
                  <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${theme.accentText}`}>
                    <span>{activeProject.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.sub_region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.available_units} {P.availableUnitsSuffix}</span>
                  </div>
                  <h3 className={`text-2xl lg:text-3xl font-semibold break-words ${theme.headingFontClass}`}>
                    {activeProject.name}
                  </h3>
                  <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                    {activeProject.concept_tagline || activeProject.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {(() => {
                    const vault: any[] = Array.isArray(activeProject.media_vault)
                      ? activeProject.media_vault
                      : [];
                    const firstProjectVideo =
                      vault.find((m) => isYouTubeUrl(m?.url)) ||
                      vault.find((m) => m?.type === "video" || m?.media_role === "video");
                    if (!firstProjectVideo) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenMediaModal(
                            {
                              name: translateMediaLabel(firstProjectVideo.name, webLang) || `${activeProject.name} ${I18N.nav.promoFilmTitleSuffix}`,
                              category: translateMediaLabel(firstProjectVideo.category, webLang) || I18N.nav.promoFilmCategory,
                              type: "video",
                              url: firstProjectVideo.url,
                              videoUrl: firstProjectVideo.url,
                              cover:
                                getYouTubeThumbnailUrl(firstProjectVideo.url) ||
                                activeProjectMasterplanGallery[0]?.url ||
                                masterplanAerialSunlitAsset,
                              projectName: activeProject.name
                            },
                            0
                          );
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{P.watchVideo}</span>
                      </button>
                    );
                  })()}
                  <a
                    href="#unit-availability"
                    className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${theme.accentBg}`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{P.goToUnitList}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onWhatsAppDirect(
                        webLang === "en"
                          ? `Hello ${companyName}, please send me the brochure, floorplans, and payment schedule for ${activeProject.name}.`
                          : webLang === "ru"
                          ? `Здравствуйте, ${companyName}! Прошу направить каталог, планировки и график оплаты по проекту ${activeProject.name}.`
                          : `Merhaba ${companyName}, ${activeProject.name} projesi için katalog, kat planları ve ödeme planı talep ediyorum.`
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{P.requestCatalog}</span>
                  </button>
                </div>
              </div>

              {/* Konum & Masterplan Mesafe Hakimiyeti */}
              <div className="space-y-2">
                <div className={`text-xs font-medium ${theme.textMuted}`}>
                  {P.locationAdvantages}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {locationDistances.map((loc, lIdx) => (
                    <div key={lIdx} className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{loc.label}</div>
                      <div className="text-xs font-semibold mt-0.5">{loc.distance}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Proje Özel Harita & Yol Tarifi */}
              {activeCoords && (
                <div className={`rounded-xl border overflow-hidden ${theme.surfaceBg} ${theme.borderClass}`}>
                  <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <MapPin className={`w-3.5 h-3.5 ${theme.accentText}`} />
                      <span>
                        {P.projectMapCardTitle}: {activeProject.sub_region}
                      </span>
                      <span className="font-mono text-[10px] opacity-75">
                        ({activeCoords.lat.toFixed(4)}, {activeCoords.lng.toFixed(4)})
                      </span>
                    </div>
                    <a
                      href={activeDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={P.openInGoogleMaps}
                      aria-label={P.openInGoogleMaps}
                      className="w-8 h-8 rounded-lg bg-[#101926] hover:bg-[#1a2638] text-white inline-flex items-center justify-center transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#C5A059]" />
                    </a>
                  </div>
                  <iframe
                    key={`dossier_map_${activeProject.id}_${activeCoords.lat}_${activeCoords.lng}`}
                    title={`${activeProject.name} Dossier Map`}
                    src={activeMapEmbedUrl}
                    className="w-full h-48 border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}

              {/* Proje Görselleri, Videolar & Daire Tipine Göre Kat Planları / PDF Föyler */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className={`text-xs font-medium ${theme.textMuted}`}>
                    {P.docsAndPlansTitle} ({(activeProject.media_vault || []).length})
                  </div>
                  {docFilterOptions.length > 2 && (
                    <div className="flex flex-wrap items-center gap-1">
                      {docFilterOptions.map((opt) => {
                        const isActiveFilter = docUnitFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDocUnitFilter(opt.value)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                              isActiveFilter
                                ? "bg-[#101926] text-white border-[#101926]"
                                : `${theme.surfaceBg} ${theme.borderClass} ${theme.textSecondary} hover:border-[#C5A059]`
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(() => {
                    const allDocs: any[] = Array.isArray(activeProject.media_vault)
                      ? activeProject.media_vault
                      : [];
                    const filteredDocs = allDocs.filter((d) => {
                      if (docUnitFilter === "all") return true;
                      const matchVal = String(d?.unit_type_match || "").trim();
                      if (docUnitFilter === "__common_area__") {
                        return !matchVal || matchVal === "__common_area__";
                      }
                      return matchVal === docUnitFilter;
                    });
                    const videoDocs = filteredDocs.filter(
                      (d) => d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url)
                    );
                    const nonVideoDocs = filteredDocs.filter(
                      (d) => !(d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url))
                    );
                    return [...videoDocs, ...nonVideoDocs];
                  })().map((doc: any, dIdx: number) => {
                    const fallbackMp =
                      activeProjectMasterplanGallery[0]?.url || masterplanAerialSunlitAsset;
                    const isYt = isYouTubeUrl(doc.url);
                    const isVideo = doc.type === "video" || doc.media_role === "video" || isYt;
                    const docCover = isYt
                      ? getYouTubeThumbnailUrl(doc.url) || fallbackMp
                      : isRenderableImageUrl(doc.url) && !String(doc.url || "").includes(LEGACY_MALDIVES_LOGO_ID)
                      ? resolveDisplayImageUrl(doc.url, fallbackMp)
                      : fallbackMp;
                    const localizedDocName = translateMediaLabel(doc.name, webLang);
                    const localizedDocCat = translateMediaLabel(doc.category, webLang) || P.defaultCategory;
                    const unitMatchRaw = String(doc?.unit_type_match || "").trim();
                    const isSpecificUnitDoc = Boolean(unitMatchRaw && unitMatchRaw !== "__common_area__");
                    const isPdfOrDossier =
                      !isVideo &&
                      (doc.media_role === "floorplan" ||
                        doc.type === "pricelist" ||
                        String(doc.name || "").toLowerCase().endsWith(".pdf") ||
                        isSpecificUnitDoc);
                    const matchingCount = isSpecificUnitDoc
                      ? projectUnits.filter(
                          (u: any) =>
                            String(u?.unit_type || "").trim().toLowerCase() === unitMatchRaw.toLowerCase()
                        ).length
                      : 0;
                    const unitLabelLocalized = isSpecificUnitDoc
                      ? translateUnitType(unitMatchRaw, webLang)
                      : P.generalProjectDoc;
                    const metaParts: string[] = [isSpecificUnitDoc ? unitLabelLocalized : localizedDocCat];
                    if (doc.gross_sqm) {
                      metaParts.push(`${doc.gross_sqm} m² ${I18N.inventory.grossShort}`);
                    }
                    if (doc.starting_price) {
                      metaParts.push(`${formatGbp(doc.starting_price)}+`);
                    } else if (matchingCount > 0) {
                      metaParts.push(`${matchingCount}`);
                    }
                    const openModalForDoc = () => {
                      onOpenMediaModal(
                        {
                          name: localizedDocName,
                          category: isSpecificUnitDoc ? unitLabelLocalized : localizedDocCat || P.defaultMediaTitle,
                          type: isVideo ? "video" : doc.type || "photos",
                          url: doc.url,
                          videoUrl: isVideo ? doc.url : undefined,
                          cover: docCover,
                          projectName: activeProject.name,
                          onPrintDossier: isPdfOrDossier ? () => triggerDocPdfDossier(doc) : undefined
                        },
                        0
                      );
                    };
                    return (
                      <div
                        key={doc.id || dIdx}
                        role="button"
                        tabIndex={0}
                        onClick={openModalForDoc}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openModalForDoc();
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${theme.surfaceBg} ${theme.borderClass} hover:border-[#C5A059]`}
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className={`text-[11px] font-medium truncate ${theme.accentText}`}>
                            {metaParts.join(" · ")}
                            {isYt ? " · YouTube" : ""}
                          </div>
                          <div className="text-xs font-medium truncate">{localizedDocName}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isPdfOrDossier && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerDocPdfDossier(doc);
                              }}
                              className="w-8 h-8 rounded-lg bg-[#101926] hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors"
                              title={P.downloadPdfDossierBtn}
                              aria-label={P.downloadPdfDossierBtn}
                            >
                              <FileText className="w-3.5 h-3.5 text-[#C5A059]" />
                            </button>
                          )}
                          {isVideo ? (
                            <Play className="w-4 h-4 text-rose-600 shrink-0" />
                          ) : (
                            <Eye className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Complete 6-Category Project Technical Specifications */}
          {techSections.length > 0 && (
            <div
              id="project-technical-specs"
              className={`pt-8 border-t ${theme.borderClass}`}
              style={customColors ? { borderColor: `${customColors.muted_color}25` } : undefined}
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5">
                <h3
                  className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}
                  style={customColors ? { color: customColors.heading_color } : undefined}
                >
                  {P.techSpecsTitle}
                </h3>
                <button
                  type="button"
                  onClick={toggleAllTechSpecs}
                  title={areAllSpecsOpen ? P.collapseAllLabel : P.expandAllLabel}
                  aria-label={areAllSpecsOpen ? P.collapseAllLabel : P.expandAllLabel}
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 self-start sm:self-auto transition-colors hover:border-[#C5A059] ${theme.surfaceBg} ${theme.borderClass}`}
                >
                  {areAllSpecsOpen ? (
                    <ChevronsDownUp className="w-4 h-4" />
                  ) : (
                    <ChevronsUpDown className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div
                className={`border-b ${theme.borderClass}`}
                style={customColors ? { borderColor: `${customColors.muted_color}30` } : undefined}
              >
                {techSections.map((sec) => {
                  const isOpen = specExpandedState[sec.code] !== false;
                  const sectionTitle =
                    webLang === "en" ? sec.title_en : webLang === "ru" ? sec.title_ru : sec.title_tr;
                  const sectionItems =
                    webLang === "en" ? sec.items_en : webLang === "ru" ? sec.items_ru : sec.items_tr;
                  return (
                    <div
                      key={sec.code}
                      className={`border-t ${theme.borderClass}`}
                      style={customColors ? { borderColor: `${customColors.muted_color}30` } : undefined}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setSpecExpandedState((prev) => ({
                            ...prev,
                            [sec.code]: !(prev[sec.code] !== false)
                          }))
                        }
                        className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <div className="flex items-baseline gap-6 min-w-0">
                          <span className={`font-mono tabular-nums text-xs ${theme.textMuted}`}>
                            {sec.code}
                          </span>
                          <span
                            className={`text-sm sm:text-base font-semibold transition-colors ${theme.textPrimary}`}
                            style={customColors ? { color: customColors.heading_color } : undefined}
                          >
                            {sectionTitle}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${theme.textMuted} ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 pb-5 pt-1 pl-10 sm:pl-12">
                          <div className="md:col-span-4">
                            <span
                              className={`text-xs font-semibold ${theme.accentText}`}
                              style={customColors ? { color: customColors.accent_color } : undefined}
                            >
                              {P.specsColumnLabel}
                            </span>
                          </div>
                          <div className="md:col-span-8 space-y-1.5">
                            {sectionItems.map((itemText, itemIdx) => (
                              <div
                                key={`${sec.code}_it_${itemIdx}`}
                                className={`text-xs sm:text-sm leading-relaxed ${theme.textSecondary}`}
                              >
                                {itemText}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
