import { pool } from "../../../models/db";
import { invalidateStoreProductsCache, isValidStandardBarcode } from "../invoiceMatching";
import { isWarehouseEligibleStore } from "../../../src/services/backend/warehouseService";
import {
  ensureProductMovements,
  recalculateProductStockFromLedger,
  auditStoreStockIntegrity,
  reconcileStoreStockIntegrity
} from "./ledgerHelpers";
import { invalidateStorePublicCache } from "../../publicModules/shared";

export {
  ensureProductMovements,
  recalculateProductStockFromLedger,
  auditStoreStockIntegrity,
  reconcileStoreStockIntegrity
};

export function cleanMpString(val: any): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined' || s.toLowerCase() === 'none' || s.toLowerCase() === 'n/a') return null;
  return s;
}

export function parseMpBool(val: any, fallback: boolean = false): boolean {
  if (val === undefined || val === null) return fallback;
  if (val === true || val === 1) return true;
  if (val === false || val === 0) return false;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (s === 'true' || s === '1' || s === 'on' || s === 'yes') return true;
    if (s === 'false' || s === '0' || s === 'off' || s === 'no') return false;
  }
  return fallback;
}

/**
 * Reusable engine to merge a duplicate/temporary product into a target real product.
 * Reassigns all related stock movements, invoice lines, POS sales, and aliases.
 */
