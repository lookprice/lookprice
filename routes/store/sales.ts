import express from "express";
import { pool, logAction, addStockMovement, convertRecipeAmountToMl } from "../../models/db";
import { getAuthorizedStoreId } from "../../middleware/auth";
import { getTurkishSearchSnippet, normalizeTurkishParam } from "./utils";
import { syncProductStockToMarketplaces } from "../../src/services/marketplaceSync";
import { deletePortfolioTxForSource, deleteCheckNoteForSource, ensureTreasurySchema, resolvePosTreasuryAccount, syncPosSaleTreasury, syncBankTransferSaleTreasury, PosSalePaymentTreasuryInput } from "./treasurySync";
import { dispatchHorecaOrderTickets, computeSaleItemDeltas, HorecaTicketItem } from "../../src/services/backend/horecaPrinterService";
import { recalculateProductStockFromLedger } from "./products";
import * as XLSX from "xlsx";

const router = express.Router();

// Get All Sales
router.get("/", async (req: any, res) => {
  await ensureTreasurySchema(pool);
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  const status = req.query.status;
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;
  const search = req.query.search;

  let query = `
    SELECT s.*, si.id as sales_invoice_id, si.invoice_number as sales_invoice_number, si.status as sales_invoice_status
    FROM sales s
    LEFT JOIN sales_invoices si ON si.sale_id = s.id
    WHERE s.store_id = $1
  `;
  const params: any[] = [storeId];

  if (status && status !== 'all') {
    if (status === 'payment_failed') {
      query += ` AND s.status IN ('payment_failed', 'checkout_initiated')`;
    } else {
      params.push(status);
      query += ` AND s.status = $${params.length}`;
    }
  }
  if (search) {
    const searchTerms = search.split(/\s+/).filter(Boolean);
    searchTerms.forEach((term: string) => {
      const pLen = params.length + 1;
      query += ` AND (
        ${getTurkishSearchSnippet('s.customer_name', pLen)} OR
        ${getTurkishSearchSnippet('s.notes', pLen)} OR
        ${getTurkishSearchSnippet('si.invoice_number', pLen)} OR
        EXISTS (
          SELECT 1 FROM sale_items sub_si
          WHERE sub_si.sale_id = s.id
          AND (
            ${getTurkishSearchSnippet('sub_si.product_name', pLen)} OR
            ${getTurkishSearchSnippet('sub_si.barcode', pLen)}
          )
        )
      )`;
      params.push(normalizeTurkishParam(term));
    });
  }

  if (startDate && (!search || search.trim() === '')) {
    params.push(startDate);
    query += ` AND s.created_at >= $${params.length}`;
  }
  if (endDate && (!search || search.trim() === '')) {
    params.push(endDate + ' 23:59:59');
    query += ` AND s.created_at <= $${params.length}`;
  }

  query += " ORDER BY s.created_at DESC";

  const rawLimit = Number(req.query.limit);
  const rawOffset = Number(req.query.offset);
  const safeLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 2000) : 500;
  const safeOffset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;

  params.push(safeLimit);
  query += ` LIMIT $${params.length}`;
  if (safeOffset > 0) {
    params.push(safeOffset);
    query += ` OFFSET $${params.length}`;
  }

  try {
    const sales = await pool.query(query, params);
    
    const saleIds = sales.rows.map(s => s.id);
    let allItems: any[] = [];
    let allPayments: any[] = [];

    if (saleIds.length > 0) {
      const itemsRes = await pool.query("SELECT * FROM sale_items WHERE sale_id = ANY($1)", [saleIds]);
      allItems = itemsRes.rows;
      const paymentsRes = await pool.query("SELECT * FROM sale_payments WHERE sale_id = ANY($1)", [saleIds]);
      allPayments = paymentsRes.rows;
    }

    const itemsMap = new Map();
    for (const item of allItems) {
      if (!itemsMap.has(item.sale_id)) itemsMap.set(item.sale_id, []);
      itemsMap.get(item.sale_id).push(item);
    }

    const paymentsMap = new Map();
    for (const payment of allPayments) {
      if (!paymentsMap.has(payment.sale_id)) paymentsMap.set(payment.sale_id, []);
      paymentsMap.get(payment.sale_id).push(payment);
    }

    const salesWithDetails = sales.rows.map(sale => ({
      ...sale,
      items: itemsMap.get(sale.id) || [],
      payments: paymentsMap.get(sale.id) || []
    }));
    
    res.json(salesWithDetails);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Export Sales
router.get("/export", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;
  const lang = req.query.lang || 'tr';

  let query = `
    SELECT s.created_at, s.customer_name, s.total_amount, s.currency, s.payment_method, s.status
    FROM sales s
    WHERE s.store_id = $1 AND s.status NOT IN ('checkout_initiated', 'payment_failed')
  `;
  const params: any[] = [storeId];

  if (startDate) {
    params.push(startDate);
    query += ` AND s.created_at >= $${params.length}`;
  }
  if (endDate) {
    params.push(endDate + ' 23:59:59');
    query += ` AND s.created_at <= $${params.length}`;
  }

  query += " ORDER BY s.created_at DESC";

  try {
    const sales = await pool.query(query, params);
    
    // Audit Log: Record that a user exported sales data
    try {
      const { logAudit } = await import("../../src/services/backend/auditService");
      await logAudit(
        storeId,
        req.user.id,
        "EXPORT_SALES_DATA",
        "sales",
        null,
        `Kullanıcı sipariş verilerini dışa aktardı (Excel/PDF). Başlangıç: ${startDate || 'Tümü'}, Bitiş: ${endDate || 'Tümü'}`
      );
    } catch (auditErr) {
      console.error("Failed to log audit for sales export", auditErr);
    }

    const isTr = lang === 'tr';
    const { formatDateTimeTR, formatFileDateTR } = await import("../../src/utils/formatUtils");
    const data = sales.rows.map(s => ({
      [isTr ? 'Tarih' : 'Date']: formatDateTimeTR(s.created_at),
      [isTr ? 'Müşteri' : 'Customer']: s.customer_name || '-',
      [isTr ? 'Tutar' : 'Amount']: s.total_amount,
      [isTr ? 'Para Birimi' : 'Currency']: s.currency,
      [isTr ? 'Ödeme Yöntemi' : 'Payment Method']: s.payment_method,
      [isTr ? 'Durum' : 'Status']: s.status
    }));
    
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, isTr ? "Satışlar" : "Sales");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Satis_Raporu_${startDate ? formatFileDateTR(startDate) : 'tum'}_${endDate ? formatFileDateTR(endDate) : 'tum'}.xlsx`);
    res.send(buffer);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Fast POS Sale
router.post("/pos", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const {
    items, total, paymentMethod, customerName, notes, currency, exchangeRate, status, tableNumber, clientTxId, fiscal,
    paymentCurrency, paymentExchangeRate, paymentAmount, financialAccountId, financialAccountName
  } = req.body;
  const saleStatus = status || 'completed';
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Idempotency guard: prevent double stock deduction when client retries with same clientTxId
    if (clientTxId && saleStatus !== 'pending') {
      const dupRes = await client.query(
        "SELECT id, fiscal_receipt_no, fiscal_z_no, fiscal_eku_no, fiscal_status FROM sales WHERE store_id = $1 AND client_tx_id = $2 LIMIT 1",
        [storeId, String(clientTxId)]
      );
      if (dupRes.rows.length > 0) {
        const existingSale = dupRes.rows[0];
        await client.query("ROLLBACK");
        return res.json({
          success: true,
          idempotent: true,
          saleId: existingSale.id,
          fiscal: existingSale.fiscal_receipt_no ? {
            success: true,
            receiptNo: existingSale.fiscal_receipt_no,
            zNo: existingSale.fiscal_z_no,
            ekuNo: existingSale.fiscal_eku_no,
            status: existingSale.fiscal_status || 'verified',
            clientTxId
          } : null
        });
      }
    }
    
    let resolvedTableId = null;
    if (customerName) {
      const cleanName = customerName.replace(/Masa/gi, '').trim();
      const tableRes = await client.query(
        "SELECT id FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, customerName, cleanName]
      );
      if (tableRes.rows.length > 0) {
        resolvedTableId = tableRes.rows[0].id;
      }
    }

    const saleRes = await client.query(
      "INSERT INTO sales (store_id, total_amount, currency, exchange_rate, status, customer_name, payment_method, notes, restaurant_table_id, client_tx_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id",
      [storeId, total || 0, currency || 'TRY', exchangeRate || 1, saleStatus, customerName || 'Hızlı Satış', paymentMethod || 'cash', notes || 'Hızlı POS Satışı', resolvedTableId, clientTxId || null]
    );
    const saleId = saleRes.rows[0].id;

    if (saleStatus === 'pending') {
      if (resolvedTableId) {
        await client.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2", [resolvedTableId, storeId]);
      } else if (customerName) {
        const cleanName = customerName.replace(/Masa/gi, '').trim();
        await client.query(
          "UPDATE restaurant_tables SET status = 'occupied' WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
          [storeId, customerName, cleanName]
        );
      }
    }

    const affectedProductIds: number[] = [];
    if (items && items.length > 0) {
      const saleItemValues: string[] = [];
      const saleItemParams: any[] = [];
      let pIdx = 1;

      for (const item of items) {
        const itemTotal = Number(item.quantity) * Number(item.price);
        saleItemValues.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
        saleItemParams.push(saleId, item.id || null, item.name, item.barcode || '', item.quantity, item.price, itemTotal);
      }

      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, total_price) VALUES ${saleItemValues.join(", ")}`,
        saleItemParams
      );
    }

    for (const item of items) {
      if (item.id && saleStatus !== 'pending') {
        affectedProductIds.push(Number(item.id));
        const productRes = await client.query("SELECT product_type, has_variants, variants FROM products WHERE id = $1", [item.id]);
        const productType = productRes.rows.length > 0 ? productRes.rows[0].product_type : 'product';
        const hasVariants = productRes.rows[0]?.has_variants || false;
        let variantsList = productRes.rows[0]?.variants || [];
        if (typeof variantsList === 'string') {
          try { variantsList = JSON.parse(variantsList); } catch (e) { variantsList = []; }
        }

        // Check if item has variant-specific recipe items
        let variantRecipeItems: any[] = [];
        if (item.variant_recipe_items && Array.isArray(item.variant_recipe_items) && item.variant_recipe_items.length > 0) {
          variantRecipeItems = item.variant_recipe_items;
        } else if (hasVariants && Array.isArray(variantsList) && (item.variant_id || item.variant_name)) {
          const matchedVar = variantsList.find((v: any) => 
            (item.variant_id && String(v.id) === String(item.variant_id)) || 
            (item.variant_name && String(v.name).toLowerCase() === String(item.variant_name).toLowerCase())
          );
          if (matchedVar && Array.isArray(matchedVar.recipe_items)) {
            variantRecipeItems = matchedVar.recipe_items;
          }
        }

        if (variantRecipeItems.length > 0) {
          for (const recItem of variantRecipeItems) {
            if (recItem.ingredient_id) affectedProductIds.push(Number(recItem.ingredient_id));
            const baseAmount = convertRecipeAmountToMl(Number(recItem.amount), recItem.unit || recItem.ingredient_unit || 'ml');
            const totalIngredientQtyMl = Number(item.quantity) * baseAmount;
            
            const ingRes = await client.query("SELECT volume_ml, unit FROM products WHERE id = $1", [recItem.ingredient_id]);
            const volMl = Number(ingRes.rows[0]?.volume_ml) || 0;
            const ingUnit = ingRes.rows[0]?.unit;
            
            let finalDeduction = totalIngredientQtyMl;
            let descriptionExtra = "";
            
            if (volMl > 0 && !['ml', 'gr', 'g', 'cc'].includes(ingUnit?.toLowerCase())) {
              finalDeduction = totalIngredientQtyMl / volMl;
              descriptionExtra = ` (${totalIngredientQtyMl}ml / ${volMl}ml)`;
            }

            await client.query(
              "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
              [finalDeduction, recItem.ingredient_id]
            );
            await addStockMovement(
              client, 
              storeId, 
              recItem.ingredient_id, 
              'out', 
              finalDeduction, 
              'pos', 
              `Varyant Reçete Çıkışı (Hızlı POS Satışı #${saleId}, Ürün: ${item.name})${descriptionExtra}`, 
              0, 
              customerName || 'Hızlı Satış', 
              currency || 'TRY',
              saleId
            );
          }
        } else {
          const recipeRes = await client.query(
            "SELECT ingredient_id, amount, unit FROM product_recipes WHERE product_id = $1 AND store_id = $2",
            [item.id, storeId]
          );

          if (recipeRes.rows.length > 0) {
            for (const recItem of recipeRes.rows) {
              if (recItem.ingredient_id) affectedProductIds.push(Number(recItem.ingredient_id));
              const baseAmount = convertRecipeAmountToMl(Number(recItem.amount), recItem.unit);
              const totalIngredientQtyMl = Number(item.quantity) * baseAmount;
              
              const ingRes = await client.query("SELECT volume_ml, unit FROM products WHERE id = $1", [recItem.ingredient_id]);
              const volMl = Number(ingRes.rows[0]?.volume_ml) || 0;
              const ingUnit = ingRes.rows[0]?.unit;
              
              let finalDeduction = totalIngredientQtyMl;
              let descriptionExtra = "";
              
              if (volMl > 0 && !['ml', 'gr', 'g', 'cc'].includes(ingUnit?.toLowerCase())) {
                finalDeduction = totalIngredientQtyMl / volMl;
                descriptionExtra = ` (${totalIngredientQtyMl}ml / ${volMl}ml)`;
              }

              await client.query(
                "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
                [finalDeduction, recItem.ingredient_id]
              );
              await addStockMovement(
                client, 
                storeId, 
                recItem.ingredient_id, 
                'out', 
                finalDeduction, 
                'pos', 
                `Reçete Çıkışı (Hızlı POS Satışı #${saleId}, Ürün: ${item.name})${descriptionExtra}`, 
                0, 
                customerName || 'Hızlı Satış', 
                currency || 'TRY',
                saleId
              );
            }
          } else if (productType !== 'service') {
            await client.query(
              "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
              [item.quantity, item.id]
            );

            if (hasVariants && Array.isArray(variantsList) && variantsList.length > 0) {
              const varId = item.variant_id || item.selected_variant_id;
              const varName = item.variant_name || item.selected_variant_name;
              if (varId || varName) {
                let updated = false;
                const updatedVars = variantsList.map((v: any) => {
                  const matchId = varId && String(v.id) === String(varId);
                  const matchName = varName && String(v.name).trim().toLowerCase() === String(varName).trim().toLowerCase();
                  if (matchId || matchName) {
                    updated = true;
                    const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                    return { ...v, stock_quantity: Math.max(0, currentStock - Number(item.quantity)) };
                  }
                  return v;
                });
                if (updated) {
                  await client.query("UPDATE products SET variants = $1 WHERE id = $2", [JSON.stringify(updatedVars), item.id]);
                }
              }
            }

            await addStockMovement(client, storeId, item.id, 'out', item.quantity, 'pos', `Hızlı POS Satışı #${saleId}`, item.price, customerName || 'Hızlı Satış', currency || 'TRY', saleId);
          }
        }
      }
    }

    let fiscalResult: any = null;
    if (saleStatus !== 'pending') {
      const storeBrandingRes = await client.query("SELECT fiscal_active, fiscal_brand, fiscal_terminal_id FROM stores WHERE id = $1", [storeId]);
      const branding = storeBrandingRes.rows[0];

      let resolvedFiscal = (fiscal && typeof fiscal === 'object' && fiscal.receiptNo) ? fiscal : null;
      if (!resolvedFiscal && clientTxId) {
        const cmdRes = await client.query(
          `SELECT receipt_no, z_no, eku_no, auth_code, completed_at
           FROM pos_bridge_commands
           WHERE store_id = $1 AND client_tx_id = $2 AND status = 'completed'
           ORDER BY completed_at DESC LIMIT 1`,
          [storeId, String(clientTxId)]
        );
        if (cmdRes.rows.length > 0) {
          const r = cmdRes.rows[0];
          resolvedFiscal = {
            success: true,
            receiptNo: r.receipt_no,
            zNo: r.z_no,
            ekuNo: r.eku_no,
            authCode: r.auth_code,
            brand: branding?.fiscal_brand,
            terminal: branding?.fiscal_terminal_id,
            clientTxId,
            timestamp: r.completed_at || new Date().toISOString()
          };
        }
      }

      if (resolvedFiscal && resolvedFiscal.receiptNo) {
        const fiscalStatusLabel = resolvedFiscal.simulated ? 'simulated' : 'verified';
        fiscalResult = {
          success: true,
          receiptNo: resolvedFiscal.receiptNo,
          zNo: resolvedFiscal.zNo || null,
          ekuNo: resolvedFiscal.ekuNo || null,
          authCode: resolvedFiscal.authCode || null,
          brand: resolvedFiscal.brand || branding?.fiscal_brand,
          terminal: resolvedFiscal.terminal || branding?.fiscal_terminal_id,
          simulated: Boolean(resolvedFiscal.simulated),
          status: fiscalStatusLabel,
          clientTxId: clientTxId || resolvedFiscal.clientTxId || null,
          timestamp: resolvedFiscal.timestamp || new Date().toISOString()
        };
        const fiscalNote = `\n[FISCAL:${fiscalStatusLabel.toUpperCase()}] Receipt: ${fiscalResult.receiptNo}${fiscalResult.zNo ? `, Z-No: ${fiscalResult.zNo}` : ''}, Brand: ${fiscalResult.brand || 'OKC'}`;
        await client.query(
          "UPDATE sales SET notes = COALESCE(notes, '') || $1, fiscal_receipt_no = $2, fiscal_z_no = $3, fiscal_eku_no = $4, fiscal_status = $5 WHERE id = $6",
          [fiscalNote, fiscalResult.receiptNo, fiscalResult.zNo, fiscalResult.ekuNo, fiscalStatusLabel, saleId]
        );
      } else if (branding && branding.fiscal_active) {
        await client.query("UPDATE sales SET fiscal_status = 'unverified_no_bridge' WHERE id = $1", [saleId]);
      }

      await ensureTreasurySchema(client);
      const baseCurr = String(currency || 'TRY').toUpperCase();
      const payCurr = String(paymentCurrency || baseCurr).toUpperCase();
      const payRate = payCurr === baseCurr ? 1 : (Number(paymentExchangeRate) > 0 ? Number(paymentExchangeRate) : (Number(exchangeRate) > 0 ? Number(exchangeRate) : 1));
      const baseTotal = Math.round((Number(total) || 0) * 100) / 100;
      const collectedAmt = payCurr === baseCurr
        ? baseTotal
        : (Number(paymentAmount) > 0 ? Math.round(Number(paymentAmount) * 100) / 100 : Math.round((baseTotal / payRate) * 100) / 100);

      const resolvedAcc = await resolvePosTreasuryAccount(
        client,
        Number(storeId),
        paymentMethod || 'cash',
        payCurr,
        financialAccountId,
        financialAccountName
      );

      await client.query(
        `INSERT INTO sale_payments (sale_id, payment_method, amount, currency, exchange_rate, base_amount, account_id, account_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [saleId, paymentMethod || 'cash', collectedAmt, payCurr, payRate, baseTotal, resolvedAcc.accountId, resolvedAcc.accountName]
      );

      await syncPosSaleTreasury(client, {
        storeId: Number(storeId),
        saleId: Number(saleId),
        customerName: customerName || 'Hızlı Satış',
        defaultCurrency: baseCurr,
        payments: [{
          paymentMethod: paymentMethod || 'cash',
          amount: collectedAmt,
          currency: payCurr,
          exchangeRate: payRate,
          baseAmount: baseTotal,
          accountId: resolvedAcc.accountId,
          accountName: resolvedAcc.accountName
        }]
      });
    }

    await client.query("COMMIT");

    let horecaPrint: any = null;
    if (Array.isArray(items) && items.length > 0) {
      const ticketItems: HorecaTicketItem[] = items.map((it: any) => ({
        productId: it.product_id ? Number(it.product_id) : (it.id ? Number(it.id) : (it.productId ? Number(it.productId) : null)),
        name: it.name || "Ürün",
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.price) || 0,
        note: it.note || "",
        category: it.category || "",
        category_2: it.category_2 || "",
        sub_category: it.sub_category || ""
      }));
      try {
        horecaPrint = await dispatchHorecaOrderTickets({
          storeId: Number(storeId),
          saleId: Number(saleId),
          tableLabel: tableNumber ? String(tableNumber) : (customerName || "Hızlı Satış"),
          source: "pos",
          ticketType: "NEW_ORDER",
          waiterName: req.user?.full_name || req.user?.username || "",
          orderNote: notes && notes !== "Hızlı POS Satışı" ? String(notes) : "",
          items: ticketItems
        });
      } catch (err: any) {
        console.error("[HorecaPrinter POS Dispatch Error]:", err?.message || err);
      }
    }

    if (affectedProductIds.length > 0) {
      syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `pos_sale_${saleId}` }).catch(err =>
        console.error("[POS Sale Marketplace Sync Error]:", err?.message || err)
      );
    }

    await logAction(
      storeId, 
      req.user.id, 
      "pos_sale", 
      "sale", 
      saleId, 
      saleStatus === 'pending' ? `Adisyon Açıldı: Masa ${customerName}, Tutar: ${total} ₺` : `Hızlı POS Satışı: ${total} ₺, Ödeme: ${paymentMethod}`,
      null,
      { saleId, total, itemsCount: items.length, fiscal: fiscalResult, status: saleStatus }
    );

    res.json({ success: true, saleId, fiscal: fiscalResult, horecaPrint });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Restaurant Table Transfer
router.post("/restaurant/tables/transfer", async (req: any, res) => {
  const { fromTableId, toTableId } = req.body;
  const storeId = req.user.store_id;

  if (!fromTableId || !toTableId) {
    return res.status(400).json({ error: "From and To table IDs are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const toTableRes = await client.query(
      "SELECT id, table_number FROM restaurant_tables WHERE id = $1 AND store_id = $2",
      [toTableId, storeId]
    );

    if (toTableRes.rows.length === 0) {
      throw new Error("Target table not found");
    }

    const targetTableNum = toTableRes.rows[0].table_number;

    const toTableSalesRes = await client.query(
      "SELECT id FROM sales WHERE restaurant_table_id = $1 AND store_id = $2 AND status = 'pending'",
      [toTableId, storeId]
    );

    if (toTableSalesRes.rows.length > 0) {
      throw new Error("Target table is not empty. Please merge or close it first.");
    }

    await client.query(
      "UPDATE sales SET restaurant_table_id = $1, customer_name = $2 WHERE restaurant_table_id = $3 AND store_id = $4 AND status = 'pending'",
      [toTableId, `Masa ${targetTableNum.replace(/Masa/gi, '').trim()}`, fromTableId, storeId]
    );

    await client.query(
      "UPDATE restaurant_tables SET status = 'empty' WHERE id = $1 AND store_id = $2",
      [fromTableId, storeId]
    );

    await client.query(
      "UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2",
      [toTableId, storeId]
    );

    await client.query("COMMIT");
    res.json({ success: true, message: "Table transferred successfully" });
  } catch (error: any) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Update Pending Sale
router.post("/:id/update-pending", async (req: any, res) => {
  const { id } = req.params;
  const { items, total, customerName, notes } = req.body;
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2 FOR UPDATE", [id, storeId]);
    if (saleRes.rows.length === 0) {
      throw new Error("Sale not found");
    }
    const sale = saleRes.rows[0];
    if (sale.status !== 'pending') {
      throw new Error("Sale is not pending");
    }

    const prevItemsRes = await client.query(
      "SELECT product_id, product_name, quantity, unit_price FROM sale_items WHERE sale_id = $1",
      [id]
    );
    const prevTicketItems: HorecaTicketItem[] = prevItemsRes.rows.map((r: any) => ({
      productId: r.product_id ? Number(r.product_id) : null,
      name: r.product_name || "Ürün",
      quantity: Number(r.quantity) || 0,
      unitPrice: Number(r.unit_price) || 0
    }));

    await client.query("DELETE FROM sale_items WHERE sale_id = $1", [id]);
    
    if (items && items.length > 0) {
      const valueStrings: string[] = [];
      const queryParams: any[] = [];
      let pIdx = 1;
      for (const item of items) {
        const itemTotal = Number(item.quantity) * Number(item.price);
        valueStrings.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
        queryParams.push(id, item.id || null, item.name, item.barcode || '', item.quantity, item.price, itemTotal);
      }
      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, total_price) VALUES ${valueStrings.join(", ")}`,
        queryParams
      );
    }
    
    let resolvedTableId = null;
    const nameToResolve = customerName || sale.customer_name;
    if (nameToResolve) {
      const cleanName = nameToResolve.replace(/Masa/gi, '').trim();
      const tableRes = await client.query(
        "SELECT id FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, nameToResolve, cleanName]
      );
      if (tableRes.rows.length > 0) {
        resolvedTableId = tableRes.rows[0].id;
      }
    }

    await client.query(
      "UPDATE sales SET total_amount = $1, customer_name = $2, notes = $3, restaurant_table_id = $4 WHERE id = $5",
      [total || 0, customerName || sale.customer_name, notes || sale.notes, resolvedTableId, id]
    );

    if (resolvedTableId) {
      await client.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2", [resolvedTableId, storeId]);
    } else if (nameToResolve) {
      const cleanName = nameToResolve.replace(/Masa/gi, '').trim();
      await client.query(
        "UPDATE restaurant_tables SET status = 'occupied' WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, nameToResolve, cleanName]
      );
    }

    await client.query("COMMIT");

    // Dispatch incremental delta tickets (İLAVE SİPARİŞ for additions, İPTAL FİŞİ for removed/decreased items)
    let horecaPrint: any = { dispatched: 0, jobs: [] };
    try {
      const nextTicketItems: HorecaTicketItem[] = (Array.isArray(items) ? items : []).map((it: any) => ({
        productId: it.product_id ? Number(it.product_id) : (it.id ? Number(it.id) : (it.productId ? Number(it.productId) : null)),
        name: it.name || "Ürün",
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.price) || 0,
        note: it.note || "",
        category: it.category || "",
        category_2: it.category_2 || "",
        sub_category: it.sub_category || ""
      }));
      const { added, removed } = computeSaleItemDeltas(prevTicketItems, nextTicketItems);
      const tblLabel = customerName || sale.customer_name || `Masa #${id}`;
      const waiterLabel = req.user?.full_name || req.user?.username || "";
      let addedRes: any = null;
      let removedRes: any = null;
      if (added.length > 0) {
        addedRes = await dispatchHorecaOrderTickets({
          storeId: Number(storeId),
          saleId: Number(id),
          tableLabel: tblLabel,
          source: "pos",
          ticketType: "ADDITION",
          waiterName: waiterLabel,
          items: added
        }).catch(err => {
          console.error("[HorecaPrinter Delta Addition Error]:", err?.message || err);
          return null;
        });
      }
      if (removed.length > 0) {
        removedRes = await dispatchHorecaOrderTickets({
          storeId: Number(storeId),
          saleId: Number(id),
          tableLabel: tblLabel,
          source: "pos",
          ticketType: "CANCELLATION",
          waiterName: waiterLabel,
          orderNote: "Adisyon guncelleme iptali",
          items: removed
        }).catch(err => {
          console.error("[HorecaPrinter Delta Cancel Error]:", err?.message || err);
          return null;
        });
      }
      const allJobs = [...(addedRes?.jobs || []), ...(removedRes?.jobs || [])];
      horecaPrint = {
        dispatched: allJobs.length,
        jobs: allJobs,
        added: addedRes,
        removed: removedRes
      };
    } catch (deltaErr: any) {
      console.error("[HorecaPrinter Delta Calc Error]:", deltaErr?.message || deltaErr);
    }

    res.json({ success: true, saleId: id, horecaPrint });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Complete Sale
