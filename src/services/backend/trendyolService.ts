import axios from "axios";

export interface TrendyolSettings {
  apiKey?: string;
  apiSecret?: string;
  merchantId?: string;
  storeFrontCode?: string;
  defaultCommissionRate?: number;
  commissionRate?: number;
  defaultFixedFee?: number;
  categoryMarkups?: Record<string, { commissionRate?: number; fixedFee?: number }>;
  priceCalculationMethod?: "markup" | "margin";
  priceCalculation?: "markup" | "margin";
  cargoCompanyId?: number;
  defaultDispatchTime?: number;
}

export class TrendyolService {
  private static getHeaders(settings: TrendyolSettings) {
    const merchantId = String(settings.merchantId || "").trim();
    const storeFrontCode = (settings.storeFrontCode && String(settings.storeFrontCode).trim() !== "1"
      ? String(settings.storeFrontCode).trim()
      : "TR").toUpperCase();

    return {
      "User-Agent": `${merchantId} - SelfIntegration`,
      "Accept": "application/json",
      "Content-Type": "application/json",
      "storeFrontCode": storeFrontCode
    };
  }

  private static getAuth(settings: TrendyolSettings) {
    return {
      username: String(settings.apiKey || "").trim(),
      password: String(settings.apiSecret || "").trim()
    };
  }

