import React, { useEffect } from "react";
import { Edit3, List, Loader2, Plus, Save, Sparkles, X } from "lucide-react";

interface DeveloperBatchGeneratorFormProps {
  projects: any[];
  activeProjectDetail: any;
  activeProjectId: number;
  availableBlocks: string[];
  availableUnitTypes: string[];
  generatingBatch: boolean;
  batchForm: any;
  setBatchForm: React.Dispatch<React.SetStateAction<any>>;
  isAddingCustomBlock: boolean;
  setIsAddingCustomBlock: React.Dispatch<React.SetStateAction<boolean>>;
  newCustomBlockName: string;
  setNewCustomBlockName: (v: string) => void;
  onConfirmAddCustomBlock: (targetProjId: number, onSelectBlock?: (blk: string) => void) => void;
  onBatchGenerateUnits: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const DeveloperBatchGeneratorForm: React.FC<DeveloperBatchGeneratorFormProps> = ({
  projects,
  activeProjectDetail,
  activeProjectId,
  availableBlocks,
  availableUnitTypes,
  generatingBatch,
  batchForm,
  setBatchForm,
  isAddingCustomBlock,
  setIsAddingCustomBlock,
  newCustomBlockName,
  setNewCustomBlockName,
  onConfirmAddCustomBlock,
  onBatchGenerateUnits,
  onClose
}) => {
  return (
    <form
      onSubmit={onBatchGenerateUnits}
      className="p-3.5 bg-[#FAF8F4] text-slate-900 rounded-xl border border-stone-200 space-y-3"
    >
      <div className="flex items-center justify-between border-b border-stone-200 pb-2">
        <div>
          <span className="text-xs font-semibold text-slate-950">
            {activeProjectDetail?.name} — Otomatik Blok, Kat & Kapı No Serisi Üretici
          </span>
          <p className="text-[10px] text-slate-600">
            Blok, kat aralığı, kat başına kapı adedi ve şerefiye kurallarını girerek bağımsız bölümleri tek tıkla oluşturun.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Kapat"
          aria-label="Kapat"
          className="w-8 h-8 rounded-lg bg-white hover:bg-stone-100 text-slate-600 hover:text-slate-950 border border-stone-200 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Proje</label>
          <select
            value={batchForm.project_id}
            onChange={(e) => setBatchForm({ ...batchForm, project_id: Number(e.target.value) })}
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="block text-[9px] text-slate-600 uppercase font-semibold">
              Blok Adı
            </label>
            <button
              type="button"
              onClick={() => setIsAddingCustomBlock((prev) => !prev)}
              title={isAddingCustomBlock ? "Listeden Seç" : "Yeni Blok Ekle"}
              aria-label={isAddingCustomBlock ? "Listeden Seç" : "Yeni Blok Ekle"}
              className="w-6 h-6 rounded bg-white border border-stone-300 text-slate-700 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
            >
              {isAddingCustomBlock ? <List className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            </button>
          </div>
          {isAddingCustomBlock ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newCustomBlockName}
                onChange={(e) => setNewCustomBlockName(e.target.value)}
                placeholder="Yeni Blok (Örn: D Blok)"
                className="flex-1 min-w-0 px-2 py-1.5 bg-white border border-stone-400 rounded-lg text-xs text-slate-900 font-medium"
              />
              <button
                type="button"
                onClick={() =>
                  onConfirmAddCustomBlock(
                    Number(batchForm.project_id || activeProjectId),
                    (blk) => {
                      const prefixGuess = blk.split(" ")[0]?.replace(/[^A-Za-z0-9]/g, "") || "A";
                      setBatchForm((prev: any) => ({
                        ...prev,
                        block_name: blk,
                        door_prefix: prefixGuess
                      }));
                    }
                  )
                }
                style={{ backgroundColor: "var(--panel-primary, #101926)" }}
                title="Yeni Blok Adını Onayla"
                aria-label="Yeni Blok Adını Onayla"
                className="w-7 h-7 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <select
              value={
                availableBlocks.includes(batchForm.block_name)
                  ? batchForm.block_name
                  : availableBlocks[0] || batchForm.block_name
              }
              onChange={(e) => {
                if (e.target.value === "__ADD_NEW_BLOCK__") {
                  setIsAddingCustomBlock(true);
                  return;
                }
                const blk = e.target.value;
                const prefixGuess = blk.split(" ")[0]?.replace(/[^A-Za-z0-9]/g, "") || "A";
                setBatchForm({
                  ...batchForm,
                  block_name: blk,
                  door_prefix: prefixGuess
                });
              }}
              className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium cursor-pointer"
            >
              {!availableBlocks.includes(batchForm.block_name) && batchForm.block_name && (
                <option value={batchForm.block_name}>{batchForm.block_name}</option>
              )}
              {availableBlocks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="__ADD_NEW_BLOCK__">+ Yeni Blok Adı Ekle...</option>
            </select>
          )}
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Kapı No Öneki (C-101)
          </label>
          <input
            type="text"
            value={batchForm.door_prefix}
            onChange={(e) => setBatchForm({ ...batchForm, door_prefix: e.target.value })}
            placeholder="C"
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono font-semibold"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Ünite Tipi</label>
          <input
            type="text"
            list="project-unit-types-list"
            value={batchForm.unit_type}
            onChange={(e) => setBatchForm({ ...batchForm, unit_type: e.target.value })}
            placeholder="1+1 Loft Penthouse"
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium"
          />
          <datalist id="project-unit-types-list">
            {availableUnitTypes.map((ut) => (
              <option key={ut} value={ut} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Kat Aralığı
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={30}
              value={batchForm.start_floor}
              onChange={(e) => setBatchForm({ ...batchForm, start_floor: Number(e.target.value) })}
              className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium"
              title="Başlangıç Katı (0 = Zemin)"
            />
            <span className="text-slate-500">-</span>
            <input
              type="number"
              min={0}
              max={30}
              value={batchForm.end_floor}
              onChange={(e) => setBatchForm({ ...batchForm, end_floor: Number(e.target.value) })}
              className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium"
              title="Bitiş Katı"
            />
          </div>
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Kattaki Daire Adedi
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={batchForm.units_per_floor}
            onChange={(e) =>
              setBatchForm({ ...batchForm, units_per_floor: Number(e.target.value) })
            }
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-semibold"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Brüt / Net / Teras m²
          </label>
          <div className="grid grid-cols-3 gap-1">
            <input
              type="number"
              value={batchForm.gross_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, gross_sqm: Number(e.target.value) })}
              className="w-full px-1.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
              title="Brüt m²"
            />
            <input
              type="number"
              value={batchForm.net_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, net_sqm: Number(e.target.value) })}
              className="w-full px-1.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
              title="Net m²"
            />
            <input
              type="number"
              value={batchForm.terrace_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, terrace_sqm: Number(e.target.value) })}
              className="w-full px-1.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
              title="Teras m²"
            />
          </div>
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Baz Fiyat (GBP £)
          </label>
          <input
            type="number"
            value={batchForm.base_price}
            onChange={(e) => setBatchForm({ ...batchForm, base_price: Number(e.target.value) })}
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-semibold"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Kat Artışı (+£/Kat)
          </label>
          <input
            type="number"
            value={batchForm.floor_price_increment}
            onChange={(e) =>
              setBatchForm({ ...batchForm, floor_price_increment: Number(e.target.value) })
            }
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-emerald-700 font-medium"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Köşe Farkı (+£)
          </label>
          <input
            type="number"
            value={batchForm.corner_price_bonus}
            onChange={(e) =>
              setBatchForm({ ...batchForm, corner_price_bonus: Number(e.target.value) })
            }
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">
            Manzara & Konum
          </label>
          <input
            type="text"
            value={batchForm.view_direction}
            onChange={(e) => setBatchForm({ ...batchForm, view_direction: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-semibold text-emerald-800 tabular-nums">
            {Math.max(1, batchForm.end_floor - batchForm.start_floor + 1) *
              Math.max(1, batchForm.units_per_floor)}{" "}
            ünite
          </span>
          <button
            type="submit"
            disabled={generatingBatch}
            title={`${
              Math.max(1, batchForm.end_floor - batchForm.start_floor + 1) *
              Math.max(1, batchForm.units_per_floor)
            } Ünite Üret`}
            aria-label="Seri Ünite Üret"
            className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer flex items-center justify-center shrink-0"
          >
            {generatingBatch ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </form>
  );
};

interface DeveloperSingleUnitFormProps {
  projects: any[];
  activeProjectId: number;
  availableBlocks: string[];
  newUnitForm: any;
  setNewUnitForm: React.Dispatch<React.SetStateAction<any>>;
  isAddingCustomBlock: boolean;
  setIsAddingCustomBlock: React.Dispatch<React.SetStateAction<boolean>>;
  newCustomBlockName: string;
  setNewCustomBlockName: (v: string) => void;
  onConfirmAddCustomBlock: (targetProjId: number, onSelectBlock?: (blk: string) => void) => void;
  onAddUnit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const DeveloperSingleUnitForm: React.FC<DeveloperSingleUnitFormProps> = ({
  projects,
  activeProjectId,
  availableBlocks,
  newUnitForm,
  setNewUnitForm,
  isAddingCustomBlock,
  setIsAddingCustomBlock,
  newCustomBlockName,
  setNewCustomBlockName,
  onConfirmAddCustomBlock,
  onAddUnit,
  onClose
}) => {
  return (
    <form
      onSubmit={onAddUnit}
      className="p-3 bg-[#FAF8F4] text-slate-900 border border-stone-200 rounded-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2 items-end"
    >
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Proje</label>
        <select
          value={newUnitForm.project_id}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, project_id: Number(e.target.value) })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <div className="flex items-center justify-between mb-0.5">
          <label className="block text-[9px] text-slate-600 uppercase font-semibold">Blok Adı</label>
          <button
            type="button"
            onClick={() => setIsAddingCustomBlock((prev) => !prev)}
            title={isAddingCustomBlock ? "Listeden Seç" : "Yeni Blok Ekle"}
            aria-label={isAddingCustomBlock ? "Listeden Seç" : "Yeni Blok Ekle"}
            className="w-6 h-6 rounded bg-white border border-stone-300 text-slate-700 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
          >
            {isAddingCustomBlock ? <List className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          </button>
        </div>
        {isAddingCustomBlock ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={newCustomBlockName}
              onChange={(e) => setNewCustomBlockName(e.target.value)}
              placeholder="Yeni Blok"
              className="flex-1 min-w-0 px-2 py-1.5 bg-white border border-stone-400 rounded-lg text-xs text-slate-900 font-medium"
            />
            <button
              type="button"
              onClick={() =>
                onConfirmAddCustomBlock(
                  Number(newUnitForm.project_id || activeProjectId),
                  (blk) => setNewUnitForm((prev: any) => ({ ...prev, block_name: blk }))
                )
              }
              style={{ backgroundColor: "var(--panel-primary, #101926)" }}
              title="Yeni Blok Ekle"
              aria-label="Yeni Blok Ekle"
              className="w-7 h-7 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <select
            value={newUnitForm.block_name}
            onChange={(e) => {
              if (e.target.value === "__ADD_NEW_BLOCK__") {
                setIsAddingCustomBlock(true);
                return;
              }
              setNewUnitForm({ ...newUnitForm, block_name: e.target.value });
            }}
            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium cursor-pointer"
          >
            {!availableBlocks.includes(newUnitForm.block_name) && newUnitForm.block_name && (
              <option value={newUnitForm.block_name}>{newUnitForm.block_name}</option>
            )}
            {availableBlocks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value="__ADD_NEW_BLOCK__">+ Yeni Blok Ekle...</option>
          </select>
        )}
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Kapı No</label>
        <input
          type="text"
          value={newUnitForm.unit_number}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, unit_number: e.target.value })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-mono font-semibold"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Ünite Tipi</label>
        <input
          type="text"
          list="project-unit-types-list"
          value={newUnitForm.unit_type}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, unit_type: e.target.value })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Kat & Konum</label>
        <input
          type="text"
          value={newUnitForm.floor_level}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, floor_level: e.target.value })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Manzara / Cephe</label>
        <input
          type="text"
          value={newUnitForm.view_direction}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, view_direction: e.target.value })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Brüt / Net m²</label>
        <div className="grid grid-cols-2 gap-1">
          <input
            type="number"
            value={newUnitForm.gross_sqm}
            onChange={(e) => setNewUnitForm({ ...newUnitForm, gross_sqm: Number(e.target.value) })}
            className="w-full px-1.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
          />
          <input
            type="number"
            value={newUnitForm.net_sqm}
            onChange={(e) => setNewUnitForm({ ...newUnitForm, net_sqm: Number(e.target.value) })}
            className="w-full px-1.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-normal"
          />
        </div>
      </div>
      <div>
        <label className="block text-[9px] text-slate-600 uppercase font-semibold mb-0.5">Fiyat (GBP £)</label>
        <input
          type="number"
          value={newUnitForm.price}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, price: Number(e.target.value) })}
          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-semibold"
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="submit"
          title="Ünite Ekle"
          aria-label="Ünite Ekle"
          className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Kapat"
          aria-label="Kapat"
          className="w-8 h-8 bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};