router.post("/:id/complete", async (req: any, res) => {
  const { id } = req.params;
  const {
    paymentMethod, payments, companyId, dueDate, clientTxId, fiscal,
    paymentCurrency, paymentExchangeRate, paymentAmount, financialAccountId, financialAccountName
  } = req.body;
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2 FOR UPDATE", [id, storeId]);
    if (saleRes.rows.length === 0) {
      throw new Error("Sale not found");
    }
    const sale = saleRes.rows[0];
    if (sale.status === 'completed' && clientTxId && sale.client_tx_id === String(clientTxId)) {
      await client.query("ROLLBACK");
      return res.json({
        success: true,
        idempotent: true,
        fiscal: sale.fiscal_receipt_no ? {
          success: true,
          receiptNo: sale.fiscal_receipt_no,
          zNo: sale.fiscal_z_no,
          ekuNo: sale.fiscal_eku_no,
          status: sale.fiscal_status || 'verified',
          clientTxId
        } : null
      });
    }
    if (!['pending', 'processing', 'shipped', 'delivered'].includes(sale.status)) {
      throw new Error("Sale is not in a completable status");
    }

    if (sale.status === 'pending' && req.body.items && Array.isArray(req.body.items)) {
      await client.query("DELETE FROM sale_items WHERE sale_id = $1", [id]);
      
      let newTotal = 0;
      if (req.body.items.length > 0) {
        const valueStrings: string[] = [];
        const queryParams: any[] = [];
        let pIdx = 1;
        for (const item of req.body.items) {
          const itemTotal = Number(item.quantity) * Number(item.unit_price);
          newTotal += itemTotal;
          valueStrings.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
          queryParams.push(id, item.product_id || null, item.product_name, item.quantity, item.unit_price, itemTotal);
        }
        await client.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price) VALUES ${valueStrings.join(", ")}`,
          queryParams
        );
      }
      
      await client.query("UPDATE sales SET total_amount = $1 WHERE id = $2", [newTotal, id]);
      sale.total_amount = newTotal;
    }

    const affectedProductIds: number[] = [];
    if (sale.status === 'pending') {
      const itemsRes = await client.query("SELECT * FROM sale_items WHERE sale_id = $1", [id]);
      for (const item of itemsRes.rows) {
        if (item.product_id) {
          affectedProductIds.push(Number(item.product_id));
          const productRes = await client.query("SELECT product_type FROM products WHERE id = $1", [item.product_id]);
          const productType = productRes.rows.length > 0 ? productRes.rows[0].product_type : 'product';

          const recipeRes = await client.query(
            "SELECT ingredient_id, amount, unit FROM product_recipes WHERE product_id = $1 AND store_id = $2",
            [item.product_id, storeId]
          );

          if (recipeRes.rows.length > 0) {
            for (const recItem of recipeRes.rows) {
              if (recItem.ingredient_id) affectedProductIds.push(Number(recItem.ingredient_id));
              const totalIngredientQty = Number(item.quantity) * Number(recItem.amount);
              await client.query(
                "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
                [totalIngredientQty, recItem.ingredient_id]
              );
              await addStockMovement(
                client, 
                storeId, 
                recItem.ingredient_id, 
                'out', 
                totalIngredientQty, 
                'pos', 
                `Reçete Çıkışı (Satış #${id}, Ürün: ${item.product_name})`, 
                0, 
                sale.customer_name, 
                sale.currency || 'TRY',
                id
              );
            }
          } else if (productType !== 'service') {
            await client.query(
              "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
              [item.quantity, item.product_id]
            );
            await addStockMovement(client, storeId, item.product_id, 'out', item.quantity, 'pos', `Kasa Satışı #${id}`, item.unit_price, sale.customer_name, sale.currency || 'TRY', id);

            // Deduct variant stock if item has variant
            try {
              const pDataRes = await client.query("SELECT variants, has_variants FROM products WHERE id = $1", [item.product_id]);
              if (pDataRes.rows.length > 0) {
                let vList = pDataRes.rows[0].variants;
                if (typeof vList === 'string') {
                  try { vList = JSON.parse(vList); } catch (e) { vList = []; }
                }
                if (Array.isArray(vList) && vList.length > 0) {
                  let updated = false;
                  const updatedVars = vList.map((v: any) => {
                    const vName = String(v.name || '').trim().toLowerCase();
                    const itemName = String(item.product_name || '').toLowerCase();
                    const matchName = vName && (itemName.includes(`(${vName})`) || itemName.endsWith(vName));
                    if (matchName) {
                      updated = true;
                      const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                      return { ...v, stock_quantity: Math.max(0, currentStock - Number(item.quantity)) };
                    }
                    return v;
                  });
                  if (updated) {
                    await client.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(updatedVars), item.product_id]);
                  }
                }
              }
            } catch (vErr) {
              console.error("Error updating variant stock on table sale completion:", vErr);
            }
          }
        }
      }
    }

    const primaryMethod = payments && payments.length > 0
      ? (payments.length > 1 ? 'multiple' : payments[0].method)
      : (sale.status === 'processing' && sale.payment_method ? sale.payment_method : (paymentMethod || 'cash'));
    
    if (req.body.notes) {
      await client.query("UPDATE sales SET notes = $1 WHERE id = $2", [req.body.notes, id]);
      sale.notes = req.body.notes;
    }

    await client.query(
      "UPDATE sales SET status = 'completed', payment_method = $1 WHERE id = $2",
      [primaryMethod, id]
    );

    let finalCompanyId = companyId || sale.company_id; 
    if (!finalCompanyId && sale.customer_name && !sale.customer_name.toLowerCase().startsWith('masa')) {
      const custName = sale.customer_name.trim();
      const compCheck = await client.query(
        "SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1",
        [storeId, custName]
      );
      if (compCheck.rows.length > 0) {
        finalCompanyId = compCheck.rows[0].id;
      } else {
        const newComp = await client.query(
          `INSERT INTO companies (store_id, title, tax_number, tax_office, address, phone)
           VALUES ($1, $2, '11111111111', 'Bireysel Satış', $3, $4) RETURNING id`,
          [storeId, custName, sale.customer_address || '', sale.customer_phone || '']
        );
        finalCompanyId = newComp.rows[0].id;
      }
      await client.query("UPDATE sales SET company_id = $1 WHERE id = $2", [finalCompanyId, id]);
    }

    if (finalCompanyId) {
      const storeRes = await client.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
      const branding = storeRes.rows[0]?.branding || {};
      const total = Number(sale.total_amount) || 0;

      // 1. Record Sale Debt
      const existingDebt = await client.query(
        "SELECT id FROM current_account_transactions WHERE store_id = $1 AND company_id = $2 AND sale_id = $3 AND type = 'debt' LIMIT 1",
        [storeId, finalCompanyId, id]
      );
      if (existingDebt.rows.length === 0 && total > 0) {
        await client.query(
          "INSERT INTO current_account_transactions (store_id, company_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, 'debt', $4, $5, $6, $7, $8)",
          [storeId, finalCompanyId, id, total, `Satış #${id}`, primaryMethod || 'cash', sale.currency || branding?.default_currency || 'TRY', sale.exchange_rate || 1]
        );
      }
    }
    
    await ensureTreasurySchema(client);
    const storeCurrRes = await client.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    const storeBaseCurrency = String(sale.currency || storeCurrRes.rows[0]?.branding?.default_currency || 'TRY').toUpperCase();
    const treasuryPaymentsToSync: PosSalePaymentTreasuryInput[] = [];

    if (payments && payments.length > 0) {
      for (const p of payments) {
        const pCurr = String(p.currency || storeBaseCurrency).toUpperCase();
        const pRate = pCurr === storeBaseCurrency ? 1 : (Number(p.exchangeRate) > 0 ? Number(p.exchangeRate) : 1);
        const pAmount = Math.round((Number(p.amount) || 0) * 100) / 100;
        const pBaseAmount = p.baseAmount !== undefined && p.baseAmount !== null && Number(p.baseAmount) > 0
          ? Math.round(Number(p.baseAmount) * 100) / 100
          : Math.round(pAmount * pRate * 100) / 100;

        const resolvedAcc = await resolvePosTreasuryAccount(
          client,
          Number(storeId),
          p.method || 'cash',
          pCurr,
          p.accountId,
          p.accountName
        );

        await client.query(
          `INSERT INTO sale_payments (sale_id, payment_method, amount, currency, exchange_rate, base_amount, account_id, account_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [id, p.method, pAmount, pCurr, pRate, pBaseAmount, resolvedAcc.accountId, resolvedAcc.accountName]
        );

        treasuryPaymentsToSync.push({
          paymentMethod: p.method || 'cash',
          amount: pAmount,
          currency: pCurr,
          exchangeRate: pRate,
          baseAmount: pBaseAmount,
          accountId: resolvedAcc.accountId,
          accountName: resolvedAcc.accountName
        });
        
        if (finalCompanyId && pBaseAmount > 0) {
          await client.query(
            "INSERT INTO current_account_transactions (store_id, company_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, 'credit', $4, $5, $6, $7, $8)",
            [storeId, finalCompanyId, id, pBaseAmount, `Satış #${id} Ödemesi (${p.method} · ${pAmount.toFixed(2)} ${pCurr})`, p.method, storeBaseCurrency, 1]
          );
        }
      }
    } else {
      const baseTotal = Math.round((Number(sale.total_amount) || 0) * 100) / 100;
      const pCurr = String(paymentCurrency || storeBaseCurrency).toUpperCase();
      const pRate = pCurr === storeBaseCurrency ? 1 : (Number(paymentExchangeRate) > 0 ? Number(paymentExchangeRate) : 1);
      const collectedAmt = pCurr === storeBaseCurrency
        ? baseTotal
        : (Number(paymentAmount) > 0 ? Math.round(Number(paymentAmount) * 100) / 100 : Math.round((baseTotal / pRate) * 100) / 100);

      if (paymentMethod !== 'term') {
        const resolvedAcc = await resolvePosTreasuryAccount(
          client,
          Number(storeId),
          paymentMethod || 'cash',
          pCurr,
          financialAccountId,
          financialAccountName
        );

        await client.query(
          `INSERT INTO sale_payments (sale_id, payment_method, amount, currency, exchange_rate, base_amount, account_id, account_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [id, paymentMethod || 'cash', collectedAmt, pCurr, pRate, baseTotal, resolvedAcc.accountId, resolvedAcc.accountName]
        );

        treasuryPaymentsToSync.push({
          paymentMethod: paymentMethod || 'cash',
          amount: collectedAmt,
          currency: pCurr,
          exchangeRate: pRate,
          baseAmount: baseTotal,
          accountId: resolvedAcc.accountId,
          accountName: resolvedAcc.accountName
        });
      }

      if (finalCompanyId && paymentMethod !== 'term') {
        await client.query(
          "INSERT INTO current_account_transactions (store_id, company_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, 'credit', $4, $5, $6, $7, $8)",
          [storeId, finalCompanyId, id, baseTotal, `Satış #${id} Ödemesi (${paymentMethod || 'cash'} · ${collectedAmt.toFixed(2)} ${pCurr})`, paymentMethod || 'cash', storeBaseCurrency, 1]
        );
      }
    }

    if (treasuryPaymentsToSync.length > 0) {
      await syncPosSaleTreasury(client, {
        storeId: Number(storeId),
        saleId: Number(id),
        customerName: sale.customer_name || `Satış #${id}`,
        defaultCurrency: storeBaseCurrency,
        companyId: finalCompanyId || null,
        payments: treasuryPaymentsToSync
      });
    }

    const storeBrandingRes = await client.query("SELECT fiscal_active, fiscal_brand, fiscal_terminal_id FROM stores WHERE id = $1", [storeId]);
    const branding = storeBrandingRes.rows[0];
    let fiscalResult: any = null;

    let resolvedFiscal = (fiscal && typeof fiscal === 'object' && fiscal.receiptNo) ? fiscal : null;
    if (!resolvedFiscal && clientTxId) {
      const cmdRes = await client.query(
        `SELECT receipt_no, z_no, eku_no, auth_code, completed_at
         FROM pos_bridge_commands
         WHERE store_id = $1 AND client_tx_id = $2 AND status = 'completed'
         ORDER BY completed_at DESC LIMIT 1`,
        [storeId, String(clientTxId)]
      );
      if (cmdRes.rows.length > 0) {
        const r = cmdRes.rows[0];
        resolvedFiscal = {
          success: true,
          receiptNo: r.receipt_no,
          zNo: r.z_no,
          ekuNo: r.eku_no,
          authCode: r.auth_code,
          brand: branding?.fiscal_brand,
          terminal: branding?.fiscal_terminal_id,
          clientTxId,
          timestamp: r.completed_at || new Date().toISOString()
        };
      }
    }

    if (resolvedFiscal && resolvedFiscal.receiptNo) {
      const fiscalStatusLabel = resolvedFiscal.simulated ? 'simulated' : 'verified';
      fiscalResult = {
        success: true,
        receiptNo: resolvedFiscal.receiptNo,
        zNo: resolvedFiscal.zNo || null,
        ekuNo: resolvedFiscal.ekuNo || null,
        authCode: resolvedFiscal.authCode || null,
        brand: resolvedFiscal.brand || branding?.fiscal_brand,
        terminal: resolvedFiscal.terminal || branding?.fiscal_terminal_id,
        simulated: Boolean(resolvedFiscal.simulated),
        status: fiscalStatusLabel,
        clientTxId: clientTxId || resolvedFiscal.clientTxId || null,
        timestamp: resolvedFiscal.timestamp || new Date().toISOString()
      };
      const fiscalNote = `\n[FISCAL:${fiscalStatusLabel.toUpperCase()}] Receipt: ${fiscalResult.receiptNo}${fiscalResult.zNo ? `, Z-No: ${fiscalResult.zNo}` : ''}, Brand: ${fiscalResult.brand || 'OKC'}`;
      await client.query(
        "UPDATE sales SET notes = COALESCE(notes, '') || $1, client_tx_id = COALESCE($2, client_tx_id), fiscal_receipt_no = $3, fiscal_z_no = $4, fiscal_eku_no = $5, fiscal_status = $6 WHERE id = $7",
        [fiscalNote, clientTxId || null, fiscalResult.receiptNo, fiscalResult.zNo, fiscalResult.ekuNo, fiscalStatusLabel, id]
      );
    } else if (branding && branding.fiscal_active) {
      await client.query(
        "UPDATE sales SET client_tx_id = COALESCE($1, client_tx_id), fiscal_status = 'unverified_no_bridge' WHERE id = $2",
        [clientTxId || null, id]
      );
    }

    if (sale.restaurant_table_id) {
      await client.query("UPDATE restaurant_tables SET status = 'empty' WHERE id = $1 AND store_id = $2", [sale.restaurant_table_id, storeId]);
    } else if (sale.customer_name) {
      const cleanName = sale.customer_name.replace(/Masa/gi, '').trim();
      await client.query(
        "UPDATE restaurant_tables SET status = 'empty' WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, sale.customer_name, cleanName]
      );
    }

    await client.query("COMMIT");

    if (affectedProductIds.length > 0) {
      syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `sale_completed_${id}` }).catch(err =>
        console.error("[Sale Complete Marketplace Sync Error]:", err?.message || err)
      );
    }

    await logAction(
      storeId, 
      req.user.id, 
      "sale_complete", 
      "sale", 
      parseInt(id), 
      `Bekleyen satış tamamlandı: #${id}, Tutar: ${sale.total_amount} ₺`,
      { oldStatus: 'pending' },
      { newStatus: 'completed', paymentMethod: primaryMethod, fiscal: fiscalResult }
    );

    res.json({ success: true, fiscal: fiscalResult });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

