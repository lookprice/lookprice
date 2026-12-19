import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Barcode,
  Package,
  ShoppingCart,
  X,
  ChevronUp,
  ChevronDown,
  Layers,
  Check,
} from "lucide-react";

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
  onSearchSubmit,
}) => {
  const gridScrollRef = useRef<HTMLDivElement | null>(null);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const categoryButtonRef = useRef<HTMLButtonElement | null>(null);
  const categoryPortalRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({ canUp: false, canDown: false });
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [categoryMenuPos, setCategoryMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const updateCategoryMenuPos = useCallback(() => {
    const btn = categoryButtonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const menuWidth = Math.min(240, viewportW - 16);
    const left = Math.max(8, Math.min(rect.left, viewportW - menuWidth - 8));
    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 160 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      140,
      Math.min(288, openUpward ? spaceAbove : spaceBelow)
    );
    const top = openUpward
      ? Math.max(8, rect.top - maxHeight - 4)
      : rect.bottom + 4;
    setCategoryMenuPos({ top, left, width: menuWidth, maxHeight });
  }, []);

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

  useEffect(() => {
    if (!categoryMenuOpen) return;
    updateCategoryMenuPos();
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inTrigger = categoryDropdownRef.current?.contains(target);
      const inPortal = categoryPortalRef.current?.contains(target);
      if (!inTrigger && !inPortal) {
        setCategoryMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCategoryMenuOpen(false);
    };
    const handleReposition = () => updateCategoryMenuPos();
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [categoryMenuOpen, updateCategoryMenuPos]);

  const scrollGridBy = (direction: -1 | 1) => {
    const el = gridScrollRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: direction * step, behavior: "smooth" });
  };

  return (
    <>
      {/* Compact Barcode Search + Touch Page Up/Down Scroll Controls */}
      <div className="bg-white p-1 sm:p-1.5 rounded-xl border border-slate-200 shadow-xs shrink-0 flex items-center gap-1 sm:gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Barcode className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-500" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={
              isBookstore
                ? lang === "tr"
                  ? "ISBN okutun, kitap veya yazar adı yazın..."
                  : "Scan ISBN, type book or author name..."
                : lang === "tr"
                ? "Barkod okutun veya ürün adı yazın..."
                : "Scan barcode or type product name..."
            }
            className="w-full pl-8 sm:pl-9 pr-7 sm:pr-8 py-1 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] sm:text-sm font-medium focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === "Enter" && searchTerm.trim()) {
                e.preventDefault();
                const rawTerm = searchTerm.trim();
                const term = rawTerm.toLowerCase();
                let matchedProduct: any = null;
                let matchedVariant: any = null;

                const findExactCodeMatch = (list: any[]) => {
                  for (const p of list) {
                    if (
                      (p.barcode && String(p.barcode).trim().toLowerCase() === term) ||
                      (p.sku && String(p.sku).trim().toLowerCase() === term)
                    ) {
                      return { product: p, variant: null };
                    }
                    if (p.has_variants && Array.isArray(p.variants)) {
                      const vMatch = p.variants.find(
                        (v: any) =>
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

                const localExact =
                  findExactCodeMatch(allProducts) || findExactCodeMatch(filteredProducts);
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
                    setQuickProductForm({
                      name: rawTerm,
                      price: "",
                      tax_rate: "20",
                      category: "",
                      sub_category: "",
                      type: "product",
                    });
                    setShowQuickProductModal(true);
                  }
                  return;
                }

                if (filteredProducts.length === 1) {
                  handleProductClick(filteredProducts[0]);
                  setSearchTerm("");
                } else if (
                  filteredProducts.length === 0 &&
                  !isSearching &&
                  setShowQuickProductModal &&
                  setQuickProductForm
                ) {
                  setQuickProductForm({
                    name: rawTerm,
                    price: "",
                    tax_rate: "20",
                    category: "",
                    sub_category: "",
                    type: "product",
                  });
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
              title={lang === "tr" ? "Aramayı Temizle" : "Clear Search"}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Dedicated Touch-Screen Page Up / Down Buttons (Desktop / POS Kiosk only) */}
        {(scrollState.canUp || scrollState.canDown) && (
          <div className="hidden lg:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollGridBy(-1)}
              disabled={!scrollState.canUp}
              title={
                lang === "tr" ? "Ürün Listesini Yukarı Kaydır" : "Scroll Products Up"
              }
              aria-label={lang === "tr" ? "Yukarı Kaydır" : "Scroll Up"}
              className="h-9 w-10 rounded-lg border border-slate-300 bg-slate-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollGridBy(1)}
              disabled={!scrollState.canDown}
              title={
                lang === "tr" ? "Ürün Listesini Aşağı Kaydır" : "Scroll Products Down"
              }
              aria-label={lang === "tr" ? "Aşağı Kaydır" : "Scroll Down"}
              className="h-9 w-10 rounded-lg border border-slate-300 bg-slate-100 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-slate-800 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer touch-manipulation"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Single-Row Collapsible Category Dropdown + Inline Compact Subcategories */}
      {categories.length > 0 && (
        <div className="bg-white px-1.5 sm:px-2 py-1 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
          {/* Category Collapsible Selector */}
          <div className="relative flex items-center gap-1 shrink-0" ref={categoryDropdownRef}>
            <button
              ref={categoryButtonRef}
              type="button"
              onClick={() => {
                setCategoryMenuOpen((prev) => {
                  const next = !prev;
                  if (next) updateCategoryMenuPos();
                  return next;
                });
              }}
              className={`px-2 py-1 rounded-lg border text-[10px] sm:text-[10.5px] font-bold flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap touch-manipulation ${
                selectedCategory !== "all"
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200"
              }`}
              title={lang === "tr" ? "Menü Kategorisi Seç" : "Select Menu Category"}
            >
              <Layers className="h-3 w-3 shrink-0" />
              <span className="max-w-[130px] sm:max-w-[175px] truncate">
                {selectedCategory === "all"
                  ? lang === "tr"
                    ? "Tüm Kategoriler"
                    : "All Categories"
                  : selectedCategory}
              </span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                  categoryMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedSubCategory("all");
                  setCategoryMenuOpen(false);
                }}
                className="h-6 w-6 rounded-md bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                title={lang === "tr" ? "Kategori Filtresini Temizle" : "Clear Category"}
                aria-label={lang === "tr" ? "Kategori Filtresini Temizle" : "Clear Category"}
              >
                <X className="h-3 w-3" />
              </button>
            )}

            {categoryMenuOpen &&
              categoryMenuPos &&
              typeof document !== "undefined" &&
              createPortal(
                <div
                  ref={categoryPortalRef}
                  style={{
                    position: "fixed",
                    top: categoryMenuPos.top,
                    left: categoryMenuPos.left,
                    width: categoryMenuPos.width,
                    maxHeight: categoryMenuPos.maxHeight,
                  }}
                  className="overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-2xl p-1 z-[999] space-y-0.5 pos-touch-scrollbar"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("all");
                      setSelectedSubCategory("all");
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer text-left transition-colors ${
                      selectedCategory === "all"
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="truncate">
                      {lang === "tr" ? "Tüm Kategoriler" : "All Categories"}
                    </span>
                    {selectedCategory === "all" && (
                      <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    )}
                  </button>
                  <div className="my-0.5 border-t border-slate-100" />
                  {categories.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(isActive ? "all" : category);
                          setSelectedSubCategory("all");
                          setCategoryMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-between gap-2 cursor-pointer text-left transition-colors ${
                          isActive
                            ? "bg-indigo-600 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="truncate">{category}</span>
                        {isActive && <Check className="h-3.5 w-3.5 text-white shrink-0" />}
                      </button>
                    );
                  })}
                </div>,
                document.body
              )}
          </div>

          {/* Inline Subcategories on the Same Row with Compact Narrowed Font */}
          <div
            className={`h-4 w-px bg-slate-200 shrink-0 ${
              selectedCategory !== "all" && subCategories.length > 0
                ? "block"
                : "hidden sm:block"
            }`}
          />
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-none touch-pan-x">
            {selectedCategory !== "all" && subCategories.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedSubCategory("all")}
                  className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all whitespace-nowrap cursor-pointer touch-manipulation shrink-0 ${
                    selectedSubCategory === "all"
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {lang === "tr" ? "Tümü" : "All"}
                </button>
                {subCategories.map((subCategory) => (
                  <button
                    key={subCategory}
                    type="button"
                    onClick={() =>
                      setSelectedSubCategory(
                        selectedSubCategory === subCategory ? "all" : subCategory
                      )
                    }
                    className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] font-medium leading-tight transition-all whitespace-nowrap active:scale-95 cursor-pointer touch-manipulation shrink-0 ${
                      selectedSubCategory === subCategory
                        ? "bg-indigo-600 text-white font-semibold"
                        : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {subCategory}
                  </button>
                ))}
              </>
            ) : (
              <span className="hidden sm:inline text-[10px] text-slate-400 font-medium truncate">
                {selectedCategory === "all"
                  ? lang === "tr"
                    ? `${categories.length} kategori · Alt menüler için kategori seçin`
                    : `${categories.length} categories · Select a category`
                  : lang === "tr"
                  ? "Bu kategoride alt menü bulunmuyor"
                  : "No subcategories in this category"}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        ref={gridScrollRef}
        onScroll={syncScrollState}
        className="min-h-[152px] max-h-[34dvh] lg:min-h-0 lg:max-h-none lg:flex-1 bg-white rounded-xl border border-slate-200 shadow-xs overflow-y-auto pos-touch-scrollbar p-1 sm:p-2"
      >
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-1 sm:gap-1.5">
            {filteredProducts.map((product) => {
              let vars: any[] = [];
              if (product.variants) {
                if (typeof product.variants === "string") {
                  try {
                    vars = JSON.parse(product.variants);
                  } catch {
                    vars = [];
                  }
                } else if (Array.isArray(product.variants)) {
                  vars = product.variants;
                }
              }
              const varPrices = vars
                .map((v: any) => parseFloat(String(v.price || "").replace(",", ".")))
                .filter((pr: number) => !isNaN(pr) && pr > 0);
              const displayPrice =
                varPrices.length > 0
                  ? Math.min(...varPrices) === Math.max(...varPrices)
                    ? `${Math.min(...varPrices)}`
                    : `${Math.min(...varPrices)}-${Math.max(...varPrices)}`
                  : product.price;
              const isHappyPrice = Boolean(
                isHappyHourActive &&
                  product.price_2 &&
                  parseFloat(product.price_2.toString()) > 0
              );
              const bookAuthor = isBookstore
                ? (() => {
                    let sec = product.sector_data;
                    if (typeof sec === "string") {
                      try {
                        sec = JSON.parse(sec);
                      } catch {
                        sec = {};
                      }
                    }
                    return String(
                      product.author || sec?.author || sec?.writer || ""
                    ).trim();
                  })()
                : "";

              return (
                <button
                  key={product.id}
                  onClick={() => handleProductClick(product)}
                  title={product.name}
                  className="relative flex flex-col h-[72px] sm:h-[100px] w-full bg-slate-50/90 border border-slate-200 rounded-lg sm:rounded-xl hover:border-indigo-500 hover:bg-indigo-50/50 active:bg-indigo-100 transition-all text-center group active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 touch-manipulation cursor-pointer shadow-2xs overflow-hidden"
                >
                  {product.image_url ? (
                    <>
                      {/* Compact Top Thumbnail */}
                      <div className="w-full h-7 sm:h-11 bg-white flex items-center justify-center p-0.5 sm:p-1 border-b border-slate-100 shrink-0 overflow-hidden">
                        <img
                          src={
                            product.image_url.includes("shopdelta.eu") ||
                            product.image_url.includes("extrememobiles.com.cy")
                              ? `/api/proxy-image?url=${encodeURIComponent(
                                  product.image_url
                                )}`
                              : product.image_url
                          }
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-200"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (
                              !target.dataset.fallback &&
                              product.image_url?.startsWith("http") &&
                              !product.image_url.includes("/api/proxy-image")
                            ) {
                              target.dataset.fallback = "1";
                              target.src = `/api/proxy-image?url=${encodeURIComponent(
                                product.image_url
                              )}`;
                            }
                          }}
                        />
                      </div>

                      {/* Bottom Name & Price */}
                      <div className="w-full flex-1 px-1 sm:px-1.5 py-0.5 sm:py-1 flex flex-col justify-between items-center min-h-0">
                        <div className="w-full flex-1 flex flex-col items-center justify-center overflow-hidden">
                          <span className="text-[9.5px] sm:text-[11px] font-semibold text-slate-900 line-clamp-2 leading-tight">
                            {product.name}
                          </span>
                          {bookAuthor && (
                            <span className="text-[8.5px] sm:text-[9.5px] font-medium text-indigo-600 line-clamp-1 leading-tight">
                              {bookAuthor}
                            </span>
                          )}
                        </div>
                        {isHappyPrice ? (
                          <div className="flex items-center gap-0.5 sm:gap-1 leading-none">
                            <span className="text-[8px] sm:text-[9px] text-slate-400 line-through">
                              {product.price}
                            </span>
                            <span className="text-[9.5px] sm:text-[11px] font-bold text-rose-600 font-mono tabular-nums">
                              {product.price_2} {product.currency || "TRY"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[9.5px] sm:text-[11px] font-bold text-indigo-700 font-mono whitespace-nowrap tabular-nums leading-none">
                            {displayPrice} {product.currency || "TRY"}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    /* High-Density Clean Typographic Tile */
                    <div className="w-full h-full px-1 sm:px-1.5 py-1 sm:py-1.5 flex flex-col justify-between items-center">
                      <div className="hidden sm:flex w-full items-center justify-center">
                        <Package className="h-3 w-3 text-slate-300 shrink-0" />
                      </div>
                      <div className="w-full flex-1 flex flex-col items-center justify-center overflow-hidden px-0.5">
                        <span className="text-[10px] sm:text-xs font-semibold text-slate-900 line-clamp-2 text-center leading-tight">
                          {product.name}
                        </span>
                        {bookAuthor && (
                          <span className="text-[8.5px] sm:text-[9.5px] font-medium text-indigo-600 line-clamp-1 leading-tight mt-0.5">
                            {bookAuthor}
                          </span>
                        )}
                      </div>
                      {isHappyPrice ? (
                        <div className="flex items-center gap-0.5 sm:gap-1 leading-none">
                          <span className="text-[8.5px] sm:text-[9.5px] text-slate-400 line-through">
                            {product.price}
                          </span>
                          <span className="text-[10px] sm:text-[11px] font-bold text-rose-600 font-mono tabular-nums">
                            {product.price_2} {product.currency || "TRY"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] sm:text-[11px] font-bold text-indigo-700 font-mono whitespace-nowrap tabular-nums leading-none">
                          {displayPrice} {product.currency || "TRY"}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Hover Tooltip strictly for non-touch pointer devices */}
                  <div className="hidden [@media(hover:hover)]:group-hover:flex absolute inset-0 bg-slate-900/92 text-white flex-col items-center justify-center p-1.5 rounded-xl pointer-events-none z-10 text-center">
                    <ShoppingCart className="h-3.5 w-3.5 text-indigo-400 mb-0.5" />
                    <p className="text-[11px] font-semibold line-clamp-2 leading-tight">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-indigo-300 mt-0.5 font-mono font-bold tabular-nums">
                      {isHappyPrice ? product.price_2 : displayPrice}{" "}
                      {product.currency || "TRY"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : searchTerm.length > 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[180px] text-slate-400">
            <Search className="h-10 w-10 mb-2 opacity-20" />
            <p className="text-xs font-medium">
              {lang === "tr" ? "Ürün bulunamadı" : "No products found"}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[180px] text-slate-400">
            <Barcode className="h-12 w-12 mb-3 opacity-10" />
            <p className="text-xs font-medium">
              {lang === "tr"
                ? "Satış yapmak için ürün seçin veya barkod okutun"
                : "Select products or scan barcode to start sale"}
            </p>
          </div>
        )}
      </div>
    </>
  );
};
