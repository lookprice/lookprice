import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { pool } from '../../models/db';
import { mirrorMediaTo5TBDrive, fetchMediaFrom5TBDriveDetailed } from '../googleDrive';
import {
  isR2Configured,
  uploadBufferToR2,
  getBufferFromR2Detailed,
  getR2PublicUrl,
  getR2Config,
} from '../../src/services/backend/r2StorageService';

const uploadsStoresDir = path.join(process.cwd(), 'uploads', 'stores');
if (!fs.existsSync(uploadsStoresDir)) {
  fs.mkdirSync(uploadsStoresDir, { recursive: true });
}

// Negative cache to prevent repeated BYTEA/R2 queries for genuinely missing files (never cached on transient errors)
const missingDbFilesCache = new Map<string, number>();
const MISSING_TTL_MS = 5 * 60 * 1000; // 5 minutes
const dedupedMediaCache = new Set<string>();

const RASTER_OPTIMIZABLE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'avif']);

export async function optimizeMediaBuffer(
  buffer: Buffer,
  ext: string
): Promise<{ buffer: Buffer; ext: string; mimeType: string }> {
  const lowerExt = String(ext || 'png').toLowerCase().replace('jpeg', 'jpg');
  const fallbackMime = lowerExt === 'svg' ? 'image/svg+xml' : lowerExt === 'jpg' ? 'image/jpeg' : `image/${lowerExt}`;

  if (!RASTER_OPTIMIZABLE_EXTS.has(lowerExt) || buffer.length < 16 * 1024) {
    return { buffer, ext: lowerExt, mimeType: fallbackMime };
  }

  try {
    const webpBuf = await sharp(buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    if (webpBuf.length > 0 && (webpBuf.length < buffer.length || buffer.length > 150 * 1024)) {
      return { buffer: webpBuf, ext: 'webp', mimeType: 'image/webp' };
    }
  } catch {
    // Keep original buffer if sharp cannot decode this variant
  }

  return { buffer, ext: lowerExt, mimeType: fallbackMime };
}

async function persistMediaDeduplicated(rawBuffer: Buffer, rawExt: string, prefix: string): Promise<string> {
  const { buffer, ext, mimeType } = await optimizeMediaBuffer(rawBuffer, rawExt);
  const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 20);
  const storeMatch = String(prefix || '').match(/^(store_?\d+)/i);
  const scopedPrefix = storeMatch ? storeMatch[1].toLowerCase() : (String(prefix || 'media').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) || 'media');
  const filename = `${scopedPrefix}_${hash}.${ext}`;

  const localLookdocuDir = path.join(process.cwd(), 'uploads', 'lookdocu');
  if (!fs.existsSync(localLookdocuDir)) {
    fs.mkdirSync(localLookdocuDir, { recursive: true });
  }
  const localLookdocuPath = path.join(localLookdocuDir, filename);

  if (dedupedMediaCache.has(filename) || fs.existsSync(localLookdocuPath)) {
    dedupedMediaCache.add(filename);
    return resolvePublicMediaUrl(filename);
  }

  try {
    fs.writeFileSync(localLookdocuPath, buffer);
    if (scopedPrefix.startsWith('store')) {
      fs.writeFileSync(path.join(uploadsStoresDir, filename), buffer);
    }
  } catch (localErr) {
    console.warn("Failed to write optimized media locally:", localErr);
  }

  const saved = await saveBufferToDatabase(filename, mimeType, buffer);
  if (saved) {
    if (dedupedMediaCache.size > 10000) dedupedMediaCache.clear();
    dedupedMediaCache.add(filename);
  }

  return resolvePublicMediaUrl(filename);
}

