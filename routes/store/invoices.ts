import express from "express";
import { pool, addStockMovement } from "../../models/db";
import { getAuthorizedStoreId } from "../../middleware/auth";
import { getEInvoiceService } from "../einvoice";
import { getTurkishSearchSnippet, normalizeTurkishParam } from "./utils";
import {
  findMatchingProduct, findOrCreateProductForInvoiceItem, deduplicateInitialStockOnInvoiceMatch,
  transferAndCleanupInvoiceGeneratedProduct, saveSupplierMapping, sanitizeInvoiceItemCodes,
  isValidStandardBarcode, resolveExpenseClassification, revertInvoiceStockAndProducts,
  cleanupOrphanInvoiceAutoProducts,
  detectExpenseCategory, generateTempBarcode, hasProductMatchConflict, invalidateStoreProductsCache,
  extractModelTokens, isShopLPStore, isNonStockFeeOrServiceItem, DEFAULT_EXPENSE_CENTERS,
  matchCustomExpenseCenter, mapExpenseToTreasuryCategory, parseOfficialInvoiceLines,
  isInformationalExcludedInvoiceLine
} from "./invoiceMatching";
import { mergeProducts, recalculateProductStockFromLedger } from "./products";
import { recalculateProductReservedStock, syncProductStockToMarketplaces } from "../../src/services/marketplaceSync";
import { recordInboundToStore, reconcileProductDefaultLocation } from "../../src/services/backend/warehouseService";
import { resolveEffectiveTaxInclusive } from "../../src/utils/invoiceTaxGuard";
import { formatTurkeyDateYMD, formatTurkeyTimeHMS } from "../../src/utils/turkeyTime";
import {
  ensureTreasurySchema,
  isTermOrUnpaidMethod,
  isCancelledOrDraftStatus,
  isSettlementPaid,
  syncPurchaseInvoiceTreasury,
  syncSalesInvoiceTreasury,
  deletePortfolioTxForSource,
  deleteCheckNoteForSource,
  healInvoicePaymentTransactions
} from "./treasurySync";

const router = express.Router();

let invoiceQueryColumnsReadyPromise: Promise<void> | null = null;

export function ensureInvoiceQueryColumns(): Promise<void> {
  if (!invoiceQueryColumnsReadyPromise) {
    invoiceQueryColumnsReadyPromise = (async () => {
      await pool.query(`
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_name TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS company_title TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_district TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_city TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_country TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_email TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS tax_number TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS tax_office TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS address TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS payment_currency TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(15, 2);
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS payment_exchange_rate DECIMAL(15, 6);
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS return_invoice_number TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS return_invoice_date DATE;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS gi_exemption_reason_text TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS due_date DATE;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS due_days INTEGER DEFAULT 0;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS late_interest_rate DECIMAL(5, 2) DEFAULT 0;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_name TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_surname TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_vkn TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_plate_number TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_trailer_plate TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_actual_date DATE;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_actual_time TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_prefix TEXT DEFAULT 'IRS';
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_is_cargo_shipment BOOLEAN DEFAULT FALSE;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_carrier_name TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_tracking_number TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_delivery_term TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_transport_mode TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS financial_account_id INTEGER;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS financial_account_name TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS check_note_no TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS check_due_date DATE;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS check_instrument_type TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS check_bank_name TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_channel TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_status TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_sent_at TIMESTAMP;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_error TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_attempts INTEGER DEFAULT 0;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS marketplace_invoice_url TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS cached_invoice_pdf_base64 TEXT;
        ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS cached_invoice_html TEXT;

        ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS variant_id VARCHAR(255);
        ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS variant_name VARCHAR(255);
        ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS product_code VARCHAR(255);
        ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS unit_code TEXT DEFAULT 'Adet';

        ALTER TABLE sales ADD COLUMN IF NOT EXISTS company_id INT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_district TEXT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_city TEXT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_country TEXT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS base_currency TEXT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS original_total DECIMAL(15, 2);
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS payment_currency TEXT;
        ALTER TABLE sales ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(15, 2);

        ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS original_unit_price DECIMAL(15, 4);
        ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS original_total_price DECIMAL(15, 4);
        ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS original_currency TEXT;

        ALTER TABLE customers ADD COLUMN IF NOT EXISTS district TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS city TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS country TEXT;

        ALTER TABLE companies ADD COLUMN IF NOT EXISTS district TEXT;
        ALTER TABLE companies ADD COLUMN IF NOT EXISTS city TEXT;
        ALTER TABLE companies ADD COLUMN IF NOT EXISTS country TEXT;
        ALTER TABLE companies ADD COLUMN IF NOT EXISTS due_days INTEGER DEFAULT 0;
        ALTER TABLE companies ADD COLUMN IF NOT EXISTS late_interest_rate DECIMAL(5, 2) DEFAULT 0;

        ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS operator_revised BOOLEAN DEFAULT FALSE;
        ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS is_excluded BOOLEAN DEFAULT FALSE;

        DO $$
        BEGIN
          IF to_regclass('public.e_waybills') IS NOT NULL THEN
            ALTER TABLE e_waybills ADD COLUMN IF NOT EXISTS delivery_term TEXT;
            ALTER TABLE e_waybills ADD COLUMN IF NOT EXISTS transport_mode TEXT;
            ALTER TABLE e_waybills ADD COLUMN IF NOT EXISTS carrier_name TEXT;
            ALTER TABLE e_waybills ADD COLUMN IF NOT EXISTS tracking_number TEXT;
            ALTER TABLE e_waybills ADD COLUMN IF NOT EXISTS is_cargo_shipment BOOLEAN DEFAULT FALSE;
          END IF;
        END $$;
      `);
    })().catch((err) => {
      console.error("[ensureInvoiceQueryColumns] schema self-heal error:", err?.message || err);
      invoiceQueryColumnsReadyPromise = null;
      throw err;
    });
  }
  return invoiceQueryColumnsReadyPromise;
}

export async function initPurchaseInvoiceSchema() {
  try {
    await ensureInvoiceQueryColumns();
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS variant_id VARCHAR(255);`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS variant_name VARCHAR(255);`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS product_code VARCHAR(255);`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS suggested_product_id INT;`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS match_status VARCHAR(32);`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS match_note TEXT;`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS reserved_quantity NUMERIC DEFAULT 0;`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS reserved_for TEXT;`);
    await pool.query(`ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS is_excluded BOOLEAN DEFAULT FALSE;`);
    await pool.query(`ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS operator_status VARCHAR(32) DEFAULT 'completed';`);
    await pool.query(`ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS operator_processed_at TIMESTAMP;`);
    await pool.query(`ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS suggested_is_expense BOOLEAN;`);
    await pool.query(`ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS operator_revised BOOLEAN DEFAULT FALSE;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS reserved_stock NUMERIC DEFAULT 0;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS reserved_details JSONB DEFAULT '[]'::jsonb;`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS store_expense_centers (
        id SERIAL PRIMARY KEY,
        store_id INT NOT NULL,
        key VARCHAR(100) NOT NULL,
        name VARCHAR(255) NOT NULL,
        keywords TEXT,
        linked_category VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await pool.query(`ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS keywords TEXT;`);
    await pool.query(`ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS linked_category VARCHAR(100);`);
    await pool.query(`ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`);
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_store_expense_centers_store_key
      ON store_expense_centers (store_id, key);
    `);
    await pool.query(`
      UPDATE purchase_invoices
      SET operator_status = 'completed'
      WHERE operator_status IS NULL;
    `);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS product_code VARCHAR(255);`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(255);`);
    await pool.query(`ALTER TABLE supplier_product_mappings ADD COLUMN IF NOT EXISTS supplier_product_code VARCHAR(255);`);
    await pool.query(`
      UPDATE sales_invoices
      SET invoice_number = document_number
      WHERE (invoice_number IS NULL OR TRIM(invoice_number) = '')
        AND document_number IS NOT NULL AND TRIM(document_number) != '';
    `);
    await pool.query(`
      UPDATE purchase_invoices
      SET invoice_number = document_number
      WHERE (invoice_number IS NULL OR TRIM(invoice_number) = '')
        AND document_number IS NOT NULL AND TRIM(document_number) != '';
    `);

    // 0. Clean up premature unpaid WEB- invoices / stock_movements left behind by incomplete online gateway (3DS) attempts
    try {
      const staleRes = await pool.query(`
        SELECT si.id AS invoice_id, si.sale_id, si.store_id
        FROM sales_invoices si
        JOIN sales s ON si.sale_id = s.id
        WHERE si.invoice_number LIKE 'WEB-%'
          AND (si.ettn IS NULL OR TRIM(si.ettn) = '')
          AND s.status IN ('checkout_initiated', 'payment_failed')
          AND LOWER(COALESCE(s.payment_method, '')) IN ('credit_card', 'iyzico', 'paypal', 'payoneer')
      `);
      if (staleRes.rows.length > 0) {
        const staleInvIds = staleRes.rows.map((r: any) => Number(r.invoice_id)).filter(Boolean);
        const staleSaleIds = staleRes.rows.map((r: any) => Number(r.sale_id)).filter(Boolean);
        const affectedProdsRes = await pool.query(
          `SELECT DISTINCT product_id, store_id FROM stock_movements
           WHERE product_id IS NOT NULL AND product_id > 0
             AND (invoice_id = ANY($1) OR sale_id = ANY($2))`,
          [staleInvIds, staleSaleIds]
        );
        await pool.query(`DELETE FROM stock_movements WHERE invoice_id = ANY($1) OR sale_id = ANY($2)`, [staleInvIds, staleSaleIds]);
        await pool.query(`DELETE FROM current_account_transactions WHERE sales_invoice_id = ANY($1) OR sale_id = ANY($2)`, [staleInvIds, staleSaleIds]);
        await pool.query(`DELETE FROM sales_invoice_items WHERE sales_invoice_id = ANY($1)`, [staleInvIds]);
        await pool.query(`DELETE FROM sales_invoices WHERE id = ANY($1)`, [staleInvIds]);
        await pool.query(`UPDATE sales SET company_id = NULL WHERE id = ANY($1)`, [staleSaleIds]);
        for (const pr of affectedProdsRes.rows) {
          await pool.query(
            `UPDATE products p
             SET stock_quantity = GREATEST(0, COALESCE((SELECT SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END) FROM stock_movements sm WHERE sm.product_id = p.id), 0))
             WHERE p.id = $1 AND p.store_id = $2`,
            [Number(pr.product_id), Number(pr.store_id)]
          );
        }
        console.log(`[StartupCleanup] Cleaned ${staleInvIds.length} premature unpaid WEB invoice(s) & restored stock ledger.`);
      }
    } catch (cleanupErr) {
      console.warn("[StartupCleanup] Premature WEB invoice cleanup warning:", (cleanupErr as any)?.message || cleanupErr);
    }
  } catch (e) {
    console.error("Failed to alter purchase_invoice_items / sales_invoices table columns:", e);
  }

  try {
    // 1. Auto-repair sales_invoice_items missing product_id where barcode, code or exact name exists
    await pool.query(`
      UPDATE sales_invoice_items sii
      SET product_id = p.id
      FROM sales_invoices si, products p
      WHERE sii.sales_invoice_id = si.id
        AND p.store_id = si.store_id
        AND (sii.product_id IS NULL OR sii.product_id = 0)
        AND (
          (p.barcode = sii.barcode AND sii.barcode IS NOT NULL AND sii.barcode != '')
          OR (p.product_code IS NOT NULL AND p.product_code != '' AND (p.product_code = sii.product_code OR p.product_code = sii.barcode))
          OR (p.sku IS NOT NULL AND p.sku != '' AND (p.sku = sii.product_code OR p.sku = sii.barcode))
          OR (LOWER(TRIM(p.name)) = LOWER(TRIM(sii.product_name)) AND LENGTH(TRIM(p.name)) >= 3)
        )
    `);

    // 2. Self-Healing 5-Gate Product Matching & Stock Reconciliation for purchase_invoice_items
    // a) Unlink & heal any existing purchase_invoice_items that violate the 5-Gate Conflict Veto (e.g. Kingston matched to TwinMOS)
    // b) Match any unmatched purchase_invoice_items using the 5-Gate findMatchingProduct engine
    try {
      const piiCheckRes = await pool.query(`
        SELECT pii.id, pii.purchase_invoice_id, pi.store_id, pi.invoice_number, pi.document_number, pi.supplier_name, pi.tax_number, pi.currency, pi.invoice_date, pi.created_at,
               pii.product_name, pii.barcode, pii.product_code, pii.product_id, pii.quantity, pii.system_quantity, pii.unit_price,
               p.name as cur_prod_name, p.barcode as cur_prod_barcode, COALESCE(p.product_code, p.sku, '') as cur_prod_code, p.brand as cur_prod_brand
        FROM purchase_invoice_items pii
        JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
        LEFT JOIN products p ON pii.product_id = p.id
        WHERE COALESCE(pi.is_expense, FALSE) = FALSE
          AND COALESCE(pi.operator_status, 'completed') = 'completed'
        ORDER BY pii.id ASC
      `);

      // Also clean up any poisoned supplier_product_mappings that violate 5-Gate Conflict Veto
      const spmRes = await pool.query(`
        SELECT spm.id, spm.supplier_product_name, p.name as prod_name, p.brand as prod_brand
        FROM supplier_product_mappings spm
        JOIN products p ON spm.product_id = p.id
      `);
      for (const spm of spmRes.rows) {
        if (hasProductMatchConflict(spm.supplier_product_name, spm.prod_name, { productBrand: spm.prod_brand })) {
          await pool.query("DELETE FROM supplier_product_mappings WHERE id = $1", [spm.id]);
          console.log(`[5-Gate Veto] Deleted poisoned supplier mapping #${spm.id}: "${spm.supplier_product_name}" != "${spm.prod_name}"`);
        }
      }
      invalidateStoreProductsCache();

      for (const item of piiCheckRes.rows) {
        const hasConflict = item.product_id
          ? hasProductMatchConflict(item.product_name, item.cur_prod_name, { productBrand: item.cur_prod_brand })
          : false;

        if (!hasConflict && item.product_id) {
          continue; // Validly matched, untouched
        }

        const qty = item.system_quantity != null ? Number(item.system_quantity) : Number(item.quantity || 1);
        const invNum = item.document_number || item.invoice_number || '';

        // If there was a false-positive match, revert the wrong product's stock & delete its wrong stock movement
        if (hasConflict && item.product_id) {
          console.log(`[5-Gate Self-Heal] Vetoing false match on Invoice #${invNum} Item #${item.id}: "${item.product_name}" was wrongly linked to #${item.product_id} "${item.cur_prod_name}"`);
          const delMov = await pool.query(
            `DELETE FROM stock_movements
             WHERE store_id = $1 AND product_id = $2
               AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
               AND (invoice_id = $3 OR invoice_number = $4 OR description LIKE $5)
             RETURNING quantity`,
            [item.store_id, item.product_id, item.purchase_invoice_id, invNum, `%${invNum}%`]
          );
          if (delMov.rows.length > 0 && qty > 0) {
            await pool.query(
              "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 AND store_id = $3",
              [qty, item.product_id, item.store_id]
            );
          }
        }

        // Now run the 5-Gate Matching Engine to find the true inventory product (if one exists)
        // Strip barcode/product_code if they were overwritten by the wrong product's barcode/code
        const cleanBarcode = hasConflict && item.barcode === item.cur_prod_barcode ? null : item.barcode;
        const cleanCode = hasConflict && item.product_code === item.cur_prod_code ? null : item.product_code;

        const match = await findMatchingProduct(pool, item.store_id, {
          supplierVkn: item.tax_number,
          productName: item.product_name,
          barcode: cleanBarcode,
          productCode: cleanCode
        });

        if (match) {
          await pool.query(
            "UPDATE purchase_invoice_items SET product_id = $1, barcode = COALESCE($2, $3), product_code = COALESCE($4, $5) WHERE id = $6",
            [match.productId, match.barcode, cleanBarcode, match.productCode, cleanCode, item.id]
          );

          if (item.tax_number && item.product_name) {
            await saveSupplierMapping(pool, item.store_id, item.tax_number, item.product_name, match.productId, match.productCode || cleanCode);
          }

          // Ensure stock movement and stock_quantity are credited to the matched product
          const movExists = await pool.query(
            `SELECT 1 FROM stock_movements
             WHERE store_id = $1 AND product_id = $2
               AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
               AND invoice_id = $3
             LIMIT 1`,
            [item.store_id, match.productId, item.purchase_invoice_id]
          );
          if (movExists.rows.length === 0 && qty > 0) {
            await pool.query(
              "UPDATE products SET stock_quantity = COALESCE(stock_quantity, 0) + $1::numeric, cost_price = CASE WHEN COALESCE($2::numeric, 0) > 0 THEN $2::numeric ELSE cost_price END, cost_currency = COALESCE($3, cost_currency) WHERE id = $4 AND store_id = $5",
              [Math.round(qty), Number(item.unit_price || 0), item.currency || 'TRY', match.productId, item.store_id]
            );
            await pool.query(
              `INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, created_at, invoice_id, invoice_type, invoice_number)
               VALUES ($1, $2, 'in', $3, 'purchase_invoice', $4, $5, $6, $7, $8, $9, 'purchase', $10)`,
              [
                item.store_id,
                match.productId,
                Math.round(qty),
                `Alış Faturası: ${invNum}`,
                Number(item.unit_price || 0),
                item.supplier_name || 'Tedarikçi',
                item.currency || 'TRY',
                item.invoice_date || item.created_at || new Date(),
                item.purchase_invoice_id,
                invNum
              ]
            );
          }
          console.log(`[5-Gate Self-Heal] Linked Invoice #${invNum} Item #${item.id} ("${item.product_name}") -> Product #${match.productId} ("${match.name}") [${match.matchType}]`);
        } else if (hasConflict) {
          // Restore clean unmatched state without corrupt barcode from the wrong product
          const extractedTokens = extractModelTokens(item.product_name);
          const restoredCode = cleanCode || (extractedTokens.length > 0 ? extractedTokens[0] : null);
          await pool.query(
            "UPDATE purchase_invoice_items SET product_id = NULL, barcode = $1, product_code = $2 WHERE id = $3",
            [cleanBarcode, restoredCode, item.id]
          );
          console.log(`[5-Gate Self-Heal] Unlinked Invoice #${invNum} Item #${item.id} ("${item.product_name}") to clean unmatched state (code: ${restoredCode || '-'})`);
        }
      }
    } catch (healErr) {
      console.error("[5-Gate Self-Heal] Error during purchase invoice item reconciliation:", healErr);
    }

    // 2.5 Auto-repair products table names where product name is HB code, barcode or code, using actual product names from purchase invoices
    await pool.query(`
      UPDATE products p
      SET name = pii.product_name,
          updated_at = CURRENT_TIMESTAMP
      FROM purchase_invoice_items pii, purchase_invoices pi
      WHERE pii.purchase_invoice_id = pi.id
        AND pi.store_id = p.store_id
        AND (pii.product_id = p.id OR (pii.barcode IS NOT NULL AND pii.barcode != '' AND pii.barcode = p.barcode))
        AND pii.product_name IS NOT NULL
        AND TRIM(pii.product_name) != ''
        AND LENGTH(TRIM(pii.product_name)) >= 3
        AND (
          p.name IS NULL 
          OR TRIM(p.name) = '' 
          OR p.name ~ '^\\d+$'
          OR p.name ILIKE 'HBCV%' 
          OR p.name ILIKE 'HBV%'
          OR p.name ILIKE 'TY-%'
          OR p.name ILIKE 'HB-%'
        )
        AND pii.product_name NOT ILIKE 'HBCV%'
        AND pii.product_name NOT ILIKE 'HBV%'
        AND NOT (pii.product_name ~ '^\\d+$');
    `);

    // 2.6 Clean up bad or orphaned stock movements with product_id 0 or NULL
    await pool.query("DELETE FROM stock_movements WHERE product_id IS NULL OR product_id = 0");


    // 4. Auto-repair existing products & purchase_invoice_items where non-standard barcode strings (e.g., TRU16977, letters, AUTO-) were placed in barcode
    const invalidProds = await pool.query(
      `SELECT id, store_id, barcode, product_code, sku FROM products 
       WHERE barcode IS NOT NULL AND barcode != '' 
         AND (barcode ~ '[^0-9]' OR LENGTH(barcode) < 8 OR LENGTH(barcode) > 14 OR barcode LIKE 'AUTO-%')`
    );
    for (const prod of invalidProds.rows) {
      const oldBarcode = prod.barcode ? prod.barcode.trim() : '';
      if (!oldBarcode) continue;
      
      const newProdCode = prod.product_code || prod.sku || (oldBarcode.startsWith("AUTO-") ? null : oldBarcode);
      // Generate temp 13-digit numeric barcode
      const timeStr = Date.now().toString().slice(-9);
      const randDigit = Math.floor(Math.random() * 10).toString();
      const tempBarcode = `200${timeStr}${randDigit}`;

      await pool.query(
        `UPDATE products 
         SET barcode = $1, 
             product_code = COALESCE(product_code, $2), 
             sku = COALESCE(sku, $2) 
         WHERE id = $3`,
        [tempBarcode, newProdCode, prod.id]
      );

      await pool.query(
        `UPDATE purchase_invoice_items 
         SET barcode = $1, 
             product_code = COALESCE(product_code, $2) 
         WHERE product_id = $3 OR barcode = $4`,
        [tempBarcode, newProdCode, prod.id, oldBarcode]
      );
    }

    // 4b. Auto-consolidate high-confidence duplicate products (temporary barcodes matching real inventory products)
    try {
      const dupQuery = await pool.query(`
        SELECT 
          t.id as source_id, t.store_id, t.name as source_name, t.barcode as source_barcode,
          r.id as target_id, r.name as target_name, r.barcode as target_barcode
        FROM products t
        JOIN products r ON t.store_id = r.store_id AND t.id != r.id
        WHERE (t.barcode LIKE '200%' OR t.barcode LIKE 'TEMP%')
          AND r.barcode NOT LIKE '200%' AND r.barcode NOT LIKE 'TEMP%'
          AND (
            (t.product_code IS NOT NULL AND t.product_code != '' AND (t.product_code = r.product_code OR t.product_code = r.sku))
            OR (t.sku IS NOT NULL AND t.sku != '' AND (t.sku = r.sku OR t.sku = r.product_code))
            OR (LOWER(TRIM(t.name)) = LOWER(TRIM(r.name)))
          )
        ORDER BY t.id ASC
      `);

      for (const pair of dupQuery.rows) {
        try {
          await mergeProducts(pool, pair.source_id, pair.target_id, pair.store_id);
          console.log(`[Auto-Consolidate] Merged duplicate product #${pair.source_id} (${pair.source_name}) -> #${pair.target_id} (${pair.target_name})`);
        } catch (mErr: any) {
          console.warn(`[Auto-Consolidate] Skipped #${pair.source_id}:`, mErr.message);
        }
      }
    } catch (dupErr) {
      console.error("Auto-consolidate duplicates error:", dupErr);
    }

    // 5. Auto-link missing company_id on purchase_invoices by tax_number or supplier_name
    await pool.query(`
      UPDATE purchase_invoices pi
      SET company_id = c.id
      FROM companies c
      WHERE pi.company_id IS NULL 
        AND pi.tax_number IS NOT NULL AND pi.tax_number != ''
        AND c.store_id = pi.store_id
        AND c.tax_number = pi.tax_number
    `);

    await pool.query(`
      UPDATE purchase_invoices pi
      SET company_id = c.id
      FROM companies c
      WHERE pi.company_id IS NULL 
        AND pi.supplier_name IS NOT NULL AND pi.supplier_name != ''
        AND c.store_id = pi.store_id
        AND LOWER(TRIM(c.title)) = LOWER(TRIM(pi.supplier_name))
    `);

    // 6. Auto-repair missing transactions in current_account_transactions & heal erroneous open-account payments
    await ensureTreasurySchema(pool);
    await healInvoicePaymentTransactions(pool);

    // a) Ensure credit transaction exists for all linked non-draft/non-cancelled purchase_invoices
    await pool.query(`
      INSERT INTO current_account_transactions 
        (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, transaction_date)
      SELECT 
        pi.store_id, 
        pi.company_id, 
        pi.id, 
        'credit', 
        COALESCE(NULLIF(pi.grand_total, 0), pi.total_amount, 0),
        COALESCE(pi.currency, 'TRY'),
        COALESCE(pi.exchange_rate, 1),
        'Alış Faturası: ' || COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number),
        COALESCE(pi.invoice_date::timestamp, pi.created_at)
      FROM purchase_invoices pi
      WHERE pi.company_id IS NOT NULL 
        AND COALESCE(NULLIF(pi.grand_total, 0), pi.total_amount, 0) > 0
        AND LOWER(TRIM(COALESCE(pi.status, ''))) NOT IN ('draft', 'taslak', 'cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
        AND NOT EXISTS (
          SELECT 1 FROM current_account_transactions cat
          WHERE cat.purchase_invoice_id = pi.id AND cat.type = 'credit'
        )
    `);

    // b) Ensure debt (payment) transaction exists ONLY for genuinely paid purchase invoices (never open-account/term/cancelled/draft)
    await pool.query(`
      INSERT INTO current_account_transactions 
        (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date)
      SELECT 
        pi.store_id, 
        pi.company_id, 
        pi.id, 
        'debt', 
        COALESCE(NULLIF(pi.grand_total, 0), pi.total_amount, 0),
        COALESCE(pi.currency, 'TRY'),
        COALESCE(pi.exchange_rate, 1),
        'Alış Faturası Ödemesi: ' || COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number) || CASE WHEN pi.payment_method IS NOT NULL THEN ' (' || pi.payment_method || ')' ELSE '' END,
        COALESCE(NULLIF(TRIM(pi.payment_method), ''), 'cash'),
        COALESCE(pi.invoice_date::timestamp, pi.created_at)
      FROM purchase_invoices pi
      WHERE pi.company_id IS NOT NULL 
        AND COALESCE(NULLIF(pi.grand_total, 0), pi.total_amount, 0) > 0
        AND LOWER(TRIM(COALESCE(pi.status, ''))) NOT IN ('draft', 'taslak', 'cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
        AND LOWER(TRIM(COALESCE(pi.payment_method, ''))) NOT IN ('term', 'open_account', 'open', 'unpaid', 'vadeli', 'acik_hesap', 'acik hesap', 'açık hesap', 'açık hesap-cari', 'cari')
        AND (
          LOWER(TRIM(COALESCE(pi.payment_status, ''))) IN ('paid', 'odendi', 'ödendi')
          OR COALESCE(TRIM(pi.payment_method), '') <> ''
        )
        AND NOT EXISTS (
          SELECT 1 FROM current_account_transactions cat
          WHERE cat.purchase_invoice_id = pi.id AND cat.type = 'debt'
        )
    `);

    // c) Auto-repair sales invoices missing company_id, sync titles from companies
    try {
      // 1. Re-link sales invoices by tax_number to real companies
      await pool.query(`
        UPDATE sales_invoices si
        SET company_id = c.id,
            company_title = c.title,
            customer_name = c.title
        FROM companies c
        WHERE c.store_id = si.store_id 
          AND c.tax_number = si.tax_number
          AND c.tax_number IS NOT NULL
          AND c.tax_number != ''
          AND c.tax_number != '11111111111'
          AND c.title != 'Bireysel Web Müşterisi'
          AND (si.company_id IS NULL OR si.company_title = 'Bireysel Web Müşterisi');
      `);

      // 2. Sync company_title and customer_name from existing valid company_id
      await pool.query(`
        UPDATE sales_invoices si
        SET company_title = c.title,
            customer_name = c.title
        FROM companies c
        WHERE si.company_id = c.id 
          AND c.title != 'Bireysel Web Müşterisi'
          AND (si.company_title IS NULL OR si.company_title = 'Bireysel Web Müşterisi' OR si.customer_name = 'Bireysel Web Müşterisi');
      `);

      // 3. For invoices and customers, sync full AD+SOYAD names
      await pool.query(`
        UPDATE customers
        SET full_name = TRIM(CONCAT_WS(' ', name, surname))
        WHERE surname IS NOT NULL AND surname != '' 
          AND (full_name IS NULL OR full_name = '' OR full_name = name);
      `);

      await pool.query(`
        UPDATE customers cust
        SET full_name = s.customer_name,
            surname = COALESCE(NULLIF(cust.surname, ''), SPLIT_PART(s.customer_name, ' ', 2))
        FROM sales s
        WHERE s.customer_id = cust.id
          AND s.customer_name LIKE '% %'
          AND (cust.full_name IS NULL OR cust.full_name NOT LIKE '% %' OR cust.full_name = 'Müşteri' OR cust.full_name = 'Bireysel Web Müşterisi');
      `);

      await pool.query(`
        UPDATE sales_invoices si
        SET customer_name = COALESCE(
              NULLIF(s.customer_name, ''),
              NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''),
              NULLIF(cust.full_name, ''),
              si.customer_name
            ),
            company_title = COALESCE(
              NULLIF(s.customer_name, ''),
              NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''),
              NULLIF(cust.full_name, ''),
              si.company_title
            )
        FROM sales s
        LEFT JOIN customers cust ON cust.id = s.customer_id
        WHERE si.sale_id = s.id
          AND (
            si.customer_name IS NULL 
            OR si.customer_name = 'Bireysel Web Müşterisi'
            OR si.customer_name = 'Müşteri'
            OR (si.customer_name NOT LIKE '% %' AND s.customer_name LIKE '% %')
          );
      `);

      await pool.query(`
        UPDATE sales_invoices si
        SET customer_name = COALESCE(
              NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''),
              NULLIF(cust.full_name, ''),
              si.customer_name
            ),
            company_title = COALESCE(
              NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''),
              NULLIF(cust.full_name, ''),
              si.company_title
            )
        FROM customers cust
        WHERE si.customer_id = cust.id
          AND (
            si.customer_name IS NULL 
            OR si.customer_name = 'Bireysel Web Müşterisi'
            OR si.customer_name = 'Müşteri'
            OR (si.customer_name NOT LIKE '% %' AND cust.surname IS NOT NULL AND cust.surname != '')
          );
      `);
    } catch (err) {
      console.error("Failed to sync sales invoices with companies:", err);
    }

      // c2) Self-heal multi-currency web orders & web invoices where notes have "Orijinal Sepet: X USD | Ödeme: Y TRY"
      // or where product/store tax_rate (e.g. %16) was overwritten with %20 or invoice currency was saved as TRY instead of USD
      try {
        const webInvRepairRes = await pool.query(`
          SELECT si.id as invoice_id, si.sale_id, si.store_id, si.company_id, si.customer_id,
                 si.currency as inv_currency, si.grand_total as inv_grand_total, si.total_amount as inv_matrah,
                 si.tax_amount as inv_tax, si.exchange_rate as inv_rate, si.is_tax_inclusive,
                 si.notes as inv_notes, si.status as inv_status,
                 s.currency as sale_currency, s.total_amount as sale_total, s.base_currency, s.original_total,
                 s.payment_currency, s.payment_amount, s.notes as sale_notes, s.status as sale_status,
                 s.customer_district as sale_district, s.customer_city as sale_city, s.customer_country as sale_country,
                 st.default_currency as store_default_currency, st.default_tax_rate as store_default_tax_rate,
                 st.branding as store_branding
          FROM sales_invoices si
          LEFT JOIN sales s ON s.id = si.sale_id
          LEFT JOIN stores st ON st.id = si.store_id
          WHERE si.sale_id IS NOT NULL
            AND (
              COALESCE(s.notes, '') ~* 'Orijinal Sepet:'
              OR COALESCE(si.notes, '') ~* 'Orijinal Sepet:'
              OR (s.base_currency IS NOT NULL AND s.payment_currency IS NOT NULL AND s.base_currency <> s.payment_currency)
              OR si.invoice_number LIKE 'WEB-%'
            )
        `);

        for (const row of webInvRepairRes.rows) {
          const combinedNotes = `${row.sale_notes || ''} | ${row.inv_notes || ''}`;
          const mOrig = combinedNotes.match(/Orijinal Sepet:\s*([0-9.,]+)\s*([A-Za-z]+)/i);
          const mPay = combinedNotes.match(/Ödeme:\s*([0-9.,]+)\s*([A-Za-z]+)/i);

          let baseCurr = (mOrig ? mOrig[2] : (row.base_currency || row.store_default_currency || row.inv_currency || 'TRY')).trim().toUpperCase();
          if (baseCurr === 'TL' || baseCurr === '₺') baseCurr = 'TRY';
          let baseTotal = mOrig ? (parseFloat(mOrig[1].replace(',', '.')) || 0) : Number(row.original_total || 0);

          let payCurr = (mPay ? mPay[2] : (row.payment_currency || row.sale_currency || row.inv_currency || baseCurr)).trim().toUpperCase();
          if (payCurr === 'TL' || payCurr === '₺') payCurr = 'TRY';
          let payTotal = mPay ? (parseFloat(mPay[1].replace(',', '.')) || 0) : Number(row.payment_amount || 0);
          if (!payTotal && payCurr === String(row.sale_currency || '').toUpperCase()) {
            payTotal = Number(row.sale_total || 0);
          }

          const brandingObj = typeof row.store_branding === 'string'
            ? (() => { try { return JSON.parse(row.store_branding); } catch { return {}; } })()
            : (row.store_branding || {});
          const storeDefaultTaxRate = row.store_default_tax_rate != null && row.store_default_tax_rate !== ''
            ? Number(row.store_default_tax_rate)
            : (brandingObj?.default_tax_rate != null && brandingObj?.default_tax_rate !== ''
              ? Number(brandingObj.default_tax_rate)
              : 20);
          const categoryTaxRules = Array.isArray(brandingObj?.category_tax_rules) ? brandingObj.category_tax_rules : [];

          // Fetch invoice items and linked sale items
          const invItemsRes = await pool.query(
            `SELECT sii.*, p.tax_rate as prod_tax_rate, p.category as prod_category, p.price as prod_price, p.currency as prod_currency
             FROM sales_invoice_items sii
             LEFT JOIN products p ON p.id = sii.product_id OR (sii.product_id IS NULL AND NULLIF(TRIM(sii.barcode), '') IS NOT NULL AND p.barcode = TRIM(sii.barcode) AND p.store_id = $2)
             WHERE sii.sales_invoice_id = $1
             ORDER BY sii.id ASC`,
            [row.invoice_id, row.store_id]
          );

          if (baseTotal <= 0 && invItemsRes.rows.length > 0) {
            let prodBaseSum = 0;
            let allMatchBase = true;
            for (const it of invItemsRes.rows) {
              const pCurr = String(it.prod_currency || baseCurr).trim().toUpperCase();
              if (Number(it.prod_price) > 0 && pCurr === baseCurr) {
                prodBaseSum += Number(it.prod_price) * (Number(it.quantity) || 1);
              } else {
                allMatchBase = false;
              }
            }
            if (allMatchBase && prodBaseSum > 0) baseTotal = Math.round(prodBaseSum * 100) / 100;
          }
          if (baseTotal <= 0) baseTotal = Number(row.inv_grand_total || row.sale_total || 0);
          if (payTotal <= 0) payTotal = baseTotal;

          const exactRate = (baseCurr !== 'TRY' && payCurr === 'TRY' && baseTotal > 0 && payTotal > 0)
            ? Number((payTotal / baseTotal).toFixed(4))
            : (Number(row.inv_rate) > 1 ? Number(row.inv_rate) : 1);

          // Repair sales row if currency or total_amount was stored in payment currency instead of baseCurrency
          if (row.sale_id && baseTotal > 0) {
            await pool.query(
              `UPDATE sales
               SET currency = $1,
                   total_amount = $2,
                   base_currency = $1,
                   original_total = $2,
                   payment_currency = $3,
                   payment_amount = $4,
                   exchange_rate = $5
               WHERE id = $6`,
              [baseCurr, baseTotal, payCurr, payTotal, exactRate, row.sale_id]
            );
          }

          // Recompute invoice items in baseCurr with authoritative product/store tax_rate
          if (invItemsRes.rows.length > 0 && baseTotal > 0) {
            const rawSumGross = invItemsRes.rows.reduce((s: number, it: any) => {
              const q = Number(it.quantity) || 1;
              if (Number(it.prod_price) > 0 && String(it.prod_currency || baseCurr).trim().toUpperCase() === baseCurr) {
                return s + Number(it.prod_price) * q;
              }
              return s + (Number(it.total_price || 0) + Number(it.tax_amount || 0));
            }, 0);
            const itemScale = (rawSumGross > 0 && Math.abs(rawSumGross - baseTotal) > 0.05) ? (baseTotal / rawSumGross) : 1;

            let newTotalMatrah = 0;
            let newTotalTax = 0;
            let newGrandTotal = 0;

            for (const it of invItemsRes.rows) {
              const q = Number(it.quantity) || 1;
              let resolvedRate: number | null = null;
              if (it.prod_tax_rate !== null && it.prod_tax_rate !== undefined && it.prod_tax_rate !== '') {
                resolvedRate = Number(it.prod_tax_rate);
              } else if (it.prod_category && categoryTaxRules.length > 0) {
                const matchedRule = categoryTaxRules.find((r: any) =>
                  String(r?.category || '').trim().toLowerCase() === String(it.prod_category || '').trim().toLowerCase()
                );
                if (matchedRule && matchedRule.rate !== undefined && matchedRule.rate !== null) {
                  resolvedRate = Number(matchedRule.rate);
                }
              }
              if (resolvedRate === null || isNaN(resolvedRate)) {
                const itemRate = Number(it.tax_rate);
                if (!isNaN(itemRate) && itemRate >= 0 && !(itemRate === 20 && storeDefaultTaxRate !== 20)) {
                  resolvedRate = itemRate;
                } else {
                  resolvedRate = storeDefaultTaxRate;
                }
              }
              const taxRate = (!isNaN(resolvedRate) && resolvedRate >= 0) ? resolvedRate : storeDefaultTaxRate;

              let lineGross = (Number(it.prod_price) > 0 && String(it.prod_currency || baseCurr).trim().toUpperCase() === baseCurr)
                ? Math.round(Number(it.prod_price) * q * itemScale * 100) / 100
                : Math.round((Number(it.total_price || 0) + Number(it.tax_amount || 0)) * itemScale * 100) / 100;

              const lineMatrah = taxRate > 0 ? (lineGross / (1 + taxRate / 100)) : lineGross;
              const lineTax = lineGross - lineMatrah;
              const unitNet = q > 0 ? (lineMatrah / q) : lineMatrah;

              newTotalMatrah += lineMatrah;
              newTotalTax += lineTax;
              newGrandTotal += lineGross;

              await pool.query(
                `UPDATE sales_invoice_items
                 SET unit_price = $1,
                     tax_rate = $2,
                     tax_amount = $3,
                     total_price = $4
                 WHERE id = $5`,
                [Math.round(unitNet * 10000) / 10000, taxRate, Math.round(lineTax * 100) / 100, Math.round(lineMatrah * 100) / 100, it.id]
              );

              if (row.sale_id) {
                await pool.query(
                  `UPDATE sale_items
                   SET unit_price = $1,
                       total_price = $2,
                       currency = $3,
                       tax_rate = $4,
                       tax_amount = $5,
                       original_unit_price = $1,
                       original_total_price = $2,
                       original_currency = $3
                   WHERE sale_id = $6 AND (product_id = $7 OR ($7 IS NULL AND product_name = $8))`,
                  [q > 0 ? lineGross / q : lineGross, lineGross, baseCurr, taxRate, Math.round(lineTax * 100) / 100, row.sale_id, it.product_id || null, it.product_name]
                );
              }
            }

            // Extract district, city, country from notes if missing
            const dMatch = combinedNotes.match(/İlçe:\s*([^|\n]+)/i);
            const cMatch = combinedNotes.match(/İl:\s*([^|\n]+)/i);
            const coMatch = combinedNotes.match(/Ülke:\s*([^|\n]+)/i);
            const resolvedDist = row.sale_district || (dMatch ? dMatch[1].trim() : null);
            const resolvedCity = row.sale_city || (cMatch ? cMatch[1].trim() : null);
            const resolvedCountry = row.sale_country || (coMatch ? coMatch[1].trim() : 'Türkiye');

            await pool.query(
              `UPDATE sales_invoices
               SET currency = $1,
                   total_amount = $2,
                   tax_amount = $3,
                   grand_total = $4,
                   exchange_rate = $5,
                   payment_currency = $6,
                   payment_amount = $7,
                   payment_exchange_rate = $5,
                   is_tax_inclusive = false,
                   customer_district = COALESCE(NULLIF(customer_district, ''), $8),
                   customer_city = COALESCE(NULLIF(customer_city, ''), $9),
                   customer_country = COALESCE(NULLIF(customer_country, ''), $10)
               WHERE id = $11`,
              [
                baseCurr,
                Math.round(newTotalMatrah * 100) / 100,
                Math.round(newTotalTax * 100) / 100,
                Math.round(newGrandTotal * 100) / 100,
                exactRate,
                payCurr,
                payTotal,
                resolvedDist,
                resolvedCity,
                resolvedCountry,
                row.invoice_id
              ]
            );

            // Also update existing current_account_transactions for this web order so they use exact TRY amount and exact USD cross_amount/cross_rate
            if (baseCurr !== payCurr && payTotal > 0 && newGrandTotal > 0) {
              await pool.query(
                `UPDATE current_account_transactions
                 SET amount = $1,
                     currency = $2,
                     exchange_rate = $3,
                     cross_currency = $4,
                     cross_amount = $5,
                     cross_rate = $3
                 WHERE sales_invoice_id = $6 OR ($7::int IS NOT NULL AND sale_id = $7)`,
                [payTotal, payCurr, exactRate, baseCurr, Math.round(newGrandTotal * 100) / 100, row.invoice_id, row.sale_id || null]
              );
            }
          }
        }

        // Clean up any lingering current_account_transactions and portfolio_transactions for cancelled sales, cancelled sales_invoices, or cancelled/rejected purchase_invoices
        await pool.query(`
          DELETE FROM current_account_transactions cat
          WHERE EXISTS (
            SELECT 1 FROM sales s
            WHERE s.id = cat.sale_id AND LOWER(TRIM(COALESCE(s.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated')
          )
          OR EXISTS (
            SELECT 1 FROM sales_invoices si
            LEFT JOIN sales s2 ON s2.id = si.sale_id
            WHERE si.id = cat.sales_invoice_id
              AND (
                LOWER(TRIM(COALESCE(si.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'iptal edildi')
                OR LOWER(TRIM(COALESCE(s2.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated')
              )
          )
          OR EXISTS (
            SELECT 1 FROM purchase_invoices pi
            WHERE pi.id = cat.purchase_invoice_id
              AND LOWER(TRIM(COALESCE(pi.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
          )
        `);
        await pool.query(`
          DELETE FROM portfolio_transactions pt
          WHERE (
            pt.source_type = 'sale'
            AND EXISTS (
              SELECT 1 FROM sales s
              WHERE s.id = pt.source_id AND LOWER(TRIM(COALESCE(s.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated')
            )
          )
          OR (
            pt.source_type = 'sales_invoice'
            AND EXISTS (
              SELECT 1 FROM sales_invoices si
              LEFT JOIN sales s2 ON s2.id = si.sale_id
              WHERE si.id = pt.source_id
                AND (
                  LOWER(TRIM(COALESCE(si.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'iptal edildi')
                  OR LOWER(TRIM(COALESCE(s2.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated')
                )
            )
          )
          OR (
            pt.source_type = 'purchase_invoice'
            AND EXISTS (
              SELECT 1 FROM purchase_invoices pi
              WHERE pi.id = pt.source_id
                AND LOWER(TRIM(COALESCE(pi.status, ''))) IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
            )
          )
        `);
      } catch (repairWebErr) {
        console.warn("[Self-Heal Web Multi-Currency Invoices Warning]:", repairWebErr);
      }

      // d) Ensure debt transaction exists for all linked non-draft/non-cancelled sales_invoices
      // For cross-currency web orders (e.g. USD invoice paid in TRY), record cari debt in payment_currency (TRY) with cross_currency = si.currency (USD)
      await pool.query(`
        INSERT INTO current_account_transactions 
          (store_id, company_id, sale_id, sales_invoice_id, type, amount, currency, exchange_rate, cross_currency, cross_amount, cross_rate, description, transaction_date)
        SELECT 
          si.store_id, 
          si.company_id, 
          si.sale_id,
          si.id, 
          'debt', 
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN si.payment_amount
            ELSE COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0)
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN si.payment_currency
            ELSE COALESCE(si.currency, 'TRY')
          END,
          COALESCE(NULLIF(si.exchange_rate, 0), 1),
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(si.currency, 'USD')
            ELSE NULL
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0)
            ELSE NULL
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(NULLIF(si.exchange_rate, 0), 1)
            ELSE NULL
          END,
          'Satış Faturası: ' || COALESCE(NULLIF(si.document_number, ''), si.invoice_number),
          COALESCE(si.invoice_date::timestamp, si.created_at)
        FROM sales_invoices si
        LEFT JOIN sales s ON s.id = si.sale_id
        WHERE si.company_id IS NOT NULL 
          AND COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0) > 0
          AND LOWER(TRIM(COALESCE(si.status, ''))) NOT IN ('draft', 'taslak', 'cancelled', 'canceled', 'iptal', 'iptal edildi')
          AND (s.id IS NULL OR LOWER(TRIM(COALESCE(s.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated'))
          AND NOT EXISTS (
            SELECT 1 FROM current_account_transactions cat
            WHERE (cat.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND cat.sale_id = si.sale_id)) AND cat.type = 'debt'
          )
      `);

      // e) Ensure credit (collection) transaction exists ONLY for paid non-draft/non-cancelled sales invoices
      // (For web bank_transfer orders, credit is only booked once bank_transfer_confirmed_at IS NOT NULL or sale status = 'completed')
      await pool.query(`
        INSERT INTO current_account_transactions 
          (store_id, company_id, sale_id, sales_invoice_id, type, amount, currency, exchange_rate, cross_currency, cross_amount, cross_rate, description, payment_method, transaction_date)
        SELECT 
          si.store_id, 
          si.company_id, 
          si.sale_id,
          si.id, 
          'credit', 
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN si.payment_amount
            ELSE COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0)
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN si.payment_currency
            ELSE COALESCE(si.currency, 'TRY')
          END,
          COALESCE(NULLIF(si.exchange_rate, 0), 1),
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(si.currency, 'USD')
            ELSE NULL
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0)
            ELSE NULL
          END,
          CASE
            WHEN si.sale_id IS NOT NULL AND COALESCE(NULLIF(si.payment_currency, ''), si.currency) <> COALESCE(si.currency, 'TRY') AND COALESCE(si.payment_amount, 0) > 0
              THEN COALESCE(NULLIF(si.exchange_rate, 0), 1)
            ELSE NULL
          END,
          'Satış Faturası Tahsilatı: ' || COALESCE(NULLIF(si.document_number, ''), si.invoice_number) || CASE WHEN si.payment_method IS NOT NULL THEN ' (' || si.payment_method || ')' ELSE '' END,
          COALESCE(NULLIF(TRIM(si.payment_method), ''), 'cash'),
          COALESCE(si.invoice_date::timestamp, si.created_at)
        FROM sales_invoices si
        LEFT JOIN sales s ON s.id = si.sale_id
        WHERE si.company_id IS NOT NULL 
          AND COALESCE(NULLIF(si.grand_total, 0), si.total_amount, 0) > 0
          AND LOWER(TRIM(COALESCE(si.status, ''))) NOT IN ('draft', 'taslak', 'cancelled', 'canceled', 'iptal', 'iptal edildi')
          AND (s.id IS NULL OR LOWER(TRIM(COALESCE(s.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated'))
          AND LOWER(TRIM(COALESCE(si.payment_method, ''))) NOT IN ('', 'term', 'open_account', 'open', 'unpaid', 'vadeli', 'acik_hesap', 'acik hesap', 'açık hesap', 'açık hesap-cari', 'cari')
          AND (
            si.sale_id IS NULL
            OR LOWER(TRIM(COALESCE(si.payment_method, ''))) NOT IN ('bank_transfer', 'havale', 'eft', 'transfer')
            OR s.bank_transfer_confirmed_at IS NOT NULL
            OR LOWER(TRIM(COALESCE(s.status, ''))) = 'completed'
          )
          AND NOT EXISTS (
            SELECT 1 FROM current_account_transactions cat
            WHERE (cat.sales_invoice_id = si.id OR (si.sale_id IS NOT NULL AND cat.sale_id = si.sale_id)) AND cat.type = 'credit'
          )
      `);

      // f) If there are sale_id current_account_transactions with type='credit' where no debt exists, create the corresponding debt!
      await pool.query(`
        INSERT INTO current_account_transactions 
          (store_id, company_id, sale_id, type, amount, currency, exchange_rate, description, transaction_date)
        SELECT 
          cat.store_id,
          cat.company_id,
          cat.sale_id,
          'debt',
          COALESCE(s.payment_amount, s.total_amount, cat.amount),
          COALESCE(s.payment_currency, s.currency, cat.currency, 'TRY'),
          COALESCE(s.exchange_rate, cat.exchange_rate, 1),
          'Satış #' || cat.sale_id,
          COALESCE(s.created_at, cat.transaction_date, NOW())
        FROM current_account_transactions cat
        LEFT JOIN sales s ON cat.sale_id = s.id
        WHERE cat.sale_id IS NOT NULL 
          AND cat.type = 'credit'
          AND (s.id IS NULL OR LOWER(TRIM(COALESCE(s.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'payment_failed', 'checkout_initiated'))
          AND NOT EXISTS (
            SELECT 1 FROM current_account_transactions debt_cat
            WHERE debt_cat.sale_id = cat.sale_id AND debt_cat.type = 'debt'
          )
      `);

      // g) Repair null store_id in current_account_transactions
      await pool.query(`
        UPDATE current_account_transactions cat
        SET store_id = c.store_id
        FROM companies c
        WHERE cat.company_id = c.id AND (cat.store_id IS NULL OR cat.store_id = 0)
      `);
      // NOTE: Per AGENTS.md Stock Ledger Constitution, startup migrations MUST NEVER auto-fabricate
      // 'initial_stock' ('Açılış Stok / Devir Kaydı') rows.
  } catch (e) {
    console.error("Failed to alter purchase_invoice_items schema / stock sync:", e);
  }
}

