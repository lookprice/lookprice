import React, { useState, useEffect, useRef } from "react";
import {
  getAttributesForCategory,
  suggestMarketplaceCategory,
  HEPSIBURADA_DEFAULT_CATEGORIES,
  resolveScopedCategoryAttributes,
} from "@/data/marketplaceCategoriesData";
import { getCanonicalKey, pruneCanonicalAliases } from "@/services/crossMarketplaceAttributeMapper";
import { api } from "@/services/api";
import { getMarketplaceListingUrl } from "@/utils/marketplaceUrls";
import { getConnectedMarketplaces, ConnectedMarketplaces } from "@/utils/marketplaceEStores";
import {
  getHbData,
  getAmzData,
  extractCatIdFromMapping,
  getMappingForKeys,
  buildFullMarketplacePayload,
  parseHepsiburadaSkuOrUrl,
  parseAmazonAsinOrUrl,
} from "./productFields/marketplaceFieldHelpers";
import { HepsiburadaSectionCard } from "./productFields/HepsiburadaSectionCard";
import { AmazonSectionCard } from "./productFields/AmazonSectionCard";

interface MarketplaceProductFieldsProps {
  product: any;
  onUpdate: (data: any) => void;
  isTr: boolean;
  categories: any[];
  storeSettings?: any;
  connectedMarketplaces?: ConnectedMarketplaces;
  branding?: any;
}

