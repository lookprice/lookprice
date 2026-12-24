import React from "react";
import { ArrowRight, ShoppingBag, Sparkles } from "lucide-react";
import { Product } from "../../types";
import { normalizeImageUrl } from "../../utils/imageUtils";
import {
  getLocalizedProductCategory,
  getLocalizedProductDescription,
  getLocalizedProductName,
  translateStoreCategory,
} from "../../utils/storefrontTranslation";
import { getProductImageUrl, handleProductImageFallback } from "./shopNetflixUtils";
import { ShopVisualEffectPreset } from "../../utils/shopFacetEngine";
import { ShopDynamicEffectMedia } from "../themes/ShopDynamicEffectMedia";
import { buildBannerImageFilterStyle, ShopHeroConfig } from "../themes/shopThemeTypes";
import { ShopCustomBannerCarousel } from "../themes/ShopCustomBannerCarousel";

interface ShopNetflixHeroSectionProps {
  lang: string;
  isTr: boolean;
  theme: "light" | "dark";
  storeCurrency: string;
  accentColor: string;
  primaryColor: string;
  cartButtonColor: string;
  inspectButtonColor: string;
  featuredBadgeColor: string;
  showHero: boolean;
  heroConfig?: ShopHeroConfig;
  storeName?: string;
  showHeroBadges: boolean;
  heroGlowEffect: boolean;
  heroDefaultDescription?: string;
  storyItems: any[];
  bentoItems: any[];
  categories: string[];
  products: Product[];
  heroProducts: Product[];
  currentHero?: Product;
  heroIndex: number;
  setHeroIndex: React.Dispatch<React.SetStateAction<number>>;
  formatConvertedPrice: (price: number, currency: string) => string;
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  openCatalogWithReset: (opts: {
    category?: string;
    subCategory?: string;
    brand?: string;
    badge?: string;
  }) => void;
  visualEffect?: { preset: ShopVisualEffectPreset; speedSec: number; trigger: "auto" | "hover"; showToggle: boolean };
}

