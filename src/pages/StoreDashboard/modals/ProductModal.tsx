import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import { X, Sparkles, History, BookOpen, Layers, Unlink } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { VariantMatrixManager } from "../../../components/dashboard/VariantMatrixManager";
import { MarketplaceProductFields } from "../../../components/marketplace/MarketplaceProductFields";
import ProductMovementModal from "../../../components/ProductMovementModal";
import { getConnectedMarketplaces } from "../../../utils/marketplaceEStores";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { extractProductLabels } from "../../../data/bookstoreBadges";
import { ProductPlacementSection } from "../warehouse/ProductPlacementSection";
import { isStoreMultilangEnabled } from "../../../utils/storefrontTranslation";
import {
  buildCategoriesList,
  buildSubCategoriesMap,
  getStoreDefaultTaxRateStr,
  resolveConfiguredVatRateForCategory,
  buildAvailableVatPresets,
  parseJsonArrayField,
  parseJsonObjectField,
  triggerFormInputValue,
  applySingleProductFallbackValues,
  dispatchReturnToMarketplaceIfNeeded,
} from "./productModal/productModalHelpers";
import { ProductIdentityAndSpecsSection } from "./productModal/ProductIdentityAndSpecsSection";
import { ProductHorecaSection } from "./productModal/ProductHorecaSection";
import { ProductPricingAndStockColumn } from "./productModal/ProductPricingAndStockColumn";
import { ProductMediaAndBadgesCard } from "./productModal/ProductMediaAndBadgesCard";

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
  initialTab?: "general" | "variants" | "placement";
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
  initialTab = "general",
  onPlacementChanged,
}: ProductModalProps) => {
  const formRef = useRef<HTMLFormElement>(null);
  const [productImageUrl, setProductImageUrl] = useState("");
  const [productExtraImages, setProductExtraImages] = useState<string[]>([]);
  const [newExtraImageUrl, setNewExtraImageUrl] = useState("");
  const [productType, setProductType] = useState<string>("product");
  const [isDigitalMenu, setIsDigitalMenu] = useState<boolean>(true);
  const [isWebSale, setIsWebSale] = useState<boolean>(true);
  const [isSellable, setIsSellable] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"general" | "variants" | "placement" | "marketplaces">("general");
  const [quickPlacementBranches, setQuickPlacementBranches] = useState<any[] | null>(null);
  const [placementRefreshKey, setPlacementRefreshKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [isNewCategoryMode, setIsNewCategoryMode] = useState(false);
  const [isNewSubCategoryMode, setIsNewSubCategoryMode] = useState(false);
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [hbCategories, setHbCategories] = useState<any[]>([]);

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
  const [showMovementModal, setShowMovementModal] = useState(false);

  const domainId = resolveDomainId(branding);
  const isCafeRestaurant = domainId === "HORECA" || domainId === "HOTEL";
  const isPortfolio = domainId === "REAL_ESTATE" || domainId === "AUTOMOTIVE";
  const isBookstore = domainId === "BOOKSTORE";
  const isShopLp = domainId === "RETAIL" || domainId === "BOOKSTORE";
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

  const [isPublishingToHb, setIsPublishingToHb] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [generatingAiDesc, setGeneratingAiDesc] = useState(false);
  const [marketPrices, setMarketPrices] = useState<any>(null);

  useEffect(() => {
    if (showProductModal && isMarketplaceEnabled && connectedMarketplaces.hepsiburada) {
      api
        .getHepsiburadaCategories(branding?.id || branding?.store_id)
        .then((res: any) => {
          const data = res?.data?.categories || res?.categories || (Array.isArray(res?.data) ? res.data : []);
          if (Array.isArray(data) && data.length > 0) setHbCategories(data);
        })
        .catch((err) => console.error("HB Cat Fetch Error:", err));
    }
  }, [showProductModal, isMarketplaceEnabled, connectedMarketplaces.hepsiburada, branding?.id, branding?.store_id]);

  const handleCloseModal = () => {
    setShowProductModal(false);
    setEditingProduct(null);
    dispatchReturnToMarketplaceIfNeeded();
  };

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
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: productName,
          category: selectedCategory || editingProduct?.category || "",
          sub_category: selectedSubCategory || editingProduct?.sub_category || "",
          brand: brandInput?.value?.trim() || editingProduct?.brand || "",
          barcode: barcodeInput?.value?.trim() || editingProduct?.barcode || "",
          sector: isCafeRestaurant ? "horeca" : "retail",
          lang: isTr ? "tr" : "en",
        }),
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
            brand: !prev?.brand && generatedBrand ? generatedBrand : prev?.brand,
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
        toast.success(
          isTr ? "İngilizce çeviri hazırlandı. Kaydettiğinizde vitrine yansıyacaktır." : "English translation ready."
        );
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
    const barcodeInput =
      (document.querySelector('form input[name="barcode"]') as HTMLInputElement) ||
      (document.querySelector('input[name="barcode"]') as HTMLInputElement);
    const barcodeVal = barcodeInput?.value?.trim();
    if (!barcodeVal || barcodeVal.length < 5) {
      alert(
        isTr
          ? "Lütfen önce geçerli bir ISBN / barkod giriniz (örn: 9789752128262)!"
          : "Please enter a valid ISBN/barcode first!"
      );
      return;
    }
    try {
      setLookupLoading(true);
      const res = await api.lookupBarcode(barcodeVal, branding?.id || branding?.store_id);
      const dataObj = res?.data || res;
      if (dataObj && (dataObj.success || dataObj.data || dataObj.name)) {
        const d = dataObj.data || dataObj;

        triggerFormInputValue('form input[name="name"]', d.name);
        triggerFormInputValue('form input[name="author"]', d.author);
        triggerFormInputValue('form input[name="brand"]', d.publisher || d.brand);
        triggerFormInputValue('form input[name="category"]', d.category);
        triggerFormInputValue('form input[name="sub_category"]', d.sub_category);
        triggerFormInputValue('form textarea[name="description"]', d.description);
        triggerFormInputValue('form input[name="image_url"]', d.image_url);

        if (d.market_prices) {
          setMarketPrices(d.market_prices);
          const priceEl = document.querySelector('form input[name="price"]') as HTMLInputElement;
          if (priceEl && (!priceEl.value || parseFloat(priceEl.value) === 0)) {
            const suggested =
              d.market_prices.suggested_price || d.market_prices.min_price || d.market_prices.avg_price;
            if (suggested && suggested > 0) {
              triggerFormInputValue('form input[name="price"]', suggested.toString());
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
            market_prices: d.market_prices || prev?.market_prices,
          }));
        }

        const priceInfoText = d.market_prices
          ? `\n\n📊 Piyasa Fiyat Analizi Bulundu:\n• Önerilen / Canlı Fiyat: ₺${(
              d.market_prices.suggested_price || d.market_prices.min_price
            )?.toFixed(2)}\n• Piyasa Aralığı: ₺${d.market_prices.min_price?.toFixed(2)} - ₺${d.market_prices.max_price?.toFixed(2)}`
          : "";

        alert(
          isTr
            ? `Kitap bilgileri ve piyasa analizi başarıyla getirildi:\n\n• Eser: ${d.name}\n• Yazar: ${d.author || "Belirtilmemiş"}\n• Yayıncı: ${d.publisher || d.brand || "Belirtilmemiş"}${priceInfoText}`
            : `Book details retrieved successfully!\n\n• Title: ${d.name}\n• Author: ${d.author || "Not specified"}\n• Publisher: ${d.publisher || d.brand || "Not specified"}${priceInfoText}`
        );
      } else {
        alert(
          dataObj?.error ||
            (isTr ? "Kataloglarda bu ISBN numarasına ait kitap bulunamadı." : "Book not found in catalogs.")
        );
      }
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.error ||
        err?.message ||
        (isTr ? "Kitap bilgisi getirilemedi" : "Failed to lookup book");
      alert(errMsg);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleDirectPublishToHb = async () => {
    if (!editingProduct?.id) {
      alert(isTr ? "Lütfen önce ürünü kaydedin." : "Please save the product first.");
      return;
    }
    if (!editingProduct.barcode || !String(editingProduct.barcode).trim()) {
      alert(
        isTr
          ? "Hepsiburada'da ilana açmak için ürünün geçerli bir barkodu olmalıdır!"
          : "Barcode is required to publish on Hepsiburada!"
      );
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
            marketplace_data: data.marketplace_data || prev?.marketplace_data,
          }));
        }
        alert(
          isTr
            ? data.message || "Ürün Hepsiburada'ya başarıyla gönderildi / ilana açıldı!"
            : "Product published to Hepsiburada!"
        );
      } else {
        alert(data?.error || (isTr ? "Aktarım başarısız" : "Publish failed"));
      }
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || (isTr ? "Aktarım başarısız" : "Publish failed"));
    } finally {
      setIsPublishingToHb(false);
    }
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

  const categoriesList = useMemo(
    () => buildCategoriesList(branding, products, editingProduct),
    [products, branding?.operator_categories, editingProduct?.category, editingProduct?.category_2]
  );

  const subCategoriesMap = useMemo(
    () => buildSubCategoriesMap(branding, products, editingProduct),
    [products, branding?.operator_categories, editingProduct?.category, editingProduct?.sub_category]
  );

  const storeDefaultTaxRateStr = useMemo(
    () => getStoreDefaultTaxRateStr(branding),
    [branding?.default_tax_rate]
  );

  const resolveConfiguredVatRate = (catName?: string): string =>
    resolveConfiguredVatRateForCategory(branding, storeDefaultTaxRateStr, catName);

  const [productTaxRate, setProductTaxRate] = useState<string>(storeDefaultTaxRateStr);
  const [isTaxManuallyEdited, setIsTaxManuallyEdited] = useState<boolean>(false);

  const availableVatPresets = useMemo(
    () => buildAvailableVatPresets(storeDefaultTaxRateStr, branding, productTaxRate),
    [storeDefaultTaxRateStr, branding?.category_tax_rules, productTaxRate]
  );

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
      const rawImgs = parseJsonArrayField<string>(editingProduct?.images);
      const extras = rawImgs
        .map((u: any) => String(u || "").trim())
        .filter((u: string) => Boolean(u) && u !== mainImg);
      setProductExtraImages(Array.from(new Set(extras)));
      setNewExtraImageUrl("");
      const freshProd = editingProduct?.id
        ? (products.find((p: any) => Number(p.id) === Number(editingProduct.id)) || editingProduct)
        : editingProduct;
      const resolvedInitialType = freshProd?.product_type || (isCafeRestaurant ? "menu_item" : "product");
      setProductType(resolvedInitialType);
      setIsDigitalMenu(
        freshProd
          ? freshProd.is_digital_menu !== false && String(freshProd.product_type || "").toLowerCase() !== "raw_material"
          : resolvedInitialType !== "raw_material"
      );
      setIsWebSale(
        freshProd
          ? freshProd.is_web_sale !== false
          : resolvedInitialType !== "raw_material"
      );
      setIsSellable(
        freshProd
          ? freshProd.is_sellable !== false
          : resolvedInitialType !== "raw_material"
      );
      const cat = editingProduct?.category || "";
      const sub = editingProduct?.sub_category || "";
      setSelectedCategory(cat);
      setSelectedSubCategory(sub);

      const configuredVat = resolveConfiguredVatRate(cat);
      const hasExplicitProductTax =
        editingProduct?.tax_rate !== undefined &&
        editingProduct?.tax_rate !== null &&
        String(editingProduct.tax_rate).trim() !== "" &&
        !isNaN(Number(editingProduct.tax_rate));
      const productTaxStr = hasExplicitProductTax ? String(Number(editingProduct.tax_rate)) : configuredVat;
      const initialVat =
        !editingProduct?.id || !hasExplicitProductTax || (productTaxStr === "20" && configuredVat !== "20")
          ? configuredVat
          : productTaxStr;
      setProductTaxRate(initialVat);
      setIsTaxManuallyEdited(false);

      setActiveTab(
        initialTab === "placement" && isShopLp && editingProduct?.id
          ? "placement"
          : initialTab === "variants"
          ? "variants"
          : "general"
      );

      const parsedVars = parseJsonArrayField(editingProduct?.variants);
      setHasVariants(parsedVars.length > 0);
      setVariants(parsedVars);

      // Parse and set Allergens & Nutrition
      setSelectedAllergens(parseJsonArrayField<string>(editingProduct?.allergens));
      setCalories(editingProduct?.calories || "");
      setPrepTimeMin(editingProduct?.prep_time_min || "");
      setPortionSize(editingProduct?.portion_size || "");
      setProtein(editingProduct?.protein || editingProduct?.sector_data?.protein || "");
      setCarbs(editingProduct?.carbs || editingProduct?.sector_data?.carbs || "");
      setFat(editingProduct?.fat || editingProduct?.sector_data?.fat || "");
      setSugar(editingProduct?.sugar || editingProduct?.sector_data?.sugar || "");
      setFiber(editingProduct?.fiber || editingProduct?.sector_data?.fiber || "");
      setAllergenWarning(editingProduct?.allergen_warning || editingProduct?.sector_data?.allergen_warning || "");

      setSelectedBookBadges(isBookstore ? extractProductLabels(editingProduct) : []);

      const hasCategories = categoriesList.length > 0;
      setIsNewCategoryMode(cat ? !categoriesList.includes(cat) : !hasCategories);

      const availableSubs = cat ? Array.from(subCategoriesMap.get(cat) || []) : [];
      setIsNewSubCategoryMode(sub ? !availableSubs.includes(sub) : availableSubs.length === 0);

      // Load English translation from sector_data if present
      const parsedSd = parseJsonObjectField(editingProduct?.sector_data);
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
      setProductType(isCafeRestaurant ? "menu_item" : "product");
      setIsDigitalMenu(true);
      setIsWebSale(true);
      setIsSellable(true);
      setSelectedCategory("");
      setSelectedSubCategory("");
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
    api
      .getProductPlacement(Number(editingProduct.id), resolvedStoreId)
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

  const handleProductTypeChange = (nextType: string) => {
    const prevType = productType;
    setProductType(nextType);
    if (isCafeRestaurant) {
      if (nextType === "raw_material") {
        setIsDigitalMenu(false);
        setIsWebSale(false);
        setIsSellable(false);
      } else if (nextType === "menu_item") {
        setIsDigitalMenu(true);
        setIsSellable(true);
      } else if (nextType === "product" && prevType === "raw_material") {
        setIsDigitalMenu(true);
        setIsSellable(true);
      } else if (nextType === "product" || nextType === "service") {
        setIsSellable(true);
      }
    }
  };

  const handleDigitalMenuChange = (checked: boolean) => {
    setIsDigitalMenu(checked);
    if (isCafeRestaurant && checked) {
      setIsSellable(true);
      if (productType === "raw_material") {
        setProductType("product");
      }
    }
  };

  const handleWebSaleChange = (checked: boolean) => {
    setIsWebSale(checked);
  };

  const toggleBookBadge = (badgeId: string) => {
    setSelectedBookBadges((prev) => {
      const exists = prev.some((b) => b.toLowerCase() === badgeId.toLowerCase());
      return exists ? prev.filter((b) => b.toLowerCase() !== badgeId.toLowerCase()) : [...prev, badgeId];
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
      setEditingProduct((prev: any) => ({ ...prev, category: val, sub_category: "" }));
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
      setEditingProduct((prev: any) => ({ ...prev, category: val, sub_category: "" }));
    }
  };

  const handleSubCategoryChange = (val: string) => {
    setSelectedSubCategory(val);
    if (editingProduct) {
      setEditingProduct((prev: any) => ({ ...prev, sub_category: val }));
    }
  };

  const handleConvertToSingleProduct = (switchToGeneral = true) => {
    applySingleProductFallbackValues(formRef.current, variants);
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

  const baseVariantProduct = {
    name: editingProduct?.name,
    price: editingProduct?.price,
    cost_price: editingProduct?.cost_price,
    barcode: editingProduct?.barcode,
    sku: editingProduct?.sku || editingProduct?.barcode,
    stock_quantity: editingProduct?.stock_quantity,
    currency: editingProduct?.currency,
    image_url: productImageUrl,
  };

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
                      ? isBookstore
                        ? "Eseri Düzenle"
                        : "Ürünü Düzenle"
                      : isBookstore
                      ? "Edit Book"
                      : "Edit Product"
                    : isTr
                    ? isBookstore
                      ? "Yeni Eser Ekle"
                      : "Yeni Ürün Ekle"
                    : isBookstore
                    ? "Add Book"
                    : "New Product"}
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
                  ? isBookstore
                    ? "Eser künyesi, vitrin ve fiyatlandırma."
                    : "Stok, fiyat ve vitrin tanımları."
                  : isBookstore
                  ? "Book details and pricing."
                  : "Product details and pricing."}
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
              onClick={handleCloseModal}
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
            onClick={() => setActiveTab("general")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
              activeTab === "general"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
            }`}
          >
            {isTr ? "1. Temel Bilgiler" : "1. General"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("variants")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
              activeTab === "variants"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
            }`}
          >
            <span>{isTr ? "2. Varyantlar" : "2. Variants"}</span>
            {variants.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === "variants" ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-800"
                }`}
              >
                {variants.length}
              </span>
            )}
          </button>
          {isShopLp && editingProduct?.id && (
            <button
              type="button"
              onClick={() => setActiveTab("placement")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                activeTab === "placement"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
              }`}
            >
              {isTr ? "3. Stok & Yerleşim" : "3. Stock & Bins"}
            </button>
          )}
        </div>

        {/* UNIFIED FORM WITH FIXED STICKY FOOTER */}
        <form
          ref={formRef}
          key={editingProduct?.id ? `product-form-${editingProduct.id}` : "product-form-new"}
          onInvalid={(e) => {
            const target = e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
            if (!target) return;
            const fieldName = target.getAttribute("name") || "";
            const fieldLabels: Record<string, string> = isTr
              ? {
                  name: isBookstore ? "Eser Adı" : "Ürün Adı",
                  price: "Satış Fiyatı",
                  barcode: "Barkod / ISBN",
                }
              : {
                  name: "Product Name",
                  price: "Price",
                  barcode: "Barcode",
                };
            const label = fieldLabels[fieldName] || fieldName || (isTr ? "Zorunlu alan" : "Required field");
            if (activeTab !== "general") {
              setActiveTab("general");
            }
            toast.error(
              isTr
                ? `Kaydetmeden önce lütfen "${label}" alanını doldurun.`
                : `Please fill in "${label}" before saving.`
            );
            setTimeout(() => {
              target.scrollIntoView({ behavior: "smooth", block: "center" });
              target.focus?.();
            }, 50);
          }}
          onSubmit={(e) => {
            if (handleAddProduct) handleAddProduct(e);
          }}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
        >
          <input type="hidden" name="has_variants" value={hasVariants && variants.length > 0 ? "true" : "false"} />
          <input type="hidden" name="variants_data" value={JSON.stringify(hasVariants ? variants : [])} />

          {/* SCROLLABLE BODY */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-2.5 space-y-2 pb-24 sm:pb-2.5">
            <div className={activeTab === "general" ? "grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start" : "hidden"}>
              {/* LEFT COLUMN: IDENTIFICATION, SPECS, DESCRIPTION, RECIPE */}
              <div className="contents lg:block lg:col-span-7 xl:col-span-8 lg:space-y-2">
                <ProductIdentityAndSpecsSection
                  editingProduct={editingProduct}
                  branding={branding}
                  isTr={isTr}
                  isBookstore={isBookstore}
                  isCafeRestaurant={isCafeRestaurant}
                  isPortfolio={isPortfolio}
                  isMultilangEnabled={isMultilangEnabled}
                  hasVariants={hasVariants}
                  productType={productType}
                  setProductType={handleProductTypeChange}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  selectedSubCategory={selectedSubCategory}
                  setSelectedSubCategory={setSelectedSubCategory}
                  isNewCategoryMode={isNewCategoryMode}
                  setIsNewCategoryMode={setIsNewCategoryMode}
                  isNewSubCategoryMode={isNewSubCategoryMode}
                  setIsNewSubCategoryMode={setIsNewSubCategoryMode}
                  categoriesList={categoriesList}
                  subCategoriesMap={subCategoriesMap}
                  handleCategoryChange={handleCategoryChange}
                  handleCategoryTextChange={handleCategoryTextChange}
                  handleSubCategoryChange={handleSubCategoryChange}
                  lookupLoading={lookupLoading}
                  handleAutoLookup={handleAutoLookup}
                  selectedBookBadges={selectedBookBadges}
                  setSelectedBookBadges={setSelectedBookBadges}
                  generatingAiDesc={generatingAiDesc}
                  handleGenerateProductAiDesc={handleGenerateProductAiDesc}
                  showEnTranslationPanel={showEnTranslationPanel}
                  setShowEnTranslationPanel={setShowEnTranslationPanel}
                  enName={enName}
                  setEnName={setEnName}
                  enDescription={enDescription}
                  setEnDescription={setEnDescription}
                  enCategory={enCategory}
                  enSubCategory={enSubCategory}
                  translatingSingleProduct={translatingSingleProduct}
                  handleTranslateSingleProduct={handleTranslateSingleProduct}
                />

                {/* PAZARYERİ ENTEGRASYONU VE ZORUNLU ALANLAR (SADECE shopLP & FİZİKSEL ÜRÜNLER) */}
                {isMarketplaceEnabled && productType !== "service" && (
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
                        <span>
                          {isPublishingToHb ? "Hepsiburada'ya Gönderiliyor..." : "Hepsiburada'da Satışa Aç"}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* HORECA / CAFE RESTAURANT RECIPE & NUTRITION */}
                {isCafeRestaurant && (
                  <ProductHorecaSection
                    isTr={isTr}
                    products={products}
                    editingProduct={editingProduct}
                    recipeItems={recipeItems}
                    setRecipeItems={setRecipeItems}
                    ingredientSearch={ingredientSearch}
                    setIngredientSearch={setIngredientSearch}
                    showIngredientSelector={showIngredientSelector}
                    setShowIngredientSelector={setShowIngredientSelector}
                    selectedAllergens={selectedAllergens}
                    setSelectedAllergens={setSelectedAllergens}
                    calories={calories}
                    setCalories={setCalories}
                    prepTimeMin={prepTimeMin}
                    setPrepTimeMin={setPrepTimeMin}
                    portionSize={portionSize}
                    setPortionSize={setPortionSize}
                    protein={protein}
                    setProtein={setProtein}
                    carbs={carbs}
                    setCarbs={setCarbs}
                    fat={fat}
                    setFat={setFat}
                    sugar={sugar}
                    setSugar={setSugar}
                    fiber={fiber}
                    setFiber={setFiber}
                    allergenWarning={allergenWarning}
                    setAllergenWarning={setAllergenWarning}
                  />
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
                      baseProduct={baseVariantProduct}
                      isCafeRestaurant={isCafeRestaurant}
                      lang={lang}
                    />
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: PRICING, STOCK, MEDIA, VISIBILITY */}
              <div className="contents lg:block lg:col-span-5 xl:col-span-4 lg:space-y-2">
                <ProductPricingAndStockColumn
                  editingProduct={editingProduct}
                  branding={branding}
                  isTr={isTr}
                  isBookstore={isBookstore}
                  isCafeRestaurant={isCafeRestaurant}
                  isShopLp={isShopLp}
                  hasVariants={hasVariants}
                  variants={variants}
                  productType={productType}
                  storeDefaultTaxRateStr={storeDefaultTaxRateStr}
                  productTaxRate={productTaxRate}
                  setProductTaxRate={setProductTaxRate}
                  setIsTaxManuallyEdited={setIsTaxManuallyEdited}
                  availableVatPresets={availableVatPresets}
                  marketPrices={marketPrices}
                  setMarketPrices={setMarketPrices}
                  quickPlacementBranches={quickPlacementBranches}
                  onOpenPlacementTab={() => setActiveTab("placement")}
                />

                <ProductMediaAndBadgesCard
                  editingProduct={editingProduct}
                  branding={branding}
                  isTr={isTr}
                  lang={lang}
                  isBookstore={isBookstore}
                  isCafeRestaurant={isCafeRestaurant}
                  productType={productType}
                  isDigitalMenu={isDigitalMenu}
                  setIsDigitalMenu={handleDigitalMenuChange}
                  isWebSale={isWebSale}
                  setIsWebSale={handleWebSaleChange}
                  isSellable={isSellable}
                  setIsSellable={setIsSellable}
                  productImageUrl={productImageUrl}
                  setProductImageUrl={setProductImageUrl}
                  productExtraImages={productExtraImages}
                  setProductExtraImages={setProductExtraImages}
                  newExtraImageUrl={newExtraImageUrl}
                  setNewExtraImageUrl={setNewExtraImageUrl}
                  selectedBookBadges={selectedBookBadges}
                  toggleBookBadge={toggleBookBadge}
                  hasVariants={hasVariants}
                  setHasVariants={setHasVariants}
                  variants={variants}
                  setVariants={setVariants}
                  handleConvertToSingleProduct={handleConvertToSingleProduct}
                />
              </div>
            </div>

            {activeTab === "placement" && isShopLp && editingProduct?.id && (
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

            {activeTab === "variants" && (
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
                        <span>
                          {isTr
                            ? "Varyantları Kaldır (Tekil Ürüne Çevir)"
                            : "Remove Variants (Make Single)"}
                        </span>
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
                    baseProduct={baseVariantProduct}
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
              onClick={handleCloseModal}
              className="px-3 sm:px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-medium text-xs uppercase tracking-wider transition-all cursor-pointer border-0"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 sm:px-6 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer border-0 flex items-center gap-1.5"
            >
              <span>
                {isTr
                  ? isBookstore
                    ? "Eseri Kaydet"
                    : "Ürünü Kaydet"
                  : isBookstore
                  ? "Save Book"
                  : "Save Product"}
              </span>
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
