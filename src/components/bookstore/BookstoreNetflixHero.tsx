import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingBag,
  Sparkles,
  Info,
  Star,
  ChevronLeft,
  ChevronRight,
  Quote,
} from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";
import { BookstoreThemeConfig } from "../../data/bookstoreThemePresets";
import { getBookCoverFallbackSvg } from "../../utils/imageFallback";
import {
  getLocalizedProductName,
  getLocalizedProductDescription,
} from "../../utils/storefrontTranslation";

interface BookstoreNetflixHeroProps {
  isTr: boolean;
  lang: string;
  store: StoreInfo | null;
  themeConfig: BookstoreThemeConfig;
  heroBook: Product;
  weeklyBooks: Product[];
  collageImages: string[];
  currentHeroIdx: number;
  setCurrentHeroIdx: React.Dispatch<React.SetStateAction<number>>;
  setIsHeroHovered: (hovered: boolean) => void;
  converterEnabled: boolean;
  formatConvertedPrice: (amount: number, fromCurrency?: string, compact?: boolean) => string;
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  handleSelectAuthor: (authorName: string) => void;
}

export const BookstoreNetflixHero: React.FC<BookstoreNetflixHeroProps> = ({
  isTr,
  lang,
  store,
  themeConfig,
  heroBook,
  weeklyBooks,
  collageImages,
  currentHeroIdx,
  setCurrentHeroIdx,
  setIsHeroHovered,
  converterEnabled,
  formatConvertedPrice,
  onViewProduct,
  addToBasket,
  handleSelectAuthor,
}) => {
  return (
    <section
      className="relative w-full overflow-hidden bg-slate-950/80 border-b border-slate-900"
      onMouseEnter={() => setIsHeroHovered(true)}
      onMouseLeave={() => setIsHeroHovered(false)}
    >
      {/* Background 1: Glowing Book Covers Mosaic Collage */}
      {themeConfig.show_hero_collage !== false && (
        <div
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none transition-opacity duration-700"
          style={{ opacity: (themeConfig.hero_collage_opacity ?? 25) / 100 }}
        >
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3 sm:gap-4 p-4 transform -rotate-3 scale-110 blur-[2px]">
            {collageImages.length > 0 ? (
              collageImages.concat(collageImages).slice(0, 16).map((imgUrl, i) => (
                <div
                  key={`collage-img-${i}`}
                  className="aspect-[2/3] rounded-lg overflow-hidden shadow-2xl border border-white/10 opacity-70 transition-all duration-1000 transform hover:scale-105"
                >
                  <img
                    src={imgUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ))
            ) : (
              Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={`collage-ph-${i}`}
                  className="aspect-[2/3] rounded-lg bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/30"
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Background 2: Active Book Ambient Glow & Cinematic Dark Vignette */}
      <div className="absolute inset-0 z-1 pointer-events-none">
        <div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[120px] opacity-20"
          style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
        />
        <div
          className="absolute bottom-10 right-1/4 w-80 h-80 rounded-full blur-[100px] opacity-15"
          style={{ backgroundColor: themeConfig.secondary_color || "#f59e0b" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/70" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/80" />
      </div>

      {/* Hero Main Content Box */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 md:px-12 pt-5 sm:pt-8 md:pt-10 pb-6 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
          {/* Left Column: Book Details & Action Controls */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-2.5 sm:space-y-4">
            {/* Header Badges & Switcher Pill */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
              <div
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-widest rounded-full shadow-lg"
                style={{
                  backgroundColor: themeConfig.primary_color || "#ef4444",
                }}
              >
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-pulse" />
                <span>{themeConfig.hero_badge_text || (isTr ? "HAFTANIN ESERLERİ" : "WEEKLY PICKS")}</span>
              </div>

              {weeklyBooks.length > 1 && (
                <span className="px-2 py-0.5 sm:px-2.5 sm:py-0.5 bg-slate-900/90 border border-slate-700 text-slate-300 text-[10px] sm:text-[11px] font-black rounded-full backdrop-blur-md">
                  {String(currentHeroIdx + 1).padStart(2, "0")} / {String(weeklyBooks.length).padStart(2, "0")}
                </span>
              )}

              {themeConfig.show_hero_meta_badges !== false && (
                <>
                  <span className="inline-flex items-center gap-1 text-amber-400 text-[11px] sm:text-xs font-bold bg-black/60 border border-amber-500/30 px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full backdrop-blur-sm">
                    <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                    <span>{(heroBook as any).sector_data?.rating || "4.9"} / 5.0</span>
                  </span>

                  {((heroBook as any).sector_data?.page_count || (heroBook as any).page_count) && (
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 bg-slate-900/60 px-2 py-0.5 rounded-md border border-slate-800">
                      {(heroBook as any).sector_data?.page_count || (heroBook as any).page_count}{" "}
                      {isTr ? "Sayfa" : "Pages"}
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Book Title */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-title-${heroBook.id || currentHeroIdx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="space-y-1.5 sm:space-y-2"
              >
                <h1 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight line-clamp-2">
                  {getLocalizedProductName(heroBook, lang)}
                </h1>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold text-slate-300">
                  {heroBook.author || (heroBook as any).sector_data?.author ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectAuthor(String(heroBook.author || (heroBook as any).sector_data?.author))
                      }
                      className="font-extrabold hover:underline cursor-pointer text-left"
                      style={{ color: themeConfig.secondary_color || "#f59e0b" }}
                      title={isTr ? "Bu yazarın tüm kitaplarını listele" : "Filter by this author"}
                    >
                      {heroBook.author || (heroBook as any).sector_data?.author}
                    </button>
                  ) : (
                    <span
                      className="font-extrabold"
                      style={{ color: themeConfig.secondary_color || "#f59e0b" }}
                    >
                      {isTr ? "Seçkin Yazar" : "Featured Author"}
                    </span>
                  )}
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-300">
                    {heroBook.brand ||
                      (heroBook as any).sector_data?.publisher ||
                      (isTr ? "Seçkin Yayıncılık" : "Publisher")}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-emerald-400 font-black text-sm sm:text-base">
                    {converterEnabled
                      ? formatConvertedPrice(
                          Number(heroBook.price) || 0,
                          heroBook.currency || store?.currency || "TRY",
                          false
                        )
                      : `${Number(heroBook.price).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ${
                          heroBook.currency || "TRY"
                        }`}
                  </span>
                </div>

                {/* Spot Quote (Çarpıcı Alıntı) */}
                {(() => {
                  const heroQuote =
                    (heroBook as any).sector_data?.spot_quote ||
                    (heroBook as any).sector_data?.featured_quote ||
                    (heroBook as any).sector_data?.quote ||
                    (heroBook as any).spot_quote ||
                    (heroBook as any).featured_quote ||
                    (heroBook as any).quote ||
                    (heroBook as any).spot;
                  if (themeConfig.show_hero_quote === false || !heroQuote) return null;
                  return (
                    <div className="p-2 sm:p-3 rounded-xl bg-slate-900/80 border border-slate-800/90 text-amber-300/90 text-[11px] sm:text-sm italic flex items-start gap-2 max-w-xl backdrop-blur-md shadow-lg">
                      <Quote className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 mt-0.5 text-amber-400 opacity-85" />
                      <p className="line-clamp-2 font-serif">&ldquo;{heroQuote}&rdquo;</p>
                    </div>
                  );
                })()}

                {/* Short Description */}
                <p className="text-[11px] sm:text-sm text-slate-300 line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-2xl font-normal">
                  {getLocalizedProductDescription(heroBook, lang) ||
                    (isTr
                      ? "Sayfaları çevirdikçe sizi içine çeken, kurgusu ve güçlü anlatımıyla edebiyat dünyasında derin yankı uyandıran eşsiz bir başyapıt."
                      : "An extraordinary novel with captivating storytelling and profound character development.")}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => onViewProduct(heroBook, weeklyBooks)}
                className="px-4 sm:px-6 py-2 sm:py-2.5 bg-white hover:bg-slate-200 text-slate-950 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 sm:gap-2 transition-all active:scale-95 shadow-xl cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{isTr ? "Kitabı İncele" : "Explore Details"}</span>
              </button>

              <button
                type="button"
                onClick={() => addToBasket(heroBook)}
                style={{
                  backgroundColor: themeConfig.primary_color || "#ef4444",
                }}
                className="px-4 sm:px-6 py-2 sm:py-2.5 text-white font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 sm:gap-2 transition-all active:scale-95 shadow-xl cursor-pointer hover:opacity-90"
              >
                <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{isTr ? "Sepete Ekle" : "Add to Cart"}</span>
              </button>
            </div>
          </div>

          {/* Right Column: 3D Perspective Hero Book Showcase & Weekly Thumbnail Selector */}
          {themeConfig.show_hero_3d_cover !== false && (
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`hero-cover-${heroBook.id || currentHeroIdx}`}
                  initial={{ opacity: 0, scale: 0.95, rotateY: -10 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.95, rotateY: 10 }}
                  transition={{ duration: 0.35 }}
                  className="relative group cursor-pointer"
                  onClick={() => onViewProduct(heroBook, weeklyBooks)}
                >
                  {/* 3D Book Cover Frame */}
                  <div className="relative w-36 sm:w-52 md:w-60 aspect-[2/3] rounded-xl overflow-hidden shadow-2xl shadow-black/80 border-2 border-slate-700/80 bg-slate-900 transform group-hover:scale-105 group-hover:-rotate-1 transition-all duration-300">
                    <img
                      src={heroBook.image_url || getBookCoverFallbackSvg(heroBook.name, heroBook.author)}
                      alt={heroBook.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />

                    {/* Gloss & Spine Shine */}
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-black/30 pointer-events-none" />
                    <div className="absolute top-0 left-0 bottom-0 w-2.5 bg-gradient-to-r from-black/40 to-transparent pointer-events-none" />

                    {/* Hover Detail Overlay */}
                    <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4 text-center">
                      <span
                        className="text-xs font-black text-white px-3 py-1.5 rounded-lg shadow-lg"
                        style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
                      >
                        {isTr ? "Detayları İncele" : "View Book"}
                      </span>
                      <span className="text-[11px] text-slate-300 font-semibold">{heroBook.author}</span>
                    </div>
                  </div>

                  {/* Ambient Drop Glow */}
                  <div
                    className="absolute -bottom-4 inset-x-4 h-6 rounded-full blur-xl -z-10 opacity-40"
                    style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
                  />
                </motion.div>
              </AnimatePresence>

              {/* Weekly Picks Mini Thumbnails Switcher Strip (Sleek Glass Filmstrip with No Scrollbars) */}
              {weeklyBooks.length > 1 && (
                <div className="mt-4 flex items-center justify-center gap-1.5 sm:gap-2 max-w-full px-2">
                  {/* Prev Button */}
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentHeroIdx((prev) => (prev - 1 + weeklyBooks.length) % weeklyBooks.length)
                    }
                    className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-lg hover:scale-110 active:scale-95"
                    title={isTr ? "Önceki Eser" : "Previous Book"}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  {/* Thumbnails Container */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none scrollbar-hide [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-1.5 bg-slate-950/70 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl max-w-[280px] sm:max-w-[340px] md:max-w-[400px]">
                    {weeklyBooks.map((b, bIdx) => {
                      const isActive = bIdx === currentHeroIdx;
                      return (
                        <button
                          key={`thumb-pick-${b.id || bIdx}`}
                          type="button"
                          onClick={() => setCurrentHeroIdx(bIdx)}
                          className={`group relative w-8 sm:w-9 aspect-[2/3] rounded-md overflow-hidden transition-all shrink-0 cursor-pointer border ${
                            isActive
                              ? "border-red-500 scale-110 shadow-lg shadow-red-500/40 ring-2 ring-red-500/50 z-10"
                              : "border-slate-800 opacity-50 hover:opacity-100 hover:border-slate-500 hover:scale-105"
                          }`}
                          style={{
                            borderColor: isActive ? themeConfig.primary_color || "#ef4444" : undefined,
                          }}
                          title={`${b.name} - ${b.author || ""}`}
                        >
                          <img
                            src={b.image_url || getBookCoverFallbackSvg(b.name, b.author)}
                            alt={b.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {isActive && (
                            <div
                              className="absolute inset-0 opacity-40 pointer-events-none"
                              style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={() => setCurrentHeroIdx((prev) => (prev + 1) % weeklyBooks.length)}
                    className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-lg hover:scale-110 active:scale-95"
                    title={isTr ? "Sonraki Eser" : "Next Book"}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
