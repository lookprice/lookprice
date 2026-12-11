import express from "express";
import axios from "axios";
import { pool, logAction } from "../../models/db";
import { getAuthorizedStoreId, getTurkishSearchSnippet, normalizeTurkishParam, checkProductLimit, getGeminiApiKey } from "./utils";
import { isValidStandardBarcode, hasProductMatchConflict, invalidateStoreProductsCache, transferAndCleanupInvoiceGeneratedProduct, saveSupplierMapping } from "./invoiceMatching";
import { GoogleGenAI } from "@google/genai";
import XLSX from "xlsx";
import { masterBookLookup, generateHighResBookCoverSvg } from "./bookLookupService";
import { getPredefinedSectorPackages, seedStoreSectorTaxonomy, autoBridgeStoreCategories, populateMarketplaceMasterTaxonomies } from "./hepsiburadaTaxonomyService";
import { computeSellableStock, recalculateProductReservedStock, syncProductStockToMarketplaces } from "../../src/services/marketplaceSync";
import { matchProductSearch, expandAuthorQueryTerms } from "../../src/lib/searchUtils";
import { isWarehouseEligibleStore, reconcileProductDefaultLocation } from "../../src/services/backend/warehouseService";
import { normalizeProductMedia } from "../utils/imageStorage";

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

    if (mustCommit) {
      await client.query("COMMIT");
    }

    return {
      success: true,
      mergedIntoId: target.id,
      deletedId: source.id,
      targetName: target.name,
      targetBarcode: target.barcode,
      newStock,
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

const router = express.Router();

// Ensure new schema columns exist
export async function initProductSchema() {
  try {
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_sellable BOOLEAN DEFAULT TRUE;`);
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

// POST /products/sync-names
router.post("/sync-names", async (req: any, res) => {
  try {
    const storeId = await getAuthorizedStoreId(req, req.body.storeId);
    const updatedCount = await syncProductNamesFromInvoices(storeId);
    res.json({ success: true, updatedCount, message: `${updatedCount} ürün ismi faturalardan güncellendi.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to sync product names" });
  }
});

// GET /products/categories/sector-packages
router.get("/categories/sector-packages", async (req: any, res) => {
  try {
    const packages = getPredefinedSectorPackages();
    res.json({ success: true, packages });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /products/categories/seed-sector-taxonomy
router.post("/categories/seed-sector-taxonomy", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const { packageIds } = req.body;
  if (!Array.isArray(packageIds) || packageIds.length === 0) {
    return res.status(400).json({ error: "Lütfen en az bir sektör kategorisi seçiniz." });
  }

  try {
    const result = await seedStoreSectorTaxonomy(storeId, packageIds, req.user?.id);
    res.json(result);
  } catch (err: any) {
    console.error("Seed sector taxonomy error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST /products/categories/auto-bridge
router.post("/categories/auto-bridge", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const result = await autoBridgeStoreCategories(storeId);
    res.json(result);
  } catch (err: any) {
    console.error("Auto bridge categories error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST /products/categories/sync-master-taxonomy
router.post("/categories/sync-master-taxonomy", async (req: any, res) => {
  try {
    const result = await populateMarketplaceMasterTaxonomies();
    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error("Sync master taxonomy error:", err);
    res.status(500).json({ error: err.message });
  }
});

// GET /products/categories
router.get("/categories", async (req: any, res) => {
  const currentStoreId = req.user.store_id;
  const requestedStoreId = req.query.storeId || currentStoreId;
  if (!requestedStoreId) return res.status(400).json({ error: "Store ID required" });

  try {
    const storeIdNum = Number(requestedStoreId);
    if (isNaN(storeIdNum)) return res.status(400).json({ error: "Invalid Store ID" });

    const query = `
      SELECT DISTINCT 
        TRIM(COALESCE(category, '')) as category,
        TRIM(COALESCE(sub_category, '')) as sub_category,
        TRIM(COALESCE(category_2, '')) as category_2,
        TRIM(COALESCE(sub_category_2, '')) as sub_category_2
      FROM products
      WHERE store_id = $1 AND (
        (category IS NOT NULL AND TRIM(category) <> '') OR
        (category_2 IS NOT NULL AND TRIM(category_2) <> '')
      )
    `;
    const result = await pool.query(query, [storeIdNum]);

    const catMap = new Map<string, Set<string>>();

    result.rows.forEach(row => {
      const c1 = row.category;
      const s1 = row.sub_category;
      const c2 = row.category_2;
      const s2 = row.sub_category_2;

      if (c1) {
        if (!catMap.has(c1)) catMap.set(c1, new Set<string>());
        if (s1) catMap.get(c1)!.add(s1);
      }
      if (c2) {
        if (!catMap.has(c2)) catMap.set(c2, new Set<string>());
        if (s2) catMap.get(c2)!.add(s2);
      }
    });

    // Only include categories explicitly created by the operator (branding.operator_categories).
    // NEVER inject background e-store / marketplace taxonomy packages into store product categories!
    try {
      const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeIdNum]);
      if (storeRes.rows.length > 0 && storeRes.rows[0].branding) {
        let branding = storeRes.rows[0].branding;
        if (typeof branding === "string") {
          try { branding = JSON.parse(branding); } catch (e) {}
        }
        if (Array.isArray(branding?.operator_categories)) {
          branding.operator_categories.forEach((cat: any) => {
            if (typeof cat === 'string' && cat.trim()) {
              if (!catMap.has(cat.trim())) catMap.set(cat.trim(), new Set<string>());
            } else if (cat && typeof cat === 'object' && cat.name) {
              const catName = String(cat.name).trim();
              if (catName) {
                if (!catMap.has(catName)) catMap.set(catName, new Set<string>());
                if (Array.isArray(cat.sub_categories)) {
                  cat.sub_categories.forEach((s: string) => {
                    if (s && typeof s === 'string' && s.trim()) catMap.get(catName)!.add(s.trim());
                  });
                }
              }
            }
          });
        }
      }
    } catch (storeCatErr) {
      console.warn("Could not load branding categories for store:", storeCatErr);
    }

    const response = Array.from(catMap.entries()).map(([category, subs]) => ({
      category,
      sub_categories: Array.from(subs).filter(Boolean)
    }));

    res.json(response);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch categories" });
  }
});

async function clearPublicStoreCache(storeId?: number | null) {
  try {
    const { invalidateStorePublicCache } = await import("../public");
    await invalidateStorePublicCache(storeId ?? null);
  } catch {}
}

interface OperatorCategoryMeta {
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

function normalizeOperatorCategories(raw: any): OperatorCategoryMeta[] {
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

async function loadStoreBrandingAndCategories(clientOrPool: any, storeId: number) {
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

async function saveStoreOperatorCategories(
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

function buildSyncedTaxRules(existingRules: any[], operatorCategories: OperatorCategoryMeta[]) {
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

// POST /products/bulk-web-sale - Toplu Vitrinde Yayınla (Aktif / Pasif)
router.post("/bulk-web-sale", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const { ids, is_web_sale } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: "En az bir ürün seçilmelidir." });
    }
    const numericIds = ids.map((x: any) => Number(x)).filter((n: number) => !isNaN(n) && n > 0);
    if (numericIds.length === 0) {
      return res.status(400).json({ error: "Geçerli ürün ID listesi gereklidir." });
    }

    const targetWebSale = is_web_sale === true || is_web_sale === "true" || is_web_sale === "on";
    const result = await pool.query(
      `UPDATE products
       SET is_web_sale = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = ANY($2::int[])
         AND (store_id = $3 OR store_id IN (SELECT id FROM stores WHERE parent_id = $3))`,
      [targetWebSale, numericIds, storeId]
    );

    invalidateStoreProductsCache(storeId);
    await clearPublicStoreCache(storeId);

    await logAction(
      storeId,
      req.user.id,
      "product_bulk_web_sale",
      "product",
      null,
      `${result.rowCount || 0} ürünün vitrin yayın durumu "${targetWebSale ? "Aktif" : "Pasif"}" olarak güncellendi.`,
      { ids: numericIds, is_web_sale: targetWebSale },
      { updatedCount: result.rowCount || 0 }
    );

    res.json({
      success: true,
      updatedCount: result.rowCount || 0,
      is_web_sale: targetWebSale,
    });
  } catch (e: any) {
    console.error("Bulk web sale update error:", e);
    res.status(500).json({ error: e.message || "Toplu vitrin güncelleme hatası" });
  }
});

// POST /products/bulk-category - Seçili ürünlere toplu kategori / alt kategori atama
router.post("/bulk-category", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) {
      client.release();
      return res.status(403).json({ error: "Store ID unauthorized" });
    }

    const { ids, category, sub_category, updateSubCategory = true } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      client.release();
      return res.status(400).json({ error: "En az bir ürün seçilmelidir." });
    }
    const numericIds = ids.map((x: any) => Number(x)).filter((n: number) => !isNaN(n) && n > 0);
    if (numericIds.length === 0) {
      client.release();
      return res.status(400).json({ error: "Geçerli ürün ID listesi gereklidir." });
    }

    const cleanCat = String(category ?? "").trim();
    const cleanSub = String(sub_category ?? "").trim();

    await client.query("BEGIN");

    let result;
    if (updateSubCategory) {
      result = await client.query(
        `UPDATE products
         SET category = $1, sub_category = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = ANY($3::int[])
           AND (store_id = $4 OR store_id IN (SELECT id FROM stores WHERE parent_id = $4))`,
        [cleanCat, cleanSub, numericIds, storeId]
      );
    } else {
      result = await client.query(
        `UPDATE products
         SET category = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = ANY($2::int[])
           AND (store_id = $3 OR store_id IN (SELECT id FROM stores WHERE parent_id = $3))`,
        [cleanCat, numericIds, storeId]
      );
    }

    if (cleanCat) {
      const { branding, operatorCategories } = await loadStoreBrandingAndCategories(client, storeId);
      let existingCat = operatorCategories.find(
        (c) => c.name.toLocaleLowerCase("tr-TR") === cleanCat.toLocaleLowerCase("tr-TR")
      );
      if (!existingCat) {
        existingCat = { name: cleanCat, sub_categories: cleanSub ? [cleanSub] : [], is_visible: true };
        operatorCategories.push(existingCat);
      } else if (cleanSub) {
        const hasSub = existingCat.sub_categories.some(
          (s) => s.toLocaleLowerCase("tr-TR") === cleanSub.toLocaleLowerCase("tr-TR")
        );
        if (!hasSub) existingCat.sub_categories.push(cleanSub);
      }
      await saveStoreOperatorCategories(client, storeId, branding, operatorCategories);
    } else {
      invalidateStoreProductsCache(storeId);
      await clearPublicStoreCache(storeId);
    }

    await client.query("COMMIT");

    await logAction(
      storeId,
      req.user.id,
      "product_bulk_category",
      "product",
      null,
      `${result.rowCount || 0} ürünün kategorisi "${cleanCat || "Kategorisiz"}${cleanSub ? ` > ${cleanSub}` : ""}" olarak güncellendi.`,
      { ids: numericIds, category: cleanCat, sub_category: cleanSub },
      { updatedCount: result.rowCount || 0 }
    );

    res.json({ success: true, updatedCount: result.rowCount || 0 });
  } catch (e: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Bulk category update error:", e);
    res.status(500).json({ error: e.message || "Toplu kategori atama hatası" });
  } finally {
    client.release();
  }
});

// GET /products/categories/studio - Tam kapsamlı kategori ağacı, ürün sayıları ve vitrin metrikleri
router.get("/categories/studio", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const { operatorCategories, categoryTaxRules } = await loadStoreBrandingAndCategories(pool, storeId);

    const statsRes = await pool.query(
      `SELECT
         TRIM(COALESCE(category, '')) AS cat,
         TRIM(COALESCE(sub_category, '')) AS sub,
         COUNT(*)::int AS total_count,
         SUM(CASE WHEN COALESCE(is_web_sale, TRUE) = TRUE THEN 1 ELSE 0 END)::int AS web_active_count,
         SUM(CASE WHEN is_web_sale = FALSE THEN 1 ELSE 0 END)::int AS web_passive_count,
         COALESCE(SUM(COALESCE(stock_quantity, 0)), 0)::numeric AS total_stock
       FROM products
       WHERE store_id = $1
       GROUP BY TRIM(COALESCE(category, '')), TRIM(COALESCE(sub_category, ''))`,
      [storeId]
    );

    const catStatsMap = new Map<string, {
      name: string;
      total_count: number;
      web_active_count: number;
      web_passive_count: number;
      total_stock: number;
      subs: Map<string, { name: string; total_count: number; web_active_count: number; web_passive_count: number; total_stock: number }>;
    }>();

    let uncategorized = {
      product_count: 0,
      web_active_count: 0,
      web_passive_count: 0,
      total_stock: 0,
    };

    for (const row of statsRes.rows) {
      const cat = String(row.cat || "").trim();
      const sub = String(row.sub || "").trim();
      const total = Number(row.total_count || 0);
      const webActive = Number(row.web_active_count || 0);
      const webPassive = Number(row.web_passive_count || 0);
      const stock = Number(row.total_stock || 0);

      if (!cat) {
        uncategorized.product_count += total;
        uncategorized.web_active_count += webActive;
        uncategorized.web_passive_count += webPassive;
        uncategorized.total_stock += stock;
        continue;
      }

      if (!catStatsMap.has(cat)) {
        catStatsMap.set(cat, {
          name: cat,
          total_count: 0,
          web_active_count: 0,
          web_passive_count: 0,
          total_stock: 0,
          subs: new Map(),
        });
      }
      const entry = catStatsMap.get(cat)!;
      entry.total_count += total;
      entry.web_active_count += webActive;
      entry.web_passive_count += webPassive;
      entry.total_stock += stock;

      if (sub) {
        const existingSub = entry.subs.get(sub) || {
          name: sub,
          total_count: 0,
          web_active_count: 0,
          web_passive_count: 0,
          total_stock: 0,
        };
        existingSub.total_count += total;
        existingSub.web_active_count += webActive;
        existingSub.web_passive_count += webPassive;
        existingSub.total_stock += stock;
        entry.subs.set(sub, existingSub);
      }
    }

    const taxRuleLookup = new Map<string, number>();
    for (const r of categoryTaxRules) {
      if (r && r.category) {
        taxRuleLookup.set(String(r.category).trim().toLocaleLowerCase("tr-TR"), Number(r.taxRate));
      }
    }

    const usedCatKeys = new Set<string>();
    const mergedCategories: any[] = [];

    const buildCategoryNode = (opCat: OperatorCategoryMeta | null, dbCatKey: string) => {
      const statsEntry =
        catStatsMap.get(dbCatKey) ||
        Array.from(catStatsMap.values()).find(
          (v) => v.name.toLocaleLowerCase("tr-TR") === dbCatKey.toLocaleLowerCase("tr-TR")
        );

      const usedSubKeys = new Set<string>();
      const subsList: any[] = [];

      if (opCat && Array.isArray(opCat.sub_categories)) {
        for (const subName of opCat.sub_categories) {
          const cleanSub = String(subName || "").trim();
          if (!cleanSub) continue;
          const subKey = cleanSub.toLocaleLowerCase("tr-TR");
          if (usedSubKeys.has(subKey)) continue;
          usedSubKeys.add(subKey);

          const subStats = statsEntry
            ? Array.from(statsEntry.subs.values()).find(
                (s) => s.name.toLocaleLowerCase("tr-TR") === subKey
              )
            : undefined;
          const meta = opCat.sub_category_meta?.[cleanSub];

          subsList.push({
            name: cleanSub,
            is_visible: meta ? meta.is_visible !== false : true,
            description: meta?.description || "",
            image_url: meta?.image_url || "",
            product_count: subStats?.total_count || 0,
            web_active_count: subStats?.web_active_count || 0,
            web_passive_count: subStats?.web_passive_count || 0,
            total_stock: subStats?.total_stock || 0,
          });
        }
      }

      if (statsEntry) {
        for (const subStats of statsEntry.subs.values()) {
          const subKey = subStats.name.toLocaleLowerCase("tr-TR");
          if (usedSubKeys.has(subKey)) continue;
          usedSubKeys.add(subKey);
          const meta = opCat?.sub_category_meta?.[subStats.name];
          subsList.push({
            name: subStats.name,
            is_visible: meta ? meta.is_visible !== false : true,
            description: meta?.description || "",
            image_url: meta?.image_url || "",
            product_count: subStats.total_count,
            web_active_count: subStats.web_active_count,
            web_passive_count: subStats.web_passive_count,
            total_stock: subStats.total_stock,
          });
        }
      }

      const displayName = opCat?.name || statsEntry?.name || dbCatKey;
      const ruleTax = taxRuleLookup.get(displayName.toLocaleLowerCase("tr-TR"));

      return {
        name: displayName,
        is_visible: opCat ? opCat.is_visible !== false : true,
        description: opCat?.description || "",
        image_url: opCat?.image_url || "",
        tax_rate:
          opCat?.tax_rate !== undefined && opCat?.tax_rate !== null
            ? opCat.tax_rate
            : ruleTax !== undefined
            ? ruleTax
            : null,
        product_count: statsEntry?.total_count || 0,
        web_active_count: statsEntry?.web_active_count || 0,
        web_passive_count: statsEntry?.web_passive_count || 0,
        total_stock: statsEntry?.total_stock || 0,
        sub_categories: subsList,
      };
    };

    for (const opCat of operatorCategories) {
      const key = opCat.name.toLocaleLowerCase("tr-TR");
      if (usedCatKeys.has(key)) continue;
      usedCatKeys.add(key);
      mergedCategories.push(buildCategoryNode(opCat, opCat.name));
    }

    const discoveredOnly: any[] = [];
    for (const entry of catStatsMap.values()) {
      const key = entry.name.toLocaleLowerCase("tr-TR");
      if (usedCatKeys.has(key)) continue;
      usedCatKeys.add(key);
      discoveredOnly.push(buildCategoryNode(null, entry.name));
    }
    discoveredOnly.sort((a, b) => a.name.localeCompare(b.name, "tr"));

    res.json({
      success: true,
      categories: [...mergedCategories, ...discoveredOnly],
      uncategorized,
      category_tax_rules: categoryTaxRules,
    });
  } catch (err: any) {
    console.error("Categories studio fetch error:", err);
    res.status(500).json({ error: err.message || "Kategori bilgileri alınamadı" });
  }
});

// POST /products/categories/save-tree - Sıralama, görünürlük, meta veriler ve KDV kurallarını kaydet
router.post("/categories/save-tree", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const { categories } = req.body;
    if (!Array.isArray(categories)) {
      return res.status(400).json({ error: "categories dizisi zorunludur." });
    }

    const normalized = normalizeOperatorCategories(categories);
    const { branding, categoryTaxRules } = await loadStoreBrandingAndCategories(pool, storeId);
    const syncedTaxRules = buildSyncedTaxRules(categoryTaxRules, normalized);

    await saveStoreOperatorCategories(pool, storeId, branding, normalized, syncedTaxRules);

    await logAction(
      storeId,
      req.user.id,
      "categories_tree_saved",
      "store",
      storeId,
      `Kategori ağacı ve sıralama güncellendi (${normalized.length} ana kategori).`,
      { count: normalized.length },
      null
    );

    res.json({ success: true, categories: normalized, category_tax_rules: syncedTaxRules });
  } catch (err: any) {
    console.error("Save category tree error:", err);
    res.status(500).json({ error: err.message || "Kategori ağacı kaydedilemedi" });
  }
});

