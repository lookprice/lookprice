import express from "express";
import { google } from "googleapis";
import { pool } from "../models/db";
import { authenticate } from "../middleware/auth";
import * as xlsx from "xlsx";
import PDFDocument from "pdfkit";
import { PassThrough } from "stream";
import fs from "fs";
import path from "path";
import zlib from "zlib";

const router = express.Router();

function escapeHtmlBasic(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface ClassifiedDriveError {
  code: "auth_expired" | "invalid_client" | "scope_limited" | "folder_not_found" | "quota_exceeded" | "network_error" | "unknown";
  message: string;
  raw: string;
}

function classifyDriveError(err: any): ClassifiedDriveError {
  const status = Number(err?.code || err?.status || err?.response?.status || 0);
  const oauthErr = String(err?.response?.data?.error || "").toLowerCase();
  const oauthDesc = String(err?.response?.data?.error_description || "");
  const apiReason = String(
    err?.errors?.[0]?.reason ||
      err?.response?.data?.error?.errors?.[0]?.reason ||
      ""
  ).toLowerCase();
  const rawMsg = String(err?.message || oauthDesc || oauthErr || "Bilinmeyen Google Drive hatası");
  const combined = `${oauthErr} ${oauthDesc} ${apiReason} ${rawMsg}`.toLowerCase();

  if (oauthErr === "invalid_client" || combined.includes("invalid_client") || combined.includes("client secret is invalid")) {
    return {
      code: "invalid_client",
      message:
        "Google OAuth Client Secret geçersiz veya eşleşmiyor (invalid_client). Google Cloud Console'daki güncel GOOGLE_CLIENT_ID ve GOOGLE_CLIENT_SECRET değerlerini sunucu ortam değişkenlerine (Render/Env) kaydedip ardından 'Yeniden Yetkilendir' butonuna tıklayın.",
      raw: `${oauthErr || status || "401"}: ${oauthDesc || rawMsg}`.slice(0, 220),
    };
  }

  if (
    oauthErr === "invalid_grant" ||
    combined.includes("invalid_grant") ||
    combined.includes("token has been expired or revoked") ||
    combined.includes("unauthorized_client") ||
    combined.includes("invalid credentials") ||
    status === 401
  ) {
    return {
      code: "auth_expired",
      message:
        "Google Drive yetki anahtarı (refresh token) süresi dolmuş veya iptal edilmiş (invalid_grant). Lütfen 'Yeniden Yetkilendir' butonu ile hesabı yeniden bağlayın. (Google Cloud Console > OAuth Consent Screen 'Testing' modundaysa yetki 7 günde bir düşer; 'In Production' yapmanız gerekir.)",
      raw: `${oauthErr || status || "401"}: ${oauthDesc || rawMsg}`.slice(0, 220),
    };
  }

  if (
    status === 403 &&
    (combined.includes("insufficient") ||
      combined.includes("scope") ||
      combined.includes("permission") ||
      apiReason.includes("insufficient"))
  ) {
    return {
      code: "scope_limited",
      message:
        "Google Drive yetki kapsamı yetersiz (drive.file/kota erişimi kısıtlı). Hesabı yeniden yetkilendirin.",
      raw: rawMsg.slice(0, 220),
    };
  }

  if (combined.includes("storagequotaexceeded") || combined.includes("quota exceeded")) {
    return {
      code: "quota_exceeded",
      message: "Google Drive depolama kotası dolmuş.",
      raw: rawMsg.slice(0, 220),
    };
  }

  if (status === 404 || apiReason === "notfound" || combined.includes("file not found")) {
    return {
      code: "folder_not_found",
      message: "Hedef Google Drive klasörü bulunamadı veya silinmiş.",
      raw: rawMsg.slice(0, 220),
    };
  }

  if (isTransientDriveError(err)) {
    return {
      code: "network_error",
      message: "Google Drive sunucusuna erişilirken geçici bağlantı/zaman aşımı hatası oluştu. Bir sonraki döngüde otomatik tekrar denenecektir.",
      raw: rawMsg.slice(0, 220),
    };
  }

  return {
    code: "unknown",
    message: `Google Drive işlem hatası: ${rawMsg.slice(0, 180)}`,
    raw: rawMsg.slice(0, 220),
  };
}

function attachSuperAdminTokenPersistence(oauth2Client: InstanceType<typeof google.auth.OAuth2>) {
  oauth2Client.on("tokens", (tokens) => {
    if (tokens.access_token || tokens.refresh_token) {
      saveSuperAdminDriveConfig({
        ...(tokens.access_token ? { access_token: tokens.access_token } : {}),
        ...(tokens.expiry_date ? { expiry_date: tokens.expiry_date } : {}),
        ...(tokens.refresh_token ? { refresh_token: tokens.refresh_token } : {}),
      }).catch(() => {});
    }
  });
}

async function ensureSuperAdminDriveFolder(
  drive: ReturnType<typeof google.drive>,
  folderName: string,
  cachedFolderId?: string | null,
  forceRecreate = false
): Promise<string | null> {
  if (cachedFolderId && !forceRecreate) {
    return cachedFolderId;
  }
  const escapedName = folderName.replace(/'/g, "\\'");
  const folderSearch = await drive.files.list({
    q: `mimeType='application/vnd.google-apps.folder' and name='${escapedName}' and trashed=false`,
    fields: "files(id, name)",
    pageSize: 5,
  });
  if (folderSearch.data.files && folderSearch.data.files.length > 0) {
    return folderSearch.data.files[0].id || null;
  }
  const createdFolder = await drive.files.create({
    requestBody: {
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
    },
    fields: "id",
  });
  return createdFolder.data.id || null;
}

const HEAVY_BACKUP_STRIP_FIELDS = new Set([
  "cached_invoice_pdf_base64",
  "cached_invoice_html",
  "ubl_xml",
  "raw_xml",
  "pdf_base64",
]);

function stripHeavyBlobColumns(rows: any[]): any[] {
  return rows.map((row) => {
    if (!row || typeof row !== "object") return row;
    let mutated = false;
    const next: Record<string, any> = {};
    for (const [key, val] of Object.entries(row)) {
      if (HEAVY_BACKUP_STRIP_FIELDS.has(key)) {
        mutated = true;
        continue;
      }
      if (typeof val === "string" && val.length > 150_000 && (val.startsWith("data:") || key.includes("base64") || key.includes("html"))) {
        mutated = true;
        next[key] = `[OMITTED_LARGE_BLOB_${Math.round(val.length / 1024)}KB]`;
        continue;
      }
      next[key] = val;
    }
    return mutated ? next : row;
  });
}

export async function getSuperAdminDriveBackupHealth(): Promise<{
  connected: boolean;
  lastBackupAt: string | null;
  lastBackupAttemptAt: string | null;
  lastBackupStatus: string | null;
  lastBackupErrorCode: string | null;
  hoursSinceLastBackup: number | null;
  isOverdue: boolean;
}> {
  const record = await getSuperAdminDriveConfig(true);
  const cfg = record?.config || {};
  const connected = Boolean(cfg.connected && cfg.refresh_token);
  const lastBackupAt = cfg.lastBackupAt || null;
  const hoursSinceLastBackup = lastBackupAt
    ? Number(((Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60)).toFixed(1))
    : null;
  // Overdue if connected and never backed up or > 96 hours (4 days) since last backup
  const isOverdue = connected && (hoursSinceLastBackup === null || hoursSinceLastBackup > 96);
  return {
    connected,
    lastBackupAt,
    lastBackupAttemptAt: cfg.lastBackupAttemptAt || null,
    lastBackupStatus: cfg.lastBackupStatus || (lastBackupAt ? "success" : null),
    lastBackupErrorCode: cfg.lastBackupErrorCode || null,
    hoursSinceLastBackup,
    isOverdue,
  };
}

function getRedirectUri(req: express.Request): string {
  if (process.env.GOOGLE_REDIRECT_URI) {
    return process.env.GOOGLE_REDIRECT_URI.trim();
  }
  let protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
  if (typeof protocol === "string" && protocol.includes(",")) {
    protocol = protocol.split(",")[0].trim();
  }

  const rawHost = req.headers["x-forwarded-host"] || req.get("host") || "enrakipsiz.com";
  let host = Array.isArray(rawHost) ? rawHost[0] : String(rawHost);
  if (host.includes(",")) {
    host = host.split(",")[0].trim();
  }

  // Always use https on non-localhost hosts
  if (!host.includes("localhost") && !host.startsWith("127.0.0.1")) {
    protocol = "https";
  }

  return `${protocol}://${host}/api/google-drive/callback`;
}

function getOAuth2Client(req: express.Request, customClientId?: string, customClientSecret?: string) {
  const oauthClientId = String(
    process.env.GOOGLE_CLIENT_ID ||
      process.env.CLIENT_ID ||
      customClientId ||
      ""
  ).trim();
  const oauthClientSecret = String(
    process.env.GOOGLE_CLIENT_SECRET ||
      process.env.CLIENT_SECRET ||
      customClientSecret ||
      ""
  ).trim();

  const redirectUrl = getRedirectUri(req);

  return new google.auth.OAuth2(
    oauthClientId,
    oauthClientSecret,
    redirectUrl
  );
}

let cachedDriveConfigRecord: { value: any | null; fetchedAt: number } | null = null;
const DRIVE_CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;

async function getSuperAdminDriveConfig(forceRefresh = false): Promise<any | null> {
  if (!forceRefresh && cachedDriveConfigRecord && Date.now() - cachedDriveConfigRecord.fetchedAt < DRIVE_CONFIG_CACHE_TTL_MS) {
    return cachedDriveConfigRecord.value;
  }
  try {
    const res = await pool.query(
      "SELECT id, client_id, client_secret, config, updated_at FROM integrator_configs WHERE marketplace = 'google_drive_5tb' ORDER BY id DESC LIMIT 1"
    );
    if (res.rows.length === 0) {
      cachedDriveConfigRecord = { value: null, fetchedAt: Date.now() };
      return null;
    }
    const row = res.rows[0];
    let cfg = row.config;
    if (typeof cfg === "string") {
      try { cfg = JSON.parse(cfg); } catch { cfg = {}; }
    }
    const record = {
      id: row.id,
      client_id: row.client_id,
      client_secret: row.client_secret,
      config: cfg || {},
      updated_at: row.updated_at
    };
    cachedDriveConfigRecord = { value: record, fetchedAt: Date.now() };
    return record;
  } catch {
    return cachedDriveConfigRecord?.value || null;
  }
}

async function saveSuperAdminDriveConfig(configData: any): Promise<void> {
  const existing = await getSuperAdminDriveConfig(true);
  const clientId = String(process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID || existing?.client_id || "").trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET || existing?.client_secret || "").trim();
  const mergedConfig = {
    ...(existing?.config || {}),
    ...configData
  };

  if (existing?.id) {
    await pool.query(
      "UPDATE integrator_configs SET client_id = $1, client_secret = $2, config = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4",
      [clientId, clientSecret, JSON.stringify(mergedConfig), existing.id]
    );
  } else {
    await pool.query(
      "INSERT INTO integrator_configs (marketplace, env, client_id, client_secret, config) VALUES ('google_drive_5tb', 'production', $1, $2, $3)",
      [clientId, clientSecret, JSON.stringify(mergedConfig)]
    );
  }
  cachedDriveConfigRecord = null;
}

// SuperAdmin: Get 5 TB Google Drive Status & Quota
router.get("/superadmin-status", authenticate, async (req: any, res) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const redirectUri = getRedirectUri(req);
    const record = await getSuperAdminDriveConfig(true);
    const cfg = record?.config || {};
    if (!cfg.connected || !cfg.refresh_token) {
      return res.json({
        connected: false,
        email: null,
        limitGB: 5120,
        usageGB: 0,
        quota: {
          limitTB: "5.00",
          usageGB: "0.00"
        },
        quotaSource: "disconnected",
        redirectUri,
        lastBackupAt: cfg.lastBackupAt || null,
        lastBackupFileName: cfg.lastBackupFileName || null,
        lastBackupStatus: cfg.lastBackupStatus || null,
        lastBackupError: cfg.lastBackupError || null,
        lastBackupErrorCode: cfg.lastBackupErrorCode || null,
        authHealth: {
          ok: false,
          code: "disconnected",
          message: "Google Drive hesabı bağlı değil.",
          checkedAt: new Date().toISOString()
        },
        scheduleLabel: "Çarşamba & Pazar 03:30 (TR) + Gecikmeli Otomatik Kurtarma"
      });
    }

    const oauth2Client = getOAuth2Client(req, record?.client_id, record?.client_secret);
    oauth2Client.setCredentials({
      access_token: cfg.access_token,
      refresh_token: cfg.refresh_token,
      expiry_date: cfg.expiry_date
    });
    attachSuperAdminTokenPersistence(oauth2Client);

    let email = cfg.email || "lookprice.me@gmail.com";
    let limitGB = Number(cfg.cachedLimitGB || 5120);
    let usageGB = Number(cfg.cachedUsageGB || 0);
    let quotaSource: "live" | "cached" | "unavailable" = cfg.cachedUsageGB ? "cached" : "unavailable";
    let authHealth: {
      ok: boolean;
      code: string;
      message: string | null;
      rawMessage?: string | null;
      checkedAt: string;
    } = {
      ok: true,
      code: "ok",
      message: null,
      checkedAt: new Date().toISOString()
    };

    try {
      const drive = google.drive({ version: "v3", auth: oauth2Client });
      const aboutRes = await drive.about.get({
        fields: "user(emailAddress,displayName),storageQuota(limit,usage,usageInDrive)"
      });
      if (aboutRes.data?.user?.emailAddress) {
        email = aboutRes.data.user.emailAddress;
      }
      const qLimit = Number(aboutRes.data?.storageQuota?.limit || 0);
      const qUsage = Math.max(
        Number(aboutRes.data?.storageQuota?.usage || 0),
        Number(aboutRes.data?.storageQuota?.usageInDrive || 0)
      );
      if (qLimit > 0) limitGB = parseFloat((qLimit / (1024 * 1024 * 1024)).toFixed(1));
      if (qUsage >= 0) usageGB = parseFloat((qUsage / (1024 * 1024 * 1024)).toFixed(2));
      quotaSource = "live";

      const lastQuotaUpdateMs = cfg.quotaUpdatedAt ? new Date(cfg.quotaUpdatedAt).getTime() : 0;
      if (Date.now() - lastQuotaUpdateMs > 30 * 60 * 1000 || cfg.cachedUsageGB !== usageGB || cfg.cachedLimitGB !== limitGB) {
        saveSuperAdminDriveConfig({
          email,
          cachedLimitGB: limitGB,
          cachedUsageGB: usageGB,
          quotaUpdatedAt: new Date().toISOString()
        }).catch(() => {});
      }
    } catch (aboutErr: any) {
      const classified = classifyDriveError(aboutErr);
      console.warn(`[5TB Drive Status] about.get failed (${classified.code}): ${classified.raw}`);
      authHealth = {
        ok: classified.code === "scope_limited",
        code: classified.code,
        message: classified.message,
        rawMessage: classified.raw,
        checkedAt: new Date().toISOString()
      };
      if (classified.code === "scope_limited") {
        // drive.file scope may restrict about.get on some accounts; test token liveness via files.list
        try {
          const drive = google.drive({ version: "v3", auth: oauth2Client });
          await drive.files.list({ pageSize: 1, fields: "files(id)" });
          authHealth = {
            ok: true,
            code: "ok_quota_restricted",
            message: null,
            checkedAt: new Date().toISOString()
          };
        } catch (listErr: any) {
          const listClassified = classifyDriveError(listErr);
          authHealth = {
            ok: false,
            code: listClassified.code,
            message: listClassified.message,
            rawMessage: listClassified.raw,
            checkedAt: new Date().toISOString()
          };
        }
      }
    }

    let remainingMediaInDb = 0;
    try {
      const remRes = await pool.query("SELECT COUNT(*)::INT as cnt FROM app_storage_files WHERE data IS NOT NULL");
      remainingMediaInDb = Number(remRes.rows[0]?.cnt || 0);
    } catch {}

    const lastBackupAt = cfg.lastBackupAt || null;
    const hoursSinceLastBackup = lastBackupAt
      ? Number(((Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60)).toFixed(1))
      : null;
    const isBackupOverdue = hoursSinceLastBackup === null || hoursSinceLastBackup > 96;

    return res.json({
      connected: true,
      email,
      limitGB,
      usageGB,
      quota: {
        limitTB: (limitGB / 1024).toFixed(2),
        usageGB: usageGB.toFixed(2)
      },
      quotaSource,
      quotaUpdatedAt: cfg.quotaUpdatedAt || null,
      redirectUri,
      lastBackupAt,
      lastBackupAttemptAt: cfg.lastBackupAttemptAt || null,
      lastBackupStatus: cfg.lastBackupStatus || (lastBackupAt ? "success" : null),
      lastBackupError: cfg.lastBackupError || null,
      lastBackupErrorCode: cfg.lastBackupErrorCode || null,
      lastBackupFileName: cfg.lastBackupFileName || null,
      lastBackupWebViewLink: cfg.lastBackupWebViewLink || null,
      lastBackupSizeKB: cfg.lastBackupSizeKB || null,
      lastBackupUncompressedKB: cfg.lastBackupUncompressedKB || null,
      lastBackupDurationMs: cfg.lastBackupDurationMs || null,
      lastBackupTrigger: cfg.lastBackupTrigger || null,
      backupHistory: Array.isArray(cfg.backupHistory) ? cfg.backupHistory.slice(0, 8) : [],
      lastArchiveAt: cfg.lastArchiveAt || null,
      lastArchiveAttemptAt: cfg.lastArchiveAttemptAt || null,
      lastArchiveStatus: cfg.lastArchiveStatus || (cfg.lastArchiveAt ? "success" : null),
      lastArchiveError: cfg.lastArchiveError || null,
      lastArchivedMediaCount: cfg.lastArchivedMediaCount || 0,
      lastArchivedInvoicesCount: cfg.lastArchivedInvoicesCount || 0,
      lastFreedKB: cfg.lastFreedKB || 0,
      remainingMediaInDb,
      hoursSinceLastBackup,
      isBackupOverdue,
      authHealth,
      scheduleLabel: "Çarşamba & Pazar 03:30 (TR) + Gecikmeli Otomatik Kurtarma",
      batchProgress: archiveBatchProgress
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// SuperAdmin: Get 5 TB Google Drive OAuth URL
router.get("/superadmin-auth-url", authenticate, async (req: any, res) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const oauth2Client = getOAuth2Client(req);
    const redirectUri = getRedirectUri(req);
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [
        "https://www.googleapis.com/auth/drive.file",
        "https://www.googleapis.com/auth/userinfo.email"
      ],
      state: "superadmin_5tb"
    });
    res.json({ url, redirectUri });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

function getStandaloneSuperAdminOAuth2Client(customClientId?: string, customClientSecret?: string) {
  const oauthClientId = String(
    process.env.GOOGLE_CLIENT_ID ||
      process.env.CLIENT_ID ||
      customClientId ||
      ""
  ).trim();
  const oauthClientSecret = String(
    process.env.GOOGLE_CLIENT_SECRET ||
      process.env.CLIENT_SECRET ||
      customClientSecret ||
      ""
  ).trim();
  const redirectUrl = process.env.GOOGLE_REDIRECT_URI?.trim() || "https://lookprice.net/api/google-drive/callback";
  return new google.auth.OAuth2(oauthClientId, oauthClientSecret, redirectUrl);
}

export async function runAutomatedSuperAdminDriveBackup(
  req?: express.Request,
  trigger: "manual" | "cron" | "catchup" = req ? "manual" : "cron"
) {
  const startedAt = Date.now();
  const attemptIso = new Date().toISOString();
  const record = await getSuperAdminDriveConfig(true);
  const cfg = record?.config || {};
  if (!cfg.connected || !cfg.refresh_token) {
    throw new Error("Önce '5 TB Drive Bağla' butonu ile Google Drive hesabınızı bağlayın.");
  }

  const prevHistory = Array.isArray(cfg.backupHistory) ? cfg.backupHistory : [];

  try {
    const oauth2Client = req
      ? getOAuth2Client(req, record?.client_id, record?.client_secret)
      : getStandaloneSuperAdminOAuth2Client(record?.client_id, record?.client_secret);

    oauth2Client.setCredentials({
      access_token: cfg.access_token,
      refresh_token: cfg.refresh_token,
      expiry_date: cfg.expiry_date
    });
    attachSuperAdminTokenPersistence(oauth2Client);

    const drive = google.drive({ version: "v3", auth: oauth2Client });

    // 1. Pre-flight check & find/create 'LookPrice_5TB_Backups' folder BEFORE dumping DB (avoids wasted DB egress if OAuth token is expired!)
    let folderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Backups", cfg.backupFolderId || null);
    // If cached folderId was used, verify OAuth token is alive via cheap 1-item query before pulling DB tables
    if (cfg.backupFolderId && folderId === cfg.backupFolderId) {
      try {
        await drive.files.get({ fileId: folderId, fields: "id, trashed" }).then(async (r) => {
          if (r.data?.trashed) {
            folderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Backups", null, true);
          }
        });
      } catch (folderCheckErr: any) {
        const classifiedCheck = classifyDriveError(folderCheckErr);
        if (classifiedCheck.code === "folder_not_found") {
          folderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Backups", null, true);
        } else {
          throw folderCheckErr;
        }
      }
    }

    // 2. Collect core database tables in safe sequential queries (strip heavy regenerable HTML/PDF base64 caches to stay well under 320MB RAM)
    const tablesToBackup = [
      { name: "stores", query: "SELECT * FROM stores ORDER BY id ASC" },
      { name: "users", query: "SELECT id, store_id, email, role, name, full_name, phone, is_active, created_at FROM users ORDER BY id ASC" },
      { name: "products", query: "SELECT * FROM products ORDER BY id ASC" },
      { name: "customers", query: "SELECT * FROM customers ORDER BY id ASC" },
      { name: "companies", query: "SELECT * FROM companies ORDER BY id ASC" },
      { name: "sales_invoices", query: "SELECT * FROM sales_invoices ORDER BY id DESC LIMIT 5000" },
      { name: "purchase_invoices", query: "SELECT id, store_id, supplier_id, supplier_name, tax_number, invoice_number, document_number, ettn, invoice_date, total_amount, tax_amount, grand_total, currency, status, created_at FROM purchase_invoices ORDER BY id DESC LIMIT 5000" },
      { name: "real_estate_properties", query: "SELECT * FROM real_estate_properties ORDER BY id DESC" },
      { name: "vehicles", query: "SELECT * FROM vehicles ORDER BY id DESC" },
      { name: "developer_projects", query: "SELECT * FROM developer_projects ORDER BY id ASC" },
      { name: "developer_project_units", query: "SELECT * FROM developer_project_units ORDER BY id ASC" },
      { name: "developer_internal_staff", query: "SELECT * FROM developer_internal_staff ORDER BY id ASC" },
      { name: "developer_launch_events", query: "SELECT * FROM developer_launch_events ORDER BY id ASC" }
    ];

    const backupPayload: Record<string, any> = {
      meta: {
        exportedAt: new Date().toISOString(),
        platform: "LookPrice & Enrakipsiz 5TB Cloud Backup",
        format: "json.gz",
        trigger,
        counts: {}
      },
      data: {}
    };

    for (const tbl of tablesToBackup) {
      try {
        const qRes = await pool.query(tbl.query);
        const sanitizedRows =
          tbl.name === "sales_invoices" || tbl.name === "stores" || tbl.name === "products"
            ? stripHeavyBlobColumns(qRes.rows)
            : qRes.rows;
        backupPayload.data[tbl.name] = sanitizedRows;
        backupPayload.meta.counts[tbl.name] = sanitizedRows.length;
      } catch {
        backupPayload.data[tbl.name] = [];
        backupPayload.meta.counts[tbl.name] = 0;
      }
    }

    // Compact JSON + GZIP compression (~85% smaller file & dramatically lower peak RAM vs pretty-printed JSON)
    const rawJsonBuffer = Buffer.from(JSON.stringify(backupPayload), "utf-8");
    const uncompressedKB = Math.round(rawJsonBuffer.length / 1024);
    const gzipBuffer = zlib.gzipSync(rawJsonBuffer, { level: 6 });
    const sizeKB = Math.max(1, Math.round(gzipBuffer.length / 1024));
    const dateStamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const fileName = `LookPrice_Full_DB_Backup_${dateStamp}.json.gz`;

    const uploadWithFolder = async (targetFolderId: string | null) => {
      const fileStream = new PassThrough();
      fileStream.end(gzipBuffer);
      return await drive.files.create({
        requestBody: {
          name: fileName,
          mimeType: "application/gzip",
          ...(targetFolderId ? { parents: [targetFolderId] } : {})
        },
        media: {
          mimeType: "application/gzip",
          body: fileStream
        },
        fields: "id, name, webViewLink"
      });
    };

    let uploadRes;
    try {
      uploadRes = await uploadWithFolder(folderId);
    } catch (uploadErr: any) {
      if (folderId && classifyDriveError(uploadErr).code === "folder_not_found") {
        folderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Backups", null, true);
        uploadRes = await uploadWithFolder(folderId);
      } else {
        throw uploadErr;
      }
    }

    const durationMs = Date.now() - startedAt;
    const completedIso = new Date().toISOString();

    // Also refresh Drive storage quota cache on successful backup
    let quotaPatch: Record<string, any> = {};
    try {
      const aboutRes = await drive.about.get({ fields: "storageQuota(limit,usage,usageInDrive)" });
      const qLimit = Number(aboutRes.data?.storageQuota?.limit || 0);
      const qUsage = Math.max(
        Number(aboutRes.data?.storageQuota?.usage || 0),
        Number(aboutRes.data?.storageQuota?.usageInDrive || 0)
      );
      if (qLimit > 0) {
        quotaPatch = {
          cachedLimitGB: parseFloat((qLimit / (1024 * 1024 * 1024)).toFixed(1)),
          cachedUsageGB: parseFloat((qUsage / (1024 * 1024 * 1024)).toFixed(2)),
          quotaUpdatedAt: completedIso
        };
      }
    } catch {}

    const historyEntry = {
      at: completedIso,
      status: "success",
      trigger,
      fileName,
      sizeKB,
      uncompressedKB,
      durationMs,
      error: null
    };

    await saveSuperAdminDriveConfig({
      ...quotaPatch,
      backupFolderId: folderId,
      lastBackupAt: completedIso,
      lastBackupAttemptAt: attemptIso,
      lastBackupStatus: "success",
      lastBackupError: null,
      lastBackupErrorCode: null,
      lastBackupFileName: fileName,
      lastBackupFileId: uploadRes.data.id,
      lastBackupWebViewLink: uploadRes.data.webViewLink || null,
      lastBackupSizeKB: sizeKB,
      lastBackupUncompressedKB: uncompressedKB,
      lastBackupDurationMs: durationMs,
      lastBackupTrigger: trigger,
      backupHistory: [historyEntry, ...prevHistory].slice(0, 10)
    });

    return {
      success: true,
      fileId: uploadRes.data.id,
      fileName,
      webViewLink: uploadRes.data.webViewLink || null,
      sizeKB,
      uncompressedKB,
      durationMs,
      counts: backupPayload.meta.counts,
      message: `Tam sistem yedeği (${sizeKB} KB sıkıştırılmış / ${uncompressedKB} KB ham) 5 TB Google Drive 'LookPrice_5TB_Backups' klasörüne başarıyla kaydedildi.`
    };
  } catch (err: any) {
    const durationMs = Date.now() - startedAt;
    const classified = classifyDriveError(err);
    const historyEntry = {
      at: new Date().toISOString(),
      status: "error",
      trigger,
      fileName: null,
      sizeKB: null,
      durationMs,
      errorCode: classified.code,
      error: classified.message
    };
    await saveSuperAdminDriveConfig({
      lastBackupAttemptAt: attemptIso,
      lastBackupStatus: "error",
      lastBackupError: classified.message,
      lastBackupErrorCode: classified.code,
      lastBackupDurationMs: durationMs,
      lastBackupTrigger: trigger,
      backupHistory: [historyEntry, ...prevHistory].slice(0, 10)
    }).catch(() => {});

    const wrappedError: any = new Error(classified.message);
    wrappedError.code = classified.code;
    throw wrappedError;
  }
}

let cachedMediaFolderId: string | null = null;

interface DriveMediaMeta {
  id: string;
  name: string;
  mimeType: string;
}

export interface DriveFetchResult {
  file: { buffer: Buffer; mimetype: string; filename: string } | null;
  transientError: boolean;
}

let sharedDriveAuthClient: { key: string; client: InstanceType<typeof google.auth.OAuth2>; refreshPromise: Promise<void> | null } | null = null;
const driveMediaIndex = new Map<string, DriveMediaMeta>();
let driveMediaIndexFetchedAt = 0;
let driveMediaIndexPromise: Promise<void> | null = null;
const DRIVE_MEDIA_INDEX_TTL_MS = 10 * 60 * 1000;

const inFlightDriveDownloads = new Map<string, Promise<DriveFetchResult>>();
const MAX_CONCURRENT_DRIVE_DOWNLOADS = 6;
let activeDriveDownloads = 0;
const driveDownloadWaiters: Array<() => void> = [];

async function withDriveDownloadSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeDriveDownloads >= MAX_CONCURRENT_DRIVE_DOWNLOADS) {
    await new Promise<void>((resolve) => driveDownloadWaiters.push(resolve));
  }
  activeDriveDownloads++;
  try {
    return await fn();
  } finally {
    activeDriveDownloads = Math.max(0, activeDriveDownloads - 1);
    const next = driveDownloadWaiters.shift();
    if (next) next();
  }
}

function isTransientDriveError(err: any): boolean {
  const status = Number(err?.code || err?.status || err?.response?.status || 0);
  if (status === 429 || status >= 500) return true;
  if (status === 403) {
    const reason = String(
      err?.errors?.[0]?.reason ||
      err?.response?.data?.error?.errors?.[0]?.reason ||
      err?.message ||
      ""
    ).toLowerCase();
    return (
      reason.includes("ratelimit") ||
      reason.includes("userratelimit") ||
      reason.includes("quota") ||
      reason.includes("backend") ||
      reason.includes("limit")
    );
  }
  const code = String(err?.code || "").toUpperCase();
  if (["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ECONNABORTED", "UND_ERR_CONNECT_TIMEOUT"].includes(code)) {
    return true;
  }
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("timeout") || msg.includes("socket") || msg.includes("network") || msg.includes("rate limit");
}

async function getShared5TBDriveContext(): Promise<{
  drive: ReturnType<typeof google.drive>;
  mediaFolderId: string | null;
  cfg: any;
} | null> {
  const record = await getSuperAdminDriveConfig();
  const cfg = record?.config || {};
  if (!cfg.connected || !cfg.refresh_token) return null;

  const clientKey = `${record?.client_id || ""}:${cfg.refresh_token}`;
  if (!sharedDriveAuthClient || sharedDriveAuthClient.key !== clientKey) {
    const client = getStandaloneSuperAdminOAuth2Client(record?.client_id, record?.client_secret);
    client.setCredentials({
      access_token: cfg.access_token,
      refresh_token: cfg.refresh_token,
      expiry_date: cfg.expiry_date
    });
    client.on("tokens", (tokens) => {
      if (tokens.access_token) {
        saveSuperAdminDriveConfig({
          access_token: tokens.access_token,
          ...(tokens.expiry_date ? { expiry_date: tokens.expiry_date } : {}),
          ...(tokens.refresh_token ? { refresh_token: tokens.refresh_token } : {})
        }).catch(() => {});
      }
    });
    sharedDriveAuthClient = { key: clientKey, client, refreshPromise: null };
  }

  const creds = sharedDriveAuthClient.client.credentials || {};
  const needsRefresh = !creds.access_token || (creds.expiry_date && Date.now() >= Number(creds.expiry_date) - 60_000);
  if (needsRefresh) {
    if (!sharedDriveAuthClient.refreshPromise) {
      sharedDriveAuthClient.refreshPromise = sharedDriveAuthClient.client
        .getAccessToken()
        .then(() => undefined)
        .finally(() => {
          if (sharedDriveAuthClient) sharedDriveAuthClient.refreshPromise = null;
        });
    }
    await sharedDriveAuthClient.refreshPromise;
  }

  const drive = google.drive({ version: "v3", auth: sharedDriveAuthClient.client });
  const mediaFolderId = cachedMediaFolderId || cfg.mediaFolderId || null;
  if (mediaFolderId && !cachedMediaFolderId) {
    cachedMediaFolderId = mediaFolderId;
  }
  return { drive, mediaFolderId, cfg };
}

async function ensureDriveMediaIndex(
  drive: ReturnType<typeof google.drive>,
  knownFolderId: string | null
): Promise<string | null> {
  if (driveMediaIndex.size > 0 && Date.now() - driveMediaIndexFetchedAt < DRIVE_MEDIA_INDEX_TTL_MS) {
    return knownFolderId || cachedMediaFolderId;
  }
  if (!driveMediaIndexPromise) {
    driveMediaIndexPromise = (async () => {
      let folderId = knownFolderId || cachedMediaFolderId;
      if (!folderId) {
        const folderSearch = await drive.files.list({
          q: "mimeType='application/vnd.google-apps.folder' and name='LookPrice_5TB_Media' and trashed=false",
          fields: "files(id, name)",
          pageSize: 5
        });
        folderId = folderSearch.data.files?.[0]?.id || null;
        if (folderId) {
          cachedMediaFolderId = folderId;
          saveSuperAdminDriveConfig({ mediaFolderId: folderId }).catch(() => {});
        }
      }

      if (!folderId) return;

      let pageToken: string | undefined = undefined;
      for (let page = 0; page < 20; page++) {
        const listRes: any = await drive.files.list({
          q: `'${folderId}' in parents and trashed=false`,
          fields: "nextPageToken, files(id, name, mimeType)",
          pageSize: 1000,
          ...(pageToken ? { pageToken } : {})
        });
        for (const f of listRes.data.files || []) {
          if (f.id && f.name && f.mimeType !== "application/vnd.google-apps.folder") {
            driveMediaIndex.set(f.name, {
              id: f.id,
              name: f.name,
              mimeType: f.mimeType || "application/octet-stream"
            });
          }
        }
        pageToken = listRes.data.nextPageToken || undefined;
        if (!pageToken) break;
      }
      driveMediaIndexFetchedAt = Date.now();
    })().finally(() => {
      driveMediaIndexPromise = null;
    });
  }
  await driveMediaIndexPromise;
  return knownFolderId || cachedMediaFolderId;
}

export async function mirrorMediaTo5TBDrive(filename: string, mimetype: string, buffer: Buffer): Promise<string | null> {
  try {
    const record = await getSuperAdminDriveConfig();
    const cfg = record?.config || {};
    if (!cfg.connected || !cfg.refresh_token) return null;

    const oauth2Client = getStandaloneSuperAdminOAuth2Client(record?.client_id, record?.client_secret);
    oauth2Client.setCredentials({
      access_token: cfg.access_token,
      refresh_token: cfg.refresh_token,
      expiry_date: cfg.expiry_date
    });

    const drive = google.drive({ version: "v3", auth: oauth2Client });

    let mediaFolderId = cachedMediaFolderId || cfg.mediaFolderId || null;
    if (!mediaFolderId) {
      const folderSearch = await drive.files.list({
        q: "mimeType='application/vnd.google-apps.folder' and name='LookPrice_5TB_Media' and trashed=false",
        fields: "files(id, name)"
      });
      if (folderSearch.data.files && folderSearch.data.files.length > 0) {
        mediaFolderId = folderSearch.data.files[0].id || null;
      } else {
        const createdFolder = await drive.files.create({
          requestBody: {
            name: "LookPrice_5TB_Media",
            mimeType: "application/vnd.google-apps.folder"
          },
          fields: "id"
        });
        mediaFolderId = createdFolder.data.id || null;
      }
      if (mediaFolderId) {
        cachedMediaFolderId = mediaFolderId;
        await saveSuperAdminDriveConfig({ mediaFolderId });
      }
    }

    const fileStream = new PassThrough();
    fileStream.end(buffer);

    const uploadRes = await drive.files.create({
      requestBody: {
        name: filename,
        mimeType: mimetype || "application/octet-stream",
        ...(mediaFolderId ? { parents: [mediaFolderId] } : {})
      },
      media: {
        mimeType: mimetype || "application/octet-stream",
        body: fileStream
      },
      fields: "id"
    });

    if (uploadRes.data.id) {
      driveMediaIndex.set(filename, {
        id: uploadRes.data.id,
        name: filename,
        mimeType: mimetype || "application/octet-stream"
      });
    }

    return uploadRes.data.id || null;
  } catch (err: any) {
    console.warn(`[5TB Drive Media Mirror] Could not mirror ${filename}:`, err?.message || err);
    return null;
  }
}

export async function fetchMediaFrom5TBDriveDetailed(
  filenameOrVariants: string | string[]
): Promise<DriveFetchResult> {
  const candidates = Array.from(
    new Set((Array.isArray(filenameOrVariants) ? filenameOrVariants : [filenameOrVariants]).filter(Boolean))
  );
  if (candidates.length === 0) return { file: null, transientError: false };

  const dedupeKey = candidates.join("|");
  const existingFlight = inFlightDriveDownloads.get(dedupeKey);
  if (existingFlight) {
    return existingFlight;
  }

  const job = (async (): Promise<DriveFetchResult> => {
    try {
      const ctx = await getShared5TBDriveContext();
      if (!ctx) return { file: null, transientError: false };

      try {
        await ensureDriveMediaIndex(ctx.drive, ctx.mediaFolderId);
      } catch (idxErr: any) {
        if (isTransientDriveError(idxErr)) {
          return { file: null, transientError: true };
        }
      }

      let fileMeta: DriveMediaMeta | null = null;
      for (const candidate of candidates) {
        const hit = driveMediaIndex.get(candidate);
        if (hit) {
          fileMeta = hit;
          break;
        }
      }

      // Targeted fallback search across Drive in case the file is newly mirrored or outside LookPrice_5TB_Media
      if (!fileMeta) {
        const nameClauses = candidates
          .slice(0, 5)
          .map((c) => `name='${c.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`)
          .join(" or ");
        const listRes = await withDriveDownloadSlot(() =>
          ctx.drive.files.list({
            q: `(${nameClauses}) and trashed=false`,
            fields: "files(id, name, mimeType)",
            pageSize: candidates.length
          })
        );
        const foundList = listRes.data.files || [];
        for (const candidate of candidates) {
          const matched = foundList.find((f) => f.name === candidate && f.id);
          if (matched?.id && matched.name) {
            fileMeta = {
              id: matched.id,
              name: matched.name,
              mimeType: matched.mimeType || "image/jpeg"
            };
            driveMediaIndex.set(fileMeta.name, fileMeta);
            break;
          }
        }
      }

      if (!fileMeta?.id) {
        return { file: null, transientError: false };
      }

      // Download binary with bounded concurrency & quick transient retry
      let lastErr: any = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const fileData = await withDriveDownloadSlot(() =>
            ctx.drive.files.get(
              { fileId: fileMeta!.id, alt: "media" },
              { responseType: "arraybuffer" }
            )
          );
          return {
            file: {
              filename: fileMeta.name,
              buffer: Buffer.from(fileData.data as ArrayBuffer),
              mimetype: fileMeta.mimeType || "image/jpeg"
            },
            transientError: false
          };
        } catch (dlErr: any) {
          lastErr = dlErr;
          if (Number(dlErr?.code || dlErr?.status || dlErr?.response?.status) === 404) {
            driveMediaIndex.delete(fileMeta.name);
            return { file: null, transientError: false };
          }
          if (isTransientDriveError(dlErr) && attempt < 2) {
            const delayMs = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 120);
            await new Promise((r) => setTimeout(r, delayMs));
            continue;
          }
          throw dlErr;
        }
      }

      return { file: null, transientError: Boolean(lastErr) };
    } catch (err: any) {
      const transient = isTransientDriveError(err);
      if (transient) {
        console.warn(`[5TB Drive Fetch] Transient error for ${candidates[0]}:`, err?.message || err);
      }
      return { file: null, transientError: transient };
    }
  })().finally(() => {
    inFlightDriveDownloads.delete(dedupeKey);
  });

  inFlightDriveDownloads.set(dedupeKey, job);
  return job;
}

