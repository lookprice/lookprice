import React from "react";
import { Check, Smartphone } from "lucide-react";
import { StorefrontArchitecture } from "../../../utils/shopFacetEngine";

interface ShopArchitectureTabProps {
  isTr: boolean;
  activeArchitecture: StorefrontArchitecture;
  onSelectArchitecture: (arch: StorefrontArchitecture) => void;
}

export const ShopArchitectureTab: React.FC<ShopArchitectureTabProps> = ({
  isTr,
  activeArchitecture,
  onSelectArchitecture,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span>{isTr ? "Mağaza Vitrin Mimarisi Seçimi (shopLP)" : "Select Storefront Architecture"}</span>
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isTr
              ? "Her seçenek sadece renk değil; tamamen farklı navigasyon, akıllı çoklu özellik filtreleme (renk/beden/marka/teknik özellikler) ve mobil uygulama ergonomisi sunar."
              : "Each option switches the complete layout architecture, bottom-sheet facet filters, and mobile-app ergonomics."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {[
          {
            id: "super_app" as StorefrontArchitecture,
            title: isTr ? "1. Super-App Pazar Yeri" : "1. Super-App Marketplace",
            reference: "Trendyol / Farfetch App",
            desc: isTr
              ? "Kategori hikaye halkaları, sabit alt mobil uygulama menüsü (Vitrin, Kategoriler, Sepet, Favoriler, Hesabım) ve alttan kayan gelişmiş Bottom-Sheet filtreleme."
              : "Story category reels, fixed 5-tab mobile bottom app bar, persistent wishlist, and bottom-sheet multi-facet filtering.",
            badge: isTr ? "Mobil Uygulama" : "Mobile App",
            previewClass: "from-orange-500/15 to-rose-500/10 border-orange-300/60 dark:border-orange-700/50",
            dotColor: "#f97316",
          },
          {
            id: "lookbook_feed" as StorefrontArchitecture,
            title: isTr ? "2. Lookbook & Dikey Akış" : "2. Lookbook & Vertical Feed",
            reference: "Zara / TikTok Shop App",
            desc: isTr
              ? "Tam boy editoryal dikey kaydırmalı vitrin akışı + 3:4 koleksiyon ızgarası. Her kareden sayfadan kopmadan alttan açılan Hızlı Satın Al çekmecesi."
              : "Full-bleed vertical editorial feed + 3:4 portrait grid with instant slide-up Quick-Shop variant drawer.",
            badge: isTr ? "Moda & Butik" : "Fashion & Editorial",
            previewClass: "from-zinc-900/10 to-stone-400/15 border-zinc-300/80 dark:border-zinc-700",
            dotColor: "#18181b",
          },
          {
            id: "pro_tech" as StorefrontArchitecture,
            title: isTr ? "3. Pro Tech & Katalog" : "3. Pro Tech & Specs",
            reference: "Apple Store / MediaMarkt",
            desc: isTr
              ? "Kart üzerinde teknik özellik özetleri, Grid/Liste görünüm değiştirici, yan yana 3 ürün karşılaştırma tablosu ve dinamik özellik filtreleme."
              : "Spec-rich cards, grid/technical list switcher, 3-item side-by-side comparison drawer, and instant spec filters.",
            badge: isTr ? "Teknoloji & Donanım" : "Tech & Specs",
            previewClass: "from-blue-500/15 to-cyan-500/10 border-blue-300/60 dark:border-blue-700/50",
            dotColor: "#2563eb",
          },
          {
            id: "minimal_capsule" as StorefrontArchitecture,
            title: isTr ? "4. Minimal Lüks Kapsül" : "4. Minimal Luxury Capsule",
            reference: "Aesop / Bang & Olufsen",
            desc: isTr
              ? "Galeri ferahlığında tipografi, yatay snap-scroll koleksiyon rayları, kart üzeri canlı renk swatch değiştirici ve yüzen cam alt kapsül menü."
              : "Editorial typography, horizontal snap-scroll collection rails, inline color swatch switching, and floating glass dock.",
            badge: isTr ? "Lüks & Tasarım" : "Luxury & Boutique",
            previewClass: "from-amber-500/10 to-stone-300/20 border-stone-300 dark:border-zinc-700",
            dotColor: "#b45309",
          },
          {
            id: "netflix" as StorefrontArchitecture,
            title: isTr ? "5. Netflix Sinematik Vitrin" : "5. Netflix Cinematic",
            reference: "Streaming Showcase",
            desc: isTr
              ? "Tam ekran sinematik ürün hero alanı ve yatay kaydırılabilir Çok Satanlar / Öne Çıkanlar / Fırsatlar vitrin şeritleri."
              : "Full-bleed cinematic product hero with horizontal streaming-style carousels.",
            badge: isTr ? "Klasik Sinematik" : "Classic Cinematic",
            previewClass: "from-red-600/15 to-slate-900/15 border-red-300/60 dark:border-red-800/50",
            dotColor: "#e50914",
          },
          {
            id: "cosmetic_atelier" as StorefrontArchitecture,
            title: isTr ? "6. Kozmetik & Lüks Atölye (Tek Plan)" : "6. Cosmetic Atelier (Single-Page)",
            reference: "Dior / Aesop Editorial",
            desc: isTr
              ? "Kozmetik ve dermokozmetik mağazalar için tam boy dramatik portre hero, dinamik botanik kontür geçişleri, seri odaklı ürün aksiyonları ve interaktif eczacı öneri haritası."
              : "Dramatic portrait hero, dynamic botanical contour transitions, series-driven product highlights, and interactive skincare routine advisor for beauty stores.",
            badge: isTr ? "Kozmetik & Cilt Bakımı" : "Beauty & Skincare",
            previewClass: "from-amber-600/20 to-stone-900/15 border-amber-400/70 dark:border-amber-700/60",
            dotColor: "#C57B2E",
          },
        ].map((arch) => {
          const isSelected = activeArchitecture === arch.id;
          return (
            <button
              key={arch.id}
              type="button"
              onClick={() => onSelectArchitecture(arch.id)}
              className={`p-4 rounded-2xl border-2 text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between h-full gap-3 ${
                isSelected
                  ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 ring-2 ring-blue-500/20 shadow-sm"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div className="space-y-2.5 w-full min-w-0 flex flex-col h-full justify-between">
                <div className="min-w-0">
                  {/* Miniature Schematic Wireframe */}
                  <div className={`h-20 rounded-xl bg-gradient-to-br ${arch.previewClass} border p-2.5 flex flex-col justify-between relative overflow-hidden mb-3`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: arch.dotColor }} />
                        <span className="w-10 h-1.5 rounded bg-slate-900/20 dark:bg-white/25" />
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {arch.reference}
                      </span>
                    </div>

                    {arch.id === "super_app" && (
                      <div className="space-y-1.5">
                        <div className="flex gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                          <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                          <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-slate-800 border border-black/10" />
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                          <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                          <span className="h-4 rounded bg-white/75 dark:bg-slate-900/60" />
                        </div>
                        <div className="h-2 rounded bg-slate-900/80 dark:bg-white/80 w-full" />
                      </div>
                    )}

                    {arch.id === "lookbook_feed" && (
                      <div className="flex gap-2 items-end h-10">
                        <div className="flex-1 h-full rounded-lg bg-slate-900/75 dark:bg-slate-800 p-1 flex flex-col justify-end">
                          <span className="w-10 h-1 rounded bg-white/80 mb-0.5" />
                          <span className="w-6 h-1.5 rounded-full bg-white" />
                        </div>
                        <div className="w-8 h-full rounded-lg bg-white/70 dark:bg-slate-900/60" />
                      </div>
                    )}

                    {arch.id === "pro_tech" && (
                      <div className="grid grid-cols-4 gap-1.5 h-10">
                        <div className="col-span-1 rounded bg-white/70 dark:bg-slate-900/60 p-1 space-y-0.5">
                          <span className="block h-1 bg-slate-400/50 rounded" />
                          <span className="block h-1 bg-slate-400/50 rounded" />
                          <span className="block h-1 bg-slate-400/50 rounded" />
                        </div>
                        <div className="col-span-3 grid grid-cols-2 gap-1">
                          <span className="rounded bg-white/85 dark:bg-slate-900/70" />
                          <span className="rounded bg-white/85 dark:bg-slate-900/70" />
                        </div>
                      </div>
                    )}

                    {arch.id === "minimal_capsule" && (
                      <div className="space-y-1">
                        <div className="grid grid-cols-2 gap-1.5 h-6">
                          <span className="rounded bg-white/80 dark:bg-slate-900/60" />
                          <span className="rounded bg-slate-900/15 dark:bg-white/15" />
                        </div>
                        <div className="mx-auto w-20 h-2 rounded-full bg-white/90 dark:bg-slate-900/90 border border-black/10" />
                      </div>
                    )}

                    {arch.id === "netflix" && (
                      <div className="space-y-1">
                        <div className="h-5 rounded bg-slate-900/80 dark:bg-black/70" />
                        <div className="flex gap-1">
                          <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                          <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                          <span className="flex-1 h-3 rounded bg-slate-900/40 dark:bg-white/25" />
                        </div>
                      </div>
                    )}

                    {arch.id === "cosmetic_atelier" && (
                      <div className="space-y-1">
                        <div className="grid grid-cols-12 gap-1 h-6">
                          <div className="col-span-7 rounded bg-stone-900/85 dark:bg-black/75 p-1 flex flex-col justify-center gap-0.5">
                            <span className="w-8 h-1 rounded bg-amber-400/85" />
                            <span className="w-12 h-1 rounded bg-white/80" />
                          </div>
                          <div className="col-span-5 rounded bg-amber-600/35 border border-amber-500/40" />
                        </div>
                        <div className="flex gap-1">
                          <span className="flex-1 h-2.5 rounded bg-white/85 dark:bg-slate-900/70 border border-amber-500/30" />
                          <span className="flex-1 h-2.5 rounded bg-white/85 dark:bg-slate-900/70 border border-emerald-600/30" />
                          <span className="flex-1 h-2.5 rounded bg-white/85 dark:bg-slate-900/70 border border-amber-600/30" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {arch.badge}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight whitespace-normal break-words">
                        {arch.title}
                      </h4>
                    </div>
                    {isSelected && (
                      <span className="px-2 py-0.5 bg-blue-600 text-white rounded-md text-[10px] font-black flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" />
                        <span>{isTr ? "Aktif" : "Active"}</span>
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-normal whitespace-normal break-words">
                  {arch.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
