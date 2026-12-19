import React, { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { matchProductSearch } from "@/lib/searchUtils";
import { resolveDomainId } from "@/utils/sectorCapability";
import { MarketplaceType } from "@/components/marketplace/MarketplaceCategoryMappingModal";
import {
  ActiveOperationType,
  CategoriesTabProps,
  CategoryMainNode,
  DEFAULT_HORECA_PRINTER_CONFIG,
  DeleteCategoryMode,
  HorecaStationValue,
  resolveCategoryMarketplaceStatuses,
  resolveCategoryStationInfo,
  SelectionTarget,
  serializeCategoryTreeForBranding,
  serializeCategoryTreeForSave,
  UncategorizedStats,
} from "./categoriesTypesAndHelpers";

export function useCategoriesStudio({
  mode = "tab",
  isOpen = true,
  products,
  branding,
  setBranding,
  currentStoreId,
  isViewer = false,
  onRefreshProducts,
  onApplyTaxRule,
}: Pick<
  CategoriesTabProps,
  | "mode"
  | "isOpen"
  | "products"
  | "branding"
  | "setBranding"
  | "currentStoreId"
  | "isViewer"
  | "onRefreshProducts"
  | "onApplyTaxRule"
>) {
  const { lang } = useLanguage();
  const isTr = lang === "tr";
  const domainId = resolveDomainId(branding);
  const isShopLp = domainId === "RETAIL" || domainId === "BOOKSTORE";
  const isCafe = domainId === "HORECA" || domainId === "HOTEL";
  const hasMenuOrShowcase = isShopLp || isCafe;

  const [studioLoading, setStudioLoading] = useState(false);
  const [savingTree, setSavingTree] = useState(false);
  const [categoriesTree, setCategoriesTree] = useState<CategoryMainNode[]>([]);
  const [uncategorizedStats, setUncategorizedStats] = useState<UncategorizedStats>({
    product_count: 0,
    web_active_count: 0,
    web_passive_count: 0,
    total_stock: 0,
  });

  const [treeSearch, setTreeSearch] = useState("");
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [selectedTarget, setSelectedTarget] = useState<SelectionTarget>({ type: "uncategorized" });

  // New Category / Subcategory Forms
  const [showNewMainInput, setShowNewMainInput] = useState(false);
  const [newMainName, setNewMainName] = useState("");
  const [newSubName, setNewSubName] = useState("");

  // Rename / Metadata Inspector Form
  const [renameDraft, setRenameDraft] = useState("");
  const [descDraft, setDescDraft] = useState("");
  const [imgDraft, setImgDraft] = useState("");
  const [taxDraft, setTaxDraft] = useState<string>("");
  const [isVisibleDraft, setIsVisibleDraft] = useState(true);
  const [isBusyAction, setIsBusyAction] = useState(false);

  // Move / Merge / Safe Delete Popovers
  const [activeOperation, setActiveOperation] = useState<ActiveOperationType>(null);
  const [opTargetCat, setOpTargetCat] = useState("");
  const [opTargetSub, setOpTargetSub] = useState("");
  const [opNewName, setOpNewName] = useState("");
  const [deleteMode, setDeleteMode] = useState<DeleteCategoryMode>("migrate");

  // Product list inside selected category + Assign Product Picker
  const [productSearch, setProductSearch] = useState("");
  const [selectedProdIds, setSelectedProdIds] = useState<number[]>([]);
  const [reassignTargetCat, setReassignTargetCat] = useState("");
  const [reassignTargetSub, setReassignTargetSub] = useState("");
  const [assignPickerSearch, setAssignPickerSearch] = useState("");
  const [assignPickerIds, setAssignPickerIds] = useState<number[]>([]);

  // HorecaLP-only: Kitchen & Bar Printer Routing State (strictly isolated to isCafe)
  const [horecaPrinterConfig, setHorecaPrinterConfig] = useState<any>(() =>
    isCafe ? branding?.pos_bridge_settings?.horeca_printers || null : null
  );
  const [horecaSuggestedCats, setHorecaSuggestedCats] = useState<Record<string, "kitchen" | "bar">>({});
  const [savingPrinterRoute, setSavingPrinterRoute] = useState(false);

  // shopLP-only: E-Store Marketplace Category Mapping Modal State (strictly isolated to isShopLp)
  const [mappingModalOpen, setMappingModalOpen] = useState(false);
  const [mappingModalMarket, setMappingModalMarket] = useState<MarketplaceType>("trendyol");
  const [mappingModalSearch, setMappingModalSearch] = useState("");

  const fetchHorecaPrinters = useCallback(async () => {
    if (!isCafe) return;
    try {
      const res = await api.getHorecaPrintersConfig(currentStoreId);
      if (res?.config) setHorecaPrinterConfig(res.config);
      if (res?.suggestedCategories) setHorecaSuggestedCats(res.suggestedCategories);
    } catch {
      // Non-blocking if store has not configured bridge yet
    }
  }, [isCafe, currentStoreId]);

  useEffect(() => {
    if (isCafe && isOpen) {
      fetchHorecaPrinters();
    }
  }, [isCafe, isOpen, fetchHorecaPrinters]);

  const getCategoryStationInfo = useCallback(
    (categoryName: string) =>
      resolveCategoryStationInfo(categoryName, horecaPrinterConfig, horecaSuggestedCats),
    [horecaPrinterConfig, horecaSuggestedCats]
  );

  const handleSetCategoryPrinterStation = async (
    categoryName: string,
    station: HorecaStationValue | "auto"
  ) => {
    if (!isCafe || isViewer) return;
    const clean = String(categoryName || "").trim();
    if (!clean) return;
    setSavingPrinterRoute(true);
    try {
      const currentCfg = horecaPrinterConfig || DEFAULT_HORECA_PRINTER_CONFIG;
      const nextCatStations = { ...(currentCfg.category_stations || {}) };
      const lower = clean.toLocaleLowerCase("tr-TR");
      for (const k of Object.keys(nextCatStations)) {
        if (k.trim().toLocaleLowerCase("tr-TR") === lower) {
          delete nextCatStations[k];
        }
      }
      if (station !== "auto") {
        nextCatStations[clean] = station;
      }
      const payload = {
        ...currentCfg,
        category_stations: nextCatStations,
      };
      const res = await api.saveHorecaPrintersConfig(payload, currentStoreId);
      const savedConfig = res?.config || payload;
      setHorecaPrinterConfig(savedConfig);
      if (setBranding) {
        setBranding((prev: any) => ({
          ...(prev || {}),
          pos_bridge_settings: {
            ...(prev?.pos_bridge_settings || {}),
            horeca_printers: savedConfig,
          },
        }));
      }
      const stationLabel =
        station === "kitchen"
          ? "Mutfak Yazıcısı"
          : station === "bar"
          ? "Bar Yazıcısı"
          : station === "both"
          ? "Mutfak + Bar (İkisi)"
          : station === "none"
          ? "Yazdırma / Yok"
          : "Otomatik Algılama";
      toast.success(
        isTr
          ? `"${clean}" kategorisi yazıcı çıkışı "${stationLabel}" olarak kaydedildi.`
          : `Saved printer station for "${clean}".`
      );
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Yazıcı istasyonu kaydedilemedi." : "Failed to save printer station."));
    } finally {
      setSavingPrinterRoute(false);
    }
  };

  const handleSetProductPrinterStation = async (
    productId: number,
    productName: string,
    station: HorecaStationValue | "default"
  ) => {
    if (!isCafe || isViewer) return;
    setSavingPrinterRoute(true);
    try {
      const currentCfg = horecaPrinterConfig || DEFAULT_HORECA_PRINTER_CONFIG;
      const nextProdStations = { ...(currentCfg.product_stations || {}) };
      if (station === "default") {
        delete nextProdStations[String(productId)];
      } else {
        nextProdStations[String(productId)] = station;
      }
      const payload = {
        ...currentCfg,
        product_stations: nextProdStations,
      };
      const res = await api.saveHorecaPrintersConfig(payload, currentStoreId);
      const savedConfig = res?.config || payload;
      setHorecaPrinterConfig(savedConfig);
      if (setBranding) {
        setBranding((prev: any) => ({
          ...(prev || {}),
          pos_bridge_settings: {
            ...(prev?.pos_bridge_settings || {}),
            horeca_printers: savedConfig,
          },
        }));
      }
      toast.success(
        isTr
          ? `"${productName}" için ürün bazlı yazıcı istisnası güncellendi.`
          : `Updated product printer override for "${productName}".`
      );
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Ürün yazıcı ayarı kaydedilemedi." : "Failed to save product printer route."));
    } finally {
      setSavingPrinterRoute(false);
    }
  };

  const getCategoryMarketplaceStatuses = useCallback(
    (categoryName: string, subCategoryName?: string) =>
      resolveCategoryMarketplaceStatuses(isShopLp, branding, categoryName, subCategoryName),
    [isShopLp, branding]
  );

  const fetchStudioData = useCallback(async () => {
    setStudioLoading(true);
    try {
      const res = await api.getCategoryStudio(currentStoreId);
      if (res && Array.isArray(res.categories)) {
        setCategoriesTree(res.categories);
        setUncategorizedStats(
          res.uncategorized || {
            product_count: 0,
            web_active_count: 0,
            web_passive_count: 0,
            total_stock: 0,
          }
        );

        setSelectedTarget((prev) => {
          if (prev.type === "uncategorized") {
            if ((res.uncategorized?.product_count || 0) === 0 && res.categories.length > 0) {
              return { type: "main", category: res.categories[0].name };
            }
            return prev;
          }
          if (prev.type === "main") {
            const exists = res.categories.some((c: any) => c.name === prev.category);
            if (!exists) {
              return res.categories.length > 0
                ? { type: "main", category: res.categories[0].name }
                : { type: "uncategorized" };
            }
            return prev;
          }
          if (prev.type === "sub") {
            const mainNode = res.categories.find((c: any) => c.name === prev.category);
            const subExists = mainNode?.sub_categories?.some((s: any) => s.name === prev.subCategory);
            if (!mainNode) {
              return res.categories.length > 0
                ? { type: "main", category: res.categories[0].name }
                : { type: "uncategorized" };
            }
            if (!subExists) {
              return { type: "main", category: mainNode.name };
            }
            return prev;
          }
          return prev;
        });
      }
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Kategoriler yüklenemedi" : "Failed to load categories"));
    } finally {
      setStudioLoading(false);
    }
  }, [currentStoreId, isTr]);

  useEffect(() => {
    if (mode === "tab" || isOpen) {
      fetchStudioData();
    }
  }, [mode, isOpen, fetchStudioData]);

  const syncLocalBranding = useCallback(
    (nextTree: CategoryMainNode[], nextTaxRules?: any[]) => {
      if (!setBranding || !branding) return;
      setBranding({
        ...branding,
        operator_categories: serializeCategoryTreeForBranding(nextTree),
        ...(nextTaxRules ? { category_tax_rules: nextTaxRules } : {}),
      });
    },
    [branding, setBranding]
  );

  const persistTreeToServer = async (nextTree: CategoryMainNode[], successMsg?: string) => {
    setSavingTree(true);
    try {
      const payload = serializeCategoryTreeForSave(nextTree);
      const res = await api.saveCategoryTree(payload, currentStoreId);
      setCategoriesTree(nextTree);
      syncLocalBranding(nextTree, res?.category_tax_rules);
      if (successMsg) toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Kategori ağacı kaydedilemedi" : "Failed to save category tree"));
    } finally {
      setSavingTree(false);
    }
  };

  const selectedMainNode = useMemo(() => {
    if (selectedTarget.type === "uncategorized") return null;
    return categoriesTree.find((c) => c.name === selectedTarget.category) || null;
  }, [categoriesTree, selectedTarget]);

  const selectedSubNode = useMemo(() => {
    if (selectedTarget.type !== "sub" || !selectedMainNode) return null;
    return selectedMainNode.sub_categories.find((s) => s.name === selectedTarget.subCategory) || null;
  }, [selectedMainNode, selectedTarget]);

  useEffect(() => {
    setActiveOperation(null);
    setSelectedProdIds([]);
    setProductSearch("");
    if (selectedTarget.type === "main" && selectedMainNode) {
      setRenameDraft(selectedMainNode.name);
      setDescDraft(selectedMainNode.description || "");
      setImgDraft(selectedMainNode.image_url || "");
      setTaxDraft(selectedMainNode.tax_rate !== null && selectedMainNode.tax_rate !== undefined ? String(selectedMainNode.tax_rate) : "");
      setIsVisibleDraft(selectedMainNode.is_visible !== false);
    } else if (selectedTarget.type === "sub" && selectedSubNode) {
      setRenameDraft(selectedSubNode.name);
      setDescDraft(selectedSubNode.description || "");
      setImgDraft(selectedSubNode.image_url || "");
      setTaxDraft("");
      setIsVisibleDraft(selectedSubNode.is_visible !== false);
    } else {
      setRenameDraft("");
      setDescDraft("");
      setImgDraft("");
      setTaxDraft("");
      setIsVisibleDraft(true);
    }
  }, [selectedTarget, selectedMainNode, selectedSubNode]);

  const filteredTree = useMemo(() => {
    const q = treeSearch.trim().toLocaleLowerCase("tr-TR");
    if (!q) return categoriesTree;
    return categoriesTree
      .map((cat) => {
        const catMatches = cat.name.toLocaleLowerCase("tr-TR").includes(q);
        const matchedSubs = cat.sub_categories.filter((s) => s.name.toLocaleLowerCase("tr-TR").includes(q));
        if (catMatches) return cat;
        if (matchedSubs.length > 0) return { ...cat, sub_categories: matchedSubs };
        return null;
      })
      .filter(Boolean) as CategoryMainNode[];
  }, [categoriesTree, treeSearch]);

  const scopedProducts = useMemo(() => {
    return (products || []).filter((p) => {
      const cat = String(p.category || "").trim();
      const sub = String(p.sub_category || "").trim();
      let inScope = false;
      if (selectedTarget.type === "uncategorized") {
        inScope = !cat;
      } else if (selectedTarget.type === "main") {
        inScope = cat.toLocaleLowerCase("tr-TR") === selectedTarget.category.toLocaleLowerCase("tr-TR");
      } else if (selectedTarget.type === "sub") {
        inScope =
          cat.toLocaleLowerCase("tr-TR") === selectedTarget.category.toLocaleLowerCase("tr-TR") &&
          sub.toLocaleLowerCase("tr-TR") === selectedTarget.subCategory.toLocaleLowerCase("tr-TR");
      }
      if (!inScope) return false;
      if (productSearch.trim()) {
        return matchProductSearch(p, productSearch);
      }
      return true;
    });
  }, [products, selectedTarget, productSearch]);

  const assignPickerCandidates = useMemo(() => {
    if (activeOperation !== "assign_products" || selectedTarget.type === "uncategorized") return [];
    const targetCatLower = selectedTarget.category.toLocaleLowerCase("tr-TR");
    const targetSubLower = selectedTarget.type === "sub" ? selectedTarget.subCategory.toLocaleLowerCase("tr-TR") : null;
    return (products || [])
      .filter((p) => {
        const pCat = String(p.category || "").trim().toLocaleLowerCase("tr-TR");
        const pSub = String(p.sub_category || "").trim().toLocaleLowerCase("tr-TR");
        const alreadyInTarget = targetSubLower !== null ? pCat === targetCatLower && pSub === targetSubLower : pCat === targetCatLower;
        if (alreadyInTarget) return false;
        if (assignPickerSearch.trim()) return matchProductSearch(p, assignPickerSearch);
        return true;
      })
      .slice(0, 40);
  }, [products, activeOperation, selectedTarget, assignPickerSearch]);

  const summaryStats = useMemo(() => {
    const totalMain = categoriesTree.length;
    const totalSub = categoriesTree.reduce((sum, c) => sum + c.sub_categories.length, 0);
    const hiddenMain = categoriesTree.filter((c) => !c.is_visible).length;
    const totalProducts = (products || []).length;
    const webActiveProducts = (products || []).filter((p) => p.is_web_sale !== false).length;
    return { totalMain, totalSub, hiddenMain, totalProducts, webActiveProducts };
  }, [categoriesTree, products]);

  const handleCreateMainCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = newMainName.trim();
    if (!clean) return;
    if (categoriesTree.some((c) => c.name.toLocaleLowerCase("tr-TR") === clean.toLocaleLowerCase("tr-TR"))) {
      toast.error(isTr ? "Bu isimde bir ana kategori zaten var." : "Category already exists.");
      return;
    }
    const newNode: CategoryMainNode = {
      name: clean,
      is_visible: true,
      description: "",
      image_url: "",
      tax_rate: null,
      product_count: 0,
      web_active_count: 0,
      web_passive_count: 0,
      total_stock: 0,
      sub_categories: [],
    };
    const nextTree = [...categoriesTree, newNode];
    await persistTreeToServer(nextTree, isTr ? `"${clean}" kategorisi oluşturuldu.` : `Created "${clean}"`);
    setNewMainName("");
    setShowNewMainInput(false);
    setSelectedTarget({ type: "main", category: clean });
  };

  const handleCreateSubCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedMainNode) return;
    const clean = newSubName.trim();
    if (!clean) return;
    if (selectedMainNode.sub_categories.some((s) => s.name.toLocaleLowerCase("tr-TR") === clean.toLocaleLowerCase("tr-TR"))) {
      toast.error(isTr ? "Bu alt kategori zaten mevcut." : "Sub-category already exists.");
      return;
    }
    const nextTree = categoriesTree.map((c) =>
      c.name === selectedMainNode.name
        ? {
            ...c,
            sub_categories: [
              ...c.sub_categories,
              {
                name: clean,
                is_visible: true,
                description: "",
                image_url: "",
                product_count: 0,
                web_active_count: 0,
                web_passive_count: 0,
                total_stock: 0,
              },
            ],
          }
        : c
    );
    await persistTreeToServer(nextTree, isTr ? `"${clean}" alt kategorisi eklendi.` : `Added sub-category "${clean}"`);
    setExpandedCats((prev) => ({ ...prev, [selectedMainNode.name]: true }));
    setNewSubName("");
    setSelectedTarget({ type: "sub", category: selectedMainNode.name, subCategory: clean });
  };

  const handleReorderMain = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= categoriesTree.length) return;
    const copy = [...categoriesTree];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    await persistTreeToServer(copy, isTr ? "Kategori sırası güncellendi." : "Order updated.");
  };

  const handleReorderSub = async (catName: string, subIdx: number, dir: -1 | 1) => {
    const cat = categoriesTree.find((c) => c.name === catName);
    if (!cat) return;
    const nextIdx = subIdx + dir;
    if (nextIdx < 0 || nextIdx >= cat.sub_categories.length) return;
    const subsCopy = [...cat.sub_categories];
    const [moved] = subsCopy.splice(subIdx, 1);
    subsCopy.splice(nextIdx, 0, moved);
    const nextTree = categoriesTree.map((c) => (c.name === catName ? { ...c, sub_categories: subsCopy } : c));
    await persistTreeToServer(nextTree, isTr ? "Alt kategori sırası güncellendi." : "Sub-category order updated.");
  };

  const handleToggleNodeVisibility = async (catName: string, subName?: string) => {
    const nextTree = categoriesTree.map((c) => {
      if (c.name !== catName) return c;
      if (!subName) return { ...c, is_visible: !c.is_visible };
      return {
        ...c,
        sub_categories: c.sub_categories.map((s) =>
          s.name === subName ? { ...s, is_visible: !s.is_visible } : s
        ),
      };
    });
    await persistTreeToServer(
      nextTree,
      isTr
        ? isCafe
          ? "Menü & vitrin kategori görünürlüğü güncellendi."
          : "Vitrin kategori görünürlüğü güncellendi."
        : "Visibility updated."
    );
  };

  const handleSaveInspectorChanges = async () => {
    if (selectedTarget.type === "uncategorized") return;
    const trimmedName = renameDraft.trim();
    if (!trimmedName) {
      toast.error(isTr ? "Kategori adı boş olamaz." : "Name cannot be empty.");
      return;
    }

    setIsBusyAction(true);
    try {
      const oldMainName = selectedTarget.category;
      const oldSubName = selectedTarget.type === "sub" ? selectedTarget.subCategory : undefined;
      const nameChanged =
        selectedTarget.type === "main" ? trimmedName !== oldMainName : trimmedName !== oldSubName;

      if (nameChanged) {
        await api.renameCategory(
          selectedTarget.type === "main"
            ? { oldCategory: oldMainName, newCategory: trimmedName }
            : {
                oldCategory: oldMainName,
                oldSubCategory: oldSubName,
                newSubCategory: trimmedName,
              },
          currentStoreId
        );
      }

      const parsedTax = taxDraft.trim() !== "" && !isNaN(Number(taxDraft)) ? Number(taxDraft) : null;
      const nextTree = categoriesTree.map((c) => {
        if (c.name !== oldMainName) return c;
        if (selectedTarget.type === "main") {
          return {
            ...c,
            name: trimmedName,
            description: descDraft.trim(),
            image_url: imgDraft.trim(),
            tax_rate: parsedTax,
            is_visible: isVisibleDraft,
          };
        } else {
          return {
            ...c,
            sub_categories: c.sub_categories.map((s) =>
              s.name === oldSubName
                ? {
                    ...s,
                    name: trimmedName,
                    description: descDraft.trim(),
                    image_url: imgDraft.trim(),
                    is_visible: isVisibleDraft,
                  }
                : s
            ),
          };
        }
      });

      await persistTreeToServer(nextTree);
      if (selectedTarget.type === "main") {
        setSelectedTarget({ type: "main", category: trimmedName });
      } else {
        setSelectedTarget({ type: "sub", category: oldMainName, subCategory: trimmedName });
      }
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? "Kategori ayarları ve ürünler güncellendi." : "Category updated.");
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Güncelleme başarısız oldu." : "Update failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleApplyCategoryTax = async () => {
    if (selectedTarget.type !== "main" || taxDraft.trim() === "") return;
    const rate = Number(taxDraft);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast.error(isTr ? "Geçerli bir KDV oranı girin (%0-%100)." : "Invalid VAT rate.");
      return;
    }
    setIsBusyAction(true);
    try {
      if (onApplyTaxRule) {
        await onApplyTaxRule(selectedTarget.category, rate);
      } else {
        await api.bulkUpdateTax(selectedTarget.category, rate, currentStoreId, false);
      }
      const nextTree = categoriesTree.map((c) =>
        c.name === selectedTarget.category ? { ...c, tax_rate: rate } : c
      );
      await persistTreeToServer(nextTree);
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? `"${selectedTarget.category}" ürünlerine %${rate} KDV uygulandı.` : `Applied ${rate}% VAT.`);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "KDV güncellenemedi." : "Failed to apply VAT."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleCategoryBulkWebSale = async (isWebSale: boolean) => {
    setIsBusyAction(true);
    try {
      const payload =
        selectedTarget.type === "uncategorized"
          ? { includeUncategorized: true, is_web_sale: isWebSale }
          : selectedTarget.type === "main"
          ? { category: selectedTarget.category, is_web_sale: isWebSale }
          : { category: selectedTarget.category, subCategory: selectedTarget.subCategory, is_web_sale: isWebSale };

      const res = await api.bulkCategoryWebSale(payload, currentStoreId);
      if (!res || res.error) {
        throw new Error(res?.error || (isTr ? "Görünürlük güncellemesi başarısız." : "Failed to update showcase."));
      }
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      if (Number(res.updatedCount || 0) === 0) {
        toast.info(isTr ? "Bu kapsamda güncellenecek ürün bulunamadı." : "No products found to update in this scope.");
      } else {
        toast.success(
          isTr
            ? `${res.updatedCount} ürün ${isCafe ? "menüde" : "vitrinde"} ${isWebSale ? "yayına alındı (Aktif)" : "kaldırıldı (Pasif)"}.`
            : `${res.updatedCount} products updated.`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Görünürlük güncellemesi başarısız." : "Failed to update showcase."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExecuteMove = async () => {
    if (selectedTarget.type === "uncategorized") return;
    setIsBusyAction(true);
    try {
      if (selectedTarget.type === "sub") {
        if (opTargetCat === "__promote__") {
          await api.moveCategoryNode(
            {
              action: "promote_sub",
              sourceCategory: selectedTarget.category,
              subCategory: selectedTarget.subCategory,
              newName: opNewName.trim() || selectedTarget.subCategory,
            },
            currentStoreId
          );
          setSelectedTarget({ type: "main", category: opNewName.trim() || selectedTarget.subCategory });
        } else {
          if (!opTargetCat) {
            toast.error(isTr ? "Hedef ana kategori seçin." : "Select target category.");
            setIsBusyAction(false);
            return;
          }
          await api.moveCategoryNode(
            {
              action: "move_sub",
              sourceCategory: selectedTarget.category,
              subCategory: selectedTarget.subCategory,
              targetCategory: opTargetCat,
            },
            currentStoreId
          );
          setSelectedTarget({ type: "sub", category: opTargetCat, subCategory: selectedTarget.subCategory });
        }
      } else {
        if (!opTargetCat || opTargetCat === selectedTarget.category) {
          toast.error(isTr ? "Farklı bir hedef ana kategori seçin." : "Select another main category.");
          setIsBusyAction(false);
          return;
        }
        await api.moveCategoryNode(
          {
            action: "demote_main",
            sourceCategory: selectedTarget.category,
            targetCategory: opTargetCat,
            newName: opNewName.trim() || selectedTarget.category,
          },
          currentStoreId
        );
        setSelectedTarget({ type: "sub", category: opTargetCat, subCategory: opNewName.trim() || selectedTarget.category });
      }
      setActiveOperation(null);
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? "Kategori hiyerarşisi güncellendi." : "Hierarchy updated.");
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Taşıma işlemi başarısız." : "Move failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExecuteMerge = async () => {
    if (selectedTarget.type === "uncategorized") return;
    if (!opTargetCat) {
      toast.error(isTr ? "Birleştirilecek hedef kategoriyi seçin." : "Select target category.");
      return;
    }
    setIsBusyAction(true);
    try {
      await api.mergeCategories(
        {
          sourceCategory: selectedTarget.category,
          sourceSubCategory: selectedTarget.type === "sub" ? selectedTarget.subCategory : undefined,
          targetCategory: opTargetCat,
          targetSubCategory: opTargetSub.trim() || undefined,
        },
        currentStoreId
      );
      setActiveOperation(null);
      setSelectedTarget(
        opTargetSub.trim()
          ? { type: "sub", category: opTargetCat, subCategory: opTargetSub.trim() }
          : { type: "main", category: opTargetCat }
      );
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? "Kategoriler başarıyla birleştirildi." : "Categories merged.");
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Birleştirme başarısız." : "Merge failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleExecuteDelete = async () => {
    if (selectedTarget.type === "uncategorized") return;
    if (deleteMode === "migrate" && !opTargetCat) {
      toast.error(isTr ? "Ürünlerin taşınacağı hedef kategoriyi seçin." : "Select target category.");
      return;
    }
    setIsBusyAction(true);
    try {
      await api.deleteCategoryNode(
        {
          category: selectedTarget.category,
          subCategory: selectedTarget.type === "sub" ? selectedTarget.subCategory : undefined,
          mode: deleteMode,
          targetCategory: deleteMode === "migrate" ? opTargetCat : undefined,
          targetSubCategory: deleteMode === "migrate" ? opTargetSub.trim() : undefined,
        },
        currentStoreId
      );
      setActiveOperation(null);
      if (selectedTarget.type === "sub") {
        setSelectedTarget({ type: "main", category: selectedTarget.category });
      } else {
        setSelectedTarget({ type: "uncategorized" });
      }
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? "Kategori güvenle silindi." : "Category deleted.");
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Silme işlemi başarısız." : "Delete failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleBulkScopedWebSale = async (isWebSale: boolean) => {
    if (selectedProdIds.length === 0) return;
    setIsBusyAction(true);
    try {
      const res = await api.bulkUpdateWebSale(selectedProdIds, isWebSale, currentStoreId);
      if (!res || res.error || Number(res.updatedCount || 0) === 0) {
        throw new Error(res?.error || (isTr ? "Ürünler güncellenemedi." : "Failed to update products."));
      }
      const updatedCount = Number(res.updatedCount);
      setSelectedProdIds([]);
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(
        isTr
          ? `${updatedCount} ürün ${isCafe ? "menüde" : "vitrinde"} ${isWebSale ? "yayına alındı" : "pasife alındı"}.`
          : `Updated showcase status.`
      );
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "İşlem başarısız." : "Failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleBulkReassignScopedProducts = async () => {
    if (selectedProdIds.length === 0) return;
    setIsBusyAction(true);
    try {
      await api.bulkUpdateCategory(
        selectedProdIds,
        reassignTargetCat.trim(),
        reassignTargetSub.trim(),
        true,
        currentStoreId
      );
      setSelectedProdIds([]);
      setReassignTargetCat("");
      setReassignTargetSub("");
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(isTr ? `${selectedProdIds.length} ürün yeni kategoriye aktarıldı.` : "Products reassigned.");
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Aktarım başarısız." : "Reassign failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleAssignPickerSubmit = async () => {
    if (assignPickerIds.length === 0 || selectedTarget.type === "uncategorized") return;
    setIsBusyAction(true);
    try {
      await api.bulkUpdateCategory(
        assignPickerIds,
        selectedTarget.category,
        selectedTarget.type === "sub" ? selectedTarget.subCategory : "",
        selectedTarget.type === "sub",
        currentStoreId
      );
      setAssignPickerIds([]);
      setActiveOperation(null);
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(
        isTr
          ? `${assignPickerIds.length} ürün "${selectedTarget.category}" kategorisine eklendi.`
          : `Assigned ${assignPickerIds.length} products.`
      );
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Ürün ekleme başarısız." : "Assign failed."));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleToggleSingleProductWebSale = async (product: any) => {
    const nextVal = product.is_web_sale === false || (isCafe && product.is_sellable === false);
    try {
      const res = await api.bulkUpdateWebSale([product.id], nextVal, currentStoreId);
      if (!res || res.error || Number(res.updatedCount || 0) === 0) {
        throw new Error(res?.error || (isTr ? "Ürün güncellenemedi." : "Failed to update product."));
      }
      await fetchStudioData();
      if (onRefreshProducts) onRefreshProducts();
      toast.success(
        isTr
          ? `"${product.name}" ${isCafe ? "menüde" : "vitrinde"} ${nextVal ? "aktif edildi" : "pasife alındı"}.`
          : `Updated showcase status.`
      );
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Güncelleme başarısız." : "Failed."));
    }
  };

  const targetTitle =
    selectedTarget.type === "uncategorized"
      ? isTr
        ? "Kategorisiz Ürünler"
        : "Uncategorized Products"
      : selectedTarget.type === "main"
      ? selectedTarget.category
      : `${selectedTarget.category} › ${selectedTarget.subCategory}`;

  const targetCounts: UncategorizedStats =
    selectedTarget.type === "uncategorized"
      ? uncategorizedStats
      : selectedTarget.type === "sub" && selectedSubNode
      ? selectedSubNode
      : selectedMainNode || { product_count: 0, web_active_count: 0, web_passive_count: 0, total_stock: 0 };

  return {
    lang,
    isTr,
    isShopLp,
    isCafe,
    hasMenuOrShowcase,
    studioLoading,
    savingTree,
    categoriesTree,
    uncategorizedStats,
    treeSearch,
    setTreeSearch,
    expandedCats,
    setExpandedCats,
    selectedTarget,
    setSelectedTarget,
    showNewMainInput,
    setShowNewMainInput,
    newMainName,
    setNewMainName,
    newSubName,
    setNewSubName,
    renameDraft,
    setRenameDraft,
    descDraft,
    setDescDraft,
    imgDraft,
    setImgDraft,
    taxDraft,
    setTaxDraft,
    isVisibleDraft,
    setIsVisibleDraft,
    isBusyAction,
    activeOperation,
    setActiveOperation,
    opTargetCat,
    setOpTargetCat,
    opTargetSub,
    setOpTargetSub,
    opNewName,
    setOpNewName,
    deleteMode,
    setDeleteMode,
    productSearch,
    setProductSearch,
    selectedProdIds,
    setSelectedProdIds,
    reassignTargetCat,
    setReassignTargetCat,
    reassignTargetSub,
    setReassignTargetSub,
    assignPickerSearch,
    setAssignPickerSearch,
    assignPickerIds,
    setAssignPickerIds,
    horecaPrinterConfig,
    savingPrinterRoute,
    mappingModalOpen,
    setMappingModalOpen,
    mappingModalMarket,
    setMappingModalMarket,
    mappingModalSearch,
    setMappingModalSearch,
    getCategoryStationInfo,
    handleSetCategoryPrinterStation,
    handleSetProductPrinterStation,
    getCategoryMarketplaceStatuses,
    fetchStudioData,
    filteredTree,
    scopedProducts,
    assignPickerCandidates,
    summaryStats,
    targetTitle,
    targetCounts,
    handleCreateMainCategory,
    handleCreateSubCategory,
    handleReorderMain,
    handleReorderSub,
    handleToggleNodeVisibility,
    handleSaveInspectorChanges,
    handleApplyCategoryTax,
    handleCategoryBulkWebSale,
    handleExecuteMove,
    handleExecuteMerge,
    handleExecuteDelete,
    handleBulkScopedWebSale,
    handleBulkReassignScopedProducts,
    handleAssignPickerSubmit,
    handleToggleSingleProductWebSale,
  };
}
