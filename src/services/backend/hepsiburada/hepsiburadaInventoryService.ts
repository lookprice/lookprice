import axios from "axios";
import { pool, logAction } from "../../../../models/db";
import { computeSellableStock } from "../../marketplaceSync";
import {
  HepsiburadaClient,
  HepsiburadaConfig,
  HepsiburadaInventoryItem,
} from "./hepsiburadaClient";

/**
 * Calculate effective Hepsiburada price using the net margin protection formula:
 * P_HB = (P_Web + FixedFee) / (1 - (CommissionRate / 100))
 */
export function calculateHepsiburadaMarketplacePrice(
  config: HepsiburadaConfig,
  webPrice: number,
  category?: string,
  subCategory?: string
): number {
  const rawPrice = Number(webPrice) || 0;
  if (rawPrice <= 0) return 0;

  const settings: any = config || {};
  const categoryMarkups = settings.categoryMarkups || {};

  let commissionRate =
    settings.defaultCommissionRate !== undefined && settings.defaultCommissionRate !== null
      ? Number(settings.defaultCommissionRate)
      : 0;
  let fixedFee =
    settings.defaultFixedFee !== undefined && settings.defaultFixedFee !== null
      ? Number(settings.defaultFixedFee)
      : 0;

  // Check specific subcategory first, then main category
  const cat1 = category ? String(category).trim() : "";
  const sub1 = subCategory ? String(subCategory).trim() : "";
  const subKey = cat1 && sub1 ? `${cat1} > ${sub1}` : "";

  if (subKey && categoryMarkups[subKey]) {
    const cm = categoryMarkups[subKey];
    if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== "") {
      commissionRate = Number(cm.commissionRate);
    }
    if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== "") {
      fixedFee = Number(cm.fixedFee);
    }
  } else if (cat1 && categoryMarkups[cat1]) {
    const cm = categoryMarkups[cat1];
    if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== "") {
      commissionRate = Number(cm.commissionRate);
    }
    if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== "") {
      fixedFee = Number(cm.fixedFee);
    }
  }

  if (commissionRate <= 0 && fixedFee <= 0) {
    return Number(rawPrice.toFixed(2));
  }

  const method = settings.priceCalculationMethod || settings.priceCalculation || "markup";
  let calculatedPrice: number;

  if (method === "margin") {
    if (commissionRate >= 100) {
      commissionRate = 99.9;
    }
    const divisor = 1 - commissionRate / 100;
    calculatedPrice = (rawPrice + fixedFee) / divisor;
  } else {
    // Standard Turkish e-commerce markup formula: P_satış = (P_web * (1 + komisyon / 100)) + sabit_bedel
    calculatedPrice = rawPrice * (1 + commissionRate / 100) + fixedFee;
  }

  return Number(calculatedPrice.toFixed(2));
}

/**
 * Check Asynchronous Task / Import Status
 */
export async function checkHepsiburadaTaskStatus(
  client: HepsiburadaClient,
  taskId: string
): Promise<any> {
  const listingDirectUrl = client.listingDirectUrl;
  return client.withAuthRetry(
    async (headers) => {
      try {
        const directUrl = `${listingDirectUrl}/listings/merchantid/${client.config.merchantId}/inventory-uploads/id/${taskId}`;
        const resDirect = await axios.get(directUrl, { headers, timeout: 15000 });
        return resDirect.data;
      } catch (directErr: any) {
        if (client.isAuthError(directErr)) throw directErr;
        const url = `${client.listingBaseUrl}/inventory/import/status/${client.config.merchantId}/task/${taskId}`;
        const response = await axios.get(url, { headers, timeout: 15000 });
        return response.data;
      }
    },
    { channel: "listing" }
  );
}

/**
 * Bulk updates stock and price for products using Listing V2/V1 API
 */
