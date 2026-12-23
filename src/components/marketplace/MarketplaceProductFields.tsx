import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  ChevronDown,
  Sparkles,
  Search,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Layers,
} from "lucide-react";
import {
  getAttributesForCategory,
  suggestMarketplaceCategory,
  HEPSIBURADA_DEFAULT_CATEGORIES,
  resolveScopedCategoryAttributes,
} from "@/data/marketplaceCategoriesData";
import { getCanonicalKey, pruneCanonicalAliases, resolveAttributeCanonicalKey } from "@/services/crossMarketplaceAttributeMapper";
import { api } from "@/services/api";
import { getMarketplaceListingUrl } from "@/utils/marketplaceUrls";
import { getConnectedMarketplaces, ConnectedMarketplaces } from "@/utils/marketplaceEStores";
import {
  getHbData,
  getAmzData,
  extractCatIdFromMapping,
  getMappingForKeys,
  isForeignMarketplaceAttrKey,
  buildFullMarketplacePayload,
  isLeafCategory,
} from "./productFields/marketplaceFieldHelpers";
import {
  CORE_MARKETPLACE_KEYS,
  CoreMarketplaceKey,
  getMarketplaceSlice,
  resolveChannelMappedCategoryId,
  resolveProductMarketplaceChannelStatus,
  buildUnifiedCategoryAttributePool,
  parseMarketplaceIdOrUrl,
  normalizeAttributeOptionValues,
} from "./productFields/marketplaceChannelStatus";
import { UnifiedMarketplaceChannelList } from "./productFields/UnifiedMarketplaceChannelList";
import { HepsiburadaCategoryAttributesGrid } from "./productFields/HepsiburadaCategoryAttributesGrid";

interface MarketplaceProductFieldsProps {
  product: any;
  onUpdate: (data: any) => void;
  isTr: boolean;
  categories: any[];
  storeSettings?: any;
  connectedMarketplaces?: ConnectedMarketplaces;
  branding?: any;
}

