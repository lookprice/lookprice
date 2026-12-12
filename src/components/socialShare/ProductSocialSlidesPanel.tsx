import React from "react";
import {
  Check,
  Sparkles,
  Wand2,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { StorySlideItem, MotionEffect } from "../../utils/posterCanvasEngine";

export interface ProductSocialSlidesPanelProps {
  slides: StorySlideItem[];
  activeSlideIndex: number;
  activeSlide?: StorySlideItem;
  imageUrlsPool: string[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  customSlidePrompt: string;
  setCustomSlidePrompt: (value: string) => void;
  isGeneratingSlides: boolean;
  onSelectSlide: (idx: number) => void;
  onAddSlide: () => void;
  onMoveSlide: (fromIndex: number, direction: "left" | "right") => void;
  onDeleteSlide: (indexToDelete: number) => void;
  onUpdateActiveSlide: (updates: Partial<StorySlideItem>) => void;
  onAddLocalImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onGenerateStorySlides: (customIdeaStr: string) => void;
}

export const ProductSocialSlidesPanel: React.FC<ProductSocialSlidesPanelProps> = ({
  slides,
  activeSlideIndex,
  activeSlide,
  imageUrlsPool,
  fileInputRef,
  customSlidePrompt,
  setCustomSlidePrompt,
  isGeneratingSlides,
  onSelectSlide,
  onAddSlide,
  onMoveSlide,
  onDeleteSlide,
  onUpdateActiveSlide,
  onAddLocalImage,
  onGenerateStorySlides,
}) => {
  return (
    <div className="space-y-2.5 min-w-0">
      {/* 4-COLUMN FULL-VISIBILITY SLIDE TIMELINE / SELECTOR (ZERO HIDDEN SLIDES) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <span>Slayt Akışı</span>
            <span className="text-cyan-400">({activeSlideIndex + 1}/{slides.length})</span>
          </span>
          <button
            type="button"
            onClick={onAddSlide}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40 text-[10px] font-bold cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Slayt Ekle</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {slides.map((s, idx) => {
            const isSelected = activeSlideIndex === idx;
            const thumbUrl = imageUrlsPool[s.imageIndex] || imageUrlsPool[0];
            return (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => onSelectSlide(idx)}
                className={`flex items-center gap-1.5 p-1.5 rounded-xl border transition-all cursor-pointer min-w-0 text-left ${
                  isSelected
                    ? 'bg-slate-800 border-cyan-400 ring-1 ring-cyan-500/40 shadow-md'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="w-7 h-7 rounded-lg bg-slate-950 overflow-hidden shrink-0 border border-slate-700">
                  {thumbUrl && <img src={thumbUrl} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold text-white flex items-center justify-between gap-1 leading-tight">
                    <span className="truncate">Slayt {idx + 1}</span>
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate leading-tight mt-0.5">
                    {s.kicker || s.headline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ACTIVE SLIDE INSPECTOR (EDIT SELECTED SLIDE) */}
      {activeSlide && (
        <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800">
            <span className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>Slayt {activeSlideIndex + 1} Detayları</span>
            </span>

            {/* Slide Reorder & Delete */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMoveSlide(activeSlideIndex, 'left')}
                disabled={activeSlideIndex === 0}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                title="Sola Taşı"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onMoveSlide(activeSlideIndex, 'right')}
                disabled={activeSlideIndex === slides.length - 1}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                title="Sağa Taşı"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteSlide(activeSlideIndex)}
                  className="p-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 cursor-pointer"
                  title="Bu Slaytı Sil"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Image Assignment for this Slide (Flex-Wrap for 100% Visibility) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">
                Slayt Görselini Seç ({imageUrlsPool.length} Görsel)
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" /> Görsel Ekle
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={onAddLocalImage}
                className="hidden"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {imageUrlsPool.map((url, imgIdx) => {
                const isAssigned = activeSlide.imageIndex === imgIdx;
                return (
                  <button
                    key={imgIdx}
                    type="button"
                    onClick={() => onUpdateActiveSlide({ imageIndex: imgIdx })}
                    className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer relative ${
                      isAssigned
                        ? 'border-cyan-400 ring-2 ring-cyan-500/30 scale-105'
                        : 'border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    {isAssigned && (
                      <div className="absolute inset-0 bg-cyan-500/20 flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-cyan-300 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Headline & Kicker Inputs */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5">
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Üst Kanca / Slogan</label>
                <input
                  type="text"
                  value={activeSlide.kicker}
                  onChange={(e) => onUpdateActiveSlide({ kicker: e.target.value })}
                  placeholder="Örn: GÜNÜN FIRSATI"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="sm:col-span-7">
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Büyük Vurucu Başlık</label>
                <input
                  type="text"
                  value={activeSlide.headline}
                  onChange={(e) => onUpdateActiveSlide({ headline: e.target.value })}
                  placeholder="Örn: TERMO İZOLASYON & GENİŞ HACİM"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Açıklama / Fayda Metni</label>
              <textarea
                rows={2}
                value={activeSlide.subtitle}
                onChange={(e) => onUpdateActiveSlide({ subtitle: e.target.value })}
                placeholder="Örn: Yiyecek ve içeceklerinizi saatlerce ilk tazeliğinde muhafaza edin"
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Kampanya / Rozet</label>
                <input
                  type="text"
                  value={activeSlide.badge}
                  onChange={(e) => onUpdateActiveSlide({ badge: e.target.value })}
                  placeholder="Örn: %25 İNDİRİM"
                  className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-semibold focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Hareket Efekti</label>
                <select
                  value={activeSlide.motion}
                  onChange={(e) => onUpdateActiveSlide({ motion: e.target.value as MotionEffect })}
                  className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="zoom_in">Yavaşça Yakınlaş (Zoom In)</option>
                  <option value="zoom_out">Geniş Açıya Açıl (Zoom Out)</option>
                  <option value="pan_right">Yana Dinamik Kaydır (Pan)</option>
                  <option value="pulse">Dinamik Odak (Pulse)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI RE-GENERATE SLIDES PROMPT BOX */}
      <div className="p-2.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI ile Slaytları Yeniden Kurgula</span>
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={customSlidePrompt}
            onChange={(e) => setCustomSlidePrompt(e.target.value)}
            placeholder="Örn: Masaüstü ofis kurgusu / Piknik ve tatil..."
            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="button"
            onClick={() => onGenerateStorySlides(customSlidePrompt)}
            disabled={isGeneratingSlides}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
          >
            <Wand2 className={`w-3.5 h-3.5 ${isGeneratingSlides ? 'animate-spin' : ''}`} />
            <span>{isGeneratingSlides ? "Kurgulanıyor..." : "Yeniden Üret"}</span>
          </button>
        </div>
        <p className="text-[10px] text-slate-400 leading-tight">
          Gemini AI, ürünün gerçek resimlerine ve özelliklerine göre dikkat çeken {slides.length} sahnelik satış hikayesini otomatik kurgular.
        </p>
      </div>
    </div>
  );
};