  /**
   * Calculate Trendyol selling price in TRY based on category markups, commission & fixed fees
   */
  static calculateMarketplacePrice(
    basePriceTRY: number,
    category?: string,
    subCategory?: string,
    settings?: TrendyolSettings
  ): number {
    if (!basePriceTRY || basePriceTRY <= 0) return 0;
    if (!settings) return Math.round(basePriceTRY * 100) / 100;

    let commRate = settings.defaultCommissionRate !== undefined && settings.defaultCommissionRate !== null
      ? Number(settings.defaultCommissionRate)
      : (settings.commissionRate !== undefined ? Number(settings.commissionRate) : 0);
    let fixedFee = settings.defaultFixedFee !== undefined && settings.defaultFixedFee !== null
      ? Number(settings.defaultFixedFee)
      : 0;

    const cat1 = category ? String(category).trim() : "";
    const sub1 = subCategory ? String(subCategory).trim() : "";
    const subKey = cat1 && sub1 ? `${cat1} > ${sub1}` : "";
    const categoryMarkups = settings.categoryMarkups || {};

    if (subKey && categoryMarkups[subKey]) {
      const cm = categoryMarkups[subKey];
      if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== ('' as any)) commRate = Number(cm.commissionRate);
      if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== ('' as any)) fixedFee = Number(cm.fixedFee);
    } else if (cat1 && categoryMarkups[cat1]) {
      const cm = categoryMarkups[cat1];
      if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== ('' as any)) commRate = Number(cm.commissionRate);
      if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== ('' as any)) fixedFee = Number(cm.fixedFee);
    }

    const method = settings.priceCalculationMethod || settings.priceCalculation || "markup";
    let finalPrice = basePriceTRY;
    if (method === "margin" && commRate < 100) {
      finalPrice = (basePriceTRY + fixedFee) / (1 - commRate / 100);
    } else {
      finalPrice = (basePriceTRY * (1 + commRate / 100)) + fixedFee;
    }

    return Math.round(finalPrice * 100) / 100;
  }

  /**
   * Fetch paged products from a Trendyol Product V2 endpoint (/products/approved or /products/unapproved)
   * Supports page-based pagination and nextPageToken for large catalogs (>10,000 items).
   */
  private static async fetchPagedProducts(
    settings: TrendyolSettings,
    endpointSuffix: "products/approved" | "products/unapproved",
    maxPages = 20
  ): Promise<{ items: any[]; error?: any }> {
    const merchantId = String(settings.merchantId || "").trim();
    const auth = this.getAuth(settings);
    const headers = this.getHeaders(settings);
    const items: any[] = [];
    const isApprovedEndpoint = endpointSuffix === "products/approved";

    try {
      let page = 0;
      let totalPages = 1;
      let nextPageToken: string | null = null;

      while (page < totalPages && page < maxPages) {
        const useToken = Boolean(nextPageToken && page >= 99);
        const query = useToken
          ? `nextPageToken=${encodeURIComponent(nextPageToken!)}&size=100`
          : `page=${page}&size=100`;

        const res = await axios.get(
          `https://apigw.trendyol.com/integration/product/sellers/${merchantId}/${endpointSuffix}?${query}`,
          { auth, headers, timeout: 15000 }
        );
        const content = Array.isArray(res.data?.content) ? res.data.content : [];
        for (const item of content) {
          items.push({ ...item, __fromApprovedEndpoint: isApprovedEndpoint });
        }
        totalPages = Number(res.data?.totalPages || 1);
        nextPageToken = res.data?.nextPageToken ? String(res.data.nextPageToken) : null;
        page++;
        if (content.length === 0) break;
        if (page >= 99 && !nextPageToken) break;
      }
      return { items };
    } catch (err: any) {
      return { items, error: err };
    }
  }

  /**
   * Normalize a Trendyol Product V2 content item + matching variant into a unified item shape
   */
  private static normalizeProductVariant(parent: any, variant: any, fromApproved?: boolean): any {
    const p = parent || {};
    const v = variant || p;
    const rejected = Boolean(v.rejected ?? p.rejected);
    const hasApprovedFlag = v.approved !== undefined || p.approved !== undefined;
    const approved = !rejected && (hasApprovedFlag ? Boolean(v.approved ?? p.approved) : Boolean(fromApproved ?? p.__fromApprovedEndpoint));

    return {
      ...p,
      ...v,
      contentId: p.contentId ?? v.contentId ?? p.productContentId ?? v.productContentId ?? null,
      productContentId: p.productContentId ?? p.contentId ?? v.productContentId ?? null,
      productCode: p.productCode ?? v.productCode ?? p.contentId ?? null,
      productMainId: p.productMainId ?? v.productMainId ?? null,
      title: p.title ?? v.title ?? "",
      brand: p.brand ?? v.brand ?? "",
      categoryName: p.categoryName ?? v.categoryName ?? "",
      barcode: v.barcode ?? p.barcode ?? "",
      stockCode: v.stockCode ?? p.stockCode ?? "",
      salePrice: v.salePrice ?? p.salePrice ?? 0,
      listPrice: v.listPrice ?? p.listPrice ?? 0,
      quantity: v.quantity ?? p.quantity ?? 0,
      onSale: Boolean(v.onSale ?? p.onSale),
      approved,
      rejected,
      productUrl: v.productUrl ?? p.productUrl ?? null,
      rejectReasonDetails:
        Array.isArray(v.rejectReasonDetails) && v.rejectReasonDetails.length > 0
          ? v.rejectReasonDetails
          : p.rejectReasonDetails,
      rejectReason: v.rejectReason || p.rejectReason || null,
      __fromApprovedEndpoint: Boolean(fromApproved ?? p.__fromApprovedEndpoint)
    };
  }

  /**
   * Fetch single product/variant by barcode using Trendyol Product V2 endpoints (/products/approved & /products/unapproved)
   */
  static async getProductByBarcode(settings: TrendyolSettings, barcode: string): Promise<any | null> {
    const merchantId = String(settings.merchantId || "").trim();
    const cleanBc = String(barcode || "").trim();
    if (!merchantId || !settings.apiKey || !settings.apiSecret || !cleanBc) return null;

    const auth = this.getAuth(settings);
    const headers = this.getHeaders(settings);
    const normTarget = cleanBc.toLowerCase();
    const normTargetNoZero = normTarget.replace(/^0+/, "");

    const pickMatchingVariant = (parent: any, fromApproved: boolean) => {
      const variants = Array.isArray(parent?.variants) && parent.variants.length > 0 ? parent.variants : [parent];
      const exactVar =
        variants.find((v: any) => {
          const vb = String(v?.barcode || "").trim().toLowerCase();
          return vb && (vb === normTarget || vb.replace(/^0+/, "") === normTargetNoZero);
        }) || variants[0];
      return this.normalizeProductVariant(parent, exactVar, fromApproved);
    };

    for (const endpointSuffix of ["products/approved", "products/unapproved"] as const) {
      try {
        const res = await axios.get(
          `https://apigw.trendyol.com/integration/product/sellers/${merchantId}/${endpointSuffix}?barcode=${encodeURIComponent(cleanBc)}`,
          { auth, headers, timeout: 8000 }
        );
        const found = res.data?.content?.[0];
        if (found) {
          return pickMatchingVariant(found, endpointSuffix === "products/approved");
        }
      } catch {
        // Try next endpoint if unavailable
      }
    }

    return null;
  }

  /**
   * Fetch all products from Trendyol Product V2 API (/products/approved + /products/unapproved) with full pagination
   */
  static async getAllProducts(settings: TrendyolSettings, maxPages = 20): Promise<any[]> {
    const merchantId = String(settings.merchantId || "").trim();
    if (!merchantId || !settings.apiKey || !settings.apiSecret) return [];

    const [approvedRes, unapprovedRes] = await Promise.all([
      this.fetchPagedProducts(settings, "products/approved", maxPages),
      this.fetchPagedProducts(settings, "products/unapproved", maxPages)
    ]);

    if (approvedRes.error && unapprovedRes.error) {
      const err = approvedRes.error;
      console.warn("[TrendyolService.getAllProducts Error]:", err?.response?.data || err?.message);
    } else if (approvedRes.error) {
      const err = approvedRes.error;
      console.warn("[TrendyolService.getAllProducts /approved Error]:", err?.response?.data || err?.message);
    }

    return [...approvedRes.items, ...unapprovedRes.items];
  }

  /**
   * Batch update price and inventory on Trendyol
   */
  static async updatePriceAndInventoryBatch(
    settings: TrendyolSettings,
    items: Array<{ barcode: string; quantity: number; salePrice: number; listPrice?: number }>
  ): Promise<{ success: boolean; batchRequestId?: string; message?: string }> {
    const merchantId = String(settings.merchantId || "").trim();
    if (!merchantId || !settings.apiKey || !settings.apiSecret) {
      return { success: false, message: "Trendyol kimlik bilgileri eksik." };
    }
    if (!items || items.length === 0) {
      return { success: true, message: "Güncellenecek ürün yok." };
    }

    const auth = this.getAuth(settings);
    const headers = this.getHeaders(settings);

    // Filter valid items and enforce listPrice >= salePrice
    const payloadItems = items
      .filter(it => it.barcode && String(it.barcode).trim())
      .map(it => {
        const sPrice = Math.max(1, Math.round(Number(it.salePrice || 1) * 100) / 100);
        const lPrice = Math.max(sPrice, Math.round(Number(it.listPrice || sPrice) * 100) / 100);
        const qty = Math.max(0, Math.floor(Number(it.quantity || 0)));
        return {
          barcode: String(it.barcode).trim(),
          quantity: qty,
          salePrice: sPrice,
          listPrice: lPrice
        };
      });

    if (payloadItems.length === 0) return { success: true };

    try {
      const res = await axios.post(
        `https://apigw.trendyol.com/integration/inventory/sellers/${merchantId}/products/price-and-inventory`,
        { items: payloadItems },
        { auth, headers, timeout: 15000 }
      );
      return {
        success: true,
        batchRequestId: res.data?.batchRequestId,
        message: "Fiyat ve stok güncellemesi Trendyol'a iletildi."
      };
    } catch (err: any) {
      const errMsg = err?.response?.data?.errors?.map((e: any) => e.message || e).join(" | ") ||
        err?.response?.data?.message || err?.message || "Fiyat/stok güncelleme hatası";
      return { success: false, message: errMsg };
    }
  }

  /**
   * Reconcile remote Trendyol listings with local database products
   */
  static async matchListingsWithStoreProducts(
    settings: TrendyolSettings,
    poolInstance: any,
    storeId: number,
    options: { syncPrices?: boolean } = {}
  ): Promise<{
    success: boolean;
    matchedCount: number;
    activeCount: number;
    pendingCount: number;
    rejectedCount: number;
    totalRemote: number;
    message: string;
  }> {
    const merchantId = String(settings.merchantId || "").trim();
    if (!merchantId || !settings.apiKey || !settings.apiSecret) {
      throw new Error("Trendyol API bilgileri (Satıcı ID, API Key, API Secret) eksik.");
    }

    const remoteProducts = await this.getAllProducts(settings);
    const localProdRes = await poolInstance.query("SELECT * FROM products WHERE store_id = $1", [storeId]);
    const localProducts = localProdRes.rows || [];

    const storeRes = await poolInstance.query(
      "SELECT currency_rates, branding, default_currency FROM stores WHERE id = $1",
      [storeId]
    );
    const storeRow = storeRes.rows[0] || {};
    let branding = storeRow.branding || {};
    if (typeof branding === "string") { try { branding = JSON.parse(branding); } catch { branding = {}; } }
    const rates = { ...(branding?.currency_rates || {}), ...(storeRow.currency_rates || {}) };

    let matchedCount = 0;
    let activeCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;
    const matchedLocalIds = new Set<number>();
    const activeMatchedIds = new Set<number>();
    const priceSyncBatch: Array<{ barcode: string; quantity: number; salePrice: number; listPrice: number }> = [];

    // Helper to format Turkish error reason details
    const formatRejectReasons = (item: any): string => {
      const details = item.rejectReasonDetails || [];
      if (Array.isArray(details) && details.length > 0) {
        return details.map((d: any) => {
          const reason = String(d.rejectReason || "");
          const detail = String(d.rejectReasonDetail || "");
          if (reason.toLowerCase().includes("banned word")) {
            return `Yasaklı Kelime Hatası: ${detail || "Açıklama veya başlıkta kısıtlı kelime (örn: Apple) tespit edildi."}`;
          }
          if (reason.toLowerCase().includes("wrong brand")) {
            return `Marka Uyuşmazlığı: ${detail || "Seçilen marka ile ürün başlığı/görseli uyuşmuyor."}`;
          }
          if (reason.toLowerCase().includes("image") || reason.toLowerCase().includes("görsel")) {
            return `Görsel Hatası: ${detail || "Ürün resmi Trendyol tarafından indirilemedi veya geçersiz format."}`;
          }
          return `${reason}: ${detail}`;
        }).join(" | ");
      }
      if (item.rejectReason) {
        return String(item.rejectReason);
      }
      return "Trendyol katalog standartlarına uygun olmadığı için reddedildi.";
    };

    // Expand V2 content items into per-variant normalized records so multi-variant products match every local SKU/barcode
    const expandedRemoteProducts: any[] = [];
    for (const rp of remoteProducts) {
      if (Array.isArray(rp.variants) && rp.variants.length > 0) {
        for (const v of rp.variants) {
          expandedRemoteProducts.push(this.normalizeProductVariant(rp, v, rp.__fromApprovedEndpoint));
        }
      } else {
        expandedRemoteProducts.push(this.normalizeProductVariant(rp, rp, rp.__fromApprovedEndpoint));
      }
    }

    for (const rp of expandedRemoteProducts) {
      const rpRawBarcode = String(rp.barcode || "").trim();
      const rpBarcode = rpRawBarcode.toLowerCase();
      const rpCleanBarcode = rpBarcode.replace(/^0+/, "");
      const rpStock = String(rp.stockCode || "").trim().toLowerCase();
      const rpMainId = String(rp.productMainId || "").trim().toLowerCase();
      const rpContentId = String(rp.contentId || rp.productContentId || rp.productCode || rp.id || "").trim();

      const isRejected = Boolean(rp.rejected);
      const isApproved = Boolean(rp.approved) && !isRejected;
      const isOnSale = Boolean(rp.onSale) && Number(rp.quantity || 0) > 0;

      // Extract public product URL ONLY if approved and numeric/valid -p- ID exists
      let publicUrl: string | null = null;
      const rawUrl = String(rp.productUrl || "").trim();
      if (isApproved && rawUrl.startsWith("http") && /-p-\d+/.test(rawUrl)) {
        publicUrl = rawUrl.includes("merchantId=")
          ? rawUrl
          : `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}merchantId=${merchantId}&filterOverPriceListings=false`;
      } else if (isApproved && /^\d+$/.test(rpContentId)) {
        publicUrl = `https://www.trendyol.com/-p-${rpContentId}?merchantId=${merchantId}&filterOverPriceListings=false`;
      }

      // 1. Exact Barcode Match
      let matchedLocal = localProducts.find((lp: any) => {
        if (matchedLocalIds.has(lp.id)) return false;
        const lpBarcode = String(lp.barcode || "").trim().toLowerCase();
        const lpCleanBarcode = lpBarcode.replace(/^0+/, "");
        if (!lpBarcode) return false;
        return lpBarcode === rpBarcode || lpCleanBarcode === rpCleanBarcode;
      });

      // 2. Exact SKU / StockCode / MainId Match
      if (!matchedLocal) {
        matchedLocal = localProducts.find((lp: any) => {
          if (matchedLocalIds.has(lp.id)) return false;
          const lpSku = String(lp.sku || lp.product_code || "").trim().toLowerCase();
          const lpCleanSku = lpSku.replace(/^0+/, "");
          if (!lpSku) return false;
          return lpSku === rpStock || lpCleanSku === rpStock || lpSku === rpMainId || lpCleanSku === rpMainId;
        });
      }

      if (matchedLocal) {
        matchedLocalIds.add(matchedLocal.id);
        let mpData: any = matchedLocal.marketplace_data;
        if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch { mpData = {}; } }
        mpData = mpData || {};

        const pPrice = Number(matchedLocal.price || 0);
        const pStock = Math.max(0, Math.floor(Number(matchedLocal.stock_quantity || 0) - Math.max(0, Number(matchedLocal.reserved_stock || 0))));

        let webPriceTry = pPrice;
        const prodCurrency = String(matchedLocal.currency || storeRow.default_currency || "TRY").toUpperCase();
        if (prodCurrency !== "TRY" && prodCurrency !== "TL") {
          const rate = Number(rates[prodCurrency] || (prodCurrency === "USD" ? 49.5647 : prodCurrency === "EUR" ? 55.4997 : 1));
          if (rate > 1) webPriceTry = pPrice * rate;
        }

        const calculatedPrice = pPrice > 0
          ? this.calculateMarketplacePrice(webPriceTry, matchedLocal.category, matchedLocal.sub_category, settings)
          : 0;

        let finalActive = false;
        let mpStatus = "INACTIVE";
        let lastError: string | null = null;

        if (isApproved) {
          if (pPrice > 0 && pStock > 0 && (isOnSale || Number(rp.quantity || 0) === 0)) {
            finalActive = true;
            mpStatus = "ACTIVE";
            activeCount++;
            activeMatchedIds.add(matchedLocal.id);
          } else {
            finalActive = false;
            mpStatus = "INACTIVE";
            lastError = null;
          }

          if (calculatedPrice > 0 && rpBarcode) {
            const remotePrice = Number(rp.salePrice || 0);
            const remoteStock = Number(rp.quantity ?? -1);
            if (Math.abs(remotePrice - calculatedPrice) >= 0.05 || remoteStock !== pStock) {
              priceSyncBatch.push({
                barcode: rpRawBarcode,
                quantity: pStock,
                salePrice: calculatedPrice,
                listPrice: calculatedPrice
              });
            }
          }
        } else if (isRejected) {
          finalActive = false;
          mpStatus = "ERROR";
          lastError = formatRejectReasons(rp);
          rejectedCount++;
        } else {
          finalActive = false;
          mpStatus = "PENDING_APPROVAL";
          lastError = null;
          pendingCount++;
        }

        mpData.trendyol = {
          ...(mpData.trendyol || {}),
          contentId: isApproved && /^\d+$/.test(rpContentId) ? rpContentId : (isApproved ? (rp.productContentId || null) : null),
          barcode: rpRawBarcode,
          productCode: rp.productCode || rpContentId,
          title: rp.title,
          categoryName: rp.categoryName,
          brand: rp.brand,
          status: mpStatus,
          approved: isApproved,
          onSale: isOnSale,
          rejected: isRejected,
          productUrl: publicUrl,
          price: calculatedPrice > 0 ? calculatedPrice : Number(rp.salePrice || 0),
          lastSync: new Date().toISOString(),
          lastError
        };

        await poolInstance.query(
          "UPDATE products SET is_trendyol_active = $1, trendyol_id = $2, trendyol_url = $3, trendyol_last_error = $4, marketplace_data = $5 WHERE id = $6 AND store_id = $7",
          [
            finalActive,
            isApproved && publicUrl ? (rpContentId || null) : null,
            publicUrl,
            lastError,
            JSON.stringify(mpData),
            matchedLocal.id,
            storeId
          ]
        );
        matchedCount++;
      }
    }

    // Defensive Reset: Ensure unverified / phantom products in DB do not remain marked active
    const activeIdsArray = Array.from(activeMatchedIds);
    if (activeIdsArray.length > 0) {
      await poolInstance.query(
        "UPDATE products SET is_trendyol_active = false WHERE store_id = $1 AND is_trendyol_active = true AND NOT (id = ANY($2::int[]))",
        [storeId, activeIdsArray]
      );
    } else if (remoteProducts.length > 0) {
      await poolInstance.query(
        "UPDATE products SET is_trendyol_active = false WHERE store_id = $1 AND is_trendyol_active = true",
        [storeId]
      );
    }

    // Reconcile unmatched products (actively check batchRequestId for PENDING_APPROVAL before marking error)
    const tyAuth = this.getAuth(settings);
    const tyHeaders = this.getHeaders(settings);

    for (const lp of localProducts) {
      if (matchedLocalIds.has(lp.id)) continue;
      let mpData: any = lp.marketplace_data;
      if (typeof mpData === "string") { try { mpData = JSON.parse(mpData); } catch { mpData = {}; } }
      mpData = mpData || {};
      const ty = mpData.trendyol;
      if (ty && (ty.status === "PENDING_APPROVAL" || lp.trendyol_last_error?.includes("inceleniyor") || lp.trendyol_last_error?.includes("kuyruğunda"))) {
        const batchId = ty.batchRequestId;
        let batchResolved = false;

        // 1. Actively query Trendyol batch-requests API to capture real validation / rejection reasons
        if (batchId) {
          try {
            const batchCheck = await axios.get(
              `https://apigw.trendyol.com/integration/product/sellers/${merchantId}/products/batch-requests/${batchId}`,
              { auth: tyAuth, headers: tyHeaders, timeout: 7000 }
            );
            const bData = batchCheck.data;
            const items = bData?.items || [];
            const bItem = items[0];

            if (bItem?.status === "SUCCESS" || (bData?.status === "COMPLETED" && (bData?.failedItemCount === 0 || (Number(bData?.itemCount) > 0 && !bItem?.failureReasons?.length)))) {
              // Batch succeeded on Trendyol! Check if live listing is ready by barcode (Product V2)
              const cleanBc = String(lp.barcode || lp.sku || "").trim();
              try {
                const foundItem = await this.getProductByBarcode(settings, cleanBc);
                if (foundItem) {
                  const isApproved = Boolean(foundItem.approved);
                  const isRejected = Boolean(foundItem.rejected);
                  const cid = String(foundItem.contentId || foundItem.productContentId || foundItem.productCode || foundItem.id || "");
                  const rawU = String(foundItem.productUrl || "");
                  const pUrl = (rawU.startsWith("http") && /-p-\d+/.test(rawU)) ? rawU : (isApproved && /^\d+$/.test(cid) ? `https://www.trendyol.com/-p-${cid}` : null);
                  const onSale = isApproved && !isRejected && Boolean(foundItem.onSale) && Number(foundItem.quantity || 0) > 0;

                  ty.status = isRejected ? "ERROR" : (onSale ? "ACTIVE" : (isApproved ? "INACTIVE" : "PENDING_APPROVAL"));
                  ty.approved = isApproved;
                  ty.rejected = isRejected;
                  ty.onSale = onSale;
                  ty.contentId = isApproved ? (cid || null) : null;
                  ty.productUrl = isApproved ? pUrl : null;
                  ty.lastError = isRejected
                    ? `Trendyol Reddi: ${formatRejectReasons(foundItem)}`
                    : (onSale ? null : (isApproved ? "Onaylı, satış dışı." : "Trendyol katalog onay kuyruğunda inceleniyor."));
                  ty.lastSync = new Date().toISOString();

                  await poolInstance.query(
                    "UPDATE products SET is_trendyol_active = $1, trendyol_id = $2, trendyol_url = $3, trendyol_last_error = $4, marketplace_data = $5 WHERE id = $6 AND store_id = $7",
                    [onSale, ty.contentId, ty.productUrl, ty.lastError, JSON.stringify(mpData), lp.id, storeId]
                  );
                  batchResolved = true;
                  if (isRejected) rejectedCount++;
                  else if (onSale) activeCount++;
                  else pendingCount++;
                }
              } catch (bcErr) {}
            } else if (bItem?.status === "FAILED" || (bData?.status === "COMPLETED" && (bItem?.failureReasons?.length > 0 || bData?.failedItemCount > 0))) {
              const rawErr = bItem?.failureReasons?.join(" | ") || bData?.failureReasons?.join(" | ") || "Trendyol katalog doğrulamasından geçemedi.";
              ty.status = "ERROR";
              ty.lastError = `Trendyol Reddi: ${rawErr}`;
              ty.lastSync = new Date().toISOString();
              await poolInstance.query(
                "UPDATE products SET is_trendyol_active = false, trendyol_last_error = $1, marketplace_data = $2 WHERE id = $3 AND store_id = $4",
                [ty.lastError, JSON.stringify(mpData), lp.id, storeId]
              );
              batchResolved = true;
              rejectedCount++;
            }
          } catch (bCheckErr: any) {
            // Transient network issue on batch poll, keep in current state
          }
        }

        // 2. Only if age > 48 hours and batch not resolved, mark as stale error
        if (!batchResolved) {
          const lastSync = ty.lastSync ? new Date(ty.lastSync).getTime() : 0;
          const ageMs = lastSync > 0 ? (Date.now() - lastSync) : Infinity;
          if (ageMs > 48 * 60 * 60 * 1000) {
            ty.status = "ERROR";
            ty.lastError = "Ürün Trendyol kataloğunda bulunamadı (Geçersiz kategori veya aktarım hatası. Kategori eşleştirmesini kontrol edip tekrar aktarınız).";
            await poolInstance.query(
              "UPDATE products SET is_trendyol_active = false, trendyol_last_error = $1, marketplace_data = $2 WHERE id = $3 AND store_id = $4",
              [ty.lastError, JSON.stringify(mpData), lp.id, storeId]
            );
          }
        }
      }
    }

    // Clean up phantom URLs (e.g. https://www.trendyol.com/-p-) for any product without a real live URL
    await poolInstance.query(
      `UPDATE products 
       SET trendyol_url = NULL, trendyol_id = NULL
       WHERE store_id = $1 AND (trendyol_url = 'https://www.trendyol.com/-p-' OR trendyol_url LIKE '%-p-' OR trendyol_url LIKE '%-p-null%')`,
      [storeId]
    );

    // Push updated prices and stocks in batch for active matched listings where price/stock differed
    if (options.syncPrices !== false && priceSyncBatch.length > 0) {
      await this.updatePriceAndInventoryBatch(settings, priceSyncBatch).catch((err) => {
        console.warn("[Trendyol Batch Price/Stock Sync Warning]:", err?.message || err);
      });
    }

    return {
      success: true,
      matchedCount,
      activeCount,
      pendingCount,
      rejectedCount,
      totalRemote: remoteProducts.length,
      message: `Trendyol mağazası tarandı: ${matchedCount} ürün doğrulandı (${activeCount} aktif satışta, ${pendingCount} katalog onayında, ${rejectedCount} katalog reddi).`
    };
  }
}
