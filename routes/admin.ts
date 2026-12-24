import express from "express";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";
import { pool } from "../models/db";
import { authenticate } from "../middleware/auth";
import { seedStoreSectorTaxonomy } from "./store/hepsiburadaTaxonomyService";
import { syncGlobalPoolToStore } from "./developerProjects";
import { adminPharmacyPoolRouter } from "./pharmacyPool";
import {
  isR2Configured,
  testR2Connection,
  uploadBufferToR2,
  getR2Config,
} from "../src/services/backend/r2StorageService";
import { cleanDeepBase64 } from "./utils/imageStorage";

const router = express.Router();

// Middleware to ensure superadmin
const isSuperAdmin = (req: any, res: any, next: any) => {
  if (req.user.role !== "superadmin") return res.status(403).json({ error: "Forbidden" });
  next();
};

router.use(authenticate);
router.use(isSuperAdmin);

// SuperAdmin: Stats
router.get("/stats", async (req: any, res) => {
  const totalStores = (await pool.query("SELECT COUNT(*)::INT as count FROM stores")).rows[0].count;
  const activeStores = (await pool.query("SELECT COUNT(*)::INT as count FROM stores WHERE subscription_end > CURRENT_DATE")).rows[0].count;
  const totalScans = (await pool.query("SELECT COUNT(*)::INT as count FROM scan_logs")).rows[0].count;
  const scansLast24h = (await pool.query("SELECT COUNT(*)::INT as count FROM scan_logs WHERE created_at > NOW() - INTERVAL '1 day'")).rows[0].count;

  res.json({
    totalStores: parseInt(totalStores),
    activeStores: parseInt(activeStores),
    totalScans: parseInt(totalScans),
    scansLast24h: parseInt(scansLast24h)
  });
});

// Ensure super store identity columns exist
pool.query(`
  ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS super_store_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS super_store_code VARCHAR(255);
`).catch((err) => console.log("users super_store migration notice:", err?.message));

