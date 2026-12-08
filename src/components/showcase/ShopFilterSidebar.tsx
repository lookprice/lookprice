import React, { useState } from "react";
import { 
  Filter, 
  X, 
  Check, 
  RotateCcw, 
  ChevronDown, 
  ChevronRight,
  Sparkles, 
  SlidersHorizontal,
  Layers,
  FolderTree,
  Tag
} from "lucide-react";
import { Product } from "../../types";

export interface ShopFilterState {
  search: string;
  category: string | null;
  subCategory: string | null;
  brand: string | null;
  color: string | null;
  size: string | null;
  selectedAttributes: Record<string, string>;
  minPrice: string;
  maxPrice: string;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  bestsellerOnly: boolean;
  sortBy: "default" | "priceAsc" | "priceDesc" | "newest";
}

interface ShopFilterSidebarProps {
  products: Product[];
  filterState: ShopFilterState;
  onFilterChange: (key: keyof ShopFilterState, value: any) => void;
  onResetFilters: () => void;
  lang: string;
  currency: string;
  operatorCategories?: any[];
  isMobileDrawer?: boolean;
  onCloseMobile?: () => void;
}

export const ShopFilterSidebar: React.FC<ShopFilterSidebarProps> = ({
  products,
  filterState,
  onFilterChange,
  onResetFilters,
  lang,
  currency,
  operatorCategories,
  isMobileDrawer = false,
  onCloseMobile
}) => {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const toggleCategoryExpand = (catName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCategories(prev => ({
      ...prev,
      [catName]: prev[catName] !== undefined ? !prev[catName] : false // default open if clicked
    }));
  };

  // Helper to safely extract variants from product
  const getProductVariants = (p: Product): any[] => {
    if (!p || !p.variants) return [];
    if (typeof p.variants === "string") {
      try { return JSON.parse(p.variants); } catch (e) { return []; }
    }
    if (Array.isArray(p.variants)) return p.variants;
    return [];
  };

  // 1. Compute Category & Sub-Category Tree
  const categoryTree = React.useMemo(() => {
    const hiddenMain = new Set<string>();
    const mainOrder = new Map<string, number>();
    const hiddenSubByMain = new Map<string, Set<string>>();
    const subOrderByMain = new Map<string, Map<string, number>>();

    if (Array.isArray(operatorCategories)) {
      operatorCategories.forEach((cat: any, idx: number) => {
        if (typeof cat === "string" && cat.trim()) {
          mainOrder.set(cat.trim(), idx);
        } else if (cat && typeof cat === "object" && cat.name) {
          const cleanName = String(cat.name).trim();
          if (!cleanName) return;
          mainOrder.set(cleanName, idx);
          if (cat.is_visible === false) {
            hiddenMain.add(cleanName);
            return;
          }
          const subMeta = cat.sub_category_meta && typeof cat.sub_category_meta === "object" ? cat.sub_category_meta : {};
          if (Array.isArray(cat.sub_categories)) {
            if (!subOrderByMain.has(cleanName)) subOrderByMain.set(cleanName, new Map());
            if (!hiddenSubByMain.has(cleanName)) hiddenSubByMain.set(cleanName, new Set());
            cat.sub_categories.forEach((s: any, sIdx: number) => {
              const cleanSub = String(s || "").trim();
              if (!cleanSub) return;
              subOrderByMain.get(cleanName)!.set(cleanSub, sIdx);
              if (subMeta[cleanSub]?.is_visible === false) {
                hiddenSubByMain.get(cleanName)!.add(cleanSub);
              }
            });
          }
        }
      });
    }

    const tree: { 
      name: string; 
      count: number; 
      subCategories: { name: string; count: number }[] 
    }[] = [];

    const catMap = new Map<string, { count: number; subMap: Map<string, number> }>();

    products.forEach((p) => {
      if ((p as any).is_web_sale === false) return;
      const cat = (p.category || (lang === "tr" ? "Genel" : "General")).trim();
      if (hiddenMain.has(cat)) return;
      if (!catMap.has(cat)) {
        catMap.set(cat, { count: 0, subMap: new Map() });
      }
      const catEntry = catMap.get(cat)!;
      catEntry.count += 1;

      const subCat = p.sub_category || p.sub_category_2;
      if (subCat && subCat.trim()) {
        const cleanSub = subCat.trim();
        if (!hiddenSubByMain.get(cat)?.has(cleanSub)) {
          catEntry.subMap.set(cleanSub, (catEntry.subMap.get(cleanSub) || 0) + 1);
        }
      }
    });

    catMap.forEach((val, catName) => {
      const subOrder = subOrderByMain.get(catName);
      const subCategories = Array.from(val.subMap.entries())
        .map(([subName, count]) => ({
          name: subName,
          count
        }))
        .sort((a, b) => {
          const iA = subOrder?.has(a.name) ? subOrder.get(a.name)! : Number.MAX_SAFE_INTEGER;
          const iB = subOrder?.has(b.name) ? subOrder.get(b.name)! : Number.MAX_SAFE_INTEGER;
          if (iA !== iB) return iA - iB;
          return b.count - a.count;
        });

      tree.push({
        name: catName,
        count: val.count,
        subCategories
      });
    });

    return tree.sort((a, b) => {
      const iA = mainOrder.has(a.name) ? mainOrder.get(a.name)! : Number.MAX_SAFE_INTEGER;
      const iB = mainOrder.has(b.name) ? mainOrder.get(b.name)! : Number.MAX_SAFE_INTEGER;
      if (iA !== iB) return iA - iB;
      return b.count - a.count;
    });
  }, [products, lang, operatorCategories]);

  // 2. Compute Brands (Scoped to selected category / subcategory)
  const brandsWithCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    const scoped = products.filter((p) => {
      if (filterState.category && filterState.subCategory) {
        const m1 = p.category === filterState.category && p.sub_category === filterState.subCategory;
        const m2 = p.category_2 === filterState.category && p.sub_category_2 === filterState.subCategory;
        const mAlt = p.category === filterState.category && !p.category_2 && p.sub_category_2 === filterState.subCategory;
        return m1 || m2 || mAlt;
      }
      if (filterState.category && p.category !== filterState.category && p.category_2 !== filterState.category) {
        return false;
      }
      if (filterState.subCategory && p.sub_category !== filterState.subCategory && p.sub_category_2 !== filterState.subCategory) {
        return false;
      }
      return true;
    });
    scoped.forEach((p) => {
      if (p.brand && p.brand.trim()) {
        const b = p.brand.trim();
        map.set(b, (map.get(b) || 0) + 1);
      }
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [products, filterState.category, filterState.subCategory]);

  // Filter products matching current category/subcategory scope to calculate relevant variants.
  // CRITICAL: Variant filters (Renk, Beden, Attributes) should ONLY be computed and shown when a specific category or subcategory is selected!
  const relevantProducts = React.useMemo(() => {
    if (!filterState.category && !filterState.subCategory) {
      return [];
    }
    return products.filter((p) => {
      if (filterState.category && p.category !== filterState.category && p.category_2 !== filterState.category) {
        return false;
      }
      if (filterState.subCategory && p.sub_category !== filterState.subCategory && p.sub_category_2 !== filterState.subCategory) {
        return false;
      }
      return true;
    });
  }, [products, filterState.category, filterState.subCategory]);

  // 3. Compute Color Swatches from Variants
  const colorsMap = React.useMemo(() => {
    const map = new Map<string, { count: number; colorCode?: string }>();
    relevantProducts.forEach((p) => {
      const vars = getProductVariants(p);
      vars.forEach((v) => {
        const cName = v.color_name || (v.attributes ? (v.attributes['Renk'] || v.attributes['Color']) : undefined);
        if (cName && typeof cName === "string" && cName.trim()) {
          const cleanName = cName.trim();
          const current = map.get(cleanName) || { count: 0, colorCode: v.color_code };
          map.set(cleanName, { count: current.count + 1, colorCode: v.color_code || current.colorCode });
        }
      });
    });
    return Array.from(map.entries()).map(([name, data]) => ({ name, ...data }));
  }, [relevantProducts]);

  // 4. Compute Sizes / Bedens
  const sizesMap = React.useMemo(() => {
    const map = new Map<string, number>();
    relevantProducts.forEach((p) => {
      const vars = getProductVariants(p);
      vars.forEach((v) => {
        const sName = v.size || (v.attributes ? (v.attributes['Beden'] || v.attributes['Size'] || v.attributes['Numara'] || v.attributes['Kasa Çapı']) : undefined);
        if (sName && typeof sName === "string" && sName.trim()) {
          const cleanSize = sName.trim();
          map.set(cleanSize, (map.get(cleanSize) || 0) + 1);
        }
      });
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [relevantProducts]);

  // 5. Compute Dynamic Variant Attributes (e.g. "Hafıza", "Materyal", "Kalıp", "Desen", etc.)
  const dynamicAttributeFacets = React.useMemo(() => {
    const attrMap = new Map<string, Map<string, number>>();
    const standardKeys = new Set(['Renk', 'Color', 'Beden', 'Size', 'Numara', 'Kasa Çapı']);

    relevantProducts.forEach((p) => {
      const vars = getProductVariants(p);
      vars.forEach((v) => {
        if (v.attributes && typeof v.attributes === 'object') {
          Object.entries(v.attributes).forEach(([attrKey, attrVal]) => {
            if (!standardKeys.has(attrKey) && typeof attrVal === 'string' && attrVal.trim()) {
              const cleanKey = attrKey.trim();
              const cleanVal = attrVal.trim();
              if (!attrMap.has(cleanKey)) {
                attrMap.set(cleanKey, new Map());
              }
              const valMap = attrMap.get(cleanKey)!;
              valMap.set(cleanVal, (valMap.get(cleanVal) || 0) + 1);
            }
          });
        }
      });
    });

    const facets: { key: string; values: { name: string; count: number }[] }[] = [];
    attrMap.forEach((valMap, key) => {
      if (valMap.size > 1) { // Only show attribute facet if there is more than 1 option
        const values = Array.from(valMap.entries()).map(([name, count]) => ({ name, count }));
        facets.push({ key, values });
      }
    });

    return facets;
  }, [relevantProducts]);

  const hasActiveFilters = 
    filterState.category !== null ||
    filterState.subCategory !== null ||
    filterState.brand !== null ||
    filterState.color !== null ||
    filterState.size !== null ||
    (filterState.selectedAttributes && Object.keys(filterState.selectedAttributes).length > 0) ||
    filterState.minPrice !== "" ||
    filterState.maxPrice !== "" ||
    filterState.inStockOnly ||
    filterState.onSaleOnly ||
    filterState.bestsellerOnly;

  const handleToggleAttribute = (attrKey: string, attrVal: string) => {
    const current = filterState.selectedAttributes || {};
    if (current[attrKey] === attrVal) {
      const updated = { ...current };
      delete updated[attrKey];
      onFilterChange("selectedAttributes", updated);
    } else {
      onFilterChange("selectedAttributes", { ...current, [attrKey]: attrVal });
    }
  };

  return (
    <div className={`flex flex-col space-y-4 ${isMobileDrawer ? "p-4" : ""}`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
          <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
            {lang === "tr" ? "Filtreler" : "Filters"}
          </h3>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{lang === "tr" ? "Temizle" : "Reset"}</span>
          </button>
        )}

        {isMobileDrawer && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Status Toggles */}
      <div className="space-y-1.5">
        <label className="flex items-center justify-between p-2 sm:p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            {lang === "tr" ? "Sadece Stoktakiler" : "In Stock Only"}
          </span>
          <input
            type="checkbox"
            checked={filterState.inStockOnly}
            onChange={(e) => onFilterChange("inStockOnly", e.target.checked)}
            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-2 sm:p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            {lang === "tr" ? "İndirimli Ürünler" : "On Sale"}
          </span>
          <input
            type="checkbox"
            checked={filterState.onSaleOnly}
            onChange={(e) => onFilterChange("onSaleOnly", e.target.checked)}
            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-2 sm:p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            {lang === "tr" ? "Çok Satanlar" : "Top Sellers"}
          </span>
          <input
            type="checkbox"
            checked={filterState.bestsellerOnly}
            onChange={(e) => onFilterChange("bestsellerOnly", e.target.checked)}
            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
          />
        </label>
      </div>

      {/* 1. Categories & Subcategories Tree Accordion */}
      {categoryTree.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <FolderTree className="w-3 h-3 text-indigo-600 shrink-0" />
              <span>{lang === "tr" ? "Kategori & Alt Kategoriler" : "Categories & Subcategories"}</span>
            </span>
          </div>

          <div className="space-y-0.5 max-h-72 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                onFilterChange("category", null);
                onFilterChange("subCategory", null);
                onFilterChange("color", null);
                onFilterChange("size", null);
                onFilterChange("selectedAttributes", {});
              }}
              className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
                filterState.category === null && filterState.subCategory === null
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <span>{lang === "tr" ? "Tüm Kategoriler" : "All Categories"}</span>
              <span className="text-[8px] opacity-75 font-mono bg-black/5 dark:bg-white/10 px-1 py-0.5 rounded">{products.length}</span>
            </button>

            {categoryTree.map((cat, catIdx) => {
              const isSelected = filterState.category === cat.name;
              const isExpanded = expandedCategories[cat.name] !== undefined ? expandedCategories[cat.name] : isSelected;
              const hasSubs = cat.subCategories && cat.subCategories.length > 0;

              return (
                <div key={`filter-cat-${cat.name || 'cat'}-${catIdx}`} className="space-y-0.5">
                  <div
                    className={`w-full flex items-start justify-between gap-1 px-2 py-1 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
                      isSelected && filterState.subCategory === null
                        ? "bg-indigo-600 text-white shadow-xs"
                        : isSelected
                        ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                        : "text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                    onClick={() => {
                      if (isSelected && filterState.subCategory === null) {
                        onFilterChange("category", null);
                        onFilterChange("subCategory", null);
                        onFilterChange("color", null);
                        onFilterChange("size", null);
                        onFilterChange("selectedAttributes", {});
                      } else {
                        onFilterChange("category", cat.name);
                        onFilterChange("subCategory", null);
                        onFilterChange("color", null);
                        onFilterChange("size", null);
                        onFilterChange("selectedAttributes", {});
                        setExpandedCategories(prev => ({ ...prev, [cat.name]: true }));
                      }
                    }}
                    title={cat.name}
                  >
                    <span className="flex-1 min-w-0 text-left leading-tight break-words">{cat.name}</span>
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <span className={`text-[8px] font-mono px-1 py-0.5 rounded ${
                        isSelected && filterState.subCategory === null
                          ? "bg-white/20 text-white"
                          : "bg-black/5 dark:bg-white/10 opacity-80"
                      }`}>{cat.count}</span>
                      {hasSubs && (
                        <button
                          type="button"
                          onClick={(e) => toggleCategoryExpand(cat.name, e)}
                          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                        >
                          <ChevronDown className={`w-2.5 h-2.5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sub-categories dropdown items */}
                  {hasSubs && isExpanded && (
                    <div className="pl-2.5 pr-1 space-y-0.5 border-l border-indigo-200 dark:border-indigo-900 ml-2 my-0.5">
                      {cat.subCategories.map((sub, subIdx) => {
                        const isSubSelected = isSelected && filterState.subCategory === sub.name;
                        return (
                          <button
                            key={`filter-sub-${sub.name || 'sub'}-${subIdx}`}
                            type="button"
                            onClick={() => {
                              onFilterChange("category", cat.name);
                              onFilterChange("subCategory", isSubSelected ? null : sub.name);
                              onFilterChange("color", null);
                              onFilterChange("size", null);
                              onFilterChange("selectedAttributes", {});
                            }}
                            title={sub.name}
                            className={`w-full flex items-start justify-between gap-1 px-1.5 py-0.5 rounded text-[8.5px] font-normal transition-all cursor-pointer text-left ${
                              isSubSelected
                                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-medium shadow-xs"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
                            }`}
                          >
                            <span className="flex-1 min-w-0 leading-tight break-words flex items-start gap-1">
                              <span className="text-slate-400 shrink-0 select-none">•</span>
                              <span>{sub.name}</span>
                            </span>
                            <span className="text-[7.5px] opacity-75 font-mono shrink-0 pt-0.5">{sub.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Color Swatches from Variants */}
      {colorsMap.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {lang === "tr" ? "Renk Seçenekleri" : "Color Options"}
          </span>
          <div className="flex flex-wrap gap-1">
            {colorsMap.map((c, cIdx) => {
              const isSelected = filterState.color === c.name;
              return (
                <button
                  key={`filter-color-${c.name || 'color'}-${cIdx}`}
                  type="button"
                  onClick={() => onFilterChange("color", isSelected ? null : c.name)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9.5px] transition-all cursor-pointer ${
                    isSelected
                      ? "bg-indigo-50 border-indigo-600 text-indigo-900 shadow-xs ring-1 ring-indigo-500/20 dark:bg-indigo-950/50 dark:border-indigo-400 dark:text-indigo-200 font-bold"
                      : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 font-normal"
                  }`}
                >
                  {c.colorCode ? (
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                      style={{ backgroundColor: c.colorCode }}
                    />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                  )}
                  <span>{c.name}</span>
                  <span className="text-[8px] opacity-60 font-mono">({c.count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Sizes / Bedens from Variants */}
      {sizesMap.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {lang === "tr" ? "Beden & Numara" : "Size & Fit"}
          </span>
          <div className="flex flex-wrap gap-1">
            {sizesMap.map((s, sIdx) => {
              const isSelected = filterState.size === s.name;
              return (
                <button
                  key={`filter-size-${s.name || 'size'}-${sIdx}`}
                  type="button"
                  onClick={() => onFilterChange("size", isSelected ? null : s.name)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] transition-all cursor-pointer min-w-[28px] text-center flex items-center justify-center gap-1 ${
                    isSelected
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs font-bold"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400 font-normal"
                  }`}
                >
                  <span>{s.name}</span>
                  <span className="text-[7.5px] opacity-60 font-normal font-mono">({s.count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Dynamic Variant Attributes (Hafıza, Materyal, Kalıp, etc.) */}
      {dynamicAttributeFacets.map((facet, fIdx) => (
        <div key={`filter-facet-${facet.key || 'facet'}-${fIdx}`} className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {facet.key}
          </span>
          <div className="flex flex-wrap gap-1">
            {facet.values.map((v, vIdx) => {
              const isSelected = filterState.selectedAttributes?.[facet.key] === v.name;
              return (
                <button
                  key={`filter-attrval-${facet.key}-${v.name || 'val'}-${vIdx}`}
                  type="button"
                  onClick={() => handleToggleAttribute(facet.key, v.name)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] transition-all cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs font-bold"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400 font-normal"
                  }`}
                >
                  <span>{v.name}</span>
                  <span className="text-[7.5px] opacity-60 font-mono">({v.count})</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* 5. Brands */}
      {brandsWithCounts.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {lang === "tr" ? "Markalar" : "Brands"}
          </span>
          <div className="space-y-0.5 max-h-44 overflow-y-auto pr-1">
            {brandsWithCounts.map((b, bIdx) => {
              const isSelected = filterState.brand === b.name;
              return (
                <button
                  key={`filter-brand-${b.name || 'brand'}-${bIdx}`}
                  type="button"
                  onClick={() => onFilterChange("brand", isSelected ? null : b.name)}
                  title={b.name}
                  className={`w-full flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[9.5px] transition-all cursor-pointer text-left ${
                    isSelected
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold shadow-xs"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-normal"
                  }`}
                >
                  <span className="flex-1 min-w-0 leading-tight break-words">{b.name}</span>
                  <span className="text-[8px] opacity-75 font-mono shrink-0 bg-black/5 dark:bg-white/10 px-1 py-0.5 rounded">{b.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Price Range */}
      <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
          {lang === "tr" ? "Fiyat Aralığı" : "Price Range"}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="number"
            placeholder={lang === "tr" ? "Min TL" : "Min Price"}
            value={filterState.minPrice}
            onChange={(e) => onFilterChange("minPrice", e.target.value)}
            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[10px] font-medium text-slate-900 dark:text-white"
          />
          <input
            type="number"
            placeholder={lang === "tr" ? "Max TL" : "Max Price"}
            value={filterState.maxPrice}
            onChange={(e) => onFilterChange("maxPrice", e.target.value)}
            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[10px] font-medium text-slate-900 dark:text-white"
          />
        </div>
      </div>
    </div>
  );
};
