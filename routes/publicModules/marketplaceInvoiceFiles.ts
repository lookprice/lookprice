import express from "express";
import { pool } from "../../models/db";
import {
  ensureMarketplaceInvoiceSchema,
  isShopLpMarketplaceEligible,
  resolveOrCacheInvoiceAssets,
  verifyInvoiceFileToken,
} from "../../src/services/backend/marketplaceInvoiceDispatchService";

const router = express.Router();

const ETTN_REGEX = /^[a-fA-F0-9-]{8,64}$/;
const TOKEN_FILE_REGEX = /^([a-f0-9]{32})\.(pdf|html)$/i;

/**
 * Permanent HMAC-signed public invoice file endpoint for marketplace buyers & APIs
 * (Trendyol link mode, Hepsiburada PDF/HTML link, N11 SaveLinkSellerInvoice, Pazarama invoice-link).
 *
 * Route: GET /api/public/marketplace-invoice/:ettn/:tokenFile
 */
router.get("/marketplace-invoice/:ettn/:tokenFile", async (req, res) => {
  try {
    await ensureMarketplaceInvoiceSchema();
    const ettn = String(req.params.ettn || "").trim();
    const tokenFile = String(req.params.tokenFile || "").trim();

    if (!ETTN_REGEX.test(ettn)) {
      return res.status(400).send("Geçersiz belge kimliği (ETTN).");
    }

    const fileMatch = tokenFile.match(TOKEN_FILE_REGEX);
    if (!fileMatch) {
      return res.status(400).send("Geçersiz dosya formatı.");
    }

    const token = fileMatch[1].toLowerCase();
    const ext = fileMatch[2].toLowerCase() as "pdf" | "html";

    const invRes = await pool.query(
      `SELECT si.id, si.store_id, si.ettn, si.document_number, si.invoice_number,
              s.store_type, s.branding
       FROM sales_invoices si
       INNER JOIN stores s ON s.id = si.store_id
       WHERE LOWER(TRIM(si.ettn)) = LOWER($1)
       ORDER BY si.id DESC
       LIMIT 10`,
      [ettn]
    );

    if (invRes.rows.length === 0) {
      return res.status(404).send("Fatura bulunamadı.");
    }

    const row = invRes.rows.find((candidate: any) =>
      verifyInvoiceFileToken(Number(candidate.store_id), Number(candidate.id), String(candidate.ettn), token)
    );
    if (!row) {
      return res.status(403).send("Geçersiz veya yetkisiz fatura erişim bağlantısı.");
    }

    if (!isShopLpMarketplaceEligible(row)) {
      return res.status(403).send("Bu mağaza için pazaryeri fatura erişimi aktif değil.");
    }

    const assets = await resolveOrCacheInvoiceAssets(Number(row.store_id), Number(row.id), {
      needHtml: ext === "html",
    });

    const safeDocNo = String(row.document_number || row.invoice_number || `INV-${row.id}`)
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 48) || `INV-${row.id}`;

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=86400");

    if (ext === "html") {
      if (!assets.htmlContent) {
        return res.status(404).send("Bu fatura için HTML görünümü henüz hazır değil.");
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; font-src data: https:;"
      );
      res.setHeader("Content-Disposition", `inline; filename="fatura-${safeDocNo}.html"`);
      return res.status(200).send(assets.htmlContent);
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="fatura-${safeDocNo}.pdf"`);
    res.setHeader("Content-Length", String(assets.pdfBuffer.length));
    return res.status(200).send(assets.pdfBuffer);
  } catch (error: any) {
    console.error("[PUBLIC-MP-INVOICE] Error serving signed invoice file:", error?.message || error);
    return res.status(500).send("Fatura belgesi hazırlanırken bir hata oluştu.");
  }
});

export default router;
