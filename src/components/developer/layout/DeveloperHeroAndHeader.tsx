import React from "react";
import { ArrowRight, ArrowUpRight, Globe, Handshake, Layers, Play } from "lucide-react";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperSectionVisibility,
  DeveloperThemeMeta,
  atollHeroSketchAsset,
  formatGbp,
  resortHeroSunlitAsset
} from "./developerThemesAndHelpers";
import { SketchMorphMode, SketchToRealityImage } from "./SketchToRealityImage";

interface DeveloperHeroAndHeaderProps {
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
  heroTitle: string;
  heroSubtitle: string;
  heroVideoUrl: string;
  projectsCount: number;
  activeProject: any;
  readyProjectsCount: number;
  totalAvailableUnitsCount: number;
  onScrollToElement: (elId: string) => void;
  onOpenMediaModal: (payload: any) => void;
}

const NAV_I18N: Record<
  "tr" | "en" | "ru",
  {
    projects: string;
    inventory: string;
    payment: string;
    lifestyle: string;
    contact: string;
    b2bPortal: string;
    vipCta: string;
    livePriceBtn: string;
    featuredLabel: string;
    deliveryLabel: string;
    startingLabel: string;
    availUnitsLabel: string;
    progressLabel: string;
    openDossierBtn: string;
  }
> = {
  tr: {
    projects: "Projeler",
    inventory: "Canlı Müsaitlik",
    payment: "Ödeme Planı",
    lifestyle: "Yaşam & Konum",
    contact: "İletişim",
    b2bPortal: "B2B Acente Portalı",
    vipCta: "VIP Sunum",
    livePriceBtn: "Canlı Fiyat & Stok",
    featuredLabel: "Öne Çıkan Proje",
    deliveryLabel: "Teslim",
    startingLabel: "Başlangıç",
    availUnitsLabel: "Müsait",
    progressLabel: "İnşaat",
    openDossierBtn: "Kat Planları & Müsaitliği Aç"
  },
  en: {
    projects: "Projects",
    inventory: "Live Availability",
    payment: "Payment Plan",
    lifestyle: "Lifestyle",
    contact: "Contact",
    b2bPortal: "B2B Agency Portal",
    vipCta: "VIP Consultation",
    livePriceBtn: "Live Inventory",
    featuredLabel: "Featured Development",
    deliveryLabel: "Handover",
    startingLabel: "Starting From",
    availUnitsLabel: "Available",
    progressLabel: "Progress",
    openDossierBtn: "Open Floorplans & Units"
  },
  ru: {
    projects: "Проекты",
    inventory: "Наличие",
    payment: "Рассрочка",
    lifestyle: "Локация",
    contact: "Контакты",
    b2bPortal: "B2B Портал",
    vipCta: "VIP Консультация",
    livePriceBtn: "Прайс и наличие",
    featuredLabel: "Флагманский проект",
    deliveryLabel: "Сдача",
    startingLabel: "От",
    availUnitsLabel: "Доступно",
    progressLabel: "Готовность",
    openDossierBtn: "Планировки и наличие"
  }
};

