import cron from 'node-cron';
import { pool } from '../../models/db';
import axios from 'axios';
import xml2js from 'xml2js';
import { HepsiburadaService } from './backend/hepsiburadaService';
import { AmazonService } from './backend/amazonService';
import { IntegrationService } from './IntegrationService';
import { fetchTCMBRatesWithRetry } from '../utils/tcmbFetcher';
import { syncStoreN11OrdersToDatabase, syncStoreTrendyolOrdersToDatabase, computeSellableStock } from './marketplaceSync';
import {
  runAutomatedSuperAdminDriveBackup,
  runSuperAdminArchiveAndSlimDB,
  getSuperAdminDriveBackupHealth
} from '../../routes/googleDrive';

const activeCronJobs = new Set<string>();

async function withCronLock(jobName: string, fn: () => Promise<any>) {
  if (activeCronJobs.has(jobName)) {
    console.warn(`[CRON-LOCK] Skipping overlapping run for "${jobName}" (previous cycle still active).`);
    return;
  }
  activeCronJobs.add(jobName);
  try {
    return await fn();
  } finally {
    activeCronJobs.delete(jobName);
  }
}

export function startCronJobs() {
  console.log("Starting cron jobs...");

  // Run TCMB sync immediately on startup
  withCronLock('tcmb_rates', () => syncTCMBRates()).catch(err => {
    console.warn("[CRON] Initial TCMB sync on startup failed:", err.message);
  });

  // Run initial marketplace order syncs on startup (after 15 seconds delay)
  setTimeout(() => {
    withCronLock('hb_orders', () => syncHepsiburadaOrdersCron()).catch(err => {
      console.warn("[CRON] Initial Hepsiburada order sync failed:", err.message);
    });
    withCronLock('n11_orders', () => syncN11OrdersCron()).catch(err => {
      console.warn("[CRON] Initial N11 order sync failed:", err.message);
    });
    withCronLock('amazon_orders', () => syncAmazonOrdersCron()).catch(err => {
      console.warn("[CRON] Initial Amazon order sync failed:", err.message);
    });
    withCronLock('ty_orders', () => syncTrendyolOrdersCron()).catch(err => {
      console.warn("[CRON] Initial Trendyol order sync failed:", err.message);
    });
  }, 15000);

  // Hepsiburada, N11 & Trendyol Order Sync (Every 10 minutes - optimized for low DB egress)
  cron.schedule('*/10 * * * *', async () => {
    console.log("[CRON] Running Hepsiburada, N11 & Trendyol order sync (10-minute interval)...");
    await withCronLock('hb_orders', () => syncHepsiburadaOrdersCron());
    await withCronLock('n11_orders', () => syncN11OrdersCron());
    await withCronLock('ty_orders', () => syncTrendyolOrdersCron());
  });

  // Hepsiburada Pending Approval & Listings Reconciliation (Every 30 minutes)
  cron.schedule('*/30 * * * *', async () => {
    console.log("[CRON] Running Hepsiburada pending approvals & listings reconciliation...");
    await withCronLock('hb_listings', () => syncHepsiburadaPendingAndListingsCron());
  });

  // Trendyol Pending Approval & Listings Reconciliation (Every 60 minutes - 1 hour)
  cron.schedule('0 * * * *', async () => {
    console.log("[CRON] Running Trendyol pending approvals & listings reconciliation (60-minute interval)...");
    await withCronLock('ty_listings', () => syncTrendyolPendingAndListingsCron());
  });

  // Amazon Order Sync (Every 15 minutes)
  cron.schedule('*/15 * * * *', async () => {
    console.log("[CRON] Running Amazon order sync...");
    await withCronLock('amazon_orders', () => syncAmazonOrdersCron());
  });

  // Comprehensive Marketplace Inventory & Price Reconciliation (Every 4 hours - optimized for low DB egress)
  cron.schedule('0 */4 * * *', async () => {
    console.log("[CRON] Running 4-hour Marketplace Price & Inventory Reconciliation...");
    await withCronLock('reconcile_inventories', () => reconcileMarketplaceInventoriesAndPrices());
  });

  // TCMB Currency Rate Sync (Multiple daily syncs: 09:30, 12:00, 15:45 TCMB announcement, 18:00 official close)
  cron.schedule('30 9 * * *', async () => {
    console.log("[CRON] Running TCMB currency rate sync (Morning 09:30)...");
    await withCronLock('tcmb_rates', () => syncTCMBRates());
  });

  cron.schedule('0 12 * * *', async () => {
    console.log("[CRON] Running TCMB currency rate sync (Midday 12:00)...");
    await withCronLock('tcmb_rates', () => syncTCMBRates());
  });

  cron.schedule('45 15 * * *', async () => {
    console.log("[CRON] Running TCMB currency rate sync (Official TCMB Announcement 15:45)...");
    await withCronLock('tcmb_rates', () => syncTCMBRates());
  });

  cron.schedule('0 18 * * *', async () => {
    console.log("[CRON] Running TCMB currency rate sync (Evening Close 18:00)...");
    await withCronLock('tcmb_rates', () => syncTCMBRates());
  });

  // Twice-Weekly Full Database Backup to 5 TB Google Drive Vault (Wednesday & Sunday 03:30 TR time, GZIP-compressed & low egress)
  cron.schedule(
    '30 3 * * 0,3',
    async () => {
      console.log("[CRON] Running Scheduled Full Database Backup to 5 TB Google Drive Vault (03:30 TR)...");
      try {
        const res = await withCronLock('drive_backup', () => runAutomatedSuperAdminDriveBackup(undefined, 'cron'));
        if (res) console.log(`[CRON-5TB-BACKUP] Success: ${res.fileName} (${res.sizeKB} KB gzip / ${res.uncompressedKB} KB raw)`);
      } catch (err: any) {
        console.warn("[CRON-5TB-BACKUP] Failed:", err?.message || err);
      }
    },
    { timezone: 'Europe/Istanbul' }
  );

  // Missed-Backup Auto-Recovery (Catch-Up): Checks 90s after startup and every 6 hours in production.
  // Ensures server restarts/redeploys during scheduled window never skip backups for weeks!
  const runOverdueDriveBackupCheck = async () => {
    if (process.env.NODE_ENV !== 'production') return;
    try {
      const health = await getSuperAdminDriveBackupHealth();
      if (!health.connected || !health.isOverdue) return;

      // Respect intelligent retry backoff when previous attempt failed
      if (health.lastBackupStatus === 'error' && health.lastBackupAttemptAt) {
        const hoursSinceAttempt = (Date.now() - new Date(health.lastBackupAttemptAt).getTime()) / (1000 * 60 * 60);
        const minBackoffHours = health.lastBackupErrorCode === 'auth_expired' || health.lastBackupErrorCode === 'invalid_client' ? 24 : 6;
        if (hoursSinceAttempt < minBackoffHours) {
          console.log(`[CRON-5TB-CATCHUP] Overdue backup waiting for retry backoff (${hoursSinceAttempt.toFixed(1)}h / ${minBackoffHours}h, code=${health.lastBackupErrorCode}).`);
          return;
        }
      }

      console.log(`[CRON-5TB-CATCHUP] Last backup is overdue (${health.hoursSinceLastBackup ?? 'never'}h ago). Triggering catch-up backup...`);
      const res = await withCronLock('drive_backup', () => runAutomatedSuperAdminDriveBackup(undefined, 'catchup'));
      if (res) console.log(`[CRON-5TB-CATCHUP] Catch-up backup succeeded: ${res.fileName} (${res.sizeKB} KB)`);
    } catch (err: any) {
      console.warn("[CRON-5TB-CATCHUP] Catch-up backup failed:", err?.message || err);
    }
  };

  setTimeout(() => {
    runOverdueDriveBackupCheck().catch(() => {});
  }, 90_000);

  cron.schedule(
    '15 */6 * * *',
    async () => {
      await runOverdueDriveBackupCheck();
    },
    { timezone: 'Europe/Istanbul' }
  );

  // Weekly E-Invoice Ledger Archiving & PostgreSQL DB Slimming to 5 TB Google Drive (Sundays 03:45 TR time)
  cron.schedule(
    '45 3 * * 0',
    async () => {
      console.log("[CRON] Running Weekly E-Invoice Archive & DB Slimming to 5 TB Google Drive (Sunday 03:45 TR)...");
      try {
        const res = await withCronLock('drive_archive', () => runSuperAdminArchiveAndSlimDB());
        if (res) console.log(`[CRON-5TB-ARCHIVE] Success: ${res.message}`);
      } catch (err: any) {
        console.warn("[CRON-5TB-ARCHIVE] Skipped or failed:", err?.message || err);
      }
    },
    { timezone: 'Europe/Istanbul' }
  );

  console.log("Cron jobs started.");
}

