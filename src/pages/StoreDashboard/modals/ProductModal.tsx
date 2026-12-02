import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import { X, Plus, Trash2, Search, Flame, Sparkles, Camera, Upload, Palette, History, BookOpen, Check, Star, Award, Crown, Clock, Tag, Loader2, TrendingUp, ExternalLink, Layers, Unlink, MapPin, ArrowRightLeft, Languages, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { MultiImageUploader } from "../../../components/MultiImageUploader";
import { api } from "../../../services/api";
import { compressImageToWebP, normalizeImageUrl } from "../../../utils/imageUtils";
import { VariantMatrixManager } from "../../../components/dashboard/VariantMatrixManager";
import { MarketplaceProductFields } from "../../../components/marketplace/MarketplaceProductFields";
import ProductMovementModal from "../../../components/ProductMovementModal";
import { BookstoreSectorSpecs } from "../../../components/bookstore/BookstoreSectorSpecs";
import { getConnectedMarketplaces } from "../../../utils/marketplaceEStores";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { getSectorBadges, extractProductLabels } from "../../../data/bookstoreBadges";
import { matchProductSearch } from "../../../lib/searchUtils";
import { ProductPlacementSection } from "../warehouse/ProductPlacementSection";
import { isStoreMultilangEnabled } from "../../../utils/storefrontTranslation";

interface ProductModalProps {
  showProductModal: boolean;
  setShowProductModal: (show: boolean) => void;
  editingProduct: any;
  setEditingProduct: (p: any) => void;
  handleAddProduct?: (e: React.FormEvent) => void;
  isTr: boolean;
  lang: string;
  branding: any;
  translations: any;
  products?: any[];
  initialTab?: 'general' | 'variants' | 'placement';
  onPlacementChanged?: () => void;
}

export const ProductModal = ({
  showProductModal,
  setShowProductModal,
  editingProduct,
  setEditingProduct,
  handleAddProduct,
  isTr,
  lang,
  branding,
  translations: t,
  products = [],
  initialTab = 'general',
  onPlacementChanged,
}: ProductModalProps) => {
  const formRef = useRef<HTMLFormElement>(null);
  const [productImageUrl, setProductImageUrl] = useState("");
  const [productExtraImages, setProductExtraImages] = useState<string[]>([]);
  const [newExtraImageUrl, setNewExtraImageUrl] = useState("");
  const [productType, setProductType] = useState<string>("product");
  const [activeTab, setActiveTab] = useState<'general' | 'variants' | 'placement' | 'marketplaces'>('general');
  const [quickPlacementBranches, setQuickPlacementBranches] = useState<any[] | null>(null);
  const [placementRefreshKey, setPlacementRefreshKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [selectedCategory2, setSelectedCategory2] = useState("");
  const [selectedSubCategory2, setSelectedSubCategory2] = useState("");
  const [isNewCategoryMode, setIsNewCategoryMode] = useState(false);
  const [isNewSubCategoryMode, setIsNewSubCategoryMode] = useState(false);
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [hbCategories, setHbCategories] = useState<any[]>([]);
  const [loadingHbCategories, setLoadingHbCategories] = useState(false);
  
  const [activeVariantIngredientSelector, setActiveVariantIngredientSelector] = useState<string | null>(null);
  const [variantIngredientSearch, setVariantIngredientSearch] = useState("");
  const [recipeItems, setRecipeItems] = useState<any[]>([]);
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [showIngredientSelector, setShowIngredientSelector] = useState(false);

  // HoReCaLP Allergen and Nutrition States
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [calories, setCalories] = useState<number | string>("");
  const [prepTimeMin, setPrepTimeMin] = useState<number | string>("");
  const [portionSize, setPortionSize] = useState<string>("");
  const [protein, setProtein] = useState<number | string>("");
  const [carbs, setCarbs] = useState<number | string>("");
  const [fat, setFat] = useState<number | string>("");
  const [sugar, setSugar] = useState<number | string>("");
  const [fiber, setFiber] = useState<number | string>("");
  const [allergenWarning, setAllergenWarning] = useState<string>("");

  // Bookstore Curated Badges State
  const [selectedBookBadges, setSelectedBookBadges] = useState<string[]>([]);

  // ShopLP Retail Variant Matrix States
  const [variantBarcodeMode, setVariantBarcodeMode] = useState<'individual' | 'shared'>('individual');
  const [showMatrixGenerator, setShowMatrixGenerator] = useState(false);
  const [matrixColors, setMatrixColors] = useState("");
  const [matrixSizes, setMatrixSizes] = useState("");
  const [showMovementModal, setShowMovementModal] = useState(false);

  const domainId = resolveDomainId(branding);
  const isCafeRestaurant = domainId === 'HORECA' || domainId === 'HOTEL';
  const isPortfolio = domainId === 'REAL_ESTATE' || domainId === 'AUTOMOTIVE';
  const isBookstore = domainId === 'BOOKSTORE';
  const isShopLp = domainId === 'RETAIL' || domainId === 'BOOKSTORE';
  const isMultilangEnabled = isStoreMultilangEnabled(branding);
  const connectedMarketplaces = useMemo(() => getConnectedMarketplaces(branding), [branding]);
  const isMarketplaceEnabled = isShopLp && connectedMarketplaces.hasAnyConnected;

  // Opt-in Storefront English Translation States
  const [showEnTranslationPanel, setShowEnTranslationPanel] = useState(false);
  const [enName, setEnName] = useState("");
  const [enDescription, setEnDescription] = useState("");
  const [enCategory, setEnCategory] = useState("");
  const [enSubCategory, setEnSubCategory] = useState("");
  const [translatingSingleProduct, setTranslatingSingleProduct] = useState(false);

  useEffect(() => {
    if (showProductModal && isMarketplaceEnabled && connectedMarketplaces.hepsiburada) {
      setLoadingHbCategories(true);
      api.getHepsiburadaCategories(branding?.id || branding?.store_id)
        .then(res => {
          if (res.data?.categories) setHbCategories(res.data.categories);
          else if (Array.isArray(res.categories)) setHbCategories(res.categories);
        })
        .catch(err => console.error("HB Cat Fetch Error:", err))
        .finally(() => setLoadingHbCategories(false));
    }
  }, [showProductModal, isMarketplaceEnabled, connectedMarketplaces.hepsiburada]);

  const handleVariantImageUpload = async (vIdx: number, file: File) => {
    try {
      const compressed = await compressImageToWebP(file);
      const formData = new FormData();
      formData.append('file', compressed);
      const res = await api.uploadFile(formData);
      if (res && res.url) {
        setVariants((prev) => {
          const next = [...prev];
          next[vIdx] = { ...next[vIdx], image_url: res.url };
          return next;
        });
      } else if (res && res.error) {
        alert(isTr ? `Görsel yükleme hatası: ${res.error}` : `Image upload error: ${res.error}`);
      }
    } catch (err) {
      console.error("Variant image upload error:", err);
    }
  };

  const [isPublishingToHb, setIsPublishingToHb] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [generatingAiDesc, setGeneratingAiDesc] = useState(false);
  const [marketPrices, setMarketPrices] = useState<any>(null);

  const handleGenerateProductAiDesc = async () => {
    const nameInput = document.querySelector('form input[name="name"]') as HTMLInputElement;
    const brandInput = document.querySelector('form input[name="brand"]') as HTMLInputElement;
    const barcodeInput = document.querySelector('form input[name="barcode"]') as HTMLInputElement;
    const descArea = document.querySelector('form textarea[name="description"]') as HTMLTextAreaElement;

    const productName = nameInput?.value?.trim() || editingProduct?.name || "";
    if (!productName) {
      alert(isTr ? "Lütfen önce ürün adını giriniz!" : "Please enter the product name first!");
      return;
    }

    try {
      setGeneratingAiDesc(true);
      const token = localStorage.getItem("token");
      const res = await fetch("/api/store/ai/generate-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          name: productName,
          category: selectedCategory || editingProduct?.category || "",
          sub_category: selectedSubCategory || editingProduct?.sub_category || "",
          brand: brandInput?.value?.trim() || editingProduct?.brand || "",
          barcode: barcodeInput?.value?.trim() || editingProduct?.barcode || "",
          sector: isCafeRestaurant ? "horeca" : "retail",
          lang: isTr ? "tr" : "en"
        })
      });
      const data = await res.json();
      const generatedDesc = data?.description || data?.text || "";
      const generatedBrand = data?.brand || data?.suggestedBrand || "";
      if (generatedDesc) {
        if (descArea) {
          descArea.value = generatedDesc;
          descArea.dispatchEvent(new Event("input", { bubbles: true }));
          descArea.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (editingProduct) {
          setEditingProduct((prev: any) => ({
            ...prev,
            description: generatedDesc,
            brand: (!prev?.brand && generatedBrand) ? generatedBrand : prev?.brand
          }));
        }
        if (!isCafeRestaurant && generatedBrand && brandInput && !brandInput.value.trim()) {
          brandInput.value = generatedBrand;
          brandInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (isCafeRestaurant) {
          if (data.calories !== undefined && data.calories !== null) setCalories(data.calories);
          if (data.prep_time_min !== undefined && data.prep_time_min !== null) setPrepTimeMin(data.prep_time_min);
          if (data.portion_size) setPortionSize(data.portion_size);
          if (data.protein !== undefined && data.protein !== null) setProtein(data.protein);
          if (data.carbs !== undefined && data.carbs !== null) setCarbs(data.carbs);
          if (data.fat !== undefined && data.fat !== null) setFat(data.fat);
        }
      } else {
        alert(data?.error || (isTr ? "Açıklama üretilemedi." : "Could not generate description."));
      }
    } catch (err: any) {
      console.error("AI product description error:", err);
      alert(isTr ? "Yapay zeka açıklaması oluşturulurken hata oluştu." : "Failed to generate AI description.");
    } finally {
      setGeneratingAiDesc(false);
    }
  };

  const handleTranslateSingleProduct = async () => {
    const formEl = formRef.current;
    const nameInput = formEl?.querySelector('input[name="name"]') as HTMLInputElement | null;
    const descArea = formEl?.querySelector('textarea[name="description"]') as HTMLTextAreaElement | null;
    const srcName = nameInput?.value?.trim() || editingProduct?.name || "";
    const srcDesc = descArea?.value?.trim() || editingProduct?.description || "";

    if (!srcName) {
      toast.error(isTr ? "Önce ürün adını giriniz." : "Please enter product name first.");
      return;
    }

    try {
      setTranslatingSingleProduct(true);
      const res = await api.translateStoreProducts({
        storeId: branding?.id ? Number(branding.id) : undefined,
        productId: editingProduct?.id ? Number(editingProduct.id) : undefined,
        name: srcName,
        description: srcDesc,
        category: selectedCategory || editingProduct?.category || "",
        sub_category: selectedSubCategory || editingProduct?.sub_category || "",
        saveToDb: false,
      });
      const data = res?.data || res;
      if (data?.success && data?.translation) {
        setEnName(data.translation.name || "");
        setEnDescription(data.translation.description || "");
        setEnCategory(data.translation.category || "");
        setEnSubCategory(data.translation.sub_category || "");
        setShowEnTranslationPanel(true);
        toast.success(isTr ? "İngilizce çeviri hazırlandı. Kaydettiğinizde vitrine yansıyacaktır." : "English translation ready.");
      } else {
        throw new Error(data?.error || "Translation failed");
      }
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Çeviri oluşturulamadı." : "Could not translate product."));
    } finally {
      setTranslatingSingleProduct(false);
    }
  };

  const handleAutoLookup = async () => {
    // Find barcode input from modal form
    const barcodeInput = document.querySelector('form input[name="barcode"]') as HTMLInputElement || 
                         document.querySelector('input[name="barcode"]') as HTMLInputElement;
    const barcodeVal = barcodeInput?.value?.trim();
    if (!barcodeVal || barcodeVal.length < 5) {
      alert(isTr ? "Lütfen önce geçerli bir ISBN / barkod giriniz (örn: 9789752128262)!" : "Please enter a valid ISBN/barcode first!");
      return;
    }
    try {
      setLookupLoading(true);
      const res = await api.lookupBarcode(barcodeVal, branding?.id || branding?.store_id);
      const dataObj = res?.data || res;
      if (dataObj && (dataObj.success || dataObj.data || dataObj.name)) {
        const d = dataObj.data || dataObj;
        
        const setValAndTrigger = (selector: string, val?: string) => {
          if (!val) return;
          const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
          if (el) {
            el.value = val;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        };

        setValAndTrigger('form input[name="name"]', d.name);
        setValAndTrigger('form input[name="author"]', d.author);
        setValAndTrigger('form input[name="brand"]', d.publisher || d.brand);
        setValAndTrigger('form input[name="category"]', d.category);
        setValAndTrigger('form input[name="sub_category"]', d.sub_category);
        setValAndTrigger('form textarea[name="description"]', d.description);
        setValAndTrigger('form input[name="image_url"]', d.image_url);

        if (d.market_prices) {
          setMarketPrices(d.market_prices);
          const priceEl = document.querySelector('form input[name="price"]') as HTMLInputElement;
          if (priceEl && (!priceEl.value || parseFloat(priceEl.value) === 0)) {
            const suggested = d.market_prices.suggested_price || d.market_prices.min_price || d.market_prices.avg_price;
            if (suggested && suggested > 0) {
              setValAndTrigger('form input[name="price"]', suggested.toString());
            }
          }
        } else {
          setMarketPrices(null);
        }

        if (d.image_url) {
          setProductImageUrl(d.image_url);
        }

        if (editingProduct) {
          setEditingProduct((prev: any) => ({
            ...prev,
            name: d.name || prev?.name,
            author: d.author || prev?.author,
            brand: d.publisher || d.brand || prev?.brand,
            category: d.category || prev?.category,
            sub_category: d.sub_category || prev?.sub_category,
            description: d.description || prev?.description,
            image_url: d.image_url || prev?.image_url,
            market_prices: d.market_prices || prev?.market_prices
          }));
        }

        const priceInfoText = d.market_prices 
          ? `\n\n📊 Piyasa Fiyat Analizi Bulundu:\n• Önerilen / Canlı Fiyat: ₺${(d.market_prices.suggested_price || d.market_prices.min_price)?.toFixed(2)}\n• Piyasa Aralığı: ₺${d.market_prices.min_price?.toFixed(2)} - ₺${d.market_prices.max_price?.toFixed(2)}`
          : '';

        alert(isTr 
          ? `Kitap bilgileri ve piyasa analizi başarıyla getirildi:\n\n• Eser: ${d.name}\n• Yazar: ${d.author || 'Belirtilmemiş'}\n• Yayıncı: ${d.publisher || d.brand || 'Belirtilmemiş'}${priceInfoText}` 
          : `Book details retrieved successfully!\n\n• Title: ${d.name}\n• Author: ${d.author || 'Not specified'}\n• Publisher: ${d.publisher || d.brand || 'Not specified'}${priceInfoText}`);
      } else {
        alert(dataObj?.error || (isTr ? "Kataloglarda bu ISBN numarasına ait kitap bulunamadı." : "Book not found in catalogs."));
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.message || (isTr ? "Kitap bilgisi getirilemedi" : "Failed to lookup book");
      alert(errMsg);
    } finally {
      setLookupLoading(false);
    }
  };

  useEffect(() => {
    if (showProductModal && hbCategories.length === 0) {
      setLoadingHbCategories(true);
      api.getHepsiburadaCategories(branding?.id)
        .then((res: any) => {
          const data = res.data?.categories || res.categories || res.data || [];
          if (Array.isArray(data) && data.length > 0) {
            setHbCategories(data);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingHbCategories(false));
    }
  }, [showProductModal]);

  const handleDirectPublishToHb = async () => {
    if (!editingProduct?.id) {
      alert(isTr ? "Lütfen önce ürünü kaydedin." : "Please save the product first.");
      return;
    }
    if (!editingProduct.barcode || !String(editingProduct.barcode).trim()) {
      alert(isTr ? "Hepsiburada'da ilana açmak için ürünün geçerli bir barkodu olmalıdır!" : "Barcode is required to publish on Hepsiburada!");
      return;
    }
    try {
      setIsPublishingToHb(true);
      const res = await api.publishHepsiburadaProduct(editingProduct.id, branding?.id || branding?.store_id);
      const data = res.data || res;
      if (data?.success) {
        if (data.marketplace_data || data.hepsiburadaSku) {
          setEditingProduct((prev: any) => ({
            ...prev,
            is_hepsiburada_active: true,
            hepsiburada_sku: data.hepsiburadaSku || prev?.hepsiburada_sku,
            marketplace_data: data.marketplace_data || prev?.marketplace_data
          }));
        }
        alert(isTr ? (data.message || "Ürün Hepsiburada'ya başarıyla gönderildi / ilana açıldı!") : "Product published to Hepsiburada!");
      } else {
        alert(data?.error || (isTr ? "Aktarım başarısız" : "Publish failed"));
      }
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || (isTr ? "Aktarım başarısız" : "Publish failed"));
    } finally {
      setIsPublishingToHb(false);
    }
  };

  const scrollToLatestVariant = (targetId?: string) => {
    setTimeout(() => {
      if (targetId) {
        const el = document.getElementById(`variant_card_${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const firstInput = el.querySelector('input');
          if (firstInput) (firstInput as HTMLInputElement).focus();
          return;
        }
      }
      const allCards = document.querySelectorAll('[id^="variant_card_"]');
      if (allCards.length > 0) {
        const lastCard = allCards[allCards.length - 1];
        lastCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const firstInput = lastCard.querySelector('input');
        if (firstInput) (firstInput as HTMLInputElement).focus();
      }
    }, 120);
  };

  const fetchRecipe = async (prodId: number) => {
    try {
      const res = await api.getProductRecipe(prodId, branding.id);
      if (res && res.items) {
        setRecipeItems(res.items);
      }
    } catch (error) {
      console.error("Fetch recipe error:", error);
    }
  };

  const categoriesList = React.useMemo(() => {
    const orderedOps: string[] = [];
    const seen = new Set<string>();
    // Preserve exact operator_categories order first
    if (branding?.operator_categories && Array.isArray(branding.operator_categories)) {
      branding.operator_categories.forEach((c: any) => {
        const name = typeof c === "string" ? c.trim() : (c && typeof c === "object" && typeof c.name === "string" ? c.name.trim() : "");
        if (name && !seen.has(name)) {
          seen.add(name);
          orderedOps.push(name);
        }
      });
    }
    const extra: string[] = [];
    const addExtra = (val?: any) => {
      if (val && typeof val === "string") {
        const clean = val.trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          extra.push(clean);
        }
      }
    };
    if (products && Array.isArray(products)) {
      products.forEach((p: any) => {
        addExtra(p.category);
        addExtra(p.category_2);
      });
    }
    addExtra(editingProduct?.category);
    addExtra(editingProduct?.category_2);
    return [...orderedOps, ...extra.sort((a, b) => a.localeCompare(b, "tr"))];
  }, [products, branding?.operator_categories, editingProduct?.category, editingProduct?.category_2]);

  const subCategoriesMap = React.useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (branding?.operator_categories && Array.isArray(branding.operator_categories)) {
      branding.operator_categories.forEach((c: any) => {
        if (c && typeof c === "object" && c.name && Array.isArray(c.sub_categories)) {
          const catName = String(c.name).trim();
          if (catName) {
            if (!map.has(catName)) map.set(catName, new Set());
            c.sub_categories.forEach((s: string) => {
              if (s && typeof s === "string" && s.trim()) map.get(catName)!.add(s.trim());
            });
          }
        }
      });
    }
    if (products && Array.isArray(products)) {
      products.forEach((p: any) => {
        if (p.category && p.sub_category) {
          const cat = String(p.category).trim();
          const sub = String(p.sub_category).trim();
          if (cat && sub) {
            if (!map.has(cat)) map.set(cat, new Set());
            map.get(cat)!.add(sub);
          }
        }
        if (p.category_2 && p.sub_category_2) {
          const cat2 = String(p.category_2).trim();
          const sub2 = String(p.sub_category_2).trim();
          if (cat2 && sub2) {
            if (!map.has(cat2)) map.set(cat2, new Set());
            map.get(cat2)!.add(sub2);
          }
        }
      });
    }
    if (editingProduct?.category && editingProduct?.sub_category) {
      const cat = String(editingProduct.category).trim();
      const sub = String(editingProduct.sub_category).trim();
      if (cat && sub) {
        if (!map.has(cat)) map.set(cat, new Set());
        map.get(cat)!.add(sub);
      }
    }
    return map;
  }, [products, branding?.operator_categories, editingProduct?.category, editingProduct?.sub_category]);

  const storeDefaultTaxRateStr = useMemo(() => {
    if (
      branding?.default_tax_rate !== undefined &&
      branding?.default_tax_rate !== null &&
      String(branding.default_tax_rate).trim() !== "" &&
      !isNaN(Number(branding.default_tax_rate))
    ) {
      return String(Number(branding.default_tax_rate));
    }
    return "20";
  }, [branding?.default_tax_rate]);

  const resolveConfiguredVatRate = (catName?: string): string => {
    const cleanCat = String(catName || "").trim().toLocaleLowerCase("tr-TR");
    if (cleanCat) {
      if (Array.isArray(branding?.category_tax_rules)) {
        const matchedRule = branding.category_tax_rules.find(
          (r: any) =>
            r &&
            String(r.category || "").trim().toLocaleLowerCase("tr-TR") === cleanCat &&
            r.taxRate !== undefined &&
            r.taxRate !== null &&
            String(r.taxRate).trim() !== "" &&
            !isNaN(Number(r.taxRate))
        );
        if (matchedRule) return String(Number(matchedRule.taxRate));
      }
      if (Array.isArray(branding?.operator_categories)) {
        const matchedOp = branding.operator_categories.find(
          (c: any) =>
            c &&
            String(c.name || "").trim().toLocaleLowerCase("tr-TR") === cleanCat &&
            c.tax_rate !== undefined &&
            c.tax_rate !== null &&
            String(c.tax_rate).trim() !== "" &&
            !isNaN(Number(c.tax_rate))
        );
        if (matchedOp) return String(Number(matchedOp.tax_rate));
      }
      if (cleanCat === "kitap") return "0";
    }
    return storeDefaultTaxRateStr;
  };

  const [productTaxRate, setProductTaxRate] = useState<string>(storeDefaultTaxRateStr);
  const [isTaxManuallyEdited, setIsTaxManuallyEdited] = useState<boolean>(false);

  const availableVatPresets = useMemo(() => {
    const rateSet = new Set<string>();
    rateSet.add(storeDefaultTaxRateStr);
    if (Array.isArray(branding?.category_tax_rules)) {
      branding.category_tax_rules.forEach((r: any) => {
        if (r?.taxRate !== undefined && r?.taxRate !== null && !isNaN(Number(r.taxRate))) {
          rateSet.add(String(Number(r.taxRate)));
        }
      });
    }
    ["20", "18", "16", "10", "8", "5", "1", "0"].forEach((r) => rateSet.add(r));
    if (productTaxRate.trim() !== "" && !isNaN(Number(productTaxRate))) {
      rateSet.add(String(Number(productTaxRate)));
    }
    return Array.from(rateSet).sort((a, b) => Number(b) - Number(a));
  }, [storeDefaultTaxRateStr, branding?.category_tax_rules, productTaxRate]);

  useEffect(() => {
    if (showProductModal) {
      setMarketPrices(editingProduct?.market_prices || null);
      if (editingProduct?.id && isCafeRestaurant) {
        fetchRecipe(editingProduct.id);
      } else {
        setRecipeItems([]);
      }
      const mainImg = (editingProduct?.image_url || "").trim();
      setProductImageUrl(mainImg);
      let rawImgs: string[] = [];
      if (Array.isArray(editingProduct?.images)) {
        rawImgs = editingProduct.images;
      } else if (typeof editingProduct?.images === "string" && editingProduct.images.trim()) {
        try {
          const parsed = JSON.parse(editingProduct.images);
          if (Array.isArray(parsed)) rawImgs = parsed;
        } catch {}
      }
      const extras = rawImgs
        .map((u: any) => String(u || "").trim())
        .filter((u: string) => Boolean(u) && u !== mainImg);
      setProductExtraImages(Array.from(new Set(extras)));
      setNewExtraImageUrl("");
      setProductType(editingProduct?.product_type || "product");
      const cat = editingProduct?.category || "";
      const sub = editingProduct?.sub_category || "";
      setSelectedCategory(cat);
      setSelectedSubCategory(sub);
      setSelectedCategory2(editingProduct?.category_2 || "");
      setSelectedSubCategory2(editingProduct?.sub_category_2 || "");

      const configuredVat = resolveConfiguredVatRate(cat);
      const hasExplicitProductTax =
        editingProduct?.tax_rate !== undefined &&
        editingProduct?.tax_rate !== null &&
        String(editingProduct.tax_rate).trim() !== "" &&
        !isNaN(Number(editingProduct.tax_rate));
      const productTaxStr = hasExplicitProductTax ? String(Number(editingProduct.tax_rate)) : configuredVat;
      // Reflect configured default/category VAT directly when product is new or was left at static fallback 20 while store default/category rule differs
      const initialVat =
        !editingProduct?.id || !hasExplicitProductTax || (productTaxStr === "20" && configuredVat !== "20")
          ? configuredVat
          : productTaxStr;
      setProductTaxRate(initialVat);
      setIsTaxManuallyEdited(false);

      setActiveTab(
        initialTab === 'placement' && isShopLp && editingProduct?.id
          ? 'placement'
          : initialTab === 'variants'
          ? 'variants'
          : 'general'
      );
      let parsedVars: any[] = [];
      if (Array.isArray(editingProduct?.variants)) {
        parsedVars = editingProduct.variants;
      } else if (typeof editingProduct?.variants === "string" && editingProduct.variants.trim()) {
        try {
          const parsed = JSON.parse(editingProduct.variants);
          if (Array.isArray(parsed)) parsedVars = parsed;
        } catch {}
      }
      const pHasVariants = parsedVars.length > 0;
      setHasVariants(pHasVariants);
      setVariants(parsedVars);

      // Parse and set Allergens & Nutrition
      let initialAllergens: string[] = [];
      if (Array.isArray(editingProduct?.allergens)) {
        initialAllergens = editingProduct.allergens;
      } else if (typeof editingProduct?.allergens === 'string') {
        try {
          initialAllergens = JSON.parse(editingProduct.allergens);
        } catch {
          initialAllergens = [];
        }
      }
      setSelectedAllergens(initialAllergens);
      setCalories(editingProduct?.calories || "");
      setPrepTimeMin(editingProduct?.prep_time_min || "");
      setPortionSize(editingProduct?.portion_size || "");
      setProtein(editingProduct?.protein || editingProduct?.sector_data?.protein || "");
      setCarbs(editingProduct?.carbs || editingProduct?.sector_data?.carbs || "");
      setFat(editingProduct?.fat || editingProduct?.sector_data?.fat || "");
      setSugar(editingProduct?.sugar || editingProduct?.sector_data?.sugar || "");
      setFiber(editingProduct?.fiber || editingProduct?.sector_data?.fiber || "");
      setAllergenWarning(editingProduct?.allergen_warning || editingProduct?.sector_data?.allergen_warning || "");

      if (isBookstore) {
        setSelectedBookBadges(extractProductLabels(editingProduct));
      } else {
        setSelectedBookBadges([]);
      }

      const hasCategories = categoriesList.length > 0;
      const warrantsNewCat = cat ? !categoriesList.includes(cat) : !hasCategories;
      setIsNewCategoryMode(warrantsNewCat);

      const availableSubs = cat ? Array.from(subCategoriesMap.get(cat) || []) : [];
      const warrantsNewSub = sub ? !availableSubs.includes(sub) : availableSubs.length === 0;
      setIsNewSubCategoryMode(warrantsNewSub);

      // Load English translation from sector_data if present
      let parsedSd: any = editingProduct?.sector_data || {};
      if (typeof parsedSd === "string") {
        try { parsedSd = JSON.parse(parsedSd); } catch { parsedSd = {}; }
      }
      const enTr = parsedSd?.translations?.en || {};
      const initEnName = enTr.name || enTr.name_en || editingProduct?.name_en || "";
      const initEnDesc = enTr.description || enTr.description_en || editingProduct?.description_en || "";
      setEnName(initEnName);
      setEnDescription(initEnDesc);
      setEnCategory(enTr.category || enTr.category_en || "");
      setEnSubCategory(enTr.sub_category || enTr.sub_category_en || "");
      setShowEnTranslationPanel(Boolean(initEnName || initEnDesc));
    } else {
      setProductImageUrl("");
      setProductExtraImages([]);
      setNewExtraImageUrl("");
      setProductType("product");
      setSelectedCategory("");
      setSelectedSubCategory("");
      setSelectedCategory2("");
      setSelectedSubCategory2("");
      setHasVariants(false);
      setVariants([]);
      setSelectedAllergens([]);
      setSelectedBookBadges([]);
      setCalories("");
      setPrepTimeMin("");
      setPortionSize("");
      setIsNewCategoryMode(false);
      setIsNewSubCategoryMode(false);
      setRecipeItems([]);
      setQuickPlacementBranches(null);
      setEnName("");
      setEnDescription("");
      setEnCategory("");
      setEnSubCategory("");
      setShowEnTranslationPanel(false);
      setProductTaxRate(resolveConfiguredVatRate(""));
      setIsTaxManuallyEdited(false);
    }
  }, [showProductModal, editingProduct?.id, isBookstore, initialTab, isShopLp, storeDefaultTaxRateStr]);

  useEffect(() => {
    if (!showProductModal || !isShopLp || !editingProduct?.id) {
      setQuickPlacementBranches(null);
      return;
    }
    const resolvedStoreId = Number(branding?.id || branding?.store_id || editingProduct.store_id);
    if (!resolvedStoreId) return;
    let cancelled = false;
    api.getProductPlacement(Number(editingProduct.id), resolvedStoreId)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.branches)) {
          setQuickPlacementBranches(res.branches);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showProductModal, editingProduct?.id, isShopLp, branding?.id, branding?.store_id, placementRefreshKey]);

  const toggleBookBadge = (badgeId: string) => {
    setSelectedBookBadges((prev) => {
      const exists = prev.some((b) => b.toLowerCase() === badgeId.toLowerCase());
      if (exists) {
        return prev.filter((b) => b.toLowerCase() !== badgeId.toLowerCase());
      } else {
        return [...prev, badgeId];
      }
    });
  };

  const handleCategoryChange = (val: string) => {
    setSelectedCategory(val);
    setSelectedSubCategory("");

    if (!isTaxManuallyEdited) {
      setProductTaxRate(resolveConfiguredVatRate(val));
    }

    const availableSubs = val ? Array.from(subCategoriesMap.get(val) || []) : [];
    setIsNewSubCategoryMode(availableSubs.length === 0);

    if (editingProduct) {
      setEditingProduct((prev: any) => ({
        ...prev,
        category: val,
        sub_category: ""
      }));
    }
  };

  const handleCategoryTextChange = (val: string) => {
    setSelectedCategory(val);
    setIsNewSubCategoryMode(true);
    setSelectedSubCategory("");

    if (!isTaxManuallyEdited) {
      setProductTaxRate(resolveConfiguredVatRate(val));
    }

    if (editingProduct) {
      setEditingProduct((prev: any) => ({
        ...prev,
        category: val,
        sub_category: ""
      }));
    }
  };

  const handleSubCategoryChange = (val: string) => {
    setSelectedSubCategory(val);
    if (editingProduct) {
      setEditingProduct((prev: any) => ({
        ...prev,
        sub_category: val
      }));
    }
  };

  const handleConvertToSingleProduct = (switchToGeneral = true) => {
    const form = formRef.current;
    if (form && variants.length > 0) {
      const priceInput = form.querySelector('input[name="price"]') as HTMLInputElement | null;
      const stockInput = form.querySelector('input[name="stock_quantity"]') as HTMLInputElement | null;
      const barcodeInput = form.querySelector('input[name="barcode"]') as HTMLInputElement | null;
      const skuInput = form.querySelector('input[name="product_code"]') as HTMLInputElement | null;

      if (priceInput) {
        const curPrice = parseFloat(String(priceInput.value || "").replace(",", "."));
        if (!curPrice || curPrice <= 0) {
          const validPrices = variants
            .map((v: any) => parseFloat(String(v?.price ?? "").replace(",", ".")))
            .filter((p: number) => !isNaN(p) && p > 0);
          if (validPrices.length > 0) {
            priceInput.value = String(Math.min(...validPrices));
          }
        }
      }

      if (stockInput) {
        const curStock = parseFloat(String(stockInput.value || "").replace(",", "."));
        if (isNaN(curStock) || curStock <= 0) {
          const totalVarStock = variants.reduce((acc: number, v: any) => acc + (Number(v?.stock_quantity ?? v?.stock) || 0), 0);
          if (totalVarStock > 0) {
            stockInput.value = String(totalVarStock);
          }
        }
      }

      if (barcodeInput) {
        const curBarcode = String(barcodeInput.value || "").trim();
        if ((!curBarcode || curBarcode.startsWith("VAR-")) && variants.length === 1 && variants[0]?.barcode) {
          barcodeInput.value = String(variants[0].barcode).trim().replace(/-1$/, "");
        }
      }

      if (skuInput && !String(skuInput.value || "").trim() && variants.length === 1 && variants[0]?.sku) {
        const candidateSku = String(variants[0].sku).trim();
        if (!candidateSku.endsWith("-V1")) {
          skuInput.value = candidateSku;
        }
      }
    }

    setVariants([]);
    setHasVariants(false);
    if (switchToGeneral) {
      setActiveTab("general");
    }
    toast.success(
      isTr
        ? "Varyantlar kaldırıldı. Kalıcı olması için 'Ürünü Kaydet' butonuna basın."
        : "Variants cleared. Click 'Save Product' to save as a single product."
    );
  };

  if (!showProductModal) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-0 sm:p-2.5 sm:p-3 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 4 }}
        className="bg-white rounded-none sm:rounded-2xl shadow-2xl w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl h-[100dvh] sm:h-auto sm:max-h-[95dvh] flex flex-col overflow-hidden animate-fade-in border-0 sm:border border-slate-200"
      >
        {/* COMPACT MODAL HEADER */}
        <div className="px-3 sm:px-4 py-2 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {isBookstore && <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />}
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-medium uppercase tracking-wider text-white flex items-center gap-1.5 truncate">
                <span className="truncate">
                  {editingProduct
                    ? isTr
                      ? isBookstore ? "Eseri Düzenle" : "Ürünü Düzenle"
                      : isBookstore ? "Edit Book" : "Edit Product"
                    : isTr
                    ? isBookstore ? "Yeni Eser Ekle" : "Yeni Ürün Ekle"
                    : isBookstore ? "Add Book" : "New Product"}
                </span>
                {hasVariants && (
                  <span className="px-1.5 py-0.2 bg-indigo-500/20 text-indigo-300 text-[9px] font-medium rounded border border-indigo-500/30 shrink-0">
                    Varyantlı
                  </span>
                )}
              </h3>
              <p className="text-[10px] text-slate-300 leading-none mt-0.5 hidden sm:block truncate">
                {editingProduct?.name
                  ? `${editingProduct.name}${editingProduct?.barcode ? ` • ${editingProduct.barcode}` : ""}`
                  : isTr
                  ? isBookstore ? "Eser künyesi, vitrin ve fiyatlandırma." : "Stok, fiyat ve vitrin tanımları."
                  : isBookstore ? "Book details and pricing." : "Product details and pricing."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {editingProduct?.id && (
              <button
                type="button"
                onClick={() => setShowMovementModal(true)}
                className="px-2 sm:px-2.5 py-1 bg-indigo-600/40 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-400/30 rounded-lg text-[10px] sm:text-[11px] font-medium flex items-center gap-1 transition-all shadow-xs cursor-pointer"
                title={isTr ? "Ürün Hareketleri & Ekstresi" : "Product Movement & Statement"}
              >
                <History className="h-3.5 w-3.5" />
                <span>{isTr ? "Ekstre" : "Statement"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowProductModal(false);
                setEditingProduct(null);
                if (typeof window !== 'undefined' && sessionStorage.getItem('returnToMarketplaceModal') === 'true') {
                  sessionStorage.removeItem('returnToMarketplaceModal');
                  setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('reopenMarketplaceModal'));
                  }, 50);
                }
              }}
              className="p-1 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white border-0 outline-none cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* MODERN TAB BAR */}
        <div className="px-2.5 sm:px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
              activeTab === 'general' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
            }`}
          >
            {isTr ? "1. Temel Bilgiler" : "1. General"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('variants')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
              activeTab === 'variants' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
            }`}
          >
            <span>{isTr ? "2. Varyantlar" : "2. Variants"}</span>
            {variants.length > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'variants' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'}`}>
                {variants.length}
              </span>
            )}
          </button>
          {isShopLp && editingProduct?.id && (
            <button
              type="button"
              onClick={() => setActiveTab('placement')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                activeTab === 'placement' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              {isTr ? "3. Stok & Yerleşim" : "3. Stock & Bins"}
            </button>
          )}
        </div>

        {/* UNIFIED FORM WITH FIXED STICKY FOOTER */}
        <form
          ref={formRef}
          key={editingProduct?.id ? `product-form-${editingProduct.id}` : 'product-form-new'}
          onSubmit={(e) => {
            if (handleAddProduct) handleAddProduct(e);
          }}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
        >
          <input type="hidden" name="has_variants" value={hasVariants && variants.length > 0 ? "true" : "false"} />
          <input type="hidden" name="variants_data" value={JSON.stringify(hasVariants ? variants : [])} />

          {/* SCROLLABLE BODY */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-2.5 space-y-2 pb-24 sm:pb-2.5">
            <div className={activeTab === 'general' ? "grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start" : "hidden"}>
                
                {/* LEFT COLUMN: IDENTIFICATION, SPECS, DESCRIPTION, RECIPE */}
                <div className="contents lg:block lg:col-span-7 xl:col-span-8 lg:space-y-2">
                {/* 1. TEMEL KİMLİK & KODLAR */}
                <div className="order-1 lg:order-none p-2 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <span className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                      <span>{isTr ? (isBookstore ? "Eser Kimliği & ISBN" : "Temel Kimlik & Barkod") : "Identity & Barcode"}</span>
                    </span>
                    <span className="text-[9px] font-medium text-slate-500">
                      {isBookstore ? "ISBN Standart" : "EAN-13 Standart"}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 items-start">
                    <div className="space-y-0.5 flex-1 w-full min-w-0">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? (isBookstore ? "Eser Adı *" : "Ürün Adı *") : "Product Name *"}
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        placeholder={isTr ? (isBookstore ? "örn: Suç ve Ceza, İnce Memed" : "Ürün Adı") : "Product name"}
                        className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                        defaultValue={editingProduct?.name || ""}
                      />
                    </div>

                    <div className="space-y-0.5 w-full sm:w-44 sm:max-w-[170px] shrink-0">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr 
                          ? (hasVariants ? "Barkod" : isBookstore ? "Barkod / ISBN *" : `Barkod${isCafeRestaurant ? " (İsteğe)" : " *"}`) 
                          : (hasVariants ? "Barcode" : isBookstore ? "Barcode / ISBN *" : `Barcode${isCafeRestaurant ? " (Opt)" : " *"}`)}
                      </label>
                      <input
                        type="text"
                        name="barcode"
                        required={!hasVariants && !isCafeRestaurant}
                        disabled={hasVariants}
                        placeholder={hasVariants ? (isTr ? "Varyantta" : "In variants") : (isTr ? (isCafeRestaurant ? "Oto boş bırak..." : isBookstore ? "örn: 978-605-241-607-5" : "Barkod") : "Barcode")}
                        className={`w-full px-2 py-1 border rounded-lg transition-all font-mono font-medium text-xs h-7.5 outline-none ${
                          hasVariants 
                            ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed opacity-80" 
                            : "bg-white border-slate-200 text-slate-900 focus:border-indigo-600 shadow-2xs"
                        }`}
                        defaultValue={editingProduct?.barcode || (editingProduct as any)?.sector_data?.isbn || ""}
                      />
                      {isBookstore && (
                        <button
                          type="button"
                          onClick={handleAutoLookup}
                          disabled={lookupLoading}
                          className="mt-1 w-full py-1 px-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-md text-[9px] font-medium flex items-center justify-center gap-1 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                          title="Google Books ile ISBN sorgula ve bilgileri doldur"
                        >
                          {lookupLoading ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Sparkles className="w-2.5 h-2.5 text-amber-300" />}
                          <span>{isTr ? "ISBN İle Doldur" : "Auto-Fill ISBN"}</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-0.5 w-full sm:w-32 sm:max-w-[120px] shrink-0">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Kod / SKU" : "SKU / Code"}
                      </label>
                      <input
                        type="text"
                        name="product_code"
                        placeholder={isTr ? "SKU-123" : "SKU-123"}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-mono font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                        defaultValue={editingProduct?.product_code || editingProduct?.sku || ""}
                      />
                    </div>
                  </div>

                  {/* 2. SATIR: YAZAR / MARKA & KATEGORİLER */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-0.5">
                    {/* Eser Sahibi / Yazar (Bookstore ise öncelikli) */}
                    {isBookstore ? (
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Yazar *" : "Author *"}
                        </label>
                        <input
                          type="text"
                          name="author"
                          placeholder={isTr ? "örn: Dostoyevski" : "Author"}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          defaultValue={editingProduct?.author || (editingProduct as any)?.sector_data?.author || ""}
                        />
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Marka" : "Brand"}
                        </label>
                        <input
                          type="text"
                          name="brand"
                          placeholder={isTr ? "örn: Apple, Nike" : "Brand"}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          defaultValue={editingProduct?.brand || ""}
                        />
                      </div>
                    )}

                    {/* Yayınevi (Bookstore) / Ürün Tipi */}
                    {isBookstore ? (
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Yayınevi *" : "Publisher *"}
                        </label>
                        <input
                          type="text"
                          name="brand"
                          placeholder={isTr ? "örn: Can Yayınları" : "Publisher"}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          defaultValue={editingProduct?.brand || (editingProduct as any)?.sector_data?.publisher || ""}
                        />
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Ürün Tipi" : "Type"}
                        </label>
                        <select
                          name="product_type"
                          className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                          value={productType}
                          onChange={(e) => setProductType(e.target.value)}
                        >
                          <option value="product">{isTr ? "Fiziksel Ürün" : "Physical"}</option>
                          <option value="service">{isTr ? "Hizmet" : "Service"}</option>
                        </select>
                      </div>
                    )}

                    {/* Kategori */}
                    <div className="space-y-0.5">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Kategori" : "Category"}
                        </label>
                        {categoriesList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const prevMode = isNewCategoryMode;
                              setIsNewCategoryMode(!prevMode);
                              if (!prevMode) {
                                setIsNewSubCategoryMode(true);
                              } else {
                                setSelectedCategory("");
                                setSelectedSubCategory("");
                                setIsNewSubCategoryMode(false);
                              }
                            }}
                            className="text-[9px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer border-0 outline-none"
                          >
                            {isNewCategoryMode ? (isTr ? "Listeden" : "List") : (isTr ? "+ Yeni" : "+ New")}
                          </button>
                        )}
                      </div>
                      {isNewCategoryMode || categoriesList.length === 0 ? (
                        <input
                          type="text"
                          name="category"
                          placeholder={isTr ? (isBookstore ? "örn: Edebiyat" : "Kategori") : "Category"}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          value={selectedCategory}
                          onChange={(e) => handleCategoryTextChange(e.target.value)}
                        />
                      ) : (
                        <select
                          name="category"
                          value={selectedCategory}
                          onChange={(e) => handleCategoryChange(e.target.value)}
                          className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                        >
                          <option value="">{isTr ? "-- Kategori Seçin --" : "-- Select --"}</option>
                          {categoriesList.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Alt Kategori */}
                    <div className="space-y-0.5">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "Alt Kategori" : "Sub Category"}
                        </label>
                        {!isNewCategoryMode && selectedCategory && (subCategoriesMap.get(selectedCategory)?.size || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewSubCategoryMode(!isNewSubCategoryMode);
                              if (isNewSubCategoryMode) setSelectedSubCategory("");
                            }}
                            className="text-[9px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer border-0 outline-none"
                          >
                            {isNewSubCategoryMode ? (isTr ? "Listeden" : "List") : (isTr ? "+ Yeni" : "+ New")}
                          </button>
                        )}
                      </div>
                      {isNewSubCategoryMode || isNewCategoryMode || !selectedCategory || (subCategoriesMap.get(selectedCategory)?.size || 0) === 0 ? (
                        <input
                          type="text"
                          name="sub_category"
                          placeholder={isTr ? (isBookstore ? "örn: Dünya Klasikleri" : "Alt Kategori") : "Sub Category"}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          value={selectedSubCategory}
                          onChange={(e) => handleSubCategoryChange(e.target.value)}
                        />
                      ) : (
                        <select
                          name="sub_category"
                          value={selectedSubCategory}
                          onChange={(e) => handleSubCategoryChange(e.target.value)}
                          className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                        >
                          <option value="">{isTr ? "-- Alt Kategori --" : "-- Select --"}</option>
                          {Array.from(subCategoriesMap.get(selectedCategory) || []).map((sub) => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* ORTAK ÜRÜN & PAZARYERİ NİTELİKLERİ (Renk, Garanti Süresi, Garanti Tipi, Menşei, Materyal) - Sadece shopLP Fiziksel Ürünler */}
                  {!isCafeRestaurant && !isPortfolio && !isBookstore && productType !== 'service' && (() => {
                    const mpRaw = editingProduct?.marketplace_data;
                    let mpObj: any = {};
                    if (typeof mpRaw === 'string') {
                      try { mpObj = JSON.parse(mpRaw); } catch { mpObj = {}; }
                    } else if (mpRaw && typeof mpRaw === 'object') {
                      mpObj = mpRaw;
                    }
                    const mpAttrs = mpObj?.attributes || mpObj?.hepsiburada?.attributes || {};
                    const initColor = editingProduct?.color || mpAttrs?.Renk || mpAttrs?.color || '';
                    const initWarrantyMonths = String(editingProduct?.warranty_months || mpAttrs?.GarantiSuresi || mpAttrs?.warranty_months || '24').replace(/[^0-9]/g, '') || '24';
                    const initWarrantyType = editingProduct?.warranty_type || mpAttrs?.GarantiTipi || mpAttrs?.warranty_type || 'Resmi Distribütör Garantili';
                    const initOrigin = editingProduct?.origin_country || mpAttrs?.Mensei || mpAttrs?.origin_country || 'TR';
                    const initMaterial = editingProduct?.material || mpAttrs?.Materyal || mpAttrs?.material || '';

                    return (
                      <div className="pt-1.5 mt-1 border-t border-slate-200/80">
                        <div className="flex flex-wrap items-end gap-2">
                          {/* Renk */}
                          <div className="space-y-0.5 w-32 sm:w-36">
                            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider flex items-center gap-1">
                              <span>{isTr ? "Renk" : "Color"}</span>
                            </label>
                            <input
                              type="text"
                              name="color"
                              list="common-product-colors"
                              placeholder={isTr ? "örn: Siyah, Beyaz" : "e.g. Black"}
                              defaultValue={initColor}
                              className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                            />
                            <datalist id="common-product-colors">
                              <option value="Siyah" />
                              <option value="Beyaz" />
                              <option value="Gri" />
                              <option value="Gümüş" />
                              <option value="Lacivert" />
                              <option value="Mavi" />
                              <option value="Kırmızı" />
                              <option value="Yeşil" />
                              <option value="Sarı" />
                              <option value="Pembe" />
                              <option value="Mor" />
                              <option value="Kahverengi" />
                              <option value="Bej" />
                              <option value="Altın" />
                              <option value="Antrasit" />
                              <option value="Şeffaf" />
                              <option value="Çok Renkli" />
                            </datalist>
                          </div>

                          {/* Garanti Süresi (Ay) */}
                          <div className="space-y-0.5 w-28 sm:w-32">
                            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                              {isTr ? "Garanti (Ay)" : "Warranty"}
                            </label>
                            <select
                              name="warranty_months"
                              defaultValue={initWarrantyMonths}
                              className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                            >
                              <option value="24">{isTr ? "24 Ay (2 Yıl)" : "24 Months"}</option>
                              <option value="12">{isTr ? "12 Ay (1 Yıl)" : "12 Months"}</option>
                              <option value="36">{isTr ? "36 Ay (3 Yıl)" : "36 Months"}</option>
                              <option value="48">{isTr ? "48 Ay (4 Yıl)" : "48 Months"}</option>
                              <option value="60">{isTr ? "60 Ay (5 Yıl)" : "60 Months"}</option>
                              <option value="6">{isTr ? "6 Ay" : "6 Months"}</option>
                              <option value="0">{isTr ? "Garantisiz (0)" : "No Warranty"}</option>
                            </select>
                          </div>

                          {/* Garanti Tipi */}
                          <div className="space-y-0.5 w-44 sm:w-48">
                            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                              {isTr ? "Garanti Tipi" : "Warranty Type"}
                            </label>
                            <select
                              name="warranty_type"
                              defaultValue={initWarrantyType}
                              className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                            >
                              <option value="Resmi Distribütör Garantili">{isTr ? "Resmi Distribütör Garantili" : "Official Distributor"}</option>
                              <option value="İthalatçı Garantili">{isTr ? "İthalatçı Garantili" : "Importer Warranty"}</option>
                              <option value="Üretici Garantili">{isTr ? "Üretici Garantili" : "Manufacturer Warranty"}</option>
                              <option value="Garantisiz">{isTr ? "Garantisiz" : "No Warranty"}</option>
                            </select>
                          </div>

                          {/* Menşei Ülke */}
                          <div className="space-y-0.5 w-28 sm:w-32">
                            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                              {isTr ? "Menşei" : "Origin"}
                            </label>
                            <select
                              name="origin_country"
                              defaultValue={initOrigin}
                              className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                            >
                              <option value="TR">{isTr ? "TR (Türkiye)" : "TR (Turkey)"}</option>
                              <option value="CN">{isTr ? "CN (Çin)" : "CN (China)"}</option>
                              <option value="DE">{isTr ? "DE (Almanya)" : "DE (Germany)"}</option>
                              <option value="US">{isTr ? "US (ABD)" : "US (USA)"}</option>
                              <option value="KR">{isTr ? "KR (G. Kore)" : "KR (S. Korea)"}</option>
                              <option value="JP">{isTr ? "JP (Japonya)" : "JP (Japan)"}</option>
                              <option value="TW">{isTr ? "TW (Tayvan)" : "TW (Taiwan)"}</option>
                              <option value="VN">{isTr ? "VN (Vietnam)" : "VN (Vietnam)"}</option>
                              <option value="IT">{isTr ? "IT (İtalya)" : "IT (Italy)"}</option>
                              <option value="FR">{isTr ? "FR (Fransa)" : "FR (France)"}</option>
                              <option value="GB">{isTr ? "GB (İngiltere)" : "GB (UK)"}</option>
                            </select>
                          </div>

                          {/* Materyal / Malzeme */}
                          <div className="space-y-0.5 flex-1 min-w-[130px] max-w-[200px]">
                            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                              {isTr ? "Materyal" : "Material"}
                            </label>
                            <input
                              type="text"
                              name="material"
                              list="common-product-materials"
                              placeholder={isTr ? "örn: Metal, Plastik" : "e.g. Metal"}
                              defaultValue={initMaterial}
                              className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                            />
                            <datalist id="common-product-materials">
                              <option value="Plastik" />
                              <option value="Metal" />
                              <option value="Alüminyum" />
                              <option value="Çelik" />
                              <option value="Paslanmaz Çelik" />
                              <option value="Ahşap" />
                              <option value="Cam" />
                              <option value="Silikon" />
                              <option value="Deri" />
                              <option value="Suni Deri" />
                              <option value="Pamuk" />
                              <option value="Polyester" />
                              <option value="Seramik" />
                            </datalist>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 2. BOOKSTORE ÖZEL NİTELİKLERİ (HAFTANIN ESERİ + 4x2 SPECS + SPOT/ÖDÜLLER) */}
                {isBookstore && (
                  <div className="order-6 lg:order-none">
                    <BookstoreSectorSpecs
                      editingProduct={editingProduct}
                      isTr={isTr}
                      branding={branding}
                      selectedBookBadges={selectedBookBadges}
                      setSelectedBookBadges={setSelectedBookBadges}
                    />
                  </div>
                )}

                {/* 3. AÇIKLAMA / ARKA KAPAK YAZISI */}
                <div className="order-7 lg:order-none p-2.5 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1 gap-2 flex-wrap">
                    <label className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                      <span>{isBookstore ? (isTr ? "Arka Kapak Tanıtım Yazısı" : "Book Synopsis") : (isTr ? "Ürün Açıklaması" : "Product Description")}</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={generatingAiDesc}
                        onClick={handleGenerateProductAiDesc}
                        className="text-[10px] font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white flex items-center gap-1 px-2 py-0.5 rounded-md shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                        title={isCafeRestaurant ? (isTr ? "Gemini ile menü açıklaması ve kalori/besin değerlerini otomatik tahmin et" : "Auto-generate menu description & nutrition") : (isTr ? "Gemini ile SEO ve Pazaryeri uyumlu profesyonel ürün açıklaması üret" : "Auto-generate SEO & marketplace description")}
                      >
                        {generatingAiDesc ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>
                          {generatingAiDesc
                            ? (isTr ? "Üretiliyor..." : "Generating...")
                            : isCafeRestaurant
                              ? (isTr ? "✨ Menü & Besin Değeri Üret (AI)" : "✨ Menu & Nutrition (AI)")
                              : (isTr ? "✨ Gemini ile Otomatik Yaz" : "✨ Auto-Write with AI")}
                        </span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    name="description"
                    rows={5}
                    placeholder={isBookstore 
                      ? (isTr ? "Arka kapak tanıtım yazısı veya eser özeti..." : "Book synopsis...") 
                      : (isTr ? "Ürün özellikleri, teknik detaylar ve vitrin açıklaması..." : "Detailed product specifications and description...")}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/10 transition-all font-normal text-slate-900 text-xs sm:text-sm shadow-2xs resize-y outline-none leading-relaxed min-h-[110px] max-h-[520px]"
                    defaultValue={editingProduct?.description || ""}
                  />
                </div>

                {/* 3b. [EN] İNGİLİZCE VİTRİN ÇEVİRİSİ (Sadece çoklu dil aktif mağazalarda görünür) */}
                {isMultilangEnabled && (
                  <div className="order-7 lg:order-none p-2.5 bg-indigo-50/40 rounded-xl border border-indigo-200/80 space-y-2">
                    <input type="hidden" name="translation_en_name" value={enName} />
                    <input type="hidden" name="translation_en_description" value={enDescription} />
                    <input type="hidden" name="translation_en_category" value={enCategory} />
                    <input type="hidden" name="translation_en_sub_category" value={enSubCategory} />

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setShowEnTranslationPanel(!showEnTranslationPanel)}
                        className="text-[10px] font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                      >
                        <Languages className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{isTr ? "[EN] İngilizce Vitrin Çevirisi (Opsiyonel)" : "[EN] English Storefront Translation"}</span>
                        {(enName || enDescription) && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold normal-case">
                            {isTr ? "Hazır" : "Ready"}
                          </span>
                        )}
                        {showEnTranslationPanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
                      </button>

                      <button
                        type="button"
                        disabled={translatingSingleProduct}
                        onClick={handleTranslateSingleProduct}
                        className="text-[10px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1 px-2 py-0.5 rounded-md shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                      >
                        {translatingSingleProduct ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        <span>{translatingSingleProduct ? (isTr ? "Çevriliyor..." : "Translating...") : (isTr ? "✨ 1 Tıkla İngilizceye Çevir" : "✨ Translate to English")}</span>
                      </button>
                    </div>

                    {showEnTranslationPanel && (
                      <div className="space-y-2 pt-1.5 border-t border-indigo-200/70">
                        <div className="space-y-0.5">
                          <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                            {isTr ? "İngilizce Ürün Adı (Name EN)" : "English Product Name"}
                          </label>
                          <input
                            type="text"
                            value={enName}
                            onChange={(e) => setEnName(e.target.value)}
                            placeholder={isTr ? "örn: Handmade Genuine Leather Shoulder Bag" : "English product title..."}
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                            {isTr ? "İngilizce Açıklama (Description EN)" : "English Description"}
                          </label>
                          <textarea
                            rows={3}
                            value={enDescription}
                            onChange={(e) => setEnDescription(e.target.value)}
                            placeholder={isTr ? "İngilizce vitrinde gösterilecek ürün açıklaması..." : "English product description..."}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-normal text-slate-900 text-xs shadow-2xs resize-y outline-none leading-relaxed"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* PAZARYERİ ENTEGRASYONU VE ZORUNLU ALANLAR (MERGED IN TAB 1 FOR CONVENIENCE - HIDDEN FOR SERVICE/HİZMET ITEMS) */}
                {isMarketplaceEnabled && productType !== 'service' && (
                  <div className="order-9 lg:order-none p-2 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 border-b border-slate-200 pb-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      <span className="text-[10px] font-medium text-slate-800 uppercase tracking-wider">
                        {isTr ? "PAZARYERİ & NİTELİKLER" : "MARKETPLACE & ATTRIBUTES"}
                      </span>
                    </div>
                    <MarketplaceProductFields
                      product={{
                        ...(editingProduct || {}),
                        category: selectedCategory || editingProduct?.category,
                        sub_category: selectedSubCategory || editingProduct?.sub_category,
                      }}
                      onUpdate={(updated) => {
                        setEditingProduct((prev: any) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            ...updated,
                            category: selectedCategory || updated.category || prev.category,
                            sub_category: selectedSubCategory || updated.sub_category || prev.sub_category,
                          };
                        });
                      }}
                      isTr={isTr}
                      categories={hbCategories}
                      storeSettings={branding?.hepsiburada_settings}
                      connectedMarketplaces={connectedMarketplaces}
                      branding={branding}
                    />
                    {editingProduct?.id && connectedMarketplaces.hepsiburada && (
                      <button
                        type="button"
                        onClick={handleDirectPublishToHb}
                        disabled={isPublishingToHb}
                        className="w-full py-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg font-medium text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border-0"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>{isPublishingToHb ? "Hepsiburada'ya Gönderiliyor..." : "Hepsiburada'da Satışa Aç"}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* HORECA / CAFE RESTAURANT RECIPE & NUTRITION (Only if cafe_restaurant) */}
                {isCafeRestaurant && (
                  <div className="order-8 lg:order-none space-y-2">
                    {/* 1. MALZEME REÇETESİ (BOM) */}
                    <div className="p-3 bg-orange-50/40 rounded-xl border border-orange-200/80 space-y-2.5">
                      <div className="flex justify-between items-center border-b border-orange-200 pb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-600"></span>
                          <span className="text-[10px] font-medium text-orange-950 uppercase tracking-wider">
                            {isTr ? "Malzeme Reçetesi (BOM)" : "Recipe / Bill of Materials (BOM)"}
                          </span>
                          <span className="text-[9px] font-medium text-orange-700 bg-orange-100/80 px-1.5 py-0.2 rounded">
                            {recipeItems.length} {isTr ? "Kalem" : "Items"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowIngredientSelector(!showIngredientSelector)}
                          className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium text-[10px] uppercase flex items-center gap-1 transition-all shadow-2xs cursor-pointer active:scale-95"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{isTr ? "Malzeme Ekle" : "Add Ingredient"}</span>
                        </button>
                      </div>

                      {showIngredientSelector && (
                        <div className="p-2.5 bg-white rounded-xl border border-orange-300 space-y-2 shadow-sm">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                              type="text"
                              autoFocus
                              placeholder={isTr ? "Malzeme adı veya barkod ile ara..." : "Search ingredient by name or barcode..."}
                              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:border-orange-500"
                              value={ingredientSearch}
                              onChange={(e) => setIngredientSearch(e.target.value)}
                            />
                          </div>
                          <div className="max-h-36 overflow-y-auto space-y-1 divide-y divide-slate-100">
                            {products
                              .filter(p => p.id !== editingProduct?.id && matchProductSearch(p, ingredientSearch))
                              .slice(0, 10)
                              .map(p => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    if (!recipeItems.find(item => item.ingredient_id === p.id)) {
                                      setRecipeItems([...recipeItems, { 
                                        ingredient_id: p.id, 
                                        ingredient_name: p.name, 
                                        amount: 1, 
                                        unit: p.unit || 'ml',
                                        ingredient_unit: p.unit || 'ml',
                                        ingredient_stock: p.stock_quantity || 0
                                      }]);
                                    }
                                    setShowIngredientSelector(false);
                                    setIngredientSearch("");
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 hover:bg-orange-50/80 rounded-lg text-[11px] font-medium text-slate-800 flex justify-between items-center cursor-pointer transition-colors"
                                >
                                  <div className="min-w-0 pr-2">
                                    <span className="truncate block">{p.name}</span>
                                    <span className="text-[9px] text-slate-400 font-medium">Stok: {p.stock_quantity || 0} {p.unit || 'Adet'}</span>
                                  </div>
                                  <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 font-mono font-medium rounded-md shrink-0 border border-slate-200">{p.unit || 'Adet'}</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                      {recipeItems.length === 0 ? (
                        <div className="py-3 text-center text-slate-400 text-[11px] font-medium border border-dashed border-orange-200 rounded-lg bg-white/60">
                          {isTr ? "Reçeteye henüz malzeme eklenmedi. (Yukarıdan 'Malzeme Ekle' butonunu kullanın)" : "No recipe ingredients added yet."}
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                          {recipeItems.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2 p-1.5 bg-white border border-orange-200 rounded-lg shadow-2xs">
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-slate-900 truncate" title={item.ingredient_name}>{item.ingredient_name}</p>
                                <p className="text-[9px] text-slate-400 font-medium">
                                  {isTr ? 'Girdi ID' : 'ID'}: #{item.ingredient_id}
                                </p>
                              </div>

                              {/* Miktar */}
                              <div className="flex items-center gap-1 shrink-0">
                                <input
                                  type="number"
                                  step="any"
                                  min="0.001"
                                  placeholder="Miktar"
                                  className="w-16 sm:w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono font-medium text-slate-900 text-center focus:border-orange-500 outline-none"
                                  value={item.amount || item.quantity || ""}
                                  onChange={(e) => {
                                    const newItems = [...recipeItems];
                                    newItems[idx].amount = parseFloat(e.target.value) || 0;
                                    newItems[idx].quantity = parseFloat(e.target.value) || 0;
                                    setRecipeItems(newItems);
                                  }}
                                />

                                {/* Birim Seçici */}
                                <select
                                  value={item.unit || item.ingredient_unit || "ml"}
                                  onChange={(e) => {
                                    const newItems = [...recipeItems];
                                    newItems[idx].unit = e.target.value;
                                    newItems[idx].ingredient_unit = e.target.value;
                                    setRecipeItems(newItems);
                                  }}
                                  className="w-20 sm:w-24 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-[11px] font-medium text-slate-800 focus:border-orange-500 outline-none cursor-pointer"
                                >
                                  <option value="ml">ml</option>
                                  <option value="cl">cl</option>
                                  <option value="cc">cc</option>
                                  <option value="Litre">{isTr ? 'Litre (Lt)' : 'Liters'}</option>
                                  <option value="gr">gr (Gram)</option>
                                  <option value="kg">kg</option>
                                  <option value="Adet">{isTr ? 'Adet' : 'pcs'}</option>
                                  <option value="Porsiyon">{isTr ? 'Porsiyon' : 'Portion'}</option>
                                  <option value="Dilim">{isTr ? 'Dilim' : 'Slice'}</option>
                                  <option value="Shot">Shot</option>
                                  <option value="Ölçek">{isTr ? 'Ölçek' : 'Scoop'}</option>
                                  <option value="Damlalık">{isTr ? 'Damlalık' : 'Dash'}</option>
                                  <option value="Paket">{isTr ? 'Paket' : 'Pack'}</option>
                                  <option value="Şişe">{isTr ? 'Şişe' : 'Bottle'}</option>
                                  <option value="Kutu">{isTr ? 'Kutu' : 'Can'}</option>
                                  <option value="Fincan">{isTr ? 'Fincan' : 'Cup'}</option>
                                  <option value="Bardak">{isTr ? 'Bardak' : 'Glass'}</option>
                                </select>
                              </div>

                              <button
                                type="button"
                                onClick={() => setRecipeItems(recipeItems.filter((_, i) => i !== idx))}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                                title={isTr ? "Malzemeyi Çıkar" : "Remove"}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <input type="hidden" name="recipe_data" value={JSON.stringify(recipeItems)} />
                    </div>

                    {/* 2. BESİN DEĞERLERİ & ALERJENLER */}
                    <div className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-200/80 space-y-2.5">
                      <div className="border-b border-emerald-200 pb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-medium text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                          <span>{isTr ? "Besin Değerleri & Porsiyon" : "Nutritional Values & Portion"}</span>
                        </span>
                        <span className="text-[9px] font-medium text-emerald-700 bg-emerald-100/70 px-1.5 py-0.2 rounded">
                          HoReCa Standart
                        </span>
                      </div>

                      {/* Besin Değerleri Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {/* Kalori */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Kalori (kcal)" : "Calories (kcal)"}
                          </label>
                          <input
                            type="number"
                            name="calories"
                            value={calories}
                            onChange={(e) => setCalories(e.target.value)}
                            placeholder="örn: 320"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Porsiyon */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Porsiyon Ölçüsü" : "Portion Size"}
                          </label>
                          <input
                            type="text"
                            name="portion_size"
                            value={portionSize}
                            onChange={(e) => setPortionSize(e.target.value)}
                            placeholder={isTr ? "örn: 250 gr / 330 ml" : "e.g: 250 g / 330 ml"}
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Hazırlık Süresi */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Hazırlık (Dk)" : "Prep (Min)"}
                          </label>
                          <input
                            type="number"
                            name="prep_time_min"
                            value={prepTimeMin}
                            onChange={(e) => setPrepTimeMin(e.target.value)}
                            placeholder="örn: 12"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Protein */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Protein (g)" : "Protein (g)"}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            name="protein"
                            value={protein}
                            onChange={(e) => setProtein(e.target.value)}
                            placeholder="örn: 18.5"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Karbonhidrat */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Karbonhidrat (g)" : "Carbs (g)"}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            name="carbs"
                            value={carbs}
                            onChange={(e) => setCarbs(e.target.value)}
                            placeholder="örn: 42.0"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Yağ */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Yağ (g)" : "Fat (g)"}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            name="fat"
                            value={fat}
                            onChange={(e) => setFat(e.target.value)}
                            placeholder="örn: 11.2"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Şeker */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Şeker (g)" : "Sugar (g)"}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            name="sugar"
                            value={sugar}
                            onChange={(e) => setSugar(e.target.value)}
                            placeholder="örn: 4.5"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>

                        {/* Lif */}
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Lif (g)" : "Fiber (g)"}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            name="fiber"
                            value={fiber}
                            onChange={(e) => setFiber(e.target.value)}
                            placeholder="örn: 3.0"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>
                      </div>

                      {/* 3. ALERJENLER & DİYET ETİKETLERİ */}
                      <div className="pt-2 border-t border-emerald-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[9px] font-medium text-slate-700 uppercase tracking-wider flex items-center gap-1">
                            <span>⚠️ {isTr ? "Alerjen & Diyet Seçimi" : "Allergens & Dietary Flags"}</span>
                          </label>
                          <span className="text-[9px] text-slate-400 font-medium">
                            {selectedAllergens.length > 0 ? `${selectedAllergens.length} ${isTr ? "Seçildi" : "Selected"}` : (isTr ? "Alerjen Yok" : "None")}
                          </span>
                        </div>

                        {/* Alerjen Seçim Rozetleri */}
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: "gluten", label: isTr ? "Gluten" : "Gluten", icon: "🌾" },
                            { id: "laktoz", label: isTr ? "Laktoz / Süt" : "Lactose / Milk", icon: "🥛" },
                            { id: "fistik", label: isTr ? "Yer Fıstığı" : "Peanuts", icon: "🥜" },
                            { id: "sert_kabuklu", label: isTr ? "Fındık / Ceviz" : "Tree Nuts", icon: "🌰" },
                            { id: "soya", label: isTr ? "Soya" : "Soy", icon: "🌱" },
                            { id: "yumurta", label: isTr ? "Yumurta" : "Egg", icon: "🥚" },
                            { id: "balik", label: isTr ? "Balık" : "Fish", icon: "🐟" },
                            { id: "deniz_kabuklu", label: isTr ? "Deniz Ürünü" : "Shellfish", icon: "🦐" },
                            { id: "kereviz", label: isTr ? "Kereviz" : "Celery", icon: "🥬" },
                            { id: "hardal", label: isTr ? "Hardal" : "Mustard", icon: "🟡" },
                            { id: "susam", label: isTr ? "Susam" : "Sesame", icon: "🥯" },
                            { id: "sulfit", label: isTr ? "Sülfit" : "Sulphites", icon: "🍷" },
                            { id: "aci", label: isTr ? "Acı / Baharat" : "Spicy", icon: "🌶️" },
                            { id: "vejetaryen", label: isTr ? "Vejetaryen" : "Vegetarian", icon: "🥗" },
                            { id: "vegan", label: isTr ? "Vegan" : "Vegan", icon: "🌿" }
                          ].map((alg) => {
                            const isSelected = selectedAllergens.includes(alg.id) || selectedAllergens.includes(alg.label);
                            return (
                              <button
                                key={alg.id}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedAllergens(selectedAllergens.filter(a => a !== alg.id && a !== alg.label));
                                  } else {
                                    setSelectedAllergens([...selectedAllergens, alg.id]);
                                  }
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-medium flex items-center gap-1 transition-all cursor-pointer border ${
                                  isSelected 
                                    ? "bg-rose-600 text-white border-rose-600 shadow-2xs scale-[1.02]" 
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                                }`}
                              >
                                <span>{alg.icon}</span>
                                <span>{alg.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Alerjen & Çapraz Bulaşma Uyarısı (Serbest Metin) */}
                        <div className="space-y-0.5 pt-1">
                          <label className="text-[9px] font-medium text-slate-600 uppercase tracking-wider block">
                            {isTr ? "Alerjen & Çapraz Bulaşma Açıklaması / Uyarısı" : "Allergen & Cross-Contamination Note"}
                          </label>
                          <input
                            type="text"
                            name="allergen_warning"
                            value={allergenWarning}
                            onChange={(e) => setAllergenWarning(e.target.value)}
                            placeholder={isTr ? "örn: Eser miktarda yer fıstığı, ceviz ve susam içerebilir." : "e.g. May contain traces of peanuts and sesame."}
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-emerald-600 outline-none"
                          />
                        </div>
                      </div>

                      <input type="hidden" name="allergens_data" value={JSON.stringify(selectedAllergens)} />
                    </div>
                  </div>
                )}

                {/* VARYANT MATRİSİ AÇIKSA GÖSTERİMİ */}
                {hasVariants && (
                  <div className="order-5 lg:order-none p-3 bg-indigo-50/40 rounded-xl border border-indigo-200 space-y-2">
                    <span className="text-[10px] font-medium text-indigo-950 uppercase tracking-wider block">
                      {isTr ? "Varyant ve Ebat Kırılımları" : "Variant Attributes Matrix"}
                    </span>
                    <VariantMatrixManager
                      variants={variants}
                      onChange={(updated) => setVariants(updated)}
                      onConvertToSingleProduct={() => handleConvertToSingleProduct(false)}
                      baseProduct={{
                        name: editingProduct?.name,
                        price: editingProduct?.price,
                        cost_price: editingProduct?.cost_price,
                        barcode: editingProduct?.barcode,
                        sku: editingProduct?.sku || editingProduct?.barcode,
                        stock_quantity: editingProduct?.stock_quantity,
                        currency: editingProduct?.currency,
                        image_url: productImageUrl
                      }}
                      isCafeRestaurant={isCafeRestaurant}
                      lang={lang}
                    />
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: PRICING, STOCK, MEDIA, VISIBILITY */}
              <div className="contents lg:block lg:col-span-5 xl:col-span-4 lg:space-y-2">
                
                {/* 1. FİYATLANDIRMA & MALİYETLER */}
                <div className="order-2 lg:order-none p-2 bg-emerald-50/30 rounded-xl border border-emerald-100 space-y-1.5">
                  <div className="flex items-center justify-between border-b border-emerald-100 pb-0.5">
                    <span className="text-[10px] font-medium text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                      <span>{isTr ? "Fiyat & Vergi" : "Pricing & VAT"}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Satış Fiyatı + Para Birimi */}
                    <div className="space-y-0.5 col-span-2">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? `Satış Fiyatı${hasVariants ? "" : " *"}` : `Price${hasVariants ? "" : " *"}`}
                      </label>
                      <div className="flex items-center">
                        <input
                          type="text"
                          name="price"
                          required={!hasVariants}
                          placeholder={hasVariants ? (isTr ? "Varyantta" : "In variants") : "0.00"}
                          className="flex-1 min-w-0 px-2.5 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-medium text-emerald-700 text-xs sm:text-sm h-7.5 shadow-2xs outline-none"
                          defaultValue={editingProduct?.price || ""}
                        />
                        <select
                          name="currency"
                          className="w-18 shrink-0 px-1 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-xs text-center cursor-pointer h-7.5 outline-none"
                          defaultValue={editingProduct?.currency || branding?.default_currency || "TRY"}
                        >
                          <option value="TRY">TRY (₺)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                    </div>

                    {/* Eski Fiyat & 2. Fiyat */}
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Eski Fiyat" : "Old Price"}
                      </label>
                      <input
                        type="text"
                        name="old_price"
                        placeholder="0.00"
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                        defaultValue={editingProduct?.old_price || ""}
                      />
                    </div>

                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "2. Fiyat" : "2nd Price"}
                      </label>
                      <input
                        type="text"
                        name="price_2"
                        placeholder="0.00"
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                        defaultValue={editingProduct?.price_2 || ""}
                      />
                    </div>

                    {/* Maliyet & KDV */}
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Maliyet" : "Cost"}
                      </label>
                      <div className="flex items-center">
                        <input
                          type="text"
                          name="cost_price"
                          placeholder="0.00"
                          className="flex-1 min-w-0 px-2 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 outline-none"
                          defaultValue={editingProduct?.cost_price || ""}
                        />
                        <select
                          name="cost_currency"
                          className="w-16 shrink-0 px-1 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-[11px] text-center cursor-pointer h-7.5 outline-none"
                          defaultValue={editingProduct?.cost_currency || branding?.default_currency || "TRY"}
                        >
                          <option value="TRY">TRY</option>
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                          {isTr ? "KDV Oranı (%)" : "VAT Rate (%)"}
                        </label>
                        <span className="text-[9px] font-semibold text-indigo-600">
                          {isTr ? `Varsayılan: %${storeDefaultTaxRateStr}` : `Default: %${storeDefaultTaxRateStr}`}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <div className="relative flex-1 min-w-0">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                            %
                          </span>
                          <input
                            type="number"
                            name="tax_rate"
                            min="0"
                            max="100"
                            step="any"
                            value={productTaxRate}
                            onChange={(e) => {
                              setProductTaxRate(e.target.value);
                              setIsTaxManuallyEdited(true);
                            }}
                            placeholder={storeDefaultTaxRateStr}
                            className="w-full pl-5 pr-1.5 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-bold text-slate-900 text-xs h-7.5 outline-none"
                          />
                        </div>
                        <select
                          aria-label={isTr ? "Hazır KDV Oranı Seç" : "Select VAT Rate Preset"}
                          value={
                            productTaxRate.trim() !== "" && !isNaN(Number(productTaxRate))
                              ? String(Number(productTaxRate))
                              : storeDefaultTaxRateStr
                          }
                          onChange={(e) => {
                            setProductTaxRate(e.target.value);
                            setIsTaxManuallyEdited(true);
                          }}
                          className="w-24 shrink-0 px-1.5 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-[11px] cursor-pointer h-7.5 outline-none"
                        >
                          {availableVatPresets.map((rate) => (
                            <option key={rate} value={rate}>
                              %{rate}
                              {rate === storeDefaultTaxRateStr
                                ? isTr
                                  ? " (Vars.)"
                                  : " (Def.)"
                                : rate === "0"
                                ? isTr
                                  ? " (Muaf)"
                                  : " (Exempt)"
                                : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1.5. CANLI PİYASA FİYAT ANALİZİ & KARŞILAŞTIRMA */}
                {marketPrices && (
                  <div className="order-2 lg:order-none p-2.5 bg-gradient-to-br from-indigo-50/90 via-purple-50/60 to-blue-50/90 dark:from-slate-900 dark:to-slate-950 rounded-xl border border-indigo-200 dark:border-indigo-900/60 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between border-b border-indigo-200/70 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="p-1 bg-indigo-600 text-white rounded-md shadow-2xs">
                          <TrendingUp className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-medium text-indigo-950 dark:text-indigo-200 uppercase tracking-tight">
                          {isTr ? "📊 Canlı Piyasa Fiyat Analizi" : "📊 Live Market Price Analysis"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMarketPrices(null)}
                        className="text-[10px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        title={isTr ? "Kapat" : "Close"}
                      >
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-emerald-200 dark:border-emerald-900/60">
                        <span className="text-[9px] font-medium text-emerald-800 dark:text-emerald-300 uppercase tracking-tighter block">
                          {isTr ? "En Düşük" : "Min Price"}
                        </span>
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 block">
                          ₺{marketPrices.min_price?.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.querySelector('form input[name="price"]') as HTMLInputElement;
                            if (el) {
                              el.value = marketPrices.min_price?.toString();
                              el.dispatchEvent(new Event('input', { bubbles: true }));
                              el.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                          }}
                          className="mt-1 w-full py-0.5 px-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
                        >
                          {isTr ? "Uygula" : "Apply"}
                        </button>
                      </div>

                      <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-900/60">
                        <span className="text-[9px] font-medium text-indigo-800 dark:text-indigo-300 uppercase tracking-tighter block">
                          {isTr ? "Piyasa Ort." : "Avg Price"}
                        </span>
                        <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400 block">
                          ₺{marketPrices.avg_price?.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.querySelector('form input[name="price"]') as HTMLInputElement;
                            if (el) {
                              el.value = marketPrices.avg_price?.toString();
                              el.dispatchEvent(new Event('input', { bubbles: true }));
                              el.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                          }}
                          className="mt-1 w-full py-0.5 px-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
                        >
                          {isTr ? "Uygula" : "Apply"}
                        </button>
                      </div>

                      <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-purple-200 dark:border-purple-900/60">
                        <span className="text-[9px] font-medium text-purple-800 dark:text-purple-300 uppercase tracking-tighter block">
                          {isTr ? "Etiket / Liste" : "List Price"}
                        </span>
                        <span className="text-xs font-medium text-purple-700 dark:text-purple-400 block">
                          ₺{(marketPrices.suggested_price || marketPrices.list_price)?.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.querySelector('form input[name="price"]') as HTMLInputElement;
                            if (el) {
                              el.value = (marketPrices.suggested_price || marketPrices.list_price)?.toString();
                              el.dispatchEvent(new Event('input', { bubbles: true }));
                              el.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                            const oldEl = document.querySelector('form input[name="old_price"]') as HTMLInputElement;
                            if (oldEl && marketPrices.list_price) {
                              oldEl.value = marketPrices.list_price.toString();
                              oldEl.dispatchEvent(new Event('input', { bubbles: true }));
                              oldEl.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                          }}
                          className="mt-1 w-full py-0.5 px-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
                        >
                          {isTr ? "Uygula" : "Apply"}
                        </button>
                      </div>
                    </div>

                    {/* Sources List */}
                    {marketPrices.sources && marketPrices.sources.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-indigo-100 dark:border-indigo-900/40">
                        <span className="text-[9px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                          {isTr ? "Taranan Kaynaklar & Canlı Fiyatlar:" : "Scraped Sources:"}
                        </span>
                        <div className="max-h-28 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                          {marketPrices.sources.map((s: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between text-[10px] p-1.5 bg-white/80 dark:bg-slate-900/80 rounded-md border border-slate-100 dark:border-slate-800">
                              <div className="flex items-center gap-1.5 truncate">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.is_exact_match ? 'bg-emerald-500' : 'bg-indigo-400'}`}></span>
                                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{s.source_name}</span>
                                {s.publisher && <span className="text-[9px] text-slate-500 truncate">({s.publisher})</span>}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-medium text-indigo-700 dark:text-indigo-300">{s.price_formatted || `₺${s.price?.toFixed(2)}`}</span>
                                {s.url && (
                                  <a
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-0.5 hover:bg-indigo-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded transition-colors"
                                    title={isTr ? "Sayfayı Aç" : "Open Link"}
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. STOK, BİRİM & KARGO */}
                <div className="order-3 lg:order-none p-2 bg-amber-50/30 rounded-xl border border-amber-100 space-y-1.5">
                  <div className="flex items-center justify-between border-b border-amber-100 pb-0.5">
                    <span className="text-[10px] font-medium text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                      <span>{isTr ? "Stok, Birim & Kargo" : "Stock & Shipping"}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Birim *" : "Unit *"}
                      </label>
                      <select
                        name="unit"
                        className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none cursor-pointer"
                        defaultValue={editingProduct?.unit || (isBookstore ? "Adet" : "Adet")}
                      >
                        <option value="Adet">{isTr ? "Adet" : "Pieces"}</option>
                        <option value="Paket">{isTr ? "Paket" : "Pack"}</option>
                        <option value="Kutu">{isTr ? "Kutu" : "Box"}</option>
                        <option value="Koli">{isTr ? "Koli" : "Carton"}</option>
                        <option value="kg">{isTr ? "kg" : "kg"}</option>
                        {isCafeRestaurant && <option value="Porsiyon">{isTr ? "Porsiyon" : "Portion"}</option>}
                      </select>
                    </div>

                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <span>{isTr ? "Stok Miktarı" : "Stock"}</span>
                      </label>
                      <input
                        type="number"
                        name="stock_quantity"
                        readOnly={hasVariants}
                        placeholder="0"
                        className={`w-full px-2 py-0.5 border rounded-lg font-medium text-xs h-7 outline-none ${
                          hasVariants
                            ? "bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed font-medium" 
                            : "bg-white border-slate-200 text-slate-900 focus:border-indigo-600"
                        }`}
                        value={hasVariants ? variants.reduce((acc, curr) => acc + (parseInt(curr.stock_quantity) || 0), 0) : undefined}
                        defaultValue={!hasVariants ? (editingProduct?.stock_quantity !== undefined ? String(editingProduct.stock_quantity) : "0") : undefined}
                      />
                    </div>

                    <div className="space-y-0.5">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Kritik Stok" : "Min Stock"}
                      </label>
                      <input
                        type="number"
                        name="min_stock_level"
                        placeholder="5"
                        className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none"
                        defaultValue={editingProduct?.min_stock_level !== undefined ? String(editingProduct.min_stock_level) : "5"}
                      />
                    </div>

                    <div className="space-y-0.5 col-span-3">
                      <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                        {isTr ? "Kargo Profili" : "Shipping Profile"}
                      </label>
                      <select
                        name="shipping_profile_id"
                        className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none cursor-pointer"
                        defaultValue={editingProduct?.shipping_profile_id || ""}
                      >
                        <option value="">{isTr ? "Varsayılan Kargo Profili" : "Default Profile"}</option>
                        {(branding?.shipping_profiles || []).map((profile: any) => (
                          <option key={profile.id} value={profile.id}>
                            {profile.name || (isTr ? "Profil" : "Profile")} - {profile.cost} {profile.currency}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {isShopLp && editingProduct?.id && productType !== 'service' && (() => {
                    const liveBins: { branchName: string; path: string; code: string; qty: number; role: string }[] = [];
                    if (Array.isArray(quickPlacementBranches)) {
                      quickPlacementBranches.forEach((b: any) => {
                        if (Array.isArray(b.locations)) {
                          b.locations.forEach((l: any) => {
                            const prefix = `${b.store_name} > `;
                            const clean = l.full_path?.startsWith(prefix) ? l.full_path.slice(prefix.length) : (l.full_path || l.location_name);
                            liveBins.push({
                              branchName: b.store_name,
                              path: clean,
                              code: l.full_code || '',
                              qty: Number(l.quantity || 0),
                              role: l.system_role || 'STANDARD'
                            });
                          });
                        }
                      });
                    } else if (Array.isArray(editingProduct?.location_summary)) {
                      editingProduct.location_summary.forEach((l: any) => {
                        liveBins.push({
                          branchName: '',
                          path: l.full_path || l.name || '',
                          code: l.full_code || '',
                          qty: Number(l.quantity || 0),
                          role: l.system_role || 'STANDARD'
                        });
                      });
                    }

                    const customBins = liveBins.filter((b) => b.role === 'STANDARD');
                    const primaryBin = customBins[0] || liveBins[0];

                    return (
                      <div className="pt-1.5 mt-1 border-t border-amber-200/70 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-1.5 text-[11px]">
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${customBins.length > 0 ? 'text-indigo-600' : 'text-amber-600'}`} />
                          {primaryBin ? (
                            <span className="truncate text-slate-800 font-medium" title={liveBins.map(x => `${x.path} (${x.qty})`).join(' • ')}>
                              {primaryBin.path}
                              {primaryBin.code ? <span className="font-mono text-[10px] text-slate-500 ml-1">({primaryBin.code})</span> : null}
                              {liveBins.length > 1 ? <span className="text-[10px] text-indigo-700 ml-1">+{liveBins.length - 1} raf</span> : null}
                            </span>
                          ) : (
                            <span className="truncate text-slate-500">
                              {isTr ? "Özel rafa henüz yerleştirilmedi" : "Not assigned to a shelf yet"}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('placement')}
                          className="px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>{isTr ? "Raf Ata / Yönet" : "Assign Shelf"}</span>
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* 3. GÖRSEL, ETİKETLER & VİTRİN ANAHTARLARI */}
                <div className="order-4 lg:order-none p-2 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-0.5">
                    <span className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-600"></span>
                      <span>{isTr ? (isBookstore ? "Kapak Görseli" : "Görsel & Galeri") : "Image & Gallery"}</span>
                    </span>
                  </div>

                  {/* Ana Görsel & Çoklu Ürün Galerisi */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 p-1 bg-white rounded-lg border border-slate-200 shadow-2xs">
                      <div className="w-7 h-7 rounded border border-slate-200 bg-slate-100 flex items-center justify-center overflow-hidden shrink-0" title={isTr ? "Ana Görsel" : "Main Image"}>
                        {productImageUrl ? (
                          <img 
                            src={normalizeImageUrl(productImageUrl)} 
                            alt="Cover" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (!target.dataset.fallback && productImageUrl.startsWith('http') && !productImageUrl.includes('/api/proxy-image')) {
                                target.dataset.fallback = '1';
                                target.src = `/api/proxy-image?url=${encodeURIComponent(productImageUrl)}`;
                              }
                            }}
                          />
                        ) : (
                          <span className="text-[8px] text-slate-400 font-medium">{isTr ? "Yok" : "None"}</span>
                        )}
                      </div>
                      <input
                        type="text"
                        name="image_url"
                        placeholder={isTr ? "1. Ana görsel linki (https://...)" : "1. Main image URL (https://...)"}
                        className="flex-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-normal text-slate-900 h-6.5 outline-none focus:border-indigo-600"
                        value={productImageUrl}
                        onChange={(e) => setProductImageUrl(e.target.value)}
                      />
                      <div className="shrink-0 scale-90 origin-right">
                        <MultiImageUploader 
                          compact={true}
                          onImagesUploaded={(urls) => {
                            if (urls && urls.length > 0) {
                              if (!productImageUrl) {
                                setProductImageUrl(urls[0]);
                                if (urls.length > 1) {
                                  setProductExtraImages(prev => Array.from(new Set([...prev, ...urls.slice(1)])));
                                }
                              } else {
                                setProductExtraImages(prev => Array.from(new Set([...prev, ...urls])));
                              }
                            }
                          }} 
                          lang={lang} 
                        />
                      </div>
                    </div>

                    {/* Ekstra Ürün Görselleri (Çoklu Resim Linki veya Yükleme) */}
                    <div className="p-1.5 bg-white rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-medium text-indigo-950 uppercase tracking-wider flex items-center gap-1">
                          <Camera className="w-3 h-3 text-indigo-600" />
                          <span>{isTr ? `Ekstra Görseller (${productExtraImages.length})` : `Extra Images (${productExtraImages.length})`}</span>
                        </span>
                        <span className="text-[9px] text-slate-500 font-normal">
                          {isTr ? "Web vitrininde gösterilir" : "Displayed in web gallery"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newExtraImageUrl}
                          onChange={(e) => setNewExtraImageUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const val = newExtraImageUrl.trim();
                              if (val) {
                                const urls = val.split(/[\n\r;|]+|,(?=\s*https?:\/\/)/i).map(s => s.trim()).filter(Boolean);
                                setProductExtraImages(prev => Array.from(new Set([...prev, ...urls.filter(u => u !== productImageUrl)])));
                                setNewExtraImageUrl("");
                              }
                            }
                          }}
                          placeholder={isTr ? "Ekstra resim linki yapıştırın (https://...) ve + Ekle'ye basın" : "Paste extra image URL (https://...) and click + Add"}
                          className="flex-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-normal text-slate-900 h-6.5 outline-none focus:border-indigo-600"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newExtraImageUrl.trim();
                            if (!val) return;
                            const urls = val.split(/[\n\r;|]+|,(?=\s*https?:\/\/)/i).map(s => s.trim()).filter(Boolean);
                            if (!productImageUrl && urls.length > 0) {
                              setProductImageUrl(urls[0]);
                              if (urls.length > 1) {
                                setProductExtraImages(prev => Array.from(new Set([...prev, ...urls.slice(1)])));
                              }
                            } else {
                              setProductExtraImages(prev => Array.from(new Set([...prev, ...urls.filter(u => u !== productImageUrl)])));
                            }
                            setNewExtraImageUrl("");
                          }}
                          className="px-2.5 h-6.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{isTr ? "Link Ekle" : "Add URL"}</span>
                        </button>
                      </div>

                      {/* Galeri Önizleme Küçük Resimleri */}
                      {(productImageUrl || productExtraImages.length > 0) && (
                        <div className="flex items-center gap-1.5 overflow-x-auto py-1 pr-1 custom-scrollbar">
                          {productImageUrl && (
                            <div className="relative group w-12 h-12 rounded-lg border-2 border-indigo-600 bg-slate-50 overflow-hidden shrink-0 shadow-2xs" title={isTr ? "1. Ana Kapak Resmi" : "1. Main Cover Image"}>
                              <img
                                src={normalizeImageUrl(productImageUrl)}
                                alt="Main"
                                className="w-full h-full object-contain bg-white"
                                referrerPolicy="no-referrer"
                              />
                              <span className="absolute bottom-0 inset-x-0 bg-indigo-600 text-white text-[8px] font-medium text-center leading-tight py-0.2">
                                {isTr ? "KAPAK" : "MAIN"}
                              </span>
                            </div>
                          )}
                          {productExtraImages.map((imgUrl, idx) => (
                            <div key={`${imgUrl}-${idx}`} className="relative group w-12 h-12 rounded-lg border border-slate-200 hover:border-indigo-400 bg-white overflow-hidden shrink-0 shadow-2xs">
                              <img
                                src={normalizeImageUrl(imgUrl)}
                                alt={`Extra ${idx + 2}`}
                                className="w-full h-full object-contain bg-white cursor-pointer"
                                referrerPolicy="no-referrer"
                                title={isTr ? "Tıklayarak ana kapak resmi yap" : "Click to set as main cover"}
                                onClick={() => {
                                  const oldMain = productImageUrl;
                                  setProductImageUrl(imgUrl);
                                  setProductExtraImages(prev => {
                                    const filtered = prev.filter((_, i) => i !== idx);
                                    return oldMain ? [oldMain, ...filtered] : filtered;
                                  });
                                }}
                              />
                              <span className="absolute bottom-0 left-0 bg-slate-900/75 text-white text-[8px] font-medium px-1 rounded-tr">
                                #{idx + 2}
                              </span>
                              <button
                                type="button"
                                onClick={() => setProductExtraImages(prev => prev.filter((_, i) => i !== idx))}
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow-xs cursor-pointer"
                                title={isTr ? "Resmi Kaldır" : "Remove Image"}
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <input
                        type="hidden"
                        name="images_data"
                        value={JSON.stringify(
                          Array.from(new Set([productImageUrl, ...productExtraImages].map(s => String(s || "").trim()).filter(Boolean)))
                        )}
                      />
                    </div>
                  </div>

                  {/* Etiketler & Vitrin Izgara Rozetleri (Tüm Sektörler İçin Modern Rozet Izgarası) */}
                  {(() => {
                    const modalSector = isBookstore ? 'bookstore' : (branding?.store_type || 'shoplp');
                    const sectorBadgesList = getSectorBadges(modalSector);

                    return (
                      <div className="space-y-1 pt-0.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-medium text-indigo-950 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                            <span>{isTr ? "Rozetler" : "Badges"}</span>
                          </label>
                          <span className="text-[9px] text-slate-500 font-medium">
                            {isTr ? "Vitrinde öne çıkarılır" : "Featured in showcase"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                          {sectorBadgesList.map((b) => {
                            const isSelected = selectedBookBadges.some(s => s.toLowerCase() === b.id.toLowerCase());
                            const IconComponent = 
                              b.iconName === 'Flame' ? Flame :
                              b.iconName === 'Sparkles' ? Sparkles :
                              b.iconName === 'Star' ? Star :
                              b.iconName === 'Award' ? Award :
                              b.iconName === 'Crown' ? Crown :
                              b.iconName === 'Clock' ? Clock : Tag;

                            return (
                              <button
                                key={`badge-opt-${b.id}`}
                                type="button"
                                onClick={() => toggleBookBadge(b.id)}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-medium flex items-center justify-between gap-1 transition-all border cursor-pointer select-none text-left ${
                                  isSelected
                                    ? `${b.badgeBgClass} border-transparent shadow-xs scale-[1.01]`
                                    : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                                }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <IconComponent className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-current" : b.textClass}`} />
                                  <span className="truncate">{isTr ? b.labelTr : b.labelEn}</span>
                                </div>
                                {isSelected ? (
                                  <Check className="w-3.5 h-3.5 shrink-0 ml-1" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5 shrink-0 text-slate-400 opacity-60 ml-1" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Hidden form inputs to pass values seamlessly */}
                        <input type="hidden" name="labels" value={selectedBookBadges.join(", ")} />
                        {selectedBookBadges.some(s => s.toLowerCase() === "bestseller") && (
                          <input type="hidden" name="is_bestseller" value="on" />
                        )}
                        {selectedBookBadges.some(s => s.toLowerCase() === "featured_week") && (
                          <input type="hidden" name="sector_spec_is_weekly_pick" value="true" />
                        )}
                      </div>
                    );
                  })()}

                  {/* Vitrin ve Satış Durumu Anahtarları (Kompakt Tek Satır) */}
                  <div className="p-1.5 bg-slate-100/90 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="prod_is_web_sale" className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        name="is_web_sale"
                        id="prod_is_web_sale"
                        className="h-3.5 w-3.5 text-indigo-600 rounded cursor-pointer"
                        defaultChecked={editingProduct?.is_web_sale !== false}
                      />
                      <span className="text-[11px] font-medium text-slate-900">
                        {isTr ? (isCafeRestaurant ? "Menüde Yayınla" : "Vitrinde Yayınla") : "Showcase"}
                      </span>
                    </label>

                    <label htmlFor="prod_is_sellable" className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        name="is_sellable"
                        id="prod_is_sellable"
                        className="h-3.5 w-3.5 text-amber-500 rounded cursor-pointer"
                        defaultChecked={editingProduct?.is_sellable !== false}
                      />
                      <span className="text-[11px] font-medium text-slate-900">
                        {isTr ? "Satışa Açık" : "Sellable"}
                      </span>
                    </label>

                    {isCafeRestaurant && (
                      <label htmlFor="prod_is_bestseller" className="flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          name="is_bestseller"
                          id="prod_is_bestseller"
                          className="h-3.5 w-3.5 text-orange-600 rounded cursor-pointer"
                          defaultChecked={!!editingProduct?.is_bestseller}
                        />
                        <span className="text-[11px] font-medium text-slate-900 flex items-center gap-0.5">
                          <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
                          <span>{isTr ? "En Çok Satan" : "Bestseller"}</span>
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* 4. VARYANT AÇ/KAPAT TOGGLE */}
                <div className="order-5 lg:order-none p-2 bg-indigo-50/40 rounded-xl border border-indigo-200/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="prod_has_variants"
                      checked={hasVariants}
                      onChange={(e) => {
                        const val = e.target.checked;
                        if (!val) {
                          handleConvertToSingleProduct(false);
                          return;
                        }
                        setHasVariants(true);
                        if (variants.length === 0) {
                          setVariants([{ 
                            id: `var_${Date.now()}_1`,
                            name: isTr ? (isBookstore ? "Ciltli / Özel Baskı" : isCafeRestaurant ? "Standart Porsiyon" : "Standart Boy") : "Standard", 
                            price: editingProduct?.price || 0, 
                            stock_quantity: editingProduct?.stock_quantity || 10, 
                            barcode: "",
                            sku: `${editingProduct?.barcode || 'PRD'}-V1`,
                            variant_type: 'standard',
                            is_active: true
                          }]);
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 rounded cursor-pointer"
                    />
                    <label htmlFor="prod_has_variants" className="text-[11px] font-medium text-indigo-950 uppercase tracking-wider cursor-pointer select-none">
                      {isTr ? (isBookstore ? "Varyantlı Eser" : "Varyantlı Ürün") : "Has Variants"}
                    </label>
                  </div>
                  {hasVariants && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-medium text-indigo-700 bg-indigo-100 px-1.5 py-0.2 rounded">
                        {variants.length} {isTr ? "Varyant" : "Vars"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleConvertToSingleProduct(false)}
                        className="text-[10px] font-medium text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 px-1.5 py-0.5 rounded transition-colors cursor-pointer flex items-center gap-1"
                        title={isTr ? "Varyantları kaldırıp tekil ürüne çevir" : "Remove variants"}
                      >
                        <Unlink className="w-2.5 h-2.5" />
                        <span>{isTr ? "Tekil Yap" : "Single"}</span>
                      </button>
                    </div>
                  )}
                </div>

                </div>
              </div>

        {activeTab === 'placement' && isShopLp && editingProduct?.id && (
          <div className="p-2">
            <ProductPlacementSection
              productId={Number(editingProduct.id)}
              storeId={Number(branding?.id || branding?.store_id || editingProduct.store_id)}
              isTr={isTr}
              onPlacementChanged={() => {
                setPlacementRefreshKey((k) => k + 1);
                onPlacementChanged?.();
              }}
            />
          </div>
        )}

        {activeTab === 'variants' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-medium text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  <span>{isTr ? "Varyant Matrisi" : "Variant Matrix"}</span>
                </h3>
                {(hasVariants || variants.length > 0) && (
                  <button
                    type="button"
                    onClick={() => handleConvertToSingleProduct(true)}
                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    <span>{isTr ? "Varyantları Kaldır (Tekil Ürüne Çevir)" : "Remove Variants (Make Single)"}</span>
                  </button>
                )}
              </div>
              <VariantMatrixManager
                variants={variants}
                onChange={(updated) => {
                  setVariants(updated);
                  if (updated.length > 0 && !hasVariants) setHasVariants(true);
                }}
                onConvertToSingleProduct={() => handleConvertToSingleProduct(true)}
                baseProduct={{
                  name: editingProduct?.name,
                  price: editingProduct?.price,
                  cost_price: editingProduct?.cost_price,
                  barcode: editingProduct?.barcode,
                  sku: editingProduct?.sku || editingProduct?.barcode,
                  stock_quantity: editingProduct?.stock_quantity,
                  currency: editingProduct?.currency,
                  image_url: productImageUrl
                }}
                isCafeRestaurant={isCafeRestaurant}
                lang={lang}
              />
            </div>
          </div>
        )}

          </div>

          {/* FIXED STICKY FOOTER - ALWAYS IN VIEWPORT */}
          <div className="px-3 sm:px-4 py-2 bg-slate-100 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowProductModal(false);
                setEditingProduct(null);
                if (typeof window !== 'undefined' && sessionStorage.getItem('returnToMarketplaceModal') === 'true') {
                  sessionStorage.removeItem('returnToMarketplaceModal');
                  setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('reopenMarketplaceModal'));
                  }, 50);
                }
              }}
              className="px-3 sm:px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-medium text-xs uppercase tracking-wider transition-all cursor-pointer border-0"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 sm:px-6 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer border-0 flex items-center gap-1.5"
            >
              <span>{isTr ? (isBookstore ? "Eseri Kaydet" : "Ürünü Kaydet") : (isBookstore ? "Save Book" : "Save Product")}</span>
            </button>
          </div>
        </form>
      </motion.div>

      {showMovementModal && editingProduct && (
        <ProductMovementModal
          isOpen={showMovementModal}
          onClose={() => setShowMovementModal(false)}
          product={editingProduct}
          branding={branding}
          storeId={branding?.id}
          onStockUpdated={(newStock) => {
            if (editingProduct) editingProduct.stock_quantity = newStock;
            const input = document.querySelector('form input[name="stock_quantity"]') as HTMLInputElement;
            if (input) input.value = String(newStock);
          }}
        />
      )}
    </div>
  );
};
