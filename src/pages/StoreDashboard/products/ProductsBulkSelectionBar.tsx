import React from "react";
import { Globe, EyeOff, FolderTree, CheckSquare, X, Loader2, UtensilsCrossed, Package, Boxes, QrCode } from "lucide-react";

interface ProductsBulkSelectionBarProps {
  selectedIds: number[];
  filteredProducts: any[];
  lang: string;
  isCafe: boolean;
  hasShowcaseVisibility: boolean;
  isBulkVitrinLoading: boolean;
  isBulkTypeLoading?: boolean;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onBulkDigitalMenu?: (isDigitalMenu: boolean) => void;
  onBulkWebSale: (isWebSale: boolean) => void;
  onBulkProductType?: (productType: "menu_item" | "product" | "raw_material" | "service") => void;
  onOpenBulkCategoryModal: () => void;
}

export const ProductsBulkSelectionBar: React.FC<ProductsBulkSelectionBarProps> = ({
  selectedIds,
  filteredProducts,
  lang,
  isCafe,
  hasShowcaseVisibility,
  isBulkVitrinLoading,
  isBulkTypeLoading = false,
  onSelectAllFiltered,
  onClearSelection,
  onBulkDigitalMenu,
  onBulkWebSale,
  onBulkProductType,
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
        {isCafe && onBulkProductType && (
          <div className="flex items-center gap-1 pr-1.5 mr-0.5 border-r border-slate-700">
            <button
              type="button"
              disabled={isBulkTypeLoading}
              onClick={() => onBulkProductType("menu_item")}
              className="px-2 py-1 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              title={
                lang === "tr"
                  ? "Seçilenleri kendi üretimi stoksuz menü kalemi yap (0 stok filtresine takılmaz)"
                  : "Convert to stockless house-made menu item"
              }
            >
              {isBulkTypeLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <UtensilsCrossed className="w-3 h-3" />
              )}
              <span>{lang === "tr" ? "Menü Yap (Stoksuz)" : "Set Menu Item"}</span>
            </button>
            <button
              type="button"
              disabled={isBulkTypeLoading}
              onClick={() => onBulkProductType("product")}
              className="px-2 py-1 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              title={
                lang === "tr"
                  ? "Seçilenleri dışarıdan alınan stok takipli hazır ürün yap (örn: Pepsi 330cc)"
                  : "Convert to stock-tracked ready product"
              }
            >
              {isBulkTypeLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Package className="w-3 h-3" />
              )}
              <span>{lang === "tr" ? "Stoklu Ürün Yap" : "Set Tracked"}</span>
            </button>
            <button
              type="button"
              disabled={isBulkTypeLoading}
              onClick={() => onBulkProductType("raw_material")}
              className="px-2 py-1 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              title={
                lang === "tr"
                  ? "Seçilenleri hammadde yap (stoğu tutulur, menü ve POS'tan gizlenir)"
                  : "Convert to raw material (hidden from menu & POS)"
              }
            >
              {isBulkTypeLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Boxes className="w-3 h-3" />
              )}
              <span>{lang === "tr" ? "Hammadde Yap" : "Set Raw Material"}</span>
            </button>
          </div>
        )}

        {isCafe && onBulkDigitalMenu && (
          <div className="flex items-center gap-1 pr-1.5 mr-0.5 border-r border-slate-700">
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkDigitalMenu(true)}
              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <QrCode className="w-3 h-3" />
              )}
              <span>{lang === "tr" ? "QR Menüde Yayınla" : "QR Show"}</span>
            </button>
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkDigitalMenu(false)}
              className="px-2 py-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              <span>{lang === "tr" ? "QR'dan Gizle" : "QR Hide"}</span>
            </button>
          </div>
        )}

        {hasShowcaseVisibility && (
          <>
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkWebSale(true)}
              className={`px-2.5 py-1 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                isCafe ? "bg-indigo-600 hover:bg-indigo-500" : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Globe className="w-3 h-3" />
              )}
              <span>
                {lang === "tr"
                  ? isCafe
                    ? "Web'de Yayınla"
                    : "Vitrinde Yayınla (Aktif)"
                  : "Publish to Web"}
              </span>
            </button>
            <button
              type="button"
              disabled={isBulkVitrinLoading}
              onClick={() => onBulkWebSale(false)}
              className={`px-2.5 py-1 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                isCafe ? "bg-slate-700 hover:bg-slate-600" : "bg-rose-600 hover:bg-rose-500"
              }`}
            >
              {isBulkVitrinLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              <span>
                {lang === "tr"
                  ? isCafe
                    ? "Web'den Kaldır"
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
