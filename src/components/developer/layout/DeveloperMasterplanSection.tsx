import React, { useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  MapPin,
  MessageCircle,
  Navigation,
  Play
} from "lucide-react";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  computeNorthCoastPlotPosition,
  resolveProjectCoordinates
} from "./developerMapHelpers";
import {
  getYouTubeThumbnailUrl,
  isRenderableImageUrl,
  isYouTubeUrl,
  resolveDisplayImageUrl
} from "../developerProjectUtils";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperThemeMeta,
  atollHeroSketchAsset,
  formatGbp,
  getFallbackVisualForProject,
  getMasterplanGalleryForProject,
  LEGACY_MALDIVES_LOGO_ID,
  MasterplanGalleryItem,
  masterplanAerialSunlitAsset
} from "./developerThemesAndHelpers";
import { SketchMorphMode, SketchToRealityImage } from "./SketchToRealityImage";
import {
  DEVELOPER_WEBSITE_COPY_I18N,
  translateMediaLabel,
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
  sketchCardMorphEnabled = true,
  sketchMorphMode = "dual_image",
  sketchMorphDuration = 4.5,
  cardInteractiveClass,
  loading,
  projects,
  filteredProjects,
  regions,
  selectedRegion,
  onSelectRegion,
  activeProject,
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
            const rawCardSketch = String(proj.sketch_image_url || "").trim();
            const hasCustomProjectSketch =
              Boolean(rawCardSketch) &&
              rawCardSketch !== atollHeroSketchAsset &&
              !rawCardSketch.endsWith("/atoll_hero_sketch.jpg");
            const cardSketchUrl = hasCustomProjectSketch
              ? rawCardSketch
              : idx === 0
              ? atollHeroSketchAsset
              : undefined;
            const effectiveCardMode: SketchMorphMode = hasCustomProjectSketch
              ? "dual_image"
              : sketchMorphMode === "dual_image" && !cardSketchUrl
              ? "contour_pencil_auto"
              : sketchMorphMode;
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
                    <SketchToRealityImage
                      renderSrc={cardCoverUrl}
                      sketchSrc={cardSketchUrl}
                      alt={proj.name}
                      enabled={sketchCardMorphEnabled}
                      mode={effectiveCardMode}
                      durationSec={sketchMorphDuration + (idx % 3) * 0.6}
                      triggerOnHoverOnly={false}
                      className="w-full h-full"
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
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${theme.surfaceBg} ${theme.borderClass}`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{showPortfolioMap ? P.hideMapBtn : P.showMapBtn}</span>
            </button>
          </div>

          {showPortfolioMap && (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left 5 cols: Interactive North Cyprus Pin Plot & Project Selector */}
              <div
                className={`lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r space-y-4 ${theme.surfaceBg} ${theme.borderClass}`}
                style={customColors ? { borderColor: `${customColors.muted_color}25` } : undefined}
              >
                {/* Coastal Pin Locator Plot */}
                <div className="relative h-44 rounded-xl overflow-hidden border border-slate-300/60 bg-gradient-to-br from-[#0F2438] via-[#13304A] to-[#0B1927] text-white p-3">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
                      backgroundSize: "18px 18px"
                    }}
                  />
                  {/* Stylized North Coast contour line */}
                  <svg
                    viewBox="0 0 400 160"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0,45 Q75,28 145,42 T290,34 T400,52 L400,160 L0,160 Z"
                      fill="#B8924A"
                      fillOpacity="0.22"
                      stroke="#E3C17A"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-white/75">
                    <span>{P.selectPinHint}</span>
                    <span className="text-[#E3C17A] font-semibold">KKTC · MEDITERRANEAN</span>
                  </div>

                  {filteredProjects.map((proj, pIdx) => {
                    const pCoords = resolveProjectCoordinates(proj);
                    const { xPct, yPct } = computeNorthCoastPlotPosition(pCoords.lat, pCoords.lng);
                    const isSelected = Number(proj.id) === Number(activeProject.id);
                    const pinNo = String(pIdx + 1).padStart(2, "0");
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onSelectProject(proj, false)}
                        style={{ left: `${xPct}%`, top: `${yPct}%` }}
                        title={`${proj.name} (${proj.sub_region})`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer transition-all duration-200 flex items-center gap-1 rounded-full font-mono text-[10px] font-semibold shadow-md ${
                          isSelected
                            ? "px-2.5 py-1 bg-[#C5A059] text-slate-950 ring-4 ring-[#C5A059]/35 scale-110 z-30"
                            : "w-6 h-6 justify-center bg-white text-slate-900 hover:bg-[#C5A059] hover:text-slate-950 hover:scale-110"
                        }`}
                      >
                        <span>{pinNo}</span>
                        {isSelected && <span className="max-w-[92px] truncate font-sans">{proj.name}</span>}
                      </button>
                    );
                  })}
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
                          className={`text-[10px] font-mono shrink-0 px-2 py-0.5 rounded ${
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
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                    >
                      {P.inspectShort}
                    </button>
                    <a
                      href={activeDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-lg bg-[#C5A059] hover:bg-[#d3b06b] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{P.directionsBtn}</span>
                      <ExternalLink className="w-3 h-3" />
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
                      <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/95 text-slate-900 text-[11px] font-medium flex items-center gap-1.5 shadow-sm">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{P.fullScreenInspect}</span>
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
              <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4 ${theme.borderClass}`}>
                <div className="space-y-1.5">
                  <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${theme.accentText}`}>
                    <span>{activeProject.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.sub_region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.available_units} {P.availableUnitsSuffix}</span>
                  </div>
                  <h3 className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}>
                    {activeProject.name}
                  </h3>
                  <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                    {activeProject.concept_tagline || activeProject.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>{P.watchVideo}</span>
                      </button>
                    );
                  })()}
                  <a
                    href="#unit-availability"
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${theme.accentBg}`}
                  >
                    <Layers className="w-4 h-4" />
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
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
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
                      className="px-2.5 py-1 rounded-lg bg-[#101926] hover:bg-[#1a2638] text-white text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3 text-[#C5A059]" />
                      <span>{P.openInGoogleMaps}</span>
                      <ExternalLink className="w-3 h-3" />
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

              {/* Proje Görselleri, Videolar & 2D Kat Planları */}
              <div className="space-y-2.5">
                <div className={`text-xs font-medium ${theme.textMuted}`}>
                  {P.docsAndPlansTitle} ({(activeProject.media_vault || []).length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(() => {
                    const allDocs: any[] = Array.isArray(activeProject.media_vault)
                      ? activeProject.media_vault
                      : [];
                    const videoDocs = allDocs.filter(
                      (d) => d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url)
                    );
                    const nonVideoDocs = allDocs.filter(
                      (d) => !(d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url))
                    );
                    return [...videoDocs, ...nonVideoDocs].slice(0, 8);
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
                    return (
                      <button
                        key={doc.id || dIdx}
                        type="button"
                        onClick={() => {
                          onOpenMediaModal(
                            {
                              name: localizedDocName,
                              category: localizedDocCat || P.defaultMediaTitle,
                              type: isVideo ? "video" : doc.type || "photos",
                              url: doc.url,
                              videoUrl: isVideo ? doc.url : undefined,
                              cover: docCover,
                              projectName: activeProject.name
                            },
                            0
                          );
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${theme.surfaceBg} ${theme.borderClass} hover:border-[#C5A059]`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[11px] font-medium ${theme.accentText}`}>
                              {localizedDocCat}
                            </span>
                            {isYt && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-semibold">
                                YouTube
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-medium truncate">{localizedDocName}</div>
                        </div>
                        {isVideo ? (
                          <Play className="w-4 h-4 text-rose-600 shrink-0" />
                        ) : doc.type === "pricelist" ? (
                          <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                        ) : (
                          <Eye className="w-4 h-4 opacity-70 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
