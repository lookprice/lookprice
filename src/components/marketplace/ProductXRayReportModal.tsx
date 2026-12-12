import React, { useState, useMemo } from "react";
import {
  X,
  Search,
  Download,
  Activity,
  Package,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { matchProductSearch } from "@/lib/searchUtils";
import {
  exportXRayReportToExcel,
  getProductChannelScenario,
  isServiceProduct,
  resolveXRayRates,
} from "./xray/xrayPricingEngine";
import { XRayMobileCards } from "./xray/XRayMobileCards";
import { XRayDesktopTable } from "./xray/XRayDesktopTable";

interface ProductXRayReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: any[];
  lang: string;
  storeName?: string;
  branding?: any;
}

export const ProductXRayReportModal: React.FC<ProductXRayReportModalProps> = ({
  isOpen,
  onClose,
  products = [],
  lang,
  storeName = "Mağaza",
  branding = {},
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState<number>(40);
  const isTr = lang === "tr";

  const rates = useMemo(() => resolveXRayRates(branding), [branding]);

  const physicalProducts = useMemo(
    () => products.filter((p) => !isServiceProduct(p)),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return physicalProducts.filter((p) => {
      if (searchTerm.trim() && !matchProductSearch(p, searchTerm)) {
        return false;
      }

      const sc = getProductChannelScenario(p, branding, rates);

      if (channelFilter === "underpriced") return sc.hasAnyUnderpriced;
      if (channelFilter === "hepsiburada") return Boolean(p.is_hepsiburada_active);
      if (channelFilter === "amazon") return sc.isAmzLive;
      if (channelFilter === "trendyol") return Boolean(p.is_trendyol_active);
      if (channelFilter === "n11") return Boolean(p.is_n11_active);
      if (channelFilter === "pazarama") return Boolean(p.is_pazarama_active);
      if (channelFilter === "web") return Boolean(p.is_web_sale);
      return true;
    });
  }, [physicalProducts, searchTerm, channelFilter, branding, rates]);

  const metrics = useMemo(() => {
    let webActive = 0;
    let hbActive = 0;
    let amzActive = 0;
    let tyActive = 0;
    let n11Active = 0;
    let pzrActive = 0;
    let underpricedCount = 0;
    let totalStockQty = 0;

    physicalProducts.forEach((p) => {
      const sc = getProductChannelScenario(p, branding, rates);
      if (p.is_web_sale) webActive++;
      if (p.is_hepsiburada_active) hbActive++;
      if (sc.isAmzLive) amzActive++;
      if (p.is_trendyol_active) tyActive++;
      if (p.is_n11_active) n11Active++;
      if (p.is_pazarama_active) pzrActive++;
      if (sc.hasAnyUnderpriced) underpricedCount++;
      totalStockQty += parseFloat(p.stock_quantity || 0);
    });

    return {
      totalProducts: physicalProducts.length,
      webActive,
      hbActive,
      amzActive,
      tyActive,
      n11Active,
      pzrActive,
      underpricedCount,
      totalStockQty,
    };
  }, [physicalProducts, branding, rates]);

  if (!isOpen) return null;

  const filterChips = [
    { id: "all", label: isTr ? "Tümü" : "All", count: metrics.totalProducts },
    {
      id: "underpriced",
      label: isTr ? "⚠️ Düşük Fiyat" : "⚠️ Underpriced",
      count: metrics.underpricedCount,
    },
    { id: "web", label: "Web", count: metrics.webActive },
    { id: "hepsiburada", label: "Hepsiburada", count: metrics.hbActive },
    { id: "amazon", label: "Amazon TR", count: metrics.amzActive },
    { id: "trendyol", label: "Trendyol", count: metrics.tyActive },
    { id: "n11", label: "N11", count: metrics.n11Active },
    { id: "pazarama", label: "Pazarama", count: metrics.pzrActive },
  ];

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  return (
    <div
      className="hidden md:flex fixed inset-0 z-[120] items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 w-full max-w-[100vw] sm:max-w-7xl h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:rounded-3xl shadow-2xl border-0 sm:border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
      >
        {/* COMPACT STICKY HEADER */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs shrink-0">
              <Activity className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                  {isTr
                    ? "Çok Kanallı Ürün Röntgeni & Fiyat Denetimi"
                    : "Multi-Channel Product X-Ray & Pricing Audit"}
                </h3>
                <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold shrink-0">
                  <TrendingUp className="h-3 w-3" />
                  {isTr ? "Canlı vs Hedef Strateji" : "Live vs Target"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  1$ ={" "}
                  {rates.usdRate.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  ₺ · 1€ ={" "}
                  {rates.eurRate.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  ₺
                </span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">
                  •
                </span>
                <span className="hidden sm:inline truncate">
                  {isTr
                    ? `${storeName} pazaryeri fiyat ve komisyon uyumluluk denetimi`
                    : `${storeName} channel price audit`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                exportXRayReportToExcel(
                  filteredProducts,
                  branding,
                  rates,
                  storeName,
                  isTr
                )
              }
              className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
              title={isTr ? "Excel İndir (.xlsx)" : "Export Excel"}
            >
              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="hidden xs:inline">Excel</span>
              <span className="hidden md:inline">
                {isTr ? "İndir (.xlsx)" : "Export"}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isTr ? "Kapat" : "Close"}
              className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/50 text-slate-700 hover:text-rose-600 dark:text-slate-200 dark:hover:text-rose-400 rounded-xl font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer active:scale-95 shrink-0 border border-slate-200/80 dark:border-slate-700"
            >
              <X className="h-4 w-4 shrink-0" />
              <span>{isTr ? "Kapat" : "Close"}</span>
            </button>
          </div>
        </div>

        {/* SEARCH + FILTER CHIPS BAR */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setVisibleCount(40);
                }}
                placeholder={
                  isTr
                    ? "Ürün adı, barkod veya SKU ara..."
                    : "Search product name, barcode or SKU..."
                }
                className="w-full pl-8 pr-8 py-1.5 sm:py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 focus:border-indigo-500 outline-none transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
              <span>{isTr ? "Listelenen:" : "Showing:"}</span>
              <span className="text-slate-900 dark:text-white font-black">
                {filteredProducts.length}
              </span>
              <span>/ {metrics.totalProducts}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filterChips.map((chip) => {
              const isActive = channelFilter === chip.id;
              const isUnderpricedChip = chip.id === "underpriced";
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setChannelFilter(
                      isActive && chip.id !== "all" ? "all" : chip.id
                    );
                    setVisibleCount(40);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 border ${
                    isActive
                      ? isUnderpricedChip
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : isUnderpricedChip && chip.count > 0
                      ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/80"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200/90 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-black tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : isUnderpricedChip && chip.count > 0
                        ? "bg-rose-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Package className="h-10 w-10 mx-auto mb-2.5 opacity-40" />
              <p className="text-xs sm:text-sm font-bold">
                {isTr
                  ? "Kriterlere uygun ürün bulunamadı."
                  : "No products found matching criteria."}
              </p>
              {channelFilter !== "all" || searchTerm ? (
                <button
                  type="button"
                  onClick={() => {
                    setChannelFilter("all");
                    setSearchTerm("");
                  }}
                  className="mt-3 px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isTr ? "Filtreyi Sıfırla" : "Reset Filter"}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              <XRayMobileCards
                products={visibleProducts}
                branding={branding}
                rates={rates}
                isTr={isTr}
              />
              <XRayDesktopTable
                products={visibleProducts}
                branding={branding}
                rates={rates}
                isTr={isTr}
              />

              {visibleCount < filteredProducts.length && (
                <div className="flex justify-center pt-2 pb-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 40)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
                  >
                    {isTr
                      ? `Daha Fazla Göster (${filteredProducts.length - visibleCount} ürün kaldı)`
                      : `Load More (${filteredProducts.length - visibleCount} remaining)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* STICKY FOOTER */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 truncate tabular-nums">
              {isTr
                ? `${filteredProducts.length} ürün`
                : `${filteredProducts.length} items`}
            </span>
            {metrics.underpricedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setChannelFilter(
                    channelFilter === "underpriced" ? "all" : "underpriced"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-[10px] font-bold truncate cursor-pointer"
              >
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {metrics.underpricedCount} düşük fiyatlı
                </span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
          >
            {isTr ? "Kapat" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductXRayReportModal;
