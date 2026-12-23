import { toast } from 'sonner';
import { useState } from "react";
import { api } from "../services/api";
import { Product } from "../types";
import { resolveDomainId } from "../utils/sectorCapability";

export const resolveClientProductLimit = (branding: any, planLimits: Record<string, number>): number => {
  if (!branding || branding.__isHydrating) return Infinity;
  const rawPlan = String(branding.plan || 'free').trim().toLowerCase();
  const normalizedPlan = rawPlan === 'enterprice' ? 'enterprise' : rawPlan;
  if (normalizedPlan === 'enterprise') return Infinity;
  const rawMax = branding.max_products;
  if (rawMax !== undefined && rawMax !== null && String(rawMax).trim() !== '' && Number(rawMax) > 0) {
    return Number(rawMax);
  }
  return planLimits[normalizedPlan] ?? planLimits['free'] ?? 50;
};

export const useProductActions = (
  user: any, 
  currentStoreId: number | undefined, 
  products: Product[], 
  lang: string, 
  fetchData: (background?: boolean) => Promise<void>,
  setProducts?: React.Dispatch<React.SetStateAction<Product[]>>
) => {
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const handleAddProduct = async (e: React.FormEvent, editingProduct: Product | null, branding: any, planLimits: Record<string, number>, setShowProductModal: (val: boolean) => void, setEditingProduct: (val: Product | null) => void, setShowDescription: (val: boolean) => void) => {
    e.preventDefault();
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    
    const limit = resolveClientProductLimit(branding, planLimits);
    if (!editingProduct && products.length >= limit) {
      toast.error(lang === 'tr' 
        ? `Hesap planı limitine ulaştınız (${limit} ürün). Lütfen planınızı yükseltin.` 
        : `You have reached your plan limit (${limit} products). Please upgrade your plan.`);
      return;
    }

    const formData = new FormData(e.target as HTMLFormElement);
    const rawData = Object.fromEntries(formData.entries());
    
    // Collect sector-specific data (defensively preserve existing keys such as translations)
    let sector_data: any = {};
    if (editingProduct?.sector_data) {
      if (typeof editingProduct.sector_data === 'string') {
        try {
          sector_data = JSON.parse(editingProduct.sector_data) || {};
        } catch {
          sector_data = {};
        }
      } else if (typeof editingProduct.sector_data === 'object' && !Array.isArray(editingProduct.sector_data)) {
        sector_data = { ...editingProduct.sector_data };
      }
    }
    if (rawData.sector_data) {
      try {
        const parsedIncoming = typeof rawData.sector_data === 'string'
          ? JSON.parse(rawData.sector_data)
          : rawData.sector_data;
        if (parsedIncoming && typeof parsedIncoming === 'object' && !Array.isArray(parsedIncoming)) {
          sector_data = {
            ...sector_data,
            ...parsedIncoming,
            translations: parsedIncoming.translations || sector_data.translations,
          };
        }
      } catch (err) {
        console.error("sector_data parse error:", err);
      }
    }
    if (
      rawData.translation_en_name !== undefined ||
      rawData.translation_en_description !== undefined ||
      rawData.translation_en_category !== undefined ||
      rawData.translation_en_sub_category !== undefined
    ) {
      const existingEn = sector_data?.translations?.en || {};
      const enNameVal = String(rawData.translation_en_name ?? existingEn.name ?? '').trim();
      const enDescVal = String(rawData.translation_en_description ?? existingEn.description ?? '').trim();
      const enCatVal = String(rawData.translation_en_category ?? existingEn.category ?? '').trim();
      const enSubCatVal = String(rawData.translation_en_sub_category ?? existingEn.sub_category ?? '').trim();
      if (enNameVal || enDescVal || enCatVal || enSubCatVal) {
        sector_data.translations = {
          ...(sector_data.translations || {}),
          en: {
            ...existingEn,
            name: enNameVal,
            description: enDescVal,
            category: enCatVal,
            sub_category: enSubCatVal,
            updated_at: new Date().toISOString(),
          },
        };
      }
      delete rawData.translation_en_name;
      delete rawData.translation_en_description;
      delete rawData.translation_en_category;
      delete rawData.translation_en_sub_category;
    }
    Object.keys(rawData).forEach(key => {
      if (key.startsWith('sector_spec_')) {
        const specKey = key.replace('sector_spec_', '');
        sector_data[specKey] = rawData[key];
        delete rawData[key];
      }
    });

    const hasVariantsRaw: any = rawData.has_variants;
    
    // Parse variants data from rawData safely
    let parsedVariants: any[] = [];
    if (rawData.variants_data) {
      try {
        parsedVariants = typeof rawData.variants_data === 'string'
          ? JSON.parse(rawData.variants_data)
          : rawData.variants_data;
      } catch (e) {
        console.error("Variants data parse error:", e);
        parsedVariants = [];
      }
    } else if (Array.isArray(rawData.variants)) {
      parsedVariants = rawData.variants;
    }

    const hasExplicitVariants = Array.isArray(parsedVariants) && parsedVariants.length > 0;
    const isExplicitlyVariantsOff = hasVariantsRaw === false || hasVariantsRaw === 'false' || hasVariantsRaw === 'off';
    const isVariantsActive = !isExplicitlyVariantsOff && hasExplicitVariants;
    
    // Parse allergens list from rawData
    let parsedAllergens: string[] = [];
    if (rawData.allergens_data) {
      try {
        parsedAllergens = JSON.parse(rawData.allergens_data as string);
      } catch (e) {
        parsedAllergens = [];
      }
    } else if (typeof rawData.allergens === 'string') {
      try {
        parsedAllergens = JSON.parse(rawData.allergens);
      } catch (e) {
        parsedAllergens = rawData.allergens.split(',').map(s => s.trim()).filter(Boolean);
      }
    } else if (Array.isArray(rawData.allergens)) {
      parsedAllergens = rawData.allergens;
    }

    let marketplaceData: any = {};
    if (rawData.marketplace_data) {
      try {
        marketplaceData = typeof rawData.marketplace_data === 'string'
          ? JSON.parse(rawData.marketplace_data)
          : rawData.marketplace_data;
      } catch (err) {
        console.error("Marketplace data parse error:", err);
      }
    }

    // Merge with existing product marketplace data defensively
    let existingMp: any = editingProduct?.marketplace_data;
    if (typeof existingMp === 'string') {
      try { existingMp = JSON.parse(existingMp); } catch { existingMp = {}; }
    }
    existingMp = (typeof existingMp === 'object' && existingMp !== null) ? existingMp : {};

    // Combine marketplace data cleanly: incoming attributes map is authoritative when submitted
    const incomingAttrs = marketplaceData?.attributes && typeof marketplaceData.attributes === 'object'
      ? marketplaceData.attributes
      : null;
    const incomingHbAttrs = marketplaceData?.hepsiburada?.attributes && typeof marketplaceData.hepsiburada.attributes === 'object'
      ? marketplaceData.hepsiburada.attributes
      : incomingAttrs;

    marketplaceData = {
      ...existingMp,
      ...marketplaceData,
      attributes: incomingAttrs !== null ? incomingAttrs : (existingMp.attributes || {}),
      hepsiburada: {
        ...(existingMp.hepsiburada || {}),
        ...(marketplaceData?.hepsiburada || {}),
        attributes: incomingHbAttrs !== null ? incomingHbAttrs : (existingMp.hepsiburada?.attributes || {})
      },
      ...(marketplaceData?.trendyol ? { trendyol: { ...(existingMp.trendyol || {}), ...marketplaceData.trendyol } } : {}),
      ...(marketplaceData?.n11 ? { n11: { ...(existingMp.n11 || {}), ...marketplaceData.n11 } } : {}),
      ...(marketplaceData?.amazon ? { amazon: { ...(existingMp.amazon || {}), ...marketplaceData.amazon } } : {}),
      ...(marketplaceData?.pazarama ? { pazarama: { ...(existingMp.pazarama || {}), ...marketplaceData.pazarama } } : {}),
    };

    // Parse product images list (main + extra gallery images)
    let parsedImages: string[] = [];
    if (rawData.images_data) {
      try {
        parsedImages = typeof rawData.images_data === 'string'
          ? JSON.parse(rawData.images_data)
          : rawData.images_data;
      } catch (e) {
        parsedImages = [];
      }
      delete rawData.images_data;
    } else if (Array.isArray(rawData.images)) {
      parsedImages = rawData.images as string[];
    }
    parsedImages = (Array.isArray(parsedImages) ? parsedImages : [])
      .map(img => String(img || '').trim())
      .filter(Boolean);
    const mainImgVal = String(rawData.image_url || '').trim();
    if (mainImgVal && !parsedImages.includes(mainImgVal)) {
      parsedImages.unshift(mainImgVal);
    } else if (!mainImgVal && parsedImages.length > 0) {
      rawData.image_url = parsedImages[0];
    }

    // Strictly ensure category and subcategory are preserved
    const finalCategory = String(rawData.category !== undefined ? rawData.category : (editingProduct?.category || '')).trim();
    const finalSubCategory = String(rawData.sub_category !== undefined ? rawData.sub_category : (editingProduct?.sub_category || '')).trim();

    const domainIdForSave = resolveDomainId(branding);
    const isCafeOrHotelSave = domainIdForSave === 'HORECA' || domainIdForSave === 'HOTEL';
    const nextProductTypeSave = String(rawData.product_type || 'product').toLowerCase();
    const parsedIsWebSale = rawData.is_web_sale === 'on' || rawData.is_web_sale === 'true';
    const hasExplicitDigitalMenu = rawData.is_digital_menu !== undefined;
    const parsedIsDigitalMenu = hasExplicitDigitalMenu
      ? (rawData.is_digital_menu === 'on' || rawData.is_digital_menu === 'true')
      : (editingProduct?.is_digital_menu !== undefined
          ? editingProduct.is_digital_menu !== false
          : nextProductTypeSave !== 'raw_material');
    const parsedIsSellable = rawData.is_sellable === 'on' || rawData.is_sellable === 'true';
    const effectiveIsDigitalMenuSave = nextProductTypeSave === 'raw_material' ? false : parsedIsDigitalMenu;
    const effectiveIsSellableSave =
      nextProductTypeSave === 'raw_material'
        ? false
        : isCafeOrHotelSave && effectiveIsDigitalMenuSave
        ? true
        : parsedIsSellable;

    const data: any = { 
      ...rawData,
      category: finalCategory,
      sub_category: finalSubCategory,
      images: parsedImages,
      sector_data,
      category_2: rawData.category_2 || '',
      sub_category_2: rawData.sub_category_2 || '',
      labels: typeof rawData.labels === 'string' ? rawData.labels.split(',').map(s => s.trim()).filter(Boolean) : (rawData.labels || []),
      is_digital_menu: effectiveIsDigitalMenuSave,
      is_web_sale: nextProductTypeSave === 'raw_material' ? false : parsedIsWebSale,
      is_bestseller: rawData.is_bestseller === 'on' || rawData.is_bestseller === 'true',
      is_sellable: effectiveIsSellableSave,
      has_variants: isVariantsActive,
      variants: isVariantsActive ? parsedVariants : [],
      allergens: parsedAllergens,
      calories: Number(rawData.calories) || 0,
      prep_time_min: Number(rawData.prep_time_min) || 0,
      portion_size: String(rawData.portion_size || '').trim(),
      protein: rawData.protein !== undefined && rawData.protein !== '' ? Number(String(rawData.protein).replace(',', '.')) : (sector_data.protein || null),
      carbs: rawData.carbs !== undefined && rawData.carbs !== '' ? Number(String(rawData.carbs).replace(',', '.')) : (sector_data.carbs || null),
      fat: rawData.fat !== undefined && rawData.fat !== '' ? Number(String(rawData.fat).replace(',', '.')) : (sector_data.fat || null),
      sugar: rawData.sugar !== undefined && rawData.sugar !== '' ? Number(String(rawData.sugar).replace(',', '.')) : (sector_data.sugar || null),
      fiber: rawData.fiber !== undefined && rawData.fiber !== '' ? Number(String(rawData.fiber).replace(',', '.')) : (sector_data.fiber || null),
      allergen_warning: String(rawData.allergen_warning || sector_data.allergen_warning || '').trim(),
      product_type: rawData.product_type || 'product',
      color: rawData.color !== undefined ? String(rawData.color).trim() : (editingProduct?.color || ''),
      warranty_months: rawData.warranty_months !== undefined && String(rawData.warranty_months).trim() !== '' ? String(rawData.warranty_months).trim() : String(editingProduct?.warranty_months || '24'),
      warranty_type: rawData.warranty_type !== undefined && String(rawData.warranty_type).trim() !== '' ? String(rawData.warranty_type).trim() : (editingProduct?.warranty_type || 'Resmi Distribütör Garantili'),
      origin_country: rawData.origin_country !== undefined && String(rawData.origin_country).trim() !== '' ? String(rawData.origin_country).trim() : (editingProduct?.origin_country || 'TR'),
      material: rawData.material !== undefined ? String(rawData.material).trim() : (editingProduct?.material || ''),
      sync_group: rawData.sync_group === 'on',
      marketplace_data: marketplaceData,
      hepsiburada_url: (rawData.hepsiburada_url && rawData.hepsiburada_url !== 'null') ? rawData.hepsiburada_url : (marketplaceData?.hepsiburada?.productUrl || editingProduct?.hepsiburada_url || null),
      hepsiburada_sku: (rawData.hepsiburada_sku && rawData.hepsiburada_sku !== 'null') ? rawData.hepsiburada_sku : (marketplaceData?.hepsiburada?.hepsiburadaSku || editingProduct?.hepsiburada_sku || null),
      is_hepsiburada_active: rawData.is_hepsiburada_active !== undefined 
        ? (String(rawData.is_hepsiburada_active) === 'true' || rawData.is_hepsiburada_active === 'on') 
        : Boolean(editingProduct?.is_hepsiburada_active),
      amazon_asin: (typeof rawData.amazon_asin === 'string' && rawData.amazon_asin !== 'null' && !rawData.amazon_asin.startsWith('http')) ? rawData.amazon_asin : (marketplaceData?.amazon?.asin && marketplaceData.amazon.asin !== 'null' ? marketplaceData.amazon.asin : (editingProduct?.amazon_asin && editingProduct.amazon_asin !== 'null' ? editingProduct.amazon_asin : null)),
      amazon_sku: (rawData.amazon_sku && rawData.amazon_sku !== 'null') ? rawData.amazon_sku : (marketplaceData?.amazon?.sku && marketplaceData.amazon.sku !== 'null' ? marketplaceData.amazon.sku : (editingProduct?.amazon_sku && editingProduct.amazon_sku !== 'null' ? editingProduct.amazon_sku : null)),
      amazon_url: (rawData.amazon_url && rawData.amazon_url !== 'null') ? rawData.amazon_url : (marketplaceData?.amazon?.productUrl || editingProduct?.amazon_url || null),
      is_amazon_active: rawData.is_amazon_active !== undefined 
        ? (String(rawData.is_amazon_active) === 'true' || rawData.is_amazon_active === 'on') 
        : Boolean(editingProduct?.is_amazon_active)
    };

    if (!marketplaceData.attributes || typeof marketplaceData.attributes !== 'object') {
      marketplaceData.attributes = {};
    }
    if (data.brand) marketplaceData.attributes.Marka = String(data.brand).trim();
    if (data.color) marketplaceData.attributes.Renk = data.color;
    if (data.warranty_months) marketplaceData.attributes.GarantiSuresi = String(data.warranty_months);
    if (data.warranty_type) marketplaceData.attributes.GarantiTipi = data.warranty_type;
    if (data.origin_country) marketplaceData.attributes.Mensei = data.origin_country;
    if (data.material) marketplaceData.attributes.Materyal = data.material;
    if (marketplaceData.hepsiburada?.attributes && typeof marketplaceData.hepsiburada.attributes === 'object') {
      for (const k of Object.keys(marketplaceData.hepsiburada.attributes)) {
        if (/^\d+$/.test(k) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k)) {
          delete marketplaceData.hepsiburada.attributes[k];
        }
      }
    }

    // Sector Isolation Rule: Book metadata MUST ONLY be synchronized if store is a BOOKSTORE
    const isBookstore = resolveDomainId(branding) === "BOOKSTORE";

    if (isBookstore && sector_data && typeof sector_data === 'object') {
      if (data.author) sector_data.author = data.author;
      else if (sector_data.author) data.author = sector_data.author;

      if (data.brand) sector_data.publisher = data.brand;
      else if (sector_data.publisher) data.brand = sector_data.publisher;

      if (data.barcode) sector_data.isbn = data.barcode;
      else if (sector_data.isbn) data.barcode = sector_data.isbn;

      sector_data.curated_badges = data.labels;
      sector_data.is_weekly_pick = data.labels.some((l: string) => l.toLowerCase() === "featured_week");
      sector_data.is_featured_weekly = sector_data.is_weekly_pick;
      data.is_bestseller = data.labels.some((l: string) => l.toLowerCase() === "bestseller");
    } else if (!isBookstore && sector_data && typeof sector_data === 'object') {
      // PURGE ALL BOOKSTORE-SPECIFIC FIELDS FROM NON-BOOKSTORE STORES
      delete sector_data.publisher;
      delete sector_data.author;
      delete sector_data.isbn;
      delete sector_data.translator;
      delete sector_data.edition;
      delete sector_data.edition_number;
      delete sector_data.cover_type;
      delete sector_data.paper_type;
      delete sector_data.publication_year;
      delete sector_data.publish_year;
      delete sector_data.featured_quote;
      delete sector_data.spot_quote;
      delete sector_data.quote;
      delete sector_data.spot;
      delete sector_data.awards;
      delete sector_data.award;
      delete sector_data.rating;
    }

    if (data.has_variants && data.variants.length > 0) {
      // Automatically sum variant stocks so stock_quantity is correctly set and recognized by filters and website publishing
      const totalVariantStock = data.variants.reduce((acc: number, curr: any) => acc + (Number(curr.stock_quantity) || 0), 0);
      if (totalVariantStock > 0 || !data.stock_quantity) {
        data.stock_quantity = totalVariantStock;
      }
      
      // Automatically set the main product price to the minimum variant price if main price is empty/0
      const validVariantPrices = data.variants
        .map((v: any) => Number(String(v.price || '').replace(',', '.')))
        .filter((p: number) => !isNaN(p) && p > 0);
      if (validVariantPrices.length > 0) {
        const minVarPrice = Math.min(...validVariantPrices);
        const currentPriceNum = Number(String(data.price || '').replace(',', '.'));
        if (!data.price || isNaN(currentPriceNum) || currentPriceNum <= 0) {
          data.price = minVarPrice;
        }
      }
    }
    ['price', 'price_2', 'old_price', 'cost_price', 'tax_rate', 'volume_ml'].forEach(field => {
      if (data[field]) {
        data[field] = Number(String(data[field]).replace(',', '.'));
      }
    });
    ['stock_quantity', 'min_stock_level'].forEach(field => {
      if (data[field] !== undefined && data[field] !== null && String(data[field]).trim() !== '') {
        data[field] = Math.floor(Number(String(data[field]).replace(',', '.')));
      }
    });

    if (editingProduct && data.stock_quantity !== undefined) {
      const prevStock = Math.floor(Number(String(editingProduct.stock_quantity ?? 0).replace(',', '.')));
      const nextStock = Number(data.stock_quantity);
      if (!isNaN(nextStock) && nextStock !== prevStock) {
        data.is_explicit_stock_update = true;
      }
    }

    data.price_2_currency = data.currency;

    if (!editingProduct && !data.tax_rate) {
      const catName = String(data.category || '').trim().toLocaleLowerCase('tr-TR');
      const matchedRule = branding?.category_tax_rules?.find((r: any) => r.category.trim().toLocaleLowerCase('tr-TR') === catName);
      if (matchedRule) {
        data.tax_rate = String(matchedRule.taxRate);
      } else if (catName === 'kitap') {
        data.tax_rate = '0';
      }
    }

    const isCafeRestaurant = isCafeOrHotelSave;
    let barcode = String(data.barcode || '').trim();
    if (!data.has_variants && (!barcode || barcode.startsWith('VAR-')) && Array.isArray(editingProduct?.variants) && editingProduct.variants.length === 1 && editingProduct.variants[0]?.barcode) {
      barcode = String(editingProduct.variants[0].barcode).trim().replace(/-1$/, '');
      data.barcode = barcode;
    }
    if (!barcode && isCafeRestaurant) {
      barcode = 'HRC-' + Date.now().toString().slice(-8);
      data.barcode = barcode;
    }

    if (!barcode && !data.has_variants && !editingProduct) {
      toast.error(lang === 'tr' ? "Lütfen geçerli bir barkod giriniz." : "Please enter a valid barcode.");
      return;
    }
    if (!barcode && data.has_variants) {
      barcode = 'VAR-' + Date.now().toString().slice(-6);
      data.barcode = barcode;
    }

    const editingProductId = (editingProduct?.id && !isNaN(Number(editingProduct.id))) ? Number(editingProduct.id) : null;
    const editingProductOldBarcode = editingProduct?.barcode ? String(editingProduct.barcode).trim() : null;

    const isDuplicate = Boolean(
      barcode && 
      editingProductOldBarcode !== barcode && 
      products.some(p => p.barcode === barcode && (!editingProductId || Number(p.id) !== editingProductId))
    );
    if (isDuplicate) {
      toast.error(lang === 'tr' ? "Bu barkod numarasına sahip başka bir ürün zaten var!" : "Another product with this barcode already exists!");
      return;
    }

    const linkedInvoiceItemId = editingProduct?._purchaseInvoiceItemId || (data as any)?._purchaseInvoiceItemId;
    const linkedInvoiceId = editingProduct?._purchaseInvoiceId || (data as any)?._purchaseInvoiceId;
    if (linkedInvoiceItemId) {
      data._purchaseInvoiceItemId = Number(linkedInvoiceItemId);
    }
    if (linkedInvoiceId) {
      data._purchaseInvoiceId = Number(linkedInvoiceId);
    }

    const savePromise = (async () => {
      let res;
      if (editingProductId) {
        res = await api.updateProduct(editingProductId, data, targetStoreId);
      } else {
        res = await api.addProduct(data, targetStoreId);
      }

      if (!res || res.error) {
        throw new Error(res?.error || (lang === 'tr' ? "Ürün kaydedilemedi" : "Failed to save product"));
      }

      const returnedProduct = res?.product || res?.data?.product || (res?.id ? res : null);
      const productId = editingProductId || returnedProduct?.id || res?.id || res?.data?.id;

      // Immediately update local state without waiting for full refetch
      if (setProducts && productId) {
        setProducts((prev: Product[]) => {
          if (editingProductId) {
            return prev.map(p => Number(p.id) === Number(editingProductId) ? { ...p, ...data, ...(returnedProduct || {}) } : p);
          } else if (returnedProduct) {
            return [returnedProduct, ...prev];
          }
          return prev;
        });
      }

      // Sync purchase invoice item if requested from purchase invoice product edit
      if (linkedInvoiceItemId && productId) {
        try {
          await api.updatePurchaseInvoiceItem(
            Number(linkedInvoiceItemId),
            {
              product_id: productId,
              barcode: barcode || undefined,
              product_code: data.product_code || undefined
            },
            targetStoreId
          );
        } catch (err) {
          console.error("Purchase invoice item update error:", err);
        }
      }

      // Dispatch global product update event for other components (e.g. Sales Invoices, Purchase Invoices, Fast POS, details modal)
      if (typeof window !== 'undefined' && productId) {
        window.dispatchEvent(new CustomEvent('lp_product_updated', {
          detail: {
            productId,
            linkedInvoiceItemId: linkedInvoiceItemId ? Number(linkedInvoiceItemId) : undefined,
            linkedInvoiceId: linkedInvoiceId ? Number(linkedInvoiceId) : undefined,
            product: { ...data, id: productId, ...(returnedProduct || {}) }
          }
        }));
      }

      // Save recipe if data is present
      if (productId && rawData.recipe_data) {
        try {
          const recipeItems = JSON.parse(rawData.recipe_data as string);
          await api.saveProductRecipe(productId, recipeItems, targetStoreId);
        } catch (e) {
          console.error("Recipe save error:", e);
        }
      }

      fetchData(true);

      setShowProductModal(false);
      setEditingProduct(null);
      setShowDescription(false);

      if (typeof window !== 'undefined' && sessionStorage.getItem('returnToMarketplaceModal') === 'true') {
        sessionStorage.removeItem('returnToMarketplaceModal');
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('reopenMarketplaceModal'));
        }, 50);
      }

      return res;
    })();

    toast.promise(savePromise, {
      loading: lang === 'tr' ? "Ürün kaydediliyor..." : "Saving product...",
      success: lang === 'tr' ? "Ürün başarıyla kaydedildi" : "Product saved successfully",
      error: (err: any) => err?.message || (lang === 'tr' ? "Ürün kaydedilemedi" : "Failed to save product")
    });
  };

  const handleDeleteProduct = async (id: number) => {
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    if (window.confirm(lang === 'tr' ? "Silmek istediğinize emin misiniz?" : "Are you sure you want to delete?")) {
      const deletePromise = (async () => {
        const res = await api.deleteProduct(id, targetStoreId);
        fetchData(true);
        return res;
      })();

      toast.promise(deletePromise, {
        loading: lang === 'tr' ? "Ürün siliniyor..." : "Deleting product...",
        success: lang === 'tr' ? "Ürün silindi" : "Product deleted",
        error: lang === 'tr' ? "Ürün silinemedi" : "Failed to delete product"
      });
    }
  };

  const handleDeleteAllProducts = async () => {
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    if (window.confirm(lang === 'tr' ? "Tüm ürünleri silmek istediğinize emin misiniz?" : "Are you sure you want to delete all products?")) {
      const deletePromise = (async () => {
        const res = await api.deleteAllProducts(targetStoreId);
        fetchData(true);
        return res;
      })();

      toast.promise(deletePromise, {
        loading: lang === 'tr' ? "Tüm ürünler siliniyor..." : "Deleting all products...",
        success: lang === 'tr' ? "Tüm ürünler silindi" : "All products deleted",
        error: lang === 'tr' ? "Ürünler silinemedi" : "Failed to delete products"
      });
    }
  };

  const handleBulkDelete = async (ids: number[]) => {
    if (!ids || ids.length === 0) return;
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    
    const deletePromise = (async () => {
      const res = await api.deleteBulkProducts(ids, targetStoreId);
      fetchData(true);
      return res;
    })();

    toast.promise(deletePromise, {
      loading: lang === 'tr' ? `${ids.length} ürün siliniyor...` : `Deleting ${ids.length} products...`,
      success: lang === 'tr' ? `${ids.length} ürün silindi` : `${ids.length} products deleted`,
      error: lang === 'tr' ? "Ürünler silinemedi" : "Failed to delete products"
    });
  };

  const handleBulkAdd = async (products: any[]) => {
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    
    const addPromise = (async () => {
      const res = await api.addBulkProducts(products, targetStoreId);
      fetchData(true);
      return res;
    })();

    toast.promise(addPromise, {
      loading: lang === 'tr' ? "Ürünler ekleniyor..." : "Adding products...",
      success: lang === 'tr' ? "Ürünler başarıyla eklendi" : "Products added successfully",
      error: lang === 'tr' ? "Ürünler eklenemedi" : "Failed to add products"
    });
  };

  const handleBulkRename = async (renames: { id: number, name: string }[]) => {
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    
    const renamePromise = (async () => {
      const res = await api.bulkRenameProducts(renames, targetStoreId);
      fetchData(true);
      return res;
    })();

    toast.promise(renamePromise, {
      loading: lang === 'tr' ? "İsimler güncelleniyor..." : "Updating names...",
      success: lang === 'tr' ? "İsimler başarıyla güncellendi" : "Names updated successfully",
      error: lang === 'tr' ? "İsimler güncellenemedi" : "Failed to update names"
    });
  };

  const handleReformatProductNames = async () => {
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;
    
    const reformatPromise = (async () => {
      const res = await api.reformatProductNames(targetStoreId);
      fetchData(true);
      return res;
    })();

    toast.promise(reformatPromise, {
      loading: lang === 'tr' ? "Ürün isimleri yapay zeka ile akıllıca düzeltiliyor..." : "Reformatting product names with AI...",
      success: (res: any) => res?.message || (lang === 'tr' ? "Ürün isimleri başarıyla revize edildi" : "Product names successfully revised"),
      error: lang === 'tr' ? "Ürün isimleri revize edilemedi" : "Failed to revise product names"
    });
  };

  const handleBulkWebSale = async (ids: number[], isWebSale: boolean) => {
    if (!ids || ids.length === 0) return;
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;

    if (setProducts) {
      const idSet = new Set(ids.map(Number));
      setProducts((prev: Product[]) =>
        prev.map((p) => (
          idSet.has(Number(p.id))
            ? { ...p, is_web_sale: isWebSale }
            : p
        ))
      );
    }

    const promise = (async () => {
      const res = await api.bulkUpdateWebSale(ids, isWebSale, targetStoreId);
      if (!res || res.error || Number(res.updatedCount || 0) === 0) {
        fetchData(true);
        throw new Error(
          res?.error ||
            (lang === 'tr'
              ? "Ürün güncellenemedi (kayıt bulunamadı veya yetki yok)."
              : "Failed to update showcase status")
        );
      }
      if (setProducts && Array.isArray(res.products) && res.products.length > 0) {
        const updatedMap = new Map<number, any>(
          res.products.map((rp: any) => [Number(rp.id), rp])
        );
        setProducts((prev: Product[]) =>
          prev.map((p) => {
            const updatedRow = updatedMap.get(Number(p.id));
            return updatedRow
              ? {
                  ...p,
                  is_web_sale: updatedRow.is_web_sale,
                  is_sellable: updatedRow.is_sellable,
                  product_type: updatedRow.product_type,
                }
              : p;
          })
        );
      }
      fetchData(true);
      return res;
    })();

    toast.promise(promise, {
      loading: lang === 'tr'
        ? `${ids.length} ürünün web vitrini durumu güncelleniyor...`
        : `Updating website showcase status for ${ids.length} products...`,
      success: lang === 'tr'
        ? `${ids.length} ürün ${isWebSale ? "web vitrininde yayınlandı" : "web vitrininden kaldırıldı"}`
        : `${ids.length} products ${isWebSale ? 'published to' : 'hidden from'} website showcase`,
      error: (err: any) => err?.message || (lang === 'tr' ? "Web vitrini durumu güncellenemedi" : "Failed to update website showcase status")
    });

    return promise;
  };

  const handleBulkCategoryAssign = async (ids: number[], category: string, subCategory = "", updateSubCategory = true) => {
    if (!ids || ids.length === 0) return;
    const targetStoreId = (user.role === 'superadmin' || user.store_id !== currentStoreId) ? currentStoreId : undefined;

    if (setProducts) {
      const idSet = new Set(ids.map(Number));
      setProducts((prev: Product[]) =>
        prev.map((p) =>
          idSet.has(Number(p.id))
            ? {
                ...p,
                category,
                ...(updateSubCategory ? { sub_category: subCategory } : {}),
              }
            : p
        )
      );
    }

    const promise = (async () => {
      const res = await api.bulkUpdateCategory(ids, category, subCategory, updateSubCategory, targetStoreId);
      fetchData(true);
      return res;
    })();

    toast.promise(promise, {
      loading: lang === 'tr' ? `${ids.length} ürüne kategori atanıyor...` : `Assigning category to ${ids.length} products...`,
      success: lang === 'tr'
        ? `${ids.length} ürünün kategorisi güncellendi`
        : `Category updated for ${ids.length} products`,
      error: lang === 'tr' ? "Toplu kategori atama başarısız" : "Failed to update category"
    });

    return promise;
  };

  return {
    handleAddProduct,
    handleDeleteProduct,
    handleDeleteAllProducts,
    handleBulkDelete,
    handleBulkAdd,
    handleBulkRename,
    handleReformatProductNames,
    handleBulkWebSale,
    handleBulkCategoryAssign,
    editingProduct,
    setEditingProduct
  };
};