const n11AuthBackoffStores = new Map<number, number>();
const hbAuthBackoffStores = new Map<number, number>();
const tyAuthBackoffStores = new Map<number, number>();
const HB_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Periodically syncs Hepsiburada orders for all configured stores (Zero-Egress projection: no full branding blob)
 */
export async function syncHepsiburadaOrdersCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             COALESCE(hepsiburada_settings, branding->'hepsiburada_settings') as hepsiburada_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (hepsiburada_settings IS NOT NULL OR branding->'hepsiburada_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let settings = store.hepsiburada_settings;
        if (typeof settings === 'string') {
          try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
        }

        const backoffUntil = hbAuthBackoffStores.get(store.id);
        if (backoffUntil && Date.now() < backoffUntil) continue;

        const merchantId = String(settings?.merchantId || "").trim();
        const apiSecret = String(settings?.apiSecret || "").trim();
        const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";

        // Only sync if credentials are configured and merchantId is a valid UUID
        if (merchantId && HB_UUID_REGEX.test(merchantId) && apiSecret) {
          const cleanSettings = {
            ...settings,
            merchantId,
            apiKey,
            apiSecret,
            isTestMode: Boolean(settings?.isTestMode)
          };

          const hbService = new HepsiburadaService(cleanSettings, store.id);
          const { syncedCount } = await hbService.syncOrdersToDatabase({ timespan: 30 });
          if (syncedCount > 0) {
            console.log(`[CRON-HB] Store #${store.id} (${store.name}): ${syncedCount} yeni Hepsiburada siparişi başarıyla çekildi ve sisteme işlendi.`);
          }
        }
      } catch (storeErr: any) {
        const msg = String(storeErr?.message || storeErr || '');
        if (msg.includes('401') || msg.includes('403') || msg.includes('Merchant ID')) {
          hbAuthBackoffStores.set(store.id, Date.now() + 60 * 60 * 1000);
        }
      }
    }
  } catch (err: any) {
    // ignore background cron query issues
  }
}

/**
 * Periodically syncs N11 orders for all configured stores (Zero-Egress projection: no full branding blob)
 */
export async function syncN11OrdersCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             COALESCE(n11_settings, branding->'n11_settings') as n11_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (n11_settings IS NOT NULL OR branding->'n11_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let settings = store.n11_settings;
        if (typeof settings === 'string') {
          try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
        }

        const backoffUntil = n11AuthBackoffStores.get(store.id);
        if (backoffUntil && Date.now() < backoffUntil) continue;

        const appKey = String(settings?.appKey || "").trim();
        const appSecret = String(settings?.appSecret || "").trim();

        if (appKey && appSecret) {
          const cleanSettings = {
            ...settings,
            appKey,
            appSecret
          };

          const { syncedCount, newOrdersCount } = await syncStoreN11OrdersToDatabase(store.id, cleanSettings, 30);
          n11AuthBackoffStores.delete(store.id);
          if (newOrdersCount > 0) {
            console.log(`[CRON-N11] Store #${store.id} (${store.name}): ${newOrdersCount} yeni N11 siparişi (toplam ${syncedCount}) başarıyla çekildi ve sisteme işlendi.`);
          }
        }
      } catch (storeErr: any) {
        const errMsg = storeErr.message || String(storeErr);
        if (errMsg.includes("403") || errMsg.includes("401") || errMsg.includes("Forbidden") || errMsg.includes("Unauthorized")) {
          // Back off for 60 minutes for stores with unauthorized/invalid N11 keys
          n11AuthBackoffStores.set(store.id, Date.now() + 60 * 60 * 1000);
        }
      }
    }
  } catch (err: any) {
    // ignore background cron query issues
  }
}

/**
 * Periodically syncs Trendyol orders for all configured stores (Zero-Egress projection: no full branding blob)
 */