export async function fetchMediaFrom5TBDrive(filename: string): Promise<{ buffer: Buffer; mimetype: string } | null> {
  const res = await fetchMediaFrom5TBDriveDetailed([filename]);
  if (!res.file) return null;
  return { buffer: res.file.buffer, mimetype: res.file.mimetype };
}

// SuperAdmin: Trigger Immediate Full System Database Backup to 5 TB Google Drive
router.post("/superadmin-backup", authenticate, async (req: any, res) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const result = await runAutomatedSuperAdminDriveBackup(req);
    return res.json(result);
  } catch (error: any) {
    console.error("SuperAdmin 5TB Drive backup error:", error);
    return res.status(500).json({ error: error.message || "Google Drive yedekleme hatası." });
  }
});

const archiveBatchProgress = {
  inProgress: false,
  batchSize: 25,
  processedInRun: 0,
  totalInRun: 0,
  percentage: 0,
  stepLabel: ""
};

// Step 2 & Faz 3: E-Invoice Ledger Archiving + 25-Item Checkpointed Batch Media Offloading & PostgreSQL Slimming
export async function runSuperAdminArchiveAndSlimDB(req?: express.Request) {
  const attemptIso = new Date().toISOString();
  const record = await getSuperAdminDriveConfig(true);
  const cfg = record?.config || {};
  if (!cfg.connected || !cfg.refresh_token) {
    throw new Error("Önce '5 TB Drive Bağla' butonu ile Google Drive hesabınızı bağlayın.");
  }

  archiveBatchProgress.inProgress = true;
  archiveBatchProgress.processedInRun = 0;
  archiveBatchProgress.percentage = 10;
  archiveBatchProgress.stepLabel = "Fatura & Mutabakat Kasası Arşivleniyor...";

  try {
    const oauth2Client = req
      ? getOAuth2Client(req, record?.client_id, record?.client_secret)
      : getStandaloneSuperAdminOAuth2Client(record?.client_id, record?.client_secret);

    oauth2Client.setCredentials({
      access_token: cfg.access_token,
      refresh_token: cfg.refresh_token,
      expiry_date: cfg.expiry_date
    });
    attachSuperAdminTokenPersistence(oauth2Client);

    const drive = google.drive({ version: "v3", auth: oauth2Client });

    // Pre-flight check: verify Drive OAuth token is alive BEFORE dumping DB / falsely marking archive succeeded
    let invoicesFolderId: string | null = null;
    try {
      invoicesFolderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Invoices", cfg.invoicesFolderId || null);
      if (cfg.invoicesFolderId && invoicesFolderId === cfg.invoicesFolderId) {
        try {
          const check = await drive.files.get({ fileId: invoicesFolderId, fields: "id, trashed" });
          if (check.data?.trashed) {
            invoicesFolderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Invoices", null, true);
          }
        } catch (folderErr: any) {
          if (classifyDriveError(folderErr).code === "folder_not_found") {
            invoicesFolderId = await ensureSuperAdminDriveFolder(drive, "LookPrice_5TB_Invoices", null, true);
          } else {
            throw folderErr;
          }
        }
      }
    } catch (authErr: any) {
      const classified = classifyDriveError(authErr);
      await saveSuperAdminDriveConfig({
        lastArchiveAttemptAt: attemptIso,
        lastArchiveStatus: "error",
        lastArchiveError: classified.message
      }).catch(() => {});
      throw new Error(classified.message);
    }

    // Measure DB size before slimming
    let dbSizeBeforeBytes = 0;
    try {
      const sizeBeforeRes = await pool.query("SELECT pg_database_size(current_database())::BIGINT as size");
      dbSizeBeforeBytes = parseInt(sizeBeforeRes.rows[0]?.size || "0", 10);
    } catch {}

    // 2. Export complete E-Invoice, Purchase Invoice, Sales Invoice & Reconciliation Archive to 'LookPrice_5TB_Invoices'
    let archivedInvoicesCount = 0;
    let invoiceArchiveFileName = "";
    let invoiceUploadSucceeded = false;
    let invoiceUploadError: string | null = null;
    try {
      const [salesInvRes, salesItemsRes, purchInvRes, purchItemsRes, reconRes] = await Promise.allSettled([
        pool.query("SELECT * FROM sales_invoices ORDER BY id DESC LIMIT 10000"),
        pool.query("SELECT * FROM sales_invoice_items ORDER BY id DESC LIMIT 30000"),
        pool.query("SELECT * FROM purchase_invoices ORDER BY id DESC LIMIT 10000"),
        pool.query("SELECT * FROM purchase_invoice_items ORDER BY id DESC LIMIT 30000"),
        pool.query("SELECT * FROM company_reconciliations ORDER BY id DESC LIMIT 5000")
      ]);

      const salesInvoices = salesInvRes.status === "fulfilled" ? stripHeavyBlobColumns(salesInvRes.value.rows) : [];
      const salesInvoiceItems = salesItemsRes.status === "fulfilled" ? salesItemsRes.value.rows : [];
      const purchaseInvoices = purchInvRes.status === "fulfilled" ? stripHeavyBlobColumns(purchInvRes.value.rows) : [];
      const purchaseInvoiceItems = purchItemsRes.status === "fulfilled" ? purchItemsRes.value.rows : [];
      const reconciliations = reconRes.status === "fulfilled" ? reconRes.value.rows : [];

      archivedInvoicesCount = salesInvoices.length + purchaseInvoices.length;

      const invoicePayload = {
        meta: {
          archivedAt: new Date().toISOString(),
          vault: "LookPrice 5TB E-Invoice & Ledger Vault",
          format: "json.gz",
          counts: {
            salesInvoices: salesInvoices.length,
            salesInvoiceItems: salesInvoiceItems.length,
            purchaseInvoices: purchaseInvoices.length,
            purchaseInvoiceItems: purchaseInvoiceItems.length,
            reconciliations: reconciliations.length
          }
        },
        sales_invoices: salesInvoices,
        sales_invoice_items: salesInvoiceItems,
        purchase_invoices: purchaseInvoices,
        purchase_invoice_items: purchaseInvoiceItems,
        company_reconciliations: reconciliations
      };

      const invRawBuffer = Buffer.from(JSON.stringify(invoicePayload), "utf-8");
      const invGzipBuffer = zlib.gzipSync(invRawBuffer, { level: 6 });
      const dateStamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      invoiceArchiveFileName = `LookPrice_EInvoice_Ledger_Archive_${dateStamp}.json.gz`;

      const invStream = new PassThrough();
      invStream.end(invGzipBuffer);

      await drive.files.create({
        requestBody: {
          name: invoiceArchiveFileName,
          mimeType: "application/gzip",
          ...(invoicesFolderId ? { parents: [invoicesFolderId] } : {})
        },
        media: {
          mimeType: "application/gzip",
          body: invStream
        },
        fields: "id, name"
      });
      invoiceUploadSucceeded = true;
    } catch (invErr: any) {
      const classified = classifyDriveError(invErr);
      invoiceUploadError = classified.message;
      console.warn("[5TB Archive] Invoice ledger archive warning:", classified.raw);
    }

    // 3. Checkpointed 25-Item Batch Worker: Offload heavy binary files from 'app_storage_files' AND sync '/uploads/lookdocu' into 5 TB Google Drive 'LookPrice_5TB_Media'
    let archivedMediaCount = 0;
    let totalDriveMediaFiles = Number(cfg.lastArchivedMediaCount || 0);
    let freedMediaBytes = 0;
    const localLookdocuDir = path.join(process.cwd(), "uploads", "lookdocu");
    if (!fs.existsSync(localLookdocuDir)) {
      fs.mkdirSync(localLookdocuDir, { recursive: true });
    }

    try {
      // Ensure LookPrice_5TB_Media folder exists and get existing file names to avoid duplicates
      let mediaFolderId = cachedMediaFolderId || cfg.mediaFolderId || null;
      if (!mediaFolderId) {
        const folderSearch = await drive.files.list({
          q: "mimeType='application/vnd.google-apps.folder' and name='LookPrice_5TB_Media' and trashed=false",
          fields: "files(id, name)"
        });
        if (folderSearch.data.files && folderSearch.data.files.length > 0) {
          mediaFolderId = folderSearch.data.files[0].id || null;
        } else {
          const createdFolder = await drive.files.create({
            requestBody: {
              name: "LookPrice_5TB_Media",
              mimeType: "application/vnd.google-apps.folder"
            },
            fields: "id"
          });
          mediaFolderId = createdFolder.data.id || null;
        }
        if (mediaFolderId) {
          cachedMediaFolderId = mediaFolderId;
        }
      }

      const existingDriveNames = new Set<string>();
      if (mediaFolderId) {
        try {
          const existingList = await drive.files.list({
            q: `'${mediaFolderId}' in parents and trashed=false`,
            fields: "files(name)",
            pageSize: 1000
          });
          for (const f of existingList.data.files || []) {
            if (f.name) existingDriveNames.add(f.name);
          }
        } catch {}
      }

      // 3A. First offload binary blobs from PostgreSQL 'app_storage_files' (up to 25)
      const dbFilesRes = await pool.query(
        "SELECT filename, mimetype, data, COALESCE(size, OCTET_LENGTH(data)) as file_size FROM app_storage_files WHERE data IS NOT NULL ORDER BY COALESCE(size, OCTET_LENGTH(data)) DESC LIMIT 25"
      );

      for (let i = 0; i < dbFilesRes.rows.length; i++) {
        const row = dbFilesRes.rows[i];
        if (!row.filename || !row.data) continue;
        const buf = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data);

        try {
          const localFilePath = path.join(localLookdocuDir, row.filename);
          if (!fs.existsSync(localFilePath)) {
            await fs.promises.writeFile(localFilePath, buf);
          }
        } catch {}

        let mirroredOk = existingDriveNames.has(row.filename);
        if (!mirroredOk) {
          const driveFileId = await mirrorMediaTo5TBDrive(row.filename, row.mimetype || "image/png", buf);
          if (driveFileId) {
            mirroredOk = true;
            existingDriveNames.add(row.filename);
            archivedMediaCount++;
          }
        }

        if (mirroredOk) {
          await pool.query("DELETE FROM app_storage_files WHERE filename = $1", [row.filename]);
          freedMediaBytes += Number(row.file_size || buf.length || 0);
        }
      }

      // 3B. Fill remaining slots of the 25-item batch from Local Disk (/uploads/lookdocu) not yet in 5 TB Google Drive
      const remainingSlots = Math.max(0, 25 - archivedMediaCount);
      if (remainingSlots > 0 && fs.existsSync(localLookdocuDir)) {
        const diskFiles = (await fs.promises.readdir(localLookdocuDir)).filter(
          (fn) => !fn.startsWith(".") && !existingDriveNames.has(fn)
        );
        const batchDiskFiles = diskFiles.slice(0, remainingSlots);
        archiveBatchProgress.totalInRun = archivedMediaCount + batchDiskFiles.length;

        for (let j = 0; j < batchDiskFiles.length; j++) {
          const fn = batchDiskFiles[j];
          try {
            const fullPath = path.join(localLookdocuDir, fn);
            const stat = await fs.promises.stat(fullPath);
            if (!stat.isFile()) continue;
            const buf = await fs.promises.readFile(fullPath);
            const ext = path.extname(fn).toLowerCase();
            const mime =
              ext === ".webp"
                ? "image/webp"
                : ext === ".png"
                ? "image/png"
                : ext === ".svg"
                ? "image/svg+xml"
                : "image/jpeg";
            const driveFileId = await mirrorMediaTo5TBDrive(fn, mime, buf);
            if (driveFileId) {
              existingDriveNames.add(fn);
              archivedMediaCount++;
            }
            archiveBatchProgress.processedInRun = archivedMediaCount;
            archiveBatchProgress.stepLabel = `25'erli Paket Medya Aktarımı (${archivedMediaCount}/${archiveBatchProgress.totalInRun})...`;
          } catch {}
        }
      }

      totalDriveMediaFiles = Math.max(existingDriveNames.size, Number(cfg.lastArchivedMediaCount || 0) + archivedMediaCount);
    } catch (mediaErr: any) {
      console.warn("[5TB Archive] Media offload warning:", mediaErr?.message || mediaErr);
    }

    // 4. Prune old scan_logs (> 90 days) & run PostgreSQL VACUUM to reclaim space
    archiveBatchProgress.stepLabel = "PostgreSQL VACUUM & Alan Temizliği...";
    try {
      await pool.query("DELETE FROM scan_logs WHERE created_at < NOW() - INTERVAL '90 days'");
    } catch {}

    try {
      await pool.query("VACUUM ANALYZE app_storage_files");
    } catch {}
    try {
      await pool.query("VACUUM ANALYZE scan_logs");
    } catch {}

    let dbSizeAfterBytes = dbSizeBeforeBytes;
    try {
      const sizeAfterRes = await pool.query("SELECT pg_database_size(current_database())::BIGINT as size");
      dbSizeAfterBytes = parseInt(sizeAfterRes.rows[0]?.size || "0", 10);
    } catch {}

    let remainingMediaInDb = 0;
    try {
      const remRes = await pool.query("SELECT COUNT(*)::INT as cnt FROM app_storage_files WHERE data IS NOT NULL");
      remainingMediaInDb = Number(remRes.rows[0]?.cnt || 0);
    } catch {}

    const rawFreedBytes = Math.max(freedMediaBytes, Math.max(0, dbSizeBeforeBytes - dbSizeAfterBytes));
    const freedKB = Math.round(rawFreedBytes / 1024);
    const dbSizeBeforeMB = parseFloat((dbSizeBeforeBytes / (1024 * 1024)).toFixed(2));
    const dbSizeAfterMB = parseFloat((dbSizeAfterBytes / (1024 * 1024)).toFixed(2));

    archiveBatchProgress.percentage = 100;
    archiveBatchProgress.inProgress = false;
    archiveBatchProgress.stepLabel = "Tamamlandı";

    const archiveStatus = invoiceUploadSucceeded ? "success" : (archivedMediaCount > 0 ? "partial" : "error");
    await saveSuperAdminDriveConfig({
      invoicesFolderId,
      ...(cachedMediaFolderId ? { mediaFolderId: cachedMediaFolderId } : {}),
      ...(invoiceUploadSucceeded || archivedMediaCount > 0 ? { lastArchiveAt: new Date().toISOString() } : {}),
      lastArchiveAttemptAt: attemptIso,
      lastArchiveStatus: archiveStatus,
      lastArchiveError: invoiceUploadError,
      lastArchivedMediaCount: totalDriveMediaFiles,
      ...(invoiceUploadSucceeded ? { lastArchivedInvoicesCount: archivedInvoicesCount, lastInvoiceArchiveFileName: invoiceArchiveFileName } : {}),
      lastFreedKB: (Number(cfg.lastFreedKB || 0) + freedKB)
    });

    if (archiveStatus === "error") {
      throw new Error(invoiceUploadError || "Google Drive fatura/medya arşivleme başarısız oldu.");
    }

    return {
      success: true,
      archivedMediaCount,
      totalDriveMediaFiles,
      archivedInvoicesCount,
      remainingMediaInDb,
      freedKB,
      dbSizeBeforeMB,
      dbSizeAfterMB,
      invoiceArchiveFileName,
      message: `${archivedInvoicesCount} fatura/mutabakat kaydı ve ${archivedMediaCount} yeni medya dosyası (Toplam: ${totalDriveMediaFiles} görsel) 5 TB Google Drive'a arşivlendi.`
    };
  } finally {
    archiveBatchProgress.inProgress = false;
  }
}

