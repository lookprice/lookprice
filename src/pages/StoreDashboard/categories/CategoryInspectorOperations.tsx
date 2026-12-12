import React from "react";
import { AlertTriangle, ArrowRightLeft, GitMerge, Plus, Trash2 } from "lucide-react";
import {
  ActiveOperationType,
  CategoryMainNode,
  DeleteCategoryMode,
  SelectionTarget,
} from "./categoriesTypesAndHelpers";

interface CategoryInspectorOperationsProps {
  isTr: boolean;
  isCafe: boolean;
  isBusyAction: boolean;
  savingTree: boolean;
  selectedTarget: Exclude<SelectionTarget, { type: "uncategorized" }>;
  targetTitle: string;
  targetProductCount: number;
  categoriesTree: CategoryMainNode[];
  activeOperation: ActiveOperationType;
  onChangeActiveOperation: (op: ActiveOperationType) => void;
  opTargetCat: string;
  onChangeOpTargetCat: (val: string) => void;
  opTargetSub: string;
  onChangeOpTargetSub: (val: string) => void;
  opNewName: string;
  onChangeOpNewName: (val: string) => void;
  deleteMode: DeleteCategoryMode;
  onChangeDeleteMode: (mode: DeleteCategoryMode) => void;
  newSubName: string;
  onChangeNewSubName: (val: string) => void;
  onCreateSubCategory: (e?: React.FormEvent) => void;
  onExecuteMove: () => void;
  onExecuteMerge: () => void;
  onExecuteDelete: () => void;
  assignPickerSearch: string;
  onChangeAssignPickerSearch: (val: string) => void;
  assignPickerIds: number[];
  onChangeAssignPickerIds: React.Dispatch<React.SetStateAction<number[]>>;
  assignPickerCandidates: any[];
  onAssignPickerSubmit: () => void;
}