export async function syncTrendyolOrdersCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             trendyol_settings as col_ty_settings,
             branding->'trendyol_settings' as br_ty_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (trendyol_settings IS NOT NULL OR branding->'trendyol_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let colSet = store.col_ty_settings || {};
        if (typeof colSet === 'string') { try { colSet = JSON.parse(colSet); } catch { colSet = {}; } }
        let brSet = store.br_ty_settings || {};
        if (typeof brSet === 'string') { try { brSet = JSON.parse(brSet); } catch { brSet = {}; } }
        const settings = { ...brSet, ...colSet };

        const backoffUntil = tyAuthBackoffStores.get(store.id);
        if (backoffUntil && Date.now() < backoffUntil) continue;

        const merchantId = String(settings?.merchantId || "").trim();
        const apiKey = String(settings?.apiKey || "").trim();
        const apiSecret = String(settings?.apiSecret || "").trim();

        if (merchantId && apiKey && apiSecret) {
          const cleanSettings = { ...settings, merchantId, apiKey, apiSecret };
          const { syncedCount, newOrdersCount } = await syncStoreTrendyolOrdersToDatabase(store.id, cleanSettings, 14);
          tyAuthBackoffStores.delete(store.id);
          if (newOrdersCount > 0) {
            console.log(`[CRON-TY-ORDERS] Store #${store.id} (${store.name}): ${newOrdersCount} yeni Trendyol siparişi (toplam ${syncedCount}) başarıyla çekildi ve sisteme işlendi.`);
          }
        }
      } catch (storeErr: any) {
        const status = storeErr?.response?.status;
        const errMsg = String(storeErr?.message || storeErr || '');
        if (status === 401 || status === 403 || errMsg.includes("401") || errMsg.includes("403") || errMsg.includes("Unauthorized") || errMsg.includes("Forbidden")) {
          tyAuthBackoffStores.set(store.id, Date.now() + 60 * 60 * 1000);
        } else {
          console.warn(`[CRON-TY-ORDERS] Store #${store.id} (${store.name}) order sync error:`, errMsg);
        }
      }
    }
  } catch (err: any) {
    // ignore background cron query issues
  }
}

/**
 * Periodically reconciles Hepsiburada live listings and auto-promotes approved items from "Onay Bekliyor" to "Satışta"
 */
export async function syncHepsiburadaPendingAndListingsCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             COALESCE(hepsiburada_settings, branding->'hepsiburada_settings') as hepsiburada_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (hepsiburada_settings IS NOT NULL OR branding->'hepsiburada_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let settings = store.hepsiburada_settings;
        if (typeof settings === 'string') {
          try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
        }

        const backoffUntil = hbAuthBackoffStores.get(store.id);
        if (backoffUntil && Date.now() < backoffUntil) continue;

        const merchantId = String(settings?.merchantId || "").trim();
        const apiSecret = String(settings?.apiSecret || "").trim();
        const apiKey = String(settings?.apiKey || "lookprice_dev").trim() || "lookprice_dev";

        if (merchantId && HB_UUID_REGEX.test(merchantId) && apiSecret) {
          const cleanSettings = {
            ...settings,
            merchantId,
            apiKey,
            apiSecret,
            isTestMode: Boolean(settings?.isTestMode)
          };

          const hbService = new HepsiburadaService(cleanSettings, store.id);
          const result = await hbService.matchListingsWithStoreProducts({ importMissing: false });

          if (result.matchedCount > 0) {
            console.log(`[CRON-HB] Store #${store.id} (${store.name}): ${result.matchedCount} onay bekleyen/eşleşen ürün Hepsiburada canlı satışına bağlandı.`);
          }
        }
      } catch (storeErr: any) {
        const msg = String(storeErr?.message || storeErr || '');
        if (msg.includes('401') || msg.includes('403') || msg.includes('Merchant ID')) {
          hbAuthBackoffStores.set(store.id, Date.now() + 60 * 60 * 1000);
        }
      }
    }
  } catch (err: any) {
    // ignore background cron query issues
  }
}

/**
 * Periodically reconciles Trendyol live listings and auto-promotes approved items or reports rejections
 */
export async function syncTrendyolPendingAndListingsCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             COALESCE(trendyol_settings, branding->'trendyol_settings') as trendyol_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (trendyol_settings IS NOT NULL OR branding->'trendyol_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let settings = store.trendyol_settings;
        if (typeof settings === 'string') {
          try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
        }

        const merchantId = String(settings?.merchantId || "").trim();
        const apiKey = String(settings?.apiKey || "").trim();
        const apiSecret = String(settings?.apiSecret || "").trim();

        if (merchantId && apiKey && apiSecret) {
          const { TrendyolService } = await import("./backend/trendyolService.js");
          const result = await TrendyolService.matchListingsWithStoreProducts(settings, pool, store.id, { syncPrices: false });
          if (result.matchedCount > 0) {
            console.log(`[CRON-TY] Store #${store.id} (${store.name}): ${result.matchedCount} ürün Trendyol ile senkronize edildi (${result.activeCount} aktif, ${result.rejectedCount} reddedildi).`);
          }
        }
      } catch (storeErr: any) {
        console.warn(`[CRON-TY] Store #${store.id} error:`, storeErr?.message || storeErr);
      }
    }
  } catch (err: any) {
    // ignore
  }
}

