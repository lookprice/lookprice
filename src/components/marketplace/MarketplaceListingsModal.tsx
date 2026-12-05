import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../../services/api';
import { toast } from 'sonner';
import { MarketplaceCategoryMappingModal } from './MarketplaceCategoryMappingModal';
import { 
  MarketplaceKey, 
  ListingStatus, 
  MarketplaceMetrics, 
  MARKETPLACES 
} from './marketplaceTypes';
import { MarketplaceListingsHeader } from './MarketplaceListingsHeader';
import { MarketplaceMetricsBar } from './MarketplaceMetricsBar';
import { MarketplaceBanners } from './MarketplaceBanners';
import { MarketplaceSearchBar } from './MarketplaceSearchBar';
import { MarketplaceListingsTable } from './MarketplaceListingsTable';
import { matchProductSearch } from '../../lib/searchUtils';

export type { MarketplaceKey, ListingStatus };

interface MarketplaceListingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: any[];
  storeBranding: any;
  currentStoreId?: number;
  onRefresh?: () => void;
  onEditProduct?: (product: any) => void;
  lang?: string;
  initialMarketplace?: MarketplaceKey;
  initialStatus?: ListingStatus;
  onMarketplaceChange?: (mp: MarketplaceKey) => void;
  onBrandingChange?: (field: string, value: any) => void;
}

