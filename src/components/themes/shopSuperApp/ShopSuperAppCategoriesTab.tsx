import React from "react";
import { ChevronRight } from "lucide-react";
import { Product } from "../../../types";
import {
  StoreFacetSummary,
  ShopFilterState,
  createEmptyFilterState,
  resolveProductImage,
} from "../../../utils/shopFacetEngine";
import { ShopResilientImage } from "../shopThemeTypes";
import { SuperAppTab } from "./ShopSuperAppHeader";

interface ShopSuperAppCategoriesTabProps {
  baseFacets: StoreFacetSummary;
  products: Product[];
  isTr: boolean;
  setAppTab: (tab: SuperAppTab) => void;
  setFilterState: (next: ShopFilterState) => void;
  openFilteredFromCategory: (categoryVal: string) => void;
}

export const ShopSuperAppCategoriesTab: React.FC<ShopSuperAppCategoriesTabProps> = ({
  baseFacets,
  products,
  isTr,
  setAppTab,
  setFilterState,
  openFilteredFromCategory,
}) => {
  return (
    <main className="max-w-7xl mx-auto px-4 py-5 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">
          {isTr ? "Tüm Kategoriler & Markalar" : "Browse Categories & Brands"}
        </h1>
        <button
          type="button"
          onClick={() => setAppTab("home")}
          className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          {isTr ? "Vitrine Dön" : "Back to Home"}
        </button>
      </div>

      {/* Categories Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {baseFacets.categories.map((cat) => {
          const sampleProd = products.find((p) => p.category === cat.value && resolveProductImage(p));
          const sampleImg = sampleProd ? resolveProductImage(sampleProd) : "";
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => openFilteredFromCategory(cat.value)}
              className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3 text-left hover:border-slate-400 transition-colors cursor-pointer min-h-[68px]"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                <ShopResilientImage src={sampleImg} alt={cat.label} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-sm font-bold block truncate">{cat.label}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {cat.count} {isTr ? "ürün" : "items"}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Colors Directory */}
      {baseFacets.colors.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? "Renklere Göre Keşfet" : "Shop by Color"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {baseFacets.colors.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => {
                  setFilterState({ ...createEmptyFilterState(), colors: [c.value] });
                  setAppTab("home");
                }}
                className="min-h-[44px] px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 text-xs font-semibold cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hex || "#64748b" }}
                />
                <span>{c.label}</span>
                <span className="text-slate-400 tabular-nums">({c.count})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Brands Directory */}
      {baseFacets.brands.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTr ? "Markalar" : "Brands"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {baseFacets.brands.map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() => {
                  setFilterState({ ...createEmptyFilterState(), brands: [b.value] });
                  setAppTab("home");
                }}
                className="min-h-[44px] px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold cursor-pointer hover:border-slate-400"
              >
                {b.label} <span className="text-slate-400 font-normal tabular-nums">({b.count})</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
};
