import { pool, logAction, addStockMovement } from "../../models/db";
import axios, { AxiosError } from "axios";
import { parseStringPromise } from 'xml2js';
import { syncMarketplaceOrderTreasury } from "../../routes/store/treasurySync";

/**
 * Computes net sellable stock for e-marketplaces by subtracting customer-reserved stock
 * from total physical stock, clamped to >= 0.
 */
export function computeSellableStock(stockQty: any, reservedQty: any = 0): number {
  const physical = Number(stockQty || 0);
  const reserved = Number(reservedQty || 0);
  if (!Number.isFinite(physical)) return 0;
  const safeReserved = Number.isFinite(reserved) ? Math.max(0, reserved) : 0;
  return Math.max(0, Math.floor(physical - safeReserved));
}

/**
 * Recalculates a product's total reserved_stock and reserved_details breakdown
 * from purchase_invoice_items (and clears out zeroed/released entries).
 */
export async function recalculateProductReservedStock(
  clientOrPool: any,
  productId: number,
  storeId: number
): Promise<{ reservedStock: number; reservedDetails: any[] }> {
  if (!productId || !storeId) return { reservedStock: 0, reservedDetails: [] };
  try {
    const res = await clientOrPool.query(
      `SELECT pii.id as item_id,
              pii.purchase_invoice_id as invoice_id,
              COALESCE(pii.reserved_quantity, 0) as reserved_quantity,
              COALESCE(NULLIF(TRIM(pii.reserved_for), ''), '') as reserved_for,
              COALESCE(NULLIF(TRIM(pi.invoice_number), ''), NULLIF(TRIM(pi.document_number), ''), '#' || pi.id::text) as invoice_number,
              pi.invoice_date,
              pi.supplier_name
       FROM purchase_invoice_items pii
       JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
       WHERE pi.store_id = $1
         AND pii.product_id = $2
         AND COALESCE(pi.is_expense, FALSE) = FALSE
         AND COALESCE(pi.operator_status, 'completed') = 'completed'
         AND COALESCE(pii.reserved_quantity, 0) > 0
       ORDER BY pi.invoice_date DESC NULLS LAST, pii.id DESC`,
      [storeId, productId]
    );

    const reservedDetails = res.rows.map((r: any) => ({
      item_id: Number(r.item_id),
      invoice_id: Number(r.invoice_id),
      invoice_number: r.invoice_number,
      invoice_date: r.invoice_date,
      supplier_name: r.supplier_name || null,
      quantity: Number(r.reserved_quantity || 0),
      reserved_for: r.reserved_for || 'Rezerve Müşteri'
    }));

    const reservedStock = reservedDetails.reduce((sum: number, d: any) => sum + (Number(d.quantity) || 0), 0);

    await clientOrPool.query(
      `UPDATE products
       SET reserved_stock = $1,
           reserved_details = $2::jsonb,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND store_id = $4`,
      [reservedStock, JSON.stringify(reservedDetails), productId, storeId]
    );

    return { reservedStock, reservedDetails };
  } catch (err: any) {
    console.warn(`[recalculateProductReservedStock] Failed for product ${productId}:`, err?.message || err);
    return { reservedStock: 0, reservedDetails: [] };
  }
}

async function fetchWithRetry<T>(
  fn: () => Promise<T>,
  marketplace: string,
  storeId: number,
  retries = 3,
  delay = 2000
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const errorMessage = error.response?.data ? 
      (typeof error.response.data === 'object' ? JSON.stringify(error.response.data) : error.response.data) : 
      error.message;

    if (retries <= 1) {
      await logAction(storeId, null, "error", "marketplace_sync", null, `${marketplace} Sync Final Failure: ${errorMessage}`);
      throw error;
    }
    await logAction(storeId, null, "warning", "marketplace_sync", null, `${marketplace} Sync Retry (${4 - retries}): ${errorMessage}`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return fetchWithRetry(fn, marketplace, storeId, retries - 1, delay * 2);
  }
}