export async function syncTCMBRates() {
  try {
    const { rates, tcmbDate } = await fetchTCMBRatesWithRetry();
    
    if (Object.keys(rates).length > 0 && Number(rates.USD) > 0) {
      console.log(`[CRON] Extracted TCMB ForexBuying rates for date ${tcmbDate || 'Current'}:`, rates);
      
      try {
        // Lightweight select: avoid pulling full branding JSONB over network
        const storesRes = await pool.query(`
          SELECT id, currency_rates,
                 branding->'currency_rates' as branding_currency_rates,
                 COALESCE(branding->>'is_demo', 'false') as is_demo
          FROM stores
        `);
        let updatedStoreCount = 0;

        for (const store of storesRes.rows) {
          let currentRates: any = {};
          try {
            if (typeof store.currency_rates === 'string') {
              currentRates = JSON.parse(store.currency_rates);
            } else if (typeof store.currency_rates === 'object' && store.currency_rates !== null) {
              currentRates = store.currency_rates;
            }
          } catch (e) {
            currentRates = {};
          }

          let brRates: any = {};
          try {
            if (typeof store.branding_currency_rates === 'string') {
              brRates = JSON.parse(store.branding_currency_rates);
            } else if (typeof store.branding_currency_rates === 'object' && store.branding_currency_rates !== null) {
              brRates = store.branding_currency_rates;
            }
          } catch (e) {
            brRates = {};
          }

          const newRates: any = {
            ...brRates,
            ...currentRates,
            ...rates
          };

          const rateChanged =
            Number(currentRates?.USD || 0) !== Number(newRates.USD || 0) ||
            Number(currentRates?.EUR || 0) !== Number(newRates.EUR || 0) ||
            Number(currentRates?.GBP || 0) !== Number(newRates.GBP || 0) ||
            Number(brRates?.USD || 0) !== Number(newRates.USD || 0) ||
            Number(brRates?.EUR || 0) !== Number(newRates.EUR || 0);

          if (rateChanged) {
            const newRatesJson = JSON.stringify(newRates);
            await pool.query(
              `UPDATE stores 
               SET currency_rates = $1::jsonb, 
                   branding = jsonb_set(COALESCE(branding, '{}'::jsonb), '{currency_rates}', $1::jsonb, true)
               WHERE id = $2`,
              [newRatesJson, store.id]
            );
            updatedStoreCount++;

            if (store.is_demo !== 'true' && store.is_demo !== true) {
              syncMarketplacePricesOnRateChange(store.id, newRates).catch((syncErr) => {
                console.warn(`[CRON-CURRENCY] Store #${store.id} pazaryeri fiyat revizyonu hatası:`, syncErr.message || syncErr);
              });
            }
          }
        }
        console.log(`[CRON] TCMB ForexBuying rates checked for ${storesRes.rowCount} stores (${updatedStoreCount} stores updated with new rates).`);
      } catch (e: any) {
        console.error("[CRON] TCMB sync db update failed:", e);
      }
    } else {
      console.error("[CRON] TCMB sync failed: Could not extract any rates.");
    }
  } catch (error: any) {
    console.error("[CRON] TCMB sync failed:", error.message);
  }
}

/**
 * Automatically recalculates and pushes updated prices to Hepsiburada, Amazon, N11, Trendyol, and Pazarama
 * when currency exchange rates or marketplace commission/fixed-fee settings change.
 */
