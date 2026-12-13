import React, { useEffect, useMemo, useRef, useState } from "react";
import { FolderSync } from "lucide-react";
import { toast } from "sonner";
import {
  DeveloperProjectSuiteProps,
  InventoryViewMode,
  ProjectSubTab,
  SuiteTab,
  printProjectSheet,
} from "./developerProjectUtils";
import {
  DeveloperProjectEditForm,
  DeveloperUnitRevisionForm,
} from "./DeveloperProjectForms";
import { DeveloperGroupRevisionForm } from "./inventory/DeveloperInventoryForms";
import { DeveloperShowcaseTab } from "./DeveloperShowcaseTab";
import { DeveloperInventoryTab } from "./DeveloperInventoryTab";
import { DeveloperCompareTab } from "./DeveloperCompareTab";
import { DeveloperEventsTab } from "./DeveloperEventsTab";
import { DeveloperStaffTab } from "./DeveloperStaffTab";
import { DeveloperMediaLightboxModal } from "./DeveloperMediaLightboxModal";
import { DeveloperB2BAgenciesTab } from "./b2b/DeveloperB2BAgenciesTab";
import { DeveloperVipLeadsTab } from "./b2b/DeveloperVipLeadsTab";
import DeveloperB2BDataRoomPage from "./b2b/DeveloperB2BDataRoomPage";
import {
  computeAvailableBlocks,
  computeBlockStackingMatrix,
  computeFilteredUnits,
  computeProjectPropertyTypes,
  computeSelectedProjectUnits,
  computeUnitTypeGroups,
  getDeveloperAuthHeaders,
  normalizeSuiteTab,
  shareCommonAreasPackage,
  shareMediaAsset,
  sharePropertyTypePackage,
} from "./suite/developerSuiteSelectors";
import { useDeveloperUnitActions } from "./suite/useDeveloperUnitActions";
import { useDeveloperAdminActions } from "./suite/useDeveloperAdminActions";
import { useDeveloperMediaActions } from "./suite/useDeveloperMediaActions";
import { DeveloperSuiteHeader } from "./suite/DeveloperSuiteHeader";

export type { SuiteTab };

