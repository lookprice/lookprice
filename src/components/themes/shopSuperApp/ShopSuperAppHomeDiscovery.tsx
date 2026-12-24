import React from "react";
import {
  SlidersHorizontal,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../../../types";
import {
  getLocalizedProductName,
  getLocalizedProductCategory,
} from "../../../utils/storefrontTranslation";
import {
  StoreFacetSummary,
  ShopFilterState,
  ShopVisualEffectPreset,
  createEmptyFilterState,
  resolveProductImage,
} from "../../../utils/shopFacetEngine";
import { ShopHeroConfig, ShopResilientImage } from "../shopThemeTypes";
import { ShopDynamicEffectMedia } from "../ShopDynamicEffectMedia";
import { ShopCustomBannerCarousel } from "../ShopCustomBannerCarousel";

interface CategoryRailItem {
  category: { value: string; label: string; count: number };
  items: Product[];
}

interface ShopSuperAppHomeDiscoveryProps {
  facets: StoreFacetSummary;
  products: Product[];
  filterState: ShopFilterState;
  activeFilterCount: number;
  lang: string;
  isTr: boolean;
  accentColor: string;
  storeName?: string;
  heroConfig: ShopHeroConfig;
  heroFeaturedProducts: Product[];
  primaryHeroProduct?: Product;
  resolvedHeroTitle: string;
  resolvedHeroSubtitle: string;
  heroIndex: number;
  setHeroIndex: React.Dispatch<React.SetStateAction<number>>;
  setIsHeroPaused: (paused: boolean) => void;
  categoryRails: CategoryRailItem[];
  storyStripRef: React.RefObject<HTMLDivElement | null>;
  railRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  scrollCategoryRail: (key: string, dir: "left" | "right") => void;
  applyFilterState: (
    next: ShopFilterState,
    source?: "inline" | "sidebar" | "rail" | "reset" | "auto"
  ) => void;
  onViewProduct: (product: Product, list?: Product[]) => void;
  onOpenFilterSheet: () => void;
  formatConvertedPrice: (amount: number, sourceCurrency?: string) => string;
  handleCardBuy: (p: Product, e: React.MouseEvent) => void;
  visualEffect?: { preset: ShopVisualEffectPreset; speedSec: number; trigger: "auto" | "hover"; showToggle: boolean };
  surfaceTone?: "dark" | "light";
}

export const ShopSuperAppHomeDiscovery: React.FC<ShopSuperAppHomeDiscoveryProps> = ({
  facets,
  products,
  filterState,
  activeFilterCount,
  lang,
  isTr,
  accentColor,
  storeName = "",
  heroConfig,
  heroFeaturedProducts,
  primaryHeroProduct,
  resolvedHeroTitle,
  resolvedHeroSubtitle,
  heroIndex,
  setHeroIndex,
  setIsHeroPaused,
  categoryRails,
  storyStripRef,
  railRefs,
  scrollCategoryRail,
  applyFilterState,
  onViewProduct,
  onOpenFilterSheet,
  formatConvertedPrice,
  handleCardBuy,
  visualEffect,
  surfaceTone = "light",
}) => {
  return (
    <>
      {/* Category Story Reels Strip with Web Left/Right Scroll Arrows */}
      {facets.categories.length > 0 && (
        <section className="relative group/stories">
          <button
            type="button"
            onClick={() => scrollCategoryRail("__stories__", "left")}
            aria-label={isTr ? "Sola Kaydır" : "Scroll Left"}
            className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={storyStripRef}
            className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1 scroll-smooth"
          >
            <button
              type="button"
              onClick={() => applyFilterState(createEmptyFilterState(), "reset")}
              className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
            >
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 border-2 flex items-center justify-center bg-white dark:bg-slate-900 ${
                  activeFilterCount === 0
                    ? "border-slate-900 dark:border-white"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <LayoutGrid
                  className="w-5 h-5"
                  style={activeFilterCount === 0 ? { color: accentColor } : undefined}
                />
              </div>
              <span className="text-[11px] font-semibold max-w-[68px] truncate">
                {isTr ? "Tümü" : "All"}
              </span>
            </button>

            {facets.categories.slice(0, 14).map((cat) => {
              const isSelected = filterState.categories.includes(cat.value);
              const sample = products.find((p) => p.category === cat.value && resolveProductImage(p));
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() =>
                    applyFilterState(
                      {
                        ...filterState,
                        categories: isSelected
                          ? filterState.categories.filter((x) => x !== cat.value)
                          : [cat.value],
                        subCategories: [],
                      },
                      "rail"
                    )
                  }
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <div
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 border-2 overflow-hidden bg-white dark:bg-slate-900 transition-transform active:scale-95 ${
                      isSelected ? "" : "border-slate-200 dark:border-slate-800"
                    }`}
                    style={isSelected ? { borderColor: accentColor } : undefined}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <ShopResilientImage
                        src={sample ? resolveProductImage(sample) : ""}
                        alt={cat.label}
                      />
                    </div>
                  </div>
                  <span
                    className={`text-[11px] max-w-[72px] truncate ${
                      isSelected ? "font-bold" : "font-medium text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCategoryRail("__stories__", "right")}
            aria-label={isTr ? "Sağa Kaydır" : "Scroll Right"}
            className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Animated Multi-Banner or Multi-Product Campaign Carousel */}
      {heroConfig.enabled && activeFilterCount === 0 && (
        heroConfig.banners.length > 0 ? (
          <ShopCustomBannerCarousel
            heroConfig={heroConfig}
            storeName={storeName}
            accentColor={accentColor}
            lang={lang}
            surfaceTone={surfaceTone}
            visualEffect={visualEffect}
            aspectClassName="min-h-[210px] sm:min-h-[300px] lg:min-h-[340px]"
            onExploreCatalog={(link) => {
              if (link) {
                const matchedCat = facets.categories.find(
                  (c) => c.value.toLowerCase() === link.toLowerCase()
                );
                if (matchedCat) {
                  applyFilterState(
                    { ...filterState, categories: [matchedCat.value], subCategories: [] },
                    "rail"
                  );
                  return;
                }
              }
              onOpenFilterSheet();
            }}
          />
        ) : heroFeaturedProducts.length > 0 && primaryHeroProduct ? (
          <section
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
            className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center overflow-hidden"
          >
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {heroConfig.badgeText ||
                    [primaryHeroProduct.brand, getLocalizedProductCategory(primaryHeroProduct, lang)]
                      .filter(Boolean)
                      .join(" · ") ||
                    (isTr ? "Öne Çıkan Ürünler" : "Featured Products")}
                </p>
                {heroFeaturedProducts.length > 1 && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex(
                          (prev) =>
                            (prev - 1 + heroFeaturedProducts.length) % heroFeaturedProducts.length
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
                        setHeroIndex((prev) => (prev + 1) % heroFeaturedProducts.length)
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
                  key={primaryHeroProduct.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="space-y-2"
                >
                  <h1
                    onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                    className="text-xl sm:text-3xl font-bold tracking-tight text-balance cursor-pointer hover:opacity-85"
                  >
                    {resolvedHeroTitle}
                  </h1>
                  {resolvedHeroSubtitle && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed line-clamp-2">
                      {resolvedHeroSubtitle}
                    </p>
                  )}
                  <p
                    className="text-lg sm:text-xl font-bold tabular-nums"
                    style={{ color: accentColor }}
                  >
                    {formatConvertedPrice(
                      primaryHeroProduct.price || 0,
                      primaryHeroProduct.currency || "TRY"
                    )}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                  style={{ backgroundColor: accentColor }}
                  className="min-h-[42px] px-5 rounded-xl text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer hover:brightness-110 transition-all"
                >
                  <span>{isTr ? "Ürünü İncele" : "View Product"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenFilterSheet}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{heroConfig.ctaText}</span>
                </button>
                {facets.onSaleCount > 0 && (
                  <button
                    type="button"
                    onClick={() => applyFilterState({ ...filterState, onSaleOnly: true }, "rail")}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    {isTr ? `Fırsatlar (${facets.onSaleCount})` : `Deals (${facets.onSaleCount})`}
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-6 space-y-2.5">
              <div
                onClick={() => onViewProduct(primaryHeroProduct, heroFeaturedProducts)}
                className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 relative cursor-pointer"
              >
                <div className="absolute inset-0 p-4 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={primaryHeroProduct.id}
                      initial={{ opacity: 0, scale: 0.94, x: 16 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.96, x: -16 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      {visualEffect && visualEffect.preset !== "none" ? (
                        <ShopDynamicEffectMedia
                          src={resolveProductImage(primaryHeroProduct)}
                          alt={resolvedHeroTitle}
                          preset={visualEffect.preset}
                          speedSec={visualEffect.speedSec}
                          trigger={visualEffect.trigger}
                          showInteractiveToggle={visualEffect.showToggle}
                          accentColor={accentColor}
                          surfaceTone={surfaceTone}
                          className="w-full h-full rounded-xl"
                          imgClassName="w-full h-full object-contain object-center"
                          cycleKey={primaryHeroProduct.id}
                        />
                      ) : (
                        <ShopResilientImage
                          src={resolveProductImage(primaryHeroProduct)}
                          alt={resolvedHeroTitle}
                          className="w-full h-full object-contain object-center"
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {heroFeaturedProducts.length > 1 && (
                <div className="grid grid-cols-6 gap-1.5">
                  {heroFeaturedProducts.map((hp, idx) => (
                    <button
                      key={hp.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      className={`relative w-full aspect-square rounded-xl overflow-hidden bg-white dark:bg-slate-950 border-2 cursor-pointer transition-all ${
                        idx === heroIndex
                          ? "border-slate-900 dark:border-white scale-[1.03] shadow-sm"
                          : "border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <div className="absolute inset-0 p-1 flex items-center justify-center">
                        <ShopResilientImage
                          src={resolveProductImage(hp)}
                          alt={getLocalizedProductName(hp, lang)}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null
      )}

      {/* Horizontal Category Product Rails with Web Left/Right Navigation */}
      {categoryRails.map((rail) => (
        <section key={rail.category.value} className="space-y-3 relative group/rail">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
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
                onClick={() =>
                  applyFilterState(
                    {
                      ...filterState,
                      categories: [rail.category.value],
                      subCategories: [],
                    },
                    "rail"
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:border-slate-400 cursor-pointer"
              >
                {isTr ? "Tümü" : "View All"}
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
                  className="w-[180px] sm:w-[210px] shrink-0 snap-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-slate-400 transition-colors"
                >
                  <div className="relative w-full aspect-square shrink-0 overflow-hidden bg-white dark:bg-slate-950">
                    <div className="absolute inset-0 p-2.5 flex items-center justify-center">
                      <ShopResilientImage
                        src={resolveProductImage(item)}
                        alt={itemName}
                        fallbackTitle={itemName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                  <div className="p-2.5 space-y-1.5 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-semibold line-clamp-1">{itemName}</h3>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold tabular-nums">
                        {formatConvertedPrice(item.price || 0, item.currency || "TRY")}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCardBuy(item, e)}
                        style={{ backgroundColor: accentColor }}
                        className="w-6 h-6 rounded-lg text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
