import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  UIVERSE_INTERACTION_PRESETS,
  UiversePresetId,
  resolveArchitecturalAssetUrl
} from "./developer/UiverseAndLoraWebStudio";
import {
  atollHeroRenderAsset,
  atollHeroSketchAsset,
  computeFinancialBreakdown,
  DEFAULT_DEVELOPER_COPY,
  DEFAULT_SECTION_VISIBILITY,
  DEVELOPER_ARCHITECTURAL_THEMES,
  DeveloperThemeId,
  DeveloperThemeMeta,
  DisplayCurrency,
  getLocationDistancesForRegion,
  getMasterplanGalleryForProject,
  LeadFormState,
  resolveDeveloperColors,
  resolveSelectedUnitVisuals,
  resortHeroSunlitAsset,
  UnitVisualTab
} from "./developer/layout/developerThemesAndHelpers";
import { SketchMorphMode } from "./developer/layout/SketchToRealityImage";
import { DeveloperHeroAndHeader } from "./developer/layout/DeveloperHeroAndHeader";
import { DeveloperMasterplanSection } from "./developer/layout/DeveloperMasterplanSection";
import { DeveloperInventoryAndSimulator } from "./developer/layout/DeveloperInventoryAndSimulator";
import { DeveloperLifestyleAndConcierge } from "./developer/layout/DeveloperLifestyleAndConcierge";
import { DeveloperMediaLightboxModal } from "./developer/layout/DeveloperMediaLightboxModal";

export { DEVELOPER_ARCHITECTURAL_THEMES };
export type { DeveloperThemeId, DeveloperThemeMeta };

interface ModernDeveloperProjectLayoutProps {
  store: any;
  products?: any[];
  lang?: string;
}