interface DeveloperGroupRevisionFormProps {
  revisingGroup: any;
  setRevisingGroup: React.Dispatch<React.SetStateAction<any | null>>;
  savingUnitRevision: boolean;
  onSaveGroupBulkRevision: (e: React.FormEvent) => void;
}

export const DeveloperGroupRevisionForm: React.FC<DeveloperGroupRevisionFormProps> = ({
  revisingGroup,
  setRevisingGroup,
  savingUnitRevision,
  onSaveGroupBulkRevision
}) => {
  useEffect(() => {
    if (!revisingGroup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRevisingGroup(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revisingGroup, setRevisingGroup]);

  if (!revisingGroup) return null;

  return (
    <div
      onClick={() => setRevisingGroup(null)}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSaveGroupBulkRevision}
        className="w-full max-w-2xl max-h-[90vh] bg-white text-slate-900 rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              style={{ backgroundColor: "var(--panel-primary, #101926)" }}
              className="p-1.5 rounded-lg text-white shrink-0"
            >
              <Edit3 className="w-4 h-4" style={{ color: "var(--panel-accent, #B8924A)" }} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-950 truncate">
                Tip Grubu Toplu Revizyon: {revisingGroup.title}
              </h3>
              <p className="text-[11px] text-slate-500">
                Seçili gruptaki {revisingGroup.unitIds.length} bağımsız bölüm toplu olarak güncellenir; boş bırakılan alanlar mevcut değerini korur.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRevisingGroup(null)}
            title="Kapat"
            aria-label="Kapat"
            className="w-8 h-8 bg-white hover:bg-stone-100 text-slate-600 hover:text-slate-950 border border-stone-200 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Ünite Tipi Adı
              </label>
              <input
                type="text"
                value={revisingGroup.unit_type}
                onChange={(e) => setRevisingGroup({ ...revisingGroup, unit_type: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Blok Adını Değiştir (Opsiyonel)
              </label>
              <input
                type="text"
                placeholder="Değiştirmek için blok adını yazın"
                value={revisingGroup.block_name}
                onChange={(e) => setRevisingGroup({ ...revisingGroup, block_name: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Manzara / Cephe Değiştir (Opsiyonel)
              </label>
              <input
                type="text"
                placeholder="Örn: Tam Deniz & Havuz"
                value={revisingGroup.view_direction}
                onChange={(e) =>
                  setRevisingGroup({ ...revisingGroup, view_direction: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Sabit Liste Fiyatı Ata (GBP £)
              </label>
              <input
                type="number"
                placeholder="Boş bırakılırsa mevcut fiyatlar korunur"
                value={revisingGroup.price}
                onChange={(e) => setRevisingGroup({ ...revisingGroup, price: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-950 font-mono font-semibold focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                  Brüt m² (Opsiyonel)
                </label>
                <input
                  type="number"
                  placeholder="Değiştir"
                  value={revisingGroup.gross_sqm || ""}
                  onChange={(e) =>
                    setRevisingGroup({ ...revisingGroup, gross_sqm: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                  Net m² (Opsiyonel)
                </label>
                <input
                  type="number"
                  placeholder="Değiştir"
                  value={revisingGroup.net_sqm || ""}
                  onChange={(e) =>
                    setRevisingGroup({ ...revisingGroup, net_sqm: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-600 uppercase font-semibold mb-1">
                Toplu Satış Statüsü
              </label>
              <select
                value={revisingGroup.status}
                onChange={(e) => setRevisingGroup({ ...revisingGroup, status: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900"
              >
                <option value="">Mevcut Statüleri Koru</option>
                <option value="available">Tümü Müsait</option>
                <option value="negotiation">Tümü Sonuçlanmakta (Sözleşme)</option>
                <option value="optioned">Tümü Opsiyonlu</option>
                <option value="sold">Tümü Satıldı</option>
              </select>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#FAF8F4] border-t border-stone-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRevisingGroup(null)}
            title="İptal"
            aria-label="İptal"
            className="w-8 h-8 bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="submit"
            disabled={savingUnitRevision}
            style={{ backgroundColor: "var(--panel-primary, #101926)" }}
            title={savingUnitRevision ? "Kaydediliyor..." : "Grubu Kaydet"}
            aria-label={savingUnitRevision ? "Kaydediliyor..." : "Grubu Kaydet"}
            className="w-8 h-8 hover:opacity-90 text-white rounded-lg cursor-pointer flex items-center justify-center shadow-xs disabled:opacity-60"
          >
            {savingUnitRevision ? (
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--panel-accent, #B8924A)" }} />
            ) : (
              <Save className="w-4 h-4" style={{ color: "var(--panel-accent, #B8924A)" }} />
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
