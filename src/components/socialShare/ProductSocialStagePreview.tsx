import React from "react";
import {
  Copy,
  Check,
  Download,
  Smartphone,
  Grid,
  Play,
  Pause,
  RotateCcw,
  Video,
  Image as ImageIcon,
  FileText,
  Film,
} from "lucide-react";
import { StorySlideItem } from "../../utils/posterCanvasEngine";
import type { AspectRatio } from "./ProductSocialDesignAndCaptionPanels";

export interface ProductSocialStagePreviewProps {
  mobileTab: "stage" | "slides" | "caption" | "design";
  outputMode: "video" | "image";
  setOutputMode: (mode: "video" | "image") => void;
  setIsPlayingVideo: (playing: boolean) => void;
  isPlayingVideo: boolean;
  selectedRatio: AspectRatio;
  setSelectedRatio: (ratio: AspectRatio) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  activeSlideIndex: number;
  slides: StorySlideItem[];
  videoProgress: number;
  isExportingVideo: boolean;
  exportProgress: number;
  onDownloadVideo: () => void;
  isDownloadingImage: boolean;
  onDownloadImage: () => void;
  captionText: string;
  copySuccess: boolean;
  onCopyCaption: () => void;
}

export const ProductSocialStagePreview: React.FC<ProductSocialStagePreviewProps> = ({
  mobileTab,
  outputMode,
  setOutputMode,
  setIsPlayingVideo,
  isPlayingVideo,
  selectedRatio,
  setSelectedRatio,
  canvasRef,
  activeSlideIndex,
  slides,
  videoProgress,
  isExportingVideo,
  exportProgress,
  onDownloadVideo,
  isDownloadingImage,
  onDownloadImage,
  captionText,
  copySuccess,
  onCopyCaption,
}) => {
  return (
    <div className={`lg:col-span-7 flex flex-col justify-between space-y-2.5 ${mobileTab !== 'stage' ? 'hidden lg:flex' : 'flex'}`}>
      {/* TOP TOOLBAR: OUTPUT MODE + ASPECT RATIO */}
      <div className="w-full flex items-center justify-between gap-2 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
        <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setOutputMode('video');
              setIsPlayingVideo(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              outputMode === 'video'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Slayt Video (Reels)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOutputMode('image');
              setIsPlayingVideo(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              outputMode === 'image'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Tek Slayt Afişi</span>
          </button>
        </div>

        {/* Aspect Ratio Switcher */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSelectedRatio('square')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              selectedRatio === 'square'
                ? 'bg-slate-800 text-white border-indigo-500'
                : 'bg-slate-900/80 text-slate-400 border-slate-800'
            }`}
            title="Kare 1:1 (1080x1080)"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>1:1</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedRatio('story')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              selectedRatio === 'story'
                ? 'bg-slate-800 text-white border-indigo-500'
                : 'bg-slate-900/80 text-slate-400 border-slate-800'
            }`}
            title="Dikey Story/Reels 9:16 (1080x1920)"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>9:16</span>
          </button>
        </div>
      </div>

      {/* HIGH-RES CANVAS PREVIEW STAGE */}
      <div className="relative w-full flex items-center justify-center p-2 rounded-2xl bg-black/60 border border-slate-800/90 min-h-[240px] sm:min-h-[320px] max-h-[390px] overflow-hidden">
        <div
          className="relative shadow-2xl transition-all duration-300 rounded-xl overflow-hidden max-w-full"
          style={{
            width: selectedRatio === 'story' ? 'min(220px, 62vw)' : 'min(340px, 82vw)',
            height: selectedRatio === 'story' ? 'min(370px, 44vh)' : 'min(340px, 44vh)',
            maxHeight: '370px'
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain rounded-xl select-none"
          />

          {/* Active Slide Pill */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 bg-slate-950/85 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15 text-[10px] font-bold text-white shadow-lg">
            <span className={`w-2 h-2 rounded-full ${outputMode === 'video' ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400'}`} />
            <span>
              SLAYT {activeSlideIndex + 1} / {slides.length}
            </span>
          </div>
        </div>

        {/* Video Playback Scrubber & Scene Bar */}
        {outputMode === 'video' && slides.length > 0 && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-950/95 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-slate-800 shadow-xl">
            <button
              type="button"
              onClick={() => setIsPlayingVideo(!isPlayingVideo)}
              className="p-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
            >
              {isPlayingVideo ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlayingVideo(false);
                setTimeout(() => setIsPlayingVideo(true), 40);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <div className="w-32 bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-cyan-400 to-indigo-500 h-full transition-all duration-75"
                style={{ width: `${Math.round(videoProgress * 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-slate-300">
              {(videoProgress * slides.length * 2).toFixed(1)}s / {(slides.length * 2)}s
            </span>
          </div>
        )}
      </div>

      {/* DOWNLOAD & EXPORT BUTTONS */}
      <div className="w-full flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={onDownloadVideo}
          disabled={isExportingVideo}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          <Video className="w-4 h-4" />
          <span>
            {isExportingVideo
              ? `MP4 Video Hazırlanıyor (%${exportProgress})...`
              : `Slayt Videosunu İndir (MP4 • ${slides.length * 2}s)`}
          </span>
        </button>

        <button
          type="button"
          onClick={onDownloadImage}
          disabled={isDownloadingImage}
          className="py-2.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-slate-900" />
          <span>Bu Slaytı Afiş İndir (PNG)</span>
        </button>
      </div>

      {/* QUICK CAPTION COPY BAR */}
      <div className="p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-lg">
        <div className="flex-1 min-w-0 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
            <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">Sektörel Paylaşım Metni & Hashtagler:</span>
          </div>
          <p className="text-[10px] text-slate-400 truncate mt-0.5">
            {captionText || "Ürüne özel hazır satış metni..."}
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={onCopyCaption}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copySuccess ? "Kopyalandı!" : "Metni Kopyala"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