export async function saveBufferToDatabase(filename: string, mimetype: string, buffer: Buffer): Promise<boolean> {
  // Asynchronously mirror uploaded media into the 5 TB Google Drive Vault ('LookPrice_5TB_Media')
  mirrorMediaTo5TBDrive(filename, mimetype, buffer).catch(() => {});

  missingDbFilesCache.delete(filename);

  // 1. Primary Zero-Egress Backend: Cloudflare R2 ($0 bandwidth, skips Supabase PostgreSQL BYTEA bloat!)
  if (isR2Configured()) {
    const r2Res = await uploadBufferToR2(filename, mimetype || 'application/octet-stream', buffer);
    if (r2Res.success) {
      return true;
    }
    console.warn(`[Storage R2] Upload failed for ${filename}, falling back to DB:`, r2Res.error);
  }

  // 2. Fallback: Persist in PostgreSQL only when R2 is not yet configured or transiently unavailable
  try {
    await pool.query(`
      INSERT INTO app_storage_files (filename, mimetype, data, size, created_at)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      ON CONFLICT (filename) DO UPDATE 
      SET mimetype = EXCLUDED.mimetype, data = EXCLUDED.data, size = EXCLUDED.size, created_at = CURRENT_TIMESTAMP
    `, [filename, mimetype, buffer, buffer.length]);
    return true;
  } catch (err: any) {
    console.warn(`[Storage DB] Failed to save ${filename} to PostgreSQL:`, err?.message || err);
    return false;
  }
}

export interface StorageDbResult {
  file: { buffer: Buffer; mimetype: string; filename?: string; source?: string } | null;
  transientError: boolean;
}

export async function getFileFromDatabaseDetailed(
  filenameOrVariants: string | string[]
): Promise<StorageDbResult> {
  const candidates = (Array.isArray(filenameOrVariants) ? filenameOrVariants : [filenameOrVariants]).filter(Boolean);
  if (candidates.length === 0) return { file: null, transientError: false };

  const now = Date.now();
  const uncheckedCandidates = candidates.filter((fn) => {
    const exp = missingDbFilesCache.get(fn);
    if (exp && now < exp) return false;
    if (exp && now >= exp) missingDbFilesCache.delete(fn);
    return true;
  });

  if (uncheckedCandidates.length === 0) {
    return { file: null, transientError: false };
  }

  let hadTransientError = false;

  // 1. Primary Zero-Egress Read: Cloudflare R2 (0 Supabase DB queries, $0 bandwidth)
  if (isR2Configured()) {
    try {
      const r2Res = await getBufferFromR2Detailed(uncheckedCandidates);
      if (r2Res.file) {
        return {
          file: {
            filename: r2Res.file.filename,
            buffer: r2Res.file.buffer,
            mimetype: r2Res.file.mimetype || 'image/jpeg',
            source: 'CLOUDFLARE-R2',
          },
          transientError: false,
        };
      }
      if (r2Res.transientError) {
        hadTransientError = true;
      }
    } catch (r2Err: any) {
      hadTransientError = true;
      console.warn(`[Storage R2] Read error for ${uncheckedCandidates[0]}:`, r2Err?.message || r2Err);
    }
  }

  try {
    // 2. Legacy PostgreSQL fallback (with automatic background migration to R2 when configured)
    const res = await pool.query(`
      SELECT filename, mimetype, data 
      FROM app_storage_files 
      WHERE filename = ANY($1) 
      LIMIT 1
    `, [uncheckedCandidates]);
    if (res.rows.length > 0 && res.rows[0].data) {
      const buf = Buffer.isBuffer(res.rows[0].data) ? res.rows[0].data : Buffer.from(res.rows[0].data);
      const mime = res.rows[0].mimetype || 'image/png';
      const fn = res.rows[0].filename;
      if (isR2Configured() && fn) {
        // Lazy-migrate to Cloudflare R2 so future cold starts never read this BYTEA from Supabase again
        uploadBufferToR2(fn, mime, buf).catch(() => {});
      }
      return {
        file: {
          filename: fn,
          buffer: buf,
          mimetype: mime,
          source: 'PG-LEGACY',
        },
        transientError: false,
      };
    }
  } catch (err: any) {
    hadTransientError = true;
    console.warn(`[Storage DB] Error fetching ${uncheckedCandidates[0]} from PostgreSQL:`, err?.message || err);
  }

  // 3. Fallback: Check ALL extension variants in 5 TB Google Drive Vault ('LookPrice_5TB_Media')
  try {
    const driveRes = await fetchMediaFrom5TBDriveDetailed(uncheckedCandidates);
    if (driveRes.file) {
      const matchedName = driveRes.file.filename || uncheckedCandidates[0];
      if (isR2Configured()) {
        uploadBufferToR2(matchedName, driveRes.file.mimetype, driveRes.file.buffer).catch(() => {});
      }
      return {
        file: {
          filename: matchedName,
          buffer: driveRes.file.buffer,
          mimetype: driveRes.file.mimetype,
          source: '5TB-DRIVE-VAULT',
        },
        transientError: false,
      };
    }
    if (driveRes.transientError) {
      hadTransientError = true;
    }
  } catch (driveErr: any) {
    hadTransientError = true;
    console.warn(`[5TB Drive] Unexpected error fetching ${uncheckedCandidates[0]}:`, driveErr?.message || driveErr);
  }

  // Only negative-cache when NO transient backend error occurred
  if (!hadTransientError) {
    if (missingDbFilesCache.size > 5000) {
      missingDbFilesCache.clear();
    }
    for (const fn of uncheckedCandidates) {
      missingDbFilesCache.set(fn, now + MISSING_TTL_MS);
    }
  }

  return { file: null, transientError: hadTransientError };
}