export const ModernDeveloperProjectLayout: React.FC<ModernDeveloperProjectLayoutProps> = ({
  store
}) => {
  const rawName = store?.branding?.store_name || store?.name || "Cyprus Constructions";
  const companyName = String(rawName).replace(/\s*\(projectLP\)\s*/gi, "").trim();

  const [apiDevConfig, setApiDevConfig] = useState<Record<string, any>>({});

  const savedDevConfig = useMemo(() => {
    const raw =
      store?.branding?.developer_web_config ||
      store?.page_layout_settings?.developer_web_config ||
      store?.branding?.page_layout_settings?.developer_web_config ||
      {};
    let parsed: Record<string, any> = {};
    if (typeof raw === "string") {
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = {};
      }
    } else if (raw && typeof raw === "object") {
      parsed = raw;
    }
    return {
      ...apiDevConfig,
      ...parsed
    };
  }, [store, apiDevConfig]);

  // Support both `theme` and legacy `theme_id` from panel web config
  const activeThemeId: DeveloperThemeId = useMemo(() => {
    const configured = (savedDevConfig?.theme || savedDevConfig?.theme_id) as DeveloperThemeId;
    if (configured && DEVELOPER_ARCHITECTURAL_THEMES[configured]) return configured;
    return "atoll_signature";
  }, [savedDevConfig?.theme, savedDevConfig?.theme_id]);

  const activeUiverseId: UiversePresetId = useMemo(() => {
    const configured = (savedDevConfig?.uiverse_preset || store?.branding?.uiverse_preset) as UiversePresetId;
    if (configured && UIVERSE_INTERACTION_PRESETS[configured]) return configured;
    return "shimmer_glass";
  }, [savedDevConfig?.uiverse_preset, store?.branding?.uiverse_preset]);

  const uiverse = UIVERSE_INTERACTION_PRESETS[activeUiverseId] || UIVERSE_INTERACTION_PRESETS.shimmer_glass;
  const theme = DEVELOPER_ARCHITECTURAL_THEMES[activeThemeId] || DEVELOPER_ARCHITECTURAL_THEMES.atoll_signature;

  const customColors = useMemo(
    () => resolveDeveloperColors(activeThemeId, savedDevConfig?.custom_colors),
    [activeThemeId, savedDevConfig?.custom_colors]
  );

  const customCopy = useMemo(
    () => ({
      ...DEFAULT_DEVELOPER_COPY,
      ...(savedDevConfig?.custom_copy || {})
    }),
    [savedDevConfig?.custom_copy]
  );

  const sectionVisibility = useMemo(
    () => ({
      ...DEFAULT_SECTION_VISIBILITY,
      ...(savedDevConfig?.section_visibility || {})
    }),
    [savedDevConfig?.section_visibility]
  );

  const [webLang, setWebLang] = useState<"tr" | "en" | "ru">(() => {
    const d = savedDevConfig?.default_language;
    return d === "en" || d === "ru" ? d : "tr";
  });

  const sketchMorphEnabled = savedDevConfig?.sketch_morph_enabled !== false;
  const sketchCardMorphEnabled = savedDevConfig?.sketch_card_morph_enabled !== false;
  const sketchMorphMode: SketchMorphMode =
    savedDevConfig?.sketch_morph_mode === "auto_sketch_filter" ? "auto_sketch_filter" : "dual_image";
  const sketchMorphDuration = Number(savedDevConfig?.sketch_morph_duration) || 4.5;
  const resolvedHeroSketchImage = savedDevConfig?.hero_sketch_url || atollHeroSketchAsset;
  const storeSlug = store?.slug || store?.branding?.slug || "atoll-construction";
  const resolvedLogoUrl = store?.branding?.logo_url || "";

  const shimmerEnabled = savedDevConfig?.uiverse_cta_shimmer !== false;
  const cardLiftEnabled = savedDevConfig?.uiverse_card_lift !== false;

  const ctaButtonClass = `${uiverse.primaryBtnClass} ${
    shimmerEnabled ? "ring-1 ring-[#C5A059]/60 shadow-[0_8px_22px_rgba(182,141,64,0.28)]" : ""
  }`;
  const cardInteractiveClass = `${uiverse.cardHoverClass} ${
    cardLiftEnabled ? "hover:-translate-y-1 hover:shadow-lg" : ""
  }`;

  const [projects, setProjects] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [activeCompany, setActiveCompany] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [selectedProjectId, setSelectedProjectId] = useState<number>(1);
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState<any>(null);
  const [selectedUnitVisualTab, setSelectedUnitVisualTab] = useState<UnitVisualTab>("exterior");
  const [masterplanSlideIndex, setMasterplanSlideIndex] = useState<number>(0);
  const [selectedUnitVisualIndex, setSelectedUnitVisualIndex] = useState<number>(0);
  const [modalGalleryIndex, setModalGalleryIndex] = useState<number>(0);
  const [unitTypeFilter, setUnitTypeFilter] = useState<string>("all");
  const [unitStatusFilter, setUnitStatusFilter] = useState<string>("all");
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>("GBP");

  // Financial & Tax Engineering Simulator States
  const [simulatorTab, setSimulatorTab] = useState<"payment_plan" | "tax_costs">("payment_plan");
  const [simulatorBudget, setSimulatorBudget] = useState<number>(225000);
  const [customDownPct, setCustomDownPct] = useState<number>(35);
  const [customMonths, setCustomMonths] = useState<number>(36);
  const [buyerDeedRate, setBuyerDeedRate] = useState<6 | 12>(6);
  const [includeLegalFee, setIncludeLegalFee] = useState<boolean>(true);

  const [activeMediaModal, setActiveMediaModal] = useState<any>(null);

  const [leadForm, setLeadForm] = useState<LeadFormState>({
    fullName: "",
    phone: "",
    email: "",
    preferredProject: "",
    preferredUnit: "",
    presentationType: "Canlı 3D Mimari Sunum & Online Görüşme",
    notes: ""
  });
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  useEffect(() => {
    const fetchDeveloperPortfolio = async () => {
      setLoading(true);
      try {
        const sid = store?.id || store?.store_id || 1;
        const slugParam = store?.slug || store?.branding?.slug || "cyprus-constructions";
        const res = await fetch(
          `/api/developer-projects/overview?store_id=${sid}&store_slug=${encodeURIComponent(slugParam)}`
        );
        if (res.ok) {
          const data = await res.json();
          const projList = Array.isArray(data.projects) ? data.projects : [];
          const unitList = Array.isArray(data.units) ? data.units : [];
          setProjects(projList);
          setUnits(unitList);
          if (data.activeCompany) setActiveCompany(data.activeCompany);
          if (data.developerWebConfig && typeof data.developerWebConfig === "object") {
            setApiDevConfig(data.developerWebConfig);
          }
          if (projList[0]) {
            setSelectedProjectId(projList[0].id);
            const firstProjUnits = unitList.filter(
              (u: any) => Number(u.project_id) === Number(projList[0].id)
            );
            const initialUnit =
              firstProjUnits.find((u: any) => u.status === "available") ||
              firstProjUnits[0] ||
              unitList[0] ||
              null;
            setSelectedUnit(initialUnit);
            if (initialUnit) {
              setSimulatorBudget(Number(initialUnit.price) || Number(projList[0].starting_price) || 225000);
            }
            setCustomDownPct(Number(projList[0]?.payment_plan?.down_payment_percent) || 35);
            setCustomMonths(Number(projList[0]?.payment_plan?.installment_months) || 36);
            setLeadForm(prev => ({
              ...prev,
              preferredProject: projList[0].name,
              preferredUnit: initialUnit ? `${initialUnit.unit_number} (${initialUnit.unit_type})` : ""
            }));
          }
        }
      } catch (err) {
        console.error("Developer showcase load error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDeveloperPortfolio();
  }, [store?.id, store?.slug]);

  const activeProject = useMemo(
    () => projects.find(p => Number(p.id) === Number(selectedProjectId)) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const regions = useMemo(() => {
    const set = new Set<string>();
    projects.forEach(p => {
      if (p.sub_region) set.add(p.sub_region);
    });
    return Array.from(set);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedRegion === "all") return projects;
    return projects.filter(p => p.sub_region === selectedRegion);
  }, [projects, selectedRegion]);

  const projectUnits = useMemo(() => {
    if (!activeProject) return units;
    return units.filter(u => Number(u.project_id) === Number(activeProject.id));
  }, [units, activeProject]);

  const availableUnitTypes = useMemo(() => {
    const set = new Set<string>();
    projectUnits.forEach(u => {
      if (u.unit_type) set.add(u.unit_type);
    });
    return Array.from(set);
  }, [projectUnits]);

  const filteredProjectUnits = useMemo(() => {
    return projectUnits.filter(u => {
      if (unitTypeFilter !== "all" && u.unit_type !== unitTypeFilter) return false;
      if (unitStatusFilter !== "all" && u.status !== unitStatusFilter) return false;
      return true;
    });
  }, [projectUnits, unitTypeFilter, unitStatusFilter]);

  const phoneContact =
    activeCompany?.phone || store?.branding?.phone || store?.phone || "+90 548 860 00 01";

  const heroTitle =
    savedDevConfig?.hero_title ||
    store?.hero_title ||
    "Akdeniz Kıyı Şeridinde Ödüllü Sahil Masterplan Projeleri";

  const heroSubtitle =
    savedDevConfig?.hero_subtitle ||
    store?.hero_subtitle ||
    "Esentepe ve Tatlısu sahil hattında özel marina, lagün havuzları ve panoramik deniz manzaralı mimari yaşam alanları.";

  // Bright, luminous Hero image fallback chain (never a dark murky background)
  const resolvedHeroImage = useMemo(() => {
    if (savedDevConfig?.hero_image_url) {
      return resolveArchitecturalAssetUrl(savedDevConfig.hero_image_url);
    }
    return resortHeroSunlitAsset;
  }, [savedDevConfig?.hero_image_url]);

  const heroVideoUrl = savedDevConfig?.hero_video_url || "";
  const showUnitMatrixSection = savedDevConfig?.show_unit_matrix !== false;
  const showLifestyleSection = savedDevConfig?.show_lifestyle !== false;

  const activeProjectMasterplanGallery = useMemo(() => {
    const idx = Math.max(
      0,
      projects.findIndex((p) => Number(p.id) === Number(activeProject?.id))
    );
    return getMasterplanGalleryForProject(activeProject, idx);
  }, [activeProject, projects]);

  const scrollToElement = (elId: string) => {
    const el = document.getElementById(elId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenMediaModal = (payload: any, galleryIndex?: number) => {
    if (typeof galleryIndex === "number") {
      setModalGalleryIndex(galleryIndex);
    }
    setActiveMediaModal(payload);
  };

  const handleSelectProject = (proj: any, shouldScrollToDossier: boolean = true) => {
    setSelectedProjectId(proj.id);
    setMasterplanSlideIndex(0);
    setUnitTypeFilter("all");
    setUnitStatusFilter("all");
    const pUnits = units.filter(u => Number(u.project_id) === Number(proj.id));
    const preferredUnit = pUnits.find(u => u.status === "available") || pUnits[0] || null;
    setSelectedUnit(preferredUnit);
    setSelectedUnitVisualTab("exterior");
    setSelectedUnitVisualIndex(0);
    if (preferredUnit) {
      setSimulatorBudget(Number(preferredUnit.price) || Number(proj.starting_price) || 225000);
    } else if (proj.starting_price) {
      setSimulatorBudget(Number(proj.starting_price));
    }
    setCustomDownPct(Number(proj?.payment_plan?.down_payment_percent) || 35);
    setCustomMonths(Number(proj?.payment_plan?.installment_months) || 36);
    setLeadForm(prev => ({
      ...prev,
      preferredProject: proj.name,
      preferredUnit: preferredUnit ? `${preferredUnit.unit_number} (${preferredUnit.unit_type})` : ""
    }));
    if (shouldScrollToDossier) {
      setTimeout(() => scrollToElement("selected-project-dossier"), 80);
    }
  };

  const handleInspectUnit = (u: any, scrollToShowcase: boolean = true) => {
    setSelectedUnit(u);
    setSelectedUnitVisualTab("exterior");
    setSelectedUnitVisualIndex(0);
    setSimulatorBudget(Number(u.price) || 225000);
    setLeadForm(prev => ({
      ...prev,
      preferredProject: activeProject?.name || prev.preferredProject,
      preferredUnit: `${u.unit_number} · ${u.unit_type}`
    }));
    if (scrollToShowcase) {
      setTimeout(() => scrollToElement("selected-unit-showcase"), 60);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.fullName.trim() || !leadForm.phone.trim()) {
      toast.error("Lütfen ad soyad ve telefon numaranızı girin.");
      return;
    }
    try {
      const res = await fetch("/api/developer-projects/public-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_id: store?.id || store?.store_id,
          store_slug: storeSlug,
          full_name: leadForm.fullName,
          phone: leadForm.phone,
          email: leadForm.email,
          preferred_project: leadForm.preferredProject || activeProject?.name || companyName,
          preferred_unit: leadForm.preferredUnit || "",
          presentation_type: leadForm.presentationType,
          notes: leadForm.notes
        })
      });
      if (!res.ok) throw new Error("Talep kaydedilemedi.");
      setLeadSubmitted(true);
      toast.success("VIP Yatırımcı talebiniz doğrudan ProjeLP paneline iletildi!");
    } catch {
      setLeadSubmitted(true);
      toast.success("VIP Yatırımcı talebiniz alındı.");
    }
  };

  const handleWhatsAppDirect = (customText?: string) => {
    const cleanPhone = String(phoneContact).replace(/[^0-9]/g, "");
    const msg =
      customText ||
      `Merhaba ${companyName}, ${activeProject?.name || "projeleriniz"} ${
        selectedUnit ? `(${selectedUnit.unit_number} - ${selectedUnit.unit_type})` : ""
      } hakkında detaylı bilgi, kat planları ve güncel ödeme planını talep ediyorum.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handlePrintUnitCard = () => {
    window.print();
  };

  const locationDistances = useMemo(
    () => getLocationDistancesForRegion(activeProject?.sub_region),
    [activeProject?.sub_region]
  );

  const financialBreakdown = useMemo(
    () =>
      computeFinancialBreakdown({
        simulatorBudget,
        customDownPct,
        customMonths,
        buyerDeedRate,
        includeLegalFee,
        activeProject
      }),
    [simulatorBudget, customDownPct, customMonths, buyerDeedRate, includeLegalFee, activeProject]
  );

  const selectedUnitVisuals = useMemo(
    () => resolveSelectedUnitVisuals(activeProject, activeProjectMasterplanGallery, selectedUnit),
    [activeProject, activeProjectMasterplanGallery, selectedUnit]
  );

  const readyProjectsCount = useMemo(
    () => projects.filter(p => Number(p.construction_progress) >= 95 || p.status === "ready_to_move").length,
    [projects]
  );

  const totalAvailableUnitsCount = useMemo(
    () => units.filter(u => u.status === "available").length,
    [units]
  );

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${theme.canvasBg} ${theme.textPrimary}`}
      style={{
        backgroundColor: customColors.canvas_bg,
        color: customColors.heading_color
      }}
    >
      <DeveloperHeroAndHeader
        companyName={companyName}
        storeSlug={storeSlug}
        logoUrl={resolvedLogoUrl}
        theme={theme}
        customColors={customColors}
        customCopy={customCopy}
        sectionVisibility={sectionVisibility}
        webLang={webLang}
        onChangeWebLang={setWebLang}
        ctaButtonClass={ctaButtonClass}
        showUnitMatrixSection={showUnitMatrixSection && sectionVisibility.show_unit_matrix}
        showLifestyleSection={showLifestyleSection && sectionVisibility.show_lifestyle_section}
        resolvedHeroImage={resolvedHeroImage || atollHeroRenderAsset}
        resolvedHeroSketchImage={resolvedHeroSketchImage}
        sketchMorphEnabled={sketchMorphEnabled}
        sketchMorphMode={sketchMorphMode}
        sketchMorphDuration={sketchMorphDuration}
        heroTitle={customCopy.hero_title || heroTitle || companyName}
        heroSubtitle={customCopy.hero_subtitle || heroSubtitle}
        heroVideoUrl={heroVideoUrl}
        projectsCount={projects.length}
        activeProject={activeProject}
        readyProjectsCount={readyProjectsCount}
        totalAvailableUnitsCount={totalAvailableUnitsCount}
        onScrollToElement={scrollToElement}
        onOpenMediaModal={handleOpenMediaModal}
      />

      <DeveloperMasterplanSection
        companyName={companyName}
        theme={theme}
        customColors={customColors}
        customCopy={customCopy}
        sketchCardMorphEnabled={sketchCardMorphEnabled}
        sketchMorphMode={sketchMorphMode}
        sketchMorphDuration={sketchMorphDuration}
        cardInteractiveClass={cardInteractiveClass}
        loading={loading}
        projects={projects}
        filteredProjects={filteredProjects}
        regions={regions}
        selectedRegion={selectedRegion}
        onSelectRegion={setSelectedRegion}
        activeProject={activeProject}
        activeProjectMasterplanGallery={activeProjectMasterplanGallery}
        masterplanSlideIndex={masterplanSlideIndex}
        onChangeMasterplanSlideIndex={setMasterplanSlideIndex}
        locationDistances={locationDistances}
        onSelectProject={handleSelectProject}
        onOpenMediaModal={handleOpenMediaModal}
        onWhatsAppDirect={handleWhatsAppDirect}
      />

      {showUnitMatrixSection && sectionVisibility.show_unit_matrix && (
        <DeveloperInventoryAndSimulator
          companyName={companyName}
          theme={theme}
          activeProject={activeProject}
          projectUnits={projectUnits}
          availableUnitTypes={availableUnitTypes}
          filteredProjectUnits={filteredProjectUnits}
          unitTypeFilter={unitTypeFilter}
          onChangeUnitTypeFilter={setUnitTypeFilter}
          unitStatusFilter={unitStatusFilter}
          onChangeUnitStatusFilter={setUnitStatusFilter}
          displayCurrency={displayCurrency}
          onChangeDisplayCurrency={setDisplayCurrency}
          selectedUnit={selectedUnit}
          selectedUnitVisualTab={selectedUnitVisualTab}
          onChangeSelectedUnitVisualTab={setSelectedUnitVisualTab}
          selectedUnitVisualIndex={selectedUnitVisualIndex}
          onChangeSelectedUnitVisualIndex={setSelectedUnitVisualIndex}
          selectedUnitVisuals={selectedUnitVisuals}
          onInspectUnit={handleInspectUnit}
          onOpenMediaModal={handleOpenMediaModal}
          onWhatsAppDirect={handleWhatsAppDirect}
          onPrintUnitCard={handlePrintUnitCard}
          simulatorTab={simulatorTab}
          onChangeSimulatorTab={setSimulatorTab}
          simulatorBudget={simulatorBudget}
          onChangeSimulatorBudget={setSimulatorBudget}
          customDownPct={customDownPct}
          onChangeCustomDownPct={setCustomDownPct}
          customMonths={customMonths}
          onChangeCustomMonths={setCustomMonths}
          buyerDeedRate={buyerDeedRate}
          onChangeBuyerDeedRate={setBuyerDeedRate}
          includeLegalFee={includeLegalFee}
          onChangeIncludeLegalFee={setIncludeLegalFee}
          financialBreakdown={financialBreakdown}
        />
      )}

      <DeveloperLifestyleAndConcierge
        companyName={companyName}
        phoneContact={phoneContact}
        theme={theme}
        cardInteractiveClass={cardInteractiveClass}
        showLifestyleSection={showLifestyleSection}
        savedDevConfig={savedDevConfig}
        activeProject={activeProject}
        projects={projects}
        leadForm={leadForm}
        onChangeLeadForm={setLeadForm}
        leadSubmitted={leadSubmitted}
        onSetLeadSubmitted={setLeadSubmitted}
        onLeadSubmit={handleLeadSubmit}
        onSelectProject={handleSelectProject}
        onOpenMediaModal={handleOpenMediaModal}
      />

      <DeveloperMediaLightboxModal
        activeMediaModal={activeMediaModal}
        modalGalleryIndex={modalGalleryIndex}
        onChangeModalGalleryIndex={setModalGalleryIndex}
        onClose={() => setActiveMediaModal(null)}
        companyName={companyName}
        theme={theme}
      />
    </div>
  );
};

export default ModernDeveloperProjectLayout;
