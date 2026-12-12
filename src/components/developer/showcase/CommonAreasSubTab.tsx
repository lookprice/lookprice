import React from "react";
import {
  Archive,
  Award,
  CheckSquare,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  Play,
  Plus,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Video,
  Waves,
} from "lucide-react";
import {
  extractFacilityItems,
  getSectionBandTheme,
  isDownloadableAssetUrl,
  isYouTubeUrl,
  MediaRoleType,
  resolveDisplayImageUrl,
} from "../developerProjectUtils";
import { resolveTechnicalSectionsForProject } from "../developerTechnicalSpecs";

interface CommonAreasSubTabProps {
  activeProjectDetail: any;
  selectedProjectCommonAreaMedia: any[];
  onShareCommonAreasPackage: (mode: "copy" | "whatsapp") => void;
  onShareMediaAsset: (item: any, mode: "copy" | "whatsapp") => void;
  newCommonSpecForm: { facility_group: string; spec_text: string };
  setNewCommonSpecForm: React.Dispatch<
    React.SetStateAction<{ facility_group: string; spec_text: string }>
  >;
  onAddCommonAreaSpec: (e: React.FormEvent) => void;
  onDeleteCommonAreaSpec?: (specText: string) => void;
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
}

export const CommonAreasSubTab: React.FC<CommonAreasSubTabProps> = ({
  activeProjectDetail,
  selectedProjectCommonAreaMedia,
  onShareCommonAreasPackage,
  onShareMediaAsset,
  newCommonSpecForm,
  setNewCommonSpecForm,
  onAddCommonAreaSpec,
  onDeleteCommonAreaSpec,
  selectedPhotoIds,
  setSelectedPhotoIds,
  downloadingMedia,
  onBulkDownloadMedia,
  onBulkDeleteMediaFromProject,
  onDirectLocalDownload,
  onDeleteMediaFromProject,
  setPreviewAsset,
  onOpenUploadForTarget,
}) => {
  const downloadableCommon = selectedProjectCommonAreaMedia.filter((m) =>
    isDownloadableAssetUrl(m.url)
  );
  const allCommonKeys = selectedProjectCommonAreaMedia.map((doc: any, dIdx: number) =>
    String(doc.id || doc.name || dIdx)
  );
  const selectedCommonItems = selectedProjectCommonAreaMedia.filter((doc: any, dIdx: number) =>
    selectedPhotoIds.includes(String(doc.id || doc.name || dIdx))
  );
  const selectedCommonDownloadable = selectedCommonItems.filter((m: any) =>
    isDownloadableAssetUrl(m.url)
  );
  const allCommonSelected =
    allCommonKeys.length > 0 && allCommonKeys.every((k: string) => selectedPhotoIds.includes(k));

  const toggleSelectAllCommon = () => {
    if (allCommonSelected) {
      setSelectedPhotoIds((prev) => prev.filter((k) => !allCommonKeys.includes(k)));
    } else {
      setSelectedPhotoIds((prev) => Array.from(new Set([...prev, ...allCommonKeys])));
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-emerald-50/70 border border-emerald-300 border-l-4 border-l-emerald-600 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-semibold text-emerald-950 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>
              {activeProjectDetail.name} — Ortak Alanlar, Sosyal Tesisler & Peyzaj Havuzu
            </span>
          </h4>
          <p className="text-[11px] text-emerald-900">
            Havuzlar, plaj, spa, fitness, peyzaj ve vaziyet planı verileri tüm bağımsız bölümlere otomatik bağlanır.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onShareCommonAreasPackage("whatsapp")}
            title="WhatsApp Paylaş"
            aria-label="WhatsApp Paylaş"
            className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-semibold uppercase text-slate-950 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ortak Alan & Sosyal Tesis Özellikleri</span>
            </h5>
            <span className="text-[10px] font-medium text-emerald-800">
              {activeProjectDetail.name}
            </span>
          </div>

          <form onSubmit={onAddCommonAreaSpec} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newCommonSpecForm.spec_text}
              onChange={(e) =>
                setNewCommonSpecForm((prev) => ({ ...prev, spec_text: e.target.value }))
              }
              placeholder="Yeni ortak alan özelliği ekle (Örn: Isıtmalı Kapalı Havuz & Spa)..."
              className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-normal"
            />
            <button
              type="submit"
              title="Ortak Alan Özelliği Ekle"
              aria-label="Ortak Alan Özelliği Ekle"
              className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-1.5">
            {Array.from(
              new Set([
                ...extractFacilityItems(activeProjectDetail.lifestyle_facilities),
                ...extractFacilityItems(activeProjectDetail.architectural_specs),
              ])
            ).map((item: string, idx: number) => {
              const band = getSectionBandTheme(idx);
              return (
                <div
                  key={`${item}-${idx}`}
                  className={`rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium flex items-center justify-between gap-2 border transition-colors ${band.rowBg}`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`w-4 h-4 rounded-full text-[9px] font-semibold flex items-center justify-center shrink-0 ${band.badgeBg}`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate" title={item}>{item}</span>
                  </div>
                  {onDeleteCommonAreaSpec && (
                    <button
                      type="button"
                      onClick={() => onDeleteCommonAreaSpec(item)}
                      title={`"${item}" özelliğini kaldır`}
                      className="p-1 rounded-md text-slate-400 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Projenin Eksiksiz Teknik Özellikleri (6 Kategori) */}
          <div className="pt-2 border-t border-slate-200 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase text-slate-900">
              Projenin Eksiksiz Teknik Özellikleri (01 – 06)
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {resolveTechnicalSectionsForProject(activeProjectDetail).map((sec) => (
                <div
                  key={sec.code}
                  className="rounded-lg bg-white border border-slate-200 p-2 space-y-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                      {sec.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-950">{sec.title_tr}</span>
                  </div>
                  <ul className="pl-4 list-disc text-[11px] text-slate-600 space-y-0.5">
                    {sec.items_tr.map((line, lIdx) => (
                      <li key={lIdx}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-xs font-semibold uppercase text-slate-950 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                Ortak Alan Görselleri, Drone Videoları & Vaziyet Planı (
                {selectedProjectCommonAreaMedia.length})
              </span>
            </h5>
            <div className="flex items-center gap-1 flex-wrap">
              {selectedProjectCommonAreaMedia.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAllCommon}
                  title={allCommonSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                  aria-label={allCommonSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                  className="w-7 h-7 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md flex items-center justify-center cursor-pointer transition-colors"
                >
                  {allCommonSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              {selectedCommonItems.length > 0 && (
                <>
                  {selectedCommonDownloadable.length > 0 && (
                    <button
                      type="button"
                      disabled={downloadingMedia}
                      onClick={() =>
                        onBulkDownloadMedia(
                          selectedCommonDownloadable,
                          `${activeProjectDetail.name}-Ortak-Alanlar`
                        )
                      }
                      title={
                        downloadingMedia
                          ? "ZIP Hazırlanıyor..."
                          : `Seçilenleri İndir (.zip) (${selectedCommonDownloadable.length})`
                      }
                      aria-label={`Seçilenleri İndir (.zip) (${selectedCommonDownloadable.length})`}
                      style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                      className="w-7 h-7 text-white rounded-md flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      {downloadingMedia ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onBulkDeleteMediaFromProject(selectedCommonItems)}
                    title={`Seçilenleri Sil (${selectedCommonItems.length})`}
                    aria-label={`Seçilenleri Sil (${selectedCommonItems.length})`}
                    className="w-7 h-7 bg-rose-600 hover:bg-rose-700 text-white rounded-md flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {downloadableCommon.length > 0 && selectedCommonItems.length === 0 && (
                <button
                  type="button"
                  disabled={downloadingMedia}
                  onClick={() =>
                    onBulkDownloadMedia(
                      downloadableCommon,
                      `${activeProjectDetail.name}-Ortak-Alanlar`
                    )
                  }
                  title={
                    downloadingMedia
                      ? "ZIP Hazırlanıyor..."
                      : `Tümünü ZIP İndir (${downloadableCommon.length})`
                  }
                  aria-label={`Tümünü ZIP İndir (${downloadableCommon.length})`}
                  className="w-7 h-7 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center justify-center cursor-pointer transition-colors"
                >
                  {downloadingMedia ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenUploadForTarget(
                    "COMMON_AREAS",
                    "lifestyle",
                    "Ortak Alanlar & Sosyal Tesisler"
                  )
                }
                title="Sahil & Havuz Resmi Ekle"
                aria-label="Sahil & Havuz Resmi Ekle"
                className="w-7 h-7 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md flex items-center justify-center cursor-pointer transition-colors"
              >
                <Waves className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenUploadForTarget("COMMON_AREAS", "masterplan", "Masterplan & Kat Planları")
                }
                title="Masterplan Görseli Ekle"
                aria-label="Masterplan Görseli Ekle"
                className="w-7 h-7 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md flex items-center justify-center cursor-pointer transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "photo")}
                title="Ortak Alan Resmi Ekle"
                aria-label="Ortak Alan Resmi Ekle"
                className="w-7 h-7 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md flex items-center justify-center cursor-pointer transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "video")}
                title="Drone / YouTube Videosu Ekle"
                aria-label="Drone / YouTube Videosu Ekle"
                className="w-7 h-7 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-md flex items-center justify-center cursor-pointer transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {selectedProjectCommonAreaMedia.map((doc: any, dIdx: number) => {
              const docKey = String(doc.id || doc.name || dIdx);
              const isChecked = selectedPhotoIds.includes(docKey);
              const isYt = isYouTubeUrl(doc.url);
              const canDownload = isDownloadableAssetUrl(doc.url);
              const isVideo = doc.type === "video" || doc.media_role === "video" || isYt;
              const thumbUrl = resolveDisplayImageUrl(doc.url, activeProjectDetail.cover_image);
              const openDocPreview = () =>
                setPreviewAsset({
                  id: doc.id,
                  rawName: doc.name,
                  name: doc.name,
                  category: `Ortak Alanlar — ${doc.category}`,
                  type: isVideo ? "video" : doc.type,
                  url: doc.url,
                  cover: thumbUrl,
                  projectName: activeProjectDetail.name,
                });
              return (
                <div
                  key={docKey}
                  className={`rounded-xl bg-white border overflow-hidden shadow-2xs flex flex-col justify-between transition-all ${
                    isChecked
                      ? "border-indigo-600 ring-2 ring-indigo-500/20"
                      : "border-slate-200"
                  }`}
                >
                  <div
                    onClick={openDocPreview}
                    className="relative h-28 w-full bg-slate-100 overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={thumbUrl}
                      alt={doc.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-2 left-2 z-10 w-5 h-5 rounded-md bg-white/95 border border-slate-300 shadow-xs flex items-center justify-center cursor-pointer"
                      title="Çoklu ZIP indirme veya silme için seç"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() =>
                          setSelectedPhotoIds((prev) =>
                            prev.includes(docKey)
                              ? prev.filter((id) => id !== docKey)
                              : [...prev, docKey]
                          )
                        }
                        className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer"
                      />
                    </label>
                    {isVideo && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20">
                        <span className="p-2 rounded-full bg-white/95 text-rose-600 shadow-md">
                          <Play className="w-4 h-4 fill-current" />
                        </span>
                      </div>
                    )}
                    {isYt && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-semibold">
                        YouTube
                      </span>
                    )}
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-medium">
                      {doc.category}
                    </span>
                  </div>
                  <div className="p-2 flex items-center justify-between gap-2 bg-white border-t border-slate-100">
                    <button
                      type="button"
                      onClick={openDocPreview}
                      className="text-xs font-medium text-slate-900 hover:text-indigo-600 truncate text-left cursor-pointer flex-1"
                      title={`${doc.name} — Önizlemek için tıklayın`}
                    >
                      {doc.name}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={openDocPreview}
                        className="p-1 bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white rounded-md cursor-pointer transition-colors"
                        title={isVideo ? "Videoyu İzle" : "Önizleme"}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onShareMediaAsset(
                            { ...doc, projectName: activeProjectDetail.name },
                            "copy"
                          )
                        }
                        className="p-1 bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white rounded-md cursor-pointer transition-colors"
                        title="Paydaş Linkini Kopyala"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onShareMediaAsset(
                            { ...doc, projectName: activeProjectDetail.name },
                            "whatsapp"
                          )
                        }
                        className="p-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-md cursor-pointer transition-colors"
                        title="Paydaşla WhatsApp Paylaş"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      {canDownload && (
                        <button
                          type="button"
                          onClick={() =>
                            onDirectLocalDownload(
                              doc.url,
                              doc.name,
                              activeProjectDetail.cover_image
                            )
                          }
                          className="p-1 bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white rounded-md cursor-pointer transition-colors"
                          title="Yerel Dosyalara İndir"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteMediaFromProject(doc.id, doc.name)}
                        className="p-1 bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white rounded-md cursor-pointer transition-colors"
                        title="Sil"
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
    </div>
  );
};
