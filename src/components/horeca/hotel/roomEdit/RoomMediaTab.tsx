import React from "react";
import { Camera, Upload } from "lucide-react";
import { normalizeImageUrl } from "../../../../utils/imageUtils";

export interface RoomMediaTabProps {
  roomForm: any;
  setRoomForm: React.Dispatch<React.SetStateAction<any>>;
  handleImageFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const RoomMediaTab: React.FC<RoomMediaTabProps> = ({
  roomForm,
  setRoomForm,
  handleImageFileUpload,
}) => {
  return (
    <div className="space-y-4">
      {/* Fotoğraf Galerisi */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5 text-indigo-500" />
            Oda Görselleri ({roomForm.images?.length || 0})
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="file"
              id="hotel_room_photo_file_input"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageFileUpload}
            />
            <input
              type="file"
              id="hotel_room_photo_camera_input"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleImageFileUpload}
            />
            <button
              type="button"
              onClick={() => document.getElementById("hotel_room_photo_camera_input")?.click()}
              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Çek</span>
            </button>
            <button
              type="button"
              onClick={() => document.getElementById("hotel_room_photo_file_input")?.click()}
              className="px-2.5 py-1 bg-slate-900 hover:bg-black text-white dark:bg-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Yükle</span>
            </button>
          </div>
        </div>

        {/* URL Input */}
        <div className="flex gap-1.5">
          <input
            type="text"
            id="hotel_room_custom_url_input"
            placeholder="Web görsel linki yapıştırın (https://...)"
            className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={() => {
              const input = document.getElementById("hotel_room_custom_url_input") as HTMLInputElement;
              if (input && input.value.trim()) {
                const url = input.value.trim();
                setRoomForm((prev: any) => {
                  const currentList = Array.isArray(prev.images) ? prev.images : [];
                  return {
                    ...prev,
                    cover_image: prev.cover_image || url,
                    images: currentList.includes(url) ? currentList : [...currentList, url],
                  };
                });
                input.value = "";
              }
            }}
            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:text-white rounded-lg text-xs font-bold cursor-pointer"
          >
            Ekle
          </button>
        </div>

        {/* Thumbnails */}
        {roomForm.images && roomForm.images.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
            {(roomForm.images || []).map((imgUrl: string, idx: number) => {
              const isCover = roomForm.cover_image === imgUrl || (!roomForm.cover_image && idx === 0);
              return (
                <div
                  key={idx}
                  className={`relative group h-18 rounded-lg overflow-hidden border transition-all ${
                    isCover ? "border-amber-500 ring-2 ring-amber-400/50" : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <img src={normalizeImageUrl(imgUrl)} alt={`Room ${idx + 1}`} className="w-full h-full object-cover" />
                  {isCover && (
                    <span className="absolute top-1 left-1 bg-amber-500 text-white text-[8px] font-black uppercase px-1 rounded">
                      Kapak
                    </span>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 p-1">
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => setRoomForm((prev: any) => ({ ...prev, cover_image: imgUrl }))}
                        className="px-1.5 py-0.5 bg-amber-500 text-white text-[8px] font-bold rounded cursor-pointer w-full text-center"
                      >
                        Kapak Yap
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setRoomForm((prev: any) => {
                          const updated = prev.images.filter((i: string) => i !== imgUrl);
                          return {
                            ...prev,
                            images: updated,
                            cover_image: prev.cover_image === imgUrl ? updated[0] || "" : prev.cover_image,
                          };
                        });
                      }}
                      className="px-1.5 py-0.5 bg-rose-600 text-white text-[8px] font-bold rounded cursor-pointer w-full text-center"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-400">
            Fotoğraf eklenmedi.
          </div>
        )}
      </div>

      {/* Açıklama & Notlar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase block mb-1">
            Web Vitrin Açıklaması
          </label>
          <textarea
            rows={2}
            placeholder="Oda konsepti ve misafir açıklaması..."
            value={roomForm.description}
            onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
            className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div>
          <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase block mb-1">
            İç Resepsiyon Notları
          </label>
          <textarea
            rows={2}
            placeholder="Personel ve temizlik notları..."
            value={roomForm.notes}
            onChange={(e) => setRoomForm({ ...roomForm, notes: e.target.value })}
            className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>
    </div>
  );
};