export const CategoryInspectorOperations: React.FC<CategoryInspectorOperationsProps> = ({
  isTr,
  isCafe,
  isBusyAction,
  savingTree,
  selectedTarget,
  targetTitle,
  targetProductCount,
  categoriesTree,
  activeOperation,
  onChangeActiveOperation,
  opTargetCat,
  onChangeOpTargetCat,
  opTargetSub,
  onChangeOpTargetSub,
  opNewName,
  onChangeOpNewName,
  deleteMode,
  onChangeDeleteMode,
  newSubName,
  onChangeNewSubName,
  onCreateSubCategory,
  onExecuteMove,
  onExecuteMerge,
  onExecuteDelete,
  assignPickerSearch,
  onChangeAssignPickerSearch,
  assignPickerIds,
  onChangeAssignPickerIds,
  assignPickerCandidates,
  onAssignPickerSubmit,
}) => {
  return (
    <>
      {/* Row 3: Structural Operations Bar + Add Subcategory */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onChangeActiveOperation(activeOperation === "assign_products" ? null : "assign_products");
              onChangeAssignPickerIds([]);
              onChangeAssignPickerSearch("");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
              activeOperation === "assign_products"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isTr ? "Ürün Ekle / Ata" : "Assign Products"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeActiveOperation(activeOperation === "move" ? null : "move");
              onChangeOpTargetCat("");
              onChangeOpNewName("");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
              activeOperation === "move"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>
              {selectedTarget.type === "sub"
                ? isTr
                  ? "Yerini Değiştir / Yükselt"
                  : "Move / Promote"
                : isTr
                ? "Alt Kategoriye Taşı"
                : "Demote"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeActiveOperation(activeOperation === "merge" ? null : "merge");
              onChangeOpTargetCat("");
              onChangeOpTargetSub("");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
              activeOperation === "merge"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <GitMerge className="w-3.5 h-3.5" />
            <span>{isTr ? "Birleştir" : "Merge"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeActiveOperation(activeOperation === "delete" ? null : "delete");
              onChangeOpTargetCat("");
              onChangeOpTargetSub("");
              onChangeDeleteMode(targetProductCount > 0 ? "migrate" : "clear");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
              activeOperation === "delete"
                ? "bg-rose-600 text-white border-rose-600"
                : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isTr ? "Sil" : "Delete"}</span>
          </button>
        </div>

        {/* Add Subcategory inline when a Main Category is selected */}
        {selectedTarget.type === "main" && (
          <form onSubmit={onCreateSubCategory} className="flex items-center gap-1">
            <input
              type="text"
              value={newSubName}
              onChange={(e) => onChangeNewSubName(e.target.value)}
              placeholder={isTr ? "+ Yeni alt kategori..." : "+ New sub-category..."}
              className="w-40 px-2.5 py-1 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!newSubName.trim() || savingTree}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              {isTr ? "Alt Ekle" : "Add Sub"}
            </button>
          </form>
        )}
      </div>

      {/* Inline Operation Panels */}
      {activeOperation === "move" && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
            {selectedTarget.type === "sub"
              ? isTr
                ? `"${selectedTarget.subCategory}" Alt Kategorisinin Yerini Değiştir`
                : `Move "${selectedTarget.subCategory}"`
              : isTr
              ? `"${selectedTarget.category}" Kategorisini Başka Kategorinin Altına Taşı`
              : `Move "${selectedTarget.category}" under another category`}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isTr ? "Hedef Ana Kategori" : "Target Main Category"}
              </label>
              <select
                value={opTargetCat}
                onChange={(e) => onChangeOpTargetCat(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="">{isTr ? "Seçiniz..." : "Select..."}</option>
                {selectedTarget.type === "sub" && (
                  <option value="__promote__">
                    ↑ {isTr ? "Ana Kategoriye Yükselt (Üst Seviye)" : "Promote to Main Category"}
                  </option>
                )}
                {categoriesTree
                  .filter((c) => c.name !== selectedTarget.category)
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            {(opTargetCat === "__promote__" || selectedTarget.type === "main") && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {isTr ? "Yeni Konumdaki Adı (Opsiyonel)" : "New Name (Optional)"}
                </label>
                <input
                  type="text"
                  value={opNewName}
                  onChange={(e) => onChangeOpNewName(e.target.value)}
                  placeholder={
                    selectedTarget.type === "sub" ? selectedTarget.subCategory : selectedTarget.category
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusyAction || !opTargetCat}
                onClick={onExecuteMove}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {isTr ? "Taşı" : "Move"}
              </button>
              <button
                type="button"
                onClick={() => onChangeActiveOperation(null)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isTr ? "İptal" : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeOperation === "merge" && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <GitMerge className="w-3.5 h-3.5 text-indigo-600" />
            {isTr
              ? `"${targetTitle}" Kategorisindeki Tüm Ürünleri Hedef Kategoriyle Birleştir`
              : `Merge "${targetTitle}" into Target Category`}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isTr ? "Hedef Ana Kategori" : "Target Main Category"}
              </label>
              <select
                value={opTargetCat}
                onChange={(e) => {
                  onChangeOpTargetCat(e.target.value);
                  onChangeOpTargetSub("");
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="">{isTr ? "Seçiniz..." : "Select..."}</option>
                {categoriesTree
                  .filter((c) => selectedTarget.type === "sub" || c.name !== selectedTarget.category)
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isTr ? "Hedef Alt Kategori (Opsiyonel)" : "Target Sub-Category (Optional)"}
              </label>
              <input
                type="text"
                value={opTargetSub}
                onChange={(e) => onChangeOpTargetSub(e.target.value)}
                list="merge-sub-options"
                placeholder={isTr ? "Mevcut alt kategorileri koru" : "Keep or enter sub-category"}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              />
              <datalist id="merge-sub-options">
                {(categoriesTree.find((c) => c.name === opTargetCat)?.sub_categories || []).map((s) => (
                  <option key={s.name} value={s.name} />
                ))}
              </datalist>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusyAction || !opTargetCat}
                onClick={onExecuteMerge}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {isTr ? "Birleştir" : "Merge"}
              </button>
              <button
                type="button"
                onClick={() => onChangeActiveOperation(null)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isTr ? "İptal" : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeOperation === "delete" && (
        <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg space-y-2.5">
          <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            {isTr
              ? `"${targetTitle}" Silme İşlemi (${targetProductCount} ürün içeriyor)`
              : `Delete "${targetTitle}" (${targetProductCount} products)`}
          </div>

          {targetProductCount > 0 && (
            <div className="space-y-2 text-xs text-slate-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="deleteCatMode"
                  checked={deleteMode === "migrate"}
                  onChange={() => onChangeDeleteMode("migrate")}
                />
                <span className="font-medium">
                  {isTr ? "Ürünleri başka bir kategoriye taşı ve sil" : "Move products to another category & delete"}
                </span>
              </label>

              {deleteMode === "migrate" && (
                <div className="pl-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={opTargetCat}
                    onChange={(e) => onChangeOpTargetCat(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="">{isTr ? "Hedef Ana Kategori Seçin..." : "Select Target Category..."}</option>
                    {categoriesTree
                      .filter((c) => selectedTarget.type === "sub" || c.name !== selectedTarget.category)
                      .map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    value={opTargetSub}
                    onChange={(e) => onChangeOpTargetSub(e.target.value)}
                    placeholder={isTr ? "Hedef Alt Kategori (Opsiyonel)" : "Target Sub-Category"}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="deleteCatMode"
                  checked={deleteMode === "clear"}
                  onChange={() => onChangeDeleteMode("clear")}
                />
                <span className="font-medium">
                  {selectedTarget.type === "sub"
                    ? isTr
                      ? "Alt kategoriyi ürünlerden temizle ve sil (ana kategori kalır)"
                      : "Clear sub-category from products & delete"
                    : isTr
                    ? "Ürünleri kategorisiz bırak ve kategoriyi sil"
                    : "Leave products uncategorized & delete"}
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="deleteCatMode"
                  checked={deleteMode === "hide_products"}
                  onChange={() => onChangeDeleteMode("hide_products")}
                />
                <span className="font-medium text-rose-800">
                  {isTr
                    ? isCafe
                      ? "Ürünleri menüde pasife al (kapat) ve kategoriyi sil"
                      : "Ürünleri vitrinde pasife al (kapat) ve kategoriyi sil"
                    : "Hide products from showcase & delete category"}
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isBusyAction || (deleteMode === "migrate" && !opTargetCat && targetProductCount > 0)}
              onClick={onExecuteDelete}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              {isTr ? "Onayla ve Sil" : "Confirm Delete"}
            </button>
            <button
              type="button"
              onClick={() => onChangeActiveOperation(null)}
              className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
            >
              {isTr ? "Vazgeç" : "Cancel"}
            </button>
          </div>
        </div>
      )}

      {activeOperation === "assign_products" && (
        <div className="p-3 bg-indigo-50/50 border border-indigo-200 rounded-lg space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-indigo-950">
              {isTr
                ? `"${targetTitle}" Kategorisine Ürün Ekle / Ata`
                : `Assign Products to "${targetTitle}"`}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={assignPickerIds.length === 0 || isBusyAction}
                onClick={onAssignPickerSubmit}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {isTr ? `Seçilileri Ata (${assignPickerIds.length})` : `Assign (${assignPickerIds.length})`}
              </button>
              <button
                type="button"
                onClick={() => onChangeActiveOperation(null)}
                className="px-2 py-1 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isTr ? "Kapat" : "Close"}
              </button>
            </div>
          </div>

          <input
            type="text"
            value={assignPickerSearch}
            onChange={(e) => onChangeAssignPickerSearch(e.target.value)}
            placeholder={isTr ? "Eklenecek ürün adı veya barkod ara..." : "Search products to assign..."}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
          />

          <div className="max-h-44 overflow-y-auto bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {assignPickerCandidates.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                {isTr ? "Eklenecek başka ürün bulunamadı." : "No matching products found."}
              </div>
            ) : (
              assignPickerCandidates.map((p) => {
                const checked = assignPickerIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          onChangeAssignPickerIds((prev) =>
                            prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          )
                        }
                      />
                      <span className="truncate font-medium text-slate-900">{p.name}</span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">{p.barcode || "-"}</span>
                    </div>
                    <span className="text-[10.5px] text-slate-500 shrink-0 truncate max-w-[140px]">
                      {p.category || (isTr ? "Kategorisiz" : "None")}
                      {p.sub_category ? ` › ${p.sub_category}` : ""}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </>
  );
};
