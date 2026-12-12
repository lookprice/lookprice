import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X
} from "lucide-react";
import {
  SectionUploadOptions,
  UnitShowcase4SectionSyncPanel
} from "./DeveloperVisualSyncPanels";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  guessKktcCoordinates
} from "./layout/developerMapHelpers";
import {
  cloneDefaultTechnicalSections,
  TechnicalSpecSection
} from "./developerTechnicalSpecs";

export interface ProjectFormState {
  name: string;
  folder_prefix: string;
  region: string;
  sub_region: string;
  concept_tagline: string;
  completion_date: string;
  construction_progress: number;
  total_units: number;
  available_units: number;
  starting_price: number;
  down_payment_percent: number;
  installment_months: number;
  annual_rental_yield_percent: number;
  capital_appreciation_percent: number;
  cover_image: string;
  sketch_image_url?: string;
  payment_notes: string;
  latitude?: string | number;
  longitude?: string | number;
  map_embed_url?: string;
  technical_specs_sections?: TechnicalSpecSection[];
}

interface DeveloperProjectEditFormProps {
  titleLabel: string;
  projectForm: ProjectFormState;
  setProjectForm: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  uploadingCover?: boolean;
  uploadingSketch?: boolean;
  onUploadCoverFile?: (file: File) => Promise<void>;
  onUploadSketchFile?: (file: File) => Promise<void>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const DeveloperProjectEditForm: React.FC<DeveloperProjectEditFormProps> = ({
  titleLabel,
  projectForm,
  setProjectForm,
  uploadingCover,
  uploadingSketch,
  onUploadCoverFile,
  onUploadSketchFile,
  onSubmit,
  onClose
}) => {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const sketchInputRef = useRef<HTMLInputElement | null>(null);
  const [showTechSpecsEditor, setShowTechSpecsEditor] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        className="w-full max-w-3xl max-h-[90vh] bg-white text-slate-900 rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              style={{ backgroundColor: "var(--panel-primary, #101926)" }}
              className="p-1.5 rounded-lg text-white shrink-0"
            >
              <Edit3 className="w-4 h-4" style={{ color: "var(--panel-accent, #B8924A)" }} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-950 truncate">{titleLabel}</h3>
              <p className="text-[11px] text-slate-500 truncate">
                Proje bilgileri güncellendiğinde web vitrini ve B2B portföyü eşzamanlı güncellenir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-white hover:bg-stone-100 text-slate-600 hover:text-slate-950 border border-stone-200 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Proje Adı *
              </label>
              <input
                type="text"
                required
                value={projectForm.name}
                onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                placeholder="Örn: Atoll Park"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Klasör / Liste Kodu
              </label>
              <input
                type="text"
                value={projectForm.folder_prefix}
                onChange={(e) => setProjectForm({ ...projectForm, folder_prefix: e.target.value })}
                placeholder="Örn: 01. Atoll Rain"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Bölge / Lokasyon
              </label>
              <input
                type="text"
                value={projectForm.sub_region}
                onChange={(e) => setProjectForm({ ...projectForm, sub_region: e.target.value })}
                placeholder="Esentepe / Lapta / Alsancak"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Başlangıç Fiyatı (GBP £)
              </label>
              <input
                type="number"
                value={projectForm.starting_price}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, starting_price: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-semibold font-mono focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Peşinat (%)
              </label>
              <input
                type="number"
                value={projectForm.down_payment_percent}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    down_payment_percent: Number(e.target.value) || 35
                  })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Faizsiz Taksit (Ay)
              </label>
              <input
                type="number"
                value={projectForm.installment_months}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    installment_months: Number(e.target.value) || 36
                  })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                  Teslim
                </label>
                <input
                  type="text"
                  value={projectForm.completion_date}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, completion_date: e.target.value })
                  }
                  placeholder="Q4 2027"
                  className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                  İnşaat %
                </label>
                <input
                  type="number"
                  value={projectForm.construction_progress}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      construction_progress: Number(e.target.value) || 0
                    })
                  }
                  className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-lg text-xs text-emerald-800 font-semibold font-mono focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Proje Konsept Özeti
              </label>
              <input
                type="text"
                value={projectForm.concept_tagline}
                onChange={(e) => setProjectForm({ ...projectForm, concept_tagline: e.target.value })}
                placeholder="Proje konsept cümlesi..."
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Ödeme Planı Açıklaması
              </label>
              <input
                type="text"
                value={projectForm.payment_notes}
                onChange={(e) => setProjectForm({ ...projectForm, payment_notes: e.target.value })}
                placeholder="Örn: %35 Peşinat, teslimde bakiye %0 faiz..."
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-stone-200">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Ana Kapak Görseli
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={projectForm.cover_image}
                  onChange={(e) => setProjectForm({ ...projectForm, cover_image: e.target.value })}
                  placeholder="/assets/images/..."
                  className="flex-1 min-w-0 px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                />
                {onUploadCoverFile && (
                  <>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          await onUploadCoverFile(f);
                          e.target.value = "";
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      title="Ana Kapak Görseli Yükle"
                      aria-label="Ana Kapak Görseli Yükle"
                      style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                      className="w-9 h-9 hover:opacity-90 disabled:opacity-60 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
                    >
                      {uploadingCover ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Özel Eskiz Dosyası (Görsel / GIF / MP4-WebM — Opsiyonel)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={projectForm.sketch_image_url || ""}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, sketch_image_url: e.target.value })
                  }
                  placeholder="Boşsa proje fotoğrafından canlı kıvrım çizimi üretilir"
                  className="flex-1 min-w-0 px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                />
                {onUploadSketchFile && (
                  <>
                    <input
                      ref={sketchInputRef}
                      type="file"
                      accept="image/*,video/mp4,video/webm,.gif,.svg"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          await onUploadSketchFile(f);
                          e.target.value = "";
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingSketch}
                      onClick={() => sketchInputRef.current?.click()}
                      title="Özel Eskiz Dosyası Yükle"
                      aria-label="Özel Eskiz Dosyası Yükle"
                      className="w-9 h-9 bg-[#B8924A] hover:opacity-90 disabled:opacity-60 text-slate-950 rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
                    >
                      {uploadingSketch ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Harita Konumu & Müşteri Harita Pini */}
          {(() => {
            const parsedLat = Number(projectForm.latitude);
            const parsedLng = Number(projectForm.longitude);
            const hasValidCoords =
              projectForm.latitude !== undefined &&
              projectForm.latitude !== "" &&
              projectForm.longitude !== undefined &&
              projectForm.longitude !== "" &&
              Number.isFinite(parsedLat) &&
              Number.isFinite(parsedLng) &&
              parsedLat !== 0 &&
              parsedLng !== 0;
            const fallbackCoords = guessKktcCoordinates(projectForm.sub_region, projectForm.region);
            const previewLat = hasValidCoords ? parsedLat : fallbackCoords.lat;
            const previewLng = hasValidCoords ? parsedLng : fallbackCoords.lng;
            const embedSrc = buildGoogleMapsEmbedUrl(
              previewLat,
              previewLng,
              projectForm.name,
              projectForm.map_embed_url
            );
            return (
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B8924A]" />
                    <span className="text-xs font-semibold text-slate-900">
                      Harita Konumu & Müşteri Harita Pini
                    </span>
                    <span className="text-[11px] text-slate-500">
                      (Web sitesinde proje haritasında ve yol tarifinde görünür)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const guessed = guessKktcCoordinates(
                          projectForm.sub_region,
                          projectForm.region
                        );
                        setProjectForm({
                          ...projectForm,
                          latitude: String(guessed.lat),
                          longitude: String(guessed.lng)
                        });
                      }}
                      title="Bölgeden Koordinat Bul"
                      aria-label="Bölgeden Koordinat Bul"
                      className="w-8 h-8 bg-stone-100 hover:bg-stone-200 text-slate-800 border border-stone-300 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Compass className="w-4 h-4 text-[#B8924A]" />
                    </button>
                    {hasValidCoords && (
                      <a
                        href={buildGoogleMapsDirectionsUrl(previewLat, previewLng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Google Maps'te Aç"
                        aria-label="Google Maps'te Aç"
                        className="w-8 h-8 bg-white hover:bg-stone-50 text-slate-700 border border-stone-300 rounded-lg inline-flex items-center justify-center transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-36">
                    <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                      Enlem (Latitude)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={projectForm.latitude ?? ""}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, latitude: e.target.value })
                      }
                      placeholder="35.3512"
                      className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="w-36">
                    <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                      Boylam (Longitude)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={projectForm.longitude ?? ""}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, longitude: e.target.value })
                      }
                      placeholder="33.1785"
                      className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="flex-1 min-w-[220px]">
                    <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                      Google Maps Embed URL veya iframe (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={projectForm.map_embed_url || ""}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, map_embed_url: e.target.value })
                      }
                      placeholder="Boş bırakılırsa enlem/boylamdan otomatik harita oluşturulur"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                {(hasValidCoords || String(projectForm.map_embed_url || "").trim()) && (
                  <div className="rounded-xl overflow-hidden border border-stone-200 bg-stone-50">
                    <div className="px-3 py-1.5 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between text-[11px] text-slate-600">
                      <span>
                        Canlı Harita Önizleme · {projectForm.name || "Proje"} ({previewLat.toFixed(4)},{" "}
                        {previewLng.toFixed(4)})
                      </span>
                      <span className="font-mono text-[10px] text-emerald-700 font-semibold">
                        {projectForm.map_embed_url ? "Özel Embed Aktif" : "Koordinat Pini Aktif"}
                      </span>
                    </div>
                    <iframe
                      title={`Harita Önizleme ${projectForm.name || ""}`}
                      src={embedSrc}
                      className="w-full h-44 border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* Projenin Eksiksiz Teknik Özellikleri (6 Kategori: 01 -> 06) */}
          {(() => {
            const techSections =
              Array.isArray(projectForm.technical_specs_sections) &&
              projectForm.technical_specs_sections.length > 0
                ? projectForm.technical_specs_sections
                : cloneDefaultTechnicalSections();
            return (
              <div className="pt-3 border-t border-stone-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTechSpecsEditor((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 cursor-pointer hover:text-[#8A6829]"
                  >
                    {showTechSpecsEditor ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#B8924A]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#B8924A]" />
                    )}
                    <Layers className="w-3.5 h-3.5 text-[#B8924A]" />
                    <span>
                      Projenin Eksiksiz Teknik Özellikleri (6 Kategori ·{" "}
                      {techSections.reduce((acc, s) => acc + s.items_tr.length, 0)} Madde)
                    </span>
                  </button>
                  {showTechSpecsEditor && (
                    <button
                      type="button"
                      onClick={() =>
                        setProjectForm({
                          ...projectForm,
                          technical_specs_sections: cloneDefaultTechnicalSections(),
                        })
                      }
                      title="Standart 6 Kategoriye Sıfırla"
                      aria-label="Standart 6 Kategoriye Sıfırla"
                      className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-700 border border-stone-300 inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {showTechSpecsEditor && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {techSections.map((sec, sIdx) => (
                      <div
                        key={sec.code || sIdx}
                        className="p-2.5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                            {sec.code}
                          </span>
                          <input
                            type="text"
                            value={sec.title_tr}
                            onChange={(e) => {
                              const next = techSections.map((row, idx) =>
                                idx === sIdx ? { ...row, title_tr: e.target.value } : row
                              );
                              setProjectForm({ ...projectForm, technical_specs_sections: next });
                            }}
                            className="flex-1 px-2 py-1 bg-white border border-stone-300 rounded text-xs font-semibold text-slate-900"
                          />
                        </div>
                        <textarea
                          rows={Math.max(3, Math.min(6, sec.items_tr.length))}
                          value={sec.items_tr.join("\n")}
                          onChange={(e) => {
                            const lines = e.target.value
                              .split("\n")
                              .map((line) => line.trim())
                              .filter(Boolean);
                            const next = techSections.map((row, idx) =>
                              idx === sIdx ? { ...row, items_tr: lines } : row
                            );
                            setProjectForm({ ...projectForm, technical_specs_sections: next });
                          }}
                          placeholder="Her satıra bir teknik özellik yazın..."
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-[11px] leading-relaxed text-slate-800 focus:outline-none focus:border-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="px-5 py-3 bg-[#FAF8F4] border-t border-stone-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            title="İptal"
            aria-label="İptal"
            className="w-9 h-9 bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="submit"
            title="Değişiklikleri Kaydet"
            aria-label="Değişiklikleri Kaydet"
            className="w-9 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shadow-xs transition-colors"
          >
            <Save className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

interface DeveloperUnitRevisionFormProps {
  project?: any;
  revisingUnit: any;
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  activePropertyTypeKey: string;
  availableBlocks: string[];
  savingUnitRevision: boolean;
  uploadingMedia?: boolean;
  onBatchUploadSectionMedia?: (files: FileList, options: SectionUploadOptions) => Promise<void>;
  onBatchAddUrlsSectionMedia?: (rawUrls: string, options: SectionUploadOptions) => Promise<void>;
  onDeleteMedia?: (mediaId: string, mediaName?: string) => void;
  onDirectDownload?: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onPreviewAsset?: (asset: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
}

export const DeveloperUnitRevisionForm: React.FC<DeveloperUnitRevisionFormProps> = ({
  project,
  revisingUnit,
  setRevisingUnit,
  activePropertyTypeKey,
  availableBlocks,
  savingUnitRevision,
  uploadingMedia = false,
  onBatchUploadSectionMedia,
  onBatchAddUrlsSectionMedia,
  onDeleteMedia,
  onDirectDownload,
  onPreviewAsset,
  onSubmit,
  onDeleteUnit
}) => {
  const [showUnitVisuals, setShowUnitVisuals] = useState(true);

  useEffect(() => {
    if (!revisingUnit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRevisingUnit(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revisingUnit, setRevisingUnit]);

  if (!revisingUnit) return null;

  return (
    <div
      onClick={() => setRevisingUnit(null)}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        className="w-full max-w-3xl max-h-[90vh] bg-white text-slate-900 rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <span
              style={{ backgroundColor: "var(--panel-primary, #101926)" }}
              className="px-2.5 py-1 rounded-lg text-white font-mono text-xs font-semibold shrink-0"
            >
              Kapı No: {revisingUnit.unit_number}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-950 truncate">
                Bağımsız Bölüm Revizyonu ({revisingUnit.unit_type || activePropertyTypeKey})
              </h3>
              <p className="text-[11px] text-slate-500">
                Fiyat, statü, m², kat ve cephe bilgilerini tek pencereden güncelleyin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRevisingUnit(null)}
            className="p-1.5 bg-white hover:bg-stone-100 text-slate-600 hover:text-slate-950 border border-stone-200 rounded-lg cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Blok Adı
              </label>
              <input
                type="text"
                required
                list="project-blocks-datalist"
                value={revisingUnit.block_name || ""}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, block_name: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
              <datalist id="project-blocks-datalist">
                {availableBlocks.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Bağımsız Kapı No
              </label>
              <input
                type="text"
                required
                value={revisingUnit.unit_number || ""}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, unit_number: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-mono font-semibold focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Ünite Tipi
              </label>
              <input
                type="text"
                required
                value={revisingUnit.unit_type || ""}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, unit_type: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Kat / Kot
              </label>
              <input
                type="text"
                value={revisingUnit.floor_level || ""}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, floor_level: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Manzara & Cephe
              </label>
              <input
                type="text"
                value={revisingUnit.view_direction || ""}
                onChange={(e) =>
                  setRevisingUnit({ ...revisingUnit, view_direction: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Konum / Aks
              </label>
              <input
                type="text"
                value={revisingUnit.position_tag || "Panoramik Aks"}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, position_tag: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Brüt / Net / Teras m²
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  value={revisingUnit.gross_sqm || 0}
                  onChange={(e) =>
                    setRevisingUnit({ ...revisingUnit, gross_sqm: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono"
                  title="Brüt m²"
                />
                <input
                  type="number"
                  value={revisingUnit.net_sqm || 0}
                  onChange={(e) =>
                    setRevisingUnit({ ...revisingUnit, net_sqm: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono"
                  title="Net m²"
                />
                <input
                  type="number"
                  value={revisingUnit.terrace_sqm || 0}
                  onChange={(e) =>
                    setRevisingUnit({ ...revisingUnit, terrace_sqm: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono"
                  title="Teras m²"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Liste Fiyatı (GBP £)
              </label>
              <input
                type="number"
                value={revisingUnit.price || 0}
                onChange={(e) =>
                  setRevisingUnit({ ...revisingUnit, price: Number(e.target.value) })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-mono font-semibold focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Bağımsız Bölüm Satış Statüsü
              </label>
              <select
                value={revisingUnit.status || "available"}
                onChange={(e) => setRevisingUnit({ ...revisingUnit, status: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="available">MÜSAİT (Satışa Açık)</option>
                <option value="negotiation">SONUÇLANMAKTA (Sözleşme / Kaparo Aşamasında)</option>
                <option value="optioned">OPSİYONLU (Rezerve)</option>
                <option value="sold">SATILDI (Sözleşmesi Tamamlandı)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Alıcı / Sözleşme Notu (Opsiyonel)
              </label>
              <input
                type="text"
                placeholder="Örn: Avukat sözleşme onayı bekleniyor / Müşteri Adı"
                value={revisingUnit.optioned_client_name || ""}
                onChange={(e) =>
                  setRevisingUnit({ ...revisingUnit, optioned_client_name: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {project &&
            onBatchUploadSectionMedia &&
            onBatchAddUrlsSectionMedia &&
            onDeleteMedia &&
            onDirectDownload &&
            onPreviewAsset && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowUnitVisuals((p) => !p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer inline-flex items-center gap-1.5 border transition-colors ${
                    showUnitVisuals
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border-stone-300"
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>
                    Kapı No Özel Fotoğrafları (Site Konumu · İç Mekan · Pencere Manzarası)
                  </span>
                </button>
              </div>
            )}

          {showUnitVisuals &&
            project &&
            onBatchUploadSectionMedia &&
            onBatchAddUrlsSectionMedia &&
            onDeleteMedia &&
            onDirectDownload &&
            onPreviewAsset && (
              <UnitShowcase4SectionSyncPanel
                project={project}
                targetUnitType={revisingUnit.unit_type || activePropertyTypeKey}
                targetUnitNumber={revisingUnit.unit_number}
                compactTitle={`Kapı No ${revisingUnit.unit_number} Özel Fotoğrafları`}
                uploading={uploadingMedia}
                onBatchUploadFiles={onBatchUploadSectionMedia}
                onBatchAddUrls={onBatchAddUrlsSectionMedia}
                onDeleteMedia={onDeleteMedia}
                onDirectDownload={onDirectDownload}
                onPreviewAsset={onPreviewAsset}
              />
            )}
        </div>

        <div className="px-5 py-3 bg-[#FAF8F4] border-t border-stone-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onDeleteUnit(revisingUnit.id, revisingUnit.unit_number)}
            title="Kapı Numarasını Sil"
            aria-label="Kapı Numarasını Sil"
            className="w-9 h-9 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg cursor-pointer flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevisingUnit(null)}
              title="İptal"
              aria-label="İptal"
              className="w-9 h-9 bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={savingUnitRevision}
              title={savingUnitRevision ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
              aria-label="Değişiklikleri Kaydet"
              className="w-9 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer flex items-center justify-center shadow-xs disabled:opacity-60 transition-colors"
            >
              {savingUnitRevision ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
