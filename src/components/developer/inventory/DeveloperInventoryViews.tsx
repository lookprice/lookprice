import React from "react";
import { Check, Edit3, Trash2 } from "lucide-react";
import {
  formatGbp,
  getSectionBandTheme,
  getStatusBadgeMeta
} from "../developerProjectUtils";

interface DeveloperGroupedTypesViewProps {
  unitTypeGroups: any[];
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  setRevisingGroup: React.Dispatch<React.SetStateAction<any | null>>;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
  onDeleteUnitGroup: (unitIds: number[], groupLabel: string) => void;
}

export const DeveloperGroupedTypesView: React.FC<DeveloperGroupedTypesViewProps> = ({
  unitTypeGroups,
  setRevisingUnit,
  setRevisingGroup,
  onDeleteUnit,
  onDeleteUnitGroup
}) => {
  return (
    <div className="space-y-3">
      <div className="space-y-3.5">
        {unitTypeGroups.map((grp, gIdx) => {
          const theme = getSectionBandTheme(gIdx);
          return (
            <div
              key={grp.key}
              className={`rounded-xl border border-l-4 overflow-hidden shadow-2xs transition-all ${theme.cardBg}`}
            >
              <div
                className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${theme.headerBg}`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${theme.badgeBg}`}>
                    TİP GRUBU #{gIdx + 1}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-medium ${theme.subBadgeBg}`}
                  >
                    {grp.project_name}
                  </span>
                  <h4 className="text-sm font-semibold text-slate-950">{grp.unit_type}</h4>
                  <span className="px-2 py-0.5 rounded-full bg-white/90 border border-slate-200 text-[10px] font-medium text-slate-800">
                    {grp.total} Bağımsız Bölüm
                  </span>
                  <span className="text-[11px] text-slate-700 font-normal">
                    • Alan: <strong className="text-slate-950 font-medium">{grp.grossSqm} m² Brüt</strong> /{" "}
                    {grp.netSqm} m² Net (+{grp.terraceSqm} m² Teras)
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="bg-white/95 px-2.5 py-1 rounded-lg border border-slate-200/90 text-right">
                    <span className="text-[9px] font-medium text-slate-500 uppercase mr-1.5">
                      Fiyat Aralığı:
                    </span>
                    <span className="text-xs font-semibold text-slate-950 font-mono">
                      {grp.minPrice === grp.maxPrice
                        ? formatGbp(grp.minPrice)
                        : `${formatGbp(grp.minPrice)} – ${formatGbp(grp.maxPrice)}`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                <div className="lg:col-span-5 space-y-2">
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-medium">
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg py-1 shadow-2xs">
                      {grp.available} Müsait
                    </div>
                    <div className="bg-sky-50 border border-sky-200 text-sky-900 rounded-lg py-1 shadow-2xs">
                      {grp.negotiation} Sonuçlanmakta
                    </div>
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg py-1 shadow-2xs">
                      {grp.optioned} Opsiyonlu
                    </div>
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg py-1 shadow-2xs">
                      {grp.sold} Satıldı
                    </div>
                  </div>

                  <div className={`rounded-xl p-2.5 border text-[11px] space-y-1 shadow-2xs ${theme.innerBoxBg}`}>
                    <div className="flex flex-wrap gap-1">
                      <span className="font-medium text-slate-700">Bloklar:</span>
                      <span className="text-slate-950 font-medium">
                        {Array.from(grp.blocks).join(", ")}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="font-medium text-slate-700">Kat Değişkenleri:</span>
                      <span className="text-slate-800 font-normal">
                        {Array.from(grp.floors).join(" · ")}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="font-medium text-slate-700">Manzara & Cephe:</span>
                      <span className="text-indigo-900 font-normal">
                        {Array.from(grp.views).join(" | ")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`lg:col-span-7 rounded-xl p-2.5 border shadow-2xs ${theme.innerBoxBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 pb-1 border-b border-slate-100">
                    <span className="text-[10px] font-medium uppercase text-slate-700">
                      Bağımsız Bölüm Kapı Numaraları ({grp.units.length} Adet — Revize İçin Tıklayın / Silin)
                    </span>
                    <span className="text-[10px] font-normal text-slate-500">
                      Kapı No (Kat) · Sil
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.units.map((u: any) => {
                      const meta = getStatusBadgeMeta(u.status);
                      return (
                        <div
                          key={u.id}
                          className={`inline-flex items-center rounded-lg border overflow-hidden shadow-2xs ${meta.chipBg}`}
                        >
                          <button
                            type="button"
                            onClick={() => setRevisingUnit({ ...u })}
                            title={`${u.block_name} | Kapı: ${u.unit_number} | Kat: ${u.floor_level} | Manzara: ${u.view_direction} | Fiyat: ${formatGbp(u.price)} (${meta.label})`}
                            className="px-2.5 py-1 text-[10px] font-mono font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap hover:opacity-85 transition-opacity"
                          >
                            <span>{u.unit_number}</span>
                            <span className="opacity-80 text-[9px] font-sans">
                              ({u.floor_level?.split(" ")[0]})
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteUnit(u.id, u.unit_number);
                            }}
                            title={`Kapı No ${u.unit_number} Bağımsız Bölümünü Sil`}
                            className="px-1.5 py-1 border-l border-current/20 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors flex items-center justify-center"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div
                className={`px-3.5 py-2 border-t flex flex-wrap items-center justify-between gap-2 ${theme.footerBg}`}
              >
                <span className="text-[10px] font-normal text-slate-600">
                  Grup #{gIdx + 1} • {grp.unit_type} ({grp.total} Bağımsız Bölüm)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRevisingGroup({
                        title: `${grp.project_name} — ${grp.unit_type}`,
                        unitIds: grp.units.map((u: any) => u.id),
                        block_name: "",
                        unit_type: grp.unit_type,
                        view_direction: "",
                        floor_level: "",
                        status: "",
                        price: ""
                      })
                    }
                    title="Grubu Toplu Revize Et"
                    aria-label="Grubu Toplu Revize Et"
                    className="w-8 h-8 bg-white hover:bg-[#101926] text-slate-800 hover:text-white border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onDeleteUnitGroup(
                        grp.units.map((u: any) => u.id),
                        grp.unit_type
                      )
                    }
                    title="Grubun Kapı Nolarını Sil"
                    aria-label="Grubun Kapı Nolarını Sil"
                    className="w-8 h-8 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DeveloperBlockMatrixViewProps {
  blockStackingMatrix: any[];
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
}

export const DeveloperBlockMatrixView: React.FC<DeveloperBlockMatrixViewProps> = ({
  blockStackingMatrix,
  setRevisingUnit,
  onDeleteUnit
}) => {
  return (
    <div className="space-y-3.5">
      {blockStackingMatrix.map((blk, bIdx) => {
        const blockTheme = getSectionBandTheme(bIdx);
        return (
          <div
            key={bIdx}
            className={`rounded-xl border border-l-4 overflow-hidden shadow-2xs ${blockTheme.cardBg}`}
          >
            <div
              className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${blockTheme.headerBg}`}
            >
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${blockTheme.badgeBg}`}>
                  BLOK #{bIdx + 1}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-medium ${blockTheme.subBadgeBg}`}
                >
                  {blk.projectName}
                </span>
                <h4 className="text-sm font-semibold text-slate-950">{blk.blockTitle}</h4>
              </div>
              <span className="text-[11px] font-normal text-slate-700">
                Kat Kesiti & Bağımsız Bölüm Kapı No Şeması ({blk.floors.length} Kat)
              </span>
            </div>

            <div className="p-3 space-y-2.5">
              {blk.floors.map((fl: any, fIdx: number) => {
                const floorTheme = getSectionBandTheme(bIdx + fIdx);
                return (
                  <div
                    key={fIdx}
                    className={`grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center p-2.5 rounded-xl border border-l-4 ${floorTheme.cardBg}`}
                  >
                    <div
                      className={`lg:col-span-2 px-2.5 py-2 rounded-lg border text-center ${floorTheme.subBadgeBg}`}
                    >
                      <div className="text-[9px] font-medium uppercase opacity-80">
                        Kat / Kot #{fIdx + 1}
                      </div>
                      <div className="text-xs font-semibold text-slate-950 mt-0.5">
                        {fl.floorName}
                      </div>
                    </div>

                    <div className="lg:col-span-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      {fl.units.map((u: any) => {
                        const meta = getStatusBadgeMeta(u.status);
                        return (
                          <div
                            key={u.id}
                            className="rounded-lg border border-slate-200/90 p-2 flex flex-col justify-between gap-1.5 hover:border-indigo-500 transition-all bg-white shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-xs font-semibold text-slate-950 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                                Kapı: {u.unit_number}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-medium border ${meta.pillBg}`}
                              >
                                {meta.label}
                              </span>
                            </div>

                            <div>
                              <div className="text-[11px] font-medium text-slate-900">
                                {u.unit_type}
                              </div>
                              <div
                                className="text-[10px] text-slate-500 truncate"
                                title={u.view_direction}
                              >
                                {u.view_direction}
                              </div>
                              <div className="text-[10px] text-slate-600 font-mono">
                                {u.gross_sqm} m² Brüt / {u.net_sqm} m² Net
                              </div>
                            </div>

                            <div className="pt-1 border-t border-slate-200/80 flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-950 font-mono">
                                {formatGbp(u.price)}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setRevisingUnit({ ...u })}
                                  style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                                  title={`Kapı No ${u.unit_number} Revize Et`}
                                  aria-label={`Kapı No ${u.unit_number} Revize Et`}
                                  className="w-7 h-7 hover:opacity-90 text-white rounded-md flex items-center justify-center cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteUnit(u.id, u.unit_number)}
                                  className="w-7 h-7 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-md flex items-center justify-center cursor-pointer transition-colors"
                                  title={`Kapı No ${u.unit_number} Sil`}
                                  aria-label={`Kapı No ${u.unit_number} Sil`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface DeveloperUnitsTableViewProps {
  filteredUnits: any[];
  editingUnitPrices: Record<number, number>;
  setEditingUnitPrices: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  onUnitPriceSave: (unitId: number) => void;
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  onUnitStatusChange: (unitId: number, newStatus: string) => void;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
}

export const DeveloperUnitsTableView: React.FC<DeveloperUnitsTableViewProps> = ({
  filteredUnits,
  editingUnitPrices,
  setEditingUnitPrices,
  onUnitPriceSave,
  setRevisingUnit,
  onUnitStatusChange,
  onDeleteUnit
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-100 text-slate-900 border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wider">
            <th className="py-2 px-2.5 rounded-tl-lg">Proje</th>
            <th className="py-2 px-2.5">Blok & Bağımsız Kapı No</th>
            <th className="py-2 px-2.5">Ünite Tipi</th>
            <th className="py-2 px-2.5">Alan (Brüt / Net)</th>
            <th className="py-2 px-2.5">Kat, Konum & Manzara</th>
            <th className="py-2 px-2.5">Liste Fiyatı (GBP)</th>
            <th className="py-2 px-2.5">Statü</th>
            <th className="py-2 px-2.5 text-right rounded-tr-lg">Revizyon, Durum & Sil</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-[11px]">
          {filteredUnits.map((unit, uIdx) => {
            const editedPrice = editingUnitPrices[unit.id];
            const meta = getStatusBadgeMeta(unit.status);
            const rowTheme = getSectionBandTheme(uIdx);
            return (
              <tr key={unit.id} className={`transition-colors ${rowTheme.rowBg}`}>
                <td className="py-2 px-2.5 font-medium text-slate-900 whitespace-nowrap">
                  {unit.project_name}
                </td>
                <td className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-semibold text-indigo-900 bg-white px-2 py-0.5 rounded border border-indigo-200 shadow-2xs">
                      {unit.unit_number}
                    </span>
                    <span className="text-slate-800 font-normal">{unit.block_name}</span>
                  </div>
                </td>
                <td className="py-2 px-2.5 whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-medium ${rowTheme.subBadgeBg}`}
                  >
                    {unit.unit_type}
                  </span>
                </td>
                <td className="py-2 px-2.5 text-slate-700 font-normal font-mono tabular-nums whitespace-nowrap">
                  {unit.gross_sqm} m² / {unit.net_sqm} m²{" "}
                  <span className="text-[10px] text-slate-500">(+{unit.terrace_sqm}m²)</span>
                </td>
                <td className="py-2 px-2.5 text-slate-700">
                  <span className="font-medium text-slate-900">{unit.floor_level}</span> •{" "}
                  <span>{unit.view_direction}</span>
                </td>
                <td className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500 font-medium">£</span>
                    <input
                      type="number"
                      value={editedPrice !== undefined ? editedPrice : Number(unit.price)}
                      onChange={(e) =>
                        setEditingUnitPrices((prev) => ({
                          ...prev,
                          [unit.id]: Number(e.target.value)
                        }))
                      }
                      className="w-24 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-semibold text-slate-950 font-mono tabular-nums"
                    />
                    {editedPrice !== undefined && editedPrice !== Number(unit.price) && (
                      <button
                        type="button"
                        onClick={() => onUnitPriceSave(unit.id)}
                        title="Yeni Fiyatı Kaydet"
                        aria-label="Yeni Fiyatı Kaydet"
                        className="w-7 h-7 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
                <td className="py-2 px-2.5 whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium text-[10px] border ${meta.pillBg}`}
                  >
                    {meta.label}
                  </span>
                  {unit.optioned_client_name && (
                    <div className="text-[9px] text-slate-600 font-normal mt-0.5">
                      {unit.optioned_client_name}
                    </div>
                  )}
                </td>
                <td className="py-2 px-2.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRevisingUnit({ ...unit })}
                      style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                      className="w-7 h-7 hover:opacity-90 text-white rounded-md cursor-pointer flex items-center justify-center shrink-0"
                      title="Blok, Kapı No, Tip, Kat, Manzara ve Fiyatı Revize Et"
                      aria-label="Üniteyi Revize Et"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <select
                      value={unit.status}
                      onChange={(e) => onUnitStatusChange(unit.id, e.target.value)}
                      className="px-1.5 py-1 bg-white border border-slate-300 rounded text-[10px] font-medium text-slate-800 cursor-pointer"
                    >
                      <option value="available">Müsait Yap</option>
                      <option value="negotiation">Sonuçlanmakta</option>
                      <option value="optioned">Opsiyona Al</option>
                      <option value="sold">Satıldı İşaretle</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteUnit(unit.id, unit.unit_number)}
                      className="w-7 h-7 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-md cursor-pointer flex items-center justify-center shrink-0 transition-colors"
                      title={`Kapı No ${unit.unit_number} Bağımsız Bölümünü Sil`}
                      aria-label={`Kapı No ${unit.unit_number} Sil`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
