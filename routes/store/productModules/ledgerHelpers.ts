import { pool } from "../../../models/db";
import { recalculateProductReservedStock } from "../../../src/services/marketplaceSync";
import { reconcileProductDefaultLocation } from "../../../src/services/backend/warehouseService";
import { invalidateStoreProductsCache } from "../invoiceMatching";

export async function ensureProductMovements(
  productId: number,
  storeId: number,
  options?: { explicitOperatorRevision?: boolean; previousStock?: number; newStock?: number }
) {
  try {
    // 0. Clean up any bad/orphaned stock movements with product_id 0 or NULL or phantom auto-generated virman/sync descriptions
    await pool.query("DELETE FROM stock_movements WHERE product_id IS NULL OR product_id = 0");
    await pool.query(`
      DELETE FROM stock_movements
      WHERE product_id = $1
        AND (
          COALESCE(description, '') ILIKE '%Envanter Stok Senkronizasyonu%'
          OR COALESCE(description, '') ILIKE '%Envanter Stok Mutabakatı%'
          OR COALESCE(description, '') ILIKE 'Stok Miktarı Güncellendi (Manuel%'
          OR (source = 'manual_adjustment' AND COALESCE(description, '') LIKE 'Stok Hareket Virmanı: Sayım / Envanter Revizyonu%')
        )
    `, [productId]);

    // 0b. Clean up orphan reversal movements whose referenced source movement no longer exists (prevents phantom negative stock!)
    await pool.query(`
      DELETE FROM stock_movements sm
      WHERE sm.product_id = $1
        AND (
          (sm.reference_movement_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM stock_movements ref
            WHERE ref.id = sm.reference_movement_id
              AND ref.product_id = sm.product_id
          ))
          OR (
            sm.reference_movement_id IS NULL
            AND COALESCE(sm.description, '') ~* '\\(Ref\\s*#[0-9]+'
            AND NOT EXISTS (
              SELECT 1 FROM stock_movements ref
              WHERE ref.product_id = sm.product_id
                AND ref.id = (substring(sm.description FROM '\\(Ref\\s*#([0-9]+)'))::int
            )
          )
        )
    `, [productId]);

    // 0c. Strip any sale_id erroneously stamped onto purchase_invoice movements by legacy ID collisions
    await pool.query(`
      UPDATE stock_movements
      SET sale_id = NULL
      WHERE product_id = $1
        AND sale_id IS NOT NULL
        AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
    `, [productId]);

    const prodRes = await pool.query(
      "SELECT id, store_id, barcode, product_code, sku, name, unit, product_type, stock_quantity, cost_price, cost_currency, price, currency, created_at FROM products WHERE id = $1",
      [productId]
    );
    if (prodRes.rows.length === 0) return;
    const prod = prodRes.rows[0];

    // 1. Remove any stock_movements linked to cancelled/rejected sales_invoices or unpaid/failed web checkouts
    await pool.query(`
      UPDATE stock_movements sm
      SET sale_id = si.sale_id
      FROM sales_invoices si
      WHERE sm.product_id = $1
        AND sm.invoice_id = si.id
        AND sm.type = 'out'
        AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice')
        AND sm.sale_id IS NULL
        AND si.sale_id IS NOT NULL
    `, [productId]);

    await pool.query(`
      UPDATE stock_movements
      SET sale_id = (substring(description FROM '(?:Web Siparişi|Web Satışı)\\s*#([0-9]+)'))::int
      WHERE product_id = $1
        AND type = 'out'
        AND source IN ('web_sale', 'web')
        AND sale_id IS NULL
        AND description ~* '(?:Web Siparişi|Web Satışı)\\s*#[0-9]+'
    `, [productId]);

    await pool.query(`
      DELETE FROM stock_movements sm
      USING sales_invoices si
      WHERE sm.product_id = $1
        AND sm.type = 'out'
        AND COALESCE(sm.source, '') <> 'purchase_invoice'
        AND COALESCE(sm.invoice_type, '') <> 'purchase'
        AND (
          (sm.invoice_id = si.id AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice'))
          OR (si.sale_id IS NOT NULL AND sm.sale_id = si.sale_id)
          OR (
            NULLIF(TRIM(sm.invoice_number), '') IS NOT NULL
            AND TRIM(sm.invoice_number) = NULLIF(TRIM(si.invoice_number), '')
            AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice')
          )
        )
        AND LOWER(COALESCE(si.status, '')) IN ('cancelled', 'iptal', 'canceled', 'rejected', 'reddedildi')
    `, [productId]);

    // 1b. Remove any stock_movements linked to cancelled or unpaid/payment_failed sales (cancelled/failed sale => stock movement is cancelled)
    await pool.query(`
      DELETE FROM stock_movements sm
      USING sales s
      WHERE sm.product_id = $1
        AND sm.type = 'out'
        AND COALESCE(sm.source, '') <> 'purchase_invoice'
        AND COALESCE(sm.invoice_type, '') <> 'purchase'
        AND LOWER(COALESCE(s.status, '')) IN ('cancelled', 'iptal', 'canceled', 'payment_failed', 'checkout_initiated')
        AND (
          sm.sale_id = s.id
          OR (
            sm.sale_id IS NULL
            AND sm.store_id = s.store_id
            AND sm.source IN ('web_sale', 'web', 'sale', 'pos', 'pos_sale', 'sales_invoice')
            AND sm.description ~* ('#' || s.id::text || '([^0-9]|$)')
          )
        )
    `, [productId]);

    // 1c. Remove any stock_movements linked to cancelled/rejected purchase_invoices
    await pool.query(`
      DELETE FROM stock_movements sm
      USING purchase_invoices pi
      WHERE sm.product_id = $1
        AND sm.store_id = pi.store_id
        AND (sm.type = 'in' OR sm.invoice_type = 'purchase' OR sm.source = 'purchase_invoice')
        AND (
          sm.invoice_id = pi.id
          OR (
            NULLIF(TRIM(COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number)), '') IS NOT NULL
            AND (
              TRIM(COALESCE(sm.invoice_number, '')) = TRIM(COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number))
              OR sm.description ILIKE ('%' || TRIM(COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number)) || '%')
            )
          )
        )
        AND LOWER(TRIM(COALESCE(pi.status, ''))) IN ('cancelled', 'iptal', 'iptal edildi', 'canceled', 'rejected', 'reddedildi')
    `, [productId]);

    // 2. Reconstruct any missing purchase_invoice ('in') stock movements from authoritative purchase_invoice_items
    if (prod.product_type !== 'service' && prod.product_type !== 'menu_item') {
      await pool.query(`
        INSERT INTO stock_movements (
          store_id, product_id, type, quantity, source, description,
          unit_price, customer_info, currency, sale_id, invoice_id,
          invoice_type, invoice_number, created_at
        )
        SELECT
          pi.store_id,
          $1::int,
          'in',
          SUM(COALESCE(pii.system_quantity, pii.quantity, 0)),
          'purchase_invoice',
          'Alış Faturası: ' || COALESCE(NULLIF(TRIM(pi.document_number), ''), NULLIF(TRIM(pi.invoice_number), ''), '#' || pi.id::text),
          CASE
            WHEN SUM(COALESCE(pii.system_quantity, pii.quantity, 0)) > 0 AND SUM(COALESCE(pii.total_price, 0)) > 0
            THEN ROUND((SUM(COALESCE(pii.total_price, 0)) / SUM(COALESCE(pii.system_quantity, pii.quantity, 0)))::numeric, 4)
            ELSE AVG(COALESCE(pii.unit_price, 0))
          END,
          COALESCE(NULLIF(TRIM(pi.supplier_name), ''), comp.title, 'Tedarikçi'),
          COALESCE(NULLIF(TRIM(pi.currency), ''), 'TRY'),
          NULL,
          pi.id,
          'purchase',
          COALESCE(NULLIF(TRIM(pi.document_number), ''), NULLIF(TRIM(pi.invoice_number), '')),
          COALESCE(pi.invoice_date, pi.created_at, CURRENT_TIMESTAMP)
        FROM purchase_invoice_items pii
        JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
        LEFT JOIN companies comp ON pi.company_id = comp.id
        WHERE pii.product_id = $1
          AND COALESCE(pi.is_expense, FALSE) = FALSE
          AND LOWER(COALESCE(pi.status, '')) NOT IN ('cancelled', 'iptal', 'canceled', 'rejected', 'reddedildi')
          AND NOT EXISTS (
            SELECT 1 FROM stock_movements sm
            WHERE sm.product_id = $1
              AND sm.type = 'in'
              AND (
                (sm.invoice_id = pi.id AND (sm.invoice_type = 'purchase' OR sm.source = 'purchase_invoice' OR sm.invoice_type IS NULL))
                OR (
                  NULLIF(TRIM(COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number)), '') IS NOT NULL
                  AND (
                    sm.invoice_number = COALESCE(NULLIF(TRIM(pi.document_number), ''), TRIM(pi.invoice_number))
                    OR sm.description ILIKE ('%' || COALESCE(NULLIF(TRIM(pi.document_number), ''), TRIM(pi.invoice_number)) || '%')
                  )
                )
              )
          )
        GROUP BY pi.id, pi.store_id, pi.document_number, pi.invoice_number, pi.supplier_name, comp.title, pi.currency, pi.invoice_date, pi.created_at
        HAVING SUM(COALESCE(pii.system_quantity, pii.quantity, 0)) > 0
      `, [productId]);

      // 3. Reconstruct any missing sales_invoice ('out') stock movements from authoritative sales_invoice_items
      await pool.query(`
        INSERT INTO stock_movements (
          store_id, product_id, type, quantity, source, description,
          unit_price, customer_info, currency, sale_id, invoice_id,
          invoice_type, invoice_number, created_at
        )
        SELECT
          si.store_id,
          $1::int,
          'out',
          SUM(COALESCE(sii.quantity, 0)),
          'sales_invoice',
          'Satış Faturası: ' || COALESCE(NULLIF(TRIM(si.document_number), ''), NULLIF(TRIM(si.invoice_number), ''), '#' || si.id::text),
          AVG(COALESCE(sii.unit_price, 0)),
          COALESCE(comp.title, cust.full_name, 'Müşteri'),
          COALESCE(NULLIF(TRIM(si.currency), ''), 'TRY'),
          si.sale_id,
          si.id,
          'sales',
          COALESCE(NULLIF(TRIM(si.document_number), ''), NULLIF(TRIM(si.invoice_number), '')),
          COALESCE(si.invoice_date, si.created_at, CURRENT_TIMESTAMP)
        FROM sales_invoice_items sii
        JOIN sales_invoices si ON sii.sales_invoice_id = si.id
        LEFT JOIN companies comp ON si.company_id = comp.id
        LEFT JOIN customers cust ON si.customer_id = cust.id
        WHERE sii.product_id = $1
          AND LOWER(COALESCE(si.status, '')) NOT IN ('cancelled', 'iptal', 'canceled', 'rejected', 'reddedildi', 'draft')
          AND NOT EXISTS (
            SELECT 1 FROM sales sx
            WHERE sx.id = si.sale_id
              AND LOWER(COALESCE(sx.status, '')) IN ('checkout_initiated', 'payment_failed', 'cancelled', 'iptal', 'canceled')
          )
          AND NOT EXISTS (
            SELECT 1 FROM stock_movements sm
            WHERE sm.product_id = $1
              AND sm.type = 'out'
              AND (
                (sm.invoice_id = si.id AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice' OR sm.invoice_type IS NULL))
                OR (si.sale_id IS NOT NULL AND sm.sale_id = si.sale_id)
                OR (si.sale_id IS NOT NULL AND sm.description ~* ('#' || si.sale_id::text || '([^0-9]|$)'))
                OR (
                  NULLIF(TRIM(COALESCE(NULLIF(si.document_number, ''), si.invoice_number)), '') IS NOT NULL
                  AND (
                    sm.invoice_number = COALESCE(NULLIF(TRIM(si.document_number), ''), TRIM(si.invoice_number))
                    OR sm.description ILIKE ('%' || COALESCE(NULLIF(TRIM(si.document_number), ''), TRIM(si.invoice_number)) || '%')
                  )
                )
              )
          )
        GROUP BY si.id, si.store_id, si.document_number, si.invoice_number, comp.title, cust.full_name, si.currency, si.sale_id, si.invoice_date, si.created_at
        HAVING SUM(COALESCE(sii.quantity, 0)) > 0
      `, [productId]);
    }

    // 4. Deduplicate existing redundant movements for this product:
    // a) Preserve invoice_id/invoice_number on earliest 'out' row when deduplicating same-sale web_sale + sales_invoice rows
    await pool.query(`
      UPDATE stock_movements sm2
      SET invoice_id = COALESCE(sm2.invoice_id, sm1.invoice_id),
          invoice_number = COALESCE(NULLIF(sm2.invoice_number, ''), sm1.invoice_number),
          invoice_type = COALESCE(sm2.invoice_type, sm1.invoice_type)
      FROM stock_movements sm1
      WHERE sm2.product_id = $1
        AND sm1.product_id = $1
        AND sm2.type = 'out'
        AND sm1.type = 'out'
        AND sm2.sale_id IS NOT NULL
        AND sm1.sale_id = sm2.sale_id
        AND sm2.id < sm1.id
        AND (sm2.invoice_id IS NULL OR NULLIF(sm2.invoice_number, '') IS NULL)
        AND (sm1.invoice_id IS NOT NULL OR NULLIF(sm1.invoice_number, '') IS NOT NULL)
    `, [productId]);

    await pool.query(`
      DELETE FROM stock_movements sm1
      WHERE sm1.product_id = $1
        AND sm1.type = 'out'
        AND sm1.sale_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM stock_movements sm2
          WHERE sm2.product_id = sm1.product_id
            AND sm2.type = 'out'
            AND sm2.sale_id = sm1.sale_id
            AND sm2.id < sm1.id
        )
    `, [productId]);

    // b) Deduplicate multiple 'out' movements for the exact same sales invoice_id (keep earliest record per invoice)
    await pool.query(`
      DELETE FROM stock_movements sm1
      WHERE sm1.product_id = $1
        AND sm1.type = 'out'
        AND sm1.invoice_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM stock_movements sm2
          WHERE sm2.product_id = sm1.product_id
            AND sm2.type = 'out'
            AND sm2.invoice_id = sm1.invoice_id
            AND sm2.id < sm1.id
        )
    `, [productId]);

    // b) Deduplicate multiple initial_stock records (keep the earliest original record)
    await pool.query(`
      DELETE FROM stock_movements sm1
      WHERE sm1.product_id = $1
        AND sm1.source = 'initial_stock'
        AND EXISTS (
          SELECT 1 FROM stock_movements sm2
          WHERE sm2.product_id = sm1.product_id
            AND sm2.source = 'initial_stock'
            AND sm2.id < sm1.id
        )
    `, [productId]);

    // c) Safe Cost-Currency Repair on initial_stock (if unit_price matches prod.cost_price in prod.cost_currency, never leave selling currency stamped on it)
    if (
      Number(prod.cost_price) > 0 &&
      prod.cost_currency &&
      prod.currency &&
      String(prod.cost_currency).toUpperCase() !== String(prod.currency).toUpperCase() &&
      Math.abs(Number(prod.cost_price) - Number(prod.price || 0)) > 0.05
    ) {
      await pool.query(
        `UPDATE stock_movements
         SET currency = $1
         WHERE product_id = $2
           AND source = 'initial_stock'
           AND UPPER(COALESCE(currency, '')) = UPPER($3)
           AND ABS(COALESCE(unit_price, 0) - $4::numeric) < 0.05`,
        [String(prod.cost_currency).toUpperCase(), productId, String(prod.currency).toUpperCase(), Number(prod.cost_price)]
      );
    }

    // d) Strict Forensic Self-Heal for Phantom Auto-Fabricated initial_stock:
    // Removes phantom initial_stock rows that were auto-fabricated by legacy startup/read routines or invoice-origin cards,
    // or duplicated when opening stock was entered in foreign/local currency while matching purchase invoices,
    // while strictly preserving legitimate operator-entered opening stock on non-invoice products.
    try {
      const initCheckRes = await pool.query(
        `SELECT id, quantity, unit_price, currency, description, created_at
         FROM stock_movements
         WHERE product_id = $1 AND source = 'initial_stock' AND type = 'in'`,
        [productId]
      );
      if (initCheckRes.rows.length > 0) {
        const prodFullRes = await pool.query(
          "SELECT barcode, labels, tax_rate, stock_quantity, cost_price, cost_currency, price, currency, created_at FROM products WHERE id = $1 LIMIT 1",
          [productId]
        );
        const pf = prodFullRes.rows[0];

        const storeRes = await pool.query(
          "SELECT currency_rates, branding FROM stores WHERE id = $1 LIMIT 1",
          [prod.store_id]
        );
        const storeRates: Record<string, number> = {
          ...(typeof storeRes.rows[0]?.branding?.currency_rates === 'object' ? storeRes.rows[0].branding.currency_rates : {}),
          ...(typeof storeRes.rows[0]?.currency_rates === 'object' ? storeRes.rows[0].currency_rates : {})
        };

        const piiMatchRes = await pool.query(
          `SELECT pii.id, COALESCE(pii.system_quantity, pii.quantity, 0) AS qty, pii.unit_price, pii.total_price, pii.tax_rate,
                  pi.invoice_date, pi.created_at AS pi_created_at, pi.currency AS pi_currency, pi.exchange_rate, pi.id AS invoice_id
           FROM purchase_invoice_items pii
           JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
           WHERE pii.product_id = $1
             AND COALESCE(pi.is_expense, FALSE) = FALSE
             AND LOWER(COALESCE(pi.status, '')) NOT IN ('cancelled', 'iptal', 'canceled', 'rejected', 'reddedildi')
             AND EXISTS (
               SELECT 1 FROM stock_movements sm_pi
               WHERE sm_pi.product_id = $1 AND sm_pi.invoice_id = pi.id
                 AND (sm_pi.source = 'purchase_invoice' OR sm_pi.invoice_type = 'purchase')
             )`,
          [productId]
        );

        if (piiMatchRes.rows.length > 0) {
          const labelsStr = JSON.stringify(pf?.labels || []);
          const isInvoiceOriginCard = Boolean(
            (pf?.barcode && String(pf.barcode).startsWith("200")) ||
            labelsStr.includes("yeni_fatura_urunu") ||
            labelsStr.includes("fatura_kalem_revizyon")
          );

          const preHealNetRes = await pool.query(
            `SELECT COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0) AS net
             FROM stock_movements WHERE product_id = $1`,
            [productId]
          );
          let runningHealNet = Number(preHealNetRes.rows[0]?.net || 0);

          for (const initRow of initCheckRes.rows) {
            const initQty = Number(initRow.quantity) || 0;
            const initPrice = Number(initRow.unit_price) || 0;
            const initDesc = String(initRow.description || '').trim();
            const initCur = String(initRow.currency || pf?.cost_currency || pf?.currency || 'TRY').toUpperCase();
            const initTs = new Date(initRow.created_at || pf?.created_at || 0).getTime();
            const initDateStr = initRow.created_at ? new Date(initRow.created_at).toISOString().slice(0, 10) : '';

            // Guardrail: NEVER delete initial_stock if doing so would drive the product's ledger negative!
            // That proves those units were legitimately sold/consumed from pre-system opening inventory.
            if (runningHealNet - initQty < -0.001) {
              continue;
            }

            // Case 1: Created by legacy startup auto-fabricator ('Açılış Stok / Devir Kaydı') on a product that has purchase invoices
            const isLegacyStartupFabrication = initDesc === 'Açılış Stok / Devir Kaydı';

            // Case 2: Forensic match against an authoritative purchase_invoice_item
            const matchedPhantom = isLegacyStartupFabrication || isInvoiceOriginCard || piiMatchRes.rows.some((pii: any) => {
              const pQty = Number(pii.qty) || 0;
              const pPrice = Number(pii.unit_price) || 0;
              const pTotal = Number(pii.total_price) || 0;
              const costExcl = pQty > 0 && pTotal > 0 ? pTotal / pQty : pPrice;
              const tRate = Number(pii.tax_rate ?? pf?.tax_rate ?? 20);
              const mult = 1 + Math.max(0, tRate) / 100;
              const pCur = String(pii.pi_currency || 'TRY').toUpperCase();
              const pExRate = Number(pii.exchange_rate) || 1;

              // Generate candidate prices
              const rawCandidates = [pPrice, costExcl, pPrice * mult, costExcl * mult];
              if (mult > 1) {
                rawCandidates.push(pPrice / mult, costExcl / mult);
              }
              const convertedCandidates = [...rawCandidates];

              // Cross-currency conversion
              if (initCur !== pCur) {
                if (pExRate > 0) {
                  if (pCur === 'TRY') {
                    rawCandidates.forEach(c => convertedCandidates.push(c / pExRate));
                  } else {
                    rawCandidates.forEach(c => convertedCandidates.push(c * pExRate));
                  }
                }
                const rateInit = initCur === 'TRY' ? 1 : Number(storeRates[initCur]);
                const rateP = pCur === 'TRY' ? 1 : Number(storeRates[pCur]);
                if (rateInit > 0 && rateP > 0) {
                  rawCandidates.forEach(c => convertedCandidates.push(c * (rateP / rateInit)));
                }
              }

              const matchesPriceCandidate = (candidate: number) => {
                if (candidate <= 0 || initPrice <= 0) return false;
                const tol = Math.max(0.05, candidate * 0.02);
                return Math.abs(initPrice - candidate) <= tol;
              };

              let priceMatchesInvoice =
                initPrice === 0 ||
                convertedCandidates.some(c => matchesPriceCandidate(c));

              // Cross-currency ratio matching (e.g. 2315.95 TRY / 55.58 USD = 41.67)
              if (!priceMatchesInvoice && initPrice > 0 && pPrice > 0 && initCur !== pCur) {
                const ratio = Math.max(pPrice, initPrice) / Math.min(pPrice, initPrice);
                if (pExRate > 0 && Math.abs(ratio - pExRate) / pExRate < 0.05) {
                  priceMatchesInvoice = true;
                } else if (storeRates[initCur] && Math.abs(ratio - Number(storeRates[initCur])) / Number(storeRates[initCur]) < 0.05) {
                  priceMatchesInvoice = true;
                } else if (storeRates[pCur] && Math.abs(ratio - Number(storeRates[pCur])) / Number(storeRates[pCur]) < 0.05) {
                  priceMatchesInvoice = true;
                } else if (ratio >= 15 && ratio <= 65) {
                  // Standard foreign exchange range in TRY for USD/EUR/GBP
                  priceMatchesInvoice = true;
                }
              }

              // Match against product's own cost_price or price
              const pfCost = Number(pf?.cost_price) || 0;
              const pfPrice = Number(pf?.price) || 0;
              if (!priceMatchesInvoice && initPrice > 0) {
                if (pfCost > 0 && Math.abs(initPrice - pfCost) <= 0.05) {
                  priceMatchesInvoice = true;
                } else if (pfPrice > 0 && Math.abs(initPrice - pfPrice) <= 0.05) {
                  priceMatchesInvoice = true;
                }
              }

              const invTs = new Date(pii.invoice_date || pii.pi_created_at || 0).getTime();
              const invDateStr = pii.invoice_date ? new Date(pii.invoice_date).toISOString().slice(0, 10) : '';
              const prodTs = new Date(pf?.created_at || 0).getTime();
              const sameDateOrWithin72h =
                (Boolean(initDateStr) && Boolean(invDateStr) && initDateStr === invDateStr) ||
                (invTs > 0 && initTs > 0 && Math.abs(initTs - invTs) <= 72 * 3600 * 1000) ||
                (prodTs > 0 && initTs > 0 && Math.abs(initTs - prodTs) <= 72 * 3600 * 1000) ||
                (invTs > 0 && prodTs > 0 && Math.abs(invTs - prodTs) <= 72 * 3600 * 1000);

              const qtyMatches = Math.abs(initQty - pQty) < 0.001;

              // Forensic match:
              // 1) Same date or within 72h AND qtyMatches (e.g. 1 Adet opening stock created on same day as 1 Adet invoice item)
              // 2) OR priceMatchesInvoice AND (qtyMatches || sameDateOrWithin72h)
              return (sameDateOrWithin72h && qtyMatches) ||
                     (priceMatchesInvoice && (qtyMatches || sameDateOrWithin72h));
            });

            if (matchedPhantom) {
              await pool.query("DELETE FROM stock_movements WHERE product_id = $1 AND reference_movement_id = $2", [productId, initRow.id]);
              await pool.query("DELETE FROM stock_movements WHERE id = $1", [initRow.id]);
              runningHealNet -= initQty;
            }
          }
        }
      }
    } catch (healInitErr) {
      console.error("[ensureProductMovements] phantom initial_stock self-heal error:", healInitErr);
    }

    // 5. Deterministic Stock Arithmetic Reconciliation (Single Source of Truth):
    // - NEVER fabricate phantom 'Dönem Başı Mal Mevcudu' ('initial_stock') or 'Stok Hareket Virmanı' ('manual_adjustment') rows on read or non-stock edits!
    // - ONLY insert a 'manual_adjustment' row when options.explicitOperatorRevision === true (operator explicitly changed stock).
    // - Otherwise, real stock movements (SUM(in) - SUM(out)) are the single source of truth for products.stock_quantity.
    const currentStock = parseFloat(prod.stock_quantity || '0');
    const unitLabel = prod.unit || 'Adet';

    const latestPurchaseRes = await pool.query(`
      SELECT unit_price, currency
      FROM stock_movements
      WHERE product_id = $1
        AND type = 'in'
        AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `, [productId]);

    let baseUnitPrice = 0;
    let baseCurrency = 'TRY';

    if (latestPurchaseRes.rows.length > 0 && parseFloat(latestPurchaseRes.rows[0].unit_price) > 0) {
      baseUnitPrice = parseFloat(latestPurchaseRes.rows[0].unit_price);
      baseCurrency = latestPurchaseRes.rows[0].currency || prod.cost_currency || 'TRY';
    } else if (parseFloat(prod.cost_price) > 0) {
      baseUnitPrice = parseFloat(prod.cost_price);
      baseCurrency = prod.cost_currency || 'TRY';
    } else if (parseFloat(prod.price) > 0) {
      baseUnitPrice = parseFloat(prod.price);
      baseCurrency = prod.currency || 'TRY';
    }

    const summaryRes = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0) as ledger_net,
        MIN(created_at) FILTER (WHERE COALESCE(source, '') != 'initial_stock') as min_doc_date,
        COUNT(*) as total_mov_count,
        COUNT(*) FILTER (WHERE source = 'initial_stock') as init_count
      FROM stock_movements
      WHERE product_id = $1
    `, [productId]);

    const ledgerNet = parseFloat(summaryRes.rows[0]?.ledger_net || '0');
    const minDocDate = summaryRes.rows[0]?.min_doc_date;
    const totalMovCount = parseInt(summaryRes.rows[0]?.total_mov_count || '0', 10);
    const initCount = parseInt(summaryRes.rows[0]?.init_count || '0', 10);

    const openingDate = (minDocDate && prod.created_at && new Date(minDocDate) < new Date(prod.created_at))
      ? minDocDate
      : (prod.created_at || minDocDate || new Date().toISOString());

    // Keep any legitimate operator-entered initial_stock chronologically before subsequent movements
    if (initCount > 0 && minDocDate) {
      await pool.query(
        "UPDATE stock_movements SET created_at = LEAST(created_at, $1::timestamptz) WHERE product_id = $2 AND source = 'initial_stock'",
        [openingDate, productId]
      );
    }

    const targetStock = options?.explicitOperatorRevision && options?.newStock !== undefined
      ? Math.round(Number(options.newStock) * 10000) / 10000
      : Math.round(currentStock * 10000) / 10000;
    const exactLedgerNet = Math.round(ledgerNet * 10000) / 10000;
    const diff = Math.round((targetStock - exactLedgerNet) * 10000) / 10000;

    if (options?.explicitOperatorRevision) {
      // Operator explicitly changed stock count -> record exact delta against TRUE ledgerNet (never stale oldStock!)
      if (Math.abs(diff) > 0.0001) {
        const virmanType = diff > 0 ? 'in' : 'out';
        const virmanQty = Math.abs(diff);
        const virmanDesc = `Manuel Stok Revizyonu (Önceki: ${exactLedgerNet} → Yeni: ${targetStock} ${unitLabel})`;
        await pool.query(`
          INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, currency, created_at)
          VALUES ($1, $2, $3, $4, 'manual_adjustment', $5, $6, $7, CURRENT_TIMESTAMP)
        `, [prod.store_id, prod.id, virmanType, virmanQty, virmanDesc, baseUnitPrice, baseCurrency]);
      }
      if (Math.abs(currentStock - targetStock) > 0.0001) {
        await pool.query(
          "UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
          [targetStock, prod.id]
        );
      }
      await reconcileProductDefaultLocation(pool, prod.store_id, Number(prod.id)).catch(() => {});
      invalidateStoreProductsCache(prod.store_id);
    } else if (totalMovCount > 0) {
      // Real movements exist -> NEVER silently clamp to 0; keep products.stock_quantity strictly equal to SUM(in) - SUM(out)
      const trueStock = exactLedgerNet;
      if (Math.abs(currentStock - trueStock) > 0.0001) {
        await pool.query(
          "UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
          [trueStock, prod.id]
        );
        await reconcileProductDefaultLocation(pool, prod.store_id, Number(prod.id)).catch(() => {});
        invalidateStoreProductsCache(prod.store_id);
      }
    }
  } catch (err) {
    console.error("ensureProductMovements error for product", productId, err);
  }
}

/**
 * Deterministic Single-Source-of-Truth stock recalculation from stock_movements.
 * Guarantees products.stock_quantity === ROUND(SUM(in) - SUM(out), 4) whenever
 * ledger rows exist, with ZERO silent 0-clamping split-brain between Product List and Statement.
 */
export async function recalculateProductStockFromLedger(
  clientOrPool: any,
  storeId: number,
  productId: number
): Promise<number | null> {
  if (!productId || productId <= 0) return null;
  try {
    const res = await clientOrPool.query(
      `SELECT COUNT(*) AS cnt,
              ROUND(COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0)::numeric, 4) AS net
       FROM stock_movements
       WHERE product_id = $1`,
      [productId]
    );
    const cnt = parseInt(res.rows[0]?.cnt || '0', 10);
    if (cnt > 0) {
      const trueStock = Math.round(Number(res.rows[0]?.net || 0) * 10000) / 10000;
      await clientOrPool.query(
        "UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND store_id = $3",
        [trueStock, productId, storeId]
      );
      await reconcileProductDefaultLocation(clientOrPool, storeId, productId).catch(() => {});
      return trueStock;
    }
    return null;
  } catch (err) {
    console.error("[recalculateProductStockFromLedger] Error:", err);
    return null;
  }
}

/**
 * Read-only stock integrity audit across one store or all stores.
 * Reports exact counts of list-vs-ledger mismatches, orphan reversals, purchase sale_id pollution, and negative balances.
 */
export async function auditStoreStockIntegrity(storeId?: number) {
  const storeFilter = storeId ? "AND p.store_id = $1" : "";
  const movStoreFilter = storeId ? "AND sm.store_id = $1" : "";
  const params = storeId ? [storeId] : [];

  const [mismatchRes, orphanRevRes, pollutedPurchaseRes, negativeRes] = await Promise.all([
    pool.query(
      `WITH ledger AS (
         SELECT product_id,
                COUNT(*)::int AS mov_count,
                ROUND(COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0)::numeric, 4) AS ledger_net
         FROM stock_movements
         WHERE product_id IS NOT NULL AND product_id > 0
         GROUP BY product_id
       )
       SELECT p.id, p.store_id, p.name, p.barcode,
              COALESCE(p.stock_quantity, 0)::numeric AS product_stock,
              l.ledger_net,
              l.mov_count
       FROM products p
       JOIN ledger l ON l.product_id = p.id
       WHERE ABS(COALESCE(p.stock_quantity, 0)::numeric - l.ledger_net) > 0.0001
       ${storeFilter}
       ORDER BY p.id ASC`,
      params
    ),
    pool.query(
      `SELECT sm.id, sm.store_id, sm.product_id, sm.type, sm.quantity, sm.reference_movement_id, sm.description
       FROM stock_movements sm
       WHERE sm.product_id IS NOT NULL AND sm.product_id > 0
         ${movStoreFilter}
         AND (
           (sm.reference_movement_id IS NOT NULL AND NOT EXISTS (
             SELECT 1 FROM stock_movements ref
             WHERE ref.id = sm.reference_movement_id AND ref.product_id = sm.product_id
           ))
           OR (
             sm.reference_movement_id IS NULL
             AND COALESCE(sm.description, '') ~* '\\(Ref\\s*#[0-9]+'
             AND NOT EXISTS (
               SELECT 1 FROM stock_movements ref
               WHERE ref.product_id = sm.product_id
                 AND ref.id = (substring(sm.description FROM '\\(Ref\\s*#([0-9]+)'))::int
             )
           )
         )`,
      params
    ),
    pool.query(
      `SELECT sm.id, sm.store_id, sm.product_id, sm.invoice_id, sm.sale_id, sm.description
       FROM stock_movements sm
       WHERE sm.sale_id IS NOT NULL
         AND (sm.source = 'purchase_invoice' OR sm.invoice_type = 'purchase')
         ${movStoreFilter}`,
      params
    ),
    pool.query(
      `WITH ledger AS (
         SELECT product_id,
                ROUND(COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0)::numeric, 4) AS ledger_net
         FROM stock_movements
         WHERE product_id IS NOT NULL AND product_id > 0
         GROUP BY product_id
       )
       SELECT p.id, p.store_id, p.name, p.barcode,
              COALESCE(p.stock_quantity, 0)::numeric AS product_stock,
              l.ledger_net
       FROM products p
       JOIN ledger l ON l.product_id = p.id
       WHERE l.ledger_net < -0.0001
       ${storeFilter}
       ORDER BY l.ledger_net ASC, p.id ASC`,
      params
    )
  ]);

  return {
    mismatchCount: mismatchRes.rows.length,
    orphanReversalCount: orphanRevRes.rows.length,
    pollutedPurchaseCount: pollutedPurchaseRes.rows.length,
    negativeStockCount: negativeRes.rows.length,
    mismatches: mismatchRes.rows.slice(0, 100),
    orphanReversals: orphanRevRes.rows.slice(0, 100),
    pollutedPurchases: pollutedPurchaseRes.rows.slice(0, 100),
    negativeStocks: negativeRes.rows.slice(0, 100)
  };
}

/**
 * Deterministic, idempotent stock integrity reconciler across one store or all stores.
 * Removes orphan reversals, strips polluted purchase sale_ids, cleans phantom/duplicate/cancelled rows,
 * and guarantees products.stock_quantity === ROUND(SUM(in) - SUM(out), 4) for every product with movements.
 */
export async function reconcileStoreStockIntegrity(storeId?: number) {
  const movFilter = storeId ? "AND sm.store_id = $1" : "";
  const prodFilter = storeId ? "AND p.store_id = $1" : "";
  const params = storeId ? [storeId] : [];

  // 1. Delete all orphan reversal movements first (cannot ever be valid without their referenced entry)
  const orphanDel = await pool.query(
    `DELETE FROM stock_movements sm
     WHERE sm.product_id IS NOT NULL AND sm.product_id > 0
       ${movFilter}
       AND (
         (sm.reference_movement_id IS NOT NULL AND NOT EXISTS (
           SELECT 1 FROM stock_movements ref
           WHERE ref.id = sm.reference_movement_id AND ref.product_id = sm.product_id
         ))
         OR (
           sm.reference_movement_id IS NULL
           AND COALESCE(sm.description, '') ~* '\\(Ref\\s*#[0-9]+'
           AND NOT EXISTS (
             SELECT 1 FROM stock_movements ref
             WHERE ref.product_id = sm.product_id
               AND ref.id = (substring(sm.description FROM '\\(Ref\\s*#([0-9]+)'))::int
           )
         )
       )
     RETURNING sm.product_id, sm.store_id`,
    params
  );

  // 2. Strip sale_id erroneously attached to purchase_invoice movements
  const purchaseClean = await pool.query(
    `UPDATE stock_movements sm
     SET sale_id = NULL
     WHERE sm.sale_id IS NOT NULL
       AND (sm.source = 'purchase_invoice' OR sm.invoice_type = 'purchase')
       ${movFilter}`,
    params
  );

  // 3. Identify products needing full movement-level cleanup (phantoms, duplicates, cancelled sales)
  const poisonedRes = await pool.query(
    `SELECT DISTINCT sm.product_id, sm.store_id
     FROM stock_movements sm
     WHERE sm.product_id IS NOT NULL
       AND sm.product_id > 0
       ${movFilter}
       AND (
         (sm.source = 'manual_adjustment' AND sm.description LIKE 'Stok Hareket Virmanı: Sayım / Envanter Revizyonu%')
         OR COALESCE(sm.description, '') ILIKE '%Envanter Stok Senkronizasyonu%'
         OR COALESCE(sm.description, '') ILIKE '%Envanter Stok Mutabakatı%'
         OR COALESCE(sm.description, '') ILIKE 'Stok Miktarı Güncellendi (Manuel%'
         OR (sm.source IN ('web_sale', 'web') AND sm.sale_id IS NULL)
       )
     UNION
     SELECT DISTINCT sm.product_id, sm.store_id
     FROM stock_movements sm
     LEFT JOIN sales_invoices si ON sm.invoice_id = si.id AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice')
     WHERE sm.product_id IS NOT NULL
       AND sm.product_id > 0
       AND sm.type = 'out'
       ${movFilter}
       AND COALESCE(sm.sale_id, si.sale_id) IS NOT NULL
     GROUP BY sm.product_id, sm.store_id, COALESCE(sm.sale_id, si.sale_id)
     HAVING COUNT(*) > 1
     UNION
     SELECT DISTINCT sm.product_id, sm.store_id
     FROM stock_movements sm
     JOIN sales s ON (
       sm.sale_id = s.id
       OR (
         sm.sale_id IS NULL
         AND sm.store_id = s.store_id
         AND sm.source IN ('web_sale', 'web', 'sale', 'pos', 'pos_sale', 'sales_invoice')
         AND sm.description ~* ('#' || s.id::text || '([^0-9]|$)')
       )
     )
     WHERE sm.product_id IS NOT NULL
       AND sm.product_id > 0
       AND sm.type = 'out'
       AND COALESCE(sm.source, '') <> 'purchase_invoice'
       AND COALESCE(sm.invoice_type, '') <> 'purchase'
       ${movFilter}
       AND LOWER(COALESCE(s.status, '')) IN ('cancelled', 'iptal', 'canceled', 'payment_failed', 'checkout_initiated')`,
    params
  );

  const repairedProductIds = new Set<number>();
  for (const row of poisonedRes.rows) {
    const pid = Number(row.product_id);
    const sid = Number(row.store_id);
    if (pid > 0 && sid > 0 && !repairedProductIds.has(pid)) {
      repairedProductIds.add(pid);
      await ensureProductMovements(pid, sid);
    }
  }

  // 4. Bulk deterministic sync: guarantee products.stock_quantity === ROUND(SUM(in) - SUM(out), 4) for EVERY product with movements
  const bulkSyncRes = await pool.query(
    `WITH ledger AS (
       SELECT product_id,
              ROUND(COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0)::numeric, 4) AS ledger_net
       FROM stock_movements
       WHERE product_id IS NOT NULL AND product_id > 0
       GROUP BY product_id
     )
     UPDATE products p
     SET stock_quantity = l.ledger_net,
         updated_at = CURRENT_TIMESTAMP
     FROM ledger l
     WHERE p.id = l.product_id
       ${prodFilter}
       AND ABS(COALESCE(p.stock_quantity, 0)::numeric - l.ledger_net) > 0.0001
     RETURNING p.id, p.store_id`,
    params
  );

  const affectedStores = new Set<number>();
  for (const r of orphanDel.rows) if (r.store_id) affectedStores.add(Number(r.store_id));
  for (const r of bulkSyncRes.rows) if (r.store_id) affectedStores.add(Number(r.store_id));
  if (storeId) affectedStores.add(storeId);
  for (const sid of affectedStores) {
    invalidateStoreProductsCache(sid);
  }

  return {
    deletedOrphanReversals: orphanDel.rowCount || 0,
    cleanedPurchaseSaleIds: purchaseClean.rowCount || 0,
    repairedProducts: repairedProductIds.size,
    bulkSyncedProducts: bulkSyncRes.rowCount || 0
  };
}