export async function processMarketplaceOrderLines(
  client: any, 
  storeId: number, 
  saleId: number, 
  salesInvoiceId: number, 
  lines: any[], 
  marketplaceName: string, 
  orderId: string,
  customerName?: string,
  invoiceNumber?: string
) {
  for (const line of lines) {
    let productId = null;
    let currentStock = 0;
    
    const rawCandidates = [
      line.barcode,
      line.sku,
      line.merchantSku,
      line.hbSku,
      line.productCode,
      line.product_code,
      line.hepsiburadaSku,
      line.n11ProductId,
      line.id,
      line.merchantSku && line.merchantSku.includes('_') ? line.merchantSku.split('_')[0] : null,
      line.sku && line.sku.includes('_') ? line.sku.split('_')[0] : null,
    ];

    const searchCandidates = Array.from(
      new Set(
        rawCandidates
          .map((c) => (c ? String(c).trim() : ""))
          .filter((c) => c.length > 0)
      )
    );

    let matchedBarcode = line.barcode || '';
    let matchedName = line.name || `${marketplaceName} Ürünü`;

    if (searchCandidates.length > 0) {
      try {
        const prodRes = await client.query(
          `SELECT id, name, barcode, stock_quantity FROM products 
           WHERE store_id = $1 AND (
             barcode = ANY($2) 
             OR sku = ANY($2) 
             OR product_code = ANY($2) 
             OR hepsiburada_sku = ANY($2)
             OR n11_id = ANY($2)
             OR marketplace_data->'hepsiburada'->>'merchantSku' = ANY($2)
             OR marketplace_data->'hepsiburada'->>'hepsiburadaSku' = ANY($2)
             OR marketplace_data->'trendyol'->>'barcode' = ANY($2)
             OR marketplace_data->'trendyol'->>'stockCode' = ANY($2)
             OR marketplace_data->'n11'->>'sellerCode' = ANY($2)
             OR marketplace_data->'n11'->>'n11Id' = ANY($2)
             OR marketplace_data->'n11'->>'productId' = ANY($2)
           ) LIMIT 1`, 
          [storeId, searchCandidates]
        );
        if (prodRes.rows.length > 0) {
          productId = prodRes.rows[0].id;
          currentStock = prodRes.rows[0].stock_quantity;
          if (prodRes.rows[0].barcode && (!matchedBarcode || matchedBarcode.startsWith('HB') || !/^\d{8,14}$/.test(matchedBarcode))) {
            matchedBarcode = prodRes.rows[0].barcode;
          }
        }
      } catch (findErr) {
        // Fallback to simpler query if JSONB or some column is missing
        try {
          const prodRes2 = await client.query(
            "SELECT id, name, barcode, stock_quantity FROM products WHERE store_id = $1 AND (barcode = ANY($2) OR sku = ANY($2) OR hepsiburada_sku = ANY($2) OR n11_id = ANY($2)) LIMIT 1", 
            [storeId, searchCandidates]
          );
          if (prodRes2.rows.length > 0) {
            productId = prodRes2.rows[0].id;
            currentStock = prodRes2.rows[0].stock_quantity;
            if (prodRes2.rows[0].barcode && (!matchedBarcode || matchedBarcode.startsWith('HB') || !/^\d{8,14}$/.test(matchedBarcode))) {
              matchedBarcode = prodRes2.rows[0].barcode;
            }
          }
        } catch (e) {
          // Continue without productId
        }
      }
    }

    // Secondary fallback: search by name keywords if not yet matched
    if (!productId && line.name && String(line.name).length > 4) {
      try {
        const nameKeywords = String(line.name).trim().split(/\s+/).slice(0, 3).join(' ');
        const nameMatchRes = await client.query(
          "SELECT id, name, barcode, stock_quantity FROM products WHERE store_id = $1 AND name ILIKE $2 LIMIT 1",
          [storeId, `%${nameKeywords}%`]
        );
        if (nameMatchRes.rows.length > 0) {
          productId = nameMatchRes.rows[0].id;
          currentStock = nameMatchRes.rows[0].stock_quantity;
          if (nameMatchRes.rows[0].barcode) {
            matchedBarcode = nameMatchRes.rows[0].barcode;
          }
        } else {
          // Multi-token AND match (handles reordered words like "Dexim Venio Dxbp12" vs "Dexim Dxbp12 Venio")
          const tokens = String(line.name)
            .replace(/[,.'"()/-]/g, ' ')
            .trim()
            .split(/\s+/)
            .filter(t => t.length >= 3)
            .slice(0, 3);
          if (tokens.length >= 2) {
            const conds = tokens.map((_, idx) => `name ILIKE $${idx + 2}`).join(' AND ');
            const params = [storeId, ...tokens.map(t => `%${t}%`)];
            const tokenMatchRes = await client.query(
              `SELECT id, name, barcode, stock_quantity FROM products WHERE store_id = $1 AND ${conds} LIMIT 1`,
              params
            );
            if (tokenMatchRes.rows.length > 0) {
              productId = tokenMatchRes.rows[0].id;
              currentStock = tokenMatchRes.rows[0].stock_quantity;
              if (tokenMatchRes.rows[0].barcode) {
                matchedBarcode = tokenMatchRes.rows[0].barcode;
              }
            }
          }
        }
      } catch (e) {
        // continue
      }
    }

    const quantity = Number(line.quantity) || 1;
    const price = Number(line.price) || 0;
    const taxRate = line.taxRate !== undefined ? Number(line.taxRate) : 20;
    let saleUnitPrice: number;
    let saleTotal: number;
    let invoiceUnitPrice: number;
    let subtotal: number;
    let taxAmount: number;

    if (line.isPriceNet) {
      // Price is already KDV HARİÇ (net Matrah unit price): compute VAT forward, never strip VAT twice!
      invoiceUnitPrice = price;
      subtotal = Math.round(price * quantity * 100) / 100;
      taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
      saleTotal = Math.round((subtotal + taxAmount) * 100) / 100;
      saleUnitPrice = quantity > 0 ? Math.round((saleTotal / quantity) * 100) / 100 : saleTotal;
    } else {
      // Price is KDV DAHİL (gross unit price): extract net Matrah and VAT once
      saleUnitPrice = price;
      saleTotal = Math.round(price * quantity * 100) / 100;
      subtotal = Math.round((saleTotal / (1 + taxRate / 100)) * 100) / 100;
      taxAmount = Math.round((saleTotal - subtotal) * 100) / 100;
      invoiceUnitPrice = price;
    }

    const name = matchedName;
    const finalBarcode = matchedBarcode || line.barcode || '';
    
    await client.query(
      "INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [saleId, productId, name, finalBarcode, quantity, saleUnitPrice, saleTotal]
    );

    await client.query(
      "INSERT INTO sales_invoice_items (sales_invoice_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [salesInvoiceId, productId, name, finalBarcode, quantity, invoiceUnitPrice, taxRate, taxAmount, subtotal]
    );

    if (productId) {
      const resolvedInvoiceNumber = invoiceNumber || (marketplaceName.toLowerCase() === 'hepsiburada' ? `HB-${orderId}` : (marketplaceName.toLowerCase() === 'trendyol' ? `TY-${orderId}` : `${marketplaceName.toUpperCase()}-${orderId}`));
      const resolvedCustomer = customerName || 'Pazaryeri Müşterisi';

      // Guard against duplicate stock deduction if this order/invoice was already processed (e.g. during order reconciliation/backfill)
      const existingMovRes = await client.query(
        `SELECT id FROM stock_movements 
         WHERE store_id = $1 AND product_id = $2 
           AND (
             (invoice_id IS NOT NULL AND invoice_id = $3)
             OR (sale_id IS NOT NULL AND sale_id = $4)
             OR (invoice_number IS NOT NULL AND invoice_number = $5)
             OR description LIKE '%' || $5 || '%'
           )
         LIMIT 1`,
        [storeId, productId, salesInvoiceId || -1, saleId || -1, resolvedInvoiceNumber]
      );

      if (existingMovRes.rows.length === 0) {
        // Log movement with full transactional integrity (1 movement per sale/invoice)
        try {
          await addStockMovement(
            client, 
            storeId, 
            productId, 
            'out', 
            quantity, 
            marketplaceName.toLowerCase(), 
            `Satış Faturası: ${resolvedInvoiceNumber}`, 
            price || 0, 
            resolvedCustomer,
            'TRY',
            saleId,
            salesInvoiceId,
            'marketplace',
            resolvedInvoiceNumber
          );
        } catch (moveErr) {
          console.error(`Stock movement logging failed for ${marketplaceName} order ${orderId}:`, moveErr);
        }

        // Single-Source-of-Truth: synchronize products.stock_quantity strictly from stock_movements ledger
        const ledgerRes = await client.query(
          `SELECT ROUND(COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0)::numeric, 4) AS net
           FROM stock_movements
           WHERE product_id = $1`,
          [productId]
        );
        const exactLedgerStock = Number(ledgerRes.rows[0]?.net ?? 0);
        const updateRes = await client.query(
          `UPDATE products
           SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2 AND store_id = $3 RETURNING stock_quantity`,
          [exactLedgerStock, productId, storeId]
        );
        
        const newStock = updateRes.rows[0]?.stock_quantity;
        if (newStock !== undefined && Number(newStock) <= 0) {
          await autoUnpublishIfZeroStock(productId, storeId, client);
        }
      }
    }
  }
}

// N11 REST Implementation (Experimental - Fallback for SOAP 404)
export async function syncN11OrdersREST(client: any, storeId: number, settings: any) {
    const auth = Buffer.from(`${settings.appKey}:${settings.appSecret}`).toString('base64');
    const response = await fetchWithRetry(async () => {
        // Trying various headers and endpoints for N11 REST
        try {
            // Option 1: Standard Basic Auth
            return await axios.get("https://api.n11.com/rest/orders", {
                headers: { 'Authorization': `Basic ${auth}` },
                timeout: 30000
            });
        } catch (e: any) {
            // Option 2: Custom headers (N11 often uses this)
            if (e.response?.status === 401 || e.response?.status === 403) {
                 return await axios.get("https://api.n11.com/rest/orders", {
                    headers: { 'appKey': settings.appKey, 'appSecret': settings.appSecret },
                    timeout: 30000
                });
            }
            // Option 3: Fallback endpoint
            return await axios.get("https://api.n11.com/v1/orders", {
                headers: { 'Authorization': `Basic ${auth}` },
                timeout: 30000
            });
        }
    }, "N11-REST", storeId);
    
    await logAction(storeId, null, "sync_n11_rest", "marketplace_sync", null, "N11 REST Order Sync", null, response.data);
    return response.data?.orders || [];
}

export async function syncN11Orders(client: any, storeId: number, settings: any, days?: number) {
    try {
        const { N11Service } = await import("./backend/n11Service");
        const lookbackDays = days && days > 0 ? days : 30;
        const today = new Date();
        // Add +1 day buffer for endDate to handle timezone differences safely
        const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
        const startDate = new Date(today.getTime() - lookbackDays * 24 * 60 * 60 * 1000);

        const formatDateN11 = (d: Date) => {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}/${month}/${year}`;
        };

        const summaryOrders: any[] = [];
        let currentPage = 0;
        let totalPages = 1;

        while (currentPage < totalPages && currentPage < 20) {
            const listRes = await N11Service.getOrderList(settings, {
                startDate: formatDateN11(startDate),
                endDate: formatDateN11(tomorrow),
                currentPage,
                pageSize: 100
            });
            if (Array.isArray(listRes?.orders)) {
                summaryOrders.push(...listRes.orders);
            }
            const pageCount = parseInt(String(listRes?.pagingData?.pageCount || 1), 10);
            totalPages = !isNaN(pageCount) && pageCount > 0 ? pageCount : 1;
            currentPage++;
        }

        // Fallback: if date filter returned empty, check the last page of unfiltered OrderList
        if (summaryOrders.length === 0) {
            try {
                const firstPage = await N11Service.getOrderList(settings, { currentPage: 0, pageSize: 100 });
                const pageCount = parseInt(String(firstPage?.pagingData?.pageCount || 1), 10);
                if (pageCount > 1) {
                    const lastPage = await N11Service.getOrderList(settings, { currentPage: pageCount - 1, pageSize: 100 });
                    if (Array.isArray(lastPage?.orders)) {
                        summaryOrders.push(...lastPage.orders.slice(-25));
                    }
                } else if (Array.isArray(firstPage?.orders)) {
                    summaryOrders.push(...firstPage.orders.slice(-25));
                }
            } catch (fbErr) {
                // ignore fallback error
            }
        }

        // Deduplicate summary orders by id
        const uniqueSummaries = new Map<string, any>();
        for (const s of summaryOrders) {
            const oId = String(s.id || s.orderNumber || "").trim();
            // Skip OrderStatus 3 (Rejected) or 4 (Cancelled) at order level
            if (!oId || String(s.status) === "3" || String(s.status) === "4") continue;
            if (!uniqueSummaries.has(oId)) {
                uniqueSummaries.set(oId, s);
            }
        }

        const detailedOrders: any[] = [];
        for (const [oId, summary] of uniqueSummaries.entries()) {
            try {
                const detail = await N11Service.getOrderDetail(settings, oId);
                if (!detail) continue;

                // Extract order items and filter out cancelled/rejected items (status 7=?, wait: in N11 OrderItem status:
                // 1: Process, 2: New, 3: Rejected, 4: Cancelled, 5: Approved, 6: Shipped, 7: Delivered, 8: Cancelled/Rejected, 9: Returned, 10: Completed)
                let rawItems: any[] = [];
                if (detail.itemList?.item) {
                    rawItems = Array.isArray(detail.itemList.item) ? detail.itemList.item : [detail.itemList.item];
                } else if (detail.orderItemList?.orderItem) {
                    rawItems = Array.isArray(detail.orderItemList.orderItem) ? detail.orderItemList.orderItem : [detail.orderItemList.orderItem];
                }

                // Filter out items where quantity is 0 or status is 3 (Reddedildi), 4 (İptal Edildi), 8 (İptal), 9 (İade)
                const validItems = rawItems.filter((it: any) => {
                    const qty = parseInt(String(it.quantity || 0), 10);
                    const st = String(it.status || "");
                    const invoiceAmt = parseFloat(String(it.sellerInvoiceAmount ?? it.price ?? 0));
                    if (qty <= 0 || invoiceAmt <= 0) return false;
                    if (st === "3" || st === "4" || st === "8" || st === "9") return false;
                    return true;
                });

                if (validItems.length === 0) {
                    continue;
                }

                // Normalize itemList with only valid items
                detail.itemList = { item: validItems };
                if (!detail.id) detail.id = oId;
                if (!detail.createDate && summary.createDate) detail.createDate = summary.createDate;
                if (!detail.orderNumber && summary.orderNumber) detail.orderNumber = summary.orderNumber;
                if (!detail.status && summary.status) detail.status = summary.status;

                detailedOrders.push(detail);
            } catch (detailErr: any) {
                console.warn(`[N11 OrderDetail Fetch Warning] Order ${oId}:`, detailErr?.message || detailErr);
            }
        }

        return detailedOrders;
    } catch (e: any) {
        if (e?.response?.status === 404 || e?.message?.includes('404')) {
            return syncN11OrdersREST(client, storeId, settings);
        }
        throw new Error(e?.message || "N11 sipariş servisine erişilemedi.");
    }
}

function parseN11OrderDate(rawDateStr: any): Date {
    if (!rawDateStr) return new Date();
    if (rawDateStr instanceof Date) return rawDateStr;
    const str = String(rawDateStr).trim();
    if (!str) return new Date();
    const trMatch = str.match(/^(\d{2})[\/\.](\d{2})[\/\.](\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (trMatch) {
        const day = parseInt(trMatch[1], 10);
        const month = parseInt(trMatch[2], 10) - 1;
        const year = parseInt(trMatch[3], 10);
        const hour = trMatch[4] ? parseInt(trMatch[4], 10) : 0;
        const min = trMatch[5] ? parseInt(trMatch[5], 10) : 0;
        const sec = trMatch[6] ? parseInt(trMatch[6], 10) : 0;
        const parsed = new Date(year, month, day, hour, min, sec);
        if (!isNaN(parsed.getTime())) return parsed;
    }
    const parsedIso = new Date(str);
    if (!isNaN(parsedIso.getTime())) return parsedIso;
    return new Date();
}

export async function syncStoreN11OrdersToDatabase(storeId: number, settings: any, days?: number): Promise<{ syncedCount: number; newOrdersCount: number }> {
    const n11Orders = await syncN11Orders(pool, storeId, settings, days);
    let syncedCount = 0;
    let newOrdersCount = 0;

    for (const order of n11Orders) {
        const orderId = String(order.id || order.orderNumber || "").trim();
        if (!orderId) continue;

        const existing = await pool.query(
            "SELECT id, sale_id, sales_invoice_id FROM n11_orders WHERE store_id = $1 AND n11_order_id = $2",
            [storeId, orderId]
        );

        const buyer = order.buyer || {};
        const billing = order.billingAddress || order.billing || {};
        const shipping = order.shippingAddress || order.shipping || {};

        const isCorporateOrder =
            (buyer.taxId && String(buyer.taxId).trim().length === 10) ||
            (billing.taxId && String(billing.taxId).trim().length === 10) ||
            order.invoiceType === "2" ||
            order.invoiceType === 2 ||
            /(a\.?ş|ltd|şti|tic|san|aş)/i.test(buyer.fullName || "") ||
            /(a\.?ş|ltd|şti|tic|san|aş)/i.test(billing.companyTitle || "");

        const companyTitle = (
            billing.companyTitle ||
            buyer.companyTitle ||
            (isCorporateOrder ? (buyer.fullName || billing.fullName) : "")
        ).trim();

        const fullCustomerName = (
            companyTitle ||
            buyer.fullName ||
            billing.fullName ||
            shipping.fullName ||
            "N11 Müşterisi"
        ).trim();
        const customerEmail = buyer.email || `${orderId}@n11.com`;

        const taxNumber = String(billing.taxId || buyer.taxId || billing.tcId || buyer.tcId || order.citizenshipId || "").trim();
        const taxOffice = String(billing.taxHouse || billing.taxOffice || buyer.taxOffice || buyer.taxHouse || "").trim();
        const tcId = String(billing.tcId || buyer.tcId || order.citizenshipId || "").trim();

        const billingParts = [
            billing.address || "",
            billing.neighborhood || "",
            billing.district || "",
            billing.city || "",
            billing.postalCode || ""
        ].map(s => String(s).trim()).filter(Boolean);
        const fullBillingAddressStr = billingParts.join(" / ") || "Fatura Adresi";

        const shippingParts = [
            shipping.address || billing.address || "",
            shipping.neighborhood || billing.neighborhood || "",
            shipping.district || billing.district || "",
            shipping.city || billing.city || "",
            shipping.postalCode || billing.postalCode || ""
        ].map(s => String(s).trim()).filter(Boolean);
        const fullShippingAddressStr = shippingParts.join(" / ") || fullBillingAddressStr;

        const shippingName = (shipping.fullName || shipping.recipient || fullCustomerName).trim();
        const customerPhone = String(shipping.gsm || billing.gsm || shipping.phone || billing.phone || buyer.mobilePhone || buyer.phone || "").trim();

        const nameParts = fullCustomerName.split(' ');
        const surname = nameParts.length > 1 ? nameParts.pop()! : '';
        const firstName = nameParts.join(' ') || fullCustomerName;
        const isCorporate = taxNumber.length === 10 || !!companyTitle;

        const rawN11Date = order.createDate || order.orderDate || order.orderDetail?.createDate || order.createDateString;
        const n11OrderDate = parseN11OrderDate(rawN11Date);

        let rawItems: any[] = [];
        if (order.orderItemList?.orderItem) {
            rawItems = Array.isArray(order.orderItemList.orderItem) ? order.orderItemList.orderItem : [order.orderItemList.orderItem];
        } else if (order.itemList?.item) {
            rawItems = Array.isArray(order.itemList.item) ? order.itemList.item : [order.itemList.item];
        } else if (order.itemList?.orderItem) {
            rawItems = Array.isArray(order.itemList.orderItem) ? order.itemList.orderItem : [order.itemList.orderItem];
        } else if (order.orderDetail?.orderItemList?.orderItem) {
            const detailItems = order.orderDetail.orderItemList.orderItem;
            rawItems = Array.isArray(detailItems) ? detailItems : [detailItems];
        } else if (Array.isArray(order.items)) {
            rawItems = order.items;
        } else if (order.orderItemList && typeof order.orderItemList === 'object') {
            rawItems = Array.isArray(order.orderItemList) ? order.orderItemList : [order.orderItemList];
        }

        const shipmentInfo = (rawItems[0] && rawItems[0].shipmentInfo) || order.shipmentInfo || {};
        const shippingCarrier = shipmentInfo.shipmentCompany?.name || shipmentInfo.shipmentCompany?.shortName || "Aras Kargo";
        const shippingTrackingNumber = shipmentInfo.trackingNumber || "";
        const campaignNumber = shipmentInfo.campaignNumber || shipmentInfo.shipmenCompanyCampaignNumber || "";

        const mappedLines = rawItems.map((l: any) => {
            const qty = parseInt(l.quantity || l.itemCount || 1, 10) || 1;
            const sellerInvoiceAmount = parseFloat(l.sellerInvoiceAmount || 0);
            let unitPrice = 0;
            if (sellerInvoiceAmount > 0) {
                unitPrice = sellerInvoiceAmount / qty;
            } else {
                const rawPrice = parseFloat(l.price || l.dueAmount || l.unitPrice || 0) || 0;
                const sellerDiscount = parseFloat(l.sellerDiscount || 0) || 0;
                unitPrice = Math.max(0, (rawPrice - (sellerDiscount / qty)) || rawPrice);
            }
            const taxRate = parseFloat(l.vatRate || l.kdv || l.taxRate || 20) || 20;
            const prodName = (l.productName || l.productTitle || l.title || l.productSellerCode || l.sellerStockCode || `N11 Sipariş Kalemi (${orderId})`).trim();
            const code = String(l.sellerStockCode || l.productSellerCode || l.productId || '').trim();

            return {
                name: prodName,
                quantity: qty,
                price: Math.round(unitPrice * 100) / 100,
                barcode: code,
                sku: code,
                n11ProductId: String(l.productId || '').trim(),
                taxRate: taxRate
            };
        });

        let grandTotal = parseFloat(order.totalAmount || order.dueAmount || order.sellerInvoiceAmount || 0);
        if (mappedLines.length > 0) {
            const linesSum = mappedLines.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
            if (linesSum > 0) {
                grandTotal = linesSum;
            }
        }
        grandTotal = Math.round(grandTotal * 100) / 100;

        let subtotal = 0;
        let taxAmount = 0;
        if (mappedLines.length > 0) {
            for (const item of mappedLines) {
                const lineTotal = item.price * item.quantity;
                const lineSubtotal = lineTotal / (1 + item.taxRate / 100);
                const lineTax = lineTotal - lineSubtotal;
                subtotal += lineSubtotal;
                taxAmount += lineTax;
            }
            subtotal = Math.round(subtotal * 100) / 100;
            taxAmount = Math.round(taxAmount * 100) / 100;
        } else {
            subtotal = Math.round((grandTotal / 1.20) * 100) / 100;
            taxAmount = Math.round((grandTotal - subtotal) * 100) / 100;
        }

        const invoiceNumber = `N11-${orderId}`;
        const orderNotes = [
            `N11 Sipariş No: ${order.orderNumber || orderId} (Paket No: ${orderId})`,
            `Fatura Ünvanı: ${fullCustomerName} ${taxNumber ? `(VKN/TCKN: ${taxNumber}${taxOffice ? ` - VD: ${taxOffice}` : ''})` : ''}`,
            `Fatura Adresi: ${fullBillingAddressStr}`,
            `Teslimat Alıcısı: ${shippingName} ${customerPhone ? `(Tel: ${customerPhone})` : ''}`,
            `Teslimat / Sevkiyat Adresi: ${fullShippingAddressStr}`,
            shippingTrackingNumber ? `Kargo / Sevkiyat: ${shippingCarrier} - Takip No: ${shippingTrackingNumber} ${campaignNumber ? `(Kampanya No: ${campaignNumber})` : ''}` : ''
        ].filter(Boolean).join('\n');

        const rawN11Status = String(order.status || order.statusName || 'New').trim();
        const rawN11StatusLower = rawN11Status.toLowerCase();
        const isN11Cancelled =
            rawN11StatusLower.includes('cancel') ||
            rawN11StatusLower.includes('reject') ||
            rawN11StatusLower.includes('return') ||
            rawN11StatusLower.includes('denied') ||
            rawN11StatusLower.includes('iptal') ||
            rawN11StatusLower.includes('iade') ||
            rawN11Status === '4' ||
            rawN11Status === '7';

        if (existing.rows.length > 0) {
            const existingRow = existing.rows[0];
            const client = await pool.connect();
            try {
                await client.query("BEGIN");

                const custRes = await client.query("SELECT id FROM customers WHERE store_id = $1 AND email = $2", [storeId, customerEmail]);
                let customerId = custRes.rows[0]?.id || null;

                if (customerId) {
                    await client.query(
                        `UPDATE customers SET 
                           full_name = COALESCE(NULLIF($1, ''), full_name),
                           company_title = COALESCE(NULLIF($1, ''), company_title),
                           name = COALESCE(NULLIF($2, ''), name),
                           surname = COALESCE(NULLIF($3, ''), surname),
                           address = COALESCE(NULLIF($4, ''), address),
                           city = COALESCE(NULLIF($5, ''), city),
                           tax_number = COALESCE(NULLIF($6, ''), tax_number),
                           tax_office = COALESCE(NULLIF($7, ''), tax_office),
                           tc_id = COALESCE(NULLIF($8, ''), tc_id),
                           phone = COALESCE(NULLIF($9, ''), phone),
                           is_corporate = $10
                         WHERE id = $11`,
                        [fullCustomerName, firstName, surname, fullBillingAddressStr, billing.city || shipping.city || "", taxNumber, taxOffice, tcId, customerPhone, isCorporate, customerId]
                    );
                } else {
                    const newCust = await client.query(
                        `INSERT INTO customers (store_id, email, password, full_name, company_title, name, surname, phone, address, city, tax_number, tax_office, tc_id, is_corporate) 
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
                         ON CONFLICT (store_id, email) DO UPDATE SET 
                           full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                           company_title = COALESCE(NULLIF(EXCLUDED.company_title, ''), customers.company_title),
                           name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
                           surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
                           phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
                           address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
                           city = COALESCE(NULLIF(EXCLUDED.city, ''), customers.city),
                           tax_number = COALESCE(NULLIF(EXCLUDED.tax_number, ''), customers.tax_number),
                           tax_office = COALESCE(NULLIF(EXCLUDED.tax_office, ''), customers.tax_office),
                           tc_id = COALESCE(NULLIF(EXCLUDED.tc_id, ''), customers.tc_id),
                           is_corporate = EXCLUDED.is_corporate
                         RETURNING id`,
                        [storeId, customerEmail, 'marketplace_user', fullCustomerName, fullCustomerName, firstName, surname, customerPhone, fullBillingAddressStr, billing.city || shipping.city || "", taxNumber, taxOffice, tcId, isCorporate]
                    );
                    customerId = newCust.rows[0]?.id;
                }

                const saleId = existingRow.sale_id;
                const salesInvoiceId = existingRow.sales_invoice_id;

                if (saleId) {
                    const prevSaleRes = await client.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [saleId, storeId]);
                    const wasSaleCancelled = ['cancelled', 'iptal', 'canceled'].includes(String(prevSaleRes.rows[0]?.status || '').toLowerCase().trim());
                    await client.query(
                        `UPDATE sales SET 
                           total_amount = $1, 
                           customer_name = $2, 
                           customer_id = COALESCE($3, customer_id), 
                           customer_phone = $4,
                           customer_address = $5,
                           shipping_carrier = $6,
                           tracking_number = $7,
                           notes = $8, 
                           created_at = $9,
                           status = CASE WHEN $11 THEN 'cancelled' ELSE status END,
                           cancellation_reason = CASE WHEN $11 THEN COALESCE(cancellation_reason, 'N11 Sipariş İptali/İadesi') ELSE cancellation_reason END
                         WHERE id = $10`,
                        [grandTotal, fullCustomerName, customerId, customerPhone, fullShippingAddressStr, shippingCarrier, shippingTrackingNumber, orderNotes, n11OrderDate, saleId, isN11Cancelled]
                    );
                    if (isN11Cancelled && !wasSaleCancelled) {
                        const items = await client.query("SELECT product_id, quantity FROM sale_items WHERE sale_id = $1", [saleId]);
                        for (const it of items.rows) {
                            if (it.product_id && it.quantity > 0) {
                                await client.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3", [it.quantity, it.product_id, storeId]);
                            }
                        }
                        await client.query(
                            "DELETE FROM stock_movements WHERE store_id = $1 AND (sale_id = $2 OR (invoice_id IS NOT NULL AND invoice_id = $3) OR invoice_number = $4)",
                            [storeId, saleId, salesInvoiceId || -1, invoiceNumber]
                        );
                    }
                }

                if (salesInvoiceId) {
                    await client.query(
                        `UPDATE sales_invoices SET 
                           customer_id = COALESCE($1, customer_id), 
                           customer_name = $2,
                           company_title = $2,
                           tax_number = $3,
                           tax_office = $4,
                           address = $5,
                           customer_email = $6,
                           invoice_date = $7, 
                           total_amount = $8, 
                           tax_amount = $9, 
                           grand_total = $10, 
                           notes = $11, 
                           waybill_carrier_name = $12,
                           waybill_tracking_number = $13,
                           created_at = $7,
                           status = CASE WHEN $15 THEN 'cancelled' ELSE status END
                         WHERE id = $14`,
                        [customerId, fullCustomerName, taxNumber, taxOffice, fullBillingAddressStr, customerEmail, n11OrderDate, subtotal, taxAmount, grandTotal, orderNotes, shippingCarrier, shippingTrackingNumber, salesInvoiceId, isN11Cancelled]
                    );

                    const existingItemsCheck = await client.query(
                        "SELECT COUNT(*) as total, COUNT(product_id) as linked FROM sales_invoice_items WHERE sales_invoice_id = $1",
                        [salesInvoiceId]
                    );
                    const totalItems = parseInt(String(existingItemsCheck.rows[0]?.total || 0), 10);
                    const linkedItems = parseInt(String(existingItemsCheck.rows[0]?.linked || 0), 10);

                    if (!isN11Cancelled && (totalItems === 0 || linkedItems < totalItems)) {
                        await client.query("DELETE FROM sales_invoice_items WHERE sales_invoice_id = $1", [salesInvoiceId]);
                        if (saleId) {
                            await client.query("DELETE FROM sale_items WHERE sale_id = $1", [saleId]);
                        }
                        if (mappedLines.length > 0 && saleId) {
                            await processMarketplaceOrderLines(client, storeId, saleId, salesInvoiceId, mappedLines, 'N11', orderId, fullCustomerName, invoiceNumber);
                        }
                    }
                }

                await client.query(
                    "UPDATE n11_orders SET created_at = $1, order_data = $2, status = $3 WHERE id = $4",
                    [n11OrderDate, order, rawN11Status, existingRow.id]
                );

                await client.query("COMMIT");
                try {
                    await syncMarketplaceOrderTreasury(pool, {
                        storeId,
                        platform: "n11",
                        salesInvoiceId,
                        saleId,
                        orderNumber: String(order.orderNumber || orderId),
                        invoiceNumber,
                        amount: grandTotal,
                        currency: "TRY",
                        customerName: fullCustomerName,
                        date: n11OrderDate,
                        status: isN11Cancelled ? "cancelled" : "completed",
                        notes: `N11 Sipariş No: ${order.orderNumber || orderId}`,
                    });
                } catch (trErr: any) {
                    console.warn(`[N11 Sync] Treasury update sync warning for #${orderId}:`, trErr?.message || trErr);
                }
                syncedCount++;
            } catch (e) {
                await client.query("ROLLBACK");
                console.error("N11 Order Backfill Error:", e);
            } finally {
                client.release();
            }
        } else {
            const client = await pool.connect();
            try {
                await client.query("BEGIN");

                let customerId = null;
                const custRes = await client.query("SELECT id FROM customers WHERE store_id = $1 AND email = $2", [storeId, customerEmail]);
                if (custRes.rows.length > 0) {
                    customerId = custRes.rows[0].id;
                    await client.query(
                        `UPDATE customers SET 
                           full_name = COALESCE(NULLIF($1, ''), full_name),
                           company_title = COALESCE(NULLIF($1, ''), company_title),
                           name = COALESCE(NULLIF($2, ''), name),
                           surname = COALESCE(NULLIF($3, ''), surname),
                           address = COALESCE(NULLIF($4, ''), address),
                           city = COALESCE(NULLIF($5, ''), city),
                           tax_number = COALESCE(NULLIF($6, ''), tax_number),
                           tax_office = COALESCE(NULLIF($7, ''), tax_office),
                           tc_id = COALESCE(NULLIF($8, ''), tc_id),
                           phone = COALESCE(NULLIF($9, ''), phone),
                           is_corporate = $10
                         WHERE id = $11`,
                        [fullCustomerName, firstName, surname, fullBillingAddressStr, billing.city || shipping.city || "", taxNumber, taxOffice, tcId, customerPhone, isCorporate, customerId]
                    );
                } else {
                    const newCust = await client.query(
                        `INSERT INTO customers (store_id, email, password, full_name, company_title, name, surname, phone, address, city, tax_number, tax_office, tc_id, is_corporate) 
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
                         ON CONFLICT (store_id, email) DO UPDATE SET 
                           full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                           company_title = COALESCE(NULLIF(EXCLUDED.company_title, ''), customers.company_title),
                           name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
                           surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
                           phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
                           address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
                           city = COALESCE(NULLIF(EXCLUDED.city, ''), customers.city),
                           tax_number = COALESCE(NULLIF(EXCLUDED.tax_number, ''), customers.tax_number),
                           tax_office = COALESCE(NULLIF(EXCLUDED.tax_office, ''), customers.tax_office),
                           tc_id = COALESCE(NULLIF(EXCLUDED.tc_id, ''), customers.tc_id),
                           is_corporate = EXCLUDED.is_corporate
                         RETURNING id`,
                        [storeId, customerEmail, 'marketplace_user', fullCustomerName, fullCustomerName, firstName, surname, customerPhone, fullBillingAddressStr, billing.city || shipping.city || "", taxNumber, taxOffice, tcId, isCorporate]
                    );
                    customerId = newCust.rows[0]?.id;
                }

                const saleRes = await client.query(
                    "INSERT INTO sales (store_id, total_amount, currency, status, customer_name, customer_id, customer_phone, customer_address, shipping_carrier, tracking_number, payment_method, notes, created_at, source) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING id",
                    [storeId, grandTotal, 'TRY', isN11Cancelled ? 'cancelled' : 'completed', fullCustomerName, customerId, customerPhone, fullShippingAddressStr, shippingCarrier, shippingTrackingNumber, 'N11 Satış', orderNotes, n11OrderDate, 'n11']
                );
                const saleId = saleRes.rows[0].id;

                const invoiceRes = await client.query(
                    "INSERT INTO sales_invoices (store_id, sale_id, customer_id, customer_name, company_title, tax_number, tax_office, address, customer_email, invoice_number, invoice_date, total_amount, tax_amount, grand_total, currency, payment_method, notes, invoice_type, status, waybill_carrier_name, waybill_tracking_number, is_tax_inclusive, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23) RETURNING id",
                    [storeId, saleId, customerId, fullCustomerName, fullCustomerName, taxNumber, taxOffice, fullBillingAddressStr, customerEmail, invoiceNumber, n11OrderDate, subtotal, taxAmount, grandTotal, 'TRY', 'N11 Satış', orderNotes, 'marketplace', isN11Cancelled ? 'cancelled' : 'completed', shippingCarrier, shippingTrackingNumber, true, n11OrderDate]
                );
                const salesInvoiceId = invoiceRes.rows[0].id;

                if (mappedLines.length > 0 && !isN11Cancelled) {
                    await processMarketplaceOrderLines(client, storeId, saleId, salesInvoiceId, mappedLines, 'N11', orderId, fullCustomerName, invoiceNumber);
                }

                await client.query(
                    "INSERT INTO n11_orders (store_id, n11_order_id, sale_id, sales_invoice_id, status, order_data, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
                    [storeId, orderId, saleId, salesInvoiceId, rawN11Status, order, n11OrderDate]
                );

                await client.query("COMMIT");
                try {
                    await syncMarketplaceOrderTreasury(pool, {
                        storeId,
                        platform: "n11",
                        salesInvoiceId,
                        saleId,
                        orderNumber: String(order.orderNumber || orderId),
                        invoiceNumber,
                        amount: grandTotal,
                        currency: "TRY",
                        customerName: fullCustomerName,
                        date: n11OrderDate,
                        status: isN11Cancelled ? "cancelled" : "completed",
                        notes: `N11 Sipariş No: ${order.orderNumber || orderId}`,
                    });
                } catch (trErr: any) {
                    console.warn(`[N11 Sync] Treasury sync warning for #${orderId}:`, trErr?.message || trErr);
                }
                syncedCount++;
                newOrdersCount++;
            } catch (e) {
                await client.query("ROLLBACK");
                console.error("N11 Order Sync Error:", e);
            } finally {
                client.release();
            }
        }
    }

    const newSettings = { ...settings, last_sync: new Date().toISOString() };
    await pool.query("UPDATE stores SET n11_settings = $1 WHERE id = $2", [newSettings, storeId]);

    return { syncedCount, newOrdersCount };
}

