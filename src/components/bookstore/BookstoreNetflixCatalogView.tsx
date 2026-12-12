import React from "react";
import {
  Sparkles,
  BookOpen,
  User,
  SlidersHorizontal,
  Flame,
  Star,
  Compass,
  Bookmark,
  X,
  Building2,
  Layers,
  Award,
  Crown,
  Clock,
  Tag,
} from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";
import { BookCardNetflix } from "./BookCardNetflix";
import { BOOKSTORE_BADGES, hasBookstoreBadge } from "../../data/bookstoreBadges";
import { BookstoreThemeConfig } from "../../data/bookstoreThemePresets";
import { translateStoreCategory } from "../../utils/storefrontTranslation";

interface BookstoreNetflixCatalogViewProps {
  isTr: boolean;
  lang: string;
  store: StoreInfo | null;
  themeConfig: BookstoreThemeConfig;
  products: Product[];
  filteredProducts: Product[];
  visibleCount: number;
  setVisibleCount: React.Dispatch<React.SetStateAction<number>>;
  isMobileFiltersOpen: boolean;
  setIsMobileFiltersOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (sub: string) => void;
  selectedAuthor: string;
  setSelectedAuthor: (author: string) => void;
  selectedPublisher: string;
  setSelectedPublisher: (pub: string) => void;
  selectedBadge: string;
  setSelectedBadge: (badge: string) => void;
  categories: string[];
  subCategories: string[];
  authors: string[];
  publishers: string[];
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  handleSelectAuthor: (authorName: string) => void;
}

