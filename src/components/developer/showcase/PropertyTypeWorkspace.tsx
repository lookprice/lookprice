import React from "react";
import {
  CheckSquare,
  Compass,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Plus,
  Share2,
  Square,
  Trash2,
  Video,
} from "lucide-react";
import {
  formatGbp,
  getStatusBadgeMeta,
  getYouTubeThumbnailUrl,
  isDownloadableAssetUrl,
  isYouTubeUrl,
  MediaRoleType,
  printUnitTypeDossierPdf,
  resolveDisplayImageUrl,
} from "../developerProjectUtils";
import {
  SectionUploadOptions,
  UnitShowcase4SectionSyncPanel,
} from "../DeveloperVisualSyncPanels";

interface PropertyTypeWorkspaceProps {
  activeProjectDetail: any;
  projectPropertyTypes: any[];
  activePropertyTypeKey: string;
  activePropertyType: any;
  setSelectedPropertyTypeKey: (k: string) => void;
  setUnitTypeFilter: (t: string) => void;
  setSelectedProjectId: (id: number) => void;
  propertyTypeLayer: "overview" | "photos" | "videos" | "floorplans" | "units";
  setPropertyTypeLayer: (l: "overview" | "photos" | "videos" | "floorplans" | "units") => void;
  revisingUnit: any | null;
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  setRevisingGroup: React.Dispatch<React.SetStateAction<any | null>>;
  onSharePropertyTypePackage: (pt: any, mode: "copy" | "whatsapp") => void;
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
  onOpenUploadForTarget: (
    targetMatch: string,
    role: MediaRoleType,
    defaultCategory?: string
  ) => void;
  uploadingSectionMedia: boolean;
  onBatchUploadSectionMedia: (files: FileList, options: SectionUploadOptions) => Promise<void>;
  onBatchAddUrlsSectionMedia: (rawUrls: string, options: SectionUploadOptions) => Promise<void>;
}

