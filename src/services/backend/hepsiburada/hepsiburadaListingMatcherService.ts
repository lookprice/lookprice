import axios from "axios";
import { pool } from "../../../../models/db";
import { buildHepsiburadaProductUrl } from "../../../utils/marketplaceUrls";
import { HepsiburadaClient } from "./hepsiburadaClient";

function normalizeMatchString(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Fetch All Active Merchant Listings from Hepsiburada
 * Queries Hepsiburada Listing API endpoints to retrieve all live/existing products of this merchant
 */
export async function fetchHepsiburadaMerchantListings(
  client: HepsiburadaClient,
  options?: { limit?: number; offset?: number }
): Promise<any[]> {
  const merchantId = (client.config.merchantId || "").trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(merchantId);
  if (!merchantId || !isUuid) {
    return [];
  }

  const listingDirectUrl = client.listingDirectUrl;

  const allListingsMap = new Map<string, any>();
  let offset = 0;
  const limit = options?.limit || 100;
  let totalCount = 0;
  let activeHeaders: Record<string, string> | null = null;

  // Direct paginated fetch from official Listing API with auth fallback on page 0
  try {
    while (true) {
      const url = `${listingDirectUrl}/listings/merchantid/${merchantId}?limit=${limit}&offset=${offset}`;
      let res: any;
      if (!activeHeaders) {
        res = await client.withAuthRetry(
          async (hdrs) => {
            const r = await axios.get(url, { headers: hdrs, timeout: 10000 });
            activeHeaders = hdrs;
            return r;
          },
          { channel: "listing" }
        );
      } else {
        res = await axios.get(url, { headers: activeHeaders, timeout: 10000 });
      }
      const rawItems =
        res.data?.listings || res.data?.items || res.data?.data || (Array.isArray(res.data) ? res.data : []);
      totalCount = res.data?.totalCount || rawItems.length;

      if (Array.isArray(rawItems) && rawItems.length > 0) {
        for (const item of rawItems) {
          const hbSku = String(item.hepsiburadaSku || item.HepsiburadaSku || item.sku || item.hbSku || "").trim();
          const merchantSku = String(
            item.merchantSku || item.MerchantSku || item.barcode || item.Barcode || item.stockCode || ""
          ).trim();
          const productId = String(item.productId || item.ProductId || "").trim();
          const key = hbSku || merchantSku;
          if (key && !allListingsMap.has(key)) {
            allListingsMap.set(key, {
              hepsiburadaSku: hbSku,
              merchantSku: merchantSku,
              productId: productId,
              barcode: merchantSku || item.barcode || item.Barcode || hbSku,
              productName: item.productName || item.name || item.title || item.UrunAdi || "",
              price: parseFloat(item.price || item.Price || item.salePrice || 0) || 0,
              availableStock: parseInt(
                item.availableStock ?? item.AvailableStock ?? item.stock ?? item.salableStock ?? 0,
                10
              ),
              dispatchTime: item.dispatchTime || item.DispatchTime || 1,
              cargoCompany: item.cargoCompany1 || item.cargoCompany || "",
              status: item.status || (item.isSalable ? "ACTIVE" : item.isSuspended ? "SUSPENDED" : "LOCKED"),
              isSalable: Boolean(item.isSalable),
              isSuspended: Boolean(item.isSuspended),
              isLocked: Boolean(item.isLocked),
              lockReasons: Array.isArray(item.lockReasons) ? item.lockReasons : [],
              deactivationReasons: Array.isArray(item.deactivationReasons) ? item.deactivationReasons : [],
              freezeReasons: Array.isArray(item.freezeReasons) ? item.freezeReasons : [],
              priceIncreaseDisabled: Boolean(item.priceIncreaseDisabled),
              raw: item,
            });
          }
        }
      }

      if (
        !Array.isArray(rawItems) ||
        rawItems.length === 0 ||
        rawItems.length < limit ||
        allListingsMap.size >= totalCount ||
        offset > 2000
      ) {
        break;
      }
      offset += rawItems.length;
    }
  } catch {
    // Gracefully stop paginated listing fetch if unauthorized or empty
  }

  return Array.from(allListingsMap.values());
}

/**
 * Match Hepsiburada Merchant Listings with Local Store Products
 * Automatically pairs Hepsiburada active items with local database products by barcode/SKU/name
 * and can import missing products directly into the store catalog.
 */
export async function matchHepsiburadaListingsWithStoreProducts(
  client: HepsiburadaClient,
  options: { importMissing?: boolean } | undefined,
  calculatePriceFn: (webPrice: number, category?: string, subCategory?: string) => number
): Promise<{
  success: boolean;
  totalListings: number;
  matchedCount: number;
  importedCount: number;
  updatedCount: number;
  message: string;
  items: any[];
}> {
  const listings = await fetchHepsiburadaMerchantListings(client);
  if (listings.length === 0) {
    return {
      success: true,
      totalListings: 0,
      matchedCount: 0,
      importedCount: 0,
      updatedCount: 0,
      message: "Hepsiburada hesabınızda listelenmiş ürün bulunamadı veya API bağlantısı ile liste boş döndü.",
      items: [],
    };
  }

  const storeRateRes = await pool.query(
    "SELECT currency_rates, hepsiburada_settings, branding->'currency_rates' as branding_currency_rates, branding->'hepsiburada_settings' as branding_hb_settings FROM stores WHERE id = $1",
    [client.storeId]
  );
  const storeRow = storeRateRes.rows[0] || {};
  let brRates: any = storeRow.branding_currency_rates || {};
  if (typeof brRates === "string") {
    try {
      brRates = JSON.parse(brRates);
    } catch {
      brRates = {};
    }
  }
  let dbRates: any = storeRow.currency_rates || {};
  if (typeof dbRates === "string") {
    try {
      dbRates = JSON.parse(dbRates);
    } catch {
      dbRates = {};
    }
  }
  let hbDbCfg: any = storeRow.hepsiburada_settings || {};
  if (typeof hbDbCfg === "string") {
    try {
      hbDbCfg = JSON.parse(hbDbCfg);
    } catch {
      hbDbCfg = {};
    }
  }
  let hbBrCfg: any = storeRow.branding_hb_settings || {};
  if (typeof hbBrCfg === "string") {
    try {
      hbBrCfg = JSON.parse(hbBrCfg);
    } catch {
      hbBrCfg = {};
    }
  }
  const ownHbSellerName = String(
    client.config?.merchantName ||
      client.config?.storeName ||
      hbDbCfg?.merchantName ||
      hbDbCfg?.storeName ||
      hbBrCfg?.merchantName ||
      hbBrCfg?.storeName ||
      ""
  ).trim();
  const effectiveRates: Record<string, number> = {
    ...(brRates || {}),
    ...(dbRates || {}),
  };

  const prodRes = await pool.query(
    "SELECT id, name, barcode, sku, product_code, brand, price, currency, category, sub_category, stock_quantity, hepsiburada_sku, hepsiburada_url, is_hepsiburada_active, hepsiburada_last_error, marketplace_data, sector_data->'alternate_barcodes' as alternate_barcodes FROM products WHERE store_id = $1",
    [client.storeId]
  );
  const storeProducts = prodRes.rows;

  let matchedCount = 0;
  let importedCount = 0;
  let updatedCount = 0;
  const matchResults: any[] = [];

  const activeMatchedIds = new Set<number>();
  const sortedListings = [...listings].sort((a, b) => {
    const aLive = a.status === "ACTIVE" && a.isSalable !== false && Number(a.availableStock || 0) > 0 ? 1 : 0;
    const bLive = b.status === "ACTIVE" && b.isSalable !== false && Number(b.availableStock || 0) > 0 ? 1 : 0;
    return bLive - aLive;
  });

  for (const listing of sortedListings) {
    const hbSku = (listing.hepsiburadaSku || "").trim();
    const lPid = (listing.productId || "").trim();
    const mSku = (listing.merchantSku || "").trim();
    const barcode = (listing.barcode || "").trim();
    const pName = (listing.productName || "").trim();
    const cleanMSku = mSku.replace(/_\d+$/, "").replace(/-s$/i, "").trim();
    const mSkuDigits = mSku.replace(/\D/g, "");

    const availableProducts = storeProducts.filter((p) => !activeMatchedIds.has(p.id));

    // Tier 1: Exact HB-SKU, Parent Catalog ProductId (-pm-HBC0...), Exact Barcode, or Alternate Barcode
    let matchedProd = availableProducts.find((p) => {
      const pBarcode = (p.barcode || "").trim();
      const pHbSku = (p.hepsiburada_sku || "").trim();

      let rawAltBc = p.alternate_barcodes;
      if (typeof rawAltBc === "string") {
        try {
          rawAltBc = JSON.parse(rawAltBc);
        } catch {
          rawAltBc = [];
        }
      }
      const altBc = Array.isArray(rawAltBc) ? rawAltBc.map(String) : [];

      let mpData = p.marketplace_data;
      if (typeof mpData === "string") {
        try {
          mpData = JSON.parse(mpData);
        } catch {
          mpData = {};
        }
      }
      const mpHbSku = (mpData?.hepsiburada?.hepsiburadaSku || mpData?.hepsiburadaSku || "").trim();
      const mpHbPid = (mpData?.hepsiburada?.productId || "").trim();
      const mpHbMSku = (mpData?.hepsiburada?.merchantSku || "").trim();

      if (hbSku && pHbSku && normalizeMatchString(pHbSku) === normalizeMatchString(hbSku)) return true;
      if (hbSku && mpHbSku && normalizeMatchString(mpHbSku) === normalizeMatchString(hbSku)) return true;
      if (hbSku && mpHbPid && normalizeMatchString(mpHbPid) === normalizeMatchString(hbSku)) return true;
      if (lPid && pHbSku && normalizeMatchString(pHbSku) === normalizeMatchString(lPid)) return true;
      if (lPid && mpHbSku && normalizeMatchString(mpHbSku) === normalizeMatchString(lPid)) return true;
      if (lPid && mpHbPid && normalizeMatchString(mpHbPid) === normalizeMatchString(lPid)) return true;
      if (hbSku && pBarcode && normalizeMatchString(pBarcode) === normalizeMatchString(hbSku)) return true;

      if (mSku && pBarcode && normalizeMatchString(pBarcode) === normalizeMatchString(mSku)) return true;
      if (mSku && mpHbMSku && normalizeMatchString(mpHbMSku) === normalizeMatchString(mSku)) return true;
      if (barcode && pBarcode && normalizeMatchString(pBarcode) === normalizeMatchString(barcode)) return true;
      if (
        altBc.some(
          (b) =>
            normalizeMatchString(b) === normalizeMatchString(mSku) ||
            normalizeMatchString(b) === normalizeMatchString(barcode)
        )
      ) {
        return true;
      }
      return false;
    });

    // Tier 2: Exact SKU / Product Code / Digits-Only Barcode / Exact Product Name
    if (!matchedProd) {
      matchedProd = availableProducts.find((p) => {
        const pBarcode = (p.barcode || "").trim();
        const pBcDigits = pBarcode.replace(/\D/g, "");
        const pSku = (p.sku || "").trim();
        const pCode = (p.product_code || "").trim();
        const pNameStr = (p.name || "").trim();

        if (mSku && pSku && normalizeMatchString(pSku) === normalizeMatchString(mSku)) return true;
        if (mSku && pCode && normalizeMatchString(pCode) === normalizeMatchString(mSku)) return true;
        if (cleanMSku && pSku && normalizeMatchString(pSku) === normalizeMatchString(cleanMSku)) return true;
        if (cleanMSku && pCode && normalizeMatchString(pCode) === normalizeMatchString(cleanMSku)) return true;
        if (pName && pNameStr && normalizeMatchString(pNameStr) === normalizeMatchString(pName)) return true;

        if (mSkuDigits && mSkuDigits.length >= 8 && pBcDigits) {
          if (pBcDigits === mSkuDigits) return true;
          if (pBcDigits.endsWith(mSkuDigits) || mSkuDigits.endsWith(pBcDigits)) return true;
        }
        return false;
      });
    }

    // Tier 3: Clean Model / Part Number in Name, Code, Barcode with Capacity Conflict Guard
    if (
      !matchedProd &&
      cleanMSku &&
      cleanMSku.length >= 3 &&
      !cleanMSku.startsWith("HBCV") &&
      !cleanMSku.startsWith("HBV") &&
      !cleanMSku.startsWith("20025")
    ) {
      const capMatch = cleanMSku.match(
        /(?:^|[^0-9])(8|16|32|64|120|128|240|256|480|500|512|960|1000|2000)\s*(gb|g|tb)\b/i
      );
      const requiredCapNum = capMatch ? capMatch[1] : null;

      matchedProd = availableProducts.find((p) => {
        const pBarcode = (p.barcode || "").trim();
        const pSku = (p.sku || "").trim();
        const pCode = (p.product_code || "").trim();
        const pNameStr = (p.name || "").trim();

        // If listing merchantSku specifies a capacity (e.g. 120G, 64G), candidate product name must match that capacity
        if (requiredCapNum) {
          const capRegex = new RegExp(`(?:^|[^0-9])${requiredCapNum}\\s*(?:gb|g|tb)\\b`, "i");
          if (!capRegex.test(pNameStr) && !capRegex.test(pSku) && !capRegex.test(pCode)) {
            return false;
          }
        }

        const normClean = normalizeMatchString(cleanMSku);
        const normName = normalizeMatchString(pNameStr);
        const normBarcode = normalizeMatchString(pBarcode);
        const normSku = normalizeMatchString(pSku);
        const normCode = normalizeMatchString(pCode);

        if (normClean && normName && normName.includes(normClean)) return true;

        const tokens = cleanMSku
          .split(/[-_/ ]+/)
          .filter(
            (t) => t.length >= 3 && !["SSD", "USB", "KABLO", "GIGABIT", "DÖNÜŞTÜRÜCÜ"].includes(t.toUpperCase())
          );
        if (tokens.length > 0) {
          const allTokensInName = tokens.every((t) => normName && normName.includes(normalizeMatchString(t)));
          if (allTokensInName) return true;
        }

        if (!requiredCapNum) {
          if (
            normClean &&
            normCode &&
            (normCode === normClean || (normCode.length >= 5 && normClean.includes(normCode)) || normCode.includes(normClean))
          ) {
            return true;
          }
          if (
            normClean &&
            normSku &&
            (normSku === normClean || (normSku.length >= 5 && normClean.includes(normSku)) || normSku.includes(normClean))
          ) {
            return true;
          }
          if (
            normClean &&
            normBarcode &&
            (normBarcode === normClean || (normBarcode.length >= 6 && normBarcode.includes(normClean)))
          ) {
            return true;
          }

          for (const token of tokens) {
            const nTok = normalizeMatchString(token);
            if (
              nTok.length >= 5 &&
              ((normName && normName.includes(nTok)) || (normBarcode && normBarcode.includes(nTok)))
            ) {
              return true;
            }
          }

          const numPart = cleanMSku.replace(/^[a-zA-Z]+/, "");
          if (numPart && numPart.length >= 5) {
            if (normBarcode && normBarcode.includes(numPart)) return true;
            if (normName && normName.includes(numPart)) return true;
          }
        }

        return false;
      });
    }

    if (matchedProd) {
      activeMatchedIds.add(matchedProd.id);

      // Update matched product in database
      let mpData: any = matchedProd.marketplace_data;
      if (typeof mpData === "string") {
        try {
          mpData = JSON.parse(mpData);
        } catch {
          mpData = {};
        }
      }
      mpData = mpData || {};
      const resolvedPid = lPid || hbSku || mpData?.hepsiburada?.productId || matchedProd.hepsiburada_sku || "";
      const resolvedUrl =
        buildHepsiburadaProductUrl({
          name: matchedProd.name || pName || "urun",
          hepsiburadaSku: hbSku || matchedProd.hepsiburada_sku || mpData?.hepsiburada?.hepsiburadaSku || null,
          productId: lPid || mpData?.hepsiburada?.productId || null,
          fallbackSku: matchedProd.sku || matchedProd.product_code || null,
          barcode: matchedProd.barcode || null,
          sellerName: ownHbSellerName || null,
          fallbackToSearch: true,
        }) || undefined;

      const pPrice = Number(matchedProd.price || listing.price || 0);
      const pStock = Number(
        matchedProd.stock_quantity !== undefined ? matchedProd.stock_quantity : listing.availableStock || 0
      );
      const isLiveOnHb =
        listing.status === "ACTIVE" && listing.isSalable !== false && Number(listing.availableStock ?? pStock) > 0;
      const isManuallyUnpublished = mpData.hepsiburada?.manuallyUnpublished === true && !isLiveOnHb;
      const isValidForListing = !isManuallyUnpublished && pPrice > 0 && pStock > 0 && isLiveOnHb;

      let rawPriceTry = Number(matchedProd.price || 0);
      const curr = String(matchedProd.currency || "TRY").toUpperCase();
      if (curr === "USD" && effectiveRates.USD) rawPriceTry *= Number(effectiveRates.USD);
      else if (curr === "EUR" && effectiveRates.EUR) rawPriceTry *= Number(effectiveRates.EUR);
      else if (curr === "GBP" && effectiveRates.GBP) rawPriceTry *= Number(effectiveRates.GBP);

      const policyPrice =
        rawPriceTry > 0
          ? calculatePriceFn(rawPriceTry, matchedProd.category, matchedProd.sub_category)
          : Number(listing.price || 0);

      const allReasons: string[] = [
        ...(Array.isArray(listing.lockReasons) ? listing.lockReasons : []),
        ...(Array.isArray(listing.deactivationReasons) ? listing.deactivationReasons : []),
        ...(Array.isArray(listing.freezeReasons) ? listing.freezeReasons : []),
      ].map(String);

      let hbErrorMsg: string | null = null;
      let hbPriceAlert = false;
      let hbErrorType: string | null = null;

      if (!isValidForListing && !isManuallyUnpublished && pPrice > 0 && pStock > 0 && listing.status !== "PENDING_APPROVAL") {
        const hasPriceReason = allReasons.some((r) =>
          /price|fiyat|exorbitant|overpriced|maxprice|pricelimit|pricerange/i.test(r)
        );
        const prevErr = String(matchedProd.hepsiburada_last_error || "");
        const hadPriceErr = /yüksek fiyat|fiyat limiti|fahiş|aralığın dışında|tavan fiyat|pricevalidation/i.test(prevErr);

        if (hasPriceReason || hadPriceErr || (listing.priceIncreaseDisabled && allReasons.length === 0)) {
          hbErrorMsg = "Yüksek Fiyat";
          hbPriceAlert = true;
          hbErrorType = "HIGH_PRICE";
        } else if (allReasons.includes("BrandError")) {
          hbErrorMsg = "Marka Onayı";
          hbErrorType = "BRAND_ERROR";
        } else if (allReasons.includes("DesignViolation")) {
          hbErrorMsg = "İhlal Kısıtı";
          hbErrorType = "DESIGN_VIOLATION";
        } else if (allReasons.includes("ProvidedCounterfeitProduct")) {
          hbErrorMsg = "Belge Kısıtı";
          hbErrorType = "COUNTERFEIT_CHECK";
        } else if (allReasons.includes("SalesRestriction")) {
          hbErrorMsg = "Satış Kısıtı";
          hbErrorType = "SALES_RESTRICTION";
        } else if (allReasons.includes("ByHbAdmin")) {
          hbErrorMsg = "HB Kilitli";
          hbErrorType = "ADMIN_LOCKED";
        } else if (allReasons.length > 0) {
          hbErrorMsg = "Kilitli İlan";
          hbErrorType = "LOCKED";
        }
      }

      const newStatus = isValidForListing
        ? "ACTIVE"
        : listing.status === "PENDING_APPROVAL"
          ? "PENDING_APPROVAL"
          : "INACTIVE";
      const prevHb = mpData.hepsiburada || {};
      const needsDbWrite =
        Boolean(matchedProd.is_hepsiburada_active) !== Boolean(isValidForListing) ||
        (hbSku && matchedProd.hepsiburada_sku !== hbSku) ||
        (mSku && prevHb.merchantSku !== mSku) ||
        (resolvedPid && prevHb.productId !== resolvedPid) ||
        (resolvedUrl && prevHb.productUrl !== resolvedUrl) ||
        (resolvedUrl && matchedProd.hepsiburada_url !== resolvedUrl) ||
        (matchedProd.hepsiburada_last_error || null) !== (hbErrorMsg || null) ||
        prevHb.status !== newStatus ||
        Boolean(prevHb.priceAlert) !== Boolean(hbPriceAlert) ||
        Math.abs(Number(prevHb.price || 0) - Number(policyPrice || 0)) > 0.01;

      mpData.hepsiburada = {
        ...prevHb,
        hepsiburadaSku: hbSku || prevHb.hepsiburadaSku,
        merchantSku: mSku || prevHb.merchantSku,
        productId: resolvedPid,
        productUrl: resolvedUrl,
        price: policyPrice,
        priceAlert: hbPriceAlert,
        errorType: hbErrorType,
        lockReasons: allReasons,
        attributes: {
          ...(prevHb.attributes || {}),
          price: String(policyPrice),
        },
        matchedAt: prevHb.matchedAt || new Date().toISOString(),
        lastSync: new Date().toISOString(),
        status: newStatus,
      };
      if (isValidForListing) {
        delete mpData.hepsiburada.manuallyUnpublished;
      } else if (isManuallyUnpublished) {
        mpData.hepsiburada.manuallyUnpublished = true;
      }

      matchedCount++;
      if (needsDbWrite) {
        updatedCount++;
      }
      matchResults.push({
        action: "matched",
        productId: matchedProd.id,
        productName: matchedProd.name,
        barcode: matchedProd.barcode,
        hepsiburadaSku: hbSku || matchedProd.hepsiburada_sku,
        parentProductId: lPid || null,
        price: policyPrice || listing.price,
        stock: listing.availableStock,
        updateSql: needsDbWrite
          ? {
              text: `UPDATE products 
                     SET is_hepsiburada_active = $1,
                         hepsiburada_sku = COALESCE(NULLIF($2, ''), hepsiburada_sku),
                         hepsiburada_url = COALESCE(NULLIF($3, ''), hepsiburada_url),
                         hepsiburada_last_sync = NOW(),
                         hepsiburada_last_error = $4,
                         marketplace_data = $5
                     WHERE id = $6 AND store_id = $7`,
              values: [
                isValidForListing,
                hbSku || null,
                resolvedUrl || null,
                hbErrorMsg,
                JSON.stringify(mpData),
                matchedProd.id,
                client.storeId,
              ],
            }
          : null,
      });
    }
  }

  // Execute database operations in parallel batches ONLY for items that actually changed
  const itemsToUpdate = matchResults.filter((item) => item.updateSql);
  const BATCH_SIZE = 25;
  for (let i = 0; i < itemsToUpdate.length; i += BATCH_SIZE) {
    const chunk = itemsToUpdate.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map(async (item) => {
        if (item.updateSql) {
          await pool.query(item.updateSql.text, item.updateSql.values);
        }
        // Clean up any duplicate/stale assignment of the same HB SKU or Parent Product ID on other products
        if (item.hepsiburadaSku) {
          await pool
            .query(
              `UPDATE products
               SET hepsiburada_sku = NULL,
                   is_hepsiburada_active = false
               WHERE store_id = $1
                 AND id != $2
                 AND (hepsiburada_sku = $3 OR ($4::text IS NOT NULL AND hepsiburada_sku = $4))`,
              [client.storeId, item.productId, item.hepsiburadaSku, item.parentProductId || null]
            )
            .catch(() => {});
        }
      })
    );
  }

  void options?.importMissing;

  return {
    success: true,
    totalListings: listings.length,
    matchedCount,
    importedCount,
    updatedCount,
    message: `Hepsiburada'daki ${listings.length} ilandan ${matchedCount} tanesi paneldeki ürünlerle eşleştirildi, ${importedCount} yeni ürün içeri aktarıldı.`,
    items: matchResults,
  };
}
