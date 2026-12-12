import React from "react";
import { FolderTree, X, Loader2 } from "lucide-react";

interface ProductsBulkCategoryModalProps {
  isOpen: boolean;
  selectedCount: number;
  lang: string;
  bulkCatInput: string;
  setBulkCatInput: (v: string) => void;
  bulkSubCatInput: string;
  setBulkSubCatInput: (v: string) => void;
  bulkCatSubmitting: boolean;
  categories: string[];
  subCategoriesByCategory: Map<string, Set<string>>;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ProductsBulkCategoryModal: React.FC<ProductsBulkCategoryModalProps> = ({
  isOpen,
  selectedCount,
  lang,
  bulkCatInput,
  setBulkCatInput,
  bulkSubCatInput,
  setBulkSubCatInput,
  bulkCatSubmitting,
  categories,
  subCategoriesByCategory,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold">
              {lang === "tr"
                ? `Toplu Kategori Ata (${selectedCount} Ürün)`
                : `Bulk Assign Category (${selectedCount})`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-300 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-4 space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {lang === "tr" ? "Ana Kategori" : "Main Category"}
            </label>
            <input
              type="text"
              list="bulk-category-suggestions"
              value={bulkCatInput}
              onChange={(e) => {
                setBulkCatInput(e.target.value);
                setBulkSubCatInput("");
              }}
              placeholder={
                lang === "tr"
                  ? "Mevcut seçin veya yeni yazın (boş = kategorisiz)"
                  : "Pick existing or type new"
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:border-indigo-500"
            />
            <datalist id="bulk-category-suggestions">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {lang === "tr" ? "Alt Kategori (Opsiyonel)" : "Sub-category (Optional)"}
            </label>
            <input
              type="text"
              list="bulk-subcategory-suggestions"
              value={bulkSubCatInput}
              onChange={(e) => setBulkSubCatInput(e.target.value)}
              placeholder={lang === "tr" ? "Alt kategori seçin veya yazın" : "Sub-category"}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:border-indigo-500"
            />
            <datalist id="bulk-subcategory-suggestions">
              {Array.from(subCategoriesByCategory.get(bulkCatInput.trim()) || []).map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
            >
              {lang === "tr" ? "İptal" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={bulkCatSubmitting}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {bulkCatSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{lang === "tr" ? "Uygula" : "Apply"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
