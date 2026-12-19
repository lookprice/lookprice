import React, { useEffect, useState } from "react";
import { Plus, Minus, Flame, Sparkles, Utensils } from "lucide-react";
import { translateText } from "../../utils/translator";
import { parseAndFormatAllergens } from "../../utils/allergenHelpers";
import {
  DigitalMenuLang,
  TranslateFn,
  getProductImage,
  getProductPriceLabel,
  parseProductVariants,
} from "./digitalMenuHelpers";

const ProductThumbnail: React.FC<{
  src: string;
  alt: string;
  storeLogoUrl?: string;
  storeName?: string;
  theme?: string;
}> = ({ src, alt, storeLogoUrl, storeName, theme }) => {
  const [failed, setFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    setLogoFailed(false);
  }, [storeLogoUrl]);

  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  if (!src || failed) {
    if (storeLogoUrl && !logoFailed) {
      const containerTheme = isDark
        ? "from-slate-800 to-slate-700 border-slate-700"
        : isAmber
          ? "from-amber-50 to-stone-100 border-amber-200/70"
          : isEmerald
            ? "from-emerald-50 to-teal-50/70 border-emerald-100"
            : "from-slate-50 to-indigo-50/60 border-slate-200/80";

      return (
        <div
          className={`w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] rounded-xl bg-gradient-to-br ${containerTheme} border flex items-center justify-center p-2 shrink-0`}
        >
          <img
            src={storeLogoUrl}
            alt={storeName || alt}
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="max-h-[54px] max-w-full object-contain rounded-md opacity-90"
          />
        </div>
      );
    }

    return (
      <div
        className={`w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] rounded-xl border flex items-center justify-center shrink-0 ${
          isDark
            ? "bg-slate-700/70 border-slate-700 text-slate-400"
            : "bg-slate-100 border-slate-200/70 text-slate-300"
        }`}
      >
        <Utensils className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] rounded-xl object-cover shrink-0 shadow-2xs"
    />
  );
};

interface DigitalMenuProductGridProps {
  filteredProducts: any[];
  cart: any[];
  lang: DigitalMenuLang;
  t: TranslateFn;
  flippedProductId?: string | number | null;
  setFlippedProductId?: (id: string | number | null) => void;
  onOpenDetail: (product: any) => void;
  handleProductClick: (product: any) => void;
  updateQuantity: (index: number, delta: number) => void;
  removeFromCart: (index: number) => void;
  storeLogoUrl?: string;
  storeName?: string;
  theme?: string;
}

