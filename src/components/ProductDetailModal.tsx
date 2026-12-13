import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  getExchangeRate,
  useVisitorCurrency,
} from "../services/currencyService";
import { ProductConversionExtras } from "./showcase/ProductConversionExtras";
import {
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Share2,
  Link2,
} from "lucide-react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { api } from "../services/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { SectorSpecs } from "./SectorSpecs";
import { ListingFinancingCalculator } from "./ListingFinancingCalculator";
import SEO from "./SEO";
import { Product, Store as StoreInfo } from "../types";
import { getColorHex } from "../utils/variantPresets";
import { getLabels } from "../utils/showcase";
import { isBookstoreStore } from "../utils/storeType";
import { normalizeImageUrl } from "../utils/imageUtils";
import { ProductDetailMediaColumn } from "./productDetail/ProductDetailMediaColumn";
import { ProductDetailLightbox } from "./productDetail/ProductDetailLightbox";
import { ProductDetailVariantSelector } from "./productDetail/ProductDetailVariantSelector";
import { ProductDetailActionBar } from "./productDetail/ProductDetailActionBar";
import { ProductDetailContentHeader } from "./productDetail/ProductDetailContentHeader";

const MAP_KEY = import.meta.env.VITE_GOOGLE_MAPS_PLATFORM_KEY || "";

interface ProductDetailModalProps {
  product: Product | null;
  store: StoreInfo | null;
  t: any;
  slug: string;
  onClose: () => void;
  addToBasket: (p: any) => void;
  primaryColor: string;
  isLuxury?: boolean;
  sector?: string;
  showAboutModal: boolean;
  setShowAboutModal: (show: boolean) => void;
  allProducts?: Product[];
  onNavigateProduct?: (p: Product) => void;
  onSelectAuthor?: (authorName: string) => void;
}