export const PropertyTypeWorkspace: React.FC<PropertyTypeWorkspaceProps> = ({
  activeProjectDetail,
  projectPropertyTypes,
  activePropertyTypeKey,
  activePropertyType,
  setSelectedPropertyTypeKey,
  setUnitTypeFilter,
  setSelectedProjectId,
  propertyTypeLayer,
  setPropertyTypeLayer,
  revisingUnit,
  setRevisingUnit,
  setRevisingGroup,
  onSharePropertyTypePackage,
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
  onOpenUploadForTarget,
  uploadingSectionMedia,
  onBatchUploadSectionMedia,
  onBatchAddUrlsSectionMedia,
}) => {
  const pt = activePropertyType;
  const layerStr = propertyTypeLayer as string;

  return (
    <div className="space-y-3">
      <div className="bg-[#FAF8F4] border border-[#E5E0D5] rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-medium uppercase text-slate-600 whitespace-nowrap">
            Mülk Tipi Seçin:
          </label>
          <select
            value={activePropertyTypeKey}
            onChange={(e) => {
              const nextType = e.target.value;
              setSelectedPropertyTypeKey(nextType);
              setUnitTypeFilter(nextType || "all");
              setRevisingUnit(null);
            }}
            className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-medium text-slate-950 cursor-pointer outline-none focus:border-[#B8924A]"
          >
            {projectPropertyTypes.map((item, idx) => (
              <option key={item.unit_type} value={item.unit_type}>
                {idx + 1}. {item.unit_type} ({item.available} Müsait / {item.total} Kapı No ·{" "}
                {formatGbp(item.minPrice)})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-medium uppercase text-slate-600 whitespace-nowrap">
            İçerik Katmanı:
          </label>
          <select
            value={propertyTypeLayer}
            onChange={(e) =>
              setPropertyTypeLayer(
                e.target.value as "overview" | "photos" | "videos" | "floorplans" | "units"
              )
            }
            className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-medium text-slate-900 cursor-pointer outline-none focus:border-[#B8924A]"
          >
            <option value="overview">Tüm Özet Görünüm</option>
            <option value="units">
              Bağımsız Bölüm Kapı Numaraları ({pt?.units.length || 0})
            </option>
            <option value="photos">
              Görseller & Renderlar ({pt?.matchedPhotos.length || 0})
            </option>
            <option value="videos">
              Tanıtım Videoları ({pt?.matchedVideos.length || 0})
            </option>
            <option value="floorplans">
              Teknik Kat Çizimleri ({pt?.matchedFloorplans.length || 0})
            </option>
            <option value="pricelists">
              Fiyat Listeleri ({pt?.matchedPricelists.length || 0})
            </option>
          </select>
        </div>
      </div>

      {pt && (
        <div className="rounded-xl border border-[#E5E0D5] bg-white overflow-hidden shadow-2xs">
          <div className="px-3.5 py-2.5 bg-[#FAF8F4] border-b border-[#E5E0D5] flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-semibold text-slate-950">
                  {pt.unit_type}
                </h4>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-medium">
                  {pt.available} Müsait / {pt.total} Kapı No
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-950 text-xs font-medium font-mono">
                  {pt.minPrice === pt.maxPrice
                    ? formatGbp(pt.minPrice)
                    : `${formatGbp(pt.minPrice)} – ${formatGbp(pt.maxPrice)}`}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 font-normal flex items-center gap-2 flex-wrap">
                <span>
                  Brüt: <span className="font-medium text-slate-900">{pt.grossSqm} m²</span> · Net:{" "}
                  <span className="font-medium text-slate-900">{pt.netSqm} m²</span> · Teras:{" "}
                  <span className="font-medium text-slate-900">+{pt.terraceSqm} m²</span>
                </span>
                <span>· Blok: {pt.blocks.join(", ") || "Ana Blok"}</span>
                <span>· Cephe: {pt.views.join(" / ") || "Panoramik Deniz & Havuz"}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {pt.units.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setRevisingGroup({
                      title: `${activeProjectDetail.name} — ${pt.unit_type}`,
                      unitIds: pt.units.map((u: any) => u.id),
                      block_name: "",
                      unit_type: pt.unit_type,
                      view_direction: "",
                      floor_level: "",
                      status: "",
                      price: "",
                      gross_sqm: "",
                      net_sqm: "",
                    })
                  }
                  title="Bu Tipi Toplu Revize Et"
                  aria-label="Bu Tipi Toplu Revize Et"
                  style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                  className="w-8 h-8 hover:opacity-90 text-white rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
                >
                  <Edit3 className="w-4 h-4" style={{ color: "var(--panel-accent, #D8B46A)" }} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSharePropertyTypePackage(pt, "whatsapp")}
                title="WhatsApp Paylaş"
                aria-label="WhatsApp Paylaş"
                className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            {(propertyTypeLayer === "overview" || propertyTypeLayer === "units") &&
              pt.units.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-900">
                      Bu Mülk Tipindeki Bağımsız Bölümler ({pt.units.length} Kapı No)
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-normal">
                        Yerinde revize için kapı numarasına, silmek için çöp kutusuna tıklayın
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteUnitGroup(
                            pt.units.map((u: any) => u.id),
                            pt.unit_type
                          )
                        }
                        title="Bu Tipteki Kapı Nolarını Toplu Sil"
                        aria-label="Bu Tipteki Kapı Nolarını Toplu Sil"
                        className="w-7 h-7 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {pt.units.map((u: any) => {
                      const meta = getStatusBadgeMeta(u.status);
                      const isRevisingThisUnit =
                        revisingUnit && Number(revisingUnit.id) === Number(u.id);
                      return (
                        <div
                          key={u.id}
                          className={`inline-flex items-center rounded-lg border overflow-hidden shadow-2xs transition-all ${meta.chipBg} ${
                            isRevisingThisUnit ? "ring-2 ring-[#B8924A] ring-offset-1" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProjectId(activeProjectDetail.id);
                              setRevisingUnit((prev: any) =>
                                prev && Number(prev.id) === Number(u.id) ? null : { ...u }
                              );
                            }}
                            title={`${u.block_name} | Kapı No: ${u.unit_number} | ${u.floor_level} | ${formatGbp(u.price)} — Yerinde Revize Et`}
                            className="px-2.5 py-1 text-[11px] font-mono font-medium cursor-pointer hover:opacity-85 transition-opacity"
                          >
                            {u.unit_number} · {u.floor_level?.split(" ")[0]} ({formatGbp(u.price)})
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteUnit(u.id, u.unit_number);
                            }}
                            title={`Kapı No ${u.unit_number} Bağımsız Bölümünü Sil`}
                            className="px-1.5 py-1 border-l border-current/20 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors flex items-center justify-center"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {(propertyTypeLayer === "overview" || propertyTypeLayer === "photos") && (
              <UnitShowcase4SectionSyncPanel
                project={activeProjectDetail}
                targetUnitType={pt.unit_type}
                uploading={uploadingSectionMedia}
                onBatchUploadFiles={onBatchUploadSectionMedia}
                onBatchAddUrls={onBatchAddUrlsSectionMedia}
                onDeleteMedia={onDeleteMediaFromProject}
                onDirectDownload={onDirectLocalDownload}
                onPreviewAsset={setPreviewAsset}
              />
            )}

            {propertyTypeLayer !== "units" && (
              <div
                className={`grid grid-cols-1 ${
                  propertyTypeLayer === "overview" ? "lg:grid-cols-12" : "md:grid-cols-1"
                } gap-3`}
              >
                {/* PHOTOS */}
                {(propertyTypeLayer === "overview" || propertyTypeLayer === "photos") &&
                  (() => {
                    const allPtPhotoKeys = pt.matchedPhotos.map((ph: any, idx: number) =>
                      String(ph.id || ph.name || idx)
                    );
                    const selectedInPt = pt.matchedPhotos.filter((ph: any, idx: number) =>
                      selectedPhotoIds.includes(String(ph.id || ph.name || idx))
                    );
                    const allSelectedInPt =
                      allPtPhotoKeys.length > 0 &&
                      allPtPhotoKeys.every((k: string) => selectedPhotoIds.includes(k));

                    const toggleSelectAllPtPhotos = () => {
                      if (allSelectedInPt) {
                        setSelectedPhotoIds((prev) =>
                          prev.filter((k) => !allPtPhotoKeys.includes(k))
                        );
                      } else {
                        setSelectedPhotoIds((prev) =>
                          Array.from(new Set([...prev, ...allPtPhotoKeys]))
                        );
                      }
                    };

                    return (
                      <div
                        className={`bg-slate-50/70 rounded-xl border border-slate-200 p-3 space-y-2.5 flex flex-col justify-between ${
                          propertyTypeLayer === "overview" ? "lg:col-span-6" : ""
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-stone-200 pb-2">
                            <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5 text-slate-700" />
                              <span>Görseller ({pt.matchedPhotos.length})</span>
                            </span>

                            <div className="flex items-center gap-1">
                              {pt.matchedPhotos.length > 0 && (
                                <button
                                  type="button"
                                  onClick={toggleSelectAllPtPhotos}
                                  title={allSelectedInPt ? "Seçimi Kaldır" : "Tümünü Seç"}
                                  aria-label={allSelectedInPt ? "Seçimi Kaldır" : "Tümünü Seç"}
                                  className="w-7 h-7 rounded-md bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 flex items-center justify-center cursor-pointer transition-colors"
                                >
                                  {allSelectedInPt ? (
                                    <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                                  ) : (
                                    <Square className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}

                              {selectedInPt.length > 0 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={downloadingMedia}
                                    onClick={() =>
                                      onBulkDownloadMedia(
                                        selectedInPt,
                                        `${activeProjectDetail.name}-${pt.unit_type}`
                                      )
                                    }
                                    title={
                                      downloadingMedia
                                        ? "ZIP Hazırlanıyor..."
                                        : `Seçilenleri İndir (.zip) (${selectedInPt.length})`
                                    }
                                    aria-label={`Seçilenleri İndir (.zip) (${selectedInPt.length})`}
                                    style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                                    className="w-7 h-7 rounded-md hover:opacity-90 text-white flex items-center justify-center cursor-pointer transition-opacity"
                                  >
                                    {downloadingMedia ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onBulkDeleteMediaFromProject(selectedInPt)}
                                    title={`Seçilenleri Sil (${selectedInPt.length})`}
                                    aria-label={`Seçilenleri Sil (${selectedInPt.length})`}
                                    className="w-7 h-7 rounded-md bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => onOpenUploadForTarget(pt.unit_type, "photo")}
                                title="Resim Ekle"
                                aria-label="Resim Ekle"
                                className="w-7 h-7 rounded-md bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border border-[#E5D5B5] flex items-center justify-center cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div
                            className={`grid ${
                              propertyTypeLayer === "photos"
                                ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
                                : "grid-cols-2 sm:grid-cols-2"
                            } gap-2.5`}
                          >
                            {pt.matchedPhotos.map((ph: any, idx: number) => {
                              const photoKey = String(ph.id || ph.name || idx);
                              const isChecked = selectedPhotoIds.includes(photoKey);
                              const thumbUrl = resolveDisplayImageUrl(
                                ph.url,
                                activeProjectDetail.cover_image
                              );
                              const openPhotoPreview = () =>
                                setPreviewAsset({
                                  id: ph.id,
                                  rawName: ph.name,
                                  name: `${pt.unit_type} — ${ph.name}`,
                                  category: `${pt.unit_type} Görseli`,
                                  type: "photos",
                                  url: ph.url || activeProjectDetail.cover_image,
                                  cover: thumbUrl,
                                  projectName: activeProjectDetail.name,
                                });

                              return (
                                <div
                                  key={photoKey}
                                  className={`group rounded-xl bg-white border overflow-hidden shadow-2xs transition-all flex flex-col justify-between ${
                                    isChecked
                                      ? "border-indigo-600 ring-2 ring-indigo-500/20"
                                      : "border-slate-200 hover:border-slate-300"
                                  }`}
                                >
                                  <div
                                    onClick={openPhotoPreview}
                                    className="relative h-28 sm:h-32 w-full bg-slate-100 overflow-hidden cursor-pointer"
                                  >
                                    <img
                                      src={thumbUrl}
                                      alt={ph.name}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                    {ph.unit_number_match && (
                                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[9px] font-mono font-semibold">
                                        Kapı: {ph.unit_number_match}
                                      </span>
                                    )}
                                    <label
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute top-2 left-2 z-10 w-5 h-5 rounded-md bg-white/95 border border-slate-300 shadow-xs flex items-center justify-center cursor-pointer"
                                      title="Çoklu indirme veya silme için seç"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          setSelectedPhotoIds((prev) =>
                                            prev.includes(photoKey)
                                              ? prev.filter((id) => id !== photoKey)
                                              : [...prev, photoKey]
                                          );
                                        }}
                                        className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer"
                                      />
                                    </label>
                                  </div>

                                  <div className="p-2 flex items-center justify-between gap-1.5 bg-white border-t border-slate-100">
                                    <button
                                      type="button"
                                      onClick={openPhotoPreview}
                                      title={`${ph.name} — Önizlemek için tıklayın`}
                                      className="text-[11px] font-medium text-slate-800 hover:text-indigo-600 truncate text-left cursor-pointer flex-1"
                                    >
                                      {ph.name}
                                    </button>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={openPhotoPreview}
                                        title="Önizleme"
                                        className="p-1 rounded-md bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onDirectLocalDownload(
                                            ph.url,
                                            ph.name,
                                            activeProjectDetail.cover_image
                                          )
                                        }
                                        title="Yerel Dosyalara İndir"
                                        className="p-1 rounded-md bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onDeleteMediaFromProject(ph.id, ph.name)}
                                        title="Resmi Sil"
                                        className="p-1 rounded-md bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white cursor-pointer transition-colors"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                {/* VIDEOS */}
                {(propertyTypeLayer === "overview" || propertyTypeLayer === "videos") && (
                  <div
                    className={`bg-slate-50/70 rounded-xl border border-slate-200 p-3 space-y-2 flex flex-col justify-between ${
                      propertyTypeLayer === "overview" ? "lg:col-span-3" : ""
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5 text-slate-700" />
                          <span>Tanıtım Videoları ({pt.matchedVideos.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenUploadForTarget(pt.unit_type, "video")}
                          title="Video Ekle"
                          aria-label="Video Ekle"
                          className="w-7 h-7 rounded-md bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border border-[#E5D5B5] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {pt.matchedVideos.map((vid: any, idx: number) => {
                        const isYt = isYouTubeUrl(vid.url);
                        const canDownload = isDownloadableAssetUrl(vid.url);
                        const vidThumb =
                          getYouTubeThumbnailUrl(vid.url) ||
                          resolveDisplayImageUrl(vid.url, activeProjectDetail.cover_image);
                        const openVideoPreview = () =>
                          setPreviewAsset({
                            id: vid.id,
                            rawName: vid.name,
                            name: `${pt.unit_type} — ${vid.name}`,
                            category: `${pt.unit_type} Tanıtım Videosu`,
                            type: "video",
                            url: vid.url || activeProjectDetail.cover_image,
                            cover: vidThumb,
                            projectName: activeProjectDetail.name,
                          });
                        return (
                          <div
                            key={vid.id || idx}
                            className="flex items-center justify-between gap-2 bg-white rounded-lg p-2 text-xs border border-slate-200"
                          >
                            <button
                              type="button"
                              onClick={openVideoPreview}
                              title={`${vid.name} — Videoyu oynatmak ve paylaşmak için tıklayın`}
                              className="font-medium text-slate-800 hover:text-indigo-600 truncate text-left cursor-pointer flex-1 flex items-center gap-1.5 min-w-0"
                            >
                              {isYt && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[9px] font-semibold shrink-0">
                                  YouTube
                                </span>
                              )}
                              <span className="truncate">{vid.name}</span>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={openVideoPreview}
                                title="Videoyu İzle"
                                className="p-1 rounded-md bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onShareMediaAsset(
                                    { ...vid, projectName: activeProjectDetail.name },
                                    "copy"
                                  )
                                }
                                title="Paydaş Video Linkini Kopyala"
                                className="p-1 rounded-md bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onShareMediaAsset(
                                    { ...vid, projectName: activeProjectDetail.name },
                                    "whatsapp"
                                  )
                                }
                                title="Paydaşla WhatsApp Üzerinden Paylaş"
                                className="p-1 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                              {canDownload && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDirectLocalDownload(
                                      vid.url,
                                      vid.name,
                                      activeProjectDetail.cover_image
                                    )
                                  }
                                  title="Yerel Dosyalara İndir"
                                  className="p-1 rounded-md bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteMediaFromProject(vid.id, vid.name)}
                                title="Videoyu Sil"
                                className="p-1 rounded-md bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* FLOORPLANS */}
                {(propertyTypeLayer === "overview" || propertyTypeLayer === "floorplans") && (
                  <div
                    className={`bg-slate-50/70 rounded-xl border border-slate-200 p-3 space-y-2 flex flex-col justify-between ${
                      propertyTypeLayer === "overview" ? "lg:col-span-3" : ""
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-slate-700" />
                          <span>Teknik Kat Çizimleri ({pt.matchedFloorplans.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenUploadForTarget(pt.unit_type, "floorplan")}
                          title="Kat Çizimi Ekle"
                          aria-label="Kat Çizimi Ekle"
                          className="w-7 h-7 rounded-md bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border border-[#E5D5B5] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {pt.matchedFloorplans.map((fp: any, idx: number) => {
                        const fpThumb = resolveDisplayImageUrl(
                          fp.url,
                          activeProjectDetail.cover_image
                        );
                        const openFpPreview = () =>
                          setPreviewAsset({
                            id: fp.id,
                            rawName: fp.name,
                            name: `${pt.unit_type} — ${fp.name}`,
                            category: `${pt.unit_type} Teknik Kat Planı`,
                            type: "pdf",
                            url: fp.url || activeProjectDetail.cover_image,
                            cover: fpThumb,
                            projectName: activeProjectDetail.name,
                          });
                        return (
                          <div
                            key={fp.id || idx}
                            className="flex items-center justify-between gap-2 bg-white rounded-lg p-2 text-xs border border-slate-200"
                          >
                            <button
                              type="button"
                              onClick={openFpPreview}
                              title={`${fp.name} — Önizlemek için tıklayın`}
                              className="font-medium text-slate-800 hover:text-indigo-600 truncate text-left cursor-pointer flex-1"
                            >
                              {fp.name}
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={openFpPreview}
                                title="Önizleme"
                                className="p-1 rounded-md bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  printUnitTypeDossierPdf({
                                    project: activeProjectDetail,
                                    docName: fp.name,
                                    unitType: pt.unit_type,
                                    grossSqm: pt.grossSqm,
                                    netSqm: pt.netSqm,
                                    terraceSqm: pt.terraceSqm,
                                    floorplanUrl: fp.url,
                                    matchingUnits: pt.units,
                                  })
                                }
                                title="Daire Tipi PDF Föy / Yazdır"
                                className="p-1 rounded-md bg-amber-50 hover:bg-[#B8924A] text-amber-800 hover:text-white cursor-pointer transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onDirectLocalDownload(
                                    fp.url,
                                    fp.name,
                                    activeProjectDetail.cover_image
                                  )
                                }
                                title="Yerel Dosyalara İndir"
                                className="p-1 rounded-md bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMediaFromProject(fp.id, fp.name)}
                                title="Kat Çizimini Sil"
                                className="p-1 rounded-md bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PRICELISTS */}
                {(layerStr === "overview" || layerStr === "pricelists") && (
                  <div
                    className={`bg-slate-50/70 rounded-xl border border-slate-200 p-3 space-y-2 flex flex-col justify-between ${
                      propertyTypeLayer === "overview" ? "lg:col-span-3" : ""
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <FolderOpen className="w-3.5 h-3.5 text-slate-700" />
                          <span>Fiyat Listeleri & Klasörler ({pt.matchedPricelists.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenUploadForTarget(
                              pt.unit_type,
                              "masterplan",
                              "Fiyat Listesi & Ödeme Planı"
                            )
                          }
                          title="Fiyat Listesi Ekle"
                          aria-label="Fiyat Listesi Ekle"
                          className="w-7 h-7 rounded-md bg-[#FAF6EE] hover:bg-[#F3ECE0] text-[#7A5B22] border border-[#E5D5B5] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {pt.matchedPricelists.map((pl: any, idx: number) => {
                        const plThumb = resolveDisplayImageUrl(
                          pl.url,
                          activeProjectDetail.cover_image
                        );
                        const openPlPreview = () =>
                          setPreviewAsset({
                            id: pl.id,
                            rawName: pl.name,
                            name: `${pt.unit_type} — ${pl.name}`,
                            category: `${pt.unit_type} Fiyat Listesi`,
                            type: "pricelist",
                            url: pl.url || activeProjectDetail.cover_image,
                            cover: plThumb,
                            projectName: activeProjectDetail.name,
                          });
                        const canDownload = isDownloadableAssetUrl(pl.url);
                        return (
                          <div
                            key={pl.id || idx}
                            className="flex items-center justify-between gap-2 bg-white rounded-lg p-2 text-xs border border-slate-200"
                          >
                            <button
                              type="button"
                              onClick={openPlPreview}
                              title={`${pl.name} — Önizlemek için tıklayın`}
                              className="font-medium text-slate-800 hover:text-indigo-600 truncate text-left cursor-pointer flex-1"
                            >
                              {pl.name}
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={openPlPreview}
                                title="Önizleme"
                                className="p-1 rounded-md bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canDownload && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDirectLocalDownload(
                                      pl.url,
                                      pl.name,
                                      activeProjectDetail.cover_image
                                    )
                                  }
                                  title="Yerel Dosyalara İndir"
                                  className="p-1 rounded-md bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white cursor-pointer transition-colors"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteMediaFromProject(pl.id, pl.name)}
                                title="Fiyat Listesini Sil"
                                className="p-1 rounded-md bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
