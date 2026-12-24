import React, { useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../../../types";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../../utils/storefrontTranslation";
import { resolveProductImage, ShopVisualEffectPreset } from "../../../utils/shopFacetEngine";
import { ShopHeroConfig, ShopResilientImage } from "../shopThemeTypes";
import { ShopDynamicEffectMedia } from "../ShopDynamicEffectMedia";
import { ShopCustomBannerCarousel } from "../ShopCustomBannerCarousel";

interface CategoryRail {
  category: { value: string; label: string; count: number };
  items: Product[];
}

interface ShopProTechHeroAndRailsProps {
  products: Product[];
  storeName?: string;
  heroConfig: ShopHeroConfig;
  heroProducts: Product[];
  heroProduct?: Product;
  heroIndex: number;
  setHeroIndex: React.Dispatch<React.SetStateAction<number>>;
  setIsHeroPaused: (paused: boolean) => void;
  activeFilterCount: number;
  inStockCount: number;
  categoryRails: CategoryRail[];
  lang: string;
  isTr: boolean;
  accentColor: string;
  formatConvertedPrice: (price: number, currency: string) => string;
  onViewProduct: (product: Product, list?: Product[]) => void;
  onSelectCategoryRail: (categoryValue: string) => void;
  visualEffect?: { preset: ShopVisualEffectPreset; speedSec: number; trigger: "auto" | "hover"; showToggle: boolean };
  surfaceTone?: "dark" | "light";
}

export const ShopProTechHeroAndRails: React.FC<ShopProTechHeroAndRailsProps> = ({
  products,
  storeName = "",
  heroConfig,
  heroProducts,
  heroProduct,
  heroIndex,
  setHeroIndex,
  setIsHeroPaused,
  activeFilterCount,
  inStockCount,
  categoryRails,
  lang,
  isTr,
  accentColor,
  formatConvertedPrice,
  onViewProduct,
  onSelectCategoryRail,
  visualEffect,
  surfaceTone = "light",
}) => {
  const railRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollCategoryRail = (key: string, dir: "left" | "right") => {
    const el = railRefs.current[key];
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir === "left" ? -step : step, behavior: "smooth" });
  };

  return (
    <>
      {heroConfig.enabled && activeFilterCount === 0 && (
        heroConfig.banners.length > 0 ? (
          <ShopCustomBannerCarousel
            heroConfig={heroConfig}
            storeName={storeName}
            accentColor={accentColor}
            lang={lang}
            surfaceTone={surfaceTone}
            visualEffect={visualEffect}
            roundedClassName="rounded-2xl"
            aspectClassName="min-h-[210px] sm:min-h-[300px] lg:min-h-[340px]"
            onExploreCatalog={(link) => {
              if (link) onSelectCategoryRail(link);
            }}
          />
        ) : heroProduct ? (
          <section
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center overflow-hidden"
          >
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {heroConfig.badgeText ||
                  [
                    heroProduct.brand,
                    getLocalizedProductCategory(heroProduct, lang),
                    heroProduct.barcode,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
              </span>
              {heroProducts.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[11px] font-mono text-slate-400 mr-1 tabular-nums">
                    {String(heroIndex + 1).padStart(2, "0")}/
                    {String(heroProducts.length).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex(
                        (prev) =>
                          (prev - 1 + heroProducts.length) % heroProducts.length
                      )
                    }
                    aria-label={isTr ? "Önceki" : "Previous"}
                    className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex((prev) => (prev + 1) % heroProducts.length)
                    }
                    aria-label={isTr ? "Sonraki" : "Next"}
                    className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={heroProduct.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="space-y-2"
              >
                <h1
                  onClick={() => onViewProduct(heroProduct, products)}
                  className="text-xl sm:text-3xl font-bold tracking-tight text-balance cursor-pointer hover:opacity-85"
                >
                  {getLocalizedProductName(heroProduct, lang)}
                </h1>
                {heroConfig.subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl line-clamp-2">
                    {heroConfig.subtitle}
                  </p>
                )}
                <div className="flex items-center gap-3 pt-1">
                  <span
                    className="text-xl font-bold tabular-nums"
                    style={{ color: accentColor }}
                  >
                    {formatConvertedPrice(
                      heroProduct.price || 0,
                      heroProduct.currency || "TRY"
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewProduct(heroProduct, products)}
                    style={{ backgroundColor: accentColor }}
                    className="px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                  >
                    <span>{isTr ? "Teknik Detaylar" : "Specs & Details"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  {isTr ? "Katalog: " : "Catalog: "}
                </span>
                <strong className="font-bold tabular-nums">
                  {products.length}
                </strong>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  {isTr ? "Stokta Hazır: " : "In Stock: "}
                </span>
                <strong className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {inStockCount}
                </strong>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <div
              onClick={() => onViewProduct(heroProduct, products)}
              className="relative w-full aspect-[16/10] overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              <div className="absolute inset-0 p-3 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroProduct.id}
                    initial={{ opacity: 0, scale: 0.94, x: 16 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.96, x: -16 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="w-full h-full flex items-center justify-center"
                  >
                    {visualEffect && visualEffect.preset !== "none" ? (
                      <ShopDynamicEffectMedia
                        src={resolveProductImage(heroProduct)}
                        alt={getLocalizedProductName(heroProduct, lang)}
                        preset={visualEffect.preset}
                        speedSec={visualEffect.speedSec}
                        trigger={visualEffect.trigger}
                        showInteractiveToggle={visualEffect.showToggle}
                        accentColor={accentColor}
                        surfaceTone={surfaceTone}
                        className="w-full h-full rounded-lg"
                        imgClassName="w-full h-full object-contain"
                        cycleKey={heroProduct.id}
                      />
                    ) : (
                      <ShopResilientImage
                        src={resolveProductImage(heroProduct)}
                        alt={getLocalizedProductName(heroProduct, lang)}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            {heroProducts.length > 1 && (
              <div className="flex items-center justify-center gap-1.5">
                {heroProducts.map((hp, idx) => (
                  <button
                    key={hp.id}
                    type="button"
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === heroIndex
                        ? "w-6 bg-slate-900 dark:bg-white"
                        : "w-1.5 bg-slate-300 dark:bg-slate-700"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          </section>
        ) : null
      )}

      {categoryRails.map((rail) => (
        <section
          key={rail.category.value}
          className="space-y-3 relative group/rail"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-base font-bold tracking-tight truncate">
                {rail.category.label}
              </h2>
              <span className="text-xs text-slate-400 tabular-nums shrink-0">
                ({rail.category.count})
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => scrollCategoryRail(rail.category.value, "left")}
                aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
                className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCategoryRail(rail.category.value, "right")}
                aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
                className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSelectCategoryRail(rail.category.value)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:border-slate-400 cursor-pointer"
              >
                {isTr ? "Tümünü Gör" : "View All"}
              </button>
            </div>
          </div>

          <div
            ref={(el) => {
              railRefs.current[rail.category.value] = el;
            }}
            className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 scroll-smooth"
          >
            {rail.items.map((item) => {
              const itemName = getLocalizedProductName(item, lang);
              return (
                <article
                  key={item.id}
                  onClick={() => onViewProduct(item, rail.items)}
                  className="w-[195px] sm:w-[225px] shrink-0 snap-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 transition-colors"
                >
                  <div className="relative w-full aspect-[4/3] shrink-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
                    <div className="absolute inset-0 p-2.5 flex items-center justify-center">
                      <ShopResilientImage
                        src={resolveProductImage(item)}
                        alt={itemName}
                        fallbackTitle={itemName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                  <div className="p-2.5 space-y-1 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-semibold line-clamp-1">
                      {itemName}
                    </h3>
                    <p
                      className="text-xs font-bold tabular-nums"
                      style={{ color: accentColor }}
                    >
                      {formatConvertedPrice(
                        item.price || 0,
                        item.currency || "TRY"
                      )}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
};
