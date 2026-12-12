import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Layers, Package, SlidersHorizontal, X } from "lucide-react";
import { Product } from "../../types";
import { translateStoreCategory } from "../../utils/storefrontTranslation";
import { CategoryTreeNode } from "./shopNetflixUtils";
import { NetflixProductCard } from "./NetflixProductCard";

interface ShopNetflixCatalogViewProps {
  lang: string;
  isTr: boolean;
  accentColor: string;
  cartButtonColor: string;
  featuredBadgeColor: string;
  enableHoverZoom: boolean;
  showQuickAddCart: boolean;
  showStockBadge: boolean;
  showOldPrice: boolean;
  selectedCategory: string;
  setSelectedCategory: React.Dispatch<React.SetStateAction<string>>;
  selectedSubCategory: string;
  setSelectedSubCategory: React.Dispatch<React.SetStateAction<string>>;
  selectedBrand: string;
  setSelectedBrand: React.Dispatch<React.SetStateAction<string>>;
  selectedBadge: string;
  setSelectedBadge: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  sortBy: string;
  setSortBy: React.Dispatch<React.SetStateAction<string>>;
  activeFilterCount: number;
  categories: string[];
  subCategories: string[];
  finalProductsList: Product[];
  visibleCount: number;
  setVisibleCount: React.Dispatch<React.SetStateAction<number>>;
  onReturnHome: () => void;
  onOpenFilterDrawer: () => void;
  onResetAllFilters: () => void;
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
}