export const BookstoreNetflixCatalogView: React.FC<BookstoreNetflixCatalogViewProps> = ({
  isTr,
  lang,
  store,
  themeConfig,
  products,
  filteredProducts,
  visibleCount,
  setVisibleCount,
  isMobileFiltersOpen,
  setIsMobileFiltersOpen,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  selectedAuthor,
  setSelectedAuthor,
  selectedPublisher,
  setSelectedPublisher,
  selectedBadge,
  setSelectedBadge,
  categories,
  subCategories,
  authors,
  publishers,
  onViewProduct,
  addToBasket,
  handleSelectAuthor,
}) => {
  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-8 py-4 sm:py-8">
      {/* Header & Filter Bar */}
      <div className="mb-5 sm:mb-8 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="min-w-0">
            <h1 className="text-base sm:text-2xl font-black text-white flex items-center gap-2 truncate">
              <Compass className="w-5 h-5 text-red-500 shrink-0" />
              <span className="truncate">
                {selectedCategory !== "all"
                  ? selectedCategory
                  : isTr
                    ? "Kitap Koleksiyonu"
                    : "Book Collection"}
              </span>
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 tabular-nums">
              {isTr
                ? `${filteredProducts.length} eser listeleniyor`
                : `Showing ${filteredProducts.length} titles`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
              className="sm:hidden px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-red-500" />
              <span>{isTr ? "Filtrele" : "Filter"}</span>
            </button>

            {/* Clear filters button */}
            {(selectedCategory !== "all" ||
              selectedSubCategory !== "all" ||
              selectedAuthor !== "all" ||
              selectedPublisher !== "all" ||
              selectedBadge !== "all" ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedSubCategory("all");
                  setSelectedAuthor("all");
                  setSelectedPublisher("all");
                  setSelectedBadge("all");
                  setSearchQuery("");
                }}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">{isTr ? "Sıfırla" : "Reset"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Badge / Concept Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedBadge("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
              selectedBadge === "all"
                ? "bg-red-600 border-red-500 text-white shadow-md shadow-red-600/30"
                : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <span>{isTr ? "Tüm Eserler" : "All Books"}</span>
            <span className="text-[10px] opacity-75">({products.length})</span>
          </button>

          {BOOKSTORE_BADGES.map((b) => {
            const count = products.filter((p) => hasBookstoreBadge(p, b.id)).length;
            const active = selectedBadge === b.id;
            const IconComp =
              b.iconName === "Flame"
                ? Flame
                : b.iconName === "Sparkles"
                  ? Sparkles
                  : b.iconName === "Star"
                    ? Star
                    : b.iconName === "Award"
                      ? Award
                      : b.iconName === "Crown"
                        ? Crown
                        : b.iconName === "Clock"
                          ? Clock
                          : Tag;
            return (
              <button
                key={`catalog-badge-${b.id}`}
                type="button"
                onClick={() => setSelectedBadge(active ? "all" : b.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                  active
                    ? `${b.badgeBgClass} border-transparent shadow-md text-white`
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <IconComp className={`w-3.5 h-3.5 ${active ? "text-white" : b.textClass}`} />
                <span>{isTr ? b.labelTr : b.labelEn}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      active ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Filter Selectors Grid - Collapsible on Mobile */}
        <div
          className={`${
            isMobileFiltersOpen ? "grid" : "hidden sm:grid"
          } grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1`}
        >
          {/* Category Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Bookmark className="w-3 h-3 text-red-500" />
              <span>{isTr ? "Kategori" : "Category"}</span>
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubCategory("all");
              }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:border-red-600 focus:ring-0 transition-all cursor-pointer"
            >
              <option value="all">{isTr ? "Tüm Kategoriler" : "All Categories"}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {translateStoreCategory(c, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* Sub Category Filter (Only shown when a main category with subcategories is selected) */}
          {selectedCategory !== "all" && subCategories.length > 0 && (
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3 text-red-500" />
                <span>{isTr ? "Alt Kategori / Tür" : "Sub-Category / Genre"}</span>
              </label>
              <select
                value={selectedSubCategory}
                onChange={(e) => setSelectedSubCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:border-red-600 focus:ring-0 transition-all cursor-pointer"
              >
                <option value="all">{isTr ? "Tüm Alt Kategoriler" : "All Sub-Categories"}</option>
                {subCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {translateStoreCategory(sub, lang)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Author Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <User className="w-3 h-3 text-red-500" />
              <span>{isTr ? "Yazar" : "Author"}</span>
            </label>
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:border-red-600 focus:ring-0 transition-all cursor-pointer"
            >
              <option value="all">{isTr ? "Tüm Yazarlar" : "All Authors"}</option>
              {authors.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Publisher Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3 text-red-500" />
              <span>{isTr ? "Yayınevi" : "Publisher"}</span>
            </label>
            <select
              value={selectedPublisher}
              onChange={(e) => setSelectedPublisher(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:border-red-600 focus:ring-0 transition-all cursor-pointer"
            >
              <option value="all">{isTr ? "Tüm Yayınevleri" : "All Publishers"}</option>
              {publishers.map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Book Cards Grid */}
      {filteredProducts.length > 0 ? (
        <div className="flex flex-col gap-8 sm:gap-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {filteredProducts.slice(0, visibleCount).map((product) => (
              <BookCardNetflix
                key={`catalog-book-${product.id}`}
                product={product}
                store={store}
                lang={lang}
                onView={onViewProduct}
                addToBasket={addToBasket}
                primaryColor={themeConfig.primary_color}
                secondaryColor={themeConfig.secondary_color}
                enableCardFlip={themeConfig.enable_card_flip}
                showCardSynopsis={themeConfig.show_card_synopsis}
                showCardBadges={themeConfig.show_card_badges}
                showCardRating={themeConfig.show_card_rating}
                showCardQuickAdd={themeConfig.show_card_quick_add}
                onSelectAuthor={handleSelectAuthor}
              />
            ))}
          </div>

          {filteredProducts.length > visibleCount && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-wider text-white shadow-lg shadow-black/40 hover:scale-102 active:scale-98 transition-all cursor-pointer flex items-center gap-2 border border-white/10"
                style={{ backgroundColor: themeConfig.primary_color || "#ef4444" }}
              >
                <BookOpen className="w-4 h-4" />
                <span>{isTr ? "Daha Fazla Kitap Göster" : "Load More Books"}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="py-20 text-center space-y-3 bg-slate-900/50 rounded-3xl border border-slate-800">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto stroke-1" />
          <h3 className="text-base font-bold text-white">
            {isTr ? "Aradığınız kriterlere uygun kitap bulunamadı" : "No books found matching criteria"}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isTr
              ? "Farklı anahtar kelimelerle arama yapabilir veya filtreleri sıfırlayabilirsiniz."
              : "Try adjusting your search terms or clearing filters."}
          </p>
        </div>
      )}
    </main>
  );
};