async function resolveProductInfo(clientOrPool: any, storeId: number, productId: any, barcode: any, productCode?: any, productName?: string | null) {
  let resolvedId = productId ? Number(productId) : null;
  let rawBarcode = barcode ? String(barcode).trim() : '';
  let rawCode = productCode ? String(productCode).trim() : '';

  if ((!resolvedId || isNaN(resolvedId))) {
    // 1. Try matching barcode or product_code by barcode (guarded by 5-Gate Conflict Veto)
    if (rawBarcode) {
      const pRes = await clientOrPool.query(
        "SELECT id, barcode, COALESCE(product_code, sku, '') as product_code, name, brand FROM products WHERE store_id = $1 AND (barcode = $2 OR product_code = $2 OR sku = $2) LIMIT 5",
        [storeId, rawBarcode]
      );
      for (const row of pRes.rows) {
        if (productName && hasProductMatchConflict(productName, row.name, { productBrand: row.brand })) continue;
        resolvedId = row.id;
        rawBarcode = row.barcode || rawBarcode;
        rawCode = row.product_code || rawCode;
        break;
      }
    }
    // 2. Try matching by productCode / SKU if still unresolved (guarded by 5-Gate Conflict Veto)
    if ((!resolvedId || isNaN(resolvedId)) && rawCode) {
      const pRes = await clientOrPool.query(
        "SELECT id, barcode, COALESCE(product_code, sku, '') as product_code, name, brand FROM products WHERE store_id = $1 AND (LOWER(product_code) = LOWER($2) OR LOWER(sku) = LOWER($2) OR barcode = $2) LIMIT 5",
        [storeId, rawCode]
      );
      for (const row of pRes.rows) {
        if (productName && hasProductMatchConflict(productName, row.name, { productBrand: row.brand })) continue;
        resolvedId = row.id;
        rawBarcode = row.barcode || rawBarcode;
        rawCode = row.product_code || rawCode;
        break;
      }
    }
  } else if (resolvedId && (!rawBarcode || !rawCode)) {
    const pRes = await clientOrPool.query(
      "SELECT barcode, COALESCE(product_code, sku, '') as product_code FROM products WHERE id = $1 LIMIT 1",
      [resolvedId]
    );
    if (pRes.rows.length > 0) {
      if (!rawBarcode) rawBarcode = pRes.rows[0].barcode || '';
      if (!rawCode) rawCode = pRes.rows[0].product_code || '';
    }
  }

  // Sanitize to prevent non-standard strings like "TRU16977" from becoming barcode
  const sanitized = sanitizeInvoiceItemCodes(rawBarcode, null, null, rawCode);

  return { 
    productId: resolvedId, 
    barcode: sanitized.barcode, 
    productCode: sanitized.productCode || rawCode || null 
  };
}

// --- Sales Invoices ---

router.get("/sales", async (req: any, res) => {
  try {
    await ensureInvoiceQueryColumns();
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const { startDate, endDate, status, search } = req.query;

    let query = `
       SELECT si.*, 
             COALESCE(NULLIF(TRIM(si.invoice_number), ''), NULLIF(TRIM(si.document_number), '')) as invoice_number,
             COALESCE(si.company_id, comp_match.id) as company_id,
             COALESCE(
               NULLIF(c.title, 'Bireysel Web Müşterisi'),
               NULLIF(comp_match.title, 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''), 'Amazon Müşterisi'), 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(NULLIF(cust.full_name, ''), 'Amazon Müşterisi'), 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(s.customer_name, ''), 'Amazon Müşterisi'),
               NULLIF(NULLIF(si.customer_name, ''), 'Amazon Müşterisi'),
               NULLIF(si.company_title, 'Bireysel Web Müşterisi'),
               NULLIF(s.customer_name, 'Amazon Müşterisi'),
               NULLIF(si.customer_name, 'Amazon Müşterisi'),
               'Müşteri'
             ) as company_title,
             COALESCE(
               NULLIF(c.title, 'Bireysel Web Müşterisi'),
               NULLIF(comp_match.title, 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''), 'Amazon Müşterisi'), 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(NULLIF(cust.full_name, ''), 'Amazon Müşterisi'), 'Bireysel Web Müşterisi'),
               NULLIF(NULLIF(s.customer_name, ''), 'Amazon Müşterisi'),
               NULLIF(NULLIF(si.customer_name, ''), 'Amazon Müşterisi'),
               NULLIF(si.company_title, 'Bireysel Web Müşterisi'),
               NULLIF(si.customer_name, 'Amazon Müşterisi'),
               'Müşteri'
             ) as customer_name,
             s.customer_name as sale_customer_name,
             s.status as sale_status,
             s.cancellation_reason as sale_cancellation_reason,
             s.notes as sale_notes,
             COALESCE(NULLIF(si.tax_number, ''), c.tax_number, comp_match.tax_number, cust.tc_id, cust.tax_number, '11111111111') as resolved_tax_number,
             COALESCE(NULLIF(si.tax_office, ''), c.tax_office, cust.tax_office) as tax_office,
             COALESCE(NULLIF(si.address, ''), NULLIF(s.customer_address, ''), c.address, cust.address) as address,
             COALESCE(NULLIF(si.customer_district, ''), NULLIF(s.customer_district, ''), NULLIF(c.district, ''), cust.district) as customer_district,
             COALESCE(NULLIF(si.customer_city, ''), NULLIF(s.customer_city, ''), NULLIF(c.city, ''), cust.city) as customer_city,
             COALESCE(NULLIF(si.customer_country, ''), NULLIF(s.customer_country, ''), NULLIF(c.country, ''), cust.country) as customer_country,
             COALESCE(NULLIF(si.payment_currency, ''), NULLIF(s.payment_currency, ''), si.currency) as payment_currency,
             COALESCE(si.payment_amount, s.payment_amount) as payment_amount,
             COALESCE(si.payment_exchange_rate, NULLIF(si.exchange_rate, 1), 1) as payment_exchange_rate,
             cust.address as customer_address,
             cust.phone as customer_phone,
             cust.email as customer_email,
             cust.tax_number as customer_tax_number,
             cust.tax_office as customer_tax_office,
             COALESCE(NULLIF(TRIM(si.waybill_driver_name), ''), NULLIF(TRIM(ew.driver_name), '')) as waybill_driver_name,
             COALESCE(NULLIF(TRIM(si.waybill_driver_surname), ''), NULLIF(TRIM(ew.driver_surname), '')) as waybill_driver_surname,
             COALESCE(NULLIF(TRIM(si.waybill_driver_vkn), ''), NULLIF(TRIM(ew.driver_vkn), '')) as waybill_driver_vkn,
             COALESCE(NULLIF(TRIM(si.waybill_plate_number), ''), NULLIF(TRIM(ew.plate_number), '')) as waybill_plate_number,
             COALESCE(NULLIF(TRIM(si.waybill_trailer_plate), ''), NULLIF(TRIM(ew.trailer_plate), '')) as waybill_trailer_plate,
             COALESCE(si.waybill_actual_date, ew.actual_date, ew.waybill_date) as waybill_actual_date,
             COALESCE(NULLIF(TRIM(si.waybill_actual_time), ''), NULLIF(TRIM(ew.actual_time), '')) as waybill_actual_time,
             COALESCE(NULLIF(TRIM(si.waybill_prefix), ''), NULLIF(TRIM(ew.prefix), ''), 'IRS') as waybill_prefix,
             COALESCE(si.waybill_is_cargo_shipment, ew.is_cargo_shipment, FALSE) as waybill_is_cargo_shipment,
             COALESCE(NULLIF(TRIM(si.waybill_carrier_name), ''), NULLIF(TRIM(ew.carrier_name), '')) as waybill_carrier_name,
             COALESCE(NULLIF(TRIM(si.waybill_tracking_number), ''), NULLIF(TRIM(ew.tracking_number), '')) as waybill_tracking_number,
             COALESCE(NULLIF(TRIM(si.waybill_delivery_term), ''), NULLIF(TRIM(ew.delivery_term), '')) as waybill_delivery_term,
             COALESCE(NULLIF(TRIM(si.waybill_transport_mode), ''), NULLIF(TRIM(ew.transport_mode), '')) as waybill_transport_mode,
             (
               SELECT COALESCE(json_agg(json_build_object(
                 'id', sii.id,
                 'product_id', sii.product_id,
                 'product_name', sii.product_name,
                 'barcode', sii.barcode,
                 'product_code', sii.product_code,
                 'variant_name', sii.variant_name,
                 'quantity', sii.quantity,
                 'unit_price', sii.unit_price,
                 'tax_rate', sii.tax_rate,
                 'tax_amount', sii.tax_amount,
                 'total_price', sii.total_price
               ) ORDER BY sii.id), '[]'::json)
               FROM sales_invoice_items sii 
               WHERE sii.sales_invoice_id = si.id
             ) as items
      FROM sales_invoices si 
      LEFT JOIN companies c ON si.company_id = c.id 
      LEFT JOIN customers cust ON si.customer_id = cust.id
      LEFT JOIN sales s ON si.sale_id = s.id
      LEFT JOIN LATERAL (
        SELECT ew_m.driver_name, ew_m.driver_surname, ew_m.driver_vkn, ew_m.plate_number, ew_m.trailer_plate,
               ew_m.actual_date, ew_m.waybill_date, ew_m.actual_time, ew_m.prefix, ew_m.is_cargo_shipment,
               ew_m.carrier_name, ew_m.tracking_number, ew_m.delivery_term, ew_m.transport_mode
        FROM e_waybills ew_m
        WHERE ew_m.store_id = si.store_id
          AND (
            ew_m.invoice_id = si.id
            OR (si.waybill_number IS NOT NULL AND TRIM(si.waybill_number) != '' AND ew_m.waybill_number = si.waybill_number)
          )
        ORDER BY ew_m.id DESC
        LIMIT 1
      ) ew ON true
      LEFT JOIN LATERAL (
        SELECT cm.id, cm.title, cm.tax_number
        FROM companies cm
        WHERE cm.store_id = si.store_id
          AND si.company_id IS NULL
          AND (
            (COALESCE(NULLIF(TRIM(si.tax_number), ''), NULLIF(TRIM(cust.tax_number), ''), NULLIF(TRIM(cust.tc_id), '')) IS NOT NULL
             AND COALESCE(NULLIF(TRIM(si.tax_number), ''), NULLIF(TRIM(cust.tax_number), ''), NULLIF(TRIM(cust.tc_id), '')) NOT IN ('11111111111', '2222222222')
             AND TRIM(cm.tax_number) = COALESCE(NULLIF(TRIM(si.tax_number), ''), NULLIF(TRIM(cust.tax_number), ''), NULLIF(TRIM(cust.tc_id), '')))
            OR (
              COALESCE(NULLIF(TRIM(si.company_title), ''), NULLIF(TRIM(si.customer_name), ''), NULLIF(TRIM(cust.full_name), '')) IS NOT NULL
              AND LOWER(TRIM(cm.title)) = LOWER(COALESCE(NULLIF(TRIM(si.company_title), ''), NULLIF(TRIM(si.customer_name), ''), NULLIF(TRIM(cust.full_name), '')))
            )
          )
        ORDER BY cm.id ASC
        LIMIT 1
      ) comp_match ON true
      WHERE si.store_id = $1
    `;
    const params: any[] = [storeId];

    if (startDate && (!search || search.trim() === '')) {
      params.push(startDate);
      query += ` AND (si.invoice_date::date >= $${params.length}::date OR (si.invoice_date::timestamptz AT TIME ZONE 'Europe/Istanbul')::date >= $${params.length}::date)`;
    }
    if (endDate && (!search || search.trim() === '')) {
      params.push(endDate);
      query += ` AND (si.invoice_date::date <= $${params.length}::date OR (si.invoice_date::timestamptz AT TIME ZONE 'Europe/Istanbul')::date <= $${params.length}::date)`;
    }
    if (status && status !== 'all') {
      params.push(status);
      query += ` AND si.status = $${params.length}`;
    }
    if (search && String(search).trim() !== '') {
      const searchTerms = String(search).split(/\s+/).filter(Boolean);
      searchTerms.forEach(rawTerm => {
        const term = rawTerm.replace(/^#+/, '') || rawTerm;
        const pLen = params.length + 1;
        query += ` AND (
          si.id::text LIKE $${pLen} OR
          ${getTurkishSearchSnippet('si.invoice_number', pLen)} OR 
          ${getTurkishSearchSnippet('si.document_number', pLen)} OR
          ${getTurkishSearchSnippet('si.return_invoice_number', pLen)} OR
          ${getTurkishSearchSnippet('si.ettn', pLen)} OR
          ${getTurkishSearchSnippet('si.notes', pLen)} OR
          ${getTurkishSearchSnippet('si.waybill_number', pLen)} OR
          ${getTurkishSearchSnippet('si.customer_name', pLen)} OR
          ${getTurkishSearchSnippet('si.company_title', pLen)} OR
          ${getTurkishSearchSnippet('si.tax_number', pLen)} OR
          ${getTurkishSearchSnippet('si.tax_office', pLen)} OR
          ${getTurkishSearchSnippet('si.address', pLen)} OR
          ${getTurkishSearchSnippet('si.customer_email', pLen)} OR
          ${getTurkishSearchSnippet('si.payment_method', pLen)} OR
          ${getTurkishSearchSnippet('si.status', pLen)} OR
          ${getTurkishSearchSnippet('si.integration_status', pLen)} OR
          ${getTurkishSearchSnippet('si.e_document_type', pLen)} OR
          ${getTurkishSearchSnippet('si.invoice_profile', pLen)} OR
          ${getTurkishSearchSnippet('si.invoice_type', pLen)} OR
          ${getTurkishSearchSnippet('si.gi_invoice_type', pLen)} OR
          ${getTurkishSearchSnippet('si.currency', pLen)} OR
          si.total_amount::text LIKE $${pLen} OR
          si.tax_amount::text LIKE $${pLen} OR
          si.grand_total::text LIKE $${pLen} OR
          TO_CHAR(si.invoice_date, 'DD.MM.YYYY') LIKE $${pLen} OR
          TO_CHAR(si.invoice_date, 'DD/MM/YYYY') LIKE $${pLen} OR
          TO_CHAR(si.invoice_date, 'DD/MM/YY') LIKE $${pLen} OR
          si.invoice_date::text LIKE $${pLen} OR
          ${getTurkishSearchSnippet('c.title', pLen)} OR
          ${getTurkishSearchSnippet('c.tax_number', pLen)} OR
          ${getTurkishSearchSnippet('c.tax_office', pLen)} OR
          ${getTurkishSearchSnippet('c.address', pLen)} OR
          ${getTurkishSearchSnippet('c.phone', pLen)} OR
          ${getTurkishSearchSnippet('c.email', pLen)} OR
          ${getTurkishSearchSnippet('comp_match.title', pLen)} OR
          ${getTurkishSearchSnippet('comp_match.tax_number', pLen)} OR
          ${getTurkishSearchSnippet('cust.full_name', pLen)} OR
          ${getTurkishSearchSnippet("CONCAT_WS(' ', cust.name, cust.surname)", pLen)} OR
          ${getTurkishSearchSnippet('cust.tax_number', pLen)} OR
          ${getTurkishSearchSnippet('cust.tc_id', pLen)} OR
          ${getTurkishSearchSnippet('cust.tax_office', pLen)} OR
          ${getTurkishSearchSnippet('cust.address', pLen)} OR
          ${getTurkishSearchSnippet('cust.city', pLen)} OR
          ${getTurkishSearchSnippet('cust.phone', pLen)} OR
          ${getTurkishSearchSnippet('cust.email', pLen)} OR
          ${getTurkishSearchSnippet('s.customer_name', pLen)} OR
          EXISTS (
            SELECT 1 FROM sales_invoice_items sub_sii 
            WHERE sub_sii.sales_invoice_id = si.id 
            AND (
              ${getTurkishSearchSnippet('sub_sii.product_name', pLen)} OR
              ${getTurkishSearchSnippet('sub_sii.barcode', pLen)} OR
              ${getTurkishSearchSnippet('sub_sii.product_code', pLen)} OR
              ${getTurkishSearchSnippet('sub_sii.variant_name', pLen)} OR
              sub_sii.unit_price::text LIKE $${pLen} OR
              sub_sii.total_price::text LIKE $${pLen}
            )
          )
        )`;
        params.push(normalizeTurkishParam(term));
      });
    }

    query += " ORDER BY si.invoice_date DESC, si.created_at DESC";

    const result = await pool.query(query, params);
    const leanRows = result.rows.map(({ cached_invoice_pdf_base64: _pdf, cached_invoice_html: _html, ...rest }: any) => rest);
    res.json(leanRows);
  } catch (e: any) {
    console.error("[GET /sales-invoices] Error:", e?.message || e);
    res.status(400).json({ error: e.message });
  }
});

router.get("/sales/:id", async (req: any, res) => {
  try {
    await ensureInvoiceQueryColumns();
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const isSuperAdmin = req.user?.role === "superadmin";
    const invoiceResult = await pool.query(
      `SELECT si.*, 
              c.title as company_title,
              c.tax_number as company_tax_number,
              c.tax_office as company_tax_office,
              c.address as company_address,
              c.district as company_district,
              c.city as company_city,
              c.country as company_country,
              c.email as company_email,
              COALESCE(
                NULLIF(NULLIF(TRIM(CONCAT_WS(' ', cust.name, cust.surname)), ''), 'Amazon Müşterisi'),
                NULLIF(NULLIF(TRIM(cust.full_name), ''), 'Amazon Müşterisi'),
                NULLIF(NULLIF(s.customer_name, ''), 'Amazon Müşterisi'),
                NULLIF(NULLIF(si.customer_name, ''), 'Amazon Müşterisi'),
                si.customer_name
              ) as customer_name,
              cust.tax_number as customer_tax_number,
              cust.tax_office as customer_tax_office,
              cust.address as customer_address,
              cust.district as cust_district,
              cust.city as cust_city,
              cust.country as cust_country,
              cust.email as customer_email_fallback,
              s.customer_name as sale_customer_name,
              s.customer_address as sale_customer_address,
              s.customer_district as sale_customer_district,
              s.customer_city as sale_customer_city,
              s.customer_country as sale_customer_country,
              s.notes as sale_notes,
              COALESCE(NULLIF(si.payment_currency, ''), NULLIF(s.payment_currency, ''), si.currency) as payment_currency,
              COALESCE(si.payment_amount, s.payment_amount) as payment_amount,
              COALESCE(si.payment_exchange_rate, NULLIF(si.exchange_rate, 1), 1) as payment_exchange_rate,
              s.status as sale_status,
              s.cancellation_reason as sale_cancellation_reason,
              COALESCE(NULLIF(TRIM(si.waybill_driver_name), ''), NULLIF(TRIM(ew.driver_name), '')) as waybill_driver_name,
              COALESCE(NULLIF(TRIM(si.waybill_driver_surname), ''), NULLIF(TRIM(ew.driver_surname), '')) as waybill_driver_surname,
              COALESCE(NULLIF(TRIM(si.waybill_driver_vkn), ''), NULLIF(TRIM(ew.driver_vkn), '')) as waybill_driver_vkn,
              COALESCE(NULLIF(TRIM(si.waybill_plate_number), ''), NULLIF(TRIM(ew.plate_number), '')) as waybill_plate_number,
              COALESCE(NULLIF(TRIM(si.waybill_trailer_plate), ''), NULLIF(TRIM(ew.trailer_plate), '')) as waybill_trailer_plate,
              COALESCE(si.waybill_actual_date, ew.actual_date, ew.waybill_date) as waybill_actual_date,
              COALESCE(NULLIF(TRIM(si.waybill_actual_time), ''), NULLIF(TRIM(ew.actual_time), '')) as waybill_actual_time,
              COALESCE(NULLIF(TRIM(si.waybill_prefix), ''), NULLIF(TRIM(ew.prefix), ''), 'IRS') as waybill_prefix,
              COALESCE(si.waybill_is_cargo_shipment, ew.is_cargo_shipment, FALSE) as waybill_is_cargo_shipment,
              COALESCE(NULLIF(TRIM(si.waybill_carrier_name), ''), NULLIF(TRIM(ew.carrier_name), '')) as waybill_carrier_name,
              COALESCE(NULLIF(TRIM(si.waybill_tracking_number), ''), NULLIF(TRIM(ew.tracking_number), '')) as waybill_tracking_number,
              COALESCE(NULLIF(TRIM(si.waybill_delivery_term), ''), NULLIF(TRIM(ew.delivery_term), '')) as waybill_delivery_term,
              COALESCE(NULLIF(TRIM(si.waybill_transport_mode), ''), NULLIF(TRIM(ew.transport_mode), '')) as waybill_transport_mode
       FROM sales_invoices si 
       LEFT JOIN companies c ON si.company_id = c.id 
       LEFT JOIN customers cust ON si.customer_id = cust.id
       LEFT JOIN sales s ON si.sale_id = s.id
       LEFT JOIN LATERAL (
         SELECT ew_m.driver_name, ew_m.driver_surname, ew_m.driver_vkn, ew_m.plate_number, ew_m.trailer_plate,
                ew_m.actual_date, ew_m.waybill_date, ew_m.actual_time, ew_m.prefix, ew_m.is_cargo_shipment,
                ew_m.carrier_name, ew_m.tracking_number, ew_m.delivery_term, ew_m.transport_mode
         FROM e_waybills ew_m
         WHERE ew_m.store_id = si.store_id
           AND (
             ew_m.invoice_id = si.id
             OR (si.waybill_number IS NOT NULL AND TRIM(si.waybill_number) != '' AND ew_m.waybill_number = si.waybill_number)
           )
         ORDER BY ew_m.id DESC
         LIMIT 1
       ) ew ON true
       WHERE si.id = $1 AND (si.store_id = $2 OR $3 = TRUE)`,
      [req.params.id, storeId, isSuperAdmin]
    );
    
    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({ error: "Invoice not found" });
    }
    
    const itemsResult = await pool.query(
      "SELECT * FROM sales_invoice_items WHERE sales_invoice_id = $1",
      [req.params.id]
    );
    
    const invoice = invoiceResult.rows[0];
    invoice.items = itemsResult.rows;

    const resolvedCustomer = invoice.sale_customer_name || invoice.customer_name || (invoice.company_title !== 'Bireysel Web Müşterisi' ? invoice.company_title : null) || 'Müşteri';

    if (invoice.company_id && invoice.company_title && invoice.company_title !== 'Bireysel Web Müşterisi') {
      invoice.customer_name = invoice.company_title;
      invoice.company_title = invoice.company_title;
      invoice.tax_number = invoice.tax_number || invoice.company_tax_number;
      invoice.tax_office = invoice.tax_office || invoice.company_tax_office;
      invoice.address = invoice.address || invoice.company_address || invoice.sale_customer_address || invoice.customer_address;
      invoice.customer_email = invoice.customer_email || invoice.company_email || invoice.customer_email_fallback;
    } else if (invoice.customer_id) {
      invoice.customer_name = resolvedCustomer;
      invoice.company_title = resolvedCustomer;
      invoice.tax_number = invoice.tax_number || invoice.customer_tax_number;
      invoice.tax_office = invoice.tax_office || invoice.customer_tax_office;
      invoice.address = invoice.address || invoice.customer_address || invoice.sale_customer_address;
      invoice.customer_email = invoice.customer_email || invoice.customer_email_fallback;
    } else {
      invoice.address = invoice.address || invoice.sale_customer_address || invoice.customer_address;
    }

    const combinedNotes = `${invoice.sale_notes || ''} | ${invoice.notes || ''}`;
    const noteDistMatch = combinedNotes.match(/İlçe:\s*([^|\n]+)/i);
    const noteCityMatch = combinedNotes.match(/İl:\s*([^|\n]+)/i);
    const noteCountryMatch = combinedNotes.match(/Ülke:\s*([^|\n]+)/i);

    invoice.customer_district =
      invoice.customer_district ||
      invoice.sale_customer_district ||
      invoice.company_district ||
      invoice.cust_district ||
      (noteDistMatch ? noteDistMatch[1].trim() : null);

    invoice.customer_city =
      invoice.customer_city ||
      invoice.sale_customer_city ||
      invoice.company_city ||
      invoice.cust_city ||
      (noteCityMatch ? noteCityMatch[1].trim() : null);

    invoice.customer_country =
      invoice.customer_country ||
      invoice.sale_customer_country ||
      invoice.company_country ||
      invoice.cust_country ||
      (noteCountryMatch ? noteCountryMatch[1].trim() : null);

    invoice.customer_name = resolvedCustomer;
    invoice.company_title = resolvedCustomer;
    if (!invoice.tax_number || (invoice.tax_number.length !== 10 && invoice.tax_number.length !== 11)) {
      invoice.tax_number = '11111111111';
    }

    // Guard & self-heal legacy marketplace invoices whose items already hold net Matrah unit_price while is_tax_inclusive was true
    const salesTaxGuard = resolveEffectiveTaxInclusive(invoice, invoice.items);
    if (salesTaxGuard.wasCorrectedFromDoubleStrip) {
      invoice.is_tax_inclusive = false;
      const intStUpper = String(invoice.integration_status || "").toUpperCase();
      const alreadySentToGib = Boolean(invoice.ettn) && ["APPROVED", "ONAYLANDI", "1300", "SUCCESS", "SENT", "GÖNDERİLDİ", "GONDERILDI", "QUEUED", "PROCESSING"].includes(intStUpper);
      for (const it of invoice.items || []) {
        const q = Number(String(it.quantity).replace(',', '.')) || 1;
        const p = Number(String(it.unit_price).replace(',', '.')) || 0;
        const r = Number(String(it.tax_rate).replace(',', '.')) || 0;
        const fixedSub = Math.round(q * p * 100) / 100;
        const fixedTax = Math.round(fixedSub * (r / 100) * 100) / 100;
        it.total_price = fixedSub;
        it.tax_amount = fixedTax;
        if (!alreadySentToGib && it.id) {
          pool.query("UPDATE sales_invoice_items SET total_price = $1, tax_amount = $2 WHERE id = $3", [fixedSub, fixedTax, it.id]).catch(() => {});
        }
      }
      if (!alreadySentToGib) {
        pool.query("UPDATE sales_invoices SET is_tax_inclusive = false WHERE id = $1", [invoice.id]).catch(() => {});
      }
    }
    
    res.json(invoice);
  } catch (e: any) {
    console.error("[GET /sales-invoices/:id] Error:", e?.message || e);
    res.status(400).json({ error: e.message });
  }
});