let salesFulfillmentColumnsEnsured = false;
async function ensureSalesFulfillmentColumns() {
  if (salesFulfillmentColumnsEnsured) return;
  try {
    await pool.query(`
      ALTER TABLE sales ADD COLUMN IF NOT EXISTS shipping_carrier TEXT;
      ALTER TABLE sales ADD COLUMN IF NOT EXISTS tracking_number TEXT;
      ALTER TABLE sales ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
    `);
    salesFulfillmentColumnsEnsured = true;
  } catch {}
}

// Update Status (Generic)
router.post("/:id/status", async (req: any, res) => {
  const { id } = req.params;
  const { status, carrier, trackingNumber, reason } = req.body;
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;

  if (!status) {
    return res.status(400).json({ error: "Status is required" });
  }

  try {
    await ensureSalesFulfillmentColumns();
    const prevSaleRes = await pool.query("SELECT status FROM sales WHERE id = $1 AND store_id = $2", [id, storeId]);
    const prevSaleStatus = String(prevSaleRes.rows[0]?.status || '').toLowerCase().trim();

    let query = "UPDATE sales SET status = $1";
    const params: any[] = [status];
    let pIdx = 2;

    if (carrier !== undefined) {
      query += `, shipping_carrier = $${pIdx++}`;
      params.push(carrier);
    }
    if (trackingNumber !== undefined) {
      query += `, tracking_number = $${pIdx++}`;
      params.push(trackingNumber);
    }
    if (reason !== undefined) {
      query += `, cancellation_reason = $${pIdx++}`;
      params.push(reason);
    }

    query += ` WHERE id = $${pIdx++} AND store_id = $${pIdx++} RETURNING *`;
    params.push(id, storeId);

    const result = await pool.query(query, params);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Sale not found" });
    }

    if (status === 'cancelled') {
      const linkedInvRes = await pool.query(
        "UPDATE sales_invoices SET status = 'cancelled' WHERE sale_id = $1 AND store_id = $2 RETURNING id, invoice_number",
        [id, storeId]
      );
      const linkedInvoiceIds = linkedInvRes.rows.map((r: any) => Number(r.id)).filter((n: number) => n > 0);

      // 1. Reverse / refund bank account & treasury transactions for both sale and linked sales_invoices
      await deletePortfolioTxForSource(pool, Number(storeId), "sale", Number(id));
      for (const inv of linkedInvRes.rows) {
        await deletePortfolioTxForSource(pool, Number(storeId), "sales_invoice", Number(inv.id));
        await deleteCheckNoteForSource(pool, Number(storeId), "sales_invoice", Number(inv.id));
      }

      // 2. Close / remove Current Account (Cari Hesap) transactions for this cancelled order & its invoice
      await pool.query(
        `DELETE FROM current_account_transactions
         WHERE store_id = $1
           AND (
             sale_id = $2
             OR ($3::int[] IS NOT NULL AND cardinality($3::int[]) > 0 AND sales_invoice_id = ANY($3::int[]))
           )`,
        [storeId, id, linkedInvoiceIds]
      );
      await pool.query("DELETE FROM sale_payments WHERE sale_id = $1", [id]);

      // 3. Remove outbound stock movements & restore product stock
      const affectedProductIds = new Set<number>();
      const itemsRes = await pool.query("SELECT product_id FROM sale_items WHERE sale_id = $1 AND product_id IS NOT NULL", [id]);
      for (const r of itemsRes.rows) affectedProductIds.add(Number(r.product_id));
      const smProdsRes = await pool.query(
        `SELECT DISTINCT product_id FROM stock_movements
         WHERE store_id = $1 AND product_id IS NOT NULL AND (
           sale_id = $2
           OR invoice_id IN (SELECT id FROM sales_invoices WHERE sale_id = $2 AND store_id = $1)
           OR (sale_id IS NULL AND description ~* ('#' || $2::text || '([^0-9]|$)'))
         )`,
        [storeId, id]
      );
      for (const r of smProdsRes.rows) affectedProductIds.add(Number(r.product_id));

      await pool.query(
        `DELETE FROM stock_movements
         WHERE store_id = $1
           AND (
             sale_id = $2
             OR (invoice_id IN (SELECT id FROM sales_invoices WHERE sale_id = $2 AND store_id = $1) AND (type = 'out' OR invoice_type = 'sales' OR source = 'sales_invoice'))
             OR (NULLIF(TRIM(invoice_number), '') IS NOT NULL AND TRIM(invoice_number) IN (SELECT NULLIF(TRIM(invoice_number), '') FROM sales_invoices WHERE sale_id = $2 AND store_id = $1 AND NULLIF(TRIM(invoice_number), '') IS NOT NULL))
             OR (sale_id IS NULL AND source IN ('web_sale', 'web', 'sale', 'pos', 'pos_sale', 'sales_invoice') AND description ~* ('#' || $2::text || '([^0-9]|$)'))
           )`,
        [storeId, id]
      );

      for (const pid of affectedProductIds) {
        if (pid > 0) {
          await recalculateProductStockFromLedger(pool, Number(storeId), pid);
        }
      }
    }

    await logAction(storeId, req.user.id, "sale_status_update", "sales", parseInt(id), `Sipariş durumu güncellendi: ${status}`);

    res.json({ success: true, sale: result.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Operator confirms Bank Transfer order & books payment into selected Bank Account (Gelir & Gider / Kasalar) and closes Cari Hesap in paid currency
router.post("/:id/confirm-bank-transfer", async (req: any, res) => {
  const saleId = Number(req.params.id);
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
  const { bankAccountId } = req.body || {};

  if (!Number.isFinite(saleId) || saleId <= 0) {
    return res.status(400).json({ error: "Geçersiz sipariş numarası." });
  }

  const client = await pool.connect();
  try {
    await ensureTreasurySchema(client);
    await client.query("BEGIN");

    const saleRes = await client.query(
      "SELECT * FROM sales WHERE id = $1 AND store_id = $2 LIMIT 1",
      [saleId, storeId]
    );
    if (saleRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Sipariş bulunamadı." });
    }
    const sale = saleRes.rows[0];

    // Resolve paid amount & paid currency (e.g. 9142.85 TRY for a 180.00 USD order)
    let paidAmt = Number(sale.payment_amount || 0);
    let paidCurr = String(sale.payment_currency || '').trim().toUpperCase();
    let baseAmt = Number(sale.original_total || sale.total_amount || 0);
    let baseCurr = String(sale.base_currency || sale.currency || 'TRY').trim().toUpperCase();

    if ((!paidAmt || !paidCurr) && sale.notes) {
      const mOrig = String(sale.notes).match(/Orijinal Sepet:\s*([0-9.,]+)\s*([A-Za-z]+)/i);
      if (mOrig) {
        baseAmt = parseFloat(mOrig[1].replace(',', '.')) || baseAmt;
        baseCurr = mOrig[2].trim().toUpperCase();
      }
      const mPay = String(sale.notes).match(/Ödeme:\s*([0-9.,]+)\s*([A-Za-z]+)/i);
      if (mPay) {
        paidAmt = parseFloat(mPay[1].replace(',', '.')) || paidAmt;
        paidCurr = mPay[2].trim().toUpperCase();
      }
    }
    if (!paidAmt || paidAmt <= 0) paidAmt = Number(sale.total_amount) || 0;
    if (!paidCurr) paidCurr = String(sale.currency || 'TRY').trim().toUpperCase();
    if (paidCurr === 'TL' || paidCurr === '₺') paidCurr = 'TRY';
    if (baseCurr === 'TL' || baseCurr === '₺') baseCurr = 'TRY';

    const synced = await syncBankTransferSaleTreasury(client, {
      storeId,
      saleId,
      amount: paidAmt,
      currency: paidCurr,
      saleDate: sale.created_at || new Date(),
      customerName: sale.customer_name || "Web Müşterisi",
      companyId: sale.company_id || null,
      bankAccountId: bankAccountId ? Number(bankAccountId) : (sale.selected_bank_account_id ? Number(sale.selected_bank_account_id) : null),
      bankAccountName: sale.selected_bank_account_name || null,
    });

    // Book matching credit (Alacak) in Current Account (Cari Hesap) in the paid currency (e.g. TRY) so customer debt is settled
    const invLookup = await client.query(
      "SELECT id, invoice_number, company_id, grand_total, currency, exchange_rate FROM sales_invoices WHERE sale_id = $1 AND store_id = $2 ORDER BY id DESC LIMIT 1",
      [saleId, storeId]
    );
    const linkedInv = invLookup.rows[0] || null;
    const effectiveCompanyId = sale.company_id || linkedInv?.company_id || null;

    if (effectiveCompanyId && paidAmt > 0) {
      const isCross = paidCurr !== baseCurr && baseAmt > 0;
      const crossRateVal = isCross
        ? Number((paidAmt / baseAmt).toFixed(4))
        : (Number(linkedInv?.exchange_rate || sale.exchange_rate || 1) || 1);

      // Remove any prior bank_transfer credit for this sale/invoice before inserting fresh verified credit
      await client.query(
        `DELETE FROM current_account_transactions
         WHERE store_id = $1 AND type = 'credit'
           AND (sale_id = $2 OR ($3::int IS NOT NULL AND sales_invoice_id = $3))`,
        [storeId, saleId, linkedInv?.id || null]
      );

      await client.query(
        `INSERT INTO current_account_transactions (
          store_id, company_id, sale_id, sales_invoice_id, type, amount, currency, exchange_rate,
          cross_currency, cross_amount, cross_rate, description, payment_method, transaction_date
        ) VALUES ($1, $2, $3, $4, 'credit', $5, $6, $7, $8, $9, $10, $11, 'bank_transfer', CURRENT_TIMESTAMP)`,
        [
          storeId,
          effectiveCompanyId,
          saleId,
          linkedInv?.id || null,
          paidAmt,
          paidCurr,
          crossRateVal,
          isCross ? baseCurr : null,
          isCross ? baseAmt : null,
          isCross ? crossRateVal : null,
          `Havale / EFT Tahsilatı: ${linkedInv?.invoice_number || `#${saleId}`}${synced.accountName ? ` (${synced.accountName})` : ''}`,
        ]
      );
    }

    const updatedRes = await client.query(
      `UPDATE sales
       SET status = 'completed',
           payment_receipt_status = 'verified',
           selected_bank_account_id = $1,
           selected_bank_account_name = $2,
           bank_transfer_confirmed_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND store_id = $4
       RETURNING *`,
      [synced.accountId, synced.accountName, saleId, storeId]
    );

    await client.query("COMMIT");
    await logAction(
      storeId,
      req.user?.id,
      "bank_transfer_confirm",
      "sales",
      saleId,
      `Havale ödemesi onaylandı ve '${synced.accountName}' hesabına işlendi (${synced.amount.toFixed(2)} ${synced.currency}).`
    );

    res.json({ success: true, sale: updatedRes.rows[0], treasury: synced });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("confirm-bank-transfer error:", err);
    res.status(500).json({ error: err.message || "Havale onayı sırasında hata oluştu." });
  } finally {
    client.release();
  }
});

// Operator rejects Bank Transfer receipt (requests re-upload / marks pending)
router.post("/:id/reject-bank-receipt", async (req: any, res) => {
  const saleId = Number(req.params.id);
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
  const { reason } = req.body || {};

  if (!Number.isFinite(saleId) || saleId <= 0) {
    return res.status(400).json({ error: "Geçersiz sipariş numarası." });
  }

  const client = await pool.connect();
  try {
    await ensureTreasurySchema(client);
    await client.query("BEGIN");

    await deletePortfolioTxForSource(client, storeId, "sale", saleId);
    await client.query(
      `DELETE FROM current_account_transactions
       WHERE store_id = $1 AND type = 'credit'
         AND (
           sale_id = $2
           OR sales_invoice_id IN (SELECT id FROM sales_invoices WHERE sale_id = $2 AND store_id = $1)
         )`,
      [storeId, saleId]
    );
    const updatedRes = await client.query(
      `UPDATE sales
       SET status = 'pending',
           payment_receipt_status = 'rejected',
           bank_transfer_confirmed_at = NULL
       WHERE id = $1 AND store_id = $2
       RETURNING *`,
      [saleId, storeId]
    );
    if (updatedRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Sipariş bulunamadı." });
    }

    await client.query("COMMIT");
    await logAction(
      storeId,
      req.user?.id,
      "bank_receipt_reject",
      "sales",
      saleId,
      `Havale dekontu reddedildi${reason ? `: ${reason}` : ''}`
    );
    res.json({ success: true, sale: updatedRes.rows[0] });
  } catch (err: any) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: err.message || "Dekont reddetme hatası." });
  } finally {
    client.release();
  }
});

// Prepare Sale
router.post("/:id/prepare", async (req: any, res) => {
  const { id } = req.params;
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  try {
    const result = await pool.query(
      "UPDATE sales SET status = 'processing' WHERE id = $1 AND store_id = $2 RETURNING *",
      [id, storeId]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Sale not found" });
    await logAction(storeId, req.user.id, "sale_prepare", "sales", parseInt(id), "Sipariş hazırlanıyor olarak işaretlendi");
    res.json({ success: true, sale: result.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Ship Sale
router.post("/:id/ship", async (req: any, res) => {
  const { id } = req.params;
  const { carrier, trackingNumber } = req.body;
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  
  try {
    const result = await pool.query(
      "UPDATE sales SET status = 'shipped', shipping_carrier = $1, tracking_number = $2 WHERE id = $3 AND store_id = $4 RETURNING *",
      [carrier, trackingNumber, id, storeId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Sale not found" });
    }

    await logAction(storeId, req.user.id, "sale_ship", "sales", parseInt(id), JSON.stringify({ carrier, trackingNumber }));

    res.json({ success: true, sale: result.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Deliver Sale
router.post("/:id/deliver", async (req: any, res) => {
  const { id } = req.params;
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  
  try {
    const result = await pool.query(
      "UPDATE sales SET status = 'delivered' WHERE id = $1 AND store_id = $2 RETURNING *",
      [id, storeId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Sale not found" });
    }

    await logAction(storeId, req.user.id, "sale_deliver", "sales", parseInt(id), "Sipariş teslim edildi olarak işaretlendi");

    res.json({ success: true, sale: result.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Cancel Sale
router.post("/:id/cancel", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  const { reason } = req.body;
  if (!reason) {
    return res.status(400).json({ error: "Cancellation reason is required" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2 FOR UPDATE", [req.params.id, storeId]);
    if (saleRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Sale not found" });
    }

    const sale = saleRes.rows[0];
    if (sale.status === 'cancelled') {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Sale already cancelled" });
    }

    const cancelProductIdsSet = new Set<number>();
    const itemsRes = await client.query("SELECT * FROM sale_items WHERE sale_id = $1", [sale.id]);
    for (const item of itemsRes.rows) {
      if (item.product_id) {
        cancelProductIdsSet.add(Number(item.product_id));
      }
    }
    const existingSmProdsRes = await client.query(
      `SELECT DISTINCT product_id FROM stock_movements
       WHERE store_id = $1 AND product_id IS NOT NULL AND (
         sale_id = $2
         OR invoice_id IN (SELECT id FROM sales_invoices WHERE sale_id = $2 AND store_id = $1)
         OR (sale_id IS NULL AND source IN ('web_sale', 'web', 'sale', 'pos', 'pos_sale', 'sales_invoice') AND description ~* ('#' || $2::text || '([^0-9]|$)'))
       )`,
      [storeId, sale.id]
    );
    for (const r of existingSmProdsRes.rows) {
      if (r.product_id) cancelProductIdsSet.add(Number(r.product_id));
    }

    // Sync cancellation status to linked sales_invoices and cancel ALL stock_movements, cari transactions, and bank transactions tied to this cancelled sale
    const linkedInvRes = await client.query(
      "UPDATE sales_invoices SET status = 'cancelled' WHERE sale_id = $1 AND store_id = $2 RETURNING id, invoice_number",
      [sale.id, storeId]
    );
    const linkedInvoiceIds = linkedInvRes.rows.map((r: any) => Number(r.id)).filter((n: number) => n > 0);

    await client.query(
      `DELETE FROM current_account_transactions
       WHERE store_id = $1
         AND (
           sale_id = $2
           OR ($3::int[] IS NOT NULL AND cardinality($3::int[]) > 0 AND sales_invoice_id = ANY($3::int[]))
         )`,
      [storeId, sale.id, linkedInvoiceIds]
    );
    await client.query("DELETE FROM sale_payments WHERE sale_id = $1", [sale.id]);

    await client.query("UPDATE sales SET status = 'cancelled', cancellation_reason = $1 WHERE id = $2", [reason, req.params.id]);

    for (const inv of linkedInvRes.rows) {
      const cleanInvNo = (inv.invoice_number || '').trim();
      await client.query(
        "DELETE FROM stock_movements WHERE store_id = $1 AND (invoice_id = $2 OR ($3::text <> '' AND TRIM(invoice_number) = $3)) AND (type = 'out' OR source = 'sales_invoice' OR invoice_type = 'sales')",
        [storeId, inv.id, cleanInvNo]
      );
      await deletePortfolioTxForSource(client, Number(storeId), "sales_invoice", Number(inv.id));
      await deleteCheckNoteForSource(client, Number(storeId), "sales_invoice", Number(inv.id));
    }
    await client.query(
      `DELETE FROM stock_movements
       WHERE store_id = $1
         AND (
           sale_id = $2
           OR (sale_id IS NULL AND source IN ('web_sale', 'web', 'sale', 'pos', 'pos_sale', 'sales_invoice') AND description ~* ('#' || $2::text || '([^0-9]|$)'))
         )`,
      [storeId, sale.id]
    );
    await deletePortfolioTxForSource(client, Number(storeId), "sale", Number(sale.id));

    // Recalculate exact stock from ledger (SUM(in) - SUM(out)) for every affected product
    const cancelProductIds = Array.from(cancelProductIdsSet).filter(pid => pid > 0);
    for (const pid of cancelProductIds) {
      await recalculateProductStockFromLedger(client, Number(storeId), pid);
    }

    if (sale.quotation_id) {
      await client.query("UPDATE quotations SET status = 'cancelled', is_sale = FALSE WHERE id = $1", [sale.quotation_id]);
    }

    await client.query("COMMIT");

    if (sale.status === 'pending' && itemsRes.rows.length > 0) {
      const cancelTicketItems: HorecaTicketItem[] = itemsRes.rows.map((r: any) => ({
        productId: r.product_id ? Number(r.product_id) : null,
        name: r.product_name || "Ürün",
        quantity: Number(r.quantity) || 1,
        unitPrice: Number(r.unit_price) || 0
      }));
      dispatchHorecaOrderTickets({
        storeId: Number(storeId),
        saleId: Number(sale.id),
        tableLabel: sale.customer_name || `Sipariş #${sale.id}`,
        source: "pos",
        ticketType: "CANCELLATION",
        waiterName: req.user?.full_name || req.user?.username || "",
        orderNote: reason ? `İptal Nedeni: ${reason}` : "Sipariş İptal Edildi",
        items: cancelTicketItems
      }).catch(err => console.error("[HorecaPrinter Cancel Dispatch Error]:", err?.message || err));
    }

    if (cancelProductIds.length > 0) {
      syncProductStockToMarketplaces(cancelProductIds, storeId, { reason: `sale_cancelled_${sale.id}` }).catch(err =>
        console.error("[Sale Cancel Marketplace Sync Error]:", err?.message || err)
      );
    }

    await logAction(
      storeId, 
      req.user.id, 
      "sale_cancel", 
      "sale", 
      parseInt(req.params.id), 
      `Satış iptal edildi: #${req.params.id}. Sebep: ${reason}`,
      { oldStatus: sale.status },
      { newStatus: 'cancelled', reason }
    );

    res.json({ success: true });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Delete Sale (Restrict to Superadmin)
router.delete("/:id", async (req: any, res) => {
  if (req.user.role !== 'superadmin') {
    return res.status(403).json({ error: "Forbidden" });
  }
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2 FOR UPDATE", [req.params.id, storeId]);
    if (saleRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Sale not found" });
    }

    const sale = saleRes.rows[0];

    const deleteProductIds: number[] = [];
    if (sale.status === 'completed') {
      const itemsRes = await client.query("SELECT * FROM sale_items WHERE sale_id = $1", [sale.id]);
      for (const item of itemsRes.rows) {
        if (item.product_id) {
          // Verify product exists before updating stock
          const prodCheck = await client.query("SELECT id FROM products WHERE id = $1", [item.product_id]);
          if (prodCheck.rows.length > 0) {
            deleteProductIds.push(Number(item.product_id));
            await client.query(
              "UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2",
              [item.quantity, item.product_id]
            );
          }
        }
      }
    }

    // Completely delete all stock movements associated with this sale ID so they disappear from the product's movement history
    await client.query("DELETE FROM stock_movements WHERE sale_id = $1", [sale.id]);

    const linkedInvsToDelete = await client.query(
      "SELECT id FROM sales_invoices WHERE sale_id = $1 AND store_id = $2",
      [sale.id, storeId]
    );
    for (const inv of linkedInvsToDelete.rows) {
      await deletePortfolioTxForSource(client, Number(storeId), "sales_invoice", Number(inv.id));
      await deleteCheckNoteForSource(client, Number(storeId), "sales_invoice", Number(inv.id));
    }
    await deletePortfolioTxForSource(client, Number(storeId), "sale", Number(sale.id));

    let pendingDeleteItems: HorecaTicketItem[] = [];
    if (sale.status === 'pending') {
      const pItemsRes = await client.query("SELECT product_id, product_name, quantity, unit_price FROM sale_items WHERE sale_id = $1", [sale.id]);
      pendingDeleteItems = pItemsRes.rows.map((r: any) => ({
        productId: r.product_id ? Number(r.product_id) : null,
        name: r.product_name || "Ürün",
        quantity: Number(r.quantity) || 1,
        unitPrice: Number(r.unit_price) || 0
      }));
    }

    await client.query("DELETE FROM procurements WHERE sale_id = $1", [sale.id]);
    await client.query("DELETE FROM current_account_transactions WHERE sale_id = $1", [sale.id]);
    await client.query("DELETE FROM sale_items WHERE sale_id = $1", [sale.id]);
    await client.query("DELETE FROM sale_payments WHERE sale_id = $1", [sale.id]);
    await client.query("DELETE FROM sales WHERE id = $1 AND store_id = $2", [sale.id, storeId]);
    
    if (sale.quotation_id) {
      await client.query("UPDATE quotations SET status = 'pending', is_sale = FALSE WHERE id = $1", [sale.quotation_id]);
    }

    await client.query("COMMIT");

    if (pendingDeleteItems.length > 0) {
      dispatchHorecaOrderTickets({
        storeId: Number(storeId),
        saleId: Number(sale.id),
        tableLabel: sale.customer_name || `Sipariş #${sale.id}`,
        source: "pos",
        ticketType: "CANCELLATION",
        waiterName: req.user?.full_name || req.user?.username || "",
        orderNote: "Açık Adisyon Silindi",
        items: pendingDeleteItems
      }).catch(err => console.error("[HorecaPrinter Delete Dispatch Error]:", err?.message || err));
    }

    if (deleteProductIds.length > 0) {
      syncProductStockToMarketplaces(deleteProductIds, storeId, { reason: `sale_deleted_${sale.id}` }).catch(err =>
        console.error("[Sale Delete Marketplace Sync Error]:", err?.message || err)
      );
    }
    res.json({ success: true });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});


export default router;


router.post("/:id/create-invoice", async (req: any, res) => {
  const { id } = req.params;
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  
  try {
    await pool.query("BEGIN");
    
    const saleRes = await pool.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (saleRes.rows.length === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({ error: "Sale not found" });
    }
    const sale = saleRes.rows[0];
    if (['checkout_initiated', 'payment_failed', 'cancelled', 'iptal', 'canceled'].includes(String(sale.status || '').trim().toLowerCase())) {
      await pool.query("ROLLBACK");
      return res.status(400).json({ error: "Sepet ödemesi gerçekleşmemiş veya iptal edilmiş siparişler satış faturasına dönüştürülemez." });
    }
    
    // Check if already invoiced via sales_invoices table
    const existingInvRes = await pool.query(
      "SELECT id, invoice_number FROM sales_invoices WHERE sale_id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (existingInvRes.rows.length > 0) {
      await pool.query("ROLLBACK");
      return res.status(400).json({ error: "Sale is already invoiced", invoice_number: existingInvRes.rows[0].invoice_number });
    }
    
    // Fetch store name/branding
    const storeRes = await pool.query("SELECT name, branding, default_currency, default_tax_rate FROM stores WHERE id = $1", [storeId]);
    const storeData = storeRes.rows[0];
    const branding = storeData?.branding || {};
    const storeName = branding?.store_name || branding?.name || storeData?.name || "Seçkin Mağaza";
    const storeDefaultTaxRate = storeData?.default_tax_rate != null && storeData?.default_tax_rate !== ''
      ? Number(storeData.default_tax_rate)
      : (branding?.default_tax_rate != null && branding?.default_tax_rate !== ''
        ? Number(branding.default_tax_rate)
        : 20);
    const categoryTaxRules = Array.isArray(branding?.category_tax_rules) ? branding.category_tax_rules : [];

    // Extract notes, district, city, country, email from sale.notes
    const rawNotes = sale.notes || "";
    let extractedEmail = "";
    let extractedDistrict = sale.customer_district || "";
    let extractedCity = sale.customer_city || "";
    let extractedCountry = sale.customer_country || "";
    const customerNotesParts: string[] = [];

    if (rawNotes) {
      const parts = rawNotes.split('|').map((p: string) => p.trim());
      for (const p of parts) {
        if (p.startsWith('E-posta:')) {
          extractedEmail = p.replace('E-posta:', '').trim();
        } else if (p.startsWith('İlçe:')) {
          if (!extractedDistrict) extractedDistrict = p.replace('İlçe:', '').trim();
        } else if (p.startsWith('İl:')) {
          if (!extractedCity) extractedCity = p.replace('İl:', '').trim();
        } else if (p.startsWith('Ülke:')) {
          if (!extractedCountry) extractedCountry = p.replace('Ülke:', '').trim();
        } else if (p) {
          customerNotesParts.push(p);
        }
      }
    }

    // Customer resolution & auto-linking
    let customerObj: any = null;
    let finalCustomerId: number | null = sale.customer_id ? parseInt(sale.customer_id) : null;

    if (finalCustomerId) {
      const custRes = await pool.query("SELECT * FROM customers WHERE id = $1", [finalCustomerId]);
      if (custRes.rows.length > 0) {
        customerObj = custRes.rows[0];
      }
    }

    const targetEmail = extractedEmail || sale.customer_email || (customerObj?.email || "");
    const targetPhone = sale.customer_phone || (customerObj?.phone || "");
    const targetFullName = (sale.customer_name || customerObj?.full_name || "Müşteri").trim();

    if (!customerObj) {
      let findCustRes = null;
      if (targetEmail) {
        findCustRes = await pool.query("SELECT * FROM customers WHERE store_id = $1 AND LOWER(email) = LOWER($2) LIMIT 1", [storeId, targetEmail]);
      }
      if ((!findCustRes || findCustRes.rows.length === 0) && targetPhone) {
        findCustRes = await pool.query("SELECT * FROM customers WHERE store_id = $1 AND phone = $2 LIMIT 1", [storeId, targetPhone]);
      }
      if ((!findCustRes || findCustRes.rows.length === 0) && targetFullName && targetFullName !== "Müşteri") {
        findCustRes = await pool.query("SELECT * FROM customers WHERE store_id = $1 AND LOWER(full_name) = LOWER($2) LIMIT 1", [storeId, targetFullName]);
      }

      if (findCustRes && findCustRes.rows.length > 0) {
        customerObj = findCustRes.rows[0];
        finalCustomerId = customerObj.id;
      } else {
        const nameParts = targetFullName.split(' ');
        const surname = nameParts.length > 1 ? nameParts.pop()! : '';
        const firstName = nameParts.join(' ') || targetFullName;

        const effectiveTargetEmail = targetEmail || `cust_${storeId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}@lookprice.local`;

        const newCustRes = await pool.query(
          `INSERT INTO customers (store_id, full_name, name, surname, phone, address, district, city, country, email, password)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (store_id, email) DO UPDATE SET
             full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
             name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
             surname = COALESCE(NULLIF(EXCLUDED.surname, ''), customers.surname),
             phone = COALESCE(NULLIF(EXCLUDED.phone, ''), customers.phone),
             address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
             district = COALESCE(NULLIF(EXCLUDED.district, ''), customers.district),
             city = COALESCE(NULLIF(EXCLUDED.city, ''), customers.city),
             country = COALESCE(NULLIF(EXCLUDED.country, ''), customers.country)
           RETURNING *`,
          [
            storeId,
            targetFullName,
            firstName,
            surname,
            targetPhone || '',
            sale.customer_address || '',
            extractedDistrict || '',
            extractedCity || '',
            extractedCountry || '',
            effectiveTargetEmail,
            'no_password_guest'
          ]
        );
        customerObj = newCustRes.rows[0];
        finalCustomerId = customerObj?.id || null;
      }
    }

    if (customerObj) {
      const updates: string[] = [];
      const vals: any[] = [];
      let valIdx = 1;

      if (targetFullName && targetFullName !== "Müşteri" && targetFullName !== "Bireysel Web Müşterisi" && (!customerObj.full_name || !customerObj.full_name.includes(' ') || customerObj.full_name === 'Müşteri' || customerObj.full_name === 'Bireysel Web Müşterisi')) {
        const nameParts = targetFullName.split(' ');
        const surname = nameParts.length > 1 ? nameParts.pop()! : '';
        const firstName = nameParts.join(' ') || targetFullName;
        
        updates.push(`full_name = $${valIdx++}`);
        vals.push(targetFullName);
        if (firstName) {
          updates.push(`name = $${valIdx++}`);
          vals.push(firstName);
        }
        if (surname) {
          updates.push(`surname = $${valIdx++}`);
          vals.push(surname);
        }
      }

      if (!customerObj.address && sale.customer_address) {
        updates.push(`address = $${valIdx++}`);
        vals.push(sale.customer_address);
      }
      if (!customerObj.district && extractedDistrict) {
        updates.push(`district = $${valIdx++}`);
        vals.push(extractedDistrict);
      }
      if (!customerObj.city && extractedCity) {
        updates.push(`city = $${valIdx++}`);
        vals.push(extractedCity);
      }
      if (!customerObj.country && extractedCountry) {
        updates.push(`country = $${valIdx++}`);
        vals.push(extractedCountry);
      }
      if (!customerObj.email && targetEmail) {
        updates.push(`email = $${valIdx++}`);
        vals.push(targetEmail);
      }
      if (updates.length > 0) {
        vals.push(customerObj.id);
        await pool.query(`UPDATE customers SET ${updates.join(', ')} WHERE id = $${valIdx}`, vals);
      }
    }

    // Format full invoice address including street, district, city, and country
    let streetAddress = customerObj?.address || sale.customer_address || "";
    let district = customerObj?.district || extractedDistrict || "";
    let city = customerObj?.city || extractedCity || "";
    let country = customerObj?.country || extractedCountry || "Türkiye";

    let fullAddressParts: string[] = [];
    if (streetAddress) fullAddressParts.push(streetAddress);
    if (city && !streetAddress.toLowerCase().includes(city.toLowerCase())) {
      fullAddressParts.push(city);
    }
    if (country && !streetAddress.toLowerCase().includes(country.toLowerCase())) {
      fullAddressParts.push(country);
    }
    const fullInvoiceAddress = fullAddressParts.join(" / ");

    // Payment method mapping and professional invoice notes
    const paymentMethodMap: Record<string, string> = {
      credit_card: "Kredi Kartı / Online Ödeme",
      card: "Kredi Kartı / Online Ödeme",
      paytr: "Kredi Kartı (PayTR)",
      iyzico: "Kredi Kartı (iyzico)",
      cash: "Nakit Ödeme",
      nakit: "Nakit Ödeme",
      transfer: "Havale / EFT",
      bank_transfer: "Havale / EFT",
      eft: "Havale / EFT",
      havale: "Havale / EFT",
      pay_at_door: "Kapıda Ödeme",
      kapida_odeme: "Kapıda Ödeme"
    };
    const rawPayment = (sale.payment_method || "cash").toLowerCase();
    const paymentLabel = paymentMethodMap[rawPayment] || sale.payment_method || "Online Ödeme";

    const bankDetails = (branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details || '').trim();
    const isPosSale = (sale.notes || '').toLowerCase().includes('hızlı pos') || sale.customer_name === 'Hızlı Satış';
    let professionalNote = isPosSale 
      ? `İrsaliye Yerine Geçer.\n\nBu fatura #${id} nolu hızlı POS satış fişinin faturaya dönüştürülmüş halidir. Ödeme Yöntemi: ${paymentLabel} ile ödenmiştir.`
      : `İrsaliye Yerine Geçer.\n\nBu fatura ${storeName} web sitesinden verilen #${id} nolu siparişe aittir. Ödeme Yöntemi: ${paymentLabel} ile ödenmiştir.`;
    if (customerNotesParts.length > 0) {
      professionalNote += `\n\nMüşteri Notu: ${customerNotesParts.join(' | ')}`;
    }
    if (bankDetails) {
      professionalNote += `\n\nBanka Hesap ve IBAN Bilgileri:\n${bankDetails}`;
    }
    
    // Generate invoice number
    const prefix = 'SATIŞ-';
    const numberRes = await pool.query(
      "SELECT invoice_number FROM sales_invoices WHERE store_id = $1 AND invoice_number LIKE $2 ORDER BY id DESC LIMIT 1",
      [storeId, `${prefix}%`]
    );
    let nextNum = 1;
    if (numberRes.rows.length > 0) {
      const match = numberRes.rows[0].invoice_number.match(/\d+$/);
      if (match) nextNum = parseInt(match[0]) + 1;
    }
    const invoiceNumber = `${prefix}${nextNum.toString().padStart(6, '0')}`;
    
    const isCorporate = customerObj?.is_corporate || false;
    const eDocType = isCorporate ? 'E-FATURA' : 'E-ARSIV';
    const invProfile = isCorporate ? 'TICARIFATURA' : 'EARSIVFATURA';
    const now = new Date();
    const timeStr = now.toLocaleTimeString('tr-TR', { hour12: false });

    const normCurr = (c: any) => {
      const s = String(c || 'TRY').trim().toUpperCase();
      return (s === 'TL' || s === '₺') ? 'TRY' : s;
    };
    const baseCurrency = normCurr(sale.base_currency || sale.currency || storeData?.default_currency || 'TRY');
    const paymentCurrency = normCurr(sale.payment_currency || sale.currency || baseCurrency);
    const paidAmountTotal = Number(sale.payment_amount || sale.total_amount || 0);
    const origOrderTotal = Number(sale.original_total) > 0 ? Number(sale.original_total) : Number(sale.total_amount || 0);

    // Get sale items & calculate KDV/Tax
    const itemsRes = await pool.query("SELECT * FROM sale_items WHERE sale_id = $1", [id]);
    const rawItemsSum = itemsRes.rows.reduce((s: number, it: any) => s + Number(it.total_price || 0), 0);
    const scaleToBase = (baseCurrency !== paymentCurrency && origOrderTotal > 0 && rawItemsSum > 0 && Math.abs(rawItemsSum - origOrderTotal) > 0.5)
      ? (origOrderTotal / rawItemsSum)
      : 1;
    
    let calculatedTotalMatrah = 0;
    let calculatedTotalTax = 0;
    let calculatedGrandTotal = 0;

    const processedItems = [];

    for (const item of itemsRes.rows) {
      const q = parseFloat(item.quantity) || 1;
      let lineTotalInclusive = parseFloat(item.total_price) || (q * (parseFloat(item.unit_price) || 0));
      if (item.original_total_price != null && Number(item.original_total_price) > 0 && normCurr(item.original_currency || baseCurrency) === baseCurrency) {
        lineTotalInclusive = Number(item.original_total_price);
      } else if (baseCurrency !== paymentCurrency && scaleToBase !== 1) {
        lineTotalInclusive = Math.round(lineTotalInclusive * scaleToBase * 100) / 100;
      }

      let resolvedTaxRate: number | null = null;
      if (item.product_id || item.barcode) {
        const prodRes = await pool.query(
          `SELECT tax_rate, category FROM products
           WHERE store_id = $1 AND (
             ($2::int IS NOT NULL AND id = $2)
             OR ($3::text != '' AND barcode = $3)
           )
           ORDER BY CASE WHEN id = $2 THEN 0 ELSE 1 END
           LIMIT 1`,
          [storeId, item.product_id ? Number(item.product_id) : null, String(item.barcode || '').trim()]
        );
        if (prodRes.rows.length > 0) {
          const pRow = prodRes.rows[0];
          if (pRow.tax_rate !== null && pRow.tax_rate !== undefined && pRow.tax_rate !== '') {
            resolvedTaxRate = parseFloat(pRow.tax_rate);
          } else if (pRow.category && categoryTaxRules.length > 0) {
            const matchedRule = categoryTaxRules.find((r: any) =>
              String(r?.category || '').trim().toLowerCase() === String(pRow.category || '').trim().toLowerCase()
            );
            if (matchedRule && matchedRule.rate !== undefined && matchedRule.rate !== null) {
              resolvedTaxRate = Number(matchedRule.rate);
            }
          }
        }
      }
      if (resolvedTaxRate === null || isNaN(resolvedTaxRate)) {
        const itemRateNum = parseFloat(item.tax_rate);
        if (!isNaN(itemRateNum) && itemRateNum >= 0 && !(itemRateNum === 20 && storeDefaultTaxRate !== 20)) {
          resolvedTaxRate = itemRateNum;
        } else {
          resolvedTaxRate = storeDefaultTaxRate;
        }
      }
      const taxRate = (!isNaN(resolvedTaxRate) && resolvedTaxRate >= 0) ? resolvedTaxRate : storeDefaultTaxRate;

      const unitInclusive = q > 0 ? lineTotalInclusive / q : lineTotalInclusive;
      const lineMatrah = taxRate > 0 ? lineTotalInclusive / (1 + (taxRate / 100)) : lineTotalInclusive;
      const lineTaxAmount = lineTotalInclusive - lineMatrah;

      calculatedTotalMatrah += lineMatrah;
      calculatedTotalTax += lineTaxAmount;
      calculatedGrandTotal += lineTotalInclusive;

      processedItems.push({
        product_id: item.product_id || null,
        product_name: item.product_name || 'Ürün',
        quantity: q,
        unit_price: q > 0 ? (lineMatrah / q) : lineMatrah,
        tax_rate: taxRate,
        tax_amount: lineTaxAmount,
        total_price: lineMatrah
      });
    }

    if (calculatedGrandTotal === 0) {
      calculatedGrandTotal = origOrderTotal;
      calculatedTotalMatrah = calculatedGrandTotal;
    }

    const finalTaxNumber = customerObj?.tax_number || customerObj?.tc_id || '11111111111';
    const finalTaxOffice = customerObj?.tax_office || (city ? `${city} Vergi Dairesi` : 'Bireysel Satış');
    const finalEmail = targetEmail || customerObj?.email || '';
    const invoiceExchangeRate = (baseCurrency !== 'TRY' && paymentCurrency === 'TRY' && calculatedGrandTotal > 0 && paidAmountTotal > 0)
      ? Number((paidAmountTotal / calculatedGrandTotal).toFixed(4))
      : (Number(sale.exchange_rate) > 0 ? Number(sale.exchange_rate) : 1);

    // Insert sales invoice (with net Matrah unit_price and is_tax_inclusive = false to prevent double tax deduction)
    const invRes = await pool.query(
      `INSERT INTO sales_invoices (
        store_id, sale_id, customer_id, company_id, customer_name, company_title, invoice_number, invoice_date, invoice_time,
        total_amount, tax_amount, grand_total, currency, exchange_rate, payment_currency, payment_amount, notes, invoice_type, status,
        payment_method, address, customer_district, customer_city, customer_country, tax_number, tax_office, customer_email, e_document_type, invoice_profile, is_tax_inclusive
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, $8,
        $9, $10, $11, $12, $13, $14, $15, $16, 'sales', 'draft',
        $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, false
      ) RETURNING id`,
      [
        storeId,
        id,
        finalCustomerId,
        sale.company_id || null,
        targetFullName,
        targetFullName,
        invoiceNumber,
        timeStr,
        Math.round(calculatedTotalMatrah * 100) / 100,
        Math.round(calculatedTotalTax * 100) / 100,
        Math.round(calculatedGrandTotal * 100) / 100,
        baseCurrency,
        invoiceExchangeRate,
        paymentCurrency,
        paidAmountTotal > 0 ? paidAmountTotal : Math.round(calculatedGrandTotal * 100) / 100,
        professionalNote,
        sale.payment_method || 'cash',
        streetAddress || fullInvoiceAddress,
        district || null,
        city || null,
        country || 'Türkiye',
        finalTaxNumber,
        finalTaxOffice,
        finalEmail,
        eDocType,
        invProfile
      ]
    );
    
    const invoiceId = invRes.rows[0].id;
    
    // Insert invoice items with batch bulk insert
    if (processedItems && processedItems.length > 0) {
      const valueStrings: string[] = [];
      const queryParams: any[] = [];
      let paramIdx = 1;

      for (const item of processedItems) {
        valueStrings.push(`($${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++})`);
        queryParams.push(
          invoiceId,
          item.product_id,
          item.product_name,
          item.quantity,
          item.unit_price,
          item.tax_rate,
          item.tax_amount,
          item.total_price
        );
      }

      await pool.query(
        `INSERT INTO sales_invoice_items (
          sales_invoice_id, product_id, product_name, quantity, unit_price, tax_rate, tax_amount, total_price
        ) VALUES ${valueStrings.join(", ")}`,
        queryParams
      );
    }
    
    await pool.query("COMMIT");
    res.json({ success: true, invoice_id: invoiceId, invoice_number: invoiceNumber });
  } catch (err: any) {
    await pool.query("ROLLBACK");
    console.error("Error in create-invoice:", err);
    res.status(500).json({ error: err.message });
  }
});
