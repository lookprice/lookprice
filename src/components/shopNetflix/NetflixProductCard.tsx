import React, { useRef } from "react";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Package,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { Product } from "../../types";
import { getLabels } from "../../utils/showcase";
import { useVisitorCurrency } from "../../services/currencyService";
import {
  getLocalizedProductName,
  translateStoreBadge,
} from "../../utils/storefrontTranslation";
import {
  getProductImageUrl,
  getProductStockCount,
  handleProductImageFallback,
} from "./shopNetflixUtils";

export interface NetflixProductCardProps {
  product: Product;
  onViewProduct: (product: Product, rowProducts: Product[]) => void;
  addToBasket: (product: Product) => void;
  allProducts: Product[];
  enableHoverZoom?: boolean;
  showQuickAddCart?: boolean;
  showStockBadge?: boolean;
  showOldPrice?: boolean;
  accentColor?: string;
  cartButtonColor?: string;
  featuredBadgeColor?: string;
  lang?: string;
}

export const NetflixProductCard: React.FC<NetflixProductCardProps> = ({
  product,
  onViewProduct,
  addToBasket,
  allProducts,
  enableHoverZoom = true,
  showQuickAddCart = true,
  showStockBadge = true,
  showOldPrice = true,
  accentColor = "#3b82f6",
  cartButtonColor = "#3b82f6",
  featuredBadgeColor = "#3b82f6",
  lang = "tr",
}) => {
  const isTr = lang === "tr";
  const coverImg = getProductImageUrl(product);
  const stockCount = getProductStockCount(product);
  const isOutOfStock =
    stockCount <= 0 &&
    (product as any).is_sellable !== true &&
    (product as any).allow_backorder !== true;
  const rawLabels = getLabels(
    product.labels || (product as any).tags || (product as any).badges || []
  );
  const labels = rawLabels.map((l) => l.toLowerCase());
  const isFeaturedProduct = labels.some(
    (l) => l.includes("one cikan") || l.includes("öne çıkan") || l.includes("featured")
  );
  const isBestsellerProduct =
    product.is_bestseller ||
    labels.some(
      (l) => l.includes("cok satan") || l.includes("çoksatan") || l.includes("bestseller")
    );
  const { formatConvertedPrice } = useVisitorCurrency(product.currency || "TRY");
  const localizedName = getLocalizedProductName(product, lang);

  return (
    <motion.div
      whileHover={enableHoverZoom ? { y: -4 } : { y: -2 }}
      transition={{ duration: 0.18 }}
      className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl sm:rounded-2xl overflow-hidden shadow-2xs hover:shadow-md dark:shadow-none flex flex-col justify-between w-full h-full cursor-pointer relative transition-all"
      onClick={() => onViewProduct(product, allProducts)}
    >
      <div className="relative w-full aspect-square shrink-0 overflow-hidden bg-white dark:bg-slate-950">
        <div className="absolute inset-0 p-2 sm:p-2.5 flex items-center justify-center">
          <img
            src={coverImg}
            alt={localizedName}
            className="w-full h-full object-contain object-center block filter group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => handleProductImageFallback(e, coverImg)}
          />
        </div>

        {showStockBadge && (
          <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 pointer-events-none">
            {isOutOfStock ? (
              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider shadow-xs">
                {translateStoreBadge("Tükendi", lang)}
              </span>
            ) : stockCount > 0 && stockCount <= 3 ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider shadow-xs">
                {translateStoreBadge(`Son ${stockCount}`, lang)}
              </span>
            ) : isBestsellerProduct ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[8px] sm:text-[9px] uppercase tracking-wider shadow-xs">
                {translateStoreBadge("Çok Satan", lang)}
              </span>
            ) : isFeaturedProduct ? (
              <span
                className="px-1.5 py-0.5 rounded text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider shadow-xs"
                style={{ backgroundColor: featuredBadgeColor }}
              >
                {translateStoreBadge("Öne Çıkan", lang)}
              </span>
            ) : null}
          </div>
        )}
      </div>

      <div className="p-2.5 sm:p-3 space-y-1.5 flex-1 flex flex-col justify-between">
        <div className="space-y-0.5">
          {product.brand && (
            <span
              className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide block truncate"
              style={{ color: accentColor }}
            >
              {product.brand}
            </span>
          )}
          <h3 className="font-semibold text-[11px] sm:text-xs text-slate-900 dark:text-white line-clamp-2 group-hover:opacity-80 transition-opacity leading-snug min-h-[2.4em]">
            <a
              href={`${
                typeof window !== "undefined" && window.location.pathname.startsWith("/s/")
                  ? `/s/${window.location.pathname.split("/")[2]}`
                  : ""
              }/p/${encodeURIComponent(product.barcode || product.id)}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onViewProduct(product, allProducts);
              }}
              className="inherit"
            >
              {localizedName}
            </a>
          </h3>
        </div>

        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 min-w-0">
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tabular-nums truncate">
                {formatConvertedPrice(product.price || 0, product.currency || "TRY")}
              </span>
              {showOldPrice && product.old_price && product.old_price > product.price && (
                <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-slate-500 line-through tabular-nums">
                  {formatConvertedPrice(product.old_price, product.currency || "TRY")}
                </span>
              )}
            </div>

            {showQuickAddCart && !isOutOfStock && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  addToBasket(product);
                }}
                style={{ backgroundColor: cartButtonColor }}
                className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-white hover:brightness-110 rounded-lg transition-all active:scale-90 cursor-pointer flex items-center justify-center shadow-xs"
                title={isTr ? "Sepete Ekle" : "Add to Cart"}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export interface NetflixRowProps {
  title: string;
  products: Product[];
  onViewProduct: (product: Product, rowProducts: Product[]) => void;
  addToBasket: (product: Product) => void;
  onShowAll?: () => void;
  enableHoverZoom?: boolean;
  showQuickAddCart?: boolean;
  showStockBadge?: boolean;
  showOldPrice?: boolean;
  accentColor?: string;
  cartButtonColor?: string;
  featuredBadgeColor?: string;
  lang?: string;
}

export const NetflixRow: React.FC<NetflixRowProps> = ({
  title,
  products,
  onViewProduct,
  addToBasket,
  onShowAll,
  enableHoverZoom = true,
  showQuickAddCart = true,
  showStockBadge = true,
  showOldPrice = true,
  accentColor = "#3b82f6",
  cartButtonColor = "#3b82f6",
  featuredBadgeColor = "#3b82f6",
  lang = "tr",
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const isTr = lang === "tr";
  const cleanTitle = title.replace(/^[🔥⭐🏷️✨📦]+\s*/, "").trim();

  const getRowIcon = (raw: string) => {
    const lower = raw.toLowerCase();
    if (
      lower.includes("satan") ||
      lower.includes("bestseller") ||
      lower.includes("popüler") ||
      lower.includes("popular")
    ) {
      return <Flame className="h-4 w-4 text-amber-500 shrink-0" />;
    }
    if (
      lower.includes("öne") ||
      lower.includes("one") ||
      lower.includes("featured") ||
      lower.includes("koleksiyon")
    ) {
      return <Sparkles className="h-4 w-4 shrink-0" style={{ color: featuredBadgeColor }} />;
    }
    if (
      lower.includes("fırsat") ||
      lower.includes("firsat") ||
      lower.includes("indirim") ||
      lower.includes("kampanya") ||
      lower.includes("offer") ||
      lower.includes("deal")
    ) {
      return <Tag className="h-4 w-4 text-rose-500 shrink-0" />;
    }
    if (lower.includes("yeni") || lower.includes("new") || lower.includes("arrival")) {
      return <Clock className="h-4 w-4 text-indigo-500 shrink-0" />;
    }
    return <Package className="h-4 w-4 shrink-0" style={{ color: accentColor }} />;
  };

  const handleScroll = (direction: "left" | "right") => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollAmount = clientWidth * 0.75;
      rowRef.current.scrollTo({
        left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="space-y-2.5 sm:space-y-3 relative group">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs sm:text-base font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0">
          {getRowIcon(title)}
          <span className="truncate">{cleanTitle}</span>
          <span className="hidden sm:inline-block text-[10px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums shrink-0">
            · {products.length}
          </span>
        </h2>
        {onShowAll && (
          <button
            type="button"
            onClick={onShowAll}
            style={{ color: accentColor }}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-[11px] sm:text-xs font-bold flex items-center gap-0.5 cursor-pointer transition-colors shrink-0 active:scale-95"
          >
            <span>{isTr ? "Tümünü Gör" : "See All"}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="relative">
        <button
          onClick={() => handleScroll("left")}
          className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -ml-3 z-20 w-10 h-10 rounded-full bg-white/95 dark:bg-slate-900/90 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xl cursor-pointer hover:bg-slate-900 hover:text-white"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={rowRef}
          className="flex items-stretch gap-2.5 sm:gap-4 overflow-x-auto pb-2 sm:pb-4 pt-0.5 scrollbar-none snap-x snap-mandatory"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[156px] xs:w-[168px] sm:w-56 shrink-0 snap-start flex"
            >
              <NetflixProductCard
                product={product}
                onViewProduct={onViewProduct}
                addToBasket={addToBasket}
                allProducts={products}
                enableHoverZoom={enableHoverZoom}
                showQuickAddCart={showQuickAddCart}
                showStockBadge={showStockBadge}
                showOldPrice={showOldPrice}
                accentColor={accentColor}
                cartButtonColor={cartButtonColor}
                featuredBadgeColor={featuredBadgeColor}
                lang={lang}
              />
            </div>
          ))}
        </div>

        <button
          onClick={() => handleScroll("right")}
          className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 -mr-3 z-20 w-10 h-10 rounded-full bg-white/95 dark:bg-slate-900/90 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xl cursor-pointer hover:bg-slate-900 hover:text-white"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
