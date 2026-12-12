import React, { useState, useMemo } from "react";
import {
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  StoreFacetSummary,
  ShopFilterState,
  countActiveFilters,
  createEmptyFilterState,
} from "../../../utils/shopFacetEngine";

// ============================================================================
// COLLAPSIBLE ACCESSIBLE FILTER BAR (USED ACROSS ALL SHOPLP THEMES)
// ============================================================================

export const ShopInlineFilterBar: React.FC<{
  facets: StoreFacetSummary;
  filterState: ShopFilterState;
  onChangeFilter: (next: ShopFilterState) => void;
  onOpenFullDrawer?: () => void;
  lang: string;
  accentColor?: string;
  totalCount?: number;
}> = ({
  facets,
  filterState,
  onChangeFilter,
  onOpenFullDrawer,
  lang,
  accentColor = "#0f172a",
  totalCount,
}) => {
  const isTr = lang === "tr";
  const [isExpanded, setIsExpanded] = useState(true);
  const activeCount = countActiveFilters(filterState);

  const setSingleOrClear = (val: string): string[] =>
    !val || val === "all" ? [] : [val];

  const quickStatusValue = useMemo(() => {
    if (filterState.inStockOnly) return "in_stock";
    if (filterState.onSaleOnly) return "on_sale";
    if (filterState.bestsellerOnly) return "bestseller";
    return "all";
  }, [filterState.inStockOnly, filterState.onSaleOnly, filterState.bestsellerOnly]);

  const handleQuickStatusChange = (val: string) => {
    if (val === "in_stock") {
      onChangeFilter({ ...filterState, inStockOnly: true, onSaleOnly: false, bestsellerOnly: false });
    } else if (val === "on_sale") {
      onChangeFilter({ ...filterState, inStockOnly: false, onSaleOnly: true, bestsellerOnly: false });
    } else if (val === "bestseller") {
      onChangeFilter({ ...filterState, inStockOnly: false, onSaleOnly: false, bestsellerOnly: true });
    } else {
      onChangeFilter({ ...filterState, inStockOnly: false, onSaleOnly: false, bestsellerOnly: false });
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 shadow-2xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
          <span>{isTr ? "Hızlı Filtrele & Sırala" : "Quick Filter & Sort"}</span>
          {activeCount > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-md text-[10px] font-black text-white tabular-nums"
              style={{ backgroundColor: accentColor }}
            >
              {activeCount}
            </span>
          )}
          {typeof totalCount === "number" && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              ({totalCount} {isTr ? "ürün" : "items"})
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChangeFilter(createEmptyFilterState())}
              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              {isTr ? "Filtreleri Temizle" : "Clear"}
            </button>
          )}
          {onOpenFullDrawer && (
            <button
              type="button"
              onClick={onOpenFullDrawer}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isTr ? "Tüm Filtreler" : "All Filters"}</span>
            </button>
          )}
        </div>
      </div>

      {isExpanded && (() => {
        const selectedMainCat = filterState.categories[0] || "";
        const scopedSubCategories = selectedMainCat
          ? (facets.subCategoriesByCategory[selectedMainCat] || [])
          : [];
        const hasScopedSubs = Boolean(selectedMainCat && scopedSubCategories.length > 0);
        const hasScopedBrands = facets.brands.length > 0;
        const colCount = 3 + (hasScopedSubs ? 1 : 0) + (hasScopedBrands ? 1 : 0);
        const lgColsClass =
          colCount >= 5 ? "lg:grid-cols-5" : colCount === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
        return (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${lgColsClass} gap-2 pt-1`}>
          {/* Category Select */}
          <select
            aria-label={isTr ? "Kategori" : "Category"}
            value={selectedMainCat || "all"}
            onChange={(e) =>
              onChangeFilter({
                ...filterState,
                categories: setSingleOrClear(e.target.value),
                subCategories: [],
              })
            }
            className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
          >
            <option value="all">{isTr ? "Kategori: Tümü (Varsayılan)" : "Category: All (Default)"}</option>
            {facets.categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label} ({c.count})
              </option>
            ))}
          </select>

          {/* Subcategory Select (Only shown when a main category with subcategories is selected) */}
          {hasScopedSubs && (
            <select
              aria-label={isTr ? "Alt Kategori" : "Subcategory"}
              value={filterState.subCategories[0] || "all"}
              onChange={(e) =>
                onChangeFilter({
                  ...filterState,
                  subCategories: setSingleOrClear(e.target.value),
                })
              }
              className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">{isTr ? "Alt Kategori: Tümü (Varsayılan)" : "Subcategory: All (Default)"}</option>
              {scopedSubCategories.map((sub) => (
                <option key={sub.value} value={sub.value}>
                  {sub.label} ({sub.count})
                </option>
              ))}
            </select>
          )}

          {/* Brand Select (Scoped to selected category / subcategory) */}
          {hasScopedBrands && (
            <select
              aria-label={isTr ? "Marka" : "Brand"}
              value={filterState.brands[0] || "all"}
              onChange={(e) =>
                onChangeFilter({
                  ...filterState,
                  brands: setSingleOrClear(e.target.value),
                })
              }
              className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">{isTr ? "Marka: Tümü (Varsayılan)" : "Brand: All (Default)"}</option>
              {facets.brands.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label} ({b.count})
                </option>
              ))}
            </select>
          )}

          {/* Availability / Deal Select */}
          <select
            aria-label={isTr ? "Durum" : "Status"}
            value={quickStatusValue}
            onChange={(e) => handleQuickStatusChange(e.target.value)}
            className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
          >
            <option value="all">{isTr ? "Durum: Tümü (Varsayılan)" : "Status: All (Default)"}</option>
            <option value="in_stock">{isTr ? `Stokta Olanlar (${facets.inStockCount})` : `In Stock (${facets.inStockCount})`}</option>
            {facets.onSaleCount > 0 && (
              <option value="on_sale">{isTr ? `İndirimdekiler (${facets.onSaleCount})` : `On Sale (${facets.onSaleCount})`}</option>
            )}
            {facets.bestsellerCount > 0 && (
              <option value="bestseller">{isTr ? `Çok Satanlar (${facets.bestsellerCount})` : `Bestsellers (${facets.bestsellerCount})`}</option>
            )}
          </select>

          {/* Sort Select */}
          <select
            aria-label={isTr ? "Sıralama" : "Sort"}
            value={filterState.sortBy || "default"}
            onChange={(e) => onChangeFilter({ ...filterState, sortBy: e.target.value as any })}
            className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
          >
            <option value="default">{isTr ? "Sıralama: Önerilen (Varsayılan)" : "Sort: Recommended (Default)"}</option>
            <option value="bestseller">{isTr ? "Sıralama: Çok Satanlar" : "Sort: Bestsellers"}</option>
            <option value="priceAsc">{isTr ? "Sıralama: En Düşük Fiyat" : "Sort: Price Low-High"}</option>
            <option value="priceDesc">{isTr ? "Sıralama: En Yüksek Fiyat" : "Sort: Price High-Low"}</option>
            <option value="discountDesc">{isTr ? "Sıralama: En Yüksek İndirim" : "Sort: Biggest Discount"}</option>
            <option value="newest">{isTr ? "Sıralama: En Yeniler" : "Sort: Newest"}</option>
          </select>
        </div>
        );
      })()}
    </div>
  );
};