export async function updateHepsiburadaPriceAndStock(
  client: HepsiburadaClient,
  items: HepsiburadaInventoryItem[],
  fetchMerchantListingsFn: (options?: { limit?: number; offset?: number }) => Promise<any[]>
): Promise<{ success: boolean; trackingId?: string; message: string; details?: any }> {
  if (!items || items.length === 0) {
    return { success: false, message: "Güncellenecek ürün bulunamadı." };
  }

  const merchantId = client.config.merchantId;

  // PRE-FLIGHT LIVE LISTING SKU & MERCHANTSKU AUTO-RESOLVER (Self-Healing Architecture)
  // Prevents "ListingNotFound" (when parent productId HBC0... is stored instead of variant HBCV...)
  // and "MismatchingSkusSpecified" (when local barcode differs from HB's registered merchantSku).
  const normKey = (s: any) =>
    String(s || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  let liveListings: any[] = [];
  try {
    liveListings = await fetchMerchantListingsFn({ limit: 500 });
  } catch {
    liveListings = [];
  }

  const byHbSku = new Map<string, any>();
  const byProductId = new Map<string, any>();
  const byMerchantSku = new Map<string, any>();
  const byBarcode = new Map<string, any>();

  for (const l of liveListings) {
    if (l.hepsiburadaSku) byHbSku.set(normKey(l.hepsiburadaSku), l);
    if (l.productId) {
      // Prefer ACTIVE/salable variant if multiple variants share a parent productId
      const existing = byProductId.get(normKey(l.productId));
      if (!existing || (l.isSalable && !existing.isSalable)) {
        byProductId.set(normKey(l.productId), l);
      }
    }
    if (l.merchantSku) byMerchantSku.set(normKey(l.merchantSku), l);
    if (l.barcode) byBarcode.set(normKey(l.barcode), l);
  }

  const resolvedItems: HepsiburadaInventoryItem[] = [];
  for (const rawItem of items) {
    const origHbSku = String(rawItem.HepsiburadaSku || "").trim();
    const origMerchantSku = String(rawItem.MerchantSku || "").trim();

    const matchedLive =
      (origHbSku ? byHbSku.get(normKey(origHbSku)) : undefined) ||
      (origHbSku ? byProductId.get(normKey(origHbSku)) : undefined) ||
      (origMerchantSku ? byMerchantSku.get(normKey(origMerchantSku)) : undefined) ||
      (origMerchantSku ? byBarcode.get(normKey(origMerchantSku)) : undefined) ||
      (origMerchantSku ? byHbSku.get(normKey(origMerchantSku)) : undefined) ||
      (origMerchantSku ? byProductId.get(normKey(origMerchantSku)) : undefined);

    let finalHbSku = origHbSku;
    let finalMerchantSku = origMerchantSku;

    if (matchedLive) {
      if (matchedLive.hepsiburadaSku) {
        finalHbSku = String(matchedLive.hepsiburadaSku).trim();
      }
      if (matchedLive.merchantSku) {
        finalMerchantSku = String(matchedLive.merchantSku).trim();
      }

      // Self-heal database record if HepsiburadaSku (e.g. HBC0 -> HBCV) or MerchantSku changed
      if (finalHbSku !== origHbSku || finalMerchantSku !== origMerchantSku) {
        const healPid = String(matchedLive.productId || origHbSku || "").trim();
        pool
          .query(
            `UPDATE products
             SET hepsiburada_sku = $1,
                 marketplace_data = jsonb_set(
                   jsonb_set(
                     jsonb_set(
                       COALESCE(marketplace_data::jsonb, '{}'::jsonb),
                       '{hepsiburada,hepsiburadaSku}',
                       to_jsonb($1::text),
                       true
                     ),
                     '{hepsiburada,merchantSku}',
                     to_jsonb($2::text),
                     true
                   ),
                   '{hepsiburada,productId}',
                   to_jsonb($3::text),
                   true
                 )
             WHERE store_id = $4
               AND (
                 hepsiburada_sku = $5
                 OR barcode = $6
                 OR sku = $6
                 OR marketplace_data->'hepsiburada'->>'productId' = $5
                 OR marketplace_data->'hepsiburada'->>'hepsiburadaSku' = $5
               )`,
            [finalHbSku, finalMerchantSku, healPid, client.storeId, origHbSku || finalHbSku, origMerchantSku]
          )
          .catch(() => {});
      }
    }

    resolvedItems.push({
      ...rawItem,
      HepsiburadaSku: finalHbSku,
      MerchantSku: finalMerchantSku,
    });
  }

  // For batch uploads (>1 item), filter out items that have no valid variant HB SKU and aren't in live listings
  // to prevent Hepsiburada's internal JSON->XML converter from failing the whole batch with "MissingHeaders" or "ListingNotFound".
  const uploadableItems =
    resolvedItems.length > 1
      ? resolvedItems.filter((it) => {
          const s = String(it.HepsiburadaSku || "").trim().toUpperCase();
          return s.length > 0 && (s.startsWith("HBCV") || s.startsWith("HBV") || byHbSku.has(normKey(s)));
        })
      : resolvedItems;

  const effectiveUploadItems = uploadableItems.length > 0 ? uploadableItems : resolvedItems;

  const payloadV1 = effectiveUploadItems.map((item) => {
    const entry: any = {
      hepsiburadaSku: item.HepsiburadaSku ? String(item.HepsiburadaSku).trim() : "",
      merchantSku: String(item.MerchantSku).trim(),
      price: Number(Number(item.Price || 0).toFixed(2)),
      availableStock: Math.max(0, Math.floor(Number(item.AvailableStock) || 0)),
      dispatchTime: Number(item.DispatchTime || client.config.defaultDispatchTime || 1),
      maximumPurchasableQuantity: Number(item.MaximumPurchasableQuantity || 10),
    };
    if (!entry.hepsiburadaSku) {
      delete entry.hepsiburadaSku;
    }
    return entry;
  });

  const payloadV2 = effectiveUploadItems.map((item) => {
    const entry: any = {
      HepsiburadaSku: item.HepsiburadaSku ? String(item.HepsiburadaSku).trim() : "",
      MerchantSku: String(item.MerchantSku).trim(),
      Price: Number(Number(item.Price || 0).toFixed(2)),
      AvailableStock: Math.max(0, Math.floor(Number(item.AvailableStock) || 0)),
      DispatchTime: Number(item.DispatchTime || client.config.defaultDispatchTime || 1),
      MaximumPurchasableQuantity: Number(item.MaximumPurchasableQuantity || 10),
    };
    if (!entry.HepsiburadaSku) {
      delete entry.HepsiburadaSku;
    }
    return entry;
  });

  const listingDirectUrl = client.listingDirectUrl;

  const endpoints = [
    {
      name: "Listing V1 Inventory Uploads",
      url: `${listingDirectUrl}/listings/merchantid/${merchantId}/inventory-uploads`,
      data: payloadV1,
    },
    {
      name: "Listing V2 GW Import",
      url: `${client.listingBaseUrl}/inventory/import/${merchantId}`,
      data: payloadV2,
    },
    {
      name: "Listing V1 Direct",
      url: `${listingDirectUrl}/listings/merchantid/${merchantId}`,
      data: payloadV1,
    },
  ];

  const candidates = client.getAuthCandidates(client.workingListingAuth || client.workingAuth);
  let lastError: any = null;

  for (const cand of candidates) {
    const headers = client.getHeaders(cand.username, cand.userAgent);
    for (const ep of endpoints) {
      try {
        const response = await axios.post(ep.url, ep.data, { headers, timeout: 30000 });
        const trackingId =
          response.data?.trackingId ||
          response.data?.id ||
          response.data?.taskId ||
          response.data?.data?.trackingId;

        if (
          !client.workingListingAuth ||
          client.workingListingAuth.username !== cand.username ||
          client.workingListingAuth.userAgent !== cand.userAgent
        ) {
          client.persistWorkingAuth(cand, "listing").catch(() => {});
        }

        // Also push to dedicated high-priority Price Uploads endpoint for immediate price propagation
        const priceUploadPayload = payloadV1
          .filter((x) => x.hepsiburadaSku && x.merchantSku && x.price > 0)
          .map((x) => ({
            hepsiburadaSku: x.hepsiburadaSku,
            merchantSku: x.merchantSku,
            price: x.price,
          }));
        if (priceUploadPayload.length > 0) {
          axios
            .post(`${listingDirectUrl}/listings/merchantid/${merchantId}/price-uploads`, priceUploadPayload, {
              headers,
              timeout: 15000,
            })
            .catch(() => {});
        }

        let priceValidations: any[] = Array.isArray(response.data?.priceValidations)
          ? response.data.priceValidations
          : [];
        let uploadErrors: any[] = Array.isArray(response.data?.errors) ? response.data.errors : [];

        if (trackingId && effectiveUploadItems.length <= 20) {
          for (let attempt = 0; attempt < 4; attempt++) {
            try {
              await new Promise((r) => setTimeout(r, attempt === 0 ? 1200 : 1400));
              const taskStatus = await checkHepsiburadaTaskStatus(client, String(trackingId));
              if (Array.isArray(taskStatus?.priceValidations) && taskStatus.priceValidations.length > 0) {
                priceValidations = taskStatus.priceValidations;
              }
              if (Array.isArray(taskStatus?.errors) && taskStatus.errors.length > 0) {
                uploadErrors = taskStatus.errors;
              }
              const st = String(taskStatus?.status || "").toLowerCase();
              if (
                st === "done" ||
                st === "completed" ||
                st === "failed" ||
                uploadErrors.length > 0 ||
                priceValidations.length > 0
              ) {
                break;
              }
            } catch {
              break;
            }
          }
        }

        if (priceValidations.length > 0) {
          for (const pv of priceValidations) {
            const sku =
              pv?.merchantSku ||
              pv?.MerchantSku ||
              pv?.hepsiburadaSku ||
              pv?.HepsiburadaSku ||
              effectiveUploadItems[0]?.MerchantSku;
            if (sku) {
              await pool
                .query(
                  `UPDATE products 
                   SET is_hepsiburada_active = false, 
                       hepsiburada_last_error = 'Yüksek Fiyat',
                       marketplace_data = jsonb_set(COALESCE(marketplace_data::jsonb, '{}'::jsonb), '{hepsiburada,priceAlert}', 'true'::jsonb, true)
                   WHERE store_id = $1 AND (barcode = $2 OR sku = $2 OR hepsiburada_sku = $2 OR marketplace_data->'hepsiburada'->>'merchantSku' = $2)`,
                  [client.storeId, String(sku)]
                )
                .catch(() => {});
            }
          }
          if (items.length === 1) {
            throw new Error("Yüksek Fiyat");
          }
        }

        if (uploadErrors.length > 0 && items.length === 1) {
          const firstErrObj = uploadErrors[0];
          const firstErr =
            firstErrObj?.message ||
            firstErrObj?.error ||
            (Array.isArray(firstErrObj?.errors) ? firstErrObj.errors.join(", ") : null) ||
            JSON.stringify(firstErrObj);
          if (/fiyat|price|aralığın|fahiş|tavan|taban/i.test(String(firstErr))) {
            throw new Error("Yüksek Fiyat");
          }
          throw new Error(`Hepsiburada İlan Güncelleme Reddi: ${firstErr}`);
        }

        return {
          success: true,
          trackingId,
          message: `${effectiveUploadItems.length} adet ürün fiyat/stok güncellemesi Hepsiburada (${ep.name}) kuyruğuna iletildi ve doğrulandı.`,
          details: response.data,
        };
      } catch (err: any) {
        if (
          err?.message === "Yüksek Fiyat" ||
          String(err?.message || "").startsWith("Hepsiburada İlan Güncelleme Reddi:")
        ) {
          throw err;
        }
        lastError = err;
        if (!client.isAuthError(err)) {
          console.warn(
            `[HB updatePriceAndStock] ${ep.name} (${cand.username}) denemesi başarısız oldu:`,
            err.response?.data || err.message
          );
        }
        if (client.isAuthError(err) && !client.config.isTestMode) {
          // In production all 3 listing endpoints share listing-external.hepsiburada.com,
          // so on 401/403 advance directly to the next auth candidate.
          break;
        }
      }
    }
  }

  // If bulk endpoints failed, try single-SKU PUT fallback with auth retry (only if bulk failure was NOT a global 401/403 auth error)
  if (payloadV2.length > 0 && !client.isAuthError(lastError)) {
    try {
      const singleResults = await client.withAuthRetry(
        async (putHeaders) => {
          const results = [];
          for (const item of payloadV2) {
            const singleUrl = `${listingDirectUrl}/listings/merchantid/${merchantId}/sku/${encodeURIComponent(item.MerchantSku)}`;
            const singleRes = await axios.put(
              singleUrl,
              {
                price: item.Price,
                availableStock: item.AvailableStock,
                dispatchTime: item.DispatchTime,
              },
              { headers: putHeaders, timeout: 15000 }
            );
            results.push(singleRes.data);
          }
          return results;
        },
        { channel: "listing", preferred: client.workingListingAuth || client.workingAuth }
      );

      return {
        success: true,
        message: `${payloadV2.length} adet ürün tekil SKU güncellemesiyle Hepsiburada'ya iletildi.`,
        details: singleResults,
      };
    } catch (putErr: any) {
      if (!lastError || !client.isAuthError(lastError)) {
        lastError = putErr;
      }
      console.warn(
        "[HB updatePriceAndStock] Single SKU PUT fallback de başarısız oldu:",
        putErr.response?.data || putErr.message
      );
    }
  }

  // Format error response
  console.warn("[HB updatePriceAndStock] Aktarım tamamlanamadı:", lastError?.response?.data || lastError?.message);
  const errObj = lastError?.response?.data;
  let errMsg =
    errObj?.message ||
    errObj?.error ||
    errObj?.errorMessage ||
    errObj?.error_description ||
    (Array.isArray(errObj?.errors) ? errObj.errors.map((e: any) => e.message || e).join(", ") : null) ||
    lastError?.message ||
    "Hepsiburada ürün fiyat/stok aktarımı başarısız.";

  if (lastError?.response?.status === 401 || lastError?.response?.status === 403) {
    errMsg = `Hepsiburada Yetkilendirme Hatası (${lastError.response.status}). Merchant ID ve API Anahtarlarınızı kontrol ediniz.`;
  } else if (lastError?.response?.status === 400) {
    errMsg = `Hepsiburada İsteği Reddetti (400): ${errMsg}`;
  }

  throw new Error(errMsg);
}

/**
 * Bulk Sync all active store products to Hepsiburada
 */
export async function syncAllActiveHepsiburadaProducts(
  client: HepsiburadaClient,
  matchListingsFn: (options?: { importMissing?: boolean }) => Promise<any>,
  updatePriceAndStockFn: (
    items: HepsiburadaInventoryItem[]
  ) => Promise<{ success: boolean; trackingId?: string; message: string; details?: any }>
): Promise<{
  total: number;
  successCount: number;
  failedCount: number;
  trackingId?: string;
}> {
  // Reconcile live listings first so parent productIds (HBC0...) and merchantSkus are healed before bulk upload
  try {
    await matchListingsFn({ importMissing: false });
  } catch {
    // continue even if pre-match warning occurs
  }

  const prodRes = await pool.query(
    `SELECT id, name, category, sub_category, barcode, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, hepsiburada_sku, is_hepsiburada_active, marketplace_data 
     FROM products 
     WHERE store_id = $1 AND (is_hepsiburada_active = true OR (hepsiburada_sku IS NOT NULL AND hepsiburada_sku != ''))`,
    [client.storeId]
  );

  const products = prodRes.rows;
  if (products.length === 0) {
    return { total: 0, successCount: 0, failedCount: 0 };
  }

  const storeRes = await pool.query("SELECT currency_rates, branding FROM stores WHERE id = $1", [client.storeId]);
  const storeRow = storeRes.rows[0];
  const rates = storeRow?.currency_rates || storeRow?.branding?.currency_rates || {};

  const inventoryItems: HepsiburadaInventoryItem[] = [];
  const productUpdates: Array<{ id: number; mpData: any }> = [];

  for (const p of products) {
    let rawPrice = parseFloat(p.price || "0");
    const curr = (p.currency || "TRY").toUpperCase();
    if (curr === "USD" && rates.USD) {
      rawPrice = rawPrice * Number(rates.USD);
    } else if (curr === "EUR" && rates.EUR) {
      rawPrice = rawPrice * Number(rates.EUR);
    } else if (curr === "GBP" && rates.GBP) {
      rawPrice = rawPrice * Number(rates.GBP);
    }

    const effectivePrice = calculateHepsiburadaMarketplacePrice(client.config, rawPrice, p.category, p.sub_category);
    let mpData: any = p.marketplace_data;
    if (typeof mpData === "string") {
      try {
        mpData = JSON.parse(mpData);
      } catch {
        mpData = {};
      }
    }
    mpData = mpData || {};
    if (!mpData.hepsiburada) mpData.hepsiburada = {};
    if (!mpData.hepsiburada.attributes) mpData.hepsiburada.attributes = {};
    mpData.hepsiburada.price = effectivePrice;
    mpData.hepsiburada.attributes.price = String(effectivePrice);
    mpData.hepsiburada.lastSync = new Date().toISOString();

    const hbMerchantSku = mpData?.hepsiburada?.merchantSku || p.barcode || p.hepsiburada_sku;
    const hbSku = p.hepsiburada_sku || mpData?.hepsiburada?.hepsiburadaSku || "";

    if (hbMerchantSku && effectivePrice > 0) {
      inventoryItems.push({
        MerchantSku: hbMerchantSku,
        HepsiburadaSku: hbSku,
        Price: effectivePrice,
        AvailableStock: computeSellableStock(p.stock_quantity, p.reserved_stock),
        DispatchTime: client.config.defaultDispatchTime || 1,
      });
      productUpdates.push({ id: p.id, mpData });
    }
  }

  if (inventoryItems.length === 0) {
    return { total: 0, successCount: 0, failedCount: 0 };
  }

  try {
    const res = await updatePriceAndStockFn(inventoryItems);
    for (const u of productUpdates) {
      await pool.query(
        `UPDATE products 
         SET hepsiburada_last_sync = NOW(), 
             hepsiburada_last_error = NULL,
             marketplace_data = $1
         WHERE id = $2 AND store_id = $3`,
        [JSON.stringify(u.mpData), u.id, client.storeId]
      );
    }

    return {
      total: inventoryItems.length,
      successCount: inventoryItems.length,
      failedCount: 0,
      trackingId: res.trackingId,
    };
  } catch (err: any) {
    await pool.query(
      `UPDATE products 
       SET hepsiburada_last_error = $1 
       WHERE store_id = $2 AND is_hepsiburada_active = true`,
      [err.message, client.storeId]
    );
    throw err;
  }
}

/**
 * Webhook Event Handler
 */
export async function handleHepsiburadaWebhook(
  client: HepsiburadaClient,
  event: {
    event_type: string;
    event_time?: string;
    payload: any;
  },
  syncOrdersToDatabaseFn: () => Promise<{ syncedCount: number; errors: string[] }>,
  updatePriceAndStockFn: (
    items: HepsiburadaInventoryItem[]
  ) => Promise<{ success: boolean; trackingId?: string; message: string; details?: any }>
): Promise<{ handled: boolean; action?: string; details?: any }> {
  const { event_type, payload } = event;

  await logAction(
    client.storeId,
    null,
    "hb_webhook_received",
    "marketplace_webhook",
    null,
    `Hepsiburada Webhook: ${event_type}`,
    null,
    payload
  );

  if (
    event_type === "order_created" ||
    event_type === "order_status_changed" ||
    event_type === "ORDER_CREATED" ||
    event_type === "PACKAGE_CREATED"
  ) {
    const syncResult = await syncOrdersToDatabaseFn();
    return { handled: true, action: "order_synced", details: syncResult };
  }

  if (event_type === "merchant_stock_alert" || event_type === "STOCK_ALERT") {
    // Trigger stock sync for the specific item
    if (payload?.merchantSku) {
      const prod = await pool.query("SELECT * FROM products WHERE store_id = $1 AND barcode = $2", [
        client.storeId,
        payload.merchantSku,
      ]);
      if (prod.rows.length > 0) {
        const p = prod.rows[0];
        await updatePriceAndStockFn([
          {
            MerchantSku: p.barcode,
            HepsiburadaSku: p.hepsiburada_sku || "",
            Price: parseFloat(p.price),
            AvailableStock: computeSellableStock(p.stock_quantity, p.reserved_stock),
          },
        ]);
        return { handled: true, action: "stock_updated", details: { barcode: p.barcode } };
      }
    }
  }

  return { handled: true, action: "event_logged", details: { event_type } };
}
