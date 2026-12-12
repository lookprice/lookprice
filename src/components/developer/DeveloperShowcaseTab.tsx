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
  renderProjectEditForm: (titleLabel: string) => React.ReactNode;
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
  renderUnitRevisionForm: () => React.ReactNode;
  onSharePropertyTypePackage: (pt: any, mode: "copy" | "whatsapp") => void;
  onShareCommonAreasPackage: (mode: "copy" | "whatsapp") => void;
  onShareMediaAsset: (item: any, mode: "copy" | "whatsapp") => void;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
  onDeleteUnitGroup: (unitIds: number[], groupLabel: string) => void;
  selectedPhotoIds: string[];
  setSelectedPhotoIds: React.Dispatch<React.SetStateAction<string[]>>;
  downloadingMedia: boolean;
  onBulkDownloadMedia: (items: any[]) => void;
  onBulkDeleteMediaFromProject: (items: any[]) => void;
  onDirectLocalDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onDeleteMediaFromProject: (mediaId: string, mediaName?: string) => void;
  setPreviewAsset: (asset: any) => void;
  newCommonSpecForm: { facility_group: string; spec_text: string };
  setNewCommonSpecForm: React.Dispatch<
    React.SetStateAction<{ facility_group: string; spec_text: string }>
  >;
  onAddCommonAreaSpec: (e: React.FormEvent) => void;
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
  renderProjectEditForm,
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
  renderUnitRevisionForm,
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
          renderProjectEditForm={renderProjectEditForm}
        />
      )}

      {/* MODE B: STRICTLY ISOLATED SINGLE-PROJECT WORKSPACE */}
      {projectViewMode === "single" && activeProjectDetail && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs space-y-3">
          {/* SINGLE-ROW PROJECT HEADER & COMPACT ACTION TOOLBAR */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src={resolveDisplayImageUrl(
                  activeProjectDetail.cover_image,
                  "/assets/images/cyprus_sunlit_resort_hero_1794578840052.jpg"
                )}
                alt={activeProjectDetail.name}
                className="w-14 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded text-[10px] font-mono font-semibold shrink-0">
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

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "photo")}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Upload className="w-3 h-3" />
                <span>+ Medya Yükle</span>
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
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 border ${
                  isProjectFormOpen && Number(editingProjectId) === Number(activeProjectDetail.id)
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300"
                }`}
              >
                <Edit3 className="w-3 h-3 text-slate-700" />
                <span>Düzenle</span>
              </button>

              <button
                type="button"
                onClick={() => onPrintProjectSheet(activeProjectDetail)}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Printer className="w-3 h-3" />
                <span>Bilgi Formu</span>
              </button>
            </div>
          </div>

          {isProjectFormOpen &&
            Number(editingProjectId) === Number(activeProjectDetail.id) &&
            renderProjectEditForm(`Projeyi Düzenle: ${activeProjectDetail.name}`)}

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
          <div className="flex items-center justify-between gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setProjectSubTab("property_types")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  projectSubTab === "property_types"
                    ? "bg-slate-900 text-white shadow-2xs"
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  projectSubTab === "common_areas"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-700 hover:text-slate-950 hover:bg-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>3. Ortak Alanlar ({selectedProjectCommonAreaMedia.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setProjectSubTab("folders")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  projectSubTab === "folders"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-700 hover:text-slate-950 hover:bg-white"
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>4. Klasör Arşivi ({(activeProjectDetail.media_vault || []).length})</span>
              </button>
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
              renderUnitRevisionForm={renderUnitRevisionForm}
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
              downloadingMedia={downloadingMedia}
              onBulkDownloadMedia={onBulkDownloadMedia}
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