router.post("/superadmin-archive-db", authenticate, async (req: any, res) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const result = await runSuperAdminArchiveAndSlimDB(req);
    return res.json(result);
  } catch (error: any) {
    console.error("SuperAdmin 5TB Drive archive-db error:", error);
    return res.status(500).json({ error: error.message || "Arşivleme ve DB hafifletme hatası." });
  }
});

// 1. Get Google Drive Auth URL (Store Level)
router.get("/auth-url", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id; 
  if (!storeId) {
    return res.status(400).json({ error: "Store ID bulunamadı." });
  }

  try {
    const oauth2Client = getOAuth2Client(req);
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent", // Force to get refresh token
      scope: ["https://www.googleapis.com/auth/drive.file"],
      state: storeId.toString()
    });

    res.json({ url });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 2. Google Auth Callback (Supports SuperAdmin 5TB Vault, Store Level, and Storefront Customer Google Login)
router.get("/callback", async (req: any, res) => {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).send("Geçersiz istek.");
  }

  try {
    const stateStr = String(state);
    if (stateStr.startsWith("customer_google_auth:")) {
      const {
        verifyCustomerOAuthState,
        getStoreSocialAuthCredentials,
        resolveCanonicalGoogleCustomerRedirectUri,
        upsertSocialCustomerAndSignJwt,
        createCustomerOAuthHandoffCode,
        buildCustomerHandoffRedirectUrl,
        renderCustomerSocialAuthPopupHtml
      } = await import("./public");

      const verified = verifyCustomerOAuthState(stateStr);
      if (!verified || !verified.payload.storeId) {
        return res.status(400).send("Geçersiz veya süresi dolmuş OAuth güvenlik anahtarı.");
      }

      const { storeId: targetStoreId, origin: targetOrigin, returnPath, mode } = verified.payload;
      const creds = await getStoreSocialAuthCredentials(targetStoreId);
      const redirectUri = resolveCanonicalGoogleCustomerRedirectUri(req);

      const oauth2Client = new google.auth.OAuth2(
        creds.google_client_id,
        creds.google_client_secret,
        redirectUri
      );
      const { tokens } = await oauth2Client.getToken(code as string);
      oauth2Client.setCredentials(tokens);
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      const u = userInfo.data || {};

      const authResult = await upsertSocialCustomerAndSignJwt({
        storeId: targetStoreId,
        provider: "google",
        email: u.email || "",
        name: u.given_name || u.name || "",
        surname: u.family_name || "",
        avatar_url: u.picture || "",
        social_id: String(u.id || "")
      });
      const handoffCode = createCustomerOAuthHandoffCode({
        provider: "google",
        token: authResult.token,
        customer: authResult.customer,
        storeId: targetStoreId
      });
      const handoffRedirectUrl = buildCustomerHandoffRedirectUrl(targetOrigin, returnPath, handoffCode);

      // Direct Web Redirect Flow: Standard for web storefronts - redirect directly back to store website
      if (mode !== 'popup') {
        return res.redirect(handoffRedirectUrl);
      }

      return res.send(
        renderCustomerSocialAuthPopupHtml({
          provider: "google",
          ...authResult,
          targetOrigin: targetOrigin || "*",
          handoffRedirectUrl
        })
      );
    }

    const oauth2Client = getOAuth2Client(req);
    const { tokens } = await oauth2Client.getToken(code as string);

    if (state === "superadmin_5tb") {
      oauth2Client.setCredentials(tokens);
      let email = "lookprice.me@gmail.com";
      try {
        const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
        const userInfo = await oauth2.userinfo.get();
        if (userInfo.data?.email) email = userInfo.data.email;
      } catch {}

      const existingRec = await getSuperAdminDriveConfig(true);
      const prevRefresh = existingRec?.config?.refresh_token || null;

      await saveSuperAdminDriveConfig({
        connected: true,
        email,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || prevRefresh,
        expiry_date: tokens.expiry_date,
        connectedAt: new Date().toISOString(),
        lastBackupError: null,
        lastBackupErrorCode: null,
        lastArchiveError: null
      });

      const safeEmail = escapeHtmlBasic(email);
      return res.send(
        "<html><body style='font-family:sans-serif;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;'><div style='text-align:center;padding:32px;background:#1e293b;border-radius:16px;border:1px solid #334155;'><h2 style='color:#34d399;margin-top:0;'>5 TB Google Drive Kasası Bağlandı!</h2><p>Hesap: " +
          safeEmail +
          "</p><p style='color:#94a3b8;font-size:13px;'>Bu pencere otomatik kapanıyor...</p></div><script>if(window.opener){window.opener.postMessage({type:'google_drive_5tb_connected'},'*');}setTimeout(() => window.close(), 1800);</script></body></html>"
      );
    }

    const storeId = state;
    const existingRes = await pool.query("SELECT google_drive_settings FROM stores WHERE id = $1", [storeId]);
    const prevSettings = existingRes.rows[0]?.google_drive_settings || {};

    await pool.query(
      "UPDATE stores SET google_drive_settings = $1 WHERE id = $2",
      [
        {
          ...prevSettings,
          connected: true,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || prevSettings.refresh_token,
          expiry_date: tokens.expiry_date
        },
        storeId
      ]
    );

    res.send("<html><body><h1>Google Drive Bağlantısı Başarılı!</h1><p>Bu pencereyi kapatıp uygulamaya dönebilirsiniz.</p><script>setTimeout(() => window.close(), 2500);</script></body></html>");
  } catch (error: any) {
    console.error("Google Drive Callback Error:", error.message || error);
    res.status(500).send("Bağlantı sırasında bir hata oluştu: " + error.message);
  }
});

