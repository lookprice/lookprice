import React from "react";
import { Sparkles } from "lucide-react";
import type { HorecaStation, StationKey } from "./types";

export interface CategoryStationMatrixProps {
  categories: string[];
  categoryStations: Record<string, HorecaStation>;
  suggestedCategories: Record<string, StationKey>;
  defaultUnmappedStation: "auto" | "kitchen" | "bar";
  onChangeDefaultUnmapped: (val: "auto" | "kitchen" | "bar") => void;
  onAutoMapCategories: () => void;
  onSelectCategoryStation: (cat: string, station: HorecaStation) => void;
}

export const CategoryStationMatrix: React.FC<CategoryStationMatrixProps> = ({
  categories,
  categoryStations,
  suggestedCategories,
  defaultUnmappedStation,
  onChangeDefaultUnmapped,
  onAutoMapCategories,
  onSelectCategoryStation,
}) => {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Kategori → Mutfak / Bar Yazıcı Eşleştirme Matrisi ({categories.length} Kategori)
          </h4>
          <p className="text-[10px] text-slate-500">
            Hangi kategorideki ürünlerin hangi yazıcıdan çıkacağını belirleyin. Eşleştirilmeyen kategoriler akıllı sınıflandırıcı ile otomatik yönlendirilir.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={defaultUnmappedStation}
            onChange={(e) => onChangeDefaultUnmapped(e.target.value as any)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-bold text-slate-800"
            title="Eşleştirilmemiş kategoriler için varsayılan kural"
          >
            <option value="auto">Eşleşmemiş: Akıllı Otomatik (Yiyecek→Mutfak, İçecek→Bar)</option>
            <option value="kitchen">Eşleşmemiş: Hepsi Mutfak</option>
            <option value="bar">Eşleşmemiş: Hepsi Bar</option>
          </select>
          <button
            type="button"
            onClick={onAutoMapCategories}
            disabled={categories.length === 0}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Akıllı Otomatik Eşleştir</span>
          </button>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
          Henüz mağazanızda kategori tanımlı ürün bulunamadı. Ürün ekledikçe kategoriler burada otomatik listelenir.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
          {categories.map((cat) => {
            const normCat = cat.trim().toLocaleLowerCase("tr-TR").replace(/\u0307/g, "");
            const matchedStationEntry =
              categoryStations[cat] ||
              Object.entries(categoryStations || {}).find(
                ([k]) => k.trim().toLocaleLowerCase("tr-TR").replace(/\u0307/g, "") === normCat
              )?.[1];
            const current: HorecaStation = matchedStationEntry || suggestedCategories[cat] || "kitchen";
            const isExplicit = Boolean(matchedStationEntry);
            return (
              <div key={cat} className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 truncate block" title={cat}>
                    {cat}
                  </span>
                  {!isExplicit && (
                    <span className="text-[9px] font-semibold text-slate-400">
                      Otomatik öneri
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {([
                    { id: "kitchen", label: "Mutfak", activeCls: "bg-orange-600 text-white border-orange-600" },
                    { id: "bar", label: "Bar", activeCls: "bg-sky-600 text-white border-sky-600" },
                    { id: "both", label: "İkisi", activeCls: "bg-purple-600 text-white border-purple-600" },
                    { id: "none", label: "Yok", activeCls: "bg-slate-700 text-white border-slate-700" },
                  ] as const).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => onSelectCategoryStation(cat, btn.id)}
                      className={`px-2 py-1 rounded-md border text-[10px] font-black cursor-pointer transition-all ${
                        current === btn.id
                          ? btn.activeCls
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
