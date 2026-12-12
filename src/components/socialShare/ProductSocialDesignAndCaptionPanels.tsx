import React from "react";
import { Copy, Check, RefreshCw } from "lucide-react";

export type TemplateTheme = 'futuristic_studio' | 'modern_commerce' | 'luxury_editorial' | 'vibrant_sale';
export type AspectRatio = 'square' | 'story';
export type CaptionTone = 'promo' | 'luxury' | 'futuristic' | 'friendly';

export interface ProductSocialDesignPanelProps {
  selectedTheme: TemplateTheme;
  setSelectedTheme: (theme: TemplateTheme) => void;
  focalZoom: number;
  setFocalZoom: (zoom: number) => void;
}

export const ProductSocialDesignPanel: React.FC<ProductSocialDesignPanelProps> = ({
  selectedTheme,
  setSelectedTheme,
  focalZoom,
  setFocalZoom,
}) => {
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
          Görsel Tema & Renk Atmosferi
        </span>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'futuristic_studio', label: 'Fütüristik Stüdyo', desc: 'Koyu neon & siber mavi' },
            { id: 'modern_commerce', label: 'Modern Ticaret', desc: 'Açık & minimal kurumsal' },
            { id: 'luxury_editorial', label: 'Lüks Editoryal', desc: 'Premium altın & antrasit' },
            { id: 'vibrant_sale', label: 'Dinamik İndirim', desc: 'Sıcak günbatımı & kampanya' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTheme(t.id as TemplateTheme)}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                selectedTheme === t.id
                  ? 'bg-slate-800 border-cyan-500 text-white ring-1 ring-cyan-500/30'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-white">{t.label}</div>
              <div className="text-[10px] text-slate-400">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Focal Zoom */}
      <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-300">Merkez Ürün Yakınlaştırma (Focal Zoom)</span>
          <span className="font-mono text-cyan-400 font-bold">{focalZoom.toFixed(2)}x</span>
        </div>
        <input
          type="range"
          min="0.85"
          max="1.35"
          step="0.05"
          value={focalZoom}
          onChange={(e) => setFocalZoom(parseFloat(e.target.value))}
          className="w-full accent-cyan-500 cursor-pointer"
        />
      </div>
    </div>
  );
};

export interface ProductSocialCaptionPanelProps {
  selectedTone: CaptionTone;
  onSelectTone: (tone: CaptionTone) => void;
  captionText: string;
  setCaptionText: (text: string) => void;
  isGeneratingCaption: boolean;
  onRegenerateCaption: () => void;
  copySuccess: boolean;
  onCopyCaption: () => void;
}

export const ProductSocialCaptionPanel: React.FC<ProductSocialCaptionPanelProps> = ({
  selectedTone,
  onSelectTone,
  captionText,
  setCaptionText,
  isGeneratingCaption,
  onRegenerateCaption,
  copySuccess,
  onCopyCaption,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
          Metin Tonu
        </span>
        <div className="flex items-center gap-1">
          {(['promo', 'luxury', 'futuristic', 'friendly'] as CaptionTone[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onSelectTone(t)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                selectedTone === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {t === 'promo' ? 'Fırsat' : t === 'luxury' ? 'Lüks' : t === 'futuristic' ? 'Vizyon' : 'Samimi'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <textarea
          rows={9}
          value={captionText}
          onChange={(e) => setCaptionText(e.target.value)}
          placeholder="Sektörel paylaşım metni ve hashtagler..."
          className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 resize-none font-sans"
        />
        {isGeneratingCaption && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center rounded-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Sektörel Metin Yazılıyor...</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onRegenerateCaption}
          disabled={isGeneratingCaption}
          className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingCaption ? 'animate-spin' : ''}`} />
          <span>Yeniden Yaz</span>
        </button>
        <button
          type="button"
          onClick={onCopyCaption}
          className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
        >
          {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copySuccess ? "Kopyalandı!" : "Metni Kopyala"}</span>
        </button>
      </div>
    </div>
  );
};