export const ShopNetflixHeroSection: React.FC<ShopNetflixHeroSectionProps> = ({
  lang,
  isTr,
  theme,
  storeCurrency,
  accentColor,
  primaryColor,
  cartButtonColor,
  inspectButtonColor,
  featuredBadgeColor,
  showHero,
  heroConfig,
  storeName = "",
  showHeroBadges,
  heroGlowEffect,
  heroDefaultDescription,
  storyItems,
  bentoItems,
  categories,
  products,
  heroProducts,
  currentHero,
  heroIndex,
  setHeroIndex,
  formatConvertedPrice,
  onViewProduct,
  addToBasket,
  openCatalogWithReset,
  visualEffect,
}) => (
  <>
    {storyItems.length > 0 && (
      <div className="max-w-7xl mx-auto px-3 sm:px-8 pt-3 sm:pt-5">
        <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar pb-1">
          {storyItems.map((story: any, sIdx: number) => (
            <button
              key={story.id || sIdx}
              type="button"
              onClick={() => {
                const targetCat = categories.find(
                  (c) => c.toLowerCase() === String(story.title || "").trim().toLowerCase()
                );
                if (targetCat) {
                  openCatalogWithReset({ category: targetCat });
                } else if (story.link && story.link !== "#") {
                  window.location.href = story.link;
                } else {
                  openCatalogWithReset({});
                }
              }}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
            >
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 transition-transform group-hover:scale-105 shadow-sm"
                style={{ background: `linear-gradient(135deg, ${accentColor}, #ec4899, #f59e0b)` }}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 border-2 border-white dark:border-slate-950">
                  {story.image_url ? (
                    <img
                      src={normalizeImageUrl(story.image_url) || story.image_url}
                      alt={story.title || ""}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white font-black text-xs">
                      {(story.title || "S").charAt(0)}
                    </div>
                  )}
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 max-w-[74px] truncate">
                {story.title}
              </span>
            </button>
          ))}
        </div>
      </div>
    )}

    {showHero && heroConfig && heroConfig.banners.length > 0 ? (
      <div className="max-w-7xl mx-auto px-3 sm:px-8 pt-3 sm:pt-6">
        <ShopCustomBannerCarousel
          heroConfig={heroConfig}
          storeName={storeName}
          accentColor={accentColor}
          lang={lang}
          surfaceTone={theme}
          visualEffect={visualEffect}
          aspectClassName="min-h-[210px] sm:min-h-[300px] lg:min-h-[360px]"
          onExploreCatalog={(link) => {
            if (link && categories.includes(link)) {
              openCatalogWithReset({ category: link });
            } else {
              openCatalogWithReset({});
            }
          }}
        />
      </div>
    ) : showHero && currentHero ? (
      <div className="max-w-7xl mx-auto px-3 sm:px-8 pt-3 sm:pt-6">
        <div
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-slate-50 via-white to-white dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-950 border border-slate-200/90 dark:border-slate-800 shadow-lg dark:shadow-2xl p-3.5 sm:p-7 md:p-9 pb-7 sm:pb-9 min-h-[168px] sm:min-h-[280px] flex flex-row items-center justify-between gap-3 sm:gap-6 group transition-colors duration-200"
          style={
            theme === "dark" && primaryColor && primaryColor !== "#ffffff"
              ? {
                  backgroundImage: `linear-gradient(135deg, ${primaryColor} 0%, #090d16 65%, #020617 100%)`,
                }
              : undefined
          }
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-2xl sm:rounded-3xl">
            {heroGlowEffect && (
              <>
                <img
                  src={getProductImageUrl(currentHero)}
                  alt=""
                  className="absolute -right-12 -bottom-12 w-[260px] sm:w-[420px] h-[260px] sm:h-[420px] object-cover opacity-25 dark:opacity-30 blur-3xl filter saturate-200 transform scale-125"
                  referrerPolicy="no-referrer"
                />
                <div
                  className="absolute top-1/2 right-1/4 -translate-y-1/2 w-52 sm:w-80 h-52 sm:h-80 rounded-full blur-3xl pointer-events-none opacity-25 dark:opacity-20"
                  style={{ backgroundColor: accentColor }}
                />
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-transparent dark:from-slate-950/90 dark:via-slate-900/75 dark:to-transparent" />
          </div>

          <div className="relative z-10 flex-1 min-w-0 max-w-2xl space-y-1.5 sm:space-y-3">
            {showHeroBadges && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="px-2 py-0.5 text-white rounded-md font-black text-[9px] uppercase tracking-wider flex items-center gap-1 shadow-xs"
                  style={{ backgroundColor: featuredBadgeColor }}
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {isTr ? "Öne Çıkan" : "Featured"}
                </span>
                {currentHero.brand && (
                  <span className="px-2 py-0.5 bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 rounded-md font-bold text-[9px] border border-slate-200 dark:border-slate-700 truncate max-w-[110px] sm:max-w-none">
                    {currentHero.brand}
                  </span>
                )}
                {currentHero.category && (
                  <span className="hidden sm:inline-block px-2 py-0.5 bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 rounded-md font-bold text-[9px] border border-slate-200 dark:border-slate-700">
                    {getLocalizedProductCategory(currentHero, lang)}
                  </span>
                )}
              </div>
            )}

            <h1
              onClick={() => onViewProduct(currentHero, products)}
              className="text-sm sm:text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white line-clamp-2 cursor-pointer hover:opacity-85 transition-opacity leading-snug"
            >
              {getLocalizedProductName(currentHero, lang)}
            </h1>

            {(() => {
              const customFallback = (heroDefaultDescription || "").trim();
              const desc = getLocalizedProductDescription(currentHero, lang);
              const displayDesc = desc || customFallback;

              if (displayDesc) {
                return (
                  <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-1 sm:line-clamp-2 max-w-xl font-normal leading-relaxed">
                    {displayDesc}
                  </p>
                );
              }

              if (currentHero.brand || currentHero.category) {
                return (
                  <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-1 max-w-xl font-medium">
                    {[
                      currentHero.brand,
                      getLocalizedProductCategory(currentHero, lang),
                      translateStoreCategory((currentHero as any).sub_category, lang),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                );
              }

              return null;
            })()}

            <div className="flex items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1 flex-wrap">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-base sm:text-2xl font-black tabular-nums"
                  style={{ color: accentColor }}
                >
                  {formatConvertedPrice(currentHero.price || 0, currentHero.currency || storeCurrency)}
                </span>
                {currentHero.old_price && currentHero.old_price > currentHero.price && (
                  <span className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 line-through tabular-nums">
                    {formatConvertedPrice(
                      currentHero.old_price,
                      currentHero.currency || storeCurrency
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto pt-0.5 sm:pt-0">
                <button
                  type="button"
                  onClick={() => onViewProduct(currentHero, products)}
                  style={{
                    backgroundColor: inspectButtonColor,
                    boxShadow: `0 6px 16px -3px ${inspectButtonColor}45`,
                  }}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 hover:brightness-110 text-white rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                >
                  <span>{isTr ? "İncele" : "View"}</span>
                  <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => addToBasket(currentHero)}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 dark:text-white dark:border-slate-700 rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                  <ShoppingBag
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                    style={{ color: cartButtonColor }}
                  />
                  <span>{isTr ? "Sepete Ekle" : "Add"}</span>
                </button>
              </div>
            </div>
          </div>

          <div
            onClick={() => onViewProduct(currentHero, products)}
            className="relative z-10 shrink-0 w-28 h-28 sm:w-56 sm:h-48 md:w-72 md:h-60 flex items-center justify-center cursor-pointer"
          >
            <div className="w-full h-full rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 dark:border-slate-700/80 flex items-center justify-center p-2 sm:p-4 shadow-md sm:shadow-xl overflow-hidden group/img transition-all duration-300">
              {visualEffect && visualEffect.preset !== "none" ? (
                <ShopDynamicEffectMedia
                  src={getProductImageUrl(currentHero)}
                  alt={currentHero.name}
                  preset={visualEffect.preset}
                  speedSec={visualEffect.speedSec}
                  trigger={visualEffect.trigger}
                  showInteractiveToggle={visualEffect.showToggle}
                  accentColor={accentColor}
                  surfaceTone={theme}
                  className="w-full h-full rounded-xl"
                  imgClassName="w-full h-full object-contain"
                  cycleKey={currentHero.id}
                />
              ) : (
                <img
                  src={getProductImageUrl(currentHero)}
                  alt={currentHero.name}
                  className="max-w-full max-h-full object-contain filter brightness-105 contrast-105 transform transition-transform duration-500 group-hover/img:scale-105"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleProductImageFallback(e, getProductImageUrl(currentHero))}
                />
              )}
            </div>
          </div>

          {heroProducts.length > 1 && (
            <div className="flex absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 items-center gap-1.5 bg-slate-950/70 backdrop-blur-xs px-2 py-0.5 rounded-full border border-slate-800">
              {heroProducts.map((_, hIdx) => (
                <button
                  key={hIdx}
                  type="button"
                  onClick={() => setHeroIndex(hIdx)}
                  style={heroIndex === hIdx ? { backgroundColor: accentColor } : undefined}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    heroIndex === hIdx ? "w-4 shadow-xs" : "w-1.5 bg-white/30 hover:bg-white/60"
                  }`}
                  title={`Ürün ${hIdx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    ) : null}

    {bentoItems.length > 0 && (
      <div className="max-w-7xl mx-auto px-3 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          {bentoItems.map((bento: any, bIdx: number) => (
            <div
              key={bento.id || bIdx}
              onClick={() => openCatalogWithReset({})}
              className={`relative rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 group cursor-pointer min-h-[150px] sm:min-h-[185px] flex flex-col justify-end p-4 sm:p-5 shadow-md ${
                bento.size === "large" ? "md:col-span-2" : "md:col-span-1"
              }`}
            >
              {bento.image_url && (
                <img
                  src={normalizeImageUrl(bento.image_url) || bento.image_url}
                  alt={bento.title || ""}
                  style={heroConfig ? buildBannerImageFilterStyle(heroConfig) : undefined}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(to top, rgba(2,6,23,${
                    heroConfig
                      ? Math.max(0.32, Math.min(0.85, (heroConfig.bannerScrimOpacity / 100) * 1.15)).toFixed(2)
                      : "0.75"
                  }) 0%, rgba(2,6,23,${
                    heroConfig
                      ? Math.max(0.08, Math.min(0.45, (heroConfig.bannerScrimOpacity / 100) * 0.45)).toFixed(2)
                      : "0.30"
                  }) 55%, transparent 100%)`,
                }}
              />
              <div className="relative z-10 space-y-1">
                {bento.badge && (
                  <span
                    className="inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {bento.badge}
                  </span>
                )}
                <h3 className="text-sm sm:text-lg font-black text-white leading-tight">
                  {bento.title}
                </h3>
                {bento.subtitle && (
                  <p className="text-xs text-slate-300 line-clamp-1">{bento.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </>
);
