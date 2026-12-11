import React, { useState, useRef } from "react";
import { 
  Edit2, 
  Trash2, 
  Share2, 
  History, 
  Sparkles, 
  MoreVertical, 
  Clock, 
  AlertCircle, 
  Package, 
  FileText,
  Flame,
  Star,
  Award,
  Crown,
  Tag,
  Store,
  Check,
  X,
  Loader2,
  Pencil,
  Unlink,
  Globe,
  EyeOff,
  MapPin
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { BookstoreBadgePopover } from "./BookstoreBadgePopover";
import { getSectorBadges } from "@/data/bookstoreBadges";
import { normalizeImageUrl } from "@/utils/imageUtils";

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
}) => {
  const isNearBottom = totalRows !== undefined && rowIndex !== undefined && totalRows >= 4 && rowIndex >= totalRows - 2;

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
    const key = itemId ? String(itemId) : 'all';
    setReleasingReserveId(key);
    try {
      await api.releaseProductReserve(p.id, itemId, currentStoreId);
      toast.success(lang === 'tr' ? 'Rezerve kaldırıldı ve satılabilir stok güncellendi.' : 'Reserve released.');
      setShowReservePopover(false);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err?.message || (lang === 'tr' ? 'Rezerve kaldırılamadı.' : 'Failed to release reserve.'));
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
      toast.success(lang === "tr" ? `Fiyat güncellendi: ${newP} ${p.currency || 'TRY'}` : `Price updated: ${newP}`);
    } catch (err) {
      toast.error(lang === "tr" ? "Fiyat güncellenemedi" : "Failed to update price");
    } finally {
      setIsSavingPrice(false);
    }
  };

  const handleStartEditStock = (e?: React.MouseEvent | React.TouchEvent) => {
    if (isViewer || p.product_type === "service") return;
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
      await api.updateProduct(p.id, { stock_quantity: newS, is_explicit_stock_update: true }, currentStoreId);
      p.stock_quantity = newS;
      setIsEditingStock(false);
      toast.success(lang === "tr" ? `Stok güncellendi: ${newS} ${p.unit || 'Adet'}` : `Stock updated: ${newS}`);
    } catch (err) {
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
          openActionMenuId === p.id ? 'relative z-[90]' : ''
        } ${
          highlightedProductId === p.id 
            ? 'bg-orange-50/90 ring-2 ring-orange-400 ring-inset shadow-xs' 
            : selectedIds.includes(p.id) 
              ? 'bg-indigo-50/30' 
              : (Array.isArray(p.labels) && p.labels.includes('yeni_fatura_urunu') ? 'bg-amber-50/50' : 'hover:bg-slate-50/70')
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
        {tableManager.isColumnVisible('barcode') && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[10px] bg-slate-50 px-1.5 py-0.5 rounded text-slate-600 border border-slate-200 font-medium">
                {p.barcode || '-'}
              </span>
              {(() => {
                let sec = p.sector_data;
                if (typeof sec === 'string') {
                  try { sec = JSON.parse(sec); } catch { sec = {}; }
                }
                const alt = Array.isArray(sec?.alternate_barcodes) ? sec.alternate_barcodes : [];
                if (alt.length === 0) return null;
                return (
                  <span 
                    className="font-mono text-[9px] text-slate-500 bg-slate-100/80 px-1 py-0.2 rounded truncate max-w-[120px]" 
                    title={`Alternatif Barkod / Model Kodu: ${alt.join(', ')}`}
                  >
                    alt: {alt[0]}
                  </span>
                );
              })()}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible('image') && (
          <td className="px-2 py-1.5 w-12 text-center">
            <div 
              className="relative group/img mx-auto w-8 h-8 cursor-pointer"
              onClick={() => !isViewer && onEdit(p)}
              title={!isViewer ? (lang === 'tr' ? 'Ürünü düzenlemek için tıkla' : 'Click to edit product') : undefined}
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
                      if (normSrc.startsWith('/api/storage/') || normSrc.startsWith('/uploads/') || normSrc.startsWith('uploads/')) {
                        target.dataset.fallback = 'retry';
                        const sep = normSrc.includes('?') ? '&' : '?';
                        target.src = `${normSrc.startsWith('/') ? '' : '/'}${normSrc}${sep}r=1`;
                        return;
                      }
                      if (normSrc.startsWith('http') && !normSrc.includes('/api/proxy-image')) {
                        target.dataset.fallback = 'proxy';
                        target.src = `/api/proxy-image?url=${encodeURIComponent(normSrc)}`;
                        return;
                      }
                    }
                    target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%23cbd5e1' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m21 8-9-4-9 4v8l9 4 9-4V8z'/%3E%3Cpath d='M3.27 6.96 12 12.01l8.73-5.05'/%3E%3Cpath d='M12 22.08V12'/%3E%3C/svg%3E";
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
                      title={lang === 'tr' ? 'Resim bul' : 'Find image'}
                    >
                      <Sparkles className="h-3 w-3 text-white" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible('name') && (
          <td className="px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <div 
                  onClick={() => !isViewer && onEdit(p)}
                  className={`text-xs font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-[240px] md:max-w-[320px] leading-tight ${
                    !isViewer 
                      ? 'cursor-pointer hover:text-indigo-600 hover:underline decoration-indigo-300 underline-offset-2 transition-colors' 
                      : ''
                  }`} 
                  title={!isViewer ? (lang === 'tr' ? `${p.name} (Düzenlemek için tıkla)` : `${p.name} (Click to edit)`) : p.name}
                >
                  {p.name || 'İsimsiz Ürün'}
                </div>
                {p.store_name && (showStoreName || (currentStoreId && Number(p.store_id) !== Number(currentStoreId))) && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-medium bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0" title={`Şube / Mağaza: ${p.store_name}`}>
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
              {tableManager.metadataMode === 'inline' && (
                <div className="flex overflow-x-auto whitespace-nowrap scrollbar-hide items-center gap-1 mt-0.5 max-w-[200px] sm:max-w-xs md:max-w-md w-full">
                  {(() => {
                    if (!p.updated_at) return null;
                    const date = new Date(p.updated_at);
                    const now = new Date();
                    const diffDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
                    if (diffDays < 3) {
                      return (
                        <span className="text-[8px] font-medium text-white bg-indigo-600 px-1 py-0.2 rounded uppercase">
                          {lang === 'tr' ? 'YENİ' : 'NEW'}
                        </span>
                      );
                    }
                    return null;
                  })()}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.hepsiburada && p.is_hepsiburada_active && getHepsiburadaUrl(p) && (
                    <a
                      href={getHepsiburadaUrl(p)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[8px] font-medium text-orange-700 bg-orange-100 hover:bg-orange-200 border border-orange-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
                      title={lang === 'tr' ? (p.hepsiburada_sku ? `Hepsiburada İlanı (${p.hepsiburada_sku})` : "Hepsiburada Canlı İlan") : "HB Live"}
                    >
                      <span className="w-1 h-1 rounded-full bg-orange-500 animate-pulse"></span>
                      HB ↗
                    </a>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.hepsiburada && isHepsiburadaPending(p) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('hepsiburada');
                        setMarketplaceModalStatus('pending');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors cursor-pointer"
                      title={lang === 'tr' ? 'Hepsiburada katalog ve barkod onay incelemesinde (Tıkla ve İncele)' : 'HB Catalog Pending Review'}
                    >
                      <Clock className="w-2.5 h-2.5 text-amber-600 animate-spin" />
                      HB ONAY
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.hepsiburada && !p.is_hepsiburada_active && p.hepsiburada_last_error && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('hepsiburada');
                        setMarketplaceModalStatus('error');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
                      title={`Hepsiburada Hatası: ${p.hepsiburada_last_error}`}
                    >
                      <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
                      HB Hatalı
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.trendyol && p.is_trendyol_active && getTrendyolUrl(p) && (
                    <a
                      href={getTrendyolUrl(p)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
                      title={lang === 'tr' ? "Trendyol Canlı İlan" : "Trendyol Live"}
                    >
                      <span className="w-1 h-1 rounded-full bg-amber-500 animate-pulse"></span>
                      TY ↗
                    </a>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.trendyol && !p.is_trendyol_active && (String(p.trendyol_last_error || '').includes('incele') || String(p.trendyol_last_error || '').includes('bekleniyor') || String(p.trendyol_last_error || '').includes('kuyruğunda') || (!p.trendyol_last_error && p.marketplace_data?.trendyol?.batchRequestId)) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('trendyol');
                        setMarketplaceModalStatus('pending');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors cursor-pointer"
                      title={lang === 'tr' ? 'Trendyol katalog ve barkod onay incelemesinde (Tıkla ve İncele)' : 'Trendyol Catalog Pending Review'}
                    >
                      <Clock className="w-2.5 h-2.5 text-amber-600 animate-spin" />
                      TY ONAY
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.trendyol && !p.is_trendyol_active && p.trendyol_last_error && !String(p.trendyol_last_error).includes('incele') && !String(p.trendyol_last_error).includes('bekleniyor') && !String(p.trendyol_last_error).includes('kuyruğunda') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('trendyol');
                        setMarketplaceModalStatus('error');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
                      title={`Trendyol Hatası: ${p.trendyol_last_error}`}
                    >
                      <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
                      TY Hatalı
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.n11 && p.is_n11_active && p.n11_id && String(p.n11_id).trim().toLowerCase() !== 'null' && String(p.n11_id).trim().toUpperCase() !== 'PUBLISHED' && getN11Url(p) && (
                    <a
                      href={getN11Url(p) || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[8px] font-medium text-red-800 bg-red-100 hover:bg-red-200 border border-red-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
                      title={lang === 'tr' ? "N11 Canlı İlan" : "N11 Live"}
                    >
                      <span className="w-1 h-1 rounded-full bg-red-500 animate-pulse"></span>
                      N11 ↗
                    </a>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.n11 && !p.is_n11_active && !p.n11_last_error && (
                    p.marketplace_data?.n11?.status === 'PENDING' ||
                    String(p.marketplace_data?.n11?.approvalStatus || '') === '5' ||
                    String(p.marketplace_data?.n11?.rawStatus || '') === 'InApproval'
                  ) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('n11');
                        setMarketplaceModalStatus('pending');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
                      title={lang === 'tr' ? "N11 katalog onay incelemesinde (InApproval)" : "Pending N11 catalog review"}
                    >
                      <span className="w-1 h-1 rounded-full bg-amber-500 animate-ping"></span>
                      N11 ONAY
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.n11 && !p.is_n11_active && p.n11_last_error && Number(p.stock_quantity || 0) > 0 && Number(p.price || 0) > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMarketplaceModalTab('n11');
                        setMarketplaceModalStatus('error');
                        setShowMarketplaceListingsModal(true);
                      }}
                      className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
                      title={`N11 Hatası: ${p.n11_last_error}`}
                    >
                      <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
                      N11 Hatalı
                    </button>
                  )}
                  {isShopLp && p.product_type !== 'service' && connectedMarketplaces.amazon && p.is_amazon_active && p.amazon_asin && String(p.amazon_asin).trim().length >= 9 && String(p.amazon_asin).toLowerCase() !== 'null' && (
                    <a
                      href={getAmazonUrl(p) || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[8px] font-medium text-amber-300 bg-slate-900 hover:bg-black border border-amber-500/40 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
                      title={lang === 'tr' ? "Amazon Canlı İlan" : "Amazon Live"}
                    >
                      <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse"></span>
                      AMZ ↗
                    </a>
                  )}
                  {isShopLp && connectedMarketplaces.pazarama && p.is_pazarama_active && (
                    <a
                      href={getPazaramaUrl(p) || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[8px] font-medium text-blue-800 bg-blue-100 hover:bg-blue-200 border border-blue-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
                      title={lang === 'tr' ? "Pazarama Canlı İlan" : "Pazarama Live"}
                    >
                      <span className="w-1 h-1 rounded-full bg-blue-500 animate-pulse"></span>
                      PZR ↗
                    </a>
                  )}
                  {(p.sub_category || p.category) && (
                    <span 
                      className="text-[9px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded truncate max-w-[140px]"
                      title={p.sub_category && p.category && p.sub_category !== p.category ? `${p.category} > ${p.sub_category}` : (p.sub_category || p.category)}
                    >
                      {p.sub_category || p.category}
                    </span>
                  )}
                  {isBookstore && (() => {
                    let sec = p.sector_data;
                    if (typeof sec === 'string') {
                      try { sec = JSON.parse(sec); } catch { sec = {}; }
                    }
                    const bookAuthor = String(p.author || sec?.author || sec?.writer || '').trim();
                    if (!bookAuthor) return null;
                    return (
                      <span
                        className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.2 rounded truncate max-w-[140px]"
                        title={`${lang === 'tr' ? 'Yazar' : 'Author'}: ${bookAuthor}`}
                      >
                        {bookAuthor}
                      </span>
                    );
                  })()}
                  {p.brand && (
                    <span className="text-[9px] font-medium text-slate-400 bg-white border border-slate-200 px-1 py-0.2 rounded">
                      {p.brand}
                    </span>
                  )}
                  {isCafe && getIsBestseller(p) && (
                    <span className="text-[8px] font-medium text-white bg-orange-500 px-1.5 py-0.2 rounded uppercase inline-flex items-center gap-0.5">
                      <Flame className="h-2.5 w-2.5 fill-white text-white" />
                      {lang === 'tr' ? 'ÇOK SATAN' : 'BESTSELLER'}
                    </span>
                  )}
                  {/* Sectoral Modern Showcase Badges & Quick Popover */}
                  {(() => {
                    const rowSector = isBookstore ? 'bookstore' : isCafe ? 'cafe' : isShopLp ? 'shoplp' : 'shoplp';
                    const activeBadges = getProductBadgesLocal(p);
                    const sectorBadgesList = getSectorBadges(rowSector);

                    return (
                      <>
                        {activeBadges.map((badgeKey) => {
                          const def = sectorBadgesList.find(b => 
                            b.id.toLowerCase() === badgeKey.toLowerCase() || 
                            b.labelTr.toLowerCase() === badgeKey.toLowerCase() || 
                            b.badgeTr.toLowerCase() === badgeKey.toLowerCase() ||
                            b.aliases.some(a => a.toLowerCase() === badgeKey.toLowerCase())
                          );
                          if (!def) return null;
                          const IconComp = 
                            def.iconName === 'Flame' ? Flame :
                            def.iconName === 'Sparkles' ? Sparkles :
                            def.iconName === 'Star' ? Star :
                            def.iconName === 'Award' ? Award :
                            def.iconName === 'Crown' ? Crown :
                            def.iconName === 'Clock' ? Clock : Tag;
                          return (
                            <span 
                              key={`table-badge-${p.id}-${def.id}`}
                              className={`text-[8px] font-medium px-1.5 py-0.2 rounded inline-flex items-center gap-0.5 shadow-2xs ${def.badgeBgClass}`}
                              title={`${lang === 'tr' ? def.labelTr : def.labelEn} (${lang === 'tr' ? def.gridTitleTr : def.gridTitleEn})`}
                            >
                              <IconComp className="w-2.5 h-2.5 shrink-0" />
                              <span>{lang === 'tr' ? def.badgeTr : def.badgeEn}</span>
                            </span>
                          );
                        })}

                        {/* Quick Rozet/Izgara Secici Popover Trigger for All Sectors */}
                        <div className="relative inline-block book-badge-popover">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBadgePopoverProductId(badgePopoverProductId === p.id ? null : p.id);
                            }}
                            className={`text-[8px] font-medium px-1.5 py-0.2 rounded inline-flex items-center gap-0.5 transition-all cursor-pointer ${
                              badgePopoverProductId === p.id 
                                ? 'bg-indigo-600 text-white shadow-xs' 
                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80'
                            }`}
                            title={lang === 'tr' ? "Rozetleri Değiştir" : "Edit Badges"}
                          >
                            <Sparkles className="w-2.5 h-2.5 text-indigo-600" />
                            <span>{lang === 'tr' ? 'Rozet' : 'Badge'}</span>
                          </button>

                          <BookstoreBadgePopover
                            product={p}
                            isOpen={badgePopoverProductId === p.id}
                            onClose={() => setBadgePopoverProductId(null)}
                            onToggleBadge={handleToggleBookBadge}
                            hasProductBadge={hasProductBadgeLocal}
                            lang={lang}
                            storeType={rowSector}
                          />
                        </div>
                      </>
                    );
                  })()}
                  {(isShopLp || isCafe) ? (
                    <button
                      type="button"
                      disabled={isViewer || !onToggleWebSale}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isViewer && onToggleWebSale) onToggleWebSale(p);
                      }}
                      className={`text-[8.5px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 border transition-colors ${
                        isViewer || !onToggleWebSale ? 'cursor-default' : 'cursor-pointer'
                      } ${
                        p.is_web_sale !== false
                          ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                          : 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'
                      }`}
                      title={
                        !isViewer
                          ? lang === 'tr'
                            ? isCafe
                              ? 'Tıkla: Menüde Yayınla / Kaldır'
                              : 'Tıkla: Vitrinde Yayınla / Kaldır'
                            : 'Click to toggle storefront visibility'
                          : undefined
                      }
                    >
                      {p.is_web_sale !== false ? <Globe className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                      <span>
                        {p.is_web_sale !== false
                          ? lang === 'tr'
                            ? isCafe
                              ? 'Menüde'
                              : 'Vitrinde'
                            : 'LIVE'
                          : lang === 'tr'
                          ? isCafe
                            ? 'Menü Kapalı'
                            : 'Vitrin Kapalı'
                          : 'HIDDEN'}
                      </span>
                    </button>
                  ) : p.is_web_sale === false ? (
                    <span className="text-[8px] font-medium text-rose-500 bg-rose-50 border border-rose-100 px-1 py-0.2 rounded uppercase">
                      {lang === 'tr' ? 'KAPALI' : 'OFFLINE'}
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </td>
        )}
        {tableManager.isColumnVisible('category') && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-slate-700 bg-slate-100/90 px-2 py-0.5 rounded border border-slate-200/80 inline-flex items-center gap-1">
              {p.sub_category || p.category || '-'}
            </span>
          </td>
        )}
        {showStoreName && tableManager.isColumnVisible('branch') && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            <span className="text-[9px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              {p.store_name}
            </span>
          </td>
        )}
        {tableManager.isColumnVisible('price') && (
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
                  {isSavingPrice ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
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
            ) : (() => {
              let parsedVars: any[] = [];
              if (p.variants) {
                if (typeof p.variants === 'string') {
                  try { parsedVars = JSON.parse(p.variants); } catch (e) { parsedVars = []; }
                } else if (Array.isArray(p.variants)) {
                  parsedVars = p.variants;
                }
              }
              const varPrices = parsedVars
                .map((v: any) => parseFloat(String(v.price || '').replace(',', '.')))
                .filter((pr: number) => !isNaN(pr) && pr > 0);

              if (varPrices.length > 0) {
                const minP = Math.min(...varPrices);
                const maxP = Math.max(...varPrices);
                return (
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-slate-900 tabular-nums">
                      {minP === maxP
                        ? minP.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        : `${minP.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} - ${maxP.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      }
                      <span className="text-[10px] text-slate-400 font-medium ml-1">{(p.currency || 'TRY').substring(0, 3)}</span>
                    </span>
                    <span className="text-[8px] font-semibold text-indigo-600">
                      {lang === 'tr' ? `${parsedVars.length} Varyant` : `${parsedVars.length} Vars`}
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
                  className={`group/price flex items-center gap-1.5 ${!isViewer ? 'cursor-pointer hover:bg-indigo-50/60 px-1 py-0.5 -mx-1 rounded transition-colors' : ''}`}
                  title={!isViewer ? (lang === 'tr' ? "Çift tıkla veya basılı tut: Hızlı Fiyat Değiştir" : "Double-click or hold to quick edit price") : undefined}
                >
                  <span className="text-xs font-medium text-slate-900 tabular-nums">
                    {Number(p.price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-400 font-medium ml-0.5">{(p.currency || 'TRY').substring(0, 3)}</span>
                  </span>
                  {!isViewer && (
                    <Pencil className="w-2.5 h-2.5 text-slate-300 group-hover/price:text-indigo-600 opacity-0 group-hover/price:opacity-100 transition-all" />
                  )}
                </div>
              );
            })()}
          </td>
        )}
        {tableManager.isColumnVisible('cost') && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            {p.cost_price > 0 ? (
              <div className="flex flex-col">
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {Number(p.cost_price).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-400 ml-0.5">{(p.cost_currency || 'TRY').substring(0, 3)}</span>
                </span>
                {(() => {
                  const profit = calculateProfitMargin(p);
                  if (!profit) return null;
                  const isLoss = profit.margin < 0;
                  return (
                    <span className={`text-[8px] font-medium uppercase ${isLoss ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {isLoss ? (lang === 'tr' ? 'DÜŞÜK' : 'LOW') : `%${profit.margin.toFixed(0)} KÂR`}
                    </span>
                  );
                })()}
              </div>
            ) : (
              <span className="text-[10px] text-slate-300">-</span>
            )}
          </td>
        )}
        {tableManager.isColumnVisible('stock') && (
          <td className="px-2.5 py-1.5 whitespace-nowrap">
            {p.product_type === 'service' ? (
              <span className="text-[8px] font-medium text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded uppercase">{lang === 'tr' ? 'HİZMET' : 'SRV'}</span>
            ) : isEditingStock ? (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <input
                  type="number"
                  step="1"
                  autoFocus
                  value={tempStock}
                  onChange={(e) => setTempStock(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveStock(e);
                    if (e.key === "Escape") setIsEditingStock(false);
                  }}
                  className="w-16 px-1.5 py-0.5 text-xs font-mono font-medium text-slate-900 bg-white border-2 border-indigo-600 rounded-md shadow-xs outline-none"
                />
                <button
                  type="button"
                  disabled={isSavingStock}
                  onClick={handleSaveStock}
                  className="p-1 text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer shadow-2xs transition-colors"
                  title={lang === "tr" ? "Kaydet (Enter)" : "Save (Enter)"}
                >
                  {isSavingStock ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingStock(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors"
                  title={lang === "tr" ? "İptal (Esc)" : "Cancel (Esc)"}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (() => {
              let vars: any[] = [];
              if (p.variants) {
                if (typeof p.variants === 'string') {
                  try { vars = JSON.parse(p.variants); } catch (e) { vars = []; }
                } else if (Array.isArray(p.variants)) {
                  vars = p.variants;
                }
              }
              const hasVariants = vars.length > 0;
              const effectiveStock = hasVariants 
                ? vars.reduce((sum, v) => sum + (Number(v.stock_quantity) || Number(v.stock) || 0), 0)
                : Number(p.stock_quantity) || 0;
              const reservedQty = Number(p.reserved_stock || 0);
              const sellableQty = Math.max(0, effectiveStock - reservedQty);
              const reserveDetails: any[] = (() => {
                if (Array.isArray(p.reserved_details)) return p.reserved_details;
                if (typeof p.reserved_details === 'string' && p.reserved_details.trim().startsWith('[')) {
                  try { return JSON.parse(p.reserved_details); } catch { return []; }
                }
                return [];
              })();
              const isLowStock = effectiveStock <= Number(p.min_stock_level || 0);

              const renderReserveBadgeAndPopover = () => {
                if (reservedQty <= 0) return null;
                return (
                  <div className="relative mt-0.5 flex flex-col gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setShowReservePopover((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-[9px] font-semibold cursor-pointer transition-colors"
                        title={lang === 'tr' ? 'Rezerve detaylarını görüntüle veya kaldır' : 'View or release reserve'}
                      >
                        <Tag className="w-2.5 h-2.5 shrink-0" />
                        <span>{lang === 'tr' ? `Rezerve: ${Math.floor(reservedQty)}` : `Reserved: ${Math.floor(reservedQty)}`}</span>
                      </button>
                      <span className="text-[9px] font-medium text-slate-500">
                        {lang === 'tr' ? `Satılabilir: ${Math.floor(sellableQty)}` : `Sellable: ${Math.floor(sellableQty)}`}
                      </span>
                    </div>

                    {showReservePopover && (
                      <div
                        className={`absolute right-0 w-72 bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-[120] text-left space-y-2 ${
                          isNearBottom ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                        }`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <span className="text-[11px] font-semibold text-slate-900 flex items-center gap-1.5">
                            <Tag className="w-3.5 h-3.5 text-amber-600" />
                            {lang === 'tr' ? 'Rezerve Detayları' : 'Reserve Details'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowReservePopover(false)}
                            className="p-0.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {reserveDetails.length === 0 ? (
                          <div className="text-[11px] text-slate-600 py-1">
                            {lang === 'tr' ? `Toplam ${Math.floor(reservedQty)} adet rezerve.` : `${Math.floor(reservedQty)} reserved.`}
                          </div>
                        ) : (
                          <div className="max-h-48 overflow-y-auto space-y-1.5">
                            {reserveDetails.map((d: any, rIdx: number) => {
                              const itemReserveId = d.item_id ?? d.purchase_invoice_item_id;
                              return (
                              <div
                                key={itemReserveId || rIdx}
                                className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-semibold text-slate-900 truncate">
                                    {d.reserved_for || (lang === 'tr' ? 'Belirtilmedi' : 'Unspecified')}
                                  </div>
                                  <div className="text-[10px] text-slate-600">
                                    {Math.floor(Number(d.quantity || 0))} {lang === 'tr' ? 'Adet' : 'Pcs'}
                                    {d.invoice_number ? ` • #${d.invoice_number}` : ''}
                                  </div>
                                </div>
                                {!isViewer && itemReserveId && (
                                  <button
                                    type="button"
                                    disabled={releasingReserveId === String(itemReserveId)}
                                    onClick={() => handleReleaseReserve(Number(itemReserveId))}
                                    className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded text-[9px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                                  >
                                    {releasingReserveId === String(itemReserveId) ? '...' : (lang === 'tr' ? 'Kaldır' : 'Release')}
                                  </button>
                                )}
                              </div>
                              );
                            })}
                          </div>
                        )}

                        {!isViewer && (
                          <div className="pt-1 border-t border-slate-100 flex justify-end">
                            <button
                              type="button"
                              disabled={releasingReserveId === 'all'}
                              onClick={() => handleReleaseReserve(undefined)}
                              className="w-full py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {releasingReserveId === 'all' ? '...' : (lang === 'tr' ? 'Tüm Rezerveyi Kaldır' : 'Release All Reserve')}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              };

              const renderShelfLocationHint = () => {
                if (!isShopLp || p.product_type === 'service') return null;
                const locs = Array.isArray(p.location_summary) ? p.location_summary : [];
                const standardLocs = locs.filter((l: any) => l.system_role === 'STANDARD');
                const receivingLocs = locs.filter((l: any) => l.system_role === 'RECEIVING');
                const primaryLoc = standardLocs[0] || locs[0];
                const formatCompactPath = (rawPath?: string, storeName?: string) => {
                  if (!rawPath) return '';
                  const prefix = storeName ? `${storeName} > ` : '';
                  const noStore = prefix && rawPath.startsWith(prefix) ? rawPath.slice(prefix.length) : rawPath;
                  const parts = noStore.split(' > ').map((x: string) => x.trim()).filter(Boolean);
                  if (parts.length > 2) return parts.slice(-2).join(' > ');
                  return noStore;
                };

                let labelText = '';
                let fullTooltip = '';
                let toneClass = 'text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70';
                let iconClass = 'text-slate-400';

                if (standardLocs.length > 0 && primaryLoc) {
                  labelText = formatCompactPath(primaryLoc.full_path, p.store_name) || primaryLoc.full_code || primaryLoc.name;
                  if (standardLocs.length > 1) labelText += ` (+${standardLocs.length - 1})`;
                  fullTooltip = standardLocs.map((l: any) => `${l.full_path}${l.full_code ? ` [${l.full_code}]` : ''}: ${l.quantity}`).join('\n');
                  toneClass = 'text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50';
                  iconClass = 'text-indigo-600';
                } else if (receivingLocs.length > 0 && Number(receivingLocs[0]?.quantity || 0) > 0) {
                  labelText = lang === 'tr' ? 'Mal Kabulde' : 'In Receiving';
                  fullTooltip = receivingLocs.map((l: any) => `${l.full_path}: ${l.quantity}`).join('\n');
                  toneClass = 'text-amber-700 hover:text-amber-900 hover:bg-amber-50';
                  iconClass = 'text-amber-600';
                } else if (p.default_location_path) {
                  labelText = formatCompactPath(p.default_location_path, p.store_name);
                  fullTooltip = `${lang === 'tr' ? 'Varsayılan Raf' : 'Default Shelf'}: ${p.default_location_path}`;
                  toneClass = 'text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70';
                  iconClass = 'text-slate-400';
                } else if (effectiveStock > 0) {
                  labelText = lang === 'tr' ? 'Raf Ata' : 'Assign Shelf';
                  fullTooltip = lang === 'tr' ? 'Ürün henüz özel rafa yerleştirilmemiş — rafa koymak için tıklayın' : 'Click to assign shelf';
                  toneClass = 'text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70';
                  iconClass = 'text-slate-400';
                } else {
                  return null;
                }

                const canClickPlacement = !isViewer && Boolean(onOpenPlacement || onEdit);
                return (
                  <button
                    type="button"
                    disabled={!canClickPlacement}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!canClickPlacement) return;
                      if (onOpenPlacement) onOpenPlacement(p);
                      else onEdit(p);
                    }}
                    title={fullTooltip}
                    className={`mt-0.5 inline-flex items-center gap-1 max-w-[165px] px-1 py-0.2 -mx-1 rounded text-[10px] font-medium transition-colors text-left ${
                      canClickPlacement ? 'cursor-pointer' : 'cursor-default'
                    } ${toneClass}`}
                  >
                    <MapPin className={`w-2.5 h-2.5 shrink-0 ${iconClass}`} />
                    <span className="truncate">{labelText}</span>
                  </button>
                );
              };

              if (hasVariants) {
                return (
                  <div className="flex flex-col items-start">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-medium tabular-nums ${isLowStock ? 'text-rose-600' : 'text-slate-800'}`}>
                        {Math.floor(effectiveStock)}
                      </span>
                      {isLowStock && (
                        <span className="px-1 py-0.2 bg-rose-50 text-[8px] font-medium text-rose-600 border border-rose-100 rounded uppercase">
                          !
                        </span>
                      )}
                    </div>
                    {renderShelfLocationHint()}
                    {renderReserveBadgeAndPopover()}
                  </div>
                );
              }

              return (
                <div className="flex flex-col items-start">
                  <div 
                    onDoubleClick={handleStartEditStock}
                    onTouchStart={(e) => {
                      stockTouchTimer.current = setTimeout(() => handleStartEditStock(e), 450);
                    }}
                    onTouchEnd={() => {
                      if (stockTouchTimer.current) clearTimeout(stockTouchTimer.current);
                    }}
                    className={`group/stock flex items-center gap-1.5 ${!isViewer ? 'cursor-pointer hover:bg-indigo-50/60 px-1 py-0.5 -mx-1 rounded transition-colors' : ''}`}
                    title={!isViewer ? (lang === 'tr' ? "Çift tıkla veya basılı tut: Hızlı Stok Değiştir" : "Double-click or hold to quick edit stock") : undefined}
                  >
                    <span className={`text-xs font-medium tabular-nums ${isLowStock ? 'text-rose-600' : 'text-slate-800'}`}>
                      {Math.floor(effectiveStock)}
                    </span>
                    {isLowStock && (
                      <span className="px-1 py-0.2 bg-rose-50 text-[8px] font-medium text-rose-600 border border-rose-100 rounded uppercase">
                        !
                      </span>
                    )}
                    {!isViewer && (
                      <Pencil className="w-2.5 h-2.5 text-slate-300 group-hover/stock:text-indigo-600 opacity-0 group-hover/stock:opacity-100 transition-all" />
                    )}
                  </div>
                  {renderShelfLocationHint()}
                  {renderReserveBadgeAndPopover()}
                </div>
              );
            })()}
          </td>
        )}
        {tableManager.isColumnVisible('actions') && (
          <td className={`px-2.5 py-1.5 text-right whitespace-nowrap ${
            openActionMenuId === p.id ? 'relative z-[95]' : 'relative z-0'
          }`}>
            {!isViewer && (
              <div className="flex items-center justify-end gap-1">
                <button 
                  type="button"
                  onClick={() => onEdit(p)}
                  className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-amber-200 cursor-pointer"
                  title={t.edit}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>

                {/* Collapsible Actions Dropdown Menu Trigger */}
                <div className={`relative inline-block text-left ${
                  openActionMenuId === p.id ? 'z-[100]' : 'z-0'
                }`}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenActionMenuId(openActionMenuId === p.id ? null : p.id);
                    }}
                    className={`action-menu-trigger p-1.5 rounded-lg transition-all flex items-center gap-1 border cursor-pointer ${
                      openActionMenuId === p.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/80 bg-white border-slate-200 shadow-2xs'
                    }`}
                    title={lang === 'tr' ? "Tüm İşlemler Menüsü" : "All Actions Menu"}
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-medium hidden sm:inline-block pr-0.5">{lang === 'tr' ? 'İşlem' : 'More'}</span>
                  </button>

                  {/* Dropdown Popup Menu */}
                  {openActionMenuId === p.id && (
                    <div 
                      className={`action-menu-dropdown absolute right-0 w-48 bg-white rounded-xl shadow-2xl border border-slate-200/90 py-1.5 z-[110] text-left animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/5 ${
                        isNearBottom ? 'bottom-full mb-1.5 origin-bottom-right' : 'top-full mt-1.5 origin-top-right'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
                          {p.name || (lang === 'tr' ? 'Ürün İşlemleri' : 'Product Actions')}
                        </span>
                      </div>

                      <div className="py-1">
                        {isCafeRestaurant && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              setRecipeProduct(p);
                            }}
                            className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{lang === 'tr' ? "Ürün Reçetesi" : "Product Recipe"}</span>
                          </button>
                        )}

                        {!isCafeRestaurant && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              setSharingProduct(p);
                            }}
                            className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span>{lang === 'tr' ? "Sosyal Medya Afişi" : "Social Media Poster"}</span>
                          </button>
                        )}

                        {(isShopLp || isCafe) && !isViewer && onToggleWebSale && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              onToggleWebSale(p);
                            }}
                            className={`w-full px-3 py-1.5 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                              p.is_web_sale !== false
                                ? 'text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                                : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {p.is_web_sale !== false ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                <span>
                                  {lang === 'tr'
                                    ? isCafe
                                      ? 'Menüden Kaldır (Pasif)'
                                      : 'Vitrinden Kaldır (Pasif)'
                                    : 'Hide from Storefront'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>
                                  {lang === 'tr'
                                    ? isCafe
                                      ? 'Menüde Yayınla (Aktif)'
                                      : 'Vitrinde Yayınla (Aktif)'
                                    : 'Publish to Storefront'}
                                </span>
                              </>
                            )}
                          </button>
                        )}

                        {isShopLp && p.product_type !== 'service' && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              if (onOpenPlacement) onOpenPlacement(p);
                              else onEdit(p);
                            }}
                            className="w-full px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>{lang === 'tr' ? "Raf & Yerleşim (Taşı)" : "Shelf & Placement"}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenuId(null);
                            setSelectedProduct(p);
                          }}
                          className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{t.movementHistory}</span>
                        </button>

                        {onConvertToSingle && (Boolean(p.has_variants) || (Array.isArray(p.variants) && p.variants.length > 0)) && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              onConvertToSingle(p);
                            }}
                            className="w-full px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Unlink className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>{lang === 'tr' ? "Varyantları Kaldır (Tekil)" : "Remove Variants"}</span>
                          </button>
                        )}

                        <div className="my-1 border-t border-slate-100" />

                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenuId(null);
                            if (window.confirm(lang === 'tr' ? "Bu ürünü silmek istediğinize emin misiniz?" : "Are you sure you want to delete this product?")) {
                              onDelete(p.id);
                            }
                          }}
                          className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{t.delete}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </td>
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
    prevProps.product.is_web_sale === nextProps.product.is_web_sale &&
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
    prevProps.onOpenPlacement === nextProps.onOpenPlacement &&
    prevProps.selectedIds.includes(prevProps.product.id) === nextProps.selectedIds.includes(nextProps.product.id) &&
    (prevProps.openActionMenuId === prevProps.product.id) === (nextProps.openActionMenuId === nextProps.product.id) &&
    (prevProps.badgePopoverProductId === prevProps.product.id) === (nextProps.badgePopoverProductId === nextProps.product.id) &&
    (prevProps.highlightedProductId === prevProps.product.id) === (nextProps.highlightedProductId === nextProps.product.id) &&
    prevProps.rowIndex === nextProps.rowIndex &&
    prevProps.totalRows === nextProps.totalRows
  );
});
