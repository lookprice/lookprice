import React from "react";
import {
  Building2,
  Edit3,
  FolderOpen,
  Layers,
  Printer,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  InventoryViewMode,
  MediaRoleType,
  ProjectSubTab,
  resolveDisplayImageUrl,
} from "./developerProjectUtils";
import {
  MasterplanGallerySyncPanel,
  SectionUploadOptions,
} from "./DeveloperVisualSyncPanels";
import { ProjectDirectoryGrid } from "./showcase/ProjectDirectoryGrid";
import { ProjectAddMediaModal } from "./showcase/ProjectAddMediaModal";
import { PropertyTypeWorkspace } from "./showcase/PropertyTypeWorkspace";
import { CommonAreasSubTab } from "./showcase/CommonAreasSubTab";
import { FoldersArchiveSubTab } from "./showcase/FoldersArchiveSubTab";

interface DeveloperShowcaseTabProps {
  projects: any[];
  activeProjectDetail: any;
  projectViewMode: "grid" | "single";
  projectSubTab: ProjectSubTab;
  setProjectSubTab: (t: ProjectSubTab) => void;
  isProjectFormOpen: boolean;
  setIsProjectFormOpen: (v: boolean) => void;
  editingProjectId: number | null;
  setEditingProjectId: (v: number | null) => void;
  onSelectSingleProject: (proj: any, openSingleView?: boolean) => void;
  onOpenEditProject: (proj: any) => void;
  onPrintProjectSheet: (proj: any) => void;
  isAddMediaOpen: boolean;
  setIsAddMediaOpen: (v: boolean) => void;
  newMediaForm: any;
  setNewMediaForm: React.Dispatch<React.SetStateAction<any>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDeviceFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploadingLocalFile: boolean;
  isCustomFolderMode: boolean;
  setIsCustomFolderMode: React.Dispatch<React.SetStateAction<boolean>>;
  customFolderName: string;
  setCustomFolderName: (v: string) => void;
  availableProjectFolders: string[];
  existingDuplicateFile: any;
  duplicateConflictMode: "overwrite" | "new_version";
  setDuplicateConflictMode: (m: "overwrite" | "new_version") => void;
  onAddMediaToProject: (e: React.FormEvent) => void;
  onOpenUploadForTarget: (
    targetMatch: string,
    role: MediaRoleType,
    defaultCategory?: string
  ) => void;
  uploadingSectionMedia: boolean;
  pendingBatchFiles: Array<{ name: string; url: string; type: string }>;
  setPendingBatchFiles: React.Dispatch<
    React.SetStateAction<Array<{ name: string; url: string; type: string }>>
  >;
  onBatchUploadSectionMedia: (files: FileList, options: SectionUploadOptions) => Promise<void>;
  onBatchAddUrlsSectionMedia: (rawUrls: string, options: SectionUploadOptions) => Promise<void>;
  onSetProjectCoverImage: (url: string) => Promise<void>;
  projectPropertyTypes: any[];
  selectedProjectUnits: any[];
  selectedProjectCommonAreaMedia: any[];
  activePropertyTypeKey: string;
  activePropertyType: any;
  setSelectedPropertyTypeKey: (k: string) => void;
  setUnitTypeFilter: (t: string) => void;
  unitStatusFilter: string;
  setUnitStatusFilter: (s: string) => void;
  setInventoryViewMode: (m: InventoryViewMode) => void;
  setActiveTab: (t: any) => void;
  setSelectedProjectId: (id: number) => void;
  propertyTypeLayer: "overview" | "photos" | "videos" | "floorplans" | "units";
  setPropertyTypeLayer: (l: "overview" | "photos" | "videos" | "floorplans" | "units") => void;
  revisingUnit: any | null;
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  setRevisingGroup: React.Dispatch<React.SetStateAction<any | null>>;
  onSharePropertyTypePackage: (pt: any, mode: "copy" | "whatsapp") => void;
  onShareCommonAreasPackage: (mode: "copy" | "whatsapp") => void;
  onShareMediaAsset: (item: any, mode: "copy" | "whatsapp") => void;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
  onDeleteUnitGroup: (unitIds: number[], groupLabel: string) => void;
  selectedPhotoIds: string[];
  setSelectedPhotoIds: React.Dispatch<React.SetStateAction<string[]>>;
  downloadingMedia: boolean;
  onBulkDownloadMedia: (items: any[], archiveName?: string) => void;
  onBulkDeleteMediaFromProject: (items: any[]) => void;
  onDirectLocalDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onDeleteMediaFromProject: (mediaId: string, mediaName?: string) => void;
  setPreviewAsset: (asset: any) => void;
  newCommonSpecForm: { facility_group: string; spec_text: string };
  setNewCommonSpecForm: React.Dispatch<
    React.SetStateAction<{ facility_group: string; spec_text: string }>
  >;
  onAddCommonAreaSpec: (e: React.FormEvent) => void;
  onDeleteCommonAreaSpec?: (specText: string) => void;
  mediaCategoryFilter: string;
  setMediaCategoryFilter: (f: string) => void;
  projectFolderTabs: string[];
  filteredProjectMedia: any[];
}