router.post("/sales", async (req: any, res) => {
  await ensureInvoiceQueryColumns();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const { 
      storeId: bodyStoreId, 
      sale_id,
      quotation_id,
      company_id, 
      customer_id, 
      invoice_number, 
      waybill_number,
      invoice_date, 
      invoice_time,
      items, 
      notes, 
      currency, 
      exchange_rate,
      payment_method,
      invoice_type,
      invoice_profile,
      status,
      is_tax_inclusive,
      e_document_type: req_e_document_type,
      tax_number: req_tax_number,
      tax_office,
      address,
      customer_email,
      gi_invoice_type,
      gi_exemption_reason_code,
      gi_withholding_tax_code,
      financial_account_id,
      financial_account_name,
      check_note_no,
      check_due_date,
      check_instrument_type,
      check_bank_name
    } = req.body;
    
    const storeId = getAuthorizedStoreId(req, bodyStoreId);

    if (!storeId) throw new Error("Store ID is required");

    if (invoice_number) {
      const existing = await client.query(
        "SELECT id FROM sales_invoices WHERE store_id = $1 AND LOWER(TRIM(invoice_number)) = LOWER(TRIM($2))",
        [storeId, invoice_number]
      );
      if (existing.rows.length > 0) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ 
          error: `"${invoice_number}" seri/fatura numarası ile sistemde daha önce kayıtlı bir fatura bulunmaktadır. Mükerrer fatura numarası ile giriş yapılamaz.` 
        });
      }
    }

    const finalIsTaxInclusive = is_tax_inclusive !== undefined ? is_tax_inclusive : true;

    const storeRes = await client.query("SELECT branding, einvoice_settings FROM stores WHERE id = $1", [storeId]);
    const branding = storeRes.rows[0]?.branding || {};
    const einvoiceSettings = storeRes.rows[0]?.einvoice_settings || { is_active: false };
    
    let e_document_type = req_e_document_type || null;

    if (invoice_type === 'TEMELFATURA' || invoice_type === 'TICARIFATURA' || invoice_profile === 'TEMELFATURA' || invoice_profile === 'TICARIFATURA') {
      e_document_type = 'E-FATURA';
    } else if (invoice_type === 'EARSIVFATURA' || invoice_profile === 'EARSIVFATURA') {
      e_document_type = 'E-ARŞİV';
    }
    
    let tax_number = null;
    
    if (einvoiceSettings.is_active && !e_document_type) {
      if (company_id) {
         const cRes = await client.query("SELECT tax_number FROM companies WHERE id = $1", [company_id]);
         if (cRes.rows.length) tax_number = cRes.rows[0].tax_number;
      } else if (customer_id) {
         const cRes = await client.query("SELECT tax_number FROM customers WHERE id = $1", [customer_id]);
         if (cRes.rows.length) tax_number = cRes.rows[0].tax_number;
      }

      if (tax_number) {
         try {
           const { MySoftService } = await import("../../src/services/backend/mysoftService");
           const mysoft = new MySoftService(einvoiceSettings);
           const taxResult = await mysoft.checkTaxpayer(tax_number);
           e_document_type = taxResult.documentType === 'E-ARSIV' ? 'E-ARŞİV' : taxResult.documentType; 
         } catch (err) {
           console.error("E-Invoice check failed during invoice creation", err);
           e_document_type = 'E-ARŞİV'; 
         }
      } else {
         e_document_type = 'E-ARŞİV'; 
      }
    } else if (e_document_type === 'E-ARSIV') {
      e_document_type = 'E-ARŞİV';
    }
    
    let total_amount = 0; 
    let tax_amount = 0;
    let grand_total = 0;
    
    for (const item of items) {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      
      if (finalIsTaxInclusive) {
        const lineIncl = Math.round(qty * price * 100) / 100;
        const lineExcl = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
        const lineTax = Math.round((lineIncl - lineExcl) * 100) / 100;
        
        total_amount += lineExcl;
        tax_amount += lineTax;
        grand_total += lineIncl;
      } else {
        const lineExcl = Math.round(qty * price * 100) / 100;
        const lineTax = Math.round((lineExcl * (taxRate / 100)) * 100) / 100;
        const lineIncl = Math.round((lineExcl + lineTax) * 100) / 100;
        
        total_amount += lineExcl;
        tax_amount += lineTax;
        grand_total += lineIncl;
      }
    }
    total_amount = Math.round(total_amount * 100) / 100;
    tax_amount = Math.round(tax_amount * 100) / 100;
    grand_total = Math.round(grand_total * 100) / 100;

    const bankDetails = (branding?.payment_settings?.bank_details || branding?.payment_settings?.hotel_bank_details || '').trim();
    let finalNotes = (notes || req.body.notes || '').trim();
    if (!finalNotes) {
      finalNotes = ["İrsaliye Yerine Geçer.", bankDetails ? `Banka Hesap ve IBAN Bilgileri:\n${bankDetails}` : ""].filter(Boolean).join("\n\n");
    } else {
      if (!finalNotes.includes("İrsaliye Yerine Geçer")) {
        finalNotes = `İrsaliye Yerine Geçer.\n\n${finalNotes}`;
      }
      if (bankDetails && !finalNotes.includes(bankDetails.substring(0, 8))) {
        finalNotes = `${finalNotes}\n\nBanka Hesap ve IBAN Bilgileri:\n${bankDetails}`;
      }
    }
    
    // Resolve Due Date & Terms for Term / Credit Invoices
    let inputDueDate = req.body.due_date || null;
    let inputDueDays = Math.max(0, parseInt(req.body.due_days, 10) || 0);
    let inputLateRate = Math.max(0, parseFloat(req.body.late_interest_rate) || 0);

    if (company_id && (inputDueDays === 0 || inputLateRate === 0 || !inputDueDate)) {
      try {
        const compTermsRes = await client.query("SELECT due_days, late_interest_rate FROM companies WHERE id = $1", [company_id]);
        if (compTermsRes.rows.length > 0) {
          const cRow = compTermsRes.rows[0];
          if (inputDueDays === 0 && cRow.due_days) inputDueDays = Number(cRow.due_days);
          if (inputLateRate === 0 && cRow.late_interest_rate) inputLateRate = Number(cRow.late_interest_rate);
        }
      } catch (e) {
        console.error("Error reading company payment terms:", e);
      }
    }

    if (!inputDueDate && inputDueDays > 0) {
      try {
        const baseDate = invoice_date ? new Date(invoice_date) : new Date();
        baseDate.setDate(baseDate.getDate() + inputDueDays);
        inputDueDate = baseDate.toISOString().split('T')[0];
      } catch {
        inputDueDate = null;
      }
    }

    const salesPaidOnCreate = isSettlementPaid(payment_method || 'cash', null, status || 'draft');
    const invoiceResult = await client.query(
      `INSERT INTO sales_invoices 
        (store_id, sale_id, company_id, customer_id, invoice_number, waybill_number, invoice_date, invoice_time, total_amount, tax_amount, grand_total, currency, exchange_rate, notes, invoice_type, status, payment_method, quotation_id, e_document_type, invoice_profile, is_tax_inclusive, customer_email, tax_number, tax_office, address, customer_district, customer_city, customer_country, gi_invoice_type, gi_exemption_reason_code, gi_withholding_tax_code, return_invoice_number, return_invoice_date, gi_exemption_reason_text, due_date, due_days, late_interest_rate, financial_account_id, financial_account_name, check_note_no, check_due_date, check_instrument_type, check_bank_name) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41, $42, $43) RETURNING id`,
      [
        storeId, 
        sale_id || null, 
        company_id || null, 
        customer_id || null, 
        invoice_number, 
        waybill_number || null, 
        invoice_date || formatTurkeyDateYMD(new Date()), 
        invoice_time || formatTurkeyTimeHMS(new Date()),
        total_amount, 
        tax_amount, 
        grand_total, 
        currency || branding?.default_currency || 'TRY', 
        exchange_rate || 1, 
        finalNotes, 
        invoice_type || 'manual', 
        status || 'draft', 
        payment_method || 'cash', 
        quotation_id || null, 
        e_document_type, 
        invoice_profile || (e_document_type === 'E-FATURA' ? 'TICARIFATURA' : 'EARSIVFATURA'), 
        finalIsTaxInclusive,
        req.body.customer_email || null,
        req.body.tax_number || tax_number || null,
        req.body.tax_office || null,
        req.body.address || null,
        req.body.customer_district || null,
        req.body.customer_city || null,
        req.body.customer_country || null,
        req.body.gi_invoice_type || 'SATIS',
        req.body.gi_exemption_reason_code || null,
        req.body.gi_withholding_tax_code || null,
        req.body.return_invoice_number ? String(req.body.return_invoice_number).toUpperCase().replace(/[^A-Z0-9]/g, '').trim() : null,
        req.body.return_invoice_date || null,
        req.body.gi_exemption_reason_text || req.body.tax_exemption_reason || null,
        inputDueDate || null,
        inputDueDays || 0,
        inputLateRate || 0,
        salesPaidOnCreate && financial_account_id ? Number(financial_account_id) : null,
        salesPaidOnCreate && financial_account_name ? String(financial_account_name).trim() : null,
        salesPaidOnCreate && check_note_no ? String(check_note_no).trim() : null,
        salesPaidOnCreate && check_due_date ? check_due_date : null,
        salesPaidOnCreate && check_instrument_type ? check_instrument_type : null,
        salesPaidOnCreate && check_bank_name ? String(check_bank_name).trim() : null
      ]
    );
    
    const invoiceId = invoiceResult.rows[0].id;

    const currentTaxNum = req.body.tax_number || null;
    const currentTaxOffice = req.body.tax_office || null;
    const currentAddress = req.body.address || null;
    const currentDistrict = req.body.customer_district || null;
    const currentCity = req.body.customer_city || null;
    const currentCountry = req.body.customer_country || null;
    const currentEmail = req.body.customer_email || null;

    if (company_id) {
      const compRes = await client.query("SELECT * FROM companies WHERE id = $1", [company_id]);
      if (compRes.rows.length > 0) {
        const comp = compRes.rows[0];
        const updateFields: string[] = [];
        const updateValues: any[] = [];
        let valIdx = 1;

        if (currentTaxNum && (!comp.tax_number || comp.tax_number.trim() === "")) {
          updateFields.push(`tax_number = $${valIdx++}`);
          updateValues.push(currentTaxNum);
        }
        if (currentTaxOffice && (!comp.tax_office || comp.tax_office.trim() === "")) {
          updateFields.push(`tax_office = $${valIdx++}`);
          updateValues.push(currentTaxOffice);
        }
        if (currentAddress && (!comp.address || comp.address.trim() === "")) {
          updateFields.push(`address = $${valIdx++}`);
          updateValues.push(currentAddress);
        }
        if (currentDistrict && (!comp.district || comp.district.trim() === "")) {
          updateFields.push(`district = $${valIdx++}`);
          updateValues.push(currentDistrict);
        }
        if (currentCity && (!comp.city || comp.city.trim() === "")) {
          updateFields.push(`city = $${valIdx++}`);
          updateValues.push(currentCity);
        }
        if (currentCountry && (!comp.country || comp.country.trim() === "")) {
          updateFields.push(`country = $${valIdx++}`);
          updateValues.push(currentCountry);
        }
        if (currentEmail && (!comp.email || comp.email.trim() === "")) {
          updateFields.push(`email = $${valIdx++}`);
          updateValues.push(currentEmail);
        }

        if (updateFields.length > 0) {
          updateValues.push(company_id);
          await client.query(
            `UPDATE companies SET ${updateFields.join(', ')} WHERE id = $${valIdx}`,
            updateValues
          );
        }
      }
    } else if (customer_id) {
      const custRes = await client.query("SELECT * FROM customers WHERE id = $1", [customer_id]);
      if (custRes.rows.length > 0) {
        const cust = custRes.rows[0];
        const updateFields: string[] = [];
        const updateValues: any[] = [];
        let valIdx = 1;

        if (currentTaxNum && (!cust.tax_number || cust.tax_number.trim() === "")) {
          updateFields.push(`tax_number = $${valIdx++}`);
          updateValues.push(currentTaxNum);
        }
        if (currentTaxOffice && (!cust.tax_office || cust.tax_office.trim() === "")) {
          updateFields.push(`tax_office = $${valIdx++}`);
          updateValues.push(currentTaxOffice);
        }
        if (currentAddress && (!cust.address || cust.address.trim() === "")) {
          updateFields.push(`address = $${valIdx++}`);
          updateValues.push(currentAddress);
        }
        if (currentDistrict && (!cust.district || cust.district.trim() === "")) {
          updateFields.push(`district = $${valIdx++}`);
          updateValues.push(currentDistrict);
        }
        if (currentCity && (!cust.city || cust.city.trim() === "")) {
          updateFields.push(`city = $${valIdx++}`);
          updateValues.push(currentCity);
        }
        if (currentCountry && (!cust.country || cust.country.trim() === "")) {
          updateFields.push(`country = $${valIdx++}`);
          updateValues.push(currentCountry);
        }
        if (currentEmail && (!cust.email || cust.email.trim() === "")) {
          updateFields.push(`email = $${valIdx++}`);
          updateValues.push(currentEmail);
        }

        if (updateFields.length > 0) {
          updateValues.push(customer_id);
          await client.query(
            `UPDATE customers SET ${updateFields.join(', ')} WHERE id = $${valIdx}`,
            updateValues
          );
        }
      }
    }
    
    let displayName = 'Müşteri';
    if (company_id) {
      const companyRes = await client.query("SELECT title FROM companies WHERE id = $1", [company_id]);
      if (companyRes.rows.length > 0) displayName = companyRes.rows[0].title;
    } else if (customer_id) {
      const custRes = await client.query("SELECT full_name FROM customers WHERE id = $1", [customer_id]);
      if (custRes.rows.length > 0) displayName = custRes.rows[0].full_name;
    }

    const affectedProductIds: number[] = [];
    for (const item of items) {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      
      let itemTax = 0;
      let itemTotal = 0; 

      if (finalIsTaxInclusive) {
        const lineIncl = Math.round(qty * price * 100) / 100;
        itemTotal = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
        itemTax = Math.round((lineIncl - itemTotal) * 100) / 100;
      } else {
        itemTotal = Math.round(qty * price * 100) / 100;
        itemTax = Math.round((itemTotal * (taxRate / 100)) * 100) / 100;
      }

      const { productId: resolvedProductId, barcode: resolvedBarcode } = await resolveProductInfo(client, storeId, item.product_id, item.barcode);
      
      await client.query(
        `INSERT INTO sales_invoice_items 
          (sales_invoice_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [invoiceId, resolvedProductId, item.product_name, resolvedBarcode, item.quantity, item.unit_price, item.tax_rate, itemTax, itemTotal]
      );
      
      if (resolvedProductId) {
        affectedProductIds.push(Number(resolvedProductId));
        const productRes = await client.query("SELECT product_type FROM products WHERE id = $1", [resolvedProductId]);
        const productType = productRes.rows.length > 0 ? productRes.rows[0].product_type : 'product';

        if (productType !== 'service' && productType !== 'menu_item') {
          await client.query(
            "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 AND store_id = $3",
            [item.quantity, resolvedProductId, storeId]
          );
          const effectiveSalesInvNo = (invoice_number && String(invoice_number).trim()) || `#${invoiceId}`;
          await addStockMovement(client, storeId, resolvedProductId, 'out', item.quantity, 'sales_invoice', `Satış Faturası: ${effectiveSalesInvNo}`, item.unit_price, displayName, currency, null, invoiceId, 'sales', (invoice_number && String(invoice_number).trim()) || null, invoice_date || new Date());
        }
      }
    }
    
    const salesTreasuryRes = await syncSalesInvoiceTreasury(client, {
      storeId,
      invoiceId: Number(invoiceId),
      invoiceNumber: invoice_number || `INV-${invoiceId}`,
      invoiceDate: invoice_date || new Date(),
      grandTotal: grand_total,
      currency: currency || branding?.default_currency || 'TRY',
      exchangeRate: Number(exchange_rate || 1) || 1,
      paymentMethod: payment_method || 'cash',
      status: status || 'draft',
      companyId: company_id || null,
      customerName: displayName,
      financialAccountId: financial_account_id ? Number(financial_account_id) : null,
      financialAccountName: financial_account_name || null,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });

    await client.query(
      `UPDATE sales_invoices
       SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3
       WHERE id = $4`,
      [salesTreasuryRes.financialAccountId, salesTreasuryRes.financialAccountName, salesTreasuryRes.checkNoteId, invoiceId]
    );

    if (company_id && !isCancelledOrDraftStatus(status)) {
      if (quotation_id || sale_id) {
        await client.query("DELETE FROM current_account_transactions WHERE (quotation_id = $1 OR sale_id = $2) AND sales_invoice_id IS NULL", [quotation_id || null, sale_id || null]);
      }

      const defaultCurrency = branding?.default_currency || 'TRY';

      await client.query(
        `INSERT INTO current_account_transactions 
          (store_id, company_id, sales_invoice_id, type, amount, currency, exchange_rate, description, transaction_date, due_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [storeId, company_id, invoiceId, 'debt', grand_total, currency || defaultCurrency, exchange_rate || 1, `Satış Faturası: ${invoice_number}`, invoice_date || new Date(), inputDueDate || null]
      );

      if (salesTreasuryRes.isPaid) {
        await client.query(
          `INSERT INTO current_account_transactions 
            (store_id, company_id, sales_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name, check_note_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [storeId, company_id, invoiceId, 'credit', grand_total, currency || defaultCurrency, exchange_rate || 1, `Satış Faturası Tahsilatı: ${invoice_number} (${payment_method})`, payment_method, invoice_date || new Date(), salesTreasuryRes.financialAccountId, salesTreasuryRes.financialAccountName, salesTreasuryRes.checkNoteId]
        );
      }
    }
    
    await client.query("COMMIT");

    if (affectedProductIds.length > 0) {
      syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `sales_invoice_${invoice_number}` }).catch(err =>
        console.error("[Sales Invoice Marketplace Sync Error]:", err?.message || err)
      );
    }
    res.json({ success: true, id: invoiceId });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

router.put("/sales/:id", async (req: any, res) => {
  await ensureInvoiceQueryColumns();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const storeId = getAuthorizedStoreId(req, req.body.storeId);
    const { 
      company_id, customer_id, invoice_number, waybill_number, invoice_date, invoice_time,
      notes, items, payment_method, currency, exchange_rate, 
      invoice_type, invoice_profile, status, is_tax_inclusive,
      tax_number, tax_office, address,
      gi_invoice_type, gi_exemption_reason_code, gi_withholding_tax_code,
      customer_name: reqCustomerName, company_title: reqCompanyTitle, customer_title: reqCustomerTitle,
      financial_account_id, financial_account_name,
      check_note_no, check_due_date, check_instrument_type, check_bank_name
    } = req.body;

    const finalIsTaxInclusive = is_tax_inclusive !== undefined ? is_tax_inclusive : true;

    const oldInvoiceResult = await client.query(
      "SELECT * FROM sales_invoices WHERE id = $1 AND store_id = $2",
      [req.params.id, storeId]
    );
    
    if (oldInvoiceResult.rows.length === 0) throw new Error("Invoice not found");

    if (invoice_number) {
      const existing = await client.query(
        "SELECT id FROM sales_invoices WHERE store_id = $1 AND id <> $2 AND LOWER(TRIM(invoice_number)) = LOWER(TRIM($3))",
        [storeId, req.params.id, invoice_number]
      );
      if (existing.rows.length > 0) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ 
          error: `"${invoice_number}" seri/fatura numarası ile sistemde daha önce kayıtlı başka bir fatura bulunmaktadır. Mükerrer fatura numarası kullanılamaz.` 
        });
      }
    }
    
    const oldInvoice = oldInvoiceResult.rows[0];
    const oldItemsResult = await client.query(
      "SELECT * FROM sales_invoice_items WHERE sales_invoice_id = $1",
      [req.params.id]
    );

    let finalCustomerTitle = (reqCustomerTitle || reqCustomerName || reqCompanyTitle || '').trim();
    if (!finalCustomerTitle || finalCustomerTitle.startsWith('Amazon Kurumsal Alıcı') || finalCustomerTitle.startsWith('Amazon Alıcısı') || finalCustomerTitle === 'Müşteri') {
      if (company_id) {
        const companyRes = await client.query("SELECT title FROM companies WHERE id = $1", [company_id]);
        if (companyRes.rows.length > 0 && companyRes.rows[0].title) {
          finalCustomerTitle = companyRes.rows[0].title;
        }
      }
      if ((!finalCustomerTitle || finalCustomerTitle.startsWith('Amazon Kurumsal Alıcı') || finalCustomerTitle.startsWith('Amazon Alıcısı')) && customer_id) {
        const custRes = await client.query("SELECT full_name, name, surname FROM customers WHERE id = $1", [customer_id]);
        if (custRes.rows.length > 0) {
          const cName = custRes.rows[0].full_name || `${custRes.rows[0].name || ''} ${custRes.rows[0].surname || ''}`.trim();
          if (cName && !cName.startsWith('Amazon Kurumsal Alıcı') && !cName.startsWith('Amazon Alıcısı')) {
            finalCustomerTitle = cName;
          }
        }
      }
    }
    if (!finalCustomerTitle) finalCustomerTitle = oldInvoice.company_title || oldInvoice.customer_name || 'Müşteri';
    
    let displayName = finalCustomerTitle;

    const affectedProductIds: number[] = [];
    for (const item of oldItemsResult.rows) {
      const { productId: oldResolvedId } = await resolveProductInfo(client, storeId, item.product_id, item.barcode);
      if (oldResolvedId) {
        affectedProductIds.push(Number(oldResolvedId));
        await client.query(
          "UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3",
          [item.quantity, oldResolvedId, storeId]
        );
      }
    }
    
    const oldInvNumClean = (oldInvoice.invoice_number || '').trim();
    const oldDocNumClean = (oldInvoice.document_number || oldInvoice.invoice_number || '').trim();
    await client.query(
      `DELETE FROM stock_movements
       WHERE store_id = $1
         AND (
           (invoice_id = $2 AND (type = 'out' OR invoice_type = 'sales' OR source = 'sales_invoice'))
           OR ($3::int IS NOT NULL AND sale_id = $3)
           OR (
             source IN ('sales_invoice', 'AMAZON', 'hepsiburada', 'trendyol', 'n11', 'pazarama')
             AND (
               ($4::text <> '' AND invoice_number = $4)
               OR ($4::text <> '' AND description LIKE ('%' || $4 || '%'))
               OR ($5::text <> '' AND description LIKE ('%' || $5 || '%'))
             )
           )
         )`,
      [storeId, req.params.id, oldInvoice.sale_id || null, oldInvNumClean, oldDocNumClean]
    );

    await client.query("DELETE FROM sales_invoice_items WHERE sales_invoice_id = $1", [req.params.id]);
    await client.query("DELETE FROM current_account_transactions WHERE sales_invoice_id = $1", [req.params.id]);

    if (oldInvoice.quotation_id || oldInvoice.sale_id) {
       await client.query("DELETE FROM current_account_transactions WHERE (quotation_id = $1 OR sale_id = $2) AND sales_invoice_id IS NULL", [oldInvoice.quotation_id || null, oldInvoice.sale_id || null]);
    }

    let total_amount = 0; 
    let tax_amount = 0;
    let grand_total = 0;
    
    for (const item of items) {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      
      if (finalIsTaxInclusive) {
        const lineIncl = Math.round(qty * price * 100) / 100;
        const lineExcl = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
        const lineTax = Math.round((lineIncl - lineExcl) * 100) / 100;
        
        total_amount += lineExcl;
        tax_amount += lineTax;
        grand_total += lineIncl;
      } else {
        const lineExcl = Math.round(qty * price * 100) / 100;
        const lineTax = Math.round((lineExcl * (taxRate / 100)) * 100) / 100;
        const lineIncl = Math.round((lineExcl + lineTax) * 100) / 100;
        
        total_amount += lineExcl;
        tax_amount += lineTax;
        grand_total += lineIncl;
      }
    }
    total_amount = Math.round(total_amount * 100) / 100;
    tax_amount = Math.round(tax_amount * 100) / 100;
    grand_total = Math.round(grand_total * 100) / 100;
    
    const storeResAuto = await client.query("SELECT branding, einvoice_settings FROM stores WHERE id = $1", [storeId]);
    const einvoiceSettings = storeResAuto.rows[0]?.einvoice_settings || { is_active: false };
    
    let e_document_type = req.body.e_document_type || oldInvoice.e_document_type; 
    
    if (invoice_type === 'TEMELFATURA' || invoice_type === 'TICARIFATURA' || invoice_profile === 'TEMELFATURA' || invoice_profile === 'TICARIFATURA') {
      e_document_type = 'E-FATURA';
    } else if (invoice_type === 'EARSIVFATURA' || invoice_profile === 'EARSIVFATURA') {
      e_document_type = 'E-ARŞİV';
    }

    if (einvoiceSettings.is_active && !req.body.e_document_type && !e_document_type) {
      let tax_number = null;
      if (company_id) {
         const cRes = await client.query("SELECT tax_number FROM companies WHERE id = $1", [company_id]);
         if (cRes.rows.length) tax_number = cRes.rows[0].tax_number;
      } else if (customer_id) {
         const cRes = await client.query("SELECT tax_number FROM customers WHERE id = $1", [customer_id]);
         if (cRes.rows.length) tax_number = cRes.rows[0].tax_number;
      }

      if (tax_number) {
         try {
           const { MySoftService } = await import("../../src/services/backend/mysoftService");
           const mysoft = new MySoftService(einvoiceSettings);
           const taxResult = await mysoft.checkTaxpayer(tax_number);
           e_document_type = taxResult.documentType === 'E-ARSIV' ? 'E-ARŞİV' : taxResult.documentType; 
         } catch (err) {
           console.error("E-Invoice check failed during invoice update", err);
           e_document_type = 'E-ARŞİV'; 
         }
      } else {
         e_document_type = 'E-ARŞİV';
      }
    } else if (e_document_type === 'E-ARSIV') {
      e_document_type = 'E-ARŞİV';
    }

    const storeBrandingRes = await client.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    const updateBranding = storeBrandingRes.rows[0]?.branding || {};
    const bankDetails = (updateBranding?.payment_settings?.bank_details || updateBranding?.payment_settings?.hotel_bank_details || '').trim();
    let finalNotes = (notes || req.body.notes || '').trim();
    if (!finalNotes) {
      finalNotes = ["İrsaliye Yerine Geçer.", bankDetails ? `Banka Hesap ve IBAN Bilgileri:\n${bankDetails}` : ""].filter(Boolean).join("\n\n");
    } else {
      if (!finalNotes.includes("İrsaliye Yerine Geçer")) {
        finalNotes = `İrsaliye Yerine Geçer.\n\n${finalNotes}`;
      }
      if (bankDetails && !finalNotes.includes(bankDetails.substring(0, 8))) {
        finalNotes = `${finalNotes}\n\nBanka Hesap ve IBAN Bilgileri:\n${bankDetails}`;
      }
    }

    // Resolve Due Date & Terms for Term / Credit Invoices
    let inputDueDate = req.body.due_date || null;
    let inputDueDays = Math.max(0, parseInt(req.body.due_days, 10) || 0);
    let inputLateRate = Math.max(0, parseFloat(req.body.late_interest_rate) || 0);

    if (company_id && (inputDueDays === 0 || inputLateRate === 0 || !inputDueDate)) {
      try {
        const compTermsRes = await client.query("SELECT due_days, late_interest_rate FROM companies WHERE id = $1", [company_id]);
        if (compTermsRes.rows.length > 0) {
          const cRow = compTermsRes.rows[0];
          if (inputDueDays === 0 && cRow.due_days) inputDueDays = Number(cRow.due_days);
          if (inputLateRate === 0 && cRow.late_interest_rate) inputLateRate = Number(cRow.late_interest_rate);
        }
      } catch (e) {
        console.error("Error reading company payment terms on update:", e);
      }
    }

    if (!inputDueDate && inputDueDays > 0) {
      try {
        const baseDate = invoice_date ? new Date(invoice_date) : new Date();
        baseDate.setDate(baseDate.getDate() + inputDueDays);
        inputDueDate = baseDate.toISOString().split('T')[0];
      } catch {
        inputDueDate = null;
      }
    }

    const salesPaidOnUpdate = isSettlementPaid(payment_method, null, status);
    await client.query(
      `UPDATE sales_invoices 
       SET company_id = $1, customer_id = $2, invoice_number = $3, waybill_number = $4, invoice_date = $5, 
           total_amount = $6, tax_amount = $7, grand_total = $8, currency = $9, exchange_rate = $10, 
           notes = $11, payment_method = $12, invoice_type = $13, status = $14, e_document_type = $15, 
           invoice_profile = $16, is_tax_inclusive = $17,
        customer_email = $18,
        tax_number = $19, tax_office = $20, address = $21,
        customer_district = COALESCE($22, customer_district),
        customer_city = COALESCE($23, customer_city),
        customer_country = COALESCE($24, customer_country),
        gi_invoice_type = $25, gi_exemption_reason_code = $26, gi_withholding_tax_code = $27,
        invoice_time = $28,
        return_invoice_number = $29,
        return_invoice_date = $30,
        gi_exemption_reason_text = $31,
        integration_status = CASE WHEN integration_status = 'HATALI' THEN 'DRAFT' ELSE integration_status END,
        integration_message = CASE WHEN integration_status = 'HATALI' THEN NULL ELSE integration_message END,
        due_date = $32,
        due_days = $33,
        late_interest_rate = $34,
        customer_name = $35,
        company_title = $36,
        financial_account_id = $37,
        financial_account_name = $38,
        check_note_no = $39,
        check_due_date = $40,
        check_instrument_type = $41,
        check_bank_name = $42
    WHERE id = $43 AND store_id = $44`,
    [
      company_id || null, customer_id || null, invoice_number, waybill_number || null, invoice_date, 
      total_amount, tax_amount, grand_total, currency || 'TRY', exchange_rate || 1, 
      finalNotes, payment_method, invoice_type, status, e_document_type, 
      invoice_profile || (e_document_type === 'E-FATURA' ? 'TICARIFATURA' : 'EARSIVFATURA'), 
      finalIsTaxInclusive,
      req.body.customer_email || null,
      req.body.tax_number || null, tax_office || null, address || null,
      req.body.customer_district !== undefined ? (req.body.customer_district || null) : null,
      req.body.customer_city !== undefined ? (req.body.customer_city || null) : null,
      req.body.customer_country !== undefined ? (req.body.customer_country || null) : null,
      gi_invoice_type || 'SATIS', gi_exemption_reason_code || null, gi_withholding_tax_code || null,
      invoice_time || null,
      req.body.return_invoice_number ? String(req.body.return_invoice_number).toUpperCase().replace(/[^A-Z0-9]/g, '').trim() : null,
      req.body.return_invoice_date || null,
      req.body.gi_exemption_reason_text || req.body.tax_exemption_reason || null,
      inputDueDate || null,
      inputDueDays || 0,
      inputLateRate || 0,
      finalCustomerTitle,
      finalCustomerTitle,
      salesPaidOnUpdate && financial_account_id ? Number(financial_account_id) : null,
      salesPaidOnUpdate && financial_account_name ? String(financial_account_name).trim() : null,
      salesPaidOnUpdate && check_note_no ? String(check_note_no).trim() : null,
      salesPaidOnUpdate && check_due_date ? check_due_date : null,
      salesPaidOnUpdate && check_instrument_type ? check_instrument_type : null,
      salesPaidOnUpdate && check_bank_name ? String(check_bank_name).trim() : null,
      req.params.id, storeId
    ]
    );

    const currentTaxNum = tax_number || null;
    const currentTaxOffice = tax_office || null;
    const currentAddress = address || null;
    const currentDistrict = req.body.customer_district || null;
    const currentCity = req.body.customer_city || null;
    const currentCountry = req.body.customer_country || null;
    const currentEmail = req.body.customer_email || null;

    if (company_id) {
      const compRes = await client.query("SELECT * FROM companies WHERE id = $1", [company_id]);
      if (compRes.rows.length > 0) {
        const comp = compRes.rows[0];
        const updateFields: string[] = [];
        const updateValues: any[] = [];
        let valIdx = 1;

        if (finalCustomerTitle && (!comp.title || comp.title.trim() === "" || comp.title.startsWith('Amazon Kurumsal Alıcı') || comp.title.startsWith('Amazon Alıcısı'))) {
          updateFields.push(`title = $${valIdx++}`);
          updateValues.push(finalCustomerTitle);
        }
        if (currentTaxNum && (!comp.tax_number || comp.tax_number.trim() === "")) {
          updateFields.push(`tax_number = $${valIdx++}`);
          updateValues.push(currentTaxNum);
        }
        if (currentTaxOffice && (!comp.tax_office || comp.tax_office.trim() === "")) {
          updateFields.push(`tax_office = $${valIdx++}`);
          updateValues.push(currentTaxOffice);
        }
        if (currentAddress && (!comp.address || comp.address.trim() === "")) {
          updateFields.push(`address = $${valIdx++}`);
          updateValues.push(currentAddress);
        }
        if (currentDistrict && (!comp.district || comp.district.trim() === "")) {
          updateFields.push(`district = $${valIdx++}`);
          updateValues.push(currentDistrict);
        }
        if (currentCity && (!comp.city || comp.city.trim() === "")) {
          updateFields.push(`city = $${valIdx++}`);
          updateValues.push(currentCity);
        }
        if (currentCountry && (!comp.country || comp.country.trim() === "")) {
          updateFields.push(`country = $${valIdx++}`);
          updateValues.push(currentCountry);
        }
        if (currentEmail && (!comp.email || comp.email.trim() === "")) {
          updateFields.push(`email = $${valIdx++}`);
          updateValues.push(currentEmail);
        }

        if (updateFields.length > 0) {
          updateValues.push(company_id);
          await client.query(
            `UPDATE companies SET ${updateFields.join(', ')} WHERE id = $${valIdx}`,
            updateValues
          );
        }
      }
    } else if (customer_id) {
      const custRes = await client.query("SELECT * FROM customers WHERE id = $1", [customer_id]);
      if (custRes.rows.length > 0) {
        const cust = custRes.rows[0];
        const updateFields: string[] = [];
        const updateValues: any[] = [];
        let valIdx = 1;

        if (finalCustomerTitle && (!cust.full_name || cust.full_name.trim() === "" || cust.full_name.startsWith('Amazon Kurumsal Alıcı') || cust.full_name.startsWith('Amazon Alıcısı'))) {
          updateFields.push(`full_name = $${valIdx++}`);
          updateValues.push(finalCustomerTitle);
        }
        if (currentTaxNum && (!cust.tax_number || cust.tax_number.trim() === "")) {
          updateFields.push(`tax_number = $${valIdx++}`);
          updateValues.push(currentTaxNum);
        }
        if (currentTaxOffice && (!cust.tax_office || cust.tax_office.trim() === "")) {
          updateFields.push(`tax_office = $${valIdx++}`);
          updateValues.push(currentTaxOffice);
        }
        if (currentAddress && (!cust.address || cust.address.trim() === "")) {
          updateFields.push(`address = $${valIdx++}`);
          updateValues.push(currentAddress);
        }
        if (currentDistrict && (!cust.district || cust.district.trim() === "")) {
          updateFields.push(`district = $${valIdx++}`);
          updateValues.push(currentDistrict);
        }
        if (currentCity && (!cust.city || cust.city.trim() === "")) {
          updateFields.push(`city = $${valIdx++}`);
          updateValues.push(currentCity);
        }
        if (currentCountry && (!cust.country || cust.country.trim() === "")) {
          updateFields.push(`country = $${valIdx++}`);
          updateValues.push(currentCountry);
        }
        if (currentEmail && (!cust.email || cust.email.trim() === "")) {
          updateFields.push(`email = $${valIdx++}`);
          updateValues.push(currentEmail);
        }

        if (updateFields.length > 0) {
          updateValues.push(customer_id);
          await client.query(
            `UPDATE customers SET ${updateFields.join(', ')} WHERE id = $${valIdx}`,
            updateValues
          );
        }
      }
    }

    for (const item of items) {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      
      let itemTax = 0;
      let itemTotal = 0; 

      if (finalIsTaxInclusive) {
        const lineIncl = Math.round(qty * price * 100) / 100;
        itemTotal = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
        itemTax = Math.round((lineIncl - itemTotal) * 100) / 100;
      } else {
        itemTotal = Math.round(qty * price * 100) / 100;
        itemTax = Math.round((itemTotal * (taxRate / 100)) * 100) / 100;
      }

      const { productId: resolvedProductId, barcode: resolvedBarcode } = await resolveProductInfo(client, storeId, item.product_id, item.barcode);
      
      await client.query(
        `INSERT INTO sales_invoice_items 
          (sales_invoice_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [req.params.id, resolvedProductId, item.product_name, resolvedBarcode, item.quantity, item.unit_price, item.tax_rate, itemTax, itemTotal]
      );
      
      if (resolvedProductId) {
        affectedProductIds.push(Number(resolvedProductId));
        await client.query(
          "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 AND store_id = $3",
          [item.quantity, resolvedProductId, storeId]
        );
        const effectiveUpdInvNo = (invoice_number && String(invoice_number).trim()) || (oldInvoice.document_number && String(oldInvoice.document_number).trim()) || `#${req.params.id}`;
        await addStockMovement(client, storeId, resolvedProductId, 'out', item.quantity, 'sales_invoice', `Satış Faturası: ${effectiveUpdInvNo}`, item.unit_price, displayName, currency, null, req.params.id, 'sales', (invoice_number && String(invoice_number).trim()) || (oldInvoice.document_number && String(oldInvoice.document_number).trim()) || null, invoice_date || new Date());
      }
    }

    const salesUpdTreasuryRes = await syncSalesInvoiceTreasury(client, {
      storeId,
      invoiceId: Number(req.params.id),
      invoiceNumber: invoice_number || oldInvoice.invoice_number || `INV-${req.params.id}`,
      invoiceDate: invoice_date || new Date(),
      grandTotal: grand_total,
      currency: currency || 'TRY',
      exchangeRate: Number(exchange_rate || 1) || 1,
      paymentMethod: payment_method,
      status,
      companyId: company_id || null,
      customerName: displayName,
      financialAccountId: financial_account_id ? Number(financial_account_id) : null,
      financialAccountName: financial_account_name || null,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });

    await client.query(
      `UPDATE sales_invoices
       SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3
       WHERE id = $4 AND store_id = $5`,
      [salesUpdTreasuryRes.financialAccountId, salesUpdTreasuryRes.financialAccountName, salesUpdTreasuryRes.checkNoteId, req.params.id, storeId]
    );

    if (company_id && !isCancelledOrDraftStatus(status)) {
      const defaultCurrency = updateBranding?.default_currency || 'TRY';

      await client.query(
        `INSERT INTO current_account_transactions 
          (store_id, company_id, sales_invoice_id, type, amount, currency, exchange_rate, description, transaction_date, due_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [storeId, company_id, req.params.id, 'debt', grand_total, currency || defaultCurrency, exchange_rate || 1, `Satış Faturası: ${invoice_number}`, invoice_date || new Date(), inputDueDate || null]
      );

      if (salesUpdTreasuryRes.isPaid) {
        await client.query(
          `INSERT INTO current_account_transactions 
            (store_id, company_id, sales_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name, check_note_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [storeId, company_id, req.params.id, 'credit', grand_total, currency || defaultCurrency, exchange_rate || 1, `Satış Faturası Tahsilatı: ${invoice_number} (${payment_method})`, payment_method, invoice_date || new Date(), salesUpdTreasuryRes.financialAccountId, salesUpdTreasuryRes.financialAccountName, salesUpdTreasuryRes.checkNoteId]
        );
      }
    }

    await client.query("COMMIT");

    if (affectedProductIds.length > 0) {
      syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `sales_invoice_updated_${invoice_number}` }).catch(err =>
        console.error("[Sales Invoice Update Marketplace Sync Error]:", err?.message || err)
      );
    }
    res.json({ success: true });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

