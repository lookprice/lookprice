import React from "react";
import { ChevronLeft, ChevronRight, Copy, ExternalLink, FileText, Share2, X } from "lucide-react";
import { toast } from "sonner";
import {
  getGoogleDrivePreviewUrl,
  getYouTubeEmbedUrl,
  isDirectVideoFileUrl,
  isYouTubeUrl
} from "../developerProjectUtils";
import { DeveloperThemeMeta, resortHeroSunlitAsset } from "./developerThemesAndHelpers";
import { DEVELOPER_WEBSITE_COPY_I18N, WebLang } from "./developerWebsiteI18n";

interface DeveloperMediaLightboxModalProps {
  activeMediaModal: any;
  modalGalleryIndex: number;
  onChangeModalGalleryIndex: React.Dispatch<React.SetStateAction<number>>;
  onClose: () => void;
  companyName: string;
  theme: DeveloperThemeMeta;
  webLang?: WebLang;
}

export const DeveloperMediaLightboxModal: React.FC<DeveloperMediaLightboxModalProps> = ({
  activeMediaModal,
  modalGalleryIndex,
  onChangeModalGalleryIndex,
  onClose,
  companyName,
  theme,
  webLang = "tr"
}) => {
  const LB = (DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr).lightbox;
  React.useEffect(() => {
    if (!activeMediaModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeMediaModal, onClose]);

  if (!activeMediaModal) return null;

  const gallery: Array<{ title: string; url: string }> =
    Array.isArray(activeMediaModal.gallery) && activeMediaModal.gallery.length > 0
      ? activeMediaModal.gallery
      : [
          {
            title: activeMediaModal.name,
            url: activeMediaModal.cover || resortHeroSunlitAsset
          }
        ];
  const safeIdx = gallery.length > 0 ? modalGalleryIndex % gallery.length : 0;
  const activeSlide = gallery[safeIdx] || gallery[0];
  const displayTitle = activeSlide?.title || activeMediaModal.name;
  const displayImg = activeSlide?.url || activeMediaModal.cover || resortHeroSunlitAsset;

  const activeVideoUrl = String(
    activeMediaModal.videoUrl || (isYouTubeUrl(activeMediaModal.url) ? activeMediaModal.url : "")
  ).trim();
  const isYt = isYouTubeUrl(activeVideoUrl);
  const ytEmbedUrl = isYt ? getYouTubeEmbedUrl(activeVideoUrl, true) : null;
  const isDirectVid =
    !isYt &&
    Boolean(activeVideoUrl) &&
    (isDirectVideoFileUrl(activeVideoUrl) ||
      activeVideoUrl.startsWith("/api/storage/") ||
      activeVideoUrl.startsWith("/uploads/"));
  const drivePreviewUrl =
    !isYt && !isDirectVid && Boolean(activeVideoUrl) ? getGoogleDrivePreviewUrl(activeVideoUrl) : null;
  const shareTargetUrl = activeVideoUrl || activeSlide?.url || activeMediaModal.url || "";

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-stone-200 rounded-2xl max-w-4xl w-full max-h-[90dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden text-slate-900 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Pinned Header with Always-Accessible Close Button */}
        <div className="shrink-0 px-4 py-2.5 sm:py-3 border-b border-stone-200 bg-[#FAF8F4] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[#9A7228] font-medium flex items-center gap-2 flex-wrap">
              <span className="truncate">
                {activeMediaModal.projectName} · {activeMediaModal.category}
                {!activeVideoUrl && gallery.length > 1 ? ` · (${safeIdx + 1} / ${gallery.length})` : ""}
              </span>
              {isYt && (
                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
                  YouTube Video
                </span>
              )}
            </div>
            <h4 className={`text-sm sm:text-base font-semibold text-slate-950 truncate ${theme.headingFontClass}`}>
              {displayTitle}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={LB.close}
            className="p-1.5 rounded-lg bg-white hover:bg-stone-200 border border-stone-300 text-slate-800 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Flexible Middle Media & Thumbnails Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          <div className="relative rounded-xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center">
            {ytEmbedUrl ? (
              <div className="aspect-video w-full max-h-[50dvh] bg-slate-950">
                <iframe
                  src={ytEmbedUrl}
                  title={displayTitle}
                  className="w-full h-full border-0"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : isDirectVid ? (
              <video
                controls
                autoPlay
                playsInline
                poster={displayImg}
                className="w-full max-h-[46dvh] sm:max-h-[54dvh] object-contain bg-slate-950"
              >
                <source src={activeVideoUrl} type="video/mp4" />
              </video>
            ) : drivePreviewUrl ? (
              <div className="aspect-video w-full max-h-[50dvh] bg-slate-950">
                <iframe
                  src={drivePreviewUrl}
                  title={displayTitle}
                  className="w-full h-full border-0"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                />
              </div>
            ) : (
              <img
                src={displayImg}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src = resortHeroSunlitAsset;
                }}
                className="w-full max-h-[45dvh] sm:max-h-[54dvh] object-contain bg-stone-950/5"
              />
            )}

            {!activeVideoUrl && gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onChangeModalGalleryIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
                  }
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-md cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeModalGalleryIndex((prev) => (prev + 1) % gallery.length)
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-md cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            )}
          </div>

          {!activeVideoUrl && gallery.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {gallery.map((gItem, gIdx) => (
                <button
                  key={`${gItem.url}_${gIdx}`}
                  type="button"
                  onClick={() => onChangeModalGalleryIndex(gIdx)}
                  className={`relative w-16 h-10 sm:w-20 sm:h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    gIdx === safeIdx
                      ? "border-[#C5A059] ring-1 ring-[#C5A059]"
                      : "border-stone-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={gItem.url}
                    alt={gItem.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {activeMediaModal.description && (
            <p className="text-xs text-slate-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl px-3 py-2">
              {activeMediaModal.description}
            </p>
          )}
        </div>

        {/* Pinned Footer Action Bar — Always Visible Inside Viewport */}
        <div className="shrink-0 px-4 py-2.5 border-t border-stone-200 bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs text-slate-600 min-w-0 flex-1">
            {isYt ? LB.ytNote : LB.highResNote}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {typeof activeMediaModal.onPrintDossier === "function" && (
              <button
                type="button"
                onClick={() => activeMediaModal.onPrintDossier()}
                title={LB.downloadPdfBtn}
                aria-label={LB.downloadPdfBtn}
                className="w-9 h-9 rounded-lg bg-[#C5A059] hover:bg-[#b58e44] text-slate-950 flex items-center justify-center cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4" />
              </button>
            )}
            {shareTargetUrl && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shareTargetUrl);
                    toast.success(LB.copiedToast);
                  }}
                  title={LB.copyLink}
                  aria-label={LB.copyLink}
                  className="w-9 h-9 rounded-lg bg-white hover:bg-stone-100 text-slate-900 border border-stone-300 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const shareMsg = `*${companyName} — ${activeMediaModal.projectName || ""}*\n${displayTitle}\n${shareTargetUrl}`;
                    window.open(
                      `https://wa.me/?text=${encodeURIComponent(shareMsg)}`,
                      "_blank",
                      "noopener,noreferrer"
                    );
                  }}
                  title={LB.waShare}
                  aria-label={LB.waShare}
                  className="w-9 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </>
            )}
            {(activeVideoUrl || activeSlide?.url || activeMediaModal.url) && (
              <a
                href={activeVideoUrl || activeSlide?.url || activeMediaModal.url}
                target="_blank"
                rel="noopener noreferrer"
                title={isYt ? LB.watchYoutube : LB.openOriginal}
                aria-label={isYt ? LB.watchYoutube : LB.openOriginal}
                className={`w-9 h-9 rounded-lg text-white flex items-center justify-center transition-colors ${
                  isYt ? "bg-rose-600 hover:bg-rose-700" : "bg-[#101926] hover:bg-slate-800"
                }`}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              title={LB.close}
              aria-label={LB.close}
              className="w-9 h-9 rounded-lg bg-stone-200 hover:bg-stone-300 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
