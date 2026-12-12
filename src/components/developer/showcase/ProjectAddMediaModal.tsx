import React from "react";
import { AlertTriangle, CheckCircle2, CopyPlus, FolderPlus, List, Loader2, RefreshCw, Upload, Wand2, X } from "lucide-react";
import { isYouTubeUrl, MediaRoleType } from "../developerProjectUtils";

interface ProjectAddMediaModalProps {
  activeProjectName: string;
  setIsAddMediaOpen: (v: boolean) => void;
  newMediaForm: any;
  setNewMediaForm: React.Dispatch<React.SetStateAction<any>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDeviceFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploadingLocalFile: boolean;
  isCustomFolderMode: boolean;
  setIsCustomFolderMode: React.Dispatch<React.SetStateAction<boolean>>;
  customFolderName: string;
  setCustomFolderName: (v: string) => void;
  availableProjectFolders: string[];
  existingDuplicateFile: any;
  duplicateConflictMode: "overwrite" | "new_version";
  setDuplicateConflictMode: (m: "overwrite" | "new_version") => void;
  onAddMediaToProject: (e: React.FormEvent) => void;
  pendingBatchFiles: Array<{ name: string; url: string; type: string }>;
  setPendingBatchFiles: React.Dispatch<
    React.SetStateAction<Array<{ name: string; url: string; type: string }>>
  >;
  projectPropertyTypes: any[];
}