export const DeveloperShowcaseTab: React.FC<DeveloperShowcaseTabProps> = ({
  projects,
  activeProjectDetail,
  projectViewMode,
  projectSubTab,
  setProjectSubTab,
  isProjectFormOpen,
  setIsProjectFormOpen,
  editingProjectId,
  setEditingProjectId,
  onSelectSingleProject,
  onOpenEditProject,
  onPrintProjectSheet,
  isAddMediaOpen,
  setIsAddMediaOpen,
  newMediaForm,
  setNewMediaForm,
  fileInputRef,
  onDeviceFileSelect,
  uploadingLocalFile,
  isCustomFolderMode,
  setIsCustomFolderMode,
  customFolderName,
  setCustomFolderName,
  availableProjectFolders,
  existingDuplicateFile,
  duplicateConflictMode,
  setDuplicateConflictMode,
  onAddMediaToProject,
  onOpenUploadForTarget,
  uploadingSectionMedia,
  pendingBatchFiles,
  setPendingBatchFiles,
  onBatchUploadSectionMedia,
  onBatchAddUrlsSectionMedia,
  onSetProjectCoverImage,
  projectPropertyTypes,
  selectedProjectUnits,
  selectedProjectCommonAreaMedia,
  activePropertyTypeKey,
  activePropertyType,
  setSelectedPropertyTypeKey,
  setUnitTypeFilter,
  unitStatusFilter,
  setUnitStatusFilter,
  setInventoryViewMode,
  setActiveTab,
  setSelectedProjectId,
  propertyTypeLayer,
  setPropertyTypeLayer,
  revisingUnit,
  setRevisingUnit,
  setRevisingGroup,
  onSharePropertyTypePackage,
  onShareCommonAreasPackage,
  onShareMediaAsset,
  onDeleteUnit,
  onDeleteUnitGroup,
  selectedPhotoIds,
  setSelectedPhotoIds,
  downloadingMedia,
  onBulkDownloadMedia,
  onBulkDeleteMediaFromProject,
  onDirectLocalDownload,
  onDeleteMediaFromProject,
  setPreviewAsset,
  newCommonSpecForm,
  setNewCommonSpecForm,
  onAddCommonAreaSpec,
  onDeleteCommonAreaSpec,
  mediaCategoryFilter,
  setMediaCategoryFilter,
  projectFolderTabs,
  filteredProjectMedia,
}) => {
  return (
    <div className="space-y-2.5">
      {/* MODE A: ALL PROJECT FOLDERS DIRECTORY GRID */}
      {projectViewMode === "grid" && (
        <ProjectDirectoryGrid
          projects={projects}
          activeProjectDetail={activeProjectDetail}
          isProjectFormOpen={isProjectFormOpen}
          setIsProjectFormOpen={setIsProjectFormOpen}
          editingProjectId={editingProjectId}
          setEditingProjectId={setEditingProjectId}
          onSelectSingleProject={onSelectSingleProject}
          onOpenEditProject={onOpenEditProject}
        />
      )}

      {/* MODE B: STRICTLY ISOLATED SINGLE-PROJECT WORKSPACE */}
      {projectViewMode === "single" && activeProjectDetail && (
        <div className="bg-white border border-[#E5E0D5] rounded-xl p-3 shadow-2xs space-y-3">
          {/* SINGLE-ROW PROJECT HEADER & COMPACT ACTION TOOLBAR */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2.5 border-b border-[#E5E0D5]">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src={resolveDisplayImageUrl(
                  activeProjectDetail.cover_image,
                  "/assets/images/atoll_hero_render.jpg"
                )}
                alt={activeProjectDetail.name}
                className="w-14 h-11 rounded-lg object-cover border border-[#E5E0D5] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 bg-[#FAF6EE] text-[#7A5B22] border border-[#E5D5B5] rounded text-[10px] font-mono font-semibold shrink-0">
                    {activeProjectDetail.folder_prefix || activeProjectDetail.project_code}
                  </span>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-950 truncate">
                    {activeProjectDetail.name}
                  </h3>
                  <span className="text-[11px] text-slate-600 font-normal truncate">
                    · {activeProjectDetail.sub_region} · Teslim:{" "}
                    {activeProjectDetail.completion_date} · İnşaat: %
                    {activeProjectDetail.construction_progress}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                  {activeProjectDetail.concept_tagline}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "photo")}
                title="Medya Yükle"
                aria-label="Medya Yükle"
                className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer flex items-center justify-center shrink-0 transition-colors"
              >
                <Upload className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (
                    isProjectFormOpen &&
                    Number(editingProjectId) === Number(activeProjectDetail.id)
                  ) {
                    setIsProjectFormOpen(false);
                    setEditingProjectId(null);
                  } else {
                    onOpenEditProject(activeProjectDetail);
                  }
                }}
                title={
                  isProjectFormOpen && Number(editingProjectId) === Number(activeProjectDetail.id)
                    ? "Düzenlemeyi Kapat"
                    : "Projeyi Düzenle"
                }
                aria-label="Projeyi Düzenle"
                style={
                  isProjectFormOpen && Number(editingProjectId) === Number(activeProjectDetail.id)
                    ? { backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF", borderColor: "var(--panel-primary, #101926)" }
                    : undefined
                }
                className={`w-8 h-8 rounded-lg cursor-pointer flex items-center justify-center shrink-0 border transition-colors ${
                  isProjectFormOpen && Number(editingProjectId) === Number(activeProjectDetail.id)
                    ? "shadow-2xs"
                    : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-900 border-[#E5E0D5]"
                }`}
              >
                <Edit3 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onPrintProjectSheet(activeProjectDetail)}
                title="Proje Bilgi Formu (PDF)"
                aria-label="Proje Bilgi Formu (PDF)"
                style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
                className="w-8 h-8 hover:opacity-90 rounded-lg cursor-pointer flex items-center justify-center shrink-0 transition-opacity"
              >
                <Printer className="w-4 h-4" style={{ color: "var(--panel-accent, #D8B46A)" }} />
              </button>
            </div>
          </div>

          <MasterplanGallerySyncPanel
            project={activeProjectDetail}
            uploading={uploadingSectionMedia}
            onBatchUploadFiles={onBatchUploadSectionMedia}
            onBatchAddUrls={onBatchAddUrlsSectionMedia}
            onSetCoverImage={onSetProjectCoverImage}
            onDeleteMedia={onDeleteMediaFromProject}
            onDirectDownload={onDirectLocalDownload}
            onPreviewAsset={setPreviewAsset}
          />

          {/* CENTERED VIEWPORT-FIT MODAL FOR FILE / MEDIA UPLOAD & MATCHING */}
          {isAddMediaOpen && (
            <ProjectAddMediaModal
              activeProjectName={activeProjectDetail.name}
              setIsAddMediaOpen={setIsAddMediaOpen}
              newMediaForm={newMediaForm}
              setNewMediaForm={setNewMediaForm}
              fileInputRef={fileInputRef}
              onDeviceFileSelect={onDeviceFileSelect}
              uploadingLocalFile={uploadingLocalFile}
              isCustomFolderMode={isCustomFolderMode}
              setIsCustomFolderMode={setIsCustomFolderMode}
              customFolderName={customFolderName}
              setCustomFolderName={setCustomFolderName}
              availableProjectFolders={availableProjectFolders}
              existingDuplicateFile={existingDuplicateFile}
              duplicateConflictMode={duplicateConflictMode}
              setDuplicateConflictMode={setDuplicateConflictMode}
              onAddMediaToProject={onAddMediaToProject}
              pendingBatchFiles={pendingBatchFiles}
              setPendingBatchFiles={setPendingBatchFiles}
              projectPropertyTypes={projectPropertyTypes}
            />
          )}

          {/* ADIM 1: BÖLÜM SEÇİMİ */}
          <div className="bg-[#FAF8F4] p-1.5 rounded-xl border border-[#E5E0D5]">
            {/* Mobile Collapsible Sub-Tab Selector */}
            <div className="md:hidden">
              <select
                value={projectSubTab}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "units_inventory") {
                    setSelectedProjectId(activeProjectDetail.id);
                    if (activePropertyTypeKey) {
                      setUnitTypeFilter(activePropertyTypeKey);
                    }
                    const scopedUnits = activePropertyType?.units || selectedProjectUnits;
                    if (unitStatusFilter === "all") {
                      const hasAvail = scopedUnits.some((u: any) => u.status === "available");
                      if (hasAvail) setUnitStatusFilter("available");
                    }
                    setInventoryViewMode("grouped_types");
                    setActiveTab("inventory");
                    return;
                  }
                  setProjectSubTab(val as any);
                }}
                aria-label="Proje Bölümü Seçin"
                style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="property_types" className="bg-white text-slate-900">
                  1. Mülk Tipleri ({projectPropertyTypes.length})
                </option>
                <option value="units_inventory" className="bg-white text-slate-900">
                  2. Bağımsız Bölümler / Kapı No (
                  {activePropertyType ? activePropertyType.units.length : selectedProjectUnits.length})
                </option>
                <option value="common_areas" className="bg-white text-slate-900">
                  3. Ortak Alanlar ({selectedProjectCommonAreaMedia.length})
                </option>
                <option value="folders" className="bg-white text-slate-900">
                  4. Klasör Arşivi ({(activeProjectDetail.media_vault || []).length})
                </option>
              </select>
            </div>

            {/* Desktop Sub-Tab Strip */}
            <div className="hidden md:flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setProjectSubTab("property_types")}
                  style={
                    projectSubTab === "property_types"
                      ? { backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                    projectSubTab === "property_types"
                      ? "shadow-2xs"
                      : "text-slate-700 hover:text-slate-950 hover:bg-white"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>1. Mülk Tipleri ({projectPropertyTypes.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(activeProjectDetail.id);
                    if (activePropertyTypeKey) {
                      setUnitTypeFilter(activePropertyTypeKey);
                    }
                    const scopedUnits = activePropertyType?.units || selectedProjectUnits;
                    if (unitStatusFilter === "all") {
                      const hasAvail = scopedUnits.some((u: any) => u.status === "available");
                      if (hasAvail) setUnitStatusFilter("available");
                    }
                    setInventoryViewMode("grouped_types");
                    setActiveTab("inventory");
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap text-slate-700 hover:text-slate-950 hover:bg-white transition-all"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    2. Bağımsız Bölümler / Kapı No (
                    {activePropertyType ? activePropertyType.units.length : selectedProjectUnits.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setProjectSubTab("common_areas")}
                  style={
                    projectSubTab === "common_areas"
                      ? { backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                    projectSubTab === "common_areas"
                      ? "shadow-2xs"
                      : "text-slate-700 hover:text-slate-950 hover:bg-white"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>3. Ortak Alanlar ({selectedProjectCommonAreaMedia.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProjectSubTab("folders")}
                  style={
                    projectSubTab === "folders"
                      ? { backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                    projectSubTab === "folders"
                      ? "shadow-2xs"
                      : "text-slate-700 hover:text-slate-950 hover:bg-white"
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>4. Klasör Arşivi ({(activeProjectDetail.media_vault || []).length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* SUB-TAB 1: STEP-BY-STEP MÜLK TİPİ ÇALIŞMA ALANI */}
          {projectSubTab === "property_types" && (
            <PropertyTypeWorkspace
              activeProjectDetail={activeProjectDetail}
              projectPropertyTypes={projectPropertyTypes}
              activePropertyTypeKey={activePropertyTypeKey}
              activePropertyType={activePropertyType}
              setSelectedPropertyTypeKey={setSelectedPropertyTypeKey}
              setUnitTypeFilter={setUnitTypeFilter}
              setSelectedProjectId={setSelectedProjectId}
              propertyTypeLayer={propertyTypeLayer}
              setPropertyTypeLayer={setPropertyTypeLayer}
              revisingUnit={revisingUnit}
              setRevisingUnit={setRevisingUnit}
              setRevisingGroup={setRevisingGroup}
              onSharePropertyTypePackage={onSharePropertyTypePackage}
              onShareMediaAsset={onShareMediaAsset}
              onDeleteUnit={onDeleteUnit}
              onDeleteUnitGroup={onDeleteUnitGroup}
              selectedPhotoIds={selectedPhotoIds}
              setSelectedPhotoIds={setSelectedPhotoIds}
              downloadingMedia={downloadingMedia}
              onBulkDownloadMedia={onBulkDownloadMedia}
              onBulkDeleteMediaFromProject={onBulkDeleteMediaFromProject}
              onDirectLocalDownload={onDirectLocalDownload}
              onDeleteMediaFromProject={onDeleteMediaFromProject}
              setPreviewAsset={setPreviewAsset}
              onOpenUploadForTarget={onOpenUploadForTarget}
              uploadingSectionMedia={uploadingSectionMedia}
              onBatchUploadSectionMedia={onBatchUploadSectionMedia}
              onBatchAddUrlsSectionMedia={onBatchAddUrlsSectionMedia}
            />
          )}

          {/* SUB-TAB 2: ORTAK ALANLAR & SOSYAL TESİSLER */}
          {projectSubTab === "common_areas" && (
            <CommonAreasSubTab
              activeProjectDetail={activeProjectDetail}
              selectedProjectCommonAreaMedia={selectedProjectCommonAreaMedia}
              onShareCommonAreasPackage={onShareCommonAreasPackage}
              onShareMediaAsset={onShareMediaAsset}
              newCommonSpecForm={newCommonSpecForm}
              setNewCommonSpecForm={setNewCommonSpecForm}
              onAddCommonAreaSpec={onAddCommonAreaSpec}
              onDeleteCommonAreaSpec={onDeleteCommonAreaSpec}
              selectedPhotoIds={selectedPhotoIds}
              setSelectedPhotoIds={setSelectedPhotoIds}
              downloadingMedia={downloadingMedia}
              onBulkDownloadMedia={onBulkDownloadMedia}
              onBulkDeleteMediaFromProject={onBulkDeleteMediaFromProject}
              onDirectLocalDownload={onDirectLocalDownload}
              onDeleteMediaFromProject={onDeleteMediaFromProject}
              setPreviewAsset={setPreviewAsset}
              onOpenUploadForTarget={onOpenUploadForTarget}
            />
          )}

          {/* SUB-TAB 3: PROJE KLASÖRLERİ & TÜM DOSYALAR */}
          {projectSubTab === "folders" && (
            <FoldersArchiveSubTab
              activeProjectDetail={activeProjectDetail}
              mediaCategoryFilter={mediaCategoryFilter}
              setMediaCategoryFilter={setMediaCategoryFilter}
              projectFolderTabs={projectFolderTabs}
              filteredProjectMedia={filteredProjectMedia}
              selectedPhotoIds={selectedPhotoIds}
              setSelectedPhotoIds={setSelectedPhotoIds}
              downloadingMedia={downloadingMedia}
              onBulkDownloadMedia={onBulkDownloadMedia}
              onBulkDeleteMediaFromProject={onBulkDeleteMediaFromProject}
              onShareMediaAsset={onShareMediaAsset}
              onDirectLocalDownload={onDirectLocalDownload}
              onDeleteMediaFromProject={onDeleteMediaFromProject}
              setPreviewAsset={setPreviewAsset}
            />
          )}
        </div>
      )}
    </div>
  );
};
