import express from "express";
import axios from "axios";
import { pool, logAction } from "../../../models/db";
import { getAuthorizedStoreId, getGeminiApiKey } from "../utils";
import { invalidateStoreProductsCache } from "../invoiceMatching";
import { GoogleGenAI } from "@google/genai";
import XLSX from "xlsx";
import { masterBookLookup, generateHighResBookCoverSvg } from "../bookLookupService";
import { getEanEnrichmentCandidates, applyEanEnrichment } from "../eanEnrichmentService";
import { computeSellableStock, recalculateProductReservedStock, syncProductStockToMarketplaces } from "../../../src/services/marketplaceSync";
import {
  mergeProducts,
  getDuplicateCandidatesForStore,
  ensureProductMovements,
  recalculateProductStockFromLedger,
  auditStoreStockIntegrity,
  reconcileStoreStockIntegrity,
  clearPublicStoreCache,
} from "./shared";

const router = express.Router();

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


// GET /products/stock-integrity-audit (Read-only diagnostic: products.stock_quantity vs stock_movements ledger)
router.get("/stock-integrity-audit", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId;
    const allStores = req.query.all === "true" && req.user?.role === "superadmin";
    const storeId = allStores ? undefined : await getAuthorizedStoreId(req, requestedId);
    if (!allStores && storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const report = await auditStoreStockIntegrity(storeId);
    res.json({ success: true, storeId: storeId ?? "all", ...report });
  } catch (error: any) {
    console.error("Stock integrity audit error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /products/stock-integrity-repair (Deterministic single-source-of-truth repair)
router.post("/stock-integrity-repair", async (req: any, res) => {
  try {
    const requestedId = req.query.storeId || req.body?.storeId;
    const allStores = (req.query.all === "true" || req.body?.all === true) && req.user?.role === "superadmin";
    const storeId = allStores ? undefined : await getAuthorizedStoreId(req, requestedId);
    if (!allStores && storeId === null) return res.status(403).json({ error: "Store ID unauthorized" });

    const before = await auditStoreStockIntegrity(storeId);
    const repaired = await reconcileStoreStockIntegrity(storeId);
    const after = await auditStoreStockIntegrity(storeId);
    res.json({
      success: true,
      storeId: storeId ?? "all",
      before: {
        mismatchCount: before.mismatchCount,
        orphanReversalCount: before.orphanReversalCount,
        pollutedPurchaseCount: before.pollutedPurchaseCount,
        negativeStockCount: before.negativeStockCount
      },
      repaired,
      after: {
        mismatchCount: after.mismatchCount,
        orphanReversalCount: after.orphanReversalCount,
        pollutedPurchaseCount: after.pollutedPurchaseCount,
        negativeStockCount: after.negativeStockCount
      }
    });
  } catch (error: any) {
    console.error("Stock integrity repair error:", error);
    res.status(500).json({ error: error.message });
  }
});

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

    const { formatDateTimeTR, formatDateTR } = await import("../../../src/utils/formatUtils");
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

    // Sadece manuel düzeltmeler veya açılış stokları revize edilebilir (ters kaydın kendisi tekrar terslenemez)
    const allowedSources = ['manual_adjustment', 'initial_stock'];
    if (!allowedSources.includes(targetMov.source)) {
      return res.status(400).json({ 
        error: "Fatura, POS veya pazaryeri kaynaklı hareketler doğrudan düzeltilemez. Bu işlemler ilgili fatura/satış iadesi üzerinden yönetilmelidir." 
      });
    }
    if (targetMov.reference_movement_id || /ters kay[ıi]t|d[üu]zeltme fark/i.test(String(targetMov.description || ''))) {
      return res.status(400).json({
        error: "Bir ters kayıt / düzeltme hareketinin üzerine tekrar ters kayıt oluşturulamaz."
      });
    }

    // Mevcut ters kayıtların toplam etkisini kontrol et (çift ters kayıt / mükerrer iptal engeli)
    const existingRevRes = await client.query(
      `SELECT COALESCE(SUM(CASE WHEN type = 'in' THEN quantity ELSE -quantity END), 0) AS rev_effect,
              COUNT(*)::int AS rev_count
       FROM stock_movements
       WHERE product_id = $1 AND reference_movement_id = $2`,
      [id, targetMov.id]
    );
    const existingRevEffect = Number(existingRevRes.rows[0]?.rev_effect || 0);
    const origType = targetMov.type; // 'in' or 'out'
    const origQty = parseFloat(targetMov.quantity) || 0;
    const origEffect = origType === 'in' ? origQty : -origQty;
    const remainingEffect = Math.round((origEffect + existingRevEffect) * 10000) / 10000;

    let newType: 'in' | 'out' = 'in';
    let newQty = 0;
    let description = '';

    if (correction_type === 'full_reversal') {
      if (Math.abs(remainingEffect) < 0.0001) {
        return res.status(400).json({ error: "Bu hareket zaten tam ters kayıt ile sıfırlanmıştır." });
      }
      // Tam Ters Kayıt: Orijinal hareketin kalan etkisini tam sıfırlar
      newType = remainingEffect > 0 ? 'out' : 'in';
      newQty = Math.abs(remainingEffect);
      description = `Hata Düzeltme & Ters Kayıt: Hatalı ${origType === 'in' ? 'Manuel Artış' : 'Manuel Azalış'} İptal Edildi (Ref #${targetMov.id})`;
    } else if (correction_type === 'partial_difference') {
      // Hedef Miktar ile Fark Dengelemesi (mevcut düzeltmeleri de dikkate alarak)
      const targetQtyNum = parseFloat(target_quantity);
      if (isNaN(targetQtyNum) || targetQtyNum < 0) {
        return res.status(400).json({ error: "Geçerli bir hedef miktar girilmelidir." });
      }
      const desiredEffect = origType === 'in' ? targetQtyNum : -targetQtyNum;
      const differenceEffect = Math.round((desiredEffect - remainingEffect) * 10000) / 10000;

      if (Math.abs(differenceEffect) < 0.001) {
        return res.status(400).json({ error: "Girilen hedef miktar mevcut net hareket miktarı ile aynıdır, düzeltme gerekmiyor." });
      }

      newType = differenceEffect > 0 ? 'in' : 'out';
      newQty = Math.abs(differenceEffect);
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

    // 2. Single-Source-of-Truth: Ürünün güncel stok miktarını doğrudan stock_movements toplamından eşitle (incremental drift yasak!)
    const recalculatedStock = await recalculateProductStockFromLedger(client, Number(targetStoreId), Number(id));
    const newStockQuantity = recalculatedStock !== null ? recalculatedStock : Number(product.stock_quantity || 0);

    await client.query("COMMIT");
    invalidateStoreProductsCache(Number(targetStoreId));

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

// Automatic idempotent startup stock integrity reconciler:
// Cleans orphan reversals, purchase sale_id collisions, phantom/duplicate/cancelled rows,
// and ensures products.stock_quantity === ROUND(SUM(in) - SUM(out), 4) across all stores.
setTimeout(async function runStockRepair() {
  try {
    const result = await reconcileStoreStockIntegrity();
    if (
      result.deletedOrphanReversals > 0 ||
      result.cleanedPurchaseSaleIds > 0 ||
      result.repairedProducts > 0 ||
      result.bulkSyncedProducts > 0
    ) {
      console.log(
        `[StockRepair] Single-Source-of-Truth reconciliation complete: ` +
        `orphanReversals=${result.deletedOrphanReversals}, ` +
        `cleanedPurchaseSaleIds=${result.cleanedPurchaseSaleIds}, ` +
        `repairedProducts=${result.repairedProducts}, ` +
        `bulkSyncedProducts=${result.bulkSyncedProducts}`
      );
    }
  } catch (err) {
    if (String((err as any)?.message || '').includes('does not exist')) {
      setTimeout(runStockRepair, 4000);
    } else {
      console.warn("[StockRepair] Stock integrity reconciliation warning:", (err as any)?.message || err);
    }
  }
}, 5000);


export default router;