// POST /products/categories/rename - Ana veya Alt Kategori Yeniden Adlandırma (Ürünler + Ayarlar senkron)
router.post("/categories/rename", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) {
      client.release();
      return res.status(403).json({ error: "Store ID unauthorized" });
    }

    const oldCategory = String(req.body.oldCategory || "").trim();
    const newCategory = String(req.body.newCategory || "").trim();
    const oldSubCategory = req.body.oldSubCategory !== undefined ? String(req.body.oldSubCategory || "").trim() : undefined;
    const newSubCategory = req.body.newSubCategory !== undefined ? String(req.body.newSubCategory || "").trim() : undefined;

    if (!oldCategory) {
      client.release();
      return res.status(400).json({ error: "Mevcut kategori adı zorunludur." });
    }

    await client.query("BEGIN");
    const { branding, operatorCategories, categoryTaxRules } = await loadStoreBrandingAndCategories(client, storeId);
    let updatedProductsCount = 0;

    if (oldSubCategory !== undefined && newSubCategory !== undefined) {
      if (!newSubCategory) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ error: "Yeni alt kategori adı boş olamaz." });
      }
      const r1 = await client.query(
        `UPDATE products SET sub_category = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($4)`,
        [newSubCategory, storeId, oldCategory, oldSubCategory]
      );
      const r2 = await client.query(
        `UPDATE products SET sub_category_2 = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category_2, ''))) = LOWER($3) AND LOWER(TRIM(COALESCE(sub_category_2, ''))) = LOWER($4)`,
        [newSubCategory, storeId, oldCategory, oldSubCategory]
      );
      updatedProductsCount = (r1.rowCount || 0) + (r2.rowCount || 0);

      let targetCat = operatorCategories.find(
        (c) => c.name.toLocaleLowerCase("tr-TR") === oldCategory.toLocaleLowerCase("tr-TR")
      );
      if (!targetCat) {
        targetCat = { name: oldCategory, sub_categories: [newSubCategory], is_visible: true };
        operatorCategories.push(targetCat);
      } else {
        const nextSubs: string[] = [];
        const seen = new Set<string>();
        let replaced = false;
        for (const s of targetCat.sub_categories) {
          const val = s.toLocaleLowerCase("tr-TR") === oldSubCategory.toLocaleLowerCase("tr-TR")
            ? (replaced = true, newSubCategory)
            : s;
          if (!seen.has(val.toLocaleLowerCase("tr-TR"))) {
            seen.add(val.toLocaleLowerCase("tr-TR"));
            nextSubs.push(val);
          }
        }
        if (!replaced && !seen.has(newSubCategory.toLocaleLowerCase("tr-TR"))) {
          nextSubs.push(newSubCategory);
        }
        targetCat.sub_categories = nextSubs;
        if (targetCat.sub_category_meta && targetCat.sub_category_meta[oldSubCategory]) {
          targetCat.sub_category_meta[newSubCategory] = targetCat.sub_category_meta[oldSubCategory];
          if (newSubCategory !== oldSubCategory) {
            delete targetCat.sub_category_meta[oldSubCategory];
          }
        }
      }

      await saveStoreOperatorCategories(client, storeId, branding, operatorCategories, categoryTaxRules);
    } else {
      if (!newCategory) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ error: "Yeni kategori adı boş olamaz." });
      }

      const r1 = await client.query(
        `UPDATE products SET category = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3)`,
        [newCategory, storeId, oldCategory]
      );
      const r2 = await client.query(
        `UPDATE products SET category_2 = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category_2, ''))) = LOWER($3)`,
        [newCategory, storeId, oldCategory]
      );
      updatedProductsCount = (r1.rowCount || 0) + (r2.rowCount || 0);

      const oldIdx = operatorCategories.findIndex(
        (c) => c.name.toLocaleLowerCase("tr-TR") === oldCategory.toLocaleLowerCase("tr-TR")
      );
      const targetIdx = operatorCategories.findIndex(
        (c) => c.name.toLocaleLowerCase("tr-TR") === newCategory.toLocaleLowerCase("tr-TR")
      );

      if (oldIdx !== -1 && targetIdx !== -1 && oldIdx !== targetIdx) {
        // Merge into existing target category in operatorCategories
        const src = operatorCategories[oldIdx];
        const dst = operatorCategories[targetIdx];
        const subSeen = new Set(dst.sub_categories.map((s) => s.toLocaleLowerCase("tr-TR")));
        for (const s of src.sub_categories) {
          if (!subSeen.has(s.toLocaleLowerCase("tr-TR"))) {
            subSeen.add(s.toLocaleLowerCase("tr-TR"));
            dst.sub_categories.push(s);
          }
        }
        operatorCategories.splice(oldIdx, 1);
      } else if (oldIdx !== -1) {
        operatorCategories[oldIdx].name = newCategory;
      } else if (targetIdx === -1) {
        operatorCategories.push({ name: newCategory, sub_categories: [], is_visible: true });
      }

      const updatedTaxRules = (categoryTaxRules || []).map((r: any) =>
        String(r?.category || "").trim().toLocaleLowerCase("tr-TR") === oldCategory.toLocaleLowerCase("tr-TR")
          ? { ...r, category: newCategory }
          : r
      );

      await saveStoreOperatorCategories(client, storeId, branding, operatorCategories, updatedTaxRules);
    }

    await client.query("COMMIT");

    await logAction(
      storeId,
      req.user.id,
      "category_renamed",
      "store",
      storeId,
      oldSubCategory
        ? `Alt kategori yeniden adlandırıldı: "${oldCategory} > ${oldSubCategory}" -> "${newSubCategory}" (${updatedProductsCount} ürün).`
        : `Kategori yeniden adlandırıldı: "${oldCategory}" -> "${newCategory}" (${updatedProductsCount} ürün).`,
      { oldCategory, newCategory, oldSubCategory, newSubCategory },
      { updatedProductsCount }
    );

    res.json({ success: true, updatedProductsCount });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Rename category error:", err);
    res.status(500).json({ error: err.message || "Kategori adı değiştirilemedi" });
  } finally {
    client.release();
  }
});

// POST /products/categories/move-node - Alt kategori taşıma, yükseltme veya ana kategoriyi alt kategoriye indirme
router.post("/categories/move-node", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) {
      client.release();
      return res.status(403).json({ error: "Store ID unauthorized" });
    }

    const { action, sourceCategory, subCategory, targetCategory, newName } = req.body;
    const cleanSourceCat = String(sourceCategory || "").trim();
    const cleanSubCat = String(subCategory || "").trim();
    const cleanTargetCat = String(targetCategory || "").trim();
    const cleanNewName = String(newName || "").trim();

    if (!cleanSourceCat) {
      client.release();
      return res.status(400).json({ error: "Kaynak kategori belirtilmelidir." });
    }

    await client.query("BEGIN");
    const { branding, operatorCategories, categoryTaxRules } = await loadStoreBrandingAndCategories(client, storeId);
    let updatedProductsCount = 0;

    if (action === "move_sub") {
      if (!cleanSubCat || !cleanTargetCat) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ error: "Alt kategori ve hedef ana kategori zorunludur." });
      }
      const r = await client.query(
        `UPDATE products SET category = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($4)`,
        [cleanTargetCat, storeId, cleanSourceCat, cleanSubCat]
      );
      updatedProductsCount = r.rowCount || 0;

      const srcNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === cleanSourceCat.toLocaleLowerCase("tr-TR"));
      let movedMeta: any = undefined;
      if (srcNode) {
        srcNode.sub_categories = srcNode.sub_categories.filter((s) => s.toLocaleLowerCase("tr-TR") !== cleanSubCat.toLocaleLowerCase("tr-TR"));
        if (srcNode.sub_category_meta?.[cleanSubCat]) {
          movedMeta = srcNode.sub_category_meta[cleanSubCat];
          delete srcNode.sub_category_meta[cleanSubCat];
        }
      }
      let dstNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === cleanTargetCat.toLocaleLowerCase("tr-TR"));
      if (!dstNode) {
        dstNode = { name: cleanTargetCat, sub_categories: [], is_visible: true };
        operatorCategories.push(dstNode);
      }
      if (!dstNode.sub_categories.some((s) => s.toLocaleLowerCase("tr-TR") === cleanSubCat.toLocaleLowerCase("tr-TR"))) {
        dstNode.sub_categories.push(cleanSubCat);
      }
      if (movedMeta) {
        dstNode.sub_category_meta = { ...(dstNode.sub_category_meta || {}), [cleanSubCat]: movedMeta };
      }
    } else if (action === "promote_sub") {
      if (!cleanSubCat) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ error: "Yükseltilecek alt kategori adı zorunludur." });
      }
      const promotedName = cleanNewName || cleanSubCat;
      const r = await client.query(
        `UPDATE products SET category = $1, sub_category = '', updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($4)`,
        [promotedName, storeId, cleanSourceCat, cleanSubCat]
      );
      updatedProductsCount = r.rowCount || 0;

      const srcNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === cleanSourceCat.toLocaleLowerCase("tr-TR"));
      let movedMeta: any = undefined;
      if (srcNode) {
        srcNode.sub_categories = srcNode.sub_categories.filter((s) => s.toLocaleLowerCase("tr-TR") !== cleanSubCat.toLocaleLowerCase("tr-TR"));
        if (srcNode.sub_category_meta?.[cleanSubCat]) {
          movedMeta = srcNode.sub_category_meta[cleanSubCat];
          delete srcNode.sub_category_meta[cleanSubCat];
        }
      }
      if (!operatorCategories.some((c) => c.name.toLocaleLowerCase("tr-TR") === promotedName.toLocaleLowerCase("tr-TR"))) {
        operatorCategories.push({
          name: promotedName,
          sub_categories: [],
          is_visible: movedMeta ? movedMeta.is_visible !== false : true,
          description: movedMeta?.description,
          image_url: movedMeta?.image_url,
        });
      }
    } else if (action === "demote_main") {
      if (!cleanTargetCat || cleanTargetCat.toLocaleLowerCase("tr-TR") === cleanSourceCat.toLocaleLowerCase("tr-TR")) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ error: "Geçerli bir hedef ana kategori seçilmelidir." });
      }
      const asSubName = cleanNewName || cleanSourceCat;
      const r = await client.query(
        `UPDATE products SET category = $1, sub_category = $2, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $3 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($4)`,
        [cleanTargetCat, asSubName, storeId, cleanSourceCat]
      );
      updatedProductsCount = r.rowCount || 0;

      const srcIdx = operatorCategories.findIndex((c) => c.name.toLocaleLowerCase("tr-TR") === cleanSourceCat.toLocaleLowerCase("tr-TR"));
      const srcMeta = srcIdx !== -1 ? operatorCategories[srcIdx] : null;
      if (srcIdx !== -1) operatorCategories.splice(srcIdx, 1);

      let dstNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === cleanTargetCat.toLocaleLowerCase("tr-TR"));
      if (!dstNode) {
        dstNode = { name: cleanTargetCat, sub_categories: [], is_visible: true };
        operatorCategories.push(dstNode);
      }
      if (!dstNode.sub_categories.some((s) => s.toLocaleLowerCase("tr-TR") === asSubName.toLocaleLowerCase("tr-TR"))) {
        dstNode.sub_categories.push(asSubName);
      }
      if (srcMeta) {
        dstNode.sub_category_meta = {
          ...(dstNode.sub_category_meta || {}),
          [asSubName]: {
            is_visible: srcMeta.is_visible !== false,
            description: srcMeta.description,
            image_url: srcMeta.image_url,
          },
        };
      }
    } else {
      await client.query("ROLLBACK");
      client.release();
      return res.status(400).json({ error: "Geçersiz taşıma aksiyonu." });
    }

    await saveStoreOperatorCategories(client, storeId, branding, operatorCategories, categoryTaxRules);
    await client.query("COMMIT");

    await logAction(
      storeId,
      req.user.id,
      "category_hierarchy_moved",
      "store",
      storeId,
      `Kategori hiyerarşisi güncellendi (${action}): ${cleanSourceCat}${cleanSubCat ? ` > ${cleanSubCat}` : ""} -> ${cleanTargetCat || cleanNewName || cleanSubCat} (${updatedProductsCount} ürün).`,
      { action, sourceCategory: cleanSourceCat, subCategory: cleanSubCat, targetCategory: cleanTargetCat },
      { updatedProductsCount }
    );

    res.json({ success: true, updatedProductsCount });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Move category node error:", err);
    res.status(500).json({ error: err.message || "Kategori taşıma işlemi başarısız oldu" });
  } finally {
    client.release();
  }
});

// POST /products/categories/merge - İki kategori veya alt kategoriyi tek çatı altında birleştir
router.post("/categories/merge", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) {
      client.release();
      return res.status(403).json({ error: "Store ID unauthorized" });
    }

    const sourceCategory = String(req.body.sourceCategory || "").trim();
    const sourceSubCategory = req.body.sourceSubCategory !== undefined ? String(req.body.sourceSubCategory || "").trim() : undefined;
    const targetCategory = String(req.body.targetCategory || "").trim();
    const targetSubCategory = req.body.targetSubCategory !== undefined ? String(req.body.targetSubCategory || "").trim() : undefined;

    if (!sourceCategory || !targetCategory) {
      client.release();
      return res.status(400).json({ error: "Kaynak ve hedef kategori seçilmelidir." });
    }
    if (
      sourceCategory.toLocaleLowerCase("tr-TR") === targetCategory.toLocaleLowerCase("tr-TR") &&
      (sourceSubCategory || "").toLocaleLowerCase("tr-TR") === (targetSubCategory || "").toLocaleLowerCase("tr-TR")
    ) {
      client.release();
      return res.status(400).json({ error: "Kaynak ve hedef aynı olamaz." });
    }

    await client.query("BEGIN");
    const { branding, operatorCategories, categoryTaxRules } = await loadStoreBrandingAndCategories(client, storeId);
    let updatedProductsCount = 0;

    if (sourceSubCategory) {
      const nextSub = targetSubCategory ?? "";
      const r = await client.query(
        `UPDATE products
         SET category = $1, sub_category = $2, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $3
           AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($4)
           AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($5)`,
        [targetCategory, nextSub, storeId, sourceCategory, sourceSubCategory]
      );
      updatedProductsCount = r.rowCount || 0;

      const srcNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === sourceCategory.toLocaleLowerCase("tr-TR"));
      if (srcNode) {
        srcNode.sub_categories = srcNode.sub_categories.filter((s) => s.toLocaleLowerCase("tr-TR") !== sourceSubCategory.toLocaleLowerCase("tr-TR"));
        if (srcNode.sub_category_meta) delete srcNode.sub_category_meta[sourceSubCategory];
      }
      let dstNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === targetCategory.toLocaleLowerCase("tr-TR"));
      if (!dstNode) {
        dstNode = { name: targetCategory, sub_categories: [], is_visible: true };
        operatorCategories.push(dstNode);
      }
      if (nextSub && !dstNode.sub_categories.some((s) => s.toLocaleLowerCase("tr-TR") === nextSub.toLocaleLowerCase("tr-TR"))) {
        dstNode.sub_categories.push(nextSub);
      }
    } else {
      const r1 = targetSubCategory
        ? await client.query(
            `UPDATE products SET category = $1, sub_category = $2, updated_at = CURRENT_TIMESTAMP
             WHERE store_id = $3 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($4)`,
            [targetCategory, targetSubCategory, storeId, sourceCategory]
          )
        : await client.query(
            `UPDATE products SET category = $1, updated_at = CURRENT_TIMESTAMP
             WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3)`,
            [targetCategory, storeId, sourceCategory]
          );
      const r2 = await client.query(
        `UPDATE products SET category_2 = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category_2, ''))) = LOWER($3)`,
        [targetCategory, storeId, sourceCategory]
      );
      updatedProductsCount = (r1.rowCount || 0) + (r2.rowCount || 0);

      const srcIdx = operatorCategories.findIndex((c) => c.name.toLocaleLowerCase("tr-TR") === sourceCategory.toLocaleLowerCase("tr-TR"));
      const srcNode = srcIdx !== -1 ? operatorCategories[srcIdx] : null;
      if (srcIdx !== -1) operatorCategories.splice(srcIdx, 1);

      let dstNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === targetCategory.toLocaleLowerCase("tr-TR"));
      if (!dstNode) {
        dstNode = { name: targetCategory, sub_categories: [], is_visible: true };
        operatorCategories.push(dstNode);
      }
      if (srcNode && !targetSubCategory) {
        for (const sub of srcNode.sub_categories) {
          if (!dstNode.sub_categories.some((s) => s.toLocaleLowerCase("tr-TR") === sub.toLocaleLowerCase("tr-TR"))) {
            dstNode.sub_categories.push(sub);
          }
        }
        if (srcNode.sub_category_meta) {
          dstNode.sub_category_meta = { ...(srcNode.sub_category_meta || {}), ...(dstNode.sub_category_meta || {}) };
        }
      } else if (targetSubCategory) {
        if (!dstNode.sub_categories.some((s) => s.toLocaleLowerCase("tr-TR") === targetSubCategory.toLocaleLowerCase("tr-TR"))) {
          dstNode.sub_categories.push(targetSubCategory);
        }
      }
    }

    const filteredTaxRules = !sourceSubCategory
      ? (categoryTaxRules || []).filter(
          (r: any) => String(r?.category || "").trim().toLocaleLowerCase("tr-TR") !== sourceCategory.toLocaleLowerCase("tr-TR")
        )
      : categoryTaxRules;

    await saveStoreOperatorCategories(client, storeId, branding, operatorCategories, filteredTaxRules);
    await client.query("COMMIT");

    await logAction(
      storeId,
      req.user.id,
      "category_merged",
      "store",
      storeId,
      `Kategori birleştirildi: "${sourceCategory}${sourceSubCategory ? ` > ${sourceSubCategory}` : ""}" -> "${targetCategory}${targetSubCategory ? ` > ${targetSubCategory}` : ""}" (${updatedProductsCount} ürün).`,
      { sourceCategory, sourceSubCategory, targetCategory, targetSubCategory },
      { updatedProductsCount }
    );

    res.json({ success: true, updatedProductsCount });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Merge category error:", err);
    res.status(500).json({ error: err.message || "Kategori birleştirme başarısız oldu" });
  } finally {
    client.release();
  }
});

// POST /products/categories/delete - Güvenli Kategori / Alt Kategori Silme (Taşı / Kategorisiz Bırak / Vitrinden Gizle)
router.post("/categories/delete", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) {
      client.release();
      return res.status(403).json({ error: "Store ID unauthorized" });
    }

    const category = String(req.body.category || "").trim();
    const subCategory = req.body.subCategory !== undefined ? String(req.body.subCategory || "").trim() : undefined;
    const mode: "clear" | "migrate" | "hide_products" = req.body.mode || "clear";
    const targetCategory = String(req.body.targetCategory || "").trim();
    const targetSubCategory = String(req.body.targetSubCategory || "").trim();

    if (!category) {
      client.release();
      return res.status(400).json({ error: "Silinecek kategori belirtilmelidir." });
    }
    if (mode === "migrate" && !targetCategory) {
      client.release();
      return res.status(400).json({ error: "Ürünlerin taşınacağı hedef kategori seçilmelidir." });
    }

    await client.query("BEGIN");
    const { branding, operatorCategories, categoryTaxRules } = await loadStoreBrandingAndCategories(client, storeId);
    let affectedProducts = 0;

    if (subCategory) {
      if (mode === "migrate") {
        const r = await client.query(
          `UPDATE products SET category = $1, sub_category = $2, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $3 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($4) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($5)`,
          [targetCategory, targetSubCategory, storeId, category, subCategory]
        );
        affectedProducts = r.rowCount || 0;
      } else if (mode === "hide_products") {
        const r = await client.query(
          `UPDATE products SET sub_category = '', is_web_sale = FALSE, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $1 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($2) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($3)`,
          [storeId, category, subCategory]
        );
        affectedProducts = r.rowCount || 0;
      } else {
        const r = await client.query(
          `UPDATE products SET sub_category = '', updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $1 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($2) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($3)`,
          [storeId, category, subCategory]
        );
        affectedProducts = r.rowCount || 0;
      }

      const catNode = operatorCategories.find((c) => c.name.toLocaleLowerCase("tr-TR") === category.toLocaleLowerCase("tr-TR"));
      if (catNode) {
        catNode.sub_categories = catNode.sub_categories.filter((s) => s.toLocaleLowerCase("tr-TR") !== subCategory.toLocaleLowerCase("tr-TR"));
        if (catNode.sub_category_meta) delete catNode.sub_category_meta[subCategory];
      }
      await saveStoreOperatorCategories(client, storeId, branding, operatorCategories, categoryTaxRules);
    } else {
      if (mode === "migrate") {
        const r = await client.query(
          `UPDATE products SET category = $1, sub_category = CASE WHEN $2 <> '' THEN $2 ELSE sub_category END, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $3 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($4)`,
          [targetCategory, targetSubCategory, storeId, category]
        );
        affectedProducts = r.rowCount || 0;
      } else if (mode === "hide_products") {
        const r = await client.query(
          `UPDATE products SET category = '', sub_category = '', is_web_sale = FALSE, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $1 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($2)`,
          [storeId, category]
        );
        affectedProducts = r.rowCount || 0;
      } else {
        const r = await client.query(
          `UPDATE products SET category = '', sub_category = '', updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $1 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($2)`,
          [storeId, category]
        );
        affectedProducts = r.rowCount || 0;
      }

      const nextCats = operatorCategories.filter(
        (c) => c.name.toLocaleLowerCase("tr-TR") !== category.toLocaleLowerCase("tr-TR")
      );
      const nextTaxRules = (categoryTaxRules || []).filter(
        (r: any) => String(r?.category || "").trim().toLocaleLowerCase("tr-TR") !== category.toLocaleLowerCase("tr-TR")
      );
      await saveStoreOperatorCategories(client, storeId, branding, nextCats, nextTaxRules);
    }

    await client.query("COMMIT");

    await logAction(
      storeId,
      req.user.id,
      "category_deleted",
      "store",
      storeId,
      `Kategori silindi: "${category}${subCategory ? ` > ${subCategory}` : ""}" (Mod: ${mode}, ${affectedProducts} ürün güncellendi).`,
      { category, subCategory, mode, targetCategory },
      { affectedProducts }
    );

    res.json({ success: true, affectedProducts });
  } catch (err: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Delete category error:", err);
    res.status(500).json({ error: err.message || "Kategori silinemedi" });
  } finally {
    client.release();
  }
});