// SuperAdmin: Profile & Security
router.get("/profile", async (req: any, res) => {
  try {
    const userRes = await pool.query(
      "SELECT id, email, name, full_name, phone, address, super_store_id, super_store_code FROM users WHERE id = $1", 
      [req.user.id]
    );
    res.json(userRes.rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/profile", async (req: any, res) => {
  try {
    const { name, full_name, phone, address, email, super_store_id, super_store_code } = req.body;
    await pool.query(
      "UPDATE users SET name = $1, full_name = $2, phone = $3, address = $4, email = $5, super_store_id = $6, super_store_code = $7 WHERE id = $8",
      [name, full_name, phone, address, email, super_store_id || null, super_store_code || null, req.user.id]
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: Global Audit Logs
router.get("/audit-logs", async (req: any, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const rawOffset = Number(req.query.offset);
    const safeLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 1000) : 200;
    const safeOffset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
    const storeIdFilter = req.query.storeId ? Number(req.query.storeId) : null;

    const params: any[] = [];
    let whereClause = "";
    if (storeIdFilter && !isNaN(storeIdFilter)) {
      params.push(storeIdFilter);
      whereClause = `WHERE l.store_id = $${params.length}`;
    }

    params.push(safeLimit, safeOffset);
    const logs = await pool.query(`
      SELECT l.*, s.name as store_name, s.slug as store_slug, u.email as user_email
      FROM audit_logs l
      LEFT JOIN stores s ON l.store_id = s.id
      LEFT JOIN users u ON l.user_id = u.id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    res.json(logs.rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: Integrator Configs
router.get("/integrator-configs", async (req, res) => {
  const configs = (await pool.query("SELECT * FROM integrator_configs")).rows;
  res.json({ data: configs });
});

router.post("/integrator-configs", async (req, res) => {
  const { id, marketplace, env, client_id, client_secret, config } = req.body;
  
  // ZORUNLU ALAN KONTROLÜ
  if (!marketplace || !client_id || !client_secret) {
    return res.status(400).json({ error: "Eksik parametre! Merchant ID ve Secret Key / API Key zorunludur." });
  }

  const safeConfig = config || {};

  if (id) {
    await pool.query(
      "UPDATE integrator_configs SET marketplace=$1, env=$2, client_id=$3, client_secret=$4, config=$5, updated_at=CURRENT_TIMESTAMP WHERE id=$6",
      [marketplace, env, client_id, client_secret, safeConfig, id]
    );
  } else {
    await pool.query(
      "INSERT INTO integrator_configs (marketplace, env, client_id, client_secret, config) VALUES ($1, $2, $3, $4, $5)",
      [marketplace, env, client_id, client_secret, safeConfig]
    );
  }
  res.json({ success: true });
});

// SuperAdmin: Supabase & Database Quota & Health Status
let cachedSupabaseStatus: any = null;
let cachedSupabaseStatusTime = 0;

router.get("/supabase-status", async (req: any, res) => {
  try {
    if (!req.query.force && cachedSupabaseStatus && Date.now() - cachedSupabaseStatusTime < 5 * 60 * 1000) {
      return res.json(cachedSupabaseStatus);
    }

    // 1. Get DB Size from PostgreSQL
    let dbSizeBytes = 0;
    try {
      const dbSizeRes = await pool.query("SELECT pg_database_size(current_database())::BIGINT as size");
      dbSizeBytes = parseInt(dbSizeRes.rows[0]?.size || "0");
    } catch (err: any) {
      console.error("DB size query error:", err);
    }
    const dbSizeMB = parseFloat((dbSizeBytes / (1024 * 1024)).toFixed(2));
    const dbLimitMB = 500; // Supabase Free Tier DB Limit (500 MB)
    const dbPercentage = parseFloat(((dbSizeMB / dbLimitMB) * 100).toFixed(1));

    // 2. Query Supabase Storage lookdocu Bucket Status (cached 10m; 6h cooldown on 402/quota)
    const supabaseUrl = process.env.SUPABASE_URL || process.env.project_url || "";
    const supabaseKey = process.env.SUPABASE_KEY || process.env.anon_key || process.env.service_role_key || "";

    let storageFileCount = 0;
    let storageSizeBytes = 0;
    let storageStatus: "active" | "restricted" | "error" | "not_configured" = "not_configured";
    let storageErrorMessage: string | null = null;

    const nowTs = Date.now();
    const cachedSbCheck = (globalThis as any).__adminSupabaseStorageCheck;
    if (cachedSbCheck && nowTs < cachedSbCheck.expiry) {
      storageFileCount = cachedSbCheck.storageFileCount;
      storageSizeBytes = cachedSbCheck.storageSizeBytes;
      storageStatus = cachedSbCheck.storageStatus;
      storageErrorMessage = cachedSbCheck.storageErrorMessage;
    } else if (supabaseUrl && supabaseKey && process.env.DISABLE_SUPABASE_STORAGE !== "true") {
      try {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const { data, error } = await supabase.storage.from("lookdocu").list("", { limit: 1000 });
        if (error) {
          const errMsg = String(error.message || "");
          const isQuotaOr402 = errMsg.includes("restricted") || errMsg.includes("quota") || errMsg.includes("402") || (error as any).statusCode === "402";
          storageStatus = isQuotaOr402 ? "restricted" : "error";
          storageErrorMessage = errMsg;
          (globalThis as any).__adminSupabaseStorageCheck = {
            storageFileCount: 0,
            storageSizeBytes: 0,
            storageStatus,
            storageErrorMessage,
            expiry: nowTs + (isQuotaOr402 ? 6 * 60 * 60 * 1000 : 10 * 60 * 1000),
          };
        } else {
          storageStatus = "active";
          if (data && Array.isArray(data)) {
            storageFileCount = data.length;
            storageSizeBytes = data.reduce((acc, f) => acc + (f.metadata?.size || 0), 0);
          }
          (globalThis as any).__adminSupabaseStorageCheck = {
            storageFileCount,
            storageSizeBytes,
            storageStatus,
            storageErrorMessage: null,
            expiry: nowTs + 10 * 60 * 1000,
          };
        }
      } catch (err: any) {
        storageStatus = "error";
        storageErrorMessage = err.message;
        (globalThis as any).__adminSupabaseStorageCheck = {
          storageFileCount: 0,
          storageSizeBytes: 0,
          storageStatus,
          storageErrorMessage,
          expiry: nowTs + 10 * 60 * 1000,
        };
      }
    }

    const storageSizeMB = parseFloat((storageSizeBytes / (1024 * 1024)).toFixed(2));
    const storageLimitMB = 1000; // Supabase Free Tier Storage Limit (1 GB)
    const storagePercentage = parseFloat(((storageSizeMB / storageLimitMB) * 100).toFixed(1));

    // 3. Cloudflare R2 ($0 Egress) Connection & Status
    const r2Cfg = getR2Config();
    let r2Status: {
      configured: boolean;
      connected: boolean;
      bucket: string;
      publicUrl: string;
      message: string;
    } = {
      configured: r2Cfg.configured,
      connected: false,
      bucket: r2Cfg.bucketName,
      publicUrl: r2Cfg.publicUrl,
      message: r2Cfg.configured ? "Bağlantı test ediliyor..." : "R2 ortam değişkenleri henüz tanımlı değil.",
    };
    if (r2Cfg.configured) {
      try {
        const testRes = await testR2Connection();
        r2Status = {
          configured: true,
          connected: testRes.connected,
          bucket: r2Cfg.bucketName,
          publicUrl: r2Cfg.publicUrl,
          message: testRes.message,
        };
      } catch (r2Err: any) {
        r2Status.message = r2Err?.message || "R2 bağlantı hatası";
      }
    }

    // 4. Legacy PostgreSQL app_storage_files weight (zero BYTEA egress — metadata only)
    let appStorageFiles = { count: 0, sizeMB: 0 };
    try {
      const asfRes = await pool.query(`
        SELECT
          COUNT(*)::INT AS cnt,
          COALESCE(SUM(COALESCE(size, OCTET_LENGTH(data))), 0)::BIGINT AS total_bytes
        FROM app_storage_files
        WHERE data IS NOT NULL
      `);
      const cnt = Number(asfRes.rows[0]?.cnt || 0);
      const totalBytes = Number(asfRes.rows[0]?.total_bytes || 0);
      appStorageFiles = {
        count: cnt,
        sizeMB: parseFloat((totalBytes / (1024 * 1024)).toFixed(2)),
      };
    } catch {
      // Safe fallback if table not initialized
    }

    // 5. Top 6 heaviest PostgreSQL tables (metadata query, 0 data egress)
    let topTables: Array<{ table: string; sizeMB: number; rows: number }> = [];
    try {
      const tblRes = await pool.query(`
        SELECT
          relname AS table_name,
          pg_total_relation_size(relid)::BIGINT AS total_bytes,
          n_live_tup::BIGINT AS row_estimate
        FROM pg_stat_user_tables
        ORDER BY total_bytes DESC
        LIMIT 6
      `);
      topTables = tblRes.rows.map((r: any) => ({
        table: String(r.table_name),
        sizeMB: parseFloat((Number(r.total_bytes || 0) / (1024 * 1024)).toFixed(2)),
        rows: Number(r.row_estimate || 0),
      }));
    } catch {
      // Safe fallback on PGlite / restricted stats
    }

    // Overall status determination
    let overallStatus: "healthy" | "warning" | "restricted" = "healthy";
    if (!r2Status.connected && (storageStatus === "restricted" || storageErrorMessage?.includes("restricted"))) {
      overallStatus = "restricted";
    } else if (dbPercentage > 80 || (!r2Status.connected && storagePercentage > 80)) {
      overallStatus = "warning";
    }

    cachedSupabaseStatus = {
      success: true,
      overallStatus,
      database: {
        sizeMB: dbSizeMB,
        limitMB: dbLimitMB,
        percentage: dbPercentage
      },
      storage: {
        status: storageStatus,
        fileCount: storageFileCount,
        sizeMB: storageSizeMB,
        limitMB: storageLimitMB,
        percentage: storagePercentage,
        errorMessage: storageErrorMessage
      },
      r2: r2Status,
      appStorageFiles,
      topTables,
      proxyMode: {
        active: true,
        description: r2Status.connected
          ? `Cloudflare R2 aktif (${r2Status.bucket}) — Yeni medyalar $0 egress ile R2 üzerinden sunulur; Supabase bant genişliği korunur.`
          : "Görsel istekleri /api/storage/* CDN önbelleği üzerinden sunulur. Cloudflare R2 değişkenleri girildiğinde $0 egress depolamaya otomatik geçilir."
      },
      checkedAt: new Date().toISOString()
    };
    cachedSupabaseStatusTime = Date.now();

    res.json(cachedSupabaseStatus);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: Batch-migrate legacy PostgreSQL app_storage_files BYTEA blobs to Cloudflare R2 ($0 Egress)
router.post("/r2-migrate-batch", async (req: any, res) => {
  try {
    if (!isR2Configured()) {
      return res.status(400).json({
        success: false,
        error: "Cloudflare R2 henüz yapılandırılmamış. Sunucu ortam değişkenlerine R2_ACCOUNT_ID (veya CLOUDFLARE_ACCOUNT_ID), R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY ve R2_BUCKET_NAME ekleyin.",
      });
    }

    const rawLimit = Number(req.body?.limit);
    const batchLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 50) : 20;
    const purgeMigrated = req.body?.purgeMigrated !== false;

    const conn = await testR2Connection();
    if (!conn.connected) {
      return res.status(400).json({
        success: false,
        error: `Cloudflare R2 bağlantısı doğrulanamadı: ${conn.message}`,
      });
    }

    const rowsRes = await pool.query(
      `SELECT filename, mimetype, data, COALESCE(size, OCTET_LENGTH(data))::BIGINT AS byte_size
       FROM app_storage_files
       WHERE data IS NOT NULL
       ORDER BY COALESCE(size, OCTET_LENGTH(data)) DESC
       LIMIT $1`,
      [batchLimit]
    );

    let migratedCount = 0;
    let failedCount = 0;
    let freedBytes = 0;
    const errors: string[] = [];

    for (const row of rowsRes.rows) {
      try {
        const buf = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data);
        const mime = row.mimetype || "application/octet-stream";
        const putRes = await uploadBufferToR2(row.filename, mime, buf);
        if (putRes.success) {
          if (purgeMigrated) {
            await pool.query("DELETE FROM app_storage_files WHERE filename = $1", [row.filename]);
          }
          migratedCount++;
          freedBytes += Number(row.byte_size || buf.length || 0);
        } else {
          failedCount++;
          errors.push(`${row.filename}: ${putRes.error || "R2 yükleme hatası"}`);
        }
      } catch (rowErr: any) {
        failedCount++;
        errors.push(`${row.filename}: ${rowErr?.message || "Bilinmeyen hata"}`);
      }
    }

    const remRes = await pool.query(`
      SELECT
        COUNT(*)::INT AS cnt,
        COALESCE(SUM(COALESCE(size, OCTET_LENGTH(data))), 0)::BIGINT AS total_bytes
      FROM app_storage_files
      WHERE data IS NOT NULL
    `);
    const remainingCount = Number(remRes.rows[0]?.cnt || 0);
    const remainingMB = parseFloat((Number(remRes.rows[0]?.total_bytes || 0) / (1024 * 1024)).toFixed(2));
    const freedMB = parseFloat((freedBytes / (1024 * 1024)).toFixed(2));

    let vacuumed = false;
    if (purgeMigrated && remainingCount === 0) {
      try {
        await pool.query("VACUUM FULL app_storage_files");
        vacuumed = true;
      } catch {
        try {
          await pool.query("VACUUM app_storage_files");
          vacuumed = true;
        } catch {}
      }
    }

    cachedSupabaseStatusTime = 0;

    res.json({
      success: true,
      migratedCount,
      failedCount,
      freedMB,
      purgedFromPostgres: purgeMigrated,
      vacuumed,
      remainingCount,
      remainingMB,
      bucket: getR2Config().bucketName,
      errors: errors.slice(0, 5),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e?.message || "R2 taşıma hatası" });
  }
});

// SuperAdmin: Extract inline Base64 data:image/* strings from real_estate_properties & enrakipsiz_slides
router.post("/clean-base64-bloat", async (req: any, res) => {
  try {
    const rawLimit = Number(req.body?.limit);
    const batchLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 25) : 15;

    let cleanedListings = 0;
    let cleanedSlides = 0;
    let freedBytes = 0;

    // 1. Clean real_estate_properties (images, sector_data, fixture_photos)
    try {
      const reRows = await pool.query(
        `SELECT id, store_id, images, sector_data, fixture_photos
         FROM real_estate_properties
         WHERE COALESCE(images::text, '') LIKE '%data:image/%'
            OR COALESCE(sector_data::text, '') LIKE '%data:image/%'
            OR COALESCE(fixture_photos::text, '') LIKE '%data:image/%'
         LIMIT $1`,
        [batchLimit]
      );

      for (const row of reRows.rows) {
        const origImagesStr = typeof row.images === "string" ? row.images : JSON.stringify(row.images ?? []);
        const origSecStr = typeof row.sector_data === "string" ? row.sector_data : JSON.stringify(row.sector_data ?? {});
        const origFixStr = typeof row.fixture_photos === "string" ? row.fixture_photos : JSON.stringify(row.fixture_photos ?? []);
        const beforeLen = origImagesStr.length + origSecStr.length + origFixStr.length;

        const parsedImages = typeof row.images === "string" ? (() => { try { return JSON.parse(row.images); } catch { return row.images; } })() : row.images;
        const parsedSec = typeof row.sector_data === "string" ? (() => { try { return JSON.parse(row.sector_data); } catch { return row.sector_data; } })() : row.sector_data;
        const parsedFix = typeof row.fixture_photos === "string" ? (() => { try { return JSON.parse(row.fixture_photos); } catch { return row.fixture_photos; } })() : row.fixture_photos;

        const cleanImages = await cleanDeepBase64(parsedImages, `re_${row.store_id}_${row.id}_img`);
        const cleanSec = await cleanDeepBase64(parsedSec, `re_${row.store_id}_${row.id}_sec`);
        const cleanFix = await cleanDeepBase64(parsedFix, `re_${row.store_id}_${row.id}_fix`);

        const nextImagesStr = JSON.stringify(cleanImages ?? []);
        const nextSecStr = JSON.stringify(cleanSec ?? {});
        const nextFixStr = JSON.stringify(cleanFix ?? []);
        const afterLen = nextImagesStr.length + nextSecStr.length + nextFixStr.length;

        await pool.query(
          `UPDATE real_estate_properties
           SET images = $1::jsonb, sector_data = $2::jsonb, fixture_photos = $3::jsonb
           WHERE id = $4`,
          [nextImagesStr, nextSecStr, nextFixStr, row.id]
        );
        cleanedListings++;
        freedBytes += Math.max(0, beforeLen - afterLen);
      }
    } catch (reErr: any) {
      console.warn("[clean-base64-bloat] real_estate_properties warning:", reErr?.message);
    }

    // 2. Clean enrakipsiz_slides inline base64 images
    try {
      const slideRows = await pool.query(
        `SELECT id, image_url FROM enrakipsiz_slides WHERE COALESCE(image_url, '') LIKE 'data:image/%' LIMIT 10`
      );
      for (const sRow of slideRows.rows) {
        const beforeLen = String(sRow.image_url || "").length;
        const cleanedUrl = await cleanDeepBase64(sRow.image_url, `enrakipsiz_slide_${sRow.id}`);
        if (cleanedUrl && cleanedUrl !== sRow.image_url) {
          await pool.query(`UPDATE enrakipsiz_slides SET image_url = $1 WHERE id = $2`, [cleanedUrl, sRow.id]);
          cleanedSlides++;
          freedBytes += Math.max(0, beforeLen - String(cleanedUrl).length);
        }
      }
    } catch (slErr: any) {
      console.warn("[clean-base64-bloat] enrakipsiz_slides warning:", slErr?.message);
    }

    // Count remaining listings with inline base64
    let remainingListingsWithBase64 = 0;
    try {
      const remRe = await pool.query(`
        SELECT COUNT(*)::INT AS cnt
        FROM real_estate_properties
        WHERE COALESCE(images::text, '') LIKE '%data:image/%'
           OR COALESCE(sector_data::text, '') LIKE '%data:image/%'
           OR COALESCE(fixture_photos::text, '') LIKE '%data:image/%'
      `);
      remainingListingsWithBase64 = Number(remRe.rows[0]?.cnt || 0);
    } catch {}

    // Clear public portal caches
    try {
      const { publicApiCache } = await import("./public");
      publicApiCache.del("marketplace_listings");
      publicApiCache.del("enrakipsiz_portal");
    } catch {}

    cachedSupabaseStatusTime = 0;

    res.json({
      success: true,
      cleanedListings,
      cleanedSlides,
      freedKB: parseFloat((freedBytes / 1024).toFixed(1)),
      remainingListingsWithBase64,
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e?.message || "Base64 temizleme hatası" });
  }
});

// SuperAdmin: Manage Stores (Slim projection avoids multi-MB JSONB blobs & API secrets in list payload)
router.get("/stores", async (req: any, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const rawOffset = Number(req.query.offset);
    const safeLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 2000) : 500;
    const safeOffset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;

    const stores = await pool.query(`
      SELECT
        s.id, s.name, s.slug, s.store_code, s.store_type, s.sub_sector, s.status, s.is_approved,
        s.plan, s.subscription_end, s.default_currency, s.language, s.parent_id, s.branch_name,
        s.custom_domain, s.custom_domain_status, s.contact_person, s.phone, s.whatsapp_number, s.email,
        s.address, s.country, s.logo_url, s.favicon_url,
        s.max_products, s.max_properties, s.max_vehicles, s.max_users, s.max_customers,
        s.hotel_module_enabled, s.bookstore_module_enabled, s.pharmacy_pool_enabled,
        s.is_enrakipsiz_featured, s.enrakipsiz_featured_order, s.enrakipsiz_featured_title,
        s.created_at, s.branding,
        (
          SELECT u.email FROM users u
          WHERE u.store_id = s.id AND u.role IN ('storeadmin', 'admin')
          ORDER BY CASE WHEN u.role = 'storeadmin' THEN 0 ELSE 1 END, u.id ASC LIMIT 1
        ) as admin_email
      FROM stores s
      ORDER BY s.id ASC
      LIMIT $1 OFFSET $2
    `, [safeLimit, safeOffset]);

    const normalized = stores.rows.map(row => {
      let br = row.branding;
      if (typeof br === 'string') {
        try { br = JSON.parse(br); } catch(e) { br = {}; }
      } else if (!br) {
        br = {};
      }
      const isHotel = Boolean(row.hotel_module_enabled || br.hotel_module_enabled || br.hotel_license_enabled);
      const isBook = Boolean(row.bookstore_module_enabled || br.bookstore_module_enabled);
      const isPharmacy = Boolean(row.pharmacy_pool_enabled || br.pharmacy_pool_enabled || br.pharmacy_license_enabled);
      const slimBranding = {
        store_name: br.store_name || row.name,
        name: br.name || row.name,
        store_type: br.store_type || row.store_type,
        store_concept: br.store_concept,
        logo_url: br.logo_url || row.logo_url,
        is_demo: Boolean(br.is_demo),
        hotel_module_enabled: isHotel,
        hotel_license_enabled: isHotel,
        bookstore_module_enabled: isBook,
        pharmacy_pool_enabled: isPharmacy,
        pharmacy_license_enabled: isPharmacy,
        sector_taxonomy_packages: br.sector_taxonomy_packages,
        page_layout_settings: br.page_layout_settings ? {
          sector: br.page_layout_settings.sector,
          store_concept: br.page_layout_settings.store_concept,
          is_book_store: br.page_layout_settings.is_book_store
        } : undefined
      };
      return {
        ...row,
        hotel_module_enabled: isHotel,
        hotel_license_enabled: isHotel,
        bookstore_module_enabled: isBook,
        pharmacy_pool_enabled: isPharmacy,
        pharmacy_license_enabled: isPharmacy,
        branding: slimBranding
      };
    });
    res.json(normalized);
  } catch (e: any) {
    console.error("GET /api/admin/stores error:", e?.message || e);
    res.status(500).json({ error: e?.message || "Failed to load stores" });
  }
});

// SuperAdmin: 1-click Toggle Hotel Concept
router.post("/stores/:id/toggle-hotel", async (req: any, res) => {
  const storeId = req.params.id;
  const { enabled } = req.body;
  try {
    const existing = await pool.query("SELECT hotel_module_enabled, branding FROM stores WHERE id = $1", [storeId]);
    if (existing.rows.length === 0) return res.status(404).json({ error: "Store not found" });

    let br = existing.rows[0].branding;
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch(e) { br = {}; }
    } else if (!br) {
      br = {};
    }

    const currentHotel = Boolean(existing.rows[0].hotel_module_enabled || br.hotel_module_enabled || br.hotel_license_enabled);
    const newStatus = enabled !== undefined ? Boolean(enabled) : !currentHotel;

    br.hotel_module_enabled = newStatus;
    br.hotel_license_enabled = newStatus;

    await pool.query(`
      UPDATE stores 
      SET hotel_module_enabled = $1, branding = $2 
      WHERE id = $3
    `, [newStatus, JSON.stringify(br), storeId]);

    res.json({ success: true, hotel_module_enabled: newStatus });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: 1-click Toggle Bookstore Concept
router.post("/stores/:id/toggle-bookstore", async (req: any, res) => {
  const storeId = req.params.id;
  const { enabled } = req.body;
  try {
    const existing = await pool.query("SELECT bookstore_module_enabled, branding FROM stores WHERE id = $1", [storeId]);
    if (existing.rows.length === 0) return res.status(404).json({ error: "Store not found" });

    let br = existing.rows[0].branding;
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch(e) { br = {}; }
    } else if (!br) {
      br = {};
    }

    const currentBookstore = Boolean(existing.rows[0].bookstore_module_enabled || br.bookstore_module_enabled || br.bookstore_license_enabled);
    const newStatus = enabled !== undefined ? Boolean(enabled) : !currentBookstore;

    br.bookstore_module_enabled = newStatus;
    br.bookstore_license_enabled = newStatus;
    
    // Automatically apply bookstore preset theme when enabled
    if (newStatus) {
      br.page_layout_settings = br.page_layout_settings || {};
      br.page_layout_settings.active_preset = 'bookstore_netflix';
      br.page_layout_settings.hero_layout = 'netflix_hero';
      br.page_layout_settings.section_style = 'horizontal_scroll';
      br.page_layout_settings.dark_mode = true;
    } else if (br.page_layout_settings?.active_preset === 'bookstore_netflix') {
      // Revert if explicitly disabling bookstore concept while bookstore theme is active
      br.page_layout_settings.active_preset = 'shoplp_minimal';
      br.page_layout_settings.hero_layout = 'grid_bento';
      br.page_layout_settings.section_style = 'grid_cards';
      br.page_layout_settings.dark_mode = false;
    }

    await pool.query(`
      UPDATE stores 
      SET bookstore_module_enabled = $1, branding = $2 
      WHERE id = $3
    `, [newStatus, JSON.stringify(br), storeId]);

    res.json({ success: true, bookstore_module_enabled: newStatus });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: 1-click Toggle Eczacılar Deposu (Pharmacy Directory Module) - Strict shopLP Retail Only
router.post("/stores/:id/toggle-pharmacy-pool", async (req: any, res) => {
  const storeId = req.params.id;
  const { enabled } = req.body || {};
  try {
    const existing = await pool.query(
      "SELECT id, store_type, sub_sector, pharmacy_pool_enabled, branding FROM stores WHERE id = $1",
      [storeId]
    );
    if (existing.rows.length === 0) return res.status(404).json({ error: "Store not found" });

    const row = existing.rows[0];
    let br = row.branding;
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch(e) { br = {}; }
    } else if (!br) {
      br = {};
    }

    const sectorType = String(row.store_type || br.store_type || "product").toLowerCase();
    const isRetail = sectorType === "product" || sectorType === "shop" || sectorType === "shoplp";
    if (!isRetail) {
      return res.status(400).json({
        error: "Sektörel İzolasyon Kuralı: Eczacılar Deposu modülü yalnızca shopLP perakende mağazalarında aktif edilebilir.",
      });
    }

    const currentPharmacy = Boolean(
      row.pharmacy_pool_enabled || br.pharmacy_pool_enabled || br.pharmacy_license_enabled
    );
    const newStatus = enabled !== undefined ? Boolean(enabled) : !currentPharmacy;

    br.pharmacy_pool_enabled = newStatus;
    br.pharmacy_license_enabled = newStatus;

    await pool.query(
      `UPDATE stores SET pharmacy_pool_enabled = $1, branding = $2 WHERE id = $3`,
      [newStatus, JSON.stringify(br), storeId]
    );

    res.json({ success: true, pharmacy_pool_enabled: newStatus });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/stores", async (req: any, res) => {
  const { 
    name, slug, address, contact_person, phone, country, email, subscription_end, 
    admin_email, admin_password, default_currency, language, plan, parent_id, store_type, sub_sector, hotel_module_enabled,
    status, is_approved, max_products, max_properties, max_vehicles, max_users, max_customers 
  } = req.body;

  const cleanSlug = (slug || "").trim().toLowerCase();
  const cleanAdminEmail = (admin_email || "").trim().toLowerCase();

  if (!name || !cleanSlug) {
    return res.status(400).json({ error: "Mağaza adı ve benzersiz slug alanı zorunludur." });
  }

  try {
    // 1. Pre-flight checks before transaction
    const existingSlug = await pool.query("SELECT id, name FROM stores WHERE LOWER(slug) = $1", [cleanSlug]);
    if (existingSlug.rows.length > 0) {
      return res.status(400).json({ error: `"${cleanSlug}" alan adı (slug) zaten "${existingSlug.rows[0].name}" mağazası tarafından kullanılıyor. Lütfen farklı bir slug belirleyiniz.` });
    }

    if (cleanAdminEmail) {
      const existingUser = await pool.query("SELECT id FROM users WHERE LOWER(email) = $1", [cleanAdminEmail]);
      if (existingUser.rows.length > 0) {
        return res.status(400).json({ error: `"${cleanAdminEmail}" e-posta adresi sistemde zaten kayıtlı. Lütfen farklı bir yönetici e-postası giriniz.` });
      }
    }

    // 2. Ensure serial sequences are safely aligned with MAX(id)
    try {
      await pool.query("SELECT setval(pg_get_serial_sequence('stores', 'id'), COALESCE((SELECT MAX(id) FROM stores), 1) + 1, false);");
      await pool.query("SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1) + 1, false);");
    } catch (seqErr) {
      console.warn("[Admin/Stores] Sequence alignment notice:", seqErr);
    }

    await pool.query("BEGIN");
    // Initialize branding based on store_type & store info
    const isCorporate = store_type === 'corporate_website';
    const isDeveloperProject = store_type === 'developer_project';
    const isBookstore = !!(req.body.store_concept === 'bookstore' || (Array.isArray(req.body.sector_taxonomy_packages) && req.body.sector_taxonomy_packages.includes('bookstore')));
    
    const defaultBranding = {
      store_name: name,
      name: name,
      contact_person: contact_person || '',
      phone: phone || '',
      address: address || '',
      email: email || '',
      country: country || 'TR',
      default_currency: default_currency || (isDeveloperProject ? 'GBP' : 'TRY'),
      language: language || 'tr',
      store_type: store_type || 'product',
      sub_sector: sub_sector || (isCorporate ? 'corporate_website' : isDeveloperProject ? 'developer_project' : null),
      hotel_module_enabled: !!hotel_module_enabled,
      hotel_license_enabled: !!hotel_module_enabled,
      bookstore_module_enabled: isBookstore,
      store_concept: isCorporate ? 'corporate_website' : isDeveloperProject ? 'developer_project' : (isBookstore ? 'bookstore' : 'product'),
      page_layout_settings: {
        sector: store_type || 'product',
        is_book_store: isBookstore
      }
    };

    const storeRes = await pool.query(
      `INSERT INTO stores (
        name, slug, address, contact_person, phone, country, email, subscription_end, 
        default_currency, language, plan, parent_id, store_type, sub_sector, hotel_module_enabled,
        status, is_approved, max_products, max_properties, max_vehicles, max_users, max_customers, branding
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23) RETURNING id`,
      [
        name, cleanSlug, address, contact_person, phone, country || 'TR', email, subscription_end, 
        default_currency || (isDeveloperProject ? 'GBP' : 'TRY'), language || 'tr', plan || 'free', parent_id || null, store_type || 'product', sub_sector || (isCorporate ? 'corporate_website' : isDeveloperProject ? 'developer_project' : null), !!hotel_module_enabled,
        status !== undefined ? status : 'approved',
        is_approved !== undefined ? is_approved : true,
        max_products !== undefined ? Number(max_products) : 100,
        max_properties !== undefined ? Number(max_properties) : (isDeveloperProject ? 500 : 20),
        max_vehicles !== undefined ? Number(max_vehicles) : 20,
        max_users !== undefined ? Number(max_users) : (isDeveloperProject ? 10 : 5),
        max_customers !== undefined ? Number(max_customers) : (isDeveloperProject ? 1000 : 5000),
        JSON.stringify(defaultBranding)
      ]
    );
    const storeId = storeRes.rows[0].id;
    
    const finalPassword = admin_password || "Admin123!";
    const hashedPassword = bcrypt.hashSync(finalPassword, 10);
    await pool.query("INSERT INTO users (store_id, email, password, role) VALUES ($1, $2, $3, $4)", [storeId, cleanAdminEmail || `admin@${cleanSlug}.com`, hashedPassword, "storeadmin"]);
    await pool.query("COMMIT");

    // If this is a projectLP (Construction Project Developer) store, initialize its developer_companies record
    if (isDeveloperProject) {
      try {
        await pool.query(
          `INSERT INTO developer_companies (
            store_id, company_code, company_name, headquarters_region, license_grade,
            contact_director, phone, email, website, drive_folder_id, drive_folder_url,
            default_commission_rate, lead_protection_days, option_hold_hours, active_projects_count
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
          [
            storeId,
            `DEV-${storeId}`,
            name,
            address || 'Girne / Esentepe, KKTC',
            '1. Sınıf Müteahhitlik & Gayrimenkul Proje Geliştirme',
            contact_person || 'Proje Satış Direktörlüğü',
            phone || '+90 548 860 00 00',
            email || cleanAdminEmail || `b2b@${cleanSlug}.com`,
            `https://lookprice.net/s/${cleanSlug}`,
            '1oZDbLanKWW2ZkfF6WQkfRU2rlDyn0fDM',
            'https://drive.google.com/drive/folders/1oZDbLanKWW2ZkfF6WQkfRU2rlDyn0fDM',
            8,
            60,
            72,
            5
          ]
        );
        // Automatically set/provision all agencies from Central Global Agency Pool for this new projectLP store
        await syncGlobalPoolToStore(storeId);
      } catch (devErr) {
        console.warn("[Admin/Stores] Could not seed initial developer_companies row:", devErr);
      }
    }

    // Sector Taxonomy Packages: Only seed if the operator EXPLICITLY selected packages.
    // If the operator selects NO packages, store starts with ZERO categories (clean slate).
    if (!store_type || store_type === "product") {
      const selectedPkgs = Array.isArray(req.body.sector_taxonomy_packages)
        ? req.body.sector_taxonomy_packages
        : [];
      if (selectedPkgs.length > 0) {
        try {
          await seedStoreSectorTaxonomy(storeId, selectedPkgs, req.user?.id);
        } catch (taxErr) {
          console.warn("Could not seed initial sector taxonomy for new store:", taxErr);
        }
      }
    }

    res.json({ success: true, storeId, slug: cleanSlug });
  } catch (e: any) {
    await pool.query("ROLLBACK");
    console.error("[Admin/Stores] Store creation failed:", e);
    let errorMsg = e.message || "Mağaza kaydedilirken beklenmeyen bir hata oluştu.";
    if (e.message?.includes("stores_slug_key")) {
      errorMsg = `"${cleanSlug}" alan adı (slug) zaten başka bir mağaza tarafından kullanılıyor.`;
    } else if (e.message?.includes("users_email_key")) {
      errorMsg = `"${cleanAdminEmail}" e-posta adresi zaten kullanımda.`;
    } else if (e.message?.includes("stores_pkey")) {
      errorMsg = "Veritabanı sıra numarası güncellendi. Lütfen formu tekrar kaydediniz.";
    }
    res.status(400).json({ error: errorMsg });
  }
});

router.put("/stores/:id", async (req: any, res) => {
  const { 
    name, slug, address, contact_person, phone, country, email, subscription_end, 
    default_currency, language, admin_password, plan, parent_id, store_type, sub_sector, hotel_module_enabled,
    status, is_approved, max_products, max_properties, max_vehicles, max_users, max_customers 
  } = req.body;
  try {
    await pool.query("BEGIN");

    // Fetch existing store to update branding object
    const existingStore = await pool.query("SELECT store_type, hotel_module_enabled, slug, email, branding FROM stores WHERE id = $1", [req.params.id]);
    if (existingStore.rows.length === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({ error: "Mağaza bulunamadı." });
    }
    let currentBranding = existingStore.rows[0]?.branding;
    
    if (typeof currentBranding === 'string') {
      try { currentBranding = JSON.parse(currentBranding); } catch (e) { currentBranding = {}; }
    } else if (!currentBranding) {
      currentBranding = {};
    }

    // Always keep store details in branding JSON synchronized with store record
    delete currentBranding.plan;
    delete currentBranding.max_products;
    delete currentBranding.max_properties;
    delete currentBranding.max_vehicles;
    delete currentBranding.max_users;
    delete currentBranding.max_customers;
    currentBranding.store_name = name;
    currentBranding.name = name;
    currentBranding.contact_person = contact_person || '';
    currentBranding.phone = phone || '';
    currentBranding.address = address || '';
    currentBranding.email = email || '';
    currentBranding.country = country || 'TR';
    currentBranding.default_currency = default_currency || 'TRY';
    currentBranding.language = language || 'tr';
    currentBranding.store_type = store_type || 'product';
    currentBranding.sub_sector = sub_sector || null;

    const isHotelRequested = hotel_module_enabled !== undefined 
      ? Boolean(hotel_module_enabled) 
      : Boolean(existingStore.rows[0]?.hotel_module_enabled || currentBranding.hotel_module_enabled || currentBranding.hotel_license_enabled);

    currentBranding.hotel_module_enabled = isHotelRequested;
    currentBranding.hotel_license_enabled = isHotelRequested;
    if (!currentBranding.page_layout_settings) currentBranding.page_layout_settings = {};
    currentBranding.page_layout_settings.sector = store_type || 'product';

    await pool.query(`
      UPDATE stores 
      SET name = $1, slug = $2, address = $3, contact_person = $4, phone = $5, country = $6, email = $7, subscription_end = $8, 
          default_currency = $9, language = $10, plan = $11, parent_id = $12, store_type = $13, sub_sector = $14, hotel_module_enabled = $15,
          status = $16, is_approved = $17, max_products = $18, max_properties = $19, max_vehicles = $20, max_users = $21, max_customers = $22,
          branding = $23
      WHERE id = $24
    `, [
      name, slug, address, contact_person, phone, country || 'TR', email, subscription_end, 
      default_currency || 'TRY', language || 'tr', plan || 'free', parent_id || null, store_type || 'product', sub_sector || null, isHotelRequested,
      status !== undefined ? status : 'approved',
      is_approved !== undefined ? is_approved : true,
      max_products !== undefined ? Number(max_products) : 100,
      max_properties !== undefined ? Number(max_properties) : 20,
      max_vehicles !== undefined ? Number(max_vehicles) : 20,
      max_users !== undefined ? Number(max_users) : 5,
      max_customers !== undefined ? Number(max_customers) : 5000,
      JSON.stringify(currentBranding),
      req.params.id
    ]);

    const trimmedAdminPassword = typeof admin_password === "string" ? admin_password.trim() : "";
    const requestedAdminEmail = typeof req.body.admin_email === "string" ? req.body.admin_email.trim().toLowerCase() : "";

    if (trimmedAdminPassword.length > 0) {
      const hashedPassword = bcrypt.hashSync(trimmedAdminPassword, 10);
      const pwUpdateRes = await pool.query(`
        UPDATE users 
        SET password = $1,
            is_active = true,
            role = CASE WHEN role = 'admin' THEN 'storeadmin' ELSE role END
        WHERE store_id = $2 AND role IN ('storeadmin', 'admin')
      `, [hashedPassword, req.params.id]);

      if (!pwUpdateRes.rowCount || pwUpdateRes.rowCount === 0) {
        const targetSlug = String(slug || existingStore.rows[0]?.slug || `store${req.params.id}`).trim().toLowerCase();
        const fallbackAdminEmail = requestedAdminEmail || String(email || existingStore.rows[0]?.email || `admin@${targetSlug}.com`).trim().toLowerCase();
        const existingEmailRes = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1", [fallbackAdminEmail]);
        if (existingEmailRes.rows.length > 0) {
          await pool.query(
            `UPDATE users SET password = $1, store_id = $2, role = 'storeadmin', is_active = true WHERE id = $3`,
            [hashedPassword, req.params.id, existingEmailRes.rows[0].id]
          );
        } else {
          await pool.query(
            `INSERT INTO users (store_id, email, password, role, is_active) VALUES ($1, $2, $3, 'storeadmin', true)`,
            [req.params.id, fallbackAdminEmail, hashedPassword]
          );
        }
      }
    }

    await pool.query("COMMIT");

    if ((!store_type || store_type === "product") && Array.isArray(req.body.sector_taxonomy_packages) && req.body.sector_taxonomy_packages.length > 0) {
      try {
        await seedStoreSectorTaxonomy(Number(req.params.id), req.body.sector_taxonomy_packages, req.user?.id);
      } catch (taxErr) {
        console.warn("Could not update sector taxonomy for store:", taxErr);
      }
    }

    res.json({ success: true });
  } catch (e: any) {
    await pool.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  }
});

router.post("/stores/:id/enrakipsiz-featured", async (req: any, res) => {
  const { is_enrakipsiz_featured, enrakipsiz_featured_order, enrakipsiz_featured_title } = req.body;
  try {
    await pool.query(`
      UPDATE stores
      SET is_enrakipsiz_featured = $1,
          enrakipsiz_featured_order = $2,
          enrakipsiz_featured_title = $3
      WHERE id = $4
    `, [is_enrakipsiz_featured, enrakipsiz_featured_order || 0, enrakipsiz_featured_title || null, req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// SuperAdmin: Get Full Multi-Tenant Store Config
router.get("/stores/:id/config", async (req: any, res) => {
  const { id } = req.params;
  try {
    const storeRes = await pool.query(`
      SELECT s.*, 
             (
               SELECT u.email FROM users u
               WHERE u.store_id = s.id AND u.role IN ('storeadmin', 'admin')
               ORDER BY CASE WHEN u.role = 'storeadmin' THEN 0 ELSE 1 END, u.id ASC
               LIMIT 1
             ) as admin_email,
             (SELECT COUNT(*)::INT FROM products WHERE store_id = s.id) as product_count,
             (SELECT COUNT(*)::INT FROM vehicles WHERE store_id = s.id) as vehicle_count,
             (SELECT COUNT(*)::INT FROM real_estate WHERE store_id = s.id) as property_count,
             (SELECT COUNT(*)::INT FROM users WHERE store_id = s.id) as user_count,
             (SELECT COUNT(*)::INT FROM customers WHERE store_id = s.id) as customer_count
      FROM stores s 
      WHERE s.id = $1
    `, [id]);

    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    const store = storeRes.rows[0];
    let br = store.branding;
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch(e) { br = {}; }
    } else if (!br) {
      br = {};
    }

    const isHotel = Boolean(store.hotel_module_enabled || br.hotel_module_enabled || br.hotel_license_enabled);
    const isBookstore = Boolean(store.bookstore_module_enabled || br.bookstore_module_enabled || br.bookstore_license_enabled);
    const isPharmacy = Boolean(store.pharmacy_pool_enabled || br.pharmacy_pool_enabled || br.pharmacy_license_enabled);

    res.json({
      store: {
        ...store,
        hotel_module_enabled: isHotel,
        hotel_license_enabled: isHotel,
        bookstore_module_enabled: isBookstore,
        bookstore_license_enabled: isBookstore,
        pharmacy_pool_enabled: isPharmacy,
        pharmacy_license_enabled: isPharmacy,
        branding: {
          ...br,
          hotel_module_enabled: isHotel,
          hotel_license_enabled: isHotel,
          bookstore_module_enabled: isBookstore,
          bookstore_license_enabled: isBookstore,
          pharmacy_pool_enabled: isPharmacy,
          pharmacy_license_enabled: isPharmacy
        }
      }
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: Update Multi-Tenant Store Config (Branding, Design, Integrations, Limits)
router.put("/stores/:id/config", async (req: any, res) => {
  const { id } = req.params;
  const { 
    name, slug, email, phone, address, contact_person, country, default_currency, language, plan,
    status, is_approved, subscription_end, store_type, sub_sector,
    max_products, max_properties, max_vehicles, max_users, max_customers,
    custom_domain,
    branding,
    hotel_module_enabled,
    bookstore_module_enabled,
    pharmacy_pool_enabled
  } = req.body;

  try {
    await pool.query("BEGIN");
    const existing = await pool.query("SELECT * FROM stores WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({ error: "Store not found" });
    }

    const currentStore = existing.rows[0];
    let currentBr = currentStore.branding;
    if (typeof currentBr === 'string') {
      try { currentBr = JSON.parse(currentBr); } catch(e) { currentBr = {}; }
    } else if (!currentBr) {
      currentBr = {};
    }

    // Merge branding safely
    const updatedBranding = {
      ...currentBr,
      ...(branding || {}),
      store_name: name || branding?.store_name || currentBr.store_name || currentStore.name,
      name: name || branding?.name || currentBr.name || currentStore.name,
      phone: phone !== undefined ? phone : (currentBr.phone || currentStore.phone),
      email: email !== undefined ? email : (currentBr.email || currentStore.email),
      address: address !== undefined ? address : (currentBr.address || currentStore.address),
      contact_person: contact_person !== undefined ? contact_person : (currentBr.contact_person || currentStore.contact_person),
      country: country || currentBr.country || currentStore.country || 'TR',
      default_currency: default_currency || currentBr.default_currency || currentStore.default_currency || 'TRY',
      language: language || currentBr.language || currentStore.language || 'tr',
      store_type: store_type || currentBr.store_type || currentStore.store_type || 'product',
      sub_sector: sub_sector !== undefined ? sub_sector : (currentBr.sub_sector || currentStore.sub_sector)
    };
    delete updatedBranding.plan;
    delete updatedBranding.max_products;
    delete updatedBranding.max_properties;
    delete updatedBranding.max_vehicles;
    delete updatedBranding.max_users;
    delete updatedBranding.max_customers;

    // Strict Sector Isolation for Marketplaces: only retail (shopLP) can have marketplaces
    const isRetail = (store_type || currentStore.store_type) === 'product' || !(store_type || currentStore.store_type);
    if (!isRetail) {
      if (updatedBranding.marketplaces) {
        delete updatedBranding.marketplaces;
      }
    }

    const isHotel = hotel_module_enabled !== undefined ? Boolean(hotel_module_enabled) : Boolean(currentStore.hotel_module_enabled || currentBr.hotel_module_enabled);
    const isBookstore = bookstore_module_enabled !== undefined ? Boolean(bookstore_module_enabled) : Boolean(currentStore.bookstore_module_enabled || currentBr.bookstore_module_enabled);
    const isPharmacy = isRetail
      ? (pharmacy_pool_enabled !== undefined ? Boolean(pharmacy_pool_enabled) : Boolean(currentStore.pharmacy_pool_enabled || currentBr.pharmacy_pool_enabled))
      : false;

    updatedBranding.hotel_module_enabled = isHotel;
    updatedBranding.hotel_license_enabled = isHotel;
    updatedBranding.bookstore_module_enabled = isBookstore;
    updatedBranding.bookstore_license_enabled = isBookstore;
    updatedBranding.pharmacy_pool_enabled = isPharmacy;
    updatedBranding.pharmacy_license_enabled = isPharmacy;

    if (!updatedBranding.page_layout_settings) {
      updatedBranding.page_layout_settings = {};
    }
    updatedBranding.page_layout_settings.sector = store_type || currentStore.store_type || 'product';

    await pool.query(`
      UPDATE stores
      SET name = COALESCE($1, name),
          slug = COALESCE($2, slug),
          email = COALESCE($3, email),
          phone = COALESCE($4, phone),
          address = COALESCE($5, address),
          contact_person = COALESCE($6, contact_person),
          country = COALESCE($7, country),
          default_currency = COALESCE($8, default_currency),
          language = COALESCE($9, language),
          plan = COALESCE($10, plan),
          status = COALESCE($11, status),
          is_approved = COALESCE($12, is_approved),
          subscription_end = COALESCE($13, subscription_end),
          store_type = COALESCE($14, store_type),
          sub_sector = $15,
          max_products = COALESCE($16, max_products),
          max_properties = COALESCE($17, max_properties),
          max_vehicles = COALESCE($18, max_vehicles),
          max_users = COALESCE($19, max_users),
          max_customers = COALESCE($20, max_customers),
          custom_domain = $21,
          hotel_module_enabled = $22,
          bookstore_module_enabled = $23,
          pharmacy_pool_enabled = $24,
          branding = $25
      WHERE id = $26
    `, [
      name || null,
      slug || null,
      email || null,
      phone || null,
      address || null,
      contact_person || null,
      country || null,
      default_currency || null,
      language || null,
      plan || null,
      status || null,
      is_approved !== undefined ? is_approved : null,
      subscription_end || null,
      store_type || null,
      sub_sector !== undefined ? sub_sector : null,
      max_products !== undefined ? Number(max_products) : null,
      max_properties !== undefined ? Number(max_properties) : null,
      max_vehicles !== undefined ? Number(max_vehicles) : null,
      max_users !== undefined ? Number(max_users) : null,
      max_customers !== undefined ? Number(max_customers) : null,
      custom_domain !== undefined ? custom_domain : currentStore.custom_domain,
      isHotel,
      isBookstore,
      isPharmacy,
      JSON.stringify(updatedBranding),
      id
    ]);

    // Record audit log
    await pool.query(`
      INSERT INTO audit_logs (store_id, user_id, action, details)
      VALUES ($1, $2, 'SUPERADMIN_UPDATE_STORE_CONFIG', $3)
    `, [id, req.user.id, JSON.stringify({ updated_by: req.user.email, store_id: id, updated_at: new Date() })]).catch(() => {});

    await pool.query("COMMIT");
    res.json({ success: true, branding: updatedBranding });
  } catch (e: any) {
    await pool.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  }
});

// SuperAdmin: Clone Design/Configuration Preset to Store
router.post("/stores/:id/clone-config", async (req: any, res) => {
  const { id } = req.params;
  const { presetKey } = req.body;

  try {
    const existing = await pool.query("SELECT * FROM stores WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    const currentStore = existing.rows[0];
    let br = currentStore.branding;
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch(e) { br = {}; }
    } else if (!br) {
      br = {};
    }

    // Preset configurations
    const presets: Record<string, any> = {
      shoplp_minimal: {
        theme_color: "#0f172a",
        primary_color: "#0f172a",
        accent_color: "#3b82f6",
        active_preset: "shoplp_minimal",
        page_layout_settings: {
          active_preset: "shoplp_minimal",
          hero_layout: "grid_bento",
          section_style: "grid_cards",
          dark_mode: false,
          font_family: "Inter",
          sector: "product"
        }
      },
      modern_tech: {
        theme_color: "#2563eb",
        primary_color: "#2563eb",
        accent_color: "#06b6d4",
        active_preset: "modern_tech",
        page_layout_settings: {
          active_preset: "modern_tech",
          hero_layout: "fullscreen_slider",
          section_style: "grid_cards",
          dark_mode: true,
          font_family: "Outfit",
          sector: "product"
        }
      },
      bookstore_netflix: {
        theme_color: "#e11d48",
        primary_color: "#e11d48",
        accent_color: "#f59e0b",
        active_preset: "bookstore_netflix",
        bookstore_module_enabled: true,
        bookstore_license_enabled: true,
        page_layout_settings: {
          active_preset: "bookstore_netflix",
          hero_layout: "netflix_hero",
          section_style: "horizontal_scroll",
          dark_mode: true,
          font_family: "Plus Jakarta Sans",
          sector: "bookstore"
        }
      },
      luxury_auto: {
        theme_color: "#d97706",
        primary_color: "#d97706",
        accent_color: "#f59e0b",
        active_preset: "luxury_auto",
        page_layout_settings: {
          active_preset: "luxury_auto",
          hero_layout: "cinematic_video",
          section_style: "luxury_grid",
          dark_mode: true,
          font_family: "Plus Jakarta Sans",
          sector: "automotive"
        }
      },
      real_estate_idx: {
        theme_color: "#0284c7",
        primary_color: "#0284c7",
        accent_color: "#38bdf8",
        active_preset: "real_estate_idx",
        page_layout_settings: {
          active_preset: "real_estate_idx",
          hero_layout: "map_search_hero",
          section_style: "split_map_grid",
          dark_mode: false,
          font_family: "Inter",
          sector: "real_estate"
        }
      },
      horeca_bistro: {
        theme_color: "#ea580c",
        primary_color: "#ea580c",
        accent_color: "#f97316",
        active_preset: "horeca_bistro",
        page_layout_settings: {
          active_preset: "horeca_bistro",
          hero_layout: "qr_menu_hero",
          section_style: "menu_categories",
          dark_mode: false,
          font_family: "Poppins",
          sector: "cafe_restaurant"
        }
      },
      corporate_executive: {
        theme_color: "#4f46e5",
        primary_color: "#4f46e5",
        accent_color: "#6366f1",
        active_preset: "corporate_executive",
        page_layout_settings: {
          active_preset: "corporate_executive",
          hero_layout: "executive_hero",
          section_style: "corporate_sections",
          dark_mode: false,
          font_family: "Plus Jakarta Sans",
          sector: "corporate_website"
        }
      }
    };

    const targetPreset = presets[presetKey] || presets.shoplp_minimal;
    const mergedBranding = {
      ...br,
      ...targetPreset,
      page_layout_settings: {
        ...(br.page_layout_settings || {}),
        ...targetPreset.page_layout_settings
      }
    };

    await pool.query("UPDATE stores SET branding = $1 WHERE id = $2", [JSON.stringify(mergedBranding), id]);
    res.json({ success: true, branding: mergedBranding });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/stores/:id/delete", async (req: any, res) => {
  const storeId = Number(req.params.id);
  const { password } = req.body || {};

  if (!Number.isFinite(storeId) || storeId <= 0) {
    return res.status(400).json({ error: "Geçersiz mağaza ID." });
  }
  if (!password) {
    return res.status(400).json({ error: "Admin şifresi zorunludur." });
  }

  try {
    // 1. Verify admin password
    const admin = await pool.query("SELECT password FROM users WHERE id = $1", [req.user.id]);
    if (!admin.rows[0] || !bcrypt.compareSync(String(password), admin.rows[0].password)) {
      return res.status(401).json({ error: "Admin şifresi hatalı." });
    }

    const storeCheck = await pool.query("SELECT id, name, slug FROM stores WHERE id = $1", [storeId]);
    if (storeCheck.rows.length === 0) {
      return res.status(404).json({ error: "Silinecek mağaza bulunamadı." });
    }
    const targetStore = storeCheck.rows[0];

    // 2. Single round-trip server-side PL/pgSQL cascade delete (executes entirely inside PostgreSQL in <200ms)
    await pool.query(
      `
      DO $body$
      DECLARE
        v_store_id INT := $1;
        r RECORD;
        fk RECORD;
        v_pass INT;
      BEGIN
        -- Protect superadmin users & detach child branches
        BEGIN
          UPDATE public.users SET store_id = NULL WHERE store_id = v_store_id AND role = 'superadmin';
        EXCEPTION WHEN OTHERS THEN NULL;
        END;

        BEGIN
          UPDATE public.stores SET parent_id = NULL WHERE parent_id = v_store_id;
        EXCEPTION WHEN OTHERS THEN NULL;
        END;

        -- Pass 1: Delete 2nd-level child tables referencing 1st-level store tables via FK constraints
        FOR fk IN
          SELECT
            child_cls.relname AS child_table,
            child_att.attname AS child_col,
            parent_cls.relname AS parent_table,
            parent_att.attname AS parent_col,
            sc.column_name AS store_col
          FROM pg_constraint con
          JOIN pg_class child_cls ON child_cls.oid = con.conrelid
          JOIN pg_namespace child_nsp ON child_nsp.oid = child_cls.relnamespace
          JOIN pg_class parent_cls ON parent_cls.oid = con.confrelid
          JOIN pg_attribute child_att ON child_att.attrelid = con.conrelid AND child_att.attnum = con.conkey[1]
          JOIN pg_attribute parent_att ON parent_att.attrelid = con.confrelid AND parent_att.attnum = con.confkey[1]
          JOIN information_schema.columns sc
            ON sc.table_schema = 'public'
           AND sc.table_name = parent_cls.relname
           AND sc.column_name IN ('store_id', 'branch_id', 'from_store_id', 'to_store_id', 'source_store_id', 'target_store_id', 'tenant_id', 'root_store_id')
          WHERE con.contype = 'f'
            AND child_nsp.nspname = 'public'
            AND child_cls.relname NOT IN ('stores', 'users')
            AND parent_cls.relname <> 'stores'
        LOOP
          BEGIN
            EXECUTE format(
              'DELETE FROM public.%I WHERE %I IN (SELECT %I FROM public.%I WHERE %I::text = $1::text)',
              fk.child_table, fk.child_col, fk.parent_col, fk.parent_table, fk.store_col
            ) USING v_store_id;
          EXCEPTION WHEN OTHERS THEN NULL;
          END;
        END LOOP;

        -- Pass 2 & 3: Delete from all BASE TABLEs having store/branch/tenant columns
        FOR v_pass IN 1..2 LOOP
          FOR r IN
            SELECT c.table_name, c.column_name, c.data_type
            FROM information_schema.columns c
            JOIN information_schema.tables t
              ON t.table_schema = c.table_schema AND t.table_name = c.table_name
            WHERE c.table_schema = 'public'
              AND t.table_type = 'BASE TABLE'
              AND c.table_name <> 'stores'
              AND c.column_name IN (
                'store_id', 'branch_id', 'from_store_id', 'to_store_id',
                'source_store_id', 'target_store_id', 'tenant_id', 'root_store_id'
              )
          LOOP
            BEGIN
              IF r.table_name = 'users' THEN
                EXECUTE format(
                  'DELETE FROM public.%I WHERE %I::text = $1::text AND COALESCE(role, '''') <> ''superadmin''',
                  r.table_name, r.column_name
                ) USING v_store_id;
              ELSIF r.data_type IN ('integer', 'bigint', 'smallint') THEN
                EXECUTE format(
                  'DELETE FROM public.%I WHERE %I = $1',
                  r.table_name, r.column_name
                ) USING v_store_id;
              ELSE
                EXECUTE format(
                  'DELETE FROM public.%I WHERE %I::text = $1::text',
                  r.table_name, r.column_name
                ) USING v_store_id;
              END IF;
            EXCEPTION WHEN OTHERS THEN NULL;
            END;
          END LOOP;
        END LOOP;

        -- Finally delete the store itself
        DELETE FROM public.stores WHERE id = v_store_id;
      END
      $body$;
      `.replace("$1", String(Math.floor(storeId)))
    );

    // Invalidate public caches for the deleted store
    try {
      const { invalidateStorePublicCache } = await import("./public");
      await invalidateStorePublicCache(storeId, targetStore.slug);
    } catch {}

    res.json({ success: true, deletedId: storeId, deletedName: targetStore.name });
  } catch (e: any) {
    console.error("Error deleting store:", e);
    const detail = e?.detail ? ` (${e.detail})` : "";
    res.status(400).json({ error: `${e?.message || "Mağaza silinemedi"}${detail}` });
  }
});

router.post("/stores/bulk-subscription", async (req: any, res) => {
  const { storeIds, days } = req.body;
  if (!storeIds || !Array.isArray(storeIds) || !days) return res.status(400).json({ error: "Invalid data" });

  try {
    await pool.query("BEGIN");
    for (const id of storeIds) {
      await pool.query(`
        UPDATE stores 
        SET subscription_end = COALESCE(subscription_end, CURRENT_DATE) + ($1 || ' days')::INTERVAL 
        WHERE id = $2
      `, [days, id]);
    }
    await pool.query("COMMIT");
    res.json({ success: true });
  } catch (e) {
    await pool.query("ROLLBACK");
    res.status(500).json({ error: "Bulk update failed" });
  }
});

let leadsAndRegTablesEnsured = false;
async function ensureLeadsAndRegistrationTables() {
  if (leadsAndRegTablesEnsured) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        store_name TEXT,
        phone TEXT,
        email TEXT,
        status TEXT DEFAULT 'new',
        probability INT DEFAULT 50,
        notes TEXT,
        store_type TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS registration_requests (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        store_name TEXT,
        store_slug TEXT,
        store_type TEXT,
        status TEXT DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    leadsAndRegTablesEnsured = true;
  } catch (err: any) {
    console.error("Error ensuring leads/registration tables:", err?.message);
  }
}

// Admin: Leads Management
router.get("/leads", async (req: any, res) => {
  try {
    await ensureLeadsAndRegistrationTables();
    const leads = await pool.query("SELECT * FROM leads ORDER BY created_at DESC");
    res.json(leads.rows);
  } catch (e: any) {
    console.error("GET /api/admin/leads error:", e?.message);
    res.json([]);
  }
});

router.put("/leads/:id", async (req: any, res) => {
  const { status, probability, notes } = req.body;
  try {
    await pool.query(
      "UPDATE leads SET status = $1, probability = $2, notes = $3 WHERE id = $4",
      [status, probability, notes, req.params.id]
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/leads/:id", async (req: any, res) => {
  try {
    await pool.query("DELETE FROM leads WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    console.error("Delete lead error:", e);
    res.status(400).json({ error: e.message });
  }
});

// Admin: Registration Requests
router.get("/registration-requests", async (req: any, res) => {
  try {
    await ensureLeadsAndRegistrationTables();
    const requests = await pool.query("SELECT * FROM registration_requests ORDER BY created_at DESC");
    res.json(requests.rows);
  } catch (e: any) {
    console.error("GET /api/admin/registration-requests error:", e?.message);
    res.json([]);
  }
});

router.post("/stores/:id/custom-domain", async (req: any, res) => {
  const { id } = req.params;
  const { domain } = req.body;
  if (!domain) return res.status(400).json({ error: "Domain required" });

  try {
    const { cloudflareService } = await import("../src/services/cloudflareService");
    
    // 1. Create Zone
    const zoneResult = await cloudflareService.createZone(domain);
    const zoneId = zoneResult.id;
    const nameServers = zoneResult.name_servers;

    // 2. Add DNS Records (A record to Render, CNAME for www) - PROXIED for Origin Rules
    await cloudflareService.addDnsRecord(zoneId, "A", "@", "216.24.57.1", false);
    await cloudflareService.addDnsRecord(zoneId, "CNAME", "www", "lookprice-2bpv.onrender.com", true);

    // 3. Setup Origin Rules to handle Host header override for Render
    await cloudflareService.setupOriginRules(zoneId, "lookprice-2bpv.onrender.com");

    // 4. Ensure SSL mode is set to "full" to prevent 502/redirect loops
    await cloudflareService.setZoneSslMode(zoneId, "full");

    // 5. Save to database
    await pool.query(
      "UPDATE stores SET custom_domain = $1, custom_domain_status = $2, cf_zone_id = $3, cf_name_servers = $4 WHERE id = $5",
      [domain, zoneResult.status || 'pending', zoneId, JSON.stringify(nameServers), id]
    );
    
    res.json({ success: true, name_servers: nameServers, status: zoneResult.status });
  } catch (e: any) {
    console.error(`POST /api/admin/stores/${id}/custom-domain error:`, e);
    res.status(400).json({ error: e.message });
  }
});

router.get("/stores/:id/custom-domain/status", async (req: any, res) => {
  const { id } = req.params;
  try {
    const storeRes = await pool.query("SELECT custom_domain, cf_zone_id, custom_domain_status, cf_name_servers FROM stores WHERE id = $1", [id]);
    const store = storeRes.rows[0];
    if (!store?.custom_domain || !store?.cf_zone_id) {
      return res.json({ success: true, domain: store?.custom_domain || null, status: 'none' });
    }

    const { cloudflareService } = await import("../src/services/cloudflareService");
    const zoneStatus = await cloudflareService.getZoneStatus(store.cf_zone_id);
    
    if (zoneStatus.status !== store.custom_domain_status) {
      await pool.query("UPDATE stores SET custom_domain_status = $1 WHERE id = $2", [zoneStatus.status, id]);
      store.custom_domain_status = zoneStatus.status;
    }
    
    res.json({ 
      success: true, 
      domain: store.custom_domain, 
      status: store.custom_domain_status,
      name_servers: store.cf_name_servers 
    });
  } catch (e: any) {
    console.error(`GET /api/admin/stores/${id}/custom-domain/status error:`, e);
    res.status(400).json({ error: e.message });
  }
});

router.post("/stores/:id/custom-domain/manual", async (req: any, res) => {
  const { id } = req.params;
  const { domain } = req.body;
  if (!domain) return res.status(400).json({ error: "Domain required" });

  try {
    await pool.query(
      "UPDATE stores SET custom_domain = $1, custom_domain_status = $2 WHERE id = $3",
      [domain, 'manual', id]
    );
    res.json({ success: true, message: "Domain saved manually" });
  } catch (e: any) {
    console.error(`POST /api/admin/stores/${id}/custom-domain/manual error:`, e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/registration-requests/:id/approve", async (req: any, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const requestRes = await client.query("SELECT * FROM registration_requests WHERE id = $1", [id]);
    const request = requestRes.rows[0];
    if (!request) throw new Error("Request not found");
    if (request.status !== 'pending') throw new Error("Request already processed");

    // 1. Create Store
    const slug = request.store_name.toLowerCase().replace(/[^a-z0-9]/g, "-") + "-" + Math.random().toString(36).substring(2, 5);
    const storeType = request.store_type || 'product';
    
    // Initialize branding based on store_type
    const defaultBranding = {
      store_name: request.store_name,
      store_type: storeType,
      page_layout_settings: {
        sector: storeType
      }
    };

    const storeRes = await client.query(
      `INSERT INTO stores (
        name, slug, address, contact_person, phone, email, default_currency, language, plan, country, subscription_end, store_type, branding
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_DATE + INTERVAL '1 year', $11, $12) RETURNING id`,
      [request.store_name, slug, request.address, request.company_title, request.phone, request.username, request.currency, request.language, request.plan || 'free', request.country || 'TR', storeType, JSON.stringify(defaultBranding)]
    );
    const storeId = storeRes.rows[0].id;

    // 2. Create User
    const hashedPassword = bcrypt.hashSync(request.password, 10);
    await client.query("INSERT INTO users (store_id, email, password, role) VALUES ($1, $2, $3, $4)", [storeId, request.username, hashedPassword, "storeadmin"]);

    // 3. Import Products if any
    if (request.upload_method === 'excel' && request.excel_data && request.mapping) {
      const products = request.excel_data;
      const mapping = request.mapping;
      for (const p of products) {
        const barcode = String(p[mapping.barcode] || "");
        const name = String(p[mapping.name] || "");
        const price = parseFloat(p[mapping.price]) || 0;
        const description = String(p[mapping.description] || "");
        
        if (barcode && name) {
          await client.query(
            "INSERT INTO products (store_id, barcode, name, price, currency, description) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING",
            [storeId, barcode, name, price, request.currency, description]
          );
        }
      }
    }

    // 4. Update request status
    await client.query("UPDATE registration_requests SET status = 'approved' WHERE id = $1", [id]);

    await client.query("COMMIT");
    res.json({ success: true, slug });
  } catch (e: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

router.post("/registration-requests/:id/reject", async (req: any, res) => {
  try {
    await pool.query("UPDATE registration_requests SET status = 'rejected' WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/registration-requests/:id", async (req: any, res) => {
  try {
    await pool.query("DELETE FROM registration_requests WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

let enrakipsizTablesEnsured = false;
export async function ensureEnrakipsizTables() {
  if (enrakipsizTablesEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrakipsiz_settings (
      id INT PRIMARY KEY,
      portal_title TEXT,
      portal_description TEXT,
      announcement TEXT,
      primary_color TEXT DEFAULT '#4f46e5',
      footer_text TEXT,
      portal_domain TEXT
    );
  `);
  
  // Seed settings if not exists
  const settingsCheck = await pool.query("SELECT id FROM enrakipsiz_settings WHERE id = 1");
  if (settingsCheck.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_settings (id, portal_title, portal_description, announcement, primary_color, footer_text, portal_domain, theme_style, font_family, layout_sections, custom_css)
      VALUES (1, 'Seçkin Mağazalardan Rakipsiz Teklifler & İlanlar', 'Oto galeri, emlak ofisleri ve premium e-ticaret markalarının en güncel, doğrulanmış ilanlarını tek bir ekranda canlı olarak inceleyin.', 'Sadece portal müşterilerine lüks gayrimenkul ve araç alımlarında 12 ila 36 ay vadede kişiye özel oranlı prestij kredisi ve takas desteği.', '#ea580c', '© 2026 Enrakipsiz.com. Tüm hakları saklıdır.', 'enrakipsiz.com', 'dark_gold', 'Inter', '["hero","announcement","sponsors","vehicles","properties"]', '')
    `);
  } else {
    // Ensure column exists for existing tables
    await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS portal_domain TEXT").catch(() => {});
    await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS theme_style TEXT DEFAULT 'dark_gold'").catch(() => {});
    await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS font_family TEXT DEFAULT 'Inter'").catch(() => {});
    await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS layout_sections TEXT DEFAULT '[\"hero\",\"announcement\",\"sponsors\",\"vehicles\",\"properties\"]'").catch(() => {});
    await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS custom_css TEXT DEFAULT ''").catch(() => {});
  }

  // Ensure SEO, Logo & Analytic columns exist in enrakipsiz_settings
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS portal_logo_url TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS seo_title TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS seo_description TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS seo_keywords TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS favicon_url TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS google_analytics_id TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS google_tag_manager_id TEXT").catch(() => {});
  await pool.query("ALTER TABLE enrakipsiz_settings ADD COLUMN IF NOT EXISTS google_search_console_id TEXT").catch(() => {});

  // Ensure Featured Stores columns exist in stores table
  await pool.query("ALTER TABLE stores ADD COLUMN IF NOT EXISTS is_enrakipsiz_featured BOOLEAN DEFAULT FALSE").catch(() => {});
  await pool.query("ALTER TABLE stores ADD COLUMN IF NOT EXISTS enrakipsiz_featured_order INTEGER DEFAULT 0").catch(() => {});
  await pool.query("ALTER TABLE stores ADD COLUMN IF NOT EXISTS enrakipsiz_featured_title TEXT").catch(() => {});

  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrakipsiz_slides (
      id SERIAL PRIMARY KEY,
      image_url TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT,
      badge TEXT,
      accent TEXT DEFAULT 'from-indigo-500 to-purple-500',
      type TEXT,
      link_url TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrakipsiz_ads (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      broker TEXT,
      description TEXT,
      profit_badge TEXT,
      action_text TEXT DEFAULT 'Anında Başvur',
      link_url TEXT,
      media_type TEXT DEFAULT 'image',
      media_url TEXT,
      position TEXT DEFAULT 'middle',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default slides if empty
  const slidesCheck = await pool.query("SELECT id FROM enrakipsiz_slides LIMIT 1");
  if (slidesCheck.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_slides (image_url, title, subtitle, description, badge, accent, type, is_active)
      VALUES 
      ('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80', 'Prestij Sahibi Seçkin Malikaneler', 'DENİZE SIFIR AKDENİZ VE BOĞAZ YALILARI', 'Eşsiz manzaralara, tam güvenlik donanımına ve modern mimari çizgilere sahip en değerli akredite portföy.', 'Elite Properties', 'from-amber-400 to-yellow-500', 'real_estate', TRUE),
      ('https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=80', 'Zamanın Ötesinde Bir Başyapıt', 'HAUTE-HORLOGERIE SINIRLI SAYI SAATLER', 'Dünya mirası butik markaların özel koleksiyoncu serisi mekanik saatlerini ve nadide aksesuarlarını keşfedin.', 'Grand Boutique', 'from-purple-500 to-pink-500', 'product', TRUE)
    `);
  }

  // Seed default ads if empty
  const adsCheck = await pool.query("SELECT id FROM enrakipsiz_ads LIMIT 1");
  if (adsCheck.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_ads (title, broker, description, profit_badge, action_text, link_url, media_type, media_url, position, is_active)
      VALUES
      ('Enrakipsiz Özel Taşıt & Konut Finansmanı', 'LOOKPRICE BANK PARTNERS', 'Sadece portal müşterilerine lüks gayrimenkul ve araç alımlarında 12 ila 36 ay vadede kişiye özel oranlı prestij kredisi ve takas desteği.', '%1.19 Tercihli Faiz', 'Anında Başvur', '', 'image', 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=400&q=80', 'middle', TRUE),
      ('7/24 VIP Concierge & Ekspertiz Sigortası', 'LOOKPRICE LUXURY CARE', 'Satın aldığınız tüm araç veya villalar için adrese teslimat, noter takibi, sigorta poliçesi ve 12 ay mekanik garanti paketi avantajları.', 'Full Teminat Güvencesi', 'Hizmeti İncele', '', 'image', 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=400&q=80', 'middle', TRUE),
      ('Burada Yer Alın: Aylık 1.2M+ Nitelikli Ziyaretçi', 'ENRAKİPSİZ SPONSOR NETWORK', 'Markanızı, projenizi veya özel hizmetlerinizi portalımızda sergileyerek doğrudan Alıcı ve Satıcı premium kitleyle buluşturun.', 'Yüksek Prestij & Dönüşüm', 'Sponsor Ol', '', 'image', '', 'middle', TRUE)
    `);
  }

  // Create and Seed enrakipsiz_videos table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrakipsiz_videos (
      id SERIAL PRIMARY KEY,
      product_key TEXT NOT NULL,
      page_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      youtube_id TEXT,
      duration TEXT,
      cover_img TEXT,
      is_live BOOLEAN DEFAULT TRUE,
      order_index INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `).catch((err) => console.error("Error creating enrakipsiz_videos:", err));

  const videosCheck = await pool.query("SELECT id FROM enrakipsiz_videos LIMIT 1");
  if (videosCheck.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('shoplp', 'lookprice_net', 'ShopLP - Akıllı Perakende ve Hızlı POS', 'Perakende mağazaları, marketler ve bakkallar için barkodlu satış, stok takibi, e-fatura ve cari hesap otomasyonu.', 'bdbXezbS35c', '1:15', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('autolp', 'lookprice_net', 'AutoLP - Bulut Tabanlı Oto Galeri Yönetimi', 'Oto galeriler için araç portföyü, tramer kayıtları, sözleşme şablonları, otomatik ilan yayınlama ve muhasebe takibi.', 'bdbXezbS35c', '1:30', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80', TRUE, 1),
      ('restatelp', 'lookprice_net', 'RestateLP - Dijital Emlak Ofisi & Portföy', 'Emlak ofisleri için gayrimenkul yönetimi, harita entegrasyonu, yetki sözleşmeleri ve otomatik enrakipsiz.com ilanı.', 'bdbXezbS35c', '1:45', 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80', TRUE, 2),
      ('horecalp', 'lookprice_net', 'HoReCaLP - Restoran ve Cafe Adisyon Sistemi', 'Kafe, restoran ve barlar için masadan sipariş, QR dijital menü, mutfak hazırlık paneli, kurye takibi ve reçeteli stok.', 'bdbXezbS35c', '1:24', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80', TRUE, 3),
      ('booklp', 'lookprice_net', 'BookLP - Sinematik Kitap & Yayınevi Vitrini', 'Kitapçılar ve yayınevleri için Netflix tarzı vitrin, ISBN/barkodlu arama, yazar/yayınevi filtreleri ve kesintisiz eser gezintisi.', 'fAtoVImD_28', '1:30', 'https://images.unsplash.com/photo-1507842229450-76c20f18837e?auto=format&fit=crop&w=1200&q=80', TRUE, 4),
      ('hotellp', 'lookprice_net', 'HotelLP - Butik Otel & Rezervasyon Vitrini', 'Butik otel ve konaklama işletmeleri için oda tipi vitrini, lüks olanaklar, interaktif doluluk takvimi ve anlık WhatsApp rezervasyon teyidi.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', FALSE, 5),
      
      ('pos', 'horecalp', 'Adisyon & Hızlı POS', 'Garson el terminalleri ve kasa POS ekranının canlı kullanım görünümü. Masaların adisyon açılışı, sipariş ekleme and masa durumlarının anlık güncellenmesi.', 'bdbXezbS35c', '1:24', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('qr_menu', 'horecalp', 'Temassız QR Menü Entegrasyonu', 'Müşteri gözünden temassız masadan sipariş ve interaktif dijital menü deneyimi. Ürün detayları ve varyasyonlar.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('kitchen_screen', 'horecalp', 'Dijital Mutfak Ekranı', 'Mutfak hazırlık paneli kullanımı. Siparişlerin departman bazlı (Mutfak, Bar, Fırın) ayrışması ve anlık mutfak paneli.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('stock_recipe', 'horecalp', 'Reçete & Stok Takibi', 'Hammadde bazlı milimetrik reçete (BOM) tanımlama ve satış anında depodan otomatik düşüş süreçlerinin yönetim paneli görünümü.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding enrakipsiz_videos:", err));
  }

  // Ensure individual page type videos are seeded if missing
  const shoplpCount = await pool.query("SELECT id FROM enrakipsiz_videos WHERE page_type = 'shoplp' LIMIT 1");
  if (shoplpCount.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('shop_sale', 'shoplp', 'Hızlı Barkodlu Satış & POS', 'Mağaza içi hızlı barkod okuma, anlık sepet ve nakit/kart tahsilat süreçlerinin detaylı canlı kullanımı.', 'bdbXezbS35c', '1:15', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('shop_invoice', 'shoplp', 'E-Fatura & E-Arşiv Entegrasyonu', 'Tek tıkla resmi e-fatura veya e-arşiv fatura düzenleme, müşteriye SMS/E-posta ile iletim ve entegratör entegrasyonu.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('shop_stock', 'shoplp', 'Stok & Depo Yönetimi', 'Kritik stok seviye uyarıları, varyantlı ürün takibi, toplu stok güncelleme ve depo giriş/çıkış hareketleri.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('shop_ledger', 'shoplp', 'Cari Hesap & Veresiye Takibi', 'Müşteri ve tedarikçi cari kartları oluşturma, veresiye borç limitleri, vade takibi ve hesap ekstresi paylaşımı.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding shoplp videos:", err));
  }

  const autolpCount = await pool.query("SELECT id FROM enrakipsiz_videos WHERE page_type = 'autolp' LIMIT 1");
  if (autolpCount.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('auto_portfolio', 'autolp', 'Araç Portföyü & Tramer Kaydı', 'Marka, model, donanım paketleri ve detaylı tramer/boya-değişen bilgilerinin sisteme eklenmesi ve takibi.', 'bdbXezbS35c', '1:30', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('auto_contract', 'autolp', 'Noter Satış & Konsinye Sözleşmesi', 'Tek tıkla resmi noter satış, konsinye (araç teslimat) ve kapora sözleşmelerinin dinamik basımı ve arşivlenmesi.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('auto_showcase', 'autolp', 'Dijital Vitrin & Sosyal Medya Paylaşımı', 'Eklenen araç ilanlarının anında galeri kurumsal web sitesinde ve sosyal medyadaki lüks şablonlarla otomatik paylaşımı.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1562577309-4932fdd64cd1?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('auto_finance', 'autolp', 'Alış-Satış & Cari Finans Takibi', 'Konsinye ve öz-mal araçların alış/satış kâr-zarar tabloları, vergi hesaplamaları ve genel kasa gider raporları.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding autolp videos:", err));
  }

  const restatelpCount = await pool.query("SELECT id FROM enrakipsiz_videos WHERE page_type = 'restatelp' LIMIT 1");
  if (restatelpCount.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('restate_portfolio', 'restatelp', 'Gayrimenkul Portföy CRM & Arşiv', 'Konut, ticari ve tarla/arsa portföylerinin koçan tipi, tapu bilgileri ve mülk sahibi detayları ile eksiksiz kaydı.', 'bdbXezbS35c', '1:45', 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('restate_calendar', 'restatelp', 'Yer Gösterim & Randevu Planlayıcı', 'Brokerlar ve danışmanlar arası ortak yer gösterme takvimi, müşteri saha randevuları ve randevu çakışma uyarıları.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('restate_signature', 'restatelp', 'Dijital Biyometrik İmzalama', 'Yer gösterme formları, kiralama ve kapora ön-sözleşmelerinin tablet/telefonda ıslak biyometrik imza ile imzalatılması.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('restate_design', 'restatelp', 'Ofis Vitrin Afiş & Kolaj Tasarımı', 'Tek tıkla portföy bilgilerini ofis vitrin afişine veya sosyal medya şablonlarına (Satıldı/Kiralandı şeritli) dökme.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding restatelp videos:", err));
  }

  const booklpCount = await pool.query("SELECT id FROM enrakipsiz_videos WHERE page_type = 'booklp' LIMIT 1");
  if (booklpCount.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('book_web', 'booklp', 'BookLP Web Sitesi & Sinematik Kitap Vitrini', 'Kitapçılar ve yayınevleri için online vitrin, ISBN/barkodlu arama, yazar/yayınevi filtreleri ve kesintisiz eser gezintisi.', 'fAtoVImD_28', '1:30', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
      ('book_isbn', 'booklp', 'ISBN / Barkod ile Akıllı Kitap Kartı Oluşturma', 'Operatörün ISBN barkodunu okutmasıyla yazar, çevirmen, yayınevi ve basım yılı alanlarının otomatik dolması ve vitrine anında yansıması.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1507842229450-76c20f18837e?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('book_author', 'booklp', 'Yazar & Yayınevi Sayfaları', 'Yazar biyografileri, yayınlanan eserler, imza günleri ve yayınevi özel koleksiyon vitrinleri.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1495640388908-05fa85288e61?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('book_showcase', 'booklp', 'Sinematik Vitrin & Alıntı Paylaşımı', 'Kitaplardan popüler alıntılarla sosyal medya kartları üretimi ve okuma listeleri.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding booklp videos:", err));
  }

  const hotellpCount = await pool.query("SELECT id FROM enrakipsiz_videos WHERE page_type = 'hotellp' LIMIT 1");
  if (hotellpCount.rows.length === 0) {
    await pool.query(`
      INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
      VALUES
      ('hotel_booking', 'hotellp', 'Oda Tipi, Olanaklar & Doluluk Takvimi', 'Süit oda tipinin seçilmesi, kişi kapasitesi ve olanakların işaretlenmesi, takvim üzerinden müsaitlik kontrolü ve anlık rezervasyon akışı.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', FALSE, 0),
      ('hotel_whatsapp', 'hotellp', 'Otomatik WhatsApp Onay Kuponu', 'Misafire özel QR kodlu rezervasyon voucher belgesi ve WhatsApp API ile anlık konfirmasyon mesajı iletimi.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
      ('hotel_cleaning', 'hotellp', 'Kat Hizmetleri & Oda Temizlik Paneli', 'Oda temizlik durumları (Temiz, Kirli, Bakımda) ve kat şefi görev atamaları.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80', FALSE, 2),
      ('hotel_channel', 'hotellp', 'Kanal Yöneticisi & Fiyat Matrisi', 'Sezonluk dinamik gecelik fiyatlar, hafta sonu çarpanları ve minimum konaklama kuralı tanımları.', NULL, 'Yakında', 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80', FALSE, 3)
    `).catch((err) => console.error("Error seeding hotellp videos:", err));
  }

  // Create lookprice_references table (Customer Web Showcases & References on lookprice.net)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lookprice_references (
      id SERIAL PRIMARY KEY,
      store_id INTEGER NULL,
      company_name TEXT NOT NULL,
      sector TEXT NOT NULL DEFAULT 'product',
      logo_url TEXT,
      website_url TEXT,
      city TEXT,
      badge_text TEXT,
      description TEXT,
      primary_color TEXT DEFAULT '#4f46e5',
      is_featured BOOLEAN DEFAULT TRUE,
      is_active BOOLEAN DEFAULT TRUE,
      order_index INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `).catch((err) => console.error("Error creating lookprice_references:", err));

  // Create lookprice_partners table (Official Partners, MySoft, Integrators & Announcements)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lookprice_partners (
      id SERIAL PRIMARY KEY,
      partner_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'e_transformation',
      logo_url TEXT,
      website_url TEXT,
      badge_text TEXT,
      announcement_title TEXT,
      description TEXT,
      brand_color TEXT DEFAULT '#4f46e5',
      is_highlighted BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      order_index INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `).catch((err) => console.error("Error creating lookprice_partners:", err));

  // Remove legacy ISM or combined placeholder rows if present
  await pool.query(`
    DELETE FROM lookprice_partners
    WHERE partner_name ILIKE '%İSM Teknoloji%'
       OR partner_name ILIKE '%ISM Teknoloji%'
       OR partner_name IN ('N11 & Pazarama & Amazon TR', 'iyzico & PayTR', 'Google Merchant & Meta Business', 'MySoft Dijital Dönüşüm', 'Trendyol Pazaryeri')
  `).catch(() => {});

  const partnersCount = await pool.query("SELECT id FROM lookprice_partners LIMIT 2");
  if (partnersCount.rows.length <= 1) {
    await pool.query("DELETE FROM lookprice_partners").catch(() => {});
    await pool.query(`
      INSERT INTO lookprice_partners (partner_name, category, logo_url, website_url, badge_text, announcement_title, description, brand_color, is_highlighted, is_active, order_index)
      VALUES
      ('MySoft', 'partnership', '', 'https://www.mysoft.com.tr', '', 'e-Fatura, e-Arşiv & e-İrsaliye Özel Entegratörü', 'Doğrudan GİB lisanslı API bağlantısı ile tek tıkla e-Belge gönderimi, canlı mükellef sorgulama ve gelen fatura senkronizasyonu.', '#0284c7', TRUE, TRUE, 1),
      ('iyzico', 'partnership', '', 'https://www.iyzico.com', '', 'BDDK Lisanslı Sanal POS & Ödeme Altyapısı', 'Mağaza web vitrinleri ve online tahsilatlarda 3D Secure korumalı, tüm banka kartlarıyla uyumlu taksitli ödeme geçidi.', '#1e40af', TRUE, TRUE, 2),
      ('PayPal', 'partnership', '', 'https://www.paypal.com', '', 'Küresel Online Tahsilat & Döviz Ödeme Geçidi', 'Yurt dışı satışlar, çoklu döviz (USD, EUR, GBP) tahsilatları ve uluslararası e-ticaret ödemeleri için doğrudan entegrasyon.', '#003087', TRUE, TRUE, 3),
      ('PayTR', 'partnership', '', 'https://www.paytr.com', '', 'Sanal POS & Linkle Tahsilat Çözümleri', 'E-ticaret ve B2B cari tahsilat süreçlerinde hızlı sanal POS ve güvenli ödeme altyapısı.', '#0f766e', TRUE, TRUE, 4),
      ('Trendyol', 'marketplace', '', 'https://www.trendyol.com', '', 'Katalog, Anlık Stok, Fiyat & Sipariş Akışı', 'Otomatik kategori eşleştirme, döviz kuruna duyarlı fiyat güncelleme ve gelen siparişlerin tek tıkla faturaya dönüştürülmesi.', '#f27a1a', FALSE, TRUE, 10),
      ('Hepsiburada', 'marketplace', '', 'https://www.hepsiburada.com', '', 'Barkodlu Ürün, Stok & Sipariş Entegrasyonu', 'Hepsiburada V3 API üzerinden ürün aktarımı, komisyon takibi ve çift yönlü merkezi stok kontrolü.', '#ff6000', FALSE, TRUE, 11),
      ('N11', 'marketplace', '', 'https://www.n11.com', '', 'Mağaza Katalog & Anlık Stok Senkronizasyonu', 'SOAP/REST servisleri ile varyantlı ürün yönetimi, otomatik stok düşümü ve sipariş senkronizasyonu.', '#5c2d91', FALSE, TRUE, 12),
      ('Pazarama', 'marketplace', '', 'https://www.pazarama.com', '', 'Ürün Kataloğu & Sipariş Otomasyonu', 'İş Bankası grup pazaryeri Pazarama ile tam uyumlu ürün, fiyat ve sipariş entegrasyonu.', '#e11d48', FALSE, TRUE, 13),
      ('Amazon Türkiye', 'marketplace', '', 'https://www.amazon.com.tr', '', 'Merkezi Envanter & Döviz Bazlı Fiyatlama', 'Amazon SP-API altyapısı ile barkod bazlı envanter ve sipariş yönetimi.', '#ff9900', FALSE, TRUE, 14),
      ('Google', 'tech_integration', '', 'https://merchants.google.com', '', 'Merchant Center XML, Analytics 4 & Harita Servisleri', 'Google Alışveriş canlı XML ürün beslemesi, GA4 dönüşüm takibi, Tag Manager ve etkileşimli harita altyapısı.', '#4285f4', FALSE, TRUE, 20),
      ('Meta', 'tech_integration', '', 'https://business.facebook.com', '', 'Instagram Mağaza, Facebook Katalog & Pixel API', 'Sosyal medya mağazaları için otomatik ürün senkronizasyonu ve dönüşüm izleme entegrasyonu.', '#0668E1', FALSE, TRUE, 21),
      ('Cloudflare', 'tech_integration', '', 'https://www.cloudflare.com', '', 'Küresel CDN, SSL & DDoS Koruma Katmanı', 'Tüm mağaza web siteleri ve özel alan adları için uçtan uca SSL sertifikasyonu, önbellekleme ve siber güvenlik.', '#f38020', FALSE, TRUE, 22),
      ('TCMB', 'tech_integration', '', 'https://www.tcmb.gov.tr', '', 'Günlük Döviz Alış & Çapraz Kur Otomasyonu', 'Merkez Bankası resmi bülteninden otomatik ForexBuying kur çekimi ve çoklu para birimi değerlemesi.', '#1e293b', FALSE, TRUE, 23)
    `).catch((err) => console.error("Error seeding lookprice_partners:", err));
  }

  const refsCount = await pool.query("SELECT id FROM lookprice_references LIMIT 1");
  if (refsCount.rows.length === 0) {
    try {
      // Seed real active HQ stores first (excluding demo accounts)
      const realStores = await pool.query(`
        SELECT id, name, slug, store_type, logo_url, custom_domain, primary_color, address, branding
        FROM stores
        WHERE parent_id IS NULL
          AND (status = 'active' OR status IS NULL)
          AND slug NOT ILIKE '%demo%'
        ORDER BY id DESC
        LIMIT 8
      `);
      let orderIdx = 0;
      for (const st of realStores.rows) {
        let br: any = st.branding || {};
        if (typeof br === 'string') {
          try { br = JSON.parse(br); } catch (_) { br = {}; }
        }
        const compName = br.store_name || st.name || st.slug;
        const sector = st.store_type || br.store_type || 'product';
        const webUrl = st.custom_domain ? `https://${st.custom_domain.replace(/^https?:\/\//, '')}` : `/s/${st.slug}`;
        const city = br.city || br.district || (st.address ? String(st.address).split('/').pop()?.trim().slice(0, 25) : 'Türkiye');
        const sectorBadge =
          sector === 'real_estate' ? 'Gayrimenkul Portföy & Harita Vitrini' :
          sector === 'motor_vehicle' || sector === 'automotive' ? 'Oto Galeri & Filo Vitrini' :
          sector === 'cafe_restaurant' ? 'QR Dijital Menü & Adisyon POS' :
          sector === 'corporate_website' ? 'Kurumsal Web & Hizmet Vitrini' :
          'Perakende E-Ticaret & Hızlı POS';
        await pool.query(`
          INSERT INTO lookprice_references (store_id, company_name, sector, logo_url, website_url, city, badge_text, description, primary_color, is_featured, is_active, order_index)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, TRUE, $10)
        `, [
          st.id,
          compName,
          sector,
          st.logo_url || br.logo_url || '',
          webUrl,
          city || 'Türkiye',
          sectorBadge,
          `${compName} tüm dijital vitrin, stok, cari ve operasyon süreçlerinde LookPrice bulut altyapısını tercih etmektedir.`,
          st.primary_color || br.primary_color || '#4f46e5',
          orderIdx++
        ]);
      }
    } catch (seedRefErr) {
      console.error("Error seeding lookprice_references:", seedRefErr);
    }
  }

  enrakipsizTablesEnsured = true;
}

router.get("/enrakipsiz/settings", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const settings = await pool.query("SELECT * FROM enrakipsiz_settings WHERE id = 1");
    const slides = await pool.query("SELECT * FROM enrakipsiz_slides ORDER BY id ASC");
    const ads = await pool.query("SELECT * FROM enrakipsiz_ads ORDER BY id ASC");
    res.json({
      settings: settings.rows[0],
      slides: slides.rows,
      ads: ads.rows
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/enrakipsiz/settings", async (req: any, res) => {
  const { 
    portal_title, 
    portal_description, 
    announcement, 
    primary_color, 
    footer_text, 
    portal_domain,
    portal_logo_url,
    theme_style,
    font_family,
    layout_sections,
    custom_css,
    seo_title,
    seo_description,
    seo_keywords,
    favicon_url,
    google_analytics_id,
    google_tag_manager_id,
    google_search_console_id
  } = req.body;
  try {
    await ensureEnrakipsizTables();
    await pool.query(`
      UPDATE enrakipsiz_settings
      SET portal_title = $1, 
          portal_description = $2, 
          announcement = $3, 
          primary_color = $4, 
          footer_text = $5, 
          portal_domain = $6,
          portal_logo_url = $7,
          theme_style = $8,
          font_family = $9,
          layout_sections = $10,
          custom_css = $11,
          seo_title = $12,
          seo_description = $13,
          seo_keywords = $14,
          favicon_url = $15,
          google_analytics_id = $16,
          google_tag_manager_id = $17,
          google_search_console_id = $18
      WHERE id = 1
    `, [
      portal_title, 
      portal_description, 
      announcement, 
      primary_color, 
      footer_text, 
      portal_domain,
      portal_logo_url || null,
      theme_style || 'dark_gold',
      font_family || 'Inter',
      layout_sections || '["hero","announcement","sponsors","vehicles","properties"]',
      custom_css || '',
      seo_title || null,
      seo_description || null,
      seo_keywords || null,
      favicon_url || null,
      google_analytics_id || null,
      google_tag_manager_id || null,
      google_search_console_id || null
    ]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/enrakipsiz/slides", async (req: any, res) => {
  const { id, image_url, title, subtitle, description, badge, accent, type, link_url, is_active } = req.body;
  try {
    await ensureEnrakipsizTables();
    if (id) {
      await pool.query(`
        UPDATE enrakipsiz_slides
        SET image_url = $1, title = $2, subtitle = $3, description = $4, badge = $5, accent = $6, type = $7, link_url = $8, is_active = $9
        WHERE id = $10
      `, [image_url, title, subtitle, description, badge, accent, type, link_url, is_active, id]);
    } else {
      await pool.query(`
        INSERT INTO enrakipsiz_slides (image_url, title, subtitle, description, badge, accent, type, link_url, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [image_url, title, subtitle, description, badge, accent, type, link_url, is_active]);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/enrakipsiz/slides/:id", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    await pool.query("DELETE FROM enrakipsiz_slides WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/enrakipsiz/ads", async (req: any, res) => {
  const { id, title, broker, description, profit_badge, action_text, link_url, media_type, media_url, position, is_active } = req.body;
  try {
    await ensureEnrakipsizTables();
    if (id) {
      await pool.query(`
        UPDATE enrakipsiz_ads
        SET title = $1, broker = $2, description = $3, profit_badge = $4, action_text = $5, link_url = $6, media_type = $7, media_url = $8, position = $9, is_active = $10
        WHERE id = $11
      `, [title, broker, description, profit_badge, action_text, link_url, media_type, media_url, position, is_active, id]);
    } else {
      await pool.query(`
        INSERT INTO enrakipsiz_ads (title, broker, description, profit_badge, action_text, link_url, media_type, media_url, position, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [title, broker, description, profit_badge, action_text, link_url, media_type, media_url, position, is_active]);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/enrakipsiz/ads/:id", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    await pool.query("DELETE FROM enrakipsiz_ads WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Video Management Routes
router.get("/enrakipsiz/videos", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const result = await pool.query("SELECT * FROM enrakipsiz_videos ORDER BY page_type ASC, order_index ASC, id ASC");
    const extractYtId = (raw: any): string | null => {
      const str = String(raw || "").trim();
      if (!str) return null;
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
      const m = str.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/i);
      return m ? m[1] : str;
    };
    const rows = (result.rows || []).map((row: any) => {
      const cleanYtId = extractYtId(row.youtube_id);
      let cleanCover = String(row.cover_img || "").trim();
      if (cleanCover && /(?:youtu\.be\/|youtube\.com\/)/i.test(cleanCover) && !/img\.youtube\.com|i\.ytimg\.com/i.test(cleanCover)) {
        const coverYtId = extractYtId(cleanCover) || cleanYtId;
        cleanCover = coverYtId && /^[a-zA-Z0-9_-]{11}$/.test(coverYtId)
          ? `https://img.youtube.com/vi/${coverYtId}/hqdefault.jpg`
          : "";
      }
      return {
        ...row,
        youtube_id: cleanYtId,
        cover_img: cleanCover || row.cover_img
      };
    });
    res.json(rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/enrakipsiz/videos", async (req: any, res) => {
  const { id, product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index } = req.body;
  try {
    await ensureEnrakipsizTables();
    const extractYtId = (raw: any): string | null => {
      const str = String(raw || "").trim();
      if (!str) return null;
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
      const m = str.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/i);
      return m ? m[1] : str;
    };
    const cleanYtId = extractYtId(youtube_id);
    let cleanCover = String(cover_img || "").trim();
    if (cleanCover && /(?:youtu\.be\/|youtube\.com\/)/i.test(cleanCover) && !/img\.youtube\.com|i\.ytimg\.com/i.test(cleanCover)) {
      const coverYtId = extractYtId(cleanCover) || cleanYtId;
      cleanCover = coverYtId && /^[a-zA-Z0-9_-]{11}$/.test(coverYtId)
        ? `https://img.youtube.com/vi/${coverYtId}/hqdefault.jpg`
        : "";
    }
    if (!cleanCover && cleanYtId && /^[a-zA-Z0-9_-]{11}$/.test(cleanYtId)) {
      cleanCover = `https://img.youtube.com/vi/${cleanYtId}/hqdefault.jpg`;
    }
    if (id) {
      await pool.query(`
        UPDATE enrakipsiz_videos
        SET product_key = $1, page_type = $2, title = $3, description = $4, youtube_id = $5, duration = $6, cover_img = $7, is_live = $8, order_index = $9
        WHERE id = $10
      `, [product_key, page_type, title, description, cleanYtId, duration, cleanCover, is_live, order_index, id]);
    } else {
      await pool.query(`
        INSERT INTO enrakipsiz_videos (product_key, page_type, title, description, youtube_id, duration, cover_img, is_live, order_index)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [product_key, page_type, title, description, cleanYtId, duration, cleanCover, is_live, order_index]);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/enrakipsiz/videos/:id", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    await pool.query("DELETE FROM enrakipsiz_videos WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/clean-gunes-plaza", async (req: any, res) => {
  try {
    const storeRes = await pool.query(
      "SELECT id, name, slug FROM stores WHERE slug ILIKE '%gunes%' OR name ILIKE '%Güneş Plaza%' OR name ILIKE '%Gunes Plaza%'"
    );
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Güneş Plaza store not found" });
    }

    const storeIds = storeRes.rows.map(s => s.id);
    console.log("[Clean Güneş Plaza] Found stores:", storeRes.rows);

    await pool.query("DELETE FROM quotation_items WHERE quotation_id IN (SELECT id FROM quotations WHERE store_id = ANY($1))", [storeIds]);
    await pool.query("DELETE FROM quotations WHERE store_id = ANY($1)", [storeIds]);

    await pool.query("DELETE FROM sale_items WHERE sale_id IN (SELECT id FROM sales WHERE store_id = ANY($1))", [storeIds]);
    await pool.query("DELETE FROM sale_payments WHERE sale_id IN (SELECT id FROM sales WHERE store_id = ANY($1))", [storeIds]);
    await pool.query("DELETE FROM sales WHERE store_id = ANY($1)", [storeIds]);

    await pool.query("DELETE FROM sales_invoice_items WHERE sales_invoice_id IN (SELECT id FROM sales_invoices WHERE store_id = ANY($1))", [storeIds]);
    await pool.query("DELETE FROM sales_invoices WHERE store_id = ANY($1)", [storeIds]);

    await pool.query("DELETE FROM current_account_transactions WHERE store_id = ANY($1)", [storeIds]);

    res.json({ success: true, message: "Güneş Plaza teklif, satış ve cari hesap verileri (ürünler korunarak) başarıyla silindi.", stores: storeRes.rows });
  } catch (e: any) {
    console.error("Clean Güneş Plaza error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/clean-store-transactions", async (req: any, res) => {
  const rawIds = Array.isArray(req.body?.storeIds)
    ? req.body.storeIds
    : (req.body?.storeId ? [req.body.storeId] : []);
  const storeIds = rawIds.map((id: any) => Number(id)).filter((n: number) => Number.isFinite(n) && n > 0);
  if (storeIds.length === 0) {
    return res.status(400).json({ error: "Lütfen sıfırlanacak mağaza ID listesi (storeIds) belirtin." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const storesRes = await client.query(
      "SELECT id, name, slug, store_type FROM stores WHERE id = ANY($1)",
      [storeIds]
    );
    if (storesRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Belirtilen mağazalar bulunamadı." });
    }

    const { recalculateProductStockFromLedger } = await import("./store/products");
    const affectedProdRes = await client.query(
      `SELECT DISTINCT store_id, product_id FROM stock_movements
       WHERE store_id = ANY($1)
         AND product_id IS NOT NULL AND product_id > 0
         AND (sale_id IS NOT NULL OR source IN ('pos', 'web', 'sale') OR invoice_type = 'sales' OR invoice_id IN (SELECT id FROM sales_invoices WHERE store_id = ANY($1)))`,
      [storeIds]
    );

    const safeDel = async (sql: string, params: any[]) => {
      await client.query("SAVEPOINT sp_clean");
      try {
        const r = await client.query(sql, params);
        await client.query("RELEASE SAVEPOINT sp_clean");
        return r.rowCount || 0;
      } catch {
        await client.query("ROLLBACK TO SAVEPOINT sp_clean");
        return 0;
      }
    };

    const counts: Record<string, number> = {};
    counts.stock_movements = await safeDel(
      `DELETE FROM stock_movements
       WHERE store_id = ANY($1)
         AND (sale_id IS NOT NULL OR source IN ('pos', 'web', 'sale') OR invoice_type = 'sales' OR invoice_id IN (SELECT id FROM sales_invoices WHERE store_id = ANY($1)))`,
      [storeIds]
    );
    counts.quotation_items = await safeDel("DELETE FROM quotation_items WHERE quotation_id IN (SELECT id FROM quotations WHERE store_id = ANY($1))", [storeIds]);
    counts.quotations = await safeDel("DELETE FROM quotations WHERE store_id = ANY($1)", [storeIds]);
    counts.procurements = await safeDel("DELETE FROM procurements WHERE store_id = ANY($1) OR sale_id IN (SELECT id FROM sales WHERE store_id = ANY($1))", [storeIds]);
    counts.return_requests = await safeDel("DELETE FROM return_requests WHERE store_id = ANY($1)", [storeIds]);
    counts.sale_items = await safeDel("DELETE FROM sale_items WHERE sale_id IN (SELECT id FROM sales WHERE store_id = ANY($1))", [storeIds]);
    counts.sale_payments = await safeDel("DELETE FROM sale_payments WHERE sale_id IN (SELECT id FROM sales WHERE store_id = ANY($1))", [storeIds]);
    counts.sales_invoice_items = await safeDel("DELETE FROM sales_invoice_items WHERE sales_invoice_id IN (SELECT id FROM sales_invoices WHERE store_id = ANY($1))", [storeIds]);
    counts.sales_invoices = await safeDel("DELETE FROM sales_invoices WHERE store_id = ANY($1)", [storeIds]);
    counts.current_account_transactions = await safeDel("DELETE FROM current_account_transactions WHERE store_id = ANY($1)", [storeIds]);
    counts.portfolio_transactions = await safeDel("DELETE FROM portfolio_transactions WHERE store_id = ANY($1)", [storeIds]);
    counts.store_checks_notes = await safeDel("DELETE FROM store_checks_notes WHERE store_id = ANY($1)", [storeIds]);
    counts.hotel_reservations = await safeDel("DELETE FROM hotel_reservations WHERE store_id = ANY($1)", [storeIds]);
    counts.sales = await safeDel("DELETE FROM sales WHERE store_id = ANY($1)", [storeIds]);
    counts.restaurant_tables_reset = await safeDel("UPDATE restaurant_tables SET status = 'empty' WHERE store_id = ANY($1) AND status <> 'empty'", [storeIds]);
    counts.financial_accounts_reset = await safeDel("UPDATE store_financial_accounts SET initial_balance = 0 WHERE store_id = ANY($1) AND COALESCE(initial_balance, 0) <> 0", [storeIds]);

    for (const row of affectedProdRes.rows) {
      await recalculateProductStockFromLedger(client, Number(row.store_id), Number(row.product_id));
    }

    await client.query("COMMIT");
    res.json({
      success: true,
      stores: storesRes.rows,
      cleared: counts,
      recalculatedProducts: affectedProdRes.rows.length
    });
  } catch (e: any) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Clean Store Transactions error:", e);
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

// ============================================================================
// SuperAdmin: LookPrice References & Official Partners Management
// ============================================================================
router.get("/references-partners", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { normalizeStorageUrl } = await import("./utils/imageStorage");

    const [refsRes, partnersRes, storesRes] = await Promise.all([
      pool.query(`
        SELECT r.*,
               s.slug as store_slug,
               s.logo_url as live_store_logo,
               s.custom_domain as live_custom_domain,
               s.primary_color as live_primary_color,
               s.store_type as live_store_type,
               s.branding->>'logo_url' as live_branding_logo,
               s.branding->>'store_name' as live_store_name
        FROM lookprice_references r
        LEFT JOIN stores s ON r.store_id = s.id
        ORDER BY r.order_index ASC, r.id DESC
      `),
      pool.query(`SELECT * FROM lookprice_partners ORDER BY is_highlighted DESC, order_index ASC, id ASC`),
      pool.query(`
        SELECT id, name, slug, store_type, logo_url, custom_domain, primary_color, address,
               branding->>'store_name' as branding_store_name,
               branding->>'logo_url' as branding_logo_url,
               branding->>'city' as branding_city
        FROM stores
        WHERE parent_id IS NULL
        ORDER BY id DESC
      `)
    ]);

    const references = refsRes.rows.map((r: any) => {
      const resolvedLogo = r.logo_url || r.live_store_logo || r.live_branding_logo || '';
      const companyName = r.company_name || r.live_store_name || 'Seçkin İşletme';
      return {
        ...r,
        company_name: companyName,
        logo_url: resolvedLogo
          ? normalizeStorageUrl(resolvedLogo, r.store_id, companyName)
          : `/api/storage/store_${r.store_id || r.id}_logo.svg? ${r.store_id ? `storeId=${r.store_id}&` : ''}brand=${encodeURIComponent(companyName)}&color=${encodeURIComponent(r.primary_color || r.live_primary_color || '#4f46e5')}`.replace('? ', '?'),
        website_url: r.website_url || (r.live_custom_domain ? `https://${r.live_custom_domain}` : (r.store_slug ? `/s/${r.store_slug}` : ''))
      };
    });

    const partners = partnersRes.rows.map((p: any) => ({
      ...p,
      logo_url: p.logo_url ? normalizeStorageUrl(p.logo_url, null, p.partner_name) : ''
    }));

    const availableStores = storesRes.rows.map((s: any) => {
      const displayName = s.branding_store_name || s.name || s.slug;
      const rawLogo = s.logo_url || s.branding_logo_url || '';
      return {
        id: s.id,
        name: displayName,
        slug: s.slug,
        store_type: s.store_type || 'product',
        custom_domain: s.custom_domain || '',
        primary_color: s.primary_color || '#4f46e5',
        city: s.branding_city || '',
        logo_url: rawLogo
          ? normalizeStorageUrl(rawLogo, s.id, displayName)
          : `/api/storage/store_${s.id}_logo.svg?storeId=${s.id}&brand=${encodeURIComponent(displayName)}`
      };
    });

    res.json({ references, partners, availableStores });
  } catch (e: any) {
    console.error("GET /api/admin/references-partners error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/references", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { saveBase64Image, normalizeStorageUrl } = await import("./utils/imageStorage");
    const { publicApiCache } = await import("./public");

    const {
      id,
      store_id,
      company_name,
      sector,
      logo_url,
      website_url,
      city,
      badge_text,
      description,
      primary_color,
      is_featured,
      is_active,
      order_index
    } = req.body;

    if (!company_name) {
      return res.status(400).json({ error: "Firma / Mağaza adı zorunludur." });
    }

    let finalLogoUrl = logo_url || '';
    if (finalLogoUrl.startsWith('data:image/')) {
      finalLogoUrl = await saveBase64Image(finalLogoUrl, `ref_logo_${store_id || 'ext'}`);
    } else if (finalLogoUrl) {
      finalLogoUrl = normalizeStorageUrl(finalLogoUrl, store_id || null, company_name);
    }

    if (id) {
      await pool.query(`
        UPDATE lookprice_references
        SET store_id = $1, company_name = $2, sector = $3, logo_url = $4, website_url = $5,
            city = $6, badge_text = $7, description = $8, primary_color = $9,
            is_featured = $10, is_active = $11, order_index = $12
        WHERE id = $13
      `, [
        store_id || null,
        company_name,
        sector || 'product',
        finalLogoUrl,
        website_url || '',
        city || '',
        badge_text || '',
        description || '',
        primary_color || '#4f46e5',
        is_featured !== false,
        is_active !== false,
        Number(order_index || 0),
        id
      ]);
    } else {
      await pool.query(`
        INSERT INTO lookprice_references (
          store_id, company_name, sector, logo_url, website_url, city, badge_text, description, primary_color, is_featured, is_active, order_index
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [
        store_id || null,
        company_name,
        sector || 'product',
        finalLogoUrl,
        website_url || '',
        city || '',
        badge_text || '',
        description || '',
        primary_color || '#4f46e5',
        is_featured !== false,
        is_active !== false,
        Number(order_index || 0)
      ]);
    }

    publicApiCache.del("lookprice_references_partners_v2");
    res.json({ success: true });
  } catch (e: any) {
    console.error("POST /api/admin/references error:", e);
    res.status(400).json({ error: e.message });
  }
});

router.post("/references/from-store", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { normalizeStorageUrl } = await import("./utils/imageStorage");
    const { publicApiCache } = await import("./public");
    const { storeId } = req.body;

    if (!storeId) {
      return res.status(400).json({ error: "storeId zorunludur." });
    }

    const existing = await pool.query("SELECT id FROM lookprice_references WHERE store_id = $1 LIMIT 1", [storeId]);
    if (existing.rows.length > 0) {
      await pool.query("DELETE FROM lookprice_references WHERE store_id = $1", [storeId]);
      publicApiCache.del("lookprice_references_partners_v2");
      return res.json({ success: true, added: false, message: "Mağaza referans vitrininden kaldırıldı." });
    }

    const sRes = await pool.query("SELECT id, name, slug, store_type, logo_url, custom_domain, primary_color, address, branding FROM stores WHERE id = $1 LIMIT 1", [storeId]);
    if (sRes.rows.length === 0) {
      return res.status(404).json({ error: "Mağaza bulunamadı." });
    }

    const st = sRes.rows[0];
    let br: any = st.branding || {};
    if (typeof br === 'string') {
      try { br = JSON.parse(br); } catch (_) { br = {}; }
    }

    const compName = br.store_name || st.name || st.slug;
    const sector = st.store_type || br.store_type || 'product';
    const webUrl = st.custom_domain ? `https://${st.custom_domain.replace(/^https?:\/\//, '')}` : `/s/${st.slug}`;
    const city = br.city || br.district || 'Türkiye';
    const rawLogo = st.logo_url || br.logo_url || '';
    const normalizedLogo = rawLogo ? normalizeStorageUrl(rawLogo, st.id, compName) : '';
    const sectorBadge =
      sector === 'real_estate' ? 'Gayrimenkul Portföy & Harita Vitrini' :
      sector === 'motor_vehicle' || sector === 'automotive' ? 'Oto Galeri & Filo Vitrini' :
      sector === 'cafe_restaurant' ? 'QR Dijital Menü & Adisyon POS' :
      sector === 'corporate_website' ? 'Kurumsal Web & Hizmet Vitrini' :
      'Perakende E-Ticaret & Hızlı POS';

    await pool.query(`
      INSERT INTO lookprice_references (
        store_id, company_name, sector, logo_url, website_url, city, badge_text, description, primary_color, is_featured, is_active, order_index
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, TRUE, 0)
    `, [
      st.id,
      compName,
      sector,
      normalizedLogo,
      webUrl,
      city,
      sectorBadge,
      `${compName} tüm dijital vitrin, stok, cari ve operasyon süreçlerinde LookPrice bulut altyapısını tercih etmektedir.`,
      st.primary_color || br.primary_color || '#4f46e5'
    ]);

    publicApiCache.del("lookprice_references_partners_v2");
    res.json({ success: true, added: true, message: "Mağaza referans vitrinine eklendi." });
  } catch (e: any) {
    console.error("POST /api/admin/references/from-store error:", e);
    res.status(400).json({ error: e.message });
  }
});

router.delete("/references/:id", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { publicApiCache } = await import("./public");
    await pool.query("DELETE FROM lookprice_references WHERE id = $1", [req.params.id]);
    publicApiCache.del("lookprice_references_partners_v2");
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/partners", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { saveBase64Image, normalizeStorageUrl } = await import("./utils/imageStorage");
    const { publicApiCache } = await import("./public");

    const {
      id,
      partner_name,
      category,
      logo_url,
      website_url,
      badge_text,
      announcement_title,
      description,
      brand_color,
      is_highlighted,
      is_active,
      order_index
    } = req.body;

    if (!partner_name) {
      return res.status(400).json({ error: "İş ortağı / Entegrasyon adı zorunludur." });
    }

    let finalLogoUrl = logo_url || '';
    if (finalLogoUrl.startsWith('data:image/')) {
      finalLogoUrl = await saveBase64Image(finalLogoUrl, `partner_logo`);
    } else if (finalLogoUrl) {
      finalLogoUrl = normalizeStorageUrl(finalLogoUrl, null, partner_name);
    }

    if (id) {
      await pool.query(`
        UPDATE lookprice_partners
        SET partner_name = $1, category = $2, logo_url = $3, website_url = $4,
            badge_text = $5, announcement_title = $6, description = $7, brand_color = $8,
            is_highlighted = $9, is_active = $10, order_index = $11
        WHERE id = $12
      `, [
        partner_name,
        category || 'e_transformation',
        finalLogoUrl,
        website_url || '',
        badge_text || '',
        announcement_title || '',
        description || '',
        brand_color || '#4f46e5',
        Boolean(is_highlighted),
        is_active !== false,
        Number(order_index || 0),
        id
      ]);
    } else {
      await pool.query(`
        INSERT INTO lookprice_partners (
          partner_name, category, logo_url, website_url, badge_text, announcement_title, description, brand_color, is_highlighted, is_active, order_index
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        partner_name,
        category || 'e_transformation',
        finalLogoUrl,
        website_url || '',
        badge_text || '',
        announcement_title || '',
        description || '',
        brand_color || '#4f46e5',
        Boolean(is_highlighted),
        is_active !== false,
        Number(order_index || 0)
      ]);
    }

    publicApiCache.del("lookprice_references_partners_v2");
    res.json({ success: true });
  } catch (e: any) {
    console.error("POST /api/admin/partners error:", e);
    res.status(400).json({ error: e.message });
  }
});

router.delete("/partners/:id", async (req: any, res) => {
  try {
    await ensureEnrakipsizTables();
    const { publicApiCache } = await import("./public");
    await pool.query("DELETE FROM lookprice_partners WHERE id = $1", [req.params.id]);
    publicApiCache.del("lookprice_references_partners");
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// ============================================================================
// SuperAdmin: Centralized Platform Social Login (Google & Facebook OAuth)
// & Future Meta WhatsApp Business Cloud API Settings
// ============================================================================
router.get("/platform-social-auth", async (req: any, res) => {
  try {
    const {
      getPlatformSocialOAuthConfig,
      resolveCanonicalPlatformOAuthBaseUrl,
      resolveCanonicalGoogleCustomerRedirectUri
    } = await import("./public");

    const cfg = await getPlatformSocialOAuthConfig();
    const canonicalBase = resolveCanonicalPlatformOAuthBaseUrl(req);
    const googleRedirectUri = resolveCanonicalGoogleCustomerRedirectUri(req);
    const facebookRedirectUri = `${canonicalBase}/api/public/customers/oauth/facebook/callback`;

    res.json({
      google_enabled: cfg.google_enabled,
      google_configured: Boolean(cfg.google_client_id && cfg.google_client_secret),
      google_client_id: cfg.google_client_id || "",
      has_google_client_secret: Boolean(cfg.google_client_secret),
      facebook_enabled: cfg.facebook_enabled,
      facebook_configured: Boolean(cfg.facebook_app_id && cfg.facebook_app_secret),
      facebook_app_id: cfg.facebook_app_id || "",
      has_facebook_app_secret: Boolean(cfg.facebook_app_secret),
      whatsapp_cloud_enabled: cfg.whatsapp_cloud_enabled,
      whatsapp_phone_number_id: cfg.whatsapp_phone_number_id || "",
      whatsapp_business_account_id: cfg.whatsapp_business_account_id || "",
      has_whatsapp_access_token: Boolean(cfg.whatsapp_access_token),
      canonical_base_url: canonicalBase,
      google_redirect_uri: googleRedirectUri,
      facebook_redirect_uri: facebookRedirectUri
    });
  } catch (e: any) {
    console.error("GET /api/admin/platform-social-auth error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/platform-social-auth", async (req: any, res) => {
  try {
    const {
      google_enabled,
      google_client_id,
      google_client_secret,
      facebook_enabled,
      facebook_app_id,
      facebook_app_secret,
      whatsapp_cloud_enabled,
      whatsapp_phone_number_id,
      whatsapp_business_account_id,
      whatsapp_access_token
    } = req.body || {};

    // Read existing stored row to preserve secrets when not re-entered
    const existingRes = await pool.query(
      "SELECT id, client_id, client_secret, config FROM integrator_configs WHERE marketplace = 'platform_social_oauth' ORDER BY id DESC LIMIT 1"
    );
    const existingRow = existingRes.rows[0] || null;
    const prevCfg = existingRow?.config
      ? (typeof existingRow.config === "string" ? JSON.parse(existingRow.config) : existingRow.config)
      : {};

    const nextGoogleId = google_client_id !== undefined ? String(google_client_id).trim() : String(prevCfg.google_client_id || existingRow?.client_id || "").trim();
    const nextGoogleSecret = google_client_secret && String(google_client_secret).trim()
      ? String(google_client_secret).trim()
      : String(prevCfg.google_client_secret || existingRow?.client_secret || "").trim();

    const nextFbId = facebook_app_id !== undefined ? String(facebook_app_id).trim() : String(prevCfg.facebook_app_id || "").trim();
    const nextFbSecret = facebook_app_secret && String(facebook_app_secret).trim()
      ? String(facebook_app_secret).trim()
      : String(prevCfg.facebook_app_secret || "").trim();

    const nextWaToken = whatsapp_access_token && String(whatsapp_access_token).trim()
      ? String(whatsapp_access_token).trim()
      : String(prevCfg.whatsapp_access_token || "").trim();

    const mergedConfig = {
      ...prevCfg,
      google_enabled: google_enabled !== undefined ? Boolean(google_enabled) : (prevCfg.google_enabled !== false),
      google_client_id: nextGoogleId,
      google_client_secret: nextGoogleSecret,
      facebook_enabled: facebook_enabled !== undefined ? Boolean(facebook_enabled) : Boolean(prevCfg.facebook_enabled),
      facebook_app_id: nextFbId,
      facebook_app_secret: nextFbSecret,
      whatsapp_cloud_enabled: whatsapp_cloud_enabled !== undefined ? Boolean(whatsapp_cloud_enabled) : Boolean(prevCfg.whatsapp_cloud_enabled),
      whatsapp_phone_number_id: whatsapp_phone_number_id !== undefined ? String(whatsapp_phone_number_id).trim() : String(prevCfg.whatsapp_phone_number_id || "").trim(),
      whatsapp_business_account_id: whatsapp_business_account_id !== undefined ? String(whatsapp_business_account_id).trim() : String(prevCfg.whatsapp_business_account_id || "").trim(),
      whatsapp_access_token: nextWaToken,
      updated_at: new Date().toISOString()
    };

    if (existingRow) {
      await pool.query(
        "UPDATE integrator_configs SET client_id = $1, client_secret = $2, config = $3, updated_at = NOW() WHERE id = $4",
        [nextGoogleId, nextGoogleSecret, JSON.stringify(mergedConfig), existingRow.id]
      );
    } else {
      await pool.query(
        "INSERT INTO integrator_configs (marketplace, env, client_id, client_secret, config) VALUES ('platform_social_oauth', 'production', $1, $2, $3)",
        [nextGoogleId, nextGoogleSecret, JSON.stringify(mergedConfig)]
      );
    }

    // Flush public store cache so all storefronts immediately reflect updated Google/Facebook visibility
    try {
      const { publicApiCache } = await import("./public");
      publicApiCache.flushAll();
    } catch {}

    res.json({
      success: true,
      facebook_configured: Boolean(nextFbId && nextFbSecret),
      google_configured: Boolean(nextGoogleId && nextGoogleSecret)
    });
  } catch (e: any) {
    console.error("POST /api/admin/platform-social-auth error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.use("/pharmacy-pool", adminPharmacyPoolRouter);

export default router;