export const MarketplaceProductFields = ({
  product,
  onUpdate,
  isTr,
  categories = [],
  storeSettings,
  connectedMarketplaces,
  branding,
}: MarketplaceProductFieldsProps) => {
  const [marketData, setMarketData] = useState(() => getHbData(product));
  const [amzData, setAmzData] = useState(() => getAmzData(product));
  const [hbSkuInput, setHbSkuInput] = useState(product?.hepsiburada_sku || marketData.hepsiburadaSku || "");
  const [amzAsinInput, setAmzAsinInput] = useState(product?.amazon_asin || amzData.asin || "");
  const lastEmittedMpRef = useRef<string>("");
  const lastProductIdRef = useRef<any>(product?.id);

  const [searchTerm, setSearchTerm] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAttributesEditor, setShowAttributesEditor] = useState(true);
  const [revisingHbImages, setRevisingHbImages] = useState(false);
  const [dynamicAttributes, setDynamicAttributes] = useState<any[]>([]);
  const [loadingAttributes, setLoadingAttributes] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingCategories, setSearchingCategories] = useState(false);
  const [selectedCategoryCache, setSelectedCategoryCache] = useState<any>(null);

  // Sync state ONLY if switching product or external marketplace_data genuinely differs from our last emission
  useEffect(() => {
    const incomingMpJson = JSON.stringify(product?.marketplace_data || {});
    const isSameProduct = lastProductIdRef.current === product?.id;
    lastProductIdRef.current = product?.id;

    if (isSameProduct && lastEmittedMpRef.current && incomingMpJson === lastEmittedMpRef.current) {
      return;
    }

    const currentHb = getHbData(product);
    const currentAmz = getAmzData(product);
    setMarketData(currentHb);
    setAmzData(currentAmz);
    setHbSkuInput(product?.hepsiburada_sku || currentHb.hepsiburadaSku || "");
    setAmzAsinInput(product?.amazon_asin || currentAmz.asin || "");
  }, [product?.id, product?.hepsiburada_sku, product?.amazon_asin, JSON.stringify(product?.marketplace_data)]);

  // Check store-level category mapping across all marketplace settings
  const catKey = product?.category ? String(product.category).trim() : "";
  const subCatKey = product?.sub_category ? String(product.sub_category).trim() : "";
  const hierarchicalKey = catKey && subCatKey ? `${catKey} > ${subCatKey}` : "";

  const storeMappedCatId = getMappingForKeys(hierarchicalKey, subCatKey, catKey, storeSettings, branding);

  // Respect user-selected category override (unless it's a bogus placeholder ID), then store category mapping
  const validMarketCatId = extractCatIdFromMapping(marketData.categoryId);
  let resolvedCatId = validMarketCatId || (storeMappedCatId ? String(storeMappedCatId) : "");

  // Smart child-category-first auto-match against verified Hepsiburada leaf catalog
  if (!resolvedCatId && (hierarchicalKey || subCatKey || catKey)) {
    const catalogPool = categories && categories.length > 0 ? categories : HEPSIBURADA_DEFAULT_CATEGORIES;
    const suggestion = suggestMarketplaceCategory(hierarchicalKey || subCatKey || catKey, catalogPool);
    if (suggestion.bestMatch?.id) {
      resolvedCatId = String(suggestion.bestMatch.id);
    }
  }

  // Last resort: parent category mapping
  if (!resolvedCatId && catKey) {
    const parentFallback = getMappingForKeys("", "", catKey, storeSettings, branding);
    if (parentFallback) resolvedCatId = parentFallback;
  }

  const effectiveCatId = resolvedCatId;

  let activeCategory = [
    ...(selectedCategoryCache ? [selectedCategoryCache] : []),
    ...searchResults,
    ...categories,
    ...HEPSIBURADA_DEFAULT_CATEGORIES,
  ].find((c) => String(c.id || c.categoryId) === String(effectiveCatId));

  if (!activeCategory && (catKey || subCatKey)) {
    activeCategory = {
      id: Number(effectiveCatId) || 676,
      name: subCatKey || catKey,
      displayName: subCatKey ? `${catKey} > ${subCatKey}` : catKey,
      paths: subCatKey ? [catKey, subCatKey] : [catKey],
      leaf: true,
      available: true,
    };
  }

  if (!activeCategory && effectiveCatId === "970") {
    activeCategory = {
      id: 970,
      name: "USB Flash Bellekler",
      displayName: "Bilgisayar > Veri Depolama > Usb Bellek",
      paths: ["Bilgisayar", "Veri Depolama", "Usb Bellek"],
      leaf: true,
      available: true,
    };
  }

  // Load Dynamic Category Attributes from API whenever effectiveCatId or category/sub_category changes
  useEffect(() => {
    if (!effectiveCatId && !catKey && !subCatKey) {
      setDynamicAttributes([]);
      return;
    }

    const isGenericLaptopParent = ["98", "3000500", "103165"].includes(String(effectiveCatId));
    const hasExplicitOrMatchedCat = Boolean(activeCategory && (!isGenericLaptopParent || Boolean(validMarketCatId)));

    const leafLabel = hasExplicitOrMatchedCat
      ? activeCategory?.name || activeCategory?.displayName || subCatKey || catKey || ""
      : subCatKey || activeCategory?.name || catKey || "";
    const leafPaths = hasExplicitOrMatchedCat
      ? activeCategory?.paths && activeCategory.paths.length > 0
        ? activeCategory.paths
        : [catKey, subCatKey].filter(Boolean)
      : catKey || subCatKey
      ? [catKey, subCatKey].filter(Boolean)
      : activeCategory?.paths || [];

    const localFallback = getAttributesForCategory(leafLabel, leafPaths, effectiveCatId);
    setDynamicAttributes(localFallback);

    if (!effectiveCatId) {
      return;
    }

    let isCancelled = false;
    setLoadingAttributes(true);
    const storeId = storeSettings?.id || product?.store_id;
    const queryCat = hasExplicitOrMatchedCat ? activeCategory?.paths?.[0] || activeCategory?.name || "" : catKey;
    const querySubCat = hasExplicitOrMatchedCat ? activeCategory?.name || "" : subCatKey;

    api
      .getHepsiburadaCategoryAttributes(effectiveCatId, storeId, queryCat, querySubCat)
      .then((res: any) => {
        if (isCancelled) return;
        const source = res.data?.source || res.source || "";
        const attrs = res.data?.attributes || res.attributes || [];
        if (Array.isArray(attrs) && attrs.length > 0 && (source === "live_api" || localFallback.length === 0)) {
          setDynamicAttributes(attrs);
        } else {
          setDynamicAttributes(localFallback);
        }
      })
      .catch((err) => {
        if (isCancelled) return;
        console.warn("Dynamic HB Attributes Fetch Error:", err);
        setDynamicAttributes(localFallback);
      })
      .finally(() => {
        if (!isCancelled) setLoadingAttributes(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [effectiveCatId, validMarketCatId, catKey, subCatKey, activeCategory?.name]);

  // Live Category Search Handler with debounce
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setSearchingCategories(true);
      const storeId = storeSettings?.id || product?.store_id;

      api
        .get(`/api/integrations/hepsiburada/categories/search?q=${encodeURIComponent(searchTerm)}${storeId ? `&storeId=${storeId}` : ""}`)
        .then((res: any) => {
          const list = res.data?.categories || res.categories || [];
          if (Array.isArray(list)) {
            setSearchResults(list);
          }
        })
        .catch(() => {})
        .finally(() => setSearchingCategories(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const categoryAttributes =
    dynamicAttributes.length > 0
      ? dynamicAttributes
      : activeCategory
      ? getAttributesForCategory(activeCategory.name || activeCategory.displayName || "", activeCategory.paths || [], effectiveCatId)
      : [];

  const prodMainCat = String(product?.category || "").trim();
  const prodSubCat = String(product?.sub_category || "").trim();
  const prodLocalCatKey = prodMainCat && prodSubCat ? `${prodMainCat} > ${prodSubCat}` : prodMainCat;
  const scopedAttrOpts = {
    mainCategory: prodMainCat,
    subCategory: prodSubCat,
    includeMainFallback: true,
  };

  const storeCategoryAttrs: Record<string, any> = {
    ...resolveScopedCategoryAttributes(branding?.pazarama_settings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.amazon_settings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.n11_settings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.trendyol_settings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(branding?.hepsiburada_settings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
    ...resolveScopedCategoryAttributes(storeSettings?.categoryAttributes, prodLocalCatKey, effectiveCatId, scopedAttrOpts),
  };

  const findStoreCategoryAttrConfig = (attr: any): any => {
    if (!storeCategoryAttrs || typeof storeCategoryAttrs !== "object") return undefined;
    if (storeCategoryAttrs[attr.id] !== undefined) return storeCategoryAttrs[attr.id];
    if (attr.name && storeCategoryAttrs[attr.name] !== undefined) return storeCategoryAttrs[attr.name];
    const targetCanonical = getCanonicalKey(attr.id || attr.name || "");
    const targetNameCanonical = getCanonicalKey(attr.name || attr.id || "");
    for (const [k, v] of Object.entries(storeCategoryAttrs)) {
      if (k.toLowerCase() === String(attr.id).toLowerCase()) return v;
      if (attr.name && k.toLowerCase() === String(attr.name).toLowerCase()) return v;
      const kCanon = getCanonicalKey(k);
      if (kCanon && (kCanon === targetCanonical || kCanon === targetNameCanonical)) return v;
    }
    return undefined;
  };

  const displayCategories =
    searchResults.length > 0
      ? searchResults
      : categories.filter((c) => {
          if (!searchTerm) return true;
          const name = (c.displayName || c.name || "").toLowerCase();
          const id = String(c.id || c.categoryId || "").toLowerCase();
          return name.includes(searchTerm.toLowerCase()) || id.includes(searchTerm.toLowerCase());
        });

  const getFullMarketplacePayload = (hbSlice: any, amzSlice?: any) =>
    buildFullMarketplacePayload(product, hbSlice, amzSlice, amzData);

  const emitProductUpdate = (nextMarketData: any, extraFields?: Record<string, any>) => {
    const fullMp = getFullMarketplacePayload(nextMarketData);
    lastEmittedMpRef.current = JSON.stringify(fullMp);
    onUpdate({
      ...product,
      ...(extraFields || {}),
      marketplace_data: fullMp,
    });
  };

  const handleCategorySelect = (categoryId: string) => {
    const selectedCat = [...searchResults, ...categories, ...HEPSIBURADA_DEFAULT_CATEGORIES].find(
      (c) => String(c.id || c.categoryId) === String(categoryId)
    );
    if (selectedCat) {
      setSelectedCategoryCache(selectedCat);
    }
    const nextAttrs = getAttributesForCategory(
      selectedCat?.name || selectedCat?.displayName || "",
      selectedCat?.paths || [],
      categoryId
    );
    setDynamicAttributes(nextAttrs);
    setShowAttributesEditor(true);

    const prevAttrs = marketData.attributes || {};
    const cleanedAttrs: Record<string, any> = {};
    for (const attr of nextAttrs) {
      const existingVal = prevAttrs[attr.id];
      if (existingVal !== undefined && existingVal !== "") {
        if (attr.values && attr.values.length > 0) {
          const isValidOption = attr.values.some(
            (v: string) => v.toLowerCase() === String(existingVal).toLowerCase()
          );
          if (isValidOption) {
            cleanedAttrs[attr.id] = existingVal;
          }
        } else {
          cleanedAttrs[attr.id] = existingVal;
        }
      }
    }

    const updated = { ...marketData, categoryId, attributes: cleanedAttrs };
    setMarketData(updated);
    setShowCategoryDropdown(false);
    setSearchTerm("");
    emitProductUpdate(updated);
  };

  const handleClearOverride = () => {
    const updated = { ...marketData, categoryId: "" };
    setMarketData(updated);
    emitProductUpdate(updated);
  };

  const handleAttributeChange = (attrId: string, value: string) => {
    const cleanedBase = pruneCanonicalAliases(marketData.attributes || {}, attrId);
    const updatedAttrs = { ...cleanedBase, [attrId]: value };
    const updated = { ...marketData, attributes: updatedAttrs };
    setMarketData(updated);
    emitProductUpdate(updated);
  };

  const handleHbSkuChange = (val: string) => {
    setHbSkuInput(val);
    const raw = String(val || "").trim();
    if (!raw) {
      const updated = { ...marketData, hepsiburadaSku: "", productId: "", productUrl: "" };
      setMarketData(updated);
      const fullMp = getFullMarketplacePayload(updated, amzData);
      onUpdate({
        ...product,
        hepsiburada_sku: "",
        hepsiburada_url: "",
        is_hepsiburada_active: false,
        marketplace_data: fullMp,
      });
      return;
    }

    const { extractedSku, directUrl, updatedHb } = parseHepsiburadaSkuOrUrl(
      raw,
      product,
      branding,
      storeSettings,
      marketData
    );
    setMarketData(updatedHb);
    const fullMp = getFullMarketplacePayload(updatedHb, amzData);
    onUpdate({
      ...product,
      hepsiburada_sku: extractedSku,
      hepsiburada_url: directUrl,
      is_hepsiburada_active: true,
      marketplace_data: fullMp,
    });
  };

  const handleAmzAsinChange = (val: string) => {
    setAmzAsinInput(val);
    const raw = String(val || "").trim();
    if (!raw) {
      const updatedAmz = { ...amzData, asin: "", productUrl: "" };
      setAmzData(updatedAmz);
      const fullMp = getFullMarketplacePayload(marketData, updatedAmz);
      onUpdate({
        ...product,
        amazon_asin: "",
        is_amazon_active: false,
        marketplace_data: fullMp,
      });
      return;
    }

    const { extractedAsin, directUrl, updatedAmz } = parseAmazonAsinOrUrl(raw, product, amzData);
    setAmzData(updatedAmz);
    const fullMp = getFullMarketplacePayload(marketData, updatedAmz);
    onUpdate({
      ...product,
      amazon_asin: extractedAsin,
      amazon_sku: updatedAmz.sku,
      amazon_url: directUrl,
      is_amazon_active: true,
      marketplace_data: fullMp,
    });
  };

  const fullMarketplaceJson = JSON.stringify(getFullMarketplacePayload(marketData, amzData));

  const ownHbSellerName = String(
    branding?.hepsiburada_settings?.merchantName ||
      branding?.hepsiburada_settings?.storeName ||
      storeSettings?.merchantName ||
      storeSettings?.storeName ||
      ""
  ).trim();

  const hbLiveUrl = getMarketplaceListingUrl(
    "hepsiburada",
    {
      ...product,
      name: product?.name,
      barcode: product?.barcode,
      hepsiburada_sku: hbSkuInput || product?.hepsiburada_sku || marketData.hepsiburadaSku,
      hepsiburada_url: marketData.productUrl || product?.hepsiburada_url,
      marketplace_data: getFullMarketplacePayload(marketData, amzData),
    },
    ownHbSellerName ? { sellerName: ownHbSellerName } : {}
  );

  const amzLiveUrl = getMarketplaceListingUrl("amazon", {
    ...product,
    name: product?.name,
    barcode: product?.barcode,
    amazon_asin: amzAsinInput || product?.amazon_asin || amzData.asin,
    amazon_url: amzData.productUrl || product?.amazon_url,
    marketplace_data: getFullMarketplacePayload(marketData, amzData),
  });

  const activeConnections =
    connectedMarketplaces || getConnectedMarketplaces(branding || { hepsiburada_settings: storeSettings });
  const showHbSection = activeConnections.hepsiburada;
  const showAmzSection = activeConnections.amazon;

  const effectiveAmzAsin = amzAsinInput || product?.amazon_asin || amzData.asin;
  const hasValidAmzAsin = Boolean(
    effectiveAmzAsin &&
      String(effectiveAmzAsin).trim().length >= 9 &&
      String(effectiveAmzAsin).toLowerCase() !== "null" &&
      !String(effectiveAmzAsin).startsWith("http")
  );

  const sanitizedHiddenHbUrl =
    hbLiveUrl && !hbLiveUrl.includes("/ara?")
      ? hbLiveUrl
      : product?.hepsiburada_url &&
        product.hepsiburada_url !== "null" &&
        !/magaza=enrakipsiz/i.test(String(product.hepsiburada_url))
      ? product.hepsiburada_url
      : marketData.productUrl && !/magaza=enrakipsiz/i.test(String(marketData.productUrl))
      ? marketData.productUrl
      : "";

  return (
    <div className="space-y-3 mt-3">
      {/* Hidden inputs for form synchronization */}
      <input type="hidden" name="marketplace_data" value={fullMarketplaceJson} />
      <input type="hidden" name="hepsiburada_url" value={sanitizedHiddenHbUrl} />
      <input
        type="hidden"
        name="hepsiburada_sku"
        value={product?.hepsiburada_sku && product.hepsiburada_sku !== "null" ? product.hepsiburada_sku : marketData.hepsiburadaSku || ""}
      />
      <input type="hidden" name="is_hepsiburada_active" value={String(Boolean(product?.is_hepsiburada_active))} />
      <input
        type="hidden"
        name="amazon_url"
        value={product?.amazon_url && product.amazon_url !== "null" ? product.amazon_url : amzData.productUrl || ""}
      />
      <input type="hidden" name="amazon_asin" value={hasValidAmzAsin ? String(effectiveAmzAsin).trim().toUpperCase() : ""} />
      <input
        type="hidden"
        name="amazon_sku"
        value={product?.amazon_sku && product.amazon_sku !== "null" ? product.amazon_sku : amzData.sku || ""}
      />
      <input type="hidden" name="is_amazon_active" value={String(Boolean(product?.is_amazon_active && hasValidAmzAsin))} />

      {showHbSection && (
        <HepsiburadaSectionCard
          isTr={isTr}
          product={product}
          storeSettings={storeSettings}
          marketData={marketData}
          hbSkuInput={hbSkuInput}
          hbLiveUrl={hbLiveUrl}
          effectiveCatId={effectiveCatId}
          storeMappedCatId={storeMappedCatId}
          activeCategory={activeCategory}
          showCategoryDropdown={showCategoryDropdown}
          setShowCategoryDropdown={setShowCategoryDropdown}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          searchingCategories={searchingCategories}
          displayCategories={displayCategories}
          revisingHbImages={revisingHbImages}
          setRevisingHbImages={setRevisingHbImages}
          categoryAttributes={categoryAttributes}
          loadingAttributes={loadingAttributes}
          showAttributesEditor={showAttributesEditor}
          setShowAttributesEditor={setShowAttributesEditor}
          findStoreCategoryAttrConfig={findStoreCategoryAttrConfig}
          onHbSkuChange={handleHbSkuChange}
          onCategorySelect={handleCategorySelect}
          onClearOverride={handleClearOverride}
          onAttributeChange={handleAttributeChange}
        />
      )}

      {showAmzSection && (
        <AmazonSectionCard
          isTr={isTr}
          product={product}
          amzData={amzData}
          amzAsinInput={amzAsinInput}
          amzLiveUrl={amzLiveUrl}
          onAmzAsinChange={handleAmzAsinChange}
        />
      )}
    </div>
  );
};

export default MarketplaceProductFields;
