import axios from "axios";
import { pool } from "../../../../models/db";
import { processMarketplaceOrderLines } from "../../marketplaceSync";
import { syncMarketplaceOrderTreasury } from "../../../../routes/store/treasurySync";
import { HepsiburadaClient } from "./hepsiburadaClient";
import { parseTurkeyMarketplaceDate, formatTurkeyDateYMD, formatTurkeyTimeHMS } from "../../../utils/turkeyTime";

export async function fetchHepsiburadaOrders(
  client: HepsiburadaClient,
  options?: {
    status?: "open" | "unpacked" | "ready_to_ship" | "in_transit" | "delivered" | "cancelled" | "all";
    offset?: number;
    limit?: number;
    beginDate?: string;
    endDate?: string;
    timespan?: number;
  }
): Promise<any[]> {
  const limit = options?.limit || 100;
  const offset = options?.offset || 0;
  const merchantId = (client.config.merchantId || "").trim();
  const apiSecret = (client.config.apiSecret || "").trim();

  if (!merchantId || !apiSecret) {
    throw new Error("Hepsiburada API bilgileri eksik (Merchant ID veya API Secret şifresi girilmemiş).");
  }

  const timespan = options?.timespan !== undefined ? options.timespan : 30;

  const groupedOrdersMap = new Map<string, any>();
  let lastError: any = null;

  const processRawItems = (items: any[]) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item) continue;

      if (Array.isArray(item.items) && item.items.length > 0) {
        const oKey = String(item.orderNumber || item.packageNumber || item.orderId || item.id || "").trim();
        if (oKey) {
          if (!groupedOrdersMap.has(oKey)) {
            groupedOrdersMap.set(oKey, { ...item });
          } else {
            const existing = groupedOrdersMap.get(oKey);
            const existingItemIds = new Set(
              (existing.items || []).map((it: any) => String(it.id || it.sku || it.merchantSKU || ""))
            );
            for (const sub of item.items) {
              const sId = String(sub.id || sub.sku || sub.merchantSKU || "");
              if (sId && !existingItemIds.has(sId)) {
                existing.items.push(sub);
                existingItemIds.add(sId);
              }
            }
          }
        }
        continue;
      }

      const oNum = String(item.orderNumber || item.order_number || item.orderId || item.packageNumber || item.id || "").trim();
      if (!oNum) continue;

      if (!groupedOrdersMap.has(oNum)) {
        groupedOrdersMap.set(oNum, {
          ...item,
          id: item.orderId || item.id || oNum,
          orderNumber: oNum,
          items: [{ ...item }],
        });
      } else {
        const existing = groupedOrdersMap.get(oNum);
        if (!Array.isArray(existing.items)) {
          existing.items = [{ ...existing }];
        }
        const itemKey = String(item.id || item.sku || item.merchantSKU || item.name || "");
        const alreadyExists = existing.items.some(
          (it: any) => String(it.id || it.sku || it.merchantSKU || it.name || "") === itemKey
        );
        if (!alreadyExists) {
          existing.items.push({ ...item });
        }
        if (item.cargoTrackingNumber && !existing.cargoTrackingNumber) existing.cargoTrackingNumber = item.cargoTrackingNumber;
        if (item.packageNumber && !existing.packageNumber) existing.packageNumber = item.packageNumber;
        if (item.cargoCompany && !existing.cargoCompany) existing.cargoCompany = item.cargoCompany;
      }
    }
  };

  const queryUrls: string[] = [
    `${client.omsBaseUrl}/orders/merchantid/${merchantId}?timespan=${timespan}&limit=${limit}&offset=${offset}`,
    `${client.omsBaseUrl}/packages/merchantid/${merchantId}?timespan=${timespan}&limit=${limit}`,
    `${client.omsBaseUrl}/orders/merchantid/${merchantId}?limit=${limit}&offset=${offset}`,
    `${client.omsBaseUrl}/packages/merchantid/${merchantId}?limit=${limit}`,
  ];

  if (options?.beginDate) {
    queryUrls.unshift(`${client.omsBaseUrl}/orders/merchantid/${merchantId}?begindate=${encodeURIComponent(options.beginDate)}&limit=${limit}`);
    queryUrls.unshift(`${client.omsBaseUrl}/packages/merchantid/${merchantId}?begindate=${encodeURIComponent(options.beginDate)}&limit=${limit}`);
  }

  const candidates = client.getAuthCandidates(client.workingAuth);
  let anyAuthenticatedSuccess = false;

  for (const cand of candidates) {
    const headers = client.getHeaders(cand.username, cand.userAgent);
    let candGotAuthFailure = false;

    for (const url of queryUrls) {
      try {
        const response = await axios.get(url, { headers, timeout: 8000 });
        const rawData = response.data;
        if (typeof rawData === "string" && rawData.includes("<!DOCTYPE")) continue;
        anyAuthenticatedSuccess = true;
        client.persistWorkingAuth(cand, "oms").catch(() => {});
        const items = rawData?.items || rawData?.orders || rawData?.packages || (Array.isArray(rawData) ? rawData : []);
        if (Array.isArray(items) && items.length > 0) {
          processRawItems(items);
        }
      } catch (err: any) {
        lastError = err;
        if (client.isAuthError(err)) {
          candGotAuthFailure = true;
          break;
        }
      }
    }

    if (anyAuthenticatedSuccess) {
      break;
    }

    if (candGotAuthFailure || lastError) {
      try {
        const legacyRes = await axios.get(
          `https://merchant.hepsiburada.com/api/orders/merchantid/${merchantId}`,
          { headers, timeout: 8000 }
        );
        const rawData = legacyRes.data;
        if (rawData && typeof rawData === "object" && !String(rawData).includes("<!DOCTYPE")) {
          anyAuthenticatedSuccess = true;
          client.persistWorkingAuth(cand, "oms").catch(() => {});
          const items = rawData?.items || rawData?.orders || rawData?.packages || (Array.isArray(rawData) ? rawData : []);
          if (Array.isArray(items) && items.length > 0) {
            processRawItems(items);
          }
          break;
        }
      } catch (legacyErr: any) {
        if (!client.isAuthError(legacyErr)) {
          lastError = legacyErr;
        }
      }
    }
  }

  const finalOrders = Array.from(groupedOrdersMap.values());
  if (finalOrders.length > 0 || anyAuthenticatedSuccess) {
    return finalOrders;
  }

  if (lastError?.response?.status === 401 || lastError?.response?.status === 403) {
    throw new Error(
      `Hepsiburada API Kimlik Doğrulama Hatası (401/403): Satıcı ID (${merchantId}) ve Servis Anahtarı kombinasyonu Hepsiburada tarafından reddedildi.`
    );
  }

  return [];
}