const DigitalSignature: React.FC<{ storeName: string; lang: string; isPortfolio?: boolean }> = () => {
  return null;
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  store,
  t,
  slug,
  onClose,
  addToBasket,
  primaryColor,
  isLuxury,
  sector = "general",
  allProducts = [],
  onNavigateProduct,
  onSelectAuthor,
}) => {
  const { lang } = useLanguage();
  const isStoreBookstore = isBookstoreStore(store);
  const { displayCurrency, setDisplayCurrency, formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || product?.currency || "TRY",
    (store as any)?.currency_rates || store?.branding?.currency_rates
  );
  const [branchStocks, setBranchStocks] = useState<any[]>([]);
  const [, setLoadingBranches] = useState(false);
  const [selectedBranchIdx, setSelectedBranchIdx] = useState(0);
  const [convertedPrice, setConvertedPrice] = useState<number>(
    product?.price || 0,
  );

  // Segment / Category product navigation
  const segmentProducts = React.useMemo(() => {
    if (!allProducts || allProducts.length <= 1) return [];
    if (!product) return allProducts;

    const sameCat = allProducts.filter(p => {
      if (product.category && (p.category === product.category || p.category_2 === product.category)) {
        return true;
      }
      if (product.type && p.type === product.type) {
        return true;
      }
      return false;
    });

    return sameCat.length > 1 ? sameCat : allProducts;
  }, [allProducts, product]);

  const currentIndex = React.useMemo(() => {
    if (!product || segmentProducts.length === 0) return -1;
    return segmentProducts.findIndex(p => p.id === product.id);
  }, [product?.id, segmentProducts]);

  const prevProduct = currentIndex > 0 ? segmentProducts[currentIndex - 1] : null;
  const nextProduct = currentIndex >= 0 && currentIndex < segmentProducts.length - 1 ? segmentProducts[currentIndex + 1] : null;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [activeViewMode, setActiveViewMode] = useState<"gallery" | "tourMap">("gallery");
  const [isCopied, setIsCopied] = useState(false);

  const handleNavigate = (targetProduct: Product | null) => {
    if (!targetProduct || !onNavigateProduct) return;
    setActiveImageIdx(0);
    onNavigateProduct(targetProduct);
  };

  const consultantPhone = (product as any)?.consultant_phone;
  const storeRawWa = store?.whatsapp_number || store?.phone;
  const storeWa = (!storeRawWa || storeRawWa === "905428655000" || storeRawWa === "+905428655000") ? "905488902309" : storeRawWa;
  const waPhone = consultantPhone || storeWa;

  // Dynamic image gallery with guaranteed non-empty fallback
  const productImages = React.useMemo(() => {
    const list: string[] = [];
    const pushNormalized = (raw?: any) => {
      if (!raw || typeof raw !== "string" || !raw.trim()) return;
      const norm = normalizeImageUrl(raw.trim()) || raw.trim();
      if (norm && !list.includes(norm)) list.push(norm);
    };

    pushNormalized(product?.image_url);
    const rawImages = (product as any)?.images;
    if (rawImages) {
      if (Array.isArray(rawImages)) {
        rawImages.forEach(pushNormalized);
      } else if (typeof rawImages === "string" && rawImages.trim()) {
        try {
          const parsed = JSON.parse(rawImages);
          if (Array.isArray(parsed)) {
            parsed.forEach(pushNormalized);
          }
        } catch (e) {
          if (rawImages.startsWith("http") || rawImages.startsWith("/")) {
            pushNormalized(rawImages);
          }
        }
      }
    }

    const rawPhotos = (product as any)?.photos;
    if (Array.isArray(rawPhotos)) {
      rawPhotos.forEach(pushNormalized);
    }

    if (product?.variants) {
      let vars = product.variants;
      if (typeof vars === 'string') {
        try { vars = JSON.parse(vars); } catch (e) { vars = []; }
      }
      if (Array.isArray(vars)) {
        vars.forEach((v: any) => pushNormalized(v?.image_url));
      }
    }

    if (list.length === 0) {
      list.push("https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80");
    }

    return list;
  }, [product]);

  useEffect(() => {
    setActiveImageIdx(0);
    setIsDescExpanded(false);
  }, [product?.id]);

  // Keyboard navigation for enlarged image viewer (lightbox)
  useEffect(() => {
    if (!isLightboxOpen || productImages.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setActiveImageIdx((prev) => (prev + 1) % productImages.length);
      } else if (e.key === "ArrowLeft") {
        setActiveImageIdx((prev) => (prev - 1 + productImages.length) % productImages.length);
      } else if (e.key === "Escape") {
        setIsLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, productImages.length]);

  // Keyboard navigation for product switching
  useEffect(() => {
    if (isLightboxOpen || segmentProducts.length <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || "").toUpperCase();
      if (["INPUT", "TEXTAREA", "SELECT"].includes(activeTag)) return;

      if (e.key === "ArrowLeft" && prevProduct) {
        e.preventDefault();
        handleNavigate(prevProduct);
      } else if (e.key === "ArrowRight" && nextProduct) {
        e.preventDefault();
        handleNavigate(nextProduct);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, segmentProducts.length, prevProduct, nextProduct]);

  const productVariants = React.useMemo(() => {
    if (!product?.variants) return [];
    let list = product.variants;
    if (typeof list === "string") {
      try { list = JSON.parse(list); } catch (e) { list = []; }
    }
    return Array.isArray(list) ? list : [];
  }, [product?.variants]);

  const hasVariants = (product?.has_variants === true || String(product?.has_variants) === "true" || productVariants.length > 0) && productVariants.length > 0;

  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [variantViewMode, setVariantViewMode] = useState<"attributes" | "list">("attributes");
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});

  // Dynamic Attribute Groups (EAV + Legacy fallback)
  const dynamicAttributeGroups = React.useMemo(() => {
    if (!productVariants.length) return [];

    const groupMap = new Map<string, Set<string>>();
    const colorCodeMap = new Map<string, string>();
    const imageMap = new Map<string, string>();

    productVariants.forEach((v: any) => {
      if (v.attributes && typeof v.attributes === "object" && Object.keys(v.attributes).length > 0) {
        Object.entries(v.attributes).forEach(([attrName, attrVal]) => {
          if (attrVal) {
            const strVal = String(attrVal).trim();
            if (!groupMap.has(attrName)) groupMap.set(attrName, new Set());
            groupMap.get(attrName)!.add(strVal);

            const isColorKey = attrName.toLowerCase().includes("renk") || attrName.toLowerCase().includes("color");
            if (isColorKey) {
              if (v.color_code) colorCodeMap.set(strVal, v.color_code);
              if (v.image_url) imageMap.set(strVal, v.image_url);
            }
          }
        });
      } else {
        let cName = v.color_name;
        let sVal = v.size;

        if (!cName && !sVal && v.name && typeof v.name === "string") {
          const cleanName = v.name.replace(/^.*\((.*)\)$/, "$1");
          const parts = cleanName.split(/\s*[\/\-\|]\s*/);
          if (parts.length >= 2) {
            cName = parts[0].trim();
            sVal = parts[1].trim();
          } else if (parts.length === 1) {
            cName = parts[0].trim();
          }
        }

        if (cName) {
          const attrKey = lang === "tr" ? "Renk" : "Color";
          if (!groupMap.has(attrKey)) groupMap.set(attrKey, new Set());
          groupMap.get(attrKey)!.add(cName);
          if (v.color_code) colorCodeMap.set(cName, v.color_code);
          if (v.image_url) imageMap.set(cName, v.image_url);
        }
        if (sVal) {
          const attrKey = lang === "tr" ? "Beden / Seçenek" : "Size / Option";
          if (!groupMap.has(attrKey)) groupMap.set(attrKey, new Set());
          groupMap.get(attrKey)!.add(sVal);
        }
      }
    });

    return Array.from(groupMap.entries()).map(([name, valuesSet]) => {
      const isColorType = name.toLowerCase().includes("renk") || name.toLowerCase().includes("color");
      return {
        name,
        isColorType,
        values: Array.from(valuesSet).map((val) => ({
          value: val,
          colorCode: colorCodeMap.get(val) || (isColorType ? getColorHex(val) : undefined),
          imageUrl: imageMap.get(val),
        })),
      };
    });
  }, [productVariants, lang]);

  const hasStructuredAttrs = dynamicAttributeGroups.length > 0;

  useEffect(() => {
    if (hasVariants && productVariants.length > 0) {
      const initial = productVariants[0];
      setSelectedVariant(initial);

      const initialAttrs: Record<string, string> = {};
      if (initial.attributes && typeof initial.attributes === "object") {
        Object.assign(initialAttrs, initial.attributes);
      } else {
        let cName = initial.color_name;
        let sVal = initial.size;
        if (!cName && !sVal && initial.name) {
          const clean = initial.name.replace(/^.*\((.*)\)$/, "$1");
          const parts = clean.split(/\s*[\/\-\|]\s*/);
          if (parts.length >= 2) {
            cName = parts[0].trim();
            sVal = parts[1].trim();
          } else if (parts.length === 1) {
            cName = parts[0].trim();
          }
        }
        if (cName) initialAttrs[lang === "tr" ? "Renk" : "Color"] = cName;
        if (sVal) initialAttrs[lang === "tr" ? "Beden / Seçenek" : "Size / Option"] = sVal;
      }
      setSelectedAttributes(initialAttrs);
    } else {
      setSelectedVariant(null);
      setSelectedAttributes({});
    }
  }, [product?.id, hasVariants, productVariants, lang]);

  const handleSelectAttribute = (attrName: string, value: string) => {
    const nextAttrs = { ...selectedAttributes, [attrName]: value };
    setSelectedAttributes(nextAttrs);

    const match = productVariants.find((v: any) => {
      if (v.attributes && typeof v.attributes === "object" && Object.keys(v.attributes).length > 0) {
        return Object.entries(nextAttrs).every(([k, vVal]) => v.attributes[k] === vVal);
      }
      const vAttrs: Record<string, string> = {};
      let c = v.color_name;
      let s = v.size;
      if (!c && !s && v.name) {
        const clean = v.name.replace(/^.*\((.*)\)$/, "$1");
        const parts = clean.split(/\s*[\/\-\|]\s*/);
        if (parts.length >= 2) {
          c = parts[0].trim();
          s = parts[1].trim();
        } else if (parts.length === 1) {
          c = parts[0].trim();
        }
      }
      if (c) vAttrs[lang === "tr" ? "Renk" : "Color"] = c;
      if (s) vAttrs[lang === "tr" ? "Beden / Seçenek" : "Size / Option"] = s;

      return Object.entries(nextAttrs).every(([k, vVal]) => vAttrs[k] === vVal);
    }) || productVariants.find((v: any) => {
      if (v.attributes && v.attributes[attrName] === value) return true;
      return v.name && v.name.includes(value);
    });

    if (match) {
      setSelectedVariant(match);
      if (match.image_url && productImages.length > 0) {
        const imgIdx = productImages.findIndex((img) => img === match.image_url);
        if (imgIdx !== -1) setActiveImageIdx(imgIdx);
      }
    }
  };

  useEffect(() => {
    if (selectedVariant?.image_url && productImages.length > 0) {
      const imgIdx = productImages.findIndex((img) => img === selectedVariant.image_url);
      if (imgIdx !== -1) {
        setActiveImageIdx(imgIdx);
      }
    }
  }, [selectedVariant, productImages]);

  useEffect(() => {
    if (hasVariants && productVariants.length > 0 && !selectedVariant) {
      const firstActive = productVariants.find((v: any) => v.is_active !== false) || productVariants[0];
      if (firstActive) {
        setSelectedVariant(firstActive);
      }
    }
  }, [hasVariants, productVariants, selectedVariant]);

  const effectiveBasePrice = React.useMemo(() => {
    if (selectedVariant && selectedVariant.price !== undefined && selectedVariant.price !== null && Number(selectedVariant.price) > 0) {
      return Number(selectedVariant.price);
    }
    if (productVariants && productVariants.length > 0) {
      const varPrices = productVariants
        .map((v: any) => parseFloat(String(v.price || '').replace(',', '.')))
        .filter((p: number) => !isNaN(p) && p > 0);
      if (varPrices.length > 0) {
        return Math.min(...varPrices);
      }
    }
    return Number(product?.price || 0);
  }, [product?.price, selectedVariant, productVariants]);

  useEffect(() => {
    if (
      product &&
      store?.currency &&
      product.currency &&
      product.currency !== store.currency
    ) {
      getExchangeRate(product.currency, store.currency).then((rate) => {
        setConvertedPrice(effectiveBasePrice * rate);
      });
    } else if (product) {
      setConvertedPrice(effectiveBasePrice);
    }
  }, [effectiveBasePrice, product?.currency, store?.currency]);

  useEffect(() => {
    if (product?.id && store?.id) {
      const typeOfProduct = store.store_type === "real_estate" ? "property" : (store.store_type === "motor_vehicle" ? "vehicle" : "product");
      fetch("/api/public/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_id: store.id,
          entity_type: typeOfProduct,
          entity_id: product.id,
          event_type: "view",
          referer: window.location.href
        })
      }).catch(e => console.error("Telemetry failed:", e));
    }
  }, [product?.id, store?.id]);

  useEffect(() => {
    const effectiveSlug = store?.slug || slug;
    if (product?.barcode && effectiveSlug) {
      setLoadingBranches(true);
      api
        .getPublicProductBranchStock(effectiveSlug, product.barcode)
        .then((res) => {
          if (!res.error) {
            setBranchStocks(res);
            const inStockIdx = res.findIndex((b: any) => b.stock > 0);
            if (inStockIdx !== -1) {
              setSelectedBranchIdx(inStockIdx);
            }
          }
        })
        .finally(() => setLoadingBranches(false));
    }
  }, [product?.barcode, store?.slug, slug]);

  const getAnnotatedImageUrl = (originalUrl: string) => {
    if (!product || !originalUrl) return originalUrl;
    const url = normalizeImageUrl(originalUrl) || originalUrl;

    const status = (product as any).status || product.sector_data?.status;
    const labels = getLabels(product.labels).map(l => l.toLowerCase());

    const isSold = status === 'sold' || labels.includes('satildi') || labels.includes('sold');
    const isRented = status === 'rented' || labels.includes('kiralandi') || labels.includes('rented');

    if (isSold || isRented) {
      const normalizedStatus = isSold ? 'sold' : 'rented';
      const origin = window.location.origin;
      const absoluteUrl = url.startsWith('http') ? url : `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
      return `${origin}/api/annotate-image?imageUrl=${encodeURIComponent(absoluteUrl)}&status=${normalizedStatus}`;
    }

    return url;
  };

  const productUrl = React.useMemo(() => {
    if (!product) return window.location.href;
    const baseUrl = window.location.origin;
    const isCustomDomain = !window.location.pathname.startsWith("/s/");
    if (isCustomDomain) {
      return `${baseUrl}/p/${product.barcode || product.id}`;
    } else {
      const effectiveStoreSlug = store?.slug || slug;
      return `${baseUrl}/s/${effectiveStoreSlug}/p/${product.barcode || product.id}`;
    }
  }, [product, store?.slug, slug]);

  const copyLink = () => {
    navigator.clipboard.writeText(productUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const shareProduct = async () => {
    const shareData = {
      title: product?.name || "",
      text: `${product?.name} - ${product?.price} ${store?.currency || "TRY"}`,
      url: productUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      copyLink();
    }
  };

  const shareOnWhatsApp = () => {
    if (!product) return;
    const text = encodeURIComponent(
      `${product.name}\nFiyat: ${product.price} ${store?.currency || "TRY"}\n\nİncelemek için: ${productUrl}`,
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  if (!product) return null;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || `Buy ${product.name} at ${store?.name}`,
    image: normalizeImageUrl(product.image_url) || product.image_url,
    sku: product.barcode,
    brand: {
      "@type": "Brand",
      name: product.brand || store?.name || "FastPOS",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: store?.currency || product.currency || "USD",
      price: product.price,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <APIProvider apiKey={MAP_KEY}>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4">
        <SEO
          title={`${product.name} | ${store?.name}`}
          description={product.description?.substring(0, 160)}
          ogImage={getAnnotatedImageUrl(product.image_url)}
          schemaData={productSchema}
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xl animate-in fade-in duration-300"
        />

        {/* Desktop External Floating Prev/Next Buttons & Segment Switcher */}
        {segmentProducts.length > 1 && (
          <>
            {prevProduct && (
              <button
                type="button"
                onClick={() => handleNavigate(prevProduct)}
                className="hidden xl:flex fixed left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white backdrop-blur-md shadow-2xl border border-slate-700/80 items-center justify-center hover:scale-110 active:scale-95 transition-all z-[75] cursor-pointer group"
                title={`${lang === "tr" ? "Önceki" : "Previous"}: ${prevProduct.name}`}
              >
                <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
              </button>
            )}
            {nextProduct && (
              <button
                type="button"
                onClick={() => handleNavigate(nextProduct)}
                className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white backdrop-blur-md shadow-2xl border border-slate-700/80 items-center justify-center hover:scale-110 active:scale-95 transition-all z-[75] cursor-pointer group"
                title={`${lang === "tr" ? "Sonraki" : "Next"}: ${nextProduct.name}`}
              >
                <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}

            <div className="hidden md:flex fixed top-4 left-1/2 -translate-x-1/2 z-[80] items-center gap-1.5 bg-slate-900/95 text-white backdrop-blur-xl px-3 py-1.5 rounded-full shadow-2xl border border-slate-700/80 max-w-md transition-all">
              <button
                type="button"
                onClick={() => handleNavigate(prevProduct)}
                disabled={!prevProduct}
                title={prevProduct ? `${lang === "tr" ? "Önceki" : "Previous"}: ${prevProduct.name}` : ""}
                className="px-2 py-1 hover:bg-white/20 rounded-full disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1 text-[11px] font-bold text-white shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="text-[10px]">{lang === "tr" ? "Önceki" : "Prev"}</span>
              </button>

              <div className="flex items-center gap-1.5 px-2 text-[11px] font-mono text-slate-300 truncate select-none border-x border-white/20">
                <span className="font-bold text-white">{currentIndex + 1}</span>
                <span className="opacity-40">/</span>
                <span>{segmentProducts.length}</span>
                {product.category && (
                  <span className="text-[10px] font-sans text-slate-300/90 truncate max-w-[130px] ml-1">
                    {product.category}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleNavigate(nextProduct)}
                disabled={!nextProduct}
                title={nextProduct ? `${lang === "tr" ? "Sonraki" : "Next"}: ${nextProduct.name}` : ""}
                className="px-2 py-1 hover:bg-white/20 rounded-full disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1 text-[11px] font-bold text-white shrink-0"
              >
                <span className="text-[10px]">{lang === "tr" ? "Sonraki" : "Next"}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}

        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 12 }}
          className="bg-white w-full max-w-4xl lg:max-w-5xl rounded-2xl md:rounded-3xl shadow-2xl relative z-10 overflow-hidden flex flex-col md:flex-row h-auto max-h-[96dvh] sm:max-h-[92dvh] md:max-h-[88dvh] border border-slate-200 mt-0"
        >
          {/* Mobile Dedicated Top Control Bar */}
          <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-100 shrink-0 z-30">
            <div className="flex items-center gap-1 bg-slate-50 px-1.5 py-1 rounded-xl border border-slate-200/80">
              <button
                onClick={shareProduct}
                type="button"
                className="p-1 text-slate-600 hover:text-indigo-600 rounded-md transition-colors cursor-pointer"
                title={lang === "tr" ? "Paylaş" : "Share"}
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={shareOnWhatsApp}
                type="button"
                className="p-1 text-emerald-600 hover:text-emerald-700 rounded-md transition-colors cursor-pointer"
                title="WhatsApp"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </button>
              <button
                onClick={copyLink}
                type="button"
                className="p-1 text-slate-600 hover:text-slate-900 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                title={lang === "tr" ? "Linki Kopyala" : "Copy Link"}
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
              </button>
            </div>

            {segmentProducts.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1 rounded-full shadow-sm border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNavigate(prevProduct)}
                  disabled={!prevProduct}
                  className="px-1.5 py-0.5 hover:bg-white/15 rounded-full disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-0.5 text-[11px] font-bold text-white"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="text-[10px]">{lang === "tr" ? "Önceki" : "Prev"}</span>
                </button>
                <div className="flex items-center gap-1 px-1.5 text-[11px] font-mono text-slate-300 select-none border-x border-white/20">
                  <span className="font-bold text-white">{currentIndex + 1}</span>
                  <span className="opacity-40">/</span>
                  <span>{segmentProducts.length}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate(nextProduct)}
                  disabled={!nextProduct}
                  className="px-1.5 py-0.5 hover:bg-white/15 rounded-full disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-0.5 text-[11px] font-bold text-white"
                >
                  <span className="text-[10px]">{lang === "tr" ? "Sonraki" : "Next"}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              type="button"
              className="p-2 bg-slate-900 text-white hover:bg-slate-800 rounded-full transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop Close Button */}
          <button
            onClick={onClose}
            type="button"
            className="hidden md:flex absolute top-3 right-3 p-2 bg-slate-900/90 text-white hover:bg-slate-800 rounded-full transition-all z-50 shadow-lg active:scale-95 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left Column: Media Gallery / Map Tour */}
          <ProductDetailMediaColumn
            product={product}
            store={store}
            lang={lang}
            productImages={productImages}
            activeImageIdx={activeImageIdx}
            setActiveImageIdx={setActiveImageIdx}
            activeViewMode={activeViewMode}
            setActiveViewMode={setActiveViewMode}
            setIsLightboxOpen={setIsLightboxOpen}
            getAnnotatedImageUrl={getAnnotatedImageUrl}
            shareProduct={shareProduct}
            shareOnWhatsApp={shareOnWhatsApp}
            copyLink={copyLink}
            isCopied={isCopied}
          />

          {/* Right Column: Product Details */}
          <div className="w-full md:w-[54%] lg:w-[52%] flex flex-col flex-1 min-h-0 md:max-h-[88dvh] bg-white overflow-hidden">
            <div className="flex-1 min-h-0 p-3.5 sm:p-4 md:p-5 overflow-y-auto no-scrollbar space-y-2.5">
              <ProductDetailContentHeader
                product={product}
                store={store}
                t={t}
                lang={lang}
                primaryColor={primaryColor}
                isLuxury={isLuxury}
                sector={sector}
                isStoreBookstore={isStoreBookstore}
                convertedPrice={convertedPrice}
                displayCurrency={displayCurrency}
                setDisplayCurrency={setDisplayCurrency}
                formatConvertedPrice={formatConvertedPrice}
                isDescExpanded={isDescExpanded}
                setIsDescExpanded={setIsDescExpanded}
                onSelectAuthor={onSelectAuthor}
                onClose={onClose}
              />

              {/* Technical & Culinary Specifications */}
              <SectorSpecs
                sector={
                  (store?.store_type as string) === "horeca" || sector === "horeca"
                    ? "horeca"
                    : product?.type === "vehicle" || store?.store_type === "motor_vehicle"
                      ? "automotive"
                      : product?.type === "real_estate" || store?.store_type === "real_estate"
                        ? "real_estate"
                        : isStoreBookstore
                          ? "bookstore"
                          : (sector || "product")
                }
                data={{
                  ...(product.sector_data || {}),
                  ...((store?.store_type as string) === "horeca" || sector === "horeca" ? {
                    calories: (product as any).calories || (product.sector_data as any)?.calories,
                    prep_time_min: (product as any).prep_time_min || (product.sector_data as any)?.prep_time_min,
                    portion_size: (product as any).portion_size || (product.sector_data as any)?.portion_size,
                    allergens: (product as any).allergens || (product.sector_data as any)?.allergens,
                    ingredients: (product as any).ingredients || (product.sector_data as any)?.ingredients || (product as any).recipe,
                  } : {}),
                  ...(product?.type === "vehicle" || store?.store_type === "motor_vehicle" ? {
                    hp: (product as any).hp || (product.sector_data as any)?.hp,
                    engine: (product as any).engine || (product.sector_data as any)?.engine,
                    transmission: (product as any).transmission || (product.sector_data as any)?.transmission,
                    fuel: (product as any).fuel || (product as any).fuel_type || (product.sector_data as any)?.fuel,
                    mileage: (product as any).current_mileage || (product.sector_data as any)?.current_mileage || (product as any).mileage,
                    paint_report: (product as any).paint_report || (product.sector_data as any)?.paint_report,
                    is_trade_in_available: (product as any).is_trade_in_available !== undefined ? (product as any).is_trade_in_available : (product.sector_data as any)?.is_trade_in_available,
                  } : {}),
                  ...(product?.type === "real_estate" || store?.store_type === "real_estate" ? {
                    square_meters: (product as any).square_meters || (product.sector_data as any)?.square_meters,
                    rooms: (product as any).rooms || (product.sector_data as any)?.rooms,
                    building_age: (product as any).building_age || (product.sector_data as any)?.building_age,
                    floor: (product as any).floor || (product.sector_data as any)?.floor,
                    furnished: Boolean(
                      (product as any).furnished === true ||
                      (product as any).furnished === "true" ||
                      (product as any).furnished === "esyali" ||
                      (product as any).furnished === "furnished" ||
                      (product.sector_data as any)?.furnished === true ||
                      (product.sector_data as any)?.furnished === "true" ||
                      (product.sector_data as any)?.furnished === "esyali" ||
                      (product.sector_data as any)?.furnished === "furnished" ||
                      (product.sector_data as any)?.furnished_status === "full" ||
                      (product.name || "").toLowerCase().includes("eşyalı") ||
                      (product.description || "").toLowerCase().includes("eşyalı")
                    ),
                    is_trade_in_available: (product as any).is_trade_in_available !== undefined ? (product as any).is_trade_in_available : (product.sector_data as any)?.is_trade_in_available,
                  } : {})
                }}
                category={product.category}
                name={product.name}
                description={product.description}
              />

              {(() => {
                const storeTypeNorm = String(store?.store_type || "").toLowerCase();
                const sectorNorm = String(
                  sector || (store as any)?.sector || store?.branding?.store_type || store?.branding?.page_layout_settings?.sector || ""
                ).toLowerCase();
                const isPortfolioUnified =
                  ["real_estate", "motor_vehicle", "automotive", "auto", "autolp", "auto_gallery", "portfolio"].includes(storeTypeNorm) ||
                  ["real_estate", "motor_vehicle", "automotive", "auto", "autolp", "auto_gallery", "portfolio"].includes(sectorNorm) ||
                  product?.type === "real_estate" ||
                  product?.type === "vehicle" ||
                  String(product?.id || "").startsWith("re_") ||
                  String(product?.id || "").startsWith("v_");
                const isHorecaUnified =
                  ["horeca", "cafe_restaurant"].includes(storeTypeNorm) ||
                  ["horeca", "cafe_restaurant"].includes(sectorNorm);
                const isRent =
                  product.sector_data?.listing_intent === "rent" ||
                  product.category?.toLowerCase().includes("kira") ||
                  product.category?.toLowerCase().includes("rent");

                return (
                  <>
                    {isPortfolioUnified && !isRent && (
                      <ListingFinancingCalculator
                        price={convertedPrice}
                        currency={store?.currency || product?.currency || "TRY"}
                        lang={lang}
                        store={store}
                      />
                    )}

                    <DigitalSignature storeName={store?.name || ""} lang={lang} isPortfolio={isPortfolioUnified} />

                    {hasVariants && (
                      <ProductDetailVariantSelector
                        product={product}
                        store={store}
                        lang={lang}
                        sector={sector}
                        convertedPrice={convertedPrice}
                        productVariants={productVariants}
                        productImages={productImages}
                        selectedVariant={selectedVariant}
                        setSelectedVariant={setSelectedVariant}
                        setActiveImageIdx={setActiveImageIdx}
                        variantViewMode={variantViewMode}
                        setVariantViewMode={setVariantViewMode}
                        dynamicAttributeGroups={dynamicAttributeGroups}
                        hasStructuredAttrs={hasStructuredAttrs}
                        selectedAttributes={selectedAttributes}
                        handleSelectAttribute={handleSelectAttribute}
                      />
                    )}

                    <ProductConversionExtras
                      product={product}
                      store={store}
                      lang={lang}
                      isOutOfStock={
                        !isPortfolioUnified &&
                        ((product.stock_quantity !== undefined &&
                          product.stock_quantity !== null &&
                          Number(product.stock_quantity) <= 0) ||
                          (branchStocks.length > 0 && branchStocks[selectedBranchIdx]?.stock <= 0) ||
                          Boolean(
                            selectedVariant &&
                              selectedVariant.stock_quantity !== undefined &&
                              Number(selectedVariant.stock_quantity) <= 0
                          ))
                      }
                      isPortfolio={isPortfolioUnified}
                      isHoreca={isHorecaUnified}
                      effectivePrice={convertedPrice}
                      sourceCurrency={store?.currency || product.currency || "TRY"}
                      allProducts={allProducts}
                      onNavigateProduct={(target) => handleNavigate(target)}
                    />
                  </>
                );
              })()}
            </div>

            {/* Sticky Bottom Action Bar */}
            <ProductDetailActionBar
              product={product}
              store={store}
              t={t}
              lang={lang}
              primaryColor={primaryColor}
              waPhone={waPhone}
              branchStocks={branchStocks}
              selectedBranchIdx={selectedBranchIdx}
              setSelectedBranchIdx={setSelectedBranchIdx}
              selectedVariant={selectedVariant}
              convertedPrice={convertedPrice}
              addToBasket={addToBasket}
              onClose={onClose}
            />
          </div>
        </motion.div>

        {/* Fullscreen Lightbox Overlay */}
        <ProductDetailLightbox
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          productName={product.name}
          productImages={productImages}
          activeImageIdx={activeImageIdx}
          setActiveImageIdx={setActiveImageIdx}
          getAnnotatedImageUrl={getAnnotatedImageUrl}
        />
      </div>
    </APIProvider>
  );
};