// POST /products/categories/bulk-web-sale - Kategori/Alt Kategori içindeki tüm ürünleri toplu vitrine aç/kapat
router.post("/categories/bulk-web-sale", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const { category, subCategory, is_web_sale, includeUncategorized } = req.body;
    const targetWebSale = is_web_sale === true || is_web_sale === "true" || is_web_sale === "on";

    let result;
    if (includeUncategorized) {
      result = await pool.query(
        `UPDATE products SET is_web_sale = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND TRIM(COALESCE(category, '')) = ''`,
        [targetWebSale, storeId]
      );
    } else if (subCategory) {
      result = await pool.query(
        `UPDATE products SET is_web_sale = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3) AND LOWER(TRIM(COALESCE(sub_category, ''))) = LOWER($4)`,
        [targetWebSale, storeId, String(category || "").trim(), String(subCategory || "").trim()]
      );
    } else {
      result = await pool.query(
        `UPDATE products SET is_web_sale = $1, updated_at = CURRENT_TIMESTAMP
         WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER($3)`,
        [targetWebSale, storeId, String(category || "").trim()]
      );
    }

    invalidateStoreProductsCache(storeId);
    await clearPublicStoreCache(storeId);

    await logAction(
      storeId,
      req.user.id,
      "category_bulk_web_sale",
      "product",
      null,
      `Kategori vitrin durumu güncellendi: "${includeUncategorized ? "Kategorisiz" : `${category}${subCategory ? ` > ${subCategory}` : ""}`}" -> ${targetWebSale ? "Aktif" : "Pasif"} (${result.rowCount || 0} ürün).`,
      { category, subCategory, includeUncategorized, is_web_sale: targetWebSale },
      { updatedCount: result.rowCount || 0 }
    );

    res.json({ success: true, updatedCount: result.rowCount || 0, is_web_sale: targetWebSale });
  } catch (err: any) {
    console.error("Category bulk web sale error:", err);
    res.status(500).json({ error: err.message || "Kategori vitrin güncellemesi başarısız" });
  }
});

