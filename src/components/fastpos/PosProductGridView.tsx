import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, Barcode, Package, ShoppingCart, X, ChevronUp, ChevronDown } from "lucide-react";

export interface PosProductGridViewProps {
  lang: string;
  searchInputRef: React.RefObject<HTMLInputElement>;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  allProducts: any[];
  filteredProducts: any[];
  addToCart: (product: any, variant?: any) => void;
  handleProductClick: (product: any) => void;
  setShowQuickProductModal?: (show: boolean) => void;
  setQuickProductForm?: (form: any) => void;
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  subCategories: string[];
  selectedSubCategory: string;
  setSelectedSubCategory: (subCat: string) => void;
  isHappyHourActive: boolean;
  isBookstore?: boolean;
  isSearching?: boolean;
  onSearchSubmit?: (term: string) => Promise<any[]>;
}

export const PosProductGridView: React.FC<PosProductGridViewProps> = ({
  lang,
  searchInputRef,
  searchTerm,
  setSearchTerm,
  allProducts,
  filteredProducts,
  addToCart,
  handleProductClick,
  setShowQuickProductModal,
  setQuickProductForm,
  categories,
  selectedCategory,
  setSelectedCategory,
  subCategories,
  selectedSubCategory,
  setSelectedSubCategory,
  isHappyHourActive,
  isBookstore = false,
  isSearching = false,
  onSearchSubmit
}) => {
  const gridScrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({ canUp: false, canDown: false });

  const syncScrollState = useCallback(() => {
    const el = gridScrollRef.current;
    if (!el) return;
    const canUp = el.scrollTop > 6;
    const canDown = el.scrollTop + el.clientHeight < el.scrollHeight - 6;
    setScrollState((prev) =>
      prev.canUp === canUp && prev.canDown === canDown ? prev : { canUp, canDown }
    );
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(syncScrollState);
    window.addEventListener("resize", syncScrollState);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncScrollState);
    };
  }, [filteredProducts.length, selectedCategory, selectedSubCategory, syncScrollState]);

  const scrollGridBy = (direction: -1 | 1) => {
    const el = gridScrollRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: direction * step, behavior: "smooth" });
  };

  return (
    <>
      {/* Compact Barcode Search + Touch Page Up/Down Scroll Controls */}
      <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs shrink-0 flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-500" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={
              isBookstore
                ? (lang === 'tr' ? "ISBN okutun, kitap veya yazar adı yazın..." : "Scan ISBN, type book or author name...")
                : (lang === 'tr' ? "Barkod okutun veya ürün adı yazın..." : "Scan barcode or type product name...")
            }
            className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm font-medium focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === 'Enter' && searchTerm.trim()) {
                e.preventDefault();
                const rawTerm = searchTerm.trim();
                const term = rawTerm.toLowerCase();
                let matchedProduct: any = null;
                let matchedVariant: any = null;

                const findExactCodeMatch = (list: any[]) => {
                  for (const p of list) {
                    if ((p.barcode && String(p.barcode).trim().toLowerCase() === term) || (p.sku && String(p.sku).trim().toLowerCase() === term)) {
                      return { product: p, variant: null };
                    }
                    if (p.has_variants && Array.isArray(p.variants)) {
                      const vMatch = p.variants.find((v: any) =>
                        (v.barcode && String(v.barcode).trim().toLowerCase() === term) ||
                        (v.sku && String(v.sku).trim().toLowerCase() === term)
                      );
                      if (vMatch) {
                        return { product: p, variant: vMatch };
                      }
                    }
                  }
                  return null;
                };

                const localExact = findExactCodeMatch(allProducts) || findExactCodeMatch(filteredProducts);
                if (localExact) {
                  matchedProduct = localExact.product;
                  matchedVariant = localExact.variant;
                }

                if (matchedProduct) {
                  if (matchedVariant) {
                    addToCart(matchedProduct, matchedVariant);
                  } else {
                    handleProductClick(matchedProduct);
                  }
                  setSearchTerm("");
                  return;
                }

                if (onSearchSubmit) {
                  const serverMatches = await onSearchSubmit(rawTerm);
                  const serverExact = findExactCodeMatch(serverMatches);
                  if (serverExact) {
                    if (serverExact.variant) {
                      addToCart(serverExact.product, serverExact.variant);
                    } else {
                      handleProductClick(serverExact.product);
                    }
                    setSearchTerm("");
                    return;
                  }
                  if (serverMatches.length === 1) {
                    handleProductClick(serverMatches[0]);
                    setSearchTerm("");
                    return;
                  }
                  if (serverMatches.length > 1 || filteredProducts.length > 0) {
                    return;
                  }
                  if (setShowQuickProductModal && setQuickProductForm) {
                    setQuickProductForm({ name: rawTerm, price: '', tax_rate: '20', category: '', sub_category: '', type: 'product' });
                    setShowQuickProductModal(true);
                  }
                  return;
                }

                if (filteredProducts.length === 1) {
                  handleProductClick(filteredProducts[0]);
                  setSearchTerm("");
                } else if (filteredProducts.length === 0 && !isSearching && setShowQuickProductModal && setQuickProductForm) {
                  setQuickProductForm({ name: rawTerm, price: '', tax_rate: '20', category: '', sub_category: '', type: 'product' });
                  setShowQuickProductModal(true);
                }
              }
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                if (searchInputRef.current) searchInputRef.current.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
              title={lang === 'tr' ? "Aramayı Temizle" : "Clear Search"}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Dedicated Touch-Screen Page Up / Down Buttons (always easy to tap with a thumb) */}
        {(scrollState.canUp || scrollState.canDown) && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollGridBy(-1)}
              disabled={!scrollState.canUp}
              title={lang === 'tr' ? "Ürün Listesini Yukarı Kaydır" : "Scroll Products Up"}
              aria-label={lang === 'tr' ? "Yukarı Kaydır" : "Scroll Up"}
              className="h-9 w-10 rounded-lg border border-slate-300 bg-slate-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollGridBy(1)}
              disabled={!scrollState.canDown}
              title={lang === 'tr' ? "Ürün Listesini Aşağı Kaydır" : "Scroll Products Down"}
              aria-label={lang === 'tr' ? "Aşağı Kaydır" : "Scroll Down"}
              className="h-9 w-10 rounded-lg border border-slate-300 bg-slate-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Category Filter Buttons */}
      {categories.length > 0 && (
        <div className="flex flex-col gap-1 shrink-0">
          <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none touch-pan-x px-0.5">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => {
                  setSelectedCategory(selectedCategory === category ? "all" : category);
                  setSelectedSubCategory("all");
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap active:scale-95 cursor-pointer touch-manipulation ${
                  selectedCategory === category
                    ? "bg-indigo-600 text-white shadow-xs font-semibold"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {subCategories.length > 0 && (
            <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none touch-pan-x px-0.5">
              {subCategories.map((subCategory) => (
                <button
                  key={subCategory}
                  onClick={() => setSelectedSubCategory(selectedSubCategory === subCategory ? "all" : subCategory)}
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap active:scale-95 cursor-pointer touch-manipulation ${
                    selectedSubCategory === subCategory
                      ? "bg-indigo-600 text-white font-semibold"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {subCategory}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        ref={gridScrollRef}
        onScroll={syncScrollState}
        className="flex-1 min-h-0 bg-white rounded-xl border border-slate-200 shadow-xs overflow-y-auto pos-touch-scrollbar p-1.5 sm:p-2"
      >
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-1.5">
            {filteredProducts.map((product) => {
              let vars: any[] = [];
              if (product.variants) {
                if (typeof product.variants === "string") {
                  try { vars = JSON.parse(product.variants); } catch { vars = []; }
                } else if (Array.isArray(product.variants)) {
                  vars = product.variants;
                }
              }
              const varPrices = vars
                .map((v: any) => parseFloat(String(v.price || '').replace(',', '.')))
                .filter((pr: number) => !isNaN(pr) && pr > 0);
              const displayPrice = varPrices.length > 0
                ? (Math.min(...varPrices) === Math.max(...varPrices) ? `${Math.min(...varPrices)}` : `${Math.min(...varPrices)}-${Math.max(...varPrices)}`)
                : product.price;
              const isHappyPrice = Boolean(isHappyHourActive && product.price_2 && parseFloat(product.price_2.toString()) > 0);
              const bookAuthor = isBookstore
                ? (() => {
                    let sec = product.sector_data;
                    if (typeof sec === "string") {
                      try { sec = JSON.parse(sec); } catch { sec = {}; }
                    }
                    return String(product.author || sec?.author || sec?.writer || "").trim();
                  })()
                : "";

              return (
                <button
                  key={product.id}
                  onClick={() => handleProductClick(product)}
                  title={product.name}
                  className="relative flex flex-col h-[92px] sm:h-[100px] w-full bg-slate-50/90 border border-slate-200 rounded-xl hover:border-indigo-500 hover:bg-indigo-50/50 active:bg-indigo-100 transition-all text-center group active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 touch-manipulation cursor-pointer shadow-2xs overflow-hidden"
                >
                  {product.image_url ? (
                    <>
                      {/* Compact Top Thumbnail */}
                      <div className="w-full h-10 sm:h-11 bg-white flex items-center justify-center p-1 border-b border-slate-100 shrink-0 overflow-hidden">
                        <img
                          src={product.image_url.includes('shopdelta.eu') || product.image_url.includes('extrememobiles.com.cy') ? `/api/proxy-image?url=${encodeURIComponent(product.image_url)}` : product.image_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-200"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fallback && product.image_url?.startsWith('http') && !product.image_url.includes('/api/proxy-image')) {
                              target.dataset.fallback = '1';
                              target.src = `/api/proxy-image?url=${encodeURIComponent(product.image_url)}`;
                            }
                          }}
                        />
                      </div>

                      {/* Bottom Name & Price */}
                      <div className="w-full flex-1 px-1.5 py-1 flex flex-col justify-between items-center min-h-0">
                        <div className="w-full flex-1 flex flex-col items-center justify-center overflow-hidden">
                          <span className="text-[11px] font-semibold text-slate-900 line-clamp-2 leading-tight">
                            {product.name}
                          </span>
                          {bookAuthor && (
                            <span className="text-[9.5px] font-medium text-indigo-600 line-clamp-1 leading-tight">
                              {bookAuthor}
                            </span>
                          )}
                        </div>
                        {isHappyPrice ? (
                          <div className="flex items-center gap-1 leading-none">
                            <span className="text-[9px] text-slate-400 line-through">
                              {product.price}
                            </span>
                            <span className="text-[11px] font-bold text-rose-600 font-mono tabular-nums">
                              {product.price_2} {product.currency || 'TRY'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-indigo-700 font-mono whitespace-nowrap tabular-nums leading-none">
                            {displayPrice} {product.currency || 'TRY'}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    /* High-Density Clean Typographic Tile (No Oversized Empty Grey Icon Box) */
                    <div className="w-full h-full px-1.5 py-1.5 flex flex-col justify-between items-center">
                      <div className="w-full flex items-center justify-center">
                        <Package className="h-3 w-3 text-slate-300 shrink-0" />
                      </div>
                      <div className="w-full flex-1 flex flex-col items-center justify-center overflow-hidden px-0.5">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-900 line-clamp-2 text-center leading-tight">
                          {product.name}
                        </span>
                        {bookAuthor && (
                          <span className="text-[9.5px] font-medium text-indigo-600 line-clamp-1 leading-tight mt-0.5">
                            {bookAuthor}
                          </span>
                        )}
                      </div>
                      {isHappyPrice ? (
                        <div className="flex items-center gap-1 leading-none">
                          <span className="text-[9.5px] text-slate-400 line-through">
                            {product.price}
                          </span>
                          <span className="text-[11px] font-bold text-rose-600 font-mono tabular-nums">
                            {product.price_2} {product.currency || 'TRY'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-indigo-700 font-mono whitespace-nowrap tabular-nums leading-none">
                          {displayPrice} {product.currency || 'TRY'}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Hover Tooltip strictly for non-touch pointer devices so touch focus never locks an overlay */}
                  <div className="hidden [@media(hover:hover)]:group-hover:flex absolute inset-0 bg-slate-900/92 text-white flex-col items-center justify-center p-1.5 rounded-xl pointer-events-none z-10 text-center">
                    <ShoppingCart className="h-3.5 w-3.5 text-indigo-400 mb-0.5" />
                    <p className="text-[11px] font-semibold line-clamp-2 leading-tight">{product.name}</p>
                    <p className="text-[11px] text-indigo-300 mt-0.5 font-mono font-bold tabular-nums">
                      {isHappyPrice ? product.price_2 : displayPrice} {product.currency || 'TRY'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : searchTerm.length > 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[180px] text-slate-400">
            <Search className="h-10 w-10 mb-2 opacity-20" />
            <p className="text-xs font-medium">{lang === 'tr' ? 'Ürün bulunamadı' : 'No products found'}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[180px] text-slate-400">
            <Barcode className="h-12 w-12 mb-3 opacity-10" />
            <p className="text-xs font-medium">{lang === 'tr' ? 'Satış yapmak için ürün seçin veya barkod okutun' : 'Select products or scan barcode to start sale'}</p>
          </div>
        )}
      </div>
    </>
  );
};