router.post("/sales/:id/create-from-sale", async (req: any, res) => {
  await ensureInvoiceQueryColumns();
  const { id } = req.params;
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (saleRes.rows.length === 0) throw new Error("Sale not found");
    const sale = saleRes.rows[0];

    if (['checkout_initiated', 'payment_failed', 'cancelled'].includes(String(sale.status || '').toLowerCase())) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Ödemesi tamamlanmamış veya iptal edilmiş sipariş için fatura oluşturulamaz." });
    }

    // Check if invoice already exists for this sale
    const existingInv = await client.query("SELECT id, invoice_number FROM sales_invoices WHERE sale_id = $1 AND store_id = $2", [id, storeId]);
    if (existingInv.rows.length > 0) {
      await client.query("COMMIT");
      return res.json({ success: true, invoiceId: existingInv.rows[0].id, invoiceNumber: existingInv.rows[0].invoice_number, alreadyExists: true });
    }

    let customerEmail = sale.customer_email || '';
    let customerTaxNumber = '';
    let customerTaxOffice = '';
    let customerAddress = sale.customer_address || '';
    let customerDistrict = sale.customer_district || '';
    let customerCity = sale.customer_city || '';
    let customerCountry = sale.customer_country || '';

    // Extract details from notes if formatted
    if (sale.notes) {
      const emailMatch = sale.notes.match(/E-posta:\s*([^\s|]+)/i);
      if (emailMatch && !customerEmail) customerEmail = emailMatch[1].trim();
      const tcMatch = sale.notes.match(/TC\/VKN:\s*([^\s|]+)/i);
      if (tcMatch) customerTaxNumber = tcMatch[1].trim();
      const taxOfficeMatch = sale.notes.match(/Vergi Dairesi:\s*([^|]+)/i);
      if (taxOfficeMatch) customerTaxOffice = taxOfficeMatch[1].trim();
      const distMatch = sale.notes.match(/İlçe:\s*([^|]+)/i);
      if (distMatch && !customerDistrict) customerDistrict = distMatch[1].trim();
      const cityMatch = sale.notes.match(/İl:\s*([^|]+)/i);
      if (cityMatch && !customerCity) customerCity = cityMatch[1].trim();
      const countryMatch = sale.notes.match(/Ülke:\s*([^|]+)/i);
      if (countryMatch && !customerCountry) customerCountry = countryMatch[1].trim();
    }

    if (sale.customer_id) {
      const custRes = await client.query("SELECT * FROM customers WHERE id = $1", [sale.customer_id]);
      if (custRes.rows.length > 0) {
        const c = custRes.rows[0];
        if (!customerEmail) customerEmail = c.email || '';
        if (!customerTaxNumber) customerTaxNumber = c.tax_number || c.tc_id || '';
        if (!customerTaxOffice) customerTaxOffice = c.tax_office || '';
        if (!customerAddress) customerAddress = c.address || '';
        if (!customerDistrict) customerDistrict = c.district || '';
        if (!customerCity) customerCity = c.city || '';
        if (!customerCountry) customerCountry = c.country || '';
      }
    }

    const stRes = await client.query("SELECT default_currency FROM stores WHERE id = $1", [storeId]);
    const storeDefaultCurr = (stRes.rows[0]?.default_currency || 'TRY').toUpperCase();
    const normCurr = (c: any) => {
      const s = String(c || 'TRY').trim().toUpperCase();
      return (s === 'TL' || s === '₺') ? 'TRY' : s;
    };
    const baseCurrency = normCurr(sale.base_currency || storeDefaultCurr || sale.currency || 'TRY');
    const paymentCurrency = normCurr(sale.payment_currency || sale.currency || baseCurrency);
    const paidAmountTotal = Number(sale.payment_amount ?? sale.total_amount ?? 0);
    const origOrderTotal = Number(sale.original_total || 0);
    const scaleToBase = (baseCurrency !== paymentCurrency && origOrderTotal > 0 && Number(sale.total_amount || 0) > 0)
      ? (origOrderTotal / Number(sale.total_amount))
      : 1;

    const itemsRes = await client.query("SELECT * FROM sale_items WHERE sale_id = $1", [id]);
    
    let total_amount = 0;
    let tax_amount = 0;
    let grand_total = 0;

    const invoiceItems = [];
    for (const item of itemsRes.rows) {
      let taxRate = 20; 
      if (item.product_id) {
        const prodRes = await client.query("SELECT tax_rate FROM products WHERE id = $1", [item.product_id]);
        if (prodRes.rows.length > 0 && prodRes.rows[0].tax_rate != null) {
          taxRate = Number(prodRes.rows[0].tax_rate);
        }
      } else if (item.tax_rate != null) {
        taxRate = Number(item.tax_rate);
      }

      const qty = Number(item.quantity) || 1;
      let kdvDahilTotal = Number(item.total_price || (qty * Number(item.unit_price || 0)));
      if (item.original_total_price != null && Number(item.original_total_price) > 0 && normCurr(item.original_currency || baseCurrency) === baseCurrency) {
        kdvDahilTotal = Number(item.original_total_price);
      } else if (baseCurrency !== paymentCurrency && scaleToBase !== 1) {
        kdvDahilTotal = Math.round(kdvDahilTotal * scaleToBase * 100) / 100;
      }

      const kdvHaricTotal = kdvDahilTotal / (1 + taxRate / 100);
      const itemTax = kdvDahilTotal - kdvHaricTotal;
      
      total_amount += kdvHaricTotal;
      tax_amount += itemTax;
      grand_total += kdvDahilTotal;

      const kdvHaricPrice = qty > 0 ? kdvHaricTotal / qty : kdvHaricTotal;

      invoiceItems.push({
        product_id: item.product_id,
        product_name: item.product_name,
        barcode: item.barcode,
        quantity: qty,
        unit_price: kdvHaricPrice,
        tax_rate: taxRate,
        tax_amount: itemTax,
        total_price: kdvHaricTotal
      });
    }

    const invoiceNumber = `INV-${new Date().getFullYear()}${String(sale.id).padStart(6, '0')}`;
    const paymentExchangeRate = (baseCurrency !== paymentCurrency && grand_total > 0 && paidAmountTotal > 0)
      ? Number((paidAmountTotal / grand_total).toFixed(6))
      : 1;
    const invoiceExRate = (baseCurrency !== 'TRY' && paymentCurrency === 'TRY' && grand_total > 0 && paidAmountTotal > 0)
      ? Number((paidAmountTotal / grand_total).toFixed(4))
      : (sale.exchange_rate || 1);

    const invoiceResult = await client.query(
      `INSERT INTO sales_invoices 
        (store_id, sale_id, company_id, customer_id, invoice_number, invoice_date, total_amount, tax_amount, grand_total,
         currency, exchange_rate, payment_currency, payment_amount, payment_exchange_rate,
         notes, invoice_type, status, payment_method, is_tax_inclusive, customer_email, tax_number, tax_office,
         address, customer_district, customer_city, customer_country, customer_name, company_title) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28) RETURNING id, invoice_number`,
      [
        storeId, id, sale.company_id || null, sale.customer_id || null, invoiceNumber, new Date(),
        Math.round(total_amount * 100) / 100, Math.round(tax_amount * 100) / 100, Math.round(grand_total * 100) / 100,
        baseCurrency, invoiceExRate, paymentCurrency, paidAmountTotal, paymentExchangeRate,
        `Web Satışı #${id} üzerinden otomatik oluşturuldu.`, 'manual', 'draft', sale.payment_method || 'credit_card',
        false, customerEmail, customerTaxNumber || '11111111111', customerTaxOffice,
        customerAddress, customerDistrict || null, customerCity || null, customerCountry || 'Türkiye',
        sale.customer_name || 'Müşteri', sale.customer_name || 'Müşteri'
      ]
    );

    const invoiceId = invoiceResult.rows[0].id;

    for (const item of invoiceItems) {
      await client.query(
        `INSERT INTO sales_invoice_items 
          (sales_invoice_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [invoiceId, item.product_id, item.product_name, item.barcode, item.quantity, item.unit_price, item.tax_rate, item.tax_amount, item.total_price]
      );
    }

    // Link back to sales record
    await client.query(
      "UPDATE sales SET sales_invoice_id = $1, sales_invoice_number = $2 WHERE id = $3",
      [invoiceId, invoiceNumber, id]
    );

    await client.query("COMMIT");
    res.json({ success: true, invoiceId, invoiceNumber });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// --- Purchase Invoices ---

async function ensureStoreExpenseCenters(storeId: number) {
  await pool.query(`
    ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS keywords TEXT;
    ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS linked_category VARCHAR(100);
    ALTER TABLE store_expense_centers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
  `).catch(() => {});

  const existing = await pool.query(
    "SELECT COUNT(*)::int as cnt FROM store_expense_centers WHERE store_id = $1",
    [storeId]
  );
  if ((existing.rows[0]?.cnt || 0) === 0) {
    for (const def of DEFAULT_EXPENSE_CENTERS) {
      await pool.query(
        `INSERT INTO store_expense_centers (store_id, key, name, is_active)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (store_id, key) DO NOTHING`,
        [storeId, def.key, def.name]
      );
    }
  }
}

function slugifyExpenseCenterKey(name: string): string {
  const trMap: Record<string, string> = {
    'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
    'Ç': 'c', 'Ğ': 'g', 'I': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
  };
  const replaced = String(name || '')
    .split('')
    .map(ch => trMap[ch] || ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return replaced || `center_${Date.now()}`;
}

router.get("/purchase/expense-centers", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    await ensureStoreExpenseCenters(storeId);
    const result = await pool.query(
      "SELECT id, store_id, key, name, keywords, linked_category, is_active, created_at, updated_at FROM store_expense_centers WHERE store_id = $1 AND COALESCE(is_active, true) = true ORDER BY id ASC",
      [storeId]
    );
    res.json(result.rows);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/purchase/expense-centers", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const rawName = String(req.body?.name || '').trim();
    const rawKeywords = req.body?.keywords !== undefined ? String(req.body.keywords || '').trim() : null;
    const rawLinkedCat = req.body?.linked_category !== undefined && req.body.linked_category ? String(req.body.linked_category).trim() : null;
    if (!rawName) {
      return res.status(400).json({ error: "Gider yeri adı zorunludur." });
    }
    await ensureStoreExpenseCenters(storeId);

    const existingByName = await pool.query(
      "SELECT id, store_id, key, name, keywords, linked_category, is_active, created_at, updated_at FROM store_expense_centers WHERE store_id = $1 AND LOWER(TRIM(name)) = LOWER(TRIM($2)) LIMIT 1",
      [storeId, rawName]
    );
    if (existingByName.rows.length > 0) {
      const updated = await pool.query(
        `UPDATE store_expense_centers
         SET is_active = true,
             keywords = COALESCE($1, keywords),
             linked_category = COALESCE($2, linked_category),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 RETURNING *`,
        [rawKeywords || null, rawLinkedCat || null, existingByName.rows[0].id]
      );
      return res.json(updated.rows[0]);
    }

    let baseKey = req.body?.key ? slugifyExpenseCenterKey(req.body.key) : slugifyExpenseCenterKey(rawName);
    let finalKey = baseKey;
    const keyConflict = await pool.query(
      "SELECT 1 FROM store_expense_centers WHERE store_id = $1 AND key = $2 LIMIT 1",
      [storeId, finalKey]
    );
    if (keyConflict.rows.length > 0) {
      finalKey = `${baseKey}_${Date.now().toString().slice(-4)}`;
    }

    const ins = await pool.query(
      `INSERT INTO store_expense_centers (store_id, key, name, keywords, linked_category, is_active)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
      [storeId, finalKey, rawName, rawKeywords || null, rawLinkedCat || null]
    );
    res.status(201).json(ins.rows[0]);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.put("/purchase/expense-centers/:key", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
    const key = String(req.params.key || '').trim();
    if (!key) return res.status(400).json({ error: "Gider yeri anahtarı zorunludur." });
    await ensureStoreExpenseCenters(storeId);

    const existing = await pool.query(
      "SELECT * FROM store_expense_centers WHERE store_id = $1 AND key = $2 LIMIT 1",
      [storeId, key]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Gider yeri bulunamadı." });
    }

    const rawName = req.body?.name !== undefined ? String(req.body.name || '').trim() : existing.rows[0].name;
    if (!rawName) return res.status(400).json({ error: "Gider yeri adı zorunludur." });
    const rawKeywords = req.body?.keywords !== undefined ? (String(req.body.keywords || '').trim() || null) : existing.rows[0].keywords;
    const rawLinkedCat = req.body?.linked_category !== undefined ? (String(req.body.linked_category || '').trim() || null) : existing.rows[0].linked_category;

    const upd = await pool.query(
      `UPDATE store_expense_centers
       SET name = $1, keywords = $2, linked_category = $3, is_active = true, updated_at = CURRENT_TIMESTAMP
       WHERE store_id = $4 AND key = $5 RETURNING *`,
      [rawName, rawKeywords, rawLinkedCat, storeId, key]
    );
    res.json(upd.rows[0]);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/purchase/expense-centers/auto-match", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
    await ensureStoreExpenseCenters(storeId);
    await ensureTreasurySchema(pool);

    const overwriteExisting = Boolean(req.body?.overwriteExisting);

    // 1. Auto-match expense purchase invoices
    const invRes = await pool.query(
      `SELECT pi.id, pi.supplier_name, pi.tax_number, pi.notes, pi.expense_category, pi.expense_center,
              COALESCE(string_agg(pii.product_name, ' '), '') AS line_names
       FROM purchase_invoices pi
       LEFT JOIN purchase_invoice_items pii ON pii.purchase_invoice_id = pi.id
       WHERE pi.store_id = $1 AND COALESCE(pi.is_expense, FALSE) = TRUE
       GROUP BY pi.id`,
      [storeId]
    );

    let matchedInvoicesCount = 0;
    for (const inv of invRes.rows) {
      const texts = [inv.supplier_name, inv.tax_number, inv.notes, inv.line_names];
      const customMatch = await matchCustomExpenseCenter(pool, storeId, texts);
      const detected = customMatch ? null : detectExpenseCategory(inv.supplier_name, inv.tax_number, inv.notes, [inv.line_names]);
      const nextCenter = customMatch?.key || (detected?.isExpense ? detected.expenseCenter : null);
      const nextCat = customMatch?.linkedCategory || (detected?.isExpense ? detected.expenseCategory : null);

      if (!nextCenter) continue;
      const shouldUpdateCenter = overwriteExisting || !inv.expense_center || inv.expense_center === 'other' || inv.expense_center === 'office';
      const targetCenter = shouldUpdateCenter ? nextCenter : inv.expense_center;
      const targetCategory = (!inv.expense_category || overwriteExisting) && nextCat ? nextCat : inv.expense_category;

      if (targetCenter !== inv.expense_center || targetCategory !== inv.expense_category) {
        await pool.query(
          "UPDATE purchase_invoices SET expense_center = $1, expense_category = COALESCE($2, expense_category) WHERE id = $3 AND store_id = $4",
          [targetCenter, targetCategory, inv.id, storeId]
        );
        const mappedTreasuryCat = mapExpenseToTreasuryCategory(targetCategory, targetCenter, customMatch?.linkedCategory || null);
        await pool.query(
          `UPDATE portfolio_transactions
           SET expense_center = $1, category = COALESCE($2, category), updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $3 AND source_type = 'purchase_invoice' AND source_id = $4`,
          [targetCenter, mappedTreasuryCat, storeId, inv.id]
        );
        matchedInvoicesCount++;
      }
    }

    // 2. Auto-match cash/treasury expense transactions
    const txRes = await pool.query(
      `SELECT id, title, description, contact_name, reference_no, category, expense_center
       FROM portfolio_transactions
       WHERE store_id = $1 AND type = 'expense'`,
      [storeId]
    );

    let matchedTransactionsCount = 0;
    for (const tx of txRes.rows) {
      const texts = [tx.title, tx.description, tx.contact_name, tx.reference_no];
      const customMatch = await matchCustomExpenseCenter(pool, storeId, texts);
      const detected = customMatch ? null : detectExpenseCategory(tx.title, null, tx.description, [tx.contact_name, tx.reference_no]);
      const nextCenter = customMatch?.key || (detected?.isExpense ? detected.expenseCenter : null);
      if (!nextCenter) continue;

      const shouldUpdateCenter = overwriteExisting || !tx.expense_center || tx.expense_center === 'other';
      const targetCenter = shouldUpdateCenter ? nextCenter : tx.expense_center;
      const targetTreasuryCat = customMatch?.linkedCategory
        ? mapExpenseToTreasuryCategory(null, targetCenter, customMatch.linkedCategory)
        : (detected?.isExpense ? mapExpenseToTreasuryCategory(detected.expenseCategory, targetCenter, null) : tx.category);

      if (targetCenter !== tx.expense_center || (targetTreasuryCat && targetTreasuryCat !== tx.category)) {
        await pool.query(
          `UPDATE portfolio_transactions
           SET expense_center = $1,
               category = CASE WHEN category = 'other' OR category = 'rent_utilities' OR $4 = TRUE THEN COALESCE($2, category) ELSE category END,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 AND store_id = $5`,
          [targetCenter, targetTreasuryCat, tx.id, Boolean(customMatch?.linkedCategory || overwriteExisting), storeId]
        );
        matchedTransactionsCount++;
      }
    }

    res.json({
      success: true,
      matchedInvoicesCount,
      matchedTransactionsCount,
      message: `${matchedInvoicesCount} gider faturası ve ${matchedTransactionsCount} kasa/gider hareketi gider yerleriyle eşleştirildi.`
    });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/purchase/expense-centers/:key", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
    const key = String(req.params.key || '').trim();
    if (!key) return res.status(400).json({ error: "Gider yeri anahtarı zorunludur." });
    const isDefault = DEFAULT_EXPENSE_CENTERS.some(d => d.key === key);
    if (isDefault) {
      return res.status(400).json({ error: "Varsayılan gider yerleri silinemez." });
    }
    const delRes = await pool.query(
      "DELETE FROM store_expense_centers WHERE store_id = $1 AND key = $2 RETURNING id, key, name",
      [storeId, key]
    );
    if (delRes.rows.length === 0) {
      return res.status(404).json({ error: "Gider yeri bulunamadı." });
    }
    res.json({ success: true, deleted: delRes.rows[0] });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/purchase", async (req: any, res) => {
  try {
    await ensureInvoiceQueryColumns();
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const { search, startDate, endDate } = req.query;

    let query = `
      SELECT pi.*, 
             COALESCE(pi.operator_status, 'completed') as operator_status,
             COALESCE(NULLIF(TRIM(pi.invoice_number), ''), NULLIF(TRIM(pi.document_number), '')) as invoice_number,
             c.title as company_name,
             COALESCE((
               SELECT SUM(COALESCE(r_pii.reserved_quantity, 0))
               FROM purchase_invoice_items r_pii
               WHERE r_pii.purchase_invoice_id = pi.id
             ), 0) as total_reserved_qty,
             EXISTS (
               SELECT 1 FROM purchase_invoice_items r_pii
               WHERE r_pii.purchase_invoice_id = pi.id AND COALESCE(r_pii.reserved_quantity, 0) > 0
             ) as has_reserved_items,
             (
               SELECT COALESCE(json_agg(json_build_object(
                 'id', pii.id,
                 'product_id', pii.product_id,
                 'suggested_product_id', pii.suggested_product_id,
                 'suggested_product_name', p_sug.name,
                 'suggested_product_barcode', p_sug.barcode,
                 'suggested_product_code', COALESCE(p_sug.product_code, p_sug.sku, ''),
                 'suggested_product_stock', p_sug.stock_quantity,
                 'match_status', pii.match_status,
                 'match_note', pii.match_note,
                 'reserved_quantity', COALESCE(pii.reserved_quantity, 0),
                 'reserved_for', pii.reserved_for,
                 'product_name', pii.product_name,
                 'barcode', pii.barcode,
                 'product_code', pii.product_code,
                 'matched_product_name', p_match.name,
                 'matched_product_barcode', p_match.barcode,
                 'matched_product_code', COALESCE(p_match.product_code, p_match.sku, ''),
                 'matched_product_stock', p_match.stock_quantity,
                 'quantity', pii.quantity,
                 'unit_code', pii.unit_code,
                 'system_quantity', pii.system_quantity,
                 'system_unit_code', pii.system_unit_code,
                 'unit_price', pii.unit_price,
                 'tax_rate', pii.tax_rate,
                 'tax_amount', pii.tax_amount,
                 'total_price', pii.total_price,
                 'variant_id', pii.variant_id,
                 'variant_name', pii.variant_name,
                 'is_excluded', COALESCE(pii.is_excluded, FALSE)
               ) ORDER BY pii.id), '[]'::json)
               FROM purchase_invoice_items pii
               LEFT JOIN products p_match ON pii.product_id = p_match.id
               LEFT JOIN products p_sug ON pii.suggested_product_id = p_sug.id
               WHERE pii.purchase_invoice_id = pi.id
             ) as items,
              EXISTS (
                SELECT 1 FROM purchase_invoices pi_older
                WHERE pi_older.store_id = pi.store_id
                  AND pi_older.id != pi.id
                  AND pi_older.invoice_date::date > pi.invoice_date::date
                  AND (
                    pi_older.created_at < pi.created_at
                    OR ((pi.status = 'pending' OR COALESCE(pi.operator_status, 'completed') = 'pending') AND pi_older.status IN ('approved', 'completed') AND COALESCE(pi_older.operator_status, 'completed') = 'completed')
                  )
              ) as is_out_of_sequence,
              (
                DATE_TRUNC('month', pi.invoice_date::date) < DATE_TRUNC('month', CURRENT_DATE)
                AND (
                  pi.status = 'pending'
                  OR COALESCE(pi.operator_status, 'completed') = 'pending'
                  OR DATE_TRUNC('month', pi.invoice_date::date) < DATE_TRUNC('month', COALESCE(pi.created_at, CURRENT_TIMESTAMP)::date)
                )
              ) as is_prev_month_carryover
       FROM purchase_invoices pi 
       LEFT JOIN companies c ON pi.company_id = c.id 
       WHERE pi.store_id = $1
     `;
     const params: any[] = [storeId];
 
     if (search && String(search).trim() !== '') {
       const searchTerms = String(search).split(/\s+/).filter(Boolean);
       searchTerms.forEach(rawTerm => {
         const term = rawTerm.replace(/^#+/, '') || rawTerm;
         const pLen = params.length + 1;
         query += ` AND (
           pi.id::text LIKE $${pLen} OR
           ${getTurkishSearchSnippet('pi.invoice_number', pLen)} OR 
           ${getTurkishSearchSnippet('pi.document_number', pLen)} OR
           ${getTurkishSearchSnippet('pi.supplier_name', pLen)} OR
           ${getTurkishSearchSnippet('pi.ettn', pLen)} OR
           ${getTurkishSearchSnippet('pi.notes', pLen)} OR
           ${getTurkishSearchSnippet('pi.waybill_number', pLen)} OR
           ${getTurkishSearchSnippet('pi.tax_number', pLen)} OR
           ${getTurkishSearchSnippet('pi.tax_office', pLen)} OR
           ${getTurkishSearchSnippet('pi.address', pLen)} OR
           ${getTurkishSearchSnippet('pi.payment_method', pLen)} OR
           ${getTurkishSearchSnippet('pi.payment_status', pLen)} OR
           ${getTurkishSearchSnippet('pi.status', pLen)} OR
           ${getTurkishSearchSnippet('pi.integration_status', pLen)} OR
           ${getTurkishSearchSnippet('pi.e_document_type', pLen)} OR
           ${getTurkishSearchSnippet('pi.expense_category', pLen)} OR
           ${getTurkishSearchSnippet('pi.expense_center', pLen)} OR
           ${getTurkishSearchSnippet('pi.currency', pLen)} OR
           pi.total_amount::text LIKE $${pLen} OR
           pi.tax_amount::text LIKE $${pLen} OR
           pi.grand_total::text LIKE $${pLen} OR
           TO_CHAR(pi.invoice_date, 'DD.MM.YYYY') LIKE $${pLen} OR
           TO_CHAR(pi.invoice_date, 'DD/MM/YYYY') LIKE $${pLen} OR
           TO_CHAR(pi.invoice_date, 'DD/MM/YY') LIKE $${pLen} OR
           pi.invoice_date::text LIKE $${pLen} OR
           ${getTurkishSearchSnippet('c.title', pLen)} OR
           ${getTurkishSearchSnippet('c.tax_number', pLen)} OR
           ${getTurkishSearchSnippet('c.tax_office', pLen)} OR
           ${getTurkishSearchSnippet('c.address', pLen)} OR
           ${getTurkishSearchSnippet('c.phone', pLen)} OR
           ${getTurkishSearchSnippet('c.email', pLen)} OR
           EXISTS (
             SELECT 1 FROM purchase_invoice_items sub_pii 
             WHERE sub_pii.purchase_invoice_id = pi.id 
             AND (
               ${getTurkishSearchSnippet('sub_pii.product_name', pLen)} OR
               ${getTurkishSearchSnippet('sub_pii.barcode', pLen)} OR
               ${getTurkishSearchSnippet('sub_pii.product_code', pLen)} OR
               ${getTurkishSearchSnippet('sub_pii.variant_name', pLen)} OR
               ${getTurkishSearchSnippet("COALESCE(sub_pii.reserved_for, '')", pLen)} OR
               sub_pii.unit_price::text LIKE $${pLen} OR
               sub_pii.total_price::text LIKE $${pLen}
             )
           )
         )`;
         params.push(normalizeTurkishParam(term));
       });
     }
 
     if (startDate && (!search || search.trim() === '')) {
       params.push(startDate);
       query += ` AND (pi.invoice_date::date >= $${params.length}::date OR (pi.invoice_date::timestamptz AT TIME ZONE 'Europe/Istanbul')::date >= $${params.length}::date OR pi.status = 'pending' OR COALESCE(pi.operator_status, 'completed') = 'pending')`;
     }

    if (endDate && (!search || search.trim() === '')) {
      params.push(endDate);
      query += ` AND (pi.invoice_date::date <= $${params.length}::date OR (pi.invoice_date::timestamptz AT TIME ZONE 'Europe/Istanbul')::date <= $${params.length}::date OR COALESCE(pi.operator_status, 'completed') = 'pending')`;
    }

    query += `
      ORDER BY
        CASE WHEN COALESCE(pi.operator_status, 'completed') = 'pending' THEN 0 ELSE 1 END ASC,
        CASE WHEN COALESCE(pi.operator_status, 'completed') = 'pending' AND EXISTS (
          SELECT 1 FROM purchase_invoices pi_older
          WHERE pi_older.store_id = pi.store_id
            AND pi_older.id != pi.id
            AND pi_older.invoice_date::date > pi.invoice_date::date
            AND COALESCE(pi_older.operator_status, 'completed') = 'completed'
        ) THEN 0 ELSE 1 END ASC,
        pi.invoice_date DESC,
        pi.created_at DESC,
        pi.id DESC
    `;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/purchase/:id", async (req: any, res) => {
  try {
    await ensureInvoiceQueryColumns();
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const isSuperAdmin = req.user?.role === "superadmin";
    let query = `
      SELECT pi.*, COALESCE(pi.operator_status, 'completed') as operator_status, c.title as company_name 
      FROM purchase_invoices pi 
      LEFT JOIN companies c ON pi.company_id = c.id 
      WHERE pi.id = $1 AND (pi.store_id = $2 OR $3 = TRUE)
    `;
    let params = [req.params.id, storeId, isSuperAdmin];
    
    const invoiceResult = await pool.query(query, params);
    
    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({ error: "Invoice not found" });
    }
    
    const invoice = invoiceResult.rows[0];
    
    let itemsResult = await pool.query(
      `SELECT pii.*,
              p.product_code as system_product_code, p.sku as system_sku,
              p.name as matched_product_name, p.barcode as matched_product_barcode, p.stock_quantity as matched_product_stock,
              p_sug.name as suggested_product_name, p_sug.barcode as suggested_product_barcode,
              COALESCE(p_sug.product_code, p_sug.sku, '') as suggested_product_code,
              p_sug.stock_quantity as suggested_product_stock
       FROM purchase_invoice_items pii
       LEFT JOIN products p ON pii.product_id = p.id
       LEFT JOIN products p_sug ON pii.suggested_product_id = p_sug.id
       WHERE pii.purchase_invoice_id = $1
       ORDER BY pii.id ASC`,
      [req.params.id]
    );
    
    let items = itemsResult.rows;

    // Only fetch from e-invoice service if there are NO items yet recorded for this invoice!
    if (invoice.ettn && (!items || items.length === 0)) {
       try {
         const isShopLp = await isShopLPStore(pool, invoice.store_id);
         const service = await getEInvoiceService(invoice.store_id);
         if (service) {
           const details = await service.getInvoiceDetailsByUuid(invoice.ettn);
           if (details) {
              const parsedLines = parseOfficialInvoiceLines(details);
              const extraTexts = parsedLines.map(l => l.productName).filter(Boolean);

              // Verify expense classification first
              let isInvoiceExpense = invoice.is_expense === true;
              let invExpenseCategory = invoice.expense_category;
              let invExpenseCenter = invoice.expense_center;
              const stageForOperatorApproval = isShopLp && invoice.operator_status === 'pending';

              if (!isInvoiceExpense) {
                const expenseCheck = await resolveExpenseClassification(pool, invoice.store_id, {
                  supplierTitle: invoice.supplier_name,
                  supplierVkn: invoice.tax_number,
                  companyId: invoice.company_id,
                  pinToCompany: !stageForOperatorApproval,
                  extraTexts
                });
                if (expenseCheck.isExpense) {
                  invExpenseCategory = invExpenseCategory || expenseCheck.expenseCategory;
                  invExpenseCenter = invExpenseCenter || expenseCheck.expenseCenter;
                  if (stageForOperatorApproval) {
                    await pool.query(
                      "UPDATE purchase_invoices SET suggested_is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE id = $3",
                      [invExpenseCategory, invExpenseCenter, invoice.id]
                    );
                    invoice.suggested_is_expense = true;
                    invoice.expense_category = invExpenseCategory;
                    invoice.expense_center = invExpenseCenter;
                  } else {
                    isInvoiceExpense = true;
                    await pool.query(
                      "UPDATE purchase_invoices SET is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE id = $3",
                      [invExpenseCategory, invExpenseCenter, invoice.id]
                    );
                    invoice.is_expense = true;
                    invoice.expense_category = invExpenseCategory;
                    invoice.expense_center = invExpenseCenter;
                  }
                }
              }

              if (parsedLines.length > 0) {
                 for (const pl of parsedLines) {
                   const { productName, sellerCode, buyerCode, barcode, qty, up, tr, taxAmount, lineTotal, isExcluded } = pl;

                   if (isExcluded) {
                     await pool.query(
                       `INSERT INTO purchase_invoice_items
                        (purchase_invoice_id, product_id, match_status, match_note, product_name, barcode, product_code, quantity, unit_price, tax_rate, tax_amount, total_price, is_excluded)
                        VALUES ($1, NULL, 'excluded', 'Bilgi Satırı (Toplamdan Hariç)', $2, NULL, $3, $4, $5, 0, 0, 0, true)`,
                       [invoice.id, productName, sellerCode || buyerCode || null, qty, up]
                     );
                     continue;
                   }

                   if (stageForOperatorApproval) {
                     // Read-only match hint ONLY on pending shopLP invoice (no product create, no stock update)
                     const sanitized = sanitizeInvoiceItemCodes(barcode, sellerCode, buyerCode, sellerCode || buyerCode);
                     const match = await findMatchingProduct(pool, invoice.store_id, {
                       supplierVkn: invoice.tax_number,
                       productName,
                       barcode: sanitized.barcode,
                       productCode: sanitized.productCode,
                       sellerCode,
                       buyerCode
                     });
                     const isFee = !match && isNonStockFeeOrServiceItem(productName);
                     const matchNote = match
                       ? `Önerilen Eşleşme (${match.matchType}): ${match.name}`
                       : (isFee ? 'Hizmet / Kargo / Masraf Kalemi' : 'Yeni / Eşleşmemiş Kalem');

                     await pool.query(
                       `INSERT INTO purchase_invoice_items
                        (purchase_invoice_id, product_id, suggested_product_id, match_status, match_note, product_name, barcode, product_code, quantity, unit_price, tax_rate, tax_amount, total_price, is_excluded)
                        VALUES ($1, NULL, $2, 'pending', $3, $4, $5, $6, $7, $8, $9, $10, $11, false)`,
                       [invoice.id, match?.productId || null, matchNote, productName, sanitized.barcode, sanitized.productCode, qty, up, tr, taxAmount, lineTotal]
                     );
                     continue;
                   }

                   if (isInvoiceExpense) {
                     // EXPENSE INVOICE: NEVER match/create products, NEVER alter stock!
                     await pool.query(
                       `INSERT INTO purchase_invoice_items 
                        (purchase_invoice_id, product_id, match_status, product_name, barcode, product_code, quantity, unit_price, tax_rate, tax_amount, total_price, is_excluded) 
                        VALUES ($1, $2, 'skipped', $3, $4, $5, $6, $7, $8, $9, $10, false)`,
                       [invoice.id, null, productName, null, null, qty, up, tr, taxAmount, lineTotal]
                     );
                     continue;
                   }

                   // 5-Tier Intelligent matching or automatic invoice product creation:
                   const resolved = await findOrCreateProductForInvoiceItem(pool, invoice.store_id, {
                     supplierVkn: invoice.tax_number,
                     productName,
                     barcode,
                     productCode: sellerCode || buyerCode,
                     sellerCode,
                     buyerCode,
                     unitPrice: up,
                     taxRate: tr,
                     currency: invoice.currency || 'TRY'
                   });

                   const productId = resolved.productId;
                   const finalBarcode = resolved.barcode;
                   const finalProductCode = resolved.productCode;

                   // Auto save supplier mapping when matched to an existing inventory product
                   if (invoice.tax_number && productName && productId && !resolved.autoCreated) {
                     await saveSupplierMapping(pool, invoice.store_id, invoice.tax_number, productName, productId, finalProductCode);
                   }

                   await pool.query(
                     `INSERT INTO purchase_invoice_items 
                      (purchase_invoice_id, product_id, match_status, product_name, barcode, product_code, quantity, unit_price, tax_rate, tax_amount, total_price, is_excluded) 
                      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false)`,
                     [invoice.id, productId, productId ? 'matched' : 'unmatched', productName, finalBarcode, finalProductCode, qty, up, tr, taxAmount, lineTotal]
                   );

                   // Check if stock movement already recorded for this product on this invoice to prevent double addition
                   const existingMov = await pool.query(
                     "SELECT 1 FROM stock_movements WHERE store_id = $1 AND invoice_id = $2 AND source = 'purchase_invoice' AND product_id = $3 LIMIT 1",
                     [invoice.store_id, invoice.id, productId]
                   );
                   if (productId && existingMov.rows.length === 0) {
                     await pool.query(
                       "UPDATE products SET stock_quantity = stock_quantity + $1, cost_price = $2, cost_currency = $3 WHERE id = $4",
                       [qty, up, invoice.currency || 'TRY', productId]
                     );
                     await addStockMovement(
                       pool,
                       invoice.store_id,
                       productId,
                       'in',
                       qty,
                       'purchase_invoice',
                       `Alış Faturası: ${invoice.invoice_number}`,
                       up,
                       invoice.supplier_name || invoice.company_name,
                       invoice.currency,
                       null,
                       invoice.id,
                       'purchase',
                       invoice.invoice_number,
                       invoice.invoice_date || invoice.created_at || new Date()
                     );
                   }
                 }

                 const refetched = await pool.query(
                   `SELECT pii.*,
                           p.product_code as system_product_code, p.sku as system_sku,
                           p.name as matched_product_name, p.barcode as matched_product_barcode, p.stock_quantity as matched_product_stock,
                           p_sug.name as suggested_product_name, p_sug.barcode as suggested_product_barcode,
                           COALESCE(p_sug.product_code, p_sug.sku, '') as suggested_product_code,
                           p_sug.stock_quantity as suggested_product_stock
                    FROM purchase_invoice_items pii
                    LEFT JOIN products p ON pii.product_id = p.id
                    LEFT JOIN products p_sug ON pii.suggested_product_id = p_sug.id
                    WHERE pii.purchase_invoice_id = $1
                    ORDER BY pii.id ASC`,
                   [invoice.id]
                 );
                 items = refetched.rows;
              }
           }
         }
       } catch (err: any) {
         console.error("[ON-THE-FLY-ITEMS-SYNC] Error:", err);
       }
    }
    
    // On-the-fly official e-Fatura financial integrity check (ONLY if NOT explicitly revised by operator):
    if (invoice.ettn && !Boolean(invoice.operator_revised) && Array.isArray(items) && items.length > 0) {
      try {
        const activeItems = items.filter((it: any) => !Boolean(it.is_excluded));
        const itemsSumExcl = activeItems.reduce((s: number, it: any) => s + (Number(it.total_price) || 0), 0);
        const itemsSumTax = activeItems.reduce((s: number, it: any) => s + (Number(it.tax_amount) || 0), 0);
        const itemsSumQtyPrice = activeItems.reduce((s: number, it: any) => s + ((Number(it.quantity) || 0) * (Number(it.unit_price) || 0)), 0);
        const storedBase = Number(invoice.total_amount || 0);
        const storedTax = Number(invoice.tax_amount || 0);
        const storedGrand = Number(invoice.grand_total || 0);
        const hasLineDrift =
          Boolean(invoice.is_tax_inclusive) ||
          Math.abs((storedBase + storedTax) - storedGrand) > 0.25 ||
          Math.abs((itemsSumExcl + itemsSumTax) - storedGrand) > 0.25 ||
          Math.abs(itemsSumQtyPrice - itemsSumExcl) > 0.25 ||
          String(invoice.invoice_number || invoice.document_number || '').toUpperCase().includes('DP02026000014423');

        if (hasLineDrift) {
          const healRes = await syncOfficialEInvoiceFinancials(invoice);
          if (healRes?.repaired) {
            invoice.total_amount = healRes.officialBase;
            invoice.tax_amount = healRes.officialTax;
            invoice.grand_total = healRes.officialGrand;
            invoice.is_tax_inclusive = false;
            const healedItemsRes = await pool.query(
              `SELECT pii.*,
                      p.product_code as system_product_code, p.sku as system_sku,
                      p.name as matched_product_name, p.barcode as matched_product_barcode, p.stock_quantity as matched_product_stock,
                      p_sug.name as suggested_product_name, p_sug.barcode as suggested_product_barcode,
                      COALESCE(p_sug.product_code, p_sug.sku, '') as suggested_product_code,
                      p_sug.stock_quantity as suggested_product_stock
               FROM purchase_invoice_items pii
               LEFT JOIN products p ON pii.product_id = p.id
               LEFT JOIN products p_sug ON pii.suggested_product_id = p_sug.id
               WHERE pii.purchase_invoice_id = $1
               ORDER BY pii.id ASC`,
              [invoice.id]
            );
            items = healedItemsRes.rows;
          }
        }
      } catch (healErr: any) {
        console.warn(`[GET /purchase/${invoice.id}] Official e-Fatura financial check warning:`, healErr?.message || healErr);
      }
    }

    invoice.items = items;
    res.json(invoice);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/purchase", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const {
      invoice_number, invoice_date, company_id, waybill_number, tax_number, tax_office,
      address, total_amount, tax_amount, grand_total, currency, exchange_rate, notes,
      supplier_name, is_expense, expense_category, expense_center, items, status, is_tax_inclusive,
      payment_method, payment_status,
      financial_account_id, financial_account_name,
      check_note_no, check_due_date, check_instrument_type, check_bank_name
    } = req.body;

    const itemExtraTexts = Array.isArray(items) ? items.map((i: any) => i?.product_name).filter(Boolean) : [];
    const explicitNonExpense = is_expense === false || is_expense === 'false';
    let finalIsExpense = is_expense === true || is_expense === 'true';
    let finalExpenseCategory = expense_category || null;
    let finalExpenseCenter = expense_center || null;

    if (!finalIsExpense && !explicitNonExpense) {
      const expenseCheck = await resolveExpenseClassification(pool, storeId, {
        supplierTitle: supplier_name,
        supplierVkn: tax_number,
        companyId: company_id,
        pinToCompany: true,
        extraTexts: itemExtraTexts
      });
      if (expenseCheck.isExpense) {
        finalIsExpense = true;
        finalExpenseCategory = finalExpenseCategory || expenseCheck.expenseCategory;
        finalExpenseCenter = finalExpenseCenter || expenseCheck.expenseCenter;
      }
    } else if (finalIsExpense) {
      if (!finalExpenseCenter) {
        const customMatch = await matchCustomExpenseCenter(pool, storeId, [supplier_name, tax_number, notes, ...itemExtraTexts]);
        if (customMatch) {
          finalExpenseCenter = customMatch.key;
          finalExpenseCategory = finalExpenseCategory || customMatch.linkedCategory;
        }
      }
      // Pin manual expense to company
      if (company_id || tax_number) {
        try {
          if (company_id) {
            await pool.query(
              "UPDATE companies SET is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE id = $3",
              [finalExpenseCategory, finalExpenseCenter, company_id]
            );
          } else if (tax_number) {
            await pool.query(
              "UPDATE companies SET is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE store_id = $3 AND tax_number = $4",
              [finalExpenseCategory, finalExpenseCenter, storeId, tax_number]
            );
          }
        } catch (e) {
          console.error("Error pinning manual expense to company:", e);
        }
      }
    }

    const finalIsTaxInclusive = is_tax_inclusive === true || is_tax_inclusive === 'true';

    // Calculate total_amount, tax_amount, grand_total if they are 0 or not provided (skipping is_excluded lines)
    let calculatedTotalAmount = Number(total_amount) || 0;
    let calculatedTaxAmount = Number(tax_amount) || 0;
    let calculatedGrandTotal = Number(grand_total) || 0;

    if ((calculatedGrandTotal === 0 || calculatedTotalAmount === 0) && items && Array.isArray(items)) {
      let subtotal = 0;
      let taxTotal = 0;
      for (const item of items) {
        if (Boolean(item.is_excluded)) continue;
        const qty = Number(item.quantity) || 0;
        const price = Number(item.unit_price) || 0;
        const taxRate = Number(item.tax_rate) || 0;
        
        if (finalIsTaxInclusive) {
          const itemTotalIncl = qty * price;
          const itemTotalExcl = itemTotalIncl / (1 + (taxRate / 100));
          const itemTax = itemTotalIncl - itemTotalExcl;
          subtotal += itemTotalExcl;
          taxTotal += itemTax;
        } else {
          const itemTotal = qty * price;
          const itemTax = itemTotal * (taxRate / 100);
          subtotal += itemTotal;
          taxTotal += itemTax;
        }
      }
      calculatedTotalAmount = Number(subtotal.toFixed(2));
      calculatedTaxAmount = Number(taxTotal.toFixed(2));
      calculatedGrandTotal = Number((subtotal + taxTotal).toFixed(2));
    }

    const rawRate = req.body.exchange_rate ?? req.body.exchangeRate;
    let cleanExchangeRate = 1;
    if (rawRate !== undefined && rawRate !== null) {
      const parsed = parseFloat(String(rawRate).replace(',', '.').trim());
      if (!isNaN(parsed) && parsed > 0) {
        cleanExchangeRate = parsed;
      }
    }
    const finalCurrency = (currency || 'TRY').toUpperCase();

    const effectivePaymentMethod = payment_method || (payment_status === 'paid' ? 'cash' : 'term');
    const effectiveIsPaid = isSettlementPaid(effectivePaymentMethod, payment_status, status);
    const effectivePaymentStatus = effectiveIsPaid ? 'paid' : 'unpaid';

    const invoiceRes = await pool.query(
      `INSERT INTO purchase_invoices 
       (store_id, company_id, invoice_number, waybill_number, tax_number, tax_office, address, 
        invoice_date, total_amount, tax_amount, grand_total, currency, exchange_rate, notes, 
        supplier_name, is_expense, expense_category, expense_center, status, is_tax_inclusive, payment_method, payment_status, operator_status, operator_processed_at,
        financial_account_id, financial_account_name, check_note_no, check_due_date, check_instrument_type, check_bank_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, 'completed', NOW(), $23, $24, $25, $26, $27, $28) RETURNING *`,
      [
        storeId, company_id || null, invoice_number || `P-${Date.now()}`, waybill_number || null,
        tax_number || null, tax_office || null, address || null, invoice_date || new Date(),
        calculatedTotalAmount, calculatedTaxAmount, calculatedGrandTotal, finalCurrency, cleanExchangeRate,
        notes || null, supplier_name || null, finalIsExpense, finalExpenseCategory, finalExpenseCenter, status || 'pending',
        finalIsTaxInclusive, effectivePaymentMethod, effectivePaymentStatus,
        effectiveIsPaid && financial_account_id ? Number(financial_account_id) : null,
        effectiveIsPaid && financial_account_name ? String(financial_account_name).trim() : null,
        effectiveIsPaid && check_note_no ? String(check_note_no).trim() : null,
        effectiveIsPaid && check_due_date ? check_due_date : null,
        effectiveIsPaid && check_instrument_type ? check_instrument_type : null,
        effectiveIsPaid && check_bank_name ? String(check_bank_name).trim() : null
      ]
    );

    let invoice = invoiceRes.rows[0];

    // Add transaction to current account if company exists
    let finalCompanyId = company_id || null;
    if (!finalCompanyId && tax_number) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND tax_number = $2 LIMIT 1", [storeId, String(tax_number).trim()]);
      if (compRes.rows.length > 0) finalCompanyId = compRes.rows[0].id;
    }
    if (!finalCompanyId && supplier_name) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1", [storeId, String(supplier_name).trim()]);
      if (compRes.rows.length > 0) finalCompanyId = compRes.rows[0].id;
    }

    if (finalCompanyId && !company_id) {
      await pool.query("UPDATE purchase_invoices SET company_id = $1 WHERE id = $2", [finalCompanyId, invoice.id]);
      invoice.company_id = finalCompanyId;
    }

    const purchTreasuryRes = await syncPurchaseInvoiceTreasury(pool, {
      storeId: Number(storeId),
      invoiceId: Number(invoice.id),
      invoiceNumber: invoice.invoice_number,
      invoiceDate: invoice_date || new Date(),
      grandTotal: calculatedGrandTotal,
      currency: finalCurrency,
      exchangeRate: cleanExchangeRate,
      paymentMethod: effectivePaymentMethod,
      paymentStatus: effectivePaymentStatus,
      status: status || 'pending',
      isExpense: finalIsExpense,
      expenseCategory: finalExpenseCategory,
      expenseCenter: finalExpenseCenter,
      companyId: finalCompanyId || null,
      supplierName: supplier_name || null,
      financialAccountId: financial_account_id ? Number(financial_account_id) : null,
      financialAccountName: financial_account_name || null,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });

    const effectiveSyncedPayMethod = purchTreasuryRes.marketplacePlatform
      ? (purchTreasuryRes.resolvedPaymentMethod || 'marketplace_vault')
      : effectivePaymentMethod;
    const effectiveSyncedPayStatus = purchTreasuryRes.marketplacePlatform
      ? 'paid'
      : effectivePaymentStatus;

    const updInvTreasury = await pool.query(
      `UPDATE purchase_invoices
       SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3,
           payment_method = $4, payment_status = $5
       WHERE id = $6 RETURNING *`,
      [
        purchTreasuryRes.financialAccountId,
        purchTreasuryRes.financialAccountName,
        purchTreasuryRes.checkNoteId,
        effectiveSyncedPayMethod,
        effectiveSyncedPayStatus,
        invoice.id
      ]
    );
    if (updInvTreasury.rows.length > 0) invoice = updInvTreasury.rows[0];

    if (finalCompanyId && !isCancelledOrDraftStatus(status)) {
      console.log(`Adding current account transaction for company ${finalCompanyId}, invoice ${invoice.id}, amount ${calculatedGrandTotal}`);
      await pool.query(
        `INSERT INTO current_account_transactions 
          (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, transaction_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [storeId, finalCompanyId, invoice.id, 'credit', calculatedGrandTotal, finalCurrency, cleanExchangeRate, `Alış Faturası: ${invoice_number || invoice.invoice_number}`, invoice_date || new Date()]
      );

      if (purchTreasuryRes.isPaid) {
        await pool.query(
          `INSERT INTO current_account_transactions 
            (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name, check_note_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            storeId, finalCompanyId, invoice.id, 'debt', calculatedGrandTotal, finalCurrency, cleanExchangeRate,
            purchTreasuryRes.marketplacePlatform
              ? `Pazaryeri Hakediş Mahsubu: ${invoice_number || invoice.invoice_number}`
              : `Alış Faturası Ödemesi: ${invoice_number || invoice.invoice_number}${effectiveSyncedPayMethod ? ` (${effectiveSyncedPayMethod})` : ''}`,
            effectiveSyncedPayMethod, invoice_date || new Date(),
            purchTreasuryRes.financialAccountId, purchTreasuryRes.financialAccountName, purchTreasuryRes.checkNoteId
          ]
        );
      }
    }

    const affectedProductIds: number[] = [];
    if (items && Array.isArray(items) && items.length > 0) {
      const processedInvoiceItems: any[] = [];
      for (const item of items) {
        const isExcluded = Boolean(item.is_excluded);
        const qty = Number(item.quantity) || 0;
        const price = Number(item.unit_price) || 0;
        const taxRate = isExcluded ? 0 : (Number(item.tax_rate) || 0);
        
        let itemTaxAmount = 0;
        let itemTotalPrice = 0;
        
        if (!isExcluded) {
          if (finalIsTaxInclusive) {
            const itemTotalIncl = qty * price;
            const itemTotalExcl = itemTotalIncl / (1 + (taxRate / 100));
            itemTaxAmount = itemTotalIncl - itemTotalExcl;
            itemTotalPrice = itemTotalExcl;
          } else {
            const itemTotalExcl = qty * price;
            itemTaxAmount = itemTotalExcl * (taxRate / 100);
            itemTotalPrice = itemTotalExcl;
          }
        }

        let resolvedProductId = null;
        let resolvedBarcode = null;
        let resolvedProductCode = null;
        const qtyToStockPreview = (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : qty;
        const unitCostForCreate = qtyToStockPreview > 0 && itemTotalPrice > 0
          ? Number((itemTotalPrice / qtyToStockPreview).toFixed(4))
          : (finalIsTaxInclusive && taxRate > 0 ? Number((price / (1 + taxRate / 100)).toFixed(4)) : price);

        if (!finalIsExpense && !isExcluded) {
          const resProd = await resolveProductInfo(pool, storeId, item.product_id, item.barcode, item.product_code, item.product_name);
          resolvedProductId = resProd.productId;
          resolvedBarcode = resProd.barcode;
          resolvedProductCode = resProd.productCode || item.product_code || null;

          if (!resolvedProductId && item.product_name) {
            const resolved = await findOrCreateProductForInvoiceItem(pool, storeId, {
              supplierVkn: tax_number,
              productName: item.product_name,
              barcode: item.barcode,
              productCode: item.product_code,
              unitPrice: unitCostForCreate,
              taxRate,
              currency: currency || 'TRY',
              unitCode: item.system_unit_code || item.unit_code || 'Adet'
            });
            if (resolved.productId) {
              resolvedProductId = resolved.productId;
              resolvedBarcode = resolved.barcode || resolvedBarcode;
              resolvedProductCode = resolved.productCode || resolvedProductCode;
            }
          }
        }

        processedInvoiceItems.push({
          rawItem: item,
          isExcluded,
          resolvedProductId,
          resolvedBarcode,
          resolvedProductCode,
          qty,
          price,
          taxRate,
          itemTaxAmount,
          itemTotalPrice
        });
      }

      if (processedInvoiceItems.length > 0) {
        const valueStrings: string[] = [];
        const queryParams: any[] = [];
        let pIdx = 1;

        for (const pItem of processedInvoiceItems) {
          const item = pItem.rawItem;
          const resQty = !finalIsExpense && !pItem.isExcluded && Number(item.reserved_quantity) > 0 ? Number(item.reserved_quantity) : 0;
          const resFor = !finalIsExpense && !pItem.isExcluded && resQty > 0 && item.reserved_for ? String(item.reserved_for).trim() : null;
          valueStrings.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
          queryParams.push(
            invoice.id,
            pItem.resolvedProductId,
            item.product_name || 'Bilinmeyen Ürün',
            pItem.resolvedBarcode || null,
            pItem.resolvedProductCode,
            pItem.qty,
            item.unit_code || 'Adet',
            (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : null,
            item.system_unit_code || null,
            pItem.price,
            pItem.taxRate,
            pItem.itemTaxAmount,
            pItem.itemTotalPrice,
            item.variant_id || null,
            item.variant_name || null,
            resQty,
            resFor,
            pItem.isExcluded
          );
        }

        await pool.query(
          `INSERT INTO purchase_invoice_items 
           (purchase_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, system_quantity, system_unit_code, unit_price, tax_rate, tax_amount, total_price, variant_id, variant_name, reserved_quantity, reserved_for, is_excluded)
           VALUES ${valueStrings.join(", ")}`,
          queryParams
        );
      }

      for (const pItem of processedInvoiceItems) {
        const item = pItem.rawItem;
        const resolvedProductId = pItem.resolvedProductId;
        const resolvedProductCode = pItem.resolvedProductCode;

        if (resolvedProductId && !finalIsExpense && !pItem.isExcluded) {
          affectedProductIds.push(Number(resolvedProductId));
          if (tax_number && item.product_name) {
            await saveSupplierMapping(pool, storeId, tax_number, item.product_name, resolvedProductId, resolvedProductCode);
          }

          const qtyToStock = (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : Number(item.quantity || 1);
          const unitCostExcl = qtyToStock > 0
            ? Number((pItem.itemTotalPrice / qtyToStock).toFixed(4))
            : (finalIsTaxInclusive && pItem.taxRate > 0 ? Number((pItem.price / (1 + pItem.taxRate / 100)).toFixed(4)) : pItem.price);

          // Deduplicate any redundant initial_stock movement matching this purchase item
          await deduplicateInitialStockOnInvoiceMatch(
            pool, storeId, resolvedProductId, qtyToStock, unitCostExcl || 0,
            pItem.taxRate, invoice.currency || currency || 'TRY', Number(invoice.exchange_rate) || 1
          );

          await pool.query(
            "UPDATE products SET stock_quantity = stock_quantity + $1, cost_price = $2, cost_currency = $3 WHERE id = $4",
            [qtyToStock, unitCostExcl || 0, currency || 'TRY', resolvedProductId]
          );

          if (item.variant_id || item.variant_name) {
            try {
              const prodRes = await pool.query("SELECT variants FROM products WHERE id = $1", [resolvedProductId]);
              if (prodRes.rows.length > 0) {
                let vList = prodRes.rows[0].variants;
                if (typeof vList === 'string') {
                  try { vList = JSON.parse(vList); } catch (e) { vList = []; }
                }
                if (Array.isArray(vList)) {
                  let updated = false;
                  const updatedVariants = vList.map((v: any) => {
                    const matchId = item.variant_id && String(v.id) === String(item.variant_id);
                    const matchName = item.variant_name && String(v.name).trim().toLowerCase() === String(item.variant_name).trim().toLowerCase();
                    if (matchId || matchName) {
                      updated = true;
                      const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                      return { ...v, stock_quantity: String(currentStock + qtyToStock) };
                    }
                    return v;
                  });
                  if (updated) {
                    await pool.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(updatedVariants), resolvedProductId]);
                  }
                }
              }
            } catch (err) {
              console.error("Error updating variant stock in purchase invoice:", err);
            }
          }
          
          await addStockMovement(
            pool, storeId, resolvedProductId, 'in', qtyToStock, 'purchase_invoice',
            `Alış Faturası: ${invoice.invoice_number}${item.variant_name ? ` (${item.variant_name})` : ''}`, unitCostExcl || 0, invoice.supplier_name || supplier_name || 'Tedarikçi', invoice.currency || currency || 'TRY',
            null, invoice.id, 'purchase', invoice.invoice_number, invoice.invoice_date || invoice_date || new Date()
          );

          if (Number(item.reserved_quantity) > 0) {
            await recalculateProductReservedStock(pool, Number(resolvedProductId), storeId);
          }
        }
      }
    }

    const uniqueAffected = Array.from(new Set(affectedProductIds));
    for (const pid of uniqueAffected) {
      await recalculateProductStockFromLedger(pool, storeId, pid);
      await recalculateProductReservedStock(pool, pid, storeId);
    }

    if (uniqueAffected.length > 0) {
      syncProductStockToMarketplaces(uniqueAffected, storeId, { reason: `purchase_invoice_created_${invoice.id}` }).catch(err =>
        console.error("[Purchase Invoice Create Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.status(201).json(invoice);
  } catch (e: any) {
    console.error("Error in POST /purchase:", e);
    res.status(400).json({ error: e.message });
  }
});

router.put("/purchase/:id", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const { id } = req.params;
    const {
      invoice_number, invoice_date, company_id, waybill_number, tax_number, tax_office,
      address, total_amount, tax_amount, grand_total, currency, exchange_rate, notes,
      supplier_name, is_expense, expense_category, expense_center, items, status, is_tax_inclusive,
      payment_method, payment_status,
      financial_account_id, financial_account_name,
      check_note_no, check_due_date, check_instrument_type, check_bank_name
    } = req.body;

    const isSuperAdmin = req.user?.role === "superadmin";
    const checkRes = await pool.query(
      "SELECT id, store_id, ettn, is_expense, is_tax_inclusive, total_amount, tax_amount, grand_total, currency, exchange_rate, payment_method, payment_status, status, operator_status, invoice_number, document_number, company_id FROM purchase_invoices WHERE id = $1 AND (store_id = $2 OR $3 = TRUE)",
      [id, storeId, isSuperAdmin]
    );
    if (checkRes.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    const oldPurchaseRow = checkRes.rows[0];
    const targetStoreId = oldPurchaseRow.store_id || storeId;
    const wasExpense = oldPurchaseRow?.is_expense === true;
    const itemExtraTexts = Array.isArray(items) ? items.map((i: any) => i?.product_name).filter(Boolean) : [];

    const rawRate = req.body.exchange_rate ?? req.body.exchangeRate;
    let cleanExchangeRate = checkRes.rows[0]?.exchange_rate ? Number(checkRes.rows[0].exchange_rate) : 1;
    if (rawRate !== undefined && rawRate !== null) {
      const parsed = parseFloat(String(rawRate).replace(',', '.').trim());
      if (!isNaN(parsed) && parsed > 0) {
        cleanExchangeRate = parsed;
      }
    }
    const finalCurrency = (currency || checkRes.rows[0]?.currency || 'TRY').toUpperCase();

    let finalIsExpense: boolean;
    let finalExpenseCategory = expense_category || null;
    let finalExpenseCenter = expense_center || null;

    if (is_expense !== undefined) {
      // User explicitly specified their preference in the form / request!
      finalIsExpense = is_expense === true || is_expense === 'true';
      if (!finalIsExpense) {
        finalExpenseCategory = null;
        finalExpenseCenter = null;
        // Unpin company from being expense so future syncs/queries treat it as stock supplier
        if (company_id || tax_number) {
          try {
            if (company_id) {
              await pool.query(
                "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE id = $1 AND store_id = $2",
                [company_id, targetStoreId]
              );
            }
            if (tax_number) {
              await pool.query(
                "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE store_id = $1 AND tax_number = $2",
                [targetStoreId, tax_number]
              );
            }
          } catch (e) {
            console.error("Error unpinning company from expense in PUT /purchase:", e);
          }
        }
      } else {
        if (!finalExpenseCenter) {
          const customMatch = await matchCustomExpenseCenter(pool, targetStoreId, [supplier_name, tax_number, notes, ...itemExtraTexts]);
          if (customMatch) {
            finalExpenseCenter = customMatch.key;
            finalExpenseCategory = finalExpenseCategory || customMatch.linkedCategory;
          }
        }
        // Pin manual expense to company
        if (company_id || tax_number) {
          try {
            if (company_id) {
              await pool.query(
                "UPDATE companies SET is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE id = $3",
                [finalExpenseCategory, finalExpenseCenter, company_id]
              );
            } else if (tax_number) {
              await pool.query(
                "UPDATE companies SET is_expense = true, expense_category = COALESCE(expense_category, $1), expense_center = COALESCE(expense_center, $2) WHERE store_id = $3 AND tax_number = $4",
                [finalExpenseCategory, finalExpenseCenter, targetStoreId, tax_number]
              );
            }
          } catch (e) {
            console.error("Error pinning manual expense to company:", e);
          }
        }
      }
    } else {
      finalIsExpense = wasExpense;
      if (!finalIsExpense) {
        const expenseCheck = await resolveExpenseClassification(pool, targetStoreId, {
          supplierTitle: supplier_name,
          supplierVkn: tax_number,
          companyId: company_id,
          pinToCompany: true,
          extraTexts: itemExtraTexts
        });
        if (expenseCheck.isExpense) {
          finalIsExpense = true;
          finalExpenseCategory = finalExpenseCategory || expenseCheck.expenseCategory;
          finalExpenseCenter = finalExpenseCenter || expenseCheck.expenseCenter;
        }
      }
    }

    // If invoice is (or was converted to) an expense, clean up any linked stock and orphan auto-created products:
    const deletedExpenseProductIds = new Set<number>();
    if (finalIsExpense) {
      const revertRes = await revertInvoiceStockAndProducts(pool, targetStoreId, Number(id));
      for (const pid of revertRes.deletedProductIds || []) {
        deletedExpenseProductIds.add(Number(pid));
      }
    }

    // Allow full operator revision (both manual and official e-Fatura)
    const finalIsTaxInclusive = is_tax_inclusive === true || is_tax_inclusive === 'true';

    // Load existing items BEFORE replacing them (used for reserve fallback & stock reversion)
    const oldItems = await pool.query(
      "SELECT id, product_id, barcode, product_code, product_name, quantity, system_quantity, unit_price, tax_rate, tax_amount, total_price, variant_id, variant_name, reserved_quantity, reserved_for, COALESCE(is_excluded, FALSE) as is_excluded FROM purchase_invoice_items WHERE purchase_invoice_id = $1 ORDER BY id ASC",
      [id]
    );

    const effectiveItems = Array.isArray(items) ? items : [];

    // Calculate total_amount, tax_amount, grand_total from editable items (respecting is_excluded)
    let calculatedTotalAmount = total_amount !== undefined && total_amount !== null ? (Number(total_amount) || 0) : 0;
    let calculatedTaxAmount = tax_amount !== undefined && tax_amount !== null ? (Number(tax_amount) || 0) : 0;
    let calculatedGrandTotal = grand_total !== undefined && grand_total !== null ? (Number(grand_total) || 0) : 0;

    if (effectiveItems.length > 0) {
      let subtotal = 0;
      let taxTotal = 0;
      let grandTotal = 0;
      for (const item of effectiveItems) {
        if (Boolean(item.is_excluded)) continue;
        const qty = Number(item.quantity) || 0;
        const price = Number(item.unit_price) || 0;
        const taxRate = Number(item.tax_rate) || 0;
        
        if (finalIsTaxInclusive) {
          const lineIncl = Math.round(qty * price * 100) / 100;
          const lineExcl = Math.round((lineIncl / (1 + (taxRate / 100))) * 100) / 100;
          const lineTax = Math.round((lineIncl - lineExcl) * 100) / 100;
          
          grandTotal += lineIncl;
          taxTotal += lineTax;
          subtotal += lineExcl;
        } else {
          const lineExcl = Math.round(qty * price * 100) / 100;
          const lineTax = Math.round((lineExcl * (taxRate / 100)) * 100) / 100;
          const lineIncl = Math.round((lineExcl + lineTax) * 100) / 100;
          
          subtotal += lineExcl;
          taxTotal += lineTax;
          grandTotal += lineIncl;
        }
      }
      const allExcluded = effectiveItems.every((it: any) => Boolean(it.is_excluded));
      if (allExcluded) {
        calculatedTotalAmount = 0;
        calculatedTaxAmount = 0;
        calculatedGrandTotal = 0;
      } else {
        if (grand_total === undefined || grand_total === null || calculatedGrandTotal === 0) {
          calculatedGrandTotal = Math.round(grandTotal * 100) / 100;
        }
        if (tax_amount === undefined || tax_amount === null || (calculatedTaxAmount === 0 && taxTotal > 0)) {
          calculatedTaxAmount = Math.round(taxTotal * 100) / 100;
        }
        if (total_amount === undefined || total_amount === null || (calculatedTotalAmount === 0 && subtotal > 0)) {
          calculatedTotalAmount = finalIsTaxInclusive 
            ? Math.round((calculatedGrandTotal - calculatedTaxAmount) * 100) / 100
            : Math.round(subtotal * 100) / 100;
        }
      }
    }

    // Deduct old items stock before replacing them (and remember old reserves if form omitted them).
    const affectedProductIds: number[] = [];
    const oldReserveByKey = new Map<string, { reserved_quantity: number; reserved_for: string | null }>();
    const wasAlreadyStocked = !wasExpense && oldPurchaseRow.operator_status !== 'pending';
    const shouldRevertOldStock = wasAlreadyStocked && !finalIsExpense;

    const postedQtyByProduct = new Map<number, number>();
    if (shouldRevertOldStock) {
      const prevMovRes = await pool.query(
        `SELECT product_id, COALESCE(SUM(quantity), 0) AS qty
         FROM stock_movements
         WHERE store_id = $1
           AND type = 'in'
           AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
           AND invoice_id = $2
         GROUP BY product_id`,
        [targetStoreId, id]
      );
      for (const mr of prevMovRes.rows) {
        if (mr.product_id) {
          postedQtyByProduct.set(Number(mr.product_id), Number(mr.qty) || 0);
        }
      }
    }

    const revertedProductIds = new Set<number>();
    for (const oldItem of oldItems.rows) {
      if (Number(oldItem.reserved_quantity || 0) > 0) {
        const key = `${oldItem.product_id || ''}:${String(oldItem.product_name || '').trim().toLowerCase()}`;
        oldReserveByKey.set(key, {
          reserved_quantity: Number(oldItem.reserved_quantity || 0),
          reserved_for: oldItem.reserved_for || null
        });
      }
      if (!shouldRevertOldStock || Boolean(oldItem.is_excluded)) continue;

      let oldResolvedId = oldItem.product_id;
      if (!oldResolvedId) {
        const { productId } = await resolveProductInfo(pool, targetStoreId, null, oldItem.barcode, oldItem.product_code);
        oldResolvedId = productId;
      }
      if (oldResolvedId) {
        const pidNum = Number(oldResolvedId);
        affectedProductIds.push(pidNum);
        const qtyToRevert = oldItem.system_quantity != null ? Number(oldItem.system_quantity) : Number(oldItem.quantity || 1);

        if (postedQtyByProduct.size > 0) {
          if (!revertedProductIds.has(pidNum)) {
            const postedQty = postedQtyByProduct.get(pidNum) || 0;
            if (postedQty > 0) {
              await pool.query("UPDATE products SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - $1) WHERE id = $2", [postedQty, pidNum]);
            }
            revertedProductIds.add(pidNum);
          }
        } else {
          await pool.query("UPDATE products SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - $1) WHERE id = $2", [qtyToRevert, pidNum]);
        }

        if (oldItem.variant_id || oldItem.variant_name) {
          try {
            const prodRes = await pool.query("SELECT variants FROM products WHERE id = $1", [pidNum]);
            if (prodRes.rows.length > 0) {
              let vList = prodRes.rows[0].variants;
              if (typeof vList === 'string') {
                try { vList = JSON.parse(vList); } catch (e) { vList = []; }
              }
              if (Array.isArray(vList)) {
                let updated = false;
                const revertedVariants = vList.map((v: any) => {
                  const matchId = oldItem.variant_id && String(v.id) === String(oldItem.variant_id);
                  const matchName = oldItem.variant_name && String(v.name).trim().toLowerCase() === String(oldItem.variant_name).trim().toLowerCase();
                  if (matchId || matchName) {
                    updated = true;
                    const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                    return { ...v, stock_quantity: String(Math.max(0, currentStock - qtyToRevert)) };
                  }
                  return v;
                });
                if (updated) {
                  await pool.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(revertedVariants), pidNum]);
                }
              }
            }
          } catch (err) {
            console.error("Error reverting variant stock in purchase invoice:", err);
          }
        }
      }
    }

    await pool.query("DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = $1", [id]);
    const cleanPurchInvNo = (invoice_number || '').trim();
    await pool.query(
      `DELETE FROM stock_movements
       WHERE store_id = $1
         AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
         AND (
           invoice_id = $2
           OR ($3::text <> '' AND invoice_number = $3)
           OR ($3::text <> '' AND description LIKE ('%' || $3 || '%'))
         )`,
      [targetStoreId, id, cleanPurchInvNo]
    );

    const effectivePaymentMethod = payment_method !== undefined ? payment_method : (oldPurchaseRow.payment_method || (payment_status === 'paid' ? 'cash' : 'term'));
    const effectiveIsPaid = isSettlementPaid(effectivePaymentMethod, payment_status, status || oldPurchaseRow.status);
    const effectivePaymentStatus = effectiveIsPaid ? 'paid' : 'unpaid';

    const invoiceRes = await pool.query(
      `UPDATE purchase_invoices 
       SET company_id = $1, invoice_number = $2, waybill_number = $3, tax_number = $4, tax_office = $5, address = $6, 
           invoice_date = $7, total_amount = $8, tax_amount = $9, grand_total = $10, currency = $11, exchange_rate = $12, 
           notes = $13, supplier_name = $14, is_expense = $15, expense_category = $16, expense_center = $17, status = $18, is_tax_inclusive = $19,
           payment_method = $20, payment_status = $21, operator_status = 'completed', operator_processed_at = COALESCE(operator_processed_at, NOW()),
           operator_revised = TRUE,
           financial_account_id = $22, financial_account_name = $23, check_note_no = $24, check_due_date = $25, check_instrument_type = $26, check_bank_name = $27
       WHERE id = $28 AND store_id = $29 RETURNING *`,
      [
        company_id || null, invoice_number, waybill_number || null, tax_number || null, tax_office || null, address || null,
        invoice_date, calculatedTotalAmount, calculatedTaxAmount, calculatedGrandTotal, finalCurrency, cleanExchangeRate,
        notes || null, supplier_name || null, finalIsExpense, finalExpenseCategory, finalExpenseCenter, status || oldPurchaseRow.status || 'pending',
        finalIsTaxInclusive, effectivePaymentMethod, effectivePaymentStatus,
        effectiveIsPaid && financial_account_id ? Number(financial_account_id) : null,
        effectiveIsPaid && financial_account_name ? String(financial_account_name).trim() : null,
        effectiveIsPaid && check_note_no ? String(check_note_no).trim() : null,
        effectiveIsPaid && check_due_date ? check_due_date : null,
        effectiveIsPaid && check_instrument_type ? check_instrument_type : null,
        effectiveIsPaid && check_bank_name ? String(check_bank_name).trim() : null,
        id, targetStoreId
      ]
    );

    let invoice = invoiceRes.rows[0];

    // Delete old transaction and add new one
    let finalCompanyId = company_id || null;
    if (!finalCompanyId && tax_number) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND tax_number = $2 LIMIT 1", [targetStoreId, String(tax_number).trim()]);
      if (compRes.rows.length > 0) finalCompanyId = compRes.rows[0].id;
    }
    if (!finalCompanyId && supplier_name) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1", [targetStoreId, String(supplier_name).trim()]);
      if (compRes.rows.length > 0) finalCompanyId = compRes.rows[0].id;
    }

    if (finalCompanyId && !company_id) {
      await pool.query("UPDATE purchase_invoices SET company_id = $1 WHERE id = $2", [finalCompanyId, id]);
      invoice.company_id = finalCompanyId;
    }

    await pool.query("DELETE FROM current_account_transactions WHERE purchase_invoice_id = $1", [id]);
    const oldInvNoTrimmed = String(oldPurchaseRow.document_number || oldPurchaseRow.invoice_number || invoice_number || '').trim();
    if (oldInvNoTrimmed && (finalCompanyId || oldPurchaseRow.company_id)) {
      await pool.query(
        `DELETE FROM current_account_transactions
         WHERE purchase_invoice_id IS NULL
           AND store_id = $1
           AND company_id = $2
           AND type = 'debt'
           AND (TRIM(description) = $3 OR description LIKE 'Alış Faturası Ödemesi: ' || $3 || '%')`,
        [targetStoreId, finalCompanyId || oldPurchaseRow.company_id, oldInvNoTrimmed]
      );
    }

    let linkedCenterCat: string | null = null;
    if (finalExpenseCenter) {
      const ecRes = await pool.query(
        "SELECT linked_category FROM store_expense_centers WHERE store_id = $1 AND key = $2 LIMIT 1",
        [targetStoreId, finalExpenseCenter]
      ).catch(() => ({ rows: [] as any[] }));
      linkedCenterCat = ecRes.rows[0]?.linked_category || null;
    }

    const purchUpdTreasuryRes = await syncPurchaseInvoiceTreasury(pool, {
      storeId: Number(targetStoreId),
      invoiceId: Number(invoice.id),
      invoiceNumber: invoice.invoice_number || invoice_number,
      invoiceDate: invoice_date || invoice.invoice_date || new Date(),
      grandTotal: calculatedGrandTotal,
      currency: finalCurrency,
      exchangeRate: cleanExchangeRate,
      paymentMethod: effectivePaymentMethod,
      paymentStatus: effectivePaymentStatus,
      status: status || oldPurchaseRow.status || 'pending',
      isExpense: finalIsExpense,
      expenseCategory: finalExpenseCategory,
      expenseCenter: finalExpenseCenter,
      linkedCategory: linkedCenterCat,
      companyId: finalCompanyId || null,
      supplierName: supplier_name || invoice.supplier_name || null,
      taxNumber: tax_number || invoice.tax_number || null,
      financialAccountId: financial_account_id ? Number(financial_account_id) : null,
      financialAccountName: financial_account_name || null,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });

    const updSyncedPayMethod = purchUpdTreasuryRes.marketplacePlatform
      ? (purchUpdTreasuryRes.resolvedPaymentMethod || 'marketplace_vault')
      : effectivePaymentMethod;
    const updSyncedPayStatus = purchUpdTreasuryRes.marketplacePlatform
      ? 'paid'
      : effectivePaymentStatus;

    const updInvTreasury2 = await pool.query(
      `UPDATE purchase_invoices
       SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3,
           payment_method = $4, payment_status = $5
       WHERE id = $6 RETURNING *`,
      [
        purchUpdTreasuryRes.financialAccountId,
        purchUpdTreasuryRes.financialAccountName,
        purchUpdTreasuryRes.checkNoteId,
        updSyncedPayMethod,
        updSyncedPayStatus,
        invoice.id
      ]
    );
    if (updInvTreasury2.rows.length > 0) invoice = updInvTreasury2.rows[0];
    
    if (finalCompanyId && !isCancelledOrDraftStatus(status || oldPurchaseRow.status)) {
      await pool.query(
        `INSERT INTO current_account_transactions 
          (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, transaction_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [targetStoreId, finalCompanyId, invoice.id, 'credit', calculatedGrandTotal, finalCurrency, cleanExchangeRate, `Alış Faturası: ${invoice_number}`, invoice_date || new Date()]
      );

      if (purchUpdTreasuryRes.isPaid) {
        await pool.query(
          `INSERT INTO current_account_transactions 
            (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name, check_note_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            targetStoreId, finalCompanyId, invoice.id, 'debt', calculatedGrandTotal, finalCurrency, cleanExchangeRate,
            purchUpdTreasuryRes.marketplacePlatform
              ? `Pazaryeri Hakediş Mahsubu: ${invoice_number}`
              : `Alış Faturası Ödemesi: ${invoice_number}${updSyncedPayMethod ? ` (${updSyncedPayMethod})` : ''}`,
            updSyncedPayMethod, invoice_date || new Date(),
            purchUpdTreasuryRes.financialAccountId, purchUpdTreasuryRes.financialAccountName, purchUpdTreasuryRes.checkNoteId
          ]
        );
      }
    }

    if (effectiveItems && Array.isArray(effectiveItems) && effectiveItems.length > 0) {
      const processedInvoiceItems: any[] = [];
      for (const item of effectiveItems) {
        const isExcluded = Boolean(item.is_excluded);
        const qty = Number(item.quantity) || 0;
        const price = Number(item.unit_price) || 0;
        const taxRate = isExcluded ? 0 : (Number(item.tax_rate) || 0);
        
        let itemTaxAmount = 0;
        let itemTotalPrice = 0;
        
        if (!isExcluded) {
          if (finalIsTaxInclusive) {
            const itemTotalIncl = qty * price;
            const itemTotalExcl = itemTotalIncl / (1 + (taxRate / 100));
            itemTaxAmount = itemTotalIncl - itemTotalExcl;
            itemTotalPrice = itemTotalExcl;
          } else {
            const itemTotalExcl = qty * price;
            itemTaxAmount = itemTotalExcl * (taxRate / 100);
            itemTotalPrice = itemTotalExcl;
          }
        }

        let resolvedProductId = null;
        let resolvedBarcode = null;
        let resolvedProductCode = null;
        const qtyToStockPreview = (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : qty;
        const unitCostForCreate = qtyToStockPreview > 0 && itemTotalPrice > 0
          ? Number((itemTotalPrice / qtyToStockPreview).toFixed(4))
          : (finalIsTaxInclusive && taxRate > 0 ? Number((price / (1 + taxRate / 100)).toFixed(4)) : price);

        if (!finalIsExpense && !isExcluded) {
          const resProd = await resolveProductInfo(pool, targetStoreId, item.product_id, item.barcode, item.product_code, item.product_name);
          resolvedProductId = resProd.productId;
          resolvedBarcode = resProd.barcode;
          resolvedProductCode = resProd.productCode || item.product_code || null;

          if (!resolvedProductId && item.product_name) {
            const resolved = await findOrCreateProductForInvoiceItem(pool, targetStoreId, {
              supplierVkn: tax_number,
              productName: item.product_name,
              barcode: item.barcode,
              productCode: item.product_code,
              unitPrice: unitCostForCreate,
              taxRate,
              currency: currency || 'TRY',
              unitCode: item.system_unit_code || item.unit_code || 'Adet'
            });
            if (resolved.productId) {
              resolvedProductId = resolved.productId;
              resolvedBarcode = resolved.barcode || resolvedBarcode;
              resolvedProductCode = resolved.productCode || resolvedProductCode;
            }
          }
        }

        processedInvoiceItems.push({
          rawItem: item,
          isExcluded,
          resolvedProductId,
          resolvedBarcode,
          resolvedProductCode,
          qty,
          price,
          taxRate,
          itemTaxAmount,
          itemTotalPrice
        });
      }

      if (processedInvoiceItems.length > 0) {
        const valueStrings: string[] = [];
        const queryParams: any[] = [];
        let pIdx = 1;

        for (const pItem of processedInvoiceItems) {
          const item = pItem.rawItem;
          const fallbackRes = oldReserveByKey.get(`${pItem.resolvedProductId || item.product_id || ''}:${String(item.product_name || '').trim().toLowerCase()}`);
          const resQty = !finalIsExpense && !pItem.isExcluded
            ? (item.reserved_quantity !== undefined ? Math.max(0, Number(item.reserved_quantity) || 0) : (fallbackRes?.reserved_quantity || 0))
            : 0;
          const resFor = resQty > 0 ? ((item.reserved_for !== undefined ? item.reserved_for : fallbackRes?.reserved_for) || null) : null;
          const matchStatusVal = pItem.isExcluded
            ? 'excluded'
            : (pItem.resolvedProductId ? 'matched' : (finalIsExpense ? 'skipped' : 'unmatched'));
          const matchNoteVal = pItem.isExcluded ? 'Bilgi Satırı (Toplamdan Hariç)' : (item.match_note || null);

          valueStrings.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
          queryParams.push(
            id,
            pItem.resolvedProductId,
            item.product_name || 'Bilinmeyen Ürün',
            pItem.resolvedBarcode || null,
            pItem.resolvedProductCode,
            pItem.qty,
            item.unit_code || 'Adet',
            (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : null,
            item.system_unit_code || null,
            pItem.price,
            pItem.taxRate,
            pItem.itemTaxAmount,
            pItem.itemTotalPrice,
            item.variant_id || null,
            item.variant_name || null,
            resQty,
            resFor,
            pItem.isExcluded,
            matchStatusVal,
            matchNoteVal
          );
        }

        await pool.query(
          `INSERT INTO purchase_invoice_items 
           (purchase_invoice_id, product_id, product_name, barcode, product_code, quantity, unit_code, system_quantity, system_unit_code, unit_price, tax_rate, tax_amount, total_price, variant_id, variant_name, reserved_quantity, reserved_for, is_excluded, match_status, match_note)
           VALUES ${valueStrings.join(", ")}`,
          queryParams
        );
      }

      for (const pItem of processedInvoiceItems) {
        const item = pItem.rawItem;
        const resolvedProductId = pItem.resolvedProductId;
        const resolvedProductCode = pItem.resolvedProductCode;

        if (resolvedProductId && !finalIsExpense && !pItem.isExcluded) {
          affectedProductIds.push(Number(resolvedProductId));
          if (tax_number && item.product_name) {
            await saveSupplierMapping(pool, storeId, tax_number, item.product_name, resolvedProductId, resolvedProductCode);
          }

          const qtyToStock = (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : Number(item.quantity || 1);
          const unitCostExcl = qtyToStock > 0
            ? Number((pItem.itemTotalPrice / qtyToStock).toFixed(4))
            : (finalIsTaxInclusive && pItem.taxRate > 0 ? Number((pItem.price / (1 + pItem.taxRate / 100)).toFixed(4)) : pItem.price);
          await pool.query(
            "UPDATE products SET stock_quantity = stock_quantity + $1, cost_price = $2, cost_currency = $3 WHERE id = $4",
            [qtyToStock, unitCostExcl || 0, currency || 'TRY', resolvedProductId]
          );

          if (item.variant_id || item.variant_name) {
            try {
              const prodRes = await pool.query("SELECT variants FROM products WHERE id = $1", [resolvedProductId]);
              if (prodRes.rows.length > 0) {
                let vList = prodRes.rows[0].variants;
                if (typeof vList === 'string') {
                  try { vList = JSON.parse(vList); } catch (e) { vList = []; }
                }
                if (Array.isArray(vList)) {
                  let updated = false;
                  const updatedVariants = vList.map((v: any) => {
                    const matchId = item.variant_id && String(v.id) === String(item.variant_id);
                    const matchName = item.variant_name && String(v.name).trim().toLowerCase() === String(item.variant_name).trim().toLowerCase();
                    if (matchId || matchName) {
                      updated = true;
                      const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                      return { ...v, stock_quantity: String(currentStock + qtyToStock) };
                    }
                    return v;
                  });
                  if (updated) {
                    await pool.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(updatedVariants), resolvedProductId]);
                  }
                }
              }
            } catch (err) {
              console.error("Error updating variant stock in purchase invoice:", err);
            }
          }
          
          await addStockMovement(
            pool, storeId, resolvedProductId, 'in', qtyToStock, 'purchase_invoice',
            `Alış Faturası: ${invoice.invoice_number}${item.variant_name ? ` (${item.variant_name})` : ''}`, unitCostExcl || 0, invoice.supplier_name || supplier_name || 'Tedarikçi', invoice.currency || currency || 'TRY',
            null, invoice.id, 'purchase', invoice.invoice_number, invoice.invoice_date || invoice_date || new Date()
          );
        }
      }
    }

    const uniqueAffected = Array.from(new Set(affectedProductIds)).filter(
      (pid) => !deletedExpenseProductIds.has(Number(pid))
    );
    for (const pid of uniqueAffected) {
      await recalculateProductStockFromLedger(pool, targetStoreId, pid);
      await recalculateProductReservedStock(pool, pid, targetStoreId);
    }

    invalidateStoreProductsCache(targetStoreId);

    if (uniqueAffected.length > 0) {
      syncProductStockToMarketplaces(uniqueAffected, targetStoreId, { reason: `purchase_invoice_updated_${id}` }).catch(err =>
        console.error("[Purchase Invoice Update Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.json(invoice);
  } catch (e: any) {
    console.error("Error in PUT /purchase/:id:", e);
    res.status(400).json({ error: e.message });
  }
});

router.delete("/sales/:id", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const { id } = req.params;

    const checkRes = await pool.query("SELECT id, invoice_number, quotation_id, sale_id FROM sales_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (checkRes.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    const invoice = checkRes.rows[0];

    // Revert stock
    const affectedProductIds: number[] = [];
    const oldItems = await pool.query("SELECT product_id, quantity FROM sales_invoice_items WHERE sales_invoice_id = $1", [id]);
    for (const item of oldItems.rows) {
      if (item.product_id) {
        affectedProductIds.push(Number(item.product_id));
        await pool.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 AND store_id = $3", [item.quantity, item.product_id, storeId]);
      }
    }

    const delSalesInvNo = (invoice.invoice_number || '').trim();
    await pool.query(
      `DELETE FROM stock_movements
       WHERE store_id = $1
         AND (
           (invoice_id = $2 AND (type = 'out' OR invoice_type = 'sales' OR source = 'sales_invoice'))
           OR ($3::int IS NOT NULL AND sale_id = $3)
           OR ($4::text <> '' AND invoice_number = $4)
           OR ($4::text <> '' AND source = 'sales_invoice' AND description LIKE ('%' || $4 || '%'))
         )`,
      [storeId, id, invoice.sale_id || null, delSalesInvNo]
    );
    await pool.query("DELETE FROM sales_invoice_items WHERE sales_invoice_id = $1", [id]);
    await pool.query("DELETE FROM current_account_transactions WHERE sales_invoice_id = $1", [id]);
    if (invoice.quotation_id || invoice.sale_id) {
      await pool.query("DELETE FROM current_account_transactions WHERE (quotation_id = $1 OR sale_id = $2) AND sales_invoice_id IS NULL", [invoice.quotation_id || null, invoice.sale_id || null]);
    }
    await deletePortfolioTxForSource(pool, storeId, 'sales_invoice', Number(id));
    await deleteCheckNoteForSource(pool, storeId, 'sales_invoice', Number(id));
    await pool.query("DELETE FROM sales_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);

    if (affectedProductIds.length > 0) {
      syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `sales_invoice_deleted_${id}` }).catch(err =>
        console.error("[Sales Invoice Delete Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.json({ success: true, message: "Sales invoice deleted successfully" });
  } catch (e: any) {
    console.error("Error in DELETE /sales/:id:", e);
    res.status(400).json({ error: e.message });
  }
});

const isCancelledPurchaseInvoiceStatus = (status: any): boolean => {
  const norm = String(status || '').trim().toLowerCase();
  return ['cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi'].includes(norm);
};

async function cancelPurchaseInvoiceRecord(
  storeId: number,
  id: number | string,
  options?: { targetStatus?: string; reason?: string }
) {
  const invoiceId = Number(id);
  const checkRes = await pool.query(
    "SELECT id, invoice_number, document_number, company_id, ettn, e_document_type, status, notes FROM purchase_invoices WHERE id = $1 AND store_id = $2",
    [invoiceId, storeId]
  );
  if (checkRes.rows.length === 0) return null;
  const invoice = checkRes.rows[0];
  const wasAlreadyCancelled = isCancelledPurchaseInvoiceStatus(invoice.status);
  const finalStatus = options?.targetStatus || 'cancelled';

  const affectedProductIds: number[] = [];
  const oldItems = await pool.query(
    "SELECT id, product_id, quantity, system_quantity, variant_id, variant_name FROM purchase_invoice_items WHERE purchase_invoice_id = $1",
    [invoiceId]
  );

  for (const oldItem of oldItems.rows) {
    if (oldItem.product_id) {
      affectedProductIds.push(Number(oldItem.product_id));
      if (!wasAlreadyCancelled) {
        const qtyToRevert = oldItem.system_quantity != null ? Number(oldItem.system_quantity) : Number(oldItem.quantity || 1);
        await pool.query(
          "UPDATE products SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - $1) WHERE id = $2",
          [qtyToRevert, oldItem.product_id]
        );

        if (oldItem.variant_id || oldItem.variant_name) {
          try {
            const prodRes = await pool.query("SELECT variants FROM products WHERE id = $1", [oldItem.product_id]);
            if (prodRes.rows.length > 0) {
              let vList = prodRes.rows[0].variants;
              if (typeof vList === 'string') {
                try { vList = JSON.parse(vList); } catch { vList = []; }
              }
              if (Array.isArray(vList)) {
                let updated = false;
                const revertedVariants = vList.map((v: any) => {
                  const matchId = oldItem.variant_id && String(v.id) === String(oldItem.variant_id);
                  const matchName = oldItem.variant_name && String(v.name).trim().toLowerCase() === String(oldItem.variant_name).trim().toLowerCase();
                  if (matchId || matchName) {
                    updated = true;
                    const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                    return { ...v, stock_quantity: String(Math.max(0, currentStock - qtyToRevert)) };
                  }
                  return v;
                });
                if (updated) {
                  await pool.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(revertedVariants), oldItem.product_id]);
                }
              }
            }
          } catch (err) {
            console.error("Error reverting variant stock on purchase invoice cancel:", err);
          }
        }
      }
    }
  }

  // Clear reservations on items while preserving line items for historical audit trail
  await pool.query(
    "UPDATE purchase_invoice_items SET reserved_quantity = 0, reserved_for = NULL WHERE purchase_invoice_id = $1",
    [invoiceId]
  );

  // Clean up all stock movements, current account transactions, treasury and check/note rows
  const invNo = (invoice.invoice_number || '').trim();
  const docNo = (invoice.document_number || invoice.invoice_number || '').trim();
  await pool.query(
    `DELETE FROM stock_movements
     WHERE store_id = $1
       AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
       AND (
         invoice_id = $2
         OR ($3::text <> '' AND invoice_number = $3)
         OR ($4::text <> '' AND invoice_number = $4)
         OR ($3::text <> '' AND description LIKE ('%' || $3 || '%'))
         OR ($4::text <> '' AND description LIKE ('%' || $4 || '%'))
       )`,
    [storeId, invoiceId, invNo, docNo]
  );
  await pool.query("DELETE FROM current_account_transactions WHERE purchase_invoice_id = $1", [invoiceId]);
  if (docNo && invoice.company_id) {
    await pool.query(
      `DELETE FROM current_account_transactions
       WHERE purchase_invoice_id IS NULL
         AND store_id = $1
         AND company_id = $2
         AND type = 'debt'
         AND (TRIM(description) = $3 OR description LIKE 'Alış Faturası Ödemesi: ' || $3 || '%')`,
      [storeId, invoice.company_id, docNo]
    );
  }
  await deletePortfolioTxForSource(pool, storeId, 'purchase_invoice', invoiceId);
  await deleteCheckNoteForSource(pool, storeId, 'purchase_invoice', invoiceId);

  const reasonText = typeof options?.reason === 'string' ? options.reason.trim() : '';
  let updatedNotes = invoice.notes || null;
  if (reasonText) {
    const cancelNoteLine = `[İptal Nedeni]: ${reasonText}`;
    updatedNotes = updatedNotes ? `${updatedNotes}\n${cancelNoteLine}` : cancelNoteLine;
  }

  const updatedRes = await pool.query(
    `UPDATE purchase_invoices
     SET status = $1,
         operator_status = 'cancelled',
         operator_revised = TRUE,
         payment_status = 'unpaid',
         payment_method = 'term',
         financial_account_id = NULL,
         financial_account_name = NULL,
         check_note_id = NULL,
         check_note_no = NULL,
         check_due_date = NULL,
         check_bank_name = NULL,
         notes = $2
     WHERE id = $3 AND store_id = $4
     RETURNING *`,
    [finalStatus, updatedNotes, invoiceId, storeId]
  );

  const deletedCancelProdIds = new Set<number>(
    await cleanupOrphanInvoiceAutoProducts(pool, storeId, Number(invoiceId), affectedProductIds)
  );

  const uniqueProdIds = Array.from(new Set(affectedProductIds)).filter(
    (pid) => !deletedCancelProdIds.has(Number(pid))
  );
  for (const pid of uniqueProdIds) {
    await recalculateProductStockFromLedger(pool, storeId, pid);
    await recalculateProductReservedStock(pool, pid, storeId);
  }

  invalidateStoreProductsCache(storeId);

  if (uniqueProdIds.length > 0) {
    syncProductStockToMarketplaces(uniqueProdIds, storeId, { reason: `purchase_invoice_cancelled_${invoiceId}` }).catch(err =>
      console.error("[Purchase Invoice Cancel Marketplace Sync Error]:", err?.message || err)
    );
  }

  return updatedRes.rows[0];
}

