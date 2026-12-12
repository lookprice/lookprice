import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Download,
  Eye,
  Home,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  Waves
} from "lucide-react";
import {
  DOOR_UNIT_SHOWCASE_SECTIONS,
  MediaRoleType,
  UNIT_SHOWCASE_SECTIONS,
  isRenderableImageUrl,
  resolveDisplayImageUrl
} from "./developerProjectUtils";

export interface SectionUploadOptions {
  unit_type_match: string;
  unit_number_match?: string;
  media_role: MediaRoleType;
  category?: string;
  setFirstAsCover?: boolean;
}

interface MasterplanGallerySyncPanelProps {
  project: any;
  uploading: boolean;
  onBatchUploadFiles: (files: FileList, options: SectionUploadOptions) => Promise<void>;
  onBatchAddUrls: (rawUrls: string, options: SectionUploadOptions) => Promise<void>;
  onSetCoverImage: (url: string) => Promise<void>;
  onDeleteMedia: (mediaId: string, mediaName?: string) => void;
  onDirectDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onPreviewAsset: (asset: any) => void;
}

export const MasterplanGallerySyncPanel: React.FC<MasterplanGallerySyncPanelProps> = ({
  project,
  uploading,
  onBatchUploadFiles,
  onBatchAddUrls,
  onSetCoverImage,
  onDeleteMedia,
  onDirectDownload,
  onPreviewAsset
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [expanded, setExpanded] = useState(true);

  if (!project) return null;

  const vault: any[] = Array.isArray(project.media_vault) ? project.media_vault : [];
  const masterplanItems = vault.filter((m) => {
    const role = String(m?.media_role || "").toLowerCase();
    const cat = String(m?.category || "").toLowerCase();
    return (
      isRenderableImageUrl(m?.url) &&
      (role === "masterplan" ||
        (m?.type === "photos" && cat.includes("masterplan")) ||
        (role === "photo" && String(m?.name || "").toLowerCase().includes("masterplan")))
    );
  });

  const currentCover = resolveDisplayImageUrl(project.cover_image, "");
  const hasSeparateCover =
    Boolean(currentCover) &&
    isRenderableImageUrl(project.cover_image) &&
    !masterplanItems.some(
      (m) => resolveDisplayImageUrl(m.url, "") === currentCover || m.url === project.cover_image
    );

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlDraft.trim()) return;
    await onBatchAddUrls(urlDraft, {
      unit_type_match: "__COMMON_AREA__",
      media_role: "masterplan",
      category: "Masterplan & Kat Planları",
      setFirstAsCover: !currentCover || String(project.cover_image || "").includes("1BByvpSoIl22UNb4De-Dgna5RyN01_TbD")
    });
    setUrlDraft("");
    setShowUrlInput(false);
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <span
            style={{ backgroundColor: "var(--panel-primary, #101926)" }}
            className="p-1.5 rounded-lg text-white shrink-0"
          >
            <Layers className="w-3.5 h-3.5" style={{ color: "var(--panel-accent, #D8B46A)" }} />
          </span>
          <div>
            <div className="text-xs font-semibold text-slate-950 flex items-center gap-1.5 flex-wrap">
              <span>Masterplan Proje Görselleri & Web Vitrini Senkronizasyonu</span>
              <span className="px-1.5 py-0.5 rounded bg-white border border-stone-200 text-slate-800 text-[10px] font-medium">
                {masterplanItems.length + (hasSeparateCover ? 1 : 0)} Görsel
              </span>
            </div>
            <p className="text-[10px] text-slate-600">
              Web sitesindeki Masterplan kartları, Ana Masterplan Görünümü ve Tam Ekran galeri buradan beslenir.
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              if (e.target.files && e.target.files.length > 0) {
                await onBatchUploadFiles(e.target.files, {
                  unit_type_match: "__COMMON_AREA__",
                  media_role: "masterplan",
                  category: "Masterplan & Kat Planları",
                  setFirstAsCover:
                    !currentCover || String(project.cover_image || "").includes("1BByvpSoIl22UNb4De-Dgna5RyN01_TbD")
                });
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            title="Çoklu Masterplan Resmi Yükle"
            aria-label="Çoklu Masterplan Resmi Yükle"
            style={{ backgroundColor: "var(--panel-primary, #101926)" }}
            className="w-8 h-8 hover:opacity-90 disabled:opacity-60 text-white rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" style={{ color: "var(--panel-accent, #D8B46A)" }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowUrlInput((p) => !p)}
            title="URL ile Masterplan Görseli Ekle"
            aria-label="URL ile Masterplan Görseli Ekle"
            className="w-8 h-8 bg-white hover:bg-stone-100 text-slate-800 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          >
            <Link2 className="w-4 h-4 text-slate-700" />
          </button>
        </div>
      </div>

      {showUrlInput && (
        <form onSubmit={handleUrlSubmit} className="flex flex-col sm:flex-row gap-1.5 pt-1">
          <input
            type="text"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="Birden fazla görsel için URL'leri virgülle ayırarak yapıştırın (https://...)"
            className="flex-1 px-2.5 py-1.5 bg-white border border-indigo-300 rounded-lg text-xs text-slate-900"
          />
          <button
            type="submit"
            disabled={uploading}
            title="Masterplan'a Ekle"
            aria-label="Masterplan'a Ekle"
            className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      )}

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 pt-1">
          {hasSeparateCover && (
            <div className="rounded-lg bg-white border-2 border-emerald-500 overflow-hidden shadow-2xs flex flex-col justify-between">
              <div
                onClick={() =>
                  onPreviewAsset({
                    name: `${project.name} — Ana Masterplan Kapak Görseli`,
                    category: "Masterplan Ana Kapak",
                    type: "photos",
                    url: project.cover_image,
                    cover: currentCover,
                    projectName: project.name
                  })
                }
                className="relative h-20 bg-slate-100 cursor-pointer overflow-hidden"
              >
                <img
                  src={currentCover}
                  alt={project.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-semibold flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5" />
                  <span>Ana Kapak</span>
                </span>
              </div>
              <div className="px-1.5 py-1 flex items-center justify-between gap-1 text-[10px] text-slate-700 bg-white border-t border-slate-100">
                <span className="truncate font-medium">Aktif Kapak</span>
                <button
                  type="button"
                  onClick={() => onDirectDownload(project.cover_image, `${project.name}-kapak.jpg`)}
                  className="p-0.5 rounded hover:bg-emerald-600 hover:text-white text-slate-600 cursor-pointer"
                  title="İndir"
                >
                  <Download className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {masterplanItems.map((item, idx) => {
            const thumb = resolveDisplayImageUrl(item.url, currentCover);
            const isCover = thumb === currentCover || item.url === project.cover_image;
            return (
              <div
                key={item.id || idx}
                className={`rounded-lg bg-white overflow-hidden shadow-2xs flex flex-col justify-between border ${
                  isCover ? "border-2 border-emerald-500" : "border-slate-200"
                }`}
              >
                <div
                  onClick={() =>
                    onPreviewAsset({
                      id: item.id,
                      rawName: item.name,
                      name: `${project.name} — ${item.name}`,
                      category: "Masterplan Görseli",
                      type: "photos",
                      url: item.url,
                      cover: thumb,
                      projectName: project.name
                    })
                  }
                  className="relative h-20 bg-slate-100 cursor-pointer overflow-hidden group"
                >
                  <img
                    src={thumb}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {isCover ? (
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-semibold flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      <span>Ana Kapak</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetCoverImage(item.url);
                      }}
                      className="absolute top-1 left-1 w-6 h-6 rounded-md bg-slate-900/85 hover:bg-emerald-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                      title="Projenin ana web kapağı yap"
                      aria-label="Projenin ana web kapağı yap"
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="px-1.5 py-1 flex items-center justify-between gap-1 bg-white border-t border-slate-100">
                  <span className="text-[10px] font-medium text-slate-800 truncate flex-1" title={item.name}>
                    {item.name}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewAsset({
                          id: item.id,
                          rawName: item.name,
                          name: `${project.name} — ${item.name}`,
                          category: "Masterplan Görseli",
                          type: "photos",
                          url: item.url,
                          cover: thumb,
                          projectName: project.name
                        })
                      }
                      className="p-0.5 rounded hover:bg-indigo-600 hover:text-white text-slate-600 cursor-pointer"
                      title="Önizle"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMedia(item.id, item.name)}
                      className="p-0.5 rounded hover:bg-rose-600 hover:text-white text-slate-500 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {masterplanItems.length === 0 && !hasSeparateCover && (
            <div className="col-span-full py-3 px-4 rounded-lg border border-dashed border-indigo-300 bg-white/80 text-center text-[11px] text-slate-600">
              Bu proje için henüz Masterplan galeri görseli eklenmemiş. Yukarıdaki{" "}
              <span className="font-semibold text-indigo-700">+ Çoklu Masterplan Resmi Yükle</span> butonu ile web sitesi görsellerini ekleyebilirsiniz.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface UnitShowcase4SectionSyncPanelProps {
  project: any;
  targetUnitType: string;
  targetUnitNumber?: string;
  compactTitle?: string;
  uploading: boolean;
  onBatchUploadFiles: (files: FileList, options: SectionUploadOptions) => Promise<void>;
  onBatchAddUrls: (rawUrls: string, options: SectionUploadOptions) => Promise<void>;
  onDeleteMedia: (mediaId: string, mediaName?: string) => void;
  onDirectDownload: (url?: string, rawFileName?: string, fallbackCover?: string) => void;
  onPreviewAsset: (asset: any) => void;
}

export const UnitShowcase4SectionSyncPanel: React.FC<UnitShowcase4SectionSyncPanelProps> = ({
  project,
  targetUnitType,
  targetUnitNumber,
  compactTitle,
  uploading,
  onBatchUploadFiles,
  onBatchAddUrls,
  onDeleteMedia,
  onDirectDownload,
  onPreviewAsset
}) => {
  const [activeUrlRole, setActiveUrlRole] = useState<string | null>(null);
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  if (!project) return null;

  const vault: any[] = Array.isArray(project.media_vault) ? project.media_vault : [];
  const normType = String(targetUnitType || "").trim().toLowerCase();
  const normUnitNo = String(targetUnitNumber || "").trim().toLowerCase();

  const activeSections = normUnitNo
    ? DOOR_UNIT_SHOWCASE_SECTIONS
    : UNIT_SHOWCASE_SECTIONS;

  const inheritedCommonItems = vault.filter((m) => {
    if (!isRenderableImageUrl(m?.url)) return false;
    const mRole = String(m?.media_role || "").toLowerCase();
    const mTypeMatch = String(m?.unit_type_match || "").trim().toLowerCase();
    const mUnitMatch = String(m?.unit_number_match || "").trim().toLowerCase();
    if (mUnitMatch) return false;
    const isCommonScope =
      !mTypeMatch ||
      mTypeMatch === "__common_area__" ||
      mTypeMatch === "common_areas" ||
      mTypeMatch === "all";
    return isCommonScope && (mRole === "lifestyle" || mRole === "masterplan");
  });

  const getSectionItems = (role: "exterior" | "interior" | "floorplan" | "window_view") => {
    return vault.filter((m) => {
      if (!isRenderableImageUrl(m?.url)) return false;
      const mRole = String(m?.media_role || "").toLowerCase();
      const mTypeMatch = String(m?.unit_type_match || "").trim().toLowerCase();
      const mUnitMatch = String(m?.unit_number_match || "").trim().toLowerCase();

      if (mRole !== role) return false;

      if (normUnitNo) {
        return mUnitMatch === normUnitNo;
      }

      return !mUnitMatch && mTypeMatch === normType;
    });
  };

  const getSectionIcon = (role: "exterior" | "interior" | "floorplan" | "window_view") => {
    switch (role) {
      case "exterior":
        return <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />;
      case "interior":
        return <Home className="w-3.5 h-3.5 text-amber-600" />;
      case "window_view":
        return <Eye className="w-3.5 h-3.5 text-emerald-600" />;
      case "floorplan":
        return <Compass className="w-3.5 h-3.5 text-sky-600" />;
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div>
          <h5 className="text-xs font-semibold text-slate-950 flex items-center gap-1.5">
            <span>
              {compactTitle ||
                (normUnitNo
                  ? `Kapı No ${targetUnitNumber} Özel Fotoğrafları (Site Konumu · İç Mekan · Pencere Manzarası)`
                  : `Mülk Tipi Görselleri (${targetUnitType} — Dış Cephe · İç Mekan · 3B Kat Planı)`)}
            </span>
          </h5>
          <p className="text-[10px] text-slate-600">
            {normUnitNo
              ? `Bu kapı numarasına ait dış konum açısı, daire içi ve pencere/teras manzarasını yükleyin. 3B Kat Planı (${targetUnitType}) ve site ortak alanları otomatik bağlanır.`
              : `Bu mülk tipine ait dış cephe, örnek iç mekan ve 3B kat planını yönetin. Havuz, plaj ve peyzaj görselleri tüm tiplere "3. Ortak Alanlar"dan otomatik miras alınır.`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {activeSections.map((sec) => {
          const items = getSectionItems(sec.role);
          const isUrlOpen = activeUrlRole === sec.role;
          const uploadUnitMatch = targetUnitType || "__COMMON_AREA__";

          return (
            <div
              key={sec.role}
              className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {getSectionIcon(sec.role)}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-950 flex items-center gap-1.5">
                        <span className="truncate">{sec.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-medium shrink-0">
                          {items.length}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{sec.shortDesc}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      ref={(el) => {
                        inputRefs.current[sec.role] = el;
                      }}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          await onBatchUploadFiles(e.target.files, {
                            unit_type_match: uploadUnitMatch,
                            unit_number_match: targetUnitNumber,
                            media_role: sec.role,
                            category: sec.defaultCategory
                          });
                          e.target.value = "";
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => inputRefs.current[sec.role]?.click()}
                      title={`${sec.label} Görseli Ekle`}
                      aria-label={`${sec.label} Görseli Ekle`}
                      className="w-7 h-7 rounded-lg bg-[#FAF6EE] hover:bg-[#101926] text-[#7A5B22] hover:text-white border border-[#E5D5B5] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveUrlRole((prev) => (prev === sec.role ? null : sec.role))}
                      title={`${sec.label} URL Ekle`}
                      aria-label={`${sec.label} URL Ekle`}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isUrlOpen && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={urlInputs[sec.role] || ""}
                      onChange={(e) =>
                        setUrlInputs((prev) => ({ ...prev, [sec.role]: e.target.value }))
                      }
                      placeholder={`${sec.label} görsel URL (virgülle çoklu)...`}
                      className="flex-1 px-2 py-1 bg-slate-50 border border-indigo-300 rounded-lg text-[11px] text-slate-900"
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={async () => {
                        const val = (urlInputs[sec.role] || "").trim();
                        if (!val) return;
                        await onBatchAddUrls(val, {
                          unit_type_match: uploadUnitMatch,
                          unit_number_match: targetUnitNumber,
                          media_role: sec.role,
                          category: sec.defaultCategory
                        });
                        setUrlInputs((prev) => ({ ...prev, [sec.role]: "" }));
                        setActiveUrlRole(null);
                      }}
                      title="URL Ekle"
                      aria-label="URL Ekle"
                      className="w-7 h-7 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {items.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {items.map((img, idx) => {
                      const thumb = resolveDisplayImageUrl(img.url, project.cover_image);
                      return (
                        <div
                          key={img.id || idx}
                          className="rounded-lg border border-slate-200 overflow-hidden bg-white flex flex-col justify-between group"
                        >
                          <div
                            onClick={() =>
                              onPreviewAsset({
                                id: img.id,
                                rawName: img.name,
                                name: `${targetUnitNumber || targetUnitType} — ${sec.label}: ${img.name}`,
                                category: `${sec.label} Görseli`,
                                type: "photos",
                                url: img.url,
                                cover: thumb,
                                projectName: project.name
                              })
                            }
                            className="relative h-16 bg-slate-100 cursor-pointer overflow-hidden"
                          >
                            <img
                              src={thumb}
                              alt={img.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="px-1.5 py-1 flex items-center justify-between gap-1 border-t border-slate-100">
                            <span className="text-[10px] text-slate-700 truncate flex-1" title={img.name}>
                              {img.name}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onDirectDownload(img.url, img.name, project.cover_image)
                                }
                                title="İndir"
                                className="p-0.5 rounded text-slate-500 hover:bg-emerald-600 hover:text-white cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMedia(img.id, img.name)}
                                title="Sil"
                                className="p-0.5 rounded text-slate-400 hover:bg-rose-600 hover:text-white cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-2.5 px-2 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-center text-[10px] text-slate-500">
                    {sec.label} için henüz görsel eklenmemiş.
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!normUnitNo && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Waves className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <div className="text-[11px] text-emerald-950 truncate">
              <span className="font-semibold">Sahil, Havuz & Site Ortak Alanları ({inheritedCommonItems.length}):</span>{" "}
              <span className="text-emerald-800">
                Ortak alan görselleri her daire tipinde kopyalanmaz; &quot;3. Ortak Alanlar&quot; sekmesinden tüm dairelere otomatik bağlanır.
              </span>
            </div>
          </div>
          {inheritedCommonItems.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {inheritedCommonItems.slice(0, 4).map((cImg: any, cIdx: number) => (
                <button
                  key={cImg.id || cIdx}
                  type="button"
                  onClick={() =>
                    onPreviewAsset({
                      id: cImg.id,
                      rawName: cImg.name,
                      name: cImg.name,
                      category: "Ortak Alanlar & Sosyal Tesisler",
                      type: "photos",
                      url: cImg.url,
                      cover: resolveDisplayImageUrl(cImg.url, project.cover_image),
                      projectName: project.name
                    })
                  }
                  className="w-8 h-6 rounded border border-emerald-300 overflow-hidden bg-white cursor-pointer hover:opacity-90"
                  title={cImg.name}
                >
                  <img
                    src={resolveDisplayImageUrl(cImg.url, project.cover_image)}
                    alt={cImg.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