export async function syncHepsiburadaOrders(client: any, storeId: number, settings: any) {
    const response = await fetchWithRetry(async () => {
        return await axios.get(`https://merchant.hepsiburada.com/api/orders/merchantid/${settings.merchantId}`, {
            auth: { username: settings.apiKey, password: settings.apiSecret },
            timeout: 30000
        });
    }, "Hepsiburada", storeId);
    
    await logAction(storeId, null, "sync_hepsiburada", "marketplace_sync", null, "Hepsiburada Order Sync", null, response.data);
    return response.data.orders || [];
}

function parseTrendyolOrderDate(rawDate: any): Date {
    if (rawDate === null || rawDate === undefined || rawDate === "") return new Date();
    if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;
    const num = Number(rawDate);
    if (Number.isFinite(num) && num > 0) {
        const ms = num < 10_000_000_000 ? num * 1000 : num;
        const d = new Date(ms);
        if (!isNaN(d.getTime())) return d;
    }
    const parsed = new Date(String(rawDate));
    return isNaN(parsed.getTime()) ? new Date() : parsed;
}

export async function syncTrendyolOrders(client: any, storeId: number, settings: any, days: number = 28) {
    const merchantId = String(settings?.merchantId || "").trim();
    const apiKey = String(settings?.apiKey || "").trim();
    const apiSecret = String(settings?.apiSecret || "").trim();
    const storeFrontCode = (settings?.storeFrontCode && String(settings.storeFrontCode).trim() !== "1"
        ? String(settings.storeFrontCode).trim()
        : "TR").toUpperCase();

    if (!merchantId || !apiKey || !apiSecret) {
        throw new Error("Trendyol API bilgileri eksik (merchantId, apiKey veya apiSecret boş).");
    }

    const headers = {
        "User-Agent": `${merchantId} - SelfIntegration`,
        "Accept": "application/json",
        "storeFrontCode": storeFrontCode
    };
    const auth = { username: apiKey, password: apiSecret };

    // Trendyol Order V2 allows a maximum 14-day span per query (default is only 7 days if omitted)
    const totalDays = Math.max(1, Math.min(Number(days) || 28, 90));
    const windowMs = 14 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const startLimitMs = nowMs - totalDays * 24 * 60 * 60 * 1000;

    const dedupMap = new Map<string, any>();
    let useLegacyEndpoint = false;

    for (let winEnd = nowMs; winEnd > startLimitMs; winEnd -= windowMs) {
        const winStart = Math.max(startLimitMs, winEnd - windowMs);
        let page = 0;
        let totalPages = 1;
        const maxPagesPerWindow = 10;

        while (page < totalPages && page < maxPagesPerWindow) {
            const buildUrl = (legacy: boolean) => {
                const base = legacy
                    ? `https://apigw.trendyol.com/integration/order/sellers/${merchantId}/orders`
                    : `https://apigw.trendyol.com/integration/order/sellers/${merchantId}/v2/orders`;
                const qs = new URLSearchParams({
                    startDate: String(Math.floor(winStart)),
                    endDate: String(Math.floor(winEnd)),
                    size: "200",
                    page: String(page),
                    orderByField: "PackageLastModifiedDate",
                    orderByDirection: "DESC"
                });
                return `${base}?${qs.toString()}`;
            };

            let response: any;
            try {
                response = await fetchWithRetry(async () => {
                    return await axios.get(buildUrl(useLegacyEndpoint), { auth, headers, timeout: 30000 });
                }, "Trendyol", storeId, 2, 1500);
            } catch (err: any) {
                const status = err?.response?.status;
                // Fallback to legacy endpoint only if v2 endpoint specifically returns 404
                if (!useLegacyEndpoint && status === 404) {
                    useLegacyEndpoint = true;
                    response = await fetchWithRetry(async () => {
                        return await axios.get(buildUrl(true), { auth, headers, timeout: 30000 });
                    }, "Trendyol", storeId, 2, 1500);
                } else {
                    throw err;
                }
            }

            const data = response?.data || {};
            const content = Array.isArray(data.content) ? data.content : [];
            for (const pkg of content) {
                const key = String(pkg?.shipmentPackageId || pkg?.id || pkg?.orderNumber || "").trim();
                if (key) {
                    dedupMap.set(key, pkg);
                }
            }

            totalPages = Math.max(1, Number(data.totalPages || 1));
            page++;
            if (content.length < 200) break;
        }
    }

    const allOrders = Array.from(dedupMap.values());
    await logAction(storeId, null, "sync_trendyol", "marketplace_sync", null, `Trendyol Order Sync (${allOrders.length} paket)`, null, { count: allOrders.length, days: totalDays });
    return allOrders;
}