export async function getFileFromDatabase(
  filenameOrVariants: string | string[]
): Promise<{ buffer: Buffer; mimetype: string; filename?: string; source?: string } | null> {
  const res = await getFileFromDatabaseDetailed(filenameOrVariants);
  return res.file;
}

export function resolvePublicMediaUrl(filename: string): string {
  // Always serve via our resilient /api/storage/* endpoint (RAM cache -> Local Disk -> R2 SigV4 $0 egress -> PG -> 5TB Drive Vault)
  // so Cloudflare .r2.dev 401/403 access restrictions or custom-domain CORS issues can never break logos or room/product photos.
  if (process.env.R2_DIRECT_PUBLIC_URLS === 'true') {
    const r2Pub = getR2PublicUrl(filename);
    if (r2Pub && !r2Pub.includes('.r2.dev/') && !r2Pub.includes('.r2.cloudflarestorage.com/')) {
      return r2Pub;
    }
  }
  return `/api/storage/${filename}`;
}

export async function saveBase64Image(base64Data: string, prefix: string): Promise<string> {
  if (!base64Data || typeof base64Data !== 'string' || !base64Data.startsWith('data:image/')) {
    return base64Data;
  }
  const matches = base64Data.match(/^data:image\/([a-zA-Z0-9\+\-\.]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return base64Data;
  }
  let ext = matches[1];
  if (ext === 'jpeg') ext = 'jpg';
  if (ext === 'svg+xml') ext = 'svg';
  const cleanBase64 = matches[2].replace(/\s+/g, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length < 50) return base64Data; // Keep tiny SVGs or icons inline if negligible

  return await persistMediaDeduplicated(buffer, ext, prefix);
}

export async function replaceAllBase64InString(str: string, prefix: string): Promise<string> {
  if (!str || typeof str !== 'string' || !str.includes('data:image/')) return str;

  // Let's match all base64 occurrences
  const regex = /data:image\/([a-zA-Z0-9\+\-\.]+);base64,([a-zA-Z0-9\+\/=\s]+)/g;
  let match;
  let resultStr = str;
  const matchesToReplace: Array<{ fullMatch: string; extMatch: string; base64Str: string }> = [];

  while ((match = regex.exec(str)) !== null) {
    matchesToReplace.push({
      fullMatch: match[0],
      extMatch: match[1],
      base64Str: match[2]
    });
  }

  for (const item of matchesToReplace) {
    try {
      let ext = item.extMatch;
      if (ext === 'jpeg') ext = 'jpg';
      if (ext === 'svg+xml') ext = 'svg';
      const cleanBase64 = item.base64Str.replace(/\s+/g, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length < 50) continue;

      const url = await persistMediaDeduplicated(buffer, ext, prefix);
      resultStr = resultStr.replace(item.fullMatch, url);
    } catch (e) {
      console.error("Error processing base64 replace:", e);
    }
  }

  return resultStr;
}

export async function cleanDeepBase64(data: any, prefix: string): Promise<any> {
  if (!data) return data;
  if (typeof data === 'string') {
    return await replaceAllBase64InString(data, prefix);
  }
  if (Array.isArray(data)) {
    const cleanedArray = [];
    for (let idx = 0; idx < data.length; idx++) {
      cleanedArray.push(await cleanDeepBase64(data[idx], `${prefix}_i${idx}`));
    }
    return cleanedArray;
  }
  if (typeof data === 'object') {
    const cleaned: any = {};
    for (const key of Object.keys(data)) {
      cleaned[key] = await cleanDeepBase64(data[key], `${prefix}_${key}`);
    }
    return cleaned;
  }
  return data;
}

/**
 * Rewrites legacy direct Supabase Storage URLs, restricted .r2.dev URLs, or /uploads paths
 * to our resilient /api/storage/* endpoint so media loads cleanly with zero 401/402 failures.
 */
export function normalizeStorageUrl(rawUrl: string | null | undefined, storeId?: number | string | null, brandName?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('data:image/')) return trimmed;

  let storagePath = '';

  const r2PublicBase = getR2Config().publicUrl;

  // 1. Cloudflare R2 public dev URLs (*.r2.dev) or direct S3 URLs -> rewrite to /api/storage/<key>
  if (trimmed.includes('.r2.dev/')) {
    storagePath = trimmed.split('.r2.dev/')[1] || '';
  } else if (trimmed.includes('.r2.cloudflarestorage.com/')) {
    const afterHost = trimmed.split('.r2.cloudflarestorage.com/')[1] || '';
    const segs = afterHost.split('/');
    storagePath = segs.length > 1 ? segs.slice(1).join('/') : segs[0];
  } else if (r2PublicBase && trimmed.startsWith(r2PublicBase + '/') && process.env.R2_DIRECT_PUBLIC_URLS !== 'true') {
    storagePath = trimmed.slice(r2PublicBase.length + 1);
  } else if (trimmed.includes('.supabase.co/storage/v1/object/public/')) {
    // 2. Direct Supabase Storage public URL -> extract filename
    const parts = trimmed.split('/storage/v1/object/public/')[1];
    if (parts) {
      const segs = parts.split('/');
      // remove bucket name (e.g. 'lookdocu' or 'stores')
      storagePath = segs.length > 1 ? segs.slice(1).join('/') : segs[0];
    }
  } else if (trimmed.startsWith('/uploads/lookdocu/')) {
    storagePath = trimmed.replace('/uploads/lookdocu/', '');
  } else if (trimmed.startsWith('/uploads/stores/')) {
    storagePath = trimmed.replace('/uploads/stores/', '');
  } else if (trimmed.startsWith('/uploads/')) {
    storagePath = trimmed.replace('/uploads/', '');
  } else if (trimmed.startsWith('/api/storage/')) {
    storagePath = trimmed.replace('/api/storage/', '');
  } else if (trimmed.startsWith('api/storage/')) {
    storagePath = trimmed.replace('api/storage/', '');
  } else if (/^https?:\/\/[^/]+\/api\/storage\/(.+)$/i.test(trimmed)) {
    const match = trimmed.match(/^https?:\/\/[^/]+\/api\/storage\/(.+)$/i);
    if (match?.[1]) storagePath = match[1];
  }

  if (!storagePath) {
    return trimmed;
  }

  // Strip existing query string from storagePath before re-attaching storeId/brand
  const [cleanPath, existingQuery] = storagePath.split('?');
  const params = new URLSearchParams(existingQuery || '');
  if (storeId !== undefined && storeId !== null && String(storeId) !== '' && !params.has('storeId')) {
    params.set('storeId', String(storeId));
  }
  if (brandName && !params.has('brand')) {
    params.set('brand', String(brandName).slice(0, 40));
  }
  const qs = params.toString();
  return `/api/storage/${cleanPath}${qs ? `?${qs}` : ''}`;
}

