import React, { useState, useMemo, useEffect, useRef } from "react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { translations } from "@/translations";
import { useTableManager } from "@/hooks/useTableManager";
import {
  BOOKSTORE_BADGES,
  extractProductLabels,
  hasBookstoreBadge,
  toggleBookstoreBadgeData,
} from "@/data/bookstoreBadges";
import { resolveDomainId } from "@/utils/sectorCapability";
import { getMarketplaceListingUrl } from "@/utils/marketplaceUrls";

// Vertical Slices
import {
  ProductsTabProps,
  DigitalMenuFilterType,
  HorecaItemTypeFilter,
  MarketplaceFilterType,
  MarketplaceModalTab,
  MarketplaceModalStatus,
  ShowcaseFilterType,
} from "./products/types";
import { ProductsHeaderActions } from "./products/ProductsHeaderActions";
import { ProductsFilterToolbar } from "./products/ProductsFilterToolbar";
import { ProductsTable } from "./products/ProductsTable";
import { ProductsModalsContainer } from "./products/ProductsModalsContainer";
import { ProductsBulkSelectionBar } from "./products/ProductsBulkSelectionBar";
import { ProductsBulkCategoryModal } from "./products/ProductsBulkCategoryModal";
import {
  calculateProfitMargin,
  hasProductVariants,
  getIsBestseller,
  isHepsiburadaPending,
  resolveConnectedMarketplaces,
  parseOperatorCategoryTree,
  computeStoreStockCounts,
  computeMarketplaceCounts,
  filterProductsList,
  isProductLiveOnDigitalMenu,
} from "./products/productsHelpers";
import CategoriesTab from "./CategoriesTab";

