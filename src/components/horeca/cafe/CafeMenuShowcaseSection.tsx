import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Utensils, Flame, AlertCircle } from "lucide-react";
import { Store, Product } from "../../../types";
import { formatAllergensText } from "../../../utils/allergenHelpers";
import {
  getLocalizedProductName,
  getLocalizedProductDescription,
  translateStoreCategory,
  translateStoreBadge
} from "../../../utils/storefrontTranslation";

const CafeMenuThumb: React.FC<{
  src?: string;
  alt: string;
  storeLogoUrl?: string;
  storeName?: string;
  isLightTheme: boolean;
  isAmberTheme: boolean;
  isEmeraldTheme: boolean;
}> = ({ src, alt, storeLogoUrl, storeName, isLightTheme, isAmberTheme, isEmeraldTheme }) => {
  const [failed, setFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    setLogoFailed(false);
  }, [storeLogoUrl]);

  const cleanSrc = typeof src === "string" && src.trim() && !src.includes("undefined") && !src.includes("null") ? src.trim() : "";

  if (cleanSrc && !failed) {
    return (
      <img
        src={cleanSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover opacity-100 filter brightness-100"
      />
    );
  }

  if (storeLogoUrl && !logoFailed) {
    const bgClass = !isLightTheme && !isAmberTheme && !isEmeraldTheme
      ? "from-slate-800 via-slate-900 to-slate-800"
      : isAmberTheme
        ? "from-amber-50/90 via-stone-50 to-orange-50/70"
        : isEmeraldTheme
          ? "from-emerald-50/85 via-white to-teal-50/60"
          : "from-slate-50 via-white to-indigo-50/50";

    return (
      <div className={`w-full h-full bg-gradient-to-br ${bgClass} flex items-center justify-center p-2`}>
        <div className="px-2 py-1.5 rounded-lg bg-white/95 border border-black/5 shadow-2xs flex items-center justify-center max-w-[88%] max-h-[80%]">
          <img
            src={storeLogoUrl}
            alt={storeName || alt}
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="max-h-12 max-w-full w-auto h-auto object-contain rounded-sm"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full h-full flex items-center justify-center ${isLightTheme ? "text-slate-400" : "text-slate-600"}`}>
      <Utensils className="w-6 h-6" />
    </div>
  );
};

interface CafeMenuShowcaseSectionProps {
  store: Store;
  lang: string;
  isTr: boolean;
  isLightTheme: boolean;
  isAmberTheme: boolean;
  isEmeraldTheme: boolean;
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  filteredProducts: Product[];
  onViewProduct: (product: Product) => void;
  converterEnabled: boolean;
  formatConvertedPrice: (amount: number, fromCurr: string, showOriginal?: boolean) => string;
}

export const CafeMenuShowcaseSection: React.FC<CafeMenuShowcaseSectionProps> = ({
  store,
  lang,
  isTr,
  isLightTheme,
  isAmberTheme,
  isEmeraldTheme,
  categories,
  selectedCategory,
  setSelectedCategory,
  filteredProducts,
  onViewProduct,
  converterEnabled,
  formatConvertedPrice
}) => {
  const storeLogoUrl = String(store?.logo_url || store?.branding?.logo_url || "").trim();
  const storeDisplayName = String(store?.branding?.store_name || store?.name || "").trim();
  return (
    <section id="menu" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 transition-colors">
      <div className="text-center max-w-xl mx-auto space-y-1.5 mb-8">
        <div className={`text-[10px] font-extrabold uppercase tracking-widest ${
          isLightTheme ? "text-slate-500" : isAmberTheme ? "text-amber-600" : isEmeraldTheme ? "text-emerald-600" : "text-slate-400"
        }`}>{isTr ? "SEÇKİN LEZZETLERİMİZ" : "OUR DISHES"}</div>
        <h2 className={`text-2xl md:text-3xl font-black tracking-tight font-sans ${
          isLightTheme ? "text-slate-900" : "text-white"
        }`}>
          {isTr ? "Günün Öne Çıkan Menüsü" : "Signature Specialties"}
        </h2>
      </div>

      {/* COMPACT MICRO CATEGORY TABS */}
      <div className="flex flex-wrap justify-center gap-1.5 mb-8">
        <button
          onClick={() => setSelectedCategory("all")}
          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
            selectedCategory === "all"
              ? (isLightTheme ? "bg-slate-900 text-white shadow-xs" : isAmberTheme ? "bg-amber-600 text-white shadow-xs" : isEmeraldTheme ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 text-slate-950 shadow-xs")
              : (isLightTheme ? "bg-white text-slate-700 hover:text-slate-950 border border-slate-200" : "bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800")
          }`}
        >
          {isTr ? "TÜMÜ" : "ALL"}
        </button>
        <button
          onClick={() => setSelectedCategory("bestsellers")}
          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer ${
            selectedCategory === "bestsellers"
              ? (isLightTheme ? "bg-slate-900 text-white shadow-xs" : isAmberTheme ? "bg-amber-600 text-white shadow-xs" : isEmeraldTheme ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 text-slate-950 shadow-xs")
              : (isLightTheme ? "bg-white text-slate-700 hover:text-slate-950 border border-slate-200" : "bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800")
          }`}
        >
          <Flame className="w-3 h-3 text-orange-400" />
          {isTr ? "EN ÇOK SATANLAR" : "BESTSELLERS"}
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              selectedCategory === cat
                ? (isLightTheme ? "bg-slate-900 text-white shadow-xs" : isAmberTheme ? "bg-amber-600 text-white shadow-xs" : isEmeraldTheme ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 text-slate-950 shadow-xs")
                : (isLightTheme ? "bg-white text-slate-700 hover:text-slate-950 border border-slate-200" : "bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800")
            }`}
          >
            {translateStoreCategory(cat, lang).toUpperCase()}
          </button>
        ))}
      </div>

      {/* Gourmet Menu Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <AnimatePresence mode="popLayout">
          {filteredProducts.map((product) => {
            const localizedName = getLocalizedProductName(product, lang);
            const productDesc = getLocalizedProductDescription(product, lang) || (isTr ? "Özenle hazırlanan taze, eşsiz yerel lezzetler." : "Fresh culinary specialties prepared with premium ingredients.");
            const ingredients = (product as any).ingredients || (product.sector_data as any)?.ingredients || (product as any).recipe;
            const allergens = product.allergens || (product.sector_data as any)?.allergens;
            const calories = product.calories || (product.sector_data as any)?.calories;
            const prepTime = product.prep_time_min || (product.sector_data as any)?.prep_time_min;
            const portion = product.portion_size || (product.sector_data as any)?.portion_size;

            return (
              <motion.div
                layout
                key={product.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className={`group p-3.5 sm:p-4 rounded-2xl border shadow-xs transition-all duration-200 flex gap-3 sm:gap-4 relative ${
                  isLightTheme ? "bg-white border-slate-200/90 text-slate-900 shadow-xs" :
                  isAmberTheme ? "bg-white border-amber-200/80 text-stone-900 shadow-xs" :
                  isEmeraldTheme ? "bg-white border-emerald-100 text-slate-900 shadow-xs" :
                  "bg-slate-900 border-slate-800/80 text-white"
                }`}
              >
                <div className={`relative h-22 w-22 sm:h-24 sm:w-24 shrink-0 rounded-xl overflow-hidden border ${
                  isLightTheme ? "bg-slate-100 border-slate-200" : "bg-slate-950 border-slate-800"
                }`}>
                  <CafeMenuThumb
                    src={product.image_url}
                    alt={localizedName}
                    storeLogoUrl={storeLogoUrl}
                    storeName={storeDisplayName}
                    isLightTheme={isLightTheme}
                    isAmberTheme={isAmberTheme}
                    isEmeraldTheme={isEmeraldTheme}
                  />
                  {product.is_bestseller && (
                    <div className="absolute top-1 left-1 bg-slate-950/90 text-amber-400 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-slate-800 flex items-center gap-0.5 z-10">
                      <Flame className="w-2 h-2 text-amber-400 fill-amber-400" />
                      <span>{translateStoreBadge("Popüler", lang).toUpperCase()}</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between space-y-1.5">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <h3 className={`font-extrabold text-sm sm:text-base transition-colors leading-snug ${
                        isLightTheme ? "text-slate-900" : "text-white"
                      }`}>
                        <a
                          href={`${typeof window !== 'undefined' && window.location.pathname.startsWith('/s/') ? `/s/${window.location.pathname.split('/')[2]}` : ''}/p/${encodeURIComponent(product.barcode || product.id)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onViewProduct(product);
                          }}
                          className="inherit hover:underline"
                        >
                          {localizedName}
                        </a>
                      </h3>
                      <span className={`font-black text-xs sm:text-sm whitespace-nowrap shrink-0 ml-1 ${
                        isLightTheme ? "text-amber-700" : "text-amber-400"
                      }`}>
                        {(() => {
                          const srcCurr = product.currency || store?.default_currency || store?.currency || "TRY";
                          const nativeSym = srcCurr === "USD" ? "$" : srcCurr === "EUR" ? "€" : srcCurr === "GBP" ? "£" : "₺";
                          let vars: any[] = [];
                          if (product.variants) {
                            if (typeof product.variants === "string") {
                              try { vars = JSON.parse(product.variants); } catch { vars = []; }
                            } else if (Array.isArray(product.variants)) {
                              vars = product.variants;
                            }
                          }
                          const prices = vars.map((v: any) => parseFloat(v.price)).filter((p: number) => !isNaN(p) && p > 0);
                          if (prices.length > 0) {
                            const minPrice = Math.min(...prices);
                            const maxPrice = Math.max(...prices);
                            if (converterEnabled) {
                              return minPrice === maxPrice
                                ? formatConvertedPrice(minPrice, srcCurr, false)
                                : `${formatConvertedPrice(minPrice, srcCurr, false)} - ${formatConvertedPrice(maxPrice, srcCurr, false)}`;
                            }
                            return minPrice === maxPrice
                              ? `${minPrice} ${nativeSym}`
                              : `${minPrice} - ${maxPrice} ${nativeSym}`;
                          }
                          return converterEnabled
                            ? formatConvertedPrice(Number(product.price) || 0, srcCurr, false)
                            : `${product.price} ${nativeSym}`;
                        })()}
                      </span>
                    </div>

                    {/* Açıklama / Yemeğin Özeti */}
                    <p className={`text-[11px] font-normal mt-1 leading-relaxed ${
                      isLightTheme ? "text-slate-600" : "text-slate-300"
                    }`}>
                      {productDesc}
                    </p>

                    {/* İçindekiler / Malzemeler */}
                    {ingredients && (
                      <div className={`text-[10px] mt-1.5 leading-relaxed font-medium flex items-start gap-1 ${
                        isLightTheme ? "text-slate-700" : "text-slate-300"
                      }`}>
                        <span className="font-extrabold shrink-0 text-slate-800 dark:text-amber-300">{isTr ? "İçindekiler:" : "Ingredients:"}</span>
                        <span className="line-clamp-2">{ingredients}</span>
                      </div>
                    )}

                    {/* Alerjen & Beslenme Uyarısı */}
                    {allergens && (Array.isArray(allergens) ? allergens.length > 0 : String(allergens).trim()) && (
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-900 flex items-center gap-1">
                          <AlertCircle className="w-2.5 h-2.5 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span>{isTr ? "Alerjen:" : "Allergens:"} {formatAllergensText(allergens, isTr ? 'tr' : 'en')}</span>
                        </span>
                      </div>
                    )}

                    {/* Besin / Kalori / Porsiyon Mikrokartları */}
                    {(calories || prepTime || portion) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {calories ? (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                            🔥 {calories} kcal
                          </span>
                        ) : null}
                        {prepTime ? (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                            ⏱️ ~{prepTime} {isTr ? "dk" : "min"}
                          </span>
                        ) : null}
                        {portion ? (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                            🍽️ {portion}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className={`flex items-center justify-between mt-2 pt-1.5 border-t ${
                    isLightTheme ? "border-slate-100" : "border-slate-800/60"
                  }`}>
                    <span className={`text-[9px] px-2 py-0.5 rounded font-bold border uppercase ${
                      isLightTheme ? "bg-slate-50 text-slate-600 border-slate-200" : "bg-slate-950 text-slate-400 border-slate-800"
                    }`}>
                      {translateStoreCategory(product.category, lang) || (isTr ? "Genel" : "General")}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12 text-slate-500 font-medium text-xs">
          {isTr ? "Bu kategoride henüz ürün bulunmuyor." : "No dishes listed under this category yet."}
        </div>
      )}
    </section>
  );
};
