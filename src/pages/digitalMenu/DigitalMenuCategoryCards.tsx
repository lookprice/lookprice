import React, { useState } from "react";
import { motion } from "motion/react";
import { Flame, UtensilsCrossed, ChevronRight } from "lucide-react";
import { translateText } from "../../utils/translator";
import { DigitalMenuLang, TranslateFn } from "./digitalMenuHelpers";
import {
  OperatorCategoryMeta,
  getCategorySubtitle,
  resolveCategoryBannerImage,
} from "./digitalMenuCategoryAssets";

interface DigitalMenuCategoryCardsProps {
  categories: string[];
  categoryCounts: Map<string, number>;
  productsByCategory: Map<string, any[]>;
  operatorCategoryMetaMap: Map<string, OperatorCategoryMeta>;
  totalVisibleCount: number;
  bestsellerCount: number;
  storeLogoUrl?: string;
  storeName?: string;
  lang: DigitalMenuLang;
  t: TranslateFn;
  theme: string;
  onSelectCategory: (cat: string) => void;
}

const CategoryCardImage: React.FC<{
  src: string;
  alt: string;
  storeLogoUrl?: string;
  storeName?: string;
  theme: string;
}> = ({ src, alt, storeLogoUrl, storeName, theme }) => {
  const [failed, setFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center ${
          isDark
            ? "bg-gradient-to-br from-slate-800 to-slate-700"
            : isAmber
              ? "bg-gradient-to-br from-amber-100/80 to-stone-200/70"
              : isEmerald
                ? "bg-gradient-to-br from-emerald-100/70 to-teal-100/60"
                : "bg-gradient-to-br from-slate-100 to-indigo-100/60"
        }`}
      >
        {storeLogoUrl && !logoFailed ? (
          <img
            src={storeLogoUrl}
            alt={storeName || alt}
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="h-14 w-auto max-w-[70%] object-contain opacity-85 rounded-lg"
          />
        ) : (
          <span
            className={`text-xl font-bold tracking-wider uppercase opacity-35 ${
              isDark ? "text-amber-300" : isAmber ? "text-amber-800" : "text-slate-600"
            }`}
          >
            {alt.slice(0, 2)}
          </span>
        )}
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
      className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
    />
  );
};

export const DigitalMenuCategoryCards: React.FC<DigitalMenuCategoryCardsProps> = ({
  categories,
  categoryCounts,
  productsByCategory,
  operatorCategoryMetaMap,
  totalVisibleCount,
  bestsellerCount,
  storeLogoUrl,
  storeName,
  lang,
  t,
  theme,
  onSelectCategory,
}) => {
  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  const cardBgCls = isDark
    ? "bg-slate-800/95 border-slate-700/80 hover:border-amber-500/50 text-white"
    : isAmber
      ? "bg-white border-amber-200/80 hover:border-amber-400 text-stone-900"
      : isEmerald
        ? "bg-white border-emerald-200/70 hover:border-emerald-400 text-slate-900"
        : "bg-white border-slate-200/80 hover:border-slate-300 text-slate-900";

  const fadeOverlayCls = isDark
    ? "from-slate-800 via-slate-800/70 to-transparent"
    : "from-white via-white/75 to-transparent";

  const quickBtnCls = isDark
    ? "bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-100"
    : isAmber
      ? "bg-white hover:bg-amber-50 border-amber-200/90 text-stone-800"
      : isEmerald
        ? "bg-white hover:bg-emerald-50 border-emerald-200/80 text-slate-800"
        : "bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800";

  const subTextCls = isDark ? "text-slate-300" : isAmber ? "text-stone-600" : "text-slate-600";
  const countTextCls = isDark ? "text-amber-400" : isAmber ? "text-amber-700" : isEmerald ? "text-emerald-700" : "text-slate-500";

  return (
    <div className="space-y-3">
      {/* Subtle Quick-Jump Row */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectCategory("bestsellers")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border text-[12.5px] font-semibold transition-all cursor-pointer shadow-2xs active:scale-[0.99] min-h-[44px] ${quickBtnCls}`}
        >
          <Flame className="w-4 h-4 text-orange-500 shrink-0" />
          <span className="truncate">{t("Trendler", "Trending", "Δημοφιλή")}</span>
          <span className={`text-[11px] font-normal tabular-nums ${isDark ? "text-slate-400" : "text-slate-400"}`}>
            {bestsellerCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border text-[12.5px] font-semibold transition-all cursor-pointer shadow-2xs active:scale-[0.99] min-h-[44px] ${quickBtnCls}`}
        >
          <UtensilsCrossed className={`w-4 h-4 shrink-0 ${isDark ? "text-amber-400" : isEmerald ? "text-emerald-600" : isAmber ? "text-amber-600" : "text-indigo-600"}`} />
          <span className="truncate">{t("Tüm Menü", "Full Menu", "Πλήρες Μενού")}</span>
          <span className={`text-[11px] font-normal tabular-nums ${isDark ? "text-slate-400" : "text-slate-400"}`}>
            {totalVisibleCount}
          </span>
        </button>
      </div>

      {/* Editorial Horizontal Photo-Blend Category Cards (il Piatto style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {categories.map((cat, idx) => {
          const catKey = cat.trim().toLocaleLowerCase("tr-TR");
          const opMeta = operatorCategoryMetaMap.get(catKey);
          const catProducts = productsByCategory.get(catKey) || [];
          const count = categoryCounts.get(cat) || catProducts.length;
          const bannerSrc = resolveCategoryBannerImage(cat, opMeta, catProducts);
          const subtitle = getCategorySubtitle(cat, opMeta?.description, lang);
          const localizedTitle = translateText(cat, lang);

          return (
            <motion.button
              key={cat}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.24), ease: "easeOut" }}
              onClick={() => onSelectCategory(cat)}
              className={`group relative w-full h-[112px] sm:h-[124px] rounded-2xl border overflow-hidden text-left shadow-sm hover:shadow-md transition-all cursor-pointer active:scale-[0.99] ${cardBgCls}`}
            >
              {/* Right-side photography with smooth fade into card surface */}
              <div className="absolute right-0 top-0 bottom-0 w-[56%] sm:w-[54%] overflow-hidden">
                <CategoryCardImage
                  src={bannerSrc}
                  alt={localizedTitle}
                  storeLogoUrl={storeLogoUrl}
                  storeName={storeName}
                  theme={theme}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-20 bg-gradient-to-r ${fadeOverlayCls} pointer-events-none`}
                />
              </div>

              {/* Left-side editorial typography */}
              <div className="relative z-10 h-full w-[58%] sm:w-[56%] px-4 py-3 flex flex-col justify-center">
                <h3 className="text-[15.5px] sm:text-[17px] font-semibold tracking-tight leading-snug line-clamp-2">
                  {localizedTitle}
                </h3>
                <p className={`text-[11.5px] leading-snug mt-1 line-clamp-2 ${subTextCls}`}>
                  {subtitle}
                </p>
                <span className={`text-[11px] font-medium mt-2 inline-flex items-center gap-0.5 tabular-nums ${countTextCls}`}>
                  <span>
                    {count} {t("ürün", "items", "προϊόντα")}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {categories.length === 0 && (
        <div
          className={`text-center py-12 px-4 rounded-3xl border ${
            isDark ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-white border-slate-200 text-slate-600"
          }`}
        >
          <UtensilsCrossed className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-semibold">
            {t("Menüde henüz ürün bulunmuyor.", "No items available on the menu yet.", "Δεν υπάρχουν ακόμη προϊόντα στο μενού.")}
          </p>
        </div>
      )}
    </div>
  );
};
