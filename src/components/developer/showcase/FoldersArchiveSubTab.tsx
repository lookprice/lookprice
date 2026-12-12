import React from "react";
import {
  Archive,
  CheckSquare,
  Copy,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Play,
  Share2,
  Square,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  formatGbp,
  getSectionBandTheme,
  isDownloadableAssetUrl,
  isYouTubeUrl,
  resolveDisplayImageUrl,
} from "../developerProjectUtils";

interface FoldersArchiveSubTabProps {
  activeProjectDetail: any;
  mediaCategoryFilter: string;
  setMediaCategoryFilter: (f: string) => void;
  projectFolderTabs: string[];
  filteredProjectMedia: any[];
  selectedPhotoIds: string[];
  setSelectedPhotoIds: React.Dispatch<React.SetStateAction<string[]>>;
  downloadingMedia: boolean;
  onBulkDownloadMedia: (items: any[], archiveName?: string) => void;
  onBulkDeleteMediaFromProject: (items: any[]) => void;
  onShareMediaAsset: (item: any, mode: "copy" | "whatsapp") => void;
  onDirectLocalDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onDeleteMediaFromProject: (mediaId: string, mediaName?: string) => void;
  setPreviewAsset: (asset: any) => void;
}

export const FoldersArchiveSubTab: React.FC<FoldersArchiveSubTabProps> = ({
  activeProjectDetail,
  mediaCategoryFilter,
  setMediaCategoryFilter,
  projectFolderTabs,
  filteredProjectMedia,
  selectedPhotoIds,
  setSelectedPhotoIds,
  downloadingMedia,
  onBulkDownloadMedia,
  onBulkDeleteMediaFromProject,
  onShareMediaAsset,
  onDirectLocalDownload,
  onDeleteMediaFromProject,
  setPreviewAsset,
}) => {
  const allFilteredKeys = filteredProjectMedia.map((doc: any, fIdx: number) =>
    String(doc.id || doc.name || fIdx)
  );
  const selectedFiltered = filteredProjectMedia.filter((doc: any, fIdx: number) =>
    selectedPhotoIds.includes(String(doc.id || doc.name || fIdx))
  );
  const selectedDownloadable = selectedFiltered.filter((m: any) =>
    isDownloadableAssetUrl(m.url)
  );
  const allFilteredDownloadable = filteredProjectMedia.filter((m: any) =>
    isDownloadableAssetUrl(m.url)
  );
  const allFilteredSelected =
    allFilteredKeys.length > 0 &&
    allFilteredKeys.every((k: string) => selectedPhotoIds.includes(k));

  const toggleSelectAllFolders = () => {
    if (allFilteredSelected) {
      setSelectedPhotoIds((prev) => prev.filter((k) => !allFilteredKeys.includes(k)));
    } else {
      setSelectedPhotoIds((prev) => Array.from(new Set([...prev, ...allFilteredKeys])));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-900 flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-indigo-600" />
                <span>{activeProjectDetail.name} — Klasör Arşivi & Tüm Proje Dosyaları</span>
              </h4>
              <p className="text-[11px] text-slate-600">
                Mülk Tipleri, Kapı No Özel Fotoğrafları, Ortak Alanlar ve Masterplan altına yüklediğiniz tüm dosyaların klasör bazlı merkezi dizini.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="text-[10px] font-medium uppercase text-slate-500 whitespace-nowrap">
                Klasör:
              </label>
              <select
                value={mediaCategoryFilter}
                onChange={(e) => setMediaCategoryFilter(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 cursor-pointer outline-none"
              >
                <option value="all">
                  Tüm Klasörler ({(activeProjectDetail.media_vault || []).length})
                </option>
                {projectFolderTabs.map((folderName) => (
                  <option key={folderName} value={folderName}>
                    {folderName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredProjectMedia.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={toggleSelectAllFolders}
                  title={allFilteredSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                  aria-label={allFilteredSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                  className="w-7 h-7 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md flex items-center justify-center cursor-pointer transition-colors"
                >
                  {allFilteredSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                </button>
                {selectedFiltered.length > 0 && (
                  <>
                    {selectedDownloadable.length > 0 && (
                      <button
                        type="button"
                        disabled={downloadingMedia}
                        onClick={() =>
                          onBulkDownloadMedia(
                            selectedDownloadable,
                            `${activeProjectDetail.name}-${mediaCategoryFilter === "all" ? "Tum-Klasorler" : mediaCategoryFilter}`
                          )
                        }
                        title={
                          downloadingMedia
                            ? "ZIP Hazırlanıyor..."
                            : `Seçilenleri İndir (.zip) (${selectedDownloadable.length})`
                        }
                        aria-label={`Seçilenleri İndir (.zip) (${selectedDownloadable.length})`}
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
                      onClick={() => onBulkDeleteMediaFromProject(selectedFiltered)}
                      title={`Seçilenleri Sil (${selectedFiltered.length})`}
                      aria-label={`Seçilenleri Sil (${selectedFiltered.length})`}
                      className="w-7 h-7 bg-rose-600 hover:bg-rose-700 text-white rounded-md flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {selectedFiltered.length === 0 && allFilteredDownloadable.length > 1 && (
                <button
                  type="button"
                  disabled={downloadingMedia}
                  onClick={() =>
                    onBulkDownloadMedia(
                      allFilteredDownloadable,
                      `${activeProjectDetail.name}-${mediaCategoryFilter === "all" ? "Tum-Arsiv" : mediaCategoryFilter}`
                    )
                  }
                  title={
                    downloadingMedia
                      ? "ZIP Hazırlanıyor..."
                      : `Klasörü ZIP İndir (${allFilteredDownloadable.length})`
                  }
                  aria-label={`Klasörü ZIP İndir (${allFilteredDownloadable.length})`}
                  className="w-7 h-7 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center justify-center cursor-pointer transition-colors"
                >
                  {downloadingMedia ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filteredProjectMedia.map((doc: any, fIdx: number) => {
            const docKey = String(doc.id || doc.name || fIdx);
            const isChecked = selectedPhotoIds.includes(docKey);
            const band = getSectionBandTheme(fIdx);
            const isYt = isYouTubeUrl(doc.url);
            const canDownload = isDownloadableAssetUrl(doc.url);
            const isVideo = doc.type === "video" || doc.media_role === "video" || isYt;
            const thumbUrl = resolveDisplayImageUrl(doc.url, activeProjectDetail.cover_image);
            const tMatch = String(doc.unit_type_match || "").trim();
            const isCommonScope =
              !tMatch ||
              tMatch.toLowerCase() === "common_areas" ||
              tMatch.toLowerCase() === "__common_area__" ||
              tMatch.toLowerCase() === "all";
            const scopeLabel = doc.unit_number_match
              ? `Kapı No: ${doc.unit_number_match}`
              : !isCommonScope
              ? `Tip: ${tMatch}`
              : "Ortak Alan & Sosyal Tesis";

            const openFolderDocPreview = () =>
              setPreviewAsset({
                id: doc.id,
                rawName: doc.name,
                name: doc.name,
                category: doc.category,
                type: isVideo ? "video" : doc.type,
                url: doc.url,
                cover: thumbUrl,
                projectName: activeProjectDetail.name,
              });
            return (
              <div
                key={docKey}
                className={`rounded-xl p-2 flex items-center justify-between gap-2 border transition-all ${
                  isChecked ? "ring-2 ring-indigo-500/30 border-indigo-500 bg-white" : band.rowBg
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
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
                    className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer shrink-0"
                    title="Toplu ZIP indirme veya silme için seç"
                  />
                  <div className={`p-1.5 rounded-lg shrink-0 ${band.badgeBg}`}>
                    {isVideo ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : doc.type === "photos" ? (
                      <ImageIcon className="w-3.5 h-3.5" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={openFolderDocPreview}
                      className="text-xs font-medium text-slate-950 hover:text-indigo-600 truncate w-full text-left cursor-pointer flex items-center gap-1.5"
                      title={`${doc.name} — Önizlemek için tıklayın`}
                    >
                      {isYt && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[9px] font-semibold shrink-0">
                          YouTube
                        </span>
                      )}
                      <span className="truncate">{doc.name}</span>
                    </button>
                    <div className="text-[10px] text-slate-700 font-normal truncate flex items-center gap-1">
                      <span className="truncate">{doc.category}</span>
                      <span>·</span>
                      <span
                        className={`font-medium ${
                          doc.unit_number_match
                            ? "text-amber-700"
                            : !isCommonScope
                            ? "text-indigo-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {scopeLabel}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={openFolderDocPreview}
                    className="p-1.5 bg-white hover:bg-indigo-600 text-slate-700 hover:text-white border border-slate-200 rounded-lg cursor-pointer transition-colors"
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
                    className="p-1.5 bg-white hover:bg-indigo-600 text-slate-700 hover:text-white border border-slate-200 rounded-lg cursor-pointer transition-colors"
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
                    className="p-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded-lg cursor-pointer transition-colors"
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
                      className="p-1.5 bg-white hover:bg-emerald-600 text-indigo-700 hover:text-white border border-slate-200 rounded-lg cursor-pointer transition-colors"
                      title="Yerel Dosyalara İndir"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteMediaFromProject(doc.id, doc.name)}
                    className="p-1.5 bg-white hover:bg-rose-600 text-slate-400 hover:text-white border border-slate-200 rounded-lg cursor-pointer transition-colors"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-2.5">
        <div className="bg-indigo-50/70 text-slate-900 border border-indigo-200 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase text-indigo-950 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              <span>{activeProjectDetail.name} — Ödeme Planı</span>
            </h4>
            <span className="px-2 py-0.5 bg-white border border-indigo-200 rounded text-[10px] font-medium text-indigo-950">
              Başlangıç: {formatGbp(activeProjectDetail.starting_price)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="bg-white border border-indigo-100 rounded-lg p-2">
              <div className="text-[10px] text-slate-600 font-medium">Peşinat</div>
              <div className="text-sm font-semibold text-slate-950">
                %{activeProjectDetail.payment_plan?.down_payment_percent || 35}
              </div>
            </div>
            <div className="bg-white border border-indigo-100 rounded-lg p-2">
              <div className="text-[10px] text-slate-600 font-medium">Faizsiz Vade</div>
              <div className="text-sm font-semibold text-indigo-700">
                {activeProjectDetail.payment_plan?.installment_months || 36} Ay
              </div>
            </div>
            <div className="bg-white border border-indigo-100 rounded-lg p-2">
              <div className="text-[10px] text-slate-600 font-medium">Kira Getirisi</div>
              <div className="text-sm font-semibold text-emerald-700">
                %{activeProjectDetail.investment_metrics?.annual_rental_yield_percent || 9.8}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-700 font-normal leading-relaxed pt-1">
            {activeProjectDetail.payment_plan?.notes}
          </p>
        </div>
      </div>
    </div>
  );
};