export async function syncStoreTrendyolOrdersToDatabase(
    storeId: number,
    settings: any,
    days: number = 28
): Promise<{ syncedCount: number; newOrdersCount: number; totalFetched: number; errors: Array<{ orderId: string; error: string }> }> {
    const tyOrders = await syncTrendyolOrders(pool, storeId, settings, days);
    let syncedCount = 0;
    let newOrdersCount = 0;
    const errors: Array<{ orderId: string; error: string }> = [];

    for (const order of tyOrders) {
        const orderNumber = String(order.orderNumber || "").trim();
        const packageId = String(order.shipmentPackageId || order.id || "").trim();
        const trendyolOrderId = packageId || orderNumber;
        if (!trendyolOrderId) continue;

        const displayOrderNo = orderNumber || packageId;
        const tyRawStatus = String(order.status || order.shipmentPackageStatus || "Created").trim();
        const tyStatusLower = tyRawStatus.toLowerCase();
        const isTyCancelled =
            tyStatusLower.includes("cancel") ||
            tyStatusLower.includes("iptal") ||
            tyStatusLower.includes("return") ||
            tyStatusLower.includes("iade") ||
            tyStatusLower.includes("unsupplied") ||
            tyStatusLower.includes("reject");

        const tyOrderDate = parseTrendyolOrderDate(order.orderDate || order.originShipmentDate || order.createdDate || order.lastModifiedDate);

        // Extract customer & billing details from Trendyol V2 fields (invoiceAddress / shipmentAddress / root)
        const invAddr = order.invoiceAddress || {};
        const shipAddr = order.shipmentAddress || {};

        const firstName = String(invAddr.firstName || order.customerFirstName || shipAddr.firstName || "").trim();
        const lastName = String(invAddr.lastName || order.customerLastName || shipAddr.lastName || "").trim();
        const combinedName = `${firstName} ${lastName}`.trim();
        const rawCustomerName = String(
            invAddr.fullName ||
            order.customer ||
            combinedName ||
            shipAddr.fullName ||
            "Trendyol Müşterisi"
        ).trim();

        const companyName = String(invAddr.company || "").trim();
        const companyTitle = companyName || rawCustomerName;

        const nameParts = rawCustomerName.split(/\s+/).filter(Boolean);
        const surnameVal = lastName || (nameParts.length > 1 ? nameParts.pop()! : "");
        const firstNameVal = firstName || nameParts.join(" ") || rawCustomerName;

        const rawEmail = String(order.customerEmail || order.email || "").trim();
        const customerEmail = rawEmail || `ty-${trendyolOrderId}@trendyol.com`;
        const customerPhone = String(invAddr.phone || shipAddr.phone || order.phone || "").trim();

        const rawTaxNo = String(
            invAddr.taxNumber ||
            order.taxNumber ||
            invAddr.tcIdentityNumber ||
            order.tcIdentityNumber ||
            ""
        ).replace(/\D/g, "").trim();
        const resolvedTaxNumber = (rawTaxNo.length === 10 || rawTaxNo.length === 11) ? rawTaxNo : "11111111111";
        const isCorporate = resolvedTaxNumber.length === 10 || Boolean(companyName);
        const taxOffice = String(invAddr.taxOffice || "").trim();

        const billingAddress = String(invAddr.fullAddress || "").trim() ||
            [invAddr.address1, invAddr.address2, invAddr.neighborhood, invAddr.district, invAddr.city]
                .map((s) => String(s || "").trim())
                .filter(Boolean)
                .join(", ");
        const shippingAddress = String(shipAddr.fullAddress || "").trim() ||
            [shipAddr.address1, shipAddr.address2, shipAddr.neighborhood, shipAddr.district, shipAddr.city]
                .map((s) => String(s || "").trim())
                .filter(Boolean)
                .join(", ");
        const fullAddress = billingAddress || shippingAddress || "";
        const customerCity = String(invAddr.city || shipAddr.city || "").trim();
        const customerDistrict = String(invAddr.district || shipAddr.district || "").trim();

        const cargoProvider = String(order.cargoProviderName || "").trim();
        const cargoTracking = String(order.cargoTrackingNumber || "").trim();

        // Parse V2 order lines (gross KDV-inclusive unit price)
        const rawLines = Array.isArray(order.lines) ? order.lines : [];
        const mappedLines = rawLines.map((l: any) => {
            const qty = Math.max(1, Number(l.quantity) || 1);
            const explicitUnitPrice = Number(l.price ?? l.lineUnitPrice ?? 0);
            const explicitLineTotal = Number(l.lineTotalPrice ?? 0);
            const rawAmount = Number(l.amount ?? l.lineGrossAmount ?? 0);
            const rawDiscount = Number(l.discount ?? 0) + Number(l.tyDiscount ?? 0);

            let grossUnitPrice = 0;
            if (explicitUnitPrice > 0) {
                grossUnitPrice = explicitUnitPrice;
            } else if (explicitLineTotal > 0) {
                grossUnitPrice = explicitLineTotal / qty;
            } else if (rawAmount > 0) {
                grossUnitPrice = Math.max(0, rawAmount - (rawDiscount / qty));
            }
            grossUnitPrice = Math.round(grossUnitPrice * 100) / 100;

            const vatRate = Number(l.vatRate ?? l.taxRate ?? 20);
            const barcode = String(l.barcode || l.stockCode || l.merchantSku || "").trim();
            const sku = String(l.stockCode || l.merchantSku || l.sku || "").trim();
            const prodName = String(
                l.productName ||
                l.title ||
                sku ||
                barcode ||
                `Trendyol Sipariş Kalemi (#${displayOrderNo})`
            ).trim();

            return {
                name: prodName,
                quantity: qty,
                price: grossUnitPrice,
                barcode,
                sku,
                merchantSku: String(l.merchantSku || l.stockCode || "").trim(),
                taxRate: Number.isFinite(vatRate) ? vatRate : 20,
            };
        });

        // Compute financials accurately (KDV dahil -> net matrah + KDV)
        const rawRootTotal = parseFloat(
            order.packageTotalPrice ??
            order.totalPrice ??
            order.total ??
            order.packageGrossAmount ??
            order.grossAmount ??
            0
        ) || 0;
        const linesGrossSum = mappedLines.reduce((sum: number, ml: any) => sum + (ml.price * ml.quantity), 0);
        const grandTotal = Math.round((rawRootTotal > 0 ? rawRootTotal : linesGrossSum) * 100) / 100;

        let subtotal = 0;
        let taxAmount = 0;
        if (mappedLines.length > 0 && linesGrossSum > 0) {
            for (const ml of mappedLines) {
                const lineGross = ml.price * ml.quantity;
                const lineNet = lineGross / (1 + ml.taxRate / 100);
                subtotal += lineNet;
                taxAmount += (lineGross - lineNet);
            }
            subtotal = Math.round(subtotal * 100) / 100;
            taxAmount = Math.round((grandTotal - subtotal) * 100) / 100;
        } else {
            subtotal = Math.round((grandTotal / 1.20) * 100) / 100;
            taxAmount = Math.round((grandTotal - subtotal) * 100) / 100;
        }

        const orderNotes = [
            `Trendyol Sipariş No: #${displayOrderNo}${packageId && packageId !== displayOrderNo ? ` (Paket: ${packageId})` : ""}`,
            cargoProvider || cargoTracking ? `Kargo: ${cargoProvider}${cargoTracking ? ` - Takip: ${cargoTracking}` : ""}` : "",
            customerDistrict || customerCity ? `İlçe: ${customerDistrict} | İl: ${customerCity}` : ""
        ].filter(Boolean).join("\n");

        // Match existing record by shipmentPackageId OR orderNumber
        const existing = await pool.query(
            `SELECT id, trendyol_order_id, sale_id, sales_invoice_id, status
             FROM trendyol_orders
             WHERE store_id = $1 AND (trendyol_order_id = $2 OR ($3 <> '' AND trendyol_order_id = $3))
             LIMIT 1`,
            [storeId, trendyolOrderId, orderNumber]
        );

        if (existing.rows.length === 0) {
            const client = await pool.connect();
            try {
                await client.query("BEGIN");

                // Ensure unique invoice number even when one Trendyol order splits into multiple shipment packages
                let invoiceNumber = `TY-${displayOrderNo}`;
                const dupInvCheck = await client.query(
                    "SELECT id FROM sales_invoices WHERE store_id = $1 AND invoice_number = $2 LIMIT 1",
                    [storeId, invoiceNumber]
                );
                if (dupInvCheck.rows.length > 0 && packageId && packageId !== displayOrderNo) {
                    invoiceNumber = `TY-${displayOrderNo}-${packageId}`;
                }

                let customerId: number | null = null;
                const custRes = await client.query(
                    "SELECT id FROM customers WHERE store_id = $1 AND email = $2",
                    [storeId, customerEmail]
                );
                if (custRes.rows.length > 0) {
                    customerId = custRes.rows[0].id;
                    await client.query(
                        `UPDATE customers SET
                           full_name = COALESCE(NULLIF($1, ''), full_name),
                           company_title = COALESCE(NULLIF($2, ''), company_title),
                           name = COALESCE(NULLIF($3, ''), name),
                           surname = COALESCE(NULLIF($4, ''), surname),
                           phone = COALESCE(NULLIF($5, ''), phone),
                           address = COALESCE(NULLIF($6, ''), address),
                           city = COALESCE(NULLIF($7, ''), city),
                           district = COALESCE(NULLIF($8, ''), district),
                           tax_number = COALESCE(NULLIF($9, ''), tax_number),
                           tax_office = COALESCE(NULLIF($10, ''), tax_office),
                           is_corporate = $11
                         WHERE id = $12`,
                        [rawCustomerName, companyTitle, firstNameVal, surnameVal, customerPhone, fullAddress, customerCity, customerDistrict, resolvedTaxNumber !== "11111111111" ? resolvedTaxNumber : "", taxOffice, isCorporate, customerId]
                    );
                } else {
                    const newCust = await client.query(
                        `INSERT INTO customers (store_id, email, password, full_name, company_title, name, surname, phone, address, city, district, tax_number, tax_office, is_corporate)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                         ON CONFLICT (store_id, email) DO UPDATE SET
                           full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                           company_title = COALESCE(NULLIF(EXCLUDED.company_title, ''), customers.company_title),
                           name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
                           surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
                           phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
                           address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
                           city = COALESCE(NULLIF(EXCLUDED.city, ''), customers.city),
                           district = COALESCE(NULLIF(EXCLUDED.district, ''), customers.district),
                           tax_number = COALESCE(NULLIF(EXCLUDED.tax_number, ''), customers.tax_number),
                           tax_office = COALESCE(NULLIF(EXCLUDED.tax_office, ''), customers.tax_office),
                           is_corporate = EXCLUDED.is_corporate
                         RETURNING id`,
                        [storeId, customerEmail, "marketplace_user", rawCustomerName, companyTitle, firstNameVal, surnameVal, customerPhone, fullAddress, customerCity, customerDistrict, resolvedTaxNumber !== "11111111111" ? resolvedTaxNumber : "", taxOffice, isCorporate]
                    );
                    customerId = newCust.rows[0]?.id || null;
                }

                const saleRes = await client.query(
                    `INSERT INTO sales (store_id, total_amount, currency, status, customer_name, customer_id, customer_phone, customer_address, shipping_carrier, tracking_number, payment_method, notes, created_at, source)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING id`,
                    [
                        storeId,
                        grandTotal,
                        order.currencyCode || "TRY",
                        isTyCancelled ? "cancelled" : "completed",
                        rawCustomerName,
                        customerId,
                        customerPhone,
                        shippingAddress || fullAddress,
                        cargoProvider,
                        cargoTracking,
                        "Trendyol Satış",
                        orderNotes,
                        tyOrderDate,
                        "trendyol"
                    ]
                );
                const saleId = saleRes.rows[0].id;

                const invoiceRes = await client.query(
                    `INSERT INTO sales_invoices
                      (store_id, sale_id, customer_id, customer_name, company_title, tax_number, tax_office, address, customer_district, customer_city, customer_email,
                       invoice_number, invoice_date, total_amount, tax_amount, grand_total, currency, payment_method, notes, invoice_type, status,
                       is_tax_inclusive, invoice_profile, gi_invoice_type, waybill_carrier_name, waybill_tracking_number, created_at)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27)
                     RETURNING id`,
                    [
                        storeId,
                        saleId,
                        customerId,
                        rawCustomerName,
                        companyTitle,
                        resolvedTaxNumber,
                        taxOffice,
                        fullAddress,
                        customerDistrict,
                        customerCity,
                        customerEmail,
                        invoiceNumber,
                        tyOrderDate,
                        subtotal,
                        taxAmount,
                        grandTotal,
                        order.currencyCode || "TRY",
                        "Trendyol Satış",
                        orderNotes,
                        "marketplace",
                        isTyCancelled ? "cancelled" : "approved",
                        true,
                        isCorporate ? "TICARIFATURA" : "EARSIVFATURA",
                        "SATIS",
                        cargoProvider,
                        cargoTracking,
                        tyOrderDate
                    ]
                );
                const salesInvoiceId = invoiceRes.rows[0].id;

                if (mappedLines.length > 0 && !isTyCancelled) {
                    await processMarketplaceOrderLines(
                        client,
                        storeId,
                        saleId,
                        salesInvoiceId,
                        mappedLines,
                        "Trendyol",
                        displayOrderNo,
                        rawCustomerName,
                        invoiceNumber
                    );
                } else {
                    await client.query(
                        "INSERT INTO sales_invoice_items (sales_invoice_id, product_name, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7)",
                        [salesInvoiceId, `Trendyol Sipariş Kalemi (#${displayOrderNo})`, 1, grandTotal, 20, taxAmount, subtotal]
                    );
                }

                await client.query(
                    "INSERT INTO trendyol_orders (store_id, trendyol_order_id, sale_id, sales_invoice_id, status, order_data, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
                    [storeId, trendyolOrderId, saleId, salesInvoiceId, tyRawStatus, order, tyOrderDate]
                );

                await client.query("COMMIT");

                try {
                    await syncMarketplaceOrderTreasury(pool, {
                        storeId,
                        platform: "trendyol",
                        salesInvoiceId,
                        saleId,
                        orderNumber: displayOrderNo,
                        invoiceNumber,
                        amount: grandTotal,
                        currency: order.currencyCode || "TRY",
                        customerName: rawCustomerName,
                        date: tyOrderDate,
                        status: isTyCancelled ? "cancelled" : "approved",
                        notes: `Trendyol Siparişi: #${displayOrderNo}`,
                    });
                } catch (trErr: any) {
                    console.warn(`[Trendyol Sync] Treasury sync warning for #${displayOrderNo}:`, trErr?.message || trErr);
                }

                syncedCount++;
                newOrdersCount++;
            } catch (e: any) {
                await client.query("ROLLBACK");
                console.error(`[Trendyol Sync] Order #${displayOrderNo} insert error:`, e?.message || e);
                errors.push({ orderId: displayOrderNo, error: e?.message || String(e) });
            } finally {
                client.release();
            }
        } else {
            const exRow = existing.rows[0];
            const invoiceNumber = `TY-${displayOrderNo}`;
            try {
                await pool.query(
                    "UPDATE trendyol_orders SET status = $1, order_data = $2 WHERE id = $3",
                    [tyRawStatus, order, exRow.id]
                );

                if (exRow.sales_invoice_id) {
                    const invCheck = await pool.query(
                        "SELECT ettn, integration_status, customer_name, grand_total FROM sales_invoices WHERE id = $1",
                        [exRow.sales_invoice_id]
                    );
                    const invMeta = invCheck.rows[0] || {};
                    const intStUpper = String(invMeta.integration_status || "").toUpperCase();
                    const alreadySentToGib = Boolean(invMeta.ettn) && ["APPROVED", "ONAYLANDI", "1300", "SUCCESS", "SENT", "GÖNDERİLDİ", "GONDERILDI", "QUEUED", "PROCESSING"].includes(intStUpper);

                    if (!alreadySentToGib && (!invMeta.customer_name || Number(invMeta.grand_total || 0) === 0) && grandTotal > 0) {
                        await pool.query(
                            `UPDATE sales_invoices
                             SET customer_name = COALESCE(NULLIF($1, ''), customer_name),
                                 company_title = COALESCE(NULLIF($2, ''), company_title),
                                 tax_number = COALESCE(NULLIF($3, ''), tax_number),
                                 tax_office = COALESCE(NULLIF($4, ''), tax_office),
                                 address = COALESCE(NULLIF($5, ''), address),
                                 customer_district = COALESCE(NULLIF($6, ''), customer_district),
                                 customer_city = COALESCE(NULLIF($7, ''), customer_city),
                                 customer_email = COALESCE(NULLIF($8, ''), customer_email),
                                 total_amount = $9, tax_amount = $10, grand_total = $11,
                                 waybill_carrier_name = COALESCE(NULLIF($12, ''), waybill_carrier_name),
                                 waybill_tracking_number = COALESCE(NULLIF($13, ''), waybill_tracking_number)
                             WHERE id = $14`,
                            [rawCustomerName, companyTitle, resolvedTaxNumber, taxOffice, fullAddress, customerDistrict, customerCity, customerEmail, subtotal, taxAmount, grandTotal, cargoProvider, cargoTracking, exRow.sales_invoice_id]
                        );
                    }
                }

                if (isTyCancelled) {
                    if (exRow.sales_invoice_id) {
                        await pool.query("UPDATE sales_invoices SET status = 'cancelled' WHERE id = $1 AND store_id = $2", [exRow.sales_invoice_id, storeId]);
                    }
                    if (exRow.sale_id) {
                        const saleCheck = await pool.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [exRow.sale_id, storeId]);
                        const wasSaleCancelled = ["cancelled", "iptal", "canceled"].includes(String(saleCheck.rows[0]?.status || "").toLowerCase().trim());
                        await pool.query(
                            "UPDATE sales SET status = 'cancelled', cancellation_reason = COALESCE(cancellation_reason, 'Trendyol Sipariş İptali/İadesi') WHERE id = $1 AND store_id = $2",
                            [exRow.sale_id, storeId]
                        );
                        if (!wasSaleCancelled) {
                            const items = await pool.query("SELECT product_id, quantity FROM sale_items WHERE sale_id = $1", [exRow.sale_id]);
                            for (const it of items.rows) {
                                if (it.product_id && it.quantity > 0) {
                                    await pool.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3", [it.quantity, it.product_id, storeId]);
                                }
                            }
                        }
                    }
                    await pool.query(
                        "DELETE FROM stock_movements WHERE store_id = $1 AND (sale_id = $2 OR (invoice_id IS NOT NULL AND invoice_id = $3) OR invoice_number = $4)",
                        [storeId, exRow.sale_id || -1, exRow.sales_invoice_id || -1, invoiceNumber]
                    );
                }

                try {
                    await syncMarketplaceOrderTreasury(pool, {
                        storeId,
                        platform: "trendyol",
                        salesInvoiceId: exRow.sales_invoice_id,
                        saleId: exRow.sale_id,
                        orderNumber: displayOrderNo,
                        invoiceNumber,
                        amount: grandTotal,
                        currency: order.currencyCode || "TRY",
                        customerName: rawCustomerName,
                        date: tyOrderDate,
                        status: isTyCancelled ? "cancelled" : "approved",
                        notes: `Trendyol Siparişi: #${displayOrderNo}`,
                    });
                } catch (trErr: any) {
                    console.warn(`[Trendyol Sync] Treasury update warning for #${displayOrderNo}:`, trErr?.message || trErr);
                }

                syncedCount++;
            } catch (updErr: any) {
                console.warn(`[Trendyol Sync] Order #${displayOrderNo} update warning:`, updErr?.message || updErr);
            }
        }
    }

    return { syncedCount, newOrdersCount, totalFetched: tyOrders.length, errors };
}

