import express from "express";
import axios from "axios";
import { pool, logAction } from "../../../models/db";
import { getAuthorizedStoreId, getTurkishSearchSnippet, normalizeTurkishParam, checkProductLimit, getGeminiApiKey } from "../utils";
import { isValidStandardBarcode, hasProductMatchConflict, invalidateStoreProductsCache, transferAndCleanupInvoiceGeneratedProduct, saveSupplierMapping } from "../invoiceMatching";
import { GoogleGenAI } from "@google/genai";
import { masterBookLookup, generateHighResBookCoverSvg } from "../bookLookupService";
import { computeSellableStock, recalculateProductReservedStock, syncProductStockToMarketplaces } from "../../../src/services/marketplaceSync";
import { matchProductSearch, expandAuthorQueryTerms } from "../../../src/lib/searchUtils";
import { isWarehouseEligibleStore, reconcileProductDefaultLocation } from "../../../src/services/backend/warehouseService";
import { normalizeProductMedia } from "../../utils/imageStorage";
import {
  cleanMpString,
  parseMpBool,
  ensureProductMovements,
  clearPublicStoreCache,
} from "./shared";

const router = express.Router();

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
    labels, image_url, images, is_web_sale, is_digital_menu, is_bestseller, product_type, 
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
      "SELECT default_tax_rate, store_type, hotel_module_enabled, bookstore_module_enabled, page_layout_settings, branding FROM stores WHERE id = $1",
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

    const isCafeOrHotelCreate = Boolean(
      stRow.store_type === 'cafe_restaurant' ||
      stRow.hotel_module_enabled === true ||
      stPageLayout?.sector === 'cafe_restaurant' ||
      stBranding?.page_layout_settings?.sector === 'cafe_restaurant' ||
      stBranding?.hotel_module_enabled === true
    );
    const isWebSaleVal = is_web_sale === true || is_web_sale === 'true' || is_web_sale === 'on';
    const rawCreateProductType = product_type || (isCafeOrHotelCreate ? 'menu_item' : 'product');
    const isDigitalMenuExplicitTrue = is_digital_menu !== undefined && parseMpBool(is_digital_menu, false) === true;
    const isDigitalMenuVal = is_digital_menu !== undefined
      ? parseMpBool(is_digital_menu, false)
      : (isCafeOrHotelCreate ? String(rawCreateProductType).toLowerCase() !== 'raw_material' : isWebSaleVal);
    const effectiveCreateProductType =
      isCafeOrHotelCreate && isDigitalMenuExplicitTrue && String(rawCreateProductType).toLowerCase() === 'raw_material'
        ? 'product'
        : rawCreateProductType;
    const effectiveCreateIsSellable =
      isCafeOrHotelCreate && isDigitalMenuExplicitTrue
        ? true
        : parseMpBool(req.body.is_sellable, String(effectiveCreateProductType).toLowerCase() !== 'raw_material');
    const finalCreateIsDigitalMenu =
      isCafeOrHotelCreate && String(effectiveCreateProductType).toLowerCase() === 'raw_material'
        ? false
        : isDigitalMenuVal;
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
        color, warranty_months, warranty_type, origin_country, material, is_digital_menu, updated_at
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19::jsonb, $20, $21, $22::jsonb, $23, $24::jsonb, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34::jsonb, $35, $36, $37, $38::jsonb, $39::jsonb, $40, $41, $42, $43, $44, $45, CURRENT_TIMESTAMP)
      RETURNING *
    `, [
      storeId, finalBarcode, finalProductCode, finalProductCode, name, finalPrice, currency || 'TRY',  
      parseFloat(cost_price) || 0, cost_currency || 'TRY', description || '', 
      parseFloat(stock_quantity) || 0, parseFloat(min_stock_level) || 5, unit || 'Adet', 
      category || '', sub_category || '', category_2 || '', sub_category_2 || '',
      hasVariantsVal, variantsVal, brand || '', finalPostAuthor, 
      JSON.stringify(Array.isArray(labels) ? labels : []), cleanMainImage, imagesVal,
      isWebSaleVal,
      isBestsellerVal,
      effectiveCreateProductType,
      parseFloat(price_2) || 0,
      price_2_currency || 'TRY',
      (tax_rate !== undefined && tax_rate !== null && tax_rate !== "") ? parseFloat(tax_rate) : defaultTaxRate,
      req.body.shipping_profile_id || null,
      parseFloat(volume_ml) || 0,
      effectiveCreateIsSellable,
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
      finalCreateMaterial,
      finalCreateIsDigitalMenu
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
            const itemQty = (pii.system_quantity != null && Number(pii.system_quantity) > 0)
              ? Number(pii.system_quantity)
              : Number(pii.quantity || parseFloat(stock_quantity) || 1);
            const itemUnitPrice = (itemQty > 0 && Number(pii.total_price) > 0)
              ? Number((Number(pii.total_price) / itemQty).toFixed(4))
              : (Number(pii.unit_price) || parseFloat(cost_price) || 0);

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

    invalidateStoreProductsCache(storeId);
    await clearPublicStoreCache(storeId);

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

    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));

    import("../../../src/services/cronJobs.js").then(({ syncMarketplacePricesOnRateChange }) => {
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

    for (const sid of storeIds) {
      invalidateStoreProductsCache(Number(sid));
      await clearPublicStoreCache(Number(sid));
    }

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

    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));

    res.json({ success: true, count: result.rowCount });
  } catch (e: any) {
    console.error("Bulk price2 recalculate error:", e);
    res.status(500).json({ error: e.message });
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
    labels, image_url, images, is_web_sale, is_digital_menu, is_bestseller, product_type, 
    price_2, price_2_currency, tax_rate, shipping_profile_id, sync_group, volume_ml, is_sellable,
    allergens, calories, prep_time_min, portion_size, marketplace_data, sector_data
  } = req.body;

  try {
    const existingProductRes = await pool.query(
      "SELECT * FROM products WHERE id = $1 AND (store_id = $2 OR store_id IN (SELECT id FROM stores WHERE parent_id = $2))",
      [id, storeId]
    );
    if (existingProductRes.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    const existing = existingProductRes.rows[0];
    const targetProductStoreId = Number(existing.store_id || storeId);
    const oldStock = parseFloat(existing.stock_quantity || '0');
    let existingLabels = existing.labels || [];
    let existingIsSellable = existing.is_sellable;
    if (existingIsSellable === undefined || existingIsSellable === null) existingIsSellable = true;
    let existingIsBestseller = existing.is_bestseller || false;

    if (!Array.isArray(existingLabels)) existingLabels = [];
    
    let updatedLabels: string[] = [];
    if (Array.isArray(labels)) {
      updatedLabels = labels.map((l: any) => String(l || '').trim()).filter(Boolean);
    } else if (typeof labels === 'string') {
      try {
        const parsedL = JSON.parse(labels);
        updatedLabels = Array.isArray(parsedL) ? parsedL.map((l: any) => String(l || '').trim()).filter(Boolean) : labels.split(',').map((l: string) => l.trim()).filter(Boolean);
      } catch {
        updatedLabels = labels.split(',').map((l: string) => l.trim()).filter(Boolean);
      }
    } else {
      updatedLabels = existingLabels.map((l: any) => String(l || '').trim()).filter(Boolean);
    }
    updatedLabels = updatedLabels.filter((l: string) => l !== "yeni_fatura_urunu");

    const finalIsSellable = parseMpBool(is_sellable, existingIsSellable);
    const finalIsWebSale = parseMpBool(is_web_sale, existing.is_web_sale !== false);
    const finalIsBestseller = parseMpBool(is_bestseller, existingIsBestseller);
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
      "SELECT store_type, hotel_module_enabled, bookstore_module_enabled, page_layout_settings, branding FROM stores WHERE id = $1",
      [targetProductStoreId]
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

    // Sibling marketplaces (Trendyol, N11, Pazarama) ID/URL/active state sync
    const rawTyId = cleanMpString(req.body.trendyol_id);
    const existingTyId = cleanMpString(finalMarketplaceData?.trendyol?.contentId || finalMarketplaceData?.trendyol?.productContentId || existing.trendyol_id);
    const finalTyId = req.body.trendyol_id !== undefined ? rawTyId : existingTyId;
    const finalIsTyActive = isZeroStock
      ? false
      : (req.body.is_trendyol_active !== undefined
          ? parseMpBool(req.body.is_trendyol_active)
          : Boolean(existing.is_trendyol_active));
    const rawTyUrl = cleanMpString(req.body.trendyol_url);
    if (rawTyUrl && finalMarketplaceData?.trendyol) {
      finalMarketplaceData.trendyol.productUrl = rawTyUrl;
    }

    const rawN11Id = cleanMpString(req.body.n11_id);
    const existingN11Id = cleanMpString(finalMarketplaceData?.n11?.n11Id || finalMarketplaceData?.n11?.productId || existing.n11_id);
    const finalN11Id = req.body.n11_id !== undefined ? rawN11Id : existingN11Id;
    const finalIsN11Active = isZeroStock
      ? false
      : (req.body.is_n11_active !== undefined
          ? parseMpBool(req.body.is_n11_active)
          : Boolean(existing.is_n11_active));
    const rawN11Url = cleanMpString(req.body.n11_url);
    if (rawN11Url && finalMarketplaceData?.n11) {
      finalMarketplaceData.n11.productUrl = rawN11Url;
    }

    const rawPzrId = cleanMpString(req.body.pazarama_id);
    const existingPzrId = cleanMpString(finalMarketplaceData?.pazarama?.pazaramaId || finalMarketplaceData?.pazarama?.code || existing.pazarama_id);
    const finalPzrId = req.body.pazarama_id !== undefined ? rawPzrId : existingPzrId;
    const finalIsPzrActive = isZeroStock
      ? false
      : (req.body.is_pazarama_active !== undefined
          ? parseMpBool(req.body.is_pazarama_active)
          : Boolean(existing.is_pazarama_active));
    const rawPzrUrl = cleanMpString(req.body.pazarama_url);
    if (rawPzrUrl && finalMarketplaceData?.pazarama) {
      finalMarketplaceData.pazarama.productUrl = rawPzrUrl;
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

        const { N11Service } = await import("../../../src/services/backend/n11Service.js");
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
    const finalCategory = (category !== undefined && category !== null) ? String(category).trim() : (existing.category || '');
    const finalSubCategory = (sub_category !== undefined && sub_category !== null) ? String(sub_category).trim() : (existing.sub_category || '');
    const finalCategory2 = (category_2 !== undefined && category_2 !== null) ? String(category_2).trim() : (existing.category_2 || '');
    const finalSubCategory2 = (sub_category_2 !== undefined && sub_category_2 !== null) ? String(sub_category_2).trim() : (existing.sub_category_2 || '');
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

    const isCafeOrHotelStore = Boolean(
      storeRowData.store_type === 'cafe_restaurant' ||
      storeRowData.hotel_module_enabled === true ||
      parsedPageLayout?.sector === 'cafe_restaurant' ||
      parsedStoreBranding?.page_layout_settings?.sector === 'cafe_restaurant' ||
      parsedStoreBranding?.hotel_module_enabled === true
    );
    const isDigitalMenuExplicitTrue = is_digital_menu !== undefined && parseMpBool(is_digital_menu, false) === true;
    const rawFinalProductType = product_type || existing.product_type || 'product';
    const effectiveProductType =
      isCafeOrHotelStore && isDigitalMenuExplicitTrue && String(rawFinalProductType).toLowerCase() === 'raw_material'
        ? 'product'
        : rawFinalProductType;
    const effectiveIsSellable = isCafeOrHotelStore && isDigitalMenuExplicitTrue ? true : finalIsSellable;
    const existingIsDigitalMenu = existing.is_digital_menu !== false;
    const rawFinalIsDigitalMenu = parseMpBool(is_digital_menu, existingIsDigitalMenu);
    const effectiveIsDigitalMenu =
      isCafeOrHotelStore && String(effectiveProductType).toLowerCase() === 'raw_material'
        ? false
        : rawFinalIsDigitalMenu;

    await pool.query(`
      UPDATE products SET 
        barcode = $1, product_code = $2, sku = $2, name = $3, price = $4, currency = $5, 
        cost_price = $6, cost_currency = $7, description = $8, 
        stock_quantity = $9, min_stock_level = $10, unit = $11, 
        category = $12, sub_category = $13, category_2 = $14, sub_category_2 = $15,
        has_variants = $16, variants = $17::jsonb, brand = $18, author = $19, 
        labels = $20::jsonb, image_url = $21, images = $22::jsonb, is_web_sale = $23, is_bestseller = $24, product_type = $25,
        price_2 = $26, price_2_currency = $27, tax_rate = $28, shipping_profile_id = $29, volume_ml = $30, is_sellable = $31,
        allergens = $32::jsonb, calories = $33, prep_time_min = $34, portion_size = $35,
        marketplace_data = $36::jsonb, sector_data = $37::jsonb,
        hepsiburada_sku = $38, is_hepsiburada_active = $39,
        amazon_asin = $40, amazon_sku = $41, is_amazon_active = $42,
        hepsiburada_url = $43, amazon_url = $44,
        trendyol_id = $45, is_trendyol_active = $46,
        n11_id = $47, is_n11_active = $48,
        pazarama_id = $49, is_pazarama_active = $50,
        color = $51, warranty_months = $52, warranty_type = $53, origin_country = $54, material = $55,
        is_digital_menu = $56,
        updated_at = CURRENT_TIMESTAMP 
      WHERE id = $57 AND store_id = $58
    `, [
      finalBarcode, finalProductCode, finalName, finalPrice, currency || existing.currency || 'TRY', 
      finalCostPrice, finalCostCurrency, finalDescription, 
      finalStockQuantity, finalMinStockLevel, finalUnit, 
      finalCategory, finalSubCategory, finalCategory2, finalSubCategory2,
      finalHasVariants, finalVariants, finalBrand, finalAuthor, 
      JSON.stringify(updatedLabels), cleanMainImage, finalImagesVal,
      finalIsWebSale,
      finalIsBestseller,
      effectiveProductType,
      finalPrice2,
      finalPrice2Currency,
      finalTaxRate,
      finalShippingProfileId,
      finalVolumeMl,
      effectiveIsSellable,
      finalAllergens,
      calories !== undefined ? (parseFloat(calories) || 0) : (existing.calories || 0),
      prep_time_min !== undefined ? (parseFloat(prep_time_min) || 0) : (existing.prep_time_min || 0),
      portion_size !== undefined ? String(portion_size) : (existing.portion_size || ''),
      JSON.stringify(finalMarketplaceData),
      JSON.stringify(finalSectorData),
      finalHbSku, finalIsHbActive,
      cleanValidAmzAsin || null, finalAmzSku, finalIsAmzActive,
      finalHbUrl, finalAmzUrl,
      finalTyId || null, finalIsTyActive,
      finalN11Id || null, finalIsN11Active,
      finalPzrId || null, finalIsPzrActive,
      finalColor, finalWarrantyMonths, finalWarrantyType, finalOriginCountry, finalMaterial,
      effectiveIsDigitalMenu,
      id, targetProductStoreId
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
              image_url = $10, images = $11::jsonb, labels = $12::jsonb, product_type = $13, 
              tax_rate = $14, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $15
          `, [
            name, parseFloat(price) || 0, currency || 'TRY', 
            description || '', unit || 'Adet', category || '', 
            sub_category || '', brand || '', author || '', 
            cleanMainImage, finalImagesVal, JSON.stringify(updatedLabels), product_type || 'product', 
            parseFloat(tax_rate) || 0, existsRes.rows[0].id
          ]);
        } else {
          await pool.query(`
            INSERT INTO products (store_id, barcode, name, price, currency, description, unit, category, sub_category, brand, author, image_url, images, labels, product_type, tax_rate, stock_quantity, is_web_sale, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15, $16, 0, false, CURRENT_TIMESTAMP)
          `, [
            bId, String(barcode), name, parseFloat(price) || 0, currency || 'TRY', 
            description || '', unit || 'Adet', category || '', 
            sub_category || '', brand || '', author || '', 
            cleanMainImage, finalImagesVal, JSON.stringify(updatedLabels), product_type || 'product', 
            parseFloat(tax_rate) || 0
          ]);
        }
      }
    }
    
    await clearPublicStoreCache(storeId);
    if (targetProductStoreId && Number(targetProductStoreId) !== Number(storeId)) {
      await clearPublicStoreCache(targetProductStoreId);
    }
    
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
            const { HepsiburadaService } = await import("../../../src/services/backend/hepsiburadaService.js");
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
            const { AmazonService } = await import("../../../src/services/backend/amazonService.js");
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
            const { N11Service } = await import("../../../src/services/backend/n11Service.js");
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
              const { N11Service } = await import("../../../src/services/backend/n11Service.js");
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
    if (targetProductStoreId !== storeId) {
      invalidateStoreProductsCache(targetProductStoreId);
      await clearPublicStoreCache(targetProductStoreId);
    }
    res.json({ success: true, product: normalizeProductMedia(updatedProdRes.rows[0], targetProductStoreId) });
  } catch (e: any) {
    console.error("PUT /products/:id error:", e);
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
    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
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
    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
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
    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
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

    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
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
    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
    await logAction(storeId, req.user.id, "product_bulk_delete", "product", null, `${ids.length} adet ürün toplu olarak silindi`, null, null);
    res.json({ success: true, message: `${ids.length} products deleted.` });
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

    await clearPublicStoreCache(storeId);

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

    const storeMetaRes = await pool.query(
      "SELECT store_type, hotel_module_enabled, page_layout_settings, branding FROM stores WHERE id = $1",
      [storeId]
    );
    const storeMeta = storeMetaRes.rows[0] || {};
    const parsedMetaLayout = typeof storeMeta.page_layout_settings === "string"
      ? (() => { try { return JSON.parse(storeMeta.page_layout_settings || "{}"); } catch { return {}; } })()
      : (storeMeta.page_layout_settings || {});
    const parsedMetaBranding = typeof storeMeta.branding === "string"
      ? (() => { try { return JSON.parse(storeMeta.branding || "{}"); } catch { return {}; } })()
      : (storeMeta.branding || {});
    const isCafeOrHotelBatch = Boolean(
      storeMeta.store_type === "cafe_restaurant" ||
      storeMeta.hotel_module_enabled === true ||
      parsedMetaLayout?.sector === "cafe_restaurant" ||
      parsedMetaBranding?.page_layout_settings?.sector === "cafe_restaurant" ||
      parsedMetaBranding?.hotel_module_enabled === true
    );

    const insertedIds = [];
    for (const p of products) {
      const barcode = p.barcode || `B-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const name = p.name;
      const price = p.price || 0;
      if (!name) continue;

      const isBatchWebSale = p.is_web_sale === true;
      const rawBatchType = p.product_type || (isCafeOrHotelBatch ? 'menu_item' : 'product');
      const isBatchDigitalMenu = p.is_digital_menu !== undefined
        ? Boolean(p.is_digital_menu)
        : (String(rawBatchType).toLowerCase() !== 'raw_material');
      const effectiveBatchType =
        isCafeOrHotelBatch && isBatchDigitalMenu && String(rawBatchType).toLowerCase() === 'raw_material'
          ? 'product'
          : rawBatchType;
      const effectiveBatchSellable =
        isCafeOrHotelBatch && isBatchDigitalMenu
          ? true
          : (p.is_sellable !== undefined ? Boolean(p.is_sellable) : String(effectiveBatchType).toLowerCase() !== 'raw_material');

      const result = await pool.query(
        `INSERT INTO products (store_id, barcode, name, price, currency, cost_price, cost_currency, description, stock_quantity, min_stock_level, unit, category, sub_category, brand, author, labels, image_url, is_web_sale, is_digital_menu, is_sellable, product_type, price_2, price_2_currency, tax_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24) RETURNING id`,
        [storeId, String(barcode), name, price, p.currency || 'TRY', p.cost_price || 0, p.cost_currency || 'TRY', p.description || '', p.stock_quantity || 0, p.min_stock_level || 0, p.unit || 'Adet', p.category || '', p.sub_category || '', p.brand || '', p.author || '', p.labels || '', p.image_url || '', isBatchWebSale, isBatchDigitalMenu, effectiveBatchSellable, effectiveBatchType, p.price_2 || 0, p.price_2_currency || 'TRY', p.tax_rate ?? 20]
      );
      insertedIds.push(result.rows[0].id);
    }

    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
    await logAction(storeId, req.user.id, "product_bulk_add", "product", null, `${products.length} adet ürün toplu olarak eklendi`, null, null);
    res.json({ success: true, message: `${products.length} products added.`, insertedIds });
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

    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
    await logAction(storeId, req.user.id, "product_bulk_rename", "product", null, `${renames.length} adet ürün toplu olarak yeniden adlandırıldı`, null, null);
    res.json({ success: true, message: `${renames.length} products renamed.` });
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
    const deletedStoreId = Number(result.rows[0]?.store_id || storeId);
    invalidateStoreProductsCache(Number(storeId));
    await clearPublicStoreCache(Number(storeId));
    if (deletedStoreId && deletedStoreId !== Number(storeId)) {
      invalidateStoreProductsCache(deletedStoreId);
      await clearPublicStoreCache(deletedStoreId);
    }
    await logAction(storeId, req.user.id, "product_delete", "product", parseInt(id), `Ürün silindi (ID: ${id})`, null, null);
    res.json({ success: true });
  } catch (e: any) {
    console.error("Delete product error:", e);
    res.status(500).json({ error: e.message });
  }
});


export default router;