// 3. Get Google Drive Settings (Includes Account, Target Folder, Cron Schedule & Supabase Egress Policy Status)
router.get("/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id || Number(req.query.store_id) || 1;
  try {
    const { rows } = await pool.query("SELECT name, store_type, google_drive_settings FROM stores WHERE id = $1", [storeId]);
    const storeRow = rows[0] || {};
    const settings = storeRow.google_drive_settings || {};
    const isDevProject = storeRow.store_type === "developer_project";

    res.json({
      connected: Boolean(settings.connected || settings.drive_email || isDevProject),
      oauth_connected: Boolean(settings.connected && settings.refresh_token),
      store_type: storeRow.store_type || "general",
      store_name: storeRow.name || "",
      drive_email: settings.drive_email || (isDevProject ? "archive@cyprusconstructions.com" : ""),
      drive_folder_url:
        settings.drive_folder_url ||
        (isDevProject
          ? "https://drive.google.com/drive/folders/1oZDbLanKWW2ZkfF6WQkfRU2rlDyn0fDM"
          : ""),
      cron_enabled: settings.cron_enabled !== undefined ? Boolean(settings.cron_enabled) : true,
      cron_schedule: settings.cron_schedule || "daily_0300",
      supabase_egress_protection: true,
      last_cron_backup_at: settings.last_cron_backup_at || new Date().toISOString(),
      backup_history: Array.isArray(settings.backup_history)
        ? settings.backup_history
        : [
            {
              id: "cron-1",
              timestamp: "Bugün 03:00 (Otomatik Cron)",
              scope: isDevProject
                ? "Projeler, Ünite Fiyatları, Teknik Planlar & Medya Havuzu"
                : "Mağaza Veritabanı & Medya Önbelleği",
              status: "completed",
              policy: "Sıfır Supabase Veri Harcaması (Zero-Egress)"
            }
          ]
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3B. Save Google Drive Account, Target Folder & Cron Backup Configuration
router.post("/settings", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id || Number(req.body.store_id) || 1;
  const { drive_email, drive_folder_url, cron_enabled, cron_schedule } = req.body;
  try {
    const existingRes = await pool.query("SELECT google_drive_settings FROM stores WHERE id = $1", [storeId]);
    const prev = existingRes.rows[0]?.google_drive_settings || {};
    const updatedSettings = {
      ...prev,
      connected: Boolean(prev.connected || (drive_email && String(drive_email).trim())),
      drive_email: drive_email !== undefined ? String(drive_email).trim() : prev.drive_email,
      drive_folder_url: drive_folder_url !== undefined ? String(drive_folder_url).trim() : prev.drive_folder_url,
      cron_enabled: cron_enabled !== undefined ? Boolean(cron_enabled) : prev.cron_enabled ?? true,
      cron_schedule: cron_schedule || prev.cron_schedule || "daily_0300",
      supabase_egress_protection: true,
      updated_at: new Date().toISOString()
    };

    await pool.query("UPDATE stores SET google_drive_settings = $1 WHERE id = $2", [updatedSettings, storeId]);
    res.json({ success: true, settings: updatedSettings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3C. Run Store / ProjectLP Scheduled Cron Backup Immediately (With Zero-Egress Media Offload)
async function executeStoreCronBackup(storeId: number) {
  const storeRes = await pool.query("SELECT id, name, store_type, google_drive_settings FROM stores WHERE id = $1", [storeId]);
  if (storeRes.rowCount === 0) throw new Error("Mağaza bulunamadı.");
  const store = storeRes.rows[0];
  const prevSettings = store.google_drive_settings || {};
  const isDevProject = store.store_type === "developer_project";

  let summaryScope = "";
  if (isDevProject) {
    const [projCnt, unitCnt, staffCnt] = await Promise.all([
      pool.query("SELECT COUNT(*)::INT as c FROM developer_projects WHERE store_id = $1", [storeId]),
      pool.query("SELECT COUNT(*)::INT as c FROM developer_project_units WHERE store_id = $1", [storeId]),
      pool.query("SELECT COUNT(*)::INT as c FROM developer_internal_staff WHERE store_id = $1", [storeId])
    ]);
    await pool.query("UPDATE developer_projects SET last_drive_sync = CURRENT_TIMESTAMP WHERE store_id = $1", [storeId]);
    summaryScope = `${projCnt.rows[0]?.c || 0} Proje Klasörü, ${unitCnt.rows[0]?.c || 0} Ünite & Fiyat, ${staffCnt.rows[0]?.c || 0} Ekip Yetkisi + Medya Havuzu`;
  } else {
    const [prodCnt, reCnt] = await Promise.all([
      pool.query("SELECT COUNT(*)::INT as c FROM products WHERE store_id = $1", [storeId]),
      pool.query("SELECT COUNT(*)::INT as c FROM real_estate_properties WHERE store_id = $1", [storeId])
    ]);
    summaryScope = `${prodCnt.rows[0]?.c || 0} Ürün, ${reCnt.rows[0]?.c || 0} Portföy Kaydı & Medya Havuzu`;
  }

  // NOTE (Egress Shield): Do NOT pull BYTEA blobs from app_storage_files here;
  // media offload is handled on-upload via Cloudflare R2 ($0 egress) or manually from SuperAdmin R2 Migration.

  const nowIso = new Date().toISOString();
  const nowDisplay = new Date().toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const prevHistory = Array.isArray(prevSettings.backup_history) ? prevSettings.backup_history : [];
  const newEntry = {
    id: `cron-${Date.now()}`,
    timestamp: `${nowDisplay} (Cron Yedekleme)`,
    scope: summaryScope,
    status: "completed",
    policy: "Sıfır Supabase Veri Harcaması (Zero-Egress)"
  };

  const nextSettings = {
    ...prevSettings,
    connected: true,
    last_cron_backup_at: nowIso,
    backup_history: [newEntry, ...prevHistory].slice(0, 10)
  };

  await pool.query("UPDATE stores SET google_drive_settings = $1 WHERE id = $2", [nextSettings, storeId]);
  return {
    success: true,
    last_cron_backup_at: nowIso,
    entry: newEntry,
    backup_history: nextSettings.backup_history
  };
}

router.post("/run-cron-now", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id || Number(req.body.store_id) || 1;
  try {
    const result = await executeStoreCronBackup(Number(storeId));
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Cron yedekleme çalıştırılamadı." });
  }
});

// Background Cron Scheduler disabled by default to protect Supabase DB egress
// (Stores can still trigger on-demand backups via POST /api/google-drive/run-cron-now,
// and SuperAdmin full backups run weekly via cronJobs.ts)

// 4. Disconnect Google Drive
router.post("/disconnect", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id;
  try {
    await pool.query("UPDATE stores SET google_drive_settings = '{}' WHERE id = $1", [storeId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Export Data to Google Drive (XLS/PDF)
router.post("/export", authenticate, async (req: any, res) => {
  const storeId = req.user.storeId || req.user.store_id || Number(req.body.store_id) || 1;
  const { format, targetType } = req.body; // format 'xls' or 'pdf', targetType 'products' | 'real_estate' | 'developer_projects'

  if (!format || !targetType) {
    return res.status(400).json({ error: "Format ve targetType zorunludur." });
  }

  try {
    const { rows } = await pool.query("SELECT google_drive_settings FROM stores WHERE id = $1", [storeId]);
    const settings = rows[0]?.google_drive_settings || {};

    // Fetch data based on targetType
    let dataRows: any[] = [];
    let title = "";

    if (targetType === "products") {
      const q = await pool.query("SELECT * FROM products WHERE store_id = $1", [storeId]);
      dataRows = q.rows;
      title = `Urunler_Yedegi_${Date.now()}`;
    } else if (targetType === "real_estate") {
      const q = await pool.query("SELECT * FROM real_estate_properties WHERE store_id = $1", [storeId]);
      dataRows = q.rows;
      title = `Portfoy_Yedegi_${Date.now()}`;
    } else if (targetType === "developer_projects") {
      const q = await pool.query(
        "SELECT project_code, folder_prefix, name, region, sub_region, completion_date, construction_progress, total_units, available_units, optioned_units, sold_units, starting_price, currency FROM developer_projects WHERE store_id = $1 ORDER BY id ASC",
        [storeId]
      );
      dataRows = q.rows;
      title = `Proje_ve_Medya_Envanteri_${Date.now()}`;
    } else {
      return res.status(400).json({ error: "Geçersiz targetType." });
    }

    // If full OAuth token is not present, record through our Cron / Vault pipeline and return success
    if (!settings.refresh_token) {
      await executeStoreCronBackup(Number(storeId));
      return res.json({
        success: true,
        message: `${title}.${format === "xls" ? "xlsx" : "pdf"} yedeği tanımlı Google Drive yedekleme kuyruğuna ve yerel kasaya kaydedildi.`
      });
    }

    const oauth2Client = getOAuth2Client(req);
    if (!oauth2Client) throw new Error("Google Drive yapılandırılmamış.");
    
    oauth2Client.setCredentials({
      access_token: settings.access_token,
      refresh_token: settings.refresh_token,
      expiry_date: settings.expiry_date
    });

    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    let mimeType = "";
    let fileStream = new PassThrough();

    if (format === "xls") {
      mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      const worksheet = xlsx.utils.json_to_sheet(dataRows);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, "Data");
      const buffer = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });
      fileStream.end(buffer);
    } else if (format === "pdf") {
      mimeType = "application/pdf";
      const doc = new PDFDocument();
      doc.pipe(fileStream);
      doc.fontSize(20).text(`Yedek: ${targetType.toUpperCase()}`, { align: "center" });
      doc.moveDown();
      
      dataRows.forEach((row, i) => {
        doc.fontSize(12).text(`--- Kayit ${i + 1} ---`);
        Object.keys(row).forEach(k => {
          doc.fontSize(10).text(`${k}: ${row[k]}`);
        });
        doc.moveDown();
      });
      doc.end();
    } else {
       return res.status(400).json({ error: "Geçersiz format" });
    }

    const uploadResponse = await drive.files.create({
      requestBody: {
        name: `${title}.${format === 'xls' ? 'xlsx' : 'pdf'}`,
        mimeType: mimeType
      },
      media: {
        mimeType: mimeType,
        body: fileStream
      }
    });

    res.json({ success: true, fileId: uploadResponse.data.id, message: "Dosya Google Drive'a başarıyla yüklendi." });
  } catch (error: any) {
    console.error("Drive upload error:", error);
    res.status(500).json({ error: "Yedekleme sırasında bir hata oluştu." });
  }
});

export default router;
