import React from "react";
import {
  Award,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  Play,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  extractFacilityItems,
  getSectionBandTheme,
  isDownloadableAssetUrl,
  isYouTubeUrl,
  MediaRoleType,
  resolveDisplayImageUrl,
} from "../developerProjectUtils";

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
  downloadingMedia: boolean;
  onBulkDownloadMedia: (items: any[]) => void;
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
  downloadingMedia,
  onBulkDownloadMedia,
  onDirectLocalDownload,
  onDeleteMediaFromProject,
  setPreviewAsset,
  onOpenUploadForTarget,
}) => {
  const downloadableCommon = selectedProjectCommonAreaMedia.filter((m) =>
    isDownloadableAssetUrl(m.url)
  );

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
            Havuzlar, plaj, spa, fitness, peyzaj, vaziyet planı ve ortak alanlara ait tüm görsel,
            video ve teknik veriler.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onShareCommonAreasPackage("whatsapp")}
            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-3 h-3" />
            <span>WhatsApp Paylaş</span>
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
              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              + Ekle
            </button>
          </form>

          <div className="space-y-1.5">
            {[
              ...extractFacilityItems(activeProjectDetail.lifestyle_facilities),
              ...extractFacilityItems(activeProjectDetail.architectural_specs),
            ].map((item: string, idx: number) => {
              const band = getSectionBandTheme(idx);
              return (
                <div
                  key={idx}
                  className={`rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium flex items-center gap-2 border transition-colors ${band.rowBg}`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[9px] font-semibold flex items-center justify-center shrink-0 ${band.badgeBg}`}
                  >
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
              );
            })}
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
            <div className="flex items-center gap-1.5 flex-wrap">
              {downloadableCommon.length > 0 && (
                <button
                  type="button"
                  disabled={downloadingMedia}
                  onClick={() => onBulkDownloadMedia(downloadableCommon)}
                  className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>İndirilebilirleri İndir ({downloadableCommon.length})</span>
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
                className="px-2 py-0.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-[10px] font-medium cursor-pointer"
              >
                + Sahil & Havuz Resmi
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenUploadForTarget("COMMON_AREAS", "masterplan", "Masterplan & Kat Planları")
                }
                className="px-2 py-0.5 bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 rounded text-[10px] font-medium cursor-pointer"
              >
                + Masterplan Görseli
              </button>
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "photo")}
                className="px-2 py-0.5 bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 rounded text-[10px] font-medium cursor-pointer"
              >
                + Ortak Resim
              </button>
              <button
                type="button"
                onClick={() => onOpenUploadForTarget("COMMON_AREAS", "video")}
                className="px-2 py-0.5 bg-white hover:bg-rose-50 text-rose-800 border border-rose-200 rounded text-[10px] font-medium cursor-pointer"
              >
                + Drone / YouTube Video
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {selectedProjectCommonAreaMedia.map((doc: any, dIdx: number) => {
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
                  key={doc.id || dIdx}
                  className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xs flex flex-col justify-between"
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