export const DigitalMenuProductGrid: React.FC<DigitalMenuProductGridProps> = ({
  filteredProducts,
  cart,
  lang,
  t,
  onOpenDetail,
  handleProductClick,
  updateQuantity,
  removeFromCart,
  storeLogoUrl,
  storeName,
  theme,
}) => {
  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  const cardCls = isDark
    ? "bg-slate-800/95 border-slate-700/80 hover:border-slate-600 text-white"
    : isAmber
      ? "bg-white border-amber-200/80 hover:border-amber-300 text-stone-900"
      : isEmerald
        ? "bg-white border-emerald-100 hover:border-emerald-300 text-slate-900"
        : "bg-white border-slate-200/80 hover:border-slate-300 text-slate-900";

  const descCls = isDark ? "text-slate-300" : isAmber ? "text-stone-600" : "text-slate-500";
  const metaCls = isDark ? "text-slate-400" : "text-slate-500";

  const priceCls = isDark
    ? "text-amber-400"
    : isAmber
      ? "text-amber-700"
      : isEmerald
        ? "text-emerald-700"
        : "text-indigo-600";

  const addBtnCls = isAmber
    ? "bg-amber-600 hover:bg-amber-700 text-white"
    : isEmerald
      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
      : isDark
        ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
        : "bg-slate-900 hover:bg-slate-800 text-white";

  const qtyWrapCls = isDark
    ? "bg-slate-900 border-slate-700 text-amber-300"
    : isAmber
      ? "bg-amber-50 border-amber-200 text-amber-800"
      : isEmerald
        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
        : "bg-indigo-50 border-indigo-200 text-indigo-700";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {filteredProducts.map((product, idx) => {
        const isBestsellerProduct = Boolean(product.is_bestseller);
        const { hasVars: pHasVars } = parseProductVariants(product);
        const cartIdx = cart.findIndex((item) => item.id === product.id && !item.selectedVariant);
        const cartItem = cartIdx > -1 ? cart[cartIdx] : null;
        const formattedAllergens = parseAndFormatAllergens(product.allergens, lang);
        const kcal = Number(product.calories || 0);
        const prepMin = Number(product.prep_time_min || 0);
        const portion = String(product.portion_size || "").trim();

        const metaParts: string[] = [];
        if (kcal > 0) metaParts.push(`${kcal} kcal`);
        if (portion) metaParts.push(portion);
        if (prepMin > 0) metaParts.push(`${prepMin} dk`);

        return (
          <article
            key={`menu-prod-${product.id || idx}-${idx}`}
            onClick={() => onOpenDetail(product)}
            className={`group p-2.5 sm:p-3 rounded-2xl border shadow-2xs hover:shadow-sm transition-all flex items-stretch gap-3 cursor-pointer ${cardCls}`}
          >
            {/* Left Thumbnail */}
            <ProductThumbnail
              src={getProductImage(product)}
              alt={translateText(product.name, lang)}
              storeLogoUrl={storeLogoUrl}
              storeName={storeName}
              theme={theme}
            />

            {/* Right Info */}
            <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[14px] leading-snug line-clamp-1">
                    {translateText(product.name, lang)}
                  </h3>
                  {isBestsellerProduct && (
                    <Flame
                      className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5"
                      aria-label={t("Popüler", "Popular", "Δημοφιλές")}
                    />
                  )}
                </div>

                {product.description ? (
                  <p className={`text-[12px] leading-snug line-clamp-2 mt-0.5 ${descCls}`}>
                    {translateText(product.description, lang)}
                  </p>
                ) : null}

                {(metaParts.length > 0 || formattedAllergens.length > 0) && (
                  <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px] ${metaCls}`}>
                    {metaParts.length > 0 && (
                      <span className="tabular-nums">{metaParts.join(" · ")}</span>
                    )}
                    {formattedAllergens.length > 0 && (
                      <span className="inline-flex items-center gap-1" title={formattedAllergens.map((a) => a.label).join(", ")}>
                        {metaParts.length > 0 && <span>·</span>}
                        {formattedAllergens.slice(0, 3).map((alg) => (
                          <span key={alg.id + alg.label}>{alg.icon}</span>
                        ))}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 mt-2">
                <p className={`font-bold text-[14px] leading-none tabular-nums ${priceCls}`}>
                  {getProductPriceLabel(product)}
                </p>

                {cartItem && !pHasVars ? (
                  <div
                    className={`flex items-center border rounded-xl overflow-hidden ${qtyWrapCls}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (cartItem.quantity === 1) {
                          removeFromCart(cartIdx);
                        } else {
                          updateQuantity(cartIdx, -1);
                        }
                      }}
                      className="h-8 w-8 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                      aria-label={t("Azalt", "Decrease", "Μείωση")}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center text-[12px] font-semibold tabular-nums">
                      {cartItem.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(cartIdx, 1)}
                      className="h-8 w-8 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                      aria-label={t("Artır", "Increase", "Αύξηση")}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (pHasVars) {
                        onOpenDetail(product);
                      } else {
                        handleProductClick(product);
                      }
                    }}
                    className={`h-8 px-3 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1 transition-colors shadow-2xs cursor-pointer active:scale-95 ${addBtnCls}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{pHasVars ? t("Seç", "Select", "Επιλογή") : t("Ekle", "Add", "Προσθήκη")}</span>
                  </button>
                )}
              </div>
            </div>
          </article>
        );
      })}

      {filteredProducts.length === 0 && (
        <div
          className={`col-span-full text-center py-12 px-4 rounded-3xl border shadow-2xs ${
            isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-700"
          }`}
        >
          <Sparkles className="w-8 h-8 opacity-40 mx-auto mb-2" />
          <p className="text-sm font-semibold">
            {t(
              "Eşleşen ürün bulunamadı.",
              "No matching products found.",
              "Δεν βρέθηκαν προϊόντα που να ταιριάζουν."
            )}
          </p>
          <p className={`text-xs mt-1 leading-relaxed ${metaCls}`}>
            {t(
              "Farklı bir arama kelimesi yazmayı veya kategorileri incelemeyi deneyebilirsiniz.",
              "Try typing another search term or exploring other categories.",
              "Δοκιμάστε να πληκτρολογήσετε έναν άλλο όρο αναζήτησης ή να εξερευνήσετε άλλες κατηγορίες."
            )}
          </p>
        </div>
      )}
    </div>
  );
};