export async function syncPazaramaOrders(client: any, storeId: number, settings: any) {
    const { PazaramaService } = await import("./backend/pazaramaService.js");
    const pzService = new PazaramaService(settings || {});
    const orders = await fetchWithRetry(
        async () => pzService.getOrders({ pageSize: 100, pageNumber: 1 }),
        "Pazarama-getOrdersForApi",
        storeId
    );
    await logAction(storeId, null, "sync_pazarama", "marketplace_sync", null, "Pazarama Order Sync (getOrdersForApi)", null, { count: orders.length });
    return orders;
}


export async function testN11Connection(settings: any) {
  try {
    const soapEnvelope = `
        <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:sch="http://www.n11.com/service/genel/OrderService">
           <soapenv:Body>
              <sch:DetailedOrderListRequest>
                 <auth>
                    <appKey>${settings.appKey}</appKey>
                    <appSecret>${settings.appSecret}</appSecret>
                 </auth>
                 <searchData><status>New</status></searchData>
              </sch:DetailedOrderListRequest>
           </soapenv:Body>
        </soapenv:Envelope>
      `;
      const response = await axios.post("https://api.n11.com/ws/OrderService.wsdl", soapEnvelope, {
        headers: { 'Content-Type': 'text/xml;charset=UTF-8' },
        timeout: 10000
      });
      const parsedResult = await parseStringPromise(response.data, { explicitArray: false, ignoreAttrs: true });
      return parsedResult['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['DetailedOrderListResponse']?.result?.status === 'success';
  } catch (e) {
      console.error("N11 Test Failure:", e);
      return false;
  }
}

export async function testHepsiburadaConnection(settings: any) {
    try {
      const response = await axios.get(`https://merchant.hepsiburada.com/api/orders/merchantid/${settings.merchantId}`, {
        auth: { username: settings.apiKey, password: settings.apiSecret },
        timeout: 10000
      });
      return response.status === 200;
    } catch (e) { return false; }
}

export async function testTrendyolConnection(settings: any) {
    try {
      const merchantId = String(settings?.merchantId || "").trim();
      const apiKey = String(settings?.apiKey || "").trim();
      const apiSecret = String(settings?.apiSecret || "").trim();
      if (!merchantId || !apiKey || !apiSecret) return false;
      const storeFrontCode = (settings?.storeFrontCode && String(settings.storeFrontCode).trim() !== "1"
        ? String(settings.storeFrontCode).trim()
        : "TR").toUpperCase();

      const response = await axios.get(`https://apigw.trendyol.com/integration/order/sellers/${merchantId}/v2/orders?size=1`, {
        auth: { username: apiKey, password: apiSecret },
        headers: {
          "User-Agent": `${merchantId} - SelfIntegration`,
          "Accept": "application/json",
          "storeFrontCode": storeFrontCode
        },
        timeout: 10000
      });
      return response.status === 200;
    } catch (e) { return false; }
}

export async function testPazaramaConnectionDetailed(settings: any): Promise<{ success: boolean; message: string; tokenOk: boolean; apiOk: boolean }> {
    try {
        const { PazaramaService } = await import("./backend/pazaramaService.js");
        const pzService = new PazaramaService(settings || {});
        return await pzService.testConnection();
    } catch (e: any) {
        return {
            success: false,
            tokenOk: false,
            apiOk: false,
            message: e?.message || "Pazarama bağlantı testi başarısız."
        };
    }
}

export async function testPazaramaConnection(settings: any) {
    const result = await testPazaramaConnectionDetailed(settings);
    return result.success;
}

export async function autoUnpublishIfZeroStock(productId: number, storeId: number, dbClient?: any) {
  const queryRunner = dbClient ? dbClient.query.bind(dbClient) : pool.query.bind(pool);
  
  try {
    const res = await queryRunner(
      `SELECT id, name, barcode, sku, price, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, hepsiburada_sku, 
              amazon_asin, amazon_sku, n11_id,
              is_hepsiburada_active, is_amazon_active, is_trendyol_active, is_n11_active, is_pazarama_active,
              marketplace_data
       FROM products WHERE id = $1 AND store_id = $2`,
      [productId, storeId]
    );

    if (res.rows.length === 0) return;
    const p = res.rows[0];
    const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);

    if (currentStock <= 0) {
      const isAnyActive = p.is_hepsiburada_active || p.is_amazon_active || p.is_trendyol_active || p.is_n11_active || p.is_pazarama_active;
      
      let mpData = p.marketplace_data || {};
      if (typeof mpData === "string") {
        try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
      }
      mpData = mpData || {};

      const nowIso = new Date().toISOString();
      if (p.is_hepsiburada_active || mpData.hepsiburada?.status === 'ACTIVE') {
        if (!mpData.hepsiburada) mpData.hepsiburada = {};
        mpData.hepsiburada.status = 'INACTIVE';
        mpData.hepsiburada.manuallyUnpublished = true;
        mpData.hepsiburada.unpublishedAt = nowIso;
      }
      if (p.is_amazon_active || mpData.amazon?.status === 'ACTIVE') {
        if (!mpData.amazon) mpData.amazon = {};
        mpData.amazon.status = 'INACTIVE';
        mpData.amazon.manuallyUnpublished = true;
        mpData.amazon.unpublishedAt = nowIso;
      }
      if (p.is_trendyol_active || mpData.trendyol?.status === 'ACTIVE') {
        if (!mpData.trendyol) mpData.trendyol = {};
        mpData.trendyol.status = 'INACTIVE';
        mpData.trendyol.manuallyUnpublished = true;
      }
      if (p.is_n11_active || mpData.n11?.status === 'ACTIVE') {
        if (!mpData.n11) mpData.n11 = {};
        mpData.n11.status = 'INACTIVE';
        mpData.n11.manuallyUnpublished = true;
      }
      if (p.is_pazarama_active || mpData.pazarama?.status === 'ACTIVE') {
        if (!mpData.pazarama) mpData.pazarama = {};
        mpData.pazarama.status = 'INACTIVE';
        mpData.pazarama.manuallyUnpublished = true;
      }

      console.log(`[Auto-Unpublish Zero Stock] Product ID ${productId} ("${p.name}") stock is ${currentStock} <= 0. Auto closing active marketplace listings.`);
      
      await queryRunner(
        `UPDATE products 
         SET is_hepsiburada_active = false,
             is_amazon_active = false,
             is_trendyol_active = false,
             is_n11_active = false,
             is_pazarama_active = false,
             hepsiburada_last_sync = NOW(),
             amazon_last_sync = NOW(),
             marketplace_data = $3
         WHERE id = $1 AND store_id = $2`,
        [productId, storeId, JSON.stringify(mpData)]
      );

      // Async trigger to marketplaces to set stock=0 and close offers
      (async () => {
        try {
          const storeRes = await pool.query(
            "SELECT hepsiburada_settings, amazon_settings, n11_settings, trendyol_settings, pazarama_settings, branding FROM stores WHERE id = $1", 
            [storeId]
          );
          const st = storeRes.rows[0];
          
          // 1. Hepsiburada Stock 0
          if (p.is_hepsiburada_active || p.hepsiburada_sku) {
            const hbSettings = st?.hepsiburada_settings || st?.branding?.hepsiburada_settings;
            if (hbSettings?.merchantId && hbSettings?.apiKey && hbSettings?.apiSecret) {
              const { HepsiburadaService } = await import("./backend/hepsiburadaService.js");
              const hbService = new HepsiburadaService(hbSettings, storeId);
              const mSku = p.barcode || p.hepsiburada_sku || p.sku;
              if (mSku) {
                await hbService.updatePriceAndStock([{
                  MerchantSku: String(mSku).trim(),
                  HepsiburadaSku: p.hepsiburada_sku || "",
                  Price: 0,
                  AvailableStock: 0,
                  DispatchTime: 1
                }]).catch(e => console.warn(`[Auto-Unpublish HB Warning]: ${e.message}`));
              }
            }
          }

          // 2. Amazon Stock 0 & Offer Closure
          if (p.is_amazon_active || p.amazon_asin || p.amazon_sku) {
            const amzSettings = st?.amazon_settings || st?.branding?.amazon_settings;
            if (amzSettings?.sellerId && (amzSettings?.refresh_token || amzSettings?.refreshToken)) {
              const { AmazonService, AMAZON_TR_MARKETPLACE_ID } = await import("./backend/amazonService.js");
              const amzService = new AmazonService(amzSettings, storeId);
              const sku = p.amazon_sku || mpData?.amazon?.sku || p.sku || p.barcode;
              if (sku) {
                const safePrice = Math.max(1, parseFloat(String(p.price || 0)) || 100);
                await amzService.updateListingsItem(String(sku).trim(), safePrice, 0)
                  .catch(e => console.warn(`[Auto-Unpublish Amazon Update Warning]: ${e.message}`));

                // Also delete listing offer via SP-API to completely close the offer
                await amzService.deleteListingsItem(String(sku).trim())
                  .catch(delErr => console.warn(`[Auto-Unpublish Amazon Delete Warning]: ${delErr?.message || delErr}`));
              }
            }
          }

          // 3. N11 Stock 0
          if (p.is_n11_active && (p.n11_id || p.barcode || p.sku)) {
            const n11Settings = st?.n11_settings || st?.branding?.n11_settings;
            const appKey = n11Settings?.appKey || n11Settings?.apiKey;
            const appSecret = n11Settings?.appSecret || n11Settings?.apiSecret;
            if (appKey && appSecret) {
              const { N11Service } = await import("./backend/n11Service.js");
              const auth = { appKey: String(appKey).trim(), appSecret: String(appSecret).trim() };
              const stockCode = (
                mpData?.n11?.sellerStockCode ||
                mpData?.n11?.productSellerCode ||
                mpData?.n11?.stockCode ||
                mpData?.n11?.attributes?.stockCode ||
                p.sku ||
                p.barcode ||
                ""
              ).trim();
              if (stockCode) {
                await N11Service.updatePriceAndStock(
                  auth,
                  stockCode,
                  Math.max(1, parseFloat(String(p.price || 0)) || 100),
                  0
                ).catch(e => console.warn(`[Auto-Unpublish N11 Warning]: ${e.message}`));
              }
            }
          }

          // 4. Trendyol Stock 0
          if (p.is_trendyol_active || p.barcode || p.sku) {
            const tySettings = st?.trendyol_settings || st?.branding?.trendyol_settings;
            if (tySettings?.merchantId && tySettings?.apiKey && tySettings?.apiSecret) {
              const cleanBarcode = String(p.barcode || p.sku || "").trim();
              if (cleanBarcode) {
                const auth = { username: tySettings.apiKey.trim(), password: tySettings.apiSecret.trim() };
                const storeFrontCode = (tySettings.storeFrontCode && String(tySettings.storeFrontCode).trim() !== "1" ? String(tySettings.storeFrontCode).trim() : "TR").toUpperCase();
                const headers = {
                  "User-Agent": `${tySettings.merchantId.trim()} - SelfIntegration`,
                  "Accept": "application/json",
                  "Content-Type": "application/json",
                  "storeFrontCode": storeFrontCode
                };
                await axios.post(
                  `https://apigw.trendyol.com/integration/inventory/sellers/${tySettings.merchantId.trim()}/products/price-and-inventory`,
                  { items: [{ barcode: cleanBarcode, quantity: 0, salePrice: Math.max(1, Number(p.price || 1)), listPrice: Math.max(1, Number(p.price || 1)) }] },
                  { auth, headers, timeout: 8000 }
                ).catch(e => console.warn(`[Auto-Unpublish Trendyol Warning]: ${e.message}`));
              }
            }
          }

          // 5. Pazarama Stock 0 (Official updateStock-v2 with OAuth2 Bearer Token)
          if (p.is_pazarama_active || mpData?.pazarama?.code) {
            const pzSettings = st?.pazarama_settings || st?.branding?.pazarama_settings;
            if (pzSettings?.apiKey && pzSettings?.apiSecret) {
              const pzCode = String(mpData?.pazarama?.code || p.barcode || p.sku || "").trim();
              if (pzCode) {
                const { PazaramaService } = await import("./backend/pazaramaService.js");
                const pzService = new PazaramaService(pzSettings);
                await pzService.updateStocks([{ code: pzCode, stockCount: 0 }])
                  .catch(e => console.warn(`[Auto-Unpublish Pazarama Warning]: ${e.message}`));
              }
            }
          }
        } catch (e: any) {
          console.warn(`[Auto-Unpublish Marketplace Sync Error]: ${e.message}`);
        }
      })();
    }
  } catch (err: any) {
    console.error(`[Auto-Unpublish Zero Stock Error]:`, err?.message || err);
  }
}