export const DeveloperHeroAndHeader: React.FC<DeveloperHeroAndHeaderProps> = ({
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
  heroTitle,
  heroSubtitle,
  heroVideoUrl,
  projectsCount,
  activeProject,
  readyProjectsCount,
  totalAvailableUnitsCount,
  onScrollToElement,
  onOpenMediaModal
}) => {
  const N = NAV_I18N[webLang] || NAV_I18N.tr;
  const startingFloorPrice = activeProject?.starting_price || 89000;

  return (
    <>
      {/* 1. TOP BAR CONTRACT (Clean 3-Zone Architectural Header, 100% Panel-Controlled Colors & Logo) */}
      <header
        className="sticky top-0 z-40 flex items-center justify-between gap-6 px-6 lg:px-12 py-3 border-b backdrop-blur-md transition-colors"
        style={{
          backgroundColor: `${customColors.card_bg}F2`,
          borderColor: `${customColors.muted_color}28`,
          color: customColors.heading_color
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
              color: customColors.heading_color
            }}
          >
            <Globe className="w-3.5 h-3.5" style={{ color: customColors.accent_color }} />
            <select
              value={webLang}
              onChange={(e) => onChangeWebLang(e.target.value as "tr" | "en" | "ru")}
              aria-label="Language"
              className="bg-transparent outline-none cursor-pointer text-xs font-bold"
            >
              <option value="tr" className="text-slate-900 bg-white">TR</option>
              <option value="en" className="text-slate-900 bg-white">EN</option>
              <option value="ru" className="text-slate-900 bg-white">RU</option>
            </select>
          </div>

          {sectionVisibility.show_b2b_agency_link && (
            <a
              href={`/b2b-portal/${storeSlug || "atoll-construction"}`}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
              style={{
                borderColor: `${customColors.accent_color}66`,
                color: customColors.heading_color
              }}
            >
              <Handshake className="w-3.5 h-3.5" style={{ color: customColors.accent_color }} />
              <span>{N.b2bPortal}</span>
            </a>
          )}

          <a
            href="#investor-concierge"
            className={`px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 rounded-lg transition-opacity hover:opacity-90 ${ctaButtonClass}`}
            style={{
              backgroundColor: customColors.button_bg,
              color: customColors.button_text
            }}
          >
            {customCopy.hero_cta_secondary || N.vipCta}
          </a>
        </div>
      </header>

      {/* 2. SKETCH-TO-REALITY ARCHITECTURAL HERO */}
      <section
        id="top"
        className="relative w-full overflow-hidden border-b"
        style={{ borderColor: `${customColors.muted_color}25` }}
      >
        <div className="relative min-h-[560px] lg:min-h-[630px] w-full flex flex-col justify-end">
          <div className="absolute inset-0 z-0 overflow-hidden bg-slate-900">
            <SketchToRealityImage
              renderSrc={resolvedHeroImage || resortHeroSunlitAsset}
              sketchSrc={resolvedHeroSketchImage || atollHeroSketchAsset}
              alt={`${companyName} Mimari Projeler`}
              enabled={sketchMorphEnabled}
              mode={sketchMorphMode}
              durationSec={sketchMorphDuration}
              showInteractiveToggle={true}
              className="w-full h-full"
            />
            {/* Measured gradient scrim ONLY for bottom-left typography contrast */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(50deg, ${customColors.hero_overlay_bg}D4 0%, ${customColors.hero_overlay_bg}55 48%, transparent 100%)`
              }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-12 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div
                className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider uppercase"
                style={{ color: customColors.hero_accent_color }}
              >
                <span>{customCopy.hero_eyebrow}</span>
                {customCopy.header_badge && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{customCopy.header_badge}</span>
                  </>
                )}
              </div>

              <h1
                className={`font-semibold leading-[1.08] tracking-tight max-w-3xl [text-wrap:balance] drop-shadow-sm ${theme.headingFontClass}`}
                style={{
                  fontSize: "clamp(2.25rem, 4.1vw, 3.75rem)",
                  color: customColors.hero_text_color
                }}
              >
                {heroTitle}
              </h1>

              <p
                className="text-base lg:text-lg max-w-2xl leading-relaxed font-normal drop-shadow-xs opacity-95"
                style={{ color: customColors.hero_text_color }}
              >
                {heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="#masterplan-portfolio"
                  className={`px-6 py-3 rounded-xl text-xs font-bold tracking-wide flex items-center gap-2 whitespace-nowrap transition-opacity hover:opacity-90 ${ctaButtonClass}`}
                  style={{
                    backgroundColor: customColors.accent_color,
                    color: "#0F172A"
                  }}
                >
                  <span>
                    {customCopy.hero_cta_primary || `Projeleri Keşfet`} ({projectsCount})
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                {showUnitMatrixSection && (
                  <a
                    href="#unit-availability"
                    className="px-5 py-3 rounded-xl bg-white/95 hover:bg-white text-slate-900 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shadow-sm transition-colors"
                  >
                    <Layers className="w-4 h-4" style={{ color: customColors.accent_color }} />
                    <span>{N.livePriceBtn}</span>
                  </a>
                )}

                {heroVideoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaModal({
                        name: `${companyName} — Proje Tanıtım Filmi`,
                        category: "Tanıtım Videosu",
                        type: "video",
                        videoUrl: heroVideoUrl,
                        cover: resolvedHeroImage,
                        projectName: activeProject?.name || companyName
                      })
                    }
                    className="px-4 py-3 rounded-xl bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-sm text-white border border-white/30 text-xs font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-300" />
                    <span>Tanıtım Filmini İzle</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Flagship Project Spotlight Card */}
            {activeProject && (
              <div
                className="lg:col-span-4 backdrop-blur-md border rounded-2xl p-5 space-y-3.5 shadow-xl"
                style={{
                  backgroundColor: `${customColors.card_bg}F5`,
                  borderColor: `${customColors.accent_color}45`,
                  color: customColors.heading_color
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: customColors.accent_color }}>
                    {N.featuredLabel}
                  </span>
                  <span className="font-mono font-medium" style={{ color: customColors.body_color }}>
                    {N.deliveryLabel}: {activeProject.completion_date}
                  </span>
                </div>
                <div>
                  <h2
                    className={`text-xl font-semibold ${theme.headingFontClass}`}
                    style={{ color: customColors.heading_color }}
                  >
                    {activeProject.name}
                  </h2>
                  <p
                    className="text-xs line-clamp-2 mt-1 leading-relaxed"
                    style={{ color: customColors.muted_color }}
                  >
                    {activeProject.concept_tagline || activeProject.description}
                  </p>
                </div>
                <div
                  className="grid grid-cols-3 gap-2 pt-2.5 border-t text-center"
                  style={{ borderColor: `${customColors.muted_color}25` }}
                >
                  <div>
                    <div className="text-[11px]" style={{ color: customColors.muted_color }}>
                      {N.startingLabel}
                    </div>
                    <div
                      className="text-sm font-semibold font-mono tabular-nums mt-0.5"
                      style={{ color: customColors.accent_color }}
                    >
                      {formatGbp(activeProject.starting_price)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px]" style={{ color: customColors.muted_color }}>
                      {N.availUnitsLabel}
                    </div>
                    <div className="text-sm font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
                      {activeProject.available_units} / {activeProject.total_units}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px]" style={{ color: customColors.muted_color }}>
                      {N.progressLabel}
                    </div>
                    <div
                      className="text-sm font-semibold font-mono tabular-nums mt-0.5"
                      style={{ color: customColors.heading_color }}
                    >
                      %{activeProject.construction_progress}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onScrollToElement("selected-project-dossier")}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: customColors.button_bg,
                    color: customColors.button_text
                  }}
                >
                  <span>{N.openDossierBtn}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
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
              borderColor: `${customColors.muted_color}25`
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
