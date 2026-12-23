import React from "react";
import { Check, GitCompare } from "lucide-react";
import { Product } from "../../../types";
import {
  translateStoreBadge,
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../../utils/storefrontTranslation";
import {
  extractProductAttributePairs,
  translateFacetKey,
  translateFacetValue,
  resolveProductImage,
  resolveProductStock,
  resolveProductVariants,
} from "../../../utils/shopFacetEngine";
import { ShopResilientImage } from "../shopThemeTypes";

interface ShopProTechProductCatalogProps {
  filteredProducts: Product[];
  viewMode: "grid" | "list";
  lang: string;
  isTr: boolean;
  accentColor: string;
  compareIds: (string | number)[];
  toggleCompare: (id: string | number, e: React.MouseEvent) => void;
  formatConvertedPrice: (price: number, currency: string) => string;
  onViewProduct: (product: Product, list?: Product[]) => void;
  onAddToBasket: (product: Product) => void;
  onOpenQuickShop: (product: Product) => void;
  onResetFilters: () => void;
}

export const ShopProTechProductCatalog: React.FC<
  ShopProTechProductCatalogProps
> = ({
  filteredProducts,
  viewMode,
  lang,
  isTr,
  accentColor,
  compareIds,
  toggleCompare,
  formatConvertedPrice,
  onViewProduct,
  onAddToBasket,
  onOpenQuickShop,
  onResetFilters,
}) => {
  if (filteredProducts.length === 0) {
    return (
      <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
        <p className="text-sm text-slate-500">
          {isTr
            ? "Seçili özelliklere uygun ürün bulunamadı."
            : "No matching specifications found."}
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          style={{ backgroundColor: accentColor }}
          className="px-5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
        >
          {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
        </button>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="space-y-3">
        {filteredProducts.map((p) => {
          const name = getLocalizedProductName(p, lang);
          const cat = getLocalizedProductCategory(p, lang);
          const stockCount = resolveProductStock(p);
          const isOut = stockCount <= 0 && (p as any).is_sellable !== true;
          const topAttrs = extractProductAttributePairs(p).slice(0, 4);
          const isCompared = compareIds.includes(p.id);

          return (
            <article
              key={p.id}
              onClick={() => onViewProduct(p, filteredProducts)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="relative w-full sm:w-32 h-36 sm:h-32 rounded-xl overflow-hidden bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shrink-0">
                <div className="absolute inset-0 p-2 flex items-center justify-center">
                  <ShopResilientImage
                    src={resolveProductImage(p)}
                    alt={name}
                    fallbackTitle={name}
                    className="w-full h-full object-contain object-center"
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {[p.brand, cat, p.barcode].filter(Boolean).join(" · ")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => toggleCompare(p.id, e)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer shrink-0 ${
                      isCompared
                        ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {isCompared ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <GitCompare className="w-3 h-3" />
                    )}
                    <span>{isTr ? "Karşılaştır" : "Compare"}</span>
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {name}
                </h3>

                {topAttrs.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {topAttrs.map((a) => (
                      <div
                        key={`${a.keySlug}_${a.value}`}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px]"
                      >
                        <span className="text-slate-500 dark:text-slate-400 block truncate">
                          {translateFacetKey(a.rawKey, lang)}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white block truncate">
                          {translateFacetValue(a.value, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:w-44 shrink-0 sm:pl-4 sm:border-l border-slate-200 dark:border-slate-800 flex sm:flex-col justify-between items-center sm:items-end gap-2">
                <div className="sm:text-right">
                  <span className="text-lg font-bold tabular-nums block">
                    {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      isOut
                        ? "text-rose-500"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {isOut
                      ? translateStoreBadge("Tükendi", lang)
                      : translateStoreBadge("Stokta", lang)}
                  </span>
                </div>
                {!isOut && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const vars = resolveProductVariants(p);
                      if (vars.length > 0) onOpenQuickShop(p);
                      else onAddToBasket(p);
                    }}
                    style={{ backgroundColor: accentColor }}
                    className="min-h-[40px] px-4 rounded-xl text-white text-xs font-bold cursor-pointer hover:brightness-110"
                  >
                    {isTr ? "Sepete Ekle" : "Add to Cart"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {filteredProducts.map((p) => {
        const name = getLocalizedProductName(p, lang);
        const cat = getLocalizedProductCategory(p, lang);
        const stockCount = resolveProductStock(p);
        const isOut = stockCount <= 0 && (p as any).is_sellable !== true;
        const topAttrs = extractProductAttributePairs(p).slice(0, 3);
        const isCompared = compareIds.includes(p.id);

        return (
          <article
            key={p.id}
            onClick={() => onViewProduct(p, filteredProducts)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
          >
            <div className="relative w-full aspect-[4/3] shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-950">
              <div className="absolute inset-0 p-3 flex items-center justify-center">
                <ShopResilientImage
                  src={resolveProductImage(p)}
                  alt={name}
                  fallbackTitle={name}
                  className="w-full h-full object-contain"
                />
              </div>
              <button
                type="button"
                onClick={(e) => toggleCompare(p.id, e)}
                className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                  isCompared
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950"
                    : "bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                }`}
              >
                {isCompared ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <GitCompare className="w-3 h-3" />
                )}
                <span>{isTr ? "Kıyasla" : "Compare"}</span>
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {[p.brand, cat].filter(Boolean).join(" · ")}
                </p>
                <h3 className="text-sm font-bold leading-snug line-clamp-2">
                  {name}
                </h3>

                {topAttrs.length > 0 && (
                  <dl className="pt-2 space-y-1 text-xs border-t border-slate-100 dark:border-slate-800">
                    {topAttrs.map((a) => (
                      <div
                        key={`${a.keySlug}_${a.value}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <dt className="text-slate-500 dark:text-slate-400 truncate">
                          {translateFacetKey(a.rawKey, lang)}
                        </dt>
                        <dd className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {translateFacetValue(a.value, lang)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="text-base font-bold tabular-nums block">
                    {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                  </span>
                  {p.old_price && p.old_price > p.price && (
                    <span className="text-xs text-slate-400 line-through tabular-nums block">
                      {formatConvertedPrice(p.old_price, p.currency || "TRY")}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isOut}
                  onClick={(e) => {
                    e.stopPropagation();
                    const vars = resolveProductVariants(p);
                    if (vars.length > 0) onOpenQuickShop(p);
                    else onAddToBasket(p);
                  }}
                  style={isOut ? undefined : { backgroundColor: accentColor }}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                    isOut
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                      : "text-white hover:brightness-110"
                  }`}
                >
                  {isOut
                    ? translateStoreBadge("Tükendi", lang)
                    : isTr
                    ? "Sepete Ekle"
                    : "Add to Cart"}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