const getInitialIdInputs = (prod: any): Record<CoreMarketplaceKey, string> => {
  const hb = getHbData(prod);
  const amz = getAmzData(prod);
  const ty = getMarketplaceSlice(prod, "trendyol");
  const n11 = getMarketplaceSlice(prod, "n11");
  const pzr = getMarketplaceSlice(prod, "pazarama");
  return {
    hepsiburada: prod?.hepsiburada_sku || hb.hepsiburadaSku || "",
    trendyol: prod?.trendyol_id || ty.contentId || ty.productContentId || ty.trendyolId || "",
    n11: prod?.n11_id || n11.n11Id || n11.productId || "",
    amazon: prod?.amazon_asin || amz.asin || "",
    pazarama: prod?.pazarama_id || pzr.pazaramaId || pzr.code || "",
  };
};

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
  const [extraSlices, setExtraSlices] = useState<Partial<Record<"trendyol" | "n11" | "pazarama", any>>>(() => ({
    trendyol: getMarketplaceSlice(product, "trendyol"),
    n11: getMarketplaceSlice(product, "n11"),
    pazarama: getMarketplaceSlice(product, "pazarama"),
  }));
  const [idInputs, setIdInputs] = useState<Record<CoreMarketplaceKey, string>>(() => getInitialIdInputs(product));

  const lastEmittedMpRef = useRef<string>("");
  const lastProductIdRef = useRef<any>(product?.id);
  const attrPoolRef = useRef<HTMLDivElement | null>(null);
  const autoExpandDecidedForRef = useRef<any>(undefined);

  const [isHubExpanded, setIsHubExpanded] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAttributesEditor, setShowAttributesEditor] = useState(true);
  const [hbDynamicAttributes, setHbDynamicAttributes] = useState<any[]>([]);
  const [siblingDynamicAttributes, setSiblingDynamicAttributes] = useState<
    Partial<Record<CoreMarketplaceKey, any[]>>
  >({});
  const [loadingAttributes, setLoadingAttributes] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingCategories, setSearchingCategories] = useState(false);
  const [selectedCategoryCache, setSelectedCategoryCache] = useState<any>(null);

  const activeConnections = useMemo(
    () => connectedMarketplaces || getConnectedMarketplaces(branding || { hepsiburada_settings: storeSettings }),
    [connectedMarketplaces, branding, storeSettings]
  );

  const connectedKeys = useMemo<CoreMarketplaceKey[]>(
    () => CORE_MARKETPLACE_KEYS.filter((k) => Boolean(activeConnections[k])),
    [activeConnections]
  );

  const mpJsonStr = JSON.stringify(product?.marketplace_data || {});

  // Sync state ONLY when switching products or external marketplace_data genuinely changes
  useEffect(() => {
    const isSameProduct = lastProductIdRef.current === product?.id;
    lastProductIdRef.current = product?.id;

    if (isSameProduct && lastEmittedMpRef.current && mpJsonStr === lastEmittedMpRef.current) {
      return;
    }

    setMarketData(getHbData(product));
    setAmzData(getAmzData(product));
    setExtraSlices({
      trendyol: getMarketplaceSlice(product, "trendyol"),
      n11: getMarketplaceSlice(product, "n11"),
      pazarama: getMarketplaceSlice(product, "pazarama"),
    });
    setIdInputs(getInitialIdInputs(product));
  }, [
    product?.id,
    product?.hepsiburada_sku,
    product?.amazon_asin,
    product?.trendyol_id,
    product?.n11_id,
    product?.pazarama_id,
    mpJsonStr,
  ]);

  // Resolve Hepsiburada central category ID
  const catKey = product?.category ? String(product.category).trim() : "";
  const subCatKey = product?.sub_category ? String(product.sub_category).trim() : "";
  const hierarchicalKey = catKey && subCatKey ? `${catKey} > ${subCatKey}` : "";

  const storeMappedCatId = getMappingForKeys(hierarchicalKey, subCatKey, catKey, storeSettings, branding);
  const validMarketCatId = extractCatIdFromMapping(marketData.categoryId);
  let resolvedCatId = validMarketCatId || (storeMappedCatId ? String(storeMappedCatId) : "");

  if (!resolvedCatId && (hierarchicalKey || subCatKey || catKey)) {
    const catalogPool = categories && categories.length > 0 ? categories : HEPSIBURADA_DEFAULT_CATEGORIES;
    const suggestion = suggestMarketplaceCategory(hierarchicalKey || subCatKey || catKey, catalogPool);
    if (suggestion.bestMatch?.id) {
      resolvedCatId = String(suggestion.bestMatch.id);
    }
  }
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

  const storeId = storeSettings?.id || branding?.id || branding?.store_id || product?.store_id;

  // Fetch HB central category attributes + connected sibling channel attributes in parallel
  useEffect(() => {
    if (!effectiveCatId && !catKey && !subCatKey) {
      setHbDynamicAttributes([]);
      setSiblingDynamicAttributes({});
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
    setHbDynamicAttributes(localFallback);

    let isCancelled = false;
    setLoadingAttributes(true);

    const queryCat = hasExplicitOrMatchedCat ? activeCategory?.paths?.[0] || activeCategory?.name || "" : catKey;
    const querySubCat = hasExplicitOrMatchedCat ? activeCategory?.name || "" : subCatKey;

    const tasks: Promise<void>[] = [];

    if (effectiveCatId) {
      tasks.push(
        api
          .getHepsiburadaCategoryAttributes(effectiveCatId, storeId, queryCat, querySubCat)
          .then((res: any) => {
            if (isCancelled) return;
            const source = res.data?.source || res.source || "";
            const attrs = res.data?.attributes || res.attributes || [];
            if (Array.isArray(attrs) && attrs.length > 0 && (source === "live_api" || localFallback.length === 0)) {
              setHbDynamicAttributes(attrs);
            } else {
              setHbDynamicAttributes(localFallback);
            }
          })
          .catch(() => {
            if (!isCancelled) setHbDynamicAttributes(localFallback);
          })
      );
    }

    // Parallel non-blocking fetch for connected sibling marketplaces with mapped category IDs
    const nextSiblingMap: Partial<Record<CoreMarketplaceKey, any[]>> = {};
    for (const mpKey of connectedKeys) {
      if (mpKey === "hepsiburada") continue;
      const mappedId = resolveChannelMappedCategoryId(mpKey, product, branding, storeSettings);
      if (!mappedId) continue;

      let reqPromise: Promise<any> | null = null;
      if (mpKey === "trendyol") {
        reqPromise = api.getTrendyolCategoryAttributes(mappedId, catKey, subCatKey);
      } else if (mpKey === "n11") {
        reqPromise = api.getN11CategoryAttributes(mappedId, storeId, catKey, subCatKey);
      } else if (mpKey === "amazon") {
        reqPromise = api.getAmazonCategoryAttributes(mappedId, catKey, subCatKey);
      } else if (mpKey === "pazarama") {
        reqPromise = api.getPazaramaCategoryAttributes(mappedId, storeId);
      }
      if (!reqPromise) continue;

      tasks.push(
        reqPromise
          .then((res: any) => {
            if (isCancelled) return;
            const attrs = res?.data?.attributes || res?.attributes || [];
            if (Array.isArray(attrs) && attrs.length > 0) {
              nextSiblingMap[mpKey] = attrs;
            }
          })
          .catch(() => {
            // Non-blocking fallback: sibling attributes stay covered by HB central pool
          })
      );
    }

    Promise.allSettled(tasks).finally(() => {
      if (!isCancelled) {
        setSiblingDynamicAttributes(nextSiblingMap);
        setLoadingAttributes(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [effectiveCatId, validMarketCatId, catKey, subCatKey, activeCategory?.name, connectedKeys.join(","), storeId]);

  // Debounced HB leaf category search
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setSearchingCategories(true);
      api
        .get(`/api/integrations/hepsiburada/categories/search?q=${encodeURIComponent(searchTerm)}${storeId ? `&storeId=${storeId}` : ""}`)
        .then((res: any) => {
          const list = res.data?.categories || res.categories || [];
          if (Array.isArray(list)) setSearchResults(list);
        })
        .catch(() => {})
        .finally(() => setSearchingCategories(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, storeId]);

  const hbCategoryAttributes = useMemo(() => {
    if (hbDynamicAttributes.length > 0) return hbDynamicAttributes;
    if (activeCategory) {
      return getAttributesForCategory(
        activeCategory.name || activeCategory.displayName || "",
        activeCategory.paths || [],
        effectiveCatId
      );
    }
    return [];
  }, [hbDynamicAttributes, activeCategory, effectiveCatId]);

  const unifiedPoolAttributes = useMemo(
    () =>
      buildUnifiedCategoryAttributePool({
        hbAttributes: hbCategoryAttributes,
        channelAttributesMap: siblingDynamicAttributes,
        connectedKeys,
      }),
    [hbCategoryAttributes, siblingDynamicAttributes, connectedKeys]
  );

  const hbAllowedAttrIds = useMemo(
    () => hbCategoryAttributes.map((a: any) => String(a?.id || "").trim()).filter(Boolean),
    [hbCategoryAttributes]
  );

  // Compute live status & readiness for every connected marketplace
  const channelStatuses = useMemo(
    () =>
      connectedKeys.map((mpKey) =>
        resolveProductMarketplaceChannelStatus({
          mpKey,
          product: {
            ...product,
            hepsiburada_sku: idInputs.hepsiburada || product?.hepsiburada_sku,
            trendyol_id: idInputs.trendyol || product?.trendyol_id,
            n11_id: idInputs.n11 || product?.n11_id,
            amazon_asin: idInputs.amazon || product?.amazon_asin,
            pazarama_id: idInputs.pazarama || product?.pazarama_id,
            marketplace_data: buildFullMarketplacePayload(product, marketData, amzData, amzData, extraSlices, hbAllowedAttrIds),
          },
          branding,
          storeSettings,
          channelAttributes:
            mpKey === "hepsiburada"
              ? hbCategoryAttributes
              : siblingDynamicAttributes[mpKey] && siblingDynamicAttributes[mpKey]!.length > 0
              ? siblingDynamicAttributes[mpKey]
              : hbCategoryAttributes,
          sharedAttributes: marketData.attributes || {},
          isTr,
        })
      ),
    [
      connectedKeys,
      product,
      idInputs,
      marketData,
      amzData,
      extraSlices,
      branding,
      storeSettings,
      hbCategoryAttributes,
      siblingDynamicAttributes,
      isTr,
    ]
  );

  const errorCount = channelStatuses.filter((c) => c.status === "error").length;
  const activeCount = channelStatuses.filter((c) => c.status === "active").length;
  const pendingCount = channelStatuses.filter((c) => c.status === "pending").length;
  const totalMissingAttrs = useMemo(() => {
    const missingSet = new Set<string>();
    channelStatuses.forEach((c) =>
      c.missingRequiredAttrs.forEach((a) => missingSet.add(resolveAttributeCanonicalKey(a.id, a.name) || a.id))
    );
    return missingSet.size;
  }, [channelStatuses]);

  // Auto-open hub on first view of a product if it has errors or missing required attributes
  useEffect(() => {
    const key = product?.id ?? "__new__";
    if (autoExpandDecidedForRef.current === key) return;
    if (errorCount > 0) {
      autoExpandDecidedForRef.current = key;
      setIsHubExpanded(true);
      return;
    }
    if (loadingAttributes) return;
    autoExpandDecidedForRef.current = key;
    setIsHubExpanded(totalMissingAttrs > 0);
  }, [product?.id, errorCount, totalMissingAttrs, loadingAttributes]);

  // Store-level category attribute defaults
  const prodMainCat = String(product?.category || "").trim();
  const prodSubCat = String(product?.sub_category || "").trim();
  const prodLocalCatKey = prodMainCat && prodSubCat ? `${prodMainCat} > ${prodSubCat}` : prodMainCat;
  const scopedAttrOpts = { mainCategory: prodMainCat, subCategory: prodSubCat, includeMainFallback: true };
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
    const targetCanonical = resolveAttributeCanonicalKey(attr.id, attr.name);
    const targetNameCanonical = getCanonicalKey(attr.name || attr.id || "");
    for (const [k, v] of Object.entries(storeCategoryAttrs)) {
      if (k.toLowerCase() === String(attr.id).toLowerCase()) return v;
      if (attr.name && k.toLowerCase() === String(attr.name).toLowerCase()) return v;
      const kCanon = resolveAttributeCanonicalKey(k);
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

  const getFullPayload = (
    hbSlice = marketData,
    amzSlice = amzData,
    nextExtras = extraSlices,
    allowedIds = hbAllowedAttrIds
  ) => buildFullMarketplacePayload(product, hbSlice, amzSlice, amzData, nextExtras, allowedIds);

  const emitUpdate = (
    nextHb: any,
    nextAmz: any,
    nextExtras: Partial<Record<"trendyol" | "n11" | "pazarama", any>>,
    extraFields?: Record<string, any>,
    allowedIds?: string[]
  ) => {
    const fullMp = getFullPayload(nextHb, nextAmz, nextExtras, allowedIds);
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
    if (selectedCat) setSelectedCategoryCache(selectedCat);
    const nextAttrs = getAttributesForCategory(
      selectedCat?.name || selectedCat?.displayName || "",
      selectedCat?.paths || [],
      categoryId
    );
    setHbDynamicAttributes(nextAttrs);
    setShowAttributesEditor(true);

    const prevAttrs = marketData.attributes || {};
    const cleanedAttrs: Record<string, any> = {};
    // Preserve sibling foreign channel keys in the shared pool so changing HB category doesn't wipe Trendyol/Pazarama values
    Object.entries(prevAttrs).forEach(([k, v]) => {
      if (isForeignMarketplaceAttrKey(k) && v !== undefined && v !== "") {
        cleanedAttrs[k] = v;
      }
    });
    for (const attr of nextAttrs) {
      const existingVal = prevAttrs[attr.id];
      if (existingVal !== undefined && existingVal !== "") {
        const normalizedOpts = normalizeAttributeOptionValues(attr.values ?? attr.attributeValues);
        if (normalizedOpts.length > 0) {
          if (normalizedOpts.some((v) => v.toLowerCase() === String(existingVal).toLowerCase())) {
            cleanedAttrs[attr.id] = existingVal;
          }
        } else {
          cleanedAttrs[attr.id] = existingVal;
        }
      }
    }
    const nextAllowedIds = nextAttrs.map((a: any) => String(a?.id || "").trim()).filter(Boolean);
    const updatedHb = { ...marketData, categoryId, attributes: cleanedAttrs };
    setMarketData(updatedHb);
    setShowCategoryDropdown(false);
    setSearchTerm("");
    emitUpdate(updatedHb, amzData, extraSlices, undefined, nextAllowedIds);
  };

  const handleClearOverride = () => {
    const updatedHb = { ...marketData, categoryId: "" };
    setMarketData(updatedHb);
    emitUpdate(updatedHb, amzData, extraSlices);
  };

  const handleAttributeChange = (attrId: string, value: string, aliasIds?: string[]) => {
    const cleanedBase = pruneCanonicalAliases(marketData.attributes || {}, attrId);
    const nextAttrs: Record<string, any> = { ...cleanedBase, [attrId]: value };
    if (Array.isArray(aliasIds)) {
      for (const aliasId of aliasIds) {
        const aid = String(aliasId || "").trim();
        if (aid && aid !== attrId) {
          nextAttrs[aid] = value;
        }
      }
    }
    const updatedHb = { ...marketData, attributes: nextAttrs };
    setMarketData(updatedHb);
    emitUpdate(updatedHb, amzData, extraSlices);
  };

  const handleChannelIdChange = (mpKey: CoreMarketplaceKey, val: string) => {
    setIdInputs((prev) => ({ ...prev, [mpKey]: val }));
    const raw = String(val || "").trim();

    if (!raw) {
      if (mpKey === "hepsiburada") {
        const nextHb = { ...marketData, hepsiburadaSku: "", productId: "", productUrl: "" };
        setMarketData(nextHb);
        emitUpdate(nextHb, amzData, extraSlices, {
          hepsiburada_sku: "",
          hepsiburada_url: "",
          is_hepsiburada_active: false,
        });
      } else if (mpKey === "amazon") {
        const nextAmz = { ...amzData, asin: "", productUrl: "" };
        setAmzData(nextAmz);
        emitUpdate(marketData, nextAmz, extraSlices, {
          amazon_asin: "",
          amazon_url: "",
          is_amazon_active: false,
        });
      } else {
        const nextSlice = { ...(extraSlices[mpKey] || {}), productUrl: "" };
        if (mpKey === "trendyol") {
          nextSlice.contentId = "";
          nextSlice.productContentId = "";
        } else if (mpKey === "n11") {
          nextSlice.n11Id = "";
          nextSlice.productId = "";
        } else if (mpKey === "pazarama") {
          nextSlice.pazaramaId = "";
          nextSlice.code = "";
        }
        const nextExtras = { ...extraSlices, [mpKey]: nextSlice };
        setExtraSlices(nextExtras);
        emitUpdate(marketData, amzData, nextExtras, {
          [`${mpKey}_id`]: "",
          [`${mpKey}_url`]: "",
          [`is_${mpKey}_active`]: false,
        });
      }
      return;
    }

    const baseSlice =
      mpKey === "hepsiburada"
        ? marketData
        : mpKey === "amazon"
        ? amzData
        : extraSlices[mpKey] || {};
    const { extractedId, directUrl, updatedSlice } = parseMarketplaceIdOrUrl(
      mpKey,
      raw,
      product,
      branding,
      storeSettings,
      baseSlice
    );

    if (mpKey === "hepsiburada") {
      setMarketData(updatedSlice);
      emitUpdate(updatedSlice, amzData, extraSlices, {
        hepsiburada_sku: extractedId,
        hepsiburada_url: directUrl,
        is_hepsiburada_active: true,
      });
    } else if (mpKey === "amazon") {
      setAmzData(updatedSlice);
      emitUpdate(marketData, updatedSlice, extraSlices, {
        amazon_asin: extractedId,
        amazon_sku: updatedSlice.sku,
        amazon_url: directUrl,
        is_amazon_active: true,
      });
    } else {
      const nextExtras = { ...extraSlices, [mpKey]: updatedSlice };
      setExtraSlices(nextExtras);
      emitUpdate(marketData, amzData, nextExtras, {
        [`${mpKey}_id`]: extractedId,
        ...(directUrl ? { [`${mpKey}_url`]: directUrl } : {}),
        [`is_${mpKey}_active`]: true,
      });
    }
  };

  const handleChannelActionSuccess = (mpKey: CoreMarketplaceKey, patch: Record<string, any>) => {
    const nextMp = patch.marketplace_data || getFullPayload();
    lastEmittedMpRef.current = JSON.stringify(nextMp);
    const returnedId =
      mpKey === "hepsiburada"
        ? patch.hepsiburada_sku
        : mpKey === "trendyol"
        ? patch.trendyol_id
        : mpKey === "n11"
        ? patch.n11_id
        : mpKey === "amazon"
        ? patch.amazon_asin
        : patch.pazarama_id;
    if (returnedId) {
      setIdInputs((prev) => ({ ...prev, [mpKey]: String(returnedId) }));
    }
    onUpdate({
      ...product,
      ...patch,
      marketplace_data: nextMp,
    });
  };

  const handleOpenAttributePool = () => {
    setIsHubExpanded(true);
    setShowAttributesEditor(true);
    setTimeout(() => {
      attrPoolRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  const fullMarketplaceJson = JSON.stringify(getFullPayload());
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
      hepsiburada_sku: idInputs.hepsiburada || product?.hepsiburada_sku || marketData.hepsiburadaSku,
      hepsiburada_url: marketData.productUrl || product?.hepsiburada_url,
      marketplace_data: getFullPayload(),
    },
    ownHbSellerName ? { sellerName: ownHbSellerName } : {}
  );
  const sanitizedHiddenHbUrl =
    hbLiveUrl && !hbLiveUrl.includes("/ara?")
      ? hbLiveUrl
      : product?.hepsiburada_url && product.hepsiburada_url !== "null"
      ? product.hepsiburada_url
      : marketData.productUrl || "";

  const effectiveAmzAsin = idInputs.amazon || product?.amazon_asin || amzData.asin;
  const hasValidAmzAsin = Boolean(
    effectiveAmzAsin &&
      String(effectiveAmzAsin).trim().length >= 9 &&
      String(effectiveAmzAsin).toLowerCase() !== "null" &&
      !String(effectiveAmzAsin).startsWith("http")
  );

  if (connectedKeys.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 overflow-hidden">
      {/* Hidden inputs for form synchronization across ALL 5 marketplaces */}
      <input type="hidden" name="marketplace_data" value={fullMarketplaceJson} />
      <input type="hidden" name="hepsiburada_url" value={sanitizedHiddenHbUrl} />
      <input
        type="hidden"
        name="hepsiburada_sku"
        value={idInputs.hepsiburada || (product?.hepsiburada_sku && product.hepsiburada_sku !== "null" ? product.hepsiburada_sku : "")}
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
      <input type="hidden" name="trendyol_id" value={idInputs.trendyol || ""} />
      <input type="hidden" name="is_trendyol_active" value={String(Boolean(product?.is_trendyol_active))} />
      <input type="hidden" name="n11_id" value={idInputs.n11 || ""} />
      <input type="hidden" name="is_n11_active" value={String(Boolean(product?.is_n11_active))} />
      <input type="hidden" name="pazarama_id" value={idInputs.pazarama || ""} />
      <input type="hidden" name="is_pazarama_active" value={String(Boolean(product?.is_pazarama_active))} />

      {/* SINGLE COMPACT COLLAPSIBLE MASTER HEADER */}
      <button
        type="button"
        onClick={() => setIsHubExpanded((prev) => !prev)}
        className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span className="text-[10px] font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider shrink-0">
            {isTr ? "E-Market İşlemleri" : "E-Market Hub"}
          </span>

          {/* Mini live status pills for every connected channel */}
          <div className="flex items-center gap-1 flex-wrap">
            {channelStatuses.map((ch) => {
              const dotClass =
                ch.status === "active"
                  ? "bg-emerald-500"
                  : ch.status === "pending"
                  ? "bg-amber-500"
                  : ch.status === "error"
                  ? "bg-rose-500"
                  : "bg-slate-300 dark:bg-slate-600";
              return (
                <span
                  key={ch.key}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[9px] font-bold text-slate-800 dark:text-slate-200"
                  title={`${ch.meta.name}: ${ch.statusLabel}${ch.lastError ? ` - ${ch.lastError}` : ""}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                  {ch.meta.shortName}
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {errorCount > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
              <AlertCircle className="w-2.5 h-2.5" />
              {errorCount}
            </span>
          )}
          {totalMissingAttrs > 0 ? (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              {isTr ? `${totalMissingAttrs} eksik` : `${totalMissingAttrs} missing`}
            </span>
          ) : errorCount === 0 && activeCount > 0 ? (
            <span className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-2.5 h-2.5" />
              {pendingCount > 0
                ? `${activeCount} / ${pendingCount} onay`
                : isTr
                ? `${activeCount} aktif`
                : `${activeCount} live`}
            </span>
          ) : null}
          <ChevronDown
            className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform ${
              isHubExpanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* COLLAPSIBLE BODY */}
      {isHubExpanded && (
        <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
          {/* 1. ALL CONNECTED MARKETPLACE CARDS (COLLAPSIBLE ACCORDION) */}
          <UnifiedMarketplaceChannelList
            isTr={isTr}
            product={product}
            storeId={storeId}
            channels={channelStatuses}
            idInputs={idInputs}
            onIdInputChange={handleChannelIdChange}
            onActionSuccess={handleChannelActionSuccess}
            onOpenAttributePool={handleOpenAttributePool}
          />

          {/* 2. HEPSIBURADA-CENTERED CATEGORY & SHARED ATTRIBUTE POOL */}
          <div
            ref={attrPoolRef}
            className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2"
          >
            {/* Compact HB Leaf Category Override Selector */}
            <div className="relative">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                <label className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-orange-600" />
                  <span>
                    {isTr
                      ? "Merkez Kategori (HB) & Eşleşme"
                      : "Central Category (HB)"}
                  </span>
                  {effectiveCatId && (
                    <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                      #{effectiveCatId}
                    </span>
                  )}
                </label>
                {validMarketCatId && (
                  <button
                    type="button"
                    onClick={handleClearOverride}
                    className="text-[9px] font-semibold text-rose-600 hover:underline cursor-pointer self-start sm:self-auto"
                  >
                    {isTr ? "Özel seçimi temizle" : "Reset override"}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowCategoryDropdown((prev) => !prev)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-left flex items-center justify-between gap-2 text-[11px] font-medium text-slate-900 dark:text-slate-100 hover:border-orange-400 cursor-pointer"
              >
                <span className="truncate">
                  {activeCategory
                    ? activeCategory.displayName || activeCategory.name
                    : isTr
                    ? "Hepsiburada yaprak kategori seçin..."
                    : "Select Hepsiburada leaf category..."}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    showCategoryDropdown ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showCategoryDropdown && (
                <div className="mt-1 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg space-y-1.5 z-30 relative">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={isTr ? "Kategori adı veya ID ara..." : "Search category or ID..."}
                      className="w-full pl-7 pr-7 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-slate-100 outline-none focus:border-orange-500"
                    />
                    {searchingCategories ? (
                      <Loader2 className="w-3 h-3 animate-spin text-orange-500 absolute right-2 top-1/2 -translate-y-1/2" />
                    ) : searchTerm ? (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    ) : null}
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {displayCategories.slice(0, 40).map((cat: any) => {
                      const cId = String(cat.id || cat.categoryId);
                      const isLeaf = isLeafCategory(cat);
                      const isSelected = cId === String(effectiveCatId);
                      return (
                        <button
                          key={cId}
                          type="button"
                          onClick={() => handleCategorySelect(cId)}
                          className={`w-full text-left px-2 py-1.5 text-[11px] flex items-center justify-between gap-2 hover:bg-orange-50 dark:hover:bg-orange-950/30 cursor-pointer ${
                            isSelected
                              ? "bg-orange-50 dark:bg-orange-950/40 font-semibold text-orange-900 dark:text-orange-200"
                              : "text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          <span className="truncate">{cat.displayName || cat.name}</span>
                          <span className="flex items-center gap-1 shrink-0 font-mono text-[9px] text-slate-500">
                            {isLeaf && (
                              <span className="px-1 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-sans">
                                Leaf
                              </span>
                            )}
                            #{cId}
                          </span>
                        </button>
                      );
                    })}
                    {displayCategories.length === 0 && (
                      <div className="py-3 text-center text-[11px] text-slate-500">
                        {isTr ? "Kategori bulunamadı." : "No categories found."}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Unified HB-Centered Attribute Pool */}
            <HepsiburadaCategoryAttributesGrid
              isTr={isTr}
              product={product}
              categoryAttributes={unifiedPoolAttributes}
              marketAttributes={marketData.attributes || {}}
              loadingAttributes={loadingAttributes}
              showAttributesEditor={showAttributesEditor}
              setShowAttributesEditor={setShowAttributesEditor}
              findStoreCategoryAttrConfig={findStoreCategoryAttrConfig}
              onAttributeChange={handleAttributeChange}
              isUnifiedHub
              connectedKeys={connectedKeys}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketplaceProductFields;