export const ProductsTab: React.FC<ProductsTabProps> = ({
  products,
  loading,
  productsError,
  isViewer,
  onBulkDelete,
  onBulkWebSale,
  onBulkCategoryAssign,
  onEdit,
  onOpenPlacement,
  onAddNew,
  onImport,
  onDelete,
  onExportReport,
  onApplyTaxRule,
  onBulkRename,
  branding,
  setBranding,
  showStoreName,
  currentStoreId,
  includeBranches,
  branches,
  setIncludeBranches,
  isCafeRestaurant,
  onRefresh,
}) => {
  const { lang } = useLanguage();
  const t = translations[lang]?.dashboard || translations.tr.dashboard;

  // Primary filtering and pagination state
  const categoryStorageKey = `productsTabCategory_${currentStoreId || "default"}`;
  const [localSearch, setLocalSearch] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return (
        localStorage.getItem(categoryStorageKey) ||
        localStorage.getItem("productsTabCategory") ||
        "all"
      );
    }
    return "all";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(categoryStorageKey);
    if (saved !== null) {
      setSelectedCategory(saved || "all");
    } else if (currentStoreId) {
      setSelectedCategory("all");
    }
  }, [categoryStorageKey, currentStoreId]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(categoryStorageKey, selectedCategory || "all");
    }
  }, [selectedCategory, categoryStorageKey]);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const zeroStockExplicitRef = useRef<boolean>(
    typeof window !== "undefined" ? localStorage.getItem("products_include_zero_stock") !== null : false
  );
  const [includeZeroStock, setIncludeZeroStockState] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("products_include_zero_stock");
      if (saved !== null) return saved === "true";
    }
    return false;
  });

  const setIncludeZeroStock = (val: boolean) => {
    zeroStockExplicitRef.current = true;
    setIncludeZeroStockState(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("products_include_zero_stock", String(val));
    }
  };
  const [page, setPage] = useState(1);
  const itemsPerPage = 25;
  const [isFixingNames, setIsFixingNames] = useState(false);

  // Debounce search state update to prevent jank when typing
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 250);
    return () => clearTimeout(handler);
  }, [localSearch]);

  // Dropdowns and popovers
  const [openActionMenuId, setOpenActionMenuId] = useState<number | null>(null);
  const [badgePopoverProductId, setBadgePopoverProductId] = useState<number | null>(null);
  const [highlightedProductId, setHighlightedProductId] = useState<number | null>(null);
  const [optimisticBadges, setOptimisticBadges] = useState<Record<number, string[]>>({});

  // Marketplaces & showcase filtering & modal state
  const [marketplaceFilter, setMarketplaceFilter] = useState<MarketplaceFilterType>("all");
  const [digitalMenuFilter, setDigitalMenuFilter] = useState<DigitalMenuFilterType>("all");
  const [showcaseFilter, setShowcaseFilter] = useState<ShowcaseFilterType>("all");
  const [horecaTypeFilter, setHorecaTypeFilter] = useState<HorecaItemTypeFilter>("all");
  const [driveConnected, setDriveConnected] = useState<boolean>(false);
  const [isBackupLoading, setIsBackupLoading] = useState<boolean>(false);
  const [isBulkVitrinLoading, setIsBulkVitrinLoading] = useState<boolean>(false);
  const [isBulkTypeLoading, setIsBulkTypeLoading] = useState<boolean>(false);

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [recipeProduct, setRecipeProduct] = useState<any>(null);
  const [sharingProduct, setSharingProduct] = useState<any>(null);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [isEanModalOpen, setIsEanModalOpen] = useState(false);
  const [isAiMenuModalOpen, setIsAiMenuModalOpen] = useState(false);
  const [showBulkPublishModal, setShowBulkPublishModal] = useState(false);
  const [showXRayModal, setShowXRayModal] = useState(false);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);
  const [bulkCatInput, setBulkCatInput] = useState("");
  const [bulkSubCatInput, setBulkSubCatInput] = useState("");
  const [bulkCatSubmitting, setBulkCatSubmitting] = useState(false);
  const [showMarketplaceListingsModal, setShowMarketplaceListingsModal] = useState(() => {
    if (typeof window === "undefined") return false;
    const url = new URL(window.location.href);
    return (
      url.searchParams.get("marketplaceModal") === "true" ||
      localStorage.getItem("showMarketplaceListingsModal") === "true"
    );
  });
  const [marketplaceModalTab, setMarketplaceModalTab] = useState<MarketplaceModalTab>(() => {
    if (typeof window === "undefined") return "all";
    const url = new URL(window.location.href);
    return (
      (url.searchParams.get("mpTab") as any) ||
      (localStorage.getItem("marketplaceModalTab") as any) ||
      "all"
    );
  });
  const [marketplaceModalStatus, setMarketplaceModalStatus] = useState<MarketplaceModalStatus>(() => {
    if (typeof window === "undefined") return "all";
    const url = new URL(window.location.href);
    return (
      (url.searchParams.get("mpStatus") as any) ||
      (localStorage.getItem("marketplaceModalStatus") as any) ||
      "all"
    );
  });

  useEffect(() => {
    const handleReopen = () => {
      setShowMarketplaceListingsModal(true);
    };
    window.addEventListener("reopenMarketplaceModal", handleReopen);
    return () => window.removeEventListener("reopenMarketplaceModal", handleReopen);
  }, []);

  // Sector and Store Category Detection via SSOT Domain Resolver
  const domainId = resolveDomainId(branding);
  const isCafe = domainId === "HORECA" || domainId === "HOTEL" || isCafeRestaurant;
  const isPortfolio = domainId === "REAL_ESTATE" || domainId === "AUTOMOTIVE";
  const isBookstore = domainId === "BOOKSTORE";
  const isShopLp = domainId === "RETAIL" || domainId === "BOOKSTORE";
  const hasShowcaseVisibility = isShopLp || isCafe;

  // Table Manager for responsive columns & metadata display modes
  const tableManager = useTableManager({
    tableKey: "products-table",
    defaultMetadataMode: "inline",
    columns: [
      { id: "barcode", label: t.barcode, defaultVisible: true, required: false },
      { id: "image", label: lang === "tr" ? "Görsel" : "Image", defaultVisible: true, required: false },
      { id: "name", label: t.productName, defaultVisible: true, required: true },
      { id: "category", label: t.category, defaultVisible: true, required: false },
      { id: "branch", label: t.branch, defaultVisible: !!showStoreName, required: false },
      { id: "price", label: t.price, defaultVisible: true, required: true },
      { id: "cost", label: t.cost, defaultVisible: true, required: false },
      { id: "stock", label: t.stock, defaultVisible: true, required: true },
      { id: "actions", label: t.actions, defaultVisible: true, required: true },
    ],
  });

  // Google Drive connection status
  useEffect(() => {
    api
      .getGoogleDriveSettings()
      .then((res) => setDriveConnected(!!res?.connected))
      .catch(() => setDriveConnected(false));
  }, []);

  // Global click listeners for dropdowns/popovers
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".action-menu-trigger") && !target.closest(".action-menu-dropdown")) {
        setOpenActionMenuId(null);
      }
      if (!target.closest(".book-badge-popover")) {
        setBadgePopoverProductId(null);
      }
    };
    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  // Hash-based smooth scroll & highlight for incoming routes
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.startsWith("#product-row-")) {
      const productIdStr = hash.replace("#product-row-", "");
      const pId = parseInt(productIdStr, 10);
      if (!isNaN(pId)) {
        setHighlightedProductId(pId);
        setTimeout(() => {
          const el = document.getElementById(`product-row-${pId}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 300);
        const timer = setTimeout(() => {
          setHighlightedProductId(null);
        }, 3500);
        return () => clearTimeout(timer);
      }
    }
  }, [products]);

  // Bookstore showcase badges handlers
  const getProductBadgesLocal = (p: any): string[] => {
    if (optimisticBadges[p.id] !== undefined) {
      return optimisticBadges[p.id];
    }
    return extractProductLabels(p);
  };

  const hasProductBadgeLocal = (p: any, badgeId: string): boolean => {
    if (optimisticBadges[p.id] !== undefined) {
      return optimisticBadges[p.id].some((b) => b.toLowerCase() === badgeId.toLowerCase());
    }
    return hasBookstoreBadge(p, badgeId);
  };

  const handleToggleBookBadge = async (e: React.MouseEvent, p: any, badgeId: string) => {
    e.stopPropagation();
    const current = getProductBadgesLocal(p);
    const exists = current.some((b) => b.toLowerCase() === badgeId.toLowerCase());
    const updated = exists
      ? current.filter((b) => b.toLowerCase() !== badgeId.toLowerCase())
      : [...current, badgeId];

    setOptimisticBadges((prev) => ({ ...prev, [p.id]: updated }));

    try {
      const updatedFields = toggleBookstoreBadgeData(p, badgeId);
      await api.updateProduct(p.id, {
        labels: JSON.stringify(updatedFields.labels || []),
        is_bestseller: updatedFields.is_bestseller ?? p.is_bestseller,
        is_weekly_pick: updatedFields.is_weekly_pick ?? p.is_weekly_pick,
        sector_data: JSON.stringify(updatedFields.sector_data || {}),
      });
      const badgeDef = BOOKSTORE_BADGES.find((b) => b.id === badgeId);
      const badgeName = badgeDef ? (lang === "tr" ? badgeDef.labelTr : badgeDef.labelEn) : badgeId;
      if (exists) {
        toast.info(lang === "tr" ? `"${badgeName}" rozeti kaldırıldı.` : `"${badgeName}" badge removed.`);
      } else {
        toast.success(lang === "tr" ? `"${badgeName}" rozeti eklendi!` : `"${badgeName}" badge added!`);
      }
      if (onRefresh) onRefresh();
    } catch {
      toast.error(lang === "tr" ? "Rozet güncellenirken hata oluştu" : "Failed to update badge");
      setOptimisticBadges((prev) => {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      });
    }
  };

  // Sync names from invoices
  const handleSyncNamesFromInvoices = async () => {
    setIsFixingNames(true);
    const toastId = toast.loading(
      lang === "tr"
        ? "Faturalardaki orijinal ürün isimleri taranıyor..."
        : "Syncing original product names from invoices..."
    );
    try {
      const invoices = await api.getPurchaseInvoices(currentStoreId);
      const purchases = Array.isArray(invoices) ? invoices : invoices?.invoices || [];
      const barcodeToNameMap: Record<string, string> = {};

      purchases.forEach((inv: any) => {
        let items: any[] = [];
        if (typeof inv.items === "string") {
          try {
            items = JSON.parse(inv.items);
          } catch {
            items = [];
          }
        } else if (Array.isArray(inv.items)) {
          items = inv.items;
        }
        items.forEach((item: any) => {
          const barcode = String(item.barcode || item.product_barcode || "").trim();
          const name = String(item.product_name || item.name || "").trim();
          if (barcode && barcode.length >= 4 && name && name.length >= 3) {
            barcodeToNameMap[barcode] = name;
          }
        });
      });

      const renames: { id: number; name: string }[] = [];
      products.forEach((p: any) => {
        const b = String(p.barcode || "").trim();
        if (b && barcodeToNameMap[b]) {
          const originalName = barcodeToNameMap[b];
          if (p.name !== originalName) {
            renames.push({ id: p.id, name: originalName });
          }
        }
      });

      if (renames.length === 0) {
        toast.info(
          lang === "tr"
            ? "Tüm ürün isimleri zaten faturalarla tam eşleşiyor."
            : "All product names already match invoices.",
          { id: toastId }
        );
      } else if (onBulkRename) {
        await onBulkRename(renames);
        toast.success(
          lang === "tr"
            ? `${renames.length} adet ürün ismi orijinal fatura kayıtlarıyla eşitlendi!`
            : `Synced ${renames.length} product names from invoices!`,
          { id: toastId }
        );
      } else {
        toast.success(
          lang === "tr" ? `${renames.length} ürün adı bulundu.` : `Found ${renames.length} product names.`,
          { id: toastId }
        );
      }
    } catch (err) {
      console.error(err);
      toast.error(
        lang === "tr" ? "İsim eşitleme sırasında bir hata oluştu." : "Error while syncing product names.",
        { id: toastId }
      );
    } finally {
      setIsFixingNames(false);
    }
  };

  // Auto-find images
  const handleAutoFindImages = async ({ id }: { id: number }) => {
    const toastId = toast.loading(lang === "tr" ? "Ürün görseli aranıyor..." : "Finding product image...");
    try {
      const res = await api.autoFindImage({ id }, currentStoreId);
      if (res && res.updated) {
        toast.success(
          lang === "tr" ? "Ürün görseli başarıyla güncellendi!" : "Product image updated successfully!",
          { id: toastId }
        );
        if (onRefresh) onRefresh();
      } else {
        toast.info(lang === "tr" ? "Uygun görsel bulunamadı." : "No suitable image found.", {
          id: toastId,
        });
      }
    } catch {
      toast.error(lang === "tr" ? "Görsel aranırken hata oluştu." : "Failed to find image.", {
        id: toastId,
      });
    }
  };

  const variantProductsCount = useMemo(
    () => products.filter((p) => hasProductVariants(p)).length,
    [products]
  );

  const selectedVariantIds = useMemo(
    () =>
      selectedIds.filter((id) => {
        const prod = products.find((p) => Number(p.id) === Number(id));
        return prod ? hasProductVariants(prod) : false;
      }),
    [selectedIds, products]
  );

  // Bulk convert selected variant products to single products
  const handleBulkClearVariantsSelected = async () => {
    if (selectedVariantIds.length === 0) return;
    const msg =
      lang === "tr"
        ? `Seçili ${selectedVariantIds.length} ürünün varyantları kaldırılıp tekil ürüne dönüştürülecek (fiyat, stok ve barkod korunur). Devam edilsin mi?`
        : `Remove variants from ${selectedVariantIds.length} selected products and convert them to single products?`;
    if (!window.confirm(msg)) return;

    const toastId = toast.loading(lang === "tr" ? "Varyantlar kaldırılıyor..." : "Removing variants...");
    try {
      const res = await api.bulkClearProductVariants(selectedVariantIds, currentStoreId);
      toast.success(
        lang === "tr"
          ? `${res?.updatedCount ?? selectedVariantIds.length} ürün başarıyla tekil ürüne dönüştürüldü!`
          : `Converted ${res?.updatedCount ?? selectedVariantIds.length} products to single products!`,
        { id: toastId }
      );
      setSelectedIds([]);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(
        err?.message || (lang === "tr" ? "Varyantlar kaldırılamadı." : "Failed to remove variants."),
        { id: toastId }
      );
    }
  };

  // Single-row quick convert to single product
  const handleConvertSingleProductToSimple = async (product: any) => {
    if (!product?.id) return;
    const msg =
      lang === "tr"
        ? `"${product.name}" ürününün varyantları kaldırılıp tekil ürüne dönüştürülsün mü? (Fiyat, stok ve barkod korunur)`
        : `Convert "${product.name}" to a single product by removing its variants?`;
    if (!window.confirm(msg)) return;

    const toastId = toast.loading(
      lang === "tr" ? "Tekil ürüne dönüştürülüyor..." : "Converting to single product..."
    );
    try {
      await api.bulkClearProductVariants([Number(product.id)], currentStoreId);
      toast.success(
        lang === "tr" ? "Ürün tekil ürüne dönüştürüldü!" : "Converted to single product!",
        { id: toastId }
      );
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err?.message || (lang === "tr" ? "İşlem başarısız oldu." : "Conversion failed."), {
        id: toastId,
      });
    }
  };

  // Bulk delete selected
  const handleBulkDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    if (
      window.confirm(
        lang === "tr"
          ? `Seçilen ${selectedIds.length} ürünü silmek istediğinize emin misiniz?`
          : `Are you sure you want to delete ${selectedIds.length} selected products?`
      )
    ) {
      if (onBulkDelete) {
        onBulkDelete(selectedIds);
      } else {
        selectedIds.forEach((id) => onDelete(id));
      }
      setSelectedIds([]);
    }
  };

  // Bulk QR Digital Menu Visibility (HoReCaLP / Hotel)
  const handleBulkDigitalMenuSelected = async (isDigitalMenu: boolean) => {
    if (selectedIds.length === 0 || isViewer) return;
    setIsBulkVitrinLoading(true);
    try {
      const res = await api.bulkUpdateDigitalMenu(selectedIds, isDigitalMenu, currentStoreId);
      if (!res || res.error || Number(res.updatedCount || 0) === 0) {
        throw new Error(
          res?.error ||
            (lang === "tr"
              ? "Seçili ürünlerin QR menü durumu güncellenemedi."
              : "Selected products could not be updated.")
        );
      }
      toast.success(
        isDigitalMenu
          ? lang === "tr"
            ? `${selectedIds.length} ürün QR dijital menüde yayınlandı.`
            : `${selectedIds.length} products published on QR menu.`
          : lang === "tr"
          ? `${selectedIds.length} ürün QR dijital menüden gizlendi.`
          : `${selectedIds.length} products hidden from QR menu.`
      );
      if (onRefresh) onRefresh();
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err?.message || (lang === "tr" ? "Güncelleme başarısız oldu." : "Update failed."));
    } finally {
      setIsBulkVitrinLoading(false);
    }
  };

  // Bulk Showcase / Website Visibility ("Web'de Yayınla" Aktif / Pasif)
  const handleBulkWebSaleSelected = async (isWebSale: boolean) => {
    if (selectedIds.length === 0 || isViewer) return;
    setIsBulkVitrinLoading(true);
    try {
      if (onBulkWebSale) {
        await onBulkWebSale(selectedIds, isWebSale);
      } else {
        const res = await api.bulkUpdateWebSale(selectedIds, isWebSale, currentStoreId);
        if (!res || res.error || Number(res.updatedCount || 0) === 0) {
          throw new Error(
            res?.error ||
              (lang === "tr"
                ? "Seçili ürünler güncellenemedi."
                : "Selected products could not be updated.")
          );
        }
        toast.success(
          isWebSale
            ? lang === "tr"
              ? `${selectedIds.length} ürün ${isCafe ? "web vitrininde yayınlandı." : "vitrinde yayınlandı."}`
              : `${selectedIds.length} products published on website.`
            : lang === "tr"
            ? `${selectedIds.length} ürün ${isCafe ? "web vitrininden kaldırıldı." : "vitrinden kaldırıldı."}`
            : `${selectedIds.length} products hidden from website.`
        );
        if (onRefresh) onRefresh();
      }
      setSelectedIds([]);
    } catch (err: any) {
      if (!onBulkWebSale) {
        toast.error(err?.message || (lang === "tr" ? "Güncelleme başarısız oldu." : "Update failed."));
      }
    } finally {
      setIsBulkVitrinLoading(false);
    }
  };

  // Bulk horecaLP Product Type Conversion (Menü / Hazır Ürün / Hammadde / Hizmet)
  const handleBulkProductTypeSelected = async (
    productType: "menu_item" | "product" | "raw_material" | "service"
  ) => {
    if (selectedIds.length === 0 || isViewer) return;
    setIsBulkTypeLoading(true);
    try {
      await api.bulkUpdateProductType(selectedIds, productType, currentStoreId, true);
      const labelMap: Record<string, string> =
        lang === "tr"
          ? {
              menu_item: "Menü / Kendi Üretimi (Stoksuz)",
              product: "Hazır / Ticari Ürün (Stoklu)",
              raw_material: "Hammadde (Menü & POS Dışı)",
              service: "Hizmet / Ekstra",
            }
          : {
              menu_item: "Menu Item (Stockless)",
              product: "Tracked Ready Product",
              raw_material: "Raw Material (Hidden)",
              service: "Service",
            };
      toast.success(
        lang === "tr"
          ? `${selectedIds.length} kayıt "${labelMap[productType]}" olarak güncellendi.`
          : `Updated ${selectedIds.length} items to "${labelMap[productType]}".`
      );
      if (onRefresh) onRefresh();
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(
        err?.message ||
          (lang === "tr" ? "Toplu tip dönüştürme başarısız oldu." : "Bulk type update failed.")
      );
    } finally {
      setIsBulkTypeLoading(false);
    }
  };

  // Single-row Digital Menu Toggle (HoReCaLP / Hotel only)
  const handleToggleSingleDigitalMenu = async (product: any) => {
    if (!product?.id || isViewer) return;
    const isRawMat = String(product.product_type || "").toLowerCase() === "raw_material";
    if (isRawMat) {
      toast.error(
        lang === "tr"
          ? "Hammaddeler QR dijital menüde yayınlanamaz. Önce ürün tipini değiştirin."
          : "Raw materials cannot be published to the QR digital menu."
      );
      return;
    }
    const nextState = product.is_digital_menu === false || product.is_sellable === false;
    try {
      const res = await api.bulkUpdateDigitalMenu([Number(product.id)], nextState, currentStoreId);
      if (!res || res.error || Number(res.updatedCount || 0) === 0) {
        throw new Error(
          res?.error ||
            (lang === "tr"
              ? "QR menü görünürlüğü güncellenemedi."
              : "QR menu visibility could not be updated.")
        );
      }
      toast.success(
        nextState
          ? lang === "tr"
            ? `"${product.name}" QR dijital menüde yayınlandı.`
            : `"${product.name}" published on QR menu.`
          : lang === "tr"
          ? `"${product.name}" QR dijital menüden gizlendi.`
          : `"${product.name}" hidden from QR menu.`
      );
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err?.message || (lang === "tr" ? "Güncelleme başarısız oldu." : "Update failed."));
    }
  };

  // Single-row Showcase / Website Toggle (independent from QR menu on HoReCaLP)
  const handleToggleSingleWebSale = async (product: any) => {
    if (!product?.id || isViewer) return;
    const nextState = product.is_web_sale === false;
    try {
      if (onBulkWebSale) {
        await onBulkWebSale([Number(product.id)], nextState);
      } else {
        const res = await api.bulkUpdateWebSale([Number(product.id)], nextState, currentStoreId);
        if (!res || res.error || Number(res.updatedCount || 0) === 0) {
          throw new Error(
            res?.error ||
              (lang === "tr"
                ? "Ürün görünürlüğü güncellenemedi."
                : "Product visibility could not be updated.")
          );
        }
        toast.success(
          nextState
            ? lang === "tr"
              ? `"${product.name}" ${isCafe ? "web vitrininde yayınlandı." : "vitrinde yayınlandı."}`
              : `"${product.name}" published on website.`
            : lang === "tr"
            ? `"${product.name}" ${isCafe ? "web vitrininden kaldırıldı." : "vitrinden kaldırıldı."}`
            : `"${product.name}" hidden from website.`
        );
        if (onRefresh) onRefresh();
      }
    } catch (err: any) {
      if (!onBulkWebSale) {
        toast.error(err?.message || (lang === "tr" ? "Güncelleme başarısız oldu." : "Update failed."));
      }
    }
  };

  // Bulk Category Assign submit
  const handleBulkCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || isViewer) return;
    const cleanCat = bulkCatInput.trim();
    const cleanSub = bulkSubCatInput.trim();
    setBulkCatSubmitting(true);
    try {
      if (onBulkCategoryAssign) {
        await onBulkCategoryAssign(selectedIds, cleanCat, cleanSub, true);
      } else {
        await api.bulkUpdateCategory(selectedIds, cleanCat, cleanSub, true, currentStoreId);
        toast.success(
          lang === "tr"
            ? `${selectedIds.length} ürünün kategorisi güncellendi.`
            : `Updated category for ${selectedIds.length} products.`
        );
        if (onRefresh) onRefresh();
      }
      setShowBulkCategoryModal(false);
      setBulkCatInput("");
      setBulkSubCatInput("");
      setSelectedIds([]);
    } catch {
      // handled in hook
    } finally {
      setBulkCatSubmitting(false);
    }
  };

  // Selection handlers
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  // Marketplace URL helpers
  const getHepsiburadaUrl = (p: any): string | null => {
    if (!p) return null;
    const ownHbSeller = String(
      branding?.hepsiburada_settings?.merchantName || branding?.hepsiburada_settings?.storeName || ""
    ).trim();
    return getMarketplaceListingUrl("hepsiburada", p, ownHbSeller ? { sellerName: ownHbSeller } : {});
  };

  const getTrendyolUrl = (p: any): string | null => {
    if (!p) return null;
    return getMarketplaceListingUrl("trendyol", p, { fallbackToSearch: false });
  };

  const getN11Url = (p: any): string | null => {
    if (!p) return null;
    const ownN11Nick = String(branding?.n11_settings?.sellerNickname || "").trim();
    return getMarketplaceListingUrl("n11", p, ownN11Nick ? { sellerName: ownN11Nick } : {});
  };

  const getAmazonUrl = (p: any): string | null => {
    if (!p) return null;
    return getMarketplaceListingUrl("amazon", p, { fallbackToSearch: false });
  };

  const getPazaramaUrl = (p: any): string | null => {
    if (!p) return null;
    return getMarketplaceListingUrl("pazarama", p);
  };

  const connectedMarketplaces = useMemo(() => resolveConnectedMarketplaces(branding), [branding]);

  // Strict sectoral isolation: Product X-Ray is ONLY for shopLP (retail) stores with connected marketplace APIs
  const isShopLpOnly =
    (domainId === "RETAIL" || branding?.store_type === "shop" || branding?.store_type === "retail") &&
    !isCafe &&
    !isBookstore &&
    !isPortfolio;
  const showXRayButton = isShopLpOnly && connectedMarketplaces.hasAnyConnected;

  // Distinct category list (respecting branding.operator_categories order + product categories)
  const operatorCategoryTree = useMemo(
    () => parseOperatorCategoryTree(branding),
    [branding?.operator_categories]
  );

  const categories = useMemo(() => {
    const cats = new Set<string>();
    operatorCategoryTree.forEach((c) => {
      if (c.name) cats.add(c.name);
    });
    const extra: string[] = [];
    products.forEach((p) => {
      const c = String(p.category || "").trim();
      if (c && !cats.has(c)) {
        cats.add(c);
        extra.push(c);
      }
    });
    return [...operatorCategoryTree.map((c) => c.name), ...extra.sort((a, b) => a.localeCompare(b, "tr"))];
  }, [products, operatorCategoryTree]);

  const subCategoriesByCategory = useMemo(() => {
    const map = new Map<string, Set<string>>();
    operatorCategoryTree.forEach((c) => {
      if (!map.has(c.name)) map.set(c.name, new Set());
      c.sub_categories.forEach((s) => map.get(c.name)!.add(s));
    });
    products.forEach((p) => {
      const c = String(p.category || "").trim();
      const s = String(p.sub_category || "").trim();
      if (c && s) {
        if (!map.has(c)) map.set(c, new Set());
        map.get(c)!.add(s);
      }
    });
    return map;
  }, [products, operatorCategoryTree]);

  const effectiveShowStoreName = Boolean(
    showStoreName || includeBranches || (branches && branches.length > 0)
  );

  // Dynamic cross-aware summary counts (respecting active branch, search, category, stock & sibling filters)
  const {
    qrActiveCount,
    qrPassiveCount,
    webActiveCount,
    webPassiveCount,
    uncategorizedCount,
    menuItemCount,
    trackedProductCount,
    rawMaterialCount,
  } = useMemo(() => {
    let uncat = 0;
    products.forEach((p) => {
      if (currentStoreId && p.store_id && Number(p.store_id) !== Number(currentStoreId) && !includeBranches) {
        return;
      }
      if (!p.category || !String(p.category).trim()) uncat++;
    });

    const baseArgs = {
      products,
      search,
      selectedCategory,
      includeZeroStock,
      marketplaceFilter,
      isCafe: Boolean(isCafe),
      isShopLp,
      hasShowcaseVisibility,
      currentStoreId,
      includeBranches,
      hasProductBadgeLocal,
    };

    const forQrCounts = filterProductsList({
      ...baseArgs,
      horecaTypeFilter,
      digitalMenuFilter: "all",
      showcaseFilter,
    });
    let qrOn = 0;
    let qrOff = 0;
    forQrCounts.forEach((p) => {
      if (isProductLiveOnDigitalMenu(p)) qrOn++;
      else qrOff++;
    });

    const forWebCounts = filterProductsList({
      ...baseArgs,
      horecaTypeFilter,
      digitalMenuFilter: isCafe ? digitalMenuFilter : "all",
      showcaseFilter: "all",
    });
    let webOn = 0;
    let webOff = 0;
    forWebCounts.forEach((p) => {
      if (p.is_web_sale === false) webOff++;
      else webOn++;
    });

    const forTypeCounts = filterProductsList({
      ...baseArgs,
      horecaTypeFilter: "all",
      digitalMenuFilter: isCafe ? digitalMenuFilter : "all",
      showcaseFilter,
    });
    let menuCnt = 0;
    let trackedCnt = 0;
    let rawCnt = 0;
    forTypeCounts.forEach((p) => {
      const pType = String(p.product_type || "product").trim().toLowerCase();
      if (pType === "menu_item") menuCnt++;
      else if (pType === "raw_material") rawCnt++;
      else if (!pType || pType === "product" || pType === "standard" || pType === "ready") trackedCnt++;
    });

    return {
      qrActiveCount: qrOn,
      qrPassiveCount: qrOff,
      webActiveCount: webOn,
      webPassiveCount: webOff,
      uncategorizedCount: uncat,
      menuItemCount: menuCnt,
      trackedProductCount: trackedCnt,
      rawMaterialCount: rawCnt,
    };
  }, [
    products,
    search,
    selectedCategory,
    includeZeroStock,
    marketplaceFilter,
    horecaTypeFilter,
    digitalMenuFilter,
    showcaseFilter,
    isCafe,
    isShopLp,
    hasShowcaseVisibility,
    currentStoreId,
    includeBranches,
    optimisticBadges,
  ]);

  // Filtered products calculation
  const filteredProducts = useMemo(
    () =>
      filterProductsList({
        products,
        search,
        selectedCategory,
        includeZeroStock,
        showcaseFilter,
        digitalMenuFilter: isCafe ? digitalMenuFilter : "all",
        horecaTypeFilter,
        marketplaceFilter,
        isCafe: Boolean(isCafe),
        isShopLp,
        hasShowcaseVisibility,
        currentStoreId,
        includeBranches,
        hasProductBadgeLocal,
      }),
    [
      products,
      search,
      selectedCategory,
      includeZeroStock,
      showcaseFilter,
      digitalMenuFilter,
      horecaTypeFilter,
      marketplaceFilter,
      isCafe,
      isShopLp,
      hasShowcaseVisibility,
      currentStoreId,
      includeBranches,
      effectiveShowStoreName,
      optimisticBadges,
    ]
  );

  // Self-heal stale/non-existent category filters for the current store
  useEffect(() => {
    if (loading || products.length === 0 || selectedCategory === "all") return;
    if (selectedCategory === "__uncategorized__") {
      if (uncategorizedCount === 0) setSelectedCategory("all");
      return;
    }
    if (selectedCategory === "__has_variants__") {
      if (variantProductsCount === 0) setSelectedCategory("all");
      return;
    }
    if (selectedCategory === "bestsellers") {
      const hasBest = products.some((p) => getIsBestseller(p));
      if (!isCafe || !hasBest) setSelectedCategory("all");
      return;
    }
    if (selectedCategory.startsWith("badge_")) {
      const badgeId = selectedCategory.replace("badge_", "");
      const hasBadge = products.some((p) => hasProductBadgeLocal(p, badgeId));
      if (!isBookstore || !hasBadge) setSelectedCategory("all");
      return;
    }
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory("all");
    }
  }, [
    loading,
    products,
    selectedCategory,
    categories,
    uncategorizedCount,
    variantProductsCount,
    isCafe,
    isBookstore,
  ]);

  // Auto-reveal all products when catalog has items but all have <= 0 stock and preference was not explicitly set
  const { productsInStoreScopeCount, positiveStockInStoreCount, zeroStockHiddenCount } = useMemo(
    () => computeStoreStockCounts(products, currentStoreId, includeBranches),
    [products, currentStoreId, includeBranches]
  );

  useEffect(() => {
    if (loading || zeroStockExplicitRef.current) return;
    if (productsInStoreScopeCount > 0 && positiveStockInStoreCount === 0 && !includeZeroStock) {
      setIncludeZeroStockState(true);
    }
  }, [loading, productsInStoreScopeCount, positiveStockInStoreCount, includeZeroStock]);

  const hasActiveFilters = Boolean(
    localSearch.trim() ||
      search.trim() ||
      selectedCategory !== "all" ||
      marketplaceFilter !== "all" ||
      digitalMenuFilter !== "all" ||
      showcaseFilter !== "all" ||
      horecaTypeFilter !== "all" ||
      !includeZeroStock
  );

  const handleResetAllFilters = () => {
    setLocalSearch("");
    setSearch("");
    setSelectedCategory("all");
    setMarketplaceFilter("all");
    setDigitalMenuFilter("all");
    setShowcaseFilter("all");
    setHorecaTypeFilter("all");
    setIncludeZeroStock(true);
    setPage(1);
  };

  // Counts for quick chips
  const {
    marketplaceActiveCount,
    hbActiveCount,
    tyActiveCount,
    n11ActiveCount,
    amzActiveCount,
    pzrActiveCount,
    marketplaceErrorCount,
  } = useMemo(() => computeMarketplaceCounts(products), [products]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, page, itemsPerPage]);

  const toggleSelectAll = () => {
    if (paginatedProducts.every((p) => selectedIds.includes(p.id))) {
      setSelectedIds((prev) => prev.filter((id) => !paginatedProducts.some((p) => p.id === id)));
    } else {
      const newIds = paginatedProducts.map((p) => p.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...newIds])));
    }
  };

  return (
    <div className="w-full">
      {/* 1. Header and Primary Action Buttons */}
      <ProductsHeaderActions
        t={t}
        lang={lang}
        isViewer={isViewer}
        isCafe={isCafe}
        selectedIds={selectedIds}
        selectedVariantCount={selectedVariantIds.length}
        handleBulkClearVariantsSelected={handleBulkClearVariantsSelected}
        onAddNew={onAddNew}
        onImport={onImport}
        onExportReport={() =>
          onExportReport && (onExportReport as any)(includeZeroStock, filteredProducts)
        }
        onOpenXRay={() => setShowXRayModal(true)}
        showXRay={showXRayButton}
        handleBulkDeleteSelected={handleBulkDeleteSelected}
        handleSyncNamesFromInvoices={handleSyncNamesFromInvoices}
        isFixingNames={isFixingNames}
        setIsMergeModalOpen={setIsMergeModalOpen}
        setIsEanModalOpen={setIsEanModalOpen}
        setIsAiMenuModalOpen={setIsAiMenuModalOpen}
        driveConnected={driveConnected}
        isBackupLoading={isBackupLoading}
        setIsBackupLoading={setIsBackupLoading}
        isBookstore={isBookstore}
        onRefresh={onRefresh}
        currentStoreId={currentStoreId}
        onOpenCategoriesModal={() => setShowCategoriesModal(true)}
      />

      {/* 2. Filter & Marketplace Toolbar */}
      <ProductsFilterToolbar
        search={localSearch}
        setSearch={setLocalSearch}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        categories={categories}
        setPage={setPage}
        includeZeroStock={includeZeroStock}
        setIncludeZeroStock={setIncludeZeroStock}
        tableManager={tableManager}
        paginatedProducts={paginatedProducts}
        isCafe={isCafe}
        isBookstore={isBookstore}
        isShopLp={isShopLp}
        connectedMarketplaces={connectedMarketplaces}
        marketplaceFilter={marketplaceFilter}
        setMarketplaceFilter={setMarketplaceFilter}
        marketplaceActiveCount={marketplaceActiveCount}
        hbActiveCount={hbActiveCount}
        tyActiveCount={tyActiveCount}
        n11ActiveCount={n11ActiveCount}
        amzActiveCount={amzActiveCount}
        pzrActiveCount={pzrActiveCount}
        marketplaceErrorCount={marketplaceErrorCount}
        setShowMarketplaceListingsModal={setShowMarketplaceListingsModal}
        setMarketplaceModalTab={setMarketplaceModalTab}
        setMarketplaceModalStatus={setMarketplaceModalStatus}
        products={products}
        getIsBestseller={getIsBestseller}
        hasProductBadgeLocal={hasProductBadgeLocal}
        lang={lang}
        t={t}
        branches={branches}
        hasParentStore={Boolean(branding?.parent_id)}
        includeBranches={includeBranches}
        onToggleIncludeBranches={setIncludeBranches}
        variantProductsCount={variantProductsCount}
        digitalMenuFilter={digitalMenuFilter}
        setDigitalMenuFilter={setDigitalMenuFilter}
        qrActiveCount={qrActiveCount}
        qrPassiveCount={qrPassiveCount}
        showcaseFilter={showcaseFilter}
        setShowcaseFilter={setShowcaseFilter}
        horecaTypeFilter={horecaTypeFilter}
        setHorecaTypeFilter={setHorecaTypeFilter}
        menuItemCount={menuItemCount}
        trackedProductCount={trackedProductCount}
        rawMaterialCount={rawMaterialCount}
        webActiveCount={webActiveCount}
        webPassiveCount={webPassiveCount}
        uncategorizedCount={uncategorizedCount}
      />

      {/* Contextual Bulk Selection Toolbar */}
      {selectedIds.length > 0 && !isViewer && (
        <ProductsBulkSelectionBar
          selectedIds={selectedIds}
          filteredProducts={filteredProducts}
          lang={lang}
          isCafe={isCafe}
          hasShowcaseVisibility={hasShowcaseVisibility}
          isBulkVitrinLoading={isBulkVitrinLoading}
          isBulkTypeLoading={isBulkTypeLoading}
          onSelectAllFiltered={() => setSelectedIds(filteredProducts.map((p) => p.id))}
          onClearSelection={() => setSelectedIds([])}
          onBulkDigitalMenu={isCafe ? handleBulkDigitalMenuSelected : undefined}
          onBulkWebSale={handleBulkWebSaleSelected}
          onBulkProductType={isCafe ? handleBulkProductTypeSelected : undefined}
          onOpenBulkCategoryModal={() => {
            setBulkCatInput(
              selectedCategory !== "all" &&
                !selectedCategory.startsWith("__") &&
                !selectedCategory.startsWith("badge_") &&
                selectedCategory !== "bestsellers"
                ? selectedCategory
                : ""
            );
            setBulkSubCatInput("");
            setShowBulkCategoryModal(true);
          }}
        />
      )}

      {/* 3. Products Table & Pagination */}
      <ProductsTable
        products={products}
        paginatedProducts={paginatedProducts}
        filteredProducts={filteredProducts}
        loading={loading}
        productsError={productsError}
        productsInStoreScopeCount={productsInStoreScopeCount}
        zeroStockHiddenCount={zeroStockHiddenCount}
        includeZeroStock={includeZeroStock}
        onShowZeroStock={() => {
          setIncludeZeroStock(true);
          setPage(1);
        }}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetAllFilters}
        isViewer={isViewer}
        isCafe={isCafe}
        isCafeRestaurant={isCafeRestaurant}
        isShopLp={isShopLp}
        isBookstore={isBookstore}
        showStoreName={effectiveShowStoreName}
        currentStoreId={currentStoreId}
        includeBranches={includeBranches}
        tableManager={tableManager}
        selectedIds={selectedIds}
        toggleSelect={toggleSelect}
        toggleSelectAll={toggleSelectAll}
        highlightedProductId={highlightedProductId}
        openActionMenuId={openActionMenuId}
        setOpenActionMenuId={setOpenActionMenuId}
        badgePopoverProductId={badgePopoverProductId}
        setBadgePopoverProductId={setBadgePopoverProductId}
        handleToggleBookBadge={handleToggleBookBadge}
        hasProductBadgeLocal={hasProductBadgeLocal}
        getProductBadgesLocal={getProductBadgesLocal}
        getIsBestseller={getIsBestseller}
        calculateProfitMargin={calculateProfitMargin}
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
        handleAutoFindImages={handleAutoFindImages}
        onEdit={onEdit}
        onOpenPlacement={onOpenPlacement}
        onDelete={onDelete}
        onConvertToSingle={handleConvertSingleProductToSimple}
        setRecipeProduct={setRecipeProduct}
        setSharingProduct={setSharingProduct}
        setSelectedProduct={setSelectedProduct}
        page={page}
        setPage={setPage}
        totalPages={totalPages}
        lang={lang}
        t={t}
        onRefresh={onRefresh}
        onToggleWebSale={hasShowcaseVisibility && !isViewer ? handleToggleSingleWebSale : undefined}
        onToggleDigitalMenu={isCafe && !isViewer ? handleToggleSingleDigitalMenu : undefined}
      />

      {/* 4. Modals & Dialogs Container */}
      <ProductsModalsContainer
        products={products}
        selectedProduct={selectedProduct}
        setSelectedProduct={setSelectedProduct}
        recipeProduct={recipeProduct}
        setRecipeProduct={setRecipeProduct}
        sharingProduct={sharingProduct}
        setSharingProduct={setSharingProduct}
        isMergeModalOpen={isMergeModalOpen}
        setIsMergeModalOpen={setIsMergeModalOpen}
        isEanModalOpen={isEanModalOpen}
        setIsEanModalOpen={setIsEanModalOpen}
        isAiMenuModalOpen={isAiMenuModalOpen}
        setIsAiMenuModalOpen={setIsAiMenuModalOpen}
        showBulkPublishModal={showBulkPublishModal}
        setShowBulkPublishModal={setShowBulkPublishModal}
        showXRayModal={showXRayModal}
        setShowXRayModal={setShowXRayModal}
        selectedIds={selectedIds}
        showMarketplaceListingsModal={showMarketplaceListingsModal}
        setShowMarketplaceListingsModal={setShowMarketplaceListingsModal}
        marketplaceModalTab={marketplaceModalTab}
        setMarketplaceModalTab={setMarketplaceModalTab}
        marketplaceModalStatus={marketplaceModalStatus}
        branding={branding}
        setBranding={setBranding}
        currentStoreId={currentStoreId}
        onRefresh={onRefresh}
        onEdit={onEdit}
        lang={lang}
      />

      {/* 5. Category Studio Modal (Opened from Products Header) */}
      {showCategoriesModal && (
        <CategoriesTab
          mode="modal"
          isOpen={showCategoriesModal}
          onClose={() => setShowCategoriesModal(false)}
          products={products}
          branding={branding}
          setBranding={setBranding}
          currentStoreId={currentStoreId}
          isViewer={isViewer}
          onRefreshProducts={onRefresh}
          onApplyTaxRule={onApplyTaxRule}
          onNavigateToProducts={(cat) => {
            if (cat) setSelectedCategory(cat);
            setPage(1);
            setShowCategoriesModal(false);
          }}
        />
      )}

      {/* 6. Bulk Category Assign Modal */}
      <ProductsBulkCategoryModal
        isOpen={showBulkCategoryModal}
        selectedCount={selectedIds.length}
        lang={lang}
        bulkCatInput={bulkCatInput}
        setBulkCatInput={setBulkCatInput}
        bulkSubCatInput={bulkSubCatInput}
        setBulkSubCatInput={setBulkSubCatInput}
        bulkCatSubmitting={bulkCatSubmitting}
        categories={categories}
        subCategoriesByCategory={subCategoriesByCategory}
        onClose={() => setShowBulkCategoryModal(false)}
        onSubmit={handleBulkCategorySubmit}
      />
    </div>
  );
};

export default ProductsTab;
