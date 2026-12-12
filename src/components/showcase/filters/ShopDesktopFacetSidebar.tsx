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
// DESKTOP PERSISTENT STICKY FACET SIDEBAR (USED BY ALL DESKTOP CATALOGS)
// ============================================================================

interface ShopDesktopFacetSidebarProps {
  facets: StoreFacetSummary;
  filterState: ShopFilterState;
  onChangeFilter: (next: ShopFilterState) => void;
  lang: string;
  accentColor?: string;
  currencySymbol?: string;
}

export const ShopDesktopFacetSidebar: React.FC<ShopDesktopFacetSidebarProps> = ({
  facets,
  filterState,
  onChangeFilter,
  lang,
  accentColor = "#2563eb",
  currencySymbol = "₺",
}) => {
  const isTr = lang === "tr";
  const activeCount = countActiveFilters(filterState);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    sort: true,
    status: true,
    category: true,
    brand: true,
    price: true,
    color: true,
    attrs: true,
  });

  const toggleSec = (k: string) =>
    setOpenSections((prev) => ({ ...prev, [k]: prev[k] === false ? true : !prev[k] }));

  const setSingleOrClear = (val: string): string[] =>
    !val || val === "all" ? [] : [val];

  const handleDynamicChange = (keySlug: string, val: string) => {
    const map = { ...filterState.dynamicAttrs };
    if (!val || val === "all") delete map[keySlug];
    else map[keySlug] = [val];
    onChangeFilter({ ...filterState, dynamicAttrs: map });
  };

  const quickStatusValue = useMemo(() => {
    if (filterState.inStockOnly && filterState.onSaleOnly) return "stock_and_sale";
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
    } else if (val === "stock_and_sale") {
      onChangeFilter({ ...filterState, inStockOnly: true, onSaleOnly: true, bestsellerOnly: false });
    } else {
      onChangeFilter({ ...filterState, inStockOnly: false, onSaleOnly: false, bestsellerOnly: false });
    }
  };

  return (
    <aside className="hidden lg:block w-64 shrink-0 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-2 pb-6 space-y-3.5">
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
          <span>{isTr ? "Filtreler & Sıralama" : "Filters & Sort"}</span>
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChangeFilter(createEmptyFilterState())}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            {isTr ? "Sıfırla" : "Reset"}
          </button>
        )}
      </div>

      {/* 1. Sort Select */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => toggleSec("sort")}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <span>{isTr ? "Sıralama" : "Sort By"}</span>
          {openSections.sort ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {openSections.sort && (
          <select
            value={filterState.sortBy || "default"}
            onChange={(e) => onChangeFilter({ ...filterState, sortBy: e.target.value as any })}
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
          >
            <option value="default">{isTr ? "Önerilen (Varsayılan)" : "Recommended (Default)"}</option>
            <option value="bestseller">{isTr ? "Çok Satanlar" : "Bestsellers"}</option>
            <option value="priceAsc">{isTr ? "En Düşük Fiyat" : "Price: Low to High"}</option>
            <option value="priceDesc">{isTr ? "En Yüksek Fiyat" : "Price: High to Low"}</option>
            <option value="discountDesc">{isTr ? "En Yüksek İndirim" : "Biggest Discount"}</option>
            <option value="newest">{isTr ? "En Yeniler" : "Newest"}</option>
          </select>
        )}
      </div>

      {/* 2. Availability & Deals Select */}
      <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
        <button
          type="button"
          onClick={() => toggleSec("status")}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <span>{isTr ? "Stok & Fırsat" : "Availability"}</span>
          {openSections.status ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {openSections.status && (
          <select
            value={quickStatusValue}
            onChange={(e) => handleQuickStatusChange(e.target.value)}
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
          >
            <option value="all">{isTr ? "Tümü (Varsayılan)" : "All (Default)"}</option>
            <option value="in_stock">{isTr ? `Sadece Stoktakiler (${facets.inStockCount})` : `In Stock (${facets.inStockCount})`}</option>
            {facets.onSaleCount > 0 && (
              <option value="on_sale">{isTr ? `İndirimli Ürünler (${facets.onSaleCount})` : `On Sale (${facets.onSaleCount})`}</option>
            )}
            {facets.bestsellerCount > 0 && (
              <option value="bestseller">{isTr ? `Çok Satanlar (${facets.bestsellerCount})` : `Bestsellers (${facets.bestsellerCount})`}</option>
            )}
          </select>
        )}
      </div>

      {/* 3. Categories & Subcategories Select */}
      {facets.categories.length > 0 && (() => {
        const selectedMainCat = filterState.categories[0] || "";
        const scopedSubCategories = selectedMainCat
          ? (facets.subCategoriesByCategory[selectedMainCat] || [])
          : [];
        return (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
            <button
              type="button"
              onClick={() => toggleSec("category")}
              className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              <span>{isTr ? "Kategoriler" : "Categories"}</span>
              {openSections.category ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {openSections.category && (
              <div className="space-y-2">
                <select
                  value={selectedMainCat || "all"}
                  onChange={(e) =>
                    onChangeFilter({
                      ...filterState,
                      categories: setSingleOrClear(e.target.value),
                      subCategories: [],
                    })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  <option value="all">{isTr ? "Tüm Kategoriler (Varsayılan)" : "All Categories (Default)"}</option>
                  {facets.categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>

                {selectedMainCat && scopedSubCategories.length > 0 && (
                  <select
                    value={filterState.subCategories[0] || "all"}
                    onChange={(e) =>
                      onChangeFilter({
                        ...filterState,
                        subCategories: setSingleOrClear(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                  >
                    <option value="all">{isTr ? "Tüm Alt Kategoriler (Varsayılan)" : "All Subcategories (Default)"}</option>
                    {scopedSubCategories.map((sub) => (
                      <option key={sub.value} value={sub.value}>
                        {sub.label} ({sub.count})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. Brands Select */}
      {facets.brands.length > 0 && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <button
            type="button"
            onClick={() => toggleSec("brand")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <span>{isTr ? "Markalar" : "Brands"}</span>
            {openSections.brand ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {openSections.brand && (
            <select
              value={filterState.brands[0] || "all"}
              onChange={(e) =>
                onChangeFilter({ ...filterState, brands: setSingleOrClear(e.target.value) })
              }
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">{isTr ? "Tüm Markalar (Varsayılan)" : "All Brands (Default)"}</option>
              {facets.brands.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label} ({b.count})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* 5. Price Range */}
      {facets.maxPrice > 0 && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => toggleSec("price")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <span>{isTr ? `Fiyat (${currencySymbol})` : `Price (${currencySymbol})`}</span>
            {openSections.price ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {openSections.price && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                placeholder={String(facets.minPrice)}
                value={filterState.minPrice ?? ""}
                onChange={(e) =>
                  onChangeFilter({ ...filterState, minPrice: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs tabular-nums outline-none"
              />
              <input
                type="number"
                min={0}
                placeholder={String(facets.maxPrice)}
                value={filterState.maxPrice ?? ""}
                onChange={(e) =>
                  onChangeFilter({ ...filterState, maxPrice: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs tabular-nums outline-none"
              />
            </div>
          )}
        </div>
      )}

      {/* 6. Colors Select */}
      {facets.colors.length > 0 && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <button
            type="button"
            onClick={() => toggleSec("color")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <span>{isTr ? "Renk" : "Color"}</span>
            {openSections.color ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {openSections.color && (
            <select
              value={filterState.colors[0] || "all"}
              onChange={(e) =>
                onChangeFilter({ ...filterState, colors: setSingleOrClear(e.target.value) })
              }
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">{isTr ? "Tüm Renkler (Varsayılan)" : "All Colors (Default)"}</option>
              {facets.colors.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label} ({c.count})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* 7. Dynamic Extensible Attributes as Dropdowns */}
      {facets.dynamicFacets.length > 0 && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => toggleSec("attrs")}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <span>{isTr ? "Teknik & Ürün Özellikleri" : "Specifications"}</span>
            {openSections.attrs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {openSections.attrs && (
            <div className="space-y-2">
              {facets.dynamicFacets.slice(0, 8).map((grp) => {
                const selectedVal = (filterState.dynamicAttrs[grp.keySlug] || [])[0] || "all";
                return (
                  <div key={grp.keySlug} className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                      {grp.label}
                    </label>
                    <select
                      value={selectedVal}
                      onChange={(e) => handleDynamicChange(grp.keySlug, e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-white outline-none cursor-pointer"
                    >
                      <option value="all">{isTr ? `Tümü (Varsayılan)` : `All (Default)`}</option>
                      {grp.values.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} ({opt.count})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
