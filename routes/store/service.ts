import express from "express";
import { pool } from "../../models/db";

const router = express.Router();

let photosColumnEnsured = false;
async function ensureServicePhotosColumn() {
  if (photosColumnEnsured) return;
  try {
    await pool.query("ALTER TABLE service_records ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb");
    photosColumnEnsured = true;
  } catch (err) {
    console.warn("ensureServicePhotosColumn warning:", err);
  }
}

function isSafePhotoUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const val = raw.trim();
  if (!val || val.length > 2048 && !val.startsWith("data:image/")) return false;
  if (val.length > 5 * 1024 * 1024) return false;
  const lower = val.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:text/")) {
    return false;
  }
  return (
    val.startsWith("/api/storage/") ||
    val.startsWith("/uploads/") ||
    val.startsWith("https://") ||
    val.startsWith("http://") ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)
  );
}

function sanitizePhotosInput(raw: unknown): string[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of list) {
    if (isSafePhotoUrl(item)) {
      const trimmed = item.trim();
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        cleaned.push(trimmed);
        if (cleaned.length >= 20) break;
      }
    }
  }
  return cleaned;
}

function parsePhotosColumn(raw: unknown): string[] {
  return sanitizePhotosInput(raw);
}

function resolveStoreId(req: any): number | null {
  const raw =
    req.user?.role === "superadmin"
      ? req.query?.storeId || req.body?.storeId
      : req.user?.store_id;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// --- Technical Service ---

router.get("/records", async (req: any, res) => {
  try {
    await ensureServicePhotosColumn();
    const storeId = resolveStoreId(req);
    if (!storeId) return res.status(400).json({ error: "Store ID is required" });
    const result = await pool.query(
      "SELECT * FROM service_records WHERE store_id = $1 ORDER BY created_at DESC",
      [storeId]
    );
    res.json(
      result.rows.map((row: any) => ({
        ...row,
        photos: parsePhotosColumn(row.photos),
      }))
    );
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/records/:id", async (req: any, res) => {
  try {
    await ensureServicePhotosColumn();
    const storeId = resolveStoreId(req);
    if (!storeId) return res.status(400).json({ error: "Store ID is required" });
    const { id } = req.params;
    const recordRes = await pool.query(
      "SELECT * FROM service_records WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (recordRes.rows.length === 0) return res.status(404).json({ error: "Service record not found" });
    const itemsRes = await pool.query("SELECT * FROM service_items WHERE service_id = $1", [id]);
    res.json({
      ...recordRes.rows[0],
      photos: parsePhotosColumn(recordRes.rows[0].photos),
      items: itemsRes.rows,
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/records", async (req: any, res) => {
  await ensureServicePhotosColumn();
  const storeId = resolveStoreId(req);
  if (!storeId) return res.status(400).json({ error: "Store ID is required" });
  const { customer_name, customer_phone, device_model, device_serial, issue_description, notes, items, currency, photos } = req.body;
  const sanitizedPhotos = sanitizePhotosInput(photos);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const recordRes = await client.query(
      "INSERT INTO service_records (store_id, customer_name, customer_phone, device_model, device_serial, issue_description, notes, currency, photos) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb) RETURNING id",
      [storeId, customer_name, customer_phone, device_model, device_serial, issue_description, notes, currency || 'TRY', JSON.stringify(sanitizedPhotos)]
    );
    const serviceId = recordRes.rows[0].id;
    let totalAmount = 0;
    if (items && Array.isArray(items)) {
      for (const item of items) {
        await client.query(
          "INSERT INTO service_items (service_id, product_id, item_name, quantity, unit_price, tax_rate, total_price, type) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
          [serviceId, item.product_id, item.item_name, item.quantity, item.unit_price, item.tax_rate, item.total_price, item.type]
        );
        totalAmount += Number(item.total_price);
      }
    }
    await client.query("UPDATE service_records SET total_amount = $1 WHERE id = $2", [totalAmount, serviceId]);
    await client.query("COMMIT");
    res.json({ success: true, id: serviceId });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

router.put("/records/:id", async (req: any, res) => {
  await ensureServicePhotosColumn();
  const storeId = resolveStoreId(req);
  if (!storeId) return res.status(400).json({ error: "Store ID is required" });
  const { id } = req.params;
  const { customer_name, customer_phone, device_model, device_serial, issue_description, notes, status, items, currency, photos } = req.body;
  const photosJsonParam = photos !== undefined ? JSON.stringify(sanitizePhotosInput(photos)) : null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updateRes = await client.query(
      "UPDATE service_records SET customer_name = $1, customer_phone = $2, device_model = $3, device_serial = $4, issue_description = $5, notes = $6, status = $7, currency = $8, photos = COALESCE($9::jsonb, photos), updated_at = CURRENT_TIMESTAMP WHERE id = $10 AND store_id = $11 RETURNING id",
      [customer_name, customer_phone, device_model, device_serial, issue_description, notes, status, currency || 'TRY', photosJsonParam, id, storeId]
    );
    if (updateRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Service record not found" });
    }
    let totalAmount = 0;
    if (items && Array.isArray(items)) {
      await client.query("DELETE FROM service_items WHERE service_id = $1", [id]);
      for (const item of items) {
        await client.query(
          "INSERT INTO service_items (service_id, product_id, item_name, quantity, unit_price, tax_rate, total_price, type) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
          [id, item.product_id, item.item_name, item.quantity, item.unit_price, item.tax_rate, item.total_price, item.type]
        );
        totalAmount += Number(item.total_price);
      }
    }
    await client.query("UPDATE service_records SET total_amount = $1 WHERE id = $2", [totalAmount, id]);

    if (status === 'waiting_approval') {
      const serviceRes = await client.query("SELECT quotation_id, customer_name, customer_phone, total_amount, currency, device_model FROM service_records WHERE id = $1", [id]);
      const service = serviceRes.rows[0];
      
      if (!service.quotation_id) {
        const quotRes = await client.query(
          "INSERT INTO quotations (store_id, customer_name, total_amount, currency, status, notes, service_id) VALUES ($1, $2, $3, $4, 'pending', $5, $6) RETURNING id",
          [storeId, service.customer_name, totalAmount, service.currency || 'TRY', `Teknik Servis #${id} - ${service.device_model}`, id]
        );
        const quotationId = quotRes.rows[0].id;

        const serviceItemsRes = await client.query("SELECT * FROM service_items WHERE service_id = $1", [id]);
        for (const item of serviceItemsRes.rows) {
          await client.query(
            "INSERT INTO quotation_items (quotation_id, product_id, product_name, quantity, unit_price, tax_rate, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7)",
            [quotationId, item.product_id, item.item_name, item.quantity, item.unit_price, item.tax_rate, item.total_price]
          );
        }

        await client.query("UPDATE service_records SET quotation_id = $1 WHERE id = $2", [quotationId, id]);
      }
    }

    await client.query("COMMIT");
    res.json({ success: true });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

router.delete("/records/:id", async (req: any, res) => {
  try {
    const storeId = resolveStoreId(req);
    if (!storeId) return res.status(400).json({ error: "Store ID is required" });
    await pool.query("DELETE FROM service_records WHERE id = $1 AND store_id = $2", [req.params.id, storeId]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
