import React from "react";
import {
  X,
  Play,
  Image as ImageIcon,
  CheckCircle2,
  Trash2,
  Download,
  Copy,
  Share2,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import {
  getGoogleDrivePreviewUrl,
  getYouTubeEmbedUrl,
  isDirectVideoFileUrl,
  isDownloadableAssetUrl,
  isYouTubeUrl
} from "./developerProjectUtils";

interface DeveloperMediaLightboxModalProps {
  previewAsset: any | null;
  setPreviewAsset: React.Dispatch<React.SetStateAction<any | null>>;
  downloadingMedia: boolean;
  onDeleteMediaFromProject: (mediaId: string, mediaName?: string) => void;
  onDirectLocalDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onShareMediaAsset?: (asset: any, mode: "copy" | "whatsapp") => void;
}

export const DeveloperMediaLightboxModal: React.FC<DeveloperMediaLightboxModalProps> = ({
  previewAsset,
  setPreviewAsset,
  downloadingMedia,
  onDeleteMediaFromProject,
  onDirectLocalDownload,
  onShareMediaAsset
}) => {
  React.useEffect(() => {
    if (!previewAsset) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewAsset(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewAsset, setPreviewAsset]);

  if (!previewAsset) return null;

  const rawUrl = String(previewAsset.url || "").trim();
  const isYt = isYouTubeUrl(rawUrl);
  const ytEmbedUrl = isYt ? getYouTubeEmbedUrl(rawUrl, true) : null;
  const isDirectVid =
    !isYt &&
    previewAsset.type === "video" &&
    (isDirectVideoFileUrl(rawUrl) ||
      rawUrl.startsWith("/api/storage/") ||
      rawUrl.startsWith("/uploads/"));
  const drivePreviewUrl =
    !isYt && !isDirectVid && previewAsset.type === "video" ? getGoogleDrivePreviewUrl(rawUrl) : null;
  const canDownload = isDownloadableAssetUrl(rawUrl || previewAsset.cover);

  const handleFallbackShare = (mode: "copy" | "whatsapp") => {
    if (onShareMediaAsset) {
      onShareMediaAsset(previewAsset, mode);
      return;
    }
    const shareTarget = rawUrl || String(previewAsset.cover || "").trim();
    if (!shareTarget) return;
    if (mode === "whatsapp") {
      const txt = `${previewAsset.projectName || ""} — ${previewAsset.name || "Proje Medyası"}\n${shareTarget}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, "_blank", "noopener,noreferrer");
    } else {
      navigator.clipboard.writeText(shareTarget);
      toast.success("Paydaş linki panoya kopyalandı.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={() => setPreviewAsset(null)}
    >
      <div
        className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-4xl max-h-[90dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-[#FAF8F4] border-b border-stone-200 text-slate-900 px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm sm:text-base font-semibold text-slate-950 truncate">
                {previewAsset.name}
              </h4>
              {isYt && (
                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-semibold">
                  YouTube Video
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 truncate">
              {previewAsset.projectName} · {previewAsset.category}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewAsset(null)}
            aria-label="Kapat"
            className="p-1.5 text-slate-700 hover:text-slate-950 bg-white hover:bg-stone-200 border border-stone-300 rounded-lg cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
          {ytEmbedUrl ? (
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-stone-200 aspect-video w-full max-h-[50dvh]">
              <iframe
                src={ytEmbedUrl}
                title={previewAsset.name || "YouTube Video"}
                className="w-full h-full border-0"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : isDirectVid ? (
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-stone-200 flex items-center justify-center">
              <video
                src={rawUrl}
                controls
                autoPlay
                className="w-full max-h-[46dvh] sm:max-h-[54dvh] object-contain"
              />
            </div>
          ) : drivePreviewUrl ? (
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-stone-200 aspect-video w-full max-h-[50dvh]">
              <iframe
                src={drivePreviewUrl}
                title={previewAsset.name || "Drive Video"}
                className="w-full h-full border-0"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </div>
          ) : (
            previewAsset.cover && (
              <div className="w-full max-h-[48dvh] sm:max-h-[55dvh] rounded-xl overflow-hidden bg-slate-900/5 border border-stone-200 relative flex items-center justify-center p-2">
                <img
                  src={previewAsset.cover}
                  alt={previewAsset.name}
                  className="max-h-[44dvh] sm:max-h-[52dvh] w-auto max-w-full object-contain rounded-lg shadow-sm"
                />
                <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded bg-white/95 text-slate-950 text-[11px] font-medium border border-stone-200 shadow-xs">
                  {previewAsset.projectName} — {previewAsset.category}
                </div>
              </div>
            )
          )}

          {Array.isArray(previewAsset.gallery) && previewAsset.gallery.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Etkinlik Medya Galerisi ({previewAsset.gallery.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {previewAsset.gallery.map((gItem: any) => (
                  <button
                    key={gItem.id}
                    type="button"
                    onClick={() =>
                      setPreviewAsset({
                        ...previewAsset,
                        url: gItem.url,
                        type: gItem.type === "video" || isYouTubeUrl(gItem.url) ? "video" : "photos",
                        cover: gItem.type === "image" ? gItem.url : previewAsset.cover
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-[#101926] text-slate-800 hover:text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {gItem.type === "video" || isYouTubeUrl(gItem.url) ? (
                      <Play className="w-3 h-3 text-amber-500" />
                    ) : (
                      <ImageIcon className="w-3 h-3 text-[#B8924A]" />
                    )}
                    <span>{gItem.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 bg-[#FAF8F4] px-4 py-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
          {isYt ? (
            <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-rose-600" />
              <span>YouTube Bağlantısı · Web & Paydaş Paylaşımına Hazır</span>
            </span>
          ) : (
            <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Proje Klasöründe Kayıtlı</span>
            </span>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {(previewAsset.id || previewAsset.rawName) && (
              <button
                type="button"
                onClick={() =>
                  onDeleteMediaFromProject(previewAsset.id, previewAsset.rawName)
                }
                title="Medyayı Sil"
                aria-label="Medyayı Sil"
                className="w-9 h-9 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            {(rawUrl || previewAsset.cover) && (
              <>
                <button
                  type="button"
                  onClick={() => handleFallbackShare("copy")}
                  className="w-9 h-9 bg-white hover:bg-stone-100 text-slate-900 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                  title="Linki Kopyala"
                  aria-label="Linki Kopyala"
                >
                  <Copy className="w-4 h-4 text-[#9A7228]" />
                </button>

                <button
                  type="button"
                  onClick={() => handleFallbackShare("whatsapp")}
                  className="w-9 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                  title="WhatsApp ile Paylaş"
                  aria-label="WhatsApp ile Paylaş"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </>
            )}

            {isYt && rawUrl && (
              <a
                href={rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="YouTube'da Aç"
                aria-label="YouTube'da Aç"
                className="w-9 h-9 bg-rose-600 hover:bg-rose-700 text-white rounded-lg flex items-center justify-center transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            {canDownload && (rawUrl || previewAsset.cover) && (
              <button
                type="button"
                disabled={downloadingMedia}
                onClick={() =>
                  onDirectLocalDownload(
                    rawUrl || previewAsset.cover,
                    previewAsset.rawName || previewAsset.name,
                    previewAsset.cover
                  )
                }
                title="Yerel Dosyalara İndir"
                aria-label="Yerel Dosyalara İndir"
                style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                className="w-9 h-9 hover:opacity-90 text-white rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
              >
                <Download className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setPreviewAsset(null)}
              title="Kapat"
              aria-label="Kapat"
              className="w-9 h-9 bg-stone-200 hover:bg-stone-300 text-slate-900 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
