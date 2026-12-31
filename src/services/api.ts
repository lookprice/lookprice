
const getToken = (url: string) => {
  if (url.includes('/api/public/') && !url.includes('/api/public/fix-db')) {
    return localStorage.getItem("customerToken");
  }
  return localStorage.getItem("token");
};

const notifyIfSessionExpired = (url: string, status: number, data: any) => {
  if (status !== 401 || typeof window === "undefined") return;
  const isCoreAuthRoute =
    url.includes("/api/auth/me") ||
    url.includes("/api/admin/") ||
    url.includes("/api/google-drive/superadmin-status");
  if (!isCoreAuthRoute) return;
  const errCode = String(data?.error || "").trim();
  if (errCode !== "Invalid token" && errCode !== "Unauthorized") return;
  if (!localStorage.getItem("token")) return;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("lookprice-auth-changed"));
};

// --- API Helper ---
const handleResponse = async (res: Response, url = "") => {
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    const data = await res.json();
    if (!res.ok && !data.error) {
      data.error = `Sunucu hatası (${res.status})`;
    }
    notifyIfSessionExpired(url, res.status, data);
    return data;
  }
  const text = await res.text();
  if (res.ok) {
    try {
      return JSON.parse(text);
    } catch {
      return { success: true, text };
    }
  }
  console.warn("Non-JSON response received:", text);
  const fallback = { error: text || `Sunucu yanıtı (${res.status})` };
  notifyIfSessionExpired(url, res.status, fallback);
  return fallback;
};

