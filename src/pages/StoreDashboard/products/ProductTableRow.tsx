import React, { useState, useRef } from "react";
import { Sparkles, Package, FileText, Store, Check, X, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { normalizeImageUrl } from "@/utils/imageUtils";
import { ProductRowInlineBadges } from "./row/ProductRowInlineBadges";
import { ProductRowStockCell } from "./row/ProductRowStockCell";
import { ProductRowActionsMenu } from "./row/ProductRowActionsMenu";

interface ProductTableRowProps {
  product: any;
  isViewer: boolean;
  isCafe: boolean;
  isCafeRestaurant?: boolean;
  isShopLp: boolean;
  isBookstore: boolean;
  showStoreName?: boolean;
  currentStoreId?: number;
  tableManager: any;
  selectedIds: number[];
  toggleSelect: (id: number) => void;
  highlightedProductId: number | null;
  openActionMenuId: number | null;
  setOpenActionMenuId: (id: number | null) => void;
  badgePopoverProductId: number | null;
  setBadgePopoverProductId: (id: number | null) => void;
  handleToggleBookBadge: (e: React.MouseEvent, p: any, badgeId: string) => void;
  hasProductBadgeLocal: (p: any, badgeId: string) => boolean;
  getProductBadgesLocal: (p: any) => string[];
  getIsBestseller: (p: any) => boolean;
  calculateProfitMargin: (p: any) => any;
  getHepsiburadaUrl: (p: any) => string | null;
  isHepsiburadaPending: (p: any) => boolean;
  getTrendyolUrl: (p: any) => string | null;
  getN11Url: (p: any) => string | null;
  getAmazonUrl: (p: any) => string | null;
  getPazaramaUrl: (p: any) => string | null;
  connectedMarketplaces: any;
  setShowMarketplaceListingsModal: (show: boolean) => void;
  setMarketplaceModalTab: (tab: any) => void;
  setMarketplaceModalStatus: (status: any) => void;
  handleAutoFindImages: (params: any) => void;
  onEdit: (product: any) => void;
  onOpenPlacement?: (product: any) => void;
  onDelete: (id: number) => void;
  onConvertToSingle?: (product: any) => void;
  setRecipeProduct: (p: any) => void;
  setSharingProduct: (p: any) => void;
  setSelectedProduct: (p: any) => void;
  lang: string;
  t: any;
  rowIndex?: number;
  totalRows?: number;
  onRefresh?: () => void;
  onToggleWebSale?: (product: any) => void;
  onToggleDigitalMenu?: (product: any) => void;
}

export const ProductTableRowComponent: React.FC<ProductTableRowProps> = ({
  product: p,
  isViewer,
  isCafe,
  isCafeRestaurant,
  isShopLp,
  isBookstore,
  showStoreName,
  currentStoreId,
  tableManager,
  selectedIds,
  toggleSelect,
  highlightedProductId,
  openActionMenuId,
  setOpenActionMenuId,
  badgePopoverProductId,
  setBadgePopoverProductId,
  handleToggleBookBadge,
  hasProductBadgeLocal,
  getProductBadgesLocal,
  getIsBestseller,
  calculateProfitMargin,
  getHepsiburadaUrl,
  isHepsiburadaPending,
  getTrendyolUrl,
  getN11Url,
  getAmazonUrl,
  getPazaramaUrl,
  connectedMarketplaces,
  setShowMarketplaceListingsModal,
  setMarketplaceModalTab,
  setMarketplaceModalStatus,
  handleAutoFindImages,
  onEdit,
  onOpenPlacement,
  onDelete,
  onConvertToSingle,
  setRecipeProduct,
  setSharingProduct,
  setSelectedProduct,
  lang,
  t,
  rowIndex,
  totalRows,
  onRefresh,
  onToggleWebSale,
  onToggleDigitalMenu,
}) => {
  const isNearBottom =
    totalRows !== undefined && rowIndex !== undefined && totalRows >= 4 && rowIndex >= totalRows - 2;

  // Fast Inline Price & Stock Editing States
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [tempPrice, setTempPrice] = useState<string>(String(p.price || ""));
  const [isSavingPrice, setIsSavingPrice] = useState(false);

  const [isEditingStock, setIsEditingStock] = useState(false);
  const [tempStock, setTempStock] = useState<string>(String(p.stock_quantity ?? ""));
  const [isSavingStock, setIsSavingStock] = useState(false);
  const [showReservePopover, setShowReservePopover] = useState(false);
  const [releasingReserveId, setReleasingReserveId] = useState<string | null>(null);

  const priceTouchTimer = useRef<any>(null);
  const stockTouchTimer = useRef<any>(null);

  const handleReleaseReserve = async (itemId?: number) => {
    if (!p?.id) return;
    const key = itemId ? String(itemId) : "all";
    setReleasingReserveId(key);
    try {
      await api.releaseProductReserve(p.id, itemId, currentStoreId);
      toast.success(
        lang === "tr" ? "Rezerve kaldırıldı ve satılabilir stok güncellendi." : "Reserve released."
      );
      setShowReservePopover(false);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(
        err?.message || (lang === "tr" ? "Rezerve kaldırılamadı." : "Failed to release reserve.")
      );
    } finally {
      setReleasingReserveId(null);
    }
  };

  const handleStartEditPrice = (e?: React.MouseEvent | React.TouchEvent) => {
    if (isViewer) return;
    if (e) e.stopPropagation();
    setTempPrice(String(p.price || ""));
    setIsEditingPrice(true);
  };

  const handleSavePrice = async (e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.stopPropagation();
    const newP = parseFloat(tempPrice.replace(",", "."));
    if (isNaN(newP) || newP < 0) {
      toast.error(lang === "tr" ? "Lütfen geçerli bir fiyat girin" : "Invalid price");
      return;
    }
    setIsSavingPrice(true);
    try {
      await api.updateProduct(p.id, { price: newP }, currentStoreId);
      p.price = newP;
      setIsEditingPrice(false);
      toast.success(
        lang === "tr" ? `Fiyat güncellendi: ${newP} ${p.currency || "TRY"}` : `Price updated: ${newP}`
      );
    } catch {
      toast.error(lang === "tr" ? "Fiyat güncellenemedi" : "Failed to update price");
    } finally {
      setIsSavingPrice(false);
    }
  };

  const handleStartEditStock = (e?: React.MouseEvent | React.TouchEvent) => {
    if (isViewer || p.product_type === "service" || p.product_type === "menu_item") return;
    if (e) e.stopPropagation();
    setTempStock(String(p.stock_quantity ?? "0"));
    setIsEditingStock(true);
  };

  const handleSaveStock = async (e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.stopPropagation();
    const newS = Math.floor(parseFloat(tempStock.replace(",", ".")));
    if (isNaN(newS)) {
      toast.error(lang === "tr" ? "Lütfen geçerli bir stok miktarı girin" : "Invalid stock quantity");
      return;
    }
    setIsSavingStock(true);
    try {
      await api.updateProduct(
        p.id,
        { stock_quantity: newS, is_explicit_stock_update: true },
        currentStoreId
      );
      p.stock_quantity = newS;
      setIsEditingStock(false);
      toast.success(
        lang === "tr" ? `Stok güncellendi: ${newS} ${p.unit || "Adet"}` : `Stock updated: ${newS}`
      );
    } catch {
      toast.error(lang === "tr" ? "Stok güncellenemedi" : "Failed to update stock");
    } finally {
      setIsSavingStock(false);
    }
  };

  return (
    <React.Fragment>
      <tr
        id={`product-row-${p.id}`}
        className={`transition-all duration-300 group cursor-default ${
          openActionMenuId === p.id ? "relative z-[90]" : ""
        } ${
          highlightedProductId === p.id
            ? "bg-orange-50/90 ring-2 ring-orange-400 ring-inset shadow-xs"
            : selectedIds.includes(p.id)
            ? "bg-indigo-50/30"
            : Array.isArray(p.labels) && p.labels.includes("yeni_fatura_urunu")
            ? "bg-amber-50/50"
            : "hover:bg-slate-50/70"
        }`}
      >
        {!isViewer && (
          <td className="pl-3 py-1.5">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 border-2 border-slate-300 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              checked={selectedIds.includes(p.id)}
              onChange={() => toggleSelect(p.id)}
            />
          </td>
        )}
        {tableManager.isColumnVisible("barcode") && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[10px] bg-slate-50 px-1.5 py-0.5 rounded text-slate-600 border border-slate-200 font-medium">
                {p.barcode || "-"}
              </span>
              {(() => {
                let sec = p.sector_data;
                if (typeof sec === "string") {
                  try {
                    sec = JSON.parse(sec);
                  } catch {
                    sec = {};
                  }
                }
                const alt = Array.isArray(sec?.alternate_barcodes) ? sec.alternate_barcodes : [];
                if (alt.length === 0) return null;
                return (
                  <span
                    className="font-mono text-[9px] text-slate-500 bg-slate-100/80 px-1 py-0.2 rounded truncate max-w-[120px]"
                    title={`Alternatif Barkod / Model Kodu: ${alt.join(", ")}`}
                  >
                    alt: {alt[0]}
                  </span>
                );
              })()}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible("image") && (
          <td className="px-2 py-1.5 w-12 text-center">
            <div
              className="relative group/img mx-auto w-8 h-8 cursor-pointer"
              onClick={() => !isViewer && onEdit(p)}
              title={
                !isViewer
                  ? lang === "tr"
                    ? "Ürünü düzenlemek için tıkla"
                    : "Click to edit product"
                  : undefined
              }
            >
              {p.image_url ? (
                <img
                  src={normalizeImageUrl(p.image_url)}
                  alt={p.name}
                  className="w-8 h-8 rounded-lg object-contain p-0.5 bg-white border border-slate-200 shadow-2xs hover:scale-105 transition-transform"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    const normSrc = normalizeImageUrl(p.image_url);
                    if (!target.dataset.fallback && normSrc) {
                      if (
                        normSrc.startsWith("/api/storage/") ||
                        normSrc.startsWith("/uploads/") ||
                        normSrc.startsWith("uploads/")
                      ) {
                        target.dataset.fallback = "retry";
                        const sep = normSrc.includes("?") ? "&" : "?";
                        target.src = `${normSrc.startsWith("/") ? "" : "/"}${normSrc}${sep}r=1`;
                        return;
                      }
                      if (normSrc.startsWith("http") && !normSrc.includes("/api/proxy-image")) {
                        target.dataset.fallback = "proxy";
                        target.src = `/api/proxy-image?url=${encodeURIComponent(normSrc)}`;
                        return;
                      }
                    }
                    target.src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%23cbd5e1' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m21 8-9-4-9 4v8l9 4 9-4V8z'/%3E%3Cpath d='M3.27 6.96 12 12.01l8.73-5.05'/%3E%3Cpath d='M12 22.08V12'/%3E%3C/svg%3E";
                  }}
                />
              ) : (
                <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-200 hover:border-indigo-300 transition-colors">
                  <Package className="w-4 h-4 text-slate-400" />
                  {!isViewer && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAutoFindImages({ id: p.id });
                      }}
                      className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg cursor-pointer"
                      title={lang === "tr" ? "Resim bul" : "Find image"}
                    >
                      <Sparkles className="h-3 w-3 text-white" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible("name") && (
          <td className="px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <div
                  onClick={() => !isViewer && onEdit(p)}
                  className={`text-xs font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-[240px] md:max-w-[320px] leading-tight ${
                    !isViewer
                      ? "cursor-pointer hover:text-indigo-600 hover:underline decoration-indigo-300 underline-offset-2 transition-colors"
                      : ""
                  }`}
                  title={
                    !isViewer
                      ? lang === "tr"
                        ? `${p.name} (Düzenlemek için tıkla)`
                        : `${p.name} (Click to edit)`
                      : p.name
                  }
                >
                  {p.name || "İsimsiz Ürün"}
                </div>
                {p.store_name &&
                  (showStoreName ||
                    (currentStoreId && Number(p.store_id) !== Number(currentStoreId))) && (
                    <span
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-medium bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0"
                      title={`Şube / Mağaza: ${p.store_name}`}
                    >
                      <Store className="w-2.5 h-2.5 text-amber-600" />
                      {p.store_name}
                    </span>
                  )}
                {p.description && (
                  <div className="group/desc relative hover:z-[60] shrink-0">
                    <div className="p-0.5 text-indigo-500 hover:bg-indigo-50 rounded cursor-help">
                      <FileText className="h-3 w-3" />
                    </div>
                    <div className="invisible group-hover/desc:visible absolute left-0 top-full mt-1 w-64 p-2.5 bg-white border border-slate-200 rounded-lg shadow-lg z-50 text-[11px] text-slate-600 leading-relaxed max-h-40 overflow-y-auto">
                      {p.description}
                    </div>
                  </div>
                )}
              </div>
              {tableManager.metadataMode === "inline" && (
                <ProductRowInlineBadges
                  product={p}
                  isViewer={isViewer}
                  isCafe={isCafe}
                  isShopLp={isShopLp}
                  isBookstore={isBookstore}
                  badgePopoverProductId={badgePopoverProductId}
                  setBadgePopoverProductId={setBadgePopoverProductId}
                  handleToggleBookBadge={handleToggleBookBadge}
                  hasProductBadgeLocal={hasProductBadgeLocal}
                  getProductBadgesLocal={getProductBadgesLocal}
                  getIsBestseller={getIsBestseller}
                  getHepsiburadaUrl={getHepsiburadaUrl}
                  isHepsiburadaPending={isHepsiburadaPending}
                  getTrendyolUrl={getTrendyolUrl}
                  getN11Url={getN11Url}
                  getAmazonUrl={getAmazonUrl}
                  getPazaramaUrl={getPazaramaUrl}
                  connectedMarketplaces={connectedMarketplaces}
                  setShowMarketplaceListingsModal={setShowMarketplaceListingsModal}
                  setMarketplaceModalTab={setMarketplaceModalTab}
                  setMarketplaceModalStatus={setMarketplaceModalStatus}
                  onToggleWebSale={onToggleWebSale}
                  onToggleDigitalMenu={onToggleDigitalMenu}
                  lang={lang}
                />
              )}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible("category") && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-slate-700 bg-slate-100/90 px-2 py-0.5 rounded border border-slate-200/80 inline-flex items-center gap-1">
              {p.sub_category || p.category || "-"}
            </span>
          </td>
        )}
        {showStoreName && tableManager.isColumnVisible("branch") && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <span className="text-[9px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              {p.store_name}
            </span>
          </td>
        )}
        {tableManager.isColumnVisible("price") && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            {isEditingPrice ? (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <input
                  type="number"
                  step="any"
                  min="0"
                  autoFocus
                  value={tempPrice}
                  onChange={(e) => setTempPrice(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePrice(e);
                    if (e.key === "Escape") setIsEditingPrice(false);
                  }}
                  className="w-20 px-1.5 py-0.5 text-xs font-mono font-medium text-slate-900 bg-white border-2 border-indigo-600 rounded-md shadow-xs outline-none"
                />
                <button
                  type="button"
                  disabled={isSavingPrice}
                  onClick={handleSavePrice}
                  className="p-1 text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer shadow-2xs transition-colors"
                  title={lang === "tr" ? "Kaydet (Enter)" : "Save (Enter)"}
                >
                  {isSavingPrice ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingPrice(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors"
                  title={lang === "tr" ? "İptal (Esc)" : "Cancel (Esc)"}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              (() => {
                let parsedVars: any[] = [];
                if (p.variants) {
                  if (typeof p.variants === "string") {
                    try {
                      parsedVars = JSON.parse(p.variants);
                    } catch {
                      parsedVars = [];
                    }
                  } else if (Array.isArray(p.variants)) {
                    parsedVars = p.variants;
                  }
                }
                const varPrices = parsedVars
                  .map((v: any) => parseFloat(String(v.price || "").replace(",", ".")))
                  .filter((pr: number) => !isNaN(pr) && pr > 0);

                if (varPrices.length > 0) {
                  const minP = Math.min(...varPrices);
                  const maxP = Math.max(...varPrices);
                  return (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-slate-900 tabular-nums">
                        {minP === maxP
                          ? minP.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : `${minP.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })} - ${maxP.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`}
                        <span className="text-[10px] text-slate-400 font-medium ml-1">
                          {(p.currency || "TRY").substring(0, 3)}
                        </span>
                      </span>
                      <span className="text-[8px] font-semibold text-indigo-600">
                        {lang === "tr" ? `${parsedVars.length} Varyant` : `${parsedVars.length} Vars`}
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    onDoubleClick={handleStartEditPrice}
                    onTouchStart={(e) => {
                      priceTouchTimer.current = setTimeout(() => handleStartEditPrice(e), 450);
                    }}
                    onTouchEnd={() => {
                      if (priceTouchTimer.current) clearTimeout(priceTouchTimer.current);
                    }}
                    className={`group/price flex items-center gap-1.5 ${
                      !isViewer
                        ? "cursor-pointer hover:bg-indigo-50/60 px-1 py-0.5 -mx-1 rounded transition-colors"
                        : ""
                    }`}
                    title={
                      !isViewer
                        ? lang === "tr"
                          ? "Çift tıkla veya basılı tut: Hızlı Fiyat Değiştir"
                          : "Double-click or hold to quick edit price"
                        : undefined
                    }
                  >
                    <span className="text-xs font-medium text-slate-900 tabular-nums">
                      {Number(p.price).toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      <span className="text-[10px] text-slate-400 font-medium ml-0.5">
                        {(p.currency || "TRY").substring(0, 3)}
                      </span>
                    </span>
                    {!isViewer && (
                      <Pencil className="w-2.5 h-2.5 text-slate-300 group-hover/price:text-indigo-600 opacity-0 group-hover/price:opacity-100 transition-all" />
                    )}
                  </div>
                );
              })()
            )}
          </td>
        )}
        {tableManager.isColumnVisible("cost") && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            {p.cost_price > 0 ? (
              <div className="flex flex-col">
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {Number(p.cost_price).toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-[10px] text-slate-400 ml-0.5">
                    {(p.cost_currency || "TRY").substring(0, 3)}
                  </span>
                </span>
                {(() => {
                  const profit = calculateProfitMargin(p);
                  if (!profit) return null;
                  const isLoss = profit.margin < 0;
                  return (
                    <span
                      className={`text-[8px] font-medium uppercase ${
                        isLoss ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {isLoss
                        ? lang === "tr"
                          ? "DÜŞÜK"
                          : "LOW"
                        : `%${profit.margin.toFixed(0)} KÂR`}
                    </span>
                  );
                })()}
              </div>
            ) : (
              <span className="text-[10px] text-slate-300">-</span>
            )}
          </td>
        )}
        {tableManager.isColumnVisible("stock") && (
          <ProductRowStockCell
            product={p}
            isViewer={isViewer}
            isShopLp={isShopLp}
            isNearBottom={isNearBottom}
            isEditingStock={isEditingStock}
            setIsEditingStock={setIsEditingStock}
            tempStock={tempStock}
            setTempStock={setTempStock}
            isSavingStock={isSavingStock}
            handleStartEditStock={handleStartEditStock}
            handleSaveStock={handleSaveStock}
            stockTouchTimer={stockTouchTimer}
            showReservePopover={showReservePopover}
            setShowReservePopover={setShowReservePopover}
            releasingReserveId={releasingReserveId}
            handleReleaseReserve={handleReleaseReserve}
            onOpenPlacement={onOpenPlacement}
            onEdit={onEdit}
            lang={lang}
          />
        )}
        {tableManager.isColumnVisible("actions") && (
          <ProductRowActionsMenu
            product={p}
            isViewer={isViewer}
            isCafe={isCafe}
            isCafeRestaurant={isCafeRestaurant}
            isShopLp={isShopLp}
            isNearBottom={isNearBottom}
            openActionMenuId={openActionMenuId}
            setOpenActionMenuId={setOpenActionMenuId}
            onEdit={onEdit}
            onOpenPlacement={onOpenPlacement}
            onDelete={onDelete}
            onConvertToSingle={onConvertToSingle}
            onToggleWebSale={onToggleWebSale}
            onToggleDigitalMenu={onToggleDigitalMenu}
            setRecipeProduct={setRecipeProduct}
            setSharingProduct={setSharingProduct}
            setSelectedProduct={setSelectedProduct}
            lang={lang}
            t={t}
          />
        )}
      </tr>
    </React.Fragment>
  );
};

export const ProductTableRow = React.memo(ProductTableRowComponent, (prevProps, nextProps) => {
  return (
    prevProps.product.id === nextProps.product.id &&
    prevProps.product.updated_at === nextProps.product.updated_at &&
    prevProps.product.name === nextProps.product.name &&
    prevProps.product.category === nextProps.product.category &&
    prevProps.product.sub_category === nextProps.product.sub_category &&
    prevProps.product.is_digital_menu === nextProps.product.is_digital_menu &&
    prevProps.product.is_web_sale === nextProps.product.is_web_sale &&
    prevProps.product.is_sellable === nextProps.product.is_sellable &&
    prevProps.product.product_type === nextProps.product.product_type &&
    prevProps.product.tax_rate === nextProps.product.tax_rate &&
    prevProps.product.stock_quantity === nextProps.product.stock_quantity &&
    prevProps.product.reserved_stock === nextProps.product.reserved_stock &&
    prevProps.product.reserved_details === nextProps.product.reserved_details &&
    prevProps.product.price === nextProps.product.price &&
    prevProps.product.has_variants === nextProps.product.has_variants &&
    prevProps.product.variants === nextProps.product.variants &&
    prevProps.product.barcode === nextProps.product.barcode &&
    prevProps.product.location_summary === nextProps.product.location_summary &&
    prevProps.product.default_location_id === nextProps.product.default_location_id &&
    prevProps.product.is_hepsiburada_active === nextProps.product.is_hepsiburada_active &&
    prevProps.product.is_trendyol_active === nextProps.product.is_trendyol_active &&
    prevProps.product.is_n11_active === nextProps.product.is_n11_active &&
    prevProps.product.is_amazon_active === nextProps.product.is_amazon_active &&
    prevProps.product.is_pazarama_active === nextProps.product.is_pazarama_active &&
    prevProps.isViewer === nextProps.isViewer &&
    prevProps.isCafe === nextProps.isCafe &&
    prevProps.isCafeRestaurant === nextProps.isCafeRestaurant &&
    prevProps.isShopLp === nextProps.isShopLp &&
    prevProps.isBookstore === nextProps.isBookstore &&
    prevProps.showStoreName === nextProps.showStoreName &&
    prevProps.currentStoreId === nextProps.currentStoreId &&
    prevProps.lang === nextProps.lang &&
    prevProps.onToggleWebSale === nextProps.onToggleWebSale &&
    prevProps.onToggleDigitalMenu === nextProps.onToggleDigitalMenu &&
    prevProps.onOpenPlacement === nextProps.onOpenPlacement &&
    prevProps.selectedIds.includes(prevProps.product.id) ===
      nextProps.selectedIds.includes(nextProps.product.id) &&
    (prevProps.openActionMenuId === prevProps.product.id) ===
      (nextProps.openActionMenuId === nextProps.product.id) &&
    (prevProps.badgePopoverProductId === prevProps.product.id) ===
      (nextProps.badgePopoverProductId === nextProps.product.id) &&
    (prevProps.highlightedProductId === prevProps.product.id) ===
      (nextProps.highlightedProductId === nextProps.product.id) &&
    prevProps.rowIndex === nextProps.rowIndex &&
    prevProps.totalRows === nextProps.totalRows
  );
});
