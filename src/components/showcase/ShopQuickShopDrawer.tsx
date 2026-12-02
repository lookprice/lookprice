import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShoppingBag, ArrowUpRight, Check, Package, Plus, Minus } from "lucide-react";
import { Product } from "../../types";
import { useVisitorCurrency } from "../../services/currencyService";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../utils/storefrontTranslation";
import {
  resolveProductImage,
  resolveProductVariants,
  resolveProductStock,
  resolveColorHex,
  translateFacetKey,
  translateFacetValue,
} from "../../utils/shopFacetEngine";
import { normalizeImageUrl } from "../../utils/imageUtils";

interface ShopQuickShopDrawerProps {
  product: Product | null;
  onClose: () => void;
  onAddToBasket: (productWithVariant: Product) => void;
  onOpenFullDetails: (product: Product) => void;
  lang: string;
  store?: any;
  accentColor?: string;
}

export const ShopQuickShopDrawer: React.FC<ShopQuickShopDrawerProps> = ({
  product,
  onClose,
  onAddToBasket,
  onOpenFullDetails,
  lang,
  store,
  accentColor = "#2563eb",
}) => {
  const isTr = lang === "tr";
  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    store?.currency_rates || store?.branding?.currency_rates
  );

  const variants = useMemo(() => resolveProductVariants(product), [product]);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setQty(1);
    setAddedFeedback(false);
  }, [product?.id]);

  const activeVariant = variants[selectedVariantIdx] || null;

  // Group attributes cleanly for display
  const attributeOptions = useMemo(() => {
    if (!variants.length) return [];
    const map = new Map<string, { rawKey: string; values: Map<string, { idx: number; hex?: string }> }>();
    variants.forEach((v, idx) => {
      if (v.color_name) {
        if (!map.has("Renk")) map.set("Renk", { rawKey: "Renk", values: new Map() });
        if (!map.get("Renk")!.values.has(v.color_name)) {
          map.get("Renk")!.values.set(v.color_name, {
            idx,
            hex: resolveColorHex(v.color_name, v.color_code),
          });
        }
      }
      if (v.size) {
        if (!map.has("Beden")) map.set("Beden", { rawKey: "Beden", values: new Map() });
        if (!map.get("Beden")!.values.has(v.size)) {
          map.get("Beden")!.values.set(v.size, { idx });
        }
      }
      if (v.attributes && typeof v.attributes === "object") {
        Object.entries(v.attributes).forEach(([k, val]) => {
          const strVal = String(val || "").trim();
          if (!strVal) return;
          if (!map.has(k)) map.set(k, { rawKey: k, values: new Map() });
          if (!map.get(k)!.values.has(strVal)) {
            const isCol = k.toLowerCase().includes("renk") || k.toLowerCase().includes("color");
            map.get(k)!.values.set(strVal, {
              idx,
              hex: isCol ? resolveColorHex(strVal, v.color_code) : undefined,
            });
          }
        });
      }
    });
    return Array.from(map.entries()).map(([rawKey, grp]) => ({
      rawKey,
      label: translateFacetKey(rawKey, lang),
      options: Array.from(grp.values.entries()).map(([val, meta]) => ({
        value: val,
        label: translateFacetValue(val, lang),
        variantIdx: meta.idx,
        hex: meta.hex,
      })),
    }));
  }, [variants, lang]);

  if (!product) return null;

  const rawImg = activeVariant?.image_url || resolveProductImage(product);
  const imgUrl = normalizeImageUrl(rawImg) || rawImg;
  const price = Number(activeVariant?.price ?? product.price ?? 0);
  const stockCount = activeVariant?.stock_quantity !== undefined
    ? Number(activeVariant.stock_quantity)
    : resolveProductStock(product);
  const isOutOfStock = stockCount <= 0 && (product as any).is_sellable !== true && (product as any).allow_backorder !== true;
  const localizedName = getLocalizedProductName(product, lang);
  const localizedCat = getLocalizedProductCategory(product, lang);

  const handleConfirmAdd = () => {
    if (isOutOfStock) return;
    const itemToAdd: any = activeVariant
      ? {
          ...product,
          price,
          selected_variant: activeVariant,
          variant_id: activeVariant.id,
          variant_name: activeVariant.name || [activeVariant.color_name, activeVariant.size].filter(Boolean).join(" / "),
        }
      : { ...product };
    for (let i = 0; i < qty; i++) {
      onAddToBasket(itemToAdd);
    }
    setAddedFeedback(true);
    setTimeout(() => {
      setAddedFeedback(false);
      onClose();
    }, 550);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[155] flex items-end sm:items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ y: "100%", opacity: 0.9 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.9 }}
          transition={{ type: "spring", damping: 30, stiffness: 330 }}
          className="relative z-10 w-full sm:max-w-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[88dvh] flex flex-col"
        >
          {/* Mobile handle */}
          <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          <div className="p-5 overflow-y-auto space-y-5">
            {/* Top Product Summary */}
            <div className="flex gap-4 items-start">
              <div className="w-24 h-28 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center p-1.5">
                {imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={localizedName}
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full w-auto h-auto object-contain object-center mx-auto my-auto block"
                  />
                ) : (
                  <Package className="w-8 h-8 text-slate-400" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {[product.brand, localizedCat].filter(Boolean).join(" · ")}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={isTr ? "Kapat" : "Close"}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-base font-bold leading-snug line-clamp-2">{localizedName}</h3>

                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-xl font-bold tabular-nums" style={{ color: accentColor }}>
                    {formatConvertedPrice(price, product.currency || "TRY")}
                  </span>
                  {product.old_price && product.old_price > price && (
                    <span className="text-xs text-slate-400 line-through tabular-nums">
                      {formatConvertedPrice(product.old_price, product.currency || "TRY")}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dynamic Variant Attributes */}
            {attributeOptions.length > 0 && (
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                {attributeOptions.map((grp) => (
                  <div key={grp.rawKey} className="space-y-2">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
                      {grp.label}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {grp.options.map((opt) => {
                        const isSel = opt.variantIdx === selectedVariantIdx;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSelectedVariantIdx(opt.variantIdx)}
                            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 ${
                              isSel
                                ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {opt.hex && (
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: opt.hex }}
                              />
                            )}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Standalone Variant Selector fallback if variants only have name */}
            {variants.length > 1 && attributeOptions.length === 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
                  {isTr ? "Seçenek" : "Variant"}
                </span>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => (
                    <button
                      key={v.id || idx}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        idx === selectedVariantIdx
                          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      }`}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="min-h-[44px] w-11 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    className="min-h-[44px] w-11 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  disabled={isOutOfStock}
                  style={{ backgroundColor: isOutOfStock ? undefined : accentColor }}
                  className={`flex-1 min-h-[48px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                    isOutOfStock
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                      : "text-white shadow-lg hover:brightness-110"
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{isTr ? "Sepete Eklendi" : "Added to Cart"}</span>
                    </>
                  ) : isOutOfStock ? (
                    <span>{isTr ? "Stokta Yok" : "Out of Stock"}</span>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>{isTr ? "Sepete Ekle" : "Add to Cart"}</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullDetails(product);
                }}
                className="w-full min-h-[42px] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{isTr ? "Tüm Ürün Detayları & Değerlendirmeler" : "Full Product Details & Reviews"}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