export async function syncHepsiburadaOrdersToDatabase(
  client: HepsiburadaClient,
  options?: { beginDate?: string; timespan?: number }
): Promise<{ syncedCount: number; errors: any[] }> {
  const rawOrders = await fetchHepsiburadaOrders(client, {
    limit: 100,
    timespan: options?.timespan !== undefined ? options.timespan : 30,
    beginDate: options?.beginDate,
  });
  let syncedCount = 0;
  const errors: any[] = [];

  for (const order of rawOrders) {
    const orderId = String(order.id || order.orderNumber || order.orderId || "");
    if (!orderId) continue;

    const orderNumber = String(
      order.orderNumber ||
      order.order_number ||
      (order.items && order.items[0]?.orderNumber) ||
      ""
    ).trim();

    const existing = await pool.query(
      `SELECT id, sales_invoice_id, sale_id FROM hepsiburada_orders 
       WHERE store_id = $1 AND (
         hepsiburada_order_id = $2 
         OR ($3 != '' AND (
           order_data->>'orderNumber' = $3 
           OR order_data->'items'->0->>'orderNumber' = $3
         ))
       )`,
      [client.storeId, orderId, orderNumber]
    );

    const rawItems = (Array.isArray(order.items) && order.items.length > 0)
      ? order.items
      : (Array.isArray(order.lines) && order.lines.length > 0)
        ? order.lines
        : (Array.isArray(order.orderItems) && order.orderItems.length > 0)
          ? order.orderItems
          : (Array.isArray(order.lineItems) && order.lineItems.length > 0)
            ? order.lineItems
            : (order.name || order.sku || order.merchantSKU || order.productName)
              ? [order]
              : [];

    let calculatedGrossTotal = 0;
    let calculatedTaxTotal = 0;

    const mappedLines = rawItems.map((l: any) => {
      const pName = String(
        l.name ||
        l.productName ||
        l.title ||
        l.merchantSKU ||
        l.merchantSku ||
        (orderNumber ? `Hepsiburada Sipariş Ürünü (#${orderNumber})` : "Hepsiburada Ürünü")
      ).trim();

      const qty = Number(l.quantity || l.qty || 1);
      const vatRate = Number(l.vatRate !== undefined ? l.vatRate : (l.vat_rate !== undefined ? l.vat_rate : 20));

      const rawGross = parseFloat(
        l.totalPrice?.amount ||
        l.totalPrice ||
        (parseFloat(l.unitPrice?.amount || l.price?.amount || l.unitPrice || l.price || 0) * qty)
      ) || 0;

      const lineTax = Number((rawGross - (rawGross / (1 + vatRate / 100))).toFixed(2));
      calculatedGrossTotal += rawGross;
      calculatedTaxTotal += lineTax;

      let netUnitPrice = 0;
      if (rawGross > 0 && qty > 0) {
        const grossUnit = rawGross / qty;
        netUnitPrice = Number((grossUnit / (1 + vatRate / 100)).toFixed(4));
      }

      const barcode = String(l.productBarcode || l.barcode || l.merchantSKU || l.merchantSku || l.sku || "").trim();
      const sku = String(l.merchantSKU || l.merchantSku || l.sku || "").trim();

      return {
        name: pName,
        quantity: qty,
        price: netUnitPrice,
        isPriceNet: true,
        barcode,
        sku,
        merchantSku: String(l.merchantSKU || l.merchantSku || "").trim(),
        hbSku: String(l.sku || l.hbSku || "").trim(),
        taxRate: vatRate,
      };
    });

    const grandTotal = calculatedGrossTotal > 0
      ? Number(calculatedGrossTotal.toFixed(2))
      : (parseFloat(order.total || order.totalPrice?.amount || order.grossAmount || order.totalAmount || 0) || 0);

    const taxAmount = calculatedTaxTotal > 0
      ? Number(calculatedTaxTotal.toFixed(2))
      : Number((grandTotal * (20 / 120)).toFixed(2));

    const subtotal = Number((grandTotal - taxAmount).toFixed(2));

    const hbOrderDate = parseTurkeyMarketplaceDate(order.orderDate || order.created_at);
    const hbInvoiceDateYmd = formatTurkeyDateYMD(hbOrderDate);
    const hbInvoiceTimeHms = formatTurkeyTimeHMS(hbOrderDate);

    const invoiceNumber = orderNumber
      ? `HB-${orderNumber}`
      : `HB-${String(orderId).replace(/[^a-zA-Z0-9]/g, "").slice(0, 10)}`;

    if (existing.rows.length === 0) {
      const dbClient = await pool.connect();
      try {
        await dbClient.query("BEGIN");

        const invoiceAddr = order.invoice?.address || order.invoiceAddress || {};
        const shippingAddr = order.shippingAddress || order.deliveryAddress || {};

        const companyTitle = String(
          invoiceAddr.name ||
          order.companyName ||
          order.invoice?.title ||
          invoiceAddr.companyName ||
          ""
        ).trim();

        const contactName = String(
          order.customerName ||
          shippingAddr.name ||
          order.recipientName ||
          order.customer ||
          order.buyer?.name ||
          shippingAddr.fullName ||
          invoiceAddr.name ||
          ""
        ).trim();

        const rawTaxNumber = String(order.invoice?.taxNumber || order.taxNumber || "").trim();
        const rawTckn = String(order.invoice?.turkishIdentityNumber || order.identityNo || order.tcId || "").trim();

        let resolvedTaxNumber = "";
        if (rawTaxNumber && rawTaxNumber !== "11111111111") {
          resolvedTaxNumber = rawTaxNumber;
        } else if (rawTckn && rawTckn !== "11111111111") {
          resolvedTaxNumber = rawTckn;
        } else {
          resolvedTaxNumber = rawTaxNumber || rawTckn || "11111111111";
        }

        const taxOffice = String(order.invoice?.taxOffice || order.taxOffice || "").trim();
        const isCompany = resolvedTaxNumber.length === 10 && resolvedTaxNumber !== "11111111111";

        const customerName = (isCompany && companyTitle)
          ? companyTitle
          : (companyTitle || contactName || "Hepsiburada Müşterisi");

        const customerEmail = String(
          invoiceAddr.email ||
          shippingAddr.email ||
          order.email ||
          order.customerEmail ||
          (orderNumber ? `${orderNumber}@hepsifatura.com` : `hb_${orderId}@hepsifatura.com`)
        ).trim();

        const customerPhone = String(
          invoiceAddr.phoneNumber ||
          shippingAddr.phoneNumber ||
          order.phone ||
          order.phoneNumber ||
          ""
        ).trim();

        const rawAddress = String(invoiceAddr.address || shippingAddr.address || order.billingAddress || "").trim();
        const addressTown = String(invoiceAddr.town || invoiceAddr.district || shippingAddr.town || shippingAddr.district || "").trim();
        const addressCity = String(invoiceAddr.city || shippingAddr.city || "").trim();
        const addressParts = [rawAddress];
        if (addressTown && !rawAddress.toLowerCase().includes(addressTown.toLowerCase())) {
          addressParts.push(addressTown);
        }
        if (addressCity && !rawAddress.toLowerCase().includes(addressCity.toLowerCase())) {
          addressParts.push(addressCity);
        }
        const fullAddress = addressParts.filter(Boolean).join(" ") || rawAddress;

        let customerId = null;
        const custRes = await dbClient.query(
          `SELECT id FROM customers 
           WHERE store_id = $1 AND (
             email = $2 
             OR (phone = $3 AND phone != '') 
             OR (tax_number = $4 AND tax_number != '11111111111' AND tax_number != '')
           )`,
          [client.storeId, customerEmail, customerPhone, resolvedTaxNumber]
        );

        if (custRes.rows.length > 0) {
          customerId = custRes.rows[0].id;
          await dbClient.query(
            `UPDATE customers SET 
               full_name = COALESCE(NULLIF(full_name, 'Hepsiburada Müşterisi'), $1),
               company_title = COALESCE(company_title, $2),
               tax_number = COALESCE(NULLIF(tax_number, '11111111111'), $3),
               tax_office = COALESCE(tax_office, $4),
               address = COALESCE(NULLIF(address, ''), $5),
               phone = COALESCE(NULLIF(phone, ''), $6),
               is_corporate = $7
             WHERE id = $8`,
            [customerName, companyTitle || null, resolvedTaxNumber || null, taxOffice || null, fullAddress, customerPhone, isCompany, customerId]
          );
        } else {
          const rawCustName = customerName.trim();
          const nameParts = rawCustName.split(" ");
          const surnameVal = nameParts.length > 1 ? nameParts.pop()! : "";
          const firstNameVal = nameParts.join(" ") || rawCustName;
          const effectiveEmail = customerEmail || `hb_${orderId || Date.now()}_${Math.random().toString(36).substring(2, 7)}@hepsifatura.com`;

          const newCust = await dbClient.query(
            `INSERT INTO customers 
              (store_id, email, password, full_name, name, surname, phone, address, tax_number, tax_office, company_title, is_corporate, tc_id) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
             ON CONFLICT (store_id, email) DO UPDATE SET
               full_name = COALESCE(NULLIF(EXCLUDED.full_name, 'Hepsiburada Müşterisi'), customers.full_name),
               name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
               surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
               phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
               address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
               tax_number = COALESCE(NULLIF(EXCLUDED.tax_number, '11111111111'), customers.tax_number),
               tax_office = COALESCE(NULLIF(EXCLUDED.tax_office, ''), customers.tax_office),
               company_title = COALESCE(NULLIF(EXCLUDED.company_title, ''), customers.company_title),
               is_corporate = EXCLUDED.is_corporate,
               tc_id = COALESCE(EXCLUDED.tc_id, customers.tc_id)
             RETURNING id`,
            [
              client.storeId,
              effectiveEmail,
              "marketplace_user",
              rawCustName,
              firstNameVal,
              surnameVal,
              customerPhone,
              fullAddress,
              resolvedTaxNumber,
              taxOffice,
              companyTitle || null,
              isCompany,
              resolvedTaxNumber.length === 11 ? resolvedTaxNumber : null,
            ]
          );
          customerId = newCust.rows[0]?.id;
        }

        const hbRawSt = String(order.status || "").toLowerCase();
        const isHbCancelled = hbRawSt.includes("cancel") || hbRawSt.includes("iptal") || hbRawSt === "unpacked_cancelled";

        const saleRes = await dbClient.query(
          `INSERT INTO sales 
            (store_id, total_amount, currency, status, customer_name, customer_id, customer_phone, customer_address, payment_method, notes, created_at) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
          [
            client.storeId,
            grandTotal,
            order.currency || "TRY",
            isHbCancelled ? "cancelled" : "completed",
            customerName,
            customerId,
            customerPhone,
            fullAddress,
            "Hepsiburada Satış",
            `Hepsiburada Siparişi: #${orderNumber || orderId}`,
            hbOrderDate,
          ]
        );
        const saleId = saleRes.rows[0].id;

        const invoiceRes = await dbClient.query(
          `INSERT INTO sales_invoices 
            (store_id, sale_id, customer_id, invoice_number, invoice_date, invoice_time, total_amount, tax_amount, grand_total, currency, payment_method, notes, invoice_type, status,
             customer_name, company_title, tax_number, tax_office, address, customer_email, is_tax_inclusive, invoice_profile, gi_invoice_type, created_at) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24) RETURNING id`,
          [
            client.storeId,
            saleId,
            customerId,
            invoiceNumber,
            hbInvoiceDateYmd,
            hbInvoiceTimeHms,
            subtotal,
            taxAmount,
            grandTotal,
            order.currency || "TRY",
            "Hepsiburada Satış",
            `Hepsiburada Siparişi: #${orderNumber || orderId}`,
            "marketplace",
            isHbCancelled ? "cancelled" : "approved",
            customerName,
            companyTitle || customerName,
            resolvedTaxNumber,
            taxOffice,
            fullAddress,
            customerEmail,
            false,
            isCompany ? "TICARIFATURA" : "EARSIVFATURA",
            "SATIS",
            hbOrderDate,
          ]
        );
        const salesInvoiceId = invoiceRes.rows[0].id;

        if (mappedLines.length > 0) {
          await processMarketplaceOrderLines(
            dbClient,
            client.storeId,
            saleId,
            salesInvoiceId,
            mappedLines,
            "Hepsiburada",
            orderNumber || orderId,
            customerName,
            invoiceNumber
          );
        } else {
          await dbClient.query(
            `INSERT INTO sales_invoice_items 
              (sales_invoice_id, product_name, quantity, unit_price, tax_rate, tax_amount, total_price) 
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              salesInvoiceId,
              `Hepsiburada Siparişi (#${orderNumber || orderId})`,
              1,
              subtotal,
              20,
              taxAmount,
              subtotal,
            ]
          );
        }

        await dbClient.query(
          `INSERT INTO hepsiburada_orders 
            (store_id, hepsiburada_order_id, sale_id, sales_invoice_id, status, package_number, cargo_tracking_number, cargo_provider_name, order_data) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            client.storeId,
            orderId,
            saleId,
            salesInvoiceId,
            order.status || "New",
            order.packageNumber || null,
            order.cargoTrackingNumber || order.trackingNumber || null,
            order.cargoProviderName || order.cargoCompany || null,
            order,
          ]
        );

        await dbClient.query("COMMIT");
        try {
          await syncMarketplaceOrderTreasury(pool, {
            storeId: client.storeId,
            platform: "hepsiburada",
            salesInvoiceId,
            saleId,
            orderNumber: String(orderNumber || orderId),
            invoiceNumber,
            amount: grandTotal,
            currency: order.currency || "TRY",
            customerName,
            date: hbOrderDate,
            status: isHbCancelled ? "cancelled" : "approved",
            notes: `Hepsiburada Siparişi: #${orderNumber || orderId}`,
          });
        } catch (trErr: any) {
          console.warn(`[HB Sync] Treasury sync warning for #${orderId}:`, trErr?.message || trErr);
        }
        syncedCount++;
      } catch (err: any) {
        await dbClient.query("ROLLBACK");
        console.error(`HB Order ${orderId} sync error:`, err);
        errors.push({ orderId, error: err.message });
      } finally {
        dbClient.release();
      }
    } else {
      const existingRow = existing.rows[0];
      const existingHbOrderId = existingRow.id;
      const existingInvoiceId = existingRow.sales_invoice_id;
      const existingSaleId = existingRow.sale_id;

      const hbRawSt = String(order.status || "").toLowerCase();
      const isHbCancelled = hbRawSt.includes("cancel") || hbRawSt.includes("iptal") || hbRawSt === "unpacked_cancelled";
      if (isHbCancelled) {
        if (existingInvoiceId) {
          await pool.query("UPDATE sales_invoices SET status = 'cancelled' WHERE id = $1 AND store_id = $2", [existingInvoiceId, client.storeId]);
        }
        if (existingSaleId) {
          const saleCheck = await pool.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [existingSaleId, client.storeId]);
          const wasSaleCancelled = ["cancelled", "iptal", "canceled"].includes(String(saleCheck.rows[0]?.status || "").toLowerCase().trim());
          await pool.query("UPDATE sales SET status = 'cancelled', cancellation_reason = 'Hepsiburada Sipariş İptali' WHERE id = $1 AND store_id = $2", [existingSaleId, client.storeId]);
          if (!wasSaleCancelled) {
            const items = await pool.query("SELECT product_id, quantity FROM sale_items WHERE sale_id = $1", [existingSaleId]);
            for (const it of items.rows) {
              if (it.product_id && it.quantity > 0) {
                await pool.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3", [it.quantity, it.product_id, client.storeId]);
              }
            }
          }
        }
        await pool.query(
          "DELETE FROM stock_movements WHERE store_id = $1 AND (sale_id = $2 OR (invoice_id IS NOT NULL AND invoice_id = $3) OR invoice_number = $4)",
          [client.storeId, existingSaleId || -1, existingInvoiceId || -1, invoiceNumber]
        );
        try {
          await syncMarketplaceOrderTreasury(pool, {
            storeId: client.storeId,
            platform: "hepsiburada",
            salesInvoiceId: existingInvoiceId,
            saleId: existingSaleId,
            orderNumber: String(orderNumber || orderId),
            invoiceNumber,
            amount: grandTotal,
            currency: order.currency || "TRY",
            customerName: order.customerName || "Hepsiburada Müşterisi",
            date: hbOrderDate,
            status: "cancelled",
          });
        } catch (trErr: any) {
          console.warn(`[HB Sync] Treasury cancel sync warning for #${orderId}:`, trErr?.message || trErr);
        }
      }

      if (existingInvoiceId && mappedLines.length > 0) {
        const dbClient = await pool.connect();
        try {
          await dbClient.query("BEGIN");

          const invMetaRes = await dbClient.query(
            "SELECT is_tax_inclusive, ettn, integration_status FROM sales_invoices WHERE id = $1",
            [existingInvoiceId]
          );
          const invMeta = invMetaRes.rows[0] || {};
          const intStUpper = String(invMeta.integration_status || "").toUpperCase();
          const alreadySentToGib = Boolean(invMeta.ettn) && ["APPROVED", "ONAYLANDI", "1300", "SUCCESS", "SENT", "GÖNDERİLDİ", "GONDERILDI", "QUEUED", "PROCESSING"].includes(intStUpper);

          const currItemsRes = await dbClient.query(
            "SELECT COUNT(*) as count, COUNT(product_id) as linked_count, SUM(CASE WHEN ABS(COALESCE(total_price, 0) - (COALESCE(unit_price, 0) * COALESCE(quantity, 1))) > 0.05 THEN 1 ELSE 0 END) as mismatch_count FROM sales_invoice_items WHERE sales_invoice_id = $1",
            [existingInvoiceId]
          );
          const currCount = parseInt(currItemsRes.rows[0]?.count || 0);
          const linkedCount = parseInt(currItemsRes.rows[0]?.linked_count || 0);
          const mismatchCount = parseInt(currItemsRes.rows[0]?.mismatch_count || 0);
          const needsDoubleVatRepair = !alreadySentToGib && (Boolean(invMeta.is_tax_inclusive) || mismatchCount > 0);

          if (!alreadySentToGib && (currCount < mappedLines.length || (linkedCount === 0 && mappedLines.length > 0) || needsDoubleVatRepair)) {
            await dbClient.query(
              `UPDATE sales_invoices 
               SET total_amount = $1, tax_amount = $2, grand_total = $3, notes = $4, is_tax_inclusive = false 
               WHERE id = $5`,
              [subtotal, taxAmount, grandTotal, `Hepsiburada Siparişi: #${orderNumber || orderId}`, existingInvoiceId]
            );

            if (existingSaleId) {
              await dbClient.query(
                `UPDATE sales SET total_amount = $1 WHERE id = $2`,
                [grandTotal, existingSaleId]
              );
            }

            await dbClient.query(`DELETE FROM sales_invoice_items WHERE sales_invoice_id = $1`, [existingInvoiceId]);
            if (existingSaleId) {
              await dbClient.query(`DELETE FROM sale_items WHERE sale_id = $1`, [existingSaleId]);
            }

            await processMarketplaceOrderLines(
              dbClient,
              client.storeId,
              existingSaleId,
              existingInvoiceId,
              mappedLines,
              "Hepsiburada",
              orderNumber || orderId,
              order.customerName || "Hepsiburada Müşterisi",
              invoiceNumber
            );

            await dbClient.query(
              `UPDATE hepsiburada_orders 
               SET order_data = $1, 
                   package_number = COALESCE($2, package_number),
                   cargo_tracking_number = COALESCE($3, cargo_tracking_number),
                   cargo_provider_name = COALESCE($4, cargo_provider_name),
                   status = COALESCE($5, status)
               WHERE id = $6`,
              [
                order,
                order.packageNumber || null,
                order.cargoTrackingNumber || order.trackingNumber || null,
                order.cargoProviderName || order.cargoCompany || null,
                order.status || null,
                existingHbOrderId,
              ]
            );
          }

          await dbClient.query("COMMIT");
          try {
            await syncMarketplaceOrderTreasury(pool, {
              storeId: client.storeId,
              platform: "hepsiburada",
              salesInvoiceId: existingInvoiceId,
              saleId: existingSaleId,
              orderNumber: String(orderNumber || orderId),
              invoiceNumber,
              amount: grandTotal,
              currency: order.currency || "TRY",
              customerName: order.customerName || "Hepsiburada Müşterisi",
              date: hbOrderDate,
              status: isHbCancelled ? "cancelled" : "approved",
              notes: `Hepsiburada Siparişi: #${orderNumber || orderId}`,
            });
          } catch (trErr: any) {
            console.warn(`[HB Sync] Treasury update sync warning for #${orderId}:`, trErr?.message || trErr);
          }
          syncedCount++;
        } catch (updateErr: any) {
          await dbClient.query("ROLLBACK");
          console.error(`HB Order ${orderId} update error:`, updateErr);
        } finally {
          dbClient.release();
        }
      }
    }
  }

  // Update last sync time safely without clobbering DB fields
  try {
    const storeSyncRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [client.storeId]);
    let prevDb = storeSyncRes.rows[0]?.hepsiburada_settings || {};
    if (typeof prevDb === "string") { try { prevDb = JSON.parse(prevDb); } catch { prevDb = {}; } }
    let brDb = storeSyncRes.rows[0]?.branding || {};
    if (typeof brDb === "string") { try { brDb = JSON.parse(brDb); } catch { brDb = {}; } }

    const cleanPrevUa = /lookprice marketplace manager/i.test(String(prevDb.userAgent || "")) ? undefined : prevDb.userAgent;
    const updatedSettings = {
      ...(brDb.hepsiburada_settings || {}),
      ...prevDb,
      ...(cleanPrevUa ? { userAgent: cleanPrevUa } : { userAgent: client.config.userAgent || client.config.apiKey || "lookprice_dev" }),
      ...(client.workingAuth ? { authUsername: client.workingAuth.username, authUserAgent: client.workingAuth.userAgent, userAgent: client.workingAuth.userAgent } : {}),
      ...(client.workingListingAuth ? { listingAuthUsername: client.workingListingAuth.username, listingAuthUserAgent: client.workingListingAuth.userAgent } : {}),
      last_sync: new Date().toISOString(),
    };
    brDb.hepsiburada_settings = updatedSettings;
    await pool.query(
      "UPDATE stores SET hepsiburada_settings = $1, branding = $2 WHERE id = $3",
      [updatedSettings, brDb, client.storeId]
    );
  } catch {
    // ignore sync timestamp save failure
  }

  return { syncedCount, errors };
}