export const MarketplaceListingsModal: React.FC<MarketplaceListingsModalProps> = ({
  isOpen,
  onClose,
  products = [],
  storeBranding,
  currentStoreId,
  onRefresh,
  onEditProduct,
  lang = 'tr',
  initialMarketplace = 'hepsiburada',
  initialStatus = 'active',
  onMarketplaceChange,
  onBrandingChange
}) => {
  const isTr = lang === 'tr';
  const [localProducts, setLocalProducts] = useState<any[]>(products);
  const [selectedMarketplace, setSelectedMarketplace] = useState<MarketplaceKey>(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const urlTab = url.searchParams.get('mpTab') as MarketplaceKey;
      if (urlTab) return urlTab;
      const savedTab = localStorage.getItem('marketplaceModalTab') as MarketplaceKey;
      if (savedTab) return savedTab;
    }
    return initialMarketplace;
  });

  const [selectedStatus, setSelectedStatus] = useState<ListingStatus>(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const urlStatus = url.searchParams.get('mpStatus') as ListingStatus;
      if (urlStatus) return urlStatus;
      const savedStatus = localStorage.getItem('marketplaceModalStatus') as ListingStatus;
      if (savedStatus) return savedStatus;
    }
    return initialStatus;
  });

  const prevIsOpenRef = React.useRef(false);

  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      const savedTab = typeof window !== 'undefined' ? (localStorage.getItem('marketplaceModalTab') as MarketplaceKey) : null;
      if (initialMarketplace) {
        setSelectedMarketplace(initialMarketplace);
      } else if (savedTab) {
        setSelectedMarketplace(savedTab);
      }
      if (initialStatus) {
        setSelectedStatus(initialStatus);
      }
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, initialMarketplace, initialStatus]);

  const handleSelectMarketplace = (mp: MarketplaceKey) => {
    setSelectedMarketplace(mp);
    if (typeof window !== 'undefined') {
      localStorage.setItem('marketplaceModalTab', mp);
    }
    if (onMarketplaceChange) {
      onMarketplaceChange(mp);
    }
  };

  useEffect(() => {
    if (isOpen && typeof window !== 'undefined') {
      localStorage.setItem('showMarketplaceListingsModal', 'true');
      localStorage.setItem('marketplaceModalTab', selectedMarketplace);
      localStorage.setItem('marketplaceModalStatus', selectedStatus);

      if (window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        const currentTab = url.searchParams.get('tab') || 'products';
        url.searchParams.set('tab', currentTab);
        url.searchParams.set('marketplaceModal', 'true');
        url.searchParams.set('mpTab', selectedMarketplace);
        url.searchParams.set('mpStatus', selectedStatus);
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, [isOpen, selectedMarketplace, selectedStatus]);

  const handleClose = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('showMarketplaceListingsModal', 'false');
      if (window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.delete('marketplaceModal');
        url.searchParams.delete('mpTab');
        url.searchParams.delete('mpStatus');
        window.history.replaceState({}, '', url.toString());
      }
    }
    onClose();
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [copiedBarcode, setCopiedBarcode] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isBulkPublishing, setIsBulkPublishing] = useState(false);
  const [isRevisingHbImages, setIsRevisingHbImages] = useState(false);
  const [revisingImagesId, setRevisingImagesId] = useState<number | null>(null);
  const [isMatchingListings, setIsMatchingListings] = useState(false);
  const [isCheckingBulkPending, setIsCheckingBulkPending] = useState(false);
  const [isSyncingOrders, setIsSyncingOrders] = useState(false);
  const [matchResult, setMatchResult] = useState<any | null>(null);
  const [showCategoryMappingModal, setShowCategoryMappingModal] = useState(false);
  const [checkingStatusId, setCheckingStatusId] = useState<number | null>(null);
  const [isAutoRepairingTy, setIsAutoRepairingTy] = useState(false);

  useEffect(() => {
    if (products) {
      setLocalProducts(products);
    }
  }, [products]);

  const handleMatchHbListings = async (importMissing: boolean = false) => {
    try {
      setIsMatchingListings(true);
      const res = await api.matchHepsiburadaListings(importMissing, currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data && (data.success || data.matchedCount !== undefined)) {
        setMatchResult({ ...data, marketplaceKey: 'hepsiburada' });
        toast.success(
          isTr 
            ? `Hepsiburada İlan Eşleştirme Başarılı! ${data.matchedCount || 0} ürün eşleştirildi, ${data.importedCount || 0} yeni ürün aktarıldı.`
            : `Hepsiburada sync completed! ${data.matchedCount || 0} matched.`
        );
        if (onRefresh) onRefresh();
      } else {
        toast.error(data?.message || data?.error || (isTr ? "Eşleştirme işlemi tamamlanamadı." : "Match failed."));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "Eşleştirme hatası" : "Matching error"));
    } finally {
      setIsMatchingListings(false);
    }
  };

  const handleMatchAmazonListings = async (importMissing: boolean = false) => {
    try {
      setIsMatchingListings(true);
      const res = await api.matchAmazonListings(importMissing, currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data && (data.success || data.matchedCount !== undefined)) {
        setMatchResult({ ...data, marketplaceKey: 'amazon' });
        toast.success(
          isTr 
            ? `Amazon İlan Eşleştirme Başarılı! ${data.matchedCount || 0} ürün eşleştirildi, ${data.importedCount || 0} yeni ürün aktarıldı.`
            : `Amazon sync completed! ${data.matchedCount || 0} matched.`
        );
        if (onRefresh) onRefresh();
      } else {
        toast.error(data?.message || data?.error || (isTr ? "Amazon eşleştirme işlemi tamamlanamadı." : "Amazon match failed."));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "Amazon eşleştirme hatası" : "Amazon match error"));
    } finally {
      setIsMatchingListings(false);
    }
  };

  const handleMatchN11Listings = async (importMissing: boolean = false) => {
    try {
      setIsMatchingListings(true);
      const res = await api.matchN11Listings(importMissing, currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data && (data.success || data.matchedCount !== undefined)) {
        setMatchResult({ ...data, marketplaceKey: 'n11' });
        toast.success(
          data.message || (isTr 
            ? `N11 İlan Eşleştirme Başarılı! ${data.activeCount || 0} canlı satışta, ${data.pendingCount || 0} katalog onayında, ${data.rejectedCount || 0} reddedilen ürün doğrulandı.`
            : `N11 sync completed! ${data.activeCount || 0} active listings verified.`),
          { duration: 6000 }
        );
        if (onRefresh) onRefresh();
      } else {
        toast.error(data?.message || data?.error || (isTr ? "N11 eşleştirme işlemi tamamlanamadı." : "N11 match failed."));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "N11 eşleştirme hatası" : "N11 match error"));
    } finally {
      setIsMatchingListings(false);
    }
  };

  const handleMatchTrendyolListings = async (importMissing: boolean = false) => {
    try {
      setIsMatchingListings(true);
      const res = await api.matchTrendyolListings(importMissing, currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data && (data.success || data.matchedCount !== undefined)) {
        setMatchResult({ ...data, marketplaceKey: 'trendyol' });
        toast.success(
          data.message || (isTr 
            ? `Trendyol İlan Eşleştirme Başarılı! ${data.activeCount || 0} ürün satışta, ${data.pendingCount || 0} onay bekliyor, ${data.rejectedCount || 0} reddedildi.`
            : `Trendyol sync completed! ${data.activeCount || 0} active listings verified.`),
          { duration: 6000 }
        );
        if (onRefresh) onRefresh();
      } else {
        toast.error(data?.message || data?.error || (isTr ? "Trendyol eşleştirme işlemi tamamlanamadı." : "Trendyol match failed."));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "Trendyol eşleştirme hatası" : "Trendyol match error"));
    } finally {
      setIsMatchingListings(false);
    }
  };

  const handleMatchListings = async (importMissing: boolean = false) => {
    if (selectedMarketplace === 'amazon') {
      return handleMatchAmazonListings(true);
    }
    if (selectedMarketplace === 'n11') {
      return handleMatchN11Listings(importMissing);
    }
    if (selectedMarketplace === 'trendyol') {
      return handleMatchTrendyolListings(importMissing);
    }
    return handleMatchHbListings(importMissing);
  };

  const handleCheckBulkPendingStatus = async () => {
    try {
      setIsCheckingBulkPending(true);
      const res = await api.checkHepsiburadaBulkPendingStatus(currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data && data.success) {
        if (data.failedCount > 0 && (data.matchedCount || 0) === 0) {
          toast.warning(data.message, { duration: 7000 });
        } else {
          toast.success(data.message, { duration: 6000 });
        }
        if ((data.matchedCount > 0 || data.failedCount > 0 || data.updatedCount > 0) && onRefresh) {
          onRefresh();
        }
      } else {
        toast.error(data?.message || (isTr ? "Sorgulama tamamlanamadı." : "Check failed."));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "Toplu sorgulama hatası" : "Bulk check error"));
    } finally {
      setIsCheckingBulkPending(false);
    }
  };

  const handleSyncHepsiburadaOrders = async () => {
    try {
      setIsSyncingOrders(true);
      const res = await api.syncHepsiburadaOrders(currentStoreId, { beginDate: '2026-09-01', timespan: 30 });
      const data = (res as any)?.data ?? res;
      const count = data?.count || 0;
      toast.success(
        isTr 
          ? `${count} adet Hepsiburada siparişi (01.09.2026 ve sonrası) başarıyla kontrol edilip çekildi!`
          : `${count} Hepsiburada orders synced successfully!`
      );
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || (isTr ? "Sipariş çekme hatası" : "Order sync error"));
    } finally {
      setIsSyncingOrders(false);
    }
  };

  // Helper to identify "hizmet/servis" (service) items so they are never listed in e-marketplace product lists
  const isServiceProduct = (p: any): boolean => {
    if (!p) return false;
    const pType = String(p.product_type || '').trim().toLowerCase();
    if (pType === 'service' || pType === 'hizmet' || pType === 'servis') return true;
    const cat = String(p.category || '').trim().toLocaleLowerCase('tr-TR');
    const subCat = String(p.sub_category || '').trim().toLocaleLowerCase('tr-TR');
    if (cat === 'servis' || cat === 'hizmet' || cat === 'hizmet/servis' || cat === 'servis/hizmet') return true;
    if (subCat.includes('servis') || subCat.includes('hizmet')) return true;
    return false;
  };

  // Filter out dummy auto-generated phantom items and service/hizmet items
  const cleanedLocalProducts = useMemo(() => {
    return localProducts.filter(p => {
      if (isServiceProduct(p)) return false;
      const bc = String(p.barcode || '').trim();
      const name = String(p.name || '').trim();
      if (bc.startsWith('200552')) return false;
      if (name.startsWith('E-Mağaza Portföy')) return false;
      if (name.startsWith('HBCV') && bc.startsWith('2005')) return false;
      return true;
    });
  }, [localProducts]);

  // Helper to test if a product is active in a specific marketplace
  const isProductActive = (p: any, mpKey: MarketplaceKey): boolean => {
    const priceVal = parseFloat(p.price || 0);
    const stockVal = parseInt(p.stock_quantity ?? 0, 10);
    if (priceVal <= 0 || stockVal <= 0) {
      return false;
    }

    if (mpKey === 'hepsiburada') {
      let mpData = p.marketplace_data;
      if (typeof mpData === 'string') {
        try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; }
      }
      const hb = mpData?.hepsiburada || {};
      const cleanHbSku = p.hepsiburada_sku && String(p.hepsiburada_sku).trim().toLowerCase() !== 'null' ? String(p.hepsiburada_sku).trim() : null;
      const hbHasSku = Boolean(
        cleanHbSku || 
        (hb.hepsiburadaSku && !String(hb.hepsiburadaSku).startsWith('undefined') && String(hb.hepsiburadaSku).toLowerCase() !== 'null') ||
        (hb.productId && String(hb.productId).toUpperCase().startsWith('HBC'))
      );
      if (hb.status === 'PENDING_APPROVAL' || !hbHasSku) {
        return false;
      }
      return Boolean(p.is_hepsiburada_active);
    }

    if (mpKey === 'amazon') {
      const cleanAmzAsin = p.amazon_asin && String(p.amazon_asin).trim().toLowerCase() !== 'null' && !String(p.amazon_asin).startsWith('http') ? String(p.amazon_asin).trim().toUpperCase() : null;
      // Strict ASIN Rule: An Amazon listing CANNOT be active without a valid 10-character ASIN (e.g. B0...)
      if (!cleanAmzAsin || cleanAmzAsin.length < 9) {
        return false;
      }
      return Boolean(p.is_amazon_active);
    }

    if (mpKey === 'n11') {
      let mpData = p.marketplace_data;
      if (typeof mpData === 'string') {
        try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; }
      }
      const n11 = mpData?.n11 || {};
      const cleanN11Id = p.n11_id && String(p.n11_id).trim().toLowerCase() !== 'null' && String(p.n11_id).trim().toUpperCase() !== 'PUBLISHED' ? String(p.n11_id).trim() : null;
      if (!cleanN11Id) {
        return false;
      }
      if (n11.status === 'PENDING' || n11.status === 'ERROR' || String(n11.approvalStatus) === '5' || String(n11.approvalStatus) === '8' || n11.rawStatus === 'InApproval') {
        return false;
      }
      return Boolean(p.is_n11_active);
    }

    if (mpKey === 'trendyol') {
      let mpData = p.marketplace_data;
      if (typeof mpData === 'string') {
        try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; }
      }
      const ty = mpData?.trendyol || {};
      if (ty.approved === false || ty.status === 'PENDING_APPROVAL' || ty.status === 'ERROR') {
        return false;
      }
      return Boolean(p.is_trendyol_active);
    }

    if (mpKey === 'all') {
      let mpData = p.marketplace_data;
      if (typeof mpData === 'string') {
        try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; }
      }
      const hb = mpData?.hepsiburada || {};
      const cleanHbSku = p.hepsiburada_sku && String(p.hepsiburada_sku).trim().toLowerCase() !== 'null' ? String(p.hepsiburada_sku).trim() : null;
      const hbHasSku = Boolean(
        cleanHbSku || 
        (hb.hepsiburadaSku && !String(hb.hepsiburadaSku).startsWith('undefined') && String(hb.hepsiburadaSku).toLowerCase() !== 'null') ||
        (hb.productId && String(hb.productId).toUpperCase().startsWith('HBC'))
      );
      const isHbActive = Boolean(p.is_hepsiburada_active) && hb.status !== 'PENDING_APPROVAL' && hbHasSku;

      const cleanAmzAsin = p.amazon_asin && String(p.amazon_asin).trim().toLowerCase() !== 'null' && !String(p.amazon_asin).startsWith('http') ? String(p.amazon_asin).trim().toUpperCase() : null;
      const isAmzActive = Boolean(p.is_amazon_active) && Boolean(cleanAmzAsin && cleanAmzAsin.length >= 9);

      const n11 = mpData?.n11 || {};
      const cleanN11Id = p.n11_id && String(p.n11_id).trim().toLowerCase() !== 'null' && String(p.n11_id).trim().toUpperCase() !== 'PUBLISHED' ? String(p.n11_id).trim() : null;
      const isN11Active = Boolean(p.is_n11_active) && Boolean(cleanN11Id) && n11.status !== 'PENDING' && String(n11.approvalStatus) !== '5' && n11.rawStatus !== 'InApproval';

      const ty = mpData?.trendyol || {};
      const isTyActive = Boolean(p.is_trendyol_active) && ty.approved !== false && ty.status !== 'PENDING_APPROVAL' && ty.status !== 'ERROR';

      return Boolean(
        isHbActive ||
        isTyActive ||
        isN11Active ||
        isAmzActive ||
        p.is_pazarama_active
      );
    }
    const cfg = MARKETPLACES.find(m => m.key === mpKey);
    return cfg ? Boolean(p[cfg.activeField]) : false;
  };

  // Helper to check if a product is submitted and waiting for catalog/barcode review
  const isProductPending = (p: any, mpKey: MarketplaceKey): boolean => {
    let mpData = p.marketplace_data;
    if (typeof mpData === 'string') {
      try { mpData = JSON.parse(mpData); } catch(e) { mpData = {}; }
    }

    if (mpKey === 'hepsiburada' || mpKey === 'all') {
      if (!isProductActive(p, 'hepsiburada')) {
        const hb = mpData?.hepsiburada || {};
        const hasSku = Boolean(
          p.hepsiburada_sku || 
          (hb.hepsiburadaSku && !String(hb.hepsiburadaSku).startsWith('undefined')) ||
          (hb.productId && String(hb.productId).toUpperCase().startsWith('HBC'))
        );
        if (!p.hepsiburada_last_error && hb.status !== 'FAILED' && hb.status !== 'ERROR' && !hb.error) {
          if (hb.status === 'PENDING_APPROVAL' || (!hasSku && (hb.catalogTrackingId || hb.listingTrackingId || p.is_hepsiburada_active))) {
            return true;
          }
        }
      }
    }

    if (mpKey === 'trendyol' || mpKey === 'all') {
      if (!isProductActive(p, 'trendyol')) {
        const ty = mpData?.trendyol || {};
        const lastErr = String(p.trendyol_last_error || '').toLowerCase();
        if (
          ty.status === 'PENDING_APPROVAL' ||
          ty.approved === false ||
          (ty.batchRequestId && !p.trendyol_last_error) ||
          lastErr.includes('katalog') ||
          lastErr.includes('kuyruğunda') ||
          lastErr.includes('bekleniyor') ||
          lastErr.includes('incele') ||
          (Boolean(p.is_trendyol_active) && ty.approved === false)
        ) {
          return true;
        }
      }
    }

    if (mpKey === 'n11' || mpKey === 'all') {
      if (!isProductActive(p, 'n11')) {
        const n11 = mpData?.n11 || {};
        if (!p.n11_last_error) {
          if (n11.status === 'PENDING' || String(n11.approvalStatus) === '5' || n11.rawStatus === 'InApproval') {
            return true;
          }
        }
      }
    }

    return false;
  };

  // Handle checking live catalog and listing status from Hepsiburada
  const handleCheckHbStatus = async (productId: number) => {
    if (checkingStatusId === productId) return;
    try {
      setCheckingStatusId(productId);
      const res = await api.checkHepsiburadaProductStatus(productId, currentStoreId);
      const data = res?.data || res;
      if (data && data.success) {
        if (data.isLive) {
          toast.success(
            data.message || (isTr ? "Hepsiburada eşleşmesi doğrulandı! Ürün canlı satışta." : "Product is live on Hepsiburada!"),
            { duration: 5000 }
          );
          setLocalProducts(prev => prev.map(item => {
            if (item.id === productId) {
              return {
                ...item,
                is_hepsiburada_active: true,
                hepsiburada_sku: data.hepsiburadaSku || item.hepsiburada_sku,
                hepsiburada_last_error: null,
                hepsiburada_last_sync: new Date().toISOString(),
                marketplace_data: {
                  ...((typeof item.marketplace_data === 'object' ? item.marketplace_data : {}) || {}),
                  hepsiburada: {
                    ...(((typeof item.marketplace_data === 'object' ? item.marketplace_data : {}) as any)?.hepsiburada || {}),
                    status: 'ACTIVE',
                    hepsiburadaSku: data.hepsiburadaSku,
                    productId: data.productId,
                    productUrl: data.productUrl,
                    lastChecked: new Date().toISOString(),
                    lastStatusMessage: data.message
                  }
                }
              };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else if (data.status === 'FAILED' || data.isFailed || Boolean(data.error)) {
          const errMsg = data.error || data.message || (isTr ? "Hepsiburada katalog/ilan aktarımında hata tespit edildi." : "Hepsiburada submission failed.");
          toast.error(errMsg, { duration: 7000 });
          setLocalProducts(prev => prev.map(item => {
            if (item.id === productId) {
              const prevMp = typeof item.marketplace_data === 'object' ? item.marketplace_data : {};
              return {
                ...item,
                is_hepsiburada_active: false,
                hepsiburada_last_error: errMsg,
                marketplace_data: {
                  ...(prevMp || {}),
                  hepsiburada: {
                    ...((prevMp as any)?.hepsiburada || {}),
                    status: 'FAILED',
                    error: errMsg,
                    lastChecked: new Date().toISOString(),
                    lastStatusMessage: errMsg
                  }
                }
              };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          const pendingMsg = data.message || (isTr ? "Hepsiburada katalog ve barkod incelemesi sürüyor. Henüz onay kodu atanmadı." : "Catalog review still in progress on HB.");
          toast.info(pendingMsg, { duration: 5000 });
          setLocalProducts(prev => prev.map(item => {
            if (item.id === productId) {
              const prevMp = typeof item.marketplace_data === 'object' ? item.marketplace_data : {};
              return {
                ...item,
                hepsiburada_last_error: null,
                marketplace_data: {
                  ...(prevMp || {}),
                  hepsiburada: {
                    ...((prevMp as any)?.hepsiburada || {}),
                    status: 'PENDING_APPROVAL',
                    error: null,
                    lastChecked: new Date().toISOString(),
                    lastStatusMessage: pendingMsg
                  }
                }
              };
            }
            return item;
          }));
        }
      } else {
        toast.error(data?.message || data?.error || (isTr ? "Hepsiburada durum sorgulanamadı." : "Status check failed."), { duration: 5000 });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || (isTr ? "Durum kontrol edilirken hata oluştu." : "Error checking status."), { duration: 5000 });
    } finally {
      setCheckingStatusId(null);
    }
  };

  // Handle checking live catalog and batch queue status from Trendyol V2
  const handleCheckTyStatus = async (productId: number) => {
    if (checkingStatusId === productId) return;
    try {
      setCheckingStatusId(productId);
      const res = await api.checkTrendyolProductStatus(productId, currentStoreId);
      const data = res?.data || res;
      if (data && data.success) {
        if (data.isLive) {
          toast.success(
            data.message || (isTr ? "Trendyol eşleşmesi doğrulandı! Ürün canlı satışta." : "Product is live on Trendyol!"),
            { duration: 5000 }
          );
          setLocalProducts(prev => prev.map(item => {
            if (item.id === productId) {
              return {
                ...item,
                is_trendyol_active: true,
                trendyol_id: data.contentId || item.trendyol_id,
                trendyol_url: data.productUrl || item.trendyol_url,
                trendyol_last_error: null,
                trendyol_last_sync: new Date().toISOString()
              };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          const pendingMsg = data.message || (isTr ? "Trendyol katalog incelemesi sürüyor." : "Catalog review in progress on Trendyol.");
          toast.info(pendingMsg, { duration: 5000 });
          setLocalProducts(prev => prev.map(item => {
            if (item.id === productId) {
              return {
                ...item,
                is_trendyol_active: false,
                trendyol_id: data.contentId || item.trendyol_id,
                trendyol_url: data.productUrl || item.trendyol_url,
                trendyol_last_error: data.error || (pendingMsg.includes("Reddi") ? pendingMsg : "Trendyol katalog doğrulaması bekleniyor."),
                trendyol_last_sync: new Date().toISOString()
              };
            }
            return item;
          }));
        }
      } else {
        toast.error(data?.message || data?.error || (isTr ? "Trendyol durum kontrolü başarısız." : "Status check failed."));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || (isTr ? "Durum kontrol edilirken hata oluştu." : "Error checking status."));
    } finally {
      setCheckingStatusId(null);
    }
  };

  // Helper to check if a product has an error in a marketplace
  const getProductError = (p: any, mpKey: MarketplaceKey): string | null => {
    const priceVal = parseFloat(p.price || 0);
    const stockVal = parseInt(p.stock_quantity ?? 0, 10);
    // Zero or negative stock/price is NOT a marketplace error — such products are simply out of stock (inactive)
    if (priceVal <= 0 || stockVal <= 0) {
      return null;
    }

    // If a product is already active in the specific marketplace, do not classify it as error
    if (mpKey !== 'all' && isProductActive(p, mpKey)) {
      return null;
    }

    const cleanStaleError = (err: string | null | undefined): string | null => {
      if (!err) return null;
      const lower = String(err).toLowerCase();
      // Any error claiming price or stock is insufficient is not a real API error!
      if ((lower.includes("fiyat") || lower.includes("stok") || lower.includes("stoğu")) && (lower.includes("yetersiz") || lower.includes("pasife") || lower.includes("kapalı") || lower.includes("0.") || lower.includes("satış dışı"))) {
        return null;
      }
      if (lower.includes("operatör tarafından satışa kapatıldı")) {
        return null;
      }
      // Catalog review in progress is PENDING, not an error
      if (
        lower.includes("katalog onay kuyruğunda inceleniyor") ||
        lower.includes("katalog doğrulaması bekleniyor") ||
        lower.includes("katalog incelemesi sürüyor") ||
        lower.includes("inapproval")
      ) {
        return null;
      }
      return err;
    };

    if (mpKey === 'all') {
      if (!isProductActive(p, 'hepsiburada')) {
        const hbErr = cleanStaleError(p.hepsiburada_last_error);
        if (hbErr) return `[HB] ${hbErr}`;
      }
      if (!isProductActive(p, 'trendyol')) {
        const tyErr = cleanStaleError(p.trendyol_last_error);
        if (tyErr) return `[TY] ${tyErr}`;
      }
      if (!isProductActive(p, 'n11')) {
        const n11Err = cleanStaleError(p.n11_last_error);
        if (n11Err) return `[N11] ${n11Err}`;
      }
      if (!isProductActive(p, 'amazon')) {
        const amzErr = cleanStaleError(p.amazon_last_error);
        if (amzErr) return `[AMZ] ${amzErr}`;
      }
      if (!isProductActive(p, 'pazarama')) {
        const pzErr = cleanStaleError(p.pazarama_last_error);
        if (pzErr) return `[PZR] ${pzErr}`;
      }
      return null;
    }
    const cfg = MARKETPLACES.find(m => m.key === mpKey);
    return cfg ? cleanStaleError(p[cfg.errorField]) : null;
  };

  // Categories list from cleanedLocalProducts
  const categories = useMemo(() => {
    const cats = new Set<string>();
    cleanedLocalProducts.forEach(p => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [cleanedLocalProducts]);

  // Helper to compute effective stock of a product (supporting variants)
  const getEffectiveStock = (p: any): number => {
    let vars: any[] = [];
    if (p?.variants) {
      if (typeof p.variants === 'string') {
        try { vars = JSON.parse(p.variants); } catch (e) { vars = []; }
      } else if (Array.isArray(p.variants)) {
        vars = p.variants;
      }
    }
    if (vars.length > 0) {
      return vars.reduce((sum, v) => sum + (Number(v.stock_quantity ?? v.stock ?? 0) || 0), 0);
    }
    return Number(p?.stock_quantity ?? p?.stock ?? 0) || 0;
  };

  // Helper to check if a product has a high-price / price-limit alert
  const isProductPriceError = (p: any, mpKey: MarketplaceKey): boolean => {
    const err = getProductError(p, mpKey);
    if (err && /yüksek fiyat|fiyat limiti|fahiş|high pricing|tavan fiyat|aralığın dışında|invalid_price/i.test(err)) {
      return true;
    }
    const priceVal = parseFloat(p.price || 0);
    const stockVal = parseInt(p.stock_quantity ?? 0, 10);
    if (priceVal <= 0 || stockVal <= 0) return false;
    if (mpKey !== 'all' && isProductActive(p, mpKey)) return false;

    let mpData = p.marketplace_data;
    if (typeof mpData === 'string') {
      try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
    }
    if (mpKey === 'all') {
      const amzAlert = !isProductActive(p, 'amazon') && (mpData?.amazon?.priceAlert === true || mpData?.amazon?.errorType === 'HIGH_PRICE');
      const hbAlert = !isProductActive(p, 'hepsiburada') && (mpData?.hepsiburada?.priceAlert === true || mpData?.hepsiburada?.errorType === 'HIGH_PRICE');
      return Boolean(amzAlert || hbAlert);
    }
    return Boolean(mpData?.[mpKey]?.priceAlert === true || mpData?.[mpKey]?.errorType === 'HIGH_PRICE');
  };

  // Global counts for metrics
  const metrics = useMemo<MarketplaceMetrics>(() => {
    const total = cleanedLocalProducts.length;
    let active = 0;
    let priceErrors = 0;
    let errors = 0;
    let pending = 0;
    let inactive = 0;

    cleanedLocalProducts.forEach(p => {
      if (isProductActive(p, selectedMarketplace)) {
        active++;
      } else {
        const isPriceErr = isProductPriceError(p, selectedMarketplace);
        const hasErr = Boolean(getProductError(p, selectedMarketplace));
        if (isPriceErr) {
          priceErrors++;
        }
        if (hasErr || isPriceErr) {
          errors++;
        } else if (isProductPending(p, selectedMarketplace)) {
          pending++;
        } else if (getEffectiveStock(p) > 0) {
          inactive++;
        }
      }
    });

    return { total, active, priceErrors, errors, pending, inactive };
  }, [cleanedLocalProducts, selectedMarketplace]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return cleanedLocalProducts.filter(p => {
      if (searchTerm.trim() && !matchProductSearch(p, searchTerm)) {
        return false;
      }

      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      const active = isProductActive(p, selectedMarketplace);
      const priceErr = isProductPriceError(p, selectedMarketplace);
      const error = getProductError(p, selectedMarketplace);
      const pending = isProductPending(p, selectedMarketplace);

      if (selectedStatus === 'active') {
        return active;
      }
      if (selectedStatus === 'pending') {
        return pending && !active;
      }
      if (selectedStatus === 'price_error') {
        return priceErr && !active;
      }
      if (selectedStatus === 'error') {
        return (Boolean(error) || priceErr) && !active;
      }
      if (selectedStatus === 'inactive') {
        return !active && !error && !priceErr && !pending && getEffectiveStock(p) > 0;
      }

      return true;
    });
  }, [cleanedLocalProducts, selectedMarketplace, selectedStatus, searchTerm, selectedCategory]);

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedBarcode(text);
    toast.success(isTr ? "Barkod kopyalandı" : "Barcode copied");
    setTimeout(() => setCopiedBarcode(null), 2000);
  };

  const handlePublishSingle = async (product: any, mpKey: MarketplaceKey) => {
    if (publishingId === product.id) return;
    if (Number(product.stock_quantity || product.stock || 0) <= 0) {
      toast.error(isTr ? `"${product.name}" ürününün stoğu 0 olduğu için pazaryerinde satışa açılamaz! Lütfen önce ürün stoğunu girin.` : "Product stock is 0 and cannot be published!");
      return;
    }
    if (!product.barcode || !String(product.barcode).trim()) {
      toast.error(isTr ? `"${product.name}" ürününün barkodu eksik!` : "Product barcode is missing!");
      return;
    }

    try {
      setPublishingId(product.id);
      const targetMp = mpKey === 'all' ? 'hepsiburada' : mpKey;

      if (targetMp === 'hepsiburada') {
        const res = await api.publishHepsiburadaProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          const isLive = Boolean(res.data?.isLive ?? (res.data?.status === 'ACTIVE' || Boolean(res.data?.hepsiburadaSku)));
          const toastMsg = res.data?.message || (isLive 
            ? (isTr ? `"${product.name}" Hepsiburada kataloğunda eşleşti ve satışa açıldı!` : "Published to Hepsiburada!")
            : (isTr ? `"${product.name}" Hepsiburada'ya iletildi. Katalog ve barkod incelemesi başlatıldı (Onay Bekliyor).` : "Submitted to HB catalog review."));
          
          if (isLive) {
            toast.success(toastMsg);
          } else {
            toast.info(toastMsg, { duration: 5000 });
          }

          const returnedSku = res.data?.hepsiburadaSku || res?.hepsiburadaSku;
          const returnedMpData = res.data?.marketplace_data || res?.marketplace_data;
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { 
                ...item, 
                is_hepsiburada_active: isLive, 
                hepsiburada_last_error: null, 
                hepsiburada_last_sync: new Date().toISOString(),
                hepsiburada_sku: returnedSku || (isLive ? item.hepsiburada_sku : null),
                marketplace_data: returnedMpData || item.marketplace_data
              };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          const errMsg = res?.data?.error || res?.error || (isTr ? "Aktarım başarısız oldu." : "Publish failed.");
          toast.error(errMsg);
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_hepsiburada_active: false, hepsiburada_last_error: errMsg, hepsiburada_last_sync: new Date().toISOString() };
            }
            return item;
          }));
        }
      } else if (targetMp === 'trendyol') {
        const res = await api.publishTrendyolProduct(product.id, currentStoreId);
        const data = res?.data || res;
        if (data && data.success) {
          if (data.isLive) {
            toast.success(isTr ? `"${product.name}" Trendyol V2 kataloğuna onaylandı (Satışta)!` : "Published to Trendyol (Live)!");
            setLocalProducts(prev => prev.map(item => {
              if (item.id === product.id) {
                return { ...item, is_trendyol_active: true, trendyol_last_error: null, trendyol_last_sync: new Date().toISOString() };
              }
              return item;
            }));
          } else {
            toast.info(data.message || (isTr ? `"${product.name}" Trendyol V2 sistemine iletildi. Katalog doğrulama kuyruğunda inceleniyor.` : "Submitted to Trendyol V2, pending catalog review."));
            setLocalProducts(prev => prev.map(item => {
              if (item.id === product.id) {
                return { ...item, is_trendyol_active: false, trendyol_last_error: "Trendyol katalog incelemesinde", trendyol_last_sync: new Date().toISOString() };
              }
              return item;
            }));
          }
          if (onRefresh) onRefresh();
        } else {
          const errMsg = data?.error || res?.error || "Aktarım başarısız.";
          toast.error(errMsg);
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_trendyol_active: false, trendyol_last_error: errMsg, trendyol_last_sync: new Date().toISOString() };
            }
            return item;
          }));
        }
      } else if (targetMp === 'n11') {
        const res = await api.publishN11Product(product.id, currentStoreId);
        const data = (res as any)?.data ?? res;
        if (data && data.success) {
          const isLive = Boolean(data.isLive ?? true);
          if (isLive) {
            toast.success(data.message || (isTr ? `"${product.name}" N11'de canlı satışa açıldı ve fiyat/stok senkronize edildi!` : "Published to N11!"));
          } else {
            toast.info(data.message || (isTr ? `"${product.name}" N11 sistemine iletildi ve katalog onay kuyruğuna (InApproval) alındı.` : "Submitted to N11 catalog review."), { duration: 5000 });
          }
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return {
                ...item,
                is_n11_active: isLive,
                n11_id: data.n11ProductId || item.n11_id,
                n11_last_error: null,
                n11_last_sync: new Date().toISOString(),
                marketplace_data: {
                  ...((typeof item.marketplace_data === 'object' ? item.marketplace_data : {}) || {}),
                  n11: {
                    ...(((typeof item.marketplace_data === 'object' ? item.marketplace_data : {}) as any)?.n11 || {}),
                    status: isLive ? 'ACTIVE' : 'PENDING',
                    rawStatus: data.n11Status || (isLive ? 'Active' : 'InApproval'),
                    approvalStatus: isLive ? '1' : '5',
                    n11ProductId: data.n11ProductId || item.n11_id,
                    productUrl: data.productUrl || null
                  }
                }
              };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          const errMsg = data?.error || res?.error || "Aktarım başarısız.";
          toast.error(errMsg);
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_n11_active: false, n11_last_error: errMsg, n11_last_sync: new Date().toISOString() };
            }
            return item;
          }));
        }
      } else if (targetMp === 'amazon') {
        const cleanAsin = product.amazon_asin && String(product.amazon_asin).trim().toLowerCase() !== 'null' && !String(product.amazon_asin).startsWith('http')
          ? String(product.amazon_asin).trim().toUpperCase()
          : null;
        if (!cleanAsin || cleanAsin.length < 9) {
          toast.error(isTr 
            ? `"${product.name}" ürününün Amazon ASIN kodu tanımlı değildir. Amazon'da bir ürünün ASIN olmadan satışta olması teknik olarak imkansızdır. Lütfen önce ürün kartından geçerli bir ASIN (örn: B0...) giriniz.`
            : "Amazon ASIN code is missing. Cannot publish without ASIN!");
          setPublishingId(null);
          return;
        }

        try {
          const res = await api.publishAmazonProduct(product.id, currentStoreId);
          if (res && (res.data?.success || res?.success)) {
            toast.success(isTr ? `"${product.name}" Amazon TR'ye gönderildi (Satışta)!` : "Published to Amazon TR!");
            setLocalProducts(prev => prev.map(item => {
              if (item.id === product.id) {
                return { ...item, is_amazon_active: true, amazon_last_error: null, amazon_last_sync: new Date().toISOString() };
              }
              return item;
            }));
          } else {
            const errMsg = res?.data?.error || res?.error || "Amazon TR aktarımı başarısız.";
            toast.error(errMsg);
            setLocalProducts(prev => prev.map(item => {
              if (item.id === product.id) {
                return { ...item, is_amazon_active: false, amazon_last_error: errMsg, amazon_last_sync: new Date().toISOString() };
              }
              return item;
            }));
          }
        } catch (err: any) {
          const errMsg = err.message || "Amazon TR aktarımı başarısız.";
          toast.error(errMsg);
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_amazon_active: false, amazon_last_error: errMsg, amazon_last_sync: new Date().toISOString() };
            }
            return item;
          }));
        }
        if (onRefresh) onRefresh();
      } else if (targetMp === 'pazarama') {
        const res = await api.publishPazaramaProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" Pazarama'ya aktarıldı (Satışta)!` : "Published to Pazarama!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_pazarama_active: true, pazarama_last_error: null, pazarama_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          const errMsg = res?.error || "Aktarım başarısız.";
          toast.error(errMsg);
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_pazarama_active: false, pazarama_last_error: errMsg, pazarama_last_sync: new Date().toISOString() };
            }
            return item;
          }));
        }
      }
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || (isTr ? "Aktarım hatası" : "Publish error"));
    } finally {
      setPublishingId(null);
    }
  };

  const handleBulkPublishSelected = async () => {
    if (selectedIds.length === 0) return;
    const eligibleProducts = localProducts.filter(p => selectedIds.includes(p.id) && Number(p.stock_quantity || p.stock || 0) > 0);
    if (eligibleProducts.length === 0) {
      toast.error(isTr ? "Seçilen ürünlerin tamamının stoğu 0 olduğu için pazaryerinde satışa açılamaz!" : "All selected products have 0 stock!");
      return;
    }
    const eligibleIds = eligibleProducts.map(p => p.id);
    try {
      setIsBulkPublishing(true);
      const targetMp = selectedMarketplace === 'all' ? 'hepsiburada' : selectedMarketplace;
      const mpConfig = MARKETPLACES.find(m => m.key === targetMp) || MARKETPLACES[0];

      if (targetMp === 'hepsiburada') {
        const res = await api.bulkPublishHepsiburadaProducts(eligibleIds, currentStoreId);
        const msg = res?.data?.message || (
          isTr 
            ? `Hepsiburada'ya ${res?.data?.syncedCount || eligibleIds.length} ürün iletildi (Katalog incelemesi başlatıldı)!` 
            : `Sent ${res?.data?.syncedCount || eligibleIds.length} products to Hepsiburada!`
        );
        toast.success(msg, { duration: 6000 });
        if (onRefresh) onRefresh();
      } else if (targetMp === 'trendyol') {
        const res: any = await api.bulkPublishTrendyolProducts(eligibleIds, currentStoreId);
        const data = res?.data || res;
        const msg = data?.message || (
          isTr
            ? `Trendyol'a ${data?.successCount || eligibleIds.length} ürün iletildi (Katalog incelemesi başlatıldı)!`
            : `Sent ${data?.successCount || eligibleIds.length} products to Trendyol!`
        );
        toast.success(msg, { duration: 6000 });
        if (onRefresh) onRefresh();
      } else {
        let count = 0;
        for (const id of eligibleIds) {
          const prod = localProducts.find(p => p.id === id);
          if (prod) {
            await handlePublishSingle(prod, targetMp);
            count++;
          }
        }
        toast.success(isTr ? `Seçilen ${count} ürün ${mpConfig.name}'a aktarıldı!` : `Published ${count} products to ${mpConfig.name}!`);
      }
      setSelectedIds([]);
      if (onRefresh) onRefresh();
    } catch (e: any) {
      toast.error(e.response?.data?.error || (isTr ? "Toplu aktarım hatası" : "Bulk publish error"));
    } finally {
      setIsBulkPublishing(false);
    }
  };

  const handleAutoRepairTrendyolFailed = async () => {
    try {
      setIsAutoRepairingTy(true);
      const res: any = await api.autoRepairTrendyolFailed(currentStoreId);
      const data = res?.data || res;
      if (data && data.success) {
        toast.success(data.message || (isTr ? `${data.count || 0} hatalı ürün onarıldı ve Trendyol'a iletildi!` : "Auto-repaired failed products!"), { duration: 7000 });
        if (onRefresh) onRefresh();
      } else {
        toast.error(data?.error || (isTr ? "Otomatik onarım başarısız." : "Auto-repair failed."));
      }
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || (isTr ? "Onarım hatası" : "Auto-repair error"));
    } finally {
      setIsAutoRepairingTy(false);
    }
  };

  const handleReviseHbImagesSingle = async (product: any) => {
    if (revisingImagesId === product.id) return;
    try {
      setRevisingImagesId(product.id);
      const res = await api.reviseHepsiburadaCatalog([product.id], currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data?.isMatchedCatalogLock || data?.warning) {
        toast.warning(data?.message || (isTr ? "Hepsiburada katalog revizyon uyarısı döndü." : "Hepsiburada revision warning."), { duration: 8000 });
      } else if (data?.success) {
        toast.success(data?.message || (isTr ? `"${product.name}" görselleri Hepsiburada kataloğuna iletildi!` : "Images revised on Hepsiburada!"), { duration: 6000 });
      } else {
        toast.error(data?.error || data?.message || (isTr ? "Görsel revizyonu başarısız." : "Image revision failed."));
      }
      if (onRefresh) onRefresh();
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || (isTr ? "Hepsiburada görsel revizyonu hatası" : "HB image revision error"));
    } finally {
      setRevisingImagesId(null);
    }
  };

  const handleBulkReviseHbImages = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsRevisingHbImages(true);
      const res = await api.reviseHepsiburadaCatalog(selectedIds, currentStoreId);
      const data = (res as any)?.data ?? res;
      if (data?.isMatchedCatalogLock || data?.warning) {
        toast.warning(data?.message || (isTr ? "Hepsiburada katalog revizyon uyarısı döndü." : "HB catalog revision warning."), { duration: 8000 });
      } else if (data?.success) {
        toast.success(data?.message || (isTr ? `Seçilen ${selectedIds.length} ürünün çoklu görselleri Hepsiburada'ya gönderildi!` : "Bulk image revision submitted!"), { duration: 6000 });
      } else {
        toast.error(data?.error || data?.message || (isTr ? "Toplu görsel revizyonu başarısız." : "Bulk image revision failed."));
      }
      setSelectedIds([]);
      if (onRefresh) onRefresh();
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || (isTr ? "Toplu görsel revizyonu hatası" : "Bulk image revision error"));
    } finally {
      setIsRevisingHbImages(false);
    }
  };

  const handleUnpublishSingle = async (product: any, mpKey: MarketplaceKey) => {
    if (publishingId === product.id) return;
    try {
      setPublishingId(product.id);
      const targetMp = mpKey === 'all' ? 'hepsiburada' : mpKey;

      if (targetMp === 'hepsiburada') {
        const res = await api.unpublishHepsiburadaProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" Hepsiburada'da yayından kaldırıldı (satışa kapatıldı)!` : "Unpublished from Hepsiburada!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_hepsiburada_active: false, hepsiburada_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          toast.error(res?.data?.error || res?.error || (isTr ? "Yayından kaldırma başarısız." : "Unpublish failed."));
        }
      } else if (targetMp === 'trendyol') {
        const res = await api.unpublishTrendyolProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" Trendyol'da yayından kaldırıldı!` : "Unpublished from Trendyol!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_trendyol_active: false, trendyol_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          toast.error(res?.error || "İşlem başarısız.");
        }
      } else if (targetMp === 'n11') {
        const res = await api.unpublishN11Product(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" N11'de yayından kaldırıldı!` : "Unpublished from N11!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_n11_active: false, n11_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          toast.error(res?.error || "İşlem başarısız.");
        }
      } else if (targetMp === 'amazon') {
        const res = await api.unpublishAmazonProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" Amazon TR'de satışa kapatıldı!` : "Unpublished from Amazon TR!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_amazon_active: false, amazon_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          toast.error(res?.error || res?.data?.error || "Amazon yayından kaldırma başarısız.");
        }
      } else if (targetMp === 'pazarama') {
        const res = await api.unpublishPazaramaProduct(product.id, currentStoreId);
        if (res && (res.data?.success || res?.success)) {
          toast.success(isTr ? `"${product.name}" Pazarama'da yayından kaldırıldı!` : "Unpublished from Pazarama!");
          setLocalProducts(prev => prev.map(item => {
            if (item.id === product.id) {
              return { ...item, is_pazarama_active: false, pazarama_last_sync: new Date().toISOString() };
            }
            return item;
          }));
          if (onRefresh) onRefresh();
        } else {
          toast.error(res?.error || "İşlem başarısız.");
        }
      }
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || (isTr ? "Yayından kaldırma hatası" : "Unpublish error"));
    } finally {
      setPublishingId(null);
    }
  };

  const handleBulkUnpublishSelected = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsBulkPublishing(true);
      const targetMp = selectedMarketplace === 'all' ? 'hepsiburada' : selectedMarketplace;
      const mpConfig = MARKETPLACES.find(m => m.key === targetMp) || MARKETPLACES[0];

      if (targetMp === 'hepsiburada') {
        const res = await api.bulkUnpublishHepsiburadaProducts(selectedIds, currentStoreId);
        toast.success(
          isTr 
            ? `Hepsiburada'da ${res.data?.unpublishedCount || selectedIds.length} ürün yayından kaldırıldı!` 
            : `Unpublished ${res.data?.unpublishedCount || selectedIds.length} products from Hepsiburada!`
        );
        setLocalProducts(prev => prev.map(item => {
          if (selectedIds.includes(item.id)) {
            return { ...item, is_hepsiburada_active: false, hepsiburada_last_sync: new Date().toISOString() };
          }
          return item;
        }));
      } else if (targetMp === 'amazon') {
        const res = await api.bulkUnpublishAmazonProducts(selectedIds, currentStoreId);
        toast.success(
          isTr 
            ? `Amazon TR'de ${res.data?.count || selectedIds.length} ürün satışa kapatıldı!` 
            : `Unpublished ${res.data?.count || selectedIds.length} products from Amazon TR!`
        );
        setLocalProducts(prev => prev.map(item => {
          if (selectedIds.includes(item.id)) {
            return { ...item, is_amazon_active: false, amazon_last_sync: new Date().toISOString() };
          }
          return item;
        }));
      } else {
        let count = 0;
        for (const id of selectedIds) {
          const prod = localProducts.find(p => p.id === id);
          if (prod) {
            await handleUnpublishSingle(prod, targetMp);
            count++;
          }
        }
        toast.success(isTr ? `Seçilen ${count} ürün ${mpConfig.name}'da yayından kaldırıldı!` : `Unpublished ${count} products from ${mpConfig.name}!`);
      }
      setSelectedIds([]);
      if (onRefresh) onRefresh();
    } catch (e: any) {
      toast.error(e.response?.data?.error || (isTr ? "Toplu yayından kaldırma hatası" : "Bulk unpublish error"));
    } finally {
      setIsBulkPublishing(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map(p => p.id));
    }
  };

  if (!isOpen) return null;

  const currentMpConfig = MARKETPLACES.find(m => m.key === selectedMarketplace);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs overflow-hidden">
      <div 
        className="relative w-full max-w-6xl h-[94dvh] max-h-[94dvh] sm:h-auto sm:max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Marketplace Tabs & Direct Merchant Portal Links */}
        <MarketplaceListingsHeader
          isTr={isTr}
          selectedMarketplace={selectedMarketplace}
          setSelectedMarketplace={handleSelectMarketplace}
          currentMpConfig={currentMpConfig}
          onOpenCategoryMapping={() => setShowCategoryMappingModal(true)}
          onRefresh={onRefresh}
          onClose={handleClose}
        />

        {/* Toolbar & Search Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-3">
          <MarketplaceSearchBar
            isTr={isTr}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            categories={categories}
          />

          <MarketplaceMetricsBar
            isTr={isTr}
            selectedMarketplace={selectedMarketplace}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            metrics={metrics}
            selectedIds={selectedIds}
            isMatchingListings={isMatchingListings}
            isCheckingBulkPending={isCheckingBulkPending}
            isSyncingOrders={isSyncingOrders}
            isBulkPublishing={isBulkPublishing}
            isRevisingHbImages={isRevisingHbImages}
            onMatchListings={handleMatchListings}
            onCheckBulkPending={handleCheckBulkPendingStatus}
            onSyncOrders={handleSyncHepsiburadaOrders}
            onSyncAmazon={() => handleMatchAmazonListings(true)}
            onBulkPublish={handleBulkPublishSelected}
            onBulkUnpublish={handleBulkUnpublishSelected}
            onBulkReviseHbImages={handleBulkReviseHbImages}
            onAutoRepairTrendyol={handleAutoRepairTrendyolFailed}
            isAutoRepairingTrendyol={isAutoRepairingTy}
          />
        </div>

        {/* Modal Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <MarketplaceBanners
            isTr={isTr}
            matchResult={matchResult}
            onClearMatchResult={() => setMatchResult(null)}
            selectedStatus={selectedStatus}
            isCheckingBulkPending={isCheckingBulkPending}
            onCheckBulkPending={handleCheckBulkPendingStatus}
          />

          <MarketplaceListingsTable
            products={filteredProducts}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleSelectAll={toggleSelectAll}
            selectedMarketplace={selectedMarketplace}
            storeBranding={storeBranding}
            isTr={isTr}
            copiedBarcode={copiedBarcode}
            onCopyBarcode={copyToClipboard}
            onCheckHbStatus={handleCheckHbStatus}
            onCheckTyStatus={handleCheckTyStatus}
            checkingStatusId={checkingStatusId}
            publishingId={publishingId}
            revisingImagesId={revisingImagesId}
            onPublishSingle={handlePublishSingle}
            onUnpublishSingle={handleUnpublishSingle}
            onReviseHbImagesSingle={handleReviseHbImagesSingle}
            onEditProduct={onEditProduct}
            isProductActive={isProductActive}
            isProductPending={isProductPending}
            getProductError={getProductError}
          />
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>
              {isTr ? "Gösterilen Ürün Sayısı:" : "Showing Products:"} <strong className="text-slate-900 dark:text-slate-100">{filteredProducts.length}</strong> / {localProducts.length}
            </span>
            {metrics.active > 0 && (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                • {metrics.active} {isTr ? "ilan satışta aktif" : "active listings"}
              </span>
            )}
            {metrics.errors > 0 && (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                • {metrics.errors} {isTr ? "ürün düzeltme bekliyor" : "require attention"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleClose(); }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all text-xs cursor-pointer"
            >
              {isTr ? "Kapat" : "Close"}
            </button>
          </div>
        </div>
      </div>

      {/* Global Marketplace Category & Specification Mapping Modal */}
      {showCategoryMappingModal && (
        <MarketplaceCategoryMappingModal
          isOpen={showCategoryMappingModal}
          onClose={() => setShowCategoryMappingModal(false)}
          branding={storeBranding || {}}
          onBrandingChange={(key, val) => {
            if (storeBranding) storeBranding[key] = val;
            if (onBrandingChange) onBrandingChange(key, val);
          }}
          products={products}
          currentStoreId={currentStoreId}
          initialMarketplace={selectedMarketplace === 'all' ? 'hepsiburada' : (selectedMarketplace as any)}
          onRefresh={onRefresh}
        />
      )}
    </div>
  );
};
export default MarketplaceListingsModal;