router.post("/purchase/:id/cancel", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body?.storeId);
    const { id } = req.params;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';

    const cancelledInvoice = await cancelPurchaseInvoiceRecord(Number(storeId), id, {
      targetStatus: 'cancelled',
      reason
    });
    if (!cancelledInvoice) return res.status(404).json({ error: "Alış faturası bulunamadı." });

    res.json({
      success: true,
      invoice: cancelledInvoice,
      message: "Alış faturası İPTAL EDİLDİ statüsüne alındı. Bağlı stok, cari ve kasa/banka hareketleri temizlendi."
    });
  } catch (e: any) {
    console.error("Error in POST /purchase/:id/cancel:", e);
    res.status(400).json({ error: e.message });
  }
});

router.delete("/purchase/:id", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const { id } = req.params;

    const checkRes = await pool.query(
      "SELECT id, invoice_number, document_number, company_id, ettn, e_document_type, status FROM purchase_invoices WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (checkRes.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    const invoice = checkRes.rows[0];

    // CRITICAL SYNC GUARD: Official synced e-Faturalar (having ETTN or e_document_type) MUST NOT be hard-deleted,
    // otherwise GİB/MySoft periodic sync will re-import them and re-post cari & stock movements!
    // Convert deletion of an official e-Fatura into a clean soft-cancel (status = 'cancelled').
    const isOfficialEInvoice = Boolean(
      (invoice.ettn && String(invoice.ettn).trim() !== '') ||
      (invoice.e_document_type && ['EFATURA', 'TICARIFATURA', 'TEMELFATURA', 'EARSIV', 'E-FATURA'].includes(String(invoice.e_document_type).toUpperCase().trim()))
    );

    if (isOfficialEInvoice) {
      const cancelledInvoice = await cancelPurchaseInvoiceRecord(Number(storeId), id, {
        targetStatus: 'cancelled'
      });
      return res.json({
        success: true,
        softCancelled: true,
        invoice: cancelledInvoice,
        message: "Resmi e-Fatura silinmek yerine İPTAL EDİLDİ statüsüne alındı. Stok ve cari hareketleri temizlendi; senkronizasyonla tekrar içeri alınması engellendi."
      });
    }

    // Manual (non-e-Fatura) invoice: revert stocks, clean up ledger, and hard-delete
    const wasAlreadyCancelled = isCancelledPurchaseInvoiceStatus(invoice.status);
    const affectedProductIds: number[] = [];
    const oldItems = await pool.query("SELECT product_id, quantity, system_quantity, variant_id, variant_name FROM purchase_invoice_items WHERE purchase_invoice_id = $1", [id]);
    for (const oldItem of oldItems.rows) {
      if (oldItem.product_id) {
        affectedProductIds.push(Number(oldItem.product_id));
        if (!wasAlreadyCancelled) {
          const qtyToRevert = oldItem.system_quantity != null ? Number(oldItem.system_quantity) : Number(oldItem.quantity || 1);
          await pool.query("UPDATE products SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - $1) WHERE id = $2", [qtyToRevert, oldItem.product_id]);

          if (oldItem.variant_id || oldItem.variant_name) {
            try {
              const prodRes = await pool.query("SELECT variants FROM products WHERE id = $1", [oldItem.product_id]);
              if (prodRes.rows.length > 0) {
                let vList = prodRes.rows[0].variants;
                if (typeof vList === 'string') {
                  try { vList = JSON.parse(vList); } catch (e) { vList = []; }
                }
                if (Array.isArray(vList)) {
                  let updated = false;
                  const revertedVariants = vList.map((v: any) => {
                    const matchId = oldItem.variant_id && String(v.id) === String(oldItem.variant_id);
                    const matchName = oldItem.variant_name && String(v.name).trim().toLowerCase() === String(oldItem.variant_name).trim().toLowerCase();
                    if (matchId || matchName) {
                      updated = true;
                      const currentStock = Number(v.stock_quantity ?? v.stock ?? 0);
                      return { ...v, stock_quantity: String(Math.max(0, currentStock - qtyToRevert)) };
                    }
                    return v;
                  });
                  if (updated) {
                    await pool.query("UPDATE products SET variants = $1::jsonb WHERE id = $2", [JSON.stringify(revertedVariants), oldItem.product_id]);
                  }
                }
              }
            } catch (err) {
              console.error("Error reverting variant stock on purchase invoice delete:", err);
            }
          }
        }
      }
    }

    // Clean up related stock movements, current account transactions, treasury/check rows, and invoice items
    const delPurchInvNo = (invoice.invoice_number || '').trim();
    const delPurchDocNo = (invoice.document_number || invoice.invoice_number || '').trim();
    await pool.query(
      `DELETE FROM stock_movements
       WHERE store_id = $1
         AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
         AND (
           invoice_id = $2
           OR ($3::text <> '' AND invoice_number = $3)
           OR ($3::text <> '' AND description LIKE ('%' || $3 || '%'))
         )`,
      [storeId, id, delPurchInvNo]
    );
    await pool.query("DELETE FROM current_account_transactions WHERE purchase_invoice_id = $1", [id]);
    if (delPurchDocNo && invoice.company_id) {
      await pool.query(
        `DELETE FROM current_account_transactions
         WHERE purchase_invoice_id IS NULL
           AND store_id = $1
           AND company_id = $2
           AND type = 'debt'
           AND (TRIM(description) = $3 OR description LIKE 'Alış Faturası Ödemesi: ' || $3 || '%')`,
        [storeId, invoice.company_id, delPurchDocNo]
      );
    }
    await deletePortfolioTxForSource(pool, storeId, 'purchase_invoice', Number(id));
    await deleteCheckNoteForSource(pool, storeId, 'purchase_invoice', Number(id));
    await pool.query("DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = $1", [id]);
    await pool.query("DELETE FROM purchase_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);

    const deletedOrphanIds = new Set<number>(
      await cleanupOrphanInvoiceAutoProducts(pool, storeId, Number(id), affectedProductIds)
    );

    const uniqueDeletedProdIds = Array.from(new Set(affectedProductIds)).filter(
      (pid) => !deletedOrphanIds.has(Number(pid))
    );
    for (const pid of uniqueDeletedProdIds) {
      await recalculateProductStockFromLedger(pool, storeId, pid);
      await recalculateProductReservedStock(pool, pid, storeId);
    }

    invalidateStoreProductsCache(storeId);

    if (uniqueDeletedProdIds.length > 0) {
      syncProductStockToMarketplaces(uniqueDeletedProdIds, storeId, { reason: `purchase_invoice_deleted_${id}` }).catch(err =>
        console.error("[Purchase Invoice Delete Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.json({
      success: true,
      deletedProductsCount: deletedOrphanIds.size,
      message: "Purchase invoice deleted successfully"
    });
  } catch (e: any) {
    console.error("Error in DELETE /purchase/:id:", e);
    res.status(400).json({ error: e.message });
  }
});

router.post("/purchase/:id/status", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const { id } = req.params;
    const { status } = req.body;

    if (isCancelledPurchaseInvoiceStatus(status)) {
      const targetSt = String(status || '').trim().toUpperCase() === 'REJECTED' ? 'rejected' : 'cancelled';
      const cancelledInvoice = await cancelPurchaseInvoiceRecord(Number(storeId), id, {
        targetStatus: targetSt
      });
      if (!cancelledInvoice) return res.status(404).json({ error: "Invoice not found" });
      return res.json(cancelledInvoice);
    }

    const result = await pool.query(
      "UPDATE purchase_invoices SET status = $1 WHERE id = $2 AND store_id = $3 RETURNING *",
      [status, id, storeId]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    res.json(result.rows[0]);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.patch("/purchase/:id/read", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId);
    const { id } = req.params;

    const existingRes = await pool.query(
      "SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (existingRes.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    if (isCancelledPurchaseInvoiceStatus(existingRes.rows[0].status)) {
      return res.json(existingRes.rows[0]);
    }

    const result = await pool.query(
      "UPDATE purchase_invoices SET status = 'read' WHERE id = $1 AND store_id = $2 RETURNING *",
      [id, storeId]
    );

    res.json(result.rows[0]);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.patch("/purchase/:id/payment-status", async (req: any, res) => {
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const { id } = req.params;
    const {
      status,
      payment_method,
      financial_account_id,
      financial_account_name,
      check_note_no,
      check_due_date,
      check_instrument_type,
      check_bank_name
    } = req.body;

    const existingRes = await pool.query(
      "SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (existingRes.rows.length === 0) return res.status(404).json({ error: "Invoice not found" });
    const existing = existingRes.rows[0];
    if (isCancelledPurchaseInvoiceStatus(existing.status)) {
      return res.status(400).json({ error: "İptal edilmiş alış faturasının ödeme durumu değiştirilemez." });
    }

    const isSettingPaid = status === 'paid';
    const targetMethod = isSettingPaid
      ? ((payment_method && !isTermOrUnpaidMethod(payment_method))
          ? payment_method
          : (existing.payment_method && !isTermOrUnpaidMethod(existing.payment_method) ? existing.payment_method : 'cash'))
      : 'term';
    const targetPaymentStatus = isSettingPaid ? 'paid' : 'unpaid';

    // Resolve company_id if missing
    let compId = existing.company_id;
    if (!compId && existing.tax_number) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND tax_number = $2 LIMIT 1", [storeId, String(existing.tax_number).trim()]);
      if (compRes.rows.length > 0) compId = compRes.rows[0].id;
    }
    if (!compId && existing.supplier_name) {
      const compRes = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1", [storeId, String(existing.supplier_name).trim()]);
      if (compRes.rows.length > 0) compId = compRes.rows[0].id;
    }

    const treasuryRes = await syncPurchaseInvoiceTreasury(pool, {
      storeId: Number(storeId),
      invoiceId: Number(existing.id),
      invoiceNumber: existing.invoice_number,
      invoiceDate: existing.invoice_date || existing.created_at || new Date(),
      grandTotal: Number(existing.grand_total || existing.total_amount || 0),
      currency: existing.currency || 'TRY',
      exchangeRate: Number(existing.exchange_rate || 1) || 1,
      paymentMethod: targetMethod,
      paymentStatus: targetPaymentStatus,
      status: existing.status,
      isExpense: Boolean(existing.is_expense),
      companyId: compId || null,
      supplierName: existing.supplier_name || null,
      financialAccountId: isSettingPaid ? (financial_account_id !== undefined ? (financial_account_id ? Number(financial_account_id) : null) : existing.financial_account_id) : null,
      financialAccountName: isSettingPaid ? (financial_account_name !== undefined ? financial_account_name : existing.financial_account_name) : null,
      checkNoteNo: isSettingPaid ? (check_note_no || existing.check_note_no) : null,
      checkDueDate: isSettingPaid ? (check_due_date || existing.check_due_date) : null,
      checkInstrumentType: isSettingPaid ? (check_instrument_type || existing.check_instrument_type) : null,
      checkBankName: isSettingPaid ? (check_bank_name || existing.check_bank_name) : null
    });

    const result = await pool.query(
      `UPDATE purchase_invoices
       SET company_id = COALESCE($1, company_id),
           payment_status = $2,
           payment_method = $3,
           financial_account_id = $4,
           financial_account_name = $5,
           check_note_id = $6,
           check_note_no = $7,
           check_due_date = $8,
           check_instrument_type = $9,
           check_bank_name = $10
       WHERE id = $11 AND store_id = $12 RETURNING *`,
      [
        compId || null,
        targetPaymentStatus,
        targetMethod,
        treasuryRes.financialAccountId,
        treasuryRes.financialAccountName,
        treasuryRes.checkNoteId,
        isSettingPaid ? (check_note_no || existing.check_note_no || null) : null,
        isSettingPaid ? (check_due_date || existing.check_due_date || null) : null,
        isSettingPaid ? (check_instrument_type || existing.check_instrument_type || null) : null,
        isSettingPaid ? (check_bank_name || existing.check_bank_name || null) : null,
        id,
        storeId
      ]
    );

    const invoice = result.rows[0];

    if (compId) {
      // Remove any existing debt (payment) transaction for this invoice first (including orphan rows)
      await pool.query(
        "DELETE FROM current_account_transactions WHERE purchase_invoice_id = $1 AND type = 'debt'",
        [id]
      );
      const docKey = String(invoice.document_number || invoice.invoice_number || '').trim();
      if (docKey) {
        await pool.query(
          `DELETE FROM current_account_transactions
           WHERE purchase_invoice_id IS NULL
             AND store_id = $1
             AND company_id = $2
             AND type = 'debt'
             AND (TRIM(description) = $3 OR description LIKE 'Alış Faturası Ödemesi: ' || $3 || '%')`,
          [storeId, compId, docKey]
        );
      }

      // Ensure credit transaction exists for non-draft/non-cancelled
      if (!isCancelledOrDraftStatus(invoice.status)) {
        const creditRes = await pool.query("SELECT 1 FROM current_account_transactions WHERE purchase_invoice_id = $1 AND type = 'credit'", [id]);
        if (creditRes.rows.length === 0) {
          await pool.query(
            `INSERT INTO current_account_transactions 
              (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, transaction_date) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              storeId, compId, id, 'credit', Number(invoice.grand_total || invoice.total_amount || 0),
              invoice.currency || 'TRY', invoice.exchange_rate || 1,
              `Alış Faturası: ${invoice.invoice_number}`, invoice.invoice_date || invoice.created_at || new Date()
            ]
          );
        }

        if (treasuryRes.isPaid) {
          await pool.query(
            `INSERT INTO current_account_transactions 
              (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name, check_note_id) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
            [
              storeId, compId, id, 'debt', Number(invoice.grand_total || invoice.total_amount || 0),
              invoice.currency || 'TRY', invoice.exchange_rate || 1,
              `Alış Faturası Ödemesi: ${invoice.invoice_number} (${targetMethod})`,
              targetMethod, new Date(),
              treasuryRes.financialAccountId, treasuryRes.financialAccountName, treasuryRes.checkNoteId
            ]
          );
        }
      }
    }

    res.json(invoice);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Explicitly convert an existing invoice to an expense, cleanly reverting stocks and pinning supplier
router.post("/purchase/:id/convert-to-expense", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { id } = req.params;
  const { expense_category, expense_center } = req.body;

  try {
    const invRes = await pool.query("SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (invRes.rows.length === 0) return res.status(404).json({ error: "Fatura bulunamadı." });
    const inv = invRes.rows[0];
    if (isCancelledPurchaseInvoiceStatus(inv.status)) {
      return res.status(400).json({ error: "İptal edilmiş alış faturası gidere dönüştürülemez." });
    }

    const oldItemsRes = await pool.query(
      "SELECT product_name FROM purchase_invoice_items WHERE purchase_invoice_id = $1",
      [id]
    );
    const itemTexts = oldItemsRes.rows.map((r: any) => r.product_name).filter(Boolean);
    const customMatch = await matchCustomExpenseCenter(pool, storeId, [inv.supplier_name, inv.tax_number, inv.notes, ...itemTexts]);
    const detected = detectExpenseCategory(inv.supplier_name, inv.tax_number, inv.notes, itemTexts);
    const finalCategory = expense_category || inv.expense_category || customMatch?.linkedCategory || detected.expenseCategory || 'diger';
    const finalCenter = expense_center || inv.expense_center || customMatch?.key || detected.expenseCenter || 'office';

    const oldLinkedProds = await pool.query(
      "SELECT DISTINCT product_id FROM purchase_invoice_items WHERE purchase_invoice_id = $1 AND product_id IS NOT NULL",
      [id]
    );

    // 1. Revert any stock movements and auto-created products
    const { revertedCount, deletedProductsCount, deletedProductIds } = await revertInvoiceStockAndProducts(pool, storeId, Number(id));
    const deletedSet = new Set<number>((deletedProductIds || []).map((pid) => Number(pid)));

    // 2. Unlink item records from products & clear reserves so they are purely expense lines
    await pool.query(
      "UPDATE purchase_invoice_items SET product_id = NULL, barcode = NULL, product_code = NULL, match_status = CASE WHEN COALESCE(is_excluded, FALSE) = TRUE THEN 'excluded' ELSE 'skipped' END, reserved_quantity = 0, reserved_for = NULL WHERE purchase_invoice_id = $1",
      [id]
    );

    for (const r of oldLinkedProds.rows) {
      const pid = Number(r.product_id);
      if (!deletedSet.has(pid)) {
        await recalculateProductReservedStock(pool, pid, storeId);
      }
    }
    invalidateStoreProductsCache(storeId);

    // 3. Mark invoice as expense
    await pool.query(
      "UPDATE purchase_invoices SET is_expense = true, expense_category = $1, expense_center = $2, operator_status = 'completed', operator_processed_at = COALESCE(operator_processed_at, NOW()) WHERE id = $3",
      [finalCategory, finalCenter, id]
    );

    // 4. Pin supplier company as permanent expense
    if (inv.company_id) {
      await pool.query(
        "UPDATE companies SET is_expense = true, expense_category = $1, expense_center = $2 WHERE id = $3",
        [finalCategory, finalCenter, inv.company_id]
      );
    }
    if (inv.tax_number) {
      await pool.query(
        "UPDATE companies SET is_expense = true, expense_category = $1, expense_center = $2 WHERE store_id = $3 AND tax_number = $4",
        [finalCategory, finalCenter, storeId, inv.tax_number]
      );
    }

    // 5. Auto-deduct from Marketplace Vault / sync Treasury with Expense Center
    const convInvNo = inv.invoice_number || inv.document_number || `PI-${inv.id}`;
    const convGrandTotal = Number(inv.grand_total || inv.total_amount || 0);
    const convTreasury = await syncPurchaseInvoiceTreasury(pool, {
      storeId: Number(storeId),
      invoiceId: Number(inv.id),
      invoiceNumber: convInvNo,
      invoiceDate: inv.invoice_date || inv.created_at || new Date(),
      grandTotal: convGrandTotal,
      currency: inv.currency || 'TRY',
      exchangeRate: Number(inv.exchange_rate || 1) || 1,
      paymentMethod: inv.payment_method || 'term',
      paymentStatus: inv.payment_status || 'unpaid',
      status: inv.status || 'approved',
      isExpense: true,
      expenseCategory: finalCategory,
      expenseCenter: finalCenter,
      linkedCategory: customMatch?.linkedCategory || null,
      companyId: inv.company_id ? Number(inv.company_id) : null,
      supplierName: inv.supplier_name || null,
      taxNumber: inv.tax_number || null,
      financialAccountId: inv.financial_account_id ? Number(inv.financial_account_id) : null,
      financialAccountName: inv.financial_account_name || null,
    });
    if (convTreasury.marketplacePlatform && convTreasury.isPaid && convTreasury.financialAccountId) {
      await pool.query(
        `UPDATE purchase_invoices
         SET payment_method = 'marketplace_vault',
             payment_status = 'paid',
             financial_account_id = $1,
             financial_account_name = $2
         WHERE id = $3 AND store_id = $4`,
        [convTreasury.financialAccountId, convTreasury.financialAccountName, Number(inv.id), storeId]
      );
      if (inv.company_id && !isCancelledOrDraftStatus(inv.status)) {
        const exDebt = await pool.query(
          "SELECT id FROM current_account_transactions WHERE store_id = $1 AND purchase_invoice_id = $2 AND type = 'debt' LIMIT 1",
          [storeId, Number(inv.id)]
        );
        if (exDebt.rows.length === 0) {
          await pool.query(
            `INSERT INTO current_account_transactions
              (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name)
             VALUES ($1, $2, $3, 'debt', $4, $5, $6, $7, 'marketplace_vault', $8, $9, $10)`,
            [
              storeId, Number(inv.company_id), Number(inv.id), convGrandTotal,
              (inv.currency || 'TRY').toUpperCase(), Number(inv.exchange_rate || 1) || 1,
              `Pazaryeri Hakediş Mahsubu: ${convInvNo}`, inv.invoice_date || new Date(),
              convTreasury.financialAccountId, convTreasury.financialAccountName
            ]
          );
        }
      }
    }

    res.json({
      success: true,
      message: convTreasury.marketplacePlatform
        ? `Fatura gidere dönüştürüldü ve ${convTreasury.financialAccountName} bakiyesinden düşüldü.`
        : "Fatura başarıyla gidere dönüştürüldü, açılan stoklar iptal edildi ve tedarikçi gider olarak sabitlendi.",
      revertedStockMovements: revertedCount,
      deletedProductsCount: deletedProductsCount,
      is_expense: true,
      expense_category: finalCategory,
      expense_center: finalCenter,
      marketplace_vault_name: convTreasury.marketplacePlatform ? convTreasury.financialAccountName : null
    });
  } catch (err: any) {
    console.error("Error converting invoice to expense:", err);
    res.status(500).json({ error: err.message });
  }
});

// Manually match, re-match, or unlink a purchase invoice item to an inventory product (with full stock & supplier mapping reconciliation)
router.post("/purchase/:invoiceId/items/:itemId/match-product", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { invoiceId, itemId } = req.params;
  const { product_id } = req.body; // number or null (null = unlink)

  try {
    const invRes = await pool.query("SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2", [invoiceId, storeId]);
    if (invRes.rows.length === 0) return res.status(404).json({ error: "Fatura bulunamadı." });
    const inv = invRes.rows[0];
    const invNum = inv.document_number || inv.invoice_number || '';

    const itemRes = await pool.query(
      "SELECT * FROM purchase_invoice_items WHERE id = $1 AND purchase_invoice_id = $2",
      [itemId, invoiceId]
    );
    if (itemRes.rows.length === 0) return res.status(404).json({ error: "Fatura kalemi bulunamadı." });
    const item = itemRes.rows[0];
    const qty = item.system_quantity != null ? Number(item.system_quantity) : Number(item.quantity || 1);
    const oldProductId = item.product_id ? Number(item.product_id) : null;
    const newProductId = product_id ? Number(product_id) : null;

    // 1. If previously matched to a different product, revert old product's stock and clean up temporary invoice-generated product if applicable
    let deletedOldProductId: number | null = null;
    if (oldProductId && oldProductId !== newProductId) {
      const cleanupRes = await transferAndCleanupInvoiceGeneratedProduct(pool, storeId, {
        oldProductId,
        newProductId,
        invoiceId: Number(invoiceId),
        invoiceItemId: Number(itemId),
        invNum,
        itemQty: qty,
        unitPrice: Number(item.unit_price || 0),
        supplierVkn: inv.tax_number,
        itemProductName: item.product_name
      });
      deletedOldProductId = cleanupRes.deletedOldProductId;
    }

    // 2. If unlinking (newProductId is null)
    if (!newProductId) {
      const extractedTokens = extractModelTokens(item.product_name);
      const restoredCode = extractedTokens.length > 0 ? extractedTokens[0] : null;
      await pool.query(
        "UPDATE purchase_invoice_items SET product_id = NULL, barcode = NULL, product_code = $1, match_status = 'unmatched', reserved_quantity = 0, reserved_for = NULL WHERE id = $2",
        [restoredCode, itemId]
      );
      if (oldProductId) {
        await recalculateProductReservedStock(pool, oldProductId, storeId);
        syncProductStockToMarketplaces([oldProductId], storeId, { reason: `purchase_item_unlinked_${itemId}` }).catch(() => {});
      }
      invalidateStoreProductsCache(storeId);
      return res.json({
        success: true,
        message: "Ürün eşleştirmesi kaldırıldı ve stok hareketleri güncellendi.",
        product_id: null,
        barcode: null,
        product_code: restoredCode
      });
    }

    // 3. Linking to newProductId
    const prodRes = await pool.query(
      "SELECT id, name, barcode, COALESCE(product_code, sku, '') as product_code, stock_quantity FROM products WHERE id = $1 AND store_id = $2",
      [newProductId, storeId]
    );
    if (prodRes.rows.length === 0) return res.status(404).json({ error: "Hedef envanter ürünü bulunamadı." });
    const targetProd = prodRes.rows[0];

    await pool.query(
      "UPDATE purchase_invoice_items SET product_id = $1, match_status = 'matched', barcode = $2, product_code = COALESCE(NULLIF($3, ''), product_code) WHERE id = $4",
      [targetProd.id, targetProd.barcode, targetProd.product_code, itemId]
    );

    if (inv.tax_number && item.product_name) {
      await saveSupplierMapping(pool, storeId, inv.tax_number, item.product_name, targetProd.id, targetProd.product_code);
    }

    if (!inv.is_expense && qty > 0) {
      // Remove any redundant 'initial_stock' movement that was created for this exact invoice item quantity/cost
      await deduplicateInitialStockOnInvoiceMatch(
        pool, storeId, targetProd.id, qty, Number(item.unit_price || 0),
        Number(item.tax_rate ?? 20), inv.currency || 'TRY', Number(inv.exchange_rate) || 1
      );

      const movCheck = await pool.query(
        `SELECT 1 FROM stock_movements
         WHERE store_id = $1 AND product_id = $2
           AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
           AND invoice_id = $3
         LIMIT 1`,
        [storeId, targetProd.id, invoiceId]
      );
      if (movCheck.rows.length === 0) {
        await pool.query(
          "UPDATE products SET stock_quantity = COALESCE(stock_quantity, 0) + $1::numeric, cost_price = CASE WHEN COALESCE($2::numeric, 0) > 0 THEN $2::numeric ELSE cost_price END, cost_currency = COALESCE($3, cost_currency) WHERE id = $4 AND store_id = $5",
          [Math.round(qty), Number(item.unit_price || 0), inv.currency || 'TRY', targetProd.id, storeId]
        );
        await addStockMovement(
          pool, storeId, targetProd.id, 'in', Math.round(qty), 'purchase_invoice',
          `Alış Faturası: ${invNum}`, Number(item.unit_price || 0), inv.supplier_name || 'Tedarikçi', inv.currency || 'TRY',
          null, Number(invoiceId), 'purchase', invNum, inv.invoice_date || inv.created_at || new Date()
        );
      }
    }

    if (oldProductId && oldProductId !== targetProd.id) {
      await recalculateProductStockFromLedger(pool, storeId, oldProductId);
      await recalculateProductReservedStock(pool, oldProductId, storeId);
    }
    await recalculateProductStockFromLedger(pool, storeId, targetProd.id);
    if (Number(item.reserved_quantity || 0) > 0) {
      await recalculateProductReservedStock(pool, targetProd.id, storeId);
    }
    syncProductStockToMarketplaces([targetProd.id], storeId, { reason: `purchase_item_matched_${itemId}` }).catch(() => {});

    invalidateStoreProductsCache(storeId);
    return res.json({
      success: true,
      message: deletedOldProductId
        ? `"${item.product_name}" kalemi "${targetProd.name}" ürününe taşındı ve geçici fatura ürün kartı envanterden kaldırıldı.`
        : `"${item.product_name}" kalemi "${targetProd.name}" ürünü ile eşleştirildi ve stoklara işlendi.`,
      product_id: targetProd.id,
      barcode: targetProd.barcode,
      product_code: targetProd.product_code,
      matched_product_name: targetProd.name,
      deleted_old_product_id: deletedOldProductId
    });
  } catch (err: any) {
    console.error("Error matching purchase invoice item:", err);
    res.status(500).json({ error: err.message });
  }
});

// Explicitly convert an existing expense invoice to a stock/commercial purchase
router.post("/purchase/:id/convert-to-stock", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { id } = req.params;

  try {
    const invRes = await pool.query("SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (invRes.rows.length === 0) return res.status(404).json({ error: "Fatura bulunamadı." });
    const inv = invRes.rows[0];
    if (isCancelledPurchaseInvoiceStatus(inv.status)) {
      return res.status(400).json({ error: "İptal edilmiş alış faturası stoklu alıma dönüştürülemez." });
    }

    // 1. Mark invoice as NOT expense (if previously auto-settled via marketplace_vault, revert to term/unpaid and clean up vault deduction)
    const wasMpVault = String(inv.payment_method || '').toLowerCase() === 'marketplace_vault';
    await pool.query(
      wasMpVault
        ? `UPDATE purchase_invoices
           SET is_expense = false, expense_category = NULL, expense_center = NULL,
               payment_method = 'term', payment_status = 'unpaid',
               financial_account_id = NULL, financial_account_name = NULL,
               operator_status = 'completed', operator_processed_at = COALESCE(operator_processed_at, NOW())
           WHERE id = $1`
        : "UPDATE purchase_invoices SET is_expense = false, expense_category = NULL, expense_center = NULL, operator_status = 'completed', operator_processed_at = COALESCE(operator_processed_at, NOW()) WHERE id = $1",
      [id]
    );
    if (wasMpVault) {
      await deletePortfolioTxForSource(pool, Number(storeId), 'purchase_invoice', Number(id));
      await pool.query(
        "DELETE FROM current_account_transactions WHERE store_id = $1 AND purchase_invoice_id = $2 AND type = 'debt' AND LOWER(COALESCE(payment_method, '')) = 'marketplace_vault'",
        [storeId, Number(id)]
      );
    }

    // 2. Unpin company from being expense so future syncs/queries treat it as stock supplier
    if (inv.company_id) {
      await pool.query(
        "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE id = $1 AND store_id = $2",
        [inv.company_id, storeId]
      );
    }
    if (inv.tax_number) {
      await pool.query(
        "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE store_id = $1 AND tax_number = $2",
        [storeId, inv.tax_number]
      );
    }

    // 3. Process items and restore / create product stock links
    const itemsRes = await pool.query(
      "SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = $1 ORDER BY id ASC",
      [id]
    );

    let processedItemsCount = 0;
    let addedStockCount = 0;
    const convertedProductIds: number[] = [];

    for (const item of itemsRes.rows) {
      let resolvedProductId = item.product_id;
      let resolvedBarcode = item.barcode;
      let resolvedProductCode = item.product_code;

      const qtyToStock = (item.system_quantity != null && Number(item.system_quantity) > 0) ? Number(item.system_quantity) : Number(item.quantity || 1);
      const itemUnitCost = (qtyToStock > 0 && Number(item.total_price) > 0)
        ? Number((Number(item.total_price) / qtyToStock).toFixed(4))
        : Number(item.unit_price || 0);

      if (!resolvedProductId) {
        const resolved = await findOrCreateProductForInvoiceItem(pool, storeId, {
          supplierVkn: inv.tax_number,
          productName: item.product_name,
          barcode: item.barcode,
          productCode: item.product_code,
          sellerCode: item.seller_code,
          buyerCode: item.buyer_code,
          unitPrice: itemUnitCost,
          taxRate: Number(item.tax_rate || 20),
          currency: inv.currency || 'TRY',
          unitCode: item.system_unit_code || item.unit_code || 'Adet'
        });
        resolvedProductId = resolved.productId;
        resolvedBarcode = resolved.barcode;
        resolvedProductCode = resolved.productCode;
      }

      if (resolvedProductId) {
        // Update purchase invoice item record
        await pool.query(
          "UPDATE purchase_invoice_items SET product_id = $1, barcode = COALESCE($2, barcode), product_code = COALESCE($3, product_code) WHERE id = $4",
          [resolvedProductId, resolvedBarcode, resolvedProductCode, item.id]
        );

        if (inv.tax_number && item.product_name) {
          await saveSupplierMapping(pool, storeId, inv.tax_number, item.product_name, resolvedProductId, resolvedProductCode);
        }

        if (qtyToStock > 0) {
          // Check if stock movement already recorded
          const movCheck = await pool.query(
            "SELECT 1 FROM stock_movements WHERE store_id = $1 AND invoice_id = $2 AND product_id = $3 AND source = 'purchase_invoice' LIMIT 1",
            [storeId, id, resolvedProductId]
          );

          if (movCheck.rows.length === 0) {
            convertedProductIds.push(Number(resolvedProductId));
            await pool.query(
              "UPDATE products SET stock_quantity = stock_quantity + $1, cost_price = $2, cost_currency = $3 WHERE id = $4 AND store_id = $5",
              [qtyToStock, itemUnitCost, inv.currency || 'TRY', resolvedProductId, storeId]
            );

            await addStockMovement(
              pool, storeId, resolvedProductId, 'in', qtyToStock, 'purchase_invoice',
              `Alış Faturası: ${inv.invoice_number || inv.document_number}`, itemUnitCost, inv.supplier_name || 'Tedarikçi', inv.currency || 'TRY',
              null, Number(id), 'purchase', inv.invoice_number || inv.document_number, inv.invoice_date || inv.created_at || new Date()
            );
            addedStockCount++;
          }
        }
        processedItemsCount++;
      }
    }

    if (convertedProductIds.length > 0) {
      syncProductStockToMarketplaces(convertedProductIds, storeId, { reason: `convert_to_stock_invoice_${id}` }).catch(err =>
        console.error("[Convert To Stock Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.json({
      success: true,
      message: "Fatura başarıyla Stoklu Alım statüsüne geçirildi ve ürün stokları sisteme işlendi.",
      is_expense: false,
      processedItemsCount,
      addedStockCount
    });
  } catch (err: any) {
    console.error("Error converting invoice to stock:", err);
    res.status(500).json({ error: err.message });
  }
});

// Auto-fix misclassified Bimel invoices & unpin Bimel from companies
(async function repairMisclassifiedBimel() {
  try {
    // 1. Unpin any company with name containing Bimel from being expense
    await pool.query(
      "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE (LOWER(title) LIKE '%bimel%' OR LOWER(title) LIKE '%bimel elektronik%') AND is_expense = true"
    );

    // 2. Convert BML2026000019517 or any BML/Bimel invoice if marked as expense
    const bmlInvs = await pool.query(
      "SELECT id, store_id, invoice_number, supplier_name, tax_number, currency FROM purchase_invoices WHERE (invoice_number LIKE '%BML2026000019517%' OR UPPER(invoice_number) = 'BML2026000019517' OR LOWER(supplier_name) LIKE '%bimel%') AND is_expense = true AND COALESCE(operator_status, 'completed') = 'completed'"
    );

    for (const row of bmlInvs.rows) {
      console.log(`[AUTO-REPAIR] Converting Bimel invoice #${row.invoice_number} (ID: ${row.id}) to stock purchase...`);
      await pool.query(
        "UPDATE purchase_invoices SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE id = $1",
        [row.id]
      );
      
      const itemsRes = await pool.query("SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = $1", [row.id]);
      for (const item of itemsRes.rows) {
        let prodId = item.product_id;
        if (!prodId) {
          const { productId, barcode, productCode } = await resolveProductInfo(pool, row.store_id, null, item.barcode, item.product_code);
          if (productId) {
            prodId = productId;
            await pool.query("UPDATE purchase_invoice_items SET product_id = $1, barcode = COALESCE($2, barcode), product_code = COALESCE($3, product_code) WHERE id = $4", [productId, barcode, productCode, item.id]);
          } else {
            prodId = null;
          }
        }
        if (prodId) {
          const qty = item.system_quantity != null ? Number(item.system_quantity) : Number(item.quantity || 1);
          const movCheck = await pool.query("SELECT 1 FROM stock_movements WHERE store_id = $1 AND invoice_id = $2 AND product_id = $3 AND source = 'purchase_invoice' LIMIT 1", [row.store_id, row.id, prodId]);
          if (movCheck.rows.length === 0 && qty > 0) {
            await pool.query("UPDATE products SET stock_quantity = stock_quantity + $1, cost_price = $2, cost_currency = $3 WHERE id = $4 AND store_id = $5", [qty, item.unit_price || 0, row.currency || 'TRY', prodId, row.store_id]);
            await addStockMovement(pool, row.store_id, prodId, 'in', qty, 'purchase_invoice', `Alış Faturası: ${row.invoice_number}`, item.unit_price || 0, row.supplier_name || 'Bimel', row.currency || 'TRY', null, row.id, 'purchase', row.invoice_number, row.invoice_date || row.created_at || new Date());
          }
        }
      }
    }
  } catch (err) {
    console.error("[AUTO-REPAIR-BIMEL] Error:", err);
  }
})();

// Auto-repair all historical expense invoices in the store that were mistakenly treated as inventory
router.post("/purchase/auto-repair-expenses", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);

  try {
    const invRes = await pool.query(
      "SELECT id, invoice_number, supplier_name, tax_number, company_id, is_expense, expense_category, expense_center FROM purchase_invoices WHERE store_id = $1 AND COALESCE(operator_status, 'completed') = 'completed'",
      [storeId]
    );

    let repairedInvoices = 0;
    let totalRevertedMovements = 0;
    let totalDeletedProducts = 0;

    for (const inv of invRes.rows) {
      const expenseCheck = await resolveExpenseClassification(pool, storeId, {
        supplierTitle: inv.supplier_name,
        supplierVkn: inv.tax_number,
        companyId: inv.company_id,
        pinToCompany: true
      });

      if (expenseCheck.isExpense) {
        const finalCategory = inv.expense_category || expenseCheck.expenseCategory || 'diger';
        const finalCenter = inv.expense_center || expenseCheck.expenseCenter || 'office';

        // Revert stock and products if it wasn't marked as expense or still has products/stock
        const { revertedCount, deletedProductsCount } = await revertInvoiceStockAndProducts(pool, storeId, Number(inv.id));
        
        await pool.query(
          "UPDATE purchase_invoice_items SET product_id = NULL, barcode = NULL, product_code = NULL WHERE purchase_invoice_id = $1",
          [inv.id]
        );

        await pool.query(
          "UPDATE purchase_invoices SET is_expense = true, expense_category = $1, expense_center = $2 WHERE id = $3",
          [finalCategory, finalCenter, inv.id]
        );

        repairedInvoices++;
        totalRevertedMovements += revertedCount;
        totalDeletedProducts += deletedProductsCount;
      }
    }

    if (repairedInvoices > 0 || totalDeletedProducts > 0) {
      invalidateStoreProductsCache(storeId);
    }

    res.json({
      success: true,
      message: `${repairedInvoices} adet gider faturası tespit edildi ve onarıldı.`,
      repairedInvoices,
      totalRevertedMovements,
      totalDeletedProducts
    });
  } catch (err: any) {
    console.error("Error auto-repairing expense invoices:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update a purchase invoice item's matched product_id, barcode or product_code with complete stock movement & inventory synchronization
router.put("/purchase/items/:itemId", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const itemId = req.params.itemId;
    const { product_id, barcode, product_code, adjust_stock = true } = req.body;

    await client.query("BEGIN");

    const itemRes = await client.query(
      `SELECT pii.*, pi.invoice_number, pi.store_id, pi.is_expense, pi.tax_number as supplier_vkn, pi.currency, pi.exchange_rate, pi.supplier_name
       FROM purchase_invoice_items pii
       JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
       WHERE pii.id = $1 AND pi.store_id = $2`,
      [itemId, storeId]
    );

    if (itemRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Fatura kalemi bulunamadı." });
    }

    const currentItem = itemRes.rows[0];
    const oldProductId = currentItem.product_id ? Number(currentItem.product_id) : null;
    const newProductId = product_id !== undefined ? (product_id ? Number(product_id) : null) : oldProductId;
    const itemQty = (currentItem.system_quantity != null && Number(currentItem.system_quantity) > 0)
      ? Number(currentItem.system_quantity)
      : Number(currentItem.quantity || 1);
    const unitPrice = (itemQty > 0 && Number(currentItem.total_price) > 0)
      ? Number((Number(currentItem.total_price) / itemQty).toFixed(4))
      : (Number(currentItem.unit_price) || 0);
    const isExpense = currentItem.is_expense === true;

    const targetBarcode = newProductId
      ? (barcode !== undefined ? barcode : currentItem.barcode)
      : (barcode !== undefined ? barcode : null);
    const extractedTokens = extractModelTokens(currentItem.product_name || '');
    const targetCode = newProductId
      ? (product_code !== undefined ? product_code : currentItem.product_code)
      : (product_code !== undefined ? product_code : (extractedTokens.length > 0 ? extractedTokens[0] : null));

    await client.query(
      `UPDATE purchase_invoice_items 
       SET product_id = $1, 
           barcode = $2, 
           product_code = $3 
       WHERE id = $4`,
      [newProductId, targetBarcode, targetCode, itemId]
    );

    // If not expense invoice and product link changed, synchronize inventory & stock movements!
    let deletedOldProductId: number | null = null;
    if (!isExpense && adjust_stock && oldProductId !== newProductId) {
      // 1. Revert stock from old product and clean up if it was an invoice-generated product
      if (oldProductId) {
        const cleanupRes = await transferAndCleanupInvoiceGeneratedProduct(client, storeId, {
          oldProductId,
          newProductId,
          invoiceId: Number(currentItem.purchase_invoice_id),
          invoiceItemId: Number(itemId),
          invNum: currentItem.invoice_number || String(currentItem.purchase_invoice_id),
          itemQty,
          unitPrice,
          supplierVkn: currentItem.supplier_vkn,
          itemProductName: currentItem.product_name
        });
        deletedOldProductId = cleanupRes.deletedOldProductId;
      }

      // 2. Add stock to new product
      if (newProductId) {
        const prodInfo = await client.query("SELECT barcode, COALESCE(product_code, sku, '') as product_code FROM products WHERE id = $1 AND store_id = $2", [newProductId, storeId]);
        if (prodInfo.rows.length > 0) {
          await client.query(
            "UPDATE purchase_invoice_items SET barcode = COALESCE($1, barcode), product_code = COALESCE(NULLIF($2, ''), product_code) WHERE id = $3",
            [prodInfo.rows[0].barcode, prodInfo.rows[0].product_code, itemId]
          );
        }

        // Remove any redundant 'initial_stock' movement that was created for this exact invoice item quantity/cost
        await deduplicateInitialStockOnInvoiceMatch(
          client, storeId, newProductId, itemQty, unitPrice,
          Number(currentItem.tax_rate ?? 20), currentItem.currency || 'TRY', Number(currentItem.exchange_rate) || 1
        );

        const existingMovCheck = await client.query(
          `SELECT 1 FROM stock_movements
           WHERE store_id = $1 AND product_id = $2
             AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
             AND invoice_id = $3
           LIMIT 1`,
          [storeId, newProductId, currentItem.purchase_invoice_id]
        );

        if (existingMovCheck.rows.length === 0) {
          await client.query(
            "UPDATE products SET stock_quantity = COALESCE(stock_quantity, 0) + $1::numeric, cost_price = CASE WHEN $2::numeric > 0 THEN $2::numeric ELSE cost_price END, cost_currency = $3 WHERE id = $4 AND store_id = $5",
            [itemQty, unitPrice, currentItem.currency || 'TRY', newProductId, storeId]
          );
          // Insert new stock movement
          await client.query(
            `INSERT INTO stock_movements 
             (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, created_at, invoice_id, invoice_type, invoice_number) 
             VALUES ($1, $2, 'in', $3, 'purchase_invoice', $4, $5, $6, $7, $8, $9, 'purchase', $10)`,
            [
              storeId,
              newProductId,
              itemQty,
              `Alış Faturası: ${currentItem.invoice_number || currentItem.purchase_invoice_id}`,
              unitPrice,
              currentItem.supplier_name || 'Tedarikçi',
              currentItem.currency || 'TRY',
              currentItem.invoice_date || currentItem.created_at || new Date(),
              currentItem.purchase_invoice_id,
              currentItem.invoice_number
            ]
          );
        }
      }

      // 3. Update supplier product mapping for future invoices
      if (currentItem.supplier_vkn && currentItem.product_name && newProductId) {
        await saveSupplierMapping(
          client,
          storeId,
          currentItem.supplier_vkn,
          currentItem.product_name,
          newProductId,
          targetCode || currentItem.product_code
        );
      }
    }
    if (oldProductId && oldProductId !== newProductId) {
      await recalculateProductStockFromLedger(client, storeId, oldProductId);
    }
    if (newProductId) {
      await recalculateProductStockFromLedger(client, storeId, newProductId);
    }
    invalidateStoreProductsCache(storeId);

    await client.query("COMMIT");
    res.json({
      success: true,
      deleted_old_product_id: deletedOldProductId,
      message: deletedOldProductId
        ? "Fatura kalemi hedef ürüne taşındı ve geçici fatura ürün kartı envanterden kaldırıldı."
        : "Fatura kalemi ve stok eşleştirmesi başarıyla güncellendi."
    });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Error updating purchase invoice item:", err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Create a dedicated product directly from an invoice item and link it
router.post("/purchase/items/:itemId/create-product", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
    const itemId = req.params.itemId;
    const { name, barcode, product_code, price, cost_price } = req.body;

    await client.query("BEGIN");

    const itemRes = await client.query(
      `SELECT pii.*, pi.invoice_number, pi.store_id, pi.is_expense, pi.tax_number as supplier_vkn, pi.currency, pi.supplier_name
       FROM purchase_invoice_items pii
       JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
       WHERE pii.id = $1 AND pi.store_id = $2`,
      [itemId, storeId]
    );

    if (itemRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Fatura kalemi bulunamadı." });
    }

    const currentItem = itemRes.rows[0];
    const oldProductId = currentItem.product_id ? Number(currentItem.product_id) : null;
    const itemQty = (currentItem.system_quantity != null && Number(currentItem.system_quantity) > 0)
      ? Number(currentItem.system_quantity)
      : Number(currentItem.quantity || 1);
    const defaultUnitCost = (itemQty > 0 && Number(currentItem.total_price) > 0)
      ? Number((Number(currentItem.total_price) / itemQty).toFixed(4))
      : (Number(currentItem.unit_price) || 0);
    const unitPrice = cost_price != null ? Number(cost_price) : defaultUnitCost;
    const sellingPrice = price != null ? Number(price) : (unitPrice * 1.25);
    const taxRate = Number(currentItem.tax_rate) || 20;

    const prodName = (name || currentItem.product_name || 'Yeni Ürün').trim();
    const finalBarcode = (barcode || currentItem.barcode || generateTempBarcode()).trim();
    const finalCode = (product_code || currentItem.product_code || null);
    const finalUnit = String(currentItem.system_unit_code || currentItem.unit_code || 'Adet').trim();

    // Create new product
    const newProdRes = await client.query(
      `INSERT INTO products 
       (store_id, name, barcode, product_code, sku, price, cost_price, cost_currency, tax_rate, stock_quantity, currency, unit, product_type, labels) 
       VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $8, $9, $7, $10, 'product', '["fatura_kalem_revizyon"]'::jsonb) 
       RETURNING id`,
      [storeId, prodName, finalBarcode, finalCode, sellingPrice, unitPrice, currentItem.currency || 'TRY', taxRate, itemQty, finalUnit]
    );

    const newProductId = newProdRes.rows[0].id;

    // Update purchase_invoice_items
    await client.query(
      `UPDATE purchase_invoice_items 
       SET product_id = $1, barcode = $2, product_code = $3, product_name = $4 
       WHERE id = $5`,
      [newProductId, finalBarcode, finalCode, prodName, itemId]
    );

    // If old product existed, deduct stock
    if (oldProductId && oldProductId !== newProductId) {
      await client.query(
        "UPDATE products SET stock_quantity = GREATEST(0, stock_quantity - $1) WHERE id = $2 AND store_id = $3",
        [itemQty, oldProductId, storeId]
      );
      await client.query(
        `DELETE FROM stock_movements 
         WHERE id IN (
           SELECT id FROM stock_movements 
           WHERE store_id = $1 AND invoice_id = $2 AND product_id = $3 AND source = 'purchase_invoice' 
           LIMIT 1
         )`,
        [storeId, currentItem.purchase_invoice_id, oldProductId]
      );
    }

    // Insert stock movement for new product
    await client.query(
      `INSERT INTO stock_movements 
       (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, created_at, invoice_id, invoice_type, invoice_number) 
       VALUES ($1, $2, 'in', $3, 'purchase_invoice', $4, $5, $6, $7, $8, $9, 'purchase', $10)`,
      [
        storeId,
        newProductId,
        itemQty,
        `Alış Faturası: ${currentItem.invoice_number || currentItem.purchase_invoice_id}`,
        unitPrice,
        currentItem.supplier_name || 'Tedarikçi',
        currentItem.currency || 'TRY',
        currentItem.invoice_date || currentItem.created_at || new Date(),
        currentItem.purchase_invoice_id,
        currentItem.invoice_number
      ]
    );

    // Update supplier product mapping
    if (currentItem.supplier_vkn && prodName) {
      await saveSupplierMapping(
        client,
        storeId,
        currentItem.supplier_vkn,
        prodName,
        newProductId,
        finalCode
      );
    }

    await client.query("COMMIT");
    invalidateStoreProductsCache(storeId);
    res.json({ success: true, product_id: newProductId, message: "Yeni ürün kartı oluşturuldu ve fatura kalemi başarıyla bağlandı." });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Error creating product from purchase invoice item:", err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Re-sync an existing purchase invoice lines and matching from official e-invoice service details
router.post("/purchase/:id/re-sync-matching", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { id } = req.params;

  try {
    const invRes = await pool.query("SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (invRes.rows.length === 0) return res.status(404).json({ error: "Fatura bulunamadı." });
    const invoice = invRes.rows[0];

    if (!invoice.ettn) {
      return res.status(400).json({ error: "Bu faturaya ait ETTN numarası bulunamadı." });
    }

    const service = await getEInvoiceService(storeId);
    if (!service) {
      return res.status(400).json({ error: "E-Fatura entegratör servisi bulunamadı." });
    }

    const details = await service.getInvoiceDetailsByUuid(invoice.ettn);
    if (!details) {
      return res.status(404).json({ error: "Entegratörden fatura kalemleri çekilemedi." });
    }

    const parsedLines = parseOfficialInvoiceLines(details);

    if (parsedLines.length === 0) {
      return res.status(400).json({ error: "Fatura içerisinde ürün satırı bulunamadı." });
    }

    // Snapshot existing manual product links and reserves before rebuilding lines
    const oldPiiRes = await pool.query(
      "SELECT id, product_id, barcode, product_code, product_name, system_quantity, system_unit_code, reserved_quantity, reserved_for FROM purchase_invoice_items WHERE purchase_invoice_id = $1 ORDER BY id ASC",
      [invoice.id]
    );
    const oldItemsList = oldPiiRes.rows;

    // Revert existing stock movements and auto-created products for this invoice
    await revertInvoiceStockAndProducts(pool, storeId, Number(invoice.id));
    await pool.query("DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = $1", [invoice.id]);

    let sumBase = 0;
    let sumTax = 0;
    let processedCount = 0;
    for (let idx = 0; idx < parsedLines.length; idx++) {
      const { productName, sellerCode, buyerCode, barcode, qty, up, tr, taxAmount, lineTotal, isExcluded } = parsedLines[idx];

      if (isExcluded) {
        await pool.query(
          `INSERT INTO purchase_invoice_items 
           (purchase_invoice_id, product_id, match_status, match_note, product_name, barcode, product_code, quantity, unit_price, tax_rate, tax_amount, total_price, is_excluded) 
           VALUES ($1, NULL, 'excluded', 'Bilgi Satırı (Toplamdan Hariç)', $2, NULL, $3, $4, $5, 0, 0, 0, true)`,
          [invoice.id, productName, sellerCode || buyerCode || null, qty, up]
        );
        processedCount++;
        continue;
      }

      sumBase += lineTotal;
      sumTax += taxAmount;

      const prevMatch = oldItemsList[idx] && (
        (oldItemsList[idx].product_name || '').trim().toLowerCase() === productName.trim().toLowerCase() ||
        oldItemsList.length === parsedLines.length
      ) ? oldItemsList[idx] : null;

      // Match product with robust capacity-aware engine or auto-create invoice product
      let productId: number | null = null;
      let finalBarcode: string | null = barcode;
      let finalProductCode: string | null = sellerCode || buyerCode || null;

      if (!invoice.is_expense) {
        if (prevMatch?.product_id) {
          const checkProd = await pool.query("SELECT id, barcode, COALESCE(product_code, sku, '') as product_code FROM products WHERE id = $1 AND store_id = $2", [prevMatch.product_id, storeId]);
          if (checkProd.rows.length > 0) {
            productId = Number(checkProd.rows[0].id);
            finalBarcode = checkProd.rows[0].barcode || finalBarcode;
            finalProductCode = checkProd.rows[0].product_code || finalProductCode;
          }
        }
        if (!productId) {
          const resolved = await findOrCreateProductForInvoiceItem(pool, storeId, {
            supplierVkn: invoice.tax_number,
            productName,
            barcode,
            productCode: sellerCode || buyerCode,
            sellerCode,
            buyerCode,
            unitPrice: up,
            taxRate: tr,
            currency: invoice.currency || 'TRY'
          });
          productId = resolved.productId;
          finalBarcode = resolved.barcode;
          finalProductCode = resolved.productCode;

          if (invoice.tax_number && productName && productId && !resolved.autoCreated) {
            await saveSupplierMapping(pool, storeId, invoice.tax_number, productName, productId, finalProductCode);
          }
        }
      }

      const sysQty = prevMatch?.system_quantity != null ? Number(prevMatch.system_quantity) : null;
      const sysUnit = prevMatch?.system_unit_code || null;
      const qtyToStock = sysQty != null && sysQty > 0 ? sysQty : qty;
      const resQty = !invoice.is_expense ? Number(prevMatch?.reserved_quantity || 0) : 0;
      const resFor = resQty > 0 ? (prevMatch?.reserved_for || null) : null;

      await pool.query(
        `INSERT INTO purchase_invoice_items 
         (purchase_invoice_id, product_id, product_name, barcode, product_code, quantity, system_quantity, system_unit_code, unit_price, tax_rate, tax_amount, total_price, reserved_quantity, reserved_for, is_excluded) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, false)`,
        [invoice.id, productId, productName, finalBarcode, finalProductCode, qty, sysQty, sysUnit, up, tr, taxAmount, lineTotal, resQty, resFor]
      );

      // Update product stock and add stock movement
      if (productId && !invoice.is_expense && qtyToStock > 0) {
        const unitCostExcl = sysQty != null && sysQty > 0 ? Number((lineTotal / sysQty).toFixed(4)) : up;
        await pool.query(
          "UPDATE products SET stock_quantity = COALESCE(stock_quantity, 0) + $1::numeric, cost_price = CASE WHEN $2::numeric > 0 THEN $2::numeric ELSE cost_price END, cost_currency = COALESCE($3, cost_currency) WHERE id = $4 AND store_id = $5",
          [qtyToStock, unitCostExcl, invoice.currency || 'TRY', productId, storeId]
        );
        await addStockMovement(
          pool,
          storeId,
          productId,
          'in',
          qtyToStock,
          'purchase_invoice',
          `Alış Faturası: ${invoice.invoice_number}`,
          unitCostExcl,
          invoice.supplier_name,
          invoice.currency || 'TRY',
          null,
          invoice.id,
          'purchase',
          invoice.invoice_number,
          invoice.invoice_date || invoice.created_at || new Date()
        );
      }
      processedCount++;
    }

    // Also restore official e-Fatura totals on purchase_invoices and current_account_transactions!
    const officialGrand = Number(details.legalMonetaryTotal?.payableAmount || details.PayableAmount || 0) || Number((sumBase + sumTax).toFixed(2));
    const officialTax = Number(details.taxTotal?.reduce?.((s: number, t: any) => s + Number(t.taxAmount || t.TaxAmount || 0), 0) || 0) || Number(sumTax.toFixed(2));
    const officialBase = Number(details.legalMonetaryTotal?.taxExclusiveAmount || details.TaxExclusiveAmount || 0) || Number((officialGrand - officialTax).toFixed(2));
    if (officialGrand > 0) {
      await pool.query(
        `UPDATE purchase_invoices
         SET total_amount = $1, tax_amount = $2, grand_total = $3, is_tax_inclusive = false
         WHERE id = $4`,
        [officialBase, officialTax, officialGrand, invoice.id]
      );
      await pool.query(
        `UPDATE current_account_transactions
         SET amount = $1
         WHERE purchase_invoice_id = $2`,
        [officialGrand, invoice.id]
      );
    }

    // Recalculate exact stock_quantity = SUM(in) - SUM(out) for every affected product
    const resyncedPids = await pool.query(
      "SELECT DISTINCT product_id FROM purchase_invoice_items WHERE purchase_invoice_id = $1 AND product_id IS NOT NULL",
      [invoice.id]
    );
    for (const r of resyncedPids.rows) {
      await recalculateProductStockFromLedger(pool, storeId, Number(r.product_id));
    }

    res.json({
      success: true,
      message: `${processedCount} adet fatura kalemi ve fatura toplamları resmi e-fatura tutarlarıyla (${officialGrand.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}) senkronize edildi.`,
      processedCount
    });
  } catch (err: any) {
    console.error("Error re-syncing invoice matching:", err);
    res.status(500).json({ error: err.message });
  }
});

// Operator Approval Endpoint (Gider Olarak Onayla OR Stoklu Alım Onayı with match/create/skip + Rezerve)
router.post("/purchase/:id/operator-approve", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { id } = req.params;
  const {
    mode = 'stock', // 'expense' | 'stock'
    expense_category,
    expense_center,
    remember_supplier_expense = false,
    target_warehouse_id = null,
    items: submittedItems = []
  } = req.body || {};

  const client = await pool.connect();
  const affectedProductIds: number[] = [];
  const deletedApprovedProductIds = new Set<number>();

  try {
    await client.query("BEGIN");

    // Resolve optional target warehouse for two-stage receiving (only if belongs to same family)
    let resolvedReceivingStoreId = Number(storeId);
    if (target_warehouse_id && Number(target_warehouse_id) !== Number(storeId)) {
      const rootCheck = await client.query("SELECT COALESCE(parent_id, id) AS root_id FROM stores WHERE id = $1", [storeId]);
      const rootId = Number(rootCheck.rows[0]?.root_id || storeId);
      const whCheck = await client.query(
        "SELECT id FROM stores WHERE id = $1 AND (id = $2 OR parent_id = $2)",
        [Number(target_warehouse_id), rootId]
      );
      if (whCheck.rows.length > 0) {
        resolvedReceivingStoreId = Number(whCheck.rows[0].id);
      }
    }

    const invRes = await client.query(
      "SELECT * FROM purchase_invoices WHERE id = $1 AND store_id = $2 FOR UPDATE",
      [id, storeId]
    );
    if (invRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Alış faturası bulunamadı." });
    }
    const inv = invRes.rows[0];
    if (isCancelledPurchaseInvoiceStatus(inv.status)) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "İptal edilmiş alış faturası onaylanamaz." });
    }
    const invNum = inv.document_number || inv.invoice_number || `#${inv.id}`;

    const dbItemsRes = await client.query(
      "SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = $1 ORDER BY id ASC",
      [inv.id]
    );
    const dbItems = dbItemsRes.rows;

    if (mode === 'expense') {
      const dbLineNames = dbItems.map((d: any) => d.product_name).filter(Boolean);
      const customMatch = await matchCustomExpenseCenter(client, storeId, [inv.supplier_name, inv.tax_number, inv.notes, ...dbLineNames]);
      const detected = detectExpenseCategory(inv.supplier_name, inv.tax_number, inv.notes, dbLineNames);
      const finalCategory = expense_category || inv.expense_category || customMatch?.linkedCategory || detected.expenseCategory || 'diger';
      const finalCenter = expense_center || inv.expense_center || customMatch?.key || detected.expenseCenter || 'office';

      for (const dItem of dbItems) {
        if (dItem.product_id) {
          affectedProductIds.push(Number(dItem.product_id));
        }
      }

      // Defensive rollback of any prior product stock linked to this invoice
      const opRevert = await revertInvoiceStockAndProducts(client, storeId, Number(inv.id));
      for (const dPid of opRevert.deletedProductIds || []) {
        deletedApprovedProductIds.add(Number(dPid));
      }

      await client.query(
        `UPDATE purchase_invoice_items
         SET product_id = NULL, match_status = CASE WHEN COALESCE(is_excluded, FALSE) = TRUE THEN 'excluded' ELSE 'skipped' END, match_note = CASE WHEN COALESCE(is_excluded, FALSE) = TRUE THEN 'Bilgi Satırı (Toplamdan Hariç)' ELSE 'Gider olarak onaylandı' END, reserved_quantity = 0, reserved_for = NULL
         WHERE purchase_invoice_id = $1`,
        [inv.id]
      );

      await client.query(
        `UPDATE purchase_invoices
         SET is_expense = true,
             expense_category = $1,
             expense_center = $2,
             operator_status = 'completed',
             operator_processed_at = NOW(),
             status = CASE WHEN UPPER(COALESCE(e_document_type, '')) != 'TICARIFATURA' AND status = 'pending' THEN 'approved' ELSE status END
         WHERE id = $3`,
        [finalCategory, finalCenter, inv.id]
      );

      if (remember_supplier_expense === true) {
        if (inv.company_id) {
          await client.query(
            "UPDATE companies SET is_expense = true, expense_category = $1, expense_center = $2 WHERE id = $3 AND store_id = $4",
            [finalCategory, finalCenter, inv.company_id, storeId]
          );
        }
        if (inv.tax_number) {
          await client.query(
            "UPDATE companies SET is_expense = true, expense_category = $1, expense_center = $2 WHERE store_id = $3 AND tax_number = $4",
            [finalCategory, finalCenter, storeId, inv.tax_number]
          );
        }
      }
    } else {
      // mode === 'stock'
      const submittedByItemId = new Map<number, any>();
      if (Array.isArray(submittedItems)) {
        for (const si of submittedItems) {
          if (si?.itemId) submittedByItemId.set(Number(si.itemId), si);
        }
      }

      for (const dbItem of dbItems) {
        if (Boolean(dbItem.is_excluded)) {
          await client.query(
            `UPDATE purchase_invoice_items
             SET product_id = NULL, match_status = 'excluded', match_note = 'Bilgi Satırı (Toplamdan Hariç)', reserved_quantity = 0, reserved_for = NULL
             WHERE id = $1`,
            [dbItem.id]
          );
          continue;
        }
        const decision = submittedByItemId.get(Number(dbItem.id)) || {
          action: dbItem.product_id ? 'match' : (dbItem.suggested_product_id ? 'match' : 'skip'),
          targetProductId: dbItem.product_id || dbItem.suggested_product_id || null,
          reserved_quantity: dbItem.reserved_quantity || 0,
          reserved_for: dbItem.reserved_for || null
        };

        const action: 'match' | 'create' | 'skip' = decision.action || 'skip';
        const submittedUnitCode = decision.unit_code ? String(decision.unit_code).trim() : null;
        const submittedSysQty = (decision.system_quantity != null && Number(decision.system_quantity) > 0)
          ? Number(decision.system_quantity)
          : null;
        const submittedSysUnit = decision.system_unit_code ? String(decision.system_unit_code).trim() : null;
        const effectiveSysQty = submittedSysQty ?? ((dbItem.system_quantity != null && Number(dbItem.system_quantity) > 0) ? Number(dbItem.system_quantity) : null);
        const effectiveSysUnit = submittedSysUnit || dbItem.system_unit_code || null;
        const effectiveUnitCode = submittedUnitCode || dbItem.unit_code || 'Adet';

        const qtyToStock = (effectiveSysQty != null && effectiveSysQty > 0) ? effectiveSysQty : Number(dbItem.quantity || 1);
        const rawUnitPrice = (qtyToStock > 0 && Number(dbItem.total_price) > 0)
          ? Number((Number(dbItem.total_price) / qtyToStock).toFixed(4))
          : Number(dbItem.unit_price || 0);
        const taxRate = Number(dbItem.tax_rate || 20);
        const oldProdId = dbItem.product_id ? Number(dbItem.product_id) : null;

        if (action === 'skip') {
          if (oldProdId) {
            affectedProductIds.push(oldProdId);
            await transferAndCleanupInvoiceGeneratedProduct(client, storeId, {
              oldProductId: oldProdId,
              newProductId: null,
              invoiceId: Number(inv.id),
              invoiceItemId: Number(dbItem.id),
              invNum,
              itemQty: qtyToStock,
              unitPrice: rawUnitPrice,
              supplierVkn: inv.tax_number,
              itemProductName: dbItem.product_name
            });
          }
          await client.query(
            `UPDATE purchase_invoice_items
             SET product_id = NULL, match_status = 'skipped', match_note = 'Stok Dışı / Hizmet Olarak Atlandı', reserved_quantity = 0, reserved_for = NULL
             WHERE id = $1`,
            [dbItem.id]
          );
          continue;
        }

        let targetProdId: number | null = null;
        let targetBarcode: string | null = dbItem.barcode || null;
        let targetProdCode: string | null = dbItem.product_code || null;
        let matchStatusVal = 'matched';
        let matchNoteVal = 'Operatör Eşleştirdi';

        if (action === 'create') {
          const cData = decision.createProductData || {};
          const cleanName = String(cData.name || dbItem.product_name || 'Yeni Ürün').trim();
          const sanitized = sanitizeInvoiceItemCodes(
            cData.barcode !== undefined ? cData.barcode : dbItem.barcode,
            cData.product_code !== undefined ? cData.product_code : dbItem.product_code,
            null,
            cData.product_code !== undefined ? cData.product_code : dbItem.product_code
          );
          const finalBarcode = sanitized.barcode || generateTempBarcode();
          const finalProdCode = sanitized.productCode || dbItem.product_code || null;
          const costExcl = (cData.cost_price !== undefined && Number(cData.cost_price) > 0) ? Number(cData.cost_price) : rawUnitPrice;
          const sellPrice = cData.price !== undefined && Number(cData.price) > 0
            ? Number(cData.price)
            : Number((costExcl * (1 + taxRate / 100) * 1.25).toFixed(2));
          const prodCategory = cData.category ? String(cData.category).trim() : null;
          const prodUnit = String(cData.unit || effectiveSysUnit || effectiveUnitCode || 'Adet').trim();

          const newProdRes = await client.query(
            `INSERT INTO products (
              store_id, name, barcode, product_code, sku, price, cost_price, cost_currency, currency,
              tax_rate, stock_quantity, is_sellable, unit, category, labels, updated_at
            ) VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $7, $8, 0, true, $9, $10, '["yeni_fatura_urunu"]'::jsonb, CURRENT_TIMESTAMP)
            RETURNING id, barcode, COALESCE(product_code, sku, '') as product_code`,
            [
              storeId,
              cleanName,
              finalBarcode,
              finalProdCode,
              sellPrice,
              costExcl,
              inv.currency || 'TRY',
              taxRate,
              prodUnit,
              prodCategory
            ]
          );
          targetProdId = newProdRes.rows[0].id;
          targetBarcode = newProdRes.rows[0].barcode;
          targetProdCode = newProdRes.rows[0].product_code || finalProdCode;
          matchStatusVal = 'created';
          matchNoteVal = 'Operatör Yeni Ürün Kartı Açtı';
        } else {
          // action === 'match'
          const reqTargetId = decision.targetProductId ? Number(decision.targetProductId) : null;
          if (!reqTargetId) {
            throw new Error(`"${dbItem.product_name}" kalemi için eşleştirilecek ürün seçilmedi.`);
          }
          const prodRes = await client.query(
            "SELECT id, name, barcode, COALESCE(product_code, sku, '') as product_code FROM products WHERE id = $1 AND store_id = $2",
            [reqTargetId, storeId]
          );
          if (prodRes.rows.length === 0) {
            throw new Error(`Seçilen envanter ürünü (#${reqTargetId}) bulunamadı.`);
          }
          targetProdId = prodRes.rows[0].id;
          targetBarcode = prodRes.rows[0].barcode || targetBarcode;
          targetProdCode = prodRes.rows[0].product_code || targetProdCode;

          if (oldProdId && oldProdId !== targetProdId) {
            affectedProductIds.push(oldProdId);
            await transferAndCleanupInvoiceGeneratedProduct(client, storeId, {
              oldProductId: oldProdId,
              newProductId: targetProdId,
              invoiceId: Number(inv.id),
              invoiceItemId: Number(dbItem.id),
              invNum,
              itemQty: qtyToStock,
              unitPrice: rawUnitPrice,
              supplierVkn: inv.tax_number,
              itemProductName: dbItem.product_name
            });
          }
        }

        const resQty = Math.max(0, Number(decision.reserved_quantity) || 0);
        const resFor = resQty > 0 && decision.reserved_for ? String(decision.reserved_for).trim() : null;

        await client.query(
          `UPDATE purchase_invoice_items
           SET product_id = $1,
               barcode = COALESCE($2, barcode),
               product_code = COALESCE(NULLIF($3, ''), product_code),
               match_status = $4,
               match_note = $5,
               reserved_quantity = $6,
               reserved_for = $7,
               unit_code = COALESCE($8, unit_code),
               system_quantity = $9,
               system_unit_code = COALESCE($10, system_unit_code)
           WHERE id = $11`,
          [
            targetProdId,
            targetBarcode,
            targetProdCode,
            matchStatusVal,
            matchNoteVal,
            resQty,
            resFor,
            submittedUnitCode,
            effectiveSysQty,
            effectiveSysUnit,
            dbItem.id,
          ]
        );

        if (targetProdId) {
          affectedProductIds.push(Number(targetProdId));

          if (inv.tax_number && dbItem.product_name) {
            await saveSupplierMapping(client, storeId, inv.tax_number, dbItem.product_name, targetProdId, targetProdCode);
          }

          if (qtyToStock > 0) {
            if (action !== 'create') {
              await deduplicateInitialStockOnInvoiceMatch(
                client, storeId, targetProdId, qtyToStock, rawUnitPrice,
                taxRate, inv.currency || 'TRY', Number(inv.exchange_rate) || 1
              );
            }
            const movCheck = await client.query(
              `SELECT id, quantity, unit_price FROM stock_movements
               WHERE store_id = $1 AND product_id = $2
                 AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
                 AND invoice_id = $3
               LIMIT 1`,
              [storeId, targetProdId, inv.id]
            );
            if (movCheck.rows.length > 0 && submittedSysQty != null && submittedSysQty > 0) {
              await client.query(
                `UPDATE stock_movements
                 SET quantity = $1, unit_price = CASE WHEN $2::numeric > 0 THEN $2::numeric ELSE unit_price END
                 WHERE id = $3`,
                [qtyToStock, rawUnitPrice, movCheck.rows[0].id]
              );
              await client.query(
                `UPDATE products
                 SET cost_price = CASE WHEN COALESCE($1::numeric, 0) > 0 THEN $1::numeric ELSE cost_price END,
                     cost_currency = COALESCE($2, cost_currency),
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $3 AND store_id = $4`,
                [rawUnitPrice, inv.currency || 'TRY', targetProdId, storeId]
              );
            } else if (movCheck.rows.length === 0) {
              // If routed to a dedicated warehouse branch, mirror/receive product into that warehouse's RECEIVING bin
              let stockDestStoreId = Number(storeId);
              let stockDestProdId = Number(targetProdId);

              if (resolvedReceivingStoreId !== Number(storeId)) {
                stockDestStoreId = resolvedReceivingStoreId;
                const whProdRes = await client.query(
                  "SELECT id FROM products WHERE store_id = $1 AND TRIM(barcode) = TRIM($2) LIMIT 1",
                  [stockDestStoreId, targetBarcode || '']
                );
                if (whProdRes.rows.length > 0) {
                  stockDestProdId = Number(whProdRes.rows[0].id);
                } else {
                  const srcProdRes = await client.query("SELECT * FROM products WHERE id = $1", [targetProdId]);
                  const sp = srcProdRes.rows[0];
                  if (sp) {
                    const newWhProd = await client.query(
                      `INSERT INTO products (store_id, barcode, name, product_code, sku, price, currency, cost_price, cost_currency, tax_rate, description, stock_quantity, unit, category, is_web_sale, product_type)
                       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12,$13,$14,$15) RETURNING id`,
                      [stockDestStoreId, sp.barcode, sp.name, sp.product_code, sp.sku, sp.price, sp.currency, rawUnitPrice || sp.cost_price, inv.currency || sp.cost_currency, sp.tax_rate, sp.description, sp.unit, sp.category, sp.is_web_sale, sp.product_type]
                    );
                    stockDestProdId = Number(newWhProd.rows[0].id);
                  }
                }
              }

              await reconcileProductDefaultLocation(client, stockDestStoreId, stockDestProdId);
              await client.query(
                `UPDATE products
                 SET cost_price = CASE WHEN COALESCE($1::numeric, 0) > 0 THEN $1::numeric ELSE cost_price END,
                     cost_currency = COALESCE($2, cost_currency),
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $3 AND store_id = $4`,
                [rawUnitPrice, inv.currency || 'TRY', stockDestProdId, stockDestStoreId]
              );
              await recordInboundToStore(client, {
                storeId: stockDestStoreId,
                productId: stockDestProdId,
                quantity: qtyToStock,
                movementType: "INBOUND",
                referenceType: "PURCHASE_INVOICE",
                referenceId: Number(inv.id),
                note: `Alış Faturası: ${invNum}`,
                performedBy: req.user?.id || null
              });
              await client.query(
                `INSERT INTO stock_movements
                  (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, created_at, invoice_id, invoice_type, invoice_number)
                 VALUES ($1, $2, 'in', $3, 'purchase_invoice', $4, $5, $6, $7, $8, $9, 'purchase', $10)`,
                [
                  stockDestStoreId,
                  stockDestProdId,
                  qtyToStock,
                  `Alış Faturası: ${invNum}`,
                  rawUnitPrice,
                  inv.supplier_name || 'Tedarikçi',
                  inv.currency || 'TRY',
                  inv.invoice_date || inv.created_at || new Date(),
                  inv.id,
                  invNum
                ]
              );
            }
          }
        }
      }

      await client.query(
        `UPDATE purchase_invoices
         SET is_expense = false,
             expense_category = NULL,
             expense_center = NULL,
             operator_status = 'completed',
             operator_processed_at = NOW(),
             status = CASE WHEN UPPER(COALESCE(e_document_type, '')) != 'TICARIFATURA' AND status = 'pending' THEN 'approved' ELSE status END
         WHERE id = $1`,
        [inv.id]
      );

      if (remember_supplier_expense === false) {
        if (inv.company_id) {
          await client.query(
            "UPDATE companies SET is_expense = false, expense_category = NULL, expense_center = NULL WHERE id = $1 AND store_id = $2",
            [inv.company_id, storeId]
          );
        }
      }
    }

    const uniqueProdIds = Array.from(new Set(affectedProductIds)).filter(
      (pid) => !deletedApprovedProductIds.has(Number(pid))
    );
    for (const pid of uniqueProdIds) {
      await recalculateProductStockFromLedger(client, storeId, pid);
      await recalculateProductReservedStock(client, pid, storeId);
    }

    await client.query("COMMIT");
    invalidateStoreProductsCache(storeId);

    if (uniqueProdIds.length > 0) {
      syncProductStockToMarketplaces(uniqueProdIds, storeId, { reason: `operator_approve_purchase_${id}` }).catch(err =>
        console.error("[Operator Approve Marketplace Sync Error]:", err?.message || err)
      );
    }

    let refreshed = await pool.query(
      `SELECT pi.*, COALESCE(pi.operator_status, 'completed') as operator_status, c.title as company_name, c.tax_number as company_tax_number
       FROM purchase_invoices pi
       LEFT JOIN companies c ON pi.company_id = c.id
       WHERE pi.id = $1`,
      [id]
    );

    let mpVaultLabel: string | null = null;
    if (refreshed.rows.length > 0) {
      const rInv = refreshed.rows[0];
      if (mode === 'expense') {
        const opInvNo = rInv.invoice_number || rInv.document_number || `PI-${rInv.id}`;
        const opTotal = Number(rInv.grand_total || rInv.total_amount || 0);
        const opTreasury = await syncPurchaseInvoiceTreasury(pool, {
          storeId: Number(storeId),
          invoiceId: Number(rInv.id),
          invoiceNumber: opInvNo,
          invoiceDate: rInv.invoice_date || rInv.created_at || new Date(),
          grandTotal: opTotal,
          currency: rInv.currency || 'TRY',
          exchangeRate: Number(rInv.exchange_rate || 1) || 1,
          paymentMethod: rInv.payment_method || 'term',
          paymentStatus: rInv.payment_status || 'unpaid',
          status: rInv.status || 'approved',
          isExpense: true,
          expenseCategory: rInv.expense_category || null,
          expenseCenter: rInv.expense_center || null,
          companyId: rInv.company_id ? Number(rInv.company_id) : null,
          supplierName: rInv.supplier_name || rInv.company_name || null,
          taxNumber: rInv.tax_number || rInv.company_tax_number || null,
          financialAccountId: rInv.financial_account_id ? Number(rInv.financial_account_id) : null,
          financialAccountName: rInv.financial_account_name || null,
        });
        if (opTreasury.marketplacePlatform && opTreasury.isPaid && opTreasury.financialAccountId) {
          mpVaultLabel = opTreasury.financialAccountName;
          await pool.query(
            `UPDATE purchase_invoices
             SET payment_method = 'marketplace_vault',
                 payment_status = 'paid',
                 financial_account_id = $1,
                 financial_account_name = $2
             WHERE id = $3 AND store_id = $4`,
            [opTreasury.financialAccountId, opTreasury.financialAccountName, Number(rInv.id), storeId]
          );
          if (rInv.company_id && !isCancelledOrDraftStatus(rInv.status)) {
            const exDebt = await pool.query(
              "SELECT id FROM current_account_transactions WHERE store_id = $1 AND purchase_invoice_id = $2 AND type = 'debt' LIMIT 1",
              [storeId, Number(rInv.id)]
            );
            if (exDebt.rows.length === 0) {
              await pool.query(
                `INSERT INTO current_account_transactions
                  (store_id, company_id, purchase_invoice_id, type, amount, currency, exchange_rate, description, payment_method, transaction_date, financial_account_id, financial_account_name)
                 VALUES ($1, $2, $3, 'debt', $4, $5, $6, $7, 'marketplace_vault', $8, $9, $10)`,
                [
                  storeId, Number(rInv.company_id), Number(rInv.id), opTotal,
                  (rInv.currency || 'TRY').toUpperCase(), Number(rInv.exchange_rate || 1) || 1,
                  `Pazaryeri Hakediş Mahsubu: ${opInvNo}`, rInv.invoice_date || new Date(),
                  opTreasury.financialAccountId, opTreasury.financialAccountName
                ]
              );
            }
          }
          refreshed = await pool.query(
            `SELECT pi.*, COALESCE(pi.operator_status, 'completed') as operator_status, c.title as company_name
             FROM purchase_invoices pi
             LEFT JOIN companies c ON pi.company_id = c.id
             WHERE pi.id = $1`,
            [id]
          );
        }
      } else if (String(rInv.payment_method || '').toLowerCase() === 'marketplace_vault') {
        await pool.query(
          `UPDATE purchase_invoices
           SET payment_method = 'term', payment_status = 'unpaid',
               financial_account_id = NULL, financial_account_name = NULL
           WHERE id = $1 AND store_id = $2`,
          [Number(rInv.id), storeId]
        );
        await deletePortfolioTxForSource(pool, Number(storeId), 'purchase_invoice', Number(rInv.id));
        await pool.query(
          "DELETE FROM current_account_transactions WHERE store_id = $1 AND purchase_invoice_id = $2 AND type = 'debt' AND LOWER(COALESCE(payment_method, '')) = 'marketplace_vault'",
          [storeId, Number(rInv.id)]
        );
        refreshed = await pool.query(
          `SELECT pi.*, COALESCE(pi.operator_status, 'completed') as operator_status, c.title as company_name
           FROM purchase_invoices pi
           LEFT JOIN companies c ON pi.company_id = c.id
           WHERE pi.id = $1`,
          [id]
        );
      }
    }

    res.json({
      success: true,
      message: mode === 'expense'
        ? (mpVaultLabel ? `Fatura gider olarak onaylandı ve ${mpVaultLabel} bakiyesinden düşüldü.` : "Fatura gider faturası olarak onaylandı.")
        : "Fatura kalemleri onaylandı, stoklar ve rezerveler işlendi.",
      invoice: refreshed.rows[0]
    });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("[POST /purchase/:id/operator-approve] Error:", err);
    res.status(400).json({ error: err.message || "Operatör onayı tamamlanamadı." });
  } finally {
    client.release();
  }
});

// Update / Clear customer reservation on a purchase invoice item (can also be modified post-approval)
router.post("/purchase/:invoiceId/items/:itemId/reserve", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  const { invoiceId, itemId } = req.params;
  const { reserved_quantity = 0, reserved_for = "" } = req.body || {};

  try {
    const invRes = await pool.query(
      "SELECT id, invoice_number, is_expense FROM purchase_invoices WHERE id = $1 AND store_id = $2",
      [invoiceId, storeId]
    );
    if (invRes.rows.length === 0) return res.status(404).json({ error: "Fatura bulunamadı." });

    const itemRes = await pool.query(
      "SELECT * FROM purchase_invoice_items WHERE id = $1 AND purchase_invoice_id = $2",
      [itemId, invoiceId]
    );
    if (itemRes.rows.length === 0) return res.status(404).json({ error: "Fatura kalemi bulunamadı." });

    const item = itemRes.rows[0];
    const cleanQty = Math.max(0, Number(String(reserved_quantity).replace(',', '.')) || 0);
    const cleanFor = cleanQty > 0 && reserved_for ? String(reserved_for).trim() : null;

    await pool.query(
      "UPDATE purchase_invoice_items SET reserved_quantity = $1, reserved_for = $2 WHERE id = $3",
      [cleanQty, cleanFor, itemId]
    );

    let reserveSummary = null;
    if (item.product_id) {
      reserveSummary = await recalculateProductReservedStock(pool, Number(item.product_id), storeId);
      syncProductStockToMarketplaces([Number(item.product_id)], storeId, { reason: `purchase_item_reserve_${itemId}` }).catch(err =>
        console.error("[Reserve Update Marketplace Sync Error]:", err?.message || err)
      );
    }

    res.json({
      success: true,
      message: cleanQty > 0 ? "Rezerve bilgisi kaydedildi." : "Rezerve kaldırıldı.",
      reserved_quantity: cleanQty,
      reserved_for: cleanFor,
      product_reserve: reserveSummary
    });
  } catch (err: any) {
    console.error("[POST /purchase/:invoiceId/items/:itemId/reserve] Error:", err);
    res.status(400).json({ error: err.message });
  }
});

// Authoritative Official e-Fatura Financial Reconciliation Helper:
// Fetches official GİB line prices & totals from MySoft for an e-Fatura purchase invoice (ettn) and restores
// exact VAT-exclusive line prices, header totals (Matrah/KDV/Genel Toplam), current_account_transactions,
// purchase stock_movements unit_price, and poisoned products.cost_price without touching operator product matches.
async function syncOfficialEInvoiceFinancials(inv: {
  id: number | string;
  store_id: number | string;
  ettn: string;
  invoice_number?: string | null;
  document_number?: string | null;
  total_amount?: any;
  tax_amount?: any;
  grand_total?: any;
  is_tax_inclusive?: boolean | null;
  operator_revised?: boolean | null;
}): Promise<{ repaired: boolean; officialBase: number; officialTax: number; officialGrand: number } | null> {
  if (!inv?.ettn || !String(inv.ettn).trim()) return null;
  if (Boolean(inv.operator_revised)) {
    return {
      repaired: false,
      officialBase: Number(inv.total_amount || 0),
      officialTax: Number(inv.tax_amount || 0),
      officialGrand: Number(inv.grand_total || 0),
    };
  }
  const revCheck = await pool.query(
    "SELECT COALESCE(operator_revised, FALSE) as operator_revised FROM purchase_invoices WHERE id = $1 LIMIT 1",
    [inv.id]
  ).catch(() => ({ rows: [] as any[] }));
  if (revCheck.rows[0]?.operator_revised === true) {
    return {
      repaired: false,
      officialBase: Number(inv.total_amount || 0),
      officialTax: Number(inv.tax_amount || 0),
      officialGrand: Number(inv.grand_total || 0),
    };
  }

  const service = await getEInvoiceService(Number(inv.store_id));
  if (!service) return null;
  const details = await service.getInvoiceDetailsByUuid(String(inv.ettn).trim());
  if (!details) return null;

  const parsedAll = parseOfficialInvoiceLines(details);
  if (parsedAll.length === 0) return null;
  const parsedLines = parsedAll.filter(l => !l.isExcluded);
  const sumBase = parsedLines.reduce((s, l) => s + l.lineTotal, 0);
  const sumTax = parsedLines.reduce((s, l) => s + l.taxAmount, 0);

  const taxTotalField = details.taxTotal ?? details.TaxTotal;
  let parsedHeaderTax = 0;
  if (Array.isArray(taxTotalField)) {
    parsedHeaderTax = taxTotalField.reduce((s: number, t: any) => s + (Number(t?.taxAmount ?? t?.TaxAmount?.['#text'] ?? t?.TaxAmount ?? 0) || 0), 0);
  } else if (taxTotalField && typeof taxTotalField === 'object') {
    parsedHeaderTax = Number(taxTotalField.taxAmount ?? taxTotalField.TaxAmount?.['#text'] ?? taxTotalField.TaxAmount ?? 0) || 0;
  }

  const lmt = details.legalMonetaryTotal || details.LegalMonetaryTotal || {};
  const officialGrand =
    Number(lmt.payableAmount ?? lmt.PayableAmount?.['#text'] ?? lmt.PayableAmount ?? details.PayableAmount ?? 0) ||
    Number((sumBase + sumTax).toFixed(2));
  const officialTax = parsedHeaderTax > 0 ? Number(parsedHeaderTax.toFixed(2)) : Number(sumTax.toFixed(2));
  const officialBase =
    Number(lmt.taxExclusiveAmount ?? lmt.TaxExclusiveAmount?.['#text'] ?? lmt.TaxExclusiveAmount ?? lmt.lineExtensionAmount ?? details.TaxExclusiveAmount ?? 0) ||
    Number((officialGrand - officialTax).toFixed(2));

  if (officialGrand <= 0) return null;

  const storedBase = Number(inv.total_amount || 0);
  const storedTax = Number(inv.tax_amount || 0);
  const storedGrand = Number(inv.grand_total || 0);

  const itemsRes = await pool.query(
    "SELECT id, product_id, product_name, quantity, system_quantity, unit_price, tax_rate, tax_amount, total_price, COALESCE(is_excluded, FALSE) as is_excluded FROM purchase_invoice_items WHERE purchase_invoice_id = $1 AND COALESCE(is_excluded, FALSE) = FALSE ORDER BY id ASC",
    [inv.id]
  );

  // Build item-to-official line pairing (exact index if lengths match, else normalized name match)
  const matchedPairs: Array<{ dbIt: any; off: typeof parsedLines[0] }> = [];
  if (itemsRes.rows.length === parsedLines.length) {
    for (let i = 0; i < itemsRes.rows.length; i++) {
      matchedPairs.push({ dbIt: itemsRes.rows[i], off: parsedLines[i] });
    }
  } else {
    const usedOfficialIdx = new Set<number>();
    for (const dbIt of itemsRes.rows) {
      const dbNorm = String(dbIt.product_name || '').trim().toLowerCase();
      const foundIdx = parsedLines.findIndex((pl, idx) => !usedOfficialIdx.has(idx) && pl.productName.toLowerCase() === dbNorm);
      if (foundIdx >= 0) {
        usedOfficialIdx.add(foundIdx);
        matchedPairs.push({ dbIt, off: parsedLines[foundIdx] });
      }
    }
  }

  let hasItemOrMovDrift = false;
  for (const { dbIt, off } of matchedPairs) {
    if (
      Math.abs(Number(dbIt.unit_price || 0) - off.up) > 0.02 ||
      Math.abs(Number(dbIt.total_price || 0) - off.lineTotal) > 0.05 ||
      Math.abs(Number(dbIt.tax_amount || 0) - off.taxAmount) > 0.05
    ) {
      hasItemOrMovDrift = true;
      break;
    }
    if (dbIt.product_id) {
      const sysQty = dbIt.system_quantity != null && Number(dbIt.system_quantity) > 0 ? Number(dbIt.system_quantity) : off.qty;
      const unitCostExcl = sysQty > 0 ? Number((off.lineTotal / sysQty).toFixed(4)) : off.up;
      const smRes = await pool.query(
        "SELECT unit_price FROM stock_movements WHERE invoice_id = $1 AND product_id = $2 AND (source = 'purchase_invoice' OR invoice_type = 'purchase') LIMIT 1",
        [inv.id, dbIt.product_id]
      );
      if (smRes.rows.length > 0 && Math.abs(Number(smRes.rows[0].unit_price || 0) - unitCostExcl) > 0.02) {
        hasItemOrMovDrift = true;
        break;
      }
    }
  }

  const needsRepair =
    Boolean(inv.is_tax_inclusive) ||
    Math.abs(storedGrand - officialGrand) > 0.05 ||
    Math.abs(storedBase - officialBase) > 0.05 ||
    Math.abs(storedTax - officialTax) > 0.05 ||
    hasItemOrMovDrift;

  if (!needsRepair) {
    return { repaired: false, officialBase, officialTax, officialGrand };
  }

  await pool.query(
    `UPDATE purchase_invoices
     SET total_amount = $1, tax_amount = $2, grand_total = $3, is_tax_inclusive = false
     WHERE id = $4`,
    [officialBase, officialTax, officialGrand, inv.id]
  );

  await pool.query(
    `UPDATE current_account_transactions
     SET amount = $1
     WHERE purchase_invoice_id = $2
       AND ABS(COALESCE(amount, 0) - $1::numeric) > 0.01`,
    [officialGrand, inv.id]
  );

  for (const { dbIt, off } of matchedPairs) {
    const prevItemPrice = Number(dbIt.unit_price || 0);
    await pool.query(
      `UPDATE purchase_invoice_items
       SET unit_price = $1, tax_rate = $2, tax_amount = $3, total_price = $4
       WHERE id = $5`,
      [off.up, off.tr, off.taxAmount, off.lineTotal, dbIt.id]
    );
    if (dbIt.product_id) {
      const sysQty = dbIt.system_quantity != null && Number(dbIt.system_quantity) > 0 ? Number(dbIt.system_quantity) : off.qty;
      const unitCostExcl = sysQty > 0 ? Number((off.lineTotal / sysQty).toFixed(4)) : off.up;
      await pool.query(
        "UPDATE stock_movements SET unit_price = $1 WHERE invoice_id = $2 AND product_id = $3 AND (source = 'purchase_invoice' OR invoice_type = 'purchase')",
        [unitCostExcl, inv.id, dbIt.product_id]
      );
      const mult = 1 + Math.max(0, off.tr) / 100;
      await pool.query(
        `UPDATE products
         SET cost_price = $1
         WHERE id = $2
           AND store_id = $3
           AND (
             ABS(COALESCE(cost_price, 0) - $4::numeric) < 0.15
             OR ABS(COALESCE(cost_price, 0) - ($1::numeric * $5::numeric)) < 0.15
             OR ABS(COALESCE(cost_price, 0) - ($1::numeric * $5::numeric * $5::numeric)) < 0.15
             OR NOT EXISTS (
               SELECT 1 FROM stock_movements sm_newer
               WHERE sm_newer.product_id = products.id
                 AND (sm_newer.source = 'purchase_invoice' OR sm_newer.invoice_type = 'purchase')
                 AND sm_newer.invoice_id != $6
                 AND sm_newer.created_at > COALESCE((SELECT invoice_date FROM purchase_invoices WHERE id = $6), CURRENT_TIMESTAMP)
             )
           )`,
        [unitCostExcl, dbIt.product_id, inv.store_id, prevItemPrice, mult, inv.id]
      );
    }
  }

  console.log(`[InvoiceRepair] Restored official e-Fatura totals for ${inv.document_number || inv.invoice_number} (#${inv.id}): ${storedGrand} -> ${officialGrand} (Matrah: ${officialBase}, KDV: ${officialTax})`);
  return { repaired: true, officialBase, officialTax, officialGrand };
}

// One-time safe background repair for e-Fatura purchase invoices whose prices/totals were corrupted (skipping operator_revised)
setTimeout(async function repairDoubleVatEInvoices() {
  try {
    const candidateRes = await pool.query(`
      SELECT pi.id, pi.store_id, pi.ettn, pi.invoice_number, pi.document_number,
             pi.total_amount, pi.tax_amount, pi.grand_total, pi.is_tax_inclusive,
             COALESCE(pi.operator_revised, FALSE) as operator_revised
      FROM purchase_invoices pi
      WHERE pi.ettn IS NOT NULL
        AND TRIM(pi.ettn) != ''
        AND COALESCE(pi.operator_revised, FALSE) = FALSE
        AND (
          pi.is_tax_inclusive = TRUE
          OR UPPER(COALESCE(pi.invoice_number, '')) LIKE '%DP02026000014423%'
          OR UPPER(COALESCE(pi.document_number, '')) LIKE '%DP02026000014423%'
          OR ABS(COALESCE(pi.grand_total, 0) - (COALESCE(pi.total_amount, 0) + COALESCE(pi.tax_amount, 0))) > 0.25
          OR EXISTS (
            SELECT 1 FROM purchase_invoice_items pii
            WHERE pii.purchase_invoice_id = pi.id
              AND COALESCE(pii.is_excluded, FALSE) = FALSE
              AND ABS((COALESCE(pii.quantity, 0) * COALESCE(pii.unit_price, 0)) - COALESCE(pii.total_price, 0)) > 0.25
          )
          OR ABS(
            COALESCE(pi.grand_total, 0) - COALESCE((
              SELECT SUM(COALESCE(pii.total_price, 0) + COALESCE(pii.tax_amount, 0))
              FROM purchase_invoice_items pii
              WHERE pii.purchase_invoice_id = pi.id
                AND COALESCE(pii.is_excluded, FALSE) = FALSE
            ), COALESCE(pi.grand_total, 0))
          ) > 0.25
          OR EXISTS (
            SELECT 1 FROM stock_movements sm
            JOIN purchase_invoice_items pii ON pii.purchase_invoice_id = pi.id AND pii.product_id = sm.product_id
            WHERE sm.invoice_id = pi.id
              AND COALESCE(pii.is_excluded, FALSE) = FALSE
              AND (sm.source = 'purchase_invoice' OR sm.invoice_type = 'purchase')
              AND COALESCE(pii.system_quantity, pii.quantity, 0) > 0
              AND ABS(COALESCE(sm.unit_price, 0) - (COALESCE(pii.total_price, 0) / NULLIF(COALESCE(pii.system_quantity, pii.quantity, 0), 0))) > 0.05
          )
          OR (
            pi.operator_processed_at IS NOT NULL
            AND pi.created_at >= NOW() - INTERVAL '90 days'
          )
        )
      ORDER BY pi.is_tax_inclusive DESC, pi.id DESC
      LIMIT 60
    `);
    if (candidateRes.rows.length === 0) return;

    console.log(`[InvoiceRepair] Auditing ${candidateRes.rows.length} e-Fatura purchase invoice(s) against official GİB totals...`);
    for (const inv of candidateRes.rows) {
      try {
        await syncOfficialEInvoiceFinancials(inv);
      } catch (invErr: any) {
        console.warn(`[InvoiceRepair] Failed to check/repair invoice #${inv.id}:`, invErr?.message || invErr);
      }
    }
  } catch (err: any) {
    if (String(err?.message || '').includes('does not exist')) {
      setTimeout(repairDoubleVatEInvoices, 5000);
    } else {
      console.warn("[InvoiceRepair] Warning:", err?.message || err);
    }
  }
}, 6000);

export default router;