export async function sendHepsiburadaInvoice(
  client: HepsiburadaClient,
  orderNumberOrPackageNumber: string,
  invoiceData: {
    invoiceNumber: string;
    invoiceDate: string;
    invoiceUrl?: string;
    totalAmount: number;
    taxAmount: number;
    contentType?: "pdf" | "html";
    orderNumber?: string;
  }
): Promise<any> {
  const pkgNo = String(orderNumberOrPackageNumber || "").trim();
  const url = `${client.omsBaseUrl}/packages/merchantid/${encodeURIComponent(client.config.merchantId)}/packagenumber/${encodeURIComponent(pkgNo)}/invoice`;
  const arrangementDate = invoiceData.invoiceDate
    ? new Date(invoiceData.invoiceDate).toISOString().slice(0, 19)
    : new Date().toISOString().slice(0, 19);
  const contentType = invoiceData.contentType === "html" ? "html" : "pdf";
  const invoiceLink = invoiceData.invoiceUrl || "";

  const payload = {
    arrangementDate,
    invoiceLink,
    invoices: [
      {
        orderNumber: invoiceData.orderNumber || pkgNo,
        invoiceLink,
        arrangementDate,
        contentType,
      },
    ],
  };

  try {
    const responseData = await client.withAuthRetry(
      async (headers) => {
        const response = await axios.put(url, payload, { headers, timeout: 20000 });
        return response.data;
      },
      { channel: "oms" }
    );
    await pool.query(
      `UPDATE hepsiburada_orders 
       SET invoice_sent = true, invoice_sent_at = NOW(), invoice_error = NULL 
       WHERE store_id = $1 AND (hepsiburada_order_id = $2 OR package_number = $2)`,
      [client.storeId, pkgNo]
    );
    return responseData;
  } catch (error: any) {
    throw new Error(`Fatura bilgisi Hepsiburada'ya iletilemedi: ${error.response?.data?.message || error.message}`);
  }
}
