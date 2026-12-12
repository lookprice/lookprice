import React from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Layers,
  MessageCircle,
  Play
} from "lucide-react";
import {
  getYouTubeThumbnailUrl,
  isRenderableImageUrl,
  isYouTubeUrl,
  resolveDisplayImageUrl
} from "../developerProjectUtils";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperThemeMeta,
  atollHeroSketchAsset,
  formatGbp,
  getFallbackVisualForProject,
  getMasterplanGalleryForProject,
  LEGACY_MALDIVES_LOGO_ID,
  MasterplanGalleryItem,
  masterplanAerialSunlitAsset
} from "./developerThemesAndHelpers";
import { SketchMorphMode, SketchToRealityImage } from "./SketchToRealityImage";

interface DeveloperMasterplanSectionProps {
  companyName: string;
  theme: DeveloperThemeMeta;
  customColors?: DeveloperCustomColors;
  customCopy?: DeveloperCustomCopy;
  sketchCardMorphEnabled?: boolean;
  sketchMorphMode?: SketchMorphMode;
  sketchMorphDuration?: number;
  cardInteractiveClass: string;
  loading: boolean;
  projects: any[];
  filteredProjects: any[];
  regions: string[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  activeProject: any;
  activeProjectMasterplanGallery: MasterplanGalleryItem[];
  masterplanSlideIndex: number;
  onChangeMasterplanSlideIndex: React.Dispatch<React.SetStateAction<number>>;
  locationDistances: Array<{ label: string; distance: string }>;
  onSelectProject: (proj: any, shouldScrollToDossier?: boolean) => void;
  onOpenMediaModal: (payload: any, galleryIndex?: number) => void;
  onWhatsAppDirect: (customText?: string) => void;
}

export const DeveloperMasterplanSection: React.FC<DeveloperMasterplanSectionProps> = ({
  companyName,
  theme,
  customColors,
  customCopy,
  sketchCardMorphEnabled = true,
  sketchMorphMode = "dual_image",
  sketchMorphDuration = 4.5,
  cardInteractiveClass,
  loading,
  projects,
  filteredProjects,
  regions,
  selectedRegion,
  onSelectRegion,
  activeProject,
  activeProjectMasterplanGallery,
  masterplanSlideIndex,
  onChangeMasterplanSlideIndex,
  locationDistances,
  onSelectProject,
  onOpenMediaModal,
  onWhatsAppDirect
}) => {
  return (
    <section id="masterplan-portfolio" className="max-w-7xl mx-auto px-6 lg:px-12 py-16 space-y-10">
      <div
        className={`flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6 ${theme.borderClass}`}
        style={customColors ? { borderColor: `${customColors.muted_color}30` } : undefined}
      >
        <div className="space-y-1.5">
          <div
            className={`text-xs font-semibold tracking-wider uppercase ${theme.accentText}`}
            style={customColors ? { color: customColors.accent_color } : undefined}
          >
            {customCopy?.portfolio_eyebrow || "01. GÜNCEL PORTFÖY & CANLI STOK"}
          </div>
          <h2
            className={`text-2xl lg:text-4xl font-semibold ${theme.headingFontClass}`}
            style={customColors ? { color: customColors.heading_color } : undefined}
          >
            {customCopy?.portfolio_heading || "Mimari Eskizden Gerçeğe: Seçkin Projelerimiz"}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label
            className={`text-xs font-medium ${theme.textMuted}`}
            style={customColors ? { color: customColors.muted_color } : undefined}
          >
            Bölge:
          </label>
          <select
            value={selectedRegion}
            onChange={e => onSelectRegion(e.target.value)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer outline-none ${theme.cardBg} ${theme.borderClass} ${theme.textPrimary}`}
            style={
              customColors
                ? {
                    backgroundColor: customColors.card_bg,
                    color: customColors.heading_color,
                    borderColor: `${customColors.muted_color}35`
                  }
                : undefined
            }
          >
            <option value="all">Tüm Bölgeler ({projects.length})</option>
            {regions.map(reg => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(sk => (
            <div key={sk} className={`rounded-2xl border h-80 animate-pulse ${theme.cardBg} ${theme.borderClass}`} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((proj, idx) => {
            const isSelected = Number(proj.id) === Number(activeProject?.id);
            const chapterNum = String(idx + 1).padStart(2, "0");
            const fallbackSrc = getFallbackVisualForProject(idx);
            const projGallery = getMasterplanGalleryForProject(proj, idx);
            const cardCoverUrl = projGallery[0]?.url || fallbackSrc;
            const cardSketchUrl = proj.sketch_image_url || atollHeroSketchAsset;
            return (
              <div
                key={proj.id}
                onClick={() => onSelectProject(proj, true)}
                className={`group overflow-hidden border rounded-2xl cursor-pointer flex flex-col justify-between ${
                  theme.cardBg
                } ${cardInteractiveClass} ${
                  isSelected
                    ? "ring-2 ring-[#C5A059] border-[#C5A059]"
                    : `${theme.borderClass} hover:border-[#C5A059]/70`
                }`}
                style={
                  customColors
                    ? {
                        backgroundColor: customColors.card_bg,
                        borderColor: isSelected ? customColors.accent_color : `${customColors.muted_color}30`
                      }
                    : undefined
                }
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden bg-stone-200">
                    <SketchToRealityImage
                      renderSrc={cardCoverUrl}
                      sketchSrc={cardSketchUrl}
                      alt={proj.name}
                      enabled={sketchCardMorphEnabled}
                      mode={sketchMorphMode}
                      durationSec={sketchMorphDuration + (idx % 3) * 0.8}
                      triggerOnHoverOnly={false}
                      className="w-full h-full"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                    <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-xs text-white font-mono">
                      <span className="font-semibold text-amber-200">{chapterNum}. Proje</span>
                      <span className="bg-slate-950/65 backdrop-blur-xs px-2 py-0.5 rounded text-[11px]">
                        İnşaat %{proj.construction_progress}
                      </span>
                    </div>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between text-white gap-2">
                      <div>
                        <div className="text-[11px] text-white/85">{proj.sub_region}</div>
                        <h3 className={`text-lg font-semibold leading-tight ${theme.headingFontClass}`}>
                          {proj.name}
                        </h3>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-[10px] text-white/80">Başlangıç</div>
                        <div className="text-sm font-semibold text-amber-300 tabular-nums">
                          {formatGbp(proj.starting_price)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${theme.textMuted}`}>
                      <span>Teslim: {proj.completion_date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.available_units} Müsait Bölüm</span>
                      <span aria-hidden="true">·</span>
                      <span>%{proj.payment_plan?.down_payment_percent || 35} Peşinat</span>
                    </div>

                    <p className={`text-xs leading-relaxed line-clamp-2 ${theme.textSecondary}`}>
                      {proj.concept_tagline || proj.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`px-5 py-3 border-t ${theme.borderClass} flex items-center justify-between text-xs font-medium`}
                >
                  <span className={isSelected ? `${theme.accentText} font-semibold` : theme.textSecondary}>
                    {isSelected ? "Aktif Masterplan Vitrini" : "Projeyi & Kat Planlarını İncele"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs">
                    <span>{isSelected ? "Vitrinde Açık" : "İncele"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Selected Project Dossier + Konum & Masterplan Hakimiyeti */}
      {activeProject && (
        <div
          id="selected-project-dossier"
          className={`rounded-2xl border p-6 lg:p-8 space-y-6 scroll-mt-24 ${theme.cardBg} ${theme.borderClass} shadow-sm`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: Project Sunlit Architectural Visual + Multi-Image Masterplan Carousel + Progress + ROI */}
            <div className="lg:col-span-5 space-y-4">
              {(() => {
                const mpCount = activeProjectMasterplanGallery.length;
                const safeMpIdx = mpCount > 0 ? masterplanSlideIndex % mpCount : 0;
                const currentMpSlide =
                  activeProjectMasterplanGallery[safeMpIdx] || {
                    title: `${activeProject.name} — Ana Masterplan Görünümü`,
                    url: masterplanAerialSunlitAsset
                  };
                return (
                  <div className="space-y-2.5">
                    <div
                      onClick={() => {
                        onOpenMediaModal(
                          {
                            name: currentMpSlide.title,
                            category: activeProject.sub_region,
                            type: "photos",
                            cover: currentMpSlide.url,
                            gallery: activeProjectMasterplanGallery,
                            projectName: activeProject.name
                          },
                          safeMpIdx
                        );
                      }}
                      className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-stone-200 cursor-pointer group"
                    >
                      <img
                        src={currentMpSlide.url}
                        alt={currentMpSlide.title}
                        referrerPolicy="no-referrer"
                        onError={e => {
                          (e.currentTarget as HTMLImageElement).src = masterplanAerialSunlitAsset;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {mpCount > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeMasterplanSlideIndex((prev) => (prev - 1 + mpCount) % mpCount);
                            }}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                            title="Önceki Masterplan Görseli"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeMasterplanSlideIndex((prev) => (prev + 1) % mpCount);
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                            title="Sonraki Masterplan Görseli"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-slate-950/75 text-white font-mono text-[11px] font-medium">
                            {safeMpIdx + 1} / {mpCount}
                          </span>
                        </>
                      )}
                      <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/95 text-slate-900 text-[11px] font-medium flex items-center gap-1.5 shadow-sm">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Tam Ekran İncele</span>
                      </div>
                    </div>

                    {mpCount > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        {activeProjectMasterplanGallery.map((mpImg, mpIdx) => (
                          <button
                            key={`${mpImg.url}_${mpIdx}`}
                            type="button"
                            onClick={() => onChangeMasterplanSlideIndex(mpIdx)}
                            className={`relative w-16 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                              mpIdx === safeMpIdx
                                ? "border-[#C5A059] ring-1 ring-[#C5A059]"
                                : "border-stone-200 opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={mpImg.url}
                              alt={mpImg.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Construction Progress & Delivery Proof */}
              <div className={`p-4 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-2.5`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">İnşaat İlerleme & Teslim Güvencesi</span>
                  <span className="font-mono font-semibold tabular-nums">
                    %{activeProject.construction_progress} · {activeProject.completion_date}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Number(activeProject.construction_progress) || 0)}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <div className={theme.textMuted}>Yıllık Kira Getirisi</div>
                    <div className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      %{activeProject.investment_metrics?.annual_rental_yield_percent || "9.2"} GBP
                    </div>
                  </div>
                  <div>
                    <div className={theme.textMuted}>Değer Artışı</div>
                    <div className="font-mono font-semibold tabular-nums">
                      +%{activeProject.investment_metrics?.capital_appreciation_percent || "38"}
                    </div>
                  </div>
                  <div>
                    <div className={theme.textMuted}>Doluluk Ort.</div>
                    <div className="font-mono font-semibold tabular-nums">
                      %{activeProject.investment_metrics?.short_term_occupancy_percent || "84"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Dossier Header, Location Distance Matrix & Media Vault */}
            <div className="lg:col-span-7 space-y-5">
              <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4 ${theme.borderClass}`}>
                <div className="space-y-1.5">
                  <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${theme.accentText}`}>
                    <span>{activeProject.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.sub_region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.available_units} Müsait Bağımsız Bölüm</span>
                  </div>
                  <h3 className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}>
                    {activeProject.name}
                  </h3>
                  <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                    {activeProject.concept_tagline || activeProject.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(() => {
                    const vault: any[] = Array.isArray(activeProject.media_vault)
                      ? activeProject.media_vault
                      : [];
                    const firstProjectVideo =
                      vault.find((m) => isYouTubeUrl(m?.url)) ||
                      vault.find((m) => m?.type === "video" || m?.media_role === "video");
                    if (!firstProjectVideo) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenMediaModal(
                            {
                              name: firstProjectVideo.name || `${activeProject.name} Tanıtım Filmi`,
                              category: firstProjectVideo.category || "Tanıtım Videosu",
                              type: "video",
                              url: firstProjectVideo.url,
                              videoUrl: firstProjectVideo.url,
                              cover:
                                getYouTubeThumbnailUrl(firstProjectVideo.url) ||
                                activeProjectMasterplanGallery[0]?.url ||
                                masterplanAerialSunlitAsset,
                              projectName: activeProject.name
                            },
                            0
                          );
                        }}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Proje Videosunu İzle</span>
                      </button>
                    );
                  })()}
                  <a
                    href="#unit-availability"
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${theme.accentBg}`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>Mülk & Fiyat Listesine Git</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onWhatsAppDirect(
                        `Merhaba ${companyName}, ${activeProject.name} projesi için katalog, kat planları ve ödeme planı talep ediyorum.`
                      )
                    }
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Katalog & Teklif Al</span>
                  </button>
                </div>
              </div>

              {/* Konum & Masterplan Mesafe Hakimiyeti */}
              <div className="space-y-2">
                <div className={`text-xs font-medium ${theme.textMuted}`}>
                  Konum & Stratejik Mesafe Avantajları
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {locationDistances.map((loc, lIdx) => (
                    <div key={lIdx} className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{loc.label}</div>
                      <div className="text-xs font-semibold mt-0.5">{loc.distance}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Proje Görselleri, Videolar & 2D Kat Planları */}
              <div className="space-y-2.5">
                <div className={`text-xs font-medium ${theme.textMuted}`}>
                  Proje Dokümanları, Videolar & Kat Planları ({(activeProject.media_vault || []).length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(() => {
                    const allDocs: any[] = Array.isArray(activeProject.media_vault)
                      ? activeProject.media_vault
                      : [];
                    const videoDocs = allDocs.filter(
                      (d) => d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url)
                    );
                    const nonVideoDocs = allDocs.filter(
                      (d) => !(d?.type === "video" || d?.media_role === "video" || isYouTubeUrl(d?.url))
                    );
                    return [...videoDocs, ...nonVideoDocs].slice(0, 8);
                  })().map((doc: any, dIdx: number) => {
                    const fallbackMp =
                      activeProjectMasterplanGallery[0]?.url || masterplanAerialSunlitAsset;
                    const isYt = isYouTubeUrl(doc.url);
                    const isVideo = doc.type === "video" || doc.media_role === "video" || isYt;
                    const docCover = isYt
                      ? getYouTubeThumbnailUrl(doc.url) || fallbackMp
                      : isRenderableImageUrl(doc.url) && !String(doc.url || "").includes(LEGACY_MALDIVES_LOGO_ID)
                      ? resolveDisplayImageUrl(doc.url, fallbackMp)
                      : fallbackMp;
                    return (
                      <button
                        key={doc.id || dIdx}
                        type="button"
                        onClick={() => {
                          onOpenMediaModal(
                            {
                              name: doc.name,
                              category: doc.category || "Proje Medyası",
                              type: isVideo ? "video" : doc.type || "photos",
                              url: doc.url,
                              videoUrl: isVideo ? doc.url : undefined,
                              cover: docCover,
                              projectName: activeProject.name
                            },
                            0
                          );
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${theme.surfaceBg} ${theme.borderClass} hover:border-[#C5A059]`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[11px] font-medium ${theme.accentText}`}>
                              {doc.category || "Mimari Doküman"}
                            </span>
                            {isYt && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-semibold">
                                YouTube
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-medium truncate">{doc.name}</div>
                        </div>
                        {isVideo ? (
                          <Play className="w-4 h-4 text-rose-600 shrink-0" />
                        ) : doc.type === "pricelist" ? (
                          <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                        ) : (
                          <Eye className="w-4 h-4 opacity-70 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