export const ProjectAddMediaModal: React.FC<ProjectAddMediaModalProps> = ({
  activeProjectName,
  setIsAddMediaOpen,
  newMediaForm,
  setNewMediaForm,
  fileInputRef,
  onDeviceFileSelect,
  uploadingLocalFile,
  isCustomFolderMode,
  setIsCustomFolderMode,
  customFolderName,
  setCustomFolderName,
  availableProjectFolders,
  existingDuplicateFile,
  duplicateConflictMode,
  setDuplicateConflictMode,
  onAddMediaToProject,
  pendingBatchFiles,
  setPendingBatchFiles,
  projectPropertyTypes,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={() => setIsAddMediaOpen(false)}
    >
      <form
        onSubmit={onAddMediaToProject}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl p-4 bg-white text-slate-900 rounded-2xl border-2 border-emerald-500 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-indigo-600">
              PROJE MEDYA & DOKÜMAN EŞLEŞTİRME STÜDYOSU
            </span>
            <h4 className="text-sm font-semibold text-slate-950 flex items-center gap-1.5 mt-0.5">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>
                {activeProjectName} — Medya, Kat Çizimi veya Ortak Alan Dosyası Ekle
              </span>
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setIsAddMediaOpen(false)}
            title="Kapat"
            aria-label="Kapat"
            className="w-8 h-8 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-700 font-medium uppercase tracking-wider mb-1">
                1. Eşleştirilecek Mülk Tipi veya Ortak Alan *
              </label>
              <select
                value={
                  newMediaForm.unit_type_match === "COMMON_AREAS"
                    ? "__COMMON_AREA__"
                    : newMediaForm.unit_type_match
                }
                onChange={(e) =>
                  setNewMediaForm({
                    ...newMediaForm,
                    unit_type_match: e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs font-medium cursor-pointer"
              >
                <option value="__COMMON_AREA__">Ortak Alanlar & Sosyal Tesisler</option>
                {projectPropertyTypes.map((pt) => (
                  <option key={pt.unit_type} value={pt.unit_type}>
                    Mülk Tipi: {pt.unit_type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-slate-700 font-medium uppercase tracking-wider mb-1">
                2. Medya Türü Seçin *
              </label>
              <select
                value={newMediaForm.media_role}
                onChange={(e) =>
                  setNewMediaForm({
                    ...newMediaForm,
                    media_role: e.target.value as MediaRoleType,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs font-medium cursor-pointer"
              >
                <option value="exterior">Vitrin: Dış Cephe (Web Senkron)</option>
                <option value="interior">Vitrin: İç Mekan (Web Senkron)</option>
                <option value="floorplan">Vitrin: 3B Kat Planı (Web Senkron)</option>
                <option value="lifestyle">Vitrin: Sahil & Havuz (Web Senkron)</option>
                <option value="masterplan">Ana Masterplan Görseli (Kapak & Galeri)</option>
                <option value="photo">Genel Görsel / Render</option>
                <option value="video">Tanıtım Videosu</option>
                <option value="document">Katalog / PDF Dosya</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-700 font-medium uppercase tracking-wider mb-1">
                3. Bilgisayar veya Mobilden Dosya Seç (Çoklu Destekli)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={onDeviceFileSelect}
                accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.mov,.dwg,.xlsx,.xls,.doc,.docx,.zip"
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingLocalFile}
                  title={
                    uploadingLocalFile
                      ? "Yükleniyor..."
                      : pendingBatchFiles.length > 0
                        ? `${pendingBatchFiles.length} Dosya Seçildi (+ Ekle)`
                        : "Cihazdan Dosya Seç (Çoklu)"
                  }
                  aria-label="Cihazdan Dosya Seç (Çoklu)"
                  className="w-9 h-9 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl flex items-center justify-center cursor-pointer transition-all shrink-0"
                >
                  {uploadingLocalFile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </button>
                <span className="text-xs text-slate-600 truncate">
                  {uploadingLocalFile
                    ? "Yükleniyor..."
                    : pendingBatchFiles.length > 0
                      ? `${pendingBatchFiles.length} dosya seçildi`
                      : "Cihazdan çoklu dosya seçin"}
                </span>
              </div>
              {pendingBatchFiles.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {pendingBatchFiles.map((bf, bIdx) => (
                    <span
                      key={bIdx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 text-[10px]"
                    >
                      <span className="max-w-[140px] truncate">{bf.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingBatchFiles((prev) => prev.filter((_, i) => i !== bIdx))
                        }
                        className="text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] text-slate-700 font-medium uppercase tracking-wider">
                  4. Klasör Seçimi
                </label>
                <button
                  type="button"
                  onClick={() => setIsCustomFolderMode((prev) => !prev)}
                  title={isCustomFolderMode ? "Listeden Seç" : "Yeni Klasör Tanımla"}
                  aria-label={isCustomFolderMode ? "Listeden Seç" : "Yeni Klasör Tanımla"}
                  className="w-6 h-6 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isCustomFolderMode ? (
                    <List className="w-3.5 h-3.5" />
                  ) : (
                    <FolderPlus className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {isCustomFolderMode ? (
                <input
                  type="text"
                  required
                  placeholder="Yeni klasör adı yazın..."
                  value={customFolderName}
                  onChange={(e) => setCustomFolderName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-indigo-400 rounded-xl text-slate-900 text-xs font-medium"
                />
              ) : (
                <select
                  value={newMediaForm.category}
                  onChange={(e) => {
                    if (e.target.value === "__NEW_FOLDER__") {
                      setIsCustomFolderMode(true);
                      return;
                    }
                    setNewMediaForm({ ...newMediaForm, category: e.target.value });
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs font-medium"
                >
                  {availableProjectFolders.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                  <option value="__NEW_FOLDER__">+ Yeni Klasör Oluştur...</option>
                </select>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1 gap-2">
                <label className="text-[10px] text-slate-700 font-medium uppercase tracking-wider">
                  5. Dosya Başlığı{" "}
                  {pendingBatchFiles.length === 0 && !isYouTubeUrl(newMediaForm.url)
                    ? "*"
                    : "(Opsiyonel)"}
                </label>
                {newMediaForm.unit_type_match &&
                  newMediaForm.unit_type_match !== "__COMMON_AREA__" &&
                  newMediaForm.unit_type_match !== "COMMON_AREAS" && (
                    <button
                      type="button"
                      onClick={() =>
                        setNewMediaForm((prev: any) => ({
                          ...prev,
                          name: `${activeProjectName} — ${prev.unit_type_match} Kat Planı & Teknik Föy.pdf`,
                        }))
                      }
                      title="Daire Tipiyle Adlandır"
                      aria-label="Daire Tipiyle Adlandır"
                      className="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  )}
              </div>
              <input
                type="text"
                required={pendingBatchFiles.length === 0 && !isYouTubeUrl(newMediaForm.url)}
                placeholder={
                  pendingBatchFiles.length > 0
                    ? `${pendingBatchFiles.length} dosya kendi adıyla eklenecek`
                    : isYouTubeUrl(newMediaForm.url)
                      ? `Örn: ${activeProjectName} Tanıtım Filmi (YouTube)`
                      : newMediaForm.unit_type_match &&
                        newMediaForm.unit_type_match !== "__COMMON_AREA__" &&
                        newMediaForm.unit_type_match !== "COMMON_AREAS"
                        ? `Örn: ${activeProjectName} — ${newMediaForm.unit_type_match} Kat Planı.pdf`
                        : "Örn: 2+1 Penthouse + Çatı Terası Kat Planı.pdf"
                }
                value={newMediaForm.name}
                onChange={(e) => setNewMediaForm({ ...newMediaForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs font-normal"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-700 font-medium uppercase tracking-wider mb-1">
                6. Harici Link / YouTube URL (Opsiyonel)
              </label>
              <input
                type="text"
                placeholder="YouTube video linki veya dosya URL yapıştırın"
                value={newMediaForm.url}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isYouTubeUrl(val)) {
                    setNewMediaForm((prev: any) => ({
                      ...prev,
                      url: val,
                      media_role: "video",
                      type: "video",
                      category:
                        !prev.category ||
                        prev.category === "Teknik & Mimari Planlar" ||
                        prev.category === "4K Görsel & Render Paketi"
                          ? "Sosyal Medya & Tanıtım Videoları"
                          : prev.category,
                    }));
                  } else {
                    setNewMediaForm((prev: any) => ({ ...prev, url: val }));
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs"
              />
              {isYouTubeUrl(newMediaForm.url) && (
                <p className="mt-1 text-[10px] font-medium text-emerald-700">
                  YouTube videosu algılandı · Web vitrininde oynatılır, panelde indirme butonu
                  gizlenir ve paydaşlarla link olarak paylaşılır.
                </p>
              )}
            </div>
          </div>
        </div>

        {existingDuplicateFile && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>"{existingDuplicateFile.name}"</strong> isimli dosya bu projede mevcut (
                {existingDuplicateFile.category}). Nasıl kaydedilsin?
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setDuplicateConflictMode("overwrite")}
                title="Üzerine Yaz (Güncelle)"
                aria-label="Üzerine Yaz (Güncelle)"
                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                  duplicateConflictMode === "overwrite"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDuplicateConflictMode("new_version")}
                title="Yeni Versiyon Kaydet"
                aria-label="Yeni Versiyon Kaydet"
                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                  duplicateConflictMode === "new_version"
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
                }`}
              >
                <CopyPlus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setIsAddMediaOpen(false)}
            title="Vazgeç"
            aria-label="Vazgeç"
            className="w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="submit"
            disabled={uploadingLocalFile}
            title="Kaydet & Eşleştir"
            aria-label="Kaydet & Eşleştir"
            className="w-9 h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-xl flex items-center justify-center cursor-pointer shrink-0 transition-all disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </button>
        </div>
      </form>
    </div>
  );
};
