import React from "react";
import { ArrowUpRight, GitCompare, X } from "lucide-react";
import { Product } from "../../../types";
import {
  translateStoreBadge,
  getLocalizedProductName,
} from "../../../utils/storefrontTranslation";
import {
  extractProductAttributePairs,
  translateFacetValue,
  resolveProductImage,
  resolveProductStock,
} from "../../../utils/shopFacetEngine";
import { ShopResilientImage } from "../shopThemeTypes";

interface ShopProTechCompareOverlayProps {
  compareProducts: Product[];
  compareAttrKeys: { keySlug: string; label: string }[];
  isCompareModalOpen: boolean;
  setIsCompareModalOpen: (open: boolean) => void;
  onClearCompare: () => void;
  onViewProduct: (product: Product, list?: Product[]) => void;
  formatConvertedPrice: (price: number, currency: string) => string;
  lang: string;
  isTr: boolean;
  accentColor: string;
}

export const ShopProTechCompareOverlay: React.FC<
  ShopProTechCompareOverlayProps
> = ({
  compareProducts,
  compareAttrKeys,
  isCompareModalOpen,
  setIsCompareModalOpen,
  onClearCompare,
  onViewProduct,
  formatConvertedPrice,
  lang,
  isTr,
  accentColor,
}) => {
  if (compareProducts.length === 0) return null;

  return (
    <>
      {/* Floating Comparison Bar */}
      <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3 border border-slate-700 dark:border-slate-300">
        <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
          <GitCompare className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {isTr
              ? `${compareProducts.length}/3 ürün karşılaştırmaya seçildi`
              : `${compareProducts.length}/3 items selected to compare`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearCompare}
            className="px-2.5 py-1.5 text-xs opacity-75 hover:opacity-100 cursor-pointer"
          >
            {isTr ? "Temizle" : "Clear"}
          </button>
          <button
            type="button"
            onClick={() => setIsCompareModalOpen(true)}
            style={{ backgroundColor: accentColor }}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
          >
            {isTr ? "Karşılaştır" : "Compare Now"}
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal */}
      {isCompareModalOpen && (
        <div className="fixed inset-0 z-[155] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <GitCompare className="w-4 h-4" style={{ color: accentColor }} />
                <span>
                  {isTr
                    ? "Teknik Özellik Karşılaştırması"
                    : "Side-by-Side Comparison"}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 text-slate-500 font-semibold w-36">
                      {isTr ? "Özellik" : "Attribute"}
                    </th>
                    {compareProducts.map((cp) => (
                      <th
                        key={cp.id}
                        className="py-3 px-3 min-w-[160px] align-top"
                      >
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-2">
                          <ShopResilientImage
                            src={resolveProductImage(cp)}
                            alt={getLocalizedProductName(cp, lang)}
                          />
                        </div>
                        <p className="font-bold text-sm line-clamp-2">
                          {getLocalizedProductName(cp, lang)}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">
                      {isTr ? "Fiyat" : "Price"}
                    </td>
                    {compareProducts.map((cp) => (
                      <td
                        key={cp.id}
                        className="py-3 px-3 font-bold text-sm tabular-nums"
                      >
                        {formatConvertedPrice(
                          cp.price || 0,
                          cp.currency || "TRY"
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">
                      {isTr ? "Marka" : "Brand"}
                    </td>
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3">
                        {cp.brand || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">
                      {isTr ? "Stok" : "Stock"}
                    </td>
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 tabular-nums">
                        {resolveProductStock(cp) > 0
                          ? translateStoreBadge("Stokta", lang)
                          : translateStoreBadge("Tükendi", lang)}
                      </td>
                    ))}
                  </tr>
                  {compareAttrKeys.map((attr) => (
                    <tr key={attr.keySlug}>
                      <td className="py-3 pr-4 font-semibold text-slate-500">
                        {attr.label}
                      </td>
                      {compareProducts.map((cp) => {
                        const vals = extractProductAttributePairs(cp)
                          .filter((a) => a.keySlug === attr.keySlug)
                          .map((a) => translateFacetValue(a.value, lang));
                        return (
                          <td key={cp.id} className="py-3 px-3">
                            {vals.length > 0 ? vals.join(", ") : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-3 pr-4" />
                    {compareProducts.map((cp) => (
                      <td key={cp.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCompareModalOpen(false);
                            onViewProduct(cp, compareProducts);
                          }}
                          style={{ backgroundColor: accentColor }}
                          className="px-3.5 py-2 rounded-xl text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isTr ? "İncele" : "View"}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
