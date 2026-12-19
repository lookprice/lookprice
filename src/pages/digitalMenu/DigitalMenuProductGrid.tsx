import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Plus,
  Minus,
  Flame,
  Sparkles,
  FlaskConical,
  RotateCcw,
  Clock,
  Utensils,
  Zap,
} from "lucide-react";
import { translateText } from "../../utils/translator";
import { parseAndFormatAllergens } from "../../utils/allergenHelpers";
import {
  DigitalMenuLang,
  TranslateFn,
  getRecipeItems,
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

  if (!src || failed) {
    if (storeLogoUrl && !logoFailed) {
      const containerTheme =
        theme === "dark_bistro"
          ? "from-slate-800 via-slate-900 to-slate-800 border-slate-700/80"
          : theme === "warm_amber"
            ? "from-amber-50/90 via-stone-50 to-orange-50/70 border-amber-200/70"
            : theme === "fresh_emerald"
              ? "from-emerald-50/85 via-white to-teal-50/60 border-emerald-100"
              : "from-slate-50 via-white to-indigo-50/60 border-slate-200/80";

      return (
        <div
          className={`w-full h-[88px] rounded-xl bg-gradient-to-br ${containerTheme} border relative overflow-hidden flex items-center justify-center p-2`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.65)_0%,transparent_72%)] pointer-events-none"
          />
          <div className="relative px-2.5 py-1.5 rounded-xl bg-white/95 border border-black/5 shadow-2xs flex items-center justify-center max-w-[82%] max-h-[64px]">
            <img
              src={storeLogoUrl}
              alt={storeName || alt}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="max-h-[46px] max-w-full w-auto h-auto object-contain rounded-md"
            />
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-[88px] rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-100 flex items-center justify-center text-slate-300">
        <Utensils className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-[88px] object-cover rounded-xl shadow-2xs filter contrast-105 saturate-105"
    />
  );
};