export const ShopNetflixCatalogView: React.FC<ShopNetflixCatalogViewProps> = ({
  lang,
  isTr,
  accentColor,
  cartButtonColor,
  featuredBadgeColor,
  enableHoverZoom,
  showQuickAddCart,
  showStockBadge,
  showOldPrice,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  selectedBrand,
  setSelectedBrand,
  selectedBadge,
  setSelectedBadge,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  activeFilterCount,
  categories,
  subCategories,
  finalProductsList,
  visibleCount,
  setVisibleCount,
  onReturnHome,
  onOpenFilterDrawer,
  onResetAllFilters,
  onViewProduct,
  addToBasket,
}) => (
  <div className="pb-24 md:pb-12">
    <div className="sticky top-[57px] sm:top-[61px] z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 shadow-2xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onReturnHome}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl transition-all cursor-pointer shrink-0 active:scale-95"
              title={isTr ? "Vitrine Dön" : "Back to Showcase"}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">{isTr ? "Vitrin" : "Home"}</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                {selectedBadge === "bestseller"
                  ? isTr
                    ? "Çok Satanlar"
                    : "Bestsellers"
                  : selectedBadge === "featured"
                  ? isTr
                    ? "Öne Çıkanlar"
                    : "Featured"
                  : selectedBadge === "discount"
                  ? isTr
                    ? "Fırsat Ürünleri"
                    : "Deals"
                  : selectedBadge === "new"
                  ? isTr
                    ? "Yeni Gelenler"
                    : "New Arrivals"
                  : selectedCategory !== "all"
                  ? translateStoreCategory(selectedCategory, lang)
                  : searchQuery.trim()
                  ? `"${searchQuery.trim()}"`
                  : isTr
                  ? "Tüm Ürünler"
                  : "All Products"}
              </h2>
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                · {finalProductsList.length} {isTr ? "ürün" : "items"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenFilterDrawer}
              style={
                activeFilterCount > 0
                  ? { backgroundColor: accentColor, borderColor: accentColor }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                activeFilterCount > 0
                  ? "text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{isTr ? "Filtrele" : "Filter"}</span>
              {activeFilterCount > 0 && (
                <span
                  className="px-1.5 py-0.2 rounded-full bg-white text-[10px] font-black tabular-nums"
                  style={{ color: accentColor }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={isTr ? "Sıralama" : "Sort"}
              className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 font-bold rounded-xl px-2.5 py-1.5 outline-none cursor-pointer max-w-[130px] sm:max-w-none truncate"
            >
              <option value="default">{isTr ? "Sırala: Önerilen" : "Sort: Default"}</option>
              <option value="priceAsc">{isTr ? "Fiyat: Artan" : "Price: Low-High"}</option>
              <option value="priceDesc">{isTr ? "Fiyat: Azalan" : "Price: High-Low"}</option>
            </select>
          </div>
        </div>

        {selectedCategory !== "all" && subCategories.length > 0 ? (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            <button
              type="button"
              onClick={() => setSelectedSubCategory("all")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors cursor-pointer ${
                selectedSubCategory === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {isTr
                ? `Tümü (${selectedCategory})`
                : `All ${translateStoreCategory(selectedCategory, lang)}`}
            </button>
            {subCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubCategory(selectedSubCategory === sub ? "all" : sub)}
                style={selectedSubCategory === sub ? { backgroundColor: accentColor } : undefined}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer ${
                  selectedSubCategory === sub
                    ? "text-white font-bold shadow-2xs"
                    : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {translateStoreCategory(sub, lang)}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedSubCategory("all");
                setSelectedBadge("all");
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors cursor-pointer ${
                selectedCategory === "all" && selectedBadge === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400"
              }`}
            >
              {isTr ? "Tümü" : "All"}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(selectedCategory === cat ? "all" : cat);
                  setSelectedSubCategory("all");
                  setSelectedBadge("all");
                }}
                style={selectedCategory === cat ? { backgroundColor: accentColor } : undefined}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "text-white font-bold shadow-2xs"
                    : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {translateStoreCategory(cat, lang)}
              </button>
            ))}
          </div>
        )}

        {(selectedBrand !== "all" ||
          selectedSubCategory !== "all" ||
          selectedBadge !== "all" ||
          searchQuery.trim()) && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedSubCategory("all");
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/70 text-[11px] font-semibold shrink-0 cursor-pointer"
              >
                <span>{selectedCategory}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedSubCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedSubCategory("all")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/70 text-[11px] font-semibold shrink-0 cursor-pointer"
              >
                <span>{selectedSubCategory}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedBrand !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedBrand("all")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold shrink-0 cursor-pointer"
              >
                <span>
                  {isTr ? "Marka:" : "Brand:"} {selectedBrand}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedBadge !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedBadge("all")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold shrink-0 cursor-pointer"
              >
                <span>
                  {selectedBadge === "bestseller"
                    ? isTr
                      ? "Çok Satan"
                      : "Bestseller"
                    : selectedBadge === "featured"
                    ? isTr
                      ? "Öne Çıkan"
                      : "Featured"
                    : selectedBadge === "discount"
                    ? isTr
                      ? "İndirimli"
                      : "Discount"
                    : isTr
                    ? "Yeni Gelenler"
                    : "New"}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold shrink-0 cursor-pointer"
              >
                <span>"{searchQuery.trim()}"</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onResetAllFilters}
              className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline px-1.5 shrink-0 cursor-pointer"
            >
              {isTr ? "Temizle" : "Clear"}
            </button>
          </div>
        )}
      </div>
    </div>

    <div className="max-w-7xl mx-auto px-3 sm:px-8 pt-4 sm:pt-6">
      {finalProductsList.length === 0 ? (
        <div className="p-12 sm:p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
          <Package className="h-10 w-10 text-slate-400 dark:text-slate-600 mx-auto" />
          <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
            {isTr
              ? "Aradığınız kriterlere uygun ürün bulunamadı."
              : "No products found matching your criteria."}
          </p>
          <button
            type="button"
            onClick={onResetAllFilters}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            {isTr ? "Filtreleri Sıfırla" : "Reset Filters"}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4">
            {finalProductsList.slice(0, visibleCount).map((product) => (
              <NetflixProductCard
                key={product.id}
                product={product}
                onViewProduct={onViewProduct}
                addToBasket={addToBasket}
                allProducts={finalProductsList}
                enableHoverZoom={enableHoverZoom}
                showQuickAddCart={showQuickAddCart}
                showStockBadge={showStockBadge}
                showOldPrice={showOldPrice}
                accentColor={accentColor}
                cartButtonColor={cartButtonColor}
                featuredBadgeColor={featuredBadgeColor}
                lang={lang}
              />
            ))}
          </div>

          {visibleCount < finalProductsList.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 32)}
                className="px-6 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
              >
                {isTr
                  ? `Daha Fazla Göster (${finalProductsList.length - visibleCount} ürün kaldı)`
                  : `Load More (${finalProductsList.length - visibleCount} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  </div>
);

interface ShopNetflixFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  isTr: boolean;
  accentColor: string;
  activeTab: "home" | "catalog" | "bestsellers";
  setActiveTab: React.Dispatch<React.SetStateAction<"home" | "catalog" | "bestsellers">>;
  activeFilterCount: number;
  sortBy: string;
  setSortBy: React.Dispatch<React.SetStateAction<string>>;
  selectedBadge: string;
  setSelectedBadge: React.Dispatch<React.SetStateAction<string>>;
  selectedCategory: string;
  setSelectedCategory: React.Dispatch<React.SetStateAction<string>>;
  selectedSubCategory: string;
  setSelectedSubCategory: React.Dispatch<React.SetStateAction<string>>;
  selectedBrand: string;
  setSelectedBrand: React.Dispatch<React.SetStateAction<string>>;
  processedProductsCount: number;
  finalProductsCount: number;
  categoryTree: CategoryTreeNode[];
  subCategories: string[];
  brands: string[];
  onResetAll: () => void;
}

export const ShopNetflixFilterDrawer: React.FC<ShopNetflixFilterDrawerProps> = ({
  isOpen,
  onClose,
  lang,
  isTr,
  accentColor,
  activeTab,
  setActiveTab,
  activeFilterCount,
  sortBy,
  setSortBy,
  selectedBadge,
  setSelectedBadge,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  selectedBrand,
  setSelectedBrand,
  processedProductsCount,
  finalProductsCount,
  categoryTree,
  subCategories,
  brands,
  onResetAll,
}) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        />
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 320 }}
          className="fixed inset-y-0 right-0 w-full max-w-[340px] sm:max-w-[380px] bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10"
        >
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-950">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-black text-slate-900 dark:text-white">
                {isTr ? "Kategoriler & Filtreler" : "Categories & Filters"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={onResetAll}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer px-1.5 py-1"
                >
                  {isTr ? "Sıfırla" : "Reset"}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                {isTr ? "Sıralama" : "Sort By"}
              </label>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setActiveTab("catalog");
                }}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="default">
                  {isTr ? "Önerilen Sıralama (Varsayılan)" : "Recommended (Default)"}
                </option>
                <option value="priceAsc">
                  {isTr ? "Fiyata Göre: Artan" : "Price: Low to High"}
                </option>
                <option value="priceDesc">
                  {isTr ? "Fiyata Göre: Azalan" : "Price: High to Low"}
                </option>
              </select>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                {isTr ? "Özel Koleksiyonlar" : "Collections"}
              </label>
              <select
                value={selectedBadge}
                onChange={(e) => {
                  setSelectedBadge(e.target.value);
                  setActiveTab("catalog");
                }}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="all">
                  {isTr ? "Tüm Ürünler (Varsayılan)" : "All Products (Default)"}
                </option>
                <option value="bestseller">{isTr ? "Çok Satanlar" : "Bestsellers"}</option>
                <option value="featured">{isTr ? "Öne Çıkanlar" : "Featured"}</option>
                <option value="discount">
                  {isTr ? "Fırsat & İndirimdekiler" : "Deals & Discounts"}
                </option>
                <option value="new">{isTr ? "Yeni Gelenler" : "New Arrivals"}</option>
              </select>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                {isTr ? "Kategoriler" : "Categories"}
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedSubCategory("all");
                  setActiveTab("catalog");
                }}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="all">
                  {isTr
                    ? `Tüm Kategoriler (Varsayılan · ${processedProductsCount})`
                    : `All Categories (Default · ${processedProductsCount})`}
                </option>
                {categoryTree.map((node) => (
                  <option key={node.category} value={node.category}>
                    {translateStoreCategory(node.category, lang)} ({node.count})
                  </option>
                ))}
              </select>

              {selectedCategory !== "all" && subCategories.length > 0 && (
                <div className="pt-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
                    {isTr ? "Alt Kategori" : "Subcategory"}
                  </label>
                  <select
                    value={selectedSubCategory}
                    onChange={(e) => {
                      setSelectedSubCategory(e.target.value);
                      setActiveTab("catalog");
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="all">
                      {isTr ? "Tüm Alt Kategoriler (Varsayılan)" : "All Subcategories (Default)"}
                    </option>
                    {subCategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {translateStoreCategory(sub, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {brands.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  {isTr ? "Markalar" : "Brands"}
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => {
                    setSelectedBrand(e.target.value);
                    setActiveTab("catalog");
                  }}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">
                    {isTr ? "Tüm Markalar (Varsayılan)" : "All Brands (Default)"}
                  </option>
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
            <button
              type="button"
              onClick={() => {
                const wasHome = activeTab !== "catalog";
                setActiveTab("catalog");
                onClose();
                if (wasHome) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 10px 25px -5px ${accentColor}45`,
              }}
              className="w-full py-3 hover:brightness-110 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2"
            >
              <span>
                {isTr ? `${finalProductsCount} Ürünü Göster` : `Show ${finalProductsCount} Products`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.aside>
      </div>
    )}
  </AnimatePresence>
);
