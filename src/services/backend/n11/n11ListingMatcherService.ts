import { N11Auth, calculateMarketplacePrice } from "./n11Client";
import { getAllProductsRest } from "./n11ProductSoapService";
import { updatePriceAndStockBatch } from "./n11StockAndOrdersService";

function getStatusPriority(rp: any): number {
  const st = String(rp.status || "");
  const saleSt = String(rp.saleStatus || "");
  const appSt = String(rp.approvalStatus || "");
  if ((st === "Active" || appSt === "1") && (saleSt === "On_Sale" || saleSt === "2")) return 1;
  if (st === "Active" || appSt === "1") return 2;
  if (st === "InApproval" || appSt === "5") return 3;
  if (st === "Suspended" || appSt === "2" || appSt === "3") return 4;
  return 5;
}

function isRealExternalBarcode(bc: string): boolean {
  if (!bc || bc.length < 8) return false;
  if (bc.startsWith("200") || bc.startsWith("205") || bc.startsWith("8680000") || bc.startsWith("prd-")) return false;
  return /^\d{8,14}$/.test(bc);
}

function buildCatalogSlug(title: string): string {
  return title
    .toString()
    .replace(/Ğ/g, "g").replace(/ğ/g, "g")
    .replace(/Ü/g, "u").replace(/ü/g, "u")
    .replace(/Ş/g, "s").replace(/ş/g, "s")
    .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
    .replace(/Ö/g, "o").replace(/ö/g, "o")
    .replace(/Ç/g, "c").replace(/ç/g, "c")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Match Remote N11 Listings with Local Store Products
 * - Prioritizes Active & On_Sale listings over InApproval duplicates
 * - Distinguishes Active (Satışta) vs InApproval (Onay Bekliyor) vs CatalogRejected (Reddedildi)
 * - Builds verified N11 public URLs using N11's exact catalog title and groupId / catalogId
 * - Synchronizes live prices & stocks to N11 for all matched Active listings
 */
export async function matchListingsWithStoreProducts(
  auth: N11Auth,
  poolInstance: any,
  storeId: number,
  options: { importMissing?: boolean; syncPrices?: boolean } = {}
): Promise<{
  success: boolean;
  matchedCount: number;
  activeCount?: number;
  pendingCount?: number;
  rejectedCount?: number;
  importedCount: number;
  totalRemote: number;
  message: string;
}> {
  const remoteProductsRaw = await getAllProductsRest(auth);
  const remoteProducts = [...remoteProductsRaw].sort((a, b) => getStatusPriority(a) - getStatusPriority(b));

  const localProdRes = await poolInstance.query("SELECT * FROM products WHERE store_id = $1", [storeId]);
  const localProducts = localProdRes.rows || [];

  const storeRes = await poolInstance.query(
    "SELECT name, n11_settings, currency_rates, branding, default_currency FROM stores WHERE id = $1",
    [storeId]
  );
  const storeRow = storeRes.rows[0] || {};
  let n11Settings = storeRow.n11_settings || {};
  if (typeof n11Settings === "string") {
    try { n11Settings = JSON.parse(n11Settings); } catch { n11Settings = {}; }
  }
  let branding = storeRow.branding || {};
  if (typeof branding === "string") {
    try { branding = JSON.parse(branding); } catch { branding = {}; }
  }
  const rates = { ...(branding?.currency_rates || {}), ...(storeRow.currency_rates || {}) };
  const storeDisplayName = String(branding?.store_name || storeRow.name || "N11").trim();
  const configuredN11Nick = String(n11Settings?.sellerNickname || branding?.n11_settings?.sellerNickname || "").trim();

  let matchedCount = 0;
  let activeCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;
  const importedCount = 0;
  const matchedLocalIds = new Set<number>();
  const priceStockSyncBatch: Array<{ stockCode: string; price: number; quantity: number }> = [];

  // Clear any legacy fake 'PUBLISHED' placeholder IDs
  await poolInstance.query(
    "UPDATE products SET n11_id = NULL, is_n11_active = false WHERE store_id = $1 AND n11_id = 'PUBLISHED'",
    [storeId]
  );

  for (const rp of remoteProducts) {
    const rpId = String(rp.n11ProductId || rp.id || rp.productId || "").trim();
    const rpStockCodeRaw = String(rp.stockCode || rp.productSellerCode || "").trim();
    const rpCode = rpStockCodeRaw.toLowerCase();
    const rpBaseCode = rpCode.replace(/_(489_)?2$/i, "");
    const rpBarcode = String(rp.barcode || "").trim().toLowerCase();
    const rpTitle = String(rp.title || rp.name || "").trim();
    const rpTitleLower = rpTitle.toLocaleLowerCase("tr-TR");
    const rpGroupId = rp.groupId || rp.n11CatalogGroupId || "";
    const rpCatalogId = rp.catalogId || "";
    const rpSellerNickname = String(rp.sellerNickname || configuredN11Nick || "").trim();

    const stockItemsRaw = rp.stockItems?.stockItem || [];
    const stockItemsList = Array.isArray(stockItemsRaw) ? stockItemsRaw : stockItemsRaw ? [stockItemsRaw] : [];
    const rpGtins = stockItemsList.map((si: any) => String(si.gtin || "").trim().toLowerCase()).filter(Boolean);
    const rpSellerCodes = stockItemsList.map((si: any) => String(si.sellerStockCode || "").trim().toLowerCase()).filter(Boolean);

    const rawStatus = String(rp.status || "");
    const rawSaleStatus = String(rp.saleStatus || "");
    const rawApproval = String(rp.approvalStatus || "");

    const isApprovedOnN11 = rawStatus === "Active" || rawApproval === "1";
    const isPendingOnN11 = rawStatus === "InApproval" || rawApproval === "5";
    const isRejectedOnN11 = rawStatus === "CatalogRejected" || rawStatus === "Rejected" || rawApproval === "8" || rawApproval === "3";
    const isOnSaleOnN11 = rawSaleStatus === "On_Sale" || rawSaleStatus === "2";

    // 1a. Pass 1a: Exact Barcode / GTIN match across all products first
    let matchedLocal = localProducts.find((lp: any) => {
      if (matchedLocalIds.has(lp.id)) return false;
      const lpBarcode = String(lp.barcode || "").trim().toLowerCase();
      const lpCleanBarcode = lpBarcode.replace(/^0+/, "");
      if (!lpBarcode) return false;

      if (rpBarcode && (rpBarcode === lpBarcode || rpBarcode.replace(/^0+/, "") === lpCleanBarcode)) return true;
      if (rpCode && (rpCode === lpBarcode || rpBaseCode === lpBarcode)) return true;
      for (const gtin of rpGtins) {
        const cleanGtin = gtin.replace(/^0+/, "");
        if (gtin === lpBarcode || cleanGtin === lpCleanBarcode) return true;
      }
      return false;
    });

    // 1b. Pass 1b: Exact SKU / SellerStockCode / N11 ID match (only if external barcodes do not conflict)
    if (!matchedLocal) {
      matchedLocal = localProducts.find((lp: any) => {
        if (matchedLocalIds.has(lp.id)) return false;
        const lpBarcode = String(lp.barcode || "").trim().toLowerCase();
        const lpSku = String(lp.sku || "").trim().toLowerCase();
        const lpProdCode = String(lp.product_code || "").trim().toLowerCase();
        const lpN11Id = String(lp.n11_id || "").trim();

        if (isRealExternalBarcode(rpBarcode) && isRealExternalBarcode(lpBarcode) && rpBarcode !== lpBarcode) {
          return false;
        }

        if (rpCode && ((lpSku && (rpCode === lpSku || rpBaseCode === lpSku)) || (lpProdCode && (rpCode === lpProdCode || rpBaseCode === lpProdCode)))) {
          return true;
        }
        if (rpCode === `prd-${lp.id}` || rpBaseCode === `prd-${lp.id}`) return true;
        for (const sc of rpSellerCodes) {
          const baseSc = sc.replace(/_(489_)?2$/i, "");
          if ((lpSku && (sc === lpSku || baseSc === lpSku)) || (lpBarcode && (sc === lpBarcode || baseSc === lpBarcode))) return true;
        }

        if (lpN11Id && (lpN11Id === rpId || (rpCatalogId && lpN11Id === String(rpCatalogId)) || (rpGroupId && lpN11Id === String(rpGroupId)))) {
          return true;
        }

        return false;
      });
    }

    // 2. Second pass: Exact title or distinct model token match (only when barcodes do not conflict)
    if (!matchedLocal) {
      matchedLocal = localProducts.find((lp: any) => {
        if (matchedLocalIds.has(lp.id)) return false;
        const lpBarcode = String(lp.barcode || "").trim().toLowerCase();
        const lpName = String(lp.name || "").trim();
        const lpNameLower = lpName.toLocaleLowerCase("tr-TR");
        const lpSku = String(lp.sku || "").trim().toLowerCase();

        if (isRealExternalBarcode(rpBarcode) && isRealExternalBarcode(lpBarcode) && rpBarcode !== lpBarcode) {
          return false;
        }

        if (rpTitleLower && lpNameLower && rpTitleLower === lpNameLower) return true;

        const candidateModel = rpBaseCode.replace(/^prd-\d+$/i, "").trim();
        if (candidateModel && candidateModel.length >= 4 && !/^\d+$/.test(candidateModel)) {
          const escapedModel = candidateModel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const tokenRegex = new RegExp(`(^|[^a-z0-9])${escapedModel}($|[^a-z0-9])`, "i");
          if (tokenRegex.test(lpNameLower) || tokenRegex.test(lpSku)) {
            if (candidateModel === "m171") {
              const rpHasBlue = /mavi|blue/i.test(rpTitleLower);
              const rpHasRed = /kırmızı|kirmizi|red/i.test(rpTitleLower);
              const rpHasBlack = /siyah|black/i.test(rpTitleLower);
              const lpHasBlue = /mavi|blue/i.test(lpNameLower);
              const lpHasRed = /kırmızı|kirmizi|red/i.test(lpNameLower);
              const lpHasBlack = /siyah|black/i.test(lpNameLower);
              if ((rpHasBlue && !lpHasBlue) || (rpHasRed && !lpHasRed) || (rpHasBlack && !lpHasBlack)) {
                return false;
              }
            }
            return true;
          }
        }

        return false;
      });
    }

    if (matchedLocal) {
      matchedLocalIds.add(matchedLocal.id);
      let mpData: any = matchedLocal.marketplace_data;
      if (typeof mpData === "string") {
        try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
      }
      mpData = mpData || {};

      const publicCatalogId = String(rpGroupId || rpCatalogId || stockItemsList[0]?.n11CatalogId || "").trim();
      const n11Title = rpTitle || matchedLocal.name || "";
      const catalogSlug = buildCatalogSlug(n11Title);

      const sellerSuffix = rpSellerNickname ? `?magaza=${encodeURIComponent(rpSellerNickname)}` : "";
      const productUrl =
        isApprovedOnN11 && publicCatalogId
          ? `https://www.n11.com/urun/${catalogSlug}-${publicCatalogId}${sellerSuffix}`
          : undefined;

      const pPrice = Number(matchedLocal.price || 0);
      const pStock = Math.max(0, Math.floor(Number(matchedLocal.stock_quantity || 0) - Math.max(0, Number(matchedLocal.reserved_stock || 0))));

      let webPriceTry = pPrice;
      const prodCurrency = String(matchedLocal.currency || storeRow.default_currency || "TRY").toUpperCase();
      if (prodCurrency !== "TRY" && prodCurrency !== "TL") {
        const rate = Number(rates[prodCurrency] || (prodCurrency === "USD" ? 49.5647 : prodCurrency === "EUR" ? 55.4997 : 1));
        if (rate > 1) webPriceTry = pPrice * rate;
      }
      const calculatedN11Price =
        pPrice > 0 ? calculateMarketplacePrice(webPriceTry, matchedLocal.category, matchedLocal.sub_category, n11Settings) : 0;

      let finalActive = false;
      let mpStatus = "INACTIVE";
      let approvalStatusStr = "1";
      let lastError: string | null = null;

      if (isApprovedOnN11) {
        approvalStatusStr = "1";
        if (pPrice > 0 && pStock > 0 && (isOnSaleOnN11 || Number(rp.quantity || 0) === 0)) {
          finalActive = true;
          mpStatus = "ACTIVE";
          activeCount++;
        } else {
          finalActive = false;
          mpStatus = "INACTIVE";
        }

        if (rpStockCodeRaw && calculatedN11Price > 0) {
          const remoteSalePrice = Number(rp.salePrice || rp.price || 0);
          const remoteQty = Number(rp.quantity ?? -1);
          if (Math.abs(remoteSalePrice - calculatedN11Price) >= 0.05 || remoteQty !== pStock) {
            priceStockSyncBatch.push({
              stockCode: rpStockCodeRaw,
              price: calculatedN11Price,
              quantity: pStock,
            });
          }
        }
      } else if (isPendingOnN11) {
        finalActive = false;
        mpStatus = "PENDING";
        approvalStatusStr = "5";
        lastError = null;
        pendingCount++;
      } else if (isRejectedOnN11) {
        finalActive = false;
        mpStatus = "ERROR";
        approvalStatusStr = "8";
        lastError = "N11 katalog onayı reddedildi: Ürün özellik veya görsel bilgileri N11 katalog standartlarına uygun değil.";
        rejectedCount++;
      } else {
        finalActive = false;
        mpStatus = "INACTIVE";
        approvalStatusStr = rawApproval || "2";
      }

      mpData.n11 = {
        ...(mpData.n11 || {}),
        n11Id: rpId,
        productId: rpId,
        sellerStockCode: rpStockCodeRaw || undefined,
        productSellerCode: rpStockCodeRaw || undefined,
        stockCode: rpStockCodeRaw || undefined,
        n11CatalogId: rpCatalogId ? String(rpCatalogId) : stockItemsList[0]?.n11CatalogId || undefined,
        n11CatalogGroupId: rpGroupId ? String(rpGroupId) : undefined,
        sellerNickname: rpSellerNickname,
        title: n11Title,
        status: mpStatus,
        rawStatus: rawStatus || (isApprovedOnN11 ? "Active" : isPendingOnN11 ? "InApproval" : "Inactive"),
        approvalStatus: approvalStatusStr,
        saleStatus: rawSaleStatus || rp.saleStatus,
        price: calculatedN11Price > 0 ? calculatedN11Price : Number(rp.salePrice || rp.price || 0),
        productUrl: productUrl || null,
        lastSync: new Date().toISOString(),
        lastError,
      };

      await poolInstance.query(
        "UPDATE products SET n11_id = $1, is_n11_active = $2, n11_last_error = $3, marketplace_data = $4 WHERE id = $5 AND store_id = $6",
        [rpId, finalActive, lastError, JSON.stringify(mpData), matchedLocal.id, storeId]
      );
      matchedCount++;
    }
  }

  // Ensure any product not matched to any N11 listing has its stale N11 active/pending state cleaned up
  if (remoteProducts.length > 0) {
    for (const lp of localProducts) {
      if (!matchedLocalIds.has(lp.id)) {
        let mpData: any = lp.marketplace_data;
        if (typeof mpData === "string") {
          try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
        }
        if (lp.is_n11_active || lp.n11_id || mpData?.n11?.status === "ACTIVE" || mpData?.n11?.status === "PENDING") {
          if (mpData?.n11) {
            mpData.n11.status = "INACTIVE";
            mpData.n11.rawStatus = "Unmatched";
            mpData.n11.approvalStatus = "0";
            mpData.n11.productUrl = null;
          }
          await poolInstance.query(
            "UPDATE products SET is_n11_active = false, n11_id = NULL, marketplace_data = $1 WHERE id = $2 AND store_id = $3",
            [JSON.stringify(mpData || {}), lp.id, storeId]
          );
        }
      }
    }
  }

  // Push updated prices and stocks in batch for all active matched listings where price/stock differed
  if (options.syncPrices !== false && priceStockSyncBatch.length > 0) {
    await updatePriceAndStockBatch(auth, priceStockSyncBatch).catch((err) => {
      console.warn("[N11 Match Listings Batch Price/Stock Sync Warning]:", err?.message || err);
    });
  }

  return {
    success: true,
    matchedCount,
    activeCount,
    pendingCount,
    rejectedCount,
    importedCount,
    totalRemote: remoteProducts.length,
    message: `N11 mağazası (${storeDisplayName}) tarandı: ${matchedCount} ürün eşleştirildi (${activeCount} aktif satışta, ${pendingCount} N11 katalog onayında bekliyor${rejectedCount > 0 ? `, ${rejectedCount} reddedildi` : ""}).`,
  };
}
