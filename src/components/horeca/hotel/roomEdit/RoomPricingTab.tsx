import React from "react";
import { Check } from "lucide-react";

export interface RoomPricingTabProps {
  roomForm: any;
  setRoomForm: React.Dispatch<React.SetStateAction<any>>;
  formatThousand: (val: any) => string;
  parseThousand: (val: string) => number;
}

export const RoomPricingTab: React.FC<RoomPricingTabProps> = ({
  roomForm,
  setRoomForm,
  formatThousand,
  parseThousand,
}) => {
  return (
    <div className="space-y-4">
      {/* Fiyatlandırma Modu (Oda Başı / Kişi Başı) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setRoomForm({ ...roomForm, pricing_type: "per_room" })}
          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            roomForm.pricing_type === "per_room"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100 shadow-2xs"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
          }`}
        >
          <div>
            <span className="text-xs font-black block">Oda Başı (Sabit)</span>
            <span className="text-[10px] opacity-75">Oda kapasitesine kadar tek fiyat</span>
          </div>
          {roomForm.pricing_type === "per_room" && <Check className="h-4 w-4 text-emerald-600" />}
        </button>

        <button
          type="button"
          onClick={() => setRoomForm({ ...roomForm, pricing_type: "per_person" })}
          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            roomForm.pricing_type === "per_person" || !roomForm.pricing_type
              ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-900 dark:text-indigo-100 shadow-2xs"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
          }`}
        >
          <div>
            <span className="text-xs font-black block">Kişi Başı (Dinamik)</span>
            <span className="text-[10px] opacity-75">Yetişkin/çocuk oranlı hesaplama</span>
          </div>
          {(roomForm.pricing_type === "per_person" || !roomForm.pricing_type) && (
            <Check className="h-4 w-4 text-indigo-600" />
          )}
        </button>
      </div>

      {/* 6 Pansiyon Gecelik Fiyatları (Kompakt 3-Kolon Izgara) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {/* RO */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
            Sadece Oda (RO)
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₺</span>
            <input
              type="text"
              placeholder="0"
              value={formatThousand(roomForm.price_room_only)}
              onChange={(e) => setRoomForm({ ...roomForm, price_room_only: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* BB - Baz Fiyat */}
        <div className="p-2.5 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 shadow-2xs">
          <label className="text-[10px] font-bold text-indigo-950 dark:text-indigo-200 block mb-1">
            Oda & Kahvaltı (BB) *
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-indigo-600 dark:text-indigo-400">₺</span>
            <input
              type="text"
              placeholder="2.500"
              value={formatThousand(roomForm.price_per_night)}
              onChange={(e) => setRoomForm({ ...roomForm, price_per_night: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg text-xs font-normal text-indigo-950 dark:text-indigo-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* HB */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
            Yarım Pansiyon (HB)
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₺</span>
            <input
              type="text"
              placeholder="0"
              value={formatThousand(roomForm.price_half_board)}
              onChange={(e) => setRoomForm({ ...roomForm, price_half_board: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* FB */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
            Tam Pansiyon (FB)
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₺</span>
            <input
              type="text"
              placeholder="0"
              value={formatThousand(roomForm.price_full_board)}
              onChange={(e) => setRoomForm({ ...roomForm, price_full_board: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* AI */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
            Her Şey Dahil (AI)
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₺</span>
            <input
              type="text"
              placeholder="0"
              value={formatThousand(roomForm.price_all_inclusive)}
              onChange={(e) => setRoomForm({ ...roomForm, price_all_inclusive: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* UAI */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <label className="text-[10px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
            Ultra Her Şey (UAI)
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₺</span>
            <input
              type="text"
              placeholder="0"
              value={formatThousand(roomForm.price_ultra_all_inclusive)}
              onChange={(e) => setRoomForm({ ...roomForm, price_ultra_all_inclusive: parseThousand(e.target.value) })}
              className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* İptal Edilemez İndirimi */}
      <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">İptal Edilemez İndirim Oranı</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">Erken ödemede web vitrininde uygulanacak indirim yüzdesi</span>
        </div>
        <div className="relative w-24">
          <span className="absolute left-2.5 top-1.5 text-xs font-bold text-emerald-600">%</span>
          <input
            type="number"
            min="0"
            max="50"
            placeholder="10"
            value={roomForm.non_refundable_discount || 0}
            onChange={(e) => setRoomForm({ ...roomForm, non_refundable_discount: Number(e.target.value) })}
            className="w-full pl-6 pr-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-normal text-emerald-600 text-right focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>
    </div>
  );
};
