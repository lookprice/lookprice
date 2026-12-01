import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  SlidersHorizontal,
  Check,
  Search,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Tag,
  PackageCheck,
  Flame,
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
  const [brandQuery, setBrandQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    sort: true,
    status: true,
    price: true,
    categories: true,
    colors: true,
    brands: true,
  });

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: prev[key] === false ? true : !prev[key] }));
  };

  const toggleArrayValue = (list: string[], val: string): string[] =>
    list.includes(val) ? list.filter((item) => item !== val) : [...list, val];

  const toggleDynamicAttr = (keySlug: string, val: string) => {
    const current = filterState.dynamicAttrs[keySlug] || [];
    const nextArr = toggleArrayValue(current, val);
    const nextMap = { ...filterState.dynamicAttrs };
    if (nextArr.length === 0) delete nextMap[keySlug];
    else nextMap[keySlug] = nextArr;
    onChangeFilter({ ...filterState, dynamicAttrs: nextMap });
  };

  const filteredBrands = useMemo(() => {
    const q = brandQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return facets.brands;
    return facets.brands.filter((b) => b.label.toLocaleLowerCase("tr-TR").includes(q));
  }, [facets.brands, brandQuery]);

  const activeCount = countActiveFilters(filterState);

  // Compute smart price buckets based on store catalog range
  const priceQuickRanges = useMemo(() => {
    if (facets.maxPrice <= facets.minPrice || facets.maxPrice <= 0) return [];
    const span = facets.maxPrice - facets.minPrice;
    const step = Math.max(50, Math.round(span / 3 / 50) * 50);
    const t1 = facets.minPrice + step;
    const t2 = facets.minPrice + step * 2;
    return [
      { label: `${facets.minPrice} - ${t1} ${currencySymbol}`, min: facets.minPrice, max: t1 },
      { label: `${t1} - ${t2} ${currencySymbol}`, min: t1, max: t2 },
      { label: `${t2}+ ${currencySymbol}`, min: t2, max: undefined },
    ];
  }, [facets.minPrice, facets.maxPrice, currencySymbol]);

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
                    className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isTr ? "Temizle" : "Reset"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isTr ? "Kapat" : "Close"}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* 1. Sort */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => toggleGroup("sort")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                >
                  <span>{isTr ? "Sıralama" : "Sort By"}</span>
                  {expandedGroups.sort ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {expandedGroups.sort && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "default", label: isTr ? "Önerilen" : "Recommended" },
                      { id: "bestseller", label: isTr ? "Çok Satanlar" : "Bestsellers" },
                      { id: "priceAsc", label: isTr ? "En Düşük Fiyat" : "Price: Low-High" },
                      { id: "priceDesc", label: isTr ? "En Yüksek Fiyat" : "Price: High-Low" },
                      { id: "discountDesc", label: isTr ? "En Yüksek İndirim" : "Top Discounts" },
                      { id: "newest", label: isTr ? "En Yeniler" : "Newest Arrivals" },
                    ].map((opt) => {
                      const active = filterState.sortBy === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeFilter({ ...filterState, sortBy: opt.id as any })}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-left border transition-all cursor-pointer flex items-center justify-between ${
                            active
                              ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                              : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Quick Toggles */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {isTr ? "Hızlı Seçim" : "Quick Filters"}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeFilter({ ...filterState, inStockOnly: !filterState.inStockOnly })}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      filterState.inStockOnly
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>{isTr ? "Stokta Olanlar" : "In Stock"}</span>
                    <span className="opacity-75 tabular-nums">({facets.inStockCount})</span>
                  </button>

                  {facets.onSaleCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onChangeFilter({ ...filterState, onSaleOnly: !filterState.onSaleOnly })}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        filterState.onSaleOnly
                          ? "border-rose-600 bg-rose-600 text-white"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>{isTr ? "İndirimdekiler" : "On Sale"}</span>
                      <span className="opacity-75 tabular-nums">({facets.onSaleCount})</span>
                    </button>
                  )}

                  {facets.bestsellerCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onChangeFilter({ ...filterState, bestsellerOnly: !filterState.bestsellerOnly })}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        filterState.bestsellerOnly
                          ? "border-amber-500 bg-amber-500 text-slate-950"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>{isTr ? "Çok Satanlar" : "Bestsellers"}</span>
                      <span className="opacity-75 tabular-nums">({facets.bestsellerCount})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Price Range */}
              {facets.maxPrice > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {isTr ? "Fiyat Aralığı" : "Price Range"}
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 block">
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
                        className="w-full min-h-[44px] px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold tabular-nums outline-none focus:border-slate-900 dark:focus:border-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 block">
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
                        className="w-full min-h-[44px] px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold tabular-nums outline-none focus:border-slate-900 dark:focus:border-white"
                      />
                    </div>
                  </div>
                  {priceQuickRanges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {priceQuickRanges.map((r, i) => {
                        const isSel = filterState.minPrice === r.min && filterState.maxPrice === r.max;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              onChangeFilter({
                                ...filterState,
                                minPrice: isSel ? undefined : r.min,
                                maxPrice: isSel ? undefined : r.max,
                              })
                            }
                            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold tabular-nums border cursor-pointer transition-colors ${
                              isSel
                                ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white"
                                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Categories */}
              {facets.categories.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("categories")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? "Kategoriler" : "Categories"}</span>
                    {expandedGroups.categories ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.categories && (
                    <div className="flex flex-wrap gap-2">
                      {facets.categories.map((cat) => {
                        const active = filterState.categories.includes(cat.value);
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() =>
                              onChangeFilter({
                                ...filterState,
                                categories: toggleArrayValue(filterState.categories, cat.value),
                              })
                            }
                            className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                              active
                                ? "text-white border-transparent shadow-xs"
                                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300"
                            }`}
                            style={active ? { backgroundColor: accentColor } : undefined}
                          >
                            <span>{cat.label}</span>
                            <span className="opacity-75 text-[11px] tabular-nums">({cat.count})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 5. Subcategories */}
              {facets.allSubCategories.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {isTr ? "Alt Kategoriler" : "Subcategories"}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {facets.allSubCategories.slice(0, 24).map((sub) => {
                      const active = filterState.subCategories.includes(sub.value);
                      return (
                        <button
                          key={sub.value}
                          type="button"
                          onClick={() =>
                            onChangeFilter({
                              ...filterState,
                              subCategories: toggleArrayValue(filterState.subCategories, sub.value),
                            })
                          }
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                              : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {sub.label} ({sub.count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6. Colors (with swatches!) */}
              {facets.colors.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("colors")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? "Renk Seçenekleri" : "Colors"}</span>
                    {expandedGroups.colors ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.colors && (
                    <div className="flex flex-wrap gap-2">
                      {facets.colors.map((c) => {
                        const active = filterState.colors.includes(c.value);
                        return (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() =>
                              onChangeFilter({
                                ...filterState,
                                colors: toggleArrayValue(filterState.colors, c.value),
                              })
                            }
                            className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 ${
                              active
                                ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: c.hex || "#64748b" }}
                            />
                            <span>{c.label}</span>
                            <span className="opacity-70 text-[11px] tabular-nums">({c.count})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 7. Brands */}
              {facets.brands.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup("brands")}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                  >
                    <span>{isTr ? "Markalar" : "Brands"}</span>
                    {expandedGroups.brands ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedGroups.brands && (
                    <div className="space-y-2.5">
                      {facets.brands.length > 6 && (
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder={isTr ? "Marka ara..." : "Search brands..."}
                            value={brandQuery}
                            onChange={(e) => setBrandQuery(e.target.value)}
                            className="w-full min-h-[40px] pl-8 pr-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-slate-900 dark:focus:border-white"
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                        {filteredBrands.map((b) => {
                          const active = filterState.brands.includes(b.value);
                          return (
                            <button
                              key={b.value}
                              type="button"
                              onClick={() =>
                                onChangeFilter({
                                  ...filterState,
                                  brands: toggleArrayValue(filterState.brands, b.value),
                                })
                              }
                              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? "text-white border-transparent"
                                  : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                              }`}
                              style={active ? { backgroundColor: accentColor } : undefined}
                            >
                              {b.label} ({b.count})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 8. Dynamic Future-Proof Sector Attributes (Size, Storage, RAM, Material, Warranty, etc.) */}
              {facets.dynamicFacets.map((grp) => {
                const selectedList = filterState.dynamicAttrs[grp.keySlug] || [];
                const isOpenGroup = expandedGroups[`dyn_${grp.keySlug}`] !== false;
                return (
                  <div key={grp.keySlug} className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => toggleGroup(`dyn_${grp.keySlug}`)}
                      className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer py-1"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                        <span>{grp.label}</span>
                        {selectedList.length > 0 && (
                          <span className="text-[11px] font-bold" style={{ color: accentColor }}>
                            · {selectedList.length}
                          </span>
                        )}
                      </span>
                      {isOpenGroup ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {isOpenGroup && (
                      <div className="flex flex-wrap gap-1.5">
                        {grp.values.slice(0, 20).map((opt) => {
                          const active = selectedList.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => toggleDynamicAttr(grp.keySlug, opt.value)}
                              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {opt.label} ({opt.count})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* 9. Labels / Collections */}
              {facets.tags.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {isTr ? "Öne Çıkan Etiketler" : "Collections & Labels"}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {facets.tags.slice(0, 14).map((tItem) => {
                      const active = filterState.tags.includes(tItem.value);
                      return (
                        <button
                          key={tItem.value}
                          type="button"
                          onClick={() =>
                            onChangeFilter({
                              ...filterState,
                              tags: toggleArrayValue(filterState.tags, tItem.value),
                            })
                          }
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "text-white border-transparent"
                              : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                          }`}
                          style={active ? { backgroundColor: accentColor } : undefined}
                        >
                          {tItem.label} ({tItem.count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer CTA */}
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                style={{ backgroundColor: accentColor }}
                className="w-full min-h-[48px] rounded-2xl text-white font-bold text-sm shadow-lg hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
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
// DESKTOP PERSISTENT FACET SIDEBAR (REUSED BY SUPER-APP & PRO TECH)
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

  const toggleVal = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const toggleDynamic = (keySlug: string, val: string) => {
    const cur = filterState.dynamicAttrs[keySlug] || [];
    const next = toggleVal(cur, val);
    const map = { ...filterState.dynamicAttrs };
    if (next.length === 0) delete map[keySlug];
    else map[keySlug] = next;
    onChangeFilter({ ...filterState, dynamicAttrs: map });
  };

  return (
    <aside className="hidden lg:block w-64 shrink-0 space-y-5 pr-2">
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
          <span>{isTr ? "Filtreler" : "Filters"}</span>
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChangeFilter(createEmptyFilterState())}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            {isTr ? "Temizle" : "Clear all"}
          </button>
        )}
      </div>

      {/* Availability & Deals */}
      <div className="space-y-2">
        <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer py-1">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filterState.inStockOnly}
              onChange={(e) => onChangeFilter({ ...filterState, inStockOnly: e.target.checked })}
              className="rounded border-slate-300 accent-slate-900"
            />
            <span>{isTr ? "Sadece Stoktakiler" : "In Stock Only"}</span>
          </span>
          <span className="text-[11px] text-slate-400 tabular-nums">{facets.inStockCount}</span>
        </label>
        {facets.onSaleCount > 0 && (
          <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer py-1">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={filterState.onSaleOnly}
                onChange={(e) => onChangeFilter({ ...filterState, onSaleOnly: e.target.checked })}
                className="rounded border-slate-300 accent-slate-900"
              />
              <span>{isTr ? "İndirimli Ürünler" : "On Sale"}</span>
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">{facets.onSaleCount}</span>
          </label>
        )}
        {facets.bestsellerCount > 0 && (
          <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer py-1">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={filterState.bestsellerOnly}
                onChange={(e) => onChangeFilter({ ...filterState, bestsellerOnly: e.target.checked })}
                className="rounded border-slate-300 accent-slate-900"
              />
              <span>{isTr ? "Çok Satanlar" : "Bestsellers"}</span>
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">{facets.bestsellerCount}</span>
          </label>
        )}
      </div>

      {/* Price */}
      {facets.maxPrice > 0 && (
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? `Fiyat (${currencySymbol})` : `Price (${currencySymbol})`}
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder={String(facets.minPrice)}
              value={filterState.minPrice ?? ""}
              onChange={(e) =>
                onChangeFilter({ ...filterState, minPrice: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs tabular-nums"
            />
            <input
              type="number"
              min={0}
              placeholder={String(facets.maxPrice)}
              value={filterState.maxPrice ?? ""}
              onChange={(e) =>
                onChangeFilter({ ...filterState, maxPrice: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs tabular-nums"
            />
          </div>
        </div>
      )}

      {/* Categories */}
      {facets.categories.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? "Kategoriler" : "Categories"}
          </h4>
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            {facets.categories.map((c) => {
              const active = filterState.categories.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() =>
                    onChangeFilter({ ...filterState, categories: toggleVal(filterState.categories, c.value) })
                  }
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between text-left cursor-pointer transition-colors ${
                    active
                      ? "font-bold text-white"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  style={active ? { backgroundColor: accentColor } : undefined}
                >
                  <span className="truncate">{c.label}</span>
                  <span className="text-[11px] opacity-75 tabular-nums ml-2">{c.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Colors */}
      {facets.colors.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? "Renk" : "Color"}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {facets.colors.map((c) => {
              const active = filterState.colors.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() =>
                    onChangeFilter({ ...filterState, colors: toggleVal(filterState.colors, c.value) })
                  }
                  title={`${c.label} (${c.count})`}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: c.hex || "#64748b" }}
                  />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? "Marka" : "Brand"}
          </h4>
          <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
            {facets.brands.map((b) => {
              const active = filterState.brands.includes(b.value);
              return (
                <label
                  key={b.value}
                  className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        onChangeFilter({ ...filterState, brands: toggleVal(filterState.brands, b.value) })
                      }
                      className="rounded border-slate-300 accent-slate-900"
                    />
                    <span className="truncate">{b.label}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums ml-2">{b.count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Dynamic Extensible Attributes */}
      {facets.dynamicFacets.slice(0, 8).map((grp) => {
        const selected = filterState.dynamicAttrs[grp.keySlug] || [];
        return (
          <div key={grp.keySlug} className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {grp.label}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {grp.values.slice(0, 12).map((opt) => {
                const active = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleDynamic(grp.keySlug, opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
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
      onRemove: () =>
        onChangeFilter({ ...filterState, categories: filterState.categories.filter((x) => x !== c) }),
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
