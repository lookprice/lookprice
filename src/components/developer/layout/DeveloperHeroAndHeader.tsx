import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Compass,
  Film,
  Globe,
  Handshake,
  Layers,
  Pause,
  Pencil,
  PhoneCall,
  Play,
  Sparkles,
} from "lucide-react";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperSectionVisibility,
  DeveloperThemeMeta,
  atollHeroRenderAsset,
  atollHeroSketchAsset,
  formatGbp,
  getFallbackVisualForProject,
  resortHeroSunlitAsset,
} from "./developerThemesAndHelpers";
import { resolveArchitecturalAssetUrl } from "../UiverseAndLoraWebStudio";
import {
  preloadArchitecturalContours,
  SketchMorphMode,
  SketchToRealityImage,
} from "./SketchToRealityImage";
import { DEVELOPER_WEBSITE_COPY_I18N } from "./developerWebsiteI18n";

interface DeveloperHeroAndHeaderProps {
  isLoading?: boolean;
  companyName: string;
  storeSlug?: string;
  logoUrl?: string;
  theme: DeveloperThemeMeta;
  customColors: DeveloperCustomColors;
  customCopy: DeveloperCustomCopy;
  sectionVisibility: DeveloperSectionVisibility;
  webLang: "tr" | "en" | "ru";
  onChangeWebLang: (l: "tr" | "en" | "ru") => void;
  ctaButtonClass: string;
  showUnitMatrixSection: boolean;
  showLifestyleSection: boolean;
  resolvedHeroImage: string;
  resolvedHeroSketchImage?: string;
  sketchMorphEnabled: boolean;
  sketchMorphMode: SketchMorphMode;
  sketchMorphDuration: number;
  heroSlideDuration: number;
  heroAutoPlayEnabled: boolean;
  heroTitle: string;
  heroSubtitle: string;
  heroVideoUrl: string;
  projects: any[];
  projectsCount: number;
  activeProject: any;
  readyProjectsCount: number;
  totalAvailableUnitsCount: number;
  onSelectHeroProject?: (proj: any, scrollToDossier?: boolean) => void;
  onScrollToElement: (elId: string) => void;
  onOpenMediaModal: (payload: any) => void;
}

