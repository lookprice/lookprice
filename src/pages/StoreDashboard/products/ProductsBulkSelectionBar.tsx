import React from "react";
import { Globe, EyeOff, FolderTree, CheckSquare, X, Loader2 } from "lucide-react";

interface ProductsBulkSelectionBarProps {
  selectedIds: number[];
  filteredProducts: any[];
  lang: string;
  isCafe: boolean;
  hasShowcaseVisibility: boolean;
  isBulkVitrinLoading: boolean;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onBulkWebSale: (isWebSale: boolean) => void;
  onOpenBulkCategoryModal: () => void;
}

export const ProductsBulkSelectionBar: React.FC<ProductsBulkSelectionBarProps> = ({
  selectedIds,
  filteredProducts,
  lang,
  isCafe,
  hasShowcaseVisibility,
  isBulkVitrinLoading,
  onSelectAllFiltered,
  onClearSelection,
  onBulkWebSale,
  onOpenBulkCategoryModal,
}) => {
  return (
    <div className="my-2 px-3 py-2 bg-slate-900 text-white rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
          <span className="font-mono tabular-nums">{selectedIds.length}</span>
          <span>{lang === "tr" ? "ürün seçildi" : "selected"}</span>
        </span>

        {filteredProducts.length > selectedIds.length && (
          <button
            type="button"
            onClick={onSelectAllFiltered}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
          >
            {lang === "tr"
              ? `Filtrelenen Tümünü Seç (${filteredProducts.length})`
              : `Select All Filtered (${filteredProducts.length})`}
          </button>
        )}

        <button
          type="button"
          onClick={onClearSelection}
          className="px-2 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-[11px] font-medium cursor-pointer transition-colors flex items-center gap-1"
        >
          <X className="w-3 h-3" />
          <span>{lang === "tr" ? "Seçimi Temizle" : "Clear"}</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {hasShowcaseVisibility && (
          <>
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkWebSale(true)}
              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Globe className="w-3 h-3" />
              )}
              <span>
                {lang === "tr"
                  ? isCafe
                    ? "Menüde Yayınla (Aktif)"
                    : "Vitrinde Yayınla (Aktif)"
                  : "Publish to Web"}
              </span>
            </button>
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkWebSale(false)}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              <span>
                {lang === "tr"
                  ? isCafe
                    ? "Menüden Kaldır (Pasif)"
                    : "Vitrinden Kaldır (Pasif)"
                  : "Hide from Web"}
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onOpenBulkCategoryModal}
          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
        >
          <FolderTree className="w-3 h-3" />
          <span>{lang === "tr" ? "Kategori Ata" : "Assign Category"}</span>
        </button>
      </div>
    </div>
  );
};