export async function mergeProducts(clientOrPool: any, sourceId: number, targetId: number, storeId?: number) {
  if (sourceId === targetId) {
    throw new Error("Kaynak ve hedef ürün aynı olamaz.");
  }

  const isDirectClient = typeof clientOrPool.release === "function";
  const client = isDirectClient ? clientOrPool : await pool.connect();
  let mustCommit = false;

  try {
    if (!isDirectClient) {
      await client.query("BEGIN");
      mustCommit = true;
    }

    const sourceRes = await client.query("SELECT * FROM products WHERE id = $1", [sourceId]);
    const targetRes = await client.query("SELECT * FROM products WHERE id = $1", [targetId]);

    if (sourceRes.rows.length === 0) throw new Error(`Kaynak ürün bulunamadı (ID: ${sourceId})`);
    if (targetRes.rows.length === 0) throw new Error(`Hedef ürün bulunamadı (ID: ${targetId})`);

    const source = sourceRes.rows[0];
    const target = targetRes.rows[0];

    if (storeId && (source.store_id !== storeId || target.store_id !== storeId)) {
      throw new Error("Yetkisiz işlem: Ürünler bu mağazaya ait değil.");
    }
    if (source.store_id !== target.store_id) {
      throw new Error("Farklı mağazalara ait ürünler birleştirilemez.");
    }

    // 1. Reassign stock movements
    await client.query("UPDATE stock_movements SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);

    // 2. Reassign purchase invoice items
    await client.query(
      "UPDATE purchase_invoice_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode), product_code = COALESCE(product_code, $3) WHERE product_id = $4",
      [target.id, target.barcode, target.product_code || source.product_code, source.id]
    );
    if (source.barcode) {
      await client.query(
        "UPDATE purchase_invoice_items SET barcode = $1 WHERE barcode = $2 AND (product_id = $3 OR product_id IS NULL)",
        [target.barcode, source.barcode, target.id]
      );
    }

    // 3. Reassign sales invoice items
    await client.query(
      "UPDATE sales_invoice_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );
    if (source.barcode) {
      await client.query(
        "UPDATE sales_invoice_items SET barcode = $1 WHERE barcode = $2 AND (product_id = $3 OR product_id IS NULL)",
        [target.barcode, source.barcode, target.id]
      );
    }

    // 4. Reassign sale items (POS / Fast-POS)
    await client.query(
      "UPDATE sale_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );
    if (source.barcode) {
      await client.query(
        "UPDATE sale_items SET barcode = $1 WHERE barcode = $2 AND (product_id = $3 OR product_id IS NULL)",
        [target.barcode, source.barcode, target.id]
      );
    }

    // 5. Quotation items
    await client.query(
      "UPDATE quotation_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );

    // 6. Procurements
    await client.query(
      "UPDATE procurements SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );

    // 7. E-Waybill items
    await client.query(
      "UPDATE e_waybill_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );

    // 8. Stock transfer items
    await client.query(
      "UPDATE stock_transfer_items SET product_id = $1, barcode = COALESCE(NULLIF($2, ''), barcode) WHERE product_id = $3",
      [target.id, target.barcode, source.id]
    );

    // 9. Service items
    await client.query("UPDATE service_items SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);

    // 10. Scan logs
    await client.query("UPDATE scan_logs SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);

    // 11. Product recipes
    await client.query("UPDATE product_recipes SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);
    await client.query("UPDATE product_recipes SET ingredient_id = $1 WHERE ingredient_id = $2", [target.id, source.id]);

    // 12. Supplier product mappings (resolve potential unique constraint conflicts)
    await client.query(`
      DELETE FROM supplier_product_mappings s1
      USING supplier_product_mappings s2
      WHERE s1.product_id = $1 AND s2.product_id = $2
        AND s1.store_id = s2.store_id AND s1.supplier_vkn = s2.supplier_vkn AND s1.supplier_product_name = s2.supplier_product_name
    `, [source.id, target.id]);
    await client.query("UPDATE supplier_product_mappings SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);

    // 13. Product aliases - preserve mapping so future imports match the target product
    await client.query("UPDATE product_aliases SET product_id = $1 WHERE product_id = $2", [target.id, source.id]);
    if (source.name && source.name.trim().toLowerCase() !== target.name.trim().toLowerCase()) {
      await client.query(
        "INSERT INTO product_aliases (store_id, product_id, raw_product_name, raw_product_code) VALUES ($1, $2, $3, $4)",
        [target.store_id, target.id, source.name.trim(), source.product_code || source.sku || null]
      );
    }

    // 14. Calculate combined stock & cost price for target product
    const targetIsInternalBarcode = !target.barcode || /^(2[0-9]{7,13}|TEMP|AUTO|M-|P-|LP-)/i.test(target.barcode);
    const sourceIsRealBarcode = isValidStandardBarcode(source.barcode) && !/^(2[0-9]{7,13}|TEMP|AUTO|M-|P-|LP-)/i.test(source.barcode);
    const finalBarcode = (targetIsInternalBarcode && sourceIsRealBarcode) ? source.barcode : target.barcode;

    const newStock = Number(target.stock_quantity || 0) + Number(source.stock_quantity || 0);
    let newCost = Number(target.cost_price || 0);
    if (newCost <= 0 && Number(source.cost_price || 0) > 0) {
      newCost = Number(source.cost_price);
    }
    const newCurrency = target.cost_currency || source.cost_currency || "TRY";
    const newCode = target.product_code || source.product_code || null;
    const newSku = target.sku || source.sku || null;
    const newBrand = target.brand || source.brand || null;
    const newCategory = target.category || source.category || null;
    const newSubCat = target.sub_category || source.sub_category || null;
    const newPrice = Number(target.price || 0) > 0 ? Number(target.price) : Number(source.price || 0);
    const newImage = target.image_url || source.image_url || null;

    // 15. Delete duplicate source product first so its barcode is completely freed
    await client.query("DELETE FROM products WHERE id = $1", [source.id]);

    await client.query(`
      UPDATE products 
      SET barcode = $1,
          stock_quantity = $2,
          cost_price = $3,
          cost_currency = $4,
          product_code = COALESCE(product_code, $5),
          sku = COALESCE(sku, $6),
          brand = COALESCE(brand, $7),
          category = COALESCE(category, $8),
          sub_category = COALESCE(sub_category, $9),
          price = CASE WHEN price > 0 THEN price ELSE $10 END,
          image_url = COALESCE(image_url, $11),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $12
    `, [finalBarcode, newStock, newCost, newCurrency, newCode, newSku, newBrand, newCategory, newSubCat, newPrice, newImage, target.id]);

    // 16. Single-Source-of-Truth: if combined product has ledger movements, lock stock_quantity strictly to SUM(in) - SUM(out)
    const ledgerStock = await recalculateProductStockFromLedger(client, Number(target.store_id), Number(target.id));
    const finalMergedStock = ledgerStock !== null ? ledgerStock : newStock;

    if (mustCommit) {
      await client.query("COMMIT");
    }

    return {
      success: true,
      mergedIntoId: target.id,
      deletedId: source.id,
      targetName: target.name,
      targetBarcode: target.barcode,
      newStock: finalMergedStock,
      newCost
    };
  } catch (err) {
    if (mustCommit) {
      await client.query("ROLLBACK");
    }
    throw err;
  } finally {
    if (mustCommit) {
      client.release();
    }
  }
}

/**
 * Normalizes hardware/retail product titles for fuzzy & synonym matching
 */
function normalizeTechTerms(str: string): string {
  if (!str) return "";
  let s = str.toLowerCase()
    .replace(/[ıİ]/g, "i")
    .replace(/[ğĞ]/g, "g")
    .replace(/[üÜ]/g, "u")
    .replace(/[şŞ]/g, "s")
    .replace(/[öÖ]/g, "o")
    .replace(/[çÇ]/g, "c");
  
  // Normalize common technical synonyms
  s = s.replace(/\b(card\s*reader|kart\s*okuyucu|kart\s*okuyucusu)\b/g, "kart_okuyucu");
  s = s.replace(/\b(memory\s*card|hafiza\s*karti|bellek\s*karti)\b/g, "bellek_karti");
  s = s.replace(/\b(wireless|kablosuz)\b/g, "kablosuz");
  s = s.replace(/\b(mouse|fare)\b/g, "mouse");
  s = s.replace(/\b(keyboard|klavye)\b/g, "klavye");
  s = s.replace(/\b(headset|headphone|earphone|kulaklik)\b/g, "kulaklik");
  s = s.replace(/\b(speaker|hoparlor)\b/g, "hoparlor");
  s = s.replace(/\b(cable|kablo)\b/g, "kablo");
  s = s.replace(/\b(adapter|adaptor|charger|sarj\s*aleti)\b/g, "adaptor");
  s = s.replace(/\b(case|canta|kilif)\b/g, "kilif");
  
  return s.replace(/[^a-z0-9_]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Extracts distinct model codes (alphanumerics or 4+ digit part numbers)
 */
function getProductModelCodes(p: any): string[] {
  const text = `${p.name || ''} ${p.product_code || ''} ${p.sku || ''} ${p.barcode || ''}`;
  const tokens = text.match(/[A-Za-z0-9]+(?:[-_/][A-Za-z0-9]+)+|[A-Za-z]{1,4}[0-9]{2,6}[A-Za-z0-9]*|[0-9]{4,8}[A-Za-z]+|\b[0-9]{4,8}\b/g) || [];
  
  // Filter out obvious generic non-model numbers (years if generic, or common standard vat/percentages)
  const ignored = new Set(["2020", "2021", "2022", "2023", "2024", "2025", "2026", "1000", "2000", "3000", "0000"]);
  return Array.from(new Set(tokens.map(t => t.trim().toLowerCase()))).filter(t => t.length >= 4 && !ignored.has(t));
}

function scoreProductAsTarget(p: any): number {
  let score = 0;
  // 1. Is sellable / active vs closed
  if (p.is_sellable !== false) score += 100;
  else score -= 50;

  // 2. Barcode quality - Real international manufacturer barcodes get highest priority
  const bar = (p.barcode || "").trim();
  const isInternal = !bar || /^(2[0-9]{7,13}|TEMP|AUTO|M-|P-|LP-)/i.test(bar);
  if (isValidStandardBarcode(bar) && !isInternal) {
    score += 150; // Real global manufacturer barcode (e.g. 8806090527456, 869..., 400...)
  } else if (isValidStandardBarcode(bar)) {
    score += 30; // Internal retail/scale barcode (e.g. 2806090527456, 200...)
  } else {
    score -= 50; // No barcode or temp prefix
  }

  // 3. Stock quantity (positive stock preferred over negative stock)
  const stock = Number(p.stock_quantity) || 0;
  if (stock > 0) score += 40 + Math.min(stock, 10);
  else if (stock < 0) score -= 40;

  // 4. Selling price active
  const price = Number(p.price) || 0;
  if (price > 0) score += 30;

  // 5. Cost price defined
  if (Number(p.cost_price) > 0) score += 15;

  // 6. Image present
  if (p.image_url) score += 25;

  // 7. Brand and category
  if (p.brand) score += 10;
  if (p.category) score += 10;

  return score;
}

/**
 * Scans a store's products to find candidate pairs for merging (duplicates, temp barcodes matching real products).
 */
export async function getDuplicateCandidatesForStore(storeId: number) {
  const all = await pool.query(
    `SELECT id, store_id, name, barcode, product_code, sku, stock_quantity, cost_price, cost_currency, price, currency, image_url, category, brand, is_sellable, created_at 
     FROM products 
     WHERE store_id = $1 
     ORDER BY id ASC`,
    [storeId]
  );
  const prods = all.rows;
  const candidates: any[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < prods.length; i++) {
    for (let j = i + 1; j < prods.length; j++) {
      const a = prods[i];
      const b = prods[j];
      const pairKey = [a.id, b.id].sort().join("-");
      if (seenPairs.has(pairKey)) continue;

      let reason = "";
      let confidence = 0;

      const aIsTemp = a.barcode && (a.barcode.startsWith("200") || a.barcode.startsWith("TEMP") || !isValidStandardBarcode(a.barcode));
      const bIsTemp = b.barcode && (b.barcode.startsWith("200") || b.barcode.startsWith("TEMP") || !isValidStandardBarcode(b.barcode));

      const aCode = (a.product_code || "").trim().toLowerCase();
      const bCode = (b.product_code || "").trim().toLowerCase();
      const aSku = (a.sku || "").trim().toLowerCase();
      const bSku = (b.sku || "").trim().toLowerCase();
      const aBar = (a.barcode || "").trim().toLowerCase();
      const bBar = (b.barcode || "").trim().toLowerCase();

      // 1. Direct code/sku match
      const directCodeMatch = (aCode && bCode && aCode === bCode) ||
                              (aSku && bSku && aSku === bSku) ||
                              (aCode && bSku && aCode === bSku) ||
                              (aSku && bCode && aSku === bCode);

      // 2. Cross barcode <-> code match
      const crossBarCodeMatch = (aBar && bCode && aBar === bCode) ||
                                (aBar && bSku && aBar === bSku) ||
                                (bBar && aCode && bBar === aCode) ||
                                (bBar && aSku && bBar === aSku) ||
                                (aBar && bBar && aBar === bBar && a.id !== b.id);

      // 3. Name normalization & tech terms
      const aNorm = normalizeTechTerms(a.name);
      const bNorm = normalizeTechTerms(b.name);
      const exactNameMatch = aNorm.length > 3 && aNorm === bNorm;

      // 4. Model code extraction & token overlap
      const aModels = getProductModelCodes(a);
      const bModels = getProductModelCodes(b);
      const sharedModels = aModels.filter(m => bModels.includes(m));

      // Brand matching
      const aBrand = (a.brand || a.name.split(" ")[0] || "").trim().toLowerCase();
      const bBrand = (b.brand || b.name.split(" ")[0] || "").trim().toLowerCase();
      const brandMatch = aBrand.length >= 3 && bBrand.length >= 3 && (aBrand === bBrand || aNorm.includes(bBrand) || bNorm.includes(aBrand));

      // Word tokens overlap
      const aWords = aNorm.split(/\s+/).filter(w => w.length > 2);
      const bWords = bNorm.split(/\s+/).filter(w => w.length > 2);
      const sharedWords = aWords.filter(w => bWords.includes(w));
      const unionWordCount = new Set([...aWords, ...bWords]).size;
      const jaccard = unionWordCount > 0 ? sharedWords.length / unionWordCount : 0;

      if (directCodeMatch && exactNameMatch) {
        reason = `Ürün Kodu (${a.product_code || a.sku}) ve Ürün Adı birebir aynı`;
        confidence = 100;
      } else if (crossBarCodeMatch) {
        reason = `Barkod & Ürün Kodu Çapraz Eşleşmesi (${a.barcode || b.barcode})`;
        confidence = 98;
      } else if (sharedModels.length > 0 && (brandMatch || sharedWords.length >= 2 || jaccard >= 0.4)) {
        reason = `Aynı Model / Parça Kodu (${sharedModels[0].toUpperCase()}) ve ${brandMatch ? aBrand.toUpperCase() + ' Marka' : 'Teknik Ürün'} Eşleşmesi`;
        confidence = 95;
      } else if (directCodeMatch) {
        reason = `Aynı Ürün Kodu / Model No (${a.product_code || a.sku || b.product_code || b.sku})`;
        confidence = (aIsTemp || bIsTemp) ? 95 : 90;
      } else if (exactNameMatch) {
        reason = `Birebir aynı ürün adı ${aIsTemp || bIsTemp ? '(dahili/geçici barkodlu)' : ''}`;
        confidence = (aIsTemp || bIsTemp) ? 95 : 90;
      } else if (brandMatch && (sharedWords.length >= 3 || jaccard >= 0.6)) {
        reason = `Aynı Marka (${aBrand.toUpperCase()}) ve Yüksek İsim/Donanım Benzerliği`;
        confidence = 88;
      } else if (sharedModels.length > 0 && sharedModels[0].length >= 5) {
        reason = `Ortak Ürün Model Numarası (${sharedModels[0].toUpperCase()})`;
        confidence = 85;
      }

      if (reason) {
        seenPairs.add(pairKey);

        // Smart decision of target (keeper) and source (to merge into target)
        const aScore = scoreProductAsTarget(a);
        const bScore = scoreProductAsTarget(b);

        let target = aScore >= bScore ? a : b;
        let source = aScore >= bScore ? b : a;

        candidates.push({ target, source, reason, confidence });
      }
    }
  }

  // Sort by highest confidence first
  candidates.sort((x, y) => y.confidence - x.confidence);
  return candidates;
}

export async function syncProductNamesFromInvoices(storeId?: number) {
  try {
    const storeFilterPII = storeId ? "AND pi.store_id = " + Number(storeId) : "";
    const storeFilterSI = storeId ? "AND si.store_id = " + Number(storeId) : "";
    const storeFilterPA = storeId ? "AND pa.store_id = " + Number(storeId) : "";
    const storeFilterSPM = storeId ? "AND spm.store_id = " + Number(storeId) : "";

    let updatedCount = 0;

    // 1. Match from purchase_invoice_items by product_id or barcode
    const res1 = await pool.query(`
      UPDATE products p
      SET name = pii.product_name,
          updated_at = CURRENT_TIMESTAMP
      FROM purchase_invoice_items pii
      JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
      WHERE (pii.product_id = p.id OR (pii.barcode IS NOT NULL AND pii.barcode != '' AND pii.barcode = p.barcode))
        ${storeFilterPII}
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
        AND NOT (pii.product_name ~ '^\\d+$')
    `);
    updatedCount += res1.rowCount || 0;

    // 2. Match from sales_invoice_items
    const res2 = await pool.query(`
      UPDATE products p
      SET name = sii.product_name,
          updated_at = CURRENT_TIMESTAMP
      FROM sales_invoice_items sii
      JOIN sales_invoices si ON sii.sales_invoice_id = si.id
      WHERE (sii.product_id = p.id OR (sii.barcode IS NOT NULL AND sii.barcode != '' AND sii.barcode = p.barcode))
        ${storeFilterSI}
        AND sii.product_name IS NOT NULL
        AND TRIM(sii.product_name) != ''
        AND LENGTH(TRIM(sii.product_name)) >= 3
        AND (
          p.name IS NULL 
          OR TRIM(p.name) = '' 
          OR p.name ~ '^\\d+$'
          OR p.name ILIKE 'HBCV%' 
          OR p.name ILIKE 'HBV%'
          OR p.name ILIKE 'TY-%'
          OR p.name ILIKE 'HB-%'
        )
        AND sii.product_name NOT ILIKE 'HBCV%'
        AND sii.product_name NOT ILIKE 'HBV%'
        AND NOT (sii.product_name ~ '^\\d+$')
    `);
    updatedCount += res2.rowCount || 0;

    // 3. Match from product_aliases
    const res3 = await pool.query(`
      UPDATE products p
      SET name = pa.raw_product_name,
          updated_at = CURRENT_TIMESTAMP
      FROM product_aliases pa
      WHERE pa.product_id = p.id
        ${storeFilterPA}
        AND pa.raw_product_name IS NOT NULL
        AND TRIM(pa.raw_product_name) != ''
        AND LENGTH(TRIM(pa.raw_product_name)) >= 3
        AND (
          p.name IS NULL 
          OR TRIM(p.name) = '' 
          OR p.name ~ '^\\d+$'
          OR p.name ILIKE 'HBCV%' 
          OR p.name ILIKE 'HBV%'
        )
        AND pa.raw_product_name NOT ILIKE 'HBCV%'
        AND pa.raw_product_name NOT ILIKE 'HBV%'
        AND NOT (pa.raw_product_name ~ '^\\d+$')
    `);
    updatedCount += res3.rowCount || 0;

    // 4. Match from supplier_product_mappings
    const res4 = await pool.query(`
      UPDATE products p
      SET name = spm.supplier_product_name,
          updated_at = CURRENT_TIMESTAMP
      FROM supplier_product_mappings spm
      WHERE spm.product_id = p.id
        ${storeFilterSPM}
        AND spm.supplier_product_name IS NOT NULL
        AND TRIM(spm.supplier_product_name) != ''
        AND LENGTH(TRIM(spm.supplier_product_name)) >= 3
        AND (
          p.name IS NULL 
          OR TRIM(p.name) = '' 
          OR p.name ~ '^\\d+$'
          OR p.name ILIKE 'HBCV%' 
          OR p.name ILIKE 'HBV%'
        )
        AND spm.supplier_product_name NOT ILIKE 'HBCV%'
        AND spm.supplier_product_name NOT ILIKE 'HBV%'
        AND NOT (spm.supplier_product_name ~ '^\\d+$')
    `);
    updatedCount += res4.rowCount || 0;

    return updatedCount;
  } catch (err) {
    console.error("Error in syncProductNamesFromInvoices:", err);
    return 0;
  }
}

export async function initProductSchema() {
  try {
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_sellable BOOLEAN DEFAULT TRUE;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_web_sale BOOLEAN DEFAULT TRUE;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS category_2 VARCHAR(255) DEFAULT '';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sub_category_2 VARCHAR(255) DEFAULT '';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS has_variants BOOLEAN DEFAULT FALSE;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS variants JSONB DEFAULT '[]'::jsonb;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS allergens JSONB DEFAULT '[]'::jsonb;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS calories NUMERIC DEFAULT 0;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS prep_time_min NUMERIC DEFAULT 0;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS portion_size VARCHAR(100) DEFAULT '';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS marketplace_data JSONB DEFAULT '{}'::jsonb;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS reserved_stock NUMERIC DEFAULT 0;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS reserved_details JSONB DEFAULT '[]'::jsonb;`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS color VARCHAR(100) DEFAULT '';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS warranty_months VARCHAR(50) DEFAULT '24';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS warranty_type VARCHAR(100) DEFAULT 'Resmi Distribütör Garantili';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS origin_country VARCHAR(100) DEFAULT 'TR';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS material VARCHAR(150) DEFAULT '';`);

    // Run product name sync in background
    syncProductNamesFromInvoices().catch(e => console.error("Error running syncProductNamesFromInvoices in initProductSchema:", e));

    // Background forensic reconciliation for duplicate opening stocks on invoice-bearing products
    (async () => {
      try {
        const dupCandidates = await pool.query(`
          SELECT DISTINCT sm.product_id, sm.store_id
          FROM stock_movements sm
          WHERE sm.source = 'initial_stock' AND sm.type = 'in'
            AND EXISTS (
              SELECT 1 FROM stock_movements sm_pi
              WHERE sm_pi.product_id = sm.product_id
                AND (sm_pi.source = 'purchase_invoice' OR sm_pi.invoice_type = 'purchase')
            )
          LIMIT 100
        `);
        for (const row of dupCandidates.rows) {
          await ensureProductMovements(Number(row.product_id), Number(row.store_id));
        }
      } catch (e) {
        console.error("Error in background duplicate initial_stock reconciliation:", e);
      }
    })().catch(() => {});
  } catch (e) {
    console.error("Failed to alter products table schema for variants and 2nd categories:", e);
  }
}

export async function clearPublicStoreCache(storeId?: number | null) {
  try {
    await invalidateStorePublicCache(storeId ?? null);
  } catch (err) {
    console.error("[clearPublicStoreCache] Failed to invalidate public cache:", storeId, err);
  }
}

export interface OperatorCategoryMeta {
  name: string;
  sub_categories: string[];
  is_visible?: boolean;
  description?: string;
  image_url?: string;
  tax_rate?: number | null;
  sub_category_meta?: Record<string, {
    is_visible?: boolean;
    description?: string;
    image_url?: string;
  }>;
}

export function normalizeOperatorCategories(raw: any): OperatorCategoryMeta[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const list: OperatorCategoryMeta[] = [];

  for (const item of raw) {
    if (typeof item === "string") {
      const name = item.trim();
      if (!name || seen.has(name.toLocaleLowerCase("tr-TR"))) continue;
      seen.add(name.toLocaleLowerCase("tr-TR"));
      list.push({ name, sub_categories: [], is_visible: true });
    } else if (item && typeof item === "object" && item.name) {
      const name = String(item.name).trim();
      if (!name || seen.has(name.toLocaleLowerCase("tr-TR"))) continue;
      seen.add(name.toLocaleLowerCase("tr-TR"));

      const subSeen = new Set<string>();
      const subs: string[] = [];
      if (Array.isArray(item.sub_categories)) {
        for (const s of item.sub_categories) {
          const sName = String(s || "").trim();
          if (sName && !subSeen.has(sName.toLocaleLowerCase("tr-TR"))) {
            subSeen.add(sName.toLocaleLowerCase("tr-TR"));
            subs.push(sName);
          }
        }
      }

      const subMeta: Record<string, { is_visible?: boolean; description?: string; image_url?: string }> = {};
      if (item.sub_category_meta && typeof item.sub_category_meta === "object") {
        for (const [k, v] of Object.entries(item.sub_category_meta as Record<string, any>)) {
          const cleanK = String(k || "").trim();
          if (cleanK && v && typeof v === "object") {
            subMeta[cleanK] = {
              is_visible: v.is_visible !== false,
              description: v.description ? String(v.description) : undefined,
              image_url: v.image_url ? String(v.image_url) : undefined,
            };
          }
        }
      }

      list.push({
        name,
        sub_categories: subs,
        is_visible: item.is_visible !== false,
        description: item.description ? String(item.description) : undefined,
        image_url: item.image_url ? String(item.image_url) : undefined,
        tax_rate: item.tax_rate !== undefined && item.tax_rate !== null && item.tax_rate !== "" ? Number(item.tax_rate) : null,
        ...(Object.keys(subMeta).length > 0 ? { sub_category_meta: subMeta } : {}),
      });
    }
  }
  return list;
}

export async function loadStoreBrandingAndCategories(clientOrPool: any, storeId: number) {
  const storeRes = await clientOrPool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
  let branding: any = storeRes.rows[0]?.branding || {};
  if (typeof branding === "string") {
    try { branding = JSON.parse(branding || "{}"); } catch { branding = {}; }
  }
  if (!branding || typeof branding !== "object") branding = {};
  const operatorCategories = normalizeOperatorCategories(branding.operator_categories);
  const categoryTaxRules = Array.isArray(branding.category_tax_rules) ? branding.category_tax_rules : [];
  return { branding, operatorCategories, categoryTaxRules };
}

export async function saveStoreOperatorCategories(
  clientOrPool: any,
  storeId: number,
  branding: any,
  operatorCategories: OperatorCategoryMeta[],
  categoryTaxRules?: any[]
) {
  const nextBranding = {
    ...(branding || {}),
    operator_categories: operatorCategories,
    ...(categoryTaxRules !== undefined ? { category_tax_rules: categoryTaxRules } : {}),
  };
  await clientOrPool.query("UPDATE stores SET branding = $1 WHERE id = $2", [
    JSON.stringify(nextBranding),
    storeId,
  ]);
  invalidateStoreProductsCache(storeId);
  await clearPublicStoreCache(storeId);
  return nextBranding;
}

export function buildSyncedTaxRules(existingRules: any[], operatorCategories: OperatorCategoryMeta[]) {
  const ruleMap = new Map<string, { category: string; taxRate: number }>();
  if (Array.isArray(existingRules)) {
    for (const r of existingRules) {
      if (r && r.category) {
        ruleMap.set(String(r.category).trim().toLocaleLowerCase("tr-TR"), {
          category: String(r.category).trim(),
          taxRate: Number(r.taxRate ?? 20),
        });
      }
    }
  }
  for (const c of operatorCategories) {
    if (c.tax_rate !== undefined && c.tax_rate !== null && !isNaN(Number(c.tax_rate))) {
      ruleMap.set(c.name.toLocaleLowerCase("tr-TR"), {
        category: c.name,
        taxRate: Number(c.tax_rate),
      });
    }
  }
  return Array.from(ruleMap.values());
}