export const DeveloperHeroAndHeader: React.FC<DeveloperHeroAndHeaderProps> = ({
  isLoading = false,
  companyName,
  storeSlug,
  logoUrl,
  theme,
  customColors,
  customCopy,
  sectionVisibility,
  webLang,
  onChangeWebLang,
  ctaButtonClass,
  showUnitMatrixSection,
  showLifestyleSection,
  resolvedHeroImage,
  resolvedHeroSketchImage,
  sketchMorphEnabled,
  sketchMorphMode,
  sketchMorphDuration,
  heroSlideDuration,
  heroAutoPlayEnabled,
  heroTitle,
  heroSubtitle,
  heroVideoUrl,
  projects,
  projectsCount,
  activeProject,
  readyProjectsCount,
  totalAvailableUnitsCount,
  onSelectHeroProject,
  onScrollToElement,
  onOpenMediaModal,
}) => {
  const N = (DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr).nav;

  const slides = useMemo(() => {
    if (Array.isArray(projects) && projects.length > 0) return projects;
    return activeProject ? [activeProject] : [];
  }, [projects, activeProject]);

  const [heroIndex, setHeroIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(heroAutoPlayEnabled);
  const [heroPhase, setHeroPhase] = useState<"sketch" | "reality">(
    sketchMorphEnabled ? "sketch" : "reality"
  );
  const [manualPhaseLock, setManualPhaseLock] = useState<boolean>(false);
  const [isDrawingContours, setIsDrawingContours] = useState<boolean>(false);

  // Sync autoplay default if Web Settings changes
  useEffect(() => {
    setIsAutoPlaying(heroAutoPlayEnabled);
  }, [heroAutoPlayEnabled]);

  // Clamp heroIndex safely if projects list length changes
  useEffect(() => {
    if (slides.length > 0 && heroIndex >= slides.length) {
      setHeroIndex(0);
    }
  }, [slides.length, heroIndex]);

  const safeSketchDurationSec = Math.min(20, Math.max(1.5, Number(sketchMorphDuration) || 4.0));
  const safeSlideHoldSec = Math.min(25, Math.max(1.5, Number(heroSlideDuration) || 4.5));

  const isWaitingInitialProjects = isLoading && projects.length === 0;

  // Sequential Hero Choreography:
  // For each project slide:
  //   1) Draw contours / show sketch for `safeSketchDurationSec` seconds
  //   2) Dissolve to full photorealistic view and hold for `safeSlideHoldSec` seconds
  //   3) Advance to next project (01 -> 02 -> ... -> 0N -> 01)
  useEffect(() => {
    if (isWaitingInitialProjects || !isAutoPlaying || manualPhaseLock || slides.length === 0) {
      return;
    }

    if (sketchMorphEnabled && heroPhase === "sketch") {
      const t1 = window.setTimeout(() => {
        setHeroPhase("reality");
      }, Math.round(safeSketchDurationSec * 1000));
      return () => window.clearTimeout(t1);
    }

    if (slides.length <= 1) {
      return;
    }

    const holdMs = Math.round(safeSlideHoldSec * 1000);
    const t2 = window.setTimeout(() => {
      setHeroIndex((prev) => (prev + 1) % slides.length);
      setHeroPhase(sketchMorphEnabled ? "sketch" : "reality");
    }, holdMs);

    return () => window.clearTimeout(t2);
  }, [
    isWaitingInitialProjects,
    isAutoPlaying,
    manualPhaseLock,
    heroPhase,
    heroIndex,
    slides.length,
    sketchMorphEnabled,
    safeSketchDurationSec,
    safeSlideHoldSec,
  ]);

  const handleGoToSlide = useCallback(
    (nextIdx: number) => {
      if (slides.length === 0) return;
      const wrapped = ((nextIdx % slides.length) + slides.length) % slides.length;
      setManualPhaseLock(false);
      setHeroIndex(wrapped);
      setHeroPhase(sketchMorphEnabled ? "sketch" : "reality");
    },
    [slides.length, sketchMorphEnabled]
  );

  const handlePhaseChangeFromCanvas = useCallback(
    (_phase: "sketch" | "reality", drawing: boolean) => {
      setIsDrawingContours(drawing);
    },
    []
  );

  const slideProject = slides[heroIndex] || activeProject || null;
  const startingFloorPrice = slideProject?.starting_price || activeProject?.starting_price || 89000;

  // Resolve render & custom sketch assets for current hero slide project
  const slideRenderSrc = useMemo(() => {
    if (slideProject?.cover_image) {
      const resolved = resolveArchitecturalAssetUrl(slideProject.cover_image);
      if (resolved) return resolved;
    }
    if (slides.length === 0 && resolvedHeroImage) return resolvedHeroImage;
    return getFallbackVisualForProject(heroIndex) || resolvedHeroImage || resortHeroSunlitAsset || atollHeroRenderAsset;
  }, [slideProject, slides.length, heroIndex, resolvedHeroImage]);

  // Preload contours for the next slide so Eskiz -> Gerçek transitions without delay or flash
  useEffect(() => {
    if (isWaitingInitialProjects || !sketchMorphEnabled || slides.length === 0) return;
    preloadArchitecturalContours(slideRenderSrc);
    if (slides.length > 1) {
      const nextIdx = (heroIndex + 1) % slides.length;
      const nextProj = slides[nextIdx];
      const nextSrc = nextProj?.cover_image
        ? resolveArchitecturalAssetUrl(nextProj.cover_image)
        : getFallbackVisualForProject(nextIdx);
      if (nextSrc) preloadArchitecturalContours(nextSrc);
    }
  }, [isWaitingInitialProjects, sketchMorphEnabled, slides, heroIndex, slideRenderSrc]);

  const slideCustomSketchInfo = useMemo(() => {
    const projectSketchRaw = String(slideProject?.sketch_image_url || "").trim();
    const globalSketchRaw = String(resolvedHeroSketchImage || "").trim();
    const isGenericStockSketch = (u: string) =>
      !u || u === atollHeroSketchAsset || u.endsWith("/atoll_hero_sketch.jpg");

    // Per-project uploaded external sketch (custom image / GIF / SVG / MP4-WebM) always activates dual_image
    if (projectSketchRaw && !isGenericStockSketch(projectSketchRaw)) {
      return {
        sketchSrc: resolveArchitecturalAssetUrl(projectSketchRaw),
        mode: "dual_image" as SketchMorphMode,
      };
    }

    // If Web Settings explicitly runs dual_image mode and user uploaded a custom global sketch or slide 0 stock sketch
    if (sketchMorphMode === "dual_image") {
      const candidate =
        !isGenericStockSketch(globalSketchRaw)
          ? globalSketchRaw
          : heroIndex === 0
          ? globalSketchRaw || projectSketchRaw || atollHeroSketchAsset
          : "";
      if (candidate) {
        return {
          sketchSrc: resolveArchitecturalAssetUrl(candidate),
          mode: "dual_image" as SketchMorphMode,
        };
      }
    }

    // Default: real contour pencil line drawing extracted from each project's own cover photo
    return {
      sketchSrc: undefined,
      mode:
        sketchMorphMode === "auto_sketch_filter"
          ? ("auto_sketch_filter" as SketchMorphMode)
          : ("contour_pencil_auto" as SketchMorphMode),
    };
  }, [slideProject?.sketch_image_url, resolvedHeroSketchImage, sketchMorphMode, heroIndex]);

  const activeNumStr = String(heroIndex + 1).padStart(2, "0");
  const totalSlidesStr = String(Math.max(1, slides.length)).padStart(2, "0");
  const effectiveHeroPhase: "sketch" | "reality" = sketchMorphEnabled ? heroPhase : "reality";
  const isSketchActive = effectiveHeroPhase === "sketch";

  const customHeroTitleText = String(customCopy.hero_title || "").trim();
  const slideDisplayTitle = customHeroTitleText || slideProject?.name || heroTitle;
  const slideRegionTag = [slideProject?.sub_region, slideProject?.region].filter(Boolean).join(" · ");
  const slideMetaLine = slideProject
    ? `${N.startingLabel} ${formatGbp(slideProject.starting_price || 89000)} · ${N.progressLabel} %${
        slideProject.construction_progress ?? 50
      }${slideProject.completion_date ? ` (${slideProject.completion_date})` : ""}`
    : "";
  const effectiveHeroSubtitle = String(customCopy.hero_subtitle ?? heroSubtitle ?? "").trim();

  return (
    <>
      {/* 1. TOP BAR CONTRACT (Clean 3-Zone Architectural Header, 100% Panel-Controlled Colors & Logo) */}
      <header
        className="sticky top-0 z-40 flex items-center justify-between gap-6 px-6 lg:px-12 py-3 border-b backdrop-blur-md transition-colors"
        style={{
          backgroundColor: `${customColors.card_bg}F2`,
          borderColor: `${customColors.muted_color}28`,
          color: customColors.heading_color,
        }}
      >
        <a href="#top" className="flex items-center gap-3 whitespace-nowrap shrink-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={companyName}
              className="h-9 md:h-10 w-auto max-w-[170px] object-contain"
            />
          ) : (
            <span
              className={`text-lg md:text-xl font-semibold tracking-tight ${theme.headingFontClass}`}
              style={{ color: customColors.heading_color }}
            >
              {companyName}
            </span>
          )}
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <a
            href="#masterplan-portfolio"
            className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
            style={{ color: customColors.body_color }}
          >
            {N.projects}
          </a>
          {showUnitMatrixSection && (
            <a
              href="#unit-availability"
              className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              style={{ color: customColors.body_color }}
            >
              {N.inventory}
            </a>
          )}
          {showUnitMatrixSection && sectionVisibility.show_payment_calculator && (
            <a
              href="#financial-simulator"
              className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              style={{ color: customColors.body_color }}
            >
              {N.payment}
            </a>
          )}
          {showLifestyleSection && (
            <a
              href="#coastal-lifestyle"
              className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              style={{ color: customColors.body_color }}
            >
              {N.lifestyle}
            </a>
          )}
          {sectionVisibility.show_lead_form && (
            <a
              href="#investor-concierge"
              className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              style={{ color: customColors.body_color }}
            >
              {N.contact}
            </a>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold"
            style={{
              borderColor: `${customColors.muted_color}35`,
              color: customColors.heading_color,
            }}
          >
            <Globe className="w-3.5 h-3.5" style={{ color: customColors.accent_color }} />
            <select
              value={webLang}
              onChange={(e) => onChangeWebLang(e.target.value as "tr" | "en" | "ru")}
              aria-label="Language"
              className="bg-transparent outline-none cursor-pointer text-xs font-bold"
            >
              <option value="tr" className="text-slate-900 bg-white">
                TR
              </option>
              <option value="en" className="text-slate-900 bg-white">
                EN
              </option>
              <option value="ru" className="text-slate-900 bg-white">
                RU
              </option>
            </select>
          </div>

          {sectionVisibility.show_b2b_agency_link && (
            <Link
              to={`/b2b-portal/${storeSlug || "atoll-construction"}?from=${encodeURIComponent(`/s/${storeSlug || "atoll-construction"}`)}`}
              title={N.b2bPortal}
              aria-label={N.b2bPortal}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
              style={{
                borderColor: `${customColors.accent_color}66`,
                color: customColors.heading_color,
              }}
            >
              <Handshake className="w-4 h-4 shrink-0" style={{ color: customColors.accent_color }} />
              <span className="hidden sm:inline">{N.b2bPortal}</span>
            </Link>
          )}

          <a
            href="#investor-concierge"
            title={customCopy.hero_cta_secondary || N.vipCta}
            aria-label={customCopy.hero_cta_secondary || N.vipCta}
            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-opacity hover:opacity-90 shrink-0 ${ctaButtonClass}`}
            style={{
              backgroundColor: customColors.button_bg,
              color: customColors.button_text,
            }}
          >
            <PhoneCall className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* 2. ARCHITECTURAL HERO — PHOTO-FIRST MINIMAL MOBILE & ISOLATED ATOLL SKETCH CHASSIS */}
      <section
        id="top"
        className="relative w-full overflow-hidden border-b"
        style={{ borderColor: `${customColors.muted_color}25` }}
      >
        <div className="relative min-h-[430px] sm:min-h-[540px] lg:min-h-[640px] w-full flex flex-col justify-between">
          {/* Background: Wait until initial projects settle before starting Atoll sketch choreography so first sketch never plays twice */}
          <div className={`absolute inset-0 z-0 overflow-hidden ${sketchMorphEnabled ? "bg-[#F5F1E8]" : "bg-slate-950"}`}>
            {isWaitingInitialProjects ? (
              <div
                className="w-full h-full"
                style={
                  sketchMorphEnabled
                    ? {
                        backgroundColor: "#F5F1E8",
                        backgroundImage:
                          "linear-gradient(to right, rgba(16,25,38,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,25,38,0.06) 1px, transparent 1px)",
                        backgroundSize: "52px 52px",
                      }
                    : { backgroundColor: "#0C141F" }
                }
              />
            ) : sketchMorphEnabled ? (
              <SketchToRealityImage
                renderSrc={slideRenderSrc}
                sketchSrc={slideCustomSketchInfo.sketchSrc}
                alt={slideDisplayTitle}
                enabled={true}
                mode={slideCustomSketchInfo.mode}
                durationSec={safeSketchDurationSec}
                phaseOverride={effectiveHeroPhase}
                cycleKey={`hero-${slideProject?.id || heroIndex}`}
                onPhaseChange={handlePhaseChangeFromCanvas}
                showInteractiveToggle={false}
                className="w-full h-full"
              />
            ) : (
              <img
                key={`hero-clean-${slideProject?.id || heroIndex}-${slideRenderSrc}`}
                src={slideRenderSrc}
                alt={slideDisplayTitle}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  const fallback = resortHeroSunlitAsset || atollHeroRenderAsset;
                  if (target.src !== fallback) target.src = fallback;
                }}
                className="w-full h-full object-cover transition-opacity duration-700"
              />
            )}

            {/* Photo-preserving bottom-weighted gradient veil so upper 65% of architecture remains untouched */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-700"
              style={{
                background: isSketchActive
                  ? "linear-gradient(180deg, rgba(12,20,31,0.12) 0%, rgba(12,20,31,0.0) 28%, rgba(12,20,31,0.08) 58%, rgba(10,16,26,0.84) 100%)"
                  : `linear-gradient(180deg, rgba(10,16,26,0.18) 0%, rgba(10,16,26,0.0) 30%, rgba(10,16,26,0.12) 58%, ${customColors.hero_overlay_bg}EA 100%)`,
              }}
            />
          </div>

          {/* TOP HUD BAR: Ultra-minimal on mobile, refined on desktop; sketch indicators ONLY on Atoll */}
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 pt-3.5 sm:pt-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {slides.length > 1 && (
                <span className="px-2.5 py-1 rounded-full bg-slate-950/55 backdrop-blur-md text-white/95 border border-white/15 text-[11px] font-mono font-semibold tabular-nums">
                  {activeNumStr} / {totalSlidesStr}
                </span>
              )}

              {/* Atoll-only Sketch/Photo Phase Indicator */}
              {sketchMorphEnabled && (
                <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-950 border border-slate-900/10 text-[11px] font-semibold shadow-xs items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSketchActive
                        ? isDrawingContours
                          ? "bg-amber-500"
                          : "bg-[#B8924A]"
                        : "bg-emerald-600"
                    }`}
                  />
                  <span>
                    {isSketchActive
                      ? isDrawingContours
                        ? N.drawingLabel
                        : N.sketchLabel
                      : N.photoLabel}
                  </span>
                </span>
              )}

              {customCopy.header_badge && (
                <span className="hidden lg:inline-flex px-3 py-1 rounded-full bg-slate-950/60 backdrop-blur-md text-white/90 border border-white/15 text-[11px] font-medium tracking-wider uppercase">
                  {customCopy.header_badge}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {sketchMorphEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setManualPhaseLock(true);
                    setHeroPhase((p) => (p === "sketch" ? "reality" : "sketch"));
                  }}
                  title={isSketchActive ? (isDrawingContours ? N.drawingLabel : N.sketchLabel) : N.photoLabel}
                  aria-label={isSketchActive ? N.sketchLabel : N.photoLabel}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/55 hover:bg-slate-950/75 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#E3C17A]" />
                </button>
              )}

              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setManualPhaseLock(false);
                    setIsAutoPlaying((prev) => !prev);
                  }}
                  title={isAutoPlaying ? N.autoLabel : N.startAutoLabel}
                  aria-label={isAutoPlaying ? N.autoLabel : N.startAutoLabel}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/55 hover:bg-slate-950/75 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isAutoPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-emerald-300" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* BOTTOM HERO CONTENT — CLEAN EDITORIAL ANCHOR (ZERO PHOTO CLUTTER ON MOBILE) */}
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 pb-4 sm:pb-6 pt-24 sm:pt-20 space-y-3 sm:space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6">
              {/* Left: Minimalist Title & Key Meta */}
              <div className="space-y-1 sm:space-y-2 max-w-2xl">
                {customCopy.hero_eyebrow && (
                  <div
                    className="hidden md:block text-[11px] font-bold tracking-[0.16em] uppercase drop-shadow-xs"
                    style={{ color: customColors.hero_accent_color }}
                  >
                    {customCopy.hero_eyebrow}
                  </div>
                )}

                {(slideRegionTag || (customHeroTitleText && slideProject?.name)) && (
                  <div className="text-[11px] sm:text-xs font-medium text-white/85 tracking-wide drop-shadow-xs">
                    {customHeroTitleText && slideProject?.name
                      ? `${slideProject.name}${slideRegionTag ? ` · ${slideRegionTag}` : ""}`
                      : slideRegionTag}
                  </div>
                )}

                <h1
                  className={`font-semibold leading-[1.08] tracking-tight [text-wrap:balance] drop-shadow-sm ${theme.headingFontClass}`}
                  style={{
                    fontSize: "clamp(1.65rem, 4vw, 3.6rem)",
                    color: customColors.hero_text_color,
                  }}
                >
                  {slideDisplayTitle}
                </h1>

                {slideMetaLine && (
                  <p
                    className="text-xs sm:text-sm md:text-base leading-snug font-semibold drop-shadow-xs"
                    style={{ color: customColors.hero_accent_color }}
                  >
                    {slideMetaLine}
                  </p>
                )}

                {effectiveHeroSubtitle && (
                  <p
                    className="hidden md:block text-sm max-w-xl leading-relaxed opacity-90 drop-shadow-xs line-clamp-2"
                    style={{ color: customColors.hero_text_color }}
                  >
                    {effectiveHeroSubtitle}
                  </p>
                )}
              </div>

              {/* Right: Clean Compact Controls (Mobile: Single Pager + Primary Explore; Desktop: Full Controls) */}
              <div className="flex items-center justify-between md:justify-end gap-2 shrink-0 pt-1 md:pt-0">
                {/* Mobile-only Compact Slide Prev / Next */}
                {slides.length > 1 && (
                  <div className="flex md:hidden items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleGoToSlide(heroIndex - 1)}
                      title={N.prevProject}
                      aria-label={N.prevProject}
                      className="w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/80 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGoToSlide(heroIndex + 1)}
                      title={N.nextProject}
                      aria-label={N.nextProject}
                      className="w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/80 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* Atoll-only Sketch/Photo Phase Toggles on Desktop */}
                  {sketchMorphEnabled && (
                    <div className="hidden md:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setManualPhaseLock(true);
                          setHeroPhase("sketch");
                        }}
                        title={N.sketchLabel}
                        aria-label={N.sketchLabel}
                        className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shadow-sm border transition-all ${
                          isSketchActive
                            ? "bg-[#101926] text-white border-[#B8924A] ring-2 ring-[#B8924A]/50"
                            : "bg-white/90 hover:bg-white text-slate-900 border-slate-900/10"
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setManualPhaseLock(true);
                          setHeroPhase("reality");
                        }}
                        title={N.photoLabel}
                        aria-label={N.photoLabel}
                        className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shadow-sm border transition-all ${
                          !isSketchActive
                            ? "bg-[#101926] text-white border-[#B8924A] ring-2 ring-[#B8924A]/50"
                            : "bg-white/90 hover:bg-white text-slate-900 border-slate-900/10"
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {heroVideoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMediaModal({
                          name: `${companyName} — ${N.promoFilmTitleSuffix}`,
                          category: N.promoFilmCategory,
                          type: "video",
                          videoUrl: heroVideoUrl,
                          cover: slideRenderSrc,
                          projectName: slideDisplayTitle,
                        })
                      }
                      title={N.filmLabel}
                      aria-label={N.filmLabel}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-md text-white border border-white/25 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Film className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
                    </button>
                  )}

                  {customCopy.hero_cta_primary && (
                    <a
                      href="#masterplan-portfolio"
                      title={customCopy.hero_cta_primary}
                      aria-label={customCopy.hero_cta_primary}
                      className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center shadow-md transition-opacity hover:opacity-90 border border-white/20"
                      style={{
                        backgroundColor: customColors.button_bg,
                        color: customColors.button_text,
                      }}
                    >
                      <Building2 className="w-4 h-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (slideProject && onSelectHeroProject) {
                        onSelectHeroProject(slideProject, true);
                      } else {
                        onScrollToElement("selected-project-dossier");
                      }
                    }}
                    title={N.exploreProjectBtn}
                    aria-label={N.exploreProjectBtn}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center cursor-pointer shadow-md transition-opacity hover:opacity-90 ${ctaButtonClass}`}
                    style={{
                      backgroundColor: customColors.accent_color,
                      color: "#0F172A",
                    }}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* DESKTOP BOTTOM NAVIGATION STRIP (Hidden on Mobile so photo stays clean & unobstructed) */}
            {slides.length > 1 && (
              <div className="hidden md:flex pt-3 border-t border-white/20 items-center justify-between gap-4">
                {sketchMorphEnabled ? (
                  /* Atoll Bespoke Numbered Slide Strip (Desktop Only) */
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleGoToSlide(heroIndex - 1)}
                      title={N.prevProject}
                      aria-label={N.prevProject}
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-900 border border-slate-900/10 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    {slides.map((proj, idx) => {
                      const isCurrent = idx === heroIndex;
                      const numLabel = String(idx + 1).padStart(2, "0");
                      return (
                        <button
                          key={proj.id || idx}
                          type="button"
                          title={proj.name}
                          aria-label={proj.name}
                          onClick={() => handleGoToSlide(idx)}
                          className={`w-8 h-8 rounded-full text-[11px] font-mono font-bold flex items-center justify-center cursor-pointer transition-all shadow-xs border ${
                            isCurrent
                              ? "bg-[#101926] text-white border-[#B8924A] ring-2 ring-[#B8924A]/60 scale-105"
                              : "bg-white/85 hover:bg-white text-slate-800 border-slate-900/10"
                          }`}
                        >
                          {numLabel}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => handleGoToSlide(heroIndex + 1)}
                      title={N.nextProject}
                      aria-label={N.nextProject}
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-900 border border-slate-900/10 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  /* Standard Corporate ProjeLP Chassis: Clean Architectural Progress Bars + Arrows */
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGoToSlide(heroIndex - 1)}
                        title={N.prevProject}
                        aria-label={N.prevProject}
                        className="w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGoToSlide(heroIndex + 1)}
                        title={N.nextProject}
                        aria-label={N.nextProject}
                        className="w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-1 max-w-md">
                      {slides.map((proj, idx) => {
                        const isCurrent = idx === heroIndex;
                        return (
                          <button
                            key={proj.id || idx}
                            type="button"
                            title={proj.name}
                            aria-label={proj.name}
                            onClick={() => handleGoToSlide(idx)}
                            className={`h-1 rounded-full transition-all cursor-pointer ${
                              isCurrent
                                ? "flex-[2.2] bg-amber-300"
                                : "flex-1 bg-white/35 hover:bg-white/65"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="#portfolio-location-map"
                    title={N.locationsBtn}
                    aria-label={N.locationsBtn}
                    className="w-8 h-8 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white border border-white/20 flex items-center justify-center transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                  </a>
                  {showUnitMatrixSection && (
                    <a
                      href="#portfolio-available-units"
                      title={N.livePriceBtn}
                      aria-label={N.livePriceBtn}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white border border-white/20 transition-colors"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-amber-300" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. PANEL-CONTROLLED 4-COLUMN TRUST & KPI STRIP */}
        {sectionVisibility.show_kpi_bar && (
          <div
            className="border-t"
            style={{
              backgroundColor: customColors.card_bg,
              borderColor: `${customColors.muted_color}25`,
            }}
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <div
                  className="text-xl lg:text-2xl font-bold font-mono tabular-nums"
                  style={{ color: customColors.heading_color }}
                >
                  {customCopy.kpi_1_value || `${projectsCount || 8}`}
                </div>
                <div className="text-xs mt-1" style={{ color: customColors.muted_color }}>
                  {customCopy.kpi_1_label}
                </div>
              </div>
              <div>
                <div
                  className="text-xl lg:text-2xl font-bold font-mono tabular-nums"
                  style={{ color: customColors.accent_color }}
                >
                  {customCopy.kpi_2_value || `${totalAvailableUnitsCount || readyProjectsCount || 42}+`}
                </div>
                <div className="text-xs mt-1" style={{ color: customColors.muted_color }}>
                  {customCopy.kpi_2_label}
                </div>
              </div>
              <div>
                <div className="text-xl lg:text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                  {customCopy.kpi_3_value || "%0"}
                </div>
                <div className="text-xs mt-1" style={{ color: customColors.muted_color }}>
                  {customCopy.kpi_3_label}
                </div>
              </div>
              <div>
                <div
                  className="text-xl lg:text-2xl font-bold font-mono tabular-nums"
                  style={{ color: customColors.heading_color }}
                >
                  {customCopy.kpi_4_value || formatGbp(startingFloorPrice)}
                </div>
                <div className="text-xs mt-1" style={{ color: customColors.muted_color }}>
                  {customCopy.kpi_4_label}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
};
