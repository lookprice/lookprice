import React from "react";
import { Bed, Layers, BedDouble, BedSingle, User, Coffee } from "lucide-react";

export interface RoomGeneralTabProps {
  roomForm: any;
  setRoomForm: React.Dispatch<React.SetStateAction<any>>;
  bedConfig: any;
  onUpdateBedItem: (key: string, delta: number) => void;
  onApplyBedTemplate: (template: {
    d: number;
    s: number;
    b: number;
    ex: number;
    fl: number;
    cb: number;
    sf: number;
  }) => void;
}

export const RoomGeneralTab: React.FC<RoomGeneralTabProps> = ({
  roomForm,
  setRoomForm,
  bedConfig,
  onUpdateBedItem,
  onApplyBedTemplate,
}) => {
  return (
    <div className="space-y-4">
      {/* Row 1: Oda No, Oda Tipi, Kat, Durum */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
            Oda No *
          </label>
          <input
            type="text"
            required
            placeholder="101"
            value={roomForm.room_number}
            onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
            className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
            Oda Tipi *
          </label>
          <input
            type="text"
            required
            placeholder="Standart Çift Kişilik"
            value={roomForm.room_type}
            onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })}
            className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
            Kat
          </label>
          <select
            value={roomForm.floor}
            onChange={(e) => setRoomForm({ ...roomForm, floor: Number(e.target.value) })}
            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
          >
            <option value={0}>Zemin (0)</option>
            <option value={1}>1. Kat</option>
            <option value={2}>2. Kat</option>
            <option value={3}>3. Kat</option>
            <option value={4}>4. Kat</option>
            <option value={5}>5. Kat+</option>
            <option value={-1}>Bodrum (-1)</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
            Durum
          </label>
          <select
            value={roomForm.status}
            onChange={(e) => setRoomForm({ ...roomForm, status: e.target.value as any })}
            className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
          >
            <option value="vacant">🟢 Boş & Temiz</option>
            <option value="occupied">🔴 Dolu (Bugün Konaklayan)</option>
            <option value="maintenance">🛠️ Bakımda</option>
            <option value="staff">🟣 Personel</option>
            <option value="disabled">⚪ Pasif</option>
          </select>
        </div>
      </div>

      {/* Yatak Konfigürasyonu Kartı - ILLUMINATED & CRYSTAL CLEAR */}
      <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-slate-900 dark:text-slate-100 uppercase flex items-center gap-1.5">
            <Bed className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Yataklar & Kapasite
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black px-2.5 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 rounded-md shadow-2xs">
              {roomForm.capacity} Kişi Kapasite
            </span>
          </div>
        </div>

        {/* Yatak Sayaçları */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {[
            { label: "Çift Kişilik", key: "doubleBeds", icon: <BedDouble className="h-4 w-4 text-indigo-500 shrink-0" /> },
            { label: "Tek Kişilik", key: "singleBeds", icon: <BedSingle className="h-4 w-4 text-sky-500 shrink-0" /> },
            { label: "Ranza", key: "bunkBeds", icon: <Layers className="h-4 w-4 text-amber-500 shrink-0" /> },
            { label: "Ekstra Yatak", key: "extraBeds", icon: <BedSingle className="h-4 w-4 text-emerald-500 shrink-0" /> },
            { label: "Yer Yatağı", key: "floorMattress", icon: <Bed className="h-4 w-4 text-slate-500 shrink-0" /> },
            { label: "Bebek Beşiği", key: "babyCribs", icon: <User className="h-4 w-4 text-rose-500 shrink-0" /> },
            { label: "Açılır Çekyat", key: "sofaBeds", icon: <Bed className="h-4 w-4 text-purple-500 shrink-0" /> },
          ].map((item) => {
            const count = bedConfig[item.key] || 0;
            return (
              <div key={item.key} className="p-2 bg-slate-50 dark:bg-slate-900/90 rounded-lg border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-1.5 text-xs shadow-2xs">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {item.icon}
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateBedItem(item.key, -1)}
                    className="w-6 h-6 rounded-md bg-white dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-300 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center cursor-pointer transition-all border border-slate-200 dark:border-slate-700 active:scale-90 shadow-2xs"
                    title="Azalt"
                  >
                    -
                  </button>
                  <span className="min-w-[22px] px-1 h-6 flex items-center justify-center font-black text-xs rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateBedItem(item.key, 1)}
                    className="w-6 h-6 rounded-md bg-white dark:bg-slate-800 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950 dark:hover:text-emerald-300 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center cursor-pointer transition-all border border-slate-200 dark:border-slate-700 active:scale-90 shadow-2xs"
                    title="Arttır"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Hızlı Şablonlar */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-700/60">
          <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide">Şablon:</span>
          {[
            { label: "1 Çift Kişilik", d: 1, s: 0, b: 0, ex: 0, fl: 0, cb: 0, sf: 0 },
            { label: "2 Tek (Twin)", d: 0, s: 2, b: 0, ex: 0, fl: 0, cb: 0, sf: 0 },
            { label: "1 Çift + 1 Ekstra", d: 1, s: 0, b: 0, ex: 1, fl: 0, cb: 0, sf: 0 },
            { label: "1 Çift + 1 Beşik", d: 1, s: 0, b: 0, ex: 0, fl: 0, cb: 1, sf: 0 },
            { label: "1 Çift + 1 Ranza", d: 1, s: 0, b: 1, ex: 0, fl: 0, cb: 0, sf: 0 },
          ].map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => onApplyBedTemplate(tpl)}
              className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        {/* Bed description text */}
        <input
          type="text"
          placeholder="Yatak açıklaması..."
          value={roomForm.bed_info}
          onChange={(e) => setRoomForm({ ...roomForm, bed_info: e.target.value })}
          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      {/* Olanaklar & Özellikler */}
      <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2.5">
        <span className="text-[11px] font-black text-slate-900 dark:text-slate-100 uppercase flex items-center gap-1.5">
          <Coffee className="h-4 w-4 text-amber-500" />
          Oda Olanakları
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            "WiFi", "Deniz Manzarası", "Balkon", "Klima", "LCD TV", "Minibar",
            "Jakuzi", "Çay/Kahve Makinesi", "Kasa", "Saç Kurutma", "Oda Servisi",
          ].map((amenity) => {
            const currentList = (roomForm.amenitiesStr || "").split(",").map((s: string) => s.trim().toLowerCase());
            const isSelected = currentList.includes(amenity.toLowerCase());
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => {
                  let arr = (roomForm.amenitiesStr || "").split(",").map((s: string) => s.trim()).filter(Boolean);
                  if (isSelected) {
                    arr = arr.filter((item: string) => item.toLowerCase() !== amenity.toLowerCase());
                  } else {
                    arr.push(amenity);
                  }
                  setRoomForm({ ...roomForm, amenitiesStr: arr.join(", ") });
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer shadow-2xs active:scale-95 ${
                  isSelected
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {isSelected ? `✓ ${amenity}` : `+ ${amenity}`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
