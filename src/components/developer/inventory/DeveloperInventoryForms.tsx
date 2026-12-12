import React from "react";
import { Loader2, Sparkles, X } from "lucide-react";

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
      className="p-3 bg-slate-50 text-slate-900 rounded-xl border border-slate-300 space-y-2.5"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
        <div>
          <span className="text-xs font-semibold text-indigo-950">
            {activeProjectDetail?.name} — Otomatik Blok, Kat & Kapı No Serisi Üretici
          </span>
          <p className="text-[10px] text-slate-600">
            Blok, kat aralığı, kat başına kapı adedi ve kat/köşe şerefiye kurallarını girerek tüm bağımsız bölümleri tek tıkla oluşturun.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-500 hover:text-slate-950 text-xs font-medium flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Kapat</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">Proje</label>
          <select
            value={batchForm.project_id}
            onChange={(e) => setBatchForm({ ...batchForm, project_id: Number(e.target.value) })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-[9px] text-slate-700 uppercase font-medium">
              Blok Adı
            </label>
            <button
              type="button"
              onClick={() => setIsAddingCustomBlock((prev) => !prev)}
              className="text-[9px] font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              {isAddingCustomBlock ? "Listeden Seç" : "+ Yeni Blok Ekle"}
            </button>
          </div>
          {isAddingCustomBlock ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newCustomBlockName}
                onChange={(e) => setNewCustomBlockName(e.target.value)}
                placeholder="Yeni Blok (Örn: D Blok)"
                className="flex-1 min-w-0 px-2 py-1 bg-white border border-indigo-400 rounded text-xs text-slate-900 font-medium"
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
                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-medium cursor-pointer shrink-0"
              >
                Ekle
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
              className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium cursor-pointer"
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
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Kapı No Öneki (C-101)
          </label>
          <input
            type="text"
            value={batchForm.door_prefix}
            onChange={(e) => setBatchForm({ ...batchForm, door_prefix: e.target.value })}
            placeholder="C"
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-indigo-700 font-mono font-semibold"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">Ünite Tipi</label>
          <input
            type="text"
            list="project-unit-types-list"
            value={batchForm.unit_type}
            onChange={(e) => setBatchForm({ ...batchForm, unit_type: e.target.value })}
            placeholder="1+1 Loft Penthouse"
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
          />
          <datalist id="project-unit-types-list">
            {availableUnitTypes.map((ut) => (
              <option key={ut} value={ut} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Kat Aralığı (Başlangıç - Bitiş)
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={30}
              value={batchForm.start_floor}
              onChange={(e) => setBatchForm({ ...batchForm, start_floor: Number(e.target.value) })}
              className="w-14 px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
              title="Başlangıç Katı (0 = Zemin)"
            />
            <span className="text-slate-500">-</span>
            <input
              type="number"
              min={0}
              max={30}
              value={batchForm.end_floor}
              onChange={(e) => setBatchForm({ ...batchForm, end_floor: Number(e.target.value) })}
              className="w-14 px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
              title="Bitiş Katı"
            />
          </div>
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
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
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-950 font-semibold"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 items-end">
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Brüt / Net / Teras m²
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={batchForm.gross_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, gross_sqm: Number(e.target.value) })}
              className="w-14 px-1.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
              title="Brüt m²"
            />
            <input
              type="number"
              value={batchForm.net_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, net_sqm: Number(e.target.value) })}
              className="w-14 px-1.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
              title="Net m²"
            />
            <input
              type="number"
              value={batchForm.terrace_sqm}
              onChange={(e) => setBatchForm({ ...batchForm, terrace_sqm: Number(e.target.value) })}
              className="w-12 px-1.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
              title="Teras m²"
            />
          </div>
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Baz Fiyat (GBP £)
          </label>
          <input
            type="number"
            value={batchForm.base_price}
            onChange={(e) => setBatchForm({ ...batchForm, base_price: Number(e.target.value) })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-950 font-semibold"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Kat Şerefiye Artışı (+£/Kat)
          </label>
          <input
            type="number"
            value={batchForm.floor_price_increment}
            onChange={(e) =>
              setBatchForm({ ...batchForm, floor_price_increment: Number(e.target.value) })
            }
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-emerald-700 font-medium"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Köşe Cephe Farkı (+£)
          </label>
          <input
            type="number"
            value={batchForm.corner_price_bonus}
            onChange={(e) =>
              setBatchForm({ ...batchForm, corner_price_bonus: Number(e.target.value) })
            }
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>

        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Manzara & Konum Değişkeni
          </label>
          <input
            type="text"
            value={batchForm.view_direction}
            onChange={(e) => setBatchForm({ ...batchForm, view_direction: e.target.value })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={generatingBatch}
            className="w-full py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
          >
            {generatingBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {Math.max(1, batchForm.end_floor - batchForm.start_floor + 1) *
                Math.max(1, batchForm.units_per_floor)}{" "}
              Ünite Üret
            </span>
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
      className="p-2.5 bg-slate-50 text-slate-900 border border-slate-300 rounded-xl grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2 items-end"
    >
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Proje</label>
        <select
          value={newUnitForm.project_id}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, project_id: Number(e.target.value) })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="block text-[9px] text-slate-700 uppercase font-medium">Blok Adı</label>
          <button
            type="button"
            onClick={() => setIsAddingCustomBlock((prev) => !prev)}
            className="text-[9px] font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            {isAddingCustomBlock ? "Seç" : "+ Ekle"}
          </button>
        </div>
        {isAddingCustomBlock ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={newCustomBlockName}
              onChange={(e) => setNewCustomBlockName(e.target.value)}
              placeholder="Yeni Blok"
              className="flex-1 min-w-0 px-2 py-1 bg-white border border-indigo-400 rounded text-xs text-slate-900 font-medium"
            />
            <button
              type="button"
              onClick={() =>
                onConfirmAddCustomBlock(
                  Number(newUnitForm.project_id || activeProjectId),
                  (blk) => setNewUnitForm((prev: any) => ({ ...prev, block_name: blk }))
                )
              }
              className="px-1.5 py-1 bg-indigo-600 text-white rounded text-[10px] font-medium cursor-pointer"
            >
              Ekle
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
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium cursor-pointer"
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
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Kapı No</label>
        <input
          type="text"
          value={newUnitForm.unit_number}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, unit_number: e.target.value })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-indigo-700 font-mono font-semibold"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Ünite Tipi</label>
        <input
          type="text"
          list="project-unit-types-list"
          value={newUnitForm.unit_type}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, unit_type: e.target.value })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Kat & Konum</label>
        <input
          type="text"
          value={newUnitForm.floor_level}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, floor_level: e.target.value })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Manzara / Cephe</label>
        <input
          type="text"
          value={newUnitForm.view_direction}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, view_direction: e.target.value })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
        />
      </div>
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Brüt / Net m²</label>
        <div className="flex gap-1">
          <input
            type="number"
            value={newUnitForm.gross_sqm}
            onChange={(e) => setNewUnitForm({ ...newUnitForm, gross_sqm: Number(e.target.value) })}
            className="w-14 px-1.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
          <input
            type="number"
            value={newUnitForm.net_sqm}
            onChange={(e) => setNewUnitForm({ ...newUnitForm, net_sqm: Number(e.target.value) })}
            className="w-14 px-1.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>
      </div>
      <div>
        <label className="block text-[9px] text-slate-700 uppercase font-medium">Fiyat (GBP £)</label>
        <input
          type="number"
          value={newUnitForm.price}
          onChange={(e) => setNewUnitForm({ ...newUnitForm, price: Number(e.target.value) })}
          className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-950 font-semibold"
        />
      </div>
      <div className="flex gap-1">
        <button
          type="submit"
          className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          Ekle
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-xs font-medium flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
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
  return (
    <form
      onSubmit={onSaveGroupBulkRevision}
      className="p-3 bg-amber-50/80 text-slate-900 rounded-xl border border-amber-300 space-y-2.5"
    >
      <div className="flex items-center justify-between border-b border-amber-200 pb-1.5">
        <span className="text-xs font-semibold text-amber-950">
          Toplu Grup Revizyonu: {revisingGroup.title} ({revisingGroup.unitIds.length} Bağımsız Bölüm)
        </span>
        <button
          type="button"
          onClick={() => setRevisingGroup(null)}
          className="text-slate-600 hover:text-slate-950 text-xs font-medium flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Kapat</span>
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-end">
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Blok Adını Değiştir
          </label>
          <input
            type="text"
            placeholder="Değiştirmek için yazın"
            value={revisingGroup.block_name}
            onChange={(e) => setRevisingGroup({ ...revisingGroup, block_name: e.target.value })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Ünite Tipini Değiştir
          </label>
          <input
            type="text"
            value={revisingGroup.unit_type}
            onChange={(e) => setRevisingGroup({ ...revisingGroup, unit_type: e.target.value })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Manzara / Cephe Değiştir
          </label>
          <input
            type="text"
            placeholder="Örn: Tam Deniz & Havuz"
            value={revisingGroup.view_direction}
            onChange={(e) =>
              setRevisingGroup({ ...revisingGroup, view_direction: e.target.value })
            }
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-normal"
          />
        </div>
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Sabit Fiyat Ata (GBP £)
          </label>
          <input
            type="number"
            placeholder="Boş bırakılırsa değişmez"
            value={revisingGroup.price}
            onChange={(e) => setRevisingGroup({ ...revisingGroup, price: e.target.value })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-950 font-semibold"
          />
        </div>
        <div>
          <label className="block text-[9px] text-slate-700 uppercase font-medium">
            Toplu Statü Ata
          </label>
          <select
            value={revisingGroup.status}
            onChange={(e) => setRevisingGroup({ ...revisingGroup, status: e.target.value })}
            className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 font-medium"
          >
            <option value="">Mevcut Statüleri Koru</option>
            <option value="available">Tümü Müsait</option>
            <option value="negotiation">Tümü Sonuçlanmakta (Sözleşme)</option>
            <option value="optioned">Tümü Opsiyonlu</option>
            <option value="sold">Tümü Satıldı</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={savingUnitRevision}
          className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          Grubu Revize Et & Drive'a İşle
        </button>
      </div>
    </form>
  );
};
