import React from "react";
import {
  X,
  Camera,
  Upload,
  Trash2,
  ZoomIn,
  Clock,
  ListFilter,
} from "lucide-react";
import { FixturePhotoItem } from "@/types";

interface GroupedFixtureEntry {
  name: string;
  condition: string;
  latestTimestamp: string;
  photos: FixturePhotoItem[];
}

interface FixtureGalleryAndTableProps {
  propertyRef: string;
  photos: FixturePhotoItem[];
  selectedName: string;
  selectedItemPhotos: FixturePhotoItem[];
  groupedInventory: GroupedFixtureEntry[];
  filterMode: "selected" | "all";
  setFilterMode: (mode: "selected" | "all") => void;
  setSelectedName: (name: string) => void;
  isSaving: boolean;
  inspectPhoto: FixturePhotoItem | null;
  setInspectPhoto: (item: FixturePhotoItem | null) => void;
  onDeletePhoto: (id: string) => void;
  onOpenLiveCamera: () => void;
  onOpenFilePicker: () => void;
}

export const FixtureGalleryAndTable: React.FC<FixtureGalleryAndTableProps> = ({
  propertyRef,
  photos,
  selectedName,
  selectedItemPhotos,
  groupedInventory,
  filterMode,
  setFilterMode,
  setSelectedName,
  isSaving,
  inspectPhoto,
  setInspectPhoto,
  onDeletePhoto,
  onOpenLiveCamera,
  onOpenFilePicker,
}) => {
  return (
    <>
      {/* Filter Bar: Selected Item Photos vs All Items Compact Table */}
      <div className="px-3.5 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
          <button
            type="button"
            onClick={() => setFilterMode("selected")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-black transition cursor-pointer ${
              filterMode === "selected"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-700 hover:text-slate-950"
            }`}
          >
            Seçili Eşya ({selectedItemPhotos.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-black transition cursor-pointer flex items-center gap-1 ${
              filterMode === "all"
                ? "bg-indigo-600 text-white shadow-2xs"
                : "text-slate-700 hover:text-slate-950"
            }`}
          >
            <ListFilter className="w-3 h-3" />
            <span>Tüm Eşya Listesi ({groupedInventory.length} Eşya / {photos.length} Foto)</span>
          </button>
        </div>

        {isSaving && (
          <span className="text-[11px] font-bold text-indigo-700">Kaydediliyor...</span>
        )}
      </div>

      {/* Main Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50">
        {filterMode === "selected" ? (
          selectedItemPhotos.length === 0 ? (
            <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center p-5 bg-white border-2 border-dashed border-slate-300 rounded-xl">
              <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-600 mb-2">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-black text-slate-950 mb-1">
                "{selectedName}" İçin Henüz Fotoğraf Yok
              </h3>
              <p className="text-[11px] text-slate-600 max-w-sm mb-3 font-medium">
                Bu eşyaya ait birden fazla fotoğraf çekebilir veya galeriden yükleyebilirsiniz.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenLiveCamera}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Fotoğraf Çek</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenFilePicker}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Galeriden Seç</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-slate-950">
                  {selectedName} Fotoğrafları ({selectedItemPhotos.length} Adet)
                </span>
                <span className="text-[10px] font-bold text-slate-600">
                  Aynı eşyaya yeni fotoğraf eklemek için yukarıdan Çek / Yükle butonunu kullanın
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {selectedItemPhotos.map((item) => (
                  <div
                    key={item.id}
                    className="group bg-white border-2 border-slate-300 hover:border-indigo-600 rounded-xl overflow-hidden transition-all shadow-2xs flex flex-col"
                  >
                    <div
                      className="relative h-28 sm:h-32 bg-slate-950 cursor-pointer overflow-hidden"
                      onClick={() => setInspectPhoto(item)}
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-1 left-1 bg-slate-900/90 text-white px-1.5 py-0.5 rounded text-[9px] font-mono font-bold flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5 text-amber-400" />
                        <span>{item.timestamp_str}</span>
                      </div>
                      <div className="absolute bottom-1 right-1 bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded text-[8px] font-black uppercase">
                        hukuki delil
                      </div>
                    </div>

                    <div className="p-2 flex items-center justify-between gap-1.5 bg-white">
                      <div className="min-w-0">
                        <p className="text-[11px] font-black text-slate-950 truncate" title={item.name}>
                          {item.name}
                        </p>
                        <p className="text-[10px] font-bold text-indigo-700 truncate">
                          {item.condition || "Sağlam / Çalışır"}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectPhoto(item)}
                          className="p-1 text-slate-700 hover:text-indigo-600 rounded cursor-pointer"
                          title="Büyüt"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePhoto(item.id)}
                          className="p-1 text-slate-700 hover:text-rose-600 rounded cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : groupedInventory.length === 0 ? (
          <div className="p-6 text-center bg-white border-2 border-dashed border-slate-300 rounded-xl">
            <p className="text-xs font-black text-slate-900">Henüz kayıtlı eşya bulunmuyor.</p>
          </div>
        ) : (
          <div className="bg-white border-2 border-slate-300 rounded-xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-[10px] font-black uppercase">
                  <th className="py-2 px-2.5 w-8 text-center">#</th>
                  <th className="py-2 px-2.5">Eşya / Demirbaş Adı</th>
                  <th className="py-2 px-2.5 hidden sm:table-cell">Nitelik / Durum</th>
                  <th className="py-2 px-2.5">Fotoğraflar (Tıkla & Büyüt)</th>
                  <th className="py-2 px-2.5 text-right w-16">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {groupedInventory.map((group, idx) => (
                  <tr
                    key={group.name}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-2 px-2.5 font-black text-slate-700 text-center">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedName(group.name);
                          setFilterMode("selected");
                        }}
                        className="font-black text-slate-950 hover:text-indigo-600 text-left block cursor-pointer"
                      >
                        {group.name}
                      </button>
                      <span className="text-[10px] font-mono text-slate-600 block">
                        {group.latestTimestamp}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 hidden sm:table-cell">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded text-[10px] font-black">
                        {group.condition}
                      </span>
                    </td>
                    <td className="py-2 px-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {group.photos.map((ph) => (
                          <div
                            key={ph.id}
                            className="relative w-12 h-9 rounded border border-slate-300 overflow-hidden cursor-pointer group shrink-0 bg-slate-950"
                            onClick={() => setInspectPhoto(ph)}
                          >
                            <img
                              src={ph.url}
                              alt={ph.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedName(group.name);
                          setFilterMode("selected");
                        }}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-900 font-black rounded text-[10px] border border-slate-300 cursor-pointer"
                      >
                        Seç ({group.photos.length})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fullscreen Inspector Modal */}
      {inspectPhoto && (
        <div
          className="fixed inset-0 z-[140] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in"
          onClick={() => setInspectPhoto(null)}
        >
          <div className="w-full max-w-4xl flex items-center justify-between mb-3 text-white px-2">
            <div>
              <h4 className="text-sm sm:text-base font-black text-amber-400">{inspectPhoto.name}</h4>
              <p className="text-xs text-slate-300 font-mono">
                Ref: {propertyRef} • {inspectPhoto.timestamp_str} • hukuki delil
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePhoto(inspectPhoto.id);
                }}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sil</span>
              </button>
              <button
                onClick={() => setInspectPhoto(null)}
                className="p-2 bg-slate-800 text-white hover:bg-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="max-w-4xl max-h-[80vh] overflow-hidden rounded-2xl border-2 border-slate-700 bg-black flex items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={inspectPhoto.url}
              alt={inspectPhoto.name}
              className="max-w-full max-h-[76vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </>
  );
};