export function normalizeProductMedia<T extends Record<string, any>>(item: T, fallbackStoreId?: number | string | null): T {
  if (!item || typeof item !== 'object') return item;
  const effStoreId = item.store_id ?? fallbackStoreId;
  const copy: any = { ...item };

  if (typeof copy.image_url === 'string' && copy.image_url.trim()) {
    copy.image_url = normalizeStorageUrl(copy.image_url, effStoreId);
  }

  if (Array.isArray(copy.images)) {
    copy.images = copy.images.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, effStoreId) : img));
  } else if (typeof copy.images === 'string' && copy.images.trim()) {
    const rawStr = copy.images.trim();
    if (rawStr.startsWith('[')) {
      try {
        const parsed = JSON.parse(rawStr);
        if (Array.isArray(parsed)) {
          copy.images = JSON.stringify(parsed.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, effStoreId) : img)));
        }
      } catch {
        // leave unparseable string untouched
      }
    } else if (rawStr.startsWith('http') || rawStr.startsWith('/') || rawStr.startsWith('api/storage/')) {
      copy.images = normalizeStorageUrl(rawStr, effStoreId);
    }
  }

  if (Array.isArray(copy.variants)) {
    copy.variants = copy.variants.map((v: any) => {
      if (!v || typeof v !== 'object') return v;
      const vCopy = { ...v };
      if (typeof vCopy.image_url === 'string' && vCopy.image_url.trim()) {
        vCopy.image_url = normalizeStorageUrl(vCopy.image_url, effStoreId);
      }
      if (Array.isArray(vCopy.images)) {
        vCopy.images = vCopy.images.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, effStoreId) : img));
      }
      return vCopy;
    });
  } else if (typeof copy.variants === 'string' && copy.variants.trim().startsWith('[')) {
    try {
      const parsedVars = JSON.parse(copy.variants);
      if (Array.isArray(parsedVars)) {
        copy.variants = JSON.stringify(
          parsedVars.map((v: any) => {
            if (!v || typeof v !== 'object') return v;
            const vCopy = { ...v };
            if (typeof vCopy.image_url === 'string' && vCopy.image_url.trim()) {
              vCopy.image_url = normalizeStorageUrl(vCopy.image_url, effStoreId);
            }
            if (Array.isArray(vCopy.images)) {
              vCopy.images = vCopy.images.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, effStoreId) : img));
            }
            return vCopy;
          })
        );
      }
    } catch {
      // ignore invalid JSON
    }
  }

  if (copy.sector_data && typeof copy.sector_data === 'object' && Array.isArray(copy.sector_data.images)) {
    copy.sector_data = {
      ...copy.sector_data,
      images: copy.sector_data.images.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, effStoreId) : img)),
    };
  }

  return copy;
}