export const api = {
  async get(url: string) {
    try {
      const token = getToken(url);
      const isPublic = url.includes('/api/public/');
      const isLiveMenuOrCatalog =
        url.includes('/api/public/digital-menu/') ||
        /\/api\/public\/store\/[^/?]+\/products(?:\?|$)/.test(url);
      const separator = url.includes('?') ? '&' : '?';
      // Bypass browser HTTP cache for authenticated endpoints and live digital menu/catalog feeds
      const shouldBypassCache = !isPublic || isLiveMenuOrCatalog;
      const finalUrl = shouldBypassCache ? `${url}${separator}_t=${Date.now()}` : url;
      const res = await fetch(finalUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        ...(shouldBypassCache ? { cache: 'no-store' } : {}),
      });
      return await handleResponse(res, url);
    } catch (err: any) {
      console.warn(`API GET (${url}) failed:`, err?.message || err);
      return { error: err?.message || "Network error" };
    }
  },
  async post(url: string, body: any) {
    try {
      const token = getToken(url);
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      return await handleResponse(res, url);
    } catch (err: any) {
      console.warn(`API POST (${url}) failed:`, err?.message || err);
      return { error: err?.message || "Network error" };
    }
  },
  async put(url: string, body: any) {
    try {
      const token = getToken(url);
      const res = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      return await handleResponse(res, url);
    } catch (err: any) {
      console.warn(`API PUT (${url}) failed:`, err?.message || err);
      return { error: err?.message || "Network error" };
    }
  },
  async patch(url: string, body: any) {
    try {
      const token = getToken(url);
      const res = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      return await handleResponse(res, url);
    } catch (err: any) {
      console.warn(`API PATCH (${url}) failed:`, err?.message || err);
      return { error: err?.message || "Network error" };
    }
  },
  async delete(url: string) {
    try {
      const token = getToken(url);
      const res = await fetch(url, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return await handleResponse(res, url);
    } catch (err: any) {
      console.warn(`API DELETE (${url}) failed:`, err?.message || err);
      return { error: err?.message || "Network error" };
    }
  },
  async download(url: string, filename: string) {
    const token = getToken(url);
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  },
  async upload(url: string, formData: FormData) {
    const token = getToken(url);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    return handleResponse(res);
  },

  // SEO Methods
  getSEOPage: (id: string) => api.get(`/api/store/seo/${id}`),
  addSEOPage: (data: any, storeId?: number) => api.post(`/api/store/seo${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateSEOPage: (id: string, data: any, storeId?: number) => api.put(`/api/store/seo/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteSEOPage: (id: string, storeId?: number) => api.delete(`/api/store/seo/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getSEOPages: (storeId?: number) => api.get(`/api/store/seo${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  
  // Store Methods
  getProducts: (search = "", storeId?: number, includeBranches = false, sellableOnly = false, limit?: number, category?: string, subCategory?: string) => {
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (storeId !== undefined && storeId !== null) params.append("storeId", storeId.toString());
    if (includeBranches) params.append("includeBranches", "true");
    if (sellableOnly) params.append("sellableOnly", "true");
    if (limit !== undefined && limit !== null) params.append("limit", limit.toString());
    if (category) params.append("category", category);
    if (subCategory) params.append("subCategory", subCategory);
    const queryString = params.toString();
    const url = `/api/store/products${queryString ? `?${queryString}` : ""}`;
    return api.get(url);
  },
  getProductCategories: (storeId?: number) => api.get(`/api/store/products/categories${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getCategoryStudio: (storeId?: number) => api.get(`/api/store/products/categories/studio${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  saveCategoryTree: (categories: any[], storeId?: number) => api.post(`/api/store/products/categories/save-tree${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { categories }),
  renameCategory: (data: { oldCategory: string; newCategory?: string; oldSubCategory?: string; newSubCategory?: string }, storeId?: number) => api.post(`/api/store/products/categories/rename${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  moveCategoryNode: (data: { action: 'move_sub' | 'promote_sub' | 'demote_main'; sourceCategory: string; subCategory?: string; targetCategory?: string; newName?: string }, storeId?: number) => api.post(`/api/store/products/categories/move-node${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  mergeCategories: (data: { sourceCategory: string; sourceSubCategory?: string; targetCategory: string; targetSubCategory?: string }, storeId?: number) => api.post(`/api/store/products/categories/merge${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteCategoryNode: (data: { category: string; subCategory?: string; mode: 'clear' | 'migrate' | 'hide_products'; targetCategory?: string; targetSubCategory?: string }, storeId?: number) => api.post(`/api/store/products/categories/delete${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  bulkCategoryWebSale: (data: { category?: string; subCategory?: string; includeUncategorized?: boolean; is_web_sale: boolean }, storeId?: number) => api.post(`/api/store/products/categories/bulk-web-sale${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  getSectorTaxonomyPackages: () => api.get(`/api/store/products/categories/sector-packages`),
  seedSectorTaxonomy: (packageIds: string[], storeId?: number) => api.post(`/api/store/products/categories/seed-sector-taxonomy${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { packageIds }),
  autoBridgeCategories: (storeId?: number) => api.post(`/api/store/products/categories/auto-bridge${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  syncMasterTaxonomy: () => api.post(`/api/store/products/categories/sync-master-taxonomy`, {}),
  addProduct: (data: any, storeId?: number) => api.post(`/api/store/products${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateProduct: (id: number, data: any, storeId?: number) => api.put(`/api/store/products/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  bulkUpdateWebSale: (ids: number[], is_web_sale: boolean, storeId?: number) => api.post(`/api/store/products/bulk-web-sale${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids, is_web_sale }),
  bulkUpdateDigitalMenu: (ids: number[], is_digital_menu: boolean, storeId?: number) => api.post(`/api/store/products/bulk-digital-menu${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids, is_digital_menu }),
  bulkUpdateProductType: (ids: number[], product_type: string, storeId?: number, updateVisibility = true) => api.post(`/api/store/products/bulk-product-type${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids, product_type, updateVisibility }),
  bulkUpdateCategory: (ids: number[], category: string, sub_category?: string, updateSubCategory = true, storeId?: number) => api.post(`/api/store/products/bulk-category${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids, category, sub_category, updateSubCategory }),
  bulkUpdateTax: (category: string, taxRate: number, storeId?: number, includeBranches?: boolean) => api.put(`/api/store/products/bulk-update-tax${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { category, taxRate, includeBranches }),
  bulkUpdatePrice: (data: any, storeId?: number) => api.put(`/api/store/products/bulk-update-price${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  bulkRecalculatePrice2: (storeId?: number) => api.put(`/api/store/products/bulk-recalculate-price2${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  updateProductStock: (id: number, quantityChange: number, storeId?: number) => api.post(`/api/store/products/${id}/stock${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { quantityChange }),
  toggleBestsellerProduct: (id: number, storeId?: number) => api.put(`/api/store/products/${id}/toggle-bestseller${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  deleteProduct: (id: number, storeId?: number) => api.delete(`/api/store/products/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  deleteBulkProducts: (ids: number[], storeId?: number) => api.post(`/api/store/products/bulk-delete${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids }),
  addBulkProducts: (products: any[], storeId?: number) => api.post(`/api/store/products/bulk-add${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { products }),
  bulkRenameProducts: (renames: { id: number, name: string }[], storeId?: number) => api.put(`/api/store/products/bulk-rename${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { renames }),
  bulkClearProductVariants: (ids: number[], storeId?: number) => api.post(`/api/store/products/bulk-clear-variants${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ids }),
  getProductRecipe: (id: number, storeId?: number) => api.get(`/api/store/products/${id}/recipe${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  saveProductRecipe: (id: number, items: any[], storeId?: number) => api.post(`/api/store/products/${id}/recipe${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { items }),
  reformatProductNames: (storeId?: number) => api.post(`/api/store/ai/reformat-product-names${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  bulkEnrichBooks: (storeId?: number) => api.post(`/api/store/products/bulk-enrich-books${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  lookupBarcode: (barcode: string, storeId?: number) => api.get(`/api/store/products/lookup-barcode?barcode=${encodeURIComponent(barcode)}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  syncProductNamesFromInvoices: (storeId?: number) => api.post(`/api/store/products/sync-names${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { storeId }),
  getDuplicateCandidates: (storeId?: number) => api.get(`/api/store/products/duplicate-candidates${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  mergeProducts: (sourceId: number, targetId: number, storeId?: number) => api.post(`/api/store/products/merge${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { sourceId, targetId }),
  autoMergeDuplicates: (storeId?: number) => api.post(`/api/store/products/auto-merge-duplicates${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  getEanEnrichmentCandidates: (storeId?: number) => api.get(`/api/store/products/ean-enrichment-candidates${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  applyEanEnrichment: (productId: number, newEan: string, storeId?: number) => api.post(`/api/store/products/apply-ean-enrichment${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { productId, newEan }),
  autoApplyEanEnrichment: (storeId?: number) => api.post(`/api/store/products/auto-apply-ean-enrichment${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  deleteAllProducts: (storeId?: number) => api.delete(`/api/store/products/all${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  autoFindImage: (data: { productIds?: number[], allMissing?: boolean, id?: number }, storeId?: number, includeBranches?: boolean) => api.post(`/api/store/products/auto-image${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ...data, includeBranches }),
  importProducts: (formData: FormData, storeId?: number) => api.upload(`/api/store/import${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, formData),
  
  getDriverDocuments: (id: number) => api.get(`/api/fleet/drivers/${id}/documents`),
  getDriverAssignments: (id: number) => api.get(`/api/fleet/drivers/${id}/assignments`),
  
  getAnalytics: (storeId?: number, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.append("storeId", storeId.toString());
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    const queryString = params.toString();
    return api.get(`/api/store/analytics${queryString ? `?${queryString}` : ""}`);
  },
  getAuditLogs: (storeId?: number) => api.get(`/api/store/audit-logs${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getBranding: (storeId?: number, slug?: string) => api.get(`/api/store/info${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : (slug ? `?slug=${slug}` : "")}`),
  updateBranding: (data: any, storeId?: number) => api.post(`/api/store/branding${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  syncTcmbRates: (storeId?: number) => api.post(`/api/store/sync-tcmb${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  verifyDomain: (domain: string) => api.post("/api/store/verify-domain", { domain }),
  addCustomDomain: (domain: string, storeId?: number, config?: any) => api.post(`/api/store/domain${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { domain, ...config }),
  saveCustomDomainManual: (domain: string, storeId?: number) => api.post(`/api/store/domain/manual${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { domain }),
  getCustomDomainStatus: (storeId?: number) => api.get(`/api/store/domain${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  
  getQuotations: (search = "", status = "all", storeId?: number) => api.get(`/api/store/quotations?search=${search}&status=${status}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  getQuotation: (id: number, storeId?: number) => api.get(`/api/store/quotations/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addQuotation: (data: any, storeId?: number) => api.post(`/api/store/quotations${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  approveQuotation: (id: number, data: any = {}, storeId?: number) => api.post(`/api/store/quotations/${id}/approve${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  cancelQuotation: (id: number, storeId?: number) => api.post(`/api/store/quotations/${id}/cancel${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  createSale: (data: any) => api.post("/api/public/sales", data), 
  deleteQuotation: (id: number, storeId?: number) => api.delete(`/api/store/quotations/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  updateQuotation: (id: number, data: any, storeId?: number) => api.put(`/api/store/quotations/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),

  getCompanies: (includeZero = false, storeId?: number) => api.get(`/api/store/companies?includeZero=${includeZero}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  getCustomers: (storeId?: number) => api.get(`/api/store/customers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addCustomer: (data: any, storeId?: number) => api.post(`/api/store/customers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateCustomer: (id: number | string, data: any, storeId?: number) => api.put(`/api/store/customers/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  addCompany: (data: any, storeId?: number) => api.post(`/api/store/companies${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateCompany: (id: number | string, data: any, storeId?: number) => api.put(`/api/store/companies/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteCompany: (id: number | string, storeId?: number) => api.delete(`/api/store/companies/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  mergeDuplicateCompanies: (storeId?: number) => api.post(`/api/store/companies/merge-duplicates${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  addCompanyTransaction: (id: number | string, data: any, storeId?: number) => api.post(`/api/store/companies/${id}/transactions${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteCompanyTransaction: (companyId: number | string, id: number | string, storeId?: number) => api.delete(`/api/store/companies/${companyId}/transactions/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getCompanyTransactions: (id: number | string, start = "", end = "", storeId?: number) => api.get(`/api/store/companies/${id}/transactions?startDate=${start}&endDate=${end}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  exportCompanyTransactionsPDF: async (id: number | string, start = "", end = "", storeId?: number) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/store/companies/${id}/transactions/pdf?startDate=${start}&endDate=${end}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("PDF export failed");
    return res.blob();
  },

  getSales: (status = "all", start = "", end = "", storeId?: number) => api.get(`/api/store/sales?status=${status}&startDate=${start}&endDate=${end}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  exportSales: (start = "", end = "", storeId?: number, lang = 'tr') => {
    const params = new URLSearchParams();
    if (start) params.append("startDate", start);
    if (end) params.append("endDate", end);
    if (storeId !== undefined && storeId !== null) params.append("storeId", storeId.toString());
    params.append("lang", lang);
    const url = `/api/store/sales/export?${params.toString()}`;
    return api.download(url, `Satis_Raporu_${start || 'tum'}_${end || 'tum'}.xlsx`);
  },
  createPosSale: (data: any, storeId?: number) => api.post(`/api/store/pos/sale${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  createPublicPosSale: (data: any, storeId?: number) => api.post(`/api/public/pos/sale${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updatePendingSale: (id: number, data: any, storeId?: number) => api.post(`/api/store/sales/${id}/update-pending${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  completeSale: (id: number, data: any, storeId?: number) => api.post(`/api/store/sales/${id}/complete${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  shipSale: (id: number, data: { carrier: string, trackingNumber: string }, storeId?: number) => api.post(`/api/store/sales/${id}/ship${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  prepareSale: (id: number, storeId?: number) => api.post(`/api/store/sales/${id}/prepare${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  updateSaleStatus: (id: number, data: { status: string; carrier?: string; trackingNumber?: string; reason?: string }, storeId?: number) => api.post(`/api/store/sales/${id}/status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deliverSale: (id: number, storeId?: number) => api.post(`/api/store/sales/${id}/deliver${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  confirmBankTransferSale: (id: number, data: { bankAccountId?: number | null }, storeId?: number) => api.post(`/api/store/sales/${id}/confirm-bank-transfer${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  rejectBankTransferReceipt: (id: number, data: { reason?: string }, storeId?: number) => api.post(`/api/store/sales/${id}/reject-bank-receipt${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  cancelSale: (id: number, data: { reason: string }, storeId?: number) => api.post(`/api/store/sales/${id}/cancel${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  createSaleInvoice: (id: number, storeId?: number) => api.post(`/api/store/sales/${id}/create-invoice${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  deleteSale: (id: number, storeId?: number) => api.delete(`/api/store/sales/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getDailySalesReport: (start = "", end = "", storeId?: number) => api.get(`/api/store/reports/daily-sales?startDate=${start}&endDate=${end}${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  getPosDailyReport: (dateOrStart = "", storeId?: number, endDate?: string) => {
    let url = `/api/store/reports/pos-daily?`;
    if (dateOrStart && endDate) {
      url += `startDate=${dateOrStart}&endDate=${endDate}`;
    } else if (dateOrStart) {
      url += `date=${dateOrStart}`;
    }
    if (storeId !== undefined && storeId !== null) {
      url += `&storeId=${storeId}`;
    }
    return api.get(url);
  },
  
  getSalesInvoices: (storeId?: number, search?: string, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (search) params.set("search", search);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const qs = params.toString();
    return api.get(`/api/store/sales-invoices${qs ? `?${qs}` : ""}`);
  },
  getSalesInvoice: (id: number, storeId?: number) => api.get(`/api/store/sales-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  
  // Real Estate Methods
  getProperties: (storeId?: number) => api.get(`/api/real-estate/properties${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addProperty: (data: any) => api.post(`/api/real-estate/properties`, data),
  updateProperty: (id: number, data: any) => api.put(`/api/real-estate/properties/${id}`, data),
  deleteProperty: (id: number, storeId?: number) => api.delete(`/api/real-estate/properties/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  transferPropertyAuthority: (id: number, data: { authorized_branch_id: number; responsible_consultant_id: number }) => api.post(`/api/real-estate/properties/${id}/transfer-authority`, data),
  analyzePortfolio: (storeId?: number) => api.post(`/api/real-estate/properties/analyze${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  createTask: (data: { property_id?: number; task_type: string; description: string; due_date?: string }, storeId?: number) => api.post(`/api/real-estate/properties/tasks${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  getTasks: (storeId?: number) => api.get(`/api/real-estate/properties/tasks${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  completeTask: (id: number, storeId?: number, data: any = {}) => api.patch(`/api/real-estate/properties/tasks/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ...data, is_completed: true }),
  updateTask: (id: number, data: any, storeId?: number) => api.put(`/api/real-estate/properties/tasks/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  getPropertyAuditLog: (id: number, storeId?: number) => api.get(`/api/real-estate/properties/${id}/audit-log${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  publishRadarNews: (data: any, storeId?: number) => api.post(`/api/real-estate/radar-news/publish${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  getRadarNews: (storeId?: number) => api.get(`/api/real-estate/radar-news${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  deleteRadarNews: (storeId?: number) => api.delete(`/api/real-estate/radar-news${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),  getPublicRadarNews: (slug: string) => api.get(`/api/public/stores/${slug}/radar-news?t=${Date.now()}`),
  getPublicEnrakipsizRadarNews: () => api.get(`/api/public/enrakipsiz/radar-news?t=${Date.now()}`),
  getContacts: (storeId?: number) => api.get(`/api/real-estate/contacts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ''}`),
  getRealEstateContacts: (type?: 'owner' | 'investor', storeId?: number) => api.get(`/api/real-estate/contacts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}${type ? `&type=${type}` : ''}` : (type ? `?type=${type}` : '')}`),
  addRealEstateContact: (data: any, storeId?: number) => api.post(`/api/real-estate/contacts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateRealEstateContact: (id: string, data: any, storeId?: number) => api.put(`/api/real-estate/contacts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteRealEstateContact: (id: string, storeId?: number) => api.delete(`/api/real-estate/contacts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getPortfolioTransactions: (storeId?: number, filters?: { startDate?: string; endDate?: string; currency?: string; type?: string; category?: string; expenseCenter?: string }) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (filters?.startDate) params.set("startDate", filters.startDate);
    if (filters?.endDate) params.set("endDate", filters.endDate);
    if (filters?.currency && filters.currency !== "all") params.set("currency", filters.currency);
    if (filters?.type && filters.type !== "all") params.set("type", filters.type);
    if (filters?.category && filters.category !== "all") params.set("category", filters.category);
    if (filters?.expenseCenter && filters.expenseCenter !== "all") params.set("expense_center", filters.expenseCenter);
    const qs = params.toString();
    return api.get(`/api/real-estate/transactions${qs ? `?${qs}` : ""}`);
  },
  addPortfolioTransaction: (data: any, storeId?: number) => api.post(`/api/real-estate/transactions${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updatePortfolioTransaction: (id: number, data: any, storeId?: number) => api.put(`/api/real-estate/transactions/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deletePortfolioTransaction: (id: number, storeId?: number) => api.delete(`/api/real-estate/transactions/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getFinancialAccounts: (storeId?: number) => api.get(`/api/real-estate/financial-accounts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addFinancialAccount: (data: any, storeId?: number) => api.post(`/api/real-estate/financial-accounts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateFinancialAccount: (id: number, data: any, storeId?: number) => api.put(`/api/real-estate/financial-accounts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteFinancialAccount: (id: number, storeId?: number) => api.delete(`/api/real-estate/financial-accounts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getFinancialAccountStatement: (params: { accountId?: number; cashCurrency?: string; startDate?: string; endDate?: string }, storeId?: number) => {
    const qs = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) qs.set("storeId", String(storeId));
    if (params.accountId) qs.set("accountId", String(params.accountId));
    if (params.cashCurrency) qs.set("cashCurrency", params.cashCurrency);
    if (params.startDate) qs.set("startDate", params.startDate);
    if (params.endDate) qs.set("endDate", params.endDate);
    return api.get(`/api/real-estate/financial-accounts/statement?${qs.toString()}`);
  },
  syncMarketplaceVaults: (storeId?: number) =>
    api.post(`/api/real-estate/financial-accounts/sync-marketplaces${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  transferFinancialAccounts: (data: {
    from_account_id?: number | null;
    from_cash_currency?: string | null;
    to_account_id?: number | null;
    to_cash_currency?: string | null;
    amount: number;
    currency?: string;
    date?: string;
    title?: string;
    reference_no?: string;
    description?: string;
  }, storeId?: number) =>
    api.post(`/api/real-estate/financial-accounts/transfer${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  getChecksNotes: (filters?: { direction?: string; status?: string; instrument_type?: string; startDate?: string; endDate?: string; search?: string }, storeId?: number) => {
    const qs = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) qs.set("storeId", String(storeId));
    if (filters?.direction && filters.direction !== 'all') qs.set("direction", filters.direction);
    if (filters?.status && filters.status !== 'all') qs.set("status", filters.status);
    if (filters?.instrument_type && filters.instrument_type !== 'all') qs.set("instrument_type", filters.instrument_type);
    if (filters?.startDate) qs.set("startDate", filters.startDate);
    if (filters?.endDate) qs.set("endDate", filters.endDate);
    if (filters?.search) qs.set("search", filters.search);
    const queryStr = qs.toString();
    return api.get(`/api/real-estate/checks-notes${queryStr ? `?${queryStr}` : ""}`);
  },
  addCheckNote: (data: any, storeId?: number) => api.post(`/api/real-estate/checks-notes${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateCheckNote: (id: number, data: any, storeId?: number) => api.put(`/api/real-estate/checks-notes/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateCheckNoteStatus: (id: number, data: any, storeId?: number) => api.patch(`/api/real-estate/checks-notes/${id}/status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteCheckNote: (id: number, storeId?: number) => api.delete(`/api/real-estate/checks-notes/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getAcquisitionLeads: (source: string = "101evler", filter: string = "individual", keywords?: string) => api.post(`/api/real-estate/acquisition-radar`, { source, filter, keywords }),
  getSalesInvoiceHtml: (id: number, storeId?: number) => api.get(`/api/einvoice/${id}/html?type=sales${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  addSalesInvoice: (data: any, storeId?: number) => api.post(`/api/store/sales-invoices${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateSalesInvoice: (id: number, data: any, storeId?: number) => api.put(`/api/store/sales-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteSalesInvoice: (id: number, storeId?: number) => api.delete(`/api/store/sales-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getPurchaseInvoices: (storeId?: number, search?: string, startDate?: string, endDate?: string) => {
    let url = `/api/store/purchase-invoices?`;
    if (storeId !== undefined && storeId !== null) url += `storeId=${storeId}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    return api.get(url);
  },
  getPurchaseInvoice: (id: number, storeId?: number) => api.get(`/api/store/purchase-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getPurchaseInvoiceHtml: (id: number, storeId?: number) => api.get(`/api/einvoice/${id}/html?type=purchase${(storeId !== undefined && storeId !== null) ? `&storeId=${storeId}` : ""}`),
  addPurchaseInvoice: (data: any, storeId?: number) => api.post(`/api/store/purchase-invoices${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updatePurchaseInvoice: (id: number, data: any, storeId?: number) => api.put(`/api/store/purchase-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deletePurchaseInvoice: (id: number, storeId?: number) => api.delete(`/api/store/purchase-invoices/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  cancelPurchaseInvoice: (id: number, reason?: string, storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/cancel${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { reason }),
  updatePurchaseInvoiceTicariStatus: (id: number, status: 'APPROVED' | 'REJECTED', storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { status }),
  markPurchaseInvoiceRead: (id: number, storeId?: number) => api.patch(`/api/store/purchase-invoices/${id}/read${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  updatePurchaseInvoicePaymentStatus: (
    id: number,
    statusOrData: 'paid' | 'unpaid' | {
      status: 'paid' | 'unpaid';
      payment_method?: string;
      financial_account_id?: number | null;
      financial_account_name?: string | null;
      check_note_no?: string | null;
      check_due_date?: string | null;
      check_instrument_type?: string | null;
      check_bank_name?: string | null;
    },
    storeId?: number
  ) => api.patch(
    `/api/store/purchase-invoices/${id}/payment-status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`,
    typeof statusOrData === 'string' ? { status: statusOrData } : statusOrData
  ),
  convertPurchaseInvoiceToStock: (id: number, storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/convert-to-stock${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  convertPurchaseInvoiceToExpense: (id: number, data?: { expense_category?: string; expense_center?: string }, storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/convert-to-expense${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data || {}),
  autoRepairPurchaseExpenses: (storeId?: number) => api.post(`/api/store/purchase-invoices/auto-repair-expenses${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  updatePurchaseInvoiceItem: (itemId: number, data: { product_id?: number | null; barcode?: string | null; product_code?: string | null; adjust_stock?: boolean }, storeId?: number) => api.put(`/api/store/purchase-invoices/items/${itemId}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  matchPurchaseInvoiceItemProduct: (invoiceId: number, itemId: number, productId: number | null, storeId?: number) => api.post(`/api/store/purchase-invoices/${invoiceId}/items/${itemId}/match-product${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { product_id: productId }),
  createProductFromPurchaseInvoiceItem: (itemId: number, data: { name?: string; barcode?: string; product_code?: string; price?: number; cost_price?: number }, storeId?: number) => api.post(`/api/store/purchase-invoices/items/${itemId}/create-product${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  reSyncPurchaseInvoiceMatching: (id: number, storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/re-sync-matching${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),
  getExpenseCenters: (storeId?: number) => api.get(`/api/store/purchase-invoices/expense-centers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addExpenseCenter: (data: { name: string; key?: string; keywords?: string; linked_category?: string } | string, storeId?: number) => {
    const payload = typeof data === "string" ? { name: data } : data;
    return api.post(`/api/store/purchase-invoices/expense-centers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, payload);
  },
  updateExpenseCenter: (key: string, data: { name?: string; keywords?: string; linked_category?: string }, storeId?: number) =>
    api.put(`/api/store/purchase-invoices/expense-centers/${encodeURIComponent(key)}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteExpenseCenter: (key: string, storeId?: number) =>
    api.delete(`/api/store/purchase-invoices/expense-centers/${encodeURIComponent(key)}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  autoMatchExpenseCenters: (storeId?: number, overwriteExisting: boolean = false) =>
    api.post(`/api/store/purchase-invoices/expense-centers/auto-match${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { overwriteExisting }),
  approvePurchaseInvoiceOperator: (id: number, data: any, storeId?: number) => api.post(`/api/store/purchase-invoices/${id}/operator-approve${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updatePurchaseItemReserve: (invoiceId: number, itemId: number, data: { reserved_quantity: number; reserved_for: string }, storeId?: number) => api.post(`/api/store/purchase-invoices/${invoiceId}/items/${itemId}/reserve${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  releaseProductReserve: (productId: number, purchaseInvoiceItemId?: number, storeId?: number) => api.post(`/api/store/products/${productId}/release-reserve${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { item_id: purchaseInvoiceItemId, purchase_invoice_item_id: purchaseInvoiceItemId }),
    
  // AI Endpoints
  parseMenuImage: (imageBase64: string, lang: string) => api.post("/api/store/ai/parse-menu-image", { imageBase64, lang }),
  translateStoreProducts: (payload: {
    storeId?: number;
    productId?: number;
    name?: string;
    description?: string;
    category?: string;
    sub_category?: string;
    saveToDb?: boolean;
    onlyUntranslated?: boolean;
    limit?: number;
    productIds?: number[];
  }) => api.post("/api/store/ai/translate-products", payload),
  translateStoreContent: (payload: {
    storeId?: number;
    fields: Record<string, any>;
  }) => api.post("/api/store/ai/translate-store-content", payload),
  
  generateProductDescription: (name: string, category: string, lang: string) => api.post("/api/store/generate-description", { name, category, lang }),
  generateBlog: (topic: string, storeName: string, lang: string) => api.post("/api/store/generate-blog", { topic, storeName, lang }),
  getBlogPosts: (storeId?: number) => api.get(`/api/store/blog-posts${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getBlogPost: (id: number, storeId?: number) => api.get(`/api/blog-posts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addBlogPost: (data: any, storeId?: number) => api.post(`/api/store/blog-posts`, { ...data, storeId }),
  updateBlogPost: (id: number, data: any, storeId?: number) => api.put(`/api/store/blog-posts/${id}`, { ...data, storeId }),
  deleteBlogPost: (id: number, storeId?: number) => api.delete(`/api/store/blog-posts/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getPublicBlogPosts: (slug: string) => api.get(`/api/public/stores/${slug}/blog-posts?t=${Date.now()}`),
  getPublicBlogPost: (slug: string, id: number) => api.get(`/api/public/stores/${slug}/blog-posts/${id}`),

  getUsers: (storeId?: number) => api.get(`/api/store/users${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addUser: (data: any, storeId?: number) => api.post(`/api/store/users${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateUser: (id: number, data: any, storeId?: number) => api.put(`/api/store/users/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  toggleUserStatus: (id: number, isActive: boolean, storeId?: number) => api.patch(`/api/store/users/${id}/toggle-status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { is_active: isActive, storeId }),
  deleteUser: (id: number, storeId?: number) => api.delete(`/api/store/users/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),

  getLeads: () => api.get("/api/admin/leads"),
  deleteLead: (id: number) => api.delete(`/api/admin/leads/${id}`),
  getRegistrationRequests: () => api.get("/api/admin/registration-requests"),
  deleteRegistrationRequest: (id: number) => api.delete(`/api/admin/registration-requests/${id}`),
  approveRegistration: (id: number) => api.post(`/api/admin/registration-requests/${id}/approve`, {}),
  rejectRegistration: (id: number) => api.post(`/api/admin/registration-requests/${id}/reject`, {}),
  getAdminStats: () => api.get("/api/admin/stats"),
  getAdminProfile: () => api.get("/api/admin/profile"),
  updateAdminProfile: (data: any) => api.post("/api/admin/profile", data),
  getGlobalAuditLogs: () => api.get("/api/admin/audit-logs"),
  getSupabaseStatus: (force?: boolean) => api.get(`/api/admin/supabase-status${force ? "?force=1" : ""}`),
  migrateR2Batch: (limit = 20, purgeMigrated = true) =>
    api.post("/api/admin/r2-migrate-batch", { limit, purgeMigrated }),
  cleanBase64Bloat: (limit = 15) =>
    api.post("/api/admin/clean-base64-bloat", { limit }),
  updateLead: (id: number, data: any) => api.put(`/api/admin/leads/${id}`, data),
  getStores: () => api.get("/api/admin/stores"),
  getStoreConfig: (id: number) => api.get(`/api/admin/stores/${id}/config`),
  getStoreInfo: (id: number) => api.get(`/api/admin/stores/${id}/config`),
  updateStoreConfig: (id: number, data: any) => api.put(`/api/admin/stores/${id}/config`, data),
  cloneStoreConfig: (id: number, presetKey: string) => api.post(`/api/admin/stores/${id}/clone-config`, { presetKey }),
  addStore: (data: any) => api.post("/api/admin/stores", data),
  updateStore: (id: number, data: any) => api.put(`/api/admin/stores/${id}`, data),
  toggleStoreHotel: (id: number, enabled?: boolean) => api.post(`/api/admin/stores/${id}/toggle-hotel`, { enabled }),
  toggleStoreBookstore: (id: number, enabled?: boolean) => api.post(`/api/admin/stores/${id}/toggle-bookstore`, { enabled }),
  toggleStorePharmacyPool: (id: number, enabled?: boolean) => api.post(`/api/admin/stores/${id}/toggle-pharmacy-pool`, { enabled }),
  deleteStore: (id: number, password: any) => api.post(`/api/admin/stores/${id}/delete`, { password }),

  // Turkish Pharmacy Pool (SuperAdmin & Isolated shopLP Store)
  getAdminPharmacyProvinces: () => api.get("/api/admin/pharmacy-pool/provinces"),
  getAdminPharmacyPool: (params?: { province?: string; district?: string; search?: string; onlyWithPhone?: boolean; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.province) qs.set("province", params.province);
    if (params?.district) qs.set("district", params.district);
    if (params?.search) qs.set("search", params.search);
    if (params?.onlyWithPhone) qs.set("onlyWithPhone", "true");
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset !== undefined) qs.set("offset", String(params.offset));
    const q = qs.toString();
    return api.get(`/api/admin/pharmacy-pool${q ? `?${q}` : ""}`);
  },
  syncAdminPharmacyProvince: (payload: { province_slug: string; district_slug?: string; enrichDuty?: boolean; enrichOsm?: boolean }) =>
    api.post("/api/admin/pharmacy-pool/sync-province", payload),
  saveAdminPharmacyEntry: (data: any) => api.post("/api/admin/pharmacy-pool", data),
  updateAdminPharmacyEntry: (id: number, data: any) => api.patch(`/api/admin/pharmacy-pool/${id}`, data),
  deleteAdminPharmacyEntry: (id: number) => api.delete(`/api/admin/pharmacy-pool/${id}`),
  importAdminPharmacyPool: (rows: any[]) => api.post("/api/admin/pharmacy-pool/import", { rows }),
  getStorePharmacyProvinces: (storeId?: number) =>
    api.get(`/api/store/pharmacy-pool/provinces${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getStorePharmacyPool: (params?: { storeId?: number; province?: string; district?: string; search?: string; onlyWithPhone?: boolean; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.storeId !== undefined && params?.storeId !== null) qs.set("storeId", String(params.storeId));
    if (params?.province) qs.set("province", params.province);
    if (params?.district) qs.set("district", params.district);
    if (params?.search) qs.set("search", params.search);
    if (params?.onlyWithPhone) qs.set("onlyWithPhone", "true");
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset !== undefined) qs.set("offset", String(params.offset));
    const q = qs.toString();
    return api.get(`/api/store/pharmacy-pool${q ? `?${q}` : ""}`);
  },

  // Enrakipsiz Portal & Ad Management Methods
  getEnrakipsizSettings: () => api.get("/api/admin/enrakipsiz/settings"),
  saveEnrakipsizSettings: (data: any) => api.post("/api/admin/enrakipsiz/settings", data),
  saveEnrakipsizSlide: (data: any) => api.post("/api/admin/enrakipsiz/slides", data),
  deleteEnrakipsizSlide: (id: number) => api.delete(`/api/admin/enrakipsiz/slides/${id}`),
  saveEnrakipsizAd: (data: any) => api.post("/api/admin/enrakipsiz/ads", data),
  deleteEnrakipsizAd: (id: number) => api.delete(`/api/admin/enrakipsiz/ads/${id}`),
  getPublicEnrakipsizPortal: () => api.get("/api/public/enrakipsiz/portal"),
  updateStoreEnrakipsizFeatured: (id: number, data: any) => api.post(`/api/admin/stores/${id}/enrakipsiz-featured`, data),

  // Video Management Methods
  getPublicVideos: (pageType?: string) => api.get(`/api/public/enrakipsiz/videos${pageType ? `?page_type=${pageType}` : ""}`),
  getAdminVideos: () => api.get("/api/admin/enrakipsiz/videos"),
  saveAdminVideo: (data: any) => api.post("/api/admin/enrakipsiz/videos", data),
  deleteAdminVideo: (id: number) => api.delete(`/api/admin/enrakipsiz/videos/${id}`),

  uploadFile: (formData: FormData) => api.upload("/api/upload", formData),
  
  // Supplier APIs
  getSupplierApis: (storeId?: number) => api.get(`/api/store/supplier-apis${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addSupplierApi: (data: any, storeId?: number) => api.post(`/api/store/supplier-apis${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateSupplierApi: (id: number, data: any, storeId?: number) => api.put(`/api/store/supplier-apis/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteSupplierApi: (id: number, storeId?: number) => api.delete(`/api/store/supplier-apis/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),

  // Procurements
  getProcurements: (storeId?: number) => api.get(`/api/store/procurements${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  updateProcurement: (id: number, data: any, storeId?: number) => api.put(`/api/store/procurements/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteProcurement: (id: number, storeId?: number) => api.delete(`/api/store/procurements/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  querySupplierApis: (id: number, storeId?: number) => api.post(`/api/store/procurements/${id}/query${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, {}),

  // Technical Service
  getServiceRecords: (storeId?: number) => api.get(`/api/store/service-records${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getServiceRecord: (id: number, storeId?: number) => api.get(`/api/store/service-records/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addServiceRecord: (data: any, storeId?: number) => api.post(`/api/store/service-records${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateServiceRecord: (id: number, data: any, storeId?: number) => api.put(`/api/store/service-records/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteServiceRecord: (id: number, storeId?: number) => api.delete(`/api/store/service-records/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),

  // Branches & Stock Transfers
  getBranches: (storeId?: number) => api.get(`/api/store/branches${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addBranch: (data: any, storeId?: number) => api.post(`/api/store/branches`, { ...data, storeId }),
  updateBranch: (id: number, data: any, storeId?: number) => api.put(`/api/store/branches/${id}`, { ...data, storeId }),
  deleteBranch: (id: number, storeId?: number) => api.delete(`/api/store/branches/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getBranchStock: (barcode: string, storeId?: number) => api.get(`/api/store/branches/stock/${barcode}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getStockTransfers: (storeId?: number, includeBranches?: boolean) => api.get(`/api/store/stock-transfers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}${includeBranches ? `&includeBranches=true` : ""}`),
  createStockTransfer: (data: any, storeId?: number) => api.post(`/api/store/stock-transfers${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateStockTransferStatus: (id: number, status: string, storeId?: number, lang = 'tr') => api.put(`/api/store/stock-transfers/${id}/status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}&lang=${lang}` : `?lang=${lang}`}`, { status }),
  deleteStockTransfer: (id: number, storeId?: number) => api.delete(`/api/store/stock-transfers/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getNotifications: (storeId?: number) => api.get(`/api/store/notifications${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  getNotificationFeed: (storeId?: number) => api.get(`/api/store/notifications/feed${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  
  // Consultants CRM
  getConsultants: (storeId?: number) => api.get(`/api/store/consultants${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  addConsultant: (data: any, storeId?: number) => api.post(`/api/store/consultants${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateConsultant: (id: number, data: any, storeId?: number) => api.put(`/api/store/consultants/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  deleteConsultant: (id: number, storeId?: number) => api.delete(`/api/store/consultants/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),

  customerLogin: (data: any) => api.post("/api/public/customers/login", data),
  customerRegister: (data: any) => api.post("/api/public/customers/register", data),
  customerSocialAuth: (data: {
    storeId: number;
    provider: 'google' | 'facebook';
    email?: string;
    name?: string;
    surname?: string;
    phone?: string;
    avatar_url?: string;
    social_id?: string;
    credential?: string;
  }) => api.post("/api/public/customers/social-auth", data),
  getCustomerOAuthUrl: (provider: 'google' | 'facebook', storeId: number, opts?: { origin?: string; returnPath?: string; mode?: 'redirect' | 'popup' }) => {
    const params = new URLSearchParams({ storeId: String(storeId) });
    if (opts?.origin) params.set("origin", opts.origin);
    if (opts?.returnPath) params.set("returnPath", opts.returnPath);
    if (opts?.mode) params.set("mode", opts.mode);
    return api.get(`/api/public/customers/oauth/${provider}/url?${params.toString()}`);
  },
  exchangeCustomerOAuthCode: (code: string) =>
    api.post("/api/public/customers/oauth/exchange", { code }),
  getPlatformSocialAuthConfig: () => api.get("/api/admin/platform-social-auth"),
  savePlatformSocialAuthConfig: (data: any) => api.post("/api/admin/platform-social-auth", data),
  getCustomerFavorites: () => api.get("/api/public/customers/favorites"),
  syncCustomerFavorites: (favorites: string[]) => api.post("/api/public/customers/favorites/sync", { favorites }),
  getCustomerProfile: () => api.get("/api/public/customers/profile"),
  updateCustomerProfile: (data: any) => api.put("/api/public/customers/profile", data),
  getCustomerOrders: () => api.get("/api/public/customers/orders"),
  saveCustomerCart: (data: { customerId: number, storeId: number, items: any[] }) => api.post("/api/public/customers/cart/save", data),
  getCustomerCart: (customerId: number) => api.get(`/api/public/customers/cart/${customerId}`),
  login: (data: any) => api.post("/api/auth/login", data),
  getMe: () => api.get("/api/auth/me"),
  demoLogin: (sector: string) => api.post("/api/auth/demo-login", { sector }),
  register: (data: any) => api.post("/api/auth/register", data),
  forgotPassword: (email: string) => api.post("/api/auth/forgot-password", { email }),
  resetPassword: (token: string, newPassword: any) => api.post("/api/auth/reset-password", { token, newPassword }),
  changePassword: (currentPassword: string, newPassword: string) => api.post("/api/auth/change-password", { currentPassword, newPassword }),
  getProfile: () => api.get("/api/user/profile"),
  updateProfile: (data: any) => api.put("/api/user/profile", data),
  getMyOrders: () => api.get("/api/user/orders"),
  requestReturn: (orderId: number, reason: string) => api.post(`/api/user/orders/${orderId}/return`, { reason }),
  
  // Public Methods
  getMarketplaceListings: () => api.get(`/api/public/marketplace/listings`),
  getPublicStoreProducts: (slug: string) => api.get(`/api/public/store/${encodeURIComponent(slug)}/products?t=${Date.now()}`),
  getPublicStore: (slug: string, context?: 'scan' | 'web') =>
    api.get(`/api/public/store/${encodeURIComponent(slug)}?${context ? `context=${context}&` : ''}t=${Date.now()}`),
  getPublicHotelRooms: (storeId: number) => api.get(`/api/public/hotel-rooms?storeId=${storeId}`),
  getProductBySlug: (slug: string, barcode: string) =>
    api.get(`/api/public/scan/${encodeURIComponent(slug)}/${encodeURIComponent(barcode)}`),
  getSaleStatus: (id: number) => api.get(`/api/public/sales/${id}/status`),
  createPublicSale: (data: any) => api.post("/api/public/sales", data),
  uploadPublicSaleReceipt: (saleId: number, data: { storeId: number; customerPhone?: string; customerEmail?: string; paymentReceiptData: string; paymentReceiptName?: string; selectedBankAccountId?: number | null }) =>
    api.post(`/api/public/sales/${saleId}/receipt`, data),
  createGuestSale: (data: any) => api.post("/api/public/guest-sales", data),
  getPublicProductBranchStock: (slug: string, barcode: string) =>
    api.get(`/api/public/store/${encodeURIComponent(slug)}/products/${encodeURIComponent(barcode)}/stock`),
  requestDemo: (data: any) => api.post("/api/public/demo-request", data),
  requestRegistration: (data: any) => api.post("/api/public/register-request", data),
  
  getPublicQuotation: (id: string) => api.get(`/api/public/quotations/${id}`),
  publicQuotationAction: (id: string, action: 'approve' | 'reject', notes?: string, paymentMethod?: string, dueDate?: string) => api.post(`/api/public/quotations/${id}/action`, { action, notes, paymentMethod, dueDate }),

  // Fleet Management Methods
  getVehicles: (storeId?: number) => api.get(`/api/fleet/vehicles${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  createVehicle: (data: any) => api.post("/api/fleet/vehicles", data),
  updateVehicle: (id: number, data: any) => api.put(`/api/fleet/vehicles/${id}`, data),
  deleteVehicle: (id: number) => api.delete(`/api/fleet/vehicles/${id}`),
  getVehicleDocuments: (id: number) => api.get(`/api/fleet/vehicles/${id}/documents`),
  createVehicleDocument: (id: number, data: any) => api.post(`/api/fleet/vehicles/${id}/documents`, data),
  updateVehicleDocument: (id: number, data: any) => api.put(`/api/fleet/vehicle-documents/${id}`, data),
  deleteVehicleDocument: (id: number) => api.delete(`/api/fleet/vehicle-documents/${id}`),
  getVehicleMaintenance: (id: number) => api.get(`/api/fleet/vehicles/${id}/maintenance`),
  createVehicleMaintenance: (id: number, data: any) => api.post(`/api/fleet/vehicles/${id}/maintenance`, data),
  updateVehicleMaintenance: (id: number, data: any) => api.put(`/api/fleet/vehicle-maintenance/${id}`, data),
  deleteVehicleMaintenance: (id: number) => api.delete(`/api/fleet/vehicle-maintenance/${id}`),
  getVehicleAssignments: (id: number) => api.get(`/api/fleet/vehicles/${id}/assignments`),
  createVehicleAssignment: (id: number, data: any) => api.post(`/api/fleet/vehicles/${id}/assignments`, data),
  updateVehicleAssignment: (id: number, data: any) => api.put(`/api/fleet/vehicle-assignments/${id}`, data),
  getVehicleMileage: (id: number) => api.get(`/api/fleet/vehicles/${id}/mileage`),
  createVehicleMileage: (id: number, data: any) => api.post(`/api/fleet/vehicles/${id}/mileage`, data),
  getVehicleIncidents: (id: number) => api.get(`/api/fleet/vehicles/${id}/incidents`),
  createVehicleIncident: (id: number, data: any) => api.post(`/api/fleet/vehicles/${id}/incidents`, data),
  
  // Store-wide Fleet Methods
  getAllFleetDocuments: (storeId?: number) => api.get(`/api/fleet/documents${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  getAllFleetMaintenance: (storeId?: number) => api.get(`/api/fleet/maintenance${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  getAllFleetAssignments: (storeId?: number) => api.get(`/api/fleet/assignments${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  getAllFleetMileage: (storeId?: number) => api.get(`/api/fleet/mileage${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  getAllFleetIncidents: (storeId?: number) => api.get(`/api/fleet/incidents${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  getAllFleetDriverDocuments: (storeId?: number) => api.get(`/api/fleet/driver-documents${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  
  // Driver Methods
  getDrivers: (storeId?: number) => api.get(`/api/fleet/drivers${(storeId !== undefined && storeId !== null) ? `?store_id=${storeId}` : ""}`),
  createDriver: (data: any) => api.post("/api/fleet/drivers", data),
  updateDriver: (id: number, data: any) => api.put(`/api/fleet/drivers/${id}`, data),
  deleteDriver: (id: number) => api.delete(`/api/fleet/drivers/${id}`),
  uploadDriverDocument: (id: number, formData: FormData) => api.upload(`/api/fleet/drivers/${id}/documents`, formData),
  deleteDriverDocument: (id: number) => api.delete(`/api/fleet/driver-documents/${id}`),

  // Amazon Integration
  getAmazonAuthUrl: () => api.get("/api/integrations/amazon/auth-url"),
  getAmazonSettings: (storeId?: number) => api.get(`/api/integrations/amazon/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveAmazonSettings: (data: { appId?: string, clientId: string, clientSecret: string, refreshToken: string, sellerId: string, isSandbox?: boolean, connected?: boolean, categoryMappings?: any, categoryAttributes?: any, categoryMarkups?: any, defaultCommissionRate?: number, defaultFixedFee?: number, storeId?: number }) => api.post("/api/integrations/amazon/settings", data),
  testAmazonConnection: (storeId?: number, data?: any) => api.post("/api/integrations/amazon/test-connection", { storeId, ...data }),
  bulkSyncAmazon: (storeId?: number) => api.post("/api/integrations/amazon/bulk-sync", { storeId }),
  syncAmazonOrders: (storeId?: number) => api.post("/api/integrations/amazon/sync", { storeId }),
  matchAmazonListings: (importMissing: any = false, storeId?: number) => {
    const isImport = typeof importMissing === 'boolean' ? importMissing : false;
    return api.post("/api/integrations/amazon/match-listings", { importMissing: isImport, storeId });
  },
  getAmazonListings: (storeId?: number) => api.get(`/api/integrations/amazon/listings${storeId ? `?storeId=${storeId}` : ""}`),
  disconnectAmazon: (storeId?: number) => api.post("/api/integrations/amazon/disconnect", { storeId }),
  getAmazonCategories: () => api.get("/api/integrations/amazon/categories"),
  getAmazonCategoryAttributes: (categoryId: string | number, categoryName?: string, subCategoryName?: string) => {
    const params = new URLSearchParams();
    if (categoryName) params.set("categoryName", categoryName);
    if (subCategoryName) params.set("subCategoryName", subCategoryName);
    const qs = params.toString();
    return api.get(`/api/integrations/amazon/categories/${categoryId}/attributes${qs ? `?${qs}` : ""}`);
  },

  // N11 Integration
  getN11Settings: (storeId?: number) => api.get(`/api/integrations/n11/settings${storeId ? `?storeId=${storeId}` : ""}`),
  syncN11Orders: (storeId?: number, days?: number) => api.post("/api/integrations/n11/sync", { storeId, days }),
  disconnectN11: (storeId?: number) => api.post("/api/integrations/n11/disconnect", { storeId }),

  // Hepsiburada Integration
  getHepsiburadaSettings: (storeId?: number) => api.get(`/api/integrations/hepsiburada/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveHepsiburadaSettings: (data: { 
    apiKey: string; 
    apiSecret: string; 
    merchantId: string; 
    isTestMode?: boolean;
    userAgent?: string;
    defaultDispatchTime?: number;
    defaultCargoCompany?: string;
    autoSyncOrders?: boolean;
    autoStockSync?: boolean;
    webhookSecret?: string;
    categoryMappings?: any;
    categoryAttributes?: any;
    categoryMarkups?: any;
    defaultCommissionRate?: number;
    defaultFixedFee?: number;
    storeId?: number; 
  }) => api.post("/api/integrations/hepsiburada/settings", data),
  syncHepsiburadaOrders: (storeId?: number, params?: { beginDate?: string; timespan?: number }) => api.post("/api/integrations/hepsiburada/sync", { storeId, ...(params || {}) }),
  matchHepsiburadaListings: (importMissing: any = false, storeId?: number) => {
    const isImport = typeof importMissing === 'boolean' ? importMissing : false;
    return api.post("/api/integrations/hepsiburada/match-listings", { importMissing: isImport, storeId });
  },
  checkHepsiburadaProductStatus: (productId: number, storeId?: number) => api.post("/api/integrations/hepsiburada/check-product-status", { productId, storeId }),
  checkHepsiburadaBulkPendingStatus: (storeId?: number) => api.post("/api/integrations/hepsiburada/check-bulk-pending-status", { storeId }),
  getHepsiburadaListings: (storeId?: number) => api.get(`/api/integrations/hepsiburada/listings${storeId ? `?storeId=${storeId}` : ""}`),
  syncHepsiburadaInventory: (storeId?: number) => api.post("/api/integrations/hepsiburada/sync-inventory", { storeId }),
  getHepsiburadaCategories: (storeId?: number) => api.get(`/api/integrations/hepsiburada/categories${storeId ? `?storeId=${storeId}` : ""}`),
  getHepsiburadaCategoryAttributes: (categoryId: string | number, storeId?: number, categoryName?: string, subCategoryName?: string) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (categoryName) params.set("categoryName", categoryName);
    if (subCategoryName) params.set("subCategoryName", subCategoryName);
    const qs = params.toString();
    return api.get(`/api/integrations/hepsiburada/categories/${categoryId}/attributes${qs ? `?${qs}` : ""}`);
  },
  getHepsiburadaTaskStatus: (taskId: string, storeId?: number) => api.get(`/api/integrations/hepsiburada/task/${taskId}${storeId ? `?storeId=${storeId}` : ""}`),
  sendHepsiburadaInvoice: (orderId: string, data: any, storeId?: number) => api.post(`/api/integrations/hepsiburada/orders/${orderId}/invoice${storeId ? `?storeId=${storeId}` : ""}`, data),
  disconnectHepsiburada: (storeId?: number) => api.post("/api/integrations/hepsiburada/disconnect", { storeId }),

  // Trendyol Integration
  getTrendyolSettings: (storeId?: number) => api.get(`/api/integrations/trendyol/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveTrendyolSettings: (data: { apiKey: string, apiSecret: string, merchantId: string, categoryMappings?: any, categoryAttributes?: any, categoryMarkups?: any, defaultCommissionRate?: number, defaultFixedFee?: number, storeId?: number }) => api.post("/api/integrations/trendyol/settings", data),
  syncTrendyolOrders: (storeId?: number) => api.post("/api/integrations/trendyol/sync", { storeId }),
  disconnectTrendyol: (storeId?: number) => api.post("/api/integrations/trendyol/disconnect", { storeId }),
  getTrendyolCategoryAttributes: (categoryId: string | number, categoryName?: string, subCategoryName?: string) => {
    const params = new URLSearchParams();
    if (categoryName) params.set("categoryName", categoryName);
    if (subCategoryName) params.set("subCategoryName", subCategoryName);
    const qs = params.toString();
    return api.get(`/api/integrations/trendyol/categories/${categoryId}/attributes${qs ? `?${qs}` : ""}`);
  },

  // Pazarama Integration
  getPazaramaSettings: (storeId?: number) => api.get(`/api/integrations/pazarama/settings${storeId ? `?storeId=${storeId}` : ""}`),
  savePazaramaSettings: (data: { 
    apiKey: string, 
    apiSecret: string, 
    merchantId?: string, 
    commissionRate?: number, 
    defaultCommissionRate?: number,
    defaultFixedFee?: number,
    categoryMappings?: any,
    categoryAttributes?: any,
    categoryMarkups?: any,
    brandMappings?: any,
    storeId?: number 
  }) => api.post("/api/integrations/pazarama/settings", data),
  syncPazaramaOrders: (storeId?: number) => api.post("/api/integrations/pazarama/sync", { storeId }),
  disconnectPazarama: (storeId?: number) => api.post("/api/integrations/pazarama/disconnect", { storeId }),
  publishPazaramaProduct: (productId: number, storeId?: number) => api.post("/api/integrations/pazarama/publish", { productId, storeId }),
  publishTrendyolProduct: (productId: number, storeId?: number) => api.post("/api/integrations/trendyol/publish", { productId, storeId }),
  bulkPublishTrendyolProducts: (productIds: number[], storeId?: number) => api.post("/api/integrations/trendyol/bulk-publish", { productIds, storeId }),
  autoRepairTrendyolFailed: (storeId?: number) => api.post("/api/integrations/trendyol/auto-repair-failed", { storeId }),
  checkTrendyolProductStatus: (productId: number, storeId?: number) => api.post("/api/integrations/trendyol/check-product-status", { productId, storeId }),
  matchTrendyolListings: (importMissing: any = false, storeId?: number) => api.post("/api/integrations/trendyol/match-listings", { importMissing: typeof importMissing === 'boolean' ? importMissing : false, storeId }),
  publishN11Product: (productId: number, storeId?: number) => api.post("/api/integrations/n11/publish", { productId, storeId }),
  matchN11Listings: (importMissing: any = false, storeId?: number) => api.post("/api/integrations/n11/match-listings", { importMissing: typeof importMissing === 'boolean' ? importMissing : false, storeId }),
  publishHepsiburadaProduct: (productId: number, storeId?: number) => api.post("/api/integrations/hepsiburada/publish", { productId, storeId }),
  publishAmazonProduct: (productId: number, storeId?: number) => api.post("/api/integrations/amazon/publish", { productId, storeId }),
  bulkPublishHepsiburadaProducts: (productIds: number[], storeId?: number) => api.post("/api/integrations/hepsiburada/bulk-publish", { productIds, storeId }),
  reviseHepsiburadaCatalog: (productIds: number[], storeId?: number) => api.post("/api/integrations/hepsiburada/revise-catalog", { productIds, storeId }),

  // Marketplace Automatic Invoice Dispatch (ShopLP Only)
  getMarketplaceInvoiceSettings: (storeId?: number) =>
    api.get(`/api/integrations/marketplace-invoices/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveMarketplaceInvoiceSettings: (
    data: {
      auto_upload_on_gib_approval?: boolean;
      channels?: {
        trendyol?: boolean;
        hepsiburada?: boolean;
        n11?: boolean;
        pazarama?: boolean;
        amazon?: boolean;
      };
      trendyol_mode?: "file" | "link";
      hepsiburada_content_type?: "pdf" | "html";
      public_base_url?: string;
    },
    storeId?: number
  ) => api.post(`/api/integrations/marketplace-invoices/settings${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  dispatchMarketplaceInvoice: (invoiceId: number, options?: { force?: boolean; storeId?: number }) =>
    api.post(
      `/api/integrations/marketplace-invoices/dispatch/${invoiceId}${options?.storeId ? `?storeId=${options.storeId}` : ""}`,
      { force: Boolean(options?.force), storeId: options?.storeId }
    ),
  dispatchMarketplaceInvoicesBatch: (options?: { limit?: number; storeId?: number }) =>
    api.post(
      `/api/integrations/marketplace-invoices/dispatch-batch${options?.storeId ? `?storeId=${options.storeId}` : ""}`,
      { limit: options?.limit || 20, storeId: options?.storeId }
    ),
  unpublishHepsiburadaProduct: (productId: number, storeId?: number) => api.post("/api/integrations/hepsiburada/unpublish", { productId, storeId }),
  unpublishAmazonProduct: (productId: number, storeId?: number) => api.post("/api/integrations/amazon/unpublish", { productId, storeId }),
  bulkUnpublishAmazonProducts: (productIds: number[], storeId?: number) => api.post("/api/integrations/amazon/bulk-unpublish", { productIds, storeId }),
  bulkUnpublishHepsiburadaProducts: (productIds: number[], storeId?: number) => api.post("/api/integrations/hepsiburada/bulk-unpublish", { productIds, storeId }),
  unpublishTrendyolProduct: (productId: number, storeId?: number) => api.post("/api/integrations/trendyol/unpublish", { productId, storeId }),
  unpublishN11Product: (productId: number, storeId?: number) => api.post("/api/integrations/n11/unpublish", { productId, storeId }),
  unpublishPazaramaProduct: (productId: number, storeId?: number) => api.post("/api/integrations/pazarama/unpublish", { productId, storeId }),
  getTrendyolCategories: () => api.get("/api/integrations/trendyol/categories"),
  getTrendyolBrands: (page?: number, size?: number) => api.get(`/api/integrations/trendyol/brands${(page !== undefined || size !== undefined) ? `?${page !== undefined ? `page=${page}` : ''}${size !== undefined ? `&size=${size}` : ''}` : ''}`),
  getPazaramaCategories: (storeId?: number) => api.get(`/api/integrations/pazarama/categories${storeId ? `?storeId=${storeId}` : ""}`),
  searchPazaramaCategories: (q: string, storeId?: number) => api.get(`/api/integrations/pazarama/categories/search?q=${encodeURIComponent(q)}${storeId ? `&storeId=${storeId}` : ""}`),
  getPazaramaCategoryAttributes: (categoryId: string | number, storeId?: number) =>
    api.get(`/api/integrations/pazarama/categories/${encodeURIComponent(String(categoryId))}/attributes${storeId ? `?storeId=${storeId}` : ""}`),
  getPazaramaBrands: (storeId?: number, name?: string) => {
    const params = new URLSearchParams();
    if (storeId) params.set("storeId", String(storeId));
    if (name) params.set("name", name);
    const qs = params.toString();
    return api.get(`/api/integrations/pazarama/brands${qs ? `?${qs}` : ""}`);
  },
  getN11Categories: (storeId?: number) => api.get(`/api/integrations/n11/categories${storeId ? `?storeId=${storeId}` : ""}`),
  getN11CategoryAttributes: (categoryId: string | number, storeId?: number, categoryName?: string, subCategoryName?: string) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (categoryName) params.set("categoryName", categoryName);
    if (subCategoryName) params.set("subCategoryName", subCategoryName);
    const qs = params.toString();
    return api.get(`/api/integrations/n11/categories/${categoryId}/attributes${qs ? `?${qs}` : ""}`);
  },
  saveN11Settings: (data: { appKey?: string, appSecret?: string, shipmentTemplate?: string, preparingDay?: number, categoryMappings?: any, categoryAttributes?: any, categoryMarkups?: any, defaultCommissionRate?: number, defaultFixedFee?: number, connected?: boolean, storeId?: number }) => api.post("/api/integrations/n11/settings", data),
  
  // Google Drive
  getGoogleDriveAuthUrl: () => api.get("/api/google-drive/auth-url"),
  getGoogleDriveSettings: () => api.get("/api/google-drive/settings"),
  disconnectGoogleDrive: () => api.post("/api/google-drive/disconnect", {}),
  exportToGoogleDrive: (data: { format: string, targetType: string }) => api.post("/api/google-drive/export", data),

  // Meta Integration
  getMetaSettings: (storeId?: number) => api.get(`/api/integrations/meta/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveMetaSettings: (data: { enabled: boolean, pixel_id: string, catalog_id: string, storeId?: number }) => api.post("/api/integrations/meta/settings", data),

  // Instagram Integration
  getInstagramSettings: (storeId?: number) => api.get(`/api/integrations/instagram/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveInstagramSettings: (data: any, storeId?: number) => api.post(`/api/integrations/instagram/settings${storeId ? `?storeId=${storeId}` : ""}`, data),

  // Google Merchant Integration
  getGoogleMerchantSettings: (storeId?: number) => api.get(`/api/integrations/google-merchant/settings${storeId ? `?storeId=${storeId}` : ""}`),
  saveGoogleMerchantSettings: (data: { enabled: boolean, merchant_id: string, catalog_currency?: string, storeId?: number }) => api.post("/api/integrations/google-merchant/settings", data),

  // Transactions
  deleteTransaction: (id: number, storeId?: number) => api.delete(`/api/store/transactions/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  updateTransaction: (id: number, data: any, storeId?: number) => api.put(`/api/store/transactions/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  logError: (data: any) => api.post("/api/store/log-error", data),

  // Integration Test Methods
  testN11Connection: (storeId?: number, data?: any) => api.post("/api/integrations/n11/test", { storeId, ...(data || {}) }),
  testHepsiburadaConnection: (storeId?: number, extraData?: any) => api.post("/api/integrations/hepsiburada/test", { storeId, ...(extraData || {}) }),
  testTrendyolConnection: (storeId?: number, extraData?: any) => api.post("/api/integrations/trendyol/test", { storeId, ...(extraData || {}) }),
  testPazaramaConnection: (storeId?: number, extraData?: any) => api.post("/api/integrations/pazarama/test", { storeId, ...(extraData || {}) }),
  
  // Integrator Hub
  getIntegratorConfigs: () => api.get("/api/admin/integrator-configs"),
  saveIntegratorConfig: (data: any) => api.post("/api/admin/integrator-configs", data),
  
  // Hepsiburada V3 Integration
  hepsiburadaV3ImportListings: (env: 'sit' | 'production', products: any[]) => api.post("/api/integrations/hepsiburada/v3/listings/import", { env, products }),
  hepsiburadaV3CheckTaskStatus: (env: 'sit' | 'production', trackingId: string) => api.get(`/api/integrations/hepsiburada/v3/listings/import/${trackingId}?env=${env}`),
  hepsiburadaV3GetCategories: (env: 'sit' | 'production', page: number = 0, size: number = 50) => api.get(`/api/integrations/hepsiburada/v3/categories?env=${env}&page=${page}&size=${size}`),
  hepsiburadaV3GetCategoryAttributes: (env: 'sit' | 'production', categoryId: string | number) => api.get(`/api/integrations/hepsiburada/v3/categories/${categoryId}/attributes?env=${env}`),
  hepsiburadaV3ImportCatalog: (env: 'sit' | 'production', products: any[]) => api.post("/api/integrations/hepsiburada/v3/catalog/import", { env, products }),
  hepsiburadaV3CheckCatalogStatus: (env: 'sit' | 'production', trackingId: string) => api.get(`/api/integrations/hepsiburada/v3/catalog/status/${trackingId}?env=${env}`),
  hepsiburadaV3FetchOrders: (env: 'sit' | 'production', params?: { status?: string; limit?: number }) => api.get(`/api/integrations/hepsiburada/v3/orders?env=${env}${params?.status ? `&status=${params.status}` : ''}${params?.limit ? `&limit=${params.limit}` : ''}`),
  hepsiburadaV3SimulateOrder: (data: any) => api.post("/api/integrations/hepsiburada/v3/orders/simulate", data),

  // E-Invoice Methods
  checkTaxpayer: (vknTckn: string, storeId?: number) => api.post(`/api/einvoice/check-taxpayer${storeId ? `?storeId=${storeId}` : ""}`, { vknTckn, storeId }),
  sendEInvoice: (invoiceId: number) => api.post(`/api/einvoice/send/${invoiceId}`, {}),
  cancelEInvoice: (invoiceId: number, reason: string) => api.post(`/api/einvoice/cancel/${invoiceId}`, { reason }),
  checkEInvoiceStatus: (invoiceId: number) => api.get(`/api/einvoice/status/${invoiceId}`),
  syncIncomingEInvoices: (startDate: string, endDate: string, storeId?: number) => api.post(`/api/einvoice/sync-inbox${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { startDate, endDate }),
  testEInvoiceConnection: (einvoice_settings?: any) => api.post("/api/einvoice/test-connection", einvoice_settings ? { einvoice_settings } : {}),

  // Restaurant Tables
  getRestaurantTables: (storeId?: number) => api.get(`/api/store/restaurant-tables${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  createRestaurantTable: (data: any, storeId?: number) => api.post(`/api/store/restaurant-tables${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),
  updateRestaurantTable: (id: number, data: any, storeId?: number) => api.put(`/api/store/restaurant-tables/${id}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, data),

  // Public Digital Menu Methods
  getPublicDigitalMenuInfo: (storeIdentifier: string | number) => api.get(`/api/public/digital-menu/${storeIdentifier}/info`),
  getPublicDigitalMenuProducts: (storeIdentifier: string | number) => api.get(`/api/public/digital-menu/${storeIdentifier}/products`),
  getPublicDigitalMenuTables: (storeIdentifier: string | number) => api.get(`/api/public/digital-menu/${storeIdentifier}/tables`),

  // Hotel Reservations & Rooms
  getHotelRooms: (storeId?: number) =>
    api.get(`/api/store/hotel-rooms${storeId ? `?storeId=${storeId}` : ''}`),
  updateHotelRooms: (rooms: any[], storeId?: number) =>
    api.post(`/api/store/hotel-rooms${storeId ? `?storeId=${storeId}` : ''}`, { rooms }),
  recordHotelPayment: (paymentData: {
    roomNumber: string;
    boardType?: string;
    amount: number;
    currency?: string;
    paymentMethod?: string;
    guestName?: string;
    paymentType: "check_in_advance" | "check_out_settlement" | "adisyon";
    exchangeRate?: number;
  }, storeId?: number) =>
    api.post(`/api/store/hotel-rooms/payment${storeId ? `?storeId=${storeId}` : ''}`, paymentData),
  getHotelReservations: (storeId?: number, status?: string) => 
    api.get(`/api/store/hotel-reservations?${storeId ? `storeId=${storeId}` : ''}${status ? `status=${status}` : ''}`),
  updateHotelReservationStatus: (id: number | string, status: string, extraData?: any, storeId?: number) => 
    api.patch(`/api/store/hotel-reservations/${id}${storeId ? `?storeId=${storeId}` : ''}`, { status, ...(extraData || {}) }),
  deleteHotelReservation: (id: number | string, storeId?: number) => 
    api.delete(`/api/store/hotel-reservations/${id}${storeId ? `?storeId=${storeId}` : ''}`),
  createPublicHotelReservation: (storeId: number | string, data: any) => 
    api.post(`/api/public/stores/${storeId}/hotel-reservations`, data),

  // Digital Reconciliations (Official Ledger Documents & Archive)
  getReconciliations: (storeId?: number, companyId?: number) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.append("storeId", String(storeId));
    if (companyId !== undefined && companyId !== null) params.append("companyId", String(companyId));
    const qs = params.toString();
    return api.get(`/api/store/companies/reconciliations/list${qs ? `?${qs}` : ''}`);
  },
  createReconciliation: (data: any, storeId?: number) =>
    api.post(`/api/store/companies/reconciliations${storeId ? `?storeId=${storeId}` : ''}`, data),
  syncReconciliations: (items: any[], storeId?: number) =>
    api.post(`/api/store/companies/reconciliations/sync${storeId ? `?storeId=${storeId}` : ''}`, { items, storeId }),
  updateReconciliation: (reconId: number | string, data: any, storeId?: number) =>
    api.patch(`/api/store/companies/reconciliations/${reconId}${storeId ? `?storeId=${storeId}` : ''}`, data),
  bulkArchiveReconciliations: (data: { ids?: (number | string)[]; onlyConfirmed?: boolean }, storeId?: number) =>
    api.post(`/api/store/companies/reconciliations/bulk-archive${storeId ? `?storeId=${storeId}` : ''}`, { ...data, storeId }),
  deleteReconciliation: (reconId: number | string, storeId?: number) =>
    api.delete(`/api/store/companies/reconciliations/${reconId}${storeId ? `?storeId=${storeId}` : ''}`),
  getPublicReconciliation: (reconId: number | string) =>
    api.get(`/api/public/reconciliations/${reconId}`),
  respondPublicReconciliation: (reconId: number | string, data: { status: 'confirmed' | 'disputed'; disputeNote?: string; responderName?: string }) =>
    api.post(`/api/public/reconciliations/${reconId}/respond`, data),

  // SuperAdmin 5 TB Google Drive Cloud Vault
  getGoogleDrive5TBStatus: () => api.get("/api/google-drive/superadmin-status"),
  getGoogleDrive5TBAuthUrl: () => api.get("/api/google-drive/superadmin-auth-url"),
  triggerGoogleDrive5TBBackup: () => api.post("/api/google-drive/superadmin-backup", {}),
  triggerGoogleDrive5TBArchive: () => api.post("/api/google-drive/superadmin-archive-db", {}),

  // LookPrice Customer References & Official Partners (MySoft, Integrators, Store Websites)
  getPublicReferencesPartners: () => api.get("/api/public/references-partners"),
  getAdminReferencesPartners: () => api.get("/api/admin/references-partners"),
  saveAdminReference: (data: any) => api.post("/api/admin/references", data),
  toggleStoreAsReference: (storeId: number) => api.post("/api/admin/references/from-store", { storeId }),
  deleteAdminReference: (id: number) => api.delete(`/api/admin/references/${id}`),
  saveAdminPartner: (data: any) => api.post("/api/admin/partners", data),
  deleteAdminPartner: (id: number) => api.delete(`/api/admin/partners/${id}`),

  // Outlook 2007 Tasks & Sticky Notes Engine (State-Machine & Relational)
  getTasksNotesBootstrap: (storeId?: number, scope: string = "all", branchId?: number | null) => {
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (scope) params.set("scope", scope);
    if (branchId) params.set("branchId", String(branchId));
    const qs = params.toString();
    return api.get(`/api/store/tasks-notes/bootstrap${qs ? `?${qs}` : ""}`);
  },
  getTaskWorkflowStates: (storeId?: number) =>
    api.get(`/api/store/tasks-notes/states${storeId ? `?storeId=${storeId}` : ""}`),
  createTaskWorkflowState: (data: any, storeId?: number) =>
    api.post(`/api/store/tasks-notes/states${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  deleteTaskWorkflowState: (stateKey: string, storeId?: number) =>
    api.delete(`/api/store/tasks-notes/states/${encodeURIComponent(stateKey)}${storeId ? `?storeId=${storeId}` : ""}`),
  createOperatorTask: (data: any, storeId?: number) =>
    api.post(`/api/store/tasks-notes/tasks${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  updateOperatorTask: (id: number, data: any, storeId?: number) =>
    api.put(`/api/store/tasks-notes/tasks/${id}${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  transitionOperatorTaskState: (id: number, targetStateKey: string, storeId?: number) =>
    api.post(`/api/store/tasks-notes/tasks/${id}/transition${storeId ? `?storeId=${storeId}` : ""}`, {
      target_state_key: targetStateKey,
      storeId
    }),
  snoozeOperatorTaskReminder: (id: number, options: { minutes?: number; dismiss?: boolean }, storeId?: number) =>
    api.post(`/api/store/tasks-notes/tasks/${id}/snooze${storeId ? `?storeId=${storeId}` : ""}`, {
      ...options,
      storeId
    }),
  deleteOperatorTask: (id: number, storeId?: number) =>
    api.delete(`/api/store/tasks-notes/tasks/${id}${storeId ? `?storeId=${storeId}` : ""}`),
  createOperatorNote: (data: any, storeId?: number) =>
    api.post(`/api/store/tasks-notes/notes${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  updateOperatorNote: (id: number, data: any, storeId?: number) =>
    api.put(`/api/store/tasks-notes/notes/${id}${storeId ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  convertNoteToTask: (noteId: number, data?: { priority?: string; due_date?: string; reminder_at?: string; state_key?: string }, storeId?: number) =>
    api.post(`/api/store/tasks-notes/notes/${noteId}/convert-to-task${storeId ? `?storeId=${storeId}` : ""}`, {
      ...(data || {}),
      storeId
    }),
  deleteOperatorNote: (id: number, storeId?: number) =>
    api.delete(`/api/store/tasks-notes/notes/${id}${storeId ? `?storeId=${storeId}` : ""}`),

  // Universal YN ÖKC / Hugin T300 Spectra & Edge Hardware Bridge
  getPosBridgeCatalog: () => api.get("/api/pos-bridge/catalog"),
  getPosBridgeStatus: (storeId?: number) =>
    api.get(`/api/pos-bridge/status${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  regeneratePosBridgeToken: (storeId?: number) =>
    api.post(`/api/pos-bridge/pairing-token/regenerate${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { storeId }),
  auditPosKdvDepartments: (departments: any[], storeId?: number) =>
    api.post(`/api/pos-bridge/kdv-audit${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { departments, storeId }),
  sendPosBridgeCommand: (data: {
    command: 'PING_STATUS' | 'SALE' | 'PARTIAL_PAYMENT' | 'LAST_TX' | 'X_REPORT' | 'Z_REPORT' | 'VOID';
    clientTxId?: string;
    items?: any[];
    payments?: any[];
    totalAmount?: number;
    currency?: string;
    tableNumber?: string | null;
    saleId?: number | null;
    cardMode?: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card' | string;
    simulate?: boolean;
    simulateScenario?: string | null;
    timeoutMs?: number;
    deviceIp?: string;
    devicePort?: number;
  }, storeId?: number) =>
    api.post(`/api/pos-bridge/command${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  getPosBridgeDownloadUrl: (storeId?: number) => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token") || "";
    const params = new URLSearchParams();
    if (storeId !== undefined && storeId !== null) params.set("storeId", String(storeId));
    if (token) params.set("jwt", token);
    return `/api/pos-bridge/download-agent?${params.toString()}`;
  },

  // HorecaLP Kitchen & Bar Multi-Printer Thermal Ticket System
  getHorecaPrintersConfig: (storeId?: number) =>
    api.get(`/api/pos-bridge/horeca-printers/config${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  saveHorecaPrintersConfig: (config: any, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/config${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { config, storeId }),
  getHorecaPrintQueue: (storeId?: number) =>
    api.get(`/api/pos-bridge/horeca-printers/queue${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`),
  testHorecaPrinter: (station: 'kitchen' | 'bar', overridePrinter?: any, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/test${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { station, overridePrinter, storeId }),
  printHorecaBill: (data: {
    saleId?: number | null;
    tableLabel: string;
    items: Array<{ productId?: number | null; name: string; quantity: number; unitPrice?: number; note?: string }>;
    totalAmount: number;
    currency?: string;
    paymentMethod?: string;
    orderNote?: string;
    overrideStation?: 'kitchen' | 'bar';
  }, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/print-bill${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { ...data, storeId }),
  retryHorecaPrintJob: (jobId: number, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/retry/${jobId}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { storeId }),
  dismissHorecaPrintJob: (jobId: number, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/dismiss/${jobId}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { storeId }),
  reprintHorecaSale: (saleId: number, storeId?: number) =>
    api.post(`/api/pos-bridge/horeca-printers/reprint-sale/${saleId}${(storeId !== undefined && storeId !== null) ? `?storeId=${storeId}` : ""}`, { storeId }),

  // ShopLP / BookLP Warehouse Management & Dynamic Bin Locations
  getWarehouseConfig: (storeId?: number) =>
    api.get(`/api/store/warehouse/config${storeId ? `?storeId=${storeId}` : ""}`),
  saveWarehouseConfig: (config: any, storeId?: number) =>
    api.put(`/api/store/warehouse/config${storeId ? `?storeId=${storeId}` : ""}`, config),
  getWarehouseStores: (storeId?: number) =>
    api.get(`/api/store/warehouse/stores${storeId ? `?storeId=${storeId}` : ""}`),
  createWarehouseStore: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/stores${storeId ? `?storeId=${storeId}` : ""}`, data),
  updateWarehouseStore: (id: number, data: any, storeId?: number) =>
    api.put(`/api/store/warehouse/stores/${id}${storeId ? `?storeId=${storeId}` : ""}`, data),
  getWarehouseLocations: (targetStoreId?: number, storeId?: number) => {
    const p = new URLSearchParams();
    if (storeId) p.set("storeId", String(storeId));
    if (targetStoreId) p.set("targetStoreId", String(targetStoreId));
    return api.get(`/api/store/warehouse/locations${p.toString() ? `?${p.toString()}` : ""}`);
  },
  createWarehouseLocation: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/locations${storeId ? `?storeId=${storeId}` : ""}`, data),
  updateWarehouseLocation: (id: number, data: any, storeId?: number) =>
    api.put(`/api/store/warehouse/locations/${id}${storeId ? `?storeId=${storeId}` : ""}`, data),
  deleteWarehouseLocation: (id: number, storeId?: number) =>
    api.delete(`/api/store/warehouse/locations/${id}${storeId ? `?storeId=${storeId}` : ""}`),
  bulkGenerateLocations: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/locations/bulk-generate${storeId ? `?storeId=${storeId}` : ""}`, data),
  applyLocationTemplate: (data: { target_store_id: number; template: string }, storeId?: number) =>
    api.post(`/api/store/warehouse/locations/apply-template${storeId ? `?storeId=${storeId}` : ""}`, data),
  getLocationItems: (locationId: number, includeChildren = true, storeId?: number) => {
    const p = new URLSearchParams({ includeChildren: String(includeChildren) });
    if (storeId) p.set("storeId", String(storeId));
    return api.get(`/api/store/warehouse/locations/${locationId}/items?${p.toString()}`);
  },
  getPutAwayQueue: (targetStoreId?: number, storeId?: number) => {
    const p = new URLSearchParams();
    if (storeId) p.set("storeId", String(storeId));
    if (targetStoreId) p.set("targetStoreId", String(targetStoreId));
    return api.get(`/api/store/warehouse/putaway${p.toString() ? `?${p.toString()}` : ""}`);
  },
  submitPutAway: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/putaway${storeId ? `?storeId=${storeId}` : ""}`, data),
  moveBinStock: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/move${storeId ? `?storeId=${storeId}` : ""}`, data),
  adjustBinCount: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/count-adjust${storeId ? `?storeId=${storeId}` : ""}`, data),
  manualWarehouseInbound: (data: any, storeId?: number) =>
    api.post(`/api/store/warehouse/manual-inbound${storeId ? `?storeId=${storeId}` : ""}`, data),
  getProductPlacement: (productId: number, storeId?: number) =>
    api.get(`/api/store/warehouse/product/${productId}/placement${storeId ? `?storeId=${storeId}` : ""}`),
  saveProductBranchSettings: (productId: number, data: any, storeId?: number) =>
    api.put(`/api/store/warehouse/product/${productId}/branch-settings${storeId ? `?storeId=${storeId}` : ""}`, data),
  getWarehousePickList: (transferId: number, storeId?: number) =>
    api.get(`/api/store/warehouse/picklist/${transferId}${storeId ? `?storeId=${storeId}` : ""}`),
  getWarehouseReplenishment: (storeId?: number) =>
    api.get(`/api/store/warehouse/replenishment${storeId ? `?storeId=${storeId}` : ""}`),
  getWarehouseMovements: (opts?: { targetStoreId?: number; movementType?: string; limit?: number }, storeId?: number) => {
    const p = new URLSearchParams();
    if (storeId) p.set("storeId", String(storeId));
    if (opts?.targetStoreId) p.set("targetStoreId", String(opts.targetStoreId));
    if (opts?.movementType) p.set("movementType", opts.movementType);
    if (opts?.limit) p.set("limit", String(opts.limit));
    return api.get(`/api/store/warehouse/movements${p.toString() ? `?${p.toString()}` : ""}`);
  },
  updateTransferStatusRich: (transferId: number, data: any, storeId?: number) =>
    api.put(`/api/store/stock-transfers/${transferId}/status${storeId ? `?storeId=${storeId}` : ""}`, data),

  // Global Storefront Features: Guest Order Tracking, Stock/Price Alerts, Persistent Product Reviews
  trackPublicOrder: (data: { storeId?: number; orderNumber: string; contact: string }) =>
    api.post("/api/public/orders/track", data),
  createPublicStockAlert: (data: {
    storeId: number;
    productId: string | number;
    productName: string;
    referenceNo?: string;
    alertType: "back_in_stock" | "price_drop";
    channel?: "web" | "whatsapp";
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    currentPrice?: number;
    targetPrice?: number;
    currency?: string;
  }) => api.post("/api/public/stock-alerts", data),
  getPublicProductReviews: (storeId: number, productId?: string | number) =>
    api.get(`/api/public/stores/${storeId}/reviews${productId ? `?productId=${encodeURIComponent(String(productId))}` : ""}`),
  createPublicProductReview: (storeId: number, data: {
    productId: string | number;
    productName: string;
    customerName: string;
    customerEmail?: string;
    rating: number;
    comment: string;
  }) => api.post(`/api/public/stores/${storeId}/reviews`, data),

  // Operator Panel: Reviews & Stock/Price Alerts Management
  getStoreReviews: (storeId?: number) =>
    api.get(`/api/store/reviews${storeId ? `?storeId=${storeId}` : ""}`),
  updateStoreReview: (id: number, data: { operator_reply?: string; is_approved?: boolean }, storeId?: number) =>
    api.put(`/api/store/reviews/${id}${storeId ? `?storeId=${storeId}` : ""}`, data),
  deleteStoreReview: (id: number, storeId?: number) =>
    api.delete(`/api/store/reviews/${id}${storeId ? `?storeId=${storeId}` : ""}`),
  getStoreProductAlerts: (storeId?: number, productId?: string | number) => {
    const params = new URLSearchParams();
    if (storeId) params.set("storeId", String(storeId));
    if (productId !== undefined && productId !== null && String(productId).trim() !== "") {
      params.set("productId", String(productId));
    }
    const qs = params.toString();
    return api.get(`/api/store/product-alerts${qs ? `?${qs}` : ""}`);
  },
  updateStoreProductAlert: (id: number, status: string, storeId?: number) =>
    api.put(`/api/store/product-alerts/${id}${storeId ? `?storeId=${storeId}` : ""}`, { status }),
  deleteStoreProductAlert: (id: number, storeId?: number) =>
    api.delete(`/api/store/product-alerts/${id}${storeId ? `?storeId=${storeId}` : ""}`),
};