export async function syncMarketplacePricesOnRateChange(storeId: number, rates?: Record<string, number>) {
  try {
    const storeRes = await pool.query(
      `SELECT id, name, currency_rates,
              branding->'currency_rates' as branding_currency_rates,
              COALESCE(amazon_settings, branding->'amazon_settings') as amazon_settings,
              COALESCE(hepsiburada_settings, branding->'hepsiburada_settings') as hepsiburada_settings,
              COALESCE(n11_settings, branding->'n11_settings') as n11_settings,
              COALESCE(trendyol_settings, branding->'trendyol_settings') as trendyol_settings,
              COALESCE(pazarama_settings, branding->'pazarama_settings') as pazarama_settings,
              COALESCE(branding->>'is_demo', 'false') as is_demo
       FROM stores WHERE id = $1`,
      [storeId]
    );
    if (storeRes.rows.length === 0) return;
    const store = storeRes.rows[0];
    if (store.is_demo === true || store.is_demo === 'true') return;

    let dbRates: Record<string, number> = {};
    try {
      if (typeof store.currency_rates === 'string') {
        dbRates = JSON.parse(store.currency_rates);
      } else if (typeof store.currency_rates === 'object' && store.currency_rates !== null) {
        dbRates = store.currency_rates;
      }
    } catch (e) {
      dbRates = {};
    }

    let brRates: Record<string, number> = {};
    try {
      if (typeof store.branding_currency_rates === 'string') {
        brRates = JSON.parse(store.branding_currency_rates);
      } else if (typeof store.branding_currency_rates === 'object' && store.branding_currency_rates !== null) {
        brRates = store.branding_currency_rates;
      }
    } catch (e) {
      brRates = {};
    }

    const effectiveRates: Record<string, number> = {
      ...brRates,
      ...dbRates,
      ...(rates || {})
    };

    // Keep branding.currency_rates in sync with stores.currency_rates using in-database jsonb_set (zero network bloat)
    if (
      effectiveRates.USD &&
      (Number(brRates.USD) !== Number(effectiveRates.USD) ||
        Number(brRates.EUR) !== Number(effectiveRates.EUR) ||
        Number(brRates.GBP) !== Number(effectiveRates.GBP))
    ) {
      const ratesJson = JSON.stringify(effectiveRates);
      await pool.query(
        `UPDATE stores 
         SET currency_rates = $1::jsonb, 
             branding = jsonb_set(COALESCE(branding, '{}'::jsonb), '{currency_rates}', $1::jsonb, true) 
         WHERE id = $2`,
        [ratesJson, storeId]
      );
    }

    let hbSettings = store.hepsiburada_settings;
    if (typeof hbSettings === 'string') {
      try { hbSettings = JSON.parse(hbSettings); } catch (e) { hbSettings = {}; }
    }
    hbSettings = hbSettings || {};

    let amzSettings = store.amazon_settings;
    if (typeof amzSettings === 'string') {
      try { amzSettings = JSON.parse(amzSettings); } catch (e) { amzSettings = {}; }
    }
    amzSettings = amzSettings || {};

    let n11Settings = store.n11_settings;
    if (typeof n11Settings === 'string') {
      try { n11Settings = JSON.parse(n11Settings); } catch (e) { n11Settings = {}; }
    }
    n11Settings = n11Settings || {};

    let tySettings = store.trendyol_settings;
    if (typeof tySettings === 'string') {
      try { tySettings = JSON.parse(tySettings); } catch (e) { tySettings = {}; }
    }
    tySettings = tySettings || {};

    let pzSettings = store.pazarama_settings;
    if (typeof pzSettings === 'string') {
      try { pzSettings = JSON.parse(pzSettings); } catch (e) { pzSettings = {}; }
    }
    pzSettings = pzSettings || {};

    const { N11Service } = await import("./backend/n11Service.js");
    const hbHelper = new HepsiburadaService(hbSettings || {}, storeId);
    const amzHelper = new AmazonService(amzSettings || {}, storeId);

    // 0. Recalculate and persist channel-specific marketplace_data prices ONLY for marketplace-linked or foreign-currency products
    const allProductsRes = await pool.query(
      `SELECT id, name, category, sub_category, price, currency, marketplace_data
       FROM products
       WHERE store_id = $1 AND price > 0
         AND (
           UPPER(COALESCE(currency, 'TRY')) != 'TRY'
           OR is_hepsiburada_active = true
           OR hepsiburada_sku IS NOT NULL
           OR is_amazon_active = true
           OR amazon_asin IS NOT NULL
           OR is_n11_active = true
           OR (marketplace_data IS NOT NULL AND marketplace_data::text != '{}' AND marketplace_data::text != 'null')
         )`,
      [storeId]
    );

    const pendingUpdates: Array<{ id: number; mpData: any }> = [];
    for (const p of allProductsRes.rows) {
      let rawPrice = parseFloat(p.price || "0");
      if (rawPrice <= 0) continue;
      const curr = (p.currency || "TRY").toUpperCase();
      if (curr === "USD" && effectiveRates.USD) rawPrice *= Number(effectiveRates.USD);
      else if (curr === "EUR" && effectiveRates.EUR) rawPrice *= Number(effectiveRates.EUR);
      else if (curr === "GBP" && effectiveRates.GBP) rawPrice *= Number(effectiveRates.GBP);

      const hbPrice = hbHelper.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
      const amzPrice = amzHelper.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
      const n11Price = N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, n11Settings);
      const tyPrice = N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, tySettings);
      const pzPrice = N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, pzSettings);

      let mpData: any = p.marketplace_data;
      if (typeof mpData === "string") {
        try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
      }
      mpData = mpData || {};

      const changed =
        Math.abs(Number(mpData?.hepsiburada?.attributes?.price || 0) - hbPrice) > 0.01 ||
        Math.abs(Number(mpData?.amazon?.attributes?.price || 0) - amzPrice) > 0.01 ||
        Math.abs(Number(mpData?.n11?.attributes?.price || 0) - n11Price) > 0.01 ||
        Math.abs(Number(mpData?.trendyol?.attributes?.price || 0) - tyPrice) > 0.01 ||
        Math.abs(Number(mpData?.pazarama?.attributes?.price || 0) - pzPrice) > 0.01;

      if (changed) {
        if (!mpData.hepsiburada) mpData.hepsiburada = {};
        if (!mpData.hepsiburada.attributes) mpData.hepsiburada.attributes = {};
        mpData.hepsiburada.attributes.price = String(hbPrice);
        mpData.hepsiburada.price = hbPrice;

        if (!mpData.amazon) mpData.amazon = {};
        if (!mpData.amazon.attributes) mpData.amazon.attributes = {};
        mpData.amazon.attributes.price = String(amzPrice);
        mpData.amazon.price = amzPrice;

        if (!mpData.n11) mpData.n11 = {};
        if (!mpData.n11.attributes) mpData.n11.attributes = {};
        mpData.n11.attributes.price = String(n11Price);
        mpData.n11.price = n11Price;

        if (!mpData.trendyol) mpData.trendyol = {};
        if (!mpData.trendyol.attributes) mpData.trendyol.attributes = {};
        mpData.trendyol.attributes.price = String(tyPrice);
        mpData.trendyol.price = tyPrice;

        if (!mpData.pazarama) mpData.pazarama = {};
        if (!mpData.pazarama.attributes) mpData.pazarama.attributes = {};
        mpData.pazarama.attributes.price = String(pzPrice);
        mpData.pazarama.price = pzPrice;

        if (!mpData.attributes) mpData.attributes = {};
        mpData.attributes.price = String(hbPrice);

        pendingUpdates.push({ id: p.id, mpData });
      }
    }

    const CHUNK = 50;
    for (let i = 0; i < pendingUpdates.length; i += CHUNK) {
      const slice = pendingUpdates.slice(i, i + CHUNK);
      await Promise.all(
        slice.map((u) =>
          pool.query("UPDATE products SET marketplace_data = $1 WHERE id = $2", [JSON.stringify(u.mpData), u.id])
        )
      );
    }

    // 1. Hepsiburada Price & Stock Push
    if (
      hbSettings?.merchantId &&
      hbSettings?.apiSecret &&
      HB_UUID_REGEX.test(String(hbSettings.merchantId).trim()) &&
      (!hbAuthBackoffStores.get(storeId) || Date.now() >= hbAuthBackoffStores.get(storeId)!)
    ) {
      try {
        const hbService = new HepsiburadaService(hbSettings, storeId);
        
        const hbProductsRes = await pool.query(
          `SELECT id, name, category, sub_category, barcode, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, hepsiburada_sku, is_hepsiburada_active, marketplace_data 
           FROM products 
           WHERE store_id = $1 AND (is_hepsiburada_active = true OR hepsiburada_sku IS NOT NULL) AND barcode IS NOT NULL AND barcode != ''`,
          [storeId]
        );

        if (hbProductsRes.rows.length > 0) {
          const inventoryItems = hbProductsRes.rows.map((p) => {
            let rawPrice = parseFloat(p.price || "0");
            const curr = (p.currency || "TRY").toUpperCase();
            if (curr === "USD" && effectiveRates.USD) {
              rawPrice = rawPrice * Number(effectiveRates.USD);
            } else if (curr === "EUR" && effectiveRates.EUR) {
              rawPrice = rawPrice * Number(effectiveRates.EUR);
            } else if (curr === "GBP" && effectiveRates.GBP) {
              rawPrice = rawPrice * Number(effectiveRates.GBP);
            }

            const effectivePrice = hbService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
            let mpData: any = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            mpData = mpData || {};
            if (!mpData.hepsiburada) mpData.hepsiburada = {};
            if (!mpData.hepsiburada.attributes) mpData.hepsiburada.attributes = {};
            mpData.hepsiburada.attributes.price = String(effectivePrice);
            mpData.hepsiburada.price = effectivePrice;
            mpData.hepsiburada.lastSync = new Date().toISOString();
            p.marketplace_data = mpData;

            const hbMerchantSku = mpData?.hepsiburada?.merchantSku || p.barcode;

            return {
              productId: p.id,
              marketplaceData: mpData,
              MerchantSku: hbMerchantSku,
              HepsiburadaSku: p.hepsiburada_sku || "",
              Price: effectivePrice,
              AvailableStock: computeSellableStock(p.stock_quantity, p.reserved_stock),
              DispatchTime: hbSettings.defaultDispatchTime || 1,
            };
          });

          const updateRes = await hbService.updatePriceAndStock(inventoryItems.map(({ MerchantSku, HepsiburadaSku, Price, AvailableStock, DispatchTime }) => ({
            MerchantSku, HepsiburadaSku, Price, AvailableStock, DispatchTime
          }))).catch(err => ({ success: false, message: err.message }));
          
          if (updateRes?.success) {
            console.log(`[CRON-CURRENCY] Store #${storeId} (${store.name}): Hepsiburada ${inventoryItems.length} ürünün döviz bazlı fiyatı güncellendi.`);
          } else {
            console.info(`[CRON-CURRENCY] Store #${storeId} (${store.name}): Hepsiburada price sync note: ${updateRes?.message || 'Skipped'}`);
          }
          
          for (const it of inventoryItems) {
            await pool.query(
              `UPDATE products 
               SET hepsiburada_last_sync = NOW(), hepsiburada_last_error = NULL, marketplace_data = $1 
               WHERE id = $2`,
              [JSON.stringify(it.marketplaceData), it.productId]
            );
          }
        }
      } catch (hbErr: any) {
        console.info(`[CRON-CURRENCY] Store #${storeId} Hepsiburada sync note (demo store ignored):`, hbErr.message);
      }
    }

    // 2. Amazon TR Price & Stock Push
    if (amzSettings?.sellerId && (amzSettings?.refresh_token || amzSettings?.refreshToken)) {
      const amzService = new AmazonService(amzSettings, storeId);
      const amzProductsRes = await pool.query(
        `SELECT id, name, category, sub_category, barcode, sku, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, amazon_asin, amazon_sku, is_amazon_active, marketplace_data 
         FROM products 
         WHERE store_id = $1 AND is_amazon_active = true AND amazon_asin IS NOT NULL AND amazon_asin != '' AND amazon_asin NOT LIKE 'http%'`,
        [storeId]
      );

      for (const p of amzProductsRes.rows) {
        try {
          let rawPrice = parseFloat(p.price || "0");
          const curr = (p.currency || "TRY").toUpperCase();
          if (curr === "USD" && effectiveRates.USD) {
            rawPrice = rawPrice * Number(effectiveRates.USD);
          } else if (curr === "EUR" && effectiveRates.EUR) {
            rawPrice = rawPrice * Number(effectiveRates.EUR);
          } else if (curr === "GBP" && effectiveRates.GBP) {
            rawPrice = rawPrice * Number(effectiveRates.GBP);
          }

          let mpData: any = p.marketplace_data;
          if (typeof mpData === "string") {
            try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
          }
          mpData = mpData || {};

          const effectivePrice = amzService.calculateMarketplacePrice(rawPrice, p.category, p.sub_category);
          const sellerSku = p.amazon_sku || mpData?.amazon?.sku || p.sku || p.barcode;
          const stock = computeSellableStock(p.stock_quantity, p.reserved_stock);

          if (!mpData.amazon) mpData.amazon = {};
          if (!mpData.amazon.attributes) mpData.amazon.attributes = {};
          mpData.amazon.attributes.price = String(effectivePrice);
          mpData.amazon.price = effectivePrice;
          mpData.amazon.lastSync = new Date().toISOString();
          if (stock <= 0) {
            mpData.amazon.manuallyUnpublished = true;
            mpData.amazon.status = 'INACTIVE';
          }

          if (sellerSku && effectivePrice > 0) {
            const res = await amzService.updateListingsItem(sellerSku, effectivePrice, stock, 3, {
              asin: p.amazon_asin,
              productType: mpData?.amazon?.productType
            });
            await pool.query(
              "UPDATE products SET amazon_last_sync = NOW(), amazon_last_error = $1, marketplace_data = $2, is_amazon_active = CASE WHEN $4::numeric <= 0 THEN false ELSE is_amazon_active END WHERE id = $3",
              [res.success ? null : res.message, JSON.stringify(mpData), p.id, stock]
            );
          }
        } catch (itemErr: any) {
          console.warn(`[CRON-CURRENCY-AMZ] Product #${p.id} update error:`, itemErr.message);
        }
      }
      console.log(`[CRON-CURRENCY] Store #${storeId} (${store.name}): Amazon TR ${amzProductsRes.rows.length} ürünün fiyat ve stoğu güncellendi.`);
    }

    // 3. N11 Live Price & Stock Push
    if (
      (n11Settings?.appKey || n11Settings?.apiKey) &&
      (n11Settings?.appSecret || n11Settings?.apiSecret) &&
      (!n11AuthBackoffStores.get(storeId) || Date.now() >= n11AuthBackoffStores.get(storeId)!)
    ) {
      try {
        const auth = {
          appKey: String(n11Settings.appKey || n11Settings.apiKey).trim(),
          appSecret: String(n11Settings.appSecret || n11Settings.apiSecret).trim()
        };
        const n11ProductsRes = await pool.query(
          `SELECT id, name, category, sub_category, barcode, sku, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, marketplace_data 
           FROM products 
           WHERE store_id = $1 AND is_n11_active = true`,
          [storeId]
        );

        const n11BatchSkus: Array<{ stockCode: string; listPrice: number; salePrice: number; quantity: number; productId: number; mpData: any }> = [];

        for (const p of n11ProductsRes.rows) {
          try {
            let rawPrice = parseFloat(p.price || "0");
            const curr = (p.currency || "TRY").toUpperCase();
            if (curr === "USD" && effectiveRates.USD) rawPrice *= Number(effectiveRates.USD);
            else if (curr === "EUR" && effectiveRates.EUR) rawPrice *= Number(effectiveRates.EUR);
            else if (curr === "GBP" && effectiveRates.GBP) rawPrice *= Number(effectiveRates.GBP);

            const effectivePrice = N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, n11Settings);
            let mpData: any = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            mpData = mpData || {};

            const sellerCode = (
              mpData?.n11?.sellerStockCode ||
              mpData?.n11?.productSellerCode ||
              mpData?.n11?.stockCode ||
              mpData?.n11?.attributes?.stockCode ||
              p.sku ||
              p.barcode ||
              mpData?.n11?.attributes?.merchantSku ||
              mpData?.n11?.attributes?.Barcode ||
              ""
            ).trim();

            const stock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            if (!mpData.n11) mpData.n11 = {};
            if (!mpData.n11.attributes) mpData.n11.attributes = {};
            mpData.n11.attributes.price = String(effectivePrice);
            mpData.n11.price = effectivePrice;
            mpData.n11.lastSync = new Date().toISOString();

            if (sellerCode && effectivePrice > 0) {
              n11BatchSkus.push({
                stockCode: sellerCode,
                listPrice: effectivePrice,
                salePrice: effectivePrice,
                quantity: stock,
                productId: p.id,
                mpData
              });
            }
          } catch (n11Err: any) {
            if (n11Err.message?.includes('403') || n11Err.message?.includes('401')) {
              n11AuthBackoffStores.set(storeId, Date.now() + 6 * 60 * 60 * 1000);
              break;
            }
          }
        }

        if (n11BatchSkus.length > 0) {
          const n11Res = await N11Service.updatePriceAndStockBatch(
            auth,
            n11BatchSkus.map(s => ({
              stockCode: s.stockCode,
              listPrice: s.listPrice,
              salePrice: s.salePrice,
              quantity: s.quantity
            }))
          );

          for (const item of n11BatchSkus) {
            if (n11Res.success) {
              item.mpData.n11.status = 'ACTIVE';
              item.mpData.n11.lastError = null;
            } else {
              item.mpData.n11.lastError = n11Res.message;
              if (n11Res.message?.includes('403') || n11Res.message?.includes('401') || n11Res.message?.includes('Unauthorized')) {
                n11AuthBackoffStores.set(storeId, Date.now() + 6 * 60 * 60 * 1000);
              }
            }
            await pool.query(
              "UPDATE products SET marketplace_data = $1, n11_last_sync = NOW(), n11_last_error = $2 WHERE id = $3",
              [JSON.stringify(item.mpData), n11Res.success ? null : n11Res.message, item.productId]
            );
          }
          console.log(`[CRON-CURRENCY] Store #${storeId} (${store.name}): N11 ${n11BatchSkus.length} ürünün fiyat ve stoğu güncellendi.`);
        }
      } catch (n11InitErr: any) {
        // Ignore N11 init warning in background cron
      }
    }

    // 4. Trendyol Live Price & Stock Push
    if (
      tySettings?.merchantId &&
      tySettings?.apiKey &&
      tySettings?.apiSecret
    ) {
      try {
        const tyProductsRes = await pool.query(
          `SELECT id, name, category, sub_category, barcode, sku, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, marketplace_data 
           FROM products 
           WHERE store_id = $1 AND (is_trendyol_active = true OR (marketplace_data->'trendyol'->>'status' = 'ACTIVE')) AND (barcode IS NOT NULL AND barcode != '' OR sku IS NOT NULL AND sku != '')`,
          [storeId]
        );

        if (tyProductsRes.rows.length > 0) {
          const auth = { username: String(tySettings.apiKey).trim(), password: String(tySettings.apiSecret).trim() };
          const storeFrontCode = (tySettings.storeFrontCode && String(tySettings.storeFrontCode).trim() !== "1" ? String(tySettings.storeFrontCode).trim() : "TR").toUpperCase();
          const headers = {
            "User-Agent": `${String(tySettings.merchantId).trim()} - SelfIntegration`,
            "Accept": "application/json",
            "Content-Type": "application/json",
            "storeFrontCode": storeFrontCode
          };

          const tyItems = tyProductsRes.rows.map((p) => {
            let rawPrice = parseFloat(p.price || "0");
            const curr = (p.currency || "TRY").toUpperCase();
            if (curr === "USD" && effectiveRates.USD) rawPrice *= Number(effectiveRates.USD);
            else if (curr === "EUR" && effectiveRates.EUR) rawPrice *= Number(effectiveRates.EUR);
            else if (curr === "GBP" && effectiveRates.GBP) rawPrice *= Number(effectiveRates.GBP);

            const effectivePrice = N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, tySettings);
            const roundedPrice = Math.round(effectivePrice * 100) / 100;
            const stock = computeSellableStock(p.stock_quantity, p.reserved_stock);
            const cleanBarcode = String(p.barcode || p.sku || "").trim();

            let mpData: any = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch (e) { mpData = {}; }
            }
            mpData = mpData || {};
            if (!mpData.trendyol) mpData.trendyol = {};
            if (!mpData.trendyol.attributes) mpData.trendyol.attributes = {};
            mpData.trendyol.attributes.price = String(roundedPrice);
            mpData.trendyol.price = roundedPrice;
            mpData.trendyol.lastSync = new Date().toISOString();

            return {
              id: p.id,
              mpData,
              barcode: cleanBarcode,
              quantity: stock,
              salePrice: roundedPrice,
              listPrice: roundedPrice
            };
          });

          // Trendyol accepts items array in batches
          const TY_CHUNK = 100;
          for (let i = 0; i < tyItems.length; i += TY_CHUNK) {
            const chunk = tyItems.slice(i, i + TY_CHUNK);
            const payload = {
              items: chunk.map(c => ({
                barcode: c.barcode,
                quantity: c.quantity,
                salePrice: c.salePrice,
                listPrice: c.listPrice
              }))
            };

            await axios.post(
              `https://apigw.trendyol.com/integration/inventory/sellers/${String(tySettings.merchantId).trim()}/products/price-and-inventory`,
              payload,
              { auth, headers, timeout: 10000 }
            ).catch(e => console.warn(`[CRON-CURRENCY-TY] Batch push error:`, e.message));

            for (const c of chunk) {
              await pool.query(
                "UPDATE products SET trendyol_last_error = NULL, marketplace_data = $1 WHERE id = $2",
                [JSON.stringify(c.mpData), c.id]
              );
            }
          }
          console.log(`[CRON-CURRENCY] Store #${storeId} (${store.name}): Trendyol ${tyItems.length} ürünün döviz bazlı fiyat ve stoğu güncellendi.`);
        }
      } catch (tyCronErr: any) {
        console.warn(`[CRON-CURRENCY] Store #${storeId} Trendyol sync error:`, tyCronErr.message);
      }
    }

    // 5. Pazarama Live Price & Stock Push (Official OAuth2 updatePrice-v2 & updateStock-v2)
    if (pzSettings?.apiKey && pzSettings?.apiSecret) {
      try {
        const pzProductsRes = await pool.query(
          `SELECT id, name, category, sub_category, barcode, sku, pazarama_id, price, currency, stock_quantity, COALESCE(reserved_stock, 0) as reserved_stock, marketplace_data
           FROM products
           WHERE store_id = $1 AND (is_pazarama_active = true OR (marketplace_data->'pazarama'->>'status' = 'ACTIVE'))`,
          [storeId]
        );

        if (pzProductsRes.rows.length > 0) {
          const { PazaramaService } = await import("./backend/pazaramaService.js");
          const pzService = new PazaramaService(pzSettings);

          const pzItems: Array<{ id: number; mpData: any; code: string; price: number; stock: number }> = [];
          for (const p of pzProductsRes.rows) {
            let mpData: any = p.marketplace_data;
            if (typeof mpData === "string") {
              try { mpData = JSON.parse(mpData); } catch { mpData = {}; }
            }
            mpData = mpData || {};

            const code = String(mpData?.pazarama?.code || p.barcode || p.sku || p.pazarama_id || "").trim();
            if (!code) continue;

            let rawPrice = parseFloat(p.price || "0");
            const curr = (p.currency || "TRY").toUpperCase();
            if (curr === "USD" && effectiveRates.USD) rawPrice *= Number(effectiveRates.USD);
            else if (curr === "EUR" && effectiveRates.EUR) rawPrice *= Number(effectiveRates.EUR);
            else if (curr === "GBP" && effectiveRates.GBP) rawPrice *= Number(effectiveRates.GBP);

            const effectivePrice = Math.round(N11Service.calculateMarketplacePrice(rawPrice, p.category, p.sub_category, pzSettings) * 100) / 100;
            const stock = computeSellableStock(p.stock_quantity, p.reserved_stock);

            if (!mpData.pazarama) mpData.pazarama = {};
            if (!mpData.pazarama.attributes) mpData.pazarama.attributes = {};
            mpData.pazarama.attributes.price = String(effectivePrice);
            mpData.pazarama.price = effectivePrice;
            mpData.pazarama.lastSync = new Date().toISOString();

            pzItems.push({ id: p.id, mpData, code, price: effectivePrice, stock });
          }

          const PZ_CHUNK = 100;
          for (let i = 0; i < pzItems.length; i += PZ_CHUNK) {
            const chunk = pzItems.slice(i, i + PZ_CHUNK);
            const pricePayload = chunk.filter(c => c.price > 0).map(c => ({ code: c.code, listPrice: c.price, salePrice: c.price }));
            const stockPayload = chunk.map(c => ({ code: c.code, stockCount: c.stock }));
            if (pricePayload.length > 0) {
              await pzService.updatePrices(pricePayload).catch(e => console.warn(`[CRON-CURRENCY-PZ] Price batch warning:`, e.message));
            }
            if (stockPayload.length > 0) {
              await pzService.updateStocks(stockPayload).catch(e => console.warn(`[CRON-CURRENCY-PZ] Stock batch warning:`, e.message));
            }
            for (const c of chunk) {
              await pool.query(
                "UPDATE products SET pazarama_last_error = NULL, marketplace_data = $1 WHERE id = $2",
                [JSON.stringify(c.mpData), c.id]
              );
            }
          }
          if (pzItems.length > 0) {
            console.log(`[CRON-CURRENCY] Store #${storeId} (${store.name}): Pazarama ${pzItems.length} ürünün döviz bazlı fiyat ve stoğu güncellendi.`);
          }
        }
      } catch (pzCronErr: any) {
        console.warn(`[CRON-CURRENCY] Store #${storeId} Pazarama sync error:`, pzCronErr.message);
      }
    }
  } catch (err: any) {
    console.error(`[CRON-CURRENCY] Store #${storeId} pazaryeri fiyat revizyonu hatası:`, err.message || err);
  }
}