/**
 * Instant Real-Time Marketplace Stock Synchronizer
 * Automatically triggered whenever products stock changes:
 * - Sales Invoices (POST/PUT/DELETE)
 * - Purchase Invoices (POST/PUT/DELETE)
 * - POS Sales / Kasalar (Fast POS, Regular POS, Web Automation)
 * - Returns & Cancellations
 * - Direct Product Edits
 *
 * Runs non-blocking (async / fire-and-forget) to keep cashier / POS responses instant (<50ms).
 */
export async function syncProductStockToMarketplaces(
  productIds: (number | string)[],
  storeId: number,
  options?: { reason?: string }
): Promise<{ syncedCount: number; errorsCount: number }> {
  const validIds = Array.from(
    new Set(
      (productIds || [])
        .map(id => Number(id))
        .filter(id => !isNaN(id) && id > 0)
    )
  );

  if (validIds.length === 0 || !storeId) {
    return { syncedCount: 0, errorsCount: 0 };
  }

  try {
    const prodRes = await pool.query(
      `SELECT id, name, barcode, sku, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, category, sub_category,
              is_hepsiburada_active, hepsiburada_sku,
              is_amazon_active, amazon_asin, amazon_sku,
              is_trendyol_active, is_n11_active, is_pazarama_active,
              marketplace_data
       FROM products
       WHERE id = ANY($1) AND store_id = $2`,
      [validIds, storeId]
    );

    if (prodRes.rows.length === 0) {
      return { syncedCount: 0, errorsCount: 0 };
    }

    const products = prodRes.rows;

    const storeRes = await pool.query(
      "SELECT hepsiburada_settings, amazon_settings, n11_settings, trendyol_settings, pazarama_settings, currency_rates, branding FROM stores WHERE id = $1",
      [storeId]
    );
    const store = storeRes.rows[0] || {};
    const branding = store.branding || {};
    const rates = store.currency_rates || branding.currency_rates || {};

    const getPriceInTry = (p: any) => {
      let rawPrice = parseFloat(String(p.price || 0));
      const curr = String(p.currency || "TRY").toUpperCase();
      if (curr === "USD" && rates.USD) rawPrice *= Number(rates.USD);
      else if (curr === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
      else if (curr === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);
      return rawPrice;
    };

    let syncedCount = 0;
    let errorsCount = 0;

    // 1. Zero-stock / fully-reserved out-of-stock guard
    for (const p of products) {
      const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
      if (currentStock <= 0) {
        await autoUnpublishIfZeroStock(p.id, storeId);
      }
    }

    // 2. Hepsiburada Real-Time Sync
    const hbSettings = store.hepsiburada_settings || branding.hepsiburada_settings;
    if (hbSettings?.merchantId && hbSettings?.apiSecret) {
      const hbProducts = products.filter(p => {
        const cleanHbSku = p.hepsiburada_sku && String(p.hepsiburada_sku).trim().toLowerCase() !== 'null' ? String(p.hepsiburada_sku).trim() : null;
        return Boolean(p.is_hepsiburada_active) && Boolean(cleanHbSku);
      });

      if (hbProducts.length > 0) {
        try {
          const { HepsiburadaService } = await import("./backend/hepsiburadaService.js");
          const hbService = new HepsiburadaService({ ...hbSettings, apiKey: hbSettings.apiKey || "lookprice_dev" }, storeId);

          const hbItems = hbProducts.map(p => {
            let mpData = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            const priceInTry = getPriceInTry(p);
            const effectivePrice = hbService.calculateMarketplacePrice(priceInTry, p.category, p.sub_category);
            const merchantSku = mpData?.hepsiburada?.merchantSku || p.barcode || p.sku || p.hepsiburada_sku;
            const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            return {
              MerchantSku: String(merchantSku).trim(),
              HepsiburadaSku: p.hepsiburada_sku || mpData?.hepsiburada?.hepsiburadaSku || "",
              Price: effectivePrice,
              AvailableStock: currentStock,
              DispatchTime: hbSettings.defaultDispatchTime || 1
            };
          });

          await hbService.updatePriceAndStock(hbItems);
          const hbIds = hbProducts.map(p => p.id);
          await pool.query(
            "UPDATE products SET hepsiburada_last_sync = NOW(), hepsiburada_last_error = NULL WHERE id = ANY($1)",
            [hbIds]
          );
          syncedCount += hbItems.length;
          console.log(`[Instant Marketplace Sync] Successfully pushed ${hbItems.length} products to Hepsiburada for store ${storeId} (Reason: ${options?.reason || "stock_change"}).`);
        } catch (hbErr: any) {
          errorsCount++;
          console.warn(`[Instant Marketplace Sync HB Error] Store ${storeId}:`, hbErr?.message || hbErr);
        }
      }
    }

    // 3. Amazon Real-Time Sync
    const amzSettings = store.amazon_settings || branding.amazon_settings;
    if (amzSettings?.sellerId && (amzSettings?.refresh_token || amzSettings?.refreshToken)) {
      const amzProducts = products.filter(p => {
        const cleanAsin = p.amazon_asin && String(p.amazon_asin).trim().toLowerCase() !== 'null' && !String(p.amazon_asin).startsWith('http') ? String(p.amazon_asin).trim().toUpperCase() : null;
        return Boolean(p.is_amazon_active) && Boolean(cleanAsin && cleanAsin.length >= 9);
      });

      if (amzProducts.length > 0) {
        try {
          const { AmazonService } = await import("./backend/amazonService.js");
          const amzService = new AmazonService(amzSettings, storeId);

          for (const p of amzProducts) {
            let mpData: any = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            const sku = p.amazon_sku || mpData?.amazon?.sku || p.sku || p.barcode;
            if (!sku) continue;
            const priceInTry = getPriceInTry(p);
            const effectiveAmzPrice = amzService.calculateMarketplacePrice(priceInTry, p.category, p.sub_category);
            const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            const amzRes = await amzService.updateListingsItem(String(sku).trim(), effectiveAmzPrice, currentStock);
            if (amzRes.success) {
              syncedCount++;
            } else {
              errorsCount++;
            }
          }
          const amzIds = amzProducts.map(p => p.id);
          await pool.query(
            "UPDATE products SET amazon_last_sync = NOW() WHERE id = ANY($1)",
            [amzIds]
          );
          console.log(`[Instant Marketplace Sync] Successfully pushed ${amzProducts.length} products to Amazon for store ${storeId} (Reason: ${options?.reason || "stock_change"}).`);
        } catch (amzErr: any) {
          errorsCount++;
          console.warn(`[Instant Marketplace Sync Amazon Error] Store ${storeId}:`, amzErr?.message || amzErr);
        }
      }
    }

    // 4. Trendyol Real-Time Sync
    const tySettings = store.trendyol_settings || branding.trendyol_settings;
    if (tySettings?.merchantId && tySettings?.apiKey && tySettings?.apiSecret) {
      const tyProducts = products.filter(p => Boolean(p.is_trendyol_active) && Boolean(p.barcode || p.sku));
      if (tyProducts.length > 0) {
        try {
          const auth = { username: tySettings.apiKey.trim(), password: tySettings.apiSecret.trim() };
          const storeFrontCode = (tySettings.storeFrontCode && String(tySettings.storeFrontCode).trim() !== "1" ? String(tySettings.storeFrontCode).trim() : "TR").toUpperCase();
          const headers = {
            "User-Agent": `${tySettings.merchantId.trim()} - SelfIntegration`,
            "Accept": "application/json",
            "Content-Type": "application/json",
            "storeFrontCode": storeFrontCode
          };
          const { N11Service } = await import("./backend/n11Service.js");
          const tyItems = tyProducts.map(p => {
            const priceInTry = getPriceInTry(p);
            const finalPriceTRY = N11Service.calculateMarketplacePrice(priceInTry, p.category, p.sub_category, tySettings);
            const roundedPrice = Math.round(finalPriceTRY * 100) / 100;
            const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);
            const cleanBarcode = String(p.barcode || p.sku || "").trim();
            return {
              barcode: cleanBarcode,
              quantity: currentStock,
              salePrice: roundedPrice,
              listPrice: roundedPrice
            };
          });

          await axios.post(
            `https://apigw.trendyol.com/integration/inventory/sellers/${tySettings.merchantId.trim()}/products/price-and-inventory`,
            { items: tyItems },
            { auth, headers, timeout: 10000 }
          );

          const tyIds = tyProducts.map(p => p.id);
          await pool.query(
            "UPDATE products SET trendyol_last_error = NULL WHERE id = ANY($1)",
            [tyIds]
          );
          syncedCount += tyItems.length;
          console.log(`[Instant Marketplace Sync] Successfully pushed ${tyItems.length} products to Trendyol for store ${storeId} (Reason: ${options?.reason || "stock_change"}).`);
        } catch (tyErr: any) {
          errorsCount++;
          console.warn(`[Instant Marketplace Sync Trendyol Error] Store ${storeId}:`, tyErr?.message || tyErr);
        }
      }
    }

    // 5. N11 Real-Time Sync
    const n11Settings = store.n11_settings || branding.n11_settings;
    const n11AppKey = n11Settings?.appKey || n11Settings?.apiKey;
    const n11AppSecret = n11Settings?.appSecret || n11Settings?.apiSecret;
    if (n11AppKey && n11AppSecret) {
      const n11Products = products.filter(p => Boolean(p.is_n11_active) || (p.marketplace_data?.n11?.status === 'ACTIVE'));
      if (n11Products.length > 0) {
        try {
          const auth = { appKey: String(n11AppKey).trim(), appSecret: String(n11AppSecret).trim() };
          const { N11Service } = await import("./backend/n11Service.js");

          const n11SkuBatch: Array<{ stockCode: string; listPrice: number; salePrice: number; quantity: number }> = [];
          for (const p of n11Products) {
            let mpData = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            const sellerCode = (
              mpData?.n11?.sellerStockCode ||
              mpData?.n11?.productSellerCode ||
              mpData?.n11?.stockCode ||
              mpData?.n11?.attributes?.stockCode ||
              p.sku ||
              p.barcode ||
              mpData?.n11?.attributes?.merchantSku ||
              mpData?.n11?.attributes?.Barcode ||
              ""
            ).trim();

            if (!sellerCode) continue;
            const priceInTry = getPriceInTry(p);
            const effectivePrice = N11Service.calculateMarketplacePrice(priceInTry, p.category, p.sub_category, n11Settings);
            const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            if (effectivePrice > 0) {
              n11SkuBatch.push({
                stockCode: sellerCode,
                listPrice: effectivePrice,
                salePrice: effectivePrice,
                quantity: currentStock
              });
            }
          }

          if (n11SkuBatch.length > 0) {
            const n11Res = await N11Service.updatePriceAndStockBatch(auth, n11SkuBatch).catch(() => null);
            if (n11Res?.success) {
              syncedCount += n11SkuBatch.length;
              const n11Ids = n11Products.map(p => p.id);
              await pool.query(
                "UPDATE products SET n11_last_sync = NOW(), n11_last_error = NULL WHERE id = ANY($1)",
                [n11Ids]
              );
            }
          }
          console.log(`[Instant Marketplace Sync] Successfully pushed ${n11SkuBatch.length} products to N11 for store ${storeId} (Reason: ${options?.reason || "stock_change"}).`);
        } catch (n11Err: any) {
          errorsCount++;
          console.warn(`[Instant Marketplace Sync N11 Error] Store ${storeId}:`, n11Err?.message || n11Err);
        }
      }
    }

    // 6. Pazarama Real-Time Price & Stock Sync (Official updatePrice-v2 & updateStock-v2)
    const pzSettings = store.pazarama_settings || branding.pazarama_settings;
    if (pzSettings?.apiKey && pzSettings?.apiSecret) {
      const pzProducts = products.filter(p => Boolean(p.is_pazarama_active));
      if (pzProducts.length > 0) {
        try {
          const { PazaramaService } = await import("./backend/pazaramaService.js");
          const { N11Service } = await import("./backend/n11Service.js");
          const pzService = new PazaramaService(pzSettings);

          const priceItems: Array<{ code: string; listPrice: number; salePrice: number }> = [];
          const stockItems: Array<{ code: string; stockCount: number }> = [];

          for (const p of pzProducts) {
            let mpData = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
            }
            const code = String(mpData?.pazarama?.code || p.barcode || p.sku || "").trim();
            if (!code) continue;

            const priceInTry = getPriceInTry(p);
            const effectivePrice = Math.round(N11Service.calculateMarketplacePrice(priceInTry, p.category, p.sub_category, pzSettings) * 100) / 100;
            const currentStock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            if (effectivePrice > 0) {
              priceItems.push({ code, listPrice: effectivePrice, salePrice: effectivePrice });
            }
            stockItems.push({ code, stockCount: currentStock });
          }

          if (stockItems.length > 0) {
            await pzService.updateStocks(stockItems);
          }
          if (priceItems.length > 0) {
            await pzService.updatePrices(priceItems);
          }

          if (stockItems.length > 0 || priceItems.length > 0) {
            const pzIds = pzProducts.map(p => p.id);
            await pool.query(
              "UPDATE products SET pazarama_last_error = NULL WHERE id = ANY($1)",
              [pzIds]
            );
            syncedCount += Math.max(stockItems.length, priceItems.length);
            console.log(`[Instant Marketplace Sync] Successfully pushed ${stockItems.length} products to Pazarama for store ${storeId} (Reason: ${options?.reason || "stock_change"}).`);
          }
        } catch (pzErr: any) {
          errorsCount++;
          console.warn(`[Instant Marketplace Sync Pazarama Error] Store ${storeId}:`, pzErr?.message || pzErr);
        }
      }
    }

    return { syncedCount, errorsCount };
  } catch (err: any) {
    console.error("[Instant Marketplace Sync Exception]:", err?.message || err);
    return { syncedCount: 0, errorsCount: 1 };
  }
}