export function normalizeHotelRoomsMedia(rooms: any[], storeId?: number | string | null): any[] {
  if (!Array.isArray(rooms)) return [];
  return rooms.map((room: any) => {
    if (!room || typeof room !== 'object') return room;
    const copy = { ...room };
    if (Array.isArray(copy.images)) {
      copy.images = copy.images.map((img: any) =>
        typeof img === 'string' ? normalizeStorageUrl(img, storeId) : img
      );
    } else if (typeof copy.images === 'string' && copy.images.trim()) {
      try {
        const parsed = JSON.parse(copy.images);
        if (Array.isArray(parsed)) {
          copy.images = parsed.map((img: any) => (typeof img === 'string' ? normalizeStorageUrl(img, storeId) : img));
        } else {
          copy.images = normalizeStorageUrl(copy.images, storeId);
        }
      } catch {
        copy.images = normalizeStorageUrl(copy.images, storeId);
      }
    }
    if (typeof copy.cover_image === 'string' && copy.cover_image.trim()) {
      copy.cover_image = normalizeStorageUrl(copy.cover_image, storeId);
    }
    if (typeof copy.image === 'string' && copy.image.trim()) {
      copy.image = normalizeStorageUrl(copy.image, storeId);
    }
    return copy;
  });
}

export function normalizeHeroBannersMedia(banners: any[], storeId?: number | string | null): any[] {
  if (!Array.isArray(banners)) return [];
  return banners.map((banner: any) => {
    if (typeof banner === 'string') {
      return banner.trim() ? normalizeStorageUrl(banner, storeId) : banner;
    }
    if (!banner || typeof banner !== 'object') return banner;
    const copy = { ...banner };
    if (typeof copy.image_url === 'string' && copy.image_url.trim()) {
      copy.image_url = normalizeStorageUrl(copy.image_url, storeId);
    }
    if (typeof copy.mobile_image_url === 'string' && copy.mobile_image_url.trim()) {
      copy.mobile_image_url = normalizeStorageUrl(copy.mobile_image_url, storeId);
    }
    return copy;
  });
}