export const DeveloperProjectSuite: React.FC<DeveloperProjectSuiteProps> = ({
  storeId,
  branding,
  user,
  initialSection,
  onBackToPortfolio,
}) => {
  const [activeTab, setActiveTab] = useState<SuiteTab>(normalizeSuiteTab(initialSection));
  const [loading, setLoading] = useState<boolean>(true);
  const [isDashboardOpen, setIsDashboardOpen] = useState<boolean>(false);

  const [projectViewMode, setProjectViewMode] = useState<"grid" | "single">("single");
  const [projectSubTab, setProjectSubTab] = useState<ProjectSubTab>("property_types");
  const [selectedPropertyTypeKey, setSelectedPropertyTypeKey] = useState<string>("");
  const [propertyTypeLayer, setPropertyTypeLayer] = useState<
    "overview" | "photos" | "videos" | "floorplans" | "units"
  >("overview");

  const [companies, setCompanies] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [agencies, setAgencies] = useState<any[]>([]);
  const [globalAgencyPool, setGlobalAgencyPool] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [storeMeta, setStoreMeta] = useState<any>(null);
  const [internalStaff, setInternalStaff] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [, setDriveMeta] = useState<any>(null);

  useEffect(() => {
    if (initialSection) {
      setActiveTab(normalizeSuiteTab(initialSection));
    }
  }, [initialSection]);

  const [selectedProjectId, setSelectedProjectId] = useState<number>(0);
  const [activeProjectDetail, setActiveProjectDetail] = useState<any | null>(null);
  const [mediaCategoryFilter, setMediaCategoryFilter] = useState<string>("all");
  const [previewAsset, setPreviewAsset] = useState<any | null>(null);

  const [inventoryViewMode, setInventoryViewMode] = useState<InventoryViewMode>("grouped_types");
  const [droneTargetUnit, setDroneTargetUnit] = useState<any | null>(null);
  const [unitStatusFilter, setUnitStatusFilter] = useState<string>("available");
  const [unitBlockFilter, setUnitBlockFilter] = useState<string>("all");
  const [unitTypeFilter, setUnitTypeFilter] = useState<string>("all");
  const [unitSearch, setUnitSearch] = useState<string>("");
  const hasInitializedFiltersRef = useRef<boolean>(false);

  const [compareLeftId, setCompareLeftId] = useState<number>(0);
  const [compareRightId, setCompareRightId] = useState<number>(0);
  const [simulatorPriceGbp, setSimulatorPriceGbp] = useState<number>(215000);

  const activeCompany = companies[0] || null;
  const rawCompanyName =
    activeCompany?.company_name || branding?.store_name || branding?.name || "Seçkin İnşaat & Geliştirme";
  const companyDisplayName = String(rawCompanyName).replace(/\s*\(projectLP\)\s*/gi, "").trim();
  const activeProjectId = Number(activeProjectDetail?.id || selectedProjectId || projects[0]?.id || 0);

  const fetchOverviewRef = useRef<() => Promise<void>>(async () => {});

  const unitActions = useDeveloperUnitActions({
    storeId,
    user,
    activeProjectId,
    setUnits,
    droneTargetUnit,
    setDroneTargetUnit,
    fetchOverview: () => fetchOverviewRef.current(),
  });

  const handleSelectSingleProject = (proj: any, openSingleView = true) => {
    if (!proj) return;
    setActiveProjectDetail(proj);
    setSelectedProjectId(Number(proj.id));
    setMediaCategoryFilter("all");
    setUnitBlockFilter("all");
    const projUnits = units.filter((u) => Number(u.project_id) === Number(proj.id));
    const firstUnitType =
      projUnits.find((u) => String(u.unit_type || "").trim())?.unit_type?.trim() || "";
    const hasAvailableInType = projUnits.some(
      (u) =>
        (!firstUnitType || String(u.unit_type || "").trim() === firstUnitType) &&
        u.status === "available"
    );
    setSelectedPropertyTypeKey(firstUnitType);
    setPropertyTypeLayer("overview");
    setUnitTypeFilter(firstUnitType || "all");
    setUnitStatusFilter(hasAvailableInType ? "available" : "all");
    unitActions.setRevisingUnit(null);
    unitActions.setNewUnitForm((prev) => ({ ...prev, project_id: Number(proj.id) }));
    unitActions.setBatchForm((prev) => ({ ...prev, project_id: Number(proj.id) }));
    if (projUnits[0]) setDroneTargetUnit(projUnits[0]);
    if (openSingleView) setProjectViewMode("single");
  };

  const adminActions = useDeveloperAdminActions({
    storeId,
    user,
    projects,
    setProjects,
    activeProjectDetail,
    setActiveProjectDetail,
    setInternalStaff,
    setEvents,
    onProjectCreated: (saved) => handleSelectSingleProject(saved, true),
  });

  const mediaActions = useDeveloperMediaActions({
    storeId,
    user,
    activeProjectDetail,
    setActiveProjectDetail,
    setProjects,
    setProjectForm: adminActions.setProjectForm,
    previewAsset,
    setPreviewAsset,
  });

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/overview?store_id=${sid}`, {
        headers: getDeveloperAuthHeaders(),
      });
      if (!res.ok) throw new Error("Veri yüklenemedi");
      const data = await res.json();
      const loadedCompanies = Array.isArray(data.companies) ? data.companies : [];
      const loadedProjects = Array.isArray(data.projects) ? data.projects : [];
      const loadedUnits = Array.isArray(data.units) ? data.units : [];
      setCompanies(loadedCompanies);
      setProjects(loadedProjects);
      setUnits(loadedUnits);
      setAgencies(Array.isArray(data.agencies) ? data.agencies : []);
      setGlobalAgencyPool(Array.isArray(data.globalAgencyPool) ? data.globalAgencyPool : []);
      setRequests(Array.isArray(data.requests) ? data.requests : []);
      setActivityLogs(Array.isArray(data.activityLogs) ? data.activityLogs : []);
      setStoreMeta(data.storeMeta || null);
      setInternalStaff(Array.isArray(data.internalStaff) ? data.internalStaff : []);
      setEvents(Array.isArray(data.events) ? data.events : []);
      setDriveMeta(data.driveSyncMeta || null);

      if (loadedProjects.length > 0) {
        const currentProj =
          (activeProjectDetail &&
            loadedProjects.find((p: any) => Number(p.id) === Number(activeProjectDetail.id))) ||
          loadedProjects[0];
        setActiveProjectDetail(currentProj);
        setSelectedProjectId(Number(currentProj.id));
        unitActions.setNewUnitForm((prev) => ({ ...prev, project_id: Number(currentProj.id) }));
        unitActions.setBatchForm((prev) => ({ ...prev, project_id: Number(currentProj.id) }));

        const projUnits = loadedUnits.filter(
          (u: any) => Number(u.project_id) === Number(currentProj.id)
        );
        if (!hasInitializedFiltersRef.current && projUnits.length > 0) {
          const firstUnitType =
            projUnits.find((u: any) => String(u.unit_type || "").trim())?.unit_type?.trim() || "";
          const hasAvailableInType = projUnits.some(
            (u: any) =>
              (!firstUnitType || String(u.unit_type || "").trim() === firstUnitType) &&
              u.status === "available"
          );
          if (firstUnitType) {
            setSelectedPropertyTypeKey(firstUnitType);
            setUnitTypeFilter(firstUnitType);
          }
          setUnitStatusFilter(hasAvailableInType ? "available" : "all");
          hasInitializedFiltersRef.current = true;
        }
        if (projUnits.length > 0) {
          setDroneTargetUnit((prev: any) =>
            prev && Number(prev.project_id) === Number(currentProj.id)
              ? projUnits.find((u: any) => u.id === prev.id) || projUnits[0]
              : projUnits[0]
          );
        }
      }

      if (loadedProjects.length >= 2 && !compareLeftId && !compareRightId) {
        const mykonos =
          loadedProjects.find((p: any) => p.name?.toLowerCase().includes("mykonos")) ||
          loadedProjects[1];
        const aloha =
          loadedProjects.find((p: any) => p.name?.toLowerCase().includes("aloha")) ||
          loadedProjects[3] ||
          loadedProjects[0];
        setCompareLeftId(mykonos.id);
        setCompareRightId(aloha.id);
      }
    } catch (err) {
      console.error("DeveloperProjectSuite fetch error:", err);
      toast.error("Proje verileri alınırken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  fetchOverviewRef.current = fetchOverview;

  useEffect(() => {
    fetchOverview();
  }, [storeId]);

  const selectedProjectUnits = useMemo(
    () => computeSelectedProjectUnits(units, activeProjectId),
    [units, activeProjectId]
  );

  const availableBlocks = useMemo(
    () =>
      computeAvailableBlocks(
        selectedProjectUnits,
        unitActions.customBlocksByProject,
        activeProjectId
      ),
    [selectedProjectUnits, unitActions.customBlocksByProject, activeProjectId]
  );

  const availableUnitTypes = useMemo(() => {
    return Array.from(
      new Set(selectedProjectUnits.map((u) => String(u.unit_type || "").trim()).filter(Boolean))
    );
  }, [selectedProjectUnits]);

  const filteredUnits = useMemo(
    () =>
      computeFilteredUnits(
        selectedProjectUnits,
        unitStatusFilter,
        unitBlockFilter,
        unitTypeFilter,
        unitSearch
      ),
    [selectedProjectUnits, unitStatusFilter, unitBlockFilter, unitTypeFilter, unitSearch]
  );

  const unitTypeGroups = useMemo(
    () => computeUnitTypeGroups(filteredUnits, activeProjectDetail),
    [filteredUnits, activeProjectDetail]
  );

  const projectPropertyTypes = useMemo(
    () => computeProjectPropertyTypes(selectedProjectUnits, activeProjectDetail),
    [selectedProjectUnits, activeProjectDetail]
  );

  const activePropertyTypeKey = useMemo(() => {
    if (
      selectedPropertyTypeKey &&
      projectPropertyTypes.some((pt) => pt.unit_type === selectedPropertyTypeKey)
    ) {
      return selectedPropertyTypeKey;
    }
    return projectPropertyTypes[0]?.unit_type || "";
  }, [selectedPropertyTypeKey, projectPropertyTypes]);

  const activePropertyType = useMemo(() => {
    return (
      projectPropertyTypes.find((pt) => pt.unit_type === activePropertyTypeKey) ||
      projectPropertyTypes[0] ||
      null
    );
  }, [projectPropertyTypes, activePropertyTypeKey]);

  const unitTypeScopedUnits = useMemo(() => {
    if (unitTypeFilter === "all") return selectedProjectUnits;
    return selectedProjectUnits.filter((u) => String(u.unit_type || "").trim() === unitTypeFilter);
  }, [selectedProjectUnits, unitTypeFilter]);

  const selectedProjectCommonAreaMedia = useMemo(() => {
    const vault: any[] = Array.isArray(activeProjectDetail?.media_vault)
      ? activeProjectDetail.media_vault
      : [];
    return vault.filter((m) => {
      const mUnitNo = String(m?.unit_number_match || "").trim();
      if (mUnitNo) return false;
      const t = String(m?.unit_type_match || "").trim().toLowerCase();
      return !t || t === "__common_area__" || t === "common_areas" || t === "all";
    });
  }, [activeProjectDetail]);

  const blockStackingMatrix = useMemo(
    () => computeBlockStackingMatrix(filteredUnits, activeProjectDetail),
    [filteredUnits, activeProjectDetail]
  );

  const filteredStaff = useMemo(() => {
    if (adminActions.staffDeptFilter === "all") return internalStaff;
    return internalStaff.filter((s) => s.department === adminActions.staffDeptFilter);
  }, [internalStaff, adminActions.staffDeptFilter]);

  const projectFolderTabs = useMemo(() => {
    const list: any[] = activeProjectDetail?.media_vault || [];
    return Array.from(
      new Set(list.map((d) => String(d?.category || "Genel Dosyalar").trim()).filter(Boolean))
    );
  }, [activeProjectDetail]);

  const filteredProjectMedia = useMemo(() => {
    const list: any[] = activeProjectDetail?.media_vault || [];
    if (mediaCategoryFilter === "all") return list;
    return list.filter((doc) => String(doc?.category || "").trim() === mediaCategoryFilter);
  }, [activeProjectDetail, mediaCategoryFilter]);

  const leftCompareProject = useMemo(
    () => projects.find((p) => Number(p.id) === Number(compareLeftId)) || projects[0],
    [projects, compareLeftId]
  );
  const rightCompareProject = useMemo(
    () =>
      projects.find((p) => Number(p.id) === Number(compareRightId)) || projects[1] || projects[0],
    [projects, compareRightId]
  );

  const contactPhone = activeCompany?.phone || branding?.phone || "+90 548 860 00 01";

  const handleSharePropertyTypePackage = (pt: any, mode: "copy" | "whatsapp") =>
    sharePropertyTypePackage(pt, mode, activeProjectDetail, companyDisplayName, contactPhone);

  const handleShareCommonAreasPackage = (mode: "copy" | "whatsapp") =>
    shareCommonAreasPackage(
      mode,
      activeProjectDetail,
      selectedProjectCommonAreaMedia,
      companyDisplayName,
      contactPhone
    );

  const handleShareMediaAsset = (item: any, mode: "copy" | "whatsapp") =>
    shareMediaAsset(item, mode, activeProjectDetail, companyDisplayName);

  const handlePrintSheet = (project: any) =>
    printProjectSheet(project, companyDisplayName, activeCompany);

  const renderProjectEditForm = (titleLabel: string) => (
    <DeveloperProjectEditForm
      titleLabel={titleLabel}
      projectForm={adminActions.projectForm}
      setProjectForm={adminActions.setProjectForm}
      uploadingCover={mediaActions.uploadingCoverImage}
      uploadingSketch={mediaActions.uploadingSketchImage}
      onUploadCoverFile={mediaActions.handleUploadProjectCoverFile}
      onUploadSketchFile={mediaActions.handleUploadProjectSketchFile}
      onSubmit={adminActions.handleSaveProject}
      onClose={() => {
        adminActions.setIsProjectFormOpen(false);
        adminActions.setEditingProjectId(null);
      }}
    />
  );

  const renderUnitRevisionForm = () => (
    <DeveloperUnitRevisionForm
      project={activeProjectDetail}
      revisingUnit={unitActions.revisingUnit}
      setRevisingUnit={unitActions.setRevisingUnit}
      activePropertyTypeKey={activePropertyTypeKey}
      availableBlocks={availableBlocks}
      savingUnitRevision={unitActions.savingUnitRevision}
      uploadingMedia={mediaActions.uploadingSectionMedia}
      onBatchUploadSectionMedia={mediaActions.handleBatchUploadSectionMedia}
      onBatchAddUrlsSectionMedia={mediaActions.handleBatchAddUrlsSectionMedia}
      onDeleteMedia={mediaActions.handleDeleteMediaFromProject}
      onDirectDownload={mediaActions.handleDirectLocalDownload}
      onPreviewAsset={setPreviewAsset}
      onSubmit={unitActions.handleSaveUnitRevision}
      onDeleteUnit={unitActions.handleDeleteUnit}
    />
  );

  if (loading) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-slate-200 flex items-center justify-center gap-3 text-slate-700 font-medium text-sm">
        <FolderSync className="w-5 h-5 animate-spin text-indigo-600" />
        <span>Proje ve medya havuzu yükleniyor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {activeTab !== "agencies" && (
        <DeveloperSuiteHeader
          companyDisplayName={companyDisplayName}
          onBackToPortfolio={onBackToPortfolio}
          projects={projects}
          activeProjectDetail={activeProjectDetail}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          projectViewMode={projectViewMode}
          setProjectViewMode={setProjectViewMode}
          eventsCount={events.length}
          agenciesCount={agencies.length}
          pendingLeadsCount={
            requests.filter(
              (r) =>
                r.status === "pending" ||
                !r.pipeline_stage ||
                r.pipeline_stage === "new"
            ).length
          }
          isDashboardOpen={isDashboardOpen}
          setIsDashboardOpen={setIsDashboardOpen}
          selectedProjectUnits={selectedProjectUnits}
          projectPropertyTypesCount={projectPropertyTypes.length}
          selectedProjectCommonAreaMediaCount={selectedProjectCommonAreaMedia.length}
          isProjectFormOpen={adminActions.isProjectFormOpen}
          editingProjectId={adminActions.editingProjectId}
          onSelectProject={(target) => {
            handleSelectSingleProject(target, true);
            if (activeTab === "compare" || activeTab === "events") setActiveTab("showcase");
          }}
          onOpenCreateProject={adminActions.openCreateProject}
        />
      )}

      {activeTab === "showcase" && (
        <DeveloperShowcaseTab
          projects={projects}
          activeProjectDetail={activeProjectDetail}
          projectViewMode={projectViewMode}
          projectSubTab={projectSubTab}
          setProjectSubTab={setProjectSubTab}
          isProjectFormOpen={adminActions.isProjectFormOpen}
          setIsProjectFormOpen={adminActions.setIsProjectFormOpen}
          editingProjectId={adminActions.editingProjectId}
          setEditingProjectId={adminActions.setEditingProjectId}
          onSelectSingleProject={handleSelectSingleProject}
          onOpenEditProject={adminActions.openEditProject}
          onPrintProjectSheet={handlePrintSheet}
          isAddMediaOpen={mediaActions.isAddMediaOpen}
          setIsAddMediaOpen={mediaActions.setIsAddMediaOpen}
          newMediaForm={mediaActions.newMediaForm}
          setNewMediaForm={mediaActions.setNewMediaForm}
          fileInputRef={mediaActions.fileInputRef}
          onDeviceFileSelect={mediaActions.handleDeviceFileSelect}
          uploadingLocalFile={mediaActions.uploadingLocalFile}
          isCustomFolderMode={mediaActions.isCustomFolderMode}
          setIsCustomFolderMode={mediaActions.setIsCustomFolderMode}
          customFolderName={mediaActions.customFolderName}
          setCustomFolderName={mediaActions.setCustomFolderName}
          availableProjectFolders={mediaActions.availableProjectFolders}
          existingDuplicateFile={mediaActions.existingDuplicateFile}
          duplicateConflictMode={mediaActions.duplicateConflictMode}
          setDuplicateConflictMode={mediaActions.setDuplicateConflictMode}
          onAddMediaToProject={mediaActions.handleAddMediaToProject}
          onOpenUploadForTarget={mediaActions.openUploadForTarget}
          uploadingSectionMedia={mediaActions.uploadingSectionMedia}
          pendingBatchFiles={mediaActions.pendingBatchFiles}
          setPendingBatchFiles={mediaActions.setPendingBatchFiles}
          onBatchUploadSectionMedia={mediaActions.handleBatchUploadSectionMedia}
          onBatchAddUrlsSectionMedia={mediaActions.handleBatchAddUrlsSectionMedia}
          onSetProjectCoverImage={mediaActions.handleSetProjectCoverImage}
          projectPropertyTypes={projectPropertyTypes}
          selectedProjectUnits={selectedProjectUnits}
          selectedProjectCommonAreaMedia={selectedProjectCommonAreaMedia}
          activePropertyTypeKey={activePropertyTypeKey}
          activePropertyType={activePropertyType}
          setSelectedPropertyTypeKey={setSelectedPropertyTypeKey}
          setUnitTypeFilter={setUnitTypeFilter}
          unitStatusFilter={unitStatusFilter}
          setUnitStatusFilter={setUnitStatusFilter}
          setInventoryViewMode={setInventoryViewMode}
          setActiveTab={setActiveTab}
          setSelectedProjectId={setSelectedProjectId}
          propertyTypeLayer={propertyTypeLayer}
          setPropertyTypeLayer={setPropertyTypeLayer}
          revisingUnit={unitActions.revisingUnit}
          setRevisingUnit={unitActions.setRevisingUnit}
          setRevisingGroup={unitActions.setRevisingGroup}
          onSharePropertyTypePackage={handleSharePropertyTypePackage}
          onShareCommonAreasPackage={handleShareCommonAreasPackage}
          onShareMediaAsset={handleShareMediaAsset}
          onDeleteUnit={unitActions.handleDeleteUnit}
          onDeleteUnitGroup={unitActions.handleDeleteUnitGroup}
          selectedPhotoIds={mediaActions.selectedPhotoIds}
          setSelectedPhotoIds={mediaActions.setSelectedPhotoIds}
          downloadingMedia={mediaActions.downloadingMedia}
          onBulkDownloadMedia={mediaActions.handleBulkDownloadMedia}
          onBulkDeleteMediaFromProject={mediaActions.handleBulkDeleteMediaFromProject}
          onDirectLocalDownload={mediaActions.handleDirectLocalDownload}
          onDeleteMediaFromProject={mediaActions.handleDeleteMediaFromProject}
          setPreviewAsset={setPreviewAsset}
          newCommonSpecForm={adminActions.newCommonSpecForm}
          setNewCommonSpecForm={adminActions.setNewCommonSpecForm}
          onAddCommonAreaSpec={adminActions.handleAddCommonAreaSpec}
          onDeleteCommonAreaSpec={adminActions.handleDeleteCommonAreaSpec}
          mediaCategoryFilter={mediaCategoryFilter}
          setMediaCategoryFilter={setMediaCategoryFilter}
          projectFolderTabs={projectFolderTabs}
          filteredProjectMedia={filteredProjectMedia}
        />
      )}

      {activeTab === "inventory" && (
        <DeveloperInventoryTab
          projects={projects}
          activeProjectDetail={activeProjectDetail}
          activeProjectId={activeProjectId}
          selectedProjectUnits={selectedProjectUnits}
          filteredUnits={filteredUnits}
          unitTypeGroups={unitTypeGroups}
          unitTypeScopedUnits={unitTypeScopedUnits}
          blockStackingMatrix={blockStackingMatrix}
          availableBlocks={availableBlocks}
          availableUnitTypes={availableUnitTypes}
          inventoryViewMode={inventoryViewMode}
          setInventoryViewMode={setInventoryViewMode}
          unitBlockFilter={unitBlockFilter}
          setUnitBlockFilter={setUnitBlockFilter}
          unitTypeFilter={unitTypeFilter}
          setUnitTypeFilter={setUnitTypeFilter}
          unitStatusFilter={unitStatusFilter}
          setUnitStatusFilter={setUnitStatusFilter}
          unitSearch={unitSearch}
          setUnitSearch={setUnitSearch}
          setSelectedPropertyTypeKey={setSelectedPropertyTypeKey}
          onReturnToPortfolio={() => {
            setActiveTab("showcase");
            setProjectViewMode("single");
          }}
          isBatchGeneratorOpen={unitActions.isBatchGeneratorOpen}
          setIsBatchGeneratorOpen={unitActions.setIsBatchGeneratorOpen}
          isAddUnitOpen={unitActions.isAddUnitOpen}
          setIsAddUnitOpen={unitActions.setIsAddUnitOpen}
          generatingBatch={unitActions.generatingBatch}
          batchForm={unitActions.batchForm}
          setBatchForm={unitActions.setBatchForm}
          newUnitForm={unitActions.newUnitForm}
          setNewUnitForm={unitActions.setNewUnitForm}
          isAddingCustomBlock={unitActions.isAddingCustomBlock}
          setIsAddingCustomBlock={unitActions.setIsAddingCustomBlock}
          newCustomBlockName={unitActions.newCustomBlockName}
          setNewCustomBlockName={unitActions.setNewCustomBlockName}
          onConfirmAddCustomBlock={unitActions.handleConfirmAddCustomBlock}
          onBatchGenerateUnits={unitActions.handleBatchGenerateUnits}
          onAddUnit={unitActions.handleAddUnit}
          revisingUnit={unitActions.revisingUnit}
          setRevisingUnit={unitActions.setRevisingUnit}
          setRevisingGroup={unitActions.setRevisingGroup}
          onDeleteUnit={unitActions.handleDeleteUnit}
          onDeleteUnitGroup={unitActions.handleDeleteUnitGroup}
          onUnitStatusChange={unitActions.handleUnitStatusChange}
          editingUnitPrices={unitActions.editingUnitPrices}
          setEditingUnitPrices={unitActions.setEditingUnitPrices}
          onUnitPriceSave={unitActions.handleUnitPriceSave}
        />
      )}

      {activeTab === "compare" && (
        <DeveloperCompareTab
          projects={projects}
          compareLeftId={compareLeftId}
          setCompareLeftId={setCompareLeftId}
          compareRightId={compareRightId}
          setCompareRightId={setCompareRightId}
          simulatorPriceGbp={simulatorPriceGbp}
          setSimulatorPriceGbp={setSimulatorPriceGbp}
          leftCompareProject={leftCompareProject}
          rightCompareProject={rightCompareProject}
          onPrintProjectSheet={handlePrintSheet}
        />
      )}

      {activeTab === "events" && (
        <DeveloperEventsTab
          events={events}
          projects={projects}
          isNewEventOpen={adminActions.isNewEventOpen}
          setIsNewEventOpen={adminActions.setIsNewEventOpen}
          editingEventId={adminActions.editingEventId}
          setEditingEventId={adminActions.setEditingEventId}
          newEventForm={adminActions.newEventForm}
          setNewEventForm={adminActions.setNewEventForm}
          uploadingEventMedia={adminActions.uploadingEventMedia}
          eventImageInputRef={adminActions.eventImageInputRef}
          eventVideoInputRef={adminActions.eventVideoInputRef}
          onEventMediaUpload={adminActions.handleEventMediaUpload}
          onSaveEvent={adminActions.handleSaveEvent}
          onOpenEditEvent={adminActions.handleOpenEditEvent}
          onDeleteEvent={adminActions.handleDeleteEvent}
          onPreviewAsset={setPreviewAsset}
        />
      )}

      {activeTab === "agencies" && (
        <DeveloperStaffTab
          companyDisplayName={companyDisplayName}
          internalStaff={internalStaff}
          filteredStaff={filteredStaff}
          staffDeptFilter={adminActions.staffDeptFilter}
          setStaffDeptFilter={adminActions.setStaffDeptFilter}
          isNewStaffOpen={adminActions.isNewStaffOpen}
          setIsNewStaffOpen={adminActions.setIsNewStaffOpen}
          newStaffForm={adminActions.newStaffForm}
          setNewStaffForm={adminActions.setNewStaffForm}
          onCreateInternalStaff={adminActions.handleCreateInternalStaff}
          onToggleStaffPermission={adminActions.handleToggleStaffPermission}
          onDeleteInternalStaff={adminActions.handleDeleteInternalStaff}
        />
      )}

      {activeTab === "leads_contracts" && (
        <DeveloperB2BAgenciesTab
          storeId={Number(storeId || user?.store_id || storeMeta?.id || 1)}
          storeSlug={storeMeta?.slug || branding?.slug || "atoll-construction"}
          companyDisplayName={companyDisplayName}
          activeCompany={activeCompany}
          agencies={agencies}
          globalAgencyPool={globalAgencyPool}
          requests={requests}
          activityLogs={activityLogs}
          onRefresh={fetchOverview}
          onOpenPortalPreview={() => setActiveTab("b2b_portal_preview")}
          onOpenVipLeads={() => setActiveTab("vip_leads")}
        />
      )}

      {activeTab === "vip_leads" && (
        <DeveloperVipLeadsTab
          storeId={Number(storeId || user?.store_id || storeMeta?.id || 1)}
          requests={requests}
          internalStaff={internalStaff}
          onRefresh={fetchOverview}
          onOpenAgencies={() => setActiveTab("leads_contracts")}
        />
      )}

      {activeTab === "b2b_portal_preview" && (
        <DeveloperB2BDataRoomPage
          embeddedMode={true}
          embeddedStoreId={Number(storeId || user?.store_id || storeMeta?.id || 1)}
          embeddedCompanyName={companyDisplayName}
          embeddedProjects={projects}
          embeddedUnits={units}
          embeddedAgency={agencies.find((a) => a.contract_status === "signed") || agencies[0]}
        />
      )}

      {adminActions.isProjectFormOpen &&
        renderProjectEditForm(
          adminActions.editingProjectId
            ? `Projeyi Düzenle: ${
                projects.find((p) => Number(p.id) === Number(adminActions.editingProjectId))?.name ||
                activeProjectDetail?.name ||
                "Proje"
              }`
            : "Yeni Proje Klasörü Tanımla"
        )}

      {unitActions.revisingUnit && renderUnitRevisionForm()}

      {unitActions.revisingGroup && (
        <DeveloperGroupRevisionForm
          revisingGroup={unitActions.revisingGroup}
          setRevisingGroup={unitActions.setRevisingGroup}
          savingUnitRevision={unitActions.savingUnitRevision}
          onSaveGroupBulkRevision={unitActions.handleSaveGroupBulkRevision}
        />
      )}

      <DeveloperMediaLightboxModal
        previewAsset={previewAsset}
        setPreviewAsset={setPreviewAsset}
        downloadingMedia={mediaActions.downloadingMedia}
        onDeleteMediaFromProject={mediaActions.handleDeleteMediaFromProject}
        onDirectLocalDownload={mediaActions.handleDirectLocalDownload}
        onShareMediaAsset={handleShareMediaAsset}
      />
    </div>
  );
};