/**
 * Periodically reconciles all active marketplace product prices and stocks across all channels
 */
export async function reconcileMarketplaceInventoriesAndPrices() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name 
      FROM stores 
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (
          hepsiburada_settings IS NOT NULL OR branding->'hepsiburada_settings' IS NOT NULL
          OR amazon_settings IS NOT NULL OR branding->'amazon_settings' IS NOT NULL
          OR n11_settings IS NOT NULL OR branding->'n11_settings' IS NOT NULL
          OR trendyol_settings IS NOT NULL OR branding->'trendyol_settings' IS NOT NULL
          OR pazarama_settings IS NOT NULL OR branding->'pazarama_settings' IS NOT NULL
        )
    `);
    for (const store of storesRes.rows) {
      await syncMarketplacePricesOnRateChange(store.id);
    }
  } catch (err: any) {
    console.error("[CRON-RECONCILE] Marketplace reconciliation error:", err.message || err);
  }
}

/**
 * Periodically syncs Amazon orders for all configured stores (Zero-Egress projection: no full branding blob)
 */
export async function syncAmazonOrdersCron() {
  try {
    const storesRes = await pool.query(`
      SELECT id, name,
             COALESCE(amazon_settings, branding->'amazon_settings') as amazon_settings
      FROM stores
      WHERE COALESCE(branding->>'is_demo', 'false') != 'true'
        AND (amazon_settings IS NOT NULL OR branding->'amazon_settings' IS NOT NULL)
    `);
    for (const store of storesRes.rows) {
      try {
        let settings = store.amazon_settings;
        if (typeof settings === 'string') {
          try { settings = JSON.parse(settings); } catch (e) { settings = {}; }
        }

        const refreshToken = (settings?.refresh_token || settings?.refreshToken || "").trim();
        if (refreshToken) {
          const amzService = new AmazonService(settings, store.id);
          const { syncedCount } = await amzService.syncOrdersToDatabase({ days: 30 });
          if (syncedCount > 0) {
            console.log(`[CRON-AMZ] Store #${store.id} (${store.name}): ${syncedCount} yeni Amazon siparişi başarıyla çekildi ve sisteme işlendi.`);
          }
        }
      } catch (storeErr: any) {
        // Ignore individual store sync errors during background cron
      }
    }
  } catch (err: any) {
    console.error("[CRON-AMZ] Genel Amazon sipariş senkronizasyonu hatası:", err.message || err);
  }
}

