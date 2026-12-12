import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { toast } from "sonner";

export interface TestSkuConfig {
  merchantSku: string;
  hepsiburadaSku: string;
  name: string;
  price: number;
  stock: number;
  dispatchTime: number;
}

export function useIntegratorHub() {
  const [activeSubTab, setActiveSubTab] = useState<"catalog" | "inventory" | "oms">("catalog");
  const [configs, setConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingConfig, setEditingConfig] = useState<any>(null);

  // Listing V2 Tracking
  const [listingTrackingId, setListingTrackingId] = useState<string>("");
  const [listingTaskStatus, setListingTaskStatus] = useState<any>(null);

  // Catalog V1/V2 State
  const [catalogTrackingId, setCatalogTrackingId] = useState<string>("");
  const [catalogTaskStatus, setCatalogTaskStatus] = useState<any>(null);
  const [fetchingCategories, setFetchingCategories] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("26012174");
  const [categoryAttributes, setCategoryAttributes] = useState<any[]>([]);
  const [fetchingAttributes, setFetchingAttributes] = useState(false);
  const [catalogSending, setCatalogSending] = useState(false);
  const [useUniqueBarcode, setUseUniqueBarcode] = useState(true);

  const [customSku1, setCustomSku1] = useState<TestSkuConfig>({
    merchantSku: "8681892240266",
    hepsiburadaSku: "HBV0000114P92",
    name: "Otom Audi A6 Özel Dikim Koltuk Kılıfı (Siyah)",
    price: 1850,
    stock: 15,
    dispatchTime: 1,
  });

  const [customSku2, setCustomSku2] = useState<TestSkuConfig>({
    merchantSku: "8660743368267",
    hepsiburadaSku: "HBV000010L77T",
    name: "Lopard Apple Uyumlu Kordon",
    price: 349,
    stock: 45,
    dispatchTime: 1,
  });

  // OMS Orders State
  const [fetchingOrders, setFetchingOrders] = useState(false);
  const [ordersResult, setOrdersResult] = useState<any>(null);
  const [simulatingOrder, setSimulatingOrder] = useState(false);
  const [simulatedOrderResult, setSimulatedOrderResult] = useState<any>(null);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const res = await api.getIntegratorConfigs();
      setConfigs(res.data || []);
    } catch {
      toast.error("Konfigürasyonlar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleFetchCategories = async (env: "production" = "production") => {
    setFetchingCategories(true);
    try {
      const res = await api.hepsiburadaV3GetCategories(env, 0, 50);
      if (res?.error) {
        toast.error(`Kategori hatası: ${res.error}`);
        return;
      }
      const list = Array.isArray(res?.data)
        ? res.data
        : res?.data?.categories || res?.data?.items || [];
      setCategories(list);
      toast.success(`${list.length} adet kategori başarıyla yüklendi.`);
    } catch (err: any) {
      toast.error("Kategori sorgulama hatası: " + (err?.message || err));
    } finally {
      setFetchingCategories(false);
    }
  };

  useEffect(() => {
    fetchConfigs();
    handleFetchCategories("production");
  }, []);

  const handleFetchAttributes = async (
    categoryId: string,
    env: "production" = "production"
  ) => {
    if (!categoryId) return;
    setFetchingAttributes(true);
    try {
      const res = await api.hepsiburadaV3GetCategoryAttributes(env, categoryId);
      if (res?.error) {
        toast.error(`Özellik hatası: ${res.error}`);
        return;
      }
      const attrs = Array.isArray(res?.data)
        ? res.data
        : res?.data?.attributes || [];
      setCategoryAttributes(attrs);
      toast.success(`Kategori #${categoryId} için ${attrs.length} özellik bulundu.`);
    } catch (err: any) {
      toast.error("Özellik sorgulama hatası: " + (err?.message || err));
    } finally {
      setFetchingAttributes(false);
    }
  };

  const ensureCategoryAttributes = async (
    catId: number,
    env: "production"
  ): Promise<any[]> => {
    if (categoryAttributes && categoryAttributes.length > 0) {
      return categoryAttributes;
    }
    if (!catId) return [];
    try {
      const attrRes = await api.hepsiburadaV3GetCategoryAttributes(env, catId);
      const fetched = Array.isArray(attrRes?.data)
        ? attrRes.data
        : attrRes?.data?.attributes || [];
      if (fetched && fetched.length > 0) {
        setCategoryAttributes(fetched);
        return fetched;
      }
    } catch (e) {
      console.warn("Could not auto-fetch attributes:", e);
    }
    return [];
  };

  const handleCheckCatalogStatus = async (
    trackingId: string,
    env: "production" = "production"
  ) => {
    if (!trackingId) return;
    try {
      const res = await api.hepsiburadaV3CheckCatalogStatus(env, trackingId);
      setCatalogTaskStatus(res);
      toast.info("Katalog aktarım durumu sorgulandı.");
    } catch (err: any) {
      toast.error("Durum sorgulama hatası: " + (err?.message || err));
    }
  };

  const handleSendSingleCatalogProduct = async (
    env: "production" = "production"
  ) => {
    setCatalogSending(true);
    try {
      const catId = selectedCategoryId ? Number(selectedCategoryId) : 26012174;
      const currentAttrs = await ensureCategoryAttributes(catId, env);

      const dynamicAttributes: Record<string, any> = {
        "Garanti Süresi (Ay)": "24",
        Renk: "Siyah",
      };

      currentAttrs.forEach((attr: any) => {
        const attrName = attr.name || attr.attributeName || attr.id;
        if (attrName) {
          if (attr.values && attr.values.length > 0) {
            const val = attr.values[0];
            dynamicAttributes[attrName] =
              val.value || val.name || (typeof val === "string" ? val : "Standart");
          } else if (
            attr.type === "number" ||
            attr.type === "numeric" ||
            attr.type === "integer"
          ) {
            dynamicAttributes[attrName] = 1;
          } else {
            dynamicAttributes[attrName] = "Standart";
          }
        }
      });

      const testBarcode = useUniqueBarcode
        ? `868000${Math.floor(1000000 + Math.random() * 9000000)}`
        : customSku2.merchantSku || "8660743368267";
      const testSku = useUniqueBarcode
        ? `SKU-${testBarcode}`
        : customSku2.merchantSku || "8660743368267";

      const payload = [
        {
          categoryId: catId,
          merchantItemCode: testSku,
          name: customSku2.name || "LookPrice Test Ürünü",
          brand: "LookPrice",
          barcode: testBarcode,
          price: Number(customSku2.price) || 349,
          stock: Number(customSku2.stock) || 45,
          images: [
            {
              url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60",
            },
          ],
          description:
            "<p>LookPrice Hepsiburada Entegratör Entegrasyonu Tekil Test Ürünüdür.</p>",
          attributes: dynamicAttributes,
        },
      ];

      const res = await api.hepsiburadaV3ImportCatalog(env, payload);
      if (res?.error) {
        toast.error(`Katalog Hatası: ${res.error}`, { duration: 8000 });
        return;
      }
      if (res?.trackingId) {
        setCatalogTrackingId(res.trackingId);
        toast.success(
          `Tekil ürün kataloğa iletildi (Barkod: ${testBarcode}). Tracking ID: ${res.trackingId}`
        );
        setTimeout(() => {
          handleCheckCatalogStatus(res.trackingId, env);
        }, 3500);
      } else {
        toast.success(res?.message || "Ürün kataloğa iletildi.");
      }
    } catch (err: any) {
      toast.error("Katalog gönderim hatası: " + (err?.message || err), {
        duration: 8000,
      });
    } finally {
      setCatalogSending(false);
    }
  };

  const handleSendVariantCatalogProducts = async (
    env: "production" = "production"
  ) => {
    setCatalogSending(true);
    try {
      const catId = selectedCategoryId ? Number(selectedCategoryId) : 26012174;
      const currentAttrs = await ensureCategoryAttributes(catId, env);

      const variantGroupId = `VAR-GRP-${Date.now().toString().slice(-6)}`;
      const baseBarcode1 = useUniqueBarcode
        ? `868000${Math.floor(1000000 + Math.random() * 9000000)}`
        : customSku1.merchantSku || "8681892240266";
      const baseBarcode2 = useUniqueBarcode
        ? `868000${Math.floor(1000000 + Math.random() * 9000000)}`
        : "8681892240267";

      const baseAttrs: Record<string, any> = {
        "Garanti Süresi (Ay)": "24",
        Materyal: "Deri / Kumaş",
      };

      currentAttrs.forEach((attr: any) => {
        const attrName = attr.name || attr.attributeName || attr.id;
        if (attrName && attrName !== "Renk") {
          if (attr.values && attr.values.length > 0) {
            const val = attr.values[0];
            baseAttrs[attrName] =
              val.value || val.name || (typeof val === "string" ? val : "Standart");
          } else if (
            attr.type === "number" ||
            attr.type === "numeric" ||
            attr.type === "integer"
          ) {
            baseAttrs[attrName] = 1;
          } else {
            baseAttrs[attrName] = "Standart";
          }
        }
      });

      const payload = [
        {
          categoryId: catId,
          variantGroupID: variantGroupId,
          merchantItemCode: `SKU-${baseBarcode1}`,
          name: `${customSku1.name || "LookPrice Test Ürünü"} - Siyah`,
          brand: "LookPrice",
          barcode: baseBarcode1,
          price: Number(customSku1.price) || 1850,
          stock: Number(customSku1.stock) || 15,
          images: [
            {
              url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=60",
            },
          ],
          description: "<p>LookPrice Hepsiburada Test Ürünü - Siyah Varyantı.</p>",
          attributes: { ...baseAttrs, Renk: "Siyah" },
        },
        {
          categoryId: catId,
          variantGroupID: variantGroupId,
          merchantItemCode: `SKU-${baseBarcode2}`,
          name: `${customSku1.name || "LookPrice Test Ürünü"} - Gri`,
          brand: "LookPrice",
          barcode: baseBarcode2,
          price: Number(customSku1.price) || 1850,
          stock: 10,
          images: [
            {
              url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=60",
            },
          ],
          description: "<p>LookPrice Hepsiburada Test Ürünü - Gri Varyantı.</p>",
          attributes: { ...baseAttrs, Renk: "Gri" },
        },
      ];

      const res = await api.hepsiburadaV3ImportCatalog(env, payload);
      if (res?.error) {
        toast.error(`Katalog Hatası: ${res.error}`, { duration: 8000 });
        return;
      }
      if (res?.trackingId) {
        setCatalogTrackingId(res.trackingId);
        toast.success(
          `Varyantlı ürün grubu (${variantGroupId}) kataloğa iletildi. Tracking ID: ${res.trackingId}`
        );
        setTimeout(() => {
          handleCheckCatalogStatus(res.trackingId, env);
        }, 3500);
      } else {
        toast.success(res?.message || "Varyantlı ürünler kataloğa iletildi.");
      }
    } catch (err: any) {
      toast.error("Varyantlı ürün gönderim hatası: " + (err?.message || err), {
        duration: 8000,
      });
    } finally {
      setCatalogSending(false);
    }
  };

  const handleSendSpecificProduct = async (
    productData: TestSkuConfig,
    env: "production" = "production"
  ) => {
    try {
      const payload = [
        {
          MerchantSku: productData.merchantSku,
          HepsiburadaSku: productData.hepsiburadaSku,
          Price: Number(productData.price),
          AvailableStock: Number(productData.stock),
          DispatchTime: Number(productData.dispatchTime || 1),
          MaximumPurchasableQuantity: 10,
        },
      ];

      const res = await api.hepsiburadaV3ImportListings(env, payload);
      if (res?.error) {
        toast.error(`Hata: ${res.error}`);
        return;
      }
      if (res?.trackingId) {
        setListingTrackingId(res.trackingId);
        toast.success(
          `'${productData.merchantSku}' güncellendi. Tracking ID: ${res.trackingId}`
        );
      } else if (res?.success) {
        toast.success(res.message || "İşlem başarıyla iletildi.");
      }
    } catch (err: any) {
      toast.error("İstek hatası: " + (err?.message || err));
    }
  };

  const handleSendBothProducts = async (env: "production" = "production") => {
    try {
      const payload = [customSku1, customSku2].map((item) => ({
        MerchantSku: item.merchantSku,
        HepsiburadaSku: item.hepsiburadaSku,
        Price: Number(item.price),
        AvailableStock: Number(item.stock),
        DispatchTime: Number(item.dispatchTime || 1),
        MaximumPurchasableQuantity: 10,
      }));

      const res = await api.hepsiburadaV3ImportListings(env, payload);
      if (res?.error) {
        toast.error(`Hata: ${res.error}`);
        return;
      }
      if (res?.trackingId) {
        setListingTrackingId(res.trackingId);
        toast.success(
          `2 adet test ürünü Hepsiburada kuyruğuna iletildi. Tracking ID: ${res.trackingId}`
        );
      } else if (res?.success) {
        toast.success(res.message || "İşlem başarıyla iletildi.");
      }
    } catch (err: any) {
      toast.error("İstek hatası: " + (err?.message || err));
    }
  };

  const checkListingStatus = async (env: "production", id: string) => {
    try {
      const res = await api.hepsiburadaV3CheckTaskStatus(env, id);
      if (res?.error) {
        toast.error(`Durum sorgulanamadı: ${res.error}`);
        return;
      }
      setListingTaskStatus(res);
      toast.info("Envanter durumu sorgulandı.");
    } catch (err: any) {
      toast.error("Durum sorgulama hatası: " + (err?.message || err));
    }
  };

  const handleFetchLiveOrders = async (env: "production") => {
    setFetchingOrders(true);
    setOrdersResult(null);
    try {
      const res = await api.hepsiburadaV3FetchOrders(env, { limit: 10 });
      if (res?.error) {
        toast.error(`OMS Hatası: ${res.error}`);
        return;
      }
      setOrdersResult(res);
      const count =
        res?.total ?? (Array.isArray(res?.orders) ? res.orders.length : 0);
      toast.success(
        `Hepsiburada OMS (${env.toUpperCase()}) bağlantısı başarılı. ${count} sipariş/paket bulundu.`
      );
    } catch (err: any) {
      toast.error("Sipariş sorgulama hatası: " + (err?.message || err));
    } finally {
      setFetchingOrders(false);
    }
  };

  const handleSimulateTestOrder = async () => {
    setSimulatingOrder(true);
    try {
      const res = await api.hepsiburadaV3SimulateOrder({
        env: "production",
        customerName: "Serkan Erdekli (Hepsiburada SIT Test)",
        customerEmail: "serkanerdekli@gmail.com",
        customerPhone: "+90 548 888 1234",
        sku: customSku1.merchantSku,
        productName: customSku1.name,
        price: customSku1.price,
        quantity: 1,
      });
      if (res?.error) {
        toast.error(`Simülasyon Hatası: ${res.error}`);
        return;
      }
      setSimulatedOrderResult(res);
      toast.success(
        `Hepsiburada Test Siparişi (#${res.testOrderId}) oluşturuldu ve sisteme işlendi!`
      );
    } catch (err: any) {
      toast.error("Simülasyon hatası: " + (err?.message || err));
    } finally {
      setSimulatingOrder(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConfig.client_id || !editingConfig.client_secret) {
      toast.error(
        "Lütfen Merchant ID ve Secret Key / API Şifresi alanlarını doldurun."
      );
      return;
    }
    try {
      await api.saveIntegratorConfig(editingConfig);
      toast.success("Konfigürasyon kaydedildi");
      setEditingConfig(null);
      fetchConfigs();
    } catch {
      toast.error("Kaydetme başarısız");
    }
  };

  return {
    activeSubTab,
    setActiveSubTab,
    configs,
    loading,
    editingConfig,
    setEditingConfig,
    listingTrackingId,
    listingTaskStatus,
    catalogTrackingId,
    catalogTaskStatus,
    fetchingCategories,
    categories,
    selectedCategoryId,
    setSelectedCategoryId,
    categoryAttributes,
    fetchingAttributes,
    catalogSending,
    useUniqueBarcode,
    setUseUniqueBarcode,
    customSku1,
    setCustomSku1,
    customSku2,
    setCustomSku2,
    fetchingOrders,
    ordersResult,
    simulatingOrder,
    simulatedOrderResult,
    handleFetchCategories,
    handleFetchAttributes,
    handleSendSingleCatalogProduct,
    handleSendVariantCatalogProducts,
    handleCheckCatalogStatus,
    handleSendSpecificProduct,
    handleSendBothProducts,
    checkListingStatus,
    handleFetchLiveOrders,
    handleSimulateTestOrder,
    handleSaveConfig,
  };
}