interface DigitalMenuProductGridProps {
  filteredProducts: any[];
  cart: any[];
  lang: DigitalMenuLang;
  t: TranslateFn;
  flippedProductId: string | number | null;
  setFlippedProductId: (id: string | number | null) => void;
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
  flippedProductId,
  setFlippedProductId,
  handleProductClick,
  updateQuantity,
  removeFromCart,
  storeLogoUrl,
  storeName,
  theme,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {filteredProducts.map((product, idx) => {
        const isBestsellerProduct = product.is_bestseller;
        const { hasVars: pHasVars } = parseProductVariants(product);
        const cartItem = cart.find((item) => item.id === product.id);
        const recipeList = getRecipeItems(product);
        const hasRecipe = recipeList.length > 0;

        const formattedAllergens = parseAndFormatAllergens(product.allergens, lang);
        const hasNutritionsOrAllergens =
          formattedAllergens.length > 0 ||
          Number(product.calories) > 0 ||
          !!product.portion_size ||
          Number(product.prep_time_min) > 0;
        const hasDetailsToFlip = hasRecipe || hasNutritionsOrAllergens;
        const isFlipped = flippedProductId === product.id;

        return (
          <div
            key={`menu-prod-${product.id || idx}-${idx}`}
            className="w-full relative h-[212px]"
            style={{ perspective: "1000px" }}
          >
            <motion.div
              animate={
                isFlipped
                  ? { rotateY: 180 }
                  : hasDetailsToFlip && !prefersReducedMotion
                    ? { rotateY: [0, -8, 0, 5, 0] }
                    : { rotateY: 0 }
              }
              transition={
                isFlipped
                  ? { duration: 0.45, ease: [0.4, 0, 0.2, 1] }
                  : hasDetailsToFlip && !prefersReducedMotion
                    ? { duration: 2.5, repeat: Infinity, repeatDelay: 4.5, ease: "easeInOut" }
                    : { duration: 0.25 }
              }
              style={{ transformStyle: "preserve-3d" }}
              className="w-full h-full relative"
            >
              {/* FRONT SIDE */}
              <div
                onClick={() => {
                  if (pHasVars) handleProductClick(product);
                }}
                className={`absolute inset-0 w-full h-full bg-white p-2 rounded-2xl shadow-2xs border border-slate-200/70 flex flex-col hover:shadow-sm transition-all ${
                  pHasVars ? "cursor-pointer" : ""
                }`}
                style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
              >
                {/* Bestseller Badge */}
                {isBestsellerProduct && (
                  <span className="absolute top-1.5 left-1.5 z-10 bg-orange-500 text-white text-[8.5px] font-semibold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-2xs">
                    <Flame className="w-2.5 h-2.5 text-white" />
                    {t("POPÜLER", "POPULAR", "ΔΗΜΟΦΙΛΗ")}
                  </span>
                )}

                {/* Recipe / Nutrition Flip Hint Button */}
                {hasDetailsToFlip && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFlippedProductId(product.id);
                    }}
                    className="absolute top-1.5 right-1.5 z-20 h-5 px-1.5 bg-slate-900/85 hover:bg-indigo-600 text-white font-semibold text-[8.5px] rounded-full flex items-center gap-1 shadow-xs border border-white/25 cursor-pointer hover:scale-105 active:scale-95 transition-all"
                    title={t(
                      "İçerik, Kalori ve Alerjen Bilgileri (Çevir)",
                      "Recipe & Nutrition (Flip)",
                      "Συστατικά (Περιστροφή)"
                    )}
                  >
                    <RotateCcw className="h-2.5 w-2.5 text-amber-300" />
                    <span>{t("Detay", "Details", "Λεπτομ.")}</span>
                  </button>
                )}

                <div className="relative mb-1.5">
                  <ProductThumbnail
                    src={getProductImage(product)}
                    alt={translateText(product.name, lang)}
                    storeLogoUrl={storeLogoUrl}
                    storeName={storeName}
                    theme={theme}
                  />

                  {Number(product.calories) > 0 && (
                    <span className="absolute bottom-1 right-1 bg-black/75 backdrop-blur-xs text-amber-300 font-semibold text-[8.5px] px-1.5 py-0.5 rounded-md flex items-center gap-0.5 tabular-nums">
                      <Zap className="w-2.5 h-2.5 text-amber-400" />
                      {product.calories} kcal
                    </span>
                  )}
                </div>

                <h3 className="font-semibold text-slate-900 text-[12px] line-clamp-1 leading-snug">
                  {translateText(product.name, lang)}
                </h3>

                {product.description ? (
                  <p className="text-[10px] text-slate-500 font-normal line-clamp-1 mt-0.5 leading-snug">
                    {translateText(product.description, lang)}
                  </p>
                ) : (
                  <div className="h-3.5 mt-0.5">
                    {formattedAllergens.length > 0 && (
                      <div className="flex gap-1 overflow-hidden">
                        {formattedAllergens.slice(0, 3).map((alg) => (
                          <span
                            key={alg.id + alg.label}
                            className="text-[8.5px] text-slate-600 font-medium bg-slate-100 px-1 py-0.2 rounded"
                            title={alg.label}
                          >
                            {alg.icon} {alg.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between items-center mt-auto pt-1 border-t border-slate-100">
                  <div>
                    <p className="text-indigo-600 font-bold text-[12px] leading-tight tabular-nums">
                      {getProductPriceLabel(product)}
                    </p>
                    {product.portion_size && (
                      <p className="text-[8.5px] text-slate-400 font-medium leading-none mt-0.5 truncate">
                        {product.portion_size}
                      </p>
                    )}
                  </div>

                  {/* Dynamic Quantity Selector for fast cart updates */}
                  {cartItem && !pHasVars ? (
                    <div
                      className="flex items-center bg-indigo-50 border border-indigo-100 rounded-lg overflow-hidden shadow-2xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => {
                          const cartIdx = cart.findIndex((item) => item.id === product.id);
                          if (cartIdx > -1) {
                            if (cart[cartIdx].quantity === 1) {
                              removeFromCart(cartIdx);
                            } else {
                              updateQuantity(cartIdx, -1);
                            }
                          }
                        }}
                        className="px-2 py-1 hover:bg-indigo-100 text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <span className="px-1 text-center text-[11px] font-semibold text-indigo-700 min-w-[1rem] tabular-nums">
                        {cartItem.quantity}
                      </span>
                      <button
                        onClick={() => {
                          const cartIdx = cart.findIndex((item) => item.id === product.id);
                          if (cartIdx > -1) {
                            updateQuantity(cartIdx, 1);
                          }
                        }}
                        className="px-2 py-1 hover:bg-indigo-100 text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleProductClick(product);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-2.5 py-1 rounded-lg text-[10.5px] flex items-center gap-0.5 transition-colors shadow-2xs cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />{" "}
                      {pHasVars ? t("Seç", "Select", "Επιλογή") : t("Ekle", "Add", "Προσθήκη")}
                    </button>
                  )}
                </div>
              </div>

              {/* BACK SIDE (Secret Recipe, Nutrition & Allergen Details Flip Card) */}
              <div
                className="absolute inset-0 w-full h-full bg-slate-900 rounded-2xl p-3 flex flex-col justify-between text-white border border-slate-800"
                style={{
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
                }}
              >
                <div className="space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FlaskConical className="h-3.5 w-3.5 text-amber-400 animate-pulse shrink-0" />
                      <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 truncate">
                        {t("İÇERİK & BESİN DEĞERİ", "RECIPE & NUTRITION", "ΣΥΝΤΑΓΗ & ΔΙΑΤΡΟΦΗ")}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setFlippedProductId(null);
                      }}
                      className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer border border-slate-700 shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                  <h4 className="font-extrabold text-white text-xs truncate leading-tight">
                    {product.name}
                  </h4>

                  {/* Quick Nutrition Chips */}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {Number(product.calories) > 0 && (
                      <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                        <Zap className="w-2.5 h-2.5 text-amber-400" />
                        {product.calories} kcal
                      </span>
                    )}
                    {product.portion_size && (
                      <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                        <Utensils className="w-2.5 h-2.5 text-slate-400" />
                        {product.portion_size}
                      </span>
                    )}
                    {Number(product.prep_time_min) > 0 && (
                      <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5 text-slate-400" />~{product.prep_time_min} dk
                      </span>
                    )}
                  </div>
                </div>

                {/* Scrollable Middle: Recipe bars and Allergen badges */}
                <div className="flex-1 my-1.5 space-y-2 overflow-y-auto pr-1 select-none scrollbar-none">
                  {recipeList.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                        {t("Reçete Malzemeleri", "Recipe Ingredients", "Συστατικά")}
                      </p>
                      {recipeList.map((item: any, itemIdx: number) => {
                        const totalAmount = recipeList.reduce(
                          (sum: number, i: any) => sum + (parseFloat(i.amount) || 0),
                          0
                        );
                        const percent =
                          totalAmount > 0
                            ? (((parseFloat(item.amount) || 0) / totalAmount) * 100).toFixed(0)
                            : "35";
                        return (
                          <div key={itemIdx} className="space-y-0.5">
                            <div className="flex justify-between items-center text-[10px] font-bold">
                              <span className="text-slate-300 truncate max-w-[70%]">
                                {item.ingredient_name}
                              </span>
                              <span className="text-amber-400 font-mono text-[9px] shrink-0">
                                {item.amount} {item.ingredient_unit}
                              </span>
                            </div>
                            <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden flex">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: isFlipped ? `${percent}%` : 0 }}
                                transition={{ duration: 0.6, delay: itemIdx * 0.08 }}
                                className="bg-gradient-to-r from-amber-500 to-rose-500 h-full rounded-full"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {formattedAllergens.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-slate-800/80">
                      <p className="text-[8px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                        {t("Alerjen & Diyet Uyarıları", "Allergens & Dietary", "Αλλεργιογόνα")}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {formattedAllergens.map((alg) => (
                          <span
                            key={alg.id + alg.label}
                            className="text-[9px] font-bold bg-slate-800 text-slate-200 border border-slate-700 px-1.5 py-0.5 rounded-md flex items-center gap-1"
                          >
                            <span>{alg.icon}</span>
                            <span>{alg.label}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-1.5 border-t border-slate-800 flex justify-between items-center shrink-0">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    HoReCaLP
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProductClick(product);
                    }}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-2.5 py-1 rounded-lg text-[9px] flex items-center gap-0.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-2.5 h-2.5" />{" "}
                    {pHasVars ? t("Seç", "Select", "Επιλογή") : t("Ekle", "Add", "Προσθήκη")}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        );
      })}

      {filteredProducts.length === 0 && (
        <div className="col-span-2 text-center py-12 px-4 bg-white rounded-3xl border border-slate-100 shadow-xs">
          <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">
            {t(
              "Eşleşen ürün bulunamadı.",
              "No matching products found.",
              "Δεν βρέθηκαν προϊόντα που να ταιριάζουν."
            )}
          </p>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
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