// GET /products
router.get("/", async (req: any, res) => {
  const currentStoreId = req.user.store_id;
  const rawQueryStoreId = req.query.storeId !== undefined && req.query.storeId !== null ? String(req.query.storeId).trim() : "";
  const cleanQueryStoreId =
    rawQueryStoreId &&
    rawQueryStoreId.toLowerCase() !== "undefined" &&
    rawQueryStoreId.toLowerCase() !== "null"
      ? rawQueryStoreId
      : null;
  const requestedStoreId = cleanQueryStoreId || currentStoreId;
  console.log("Fetching products. req.user.store_id:", currentStoreId, "req.query.storeId:", req.query.storeId, "requestedStoreId:", requestedStoreId);

  const includeBranches = req.query.includeBranches === 'true';
  const sellableOnly = req.query.sellableOnly === 'true';
  
  if (!requestedStoreId) return res.status(400).json({ error: "Store ID required" });

  try {
    const storeIdNum = Number(requestedStoreId);
    if (isNaN(storeIdNum) || storeIdNum <= 0) return res.status(400).json({ error: "Invalid Store ID" });

    let storeIds = [storeIdNum];

    // Find parent_id to get the whole group for authorization and branch inclusion
    const storeRes = await pool.query("SELECT id, parent_id FROM stores WHERE id = $1", [storeIdNum]);
    if (storeRes.rows.length === 0) return res.status(404).json({ error: "Store not found" });
    
    const parentId = storeRes.rows[0].parent_id || storeIdNum;

    if (includeBranches) {
      const groupRes = await pool.query("SELECT id FROM stores WHERE id = $1 OR parent_id = $1", [parentId]);
      storeIds = groupRes.rows.map(r => r.id);
    }

    // Authorization check for non-superadmins
    if (req.user.role !== "superadmin") {
      const currentStoreRes = await pool.query("SELECT id, parent_id FROM stores WHERE id = $1", [currentStoreId]);
      if (currentStoreRes.rows.length === 0) return res.status(403).json({ error: "User store not found" });
      
      const userParentId = currentStoreRes.rows[0].parent_id || currentStoreId;

      // Rule: Parent store can view any store in their group
      const unauthorizedIds = await pool.query(
        "SELECT id FROM stores WHERE id = ANY($1) AND id != $2 AND COALESCE(parent_id, 0) != $2",
        [storeIds, userParentId]
      );

      if (unauthorizedIds.rows.length > 0) {
        return res.status(403).json({ error: "Unauthorized to view products from these stores" });
      }
    }

    const search = req.query.search as string;
    let query = `
      SELECT p.*, s.name as store_name 
      FROM products p 
      LEFT JOIN stores s ON p.store_id = s.id 
      WHERE p.store_id = ANY($1)
    `;
    const params: any[] = [storeIds];
    
    if (sellableOnly) {
      query += ` AND (p.is_sellable IS TRUE OR p.is_sellable IS NULL)`;
    }

    const categoryFilter = req.query.category as string;
    const subCategoryFilter = (req.query.subCategory || req.query.sub_category) as string;

    if (categoryFilter) {
      const pIdx = params.length + 1;
      query += ` AND (p.category = $${pIdx} OR p.category_2 = $${pIdx})`;
      params.push(categoryFilter);
    }

    if (subCategoryFilter) {
      const pIdx = params.length + 1;
      query += ` AND (p.sub_category = $${pIdx} OR p.sub_category_2 = $${pIdx})`;
      params.push(subCategoryFilter);
    }

    if (search) {
      const searchTerms = search.split(/\s+/).filter(Boolean);
      const buildTermPredicate = (term: string): string => {
        const normTerm = term.toLowerCase().replace(/[-_/.+]/g, '');
        if (normTerm === 'usbc' || normTerm === 'typec') {
          const pIdx1 = params.length + 1;
          const pIdx2 = params.length + 2;
          params.push('%type%c%', '%usb%c%');
          return `(
            ${getTurkishSearchSnippet('p.name', pIdx1)} OR 
            ${getTurkishSearchSnippet('p.name', pIdx2)} OR 
            ${getTurkishSearchSnippet("COALESCE(p.description, '')", pIdx1)} OR
            ${getTurkishSearchSnippet("COALESCE(p.description, '')", pIdx2)}
          )`;
        }

        const termVariants = Array.from(new Set(expandAuthorQueryTerms(term)));
        const variantClauses: string[] = [];

        for (const tv of termVariants) {
          const pIdx = params.length + 1;
          params.push(normalizeTurkishParam(tv));
          variantClauses.push(
            `${getTurkishSearchSnippet('p.name', pIdx)} OR ${getTurkishSearchSnippet('p.barcode', pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.product_code, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sku, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.category, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sub_category, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.description, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.brand, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.author, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'author', '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'writer', '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'translator', '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'publisher', '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'isbn', '')", pIdx)} OR ${getTurkishSearchSnippet("REPLACE(COALESCE(p.author, '') || ' ' || COALESCE(p.sector_data->>'author', ''), '.', '')", pIdx)}`
          );
        }

        const strippedDotTerm = term.replace(/[-_/.+']+/g, '');
        if (strippedDotTerm && strippedDotTerm.toLowerCase() !== term.toLowerCase()) {
          const dotIdx = params.length + 1;
          params.push(normalizeTurkishParam(strippedDotTerm));
          variantClauses.push(
            `${getTurkishSearchSnippet("REPLACE(REPLACE(COALESCE(p.author, '') || ' ' || COALESCE(p.sector_data->>'author', ''), '.', ''), ' ', '')", dotIdx)}`
          );
        }

        return `(${variantClauses.join(' OR ')})`;
      };

      const andClause = searchTerms.map(t => buildTermPredicate(t)).join(' AND ');

      // For multi-word queries, also allow candidate rows matching any >=4-char alphabetic token in author fields,
      // then run the exact progressive AND + smart author matcher in JS below.
      const authorCandidateTerms = searchTerms.length >= 2
        ? searchTerms
            .map(t => t.replace(/[,;:!?.]+$/g, ''))
            .filter(t => t.length >= 4 && /^[a-zA-ZçğıöşüÇĞİÖŞÜ'’]+$/.test(t))
        : [];

      if (authorCandidateTerms.length > 0) {
        const authorOrParts: string[] = [];
        for (const aTerm of authorCandidateTerms) {
          for (const tv of expandAuthorQueryTerms(aTerm)) {
            const pIdx = params.length + 1;
            params.push(normalizeTurkishParam(tv));
            authorOrParts.push(
              `${getTurkishSearchSnippet("COALESCE(p.author, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'author', '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(p.sector_data->>'writer', '')", pIdx)}`
            );
          }
        }
        query += ` AND ((${andClause}) OR (${authorOrParts.join(' OR ')}))`;
      } else {
        query += ` AND (${andClause})`;
      }
    }

    query += ` ORDER BY COALESCE(p.updated_at, p.created_at) DESC, p.id DESC`;

    const rawLimit = req.query.limit ? Number(req.query.limit) : null;
    const rawOffset = req.query.offset ? Number(req.query.offset) : 0;
    const requestedLimit = rawLimit && !isNaN(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 5000) : null;
    const safeOffset = !isNaN(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
    const effectiveLimit = requestedLimit
      ? (search ? Math.min(Math.max(requestedLimit * 4, 500), 5000) : requestedLimit)
      : 5000;

    params.push(effectiveLimit);
    query += ` LIMIT $${params.length}`;
    if (safeOffset > 0 && !search) {
      params.push(safeOffset);
      query += ` OFFSET $${params.length}`;
    }

    const productsRes = await pool.query(query, params);
    let rows = productsRes.rows;
    if (search && search.trim()) {
      rows = rows.filter((p: any) => matchProductSearch(p, search));
      if (requestedLimit) {
        rows = rows.slice(safeOffset, safeOffset + requestedLimit);
      } else if (safeOffset > 0) {
        rows = rows.slice(safeOffset);
      }
    }

    // Attach compact bin/shelf location summaries for warehouse-eligible (ShopLP/BookLP) stores
    if (rows.length > 0) {
      try {
        const eligibility = await isWarehouseEligibleStore(pool, storeIdNum);
        if (eligibility.eligible) {
          const prodIds = rows.map((r: any) => Number(r.id)).filter((id: number) => !isNaN(id));
          if (prodIds.length > 0) {
            const [locStocksRes, branchSettingsRes] = await Promise.all([
              pool.query(
                `SELECT pls.product_id, pls.location_id, pls.quantity, pls.reserved_quantity,
                        sl.name AS location_name, sl.code, sl.full_code, sl.full_path, sl.system_role
                 FROM product_location_stocks pls
                 JOIN storage_locations sl ON sl.id = pls.location_id
                 WHERE pls.product_id = ANY($1::int[]) AND (pls.quantity > 0 OR pls.reserved_quantity > 0)
                 ORDER BY (sl.system_role = 'STANDARD') DESC, sl.sort_order ASC, pls.quantity DESC`,
                [prodIds]
              ),
              pool.query(
                `SELECT pbs.product_id, pbs.store_id, pbs.default_location_id,
                        dl.full_path AS default_location_path, dl.full_code AS default_location_code
                 FROM product_branch_settings pbs
                 LEFT JOIN storage_locations dl ON dl.id = pbs.default_location_id
                 WHERE pbs.product_id = ANY($1::int[]) AND pbs.default_location_id IS NOT NULL`,
                [prodIds]
              )
            ]);

            const locMap = new Map<number, any[]>();
            for (const ls of locStocksRes.rows) {
              const pid = Number(ls.product_id);
              if (!locMap.has(pid)) locMap.set(pid, []);
              locMap.get(pid)!.push({
                location_id: Number(ls.location_id),
                name: ls.location_name,
                code: ls.code,
                full_code: ls.full_code,
                full_path: ls.full_path,
                system_role: ls.system_role,
                quantity: Number(ls.quantity || 0),
                reserved_quantity: Number(ls.reserved_quantity || 0)
              });
            }

            const defMap = new Map<string, any>();
            for (const bs of branchSettingsRes.rows) {
              defMap.set(`${bs.product_id}_${bs.store_id}`, bs);
            }

            rows = rows.map((r: any) => {
              const pid = Number(r.id);
              const defSetting = defMap.get(`${pid}_${r.store_id}`);
              return {
                ...r,
                location_summary: locMap.get(pid) || [],
                default_location_id: defSetting?.default_location_id ? Number(defSetting.default_location_id) : null,
                default_location_path: defSetting?.default_location_path || null,
                default_location_code: defSetting?.default_location_code || null
              };
            });
          }
        }
      } catch (locErr: any) {
        console.warn("[Products GET] Location enrichment skipped:", locErr?.message);
      }
    }

    const normalizedRows = Array.isArray(rows)
      ? rows.map((r: any) => {
          try {
            return normalizeProductMedia(r, r?.store_id ?? storeIdNum);
          } catch (mediaErr: any) {
            console.warn("[Products GET] normalizeProductMedia fallback for product", r?.id, mediaErr?.message);
            return r;
          }
        })
      : [];

    res.json(normalizedRows);
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /products
router.post("/", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const { 
    barcode, product_code, sku, name, price, currency, cost_price, cost_currency, description, 
    stock_quantity, min_stock_level, unit, category, sub_category, 
    category_2, sub_category_2, has_variants, variants,
    brand, author, color, warranty_months, warranty_type, origin_country, material,
    labels, image_url, images, is_web_sale, is_bestseller, product_type, 
    price_2, price_2_currency, tax_rate, volume_ml, allergens, calories, prep_time_min, portion_size,
    marketplace_data, sector_data
  } = req.body;
  
  if (!name) return res.status(400).json({ error: "Missing fields: name" });

  let parsedVariants: any[] = [];
  if (variants) {
    try {
      parsedVariants = Array.isArray(variants) ? variants : (typeof variants === 'string' ? JSON.parse(variants || '[]') : []);
    } catch (e) {
      parsedVariants = [];
    }
  }

  let parsedImages: string[] = [];
  if (images) {
    try {
      const rawImgs = Array.isArray(images) ? images : (typeof images === 'string' ? JSON.parse(images || '[]') : []);
      if (Array.isArray(rawImgs)) {
        rawImgs.forEach((img: any) => {
          const s = String(img || '').trim();
          if (s && !parsedImages.includes(s)) parsedImages.push(s);
        });
      }
    } catch (e) {
      if (typeof images === 'string' && images.trim()) {
        images.split(/[\n\r;|,]+/).map(x => x.trim()).filter(Boolean).forEach(x => {
          if (!parsedImages.includes(x)) parsedImages.push(x);
        });
      }
    }
  }
  const cleanMainImage = String(image_url || '').trim() || (parsedImages.length > 0 ? parsedImages[0] : '');
  if (cleanMainImage && !parsedImages.includes(cleanMainImage)) {
    parsedImages.unshift(cleanMainImage);
  }

  const hasVariantsVal = has_variants === true || has_variants === 'true' || has_variants === 'on' || (Array.isArray(parsedVariants) && parsedVariants.length > 0);

  let finalPrice = parseFloat(String(price || '').replace(',', '.'));
  const variantPrices = parsedVariants
    .map((v: any) => parseFloat(String(v.price || '').replace(',', '.')))
    .filter((p: number) => !isNaN(p) && p > 0);

  if (isNaN(finalPrice) || finalPrice <= 0) {
    if (variantPrices.length > 0) {
      finalPrice = Math.min(...variantPrices);
    } else if (hasVariantsVal) {
      finalPrice = 0;
    } else {
      return res.status(400).json({ error: "Missing fields: price" });
    }
  }
  
  let finalBarcode = barcode ? String(barcode).trim() : '';
  if (!finalBarcode) {
    finalBarcode = 'GEN-' + Date.now().toString() + Math.floor(Math.random() * 1000).toString();
  }

  try {
    const existing = await pool.query("SELECT id FROM products WHERE store_id = $1 AND barcode = $2", [storeId, finalBarcode]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "Bu barkod ile ürün oluşturuldu!" });
    }

    const canAdd = await checkProductLimit(storeId);
    if (!canAdd) {
      return res.status(400).json({ error: "Ürün limitine ulaşıldı. Lütfen planınızı yükseltin." });
    }

    const storeRes = await pool.query(
      "SELECT default_tax_rate, store_type, bookstore_module_enabled, page_layout_settings, branding FROM stores WHERE id = $1",
      [storeId]
    );
    const stRow = storeRes.rows[0] || {};
    const stBranding = typeof stRow.branding === 'string' ? JSON.parse(stRow.branding || '{}') : (stRow.branding || {});
    const configuredDefaultTax =
      stBranding?.default_tax_rate !== undefined &&
      stBranding?.default_tax_rate !== null &&
      String(stBranding.default_tax_rate).trim() !== '' &&
      !isNaN(Number(stBranding.default_tax_rate))
        ? Number(stBranding.default_tax_rate)
        : stRow?.default_tax_rate !== undefined &&
          stRow?.default_tax_rate !== null &&
          !isNaN(Number(stRow.default_tax_rate))
        ? Number(stRow.default_tax_rate)
        : 20;
    const matchedCatTaxRule = Array.isArray(stBranding?.category_tax_rules)
      ? stBranding.category_tax_rules.find(
          (r: any) =>
            r &&
            String(r.category || '').trim().toLocaleLowerCase('tr-TR') ===
              String(category || '').trim().toLocaleLowerCase('tr-TR') &&
            r.taxRate !== undefined &&
            !isNaN(Number(r.taxRate))
        )
      : null;
    const defaultTaxRate = matchedCatTaxRule ? Number(matchedCatTaxRule.taxRate) : configuredDefaultTax;
    const stPageLayout = typeof stRow.page_layout_settings === 'string' ? JSON.parse(stRow.page_layout_settings || '{}') : (stRow.page_layout_settings || {});
    const isBookstoreCreate = Boolean(
      stRow.bookstore_module_enabled === true ||
      stRow.store_type === 'bookstore' ||
      stBranding?.bookstore_module_enabled === true ||
      stBranding?.store_concept === 'bookstore' ||
      stPageLayout?.store_concept === 'bookstore' ||
      stPageLayout?.sector === 'bookstore' ||
      stPageLayout?.active_preset === 'bookstore_netflix' ||
      stBranding?.page_layout_settings?.store_concept === 'bookstore' ||
      stBranding?.page_layout_settings?.sector === 'bookstore' ||
      stBranding?.page_layout_settings?.active_preset === 'bookstore_netflix'
    );

    const parsedSectorData = typeof sector_data === 'object' && sector_data !== null
      ? { ...sector_data }
      : (typeof sector_data === 'string' ? JSON.parse(sector_data || '{}') : {});

    let finalPostAuthor = author ? String(author).trim() : '';
    if (isBookstoreCreate) {
      if (!finalPostAuthor && parsedSectorData?.author) {
        finalPostAuthor = String(parsedSectorData.author).trim();
      } else if (finalPostAuthor && parsedSectorData && typeof parsedSectorData === 'object') {
        parsedSectorData.author = finalPostAuthor;
      }
    }

    const isWebSaleVal = is_web_sale === true || is_web_sale === 'true' || is_web_sale === 'on';
    const isBestsellerVal = is_bestseller === true || is_bestseller === 'true' || is_bestseller === 'on';
    const variantsVal = JSON.stringify(parsedVariants);
    const imagesVal = JSON.stringify(parsedImages);
    const allergensVal = JSON.stringify(Array.isArray(allergens) ? allergens : (typeof allergens === 'string' ? JSON.parse(allergens || '[]') : []));
    const parsedMpCreate: any = typeof marketplace_data === 'object' && marketplace_data !== null
      ? { ...marketplace_data }
      : (typeof marketplace_data === 'string' ? JSON.parse(marketplace_data || '{}') : {});
    const finalCreateColor = color !== undefined ? String(color || '').trim() : String(parsedMpCreate?.attributes?.Renk || parsedMpCreate?.attributes?.color || '').trim();
    const finalCreateWarrantyMonths = warranty_months !== undefined && String(warranty_months).trim() !== ''
      ? String(warranty_months).trim()
      : String(parsedMpCreate?.attributes?.GarantiSuresi || parsedMpCreate?.attributes?.warranty_months || '24').trim();
    const finalCreateWarrantyType = warranty_type !== undefined && String(warranty_type).trim() !== ''
      ? String(warranty_type).trim()
      : String(parsedMpCreate?.attributes?.GarantiTipi || parsedMpCreate?.attributes?.warranty_type || 'Resmi Distribütör Garantili').trim();
    const finalCreateOrigin = origin_country !== undefined && String(origin_country).trim() !== ''
      ? String(origin_country).trim()
      : String(parsedMpCreate?.attributes?.Mensei || parsedMpCreate?.attributes?.origin_country || 'TR').trim();
    const finalCreateMaterial = material !== undefined ? String(material || '').trim() : String(parsedMpCreate?.attributes?.Materyal || parsedMpCreate?.attributes?.material || '').trim();

    if (!parsedMpCreate.attributes || typeof parsedMpCreate.attributes !== 'object') {
      parsedMpCreate.attributes = {};
    }
    if (brand) parsedMpCreate.attributes.Marka = String(brand).trim();
    if (finalCreateColor) parsedMpCreate.attributes.Renk = finalCreateColor;
    if (finalCreateWarrantyMonths) parsedMpCreate.attributes.GarantiSuresi = finalCreateWarrantyMonths;
    if (finalCreateWarrantyType) parsedMpCreate.attributes.GarantiTipi = finalCreateWarrantyType;
    if (finalCreateOrigin) parsedMpCreate.attributes.Mensei = finalCreateOrigin;
    if (finalCreateMaterial) parsedMpCreate.attributes.Materyal = finalCreateMaterial;

    const marketplaceDataVal = JSON.stringify(parsedMpCreate);
    const sectorDataVal = JSON.stringify(parsedSectorData);
    const finalProductCode = (product_code || sku || '').trim() || null;

    const result = await pool.query(`
      INSERT INTO products (
        store_id, barcode, product_code, sku, name, price, currency, cost_price, cost_currency, description, 
        stock_quantity, min_stock_level, unit, category, sub_category, category_2, sub_category_2,
        has_variants, variants, brand, author, labels, image_url, images, is_web_sale, is_bestseller, 
        product_type, price_2, price_2_currency, tax_rate, shipping_profile_id, volume_ml, is_sellable,
        allergens, calories, prep_time_min, portion_size, marketplace_data, sector_data,
        color, warranty_months, warranty_type, origin_country, material, updated_at
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19::jsonb, $20, $21, $22, $23, $24::jsonb, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34::jsonb, $35, $36, $37, $38::jsonb, $39::jsonb, $40, $41, $42, $43, $44, CURRENT_TIMESTAMP)
      RETURNING *
    `, [
      storeId, finalBarcode, finalProductCode, finalProductCode, name, finalPrice, currency || 'TRY',  
      parseFloat(cost_price) || 0, cost_currency || 'TRY', description || '', 
      parseFloat(stock_quantity) || 0, parseFloat(min_stock_level) || 5, unit || 'Adet', 
      category || '', sub_category || '', category_2 || '', sub_category_2 || '',
      hasVariantsVal, variantsVal, brand || '', finalPostAuthor, 
      JSON.stringify(labels || []), cleanMainImage, imagesVal,
      isWebSaleVal,
      isBestsellerVal,
      product_type || 'product',
      parseFloat(price_2) || 0,
      price_2_currency || 'TRY',
      (tax_rate !== undefined && tax_rate !== null && tax_rate !== "") ? parseFloat(tax_rate) : defaultTaxRate,
      req.body.shipping_profile_id || null,
      parseFloat(volume_ml) || 0,
      req.body.is_sellable !== undefined ? req.body.is_sellable : true,
      allergensVal,
      parseFloat(calories) || 0,
      parseFloat(prep_time_min) || 0,
      portion_size || '',
      marketplaceDataVal,
      sectorDataVal,
      finalCreateColor,
      finalCreateWarrantyMonths,
      finalCreateWarrantyType,
      finalCreateOrigin,
      finalCreateMaterial
    ]);

    const linkedInvoiceItemId = req.body._purchaseInvoiceItemId || req.body.purchase_invoice_item_id;
    if (result.rows[0]?.id) {
      const createdProdId = result.rows[0].id;
      let handledAsInvoiceMovement = false;

      if (linkedInvoiceItemId) {
        try {
          const piiRes = await pool.query(
            `SELECT pii.*, pi.invoice_number, pi.document_number, pi.invoice_date, pi.is_expense, pi.tax_number as supplier_vkn, pi.currency as inv_currency, pi.supplier_name, pi.store_id as inv_store_id
             FROM purchase_invoice_items pii
             JOIN purchase_invoices pi ON pii.purchase_invoice_id = pi.id
             WHERE pii.id = $1
               AND (
                 pi.store_id = $2
                 OR pi.store_id IN (
                   SELECT id FROM stores WHERE id = $2 OR parent_id = $2 OR id = (SELECT parent_id FROM stores WHERE id = $2)
                 )
               )`,
            [linkedInvoiceItemId, storeId]
          );
          if (piiRes.rows.length > 0) {
            const pii = piiRes.rows[0];
            const oldProdId = pii.product_id ? Number(pii.product_id) : null;
            const invNum = pii.document_number || pii.invoice_number || String(pii.purchase_invoice_id);
            const itemQty = pii.system_quantity != null ? Number(pii.system_quantity) : Number(pii.quantity || parseFloat(stock_quantity) || 1);
            const itemUnitPrice = Number(pii.unit_price) || parseFloat(cost_price) || 0;

            if (oldProdId && oldProdId !== createdProdId) {
              await transferAndCleanupInvoiceGeneratedProduct(pool, storeId, {
                oldProductId: oldProdId,
                newProductId: createdProdId,
                invoiceId: Number(pii.purchase_invoice_id),
                invoiceItemId: Number(linkedInvoiceItemId),
                invNum,
                itemQty,
                unitPrice: itemUnitPrice,
                supplierVkn: pii.supplier_vkn,
                itemProductName: pii.product_name
              });
            }

            await pool.query(
              `UPDATE purchase_invoice_items
               SET product_id = $1,
                   barcode = COALESCE($2, barcode),
                   product_code = COALESCE($3, product_code)
               WHERE id = $4`,
              [createdProdId, finalBarcode, finalProductCode, linkedInvoiceItemId]
            );

            if (!pii.is_expense && (parseFloat(stock_quantity) > 0 || itemQty > 0)) {
              const movQty = parseFloat(stock_quantity) > 0 ? parseFloat(stock_quantity) : itemQty;
              const existingInvMov = await pool.query(
                `SELECT 1 FROM stock_movements
                 WHERE product_id = $1 AND invoice_id = $2 AND (source = 'purchase_invoice' OR invoice_type = 'purchase')
                 LIMIT 1`,
                [createdProdId, pii.purchase_invoice_id]
              );
              if (existingInvMov.rows.length === 0) {
                await pool.query(
                  `INSERT INTO stock_movements
                   (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, created_at, invoice_id, invoice_type, invoice_number)
                   VALUES ($1, $2, 'in', $3, 'purchase_invoice', $4, $5, $6, $7, COALESCE($8::timestamp, CURRENT_TIMESTAMP), $9, 'purchase', $10)`,
                  [
                    storeId,
                    createdProdId,
                    movQty,
                    `Alış Faturası: ${invNum}`,
                    itemUnitPrice,
                    pii.supplier_name || 'Tedarikçi',
                    pii.inv_currency || cost_currency || currency || 'TRY',
                    pii.invoice_date || null,
                    pii.purchase_invoice_id,
                    invNum
                  ]
                );
              }
              handledAsInvoiceMovement = true;
            }

            if (pii.supplier_vkn && pii.product_name) {
              await saveSupplierMapping(pool, storeId, pii.supplier_vkn, pii.product_name, createdProdId, finalProductCode);
            }
          }
        } catch (invLinkErr) {
          console.error("Failed to link purchase invoice item on product creation:", invLinkErr);
        }
      }

      const createLabelsStr = JSON.stringify(labels || []);
      const isInvoiceOriginCreate =
        createLabelsStr.includes("yeni_fatura_urunu") ||
        createLabelsStr.includes("fatura_kalem_revizyon");
      if (!handledAsInvoiceMovement && !isInvoiceOriginCreate && parseFloat(stock_quantity) > 0) {
        try {
          const parsedCostVal = parseFloat(cost_price) || 0;
          const initUnitPrice = parsedCostVal > 0 ? parsedCostVal : (finalPrice || 0);
          const initCurrency = parsedCostVal > 0 ? (cost_currency || currency || 'TRY') : (currency || 'TRY');
          await pool.query(`
            INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, currency, created_at)
            VALUES ($1, $2, 'in', $3, 'initial_stock', 'Dönem Başı Mal Mevcudu (Açılış Stok)', $4, $5, CURRENT_TIMESTAMP)
          `, [storeId, createdProdId, parseFloat(stock_quantity), initUnitPrice, initCurrency]);
        } catch (smErr) {
          console.error("Failed to log initial stock movement:", smErr);
        }
      }
    }

    if (req.body.sync_group && finalBarcode) {
      const storeResq = await pool.query("SELECT parent_id FROM stores WHERE id = $1", [storeId]);
      const parentId = storeResq.rows[0]?.parent_id || storeId;

      const allStoresRes = await pool.query("SELECT id FROM stores WHERE id = $1 OR parent_id = $1", [parentId]);
      const branchIds = allStoresRes.rows.map(r => r.id);

      for (const bId of branchIds) {
        if (bId === storeId) continue;

        const existsRes = await pool.query("SELECT id FROM products WHERE store_id = $1 AND barcode = $2", [bId, finalBarcode]);
        
        if (existsRes.rows.length === 0) {
          await pool.query(`
            INSERT INTO products (store_id, barcode, name, price, currency, description, unit, category, sub_category, brand, author, image_url, images, labels, product_type, tax_rate, stock_quantity, is_web_sale, is_sellable, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14, $15, $16, 0, false, $17, CURRENT_TIMESTAMP)
          `, [
            bId, finalBarcode, name, parseFloat(price), currency || 'TRY', 
            description || '', unit || 'Adet', category || '', 
            sub_category || '', brand || '', author || '', 
            cleanMainImage, imagesVal, JSON.stringify(labels || []), product_type || 'product', 
            (tax_rate !== undefined && tax_rate !== null && tax_rate !== "") ? parseFloat(tax_rate) : defaultTaxRate,
            req.body.is_sellable !== undefined ? req.body.is_sellable : true
          ]);
        }
      }
    }

    try {
      const { invalidateStorePublicCache } = await import("../public.js");
      await invalidateStorePublicCache(storeId);
    } catch {}

    res.json(result.rows[0]);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Bulk Update Price
router.put("/bulk-update-price", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId) : req.user.store_id;
  if (!storeId) return res.status(400).json({ error: "Store ID required" });

  const { target, category, type, value, direction, rounding } = req.body;

  if (!value || isNaN(value) || value <= 0) {
    return res.status(400).json({ error: "Geçerli bir değer giriniz." });
  }

  let priceCalc = "price";
  const val = Number(value);

  if (type === 'amount') {
    if (direction === 'increase') priceCalc = `price + ${val}`;
    else priceCalc = `GREATEST(price - ${val}, 0)`;
  } else if (type === 'percentage') {
    const multiplier = direction === 'increase' ? (1 + val / 100) : (1 - val / 100);
    priceCalc = `price * ${multiplier}`;
  }

  if (rounding === 'round') {
    priceCalc = `ROUND(CAST(${priceCalc} AS numeric), 0)`;
  } else if (rounding === 'ceil') {
    priceCalc = `CEIL(${priceCalc})`;
  } else if (rounding === 'floor') {
    priceCalc = `FLOOR(${priceCalc})`;
  } else {
    priceCalc = `ROUND(CAST(${priceCalc} AS numeric), 2)`;
  }

  try {
    let query = `
      UPDATE products p 
      SET price = ${priceCalc}, 
          price_2 = ${priceCalc} / (1 + COALESCE(p.tax_rate, s.default_tax_rate, 20) / 100.0), 
          price_2_currency = p.currency, 
          updated_at = CURRENT_TIMESTAMP 
      FROM stores s 
      WHERE p.store_id = s.id AND p.store_id = $1`;
    const params: any[] = [storeId];

    if (target === 'category' && category) {
      query += ` AND LOWER(TRIM(category)) = LOWER(TRIM($2))`;
      params.push(category);
    }

    const result = await pool.query(query, params);
    
    await logAction(
      storeId, 
      req.user.id, 
      "bulk_price_update", 
      "product", 
      null, 
      `Toplu fiyat güncelleme: \${target === 'all' ? 'Tüm ürünler' : category + ' kategorisi'}, \${direction === 'increase' ? 'Artış' : 'Azalış'}, \${type === 'percentage' ? '%' + value : value + ' ₺'}, Yuvarlama: \${rounding}`,
      { target, category, type, value, direction, rounding },
      { count: result.rowCount }
    );

    import("../../src/services/cronJobs.js").then(({ syncMarketplacePricesOnRateChange }) => {
      syncMarketplacePricesOnRateChange(Number(storeId)).catch(() => {});
    }).catch(() => {});

    res.json({ success: true, count: result.rowCount });
  } catch (e: any) {
    console.error("Bulk price update error:", e);
    res.status(500).json({ error: e.message });
  }
});

// Bulk Update Tax
router.put("/bulk-update-tax", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId) : req.user.store_id;
  if (!storeId) return res.status(400).json({ error: "Store ID required" });

  const { category, taxRate, includeBranches } = req.body;
  if (!category || taxRate === undefined) {
    return res.status(400).json({ error: "Category and taxRate are required" });
  }

  try {
    let storeIds = [storeId];
    if (includeBranches) {
      const branchesRes = await pool.query("SELECT id FROM stores WHERE parent_id = $1", [storeId]);
      storeIds = [storeId, ...branchesRes.rows.map(r => r.id)];
    }

    const result = await pool.query(
      "UPDATE products SET tax_rate = $1, updated_at = CURRENT_TIMESTAMP WHERE store_id = ANY($2) AND LOWER(TRIM(category)) = LOWER(TRIM($3))",
      [taxRate, storeIds, category]
    );

    await logAction(
      storeId, 
      req.user.id, 
      "bulk_tax_update", 
      "product", 
      null, 
      `Toplu KDV güncelleme: \${category} kategorisi, Yeni KDV: %\${taxRate}, Etkilenen Ürün: \${result.rowCount}`,
      { category, taxRate, affectedRows: result.rowCount },
      { category, newTaxRate: taxRate, count: result.rowCount }
    );

    res.json({ success: true, count: result.rowCount });
  } catch (e: any) {
    console.error("Bulk tax update error:", e);
    res.status(500).json({ error: e.message });
  }
});

// Bulk Recalculate Price 2
router.put("/bulk-recalculate-price2", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId) : req.user.store_id;
  if (!storeId) return res.status(400).json({ error: "Store ID required" });

  try {
    const result = await pool.query(
      `UPDATE products p 
       SET price_2 = p.price / (1 + COALESCE(p.tax_rate, s.default_tax_rate, 20) / 100.0), 
           price_2_currency = p.currency, 
           updated_at = CURRENT_TIMESTAMP 
       FROM stores s 
       WHERE p.store_id = s.id AND p.store_id = $1`,
      [storeId]
    );

    await logAction(
      storeId, 
      req.user.id, 
      "bulk_price2_recalculate", 
      "product", 
      null, 
      `Tüm ürünlerin 2. fiyatları (KDV Hariç) KDV oranlarına göre yeniden hesaplandı.`,
      { affectedRows: result.rowCount },
      { count: result.rowCount }
    );

    res.json({ success: true, count: result.rowCount });
  } catch (e: any) {
    console.error("Bulk price2 recalculate error:", e);
    res.status(500).json({ error: e.message });
  }
});

import { getEanEnrichmentCandidates, applyEanEnrichment } from "./eanEnrichmentService";

// GET /products/duplicate-candidates
router.get("/duplicate-candidates", async (req: any, res) => {
  const requestedId = req.query.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const candidates = await getDuplicateCandidatesForStore(storeId);
    res.json({ candidates });
  } catch (error: any) {
    console.error("Duplicate candidates error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/merge
router.post("/merge", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const { sourceId, targetId } = req.body;
  if (!sourceId || !targetId) {
    return res.status(400).json({ error: "sourceId ve targetId zorunludur." });
  }

  try {
    const result = await mergeProducts(pool, Number(sourceId), Number(targetId), storeId);
    await logAction(
      storeId,
      req.user.id,
      "merge_products",
      "product",
      Number(targetId),
      `Ürün birleştirildi: #${sourceId} silindi, #${targetId} (${result.targetName}) ile birleştirildi.`,
      { sourceId, targetId, result }
    );
    res.json(result);
  } catch (error: any) {
    console.error("Product merge error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/auto-merge-duplicates
router.post("/auto-merge-duplicates", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const candidates = await getDuplicateCandidatesForStore(storeId);
    const highConfidence = candidates.filter((c: any) => c.confidence >= 90);
    const mergedResults: any[] = [];
    const mergedIds = new Set<number>();

    for (const item of highConfidence) {
      if (mergedIds.has(item.source.id) || mergedIds.has(item.target.id)) {
        continue;
      }
      try {
        const resMerge = await mergeProducts(pool, item.source.id, item.target.id, storeId);
        mergedIds.add(item.source.id);
        mergedResults.push({
          sourceId: item.source.id,
          sourceName: item.source.name,
          sourceBarcode: item.source.barcode,
          targetId: item.target.id,
          targetName: item.target.name,
          targetBarcode: item.target.barcode,
          reason: item.reason
        });
      } catch (e: any) {
        console.warn(`Could not merge ${item.source.id} into ${item.target.id}:`, e.message);
      }
    }

    if (mergedResults.length > 0) {
      await logAction(
        storeId,
        req.user.id,
        "auto_merge_duplicates",
        "product",
        null,
        `Otomatik ${mergedResults.length} adet mükerrer ürün birleştirildi.`,
        { count: mergedResults.length, mergedResults }
      );
    }

    res.json({
      success: true,
      mergedCount: mergedResults.length,
      mergedResults
    });
  } catch (error: any) {
    console.error("Auto merge error:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /products/ean-enrichment-candidates
router.get("/ean-enrichment-candidates", async (req: any, res) => {
  const requestedId = req.query.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const candidates = await getEanEnrichmentCandidates(storeId);
    res.json({
      success: true,
      count: candidates.length,
      candidates
    });
  } catch (error: any) {
    console.error("EAN enrichment candidates error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/apply-ean-enrichment
router.post("/apply-ean-enrichment", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const { productId, newEan } = req.body;
  if (!productId || !newEan) {
    return res.status(400).json({ error: "productId ve newEan parametreleri zorunludur." });
  }

  try {
    const result = await applyEanEnrichment(storeId, Number(productId), String(newEan), req.user?.id);
    res.json(result);
  } catch (error: any) {
    console.error("Apply EAN enrichment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/auto-apply-ean-enrichment
router.post("/auto-apply-ean-enrichment", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const candidates = await getEanEnrichmentCandidates(storeId);
    const highConfidence = candidates.filter(c => c.confidence >= 95);
    const appliedResults: any[] = [];

    for (const item of highConfidence) {
      try {
        const result = await applyEanEnrichment(storeId, item.id, item.suggestedEan, req.user?.id);
        appliedResults.push({
          productId: item.id,
          productName: item.name,
          oldBarcode: item.currentBarcode,
          newEan: item.suggestedEan,
          result
        });
      } catch (err: any) {
        console.warn(`[Auto EAN Apply] Skip item #${item.id}:`, err.message);
      }
    }

    res.json({
      success: true,
      appliedCount: appliedResults.length,
      appliedResults
    });
  } catch (error: any) {
    console.error("Auto apply EAN error:", error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /products/:id
router.put("/:id", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const { id } = req.params;
  const { 
    barcode, product_code, sku, name, price, currency, cost_price, cost_currency, description, 
    stock_quantity, min_stock_level, unit, category, sub_category, 
    category_2, sub_category_2, has_variants, variants,
    brand, author, color, warranty_months, warranty_type, origin_country, material,
    labels, image_url, images, is_web_sale, is_bestseller, product_type, 
    price_2, price_2_currency, tax_rate, shipping_profile_id, sync_group, volume_ml, is_sellable,
    allergens, calories, prep_time_min, portion_size, marketplace_data, sector_data
  } = req.body;

  try {
    const existingProductRes = await pool.query("SELECT * FROM products WHERE id = $1 AND store_id = $2", [id, storeId]);
    if (existingProductRes.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    const existing = existingProductRes.rows[0];
    const oldStock = parseFloat(existing.stock_quantity || '0');
    let existingLabels = existing.labels || [];
    let existingIsSellable = existing.is_sellable;
    if (existingIsSellable === undefined || existingIsSellable === null) existingIsSellable = true;
    let existingIsBestseller = existing.is_bestseller || false;

    if (!Array.isArray(existingLabels)) existingLabels = [];
    
    let updatedLabels = labels !== undefined ? labels : existingLabels;
    if (Array.isArray(updatedLabels)) {
       updatedLabels = updatedLabels.filter((l: string) => l !== "yeni_fatura_urunu");
    }

    const finalIsSellable = is_sellable !== undefined ? is_sellable : existingIsSellable;
    const finalIsWebSale = is_web_sale !== undefined ? (is_web_sale === true || is_web_sale === 'true' || is_web_sale === 'on') : (existing.is_web_sale !== false);
    const finalIsBestseller = is_bestseller !== undefined ? (is_bestseller === true || is_bestseller === 'true' || is_bestseller === 'on') : existingIsBestseller;
    let parsedVariants: any[] = [];
    const hasExplicitFalseVariantFlag = has_variants === false || has_variants === 'false' || has_variants === 'off';
    if (variants !== undefined) {
      try {
        parsedVariants = Array.isArray(variants) ? variants : (typeof variants === 'string' ? JSON.parse(variants || '[]') : []);
        if (!Array.isArray(parsedVariants)) parsedVariants = [];
      } catch (e) {
        parsedVariants = [];
      }
      if (hasExplicitFalseVariantFlag) {
        parsedVariants = [];
      }
    } else if (hasExplicitFalseVariantFlag) {
      parsedVariants = [];
    } else {
      // Partial update (e.g., inline price/stock/badge update) omitting variants: preserve existing variants
      if (Array.isArray(existing.variants)) {
        parsedVariants = existing.variants;
      } else if (typeof existing.variants === 'string') {
        try { parsedVariants = JSON.parse(existing.variants || '[]'); } catch { parsedVariants = []; }
        if (!Array.isArray(parsedVariants)) parsedVariants = [];
      }
    }
    const finalHasVariants = !hasExplicitFalseVariantFlag && Array.isArray(parsedVariants) && parsedVariants.length > 0;
    const finalVariants = JSON.stringify(finalHasVariants ? parsedVariants : []);

    let parsedImages: string[] = [];
    if (images !== undefined) {
      try {
        const rawImgs = Array.isArray(images) ? images : (typeof images === 'string' ? JSON.parse(images || '[]') : []);
        if (Array.isArray(rawImgs)) {
          rawImgs.forEach((img: any) => {
            const s = String(img || '').trim();
            if (s && !parsedImages.includes(s)) parsedImages.push(s);
          });
        }
      } catch (e) {
        if (typeof images === 'string' && images.trim()) {
          images.split(/[\n\r;|,]+/).map(x => x.trim()).filter(Boolean).forEach(x => {
            if (!parsedImages.includes(x)) parsedImages.push(x);
          });
        }
      }
    } else if (Array.isArray(existingProductRes.rows[0]?.images)) {
      parsedImages = [...existingProductRes.rows[0].images];
    } else if (typeof existingProductRes.rows[0]?.images === 'string') {
      try { parsedImages = JSON.parse(existingProductRes.rows[0].images); } catch { parsedImages = []; }
    }

    const cleanMainImage = image_url !== undefined
      ? (String(image_url || '').trim() || (parsedImages.length > 0 ? parsedImages[0] : ''))
      : (existingProductRes.rows[0]?.image_url || (parsedImages.length > 0 ? parsedImages[0] : ''));
    if (cleanMainImage && !parsedImages.includes(cleanMainImage)) {
      parsedImages.unshift(cleanMainImage);
    }
    const finalImagesVal = JSON.stringify(parsedImages);

    let finalPrice = parseFloat(String(price || '').replace(',', '.'));
    const variantPrices = parsedVariants
      .map((v: any) => parseFloat(String(v.price || '').replace(',', '.')))
      .filter((p: number) => !isNaN(p) && p > 0);

    if (isNaN(finalPrice) || finalPrice <= 0) {
      if (variantPrices.length > 0) {
        finalPrice = Math.min(...variantPrices);
      } else if (finalHasVariants) {
        finalPrice = 0;
      } else {
        finalPrice = parseFloat(existingProductRes.rows[0]?.price || '0');
      }
    }

    const finalAllergens = allergens !== undefined ? JSON.stringify(Array.isArray(allergens) ? allergens : (typeof allergens === 'string' ? JSON.parse(allergens || '[]') : [])) : JSON.stringify(existingProductRes.rows[0]?.allergens || []);
    const finalProductCode = (product_code !== undefined ? product_code : (sku !== undefined ? sku : existingProductRes.rows[0]?.product_code)) || null;

    const existingMarketplaceData = existingProductRes.rows[0]?.marketplace_data || {};
    let parsedIncomingMp = marketplace_data !== undefined
      ? (typeof marketplace_data === 'object' && marketplace_data !== null ? marketplace_data : JSON.parse(marketplace_data || '{}'))
      : existingMarketplaceData;

    let finalMarketplaceData: any = { ...existingMarketplaceData };
    if (parsedIncomingMp && typeof parsedIncomingMp === 'object') {
      if ((parsedIncomingMp.categoryId !== undefined || parsedIncomingMp.attributes !== undefined) && !parsedIncomingMp.hepsiburada) {
        finalMarketplaceData = {
          ...finalMarketplaceData,
          ...(parsedIncomingMp.attributes !== undefined ? { attributes: parsedIncomingMp.attributes } : {}),
          hepsiburada: {
            ...(finalMarketplaceData.hepsiburada || {}),
            ...parsedIncomingMp
          }
        };
      } else {
        finalMarketplaceData = {
          ...finalMarketplaceData,
          ...parsedIncomingMp,
          hepsiburada: {
            ...(finalMarketplaceData.hepsiburada || {}),
            ...(parsedIncomingMp.hepsiburada || {})
          },
          ...(parsedIncomingMp.trendyol ? { trendyol: { ...(finalMarketplaceData.trendyol || {}), ...parsedIncomingMp.trendyol } } : {}),
          ...(parsedIncomingMp.n11 ? { n11: { ...(finalMarketplaceData.n11 || {}), ...parsedIncomingMp.n11 } } : {}),
          ...(parsedIncomingMp.amazon ? { amazon: { ...(finalMarketplaceData.amazon || {}), ...parsedIncomingMp.amazon } } : {}),
          ...(parsedIncomingMp.pazarama ? { pazarama: { ...(finalMarketplaceData.pazarama || {}), ...parsedIncomingMp.pazarama } } : {}),
        };
      }
    }

    const existingSectorData = existingProductRes.rows[0]?.sector_data || {};
    const finalSectorData = sector_data !== undefined
      ? (typeof sector_data === 'object' && sector_data !== null ? sector_data : JSON.parse(sector_data || '{}'))
      : existingSectorData;

    // Sector Isolation: Purge book-exclusive keys only if store is genuinely not a bookstore
    const storeRowRes = await pool.query(
      "SELECT store_type, bookstore_module_enabled, page_layout_settings, branding FROM stores WHERE id = $1",
      [storeId]
    );
    const storeRowData = storeRowRes.rows[0] || {};
    const storeBranding = storeRowData.branding || {};
    const parsedStoreBranding = typeof storeBranding === 'string' ? JSON.parse(storeBranding || '{}') : storeBranding;
    const storePageLayout = storeRowData.page_layout_settings || {};
    const parsedPageLayout = typeof storePageLayout === 'string' ? JSON.parse(storePageLayout || '{}') : storePageLayout;
    const isBookstoreStore = Boolean(
      storeRowData.bookstore_module_enabled === true ||
      storeRowData.store_type === 'bookstore' ||
      parsedStoreBranding?.store_concept === 'bookstore' ||
      parsedStoreBranding?.bookstore_module_enabled === true ||
      parsedPageLayout?.store_concept === 'bookstore' ||
      parsedPageLayout?.sector === 'bookstore' ||
      parsedPageLayout?.active_preset === 'bookstore_netflix' ||
      parsedStoreBranding?.page_layout_settings?.store_concept === 'bookstore' ||
      parsedStoreBranding?.page_layout_settings?.sector === 'bookstore' ||
      parsedStoreBranding?.page_layout_settings?.active_preset === 'bookstore_netflix'
    );

    if (!isBookstoreStore && finalSectorData && typeof finalSectorData === 'object') {
      delete finalSectorData.publisher;
      delete finalSectorData.author;
      delete finalSectorData.isbn;
      delete finalSectorData.translator;
      delete finalSectorData.edition;
      delete finalSectorData.edition_number;
      delete finalSectorData.cover_type;
      delete finalSectorData.paper_type;
      delete finalSectorData.publication_year;
      delete finalSectorData.publish_year;
      delete finalSectorData.featured_quote;
      delete finalSectorData.spot_quote;
      delete finalSectorData.quote;
      delete finalSectorData.spot;
      delete finalSectorData.awards;
      delete finalSectorData.award;
      delete finalSectorData.rating;
    }

    const rawBarcode = barcode ? String(barcode).trim() : (existing.barcode || 'GEN-' + Date.now().toString());

    const rawHbSku = cleanMpString(req.body.hepsiburada_sku);
    const existingHbSku = cleanMpString(finalMarketplaceData?.hepsiburada?.hepsiburadaSku || finalMarketplaceData?.hepsiburada?.hbSku || existing.hepsiburada_sku);
    const finalHbSku = req.body.hepsiburada_sku !== undefined ? rawHbSku : existingHbSku;

    const rawHbUrl = cleanMpString(req.body.hepsiburada_url);
    const existingHbUrl = cleanMpString(finalMarketplaceData?.hepsiburada?.productUrl || existing.hepsiburada_url);
    const finalHbUrl = req.body.hepsiburada_url !== undefined ? rawHbUrl : existingHbUrl;

    const rawAmzAsin = cleanMpString(req.body.amazon_asin);
    const existingAmzAsin = cleanMpString(finalMarketplaceData?.amazon?.asin || existing.amazon_asin);
    const finalAmzAsin = req.body.amazon_asin !== undefined ? rawAmzAsin : existingAmzAsin;

    const rawAmzSku = cleanMpString(req.body.amazon_sku);
    const existingAmzSku = cleanMpString(finalMarketplaceData?.amazon?.sku || existing.amazon_sku);
    const finalAmzSku = req.body.amazon_sku !== undefined ? rawAmzSku : existingAmzSku;

    const rawAmzUrl = cleanMpString(req.body.amazon_url);
    const existingAmzUrl = cleanMpString(finalMarketplaceData?.amazon?.productUrl || existing.amazon_url);
    const finalAmzUrl = req.body.amazon_url !== undefined ? rawAmzUrl : existingAmzUrl;

    const cleanValidAmzAsin = (finalAmzAsin && finalAmzAsin.length >= 9 && !finalAmzAsin.startsWith('http')) 
      ? finalAmzAsin.toUpperCase() 
      : null;
    const hasValidAmzAsin = Boolean(cleanValidAmzAsin);

    const isExplicitStockUpdate = req.body.is_explicit_stock_update === true || req.body.is_explicit_stock_update === 'true';
    const hasStockFieldInBody = stock_quantity !== undefined && stock_quantity !== null && String(stock_quantity).trim() !== '';
    const parsedBodyStock = hasStockFieldInBody ? (parseFloat(String(stock_quantity).replace(',', '.')) || 0) : oldStock;
    // Only overwrite stock_quantity when the operator explicitly edited stock (never silently overwrite from stale form values)
    const finalStockQuantity = hasStockFieldInBody && isExplicitStockUpdate
      ? parsedBodyStock
      : oldStock;

    // If sellable stock is zeroed out (<= 0), automatically mark marketplace listings inactive / manually unpublished so background crons never push positive stock
    const existingReservedStock = Number(existing?.reserved_stock || 0);
    const sellableAfterUpdate = computeSellableStock(finalStockQuantity, existingReservedStock);
    const isZeroStock = sellableAfterUpdate <= 0;
    if (isZeroStock) {
      if (!finalMarketplaceData.amazon) finalMarketplaceData.amazon = {};
      finalMarketplaceData.amazon.manuallyUnpublished = true;
      finalMarketplaceData.amazon.status = 'INACTIVE';
    }

    const finalIsHbActive = req.body.is_hepsiburada_active !== undefined 
      ? parseMpBool(req.body.is_hepsiburada_active) 
      : (Boolean(finalHbSku) && finalMarketplaceData?.hepsiburada?.status !== 'PENDING_APPROVAL' && Boolean(existingProductRes.rows[0]?.is_hepsiburada_active));

    const finalIsAmzActive = isZeroStock
      ? false
      : (req.body.is_amazon_active !== undefined 
          ? (parseMpBool(req.body.is_amazon_active) && hasValidAmzAsin) 
          : (hasValidAmzAsin && Boolean(existingProductRes.rows[0]?.is_amazon_active)));

    if (finalHbUrl && finalMarketplaceData?.hepsiburada) {
      finalMarketplaceData.hepsiburada.productUrl = finalHbUrl;
    }
    if (finalAmzUrl && finalMarketplaceData?.amazon) {
      finalMarketplaceData.amazon.productUrl = finalAmzUrl;
    }

    // Recalculate channel-specific marketplace prices whenever product price, currency, or category is saved
    if (finalPrice > 0) {
      try {
        const storeSettingsRes = await pool.query(
          "SELECT currency_rates, amazon_settings, hepsiburada_settings, n11_settings, trendyol_settings, pazarama_settings, branding FROM stores WHERE id = $1",
          [storeId]
        );
        const stRow = storeSettingsRes.rows[0] || {};
        let stBr: any = stRow.branding || {};
        if (typeof stBr === 'string') { try { stBr = JSON.parse(stBr); } catch (e) { stBr = {}; } }
        let stRates: any = stRow.currency_rates || {};
        if (typeof stRates === 'string') { try { stRates = JSON.parse(stRates); } catch (e) { stRates = {}; } }
        const effectiveRates = { ...(stBr?.currency_rates || {}), ...(stRates || {}) };

        let webPriceTry = finalPrice;
        const currUpper = String(currency || 'TRY').toUpperCase();
        if (currUpper === 'USD' && effectiveRates.USD) webPriceTry *= Number(effectiveRates.USD);
        else if (currUpper === 'EUR' && effectiveRates.EUR) webPriceTry *= Number(effectiveRates.EUR);
        else if (currUpper === 'GBP' && effectiveRates.GBP) webPriceTry *= Number(effectiveRates.GBP);

        const { N11Service } = await import("../../src/services/backend/n11Service.js");
        const channelConfigs: Array<{ key: string; settings: any }> = [
          { key: 'hepsiburada', settings: { ...(stBr?.hepsiburada_settings || {}), ...(stRow.hepsiburada_settings || {}) } },
          { key: 'amazon', settings: { ...(stBr?.amazon_settings || {}), ...(stRow.amazon_settings || {}) } },
          { key: 'n11', settings: { ...(stBr?.n11_settings || {}), ...(stRow.n11_settings || {}) } },
          { key: 'trendyol', settings: { ...(stBr?.trendyol_settings || {}), ...(stRow.trendyol_settings || {}) } },
          { key: 'pazarama', settings: { ...(stBr?.pazarama_settings || {}), ...(stRow.pazarama_settings || {}) } },
        ];

        for (const ch of channelConfigs) {
          const chPrice = N11Service.calculateMarketplacePrice(webPriceTry, category, sub_category, ch.settings);
          if (!finalMarketplaceData[ch.key]) finalMarketplaceData[ch.key] = {};
          if (!finalMarketplaceData[ch.key].attributes) finalMarketplaceData[ch.key].attributes = {};
          finalMarketplaceData[ch.key].attributes.price = String(chPrice);
          finalMarketplaceData[ch.key].price = chPrice;
        }
      } catch (calcErr) {
        // Non-blocking fallback
      }
    }

    // Defensive Fallback Guards: Never overwrite existing product name or category with empty string on partial updates
    const finalName = (name !== undefined && name !== null && String(name).trim() !== '')
      ? String(name).trim()
      : (existing.name || '');
    const finalBarcode = (barcode !== undefined && barcode !== null && String(barcode).trim() !== '')
      ? String(barcode).trim()
      : (existing.barcode || '');
    const finalCostPrice = cost_price !== undefined ? (parseFloat(String(cost_price).replace(',', '.')) || 0) : (parseFloat(existing.cost_price) || 0);
    const finalCostCurrency = cost_currency !== undefined ? cost_currency : (existing.cost_currency || 'TRY');
    const finalDescription = (description !== undefined && description !== null && String(description).trim() !== '') ? description : (existing.description || '');
    const finalMinStockLevel = min_stock_level !== undefined ? (parseFloat(min_stock_level) || 5) : (parseFloat(existing.min_stock_level) || 5);
    const finalUnit = (unit !== undefined && unit !== null && String(unit).trim() !== '') ? unit : (existing.unit || 'Adet');
    const finalCategory = (category !== undefined && category !== null && String(category).trim() !== '') ? category : (existing.category || '');
    const finalSubCategory = (sub_category !== undefined && sub_category !== null) ? sub_category : (existing.sub_category || '');
    const finalCategory2 = (category_2 !== undefined && category_2 !== null) ? category_2 : (existing.category_2 || '');
    const finalSubCategory2 = (sub_category_2 !== undefined && sub_category_2 !== null) ? sub_category_2 : (existing.sub_category_2 || '');
    const finalBrand = (brand !== undefined && brand !== null && String(brand).trim() !== '') ? brand : (existing.brand || '');
    const explicitAuthor = (author !== undefined && author !== null && String(author).trim() !== '') ? String(author).trim() : '';
    const finalAuthor = isBookstoreStore
      ? (explicitAuthor || (finalSectorData?.author ? String(finalSectorData.author).trim() : '') || existing.author || '')
      : (explicitAuthor || existing.author || '');
    if (isBookstoreStore && finalAuthor && finalSectorData && typeof finalSectorData === 'object') {
      finalSectorData.author = finalAuthor;
    }
    const finalPrice2 = price_2 !== undefined ? (parseFloat(String(price_2).replace(',', '.')) || 0) : (parseFloat(existing.price_2) || 0);
    const finalPrice2Currency = price_2_currency !== undefined ? price_2_currency : (existing.price_2_currency || 'TRY');
    const finalTaxRate = tax_rate !== undefined ? (parseFloat(tax_rate) || 0) : (parseFloat(existing.tax_rate) || 0);
    const finalShippingProfileId = shipping_profile_id !== undefined ? (shipping_profile_id || null) : (existing.shipping_profile_id || null);
    const finalVolumeMl = volume_ml !== undefined ? (parseFloat(volume_ml) || 0) : (parseFloat(existing.volume_ml) || 0);

    const finalColor = color !== undefined
      ? String(color || '').trim()
      : String(existing.color || finalMarketplaceData?.attributes?.Renk || '').trim();
    const finalWarrantyMonths = warranty_months !== undefined && String(warranty_months).trim() !== ''
      ? String(warranty_months).trim()
      : String(existing.warranty_months || finalMarketplaceData?.attributes?.GarantiSuresi || '24').trim();
    const finalWarrantyType = warranty_type !== undefined && String(warranty_type).trim() !== ''
      ? String(warranty_type).trim()
      : String(existing.warranty_type || finalMarketplaceData?.attributes?.GarantiTipi || 'Resmi Distribütör Garantili').trim();
    const finalOriginCountry = origin_country !== undefined && String(origin_country).trim() !== ''
      ? String(origin_country).trim()
      : String(existing.origin_country || finalMarketplaceData?.attributes?.Mensei || 'TR').trim();
    const finalMaterial = material !== undefined
      ? String(material || '').trim()
      : String(existing.material || finalMarketplaceData?.attributes?.Materyal || '').trim();

    if (!finalMarketplaceData.attributes || typeof finalMarketplaceData.attributes !== 'object') {
      finalMarketplaceData.attributes = {};
    }
    if (finalBrand) finalMarketplaceData.attributes.Marka = finalBrand;
    if (color !== undefined) {
      if (finalColor) finalMarketplaceData.attributes.Renk = finalColor;
    } else if (finalColor && !finalMarketplaceData.attributes.Renk) {
      finalMarketplaceData.attributes.Renk = finalColor;
    }
    if (warranty_months !== undefined && finalWarrantyMonths) {
      finalMarketplaceData.attributes.GarantiSuresi = finalWarrantyMonths;
    } else if (finalWarrantyMonths && !finalMarketplaceData.attributes.GarantiSuresi) {
      finalMarketplaceData.attributes.GarantiSuresi = finalWarrantyMonths;
    }
    if (warranty_type !== undefined && finalWarrantyType) {
      finalMarketplaceData.attributes.GarantiTipi = finalWarrantyType;
    } else if (finalWarrantyType && !finalMarketplaceData.attributes.GarantiTipi) {
      finalMarketplaceData.attributes.GarantiTipi = finalWarrantyType;
    }
    if (origin_country !== undefined && finalOriginCountry) {
      finalMarketplaceData.attributes.Mensei = finalOriginCountry;
    } else if (finalOriginCountry && !finalMarketplaceData.attributes.Mensei) {
      finalMarketplaceData.attributes.Mensei = finalOriginCountry;
    }
    if (material !== undefined) {
      if (finalMaterial) finalMarketplaceData.attributes.Materyal = finalMaterial;
    } else if (finalMaterial && !finalMarketplaceData.attributes.Materyal) {
      finalMarketplaceData.attributes.Materyal = finalMaterial;
    }

    await pool.query(`
      UPDATE products SET 
        barcode = $1, product_code = $2, sku = $2, name = $3, price = $4, currency = $5, 
        cost_price = $6, cost_currency = $7, description = $8, 
        stock_quantity = $9, min_stock_level = $10, unit = $11, 
        category = $12, sub_category = $13, category_2 = $14, sub_category_2 = $15,
        has_variants = $16, variants = $17::jsonb, brand = $18, author = $19, 
        labels = $20, image_url = $21, images = $22::jsonb, is_web_sale = $23, is_bestseller = $24, product_type = $25,
        price_2 = $26, price_2_currency = $27, tax_rate = $28, shipping_profile_id = $29, volume_ml = $30, is_sellable = $31,
        allergens = $32::jsonb, calories = $33, prep_time_min = $34, portion_size = $35,
        marketplace_data = $36::jsonb, sector_data = $37::jsonb,
        hepsiburada_sku = $38, is_hepsiburada_active = $39,
        amazon_asin = $40, amazon_sku = $41, is_amazon_active = $42,
        hepsiburada_url = $43, amazon_url = $44,
        color = $45, warranty_months = $46, warranty_type = $47, origin_country = $48, material = $49,
        updated_at = CURRENT_TIMESTAMP 
      WHERE id = $50 AND store_id = $51
    `, [
      finalBarcode, finalProductCode, finalName, finalPrice, currency || existing.currency || 'TRY', 
      finalCostPrice, finalCostCurrency, finalDescription, 
      finalStockQuantity, finalMinStockLevel, finalUnit, 
      finalCategory, finalSubCategory, finalCategory2, finalSubCategory2,
      finalHasVariants, finalVariants, finalBrand, finalAuthor, 
      JSON.stringify(updatedLabels), cleanMainImage, finalImagesVal,
      finalIsWebSale,
      finalIsBestseller,
      product_type || existing.product_type || 'product',
      finalPrice2,
      finalPrice2Currency,
      finalTaxRate,
      finalShippingProfileId,
      finalVolumeMl,
      finalIsSellable,
      finalAllergens,
      calories !== undefined ? (parseFloat(calories) || 0) : (existing.calories || 0),
      prep_time_min !== undefined ? (parseFloat(prep_time_min) || 0) : (existing.prep_time_min || 0),
      portion_size !== undefined ? String(portion_size) : (existing.portion_size || ''),
      JSON.stringify(finalMarketplaceData),
      JSON.stringify(finalSectorData),
      finalHbSku, finalIsHbActive,
      cleanValidAmzAsin || null, finalAmzSku, finalIsAmzActive,
      finalHbUrl, finalAmzUrl,
      finalColor, finalWarrantyMonths, finalWarrantyType, finalOriginCountry, finalMaterial,
      id, storeId
    ]);

    const newStock = finalStockQuantity;
    if (finalPrice > 0 && newStock > 0) {
      await pool.query(
        `UPDATE products
         SET hepsiburada_last_error = CASE WHEN hepsiburada_last_error ILIKE '%yetersiz%' OR hepsiburada_last_error ILIKE '%kapatıldı%' THEN NULL ELSE hepsiburada_last_error END,
             trendyol_last_error = CASE WHEN trendyol_last_error ILIKE '%yetersiz%' OR trendyol_last_error ILIKE '%kapatıldı%' THEN NULL ELSE trendyol_last_error END,
             n11_last_error = CASE WHEN n11_last_error ILIKE '%yetersiz%' OR n11_last_error ILIKE '%kapatıldı%' THEN NULL ELSE n11_last_error END,
             amazon_last_error = CASE WHEN amazon_last_error ILIKE '%yetersiz%' OR amazon_last_error ILIKE '%kapatıldı%' THEN NULL ELSE amazon_last_error END,
             pazarama_last_error = CASE WHEN pazarama_last_error ILIKE '%yetersiz%' OR pazarama_last_error ILIKE '%kapatıldı%' THEN NULL ELSE pazarama_last_error END
         WHERE id = $1 AND store_id = $2`,
        [id, storeId]
      );
    }
    const isOperatorStockRevision = hasStockFieldInBody && isExplicitStockUpdate && Math.abs(finalStockQuantity - oldStock) > 0.001;
    await ensureProductMovements(Number(id), storeId, {
      explicitOperatorRevision: isOperatorStockRevision,
      previousStock: oldStock,
      newStock: finalStockQuantity
    });

    if (sync_group && barcode) {
      const storeRes = await pool.query("SELECT parent_id FROM stores WHERE id = $1", [storeId]);
      const parentId = storeRes.rows[0]?.parent_id || storeId;

      const allStoresRes = await pool.query("SELECT id FROM stores WHERE id = $1 OR parent_id = $1", [parentId]);
      const branchIds = allStoresRes.rows.map(r => r.id);

      for (const bId of branchIds) {
        if (bId === storeId) continue;

        const existsRes = await pool.query("SELECT id FROM products WHERE store_id = $1 AND barcode = $2", [bId, String(barcode)]);
        
        if (existsRes.rows.length > 0) {
          await pool.query(`
            UPDATE products SET 
              name = $1, price = $2, currency = $3, 
              description = $4, unit = $5, category = $6, 
              sub_category = $7, brand = $8, author = $9, 
              image_url = $10, images = $11::jsonb, labels = $12, product_type = $13, 
              tax_rate = $14, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $15
          `, [
            name, parseFloat(price), currency || 'TRY', 
            description || '', unit || 'Adet', category || '', 
            sub_category || '', brand || '', author || '', 
            cleanMainImage, finalImagesVal, JSON.stringify(updatedLabels), product_type || 'product', 
            parseFloat(tax_rate) || 0, existsRes.rows[0].id
          ]);
        } else {
          await pool.query(`
            INSERT INTO products (store_id, barcode, name, price, currency, description, unit, category, sub_category, brand, author, image_url, images, labels, product_type, tax_rate, stock_quantity, is_web_sale, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14, $15, $16, 0, false, CURRENT_TIMESTAMP)
          `, [
            bId, String(barcode), name, parseFloat(price), currency || 'TRY', 
            description || '', unit || 'Adet', category || '', 
            sub_category || '', brand || '', author || '', 
            cleanMainImage, finalImagesVal, JSON.stringify(updatedLabels), product_type || 'product', 
            parseFloat(tax_rate) || 0
          ]);
        }
      }
    }
    
    try {
      const { invalidateStorePublicCache } = await import("../public.js");
      await invalidateStorePublicCache(storeId);
    } catch {}
    
    await logAction(
      storeId, 
      req.user.id, 
      "product_update", 
      "product", 
      parseInt(id), 
      `Ürün güncellendi: ${name} (${barcode})`,
      null,
      req.body
    );

    // Auto-sync revised price & stock to Hepsiburada if product is active on HB
    const isHbActive = existingProductRes.rows[0]?.is_hepsiburada_active || finalHbSku || existingProductRes.rows[0]?.hepsiburada_sku;
    const effectiveCurrency = (currency || existingProductRes.rows[0]?.currency || "TRY").toUpperCase();
    if (isHbActive) {
      (async () => {
        try {
          const storeRes = await pool.query("SELECT hepsiburada_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
          const st = storeRes.rows[0];
          const hbSettings = st?.hepsiburada_settings || st?.branding?.hepsiburada_settings;
          if (hbSettings?.merchantId && hbSettings?.apiSecret) {
            const { HepsiburadaService } = await import("../../src/services/backend/hepsiburadaService.js");
            const hbService = new HepsiburadaService(
              { ...hbSettings, apiKey: hbSettings.apiKey || "lookprice_dev" },
              storeId
            );
            
            const rates = st?.currency_rates || st?.branding?.currency_rates || {};
            let rawPrice = parseFloat(String(finalPrice || "0"));
            if (effectiveCurrency === "USD" && rates.USD) rawPrice *= Number(rates.USD);
            else if (effectiveCurrency === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
            else if (effectiveCurrency === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

            const effectivePrice = hbService.calculateMarketplacePrice(rawPrice, finalCategory, finalSubCategory);
            const hbMerchantSku = finalMarketplaceData?.hepsiburada?.merchantSku || existingProductRes.rows[0]?.marketplace_data?.hepsiburada?.merchantSku || finalBarcode;
            const resolvedSku = finalHbSku || finalMarketplaceData?.hepsiburada?.hepsiburadaSku || existingProductRes.rows[0]?.hepsiburada_sku || "";

            await hbService.updatePriceAndStock([{
              MerchantSku: hbMerchantSku,
              HepsiburadaSku: resolvedSku,
              Price: effectivePrice,
              AvailableStock: computeSellableStock(newStock, existingProductRes.rows[0]?.reserved_stock),
              DispatchTime: hbSettings.defaultDispatchTime || 1,
            }]);
            await pool.query(
              `UPDATE products 
               SET hepsiburada_last_sync = NOW(), 
                   hepsiburada_last_error = NULL,
                   marketplace_data = jsonb_set(
                     jsonb_set(
                       COALESCE(marketplace_data::jsonb, '{}'::jsonb),
                       '{hepsiburada,price}',
                       to_jsonb($2::numeric),
                       true
                     ),
                     '{hepsiburada,attributes,price}',
                     to_jsonb($3::text),
                     true
                   )
               WHERE id = $1`,
              [id, effectivePrice, String(effectivePrice)]
            );
          }
        } catch (hbSyncErr: any) {
          console.warn(`[Background HB Sync] Failed for product ${id}:`, hbSyncErr.message);
          await pool.query(
            "UPDATE products SET hepsiburada_last_error = $1 WHERE id = $2",
            [hbSyncErr.message, id]
          );
        }
      })();
    }

    const isAmzActive = existingProductRes.rows[0]?.is_amazon_active || existingProductRes.rows[0]?.amazon_asin;
    if (isAmzActive) {
      (async () => {
        try {
          const storeRes = await pool.query("SELECT amazon_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
          const st = storeRes.rows[0];
          const amzSettings = st?.amazon_settings || st?.branding?.amazon_settings;
          if (amzSettings?.sellerId && (amzSettings?.refresh_token || amzSettings?.refreshToken)) {
            const { AmazonService } = await import("../../src/services/backend/amazonService.js");
            const amzService = new AmazonService(amzSettings, storeId);
            
            const rates = st?.currency_rates || st?.branding?.currency_rates || {};
            let rawPrice = parseFloat(String(finalPrice || "0"));
            if (effectiveCurrency === "USD" && rates.USD) rawPrice *= Number(rates.USD);
            else if (effectiveCurrency === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
            else if (effectiveCurrency === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

            const effectivePrice = amzService.calculateMarketplacePrice(rawPrice, finalCategory, finalSubCategory);
            const amzSku = existingProductRes.rows[0]?.amazon_sku || finalMarketplaceData?.amazon?.sku || existingProductRes.rows[0]?.sku || finalBarcode;

            if (amzSku) {
              await amzService.updateListingsItem(
                String(amzSku).trim(),
                effectivePrice,
                computeSellableStock(newStock, existingProductRes.rows[0]?.reserved_stock)
              );
              await pool.query(
                "UPDATE products SET amazon_last_sync = NOW(), amazon_last_error = NULL WHERE id = $1",
                [id]
              );
            }
          }
        } catch (amzSyncErr: any) {
          console.warn(`[Background Amazon Sync] Failed for product ${id}:`, amzSyncErr.message);
          await pool.query(
            "UPDATE products SET amazon_last_error = $1 WHERE id = $2",
            [amzSyncErr.message, id]
          );
        }
      })();
    }

    // Auto-sync N11 and other marketplaces data
    const isN11Active = existingProductRes.rows[0]?.is_n11_active || (finalMarketplaceData?.n11?.status === 'ACTIVE');
    if (isN11Active) {
      (async () => {
        try {
          const storeRes = await pool.query("SELECT n11_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
          const st = storeRes.rows[0];
          const n11Settings = st?.n11_settings || st?.branding?.n11_settings;
          if (n11Settings?.appKey && n11Settings?.appSecret) {
            const { N11Service } = await import("../../src/services/backend/n11Service.js");
            const auth = { appKey: n11Settings.appKey.trim(), appSecret: n11Settings.appSecret.trim() };
            const rates = st?.currency_rates || st?.branding?.currency_rates || {};
            let rawPrice = parseFloat(String(finalPrice || "0"));
            if (effectiveCurrency === "USD" && rates.USD) rawPrice *= Number(rates.USD);
            else if (effectiveCurrency === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
            else if (effectiveCurrency === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

            const effectivePrice = N11Service.calculateMarketplacePrice(rawPrice, finalCategory, finalSubCategory, n11Settings);
            const sellerCode = finalBarcode || existingProductRes.rows[0]?.sku;

            if (sellerCode && effectivePrice > 0) {
              await N11Service.updatePriceAndStock(
                auth,
                sellerCode,
                effectivePrice,
                computeSellableStock(newStock, existingProductRes.rows[0]?.reserved_stock)
              );
            }
          }
        } catch (n11SyncErr: any) {
          console.warn(`[Background N11 Sync] Failed for product ${id}:`, n11SyncErr.message);
        }
      })();
    }

    // Auto-sync Trendyol if product is active on Trendyol
    const isTyActive = existingProductRes.rows[0]?.is_trendyol_active || (finalMarketplaceData?.trendyol?.status === 'ACTIVE') || finalMarketplaceData?.trendyol?.onSale;
    if (isTyActive) {
      (async () => {
        try {
          const storeRes = await pool.query("SELECT trendyol_settings, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
          const st = storeRes.rows[0];
          const tySettings = st?.trendyol_settings || st?.branding?.trendyol_settings;
          if (tySettings?.merchantId && tySettings?.apiKey && tySettings?.apiSecret) {
            const cleanBarcode = String(finalBarcode || existingProductRes.rows[0]?.sku || "").trim();
            if (cleanBarcode) {
              const { N11Service } = await import("../../src/services/backend/n11Service.js");
              const auth = { username: String(tySettings.apiKey).trim(), password: String(tySettings.apiSecret).trim() };
              const storeFrontCode = (tySettings.storeFrontCode && String(tySettings.storeFrontCode).trim() !== "1" ? String(tySettings.storeFrontCode).trim() : "TR").toUpperCase();
              const headers = {
                "User-Agent": `${String(tySettings.merchantId).trim()} - SelfIntegration`,
                "Accept": "application/json",
                "Content-Type": "application/json",
                "storeFrontCode": storeFrontCode
              };

              const rates = st?.currency_rates || st?.branding?.currency_rates || {};
              let rawPrice = parseFloat(String(finalPrice || "0"));
              if (effectiveCurrency === "USD" && rates.USD) rawPrice *= Number(rates.USD);
              else if (effectiveCurrency === "EUR" && rates.EUR) rawPrice *= Number(rates.EUR);
              else if (effectiveCurrency === "GBP" && rates.GBP) rawPrice *= Number(rates.GBP);

              const effectivePrice = N11Service.calculateMarketplacePrice(rawPrice, finalCategory, finalSubCategory, tySettings);
              const roundedPrice = Math.round(effectivePrice * 100) / 100;

              const payload = {
                items: [{
                  barcode: cleanBarcode,
                  quantity: computeSellableStock(newStock, existingProductRes.rows[0]?.reserved_stock),
                  salePrice: roundedPrice,
                  listPrice: roundedPrice
                }]
              };

              await axios.post(
                `https://apigw.trendyol.com/integration/inventory/sellers/${String(tySettings.merchantId).trim()}/products/price-and-inventory`,
                payload,
                { auth, headers, timeout: 10000 }
              );
              await pool.query(
                "UPDATE products SET trendyol_last_error = NULL WHERE id = $1",
                [id]
              );
            }
          }
        } catch (tySyncErr: any) {
          console.warn(`[Background Trendyol Sync] Failed for product ${id}:`, tySyncErr.message);
          await pool.query(
            "UPDATE products SET trendyol_last_error = $1 WHERE id = $2",
            [tySyncErr.message, id]
          );
        }
      })();
    }

    const updatedProdRes = await pool.query(
      "SELECT p.*, s.name as store_name FROM products p JOIN stores s ON p.store_id = s.id WHERE p.id = $1",
      [id]
    );
    invalidateStoreProductsCache(storeId);
    await clearPublicStoreCache(storeId);
    res.json({ success: true, product: updatedProdRes.rows[0] });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Toggle Bestseller
router.put("/:id/toggle-bestseller", async (req: any, res) => {
  const storeId = req.user.store_id;
  const { id } = req.params;
  try {
    await pool.query(
      "UPDATE products SET is_bestseller = NOT is_bestseller WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Recipe Routes
router.get("/:id/recipe", async (req: any, res) => {
  const productId = parseInt(req.params.id);
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  try {
    const recipeRes = await pool.query(
      `SELECT r.*, p.name as ingredient_name, p.unit as ingredient_unit, p.stock_quantity as ingredient_stock 
       FROM product_recipes r
       JOIN products p ON r.ingredient_id = p.id
       WHERE r.product_id = $1 AND r.store_id = $2`,
      [productId, storeId]
    );
    res.json({ success: true, items: recipeRes.rows });
  } catch (error: any) {
    console.error("Get recipe error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/:id/recipe", async (req: any, res) => {
  const productId = parseInt(req.params.id);
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });
  const { items } = req.body;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM product_recipes WHERE product_id = $1 AND store_id = $2",
      [productId, storeId]
    );

    if (Array.isArray(items)) {
      for (const item of items) {
        if (!item.ingredient_id || !item.amount) continue;
        await client.query(
          "INSERT INTO product_recipes (store_id, product_id, ingredient_id, amount, unit) VALUES ($1, $2, $3, $4, $5)",
          [storeId, productId, item.ingredient_id, item.amount, item.unit || 'Adet']
        );
      }
    }

    await client.query("COMMIT");
    res.json({ success: true, message: "Reçete başarıyla kaydedildi." });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Save recipe error:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Delete Routes
router.delete("/all", async (req: any, res) => {
  try {
    const storeId = req.user.role === "superadmin" ? req.query.storeId : req.user.store_id;
    if (storeId === undefined || storeId === null || storeId === "") return res.status(400).json({ error: "Store ID required" });

    await pool.query("DELETE FROM products WHERE store_id = $1", [storeId]);
    await logAction(storeId, req.user.id, "product_delete_all", "product", null, `Tüm ürünler silindi`, null, null);
    res.json({ success: true });
  } catch (e: any) {
    console.error("Delete all products error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/auto-image", async (req: any, res) => {
  try {
    const requestedStoreId = req.query.storeId || req.body.storeId;
    const storeId = req.user.role === "superadmin" ? (requestedStoreId || req.user.store_id) : req.user.store_id;
    if (!storeId) return res.status(400).json({ error: "Store ID required" });

    const { id, productIds, allMissing } = req.body;
    let targetIds: number[] = [];

    if (id) {
      targetIds = [Number(id)];
    } else if (Array.isArray(productIds) && productIds.length > 0) {
      targetIds = productIds.map((pid: any) => Number(pid));
    } else if (allMissing) {
      const missingRes = await pool.query(
        "SELECT id FROM products WHERE store_id = $1 AND (image_url IS NULL OR image_url = '') LIMIT 50",
        [storeId]
      );
      targetIds = missingRes.rows.map((r: any) => r.id);
    }

    if (targetIds.length === 0) {
      return res.json({ success: true, results: [], message: "Görseli eksik ürün bulunamadı." });
    }

    const productsRes = await pool.query(
      "SELECT id, name, category, brand, barcode FROM products WHERE store_id = $1 AND id = ANY($2::int[])",
      [storeId, targetIds]
    );

    const results = [];
    for (const prod of productsRes.rows) {
      const queryText = encodeURIComponent(`${prod.name} ${prod.brand || ''} ${prod.category || ''}`.trim());
      const imageUrl = `https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80`;

      await pool.query("UPDATE products SET image_url = $1 WHERE id = $2 AND store_id = $3", [imageUrl, prod.id, storeId]);
      results.push({ id: prod.id, status: 'found', url: imageUrl });
    }

    res.json({ success: true, results });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Görsel arama hatası" });
  }
});

router.post("/bulk-delete", async (req: any, res) => {
  try {
    const storeId = req.user.role === "superadmin" ? req.query.storeId : req.user.store_id;
    if (storeId === undefined || storeId === null || storeId === "") return res.status(400).json({ error: "Store ID required" });

    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: "No IDs provided" });

    await pool.query("DELETE FROM products WHERE store_id = $1 AND id = ANY($2::int[])", [storeId, ids]);
    await logAction(storeId, req.user.id, "product_bulk_delete", "product", null, `\${ids.length} adet ürün toplu olarak silindi`, null, null);
    res.json({ success: true, message: `\${ids.length} products deleted.` });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/bulk-clear-variants", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId || req.body.storeId;
    const storeId = await getAuthorizedStoreId(req, requestedId);
    if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: "No IDs provided" });
    }

    const numericIds = ids.map((x: any) => Number(x)).filter((n: number) => !isNaN(n) && n > 0);
    if (numericIds.length === 0) {
      return res.status(400).json({ error: "Valid product IDs required" });
    }

    const existingRes = await pool.query(
      "SELECT id, barcode, sku, product_code, price, stock_quantity, has_variants, variants FROM products WHERE store_id = $1 AND id = ANY($2::int[])",
      [storeId, numericIds]
    );

    const updatedIds: number[] = [];
    for (const row of existingRes.rows) {
      let vars: any[] = [];
      if (Array.isArray(row.variants)) {
        vars = row.variants;
      } else if (typeof row.variants === "string") {
        try { vars = JSON.parse(row.variants || "[]"); } catch { vars = []; }
        if (!Array.isArray(vars)) vars = [];
      }

      const validPrices = vars
        .map((v: any) => parseFloat(String(v?.price ?? "").replace(",", ".")))
        .filter((p: number) => !isNaN(p) && p > 0);
      const currentPrice = parseFloat(String(row.price ?? "0").replace(",", ".")) || 0;
      const nextPrice = currentPrice > 0 ? currentPrice : (validPrices.length > 0 ? Math.min(...validPrices) : 0);

      const totalVariantStock = vars.reduce((acc: number, v: any) => acc + (Number(v?.stock_quantity ?? v?.stock) || 0), 0);
      const currentStock = Number(row.stock_quantity) || 0;
      const nextStock = currentStock > 0 ? currentStock : totalVariantStock;

      let nextBarcode = String(row.barcode || "").trim();
      if ((!nextBarcode || nextBarcode.startsWith("VAR-")) && vars.length === 1 && vars[0]?.barcode) {
        const candidateBarcode = String(vars[0].barcode).trim().replace(/-1$/, "");
        if (candidateBarcode) {
          const dupCheck = await pool.query(
            "SELECT id FROM products WHERE store_id = $1 AND barcode = $2 AND id != $3 LIMIT 1",
            [storeId, candidateBarcode, row.id]
          );
          if (dupCheck.rows.length === 0) {
            nextBarcode = candidateBarcode;
          }
        }
      }

      let nextSku = row.sku || row.product_code || null;
      if (!nextSku && vars.length === 1 && vars[0]?.sku && !String(vars[0].sku).endsWith("-V1")) {
        nextSku = String(vars[0].sku).trim();
      }

      await pool.query(
        `UPDATE products
         SET has_variants = false,
             variants = '[]'::jsonb,
             price = $1,
             stock_quantity = $2,
             barcode = $3,
             sku = COALESCE($4, sku),
             product_code = COALESCE($4, product_code),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5 AND store_id = $6`,
        [nextPrice, nextStock, nextBarcode, nextSku, row.id, storeId]
      );
      updatedIds.push(row.id);
    }

    try {
      const { invalidateStorePublicCache } = await import("../public.js");
      await invalidateStorePublicCache(storeId);
    } catch {}

    await logAction(
      storeId,
      req.user.id,
      "product_bulk_clear_variants",
      "product",
      null,
      `${updatedIds.length} adet ürünün varyantları kaldırılarak tekil ürüne dönüştürüldü`,
      null,
      null
    );

    res.json({ success: true, updatedCount: updatedIds.length, updatedIds });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/bulk-add", async (req: any, res) => {
  try {
    const requestedStoreId = req.query.storeId || req.body.storeId;
    const storeId = req.user.role === "superadmin" ? requestedStoreId : req.user.store_id;
    if (storeId === undefined || storeId === null || storeId === "") return res.status(400).json({ error: "Store ID required" });

    const { products } = req.body;
    if (!Array.isArray(products) || products.length === 0) return res.status(400).json({ error: "No products provided" });

    const canAddBatch = await checkProductLimit(storeId, products.length);
    if (!canAddBatch) return res.status(400).json({ error: "Ürün limitine ulaşıldı. Lütfen planınızı yükseltin." });

    const insertedIds = [];
    for (const p of products) {
      const barcode = p.barcode || `B-\${Date.now()}-\${Math.floor(Math.random() * 1000)}`;
      const name = p.name;
      const price = p.price || 0;
      if (!name) continue;

      const result = await pool.query(
        `INSERT INTO products (store_id, barcode, name, price, currency, cost_price, cost_currency, description, stock_quantity, min_stock_level, unit, category, sub_category, brand, author, labels, image_url, is_web_sale, product_type, price_2, price_2_currency, tax_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22) RETURNING id`,
        [storeId, String(barcode), name, price, p.currency || 'TRY', p.cost_price || 0, p.cost_currency || 'TRY', p.description || '', p.stock_quantity || 0, p.min_stock_level || 0, p.unit || 'Adet', p.category || '', p.sub_category || '', p.brand || '', p.author || '', p.labels || '', p.image_url || '', p.is_web_sale !== false, p.product_type || 'standard', p.price_2 || 0, p.price_2_currency || 'TRY', p.tax_rate ?? 20]
      );
      insertedIds.push(result.rows[0].id);
    }

    await logAction(storeId, req.user.id, "product_bulk_add", "product", null, `\${products.length} adet ürün toplu olarak eklendi`, null, null);
    res.json({ success: true, message: `\${products.length} products added.`, insertedIds });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/bulk-rename", async (req: any, res) => {
  try {
    const requestedStoreId = req.query.storeId || req.body.storeId;
    const storeId = req.user.role === "superadmin" ? requestedStoreId : req.user.store_id;
    if (storeId === undefined || storeId === null || storeId === "") return res.status(400).json({ error: "Store ID required" });

    const { renames } = req.body;
    if (!Array.isArray(renames) || renames.length === 0) return res.status(400).json({ error: "No renames provided" });

    for (const item of renames) {
      if (!item.id || !item.name) continue;
      await pool.query("UPDATE products SET name = $1 WHERE store_id = $2 AND id = $3", [item.name, storeId, item.id]);
    }

    await logAction(storeId, req.user.id, "product_bulk_rename", "product", null, `\${renames.length} adet ürün toplu olarak yeniden adlandırıldı`, null, null);
    res.json({ success: true, message: `\${renames.length} products renamed.` });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req: any, res) => {
  try {
    const requestedStoreId = req.query.storeId || req.user.store_id;
    const storeId = req.user.role === "superadmin" ? requestedStoreId : req.user.store_id;
    if (storeId === undefined || storeId === null || storeId === "") return res.status(400).json({ error: "Store ID required" });

    const { id } = req.params;
    let result;
    if (req.user.role === "superadmin") {
      result = await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
    } else {
      result = await pool.query("DELETE FROM products WHERE id = $1 AND (store_id = $2 OR store_id IN (SELECT id FROM stores WHERE parent_id = $2)) RETURNING *", [id, storeId]);
    }

    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found or unauthorized" });
    await logAction(storeId, req.user.id, "product_delete", "product", parseInt(id), `Ürün silindi (ID: ${id})`, null, null);
    res.json({ success: true });
  } catch (e: any) {
    console.error("Delete product error:", e);
    res.status(500).json({ error: e.message });
  }
});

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
        AND (
          (sm.invoice_id = si.id AND (sm.type = 'out' OR sm.invoice_type = 'sales' OR sm.source = 'sales_invoice'))
          OR (si.sale_id IS NOT NULL AND sm.sale_id = si.sale_id)
          OR (
            NULLIF(TRIM(sm.invoice_number), '') IS NOT NULL
            AND TRIM(sm.invoice_number) = NULLIF(TRIM(si.invoice_number), '')
            AND (sm.type = 'out' OR sm.invoice_type = 'sales' OR sm.source = 'sales_invoice')
          )
        )
        AND LOWER(COALESCE(si.status, '')) IN ('cancelled', 'iptal', 'canceled', 'rejected', 'reddedildi')
    `, [productId]);

    // 1b. Remove any stock_movements linked to cancelled or unpaid/payment_failed sales (cancelled/failed sale => stock movement is cancelled)
    await pool.query(`
      DELETE FROM stock_movements sm
      USING sales s
      WHERE sm.product_id = $1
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

    // 2. Reconstruct any missing purchase_invoice ('in') stock movements from authoritative purchase_invoice_items
    if (prod.product_type !== 'service') {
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

          for (const initRow of initCheckRes.rows) {
            const initQty = Number(initRow.quantity) || 0;
            const initPrice = Number(initRow.unit_price) || 0;
            const initDesc = String(initRow.description || '').trim();
            const initCur = String(initRow.currency || pf?.cost_currency || pf?.currency || 'TRY').toUpperCase();
            const initTs = new Date(initRow.created_at || pf?.created_at || 0).getTime();
            const initDateStr = initRow.created_at ? new Date(initRow.created_at).toISOString().slice(0, 10) : '';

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
              await pool.query("DELETE FROM stock_movements WHERE id = $1", [initRow.id]);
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

    const diff = currentStock - ledgerNet;
    if (options?.explicitOperatorRevision) {
      // Operator explicitly changed stock count -> record the exact manual revision delta
      if (Math.abs(diff) > 0.001) {
        const virmanType = diff > 0 ? 'in' : 'out';
        const virmanQty = Math.abs(diff);
        const virmanDesc = `Manuel Stok Revizyonu (Önceki: ${ledgerNet} → Yeni: ${currentStock} ${unitLabel})`;
        await pool.query(`
          INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, currency, created_at)
          VALUES ($1, $2, $3, $4, 'manual_adjustment', $5, $6, $7, CURRENT_TIMESTAMP)
        `, [prod.store_id, prod.id, virmanType, virmanQty, virmanDesc, baseUnitPrice, baseCurrency]);
      }
    } else if (totalMovCount > 0) {
      // Real movements exist -> NEVER invent a fake initial_stock or virman; keep products.stock_quantity strictly equal to SUM(in) - SUM(out)
      const trueStock = Math.max(0, ledgerNet);
      if (Math.abs(currentStock - trueStock) > 0.001) {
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
 * Guarantees products.stock_quantity === GREATEST(0, SUM(in) - SUM(out)) whenever
 * ledger rows exist, eliminating incremental drift (+/-1 errors) across invoice/order mutations.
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
              COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0) AS net
       FROM stock_movements
       WHERE product_id = $1`,
      [productId]
    );
    const cnt = parseInt(res.rows[0]?.cnt || '0', 10);
    if (cnt > 0) {
      const trueStock = Math.max(0, Number(res.rows[0]?.net || 0));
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

router.get("/:id/movements", async (req: any, res) => {
  try {
    const { id } = req.params;
    const prodRes = await pool.query("SELECT store_id FROM products WHERE id = $1", [id]);
    if (prodRes.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    const productStoreId = prodRes.rows[0].store_id;

    // Auto-repair movements for this product if needed before returning
    await ensureProductMovements(Number(id), productStoreId);

    const movementsRes = await pool.query(
      `SELECT sm.*,
              COALESCE(pi.invoice_date, si.invoice_date, sm.created_at) as effective_date,
              pi.supplier_name as pi_supplier_name,
              COALESCE(NULLIF(TRIM(pi.document_number), ''), NULLIF(TRIM(pi.invoice_number), '')) as pi_inv_num,
              COALESCE(NULLIF(TRIM(si.document_number), ''), NULLIF(TRIM(si.invoice_number), '')) as si_inv_num
       FROM stock_movements sm
       LEFT JOIN purchase_invoices pi ON sm.invoice_id = pi.id AND (sm.invoice_type = 'purchase' OR sm.source = 'purchase_invoice' OR (sm.invoice_type IS NULL AND sm.type = 'in'))
       LEFT JOIN sales_invoices si ON sm.invoice_id = si.id AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice' OR (sm.invoice_type IS NULL AND sm.type = 'out'))
       WHERE sm.product_id = $1
         AND COALESCE(sm.description, '') NOT ILIKE '%Envanter Stok Senkronizasyonu%'
         AND COALESCE(sm.description, '') NOT ILIKE 'Stok Miktarı Güncellendi (Manuel%'
         AND NOT (sm.source = 'manual_adjustment' AND COALESCE(sm.description, '') LIKE 'Stok Hareket Virmanı: Sayım / Envanter Revizyonu%')
       ORDER BY COALESCE(pi.invoice_date, si.invoice_date, sm.created_at) DESC, sm.id DESC`,
      [id]
    );

    const rows = movementsRes.rows.map((row: any) => {
      const isInvoice = row.source === 'purchase_invoice' || row.source === 'sales_invoice' || row.invoice_type === 'purchase' || row.invoice_type === 'sales';
      const resolvedInvNum = (row.invoice_number && String(row.invoice_number).trim()) || row.pi_inv_num || row.si_inv_num || null;
      let cleanDesc = row.description || '';
      if (cleanDesc.startsWith('Fatura Güncelleme:') || cleanDesc.startsWith('E-Fatura İlk İçe Aktarma:') || cleanDesc.startsWith('Fatura Girişi:') || cleanDesc.startsWith('Alış Faturası Yeni Ürün Kartı:')) {
        const invNum = resolvedInvNum || cleanDesc.split(':')[1]?.trim() || '';
        cleanDesc = `Alış Faturası: ${invNum}`;
      } else if (cleanDesc.startsWith('Satış Faturası Güncelleme:') || cleanDesc === 'Satış Faturası:' || cleanDesc === 'Satış Faturası: ') {
        const invNum = resolvedInvNum || cleanDesc.split(':')[1]?.trim() || `#${row.invoice_id || ''}`;
        cleanDesc = `Satış Faturası: ${invNum}`;
      }
      const cleanCustomer = (row.customer_info === 'Tedarikçi' && row.pi_supplier_name) ? row.pi_supplier_name : row.customer_info;

      return {
        ...row,
        invoice_number: resolvedInvNum,
        created_at: (row.effective_date && isInvoice) ? row.effective_date : row.created_at,
        description: cleanDesc,
        customer_info: cleanCustomer
      };
    });

    res.json(rows);
  } catch (error: any) {
    console.error("Fetch product movements error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id/movements/export", async (req: any, res) => {
  try {
    const { id } = req.params;
    const lang = req.query.lang || "tr";

    // Verify product
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
    if (prodRes.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    const product = prodRes.rows[0];

    await ensureProductMovements(Number(id), product.store_id);

    const movementsRes = await pool.query(
      `SELECT sm.*,
              COALESCE(pi.invoice_date, si.invoice_date, sm.created_at) as effective_date,
              pi.supplier_name as pi_supplier_name,
              COALESCE(NULLIF(TRIM(pi.document_number), ''), NULLIF(TRIM(pi.invoice_number), '')) as pi_inv_num,
              COALESCE(NULLIF(TRIM(si.document_number), ''), NULLIF(TRIM(si.invoice_number), '')) as si_inv_num
       FROM stock_movements sm
       LEFT JOIN purchase_invoices pi ON sm.invoice_id = pi.id AND (sm.invoice_type = 'purchase' OR sm.source = 'purchase_invoice' OR (sm.invoice_type IS NULL AND sm.type = 'in'))
       LEFT JOIN sales_invoices si ON sm.invoice_id = si.id AND (sm.invoice_type = 'sales' OR sm.source = 'sales_invoice' OR (sm.invoice_type IS NULL AND sm.type = 'out'))
       WHERE sm.product_id = $1
         AND COALESCE(sm.description, '') NOT ILIKE '%Envanter Stok Senkronizasyonu%'
         AND COALESCE(sm.description, '') NOT ILIKE 'Stok Miktarı Güncellendi (Manuel%'
         AND NOT (sm.source = 'manual_adjustment' AND COALESCE(sm.description, '') LIKE 'Stok Hareket Virmanı: Sayım / Envanter Revizyonu%')
       ORDER BY COALESCE(pi.invoice_date, si.invoice_date, sm.created_at) DESC, sm.id DESC`,
      [id]
    );

    const { formatDateTimeTR, formatDateTR } = await import("../../src/utils/formatUtils");
    const data = movementsRes.rows.map((m: any) => {
      const isInvoice = m.source === 'purchase_invoice' || m.source === 'sales_invoice' || m.invoice_type === 'purchase' || m.invoice_type === 'sales';
      const displayDate = (m.effective_date && isInvoice) ? m.effective_date : m.created_at;
      const resolvedInvNum = (m.invoice_number && String(m.invoice_number).trim()) || m.pi_inv_num || m.si_inv_num || '';
      let cleanDesc = m.description || "";
      if (cleanDesc.startsWith('Fatura Güncelleme:') || cleanDesc.startsWith('E-Fatura İlk İçe Aktarma:') || cleanDesc.startsWith('Fatura Girişi:') || cleanDesc.startsWith('Alış Faturası Yeni Ürün Kartı:')) {
        const invNum = resolvedInvNum || cleanDesc.split(':')[1]?.trim() || '';
        cleanDesc = `Alış Faturası: ${invNum}`;
      } else if (cleanDesc.startsWith('Satış Faturası Güncelleme:') || cleanDesc === 'Satış Faturası:' || cleanDesc === 'Satış Faturası: ') {
        const invNum = resolvedInvNum || cleanDesc.split(':')[1]?.trim() || `#${m.invoice_id || ''}`;
        cleanDesc = `Satış Faturası: ${invNum}`;
      }
      const cleanCustomer = (m.customer_info === 'Tedarikçi' && m.pi_supplier_name) ? m.pi_supplier_name : (m.customer_info || "");
      return {
        [lang === "tr" ? "Tarih" : "Date"]: isInvoice ? formatDateTR(displayDate) : formatDateTimeTR(displayDate),
        [lang === "tr" ? "Tür" : "Type"]: m.type === "in" ? (lang === "tr" ? "Giriş" : "In") : (lang === "tr" ? "Çıkış" : "Out"),
        [lang === "tr" ? "Miktar" : "Quantity"]: m.quantity,
        [lang === "tr" ? "Kaynak" : "Source"]: m.source,
        [lang === "tr" ? "Açıklama" : "Description"]: cleanDesc,
        [lang === "tr" ? "Birim Fiyat" : "Unit Price"]: m.unit_price ? Number(m.unit_price) : "",
        [lang === "tr" ? "Müşteri/Tedarikçi" : "Customer/Supplier"]: cleanCustomer,
        [lang === "tr" ? "Para Birimi" : "Currency"]: m.currency || "TRY"
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, lang === "tr" ? "Hareketler" : "Movements");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${encodeURIComponent(product.name)}_movements.xlsx`
    );
    res.send(buffer);
  } catch (error: any) {
    console.error("Export movements error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Accounting-Grade Stock Movement Correction & Reversal (Senaryo 2 - Ters Kayıt / Düzeltme)
router.post("/:id/movements/correction", async (req: any, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const storeId = req.user?.store_id || req.body.store_id;
    const { movement_id, correction_type, target_quantity, reason } = req.body;

    if (!movement_id) {
      return res.status(400).json({ error: "Düzeltilecek hareket ID'si belirtilmelidir." });
    }

    // 1. Ürünü doğrula
    const prodRes = await client.query("SELECT * FROM products WHERE id = $1", [id]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: "Ürün bulunamadı." });
    }
    const product = prodRes.rows[0];
    const targetStoreId = product.store_id || storeId;

    // 2. Hedef hareketi doğrula
    const movRes = await client.query(
      "SELECT * FROM stock_movements WHERE id = $1 AND product_id = $2",
      [movement_id, id]
    );
    if (movRes.rows.length === 0) {
      return res.status(404).json({ error: "Düzeltilecek stok hareketi bulunamadı." });
    }
    const targetMov = movRes.rows[0];

    // Sadece manuel düzeltmeler veya açılış stokları revize edilebilir
    const allowedSources = ['manual_adjustment', 'initial_stock'];
    if (!allowedSources.includes(targetMov.source)) {
      return res.status(400).json({ 
        error: "Fatura, POS veya pazaryeri kaynaklı hareketler doğrudan düzeltilemez. Bu işlemler ilgili fatura/satış iadesi üzerinden yönetilmelidir." 
      });
    }

    const origType = targetMov.type; // 'in' or 'out'
    const origQty = parseFloat(targetMov.quantity) || 0;
    const origEffect = origType === 'in' ? origQty : -origQty;

    let newType: 'in' | 'out' = 'in';
    let newQty = 0;
    let stockDelta = 0;
    let description = '';

    if (correction_type === 'full_reversal') {
      // Tam Ters Kayıt: Orijinal hareketin etkisini sıfırlar
      newType = origType === 'in' ? 'out' : 'in';
      newQty = origQty;
      stockDelta = -origEffect;
      description = `Hata Düzeltme & Ters Kayıt: Hatalı ${origType === 'in' ? 'Manuel Artış' : 'Manuel Azalış'} İptal Edildi (Ref #${targetMov.id})`;
    } else if (correction_type === 'partial_difference') {
      // Hedef Miktar ile Fark Dengelemesi
      const targetQtyNum = parseFloat(target_quantity);
      if (isNaN(targetQtyNum) || targetQtyNum < 0) {
        return res.status(400).json({ error: "Geçerli bir hedef miktar girilmelidir." });
      }
      const desiredEffect = origType === 'in' ? targetQtyNum : -targetQtyNum;
      const differenceEffect = desiredEffect - origEffect;

      if (Math.abs(differenceEffect) < 0.001) {
        return res.status(400).json({ error: "Girilen hedef miktar mevcut hareket miktarı ile aynıdır, düzeltme gerekmiyor." });
      }

      newType = differenceEffect > 0 ? 'in' : 'out';
      newQty = Math.abs(differenceEffect);
      stockDelta = differenceEffect;
      description = `Hata Düzeltme Fark Kaydı: Manuel ${origType === 'in' ? 'Artış' : 'Azalış'} Revize Edildi (Ref #${targetMov.id}, Hedef: ${targetQtyNum} ${product.unit || 'Adet'})`;
    } else {
      return res.status(400).json({ error: "Geçersiz düzeltme türü. 'full_reversal' veya 'partial_difference' seçilmelidir." });
    }

    if (reason && String(reason).trim()) {
      description += ` | Not: ${String(reason).trim()}`;
    }

    await client.query("BEGIN");

    // 1. Ters kayıt / Dengeleme hareketini ekle
    const insertMovRes = await client.query(`
      INSERT INTO stock_movements (
        store_id, product_id, type, quantity, source, description, 
        unit_price, currency, reference_movement_id, created_at
      ) VALUES ($1, $2, $3, $4, 'manual_adjustment', $5, $6, $7, $8, CURRENT_TIMESTAMP)
      RETURNING *
    `, [
      targetStoreId,
      id,
      newType,
      newQty,
      description,
      targetMov.unit_price || parseFloat(product.cost_price) || parseFloat(product.price) || 0,
      targetMov.currency || product.currency || 'TRY',
      targetMov.id
    ]);

    // 2. Ürünün güncel stok miktarını güncelle
    const updateProdRes = await client.query(`
      UPDATE products 
      SET stock_quantity = stock_quantity + $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING stock_quantity
    `, [stockDelta, id]);

    await client.query("COMMIT");

    const newStockQuantity = updateProdRes.rows[0]?.stock_quantity;

    res.json({
      success: true,
      message: "Düzeltme ters kaydı başarıyla oluşturuldu.",
      new_stock: newStockQuantity,
      movement: insertMovRes.rows[0]
    });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Create stock movement correction error:", error);
    res.status(500).json({ error: error.message || "Ters kayıt oluşturulurken bir hata oluştu." });
  } finally {
    client.release();
  }
});

// Toggle Bestseller
router.put("/:id/toggle-bestseller", async (req: any, res) => {
  const storeId = req.user.store_id;
  const { id } = req.params;
  try {
    await pool.query(
      "UPDATE products SET is_bestseller = NOT is_bestseller WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Split and Clean Category Helper for Bookstore Mode
const splitAndCleanCategory = (raw: string): { category: string; subCategory: string } => {
  if (!raw) return { category: "Edebiyat", subCategory: "Roman" };
  const parts = raw.split("/").map(p => p.trim()).filter(Boolean);
  let main = parts[0] || "Edebiyat";
  let sub = parts.slice(1).join(" / ") || "Roman";

  // Standardize Main
  const lowerMain = main.toLowerCase();
  if (lowerMain.includes("fiction") || lowerMain.includes("literary") || lowerMain.includes("roman") || lowerMain.includes("edebiyat")) {
    main = "Edebiyat";
  } else if (lowerMain.includes("science fiction") || lowerMain.includes("sci-fi") || lowerMain.includes("bilim kurgu")) {
    main = "Bilim Kurgu";
  } else if (lowerMain.includes("history") || lowerMain.includes("tarih")) {
    main = "Tarih";
  } else if (lowerMain.includes("philosophy") || lowerMain.includes("felsefe")) {
    main = "Felsefe";
  } else if (lowerMain.includes("psychology") || lowerMain.includes("psikoloji") || lowerMain.includes("gelişim")) {
    main = "Psikoloji / Kişisel Gelişim";
  } else if (lowerMain.includes("children") || lowerMain.includes("çocuk")) {
    main = "Çocuk Kitapları";
  }

  // Standardize Sub
  const lowerSub = sub.toLowerCase();
  if (lowerSub.includes("distopya") || lowerSub.includes("dystopia")) {
    sub = "Distopya";
  } else if (lowerSub.includes("roman") && main === "Edebiyat") {
    sub = "Roman";
  }

  return { category: main, subCategory: sub };
};

// Bulk Book Enrichment using Free Google Books API + Optional Gemini AI Refinement
router.post("/bulk-enrich-books", async (req: any, res) => {
  const storeId = req.user.store_id;
  if (!storeId) return res.status(400).json({ error: "Store ID is required" });

  try {
    // 1. Fetch all store products with a barcode and missing author, brand (publisher), or category
    const productsRes = await pool.query(
      `SELECT id, barcode, name, author, brand, category, description, image_url 
       FROM products 
       WHERE store_id = $1 
         AND barcode IS NOT NULL 
         AND barcode != '' 
       ORDER BY id DESC LIMIT 100`,
      [storeId]
    );

    const products = productsRes.rows;
    if (products.length === 0) {
      return res.json({ success: true, message: "Barkod bilgisi olan kitap bulunamadı.", updatedCount: 0 });
    }

    const CATEGORY_MAP: Record<string, string> = {
      "fiction": "Edebiyat / Roman",
      "history": "Tarih / Araştırma",
      "biography": "Biyografi / Otobiyografi",
      "poetry": "Şiir",
      "philosophy": "Felsefe / Düşünce",
      "religion": "Din / Felsefe",
      "science": "Bilim / Araştırma",
      "psychology": "Psikoloji / Kişisel Gelişim",
      "self-help": "Kişisel Gelişim",
      "business": "İş / Ekonomi",
      "economics": "Ekonomi / Finans",
      "computers": "Bilişim / Teknoloji",
      "art": "Sanat / Kültür",
      "juvenile fiction": "Çocuk Edebiyatı",
      "juvenile nonfiction": "Çocuk Kitapları (Eğitici)",
      "education": "Eğitim / Sınav Hazırlık",
      "drama": "Tiyatro / Oyun",
      "literary criticism": "Edebi İnceleme",
      "social science": "Sosyal Bilimler",
      "political science": "Siyaset / Politika",
      "cooking": "Yemek / Gastronomi",
      "travel": "Gezi / Seyahat",
      "health & fitness": "Sağlık / Yaşam",
      "body, mind & spirit": "Kişisel Gelişim / Spiritüel"
    };

    const translateCategory = (rawCategory: string): string => {
      if (!rawCategory) return "Edebiyat / Roman";
      const normalized = rawCategory.toLowerCase().trim();
      if (CATEGORY_MAP[normalized]) return CATEGORY_MAP[normalized];
      for (const [key, val] of Object.entries(CATEGORY_MAP)) {
        if (normalized.includes(key)) return val;
      }
      return rawCategory;
    };

    let updatedCount = 0;
    const apiKey = getGeminiApiKey();

    for (const prod of products) {
      const cleanBarcode = String(prod.barcode).replace(/\D/g, "");
      if (cleanBarcode.length < 9 || cleanBarcode.length > 15) continue;

      try {
        const bookData = await masterBookLookup(cleanBarcode);
        if (!bookData || !bookData.name) continue;

        const finalName = prod.name && prod.name.length > 3 ? prod.name : bookData.name;
        const finalAuthor = bookData.author || "";
        const finalPublisher = bookData.publisher || bookData.brand || "";
        const finalCategory = bookData.category || "Edebiyat";
        const finalSubCategory = bookData.sub_category || "Roman";
        const finalDescription = (bookData.description || "").substring(0, 1000);
        const finalImage = bookData.image_url || prod.image_url;

        // Update database with resolved attributes
        await pool.query(
          `UPDATE products 
           SET author = COALESCE(NULLIF($1, ''), author),
               brand = COALESCE(NULLIF($2, ''), brand),
               category = COALESCE(NULLIF($3, ''), category),
               sub_category = COALESCE(NULLIF($4, ''), sub_category),
               description = COALESCE(NULLIF($5, ''), description),
               image_url = COALESCE(NULLIF($6, ''), image_url),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $7`,
          [finalAuthor, finalPublisher, finalCategory, finalSubCategory, finalDescription, finalImage, prod.id]
        );

        updatedCount++;
      } catch (prodErr) {
        console.error(`Error enriching book barcode ${cleanBarcode}:`, prodErr);
      }
    }

    await logAction(storeId, req.user.id, "product_bulk_enrich", "products", null, `Kitaplar Google Books & AI ile toplu eşleştirildi (Güncellenen: ${updatedCount})`, null, null);

    res.json({
      success: true,
      message: `Tebrikler! ${updatedCount} kitap bilgisi sıfır maliyetli Google Books & AI motoru ile başarıyla eşleştirildi.`,
      updatedCount
    });
  } catch (error: any) {
    console.error("Bulk book enrichment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Single Book Barcode Lookup for Instant Auto-Fill using Multi-Layer Data Mining Pipeline
router.get("/lookup-barcode", async (req: any, res) => {
  try {
    const barcode = String(req.query.barcode || "").trim();
    const cleanBarcode = barcode.replace(/\D/g, "");
    if (!cleanBarcode || cleanBarcode.length < 9) {
      return res.status(400).json({ error: "Geçerli bir barkod / ISBN giriniz" });
    }

    let bookData = await masterBookLookup(cleanBarcode);

    if (bookData && bookData.name) {
      return res.json({
        success: true,
        data: {
          barcode,
          name: bookData.name,
          author: bookData.author || "",
          brand: bookData.publisher || bookData.brand || "",
          publisher: bookData.publisher || bookData.brand || "",
          category: bookData.category || "Edebiyat",
          sub_category: bookData.sub_category || "Roman",
          description: bookData.description || "",
          image_url: bookData.image_url || generateHighResBookCoverSvg(bookData.name, bookData.author, bookData.publisher, bookData.category),
          market_prices: bookData.market_prices || null
        }
      });
    }

    // Check existing database records if external catalog lookup is unavailable
    const existing = await pool.query(
      "SELECT name, author, brand, category, sub_category, description, image_url FROM products WHERE barcode = $1 OR barcode = $2 LIMIT 1",
      [barcode, cleanBarcode]
    );

    if (existing.rows.length > 0) {
      const p = existing.rows[0];
      return res.json({
        success: true,
        data: {
          barcode,
          name: p.name,
          author: p.author || "",
          brand: p.brand || "",
          publisher: p.brand || "",
          category: p.category || "Edebiyat",
          sub_category: p.sub_category || "Roman",
          description: p.description || "",
          image_url: p.image_url || generateHighResBookCoverSvg(p.name, p.author, p.brand, p.category)
        }
      });
    }

    return res.status(404).json({ error: "Eser kataloglarında bu barkoda ait bilgi bulunamadı. Lütfen detayları manuel doldurunuz." });
  } catch (error: any) {
    console.error("Lookup barcode error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/:id/release-reserve
// Releases a specific reservation (by invoice_item_id) or all reservations on a product, then syncs e-marketplaces
router.post("/:id/release-reserve", async (req: any, res) => {
  const requestedId = req.query.storeId || req.body.storeId;
  const storeId = await getAuthorizedStoreId(req, requestedId);
  if (storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

  const productId = Number(req.params.id);
  const rawItemId = req.body?.item_id ?? req.body?.purchase_invoice_item_id ?? req.body?.itemId;
  const itemId = rawItemId ? Number(rawItemId) : null;

  if (!productId || isNaN(productId)) {
    return res.status(400).json({ error: "Geçersiz ürün ID." });
  }

  try {
    const prodRes = await pool.query("SELECT id, name, stock_quantity FROM products WHERE id = $1 AND store_id = $2", [productId, storeId]);
    if (prodRes.rows.length === 0) return res.status(404).json({ error: "Ürün bulunamadı." });

    if (itemId) {
      await pool.query(
        `UPDATE purchase_invoice_items pii
         SET reserved_quantity = 0, reserved_for = NULL
         FROM purchase_invoices pi
         WHERE pii.id = $1 AND pii.purchase_invoice_id = pi.id AND pi.store_id = $2 AND pii.product_id = $3`,
        [itemId, storeId, productId]
      );
    } else {
      await pool.query(
        `UPDATE purchase_invoice_items pii
         SET reserved_quantity = 0, reserved_for = NULL
         FROM purchase_invoices pi
         WHERE pii.purchase_invoice_id = pi.id AND pi.store_id = $1 AND pii.product_id = $2`,
        [storeId, productId]
      );
    }

    const { reservedStock, reservedDetails } = await recalculateProductReservedStock(pool, productId, storeId);
    invalidateStoreProductsCache(storeId);

    syncProductStockToMarketplaces([productId], storeId, { reason: `release_reserve_product_${productId}` }).catch(err =>
      console.warn("[Release Reserve Marketplace Sync Warning]:", err?.message || err)
    );

    res.json({
      success: true,
      message: itemId ? "Seçili rezerve kaldırıldı ve pazaryeri stokları güncellendi." : "Tüm rezerve kayıtları kaldırıldı ve pazaryeri stokları güncellendi.",
      reserved_stock: reservedStock,
      reserved_details: reservedDetails
    });
  } catch (err: any) {
    console.error("Release reserve error:", err);
    res.status(500).json({ error: err.message || "Rezerve kaldırılırken hata oluştu." });
  }
});

// One-time safe background repair for products previously poisoned by auto-generated phantom virman rows
setTimeout(async function runStockRepair() {
  try {
    const poisonedRes = await pool.query(`
      SELECT DISTINCT product_id, store_id
      FROM stock_movements
      WHERE product_id IS NOT NULL
        AND product_id > 0
        AND (
          (source = 'manual_adjustment' AND description LIKE 'Stok Hareket Virmanı: Sayım / Envanter Revizyonu%')
          OR COALESCE(description, '') ILIKE '%Envanter Stok Senkronizasyonu%'
          OR COALESCE(description, '') ILIKE '%Envanter Stok Mutabakatı%'
          OR COALESCE(description, '') ILIKE 'Stok Miktarı Güncellendi (Manuel%'
          OR (source IN ('web_sale', 'web') AND sale_id IS NULL)
        )
      UNION
      SELECT DISTINCT sm.product_id, sm.store_id
      FROM stock_movements sm
      LEFT JOIN sales_invoices si ON sm.invoice_id = si.id
      WHERE sm.product_id IS NOT NULL
        AND sm.product_id > 0
        AND sm.type = 'out'
        AND COALESCE(sm.sale_id, si.sale_id) IS NOT NULL
      GROUP BY sm.product_id, sm.store_id, COALESCE(sm.sale_id, si.sale_id)
      HAVING COUNT(*) > 1
      UNION
      SELECT DISTINCT sm.product_id, sm.store_id
      FROM stock_movements sm
      WHERE sm.product_id IS NOT NULL
        AND sm.product_id > 0
        AND sm.source = 'initial_stock'
        AND EXISTS (
          SELECT 1 FROM stock_movements sm_p
          WHERE sm_p.product_id = sm.product_id
            AND (sm_p.source = 'purchase_invoice' OR sm_p.invoice_type = 'purchase')
        )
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
        AND LOWER(COALESCE(s.status, '')) IN ('cancelled', 'iptal', 'canceled', 'payment_failed', 'checkout_initiated')
    `);
    if (poisonedRes.rows.length > 0) {
      console.log(`[StockRepair] Cleaning phantom auto-virman / initial_stock movements for ${poisonedRes.rows.length} product(s)...`);
      for (const row of poisonedRes.rows) {
        await ensureProductMovements(Number(row.product_id), Number(row.store_id));
      }
      console.log(`[StockRepair] Completed phantom stock movement cleanup for ${poisonedRes.rows.length} product(s).`);
    }
  } catch (err) {
    if (String((err as any)?.message || '').includes('does not exist')) {
      setTimeout(runStockRepair, 4000);
    } else {
      console.warn("[StockRepair] Phantom auto-virman cleanup warning:", (err as any)?.message || err);
    }
  }
}, 5000);

export default router;


