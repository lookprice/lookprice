import React from "react";
import { X } from "lucide-react";
import {
  ShopFilterState,
  countActiveFilters,
  createEmptyFilterState,
} from "../../../utils/shopFacetEngine";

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
