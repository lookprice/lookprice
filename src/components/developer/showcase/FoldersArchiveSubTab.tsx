import React from "react";
import {
  Copy,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Play,
  Share2,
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
  onShareMediaAsset,
  onDirectLocalDownload,
  onDeleteMediaFromProject,
  setPreviewAsset,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase text-slate-900 flex items-center gap-1.5 shrink-0">
            <FolderOpen className="w-4 h-4 text-indigo-600" />
            <span>{activeProjectDetail.name} — Klasörler & Dosyalar</span>
          </h4>
          <div className="flex items-center gap-1.5 shrink-0">
            <label className="text-[10px] font-medium uppercase text-slate-500 whitespace-nowrap">
              Klasör Seçin:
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filteredProjectMedia.map((doc: any, fIdx: number) => {
            const band = getSectionBandTheme(fIdx);
            const isYt = isYouTubeUrl(doc.url);
            const canDownload = isDownloadableAssetUrl(doc.url);
            const isVideo = doc.type === "video" || doc.media_role === "video" || isYt;
            const thumbUrl = resolveDisplayImageUrl(doc.url, activeProjectDetail.cover_image);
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
                key={doc.id || fIdx}
                className={`rounded-xl p-2 flex items-center justify-between gap-2 border transition-all ${band.rowBg}`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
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
                    <div className="text-[10px] text-slate-700 font-normal truncate">
                      {doc.category}
                      {doc.unit_type_match &&
                      doc.unit_type_match !== "COMMON_AREAS" &&
                      doc.unit_type_match !== "__COMMON_AREA__"
                        ? ` · ${doc.unit_type_match}`
                        : " · Ortak Alan & Sosyal Tesis"}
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
