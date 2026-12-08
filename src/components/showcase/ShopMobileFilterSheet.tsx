import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import {
  StoreFacetSummary,
  ShopFilterState,
  countActiveFilters,
  createEmptyFilterState,
} from "../../utils/shopFacetEngine";

interface ShopMobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  facets: StoreFacetSummary;
  filterState: ShopFilterState;
  onChangeFilter: (next: ShopFilterState) => void;
  previewCount: number;
  lang: string;
  accentColor?: string;
  currencySymbol?: string;
}

export const ShopMobileFilterSheet: React.FC<ShopMobileFilterSheetProps> = ({
  isOpen,
  onClose,
  facets,
  filterState,
  onChangeFilter,
  previewCount,
  lang,
  accentColor = "#2563eb",
  currencySymbol = "₺",
}) => {
  const isTr = lang === "tr";
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    sort: true,
    status: true,
    categories: true,
    brands: true,
    price: true,
    colors: true,
    attrs: true,
  });

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: prev[key] === false ? true : !prev[key],
    }));
  };

  const setSingleOrClear = (val: string): string[] =>
    !val || val === "all" ? [] : [val];

  const handleDynamicAttrChange = (keySlug: string, val: string) => {
    const nextMap = { ...filterState.dynamicAttrs };
    if (!val || val === "all") {
      delete nextMap[keySlug];
    } else {
      nextMap[keySlug] = [val];
    }
    onChangeFilter({ ...filterState, dynamicAttrs: nextMap });
  };

  const activeCount = countActiveFilters(filterState);

  // Quick status value for single dropdown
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

  // Compute smart price buckets based on store catalog range
  const priceQuickRanges = useMemo(() => {
    if (facets.maxPrice <= facets.minPrice || facets.maxPrice <= 0) return [];
    const span = facets.maxPrice - facets.minPrice;
    const step = Math.max(50, Math.round(span / 3 / 50) * 50);
    const t1 = facets.minPrice + step;
    const t2 = facets.minPrice + step * 2;
    return [
      { id: "r1", label: `${facets.minPrice} - ${t1} ${currencySymbol}`, min: facets.minPrice, max: t1 },
      { id: "r2", label: `${t1} - ${t2} ${currencySymbol}`, min: t1, max: t2 },
      { id: "r3", label: `${t2}+ ${currencySymbol}`, min: t2, max: undefined },
    ];
  }, [facets.minPrice, facets.maxPrice, currencySymbol]);

  const currentPriceRangeId = useMemo(() => {
    const matched = priceQuickRanges.find(
      (r) => filterState.minPrice === r.min && filterState.maxPrice === r.max
    );
    return matched ? matched.id : "all";
  }, [priceQuickRanges, filterState.minPrice, filterState.maxPrice]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-end md:items-stretch md:justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          {/* Bottom Sheet (mobile) / Slide-over Drawer (desktop) */}
          <motion.div
            initial={{ y: "100%", opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.9 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="relative z-10 w-full md:max-w-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-t-3xl md:rounded-none md:rounded-l-3xl shadow-2xl border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex flex-col max-h-[88dvh] md:max-h-screen"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
                <h3 className="text-base font-bold tracking-tight">
                  {isTr ? "Akıllı Filtreleme & Sıralama" : "Smart Filters & Sort"}
                </h3>
                {activeCount > 0 && (
                  <span
                    className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-md text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {activeCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeFilter(createEmptyFilterState())}
                    className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isTr ? "Sıfırla" : "Reset"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isTr ? "Kapat" : "Close"}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Body — Open/Close Dropdown Menus with Default Option */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* 1. Sort Dropdown */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup("sort")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                >
                  <span>{isTr ? "Sıralama" : "Sort By"}</span>
                  {expandedGroups.sort ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedGroups.sort && (
                  <select
                    value={filterState.sortBy || "default"}
                    onChange={(e) => onChangeFilter({ ...filterState, sortBy: e.target.value as any })}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-white cursor-pointer"
                  >
                    <option value="default">{isTr ? "Önerilen Sıralama (Varsayılan)" : "Recommended (Default)"}</option>
                    <option value="bestseller">{isTr ? "Çok Satanlar" : "Bestsellers"}</option>
                    <option value="priceAsc">{isTr ? "En Düşük Fiyat" : "Price: Low to High"}</option>
                    <option value="priceDesc">{isTr ? "En Yüksek Fiyat" : "Price: High to Low"}</option>
                    <option value="discountDesc">{isTr ? "En Yüksek İndirim" : "Top Discounts"}</option>
                    <option value="newest">{isTr ? "En Yeniler" : "Newest Arrivals"}</option>
                  </select>
                )}
              </div>

              {/* 2. Quick Status Filter Dropdown */}
              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup("status")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                >
                  <span>{isTr ? "Stok & Kampanya Durumu" : "Availability & Deals"}</span>
                  {expandedGroups.status ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedGroups.status && (
                  <select
                    value={quickStatusValue}
                    onChange={(e) => handleQuickStatusChange(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-white cursor-pointer"
                  >
                    <option value="all">{isTr ? "Tüm Ürünler (Varsayılan)" : "All Products (Default)"}</option>
                    <option value="in_stock">
                      {isTr ? `Sadece Stokta Olanlar (${facets.inStockCount})` : `In Stock Only (${facets.inStockCount})`}
                    </option>
                    {facets.onSaleCount > 0 && (
                      <option value="on_sale">
                        {isTr ? `İndirimdekiler (${facets.onSaleCount})` : `On Sale (${facets.onSaleCount})`}
                      </option>
                    )}
                    {facets.bestsellerCount > 0 && (
                      <option value="bestseller">
                        {isTr ? `Çok Satanlar (${facets.bestsellerCount})` : `Bestsellers (${facets.bestsellerCount})`}
                      </option>
                    )}
                    {facets.onSaleCount > 0 && (
                      <option value="stock_and_sale">
                        {isTr ? "Stokta & İndirimde Olanlar" : "In Stock & On Sale"}
                      </option>
                    )}
                  </select>
                )}
              </div>

              {/* 3. Categories & Subcategories Dropdowns */}
              {facets.categories.length > 0 && (() => {
                const selectedMainCat = filterState.categories[0] || "";
                const scopedSubCategories = selectedMainCat
                  ? (facets.subCategoriesByCategory[selectedMainCat] || [])
                  : [];
                return (
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <button
                      type="button"
                      onClick={() => toggleGroup("categories")}
                      className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                    >
                      <span>{isTr ? "Kategori Seçimi" : "Category"}</span>
                      {expandedGroups.categories ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {expandedGroups.categories && (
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
                          className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-white cursor-pointer"
                        >
                          <option value="all">{isTr ? "Tüm Kategoriler (Varsayılan)" : "All Categories (Default)"}</option>
                          {facets.categories.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label} ({cat.count})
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
                            className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none focus:border-slate-900 dark:focus:border-white cursor-pointer"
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

              {/* 4. Brands Dropdown */}
              {facets.brands.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("brands")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? "Marka Seçimi" : "Brand"}</span>
                    {expandedGroups.brands ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.brands && (
                    <select
                      value={filterState.brands[0] || "all"}
                      onChange={(e) =>
                        onChangeFilter({
                          ...filterState,
                          brands: setSingleOrClear(e.target.value),
                        })
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-white cursor-pointer"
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
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <button
                    type="button"
                    onClick={() => toggleGroup("price")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? `Fiyat Aralığı (${currencySymbol})` : `Price Range (${currencySymbol})`}</span>
                    {expandedGroups.price ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.price && (
                    <div className="space-y-2">
                      {priceQuickRanges.length > 0 && (
                        <select
                          value={currentPriceRangeId}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "all") {
                              onChangeFilter({ ...filterState, minPrice: undefined, maxPrice: undefined });
                            } else {
                              const found = priceQuickRanges.find((r) => r.id === val);
                              if (found) {
                                onChangeFilter({ ...filterState, minPrice: found.min, maxPrice: found.max });
                              }
                            }
                          }}
                          className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                        >
                          <option value="all">{isTr ? "Tüm Fiyat Aralıkları (Varsayılan)" : "All Price Ranges (Default)"}</option>
                          {priceQuickRanges.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1 block">
                            {isTr ? `Min (${currencySymbol})` : `Min (${currencySymbol})`}
                          </label>
                          <input
                            type="number"
                            min={0}
                            placeholder={String(facets.minPrice)}
                            value={filterState.minPrice ?? ""}
                            onChange={(e) =>
                              onChangeFilter({
                                ...filterState,
                                minPrice: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-full min-h-[38px] px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold tabular-nums outline-none focus:border-slate-900 dark:focus:border-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1 block">
                            {isTr ? `Max (${currencySymbol})` : `Max (${currencySymbol})`}
                          </label>
                          <input
                            type="number"
                            min={0}
                            placeholder={String(facets.maxPrice)}
                            value={filterState.maxPrice ?? ""}
                            onChange={(e) =>
                              onChangeFilter({
                                ...filterState,
                                maxPrice: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-full min-h-[38px] px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold tabular-nums outline-none focus:border-slate-900 dark:focus:border-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 6. Colors Dropdown */}
              {facets.colors.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("colors")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? "Renk Seçimi" : "Color"}</span>
                    {expandedGroups.colors ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.colors && (
                    <select
                      value={filterState.colors[0] || "all"}
                      onChange={(e) =>
                        onChangeFilter({
                          ...filterState,
                          colors: setSingleOrClear(e.target.value),
                        })
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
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

              {/* 7. Dynamic Sector Attributes (Each as a clean open/close dropdown with Default option) */}
              {facets.dynamicFacets.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("attrs")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isTr ? "Özellik Filtreleri" : "Specifications"}</span>
                    </span>
                    {expandedGroups.attrs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.attrs && (
                    <div className="space-y-2.5">
                      {facets.dynamicFacets.map((grp) => {
                        const selectedVal = (filterState.dynamicAttrs[grp.keySlug] || [])[0] || "all";
                        return (
                          <div key={grp.keySlug} className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                              {grp.label}
                            </label>
                            <select
                              value={selectedVal}
                              onChange={(e) => handleDynamicAttrChange(grp.keySlug, e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none cursor-pointer"
                            >
                              <option value="all">
                                {isTr ? `Tümü - ${grp.label} (Varsayılan)` : `All ${grp.label} (Default)`}
                              </option>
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

              {/* 8. Labels / Collections Dropdown */}
              {facets.tags.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {isTr ? "Koleksiyon & Etiket" : "Collection & Label"}
                  </label>
                  <select
                    value={filterState.tags[0] || "all"}
                    onChange={(e) =>
                      onChangeFilter({
                        ...filterState,
                        tags: setSingleOrClear(e.target.value),
                      })
                    }
                    className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                  >
                    <option value="all">{isTr ? "Tüm Etiketler (Varsayılan)" : "All Labels (Default)"}</option>
                    {facets.tags.map((tItem) => (
                      <option key={tItem.value} value={tItem.value}>
                        {tItem.label} ({tItem.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Sticky Footer CTA */}
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                style={{ backgroundColor: accentColor }}
                className="w-full min-h-[46px] rounded-2xl text-white font-bold text-sm shadow-lg hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="tabular-nums">
                  {isTr ? `${previewCount} Ürünü Göster` : `Show ${previewCount} Products`}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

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

// ============================================================================
// REMOVABLE ACTIVE FILTER BAR
// ============================================================================

export const ActiveFacetBar: React.FC<{
  filterState: ShopFilterState;
  onChangeFilter: (next: ShopFilterState) => void;
  lang: string;
}> = ({ filterState, onChangeFilter, lang }) => {
  const isTr = lang === "tr";
  const count = countActiveFilters(filterState);
  if (count === 0) return null;

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filterState.searchQuery.trim()) {
    chips.push({
      key: "q",
      label: `"${filterState.searchQuery.trim()}"`,
      onRemove: () => onChangeFilter({ ...filterState, searchQuery: "" }),
    });
  }
  filterState.categories.forEach((c) =>
    chips.push({
      key: `cat_${c}`,
      label: c,
      onRemove: () => {
        const nextCategories = filterState.categories.filter((x) => x !== c);
        onChangeFilter({
          ...filterState,
          categories: nextCategories,
          subCategories: nextCategories.length === 0 ? [] : filterState.subCategories,
        });
      },
    })
  );
  filterState.subCategories.forEach((sc) =>
    chips.push({
      key: `sub_${sc}`,
      label: sc,
      onRemove: () =>
        onChangeFilter({ ...filterState, subCategories: filterState.subCategories.filter((x) => x !== sc) }),
    })
  );
  filterState.brands.forEach((b) =>
    chips.push({
      key: `brand_${b}`,
      label: b,
      onRemove: () =>
        onChangeFilter({ ...filterState, brands: filterState.brands.filter((x) => x !== b) }),
    })
  );
  filterState.colors.forEach((col) =>
    chips.push({
      key: `col_${col}`,
      label: col,
      onRemove: () =>
        onChangeFilter({ ...filterState, colors: filterState.colors.filter((x) => x !== col) }),
    })
  );
  Object.entries(filterState.dynamicAttrs).forEach(([k, vals]) =>
    vals.forEach((v) =>
      chips.push({
        key: `dyn_${k}_${v}`,
        label: v,
        onRemove: () => {
          const nextMap = { ...filterState.dynamicAttrs };
          const rem = (nextMap[k] || []).filter((x) => x !== v);
          if (rem.length === 0) delete nextMap[k];
          else nextMap[k] = rem;
          onChangeFilter({ ...filterState, dynamicAttrs: nextMap });
        },
      })
    )
  );
  if (filterState.inStockOnly) {
    chips.push({
      key: "instock",
      label: isTr ? "Stokta" : "In Stock",
      onRemove: () => onChangeFilter({ ...filterState, inStockOnly: false }),
    });
  }
  if (filterState.onSaleOnly) {
    chips.push({
      key: "onsale",
      label: isTr ? "İndirimde" : "On Sale",
      onRemove: () => onChangeFilter({ ...filterState, onSaleOnly: false }),
    });
  }
  if (filterState.bestsellerOnly) {
    chips.push({
      key: "bestseller",
      label: isTr ? "Çok Satan" : "Bestseller",
      onRemove: () => onChangeFilter({ ...filterState, bestsellerOnly: false }),
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 py-2">
      {chips.map((ch) => (
        <button
          key={ch.key}
          type="button"
          onClick={ch.onRemove}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium cursor-pointer hover:opacity-85 transition-opacity"
        >
          <span>{ch.label}</span>
          <X className="w-3 h-3" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChangeFilter(createEmptyFilterState())}
        className="text-xs font-semibold text-rose-600 dark:text-rose-400 px-2 py-1 hover:underline cursor-pointer"
      >
        {isTr ? "Tümünü Temizle" : "Clear All"}
      </button>
    </div>
  );
};
