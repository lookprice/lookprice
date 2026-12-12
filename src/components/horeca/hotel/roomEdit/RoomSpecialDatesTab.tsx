import React from "react";
import { Sparkles, Plus, Trash2, Lock } from "lucide-react";

const getNextDay = (dateStr: string): string => {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }
  return dateStr;
};

const SPECIAL_BOARD_FIELDS = [
  { key: "room_only", label: "Sadece Oda (RO)" },
  { key: "bed_breakfast", label: "Oda Kahvaltı (BB)" },
  { key: "half_board", label: "Yarım Pansiyon (HB)" },
  { key: "full_board", label: "Tam Pansiyon (FB)" },
  { key: "all_inclusive", label: "Her Şey Dahil (AI)" },
  { key: "ultra_all_inclusive", label: "Ultra Her Şey (UAI)" },
] as const;

export interface RoomSpecialDatesTabProps {
  roomForm: any;
  setRoomForm: React.Dispatch<React.SetStateAction<any>>;
  formatThousand: (val: any) => string;
  parseThousand: (val: string) => number;
}

export const RoomSpecialDatesTab: React.FC<RoomSpecialDatesTabProps> = ({
  roomForm,
  setRoomForm,
  formatThousand,
  parseThousand,
}) => {
  return (
    <div className="space-y-4">
      {/* Özel Gün & Bayram Fiyatları */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 uppercase flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Özel Tarih Tarifeleri (Bayram, Yılbaşı, Sezon)
          </span>
          <button
            type="button"
            onClick={() => {
              const baseRate = Math.round((roomForm.price_per_night || 2500) * 1.5);
              const newRule = {
                id: `sp-${Date.now()}`,
                title: "Özel Sezon",
                start_date: new Date().toISOString().split("T")[0],
                end_date: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
                price_per_night: baseRate,
                board_prices: {
                  room_only: Math.round(baseRate * 0.88),
                  bed_breakfast: baseRate,
                  half_board: Math.round(baseRate * 1.28),
                  full_board: Math.round(baseRate * 1.56),
                  all_inclusive: Math.round(baseRate * 1.92),
                },
              };
              setRoomForm({
                ...roomForm,
                special_prices: [...(roomForm.special_prices || []), newRule],
              });
            }}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
          >
            <Plus className="h-3 w-3" />
            <span>Özel Fiyat Ekle</span>
          </button>
        </div>

        {Array.isArray(roomForm.special_prices) && roomForm.special_prices.length > 0 ? (
          <div className="space-y-2">
            {roomForm.special_prices.map((sp: any, spIdx: number) => (
              <div key={sp.id || spIdx} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2.5 text-xs shadow-2xs">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Tarife Başlığı (Örn: Bayram)"
                      value={sp.title}
                      onChange={(e) => {
                        const updated = [...roomForm.special_prices];
                        updated[spIdx].title = e.target.value;
                        setRoomForm({ ...roomForm, special_prices: updated });
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div className="sm:col-span-5 flex items-center gap-1.5">
                    <input
                      type="date"
                      value={sp.start_date}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        const updated = [...roomForm.special_prices];
                        updated[spIdx].start_date = newStart;
                        updated[spIdx].end_date = getNextDay(newStart);
                        setRoomForm({ ...roomForm, special_prices: updated });
                      }}
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                    <span className="text-slate-400 font-bold">-</span>
                    <input
                      type="date"
                      value={sp.end_date}
                      onChange={(e) => {
                        const updated = [...roomForm.special_prices];
                        updated[spIdx].end_date = e.target.value;
                        setRoomForm({ ...roomForm, special_prices: updated });
                      }}
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="relative">
                      <span className="absolute left-2 top-1.5 text-xs text-slate-400">₺</span>
                      <input
                        type="text"
                        placeholder="Taban Fiyat"
                        value={formatThousand(sp.price_per_night)}
                        onChange={(e) => {
                          const newBase = parseThousand(e.target.value);
                          const updated = [...roomForm.special_prices];
                          updated[spIdx].price_per_night = newBase;
                          if (!updated[spIdx].board_prices || Object.keys(updated[spIdx].board_prices).length === 0) {
                            updated[spIdx].board_prices = {
                              room_only: Math.round(newBase * 0.88),
                              bed_breakfast: newBase,
                              half_board: Math.round(newBase * 1.28),
                              full_board: Math.round(newBase * 1.56),
                              all_inclusive: Math.round(newBase * 1.92),
                            };
                          }
                          setRoomForm({ ...roomForm, special_prices: updated });
                        }}
                        className="w-full pl-5 pr-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-normal text-slate-800 dark:text-slate-100 text-xs"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const updated = roomForm.special_prices.filter((_: any, i: number) => i !== spIdx);
                        setRoomForm({ ...roomForm, special_prices: updated });
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg cursor-pointer transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* ÖZEL TARİFEYE AİT PANSİYON TİPLERİ VE FİYATLARI */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>Özel Dönem Pansiyon Fiyatları</span>
                    <span className="text-[9px] font-normal text-slate-400">0 girilen pansiyon sunulmaz</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {SPECIAL_BOARD_FIELDS.map((bf) => (
                      <div key={bf.key}>
                        <label className="text-[9px] font-medium text-slate-600 dark:text-slate-400 block truncate mb-0.5">
                          {bf.label}
                        </label>
                        <div className="relative">
                          <span className="absolute left-1.5 top-1 text-[10px] text-slate-400">₺</span>
                          <input
                            type="text"
                            placeholder="0"
                            value={formatThousand(sp.board_prices?.[bf.key] || 0)}
                            onChange={(e) => {
                              const val = parseThousand(e.target.value);
                              const updated = [...roomForm.special_prices];
                              updated[spIdx].board_prices = {
                                ...(updated[spIdx].board_prices || {}),
                                [bf.key]: val,
                              };
                              setRoomForm({ ...roomForm, special_prices: updated });
                            }}
                            className="w-full pl-4 pr-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-normal text-slate-800 dark:text-slate-100 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-2.5 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Özel tarih fiyatı eklenmedi. Standart taban fiyatlar geçerlidir.
          </div>
        )}
      </div>

      {/* Tarih Kapatma & Blokaj */}
      <div className="p-3 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-800/60 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-rose-900 dark:text-rose-200 uppercase flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-rose-600" />
            Tarih Blokajı / Satışa Kapatma
          </span>
          <button
            type="button"
            onClick={() => {
              const newBlock = {
                id: `cd-${Date.now()}`,
                title: "Tadilat / Kapatma",
                start_date: new Date().toISOString().split("T")[0],
                end_date: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
              };
              setRoomForm({
                ...roomForm,
                closed_dates: [...(roomForm.closed_dates || []), newBlock],
              });
            }}
            className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-2xs"
          >
            <Plus className="h-3 w-3" />
            <span>Blokaj Ekle</span>
          </button>
        </div>

        {Array.isArray(roomForm.closed_dates) && roomForm.closed_dates.length > 0 ? (
          <div className="space-y-1.5">
            {roomForm.closed_dates.map((cd: any, cdIdx: number) => (
              <div key={cd.id || cdIdx} className="p-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/60 rounded-lg flex items-center justify-between gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Blokaj Sebebi"
                  value={cd.title}
                  onChange={(e) => {
                    const updated = [...roomForm.closed_dates];
                    updated[cdIdx].title = e.target.value;
                    setRoomForm({ ...roomForm, closed_dates: updated });
                  }}
                  className="flex-1 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-bold text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                />
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={cd.start_date}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      const updated = [...roomForm.closed_dates];
                      updated[cdIdx].start_date = newStart;
                      updated[cdIdx].end_date = getNextDay(newStart);
                      setRoomForm({ ...roomForm, closed_dates: updated });
                    }}
                    className="px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-bold text-[10px] text-slate-900 dark:text-white"
                  />
                  <span className="text-slate-500 dark:text-slate-400 font-bold">-</span>
                  <input
                    type="date"
                    value={cd.end_date}
                    onChange={(e) => {
                      const updated = [...roomForm.closed_dates];
                      updated[cdIdx].end_date = e.target.value;
                      setRoomForm({ ...roomForm, closed_dates: updated });
                    }}
                    className="px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-bold text-[10px] text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const updated = roomForm.closed_dates.filter((_: any, i: number) => i !== cdIdx);
                    setRoomForm({ ...roomForm, closed_dates: updated });
                  }}
                  className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-2.5 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-dashed border-rose-200 dark:border-rose-800 text-center text-[11px] text-rose-800 dark:text-rose-300">
            Oda tüm tarihlerde açık ve satıştadır.
          </div>
        )}
      </div>
    </div>
  );
};
