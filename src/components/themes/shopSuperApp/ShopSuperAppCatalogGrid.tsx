import React from "react";
import { Heart, Plus } from "lucide-react";
import { Product } from "../../../types";
import {
  translateStoreBadge,
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../../utils/storefrontTranslation";
import {
  createEmptyFilterState,
  resolveProductImage,
  resolveProductStock,
  resolveProductVariants,
  ShopFilterState,
} from "../../../utils/shopFacetEngine";
import { ShopResilientImage } from "../shopThemeTypes";

interface ShopSuperAppCatalogGridProps {
  filteredProducts: Product[];
  visibleCount: number;
  onLoadMore: () => void;
  wishlistIds: (string | number)[];
  toggleWishlist: (id: string | number, e?: React.MouseEvent) => void;
  lang: string;
  isTr: boolean;
  accentColor: string;
  onViewProduct: (product: Product, list?: Product[]) => void;
  formatConvertedPrice: (amount: number, sourceCurrency?: string) => string;
  handleCardBuy: (p: Product, e: React.MouseEvent) => void;
  applyFilterState: (
    next: ShopFilterState,
    source?: "inline" | "sidebar" | "rail" | "reset" | "auto"
  ) => void;
}

export const ShopSuperAppCatalogGrid: React.FC<ShopSuperAppCatalogGridProps> = ({
  filteredProducts,
  visibleCount,
  onLoadMore,
  wishlistIds,
  toggleWishlist,
  lang,
  isTr,
  accentColor,
  onViewProduct,
  formatConvertedPrice,
  handleCardBuy,
  applyFilterState,
}) => {
  return (
    <div className="flex-1 min-w-0 space-y-4">
      {filteredProducts.length === 0 ? (
        <div className="py-16 px-4 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {isTr
              ? "Seçtiğiniz filtrelere uygun ürün bulunamadı."
              : "No products match your filters."}
          </p>
          <button
            type="button"
            onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
            style={{ backgroundColor: accentColor }}
            className="min-h-[42px] px-5 rounded-xl text-white text-xs font-bold cursor-pointer"
          >
            {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.slice(0, visibleCount).map((p) => {
              const name = getLocalizedProductName(p, lang);
              const catName = getLocalizedProductCategory(p, lang);
              const stockCount = resolveProductStock(p);
              const isOut =
                stockCount <= 0 &&
                (p as any).is_sellable !== true &&
                (p as any).allow_backorder !== true;
              const isWish = wishlistIds.includes(p.id);
              const hasDisc = p.old_price && p.old_price > p.price;
              const discPct = hasDisc
                ? Math.round(((p.old_price! - p.price) / p.old_price!) * 100)
                : 0;
              const vars = resolveProductVariants(p);

              return (
                <article
                  key={p.id}
                  onClick={() => onViewProduct(p, filteredProducts)}
                  className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div className="relative w-full aspect-[4/5] shrink-0 bg-white dark:bg-slate-950 overflow-hidden">
                    <div className="absolute inset-0 p-2.5 flex items-center justify-center">
                      <ShopResilientImage
                        src={resolveProductImage(p)}
                        alt={name}
                        fallbackTitle={name}
                        className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    {/* Single clean status tag */}
                    {isOut ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-slate-900/85 text-white text-[10px] font-bold rounded-md">
                        {translateStoreBadge("Tükendi", lang)}
                      </span>
                    ) : discPct > 0 ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded-md tabular-nums">
                        -{discPct}%
                      </span>
                    ) : p.is_bestseller ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-bold rounded-md">
                        {translateStoreBadge("Çok Satan", lang)}
                      </span>
                    ) : null}

                    {/* Wishlist Heart */}
                    <button
                      type="button"
                      onClick={(e) => toggleWishlist(p.id, e)}
                      aria-label={isTr ? "Favorilere ekle" : "Save item"}
                      className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center shadow-xs cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWish
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {[p.brand, catName].filter(Boolean).join(" · ")}
                      </p>
                      <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 mt-0.5 leading-snug">
                        {name}
                      </h3>
                      {vars.length > 0 && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {vars.length} {isTr ? "seçenek" : "options"}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-bold tabular-nums block truncate">
                          {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                        </span>
                        {hasDisc && (
                          <span className="text-[11px] text-slate-400 line-through tabular-nums block">
                            {formatConvertedPrice(p.old_price!, p.currency || "TRY")}
                          </span>
                        )}
                      </div>

                      {!isOut && (
                        <button
                          type="button"
                          onClick={(e) => handleCardBuy(p, e)}
                          style={{ backgroundColor: accentColor }}
                          aria-label={isTr ? "Sepete Ekle" : "Add to Cart"}
                          className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl text-white flex items-center justify-center gap-1 text-xs font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          <span className="hidden sm:inline">{isTr ? "Ekle" : "Add"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredProducts.length > visibleCount && (
            <div className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={onLoadMore}
                className="min-h-[44px] px-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {isTr
                  ? `Daha Fazla Göster (${filteredProducts.length - visibleCount})`
                  : `Load More (${filteredProducts.length - visibleCount})`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
