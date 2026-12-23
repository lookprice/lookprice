import React from "react";
import { Heart } from "lucide-react";
import { Product } from "../../../types";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../../utils/storefrontTranslation";
import { resolveProductImage } from "../../../utils/shopFacetEngine";
import { ShopResilientImage } from "../shopThemeTypes";
import { SuperAppTab } from "./ShopSuperAppHeader";

interface ShopSuperAppFavoritesTabProps {
  wishlistProducts: Product[];
  lang: string;
  isTr: boolean;
  accentColor: string;
  setAppTab: (tab: SuperAppTab) => void;
  onViewProduct: (product: Product, list?: Product[]) => void;
  toggleWishlist: (id: string | number, e?: React.MouseEvent) => void;
  formatConvertedPrice: (amount: number, sourceCurrency?: string) => string;
  handleCardBuy: (p: Product, e: React.MouseEvent) => void;
}

export const ShopSuperAppFavoritesTab: React.FC<ShopSuperAppFavoritesTabProps> = ({
  wishlistProducts,
  lang,
  isTr,
  accentColor,
  setAppTab,
  onViewProduct,
  toggleWishlist,
  formatConvertedPrice,
  handleCardBuy,
}) => {
  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">
          {isTr ? "Favorilerim" : "Saved Items"} ({wishlistProducts.length})
        </h1>
        <button
          type="button"
          onClick={() => setAppTab("home")}
          className="text-xs font-semibold hover:underline cursor-pointer"
          style={{ color: accentColor }}
        >
          {isTr ? "Alışverişe Devam Et" : "Continue Shopping"}
        </button>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <Heart className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            {isTr ? "Henüz favori ürün eklemediniz." : "No saved items yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {wishlistProducts.map((p) => {
            const name = getLocalizedProductName(p, lang);
            return (
              <div
                key={p.id}
                onClick={() => onViewProduct(p, wishlistProducts)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="relative w-full aspect-[4/5] shrink-0 bg-white dark:bg-slate-950 overflow-hidden">
                  <div className="absolute inset-0 p-2.5 flex items-center justify-center">
                    <ShopResilientImage
                      src={resolveProductImage(p)}
                      alt={name}
                      fallbackTitle={name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => toggleWishlist(p.id, e)}
                    className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                  </button>
                </div>
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {p.brand || getLocalizedProductCategory(p, lang)}
                    </p>
                    <h3 className="text-xs sm:text-sm font-semibold line-clamp-2 mt-0.5">{name}</h3>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-bold tabular-nums">
                      {formatConvertedPrice(p.price || 0, p.currency || "TRY")}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleCardBuy(p, e)}
                      style={{ backgroundColor: accentColor }}
                      className="min-h-[36px] px-3 rounded-xl text-white text-xs font-bold cursor-pointer"
                    >
                      {isTr ? "Ekle" : "Add"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
