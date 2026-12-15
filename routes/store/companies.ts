import express from "express";
import { pool } from "../../models/db";
import { getAuthorizedStoreId } from "./utils";
import {
  ensureTreasurySchema,
  syncCompanyTransactionTreasury,
  deletePortfolioTxForSource,
  deleteCheckNoteForSource
} from "./treasurySync";

const router = express.Router();

let companiesSchemaEnsured = false;
async function ensureCompaniesSchema() {
  if (companiesSchemaEnsured) return;
  try {
    await pool.query(`
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'TRY';
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS delivery_address TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS contact_person TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS representative TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS is_expense BOOLEAN DEFAULT FALSE;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS expense_category TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS expense_center TEXT;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS due_days INTEGER DEFAULT 0;
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS late_interest_rate DECIMAL(5,2) DEFAULT 0;
    `);
    await pool.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='name' AND is_nullable='NO') THEN
          ALTER TABLE companies ALTER COLUMN name DROP NOT NULL;
        END IF;
      END $$;
    `);
    companiesSchemaEnsured = true;
  } catch (e: any) {
    console.warn("[ensureCompaniesSchema] warning:", e?.message);
  }
}

/**
 * Merges source duplicate company into target company.
 * Reassigns all purchase invoices, sales invoices, current account transactions, sales, e-waybills, and quotations.
 * Consolidates metadata and deletes the redundant source company record.
 */
export async function mergeCompanies(clientOrPool: any, sourceId: number, targetId: number, storeId?: number) {
  if (sourceId === targetId) {
    throw new Error("Kaynak ve hedef cari aynı olamaz.");
  }

  const isDirectClient = typeof clientOrPool.release === "function";
  const client = isDirectClient ? clientOrPool : await pool.connect();
  let mustCommit = false;

  try {
    if (!isDirectClient) {
      await client.query("BEGIN");
      mustCommit = true;
    }

    const sourceRes = await client.query("SELECT * FROM companies WHERE id = $1", [sourceId]);
    const targetRes = await client.query("SELECT * FROM companies WHERE id = $1", [targetId]);

    if (sourceRes.rows.length === 0) throw new Error(`Kaynak cari bulunamadı (ID: ${sourceId})`);
    if (targetRes.rows.length === 0) throw new Error(`Hedef cari bulunamadı (ID: ${targetId})`);

    const source = sourceRes.rows[0];
    const target = targetRes.rows[0];

    if (storeId && (source.store_id !== storeId || target.store_id !== storeId)) {
      throw new Error("Yetkisiz işlem: Cariler bu mağazaya ait değil.");
    }
    if (source.store_id !== target.store_id) {
      throw new Error("Farklı mağazalara ait cariler birleştirilemez.");
    }

    // 1. Move purchase invoices
    await client.query(
      "UPDATE purchase_invoices SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 2. Move sales invoices
    await client.query(
      "UPDATE sales_invoices SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 3. Move current account transactions
    await client.query(
      "UPDATE current_account_transactions SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 4. Move sales
    await client.query(
      "UPDATE sales SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 5. Move e_waybills
    await client.query(
      "UPDATE e_waybills SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 6. Move quotations
    await client.query(
      "UPDATE quotations SET company_id = $1 WHERE company_id = $2",
      [target.id, source.id]
    );

    // 6b. Move digital reconciliations if table exists
    try {
      await client.query(
        "UPDATE company_reconciliations SET company_id = $1 WHERE company_id = $2",
        [target.id, source.id]
      );
    } catch {
      // Ignore if table not yet initialized
    }

    // 7. Consolidate company metadata: keep the longer / more complete details
    const cleanSourceTitle = (source.title || '').trim();
    const cleanTargetTitle = (target.title || '').trim();
    let resolvedTitle = cleanTargetTitle.length >= cleanSourceTitle.length ? cleanTargetTitle : (cleanSourceTitle || cleanTargetTitle);

    const cleanSourceVkn = source.tax_number ? String(source.tax_number).replace(/\D/g, '').trim() : '';
    const cleanTargetVkn = target.tax_number ? String(target.tax_number).replace(/\D/g, '').trim() : '';
    const resolvedTaxNumber = (cleanTargetVkn && cleanTargetVkn.length >= 10 && cleanTargetVkn !== '11111111111') 
      ? cleanTargetVkn 
      : ((cleanSourceVkn && cleanSourceVkn.length >= 10 && cleanSourceVkn !== '11111111111') ? cleanSourceVkn : (cleanTargetVkn || cleanSourceVkn || target.tax_number || source.tax_number));

    const resolvedTaxOffice = (target.tax_office && target.tax_office.trim().length > 0) ? target.tax_office : (source.tax_office || null);
    const resolvedPhone = (target.phone && target.phone.trim().length > 0) ? target.phone : (source.phone || null);
    const resolvedEmail = (target.email && target.email.trim().length > 0) ? target.email : (source.email || null);
    const resolvedAddress = (target.address && target.address.length >= (source.address || '').length) ? target.address : (source.address || target.address || null);
    const resolvedContact = (target.contact_person && target.contact_person.trim().length > 0) ? target.contact_person : (source.contact_person || null);
    const resolvedRep = (target.representative && target.representative.trim().length > 0) ? target.representative : (source.representative || null);
    const resolvedIsExpense = target.is_expense === true || source.is_expense === true;
    const resolvedExpenseCategory = target.expense_category || source.expense_category || null;
    const resolvedExpenseCenter = target.expense_center || source.expense_center || null;

    // 8. CRITICAL FIX: Delete redundant source company record FIRST!
    // This frees up any unique index locks (e.g. idx_companies_store_title_lower)
    await client.query("DELETE FROM companies WHERE id = $1", [source.id]);

    // Check if resolvedTitle would conflict with any other company in the same store
    const titleConflict = await client.query(
      "SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) AND id != $3 LIMIT 1",
      [target.store_id, resolvedTitle, target.id]
    );
    if (titleConflict.rows.length > 0) {
      resolvedTitle = cleanTargetTitle; // fallback to target's existing title
    }

    // 9. Update target with merged attributes
    await client.query(`
      UPDATE companies
      SET title = $1,
          tax_number = $2,
          tax_office = $3,
          phone = $4,
          email = $5,
          address = $6,
          contact_person = $7,
          representative = $8,
          is_expense = $9,
          expense_category = $10,
          expense_center = $11
      WHERE id = $12
    `, [
      resolvedTitle,
      resolvedTaxNumber,
      resolvedTaxOffice,
      resolvedPhone,
      resolvedEmail,
      resolvedAddress,
      resolvedContact,
      resolvedRep,
      resolvedIsExpense,
      resolvedExpenseCategory,
      resolvedExpenseCenter,
      target.id
    ]);

    if (mustCommit) {
      await client.query("COMMIT");
    }

    return {
      success: true,
      mergedIntoId: target.id,
      targetTitle: resolvedTitle,
      sourceId,
      sourceTitle: source.title
    };
  } catch (err) {
    if (mustCommit) {
      await client.query("ROLLBACK");
    }
    throw err;
  } finally {
    if (!isDirectClient) {
      client.release();
    }
  }
}

/**
 * Auto-consolidates duplicate companies sharing the same cleaned VKN/TCKN or normalized title.
 */
export async function autoConsolidateDuplicateCompanies(storeId?: number) {
  try {
    let mergedCount = 0;

    // 1. Group by cleaned VKN (10-11 digits, excluding generic '11111111111')
    let vknQuery = `
      SELECT store_id, clean_vkn, array_agg(id ORDER BY id ASC) as ids
      FROM (
        SELECT id, store_id, regexp_replace(COALESCE(tax_number, ''), '\\D', '', 'g') as clean_vkn
        FROM companies
        WHERE tax_number IS NOT NULL 
          AND length(regexp_replace(COALESCE(tax_number, ''), '\\D', '', 'g')) IN (10, 11)
          AND regexp_replace(COALESCE(tax_number, ''), '\\D', '', 'g') != '11111111111'
          ${storeId ? 'AND store_id = $1' : ''}
      ) sub
      GROUP BY store_id, clean_vkn
      HAVING count(*) > 1
    `;
    const vknRes = await pool.query(vknQuery, storeId ? [storeId] : []);
    for (const group of vknRes.rows) {
      const ids: number[] = group.ids;
      if (!ids || ids.length < 2) continue;

      // Smart target selection: find company with most transactions or data
      const candidatesRes = await pool.query(
        `SELECT c.id, c.title, c.tax_number, c.phone, c.address,
                (SELECT count(*) FROM current_account_transactions WHERE company_id = c.id) as tx_count
         FROM companies c
         WHERE c.id = ANY($1::int[])`,
        [ids]
      );
      if (candidatesRes.rows.length < 2) continue;

      candidatesRes.rows.sort((a, b) => {
        const diffTx = Number(b.tx_count) - Number(a.tx_count);
        if (diffTx !== 0) return diffTx;
        const aScore = (a.phone ? 2 : 0) + (a.address ? 2 : 0) + (a.tax_number ? 2 : 0);
        const bScore = (b.phone ? 2 : 0) + (b.address ? 2 : 0) + (b.tax_number ? 2 : 0);
        if (bScore !== aScore) return bScore - aScore;
        return a.id - b.id;
      });

      const targetId = candidatesRes.rows[0].id;
      for (let i = 1; i < candidatesRes.rows.length; i++) {
        const sourceId = candidatesRes.rows[i].id;
        try {
          await mergeCompanies(pool, sourceId, targetId, group.store_id);
          mergedCount++;
          console.log(`[Auto-Consolidate Companies] Merged duplicate company #${sourceId} into #${targetId} (VKN: ${group.clean_vkn})`);
        } catch (e: any) {
          console.warn(`[Auto-Consolidate Companies] Failed to merge #${sourceId}:`, e.message);
        }
      }
    }

    // 2. Group by normalized title (ignoring trailing punctuation/dots and case)
    let titleQuery = `
      SELECT store_id, norm_title, array_agg(id ORDER BY id ASC) as ids
      FROM (
        SELECT id, store_id, LOWER(TRIM(regexp_replace(regexp_replace(COALESCE(title, ''), '[\\.,\\-_]+$', ''), '\\s+', ' ', 'g'))) as norm_title
        FROM companies
        WHERE title IS NOT NULL AND length(trim(title)) > 2
          ${storeId ? 'AND store_id = $1' : ''}
      ) sub
      GROUP BY store_id, norm_title
      HAVING count(*) > 1
    `;
    const titleRes = await pool.query(titleQuery, storeId ? [storeId] : []);
    for (const group of titleRes.rows) {
      const ids: number[] = group.ids;
      if (!ids || ids.length < 2) continue;

      const candidatesRes = await pool.query(
        `SELECT c.id, c.title, c.tax_number, c.phone, c.address,
                (SELECT count(*) FROM current_account_transactions WHERE company_id = c.id) as tx_count
         FROM companies c
         WHERE c.id = ANY($1::int[])`,
        [ids]
      );
      if (candidatesRes.rows.length < 2) continue;

      candidatesRes.rows.sort((a, b) => {
        const diffTx = Number(b.tx_count) - Number(a.tx_count);
        if (diffTx !== 0) return diffTx;
        const aScore = (a.phone ? 2 : 0) + (a.address ? 2 : 0) + (a.tax_number ? 2 : 0);
        const bScore = (b.phone ? 2 : 0) + (b.address ? 2 : 0) + (b.tax_number ? 2 : 0);
        if (bScore !== aScore) return bScore - aScore;
        return a.id - b.id;
      });

      const targetId = candidatesRes.rows[0].id;
      for (let i = 1; i < candidatesRes.rows.length; i++) {
        const sourceId = candidatesRes.rows[i].id;
        try {
          await mergeCompanies(pool, sourceId, targetId, group.store_id);
          mergedCount++;
          console.log(`[Auto-Consolidate Companies] Merged duplicate company by title #${sourceId} into #${targetId}`);
        } catch (e: any) {
          // ignore already merged
        }
      }
    }

    return { success: true, mergedCount };
  } catch (err: any) {
    console.error("[Auto-Consolidate Companies] Error:", err.message);
    return { success: false, error: err.message };
  }
}

// Get All Companies (with automatic duplicate consolidation)
router.get("/", async (req: any, res) => {
  try {
    let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
    if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;

    // Self-heal duplicate companies on read to guarantee deduplicated clean listing
    if (storeId) {
      try {
        await autoConsolidateDuplicateCompanies(Number(storeId));
      } catch (consolErr) {
        console.warn("Auto-consolidate error during GET /companies:", consolErr);
      }
    }
    
    const result = await pool.query(
      `SELECT 
        c.*,
        COALESCE(
          (
            SELECT json_object_agg(currency, bal)
            FROM (
              SELECT COALESCE(currency, 'TRY') as currency, SUM(CASE WHEN type = 'debt' THEN amount ELSE -amount END) as bal
              FROM current_account_transactions
              WHERE company_id = c.id
              GROUP BY COALESCE(currency, 'TRY')
            ) sub
          ), 
          '{}'::json
        ) as balances
      FROM companies c
      WHERE c.store_id = $1
      ORDER BY c.title ASC`,
      [storeId]
    );
    res.json(result.rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Explicit endpoint to merge duplicate companies
router.post("/merge-duplicates", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  try {
    const outcome = await autoConsolidateDuplicateCompanies(Number(storeId));
    res.json(outcome);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const PLACEHOLDER_VKNS = new Set([
  '0000000000', '00000000000',
  '1111111111', '11111111111',
  '2222222222', '22222222222',
  '3333333333', '33333333333',
  '9999999999', '99999999999'
]);

const ALLOWED_CARI_CURRENCIES = new Set(['TRY', 'USD', 'EUR', 'GBP']);

function normalizeCariCurrency(val: any, fallback = 'TRY'): string {
  const code = String(val || fallback || 'TRY').trim().toUpperCase();
  return ALLOWED_CARI_CURRENCIES.has(code) ? code : 'TRY';
}

function parseCariMoney(val: any): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const s = String(val).trim().replace(/\s/g, '');
  if (!s) return 0;
  if (s.includes(',') && s.includes('.')) {
    const n = s.lastIndexOf(',') > s.lastIndexOf('.')
      ? parseFloat(s.replace(/\./g, '').replace(',', '.'))
      : parseFloat(s.replace(/,/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  if (s.includes(',')) {
    const n = parseFloat(s.replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s) || (s.match(/\./g) || []).length > 1) {
    const n = parseFloat(s.replace(/\./g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

// Create Company
router.post("/", async (req: any, res) => {
  const {
    tax_office, tax_number, address, delivery_address, phone, email,
    contact_person, representative, is_expense, expense_category, expense_center,
    due_days, late_interest_rate, notes, currency,
    opening_credit_amount, opening_credit_currency,
    opening_debit_amount, opening_debit_currency,
    opening_balance, opening_balance_currency
  } = req.body;
  const title = String(req.body.title || "").trim();
  const storeId = await getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  try {
    if (!storeId) {
      console.warn("[POST /api/store/companies] 400 missing storeId", { user: req.user?.id });
      return res.status(400).json({ error: "Mağaza kimliği bulunamadı." });
    }
    if (!title) {
      console.warn("[POST /api/store/companies] 400 missing title", { storeId });
      return res.status(400).json({ error: "Cari hesap ünvanı zorunludur." });
    }

    await ensureCompaniesSchema();
    await ensureTreasurySchema(pool);

    // Check limit (treat legacy 50/null default as 5000 so e-invoice auto-created suppliers don't block manual caris)
    const limitRes = await pool.query("SELECT max_customers, default_currency, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
    const storeRow = limitRes.rows[0] || {};
    const maxVal = storeRow.max_customers;
    const rawMax = (maxVal !== null && maxVal !== undefined) ? Number(maxVal) : 5000;
    const maxCustomers = rawMax > 50 ? rawMax : 5000;
    const currentCountRes = await pool.query("SELECT COUNT(*)::INT as count FROM companies WHERE store_id = $1", [storeId]);
    const currentCount = currentCountRes.rows[0].count;
    if (currentCount >= maxCustomers) {
      console.warn(`[POST /api/store/companies] 400 quota exceeded for store ${storeId}: ${currentCount}/${maxCustomers}`);
      return res.status(400).json({ error: `Cari hesap limitine (${maxCustomers}) ulaşıldı. Lütfen limitlerinizi yükseltin.` });
    }

    // 1. Strict VKN/TCKN deduplication check (primary identifier)
    const cleanVkn = tax_number ? String(tax_number).replace(/\D/g, '').trim() : '';
    if (cleanVkn && (cleanVkn.length === 10 || cleanVkn.length === 11) && !PLACEHOLDER_VKNS.has(cleanVkn)) {
      const existingVkn = await pool.query(
        "SELECT id, title, tax_number FROM companies WHERE store_id = $1 AND regexp_replace(COALESCE(tax_number, ''), '\\D', '', 'g') = $2 LIMIT 1",
        [storeId, cleanVkn]
      );
      if (existingVkn.rows.length > 0) {
        console.warn(`[POST /api/store/companies] 400 duplicate VKN ${cleanVkn} for store ${storeId} -> existing #${existingVkn.rows[0].id}`);
        return res.status(400).json({ 
          error: `Bu Vergi / TC Kimlik Numarası (${cleanVkn}) ile kayıtlı '${existingVkn.rows[0].title}' adında bir cari hesap zaten mevcut. Aynı VKN/TCKN ile mükerrer cari açılamaz.` 
        });
      }
    }

    // 2. Title uniqueness check
    const existingTitle = await pool.query("SELECT id, title FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1", [storeId, title]);
    if (existingTitle.rows.length > 0) {
      console.warn(`[POST /api/store/companies] 400 duplicate title "${title}" for store ${storeId} -> existing #${existingTitle.rows[0].id}`);
      return res.status(400).json({ error: "Bu isimde bir cari hesap zaten mevcut." });
    }

    const storeDefaultCurr = normalizeCariCurrency(
      storeRow.default_currency || storeRow.branding?.default_currency || storeRow.branding?.currency || 'TRY'
    );
    const companyCurrency = normalizeCariCurrency(currency, storeDefaultCurr);
    const storeRates: Record<string, number> = { USD: 34.50, EUR: 37.80, GBP: 45.20, TRY: 1 };
    const rawRates = { ...(storeRow.branding?.currency_rates || {}), ...(storeRow.currency_rates || {}) };
    if (rawRates && typeof rawRates === 'object') {
      for (const k of Object.keys(rawRates)) {
        const ku = k.toUpperCase();
        const rv = parseFloat(rawRates[k]);
        if (ku !== 'TRY' && Number.isFinite(rv) && rv > 0 && Math.abs(rv - 1) > 0.00001) {
          storeRates[ku] = rv;
        }
      }
    }

    // Parse opening carry-over balances (Alacaklı = credit, Borçlu = debt)
    // Strictly Cari-only ('devir'): NEVER posts any cashbox or bank movement!
    const openingEntries: Array<{ type: 'credit' | 'debt'; amount: number; currency: string; description: string }> = [];
    const parsedCredit = Math.max(0, Math.round(parseCariMoney(opening_credit_amount) * 100) / 100);
    const parsedDebit = Math.max(0, Math.round(parseCariMoney(opening_debit_amount) * 100) / 100);

    if (parsedCredit > 0) {
      openingEntries.push({
        type: 'credit',
        amount: parsedCredit,
        currency: normalizeCariCurrency(opening_credit_currency, companyCurrency),
        description: 'Açılış Devir Bakiyesi (Alacaklı)'
      });
    }
    if (parsedDebit > 0) {
      openingEntries.push({
        type: 'debt',
        amount: parsedDebit,
        currency: normalizeCariCurrency(opening_debit_currency, companyCurrency),
        description: 'Açılış Devir Bakiyesi (Borçlu)'
      });
    }

    // Legacy single-field fallback when explicit dual fields were not supplied
    if (openingEntries.length === 0 && opening_balance !== undefined && opening_balance !== null && opening_balance !== '') {
      const legacyVal = Math.round(parseCariMoney(opening_balance) * 100) / 100;
      if (Math.abs(legacyVal) > 0) {
        const legacyCurr = normalizeCariCurrency(opening_balance_currency, companyCurrency);
        if (legacyVal < 0) {
          openingEntries.push({
            type: 'debt',
            amount: Math.abs(legacyVal),
            currency: legacyCurr,
            description: 'Açılış Devir Bakiyesi (Borçlu)'
          });
        } else {
          openingEntries.push({
            type: 'credit',
            amount: legacyVal,
            currency: legacyCurr,
            description: 'Açılış Devir Bakiyesi (Alacaklı)'
          });
        }
      }
    }

    const finalIsExpense = is_expense === true || is_expense === 'true';
    const parsedDueDays = Math.max(0, parseInt(due_days, 10) || 0);
    const parsedLateRate = Math.max(0, parseFloat(late_interest_rate) || 0);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        "INSERT INTO companies (store_id, title, tax_office, tax_number, address, delivery_address, phone, email, contact_person, representative, is_expense, expense_category, expense_center, due_days, late_interest_rate, notes, currency) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *",
        [storeId, title, tax_office || null, cleanVkn || tax_number || null, address || null, delivery_address || null, phone || null, email || null, contact_person || null, representative || null, finalIsExpense, expense_category || null, expense_center || null, parsedDueDays, parsedLateRate, notes || null, companyCurrency]
      );
      const createdCompany = result.rows[0];
      const balances: Record<string, number> = {};

      for (const entry of openingEntries) {
        const exRate = entry.currency === 'TRY' ? 1 : (storeRates[entry.currency] || 1);
        await client.query(
          `INSERT INTO current_account_transactions (
            store_id, company_id, type, amount, description, transaction_date,
            payment_method, currency, exchange_rate, is_manual
          ) VALUES ($1, $2, $3, $4, $5, NOW(), 'devir', $6, $7, TRUE)`,
          [storeId, createdCompany.id, entry.type, entry.amount, entry.description, entry.currency, exRate]
        );
        balances[entry.currency] = Number(((balances[entry.currency] || 0) + (entry.type === 'debt' ? entry.amount : -entry.amount)).toFixed(2));
      }

      await client.query("COMMIT");
      res.json({ ...createdCompany, balances });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.error("[POST /api/store/companies] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update Company
router.put("/:id", async (req: any, res) => {
  const { tax_office, tax_number, address, delivery_address, phone, email, contact_person, representative, is_expense, expense_category, expense_center, due_days, late_interest_rate, notes, currency } = req.body;
  const title = String(req.body.title || "").trim();
  const storeId = await getAuthorizedStoreId(req, req.query.storeId || req.body.storeId);
  try {
    if (!title) {
      return res.status(400).json({ error: "Cari hesap ünvanı zorunludur." });
    }

    await ensureCompaniesSchema();

    // 1. Strict VKN/TCKN deduplication check for other companies
    const cleanVkn = tax_number ? String(tax_number).replace(/\D/g, '').trim() : '';
    if (cleanVkn && (cleanVkn.length === 10 || cleanVkn.length === 11) && !PLACEHOLDER_VKNS.has(cleanVkn)) {
      const existingVkn = await pool.query(
        "SELECT id, title FROM companies WHERE store_id = $1 AND regexp_replace(COALESCE(tax_number, ''), '\\D', '', 'g') = $2 AND id != $3 LIMIT 1",
        [storeId, cleanVkn, req.params.id]
      );
      if (existingVkn.rows.length > 0) {
        return res.status(400).json({ 
          error: `Bu Vergi / TC Kimlik Numarası (${cleanVkn}) ile kayıtlı '${existingVkn.rows[0].title}' adında başka bir cari hesap zaten mevcut. Mükerrer VKN atanamaz.` 
        });
      }
    }

    // 2. Title uniqueness check for other companies
    const existing = await pool.query("SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) AND id != $3", [storeId, title, req.params.id]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "Bu isimde bir cari hesap zaten mevcut." });
    }

    const finalIsExpense = is_expense === true || is_expense === 'true';
    const parsedDueDays = due_days !== undefined ? Math.max(0, parseInt(due_days, 10) || 0) : 0;
    const parsedLateRate = late_interest_rate !== undefined ? Math.max(0, parseFloat(late_interest_rate) || 0) : 0;
    const resolvedCurrency = currency ? normalizeCariCurrency(currency) : null;
    const result = await pool.query(
      "UPDATE companies SET title = $1, tax_office = $2, tax_number = $3, address = $4, delivery_address = $5, phone = $6, email = $7, contact_person = $8, representative = $9, is_expense = $10, expense_category = $11, expense_center = $12, due_days = $13, late_interest_rate = $14, notes = $15, currency = COALESCE($16, currency) WHERE id = $17 AND store_id = $18 RETURNING *",
      [title, tax_office || null, cleanVkn || tax_number || null, address || null, delivery_address || null, phone || null, email || null, contact_person || null, representative || null, finalIsExpense, expense_category || null, expense_center || null, parsedDueDays, parsedLateRate, notes || null, resolvedCurrency, req.params.id, storeId]
    );
    res.json(result.rows[0]);
  } catch (err: any) {
    console.error("[PUT /api/store/companies/:id] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete Company
router.delete("/:id", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  try {
    await pool.query("DELETE FROM companies WHERE id = $1 AND store_id = $2", [req.params.id, storeId]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Company Transactions
router.get("/:id/transactions", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  
  const { startDate, endDate } = req.query;
  
  try {
    const compLookup = await pool.query("SELECT id, store_id, title, due_days, late_interest_rate FROM companies WHERE id = $1 LIMIT 1", [req.params.id]);
    if (compLookup.rows.length === 0) {
      return res.status(404).json({ error: "Cari hesap bulunamadı", transactions: [], opening_balances: {} });
    }
    const compRow = compLookup.rows[0];
    if (req.user.role !== "superadmin" && Number(compRow.store_id) !== Number(storeId)) {
      return res.status(403).json({ error: "Bu cari hesaba erişim yetkiniz yok", transactions: [], opening_balances: {} });
    }
    if (!storeId || Number(storeId) !== Number(compRow.store_id)) {
      storeId = compRow.store_id;
    }

    // Fetch store currency rates (TCMB rates relative to TRY) and default currency
    let storeRates: Record<string, number> = { USD: 34.50, EUR: 37.80, GBP: 45.20, TRY: 1 };
    let defaultCurrency = 'TRY';
    if (storeId) {
      try {
        const storeRes = await pool.query("SELECT default_currency, currency_rates, branding FROM stores WHERE id = $1", [storeId]);
        if (storeRes.rows.length > 0) {
          const row = storeRes.rows[0];
          defaultCurrency = (row.default_currency || row.branding?.default_currency || row.branding?.currency || 'TRY').toUpperCase();
          const rates = { ...(row.branding?.currency_rates || {}), ...(row.currency_rates || {}) };
          if (typeof rates === 'object' && rates !== null) {
            Object.keys(rates).forEach(k => {
              const ku = k.toUpperCase();
              const val = parseFloat(rates[k]);
              if (ku === 'TRY') {
                storeRates.TRY = 1;
              } else if (!isNaN(val) && val > 0 && Math.abs(val - 1) > 0.00001) {
                storeRates[ku] = val;
              }
            });
          }
        }
      } catch (e) {
        console.error("Error fetching store rates in transactions:", e);
      }
    }

    const convertToDefaultCurr = (amt: number, fromCurr: string, customRate?: number): number => {
      const f = (fromCurr || defaultCurrency).toUpperCase();
      const t = defaultCurrency.toUpperCase();
      if (f === t) return Number(amt.toFixed(2));
      const hasCustomRate = typeof customRate === 'number' && !isNaN(customRate) && customRate > 0 && Math.abs(customRate - 1) > 0.00001;
      const fTry = f === 'TRY' ? 1 : (hasCustomRate ? customRate : (storeRates[f] || 1));
      const tTry = t === 'TRY' ? 1 : (storeRates[t] || 1);
      return tTry > 0 ? Number(((amt * fTry) / tTry).toFixed(2)) : Number(amt.toFixed(2));
    };

    let openingBalances: Record<string, number> = {};
    let openingBalancesBase: Record<string, number> = {};
    if (startDate && startDate !== "") {
      const obQuery = `
        SELECT 
          COALESCE(c.currency, $4) as currency, 
          COALESCE(SUM(CASE WHEN c.type = 'debt' THEN c.amount ELSE -c.amount END), 0)::FLOAT as balance
        FROM current_account_transactions c
        WHERE c.company_id = $1 AND (c.store_id = $2 OR c.store_id IS NULL) AND c.transaction_date < $3
        GROUP BY COALESCE(c.currency, $4)
      `;
      const obResult = await pool.query(obQuery, [req.params.id, storeId, startDate, defaultCurrency]);
      obResult.rows.forEach(row => {
        const currKey = (row.currency || defaultCurrency).toUpperCase();
        openingBalances[currKey] = row.balance;
        openingBalancesBase[currKey] = convertToDefaultCurr(Number(row.balance || 0), currKey);
      });
    }

    // Fetch company profile for defined due days and late interest rate
    const compMetaRes = await pool.query(
      "SELECT id, title, due_days, late_interest_rate FROM companies WHERE id = $1 AND (store_id = $2 OR store_id IS NULL)",
      [req.params.id, storeId]
    );
    const compDueDays = Number(compMetaRes.rows[0]?.due_days || 0);
    const compLateRate = Number(compMetaRes.rows[0]?.late_interest_rate || 0);

    let query = `
      SELECT 
        c.*, 
        c.transaction_date,
        s.due_date,
        s.id as sale_id,
        pi.id as direct_purchase_invoice_id,
        COALESCE(
          NULLIF(pi.invoice_number, ''), 
          NULLIF(pi.document_number, '')
        ) as direct_purchase_invoice_number,
        COALESCE(NULLIF(pi.exchange_rate, 1), 1) as pi_exchange_rate,
        pi.currency as pi_currency,
        pi.due_date as pi_due_date,
        si.id as direct_sales_invoice_id,
        COALESCE(
          NULLIF(si.invoice_number, ''), 
          NULLIF(si.document_number, '')
        ) as direct_sales_invoice_number,
        COALESCE(NULLIF(si.exchange_rate, 1), 1) as si_exchange_rate,
        si.currency as si_currency,
        si.due_date as si_due_date,
        si.due_days as si_due_days,
        si.late_interest_rate as si_late_interest_rate,
        si_fallback.id as fallback_sales_invoice_id,
        COALESCE(
          NULLIF(si_fallback.invoice_number, ''), 
          NULLIF(si_fallback.document_number, '')
        ) as fallback_sales_invoice_number,
        COALESCE(NULLIF(si_fallback.exchange_rate, 1), 1) as fallback_sales_invoice_exchange_rate,
        si_fallback.due_date as si_fallback_due_date,
        si_fallback.due_days as si_fallback_due_days,
        si_fallback.late_interest_rate as si_fallback_late_interest_rate,
        pi_fallback.id as fallback_purchase_invoice_id,
        COALESCE(
          NULLIF(pi_fallback.invoice_number, ''), 
          NULLIF(pi_fallback.document_number, '')
        ) as fallback_purchase_invoice_number,
        COALESCE(NULLIF(pi_fallback.exchange_rate, 1), 1) as fallback_purchase_invoice_exchange_rate,
        pi_fallback.due_date as pi_fallback_due_date,
        COALESCE(NULLIF(c.exchange_rate, 1), NULLIF(si.exchange_rate, 1), NULLIF(pi.exchange_rate, 1), NULLIF(si_fallback.exchange_rate, 1), NULLIF(pi_fallback.exchange_rate, 1), 1) as resolved_exchange_rate
      FROM current_account_transactions c
      LEFT JOIN sales s ON c.sale_id = s.id
      LEFT JOIN purchase_invoices pi ON c.purchase_invoice_id = pi.id
      LEFT JOIN sales_invoices si ON c.sales_invoice_id = si.id
      LEFT JOIN LATERAL (
        SELECT id, invoice_number, document_number, exchange_rate, currency, due_date, due_days, late_interest_rate
        FROM sales_invoices si_m
        WHERE si_m.company_id = c.company_id
          AND LOWER(TRIM(COALESCE(si_m.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
          AND (
            (c.sale_id IS NOT NULL AND si_m.sale_id = c.sale_id)
            OR (
              c.sales_invoice_id IS NULL 
              AND c.purchase_invoice_id IS NULL
              AND ABS(COALESCE(NULLIF(si_m.grand_total, 0), si_m.total_amount, 0) - c.amount) < 0.5
            )
          )
        ORDER BY ABS(EXTRACT(EPOCH FROM (COALESCE(NULLIF(TRIM(COALESCE(si_m.invoice_date::text, '')), '')::timestamp, si_m.created_at) - c.transaction_date))) ASC, id DESC
        LIMIT 1
      ) si_fallback ON c.sales_invoice_id IS NULL
      LEFT JOIN LATERAL (
        SELECT id, invoice_number, document_number, exchange_rate, currency, due_date
        FROM purchase_invoices pi_m
        WHERE pi_m.company_id = c.company_id
          AND LOWER(TRIM(COALESCE(pi_m.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
          AND c.purchase_invoice_id IS NULL
          AND c.sales_invoice_id IS NULL
          AND ABS(COALESCE(NULLIF(pi_m.grand_total, 0), pi_m.total_amount, 0) - c.amount) < 0.5
        ORDER BY ABS(EXTRACT(EPOCH FROM (COALESCE(NULLIF(TRIM(COALESCE(pi_m.invoice_date::text, '')), '')::timestamp, pi_m.created_at) - c.transaction_date))) ASC, id DESC
        LIMIT 1
      ) pi_fallback ON c.purchase_invoice_id IS NULL
      WHERE c.company_id = $1 AND (c.store_id = $2 OR c.store_id IS NULL)
    `;
    
    const params: any[] = [req.params.id, storeId];
    
    if (startDate && startDate !== "") {
      params.push(startDate);
      query += ` AND c.transaction_date >= $${params.length}`;
    }
    
    if (endDate && endDate !== "") {
      params.push(`${endDate} 23:59:59`);
      query += ` AND c.transaction_date <= $${params.length}`;
    }
    
    query += " ORDER BY c.transaction_date ASC, c.id ASC";
    
    const result = await pool.query(query, params);

    // Fetch all sales and purchase invoices of this company for FIFO aging / invoice settlement calculation
    const compSalesInvoicesRes = await pool.query(
      `SELECT id, COALESCE(NULLIF(invoice_number, ''), NULLIF(document_number, ''), 'Fatura #' || id) as invoice_number, 
              COALESCE(NULLIF(grand_total, 0), total_amount, 0)::FLOAT as total_amount,
              currency, COALESCE(NULLIF(TRIM(COALESCE(invoice_date::text, '')), '')::timestamp, created_at) as invoice_date,
              due_date, due_days, late_interest_rate
       FROM sales_invoices 
       WHERE company_id = $1 AND (store_id = $2 OR store_id IS NULL)
         AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
       ORDER BY COALESCE(NULLIF(TRIM(COALESCE(invoice_date::text, '')), '')::timestamp, created_at) ASC, id ASC`,
      [req.params.id, storeId]
    );

    const compPurchaseInvoicesRes = await pool.query(
      `SELECT id, COALESCE(NULLIF(invoice_number, ''), NULLIF(document_number, ''), 'Alış #' || id) as invoice_number, 
              COALESCE(NULLIF(grand_total, 0), total_amount, 0)::FLOAT as total_amount,
              currency, COALESCE(NULLIF(TRIM(COALESCE(invoice_date::text, '')), '')::timestamp, created_at) as invoice_date,
              due_date
       FROM purchase_invoices 
       WHERE company_id = $1 AND (store_id = $2 OR store_id IS NULL)
         AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi')
       ORDER BY COALESCE(NULLIF(TRIM(COALESCE(invoice_date::text, '')), '')::timestamp, created_at) ASC, id ASC`,
      [req.params.id, storeId]
    );

    const salesAging = compSalesInvoicesRes.rows.map(inv => ({
      ...inv,
      unpaid_amount: Number(inv.total_amount || 0)
    }));

    const purchaseAging = compPurchaseInvoicesRes.rows.map(inv => ({
      ...inv,
      unpaid_amount: Number(inv.total_amount || 0)
    }));

    const enrichedTransactions = result.rows.map(row => {
      let desc = (row.description || '').trim();
      const rawAmt = Number(row.amount || 0);
      const isDebt = row.type === 'debt';
      const pMethod = (row.payment_method || '').toLowerCase();
      const descLower = desc.toLowerCase();

      // Check if this transaction is the invoice itself:
      // A Sales Invoice in customer ledger is ALWAYS DEBT (Borç)!
      const isDirectSalesInvoice = (row.direct_sales_invoice_id && isDebt) || 
        (isDebt && !row.sale_id && (descLower.startsWith('satış faturası') || descLower.includes('satış faturası:')));
      
      // A Purchase Invoice in supplier ledger is ALWAYS CREDIT (Alacak)!
      const isDirectPurchaseInvoice = (row.direct_purchase_invoice_id && !isDebt) || 
        (!isDebt && (descLower.startsWith('alış faturası') || descLower.includes('alış faturası:')));

      const isPosSale = !!(row.sale_id && isDebt);

      let txType = '';
      let txTypeLabel = '';
      let docNo = '-';
      let closedInvNo = '-';

      // 1. Transaction Type and Classification
      if (descLower.includes('iade')) {
        txType = 'return';
        txTypeLabel = 'İade Faturası';
      } else if (descLower.includes('kur fark')) {
        txType = 'exchange_diff';
        txTypeLabel = 'Kur Farkı Faturası';
      } else if (isDirectSalesInvoice) {
        txType = 'sales_invoice';
        txTypeLabel = 'Satış Faturası';
        docNo = row.direct_sales_invoice_number || '';
        closedInvNo = '-'; // It is the main invoice itself
      } else if (isDirectPurchaseInvoice) {
        txType = 'purchase_invoice';
        txTypeLabel = 'Alış Faturası';
        docNo = row.direct_purchase_invoice_number || '';
        closedInvNo = '-'; // It is the main invoice itself
      } else if (isPosSale) {
        txType = 'pos_sale';
        txTypeLabel = 'POS Satışı';
        docNo = `POS #${row.sale_id}`;
        closedInvNo = '-';
      } else if (
        pMethod === 'devir' ||
        pMethod === 'opening' ||
        pMethod === 'opening_balance' ||
        pMethod === 'cari_only' ||
        pMethod === 'bakiye_duzeltme' ||
        descLower.includes('açılış devir') ||
        descLower.includes('devir bakiyesi')
      ) {
        txType = 'opening_devir';
        txTypeLabel = isDebt ? 'Açılış Devri (Borçlu)' : 'Açılış Devri (Alacaklı)';
        docNo = 'DEVİR';
        closedInvNo = '-';
      } else if (!isDebt) {
        // CREDIT -> Tahsilat / Gelen Ödeme (Müşteri Alacağı / Ödeme Girişi)
        txType = 'collection';
        if (pMethod === 'bank' || descLower.includes('bank') || descLower.includes('garanti') || descLower.includes('havale') || descLower.includes('eft') || descLower.includes('fast') || descLower.includes('akbank') || descLower.includes('isbank') || descLower.includes('yapikredi') || descLower.includes('ziraat') || descLower.includes('vakif') || descLower.includes('qnb') || descLower.includes('teb') || descLower.includes('halk')) {
          txTypeLabel = 'Tahsilat (Banka)';
        } else if (pMethod === 'cash' || descLower.includes('nakit') || descLower.includes('kasa') || descLower.includes('elden')) {
          txTypeLabel = 'Tahsilat (Nakit)';
        } else if (pMethod === 'credit_card' || descLower.includes('kart') || descLower.includes('pos')) {
          txTypeLabel = 'Tahsilat (Kredi Kartı)';
        } else {
          txTypeLabel = 'Tahsilat';
        }

        // Determine which invoice this collection closes / ages:
        // Priority A: Direct link in current_account_transactions
        if (row.direct_sales_invoice_number) {
          closedInvNo = row.direct_sales_invoice_number;
        } else {
          // Priority B: Explicit invoice code inside description
          const matchCode = desc.match(/\b(GIB\d{10,16}|GAP\d{10,16}|EAR\d{10,16}|SAT-\d+|FT-\d+|INV-\d+|\d{4}-\d{3,8})\b/i);
          if (matchCode) {
            closedInvNo = matchCode[1].trim();
          } else {
            // Priority C: Exact amount match with an open sales invoice
            const exactInv = salesAging.find(inv => inv.unpaid_amount > 0.01 && Math.abs(inv.unpaid_amount - rawAmt) < 0.5);
            if (exactInv) {
              closedInvNo = exactInv.invoice_number;
              exactInv.unpaid_amount = Math.max(0, exactInv.unpaid_amount - rawAmt);
            } else {
              // Priority D: FIFO Aging - earliest open sales invoice
              const fifoInv = salesAging.find(inv => inv.unpaid_amount > 0.01);
              if (fifoInv) {
                closedInvNo = fifoInv.invoice_number;
                fifoInv.unpaid_amount = Math.max(0, fifoInv.unpaid_amount - rawAmt);
              } else if (row.fallback_sales_invoice_number) {
                closedInvNo = row.fallback_sales_invoice_number;
              } else {
                closedInvNo = '-';
              }
            }
          }
        }
      } else {
        // DEBT -> Ödeme / Giden Ödeme (Tedarikçi Borcu Kapatma / Çıkış)
        txType = 'payment';
        if (pMethod === 'bank' || descLower.includes('bank') || descLower.includes('havale') || descLower.includes('eft') || descLower.includes('fast')) {
          txTypeLabel = 'Ödeme (Banka)';
        } else if (pMethod === 'cash' || descLower.includes('nakit') || descLower.includes('kasa') || descLower.includes('elden')) {
          txTypeLabel = 'Ödeme (Nakit)';
        } else if (pMethod === 'credit_card' || descLower.includes('kart') || descLower.includes('pos')) {
          txTypeLabel = 'Ödeme (Kredi Kartı)';
        } else {
          txTypeLabel = 'Ödeme';
        }

        // Determine which purchase invoice this payment closes:
        if (row.direct_purchase_invoice_number) {
          closedInvNo = row.direct_purchase_invoice_number;
        } else {
          const matchCode = desc.match(/\b(ALI-\d+|GIB\d{10,16}|GAP\d{10,16}|EAR\d{10,16}|FT-\d+|INV-\d+|\d{4}-\d{3,8})\b/i);
          if (matchCode) {
            closedInvNo = matchCode[1].trim();
          } else {
            const exactPi = purchaseAging.find(inv => inv.unpaid_amount > 0.01 && Math.abs(inv.unpaid_amount - rawAmt) < 0.5);
            if (exactPi) {
              closedInvNo = exactPi.invoice_number;
              exactPi.unpaid_amount = Math.max(0, exactPi.unpaid_amount - rawAmt);
            } else {
              const fifoPi = purchaseAging.find(inv => inv.unpaid_amount > 0.01);
              if (fifoPi) {
                closedInvNo = fifoPi.invoice_number;
                fifoPi.unpaid_amount = Math.max(0, fifoPi.unpaid_amount - rawAmt);
              } else if (row.fallback_purchase_invoice_number) {
                closedInvNo = row.fallback_purchase_invoice_number;
              } else {
                closedInvNo = '-';
              }
            }
          }
        }
      }

      // 2. Extract Document No (Belge / Fiş / Dekont No) for Payments and Collections
      if (!isDirectSalesInvoice && !isDirectPurchaseInvoice && !isPosSale) {
        const matchBracket = desc.match(/\[(?:Belge|Evrak|Ref|Dekont|Makbuz|Fiş):\s*([^\]]+)\]/i);
        if (matchBracket) {
          docNo = matchBracket[1].trim();
        } else {
          const matchVoucher = desc.match(/\b(DEK-[A-Z0-9\-_/]+|TAH-[A-Z0-9\-_/]+|MAK-[A-Z0-9\-_/]+|REF-[A-Z0-9\-_/]+|OD-[A-Z0-9\-_/]+)\b/i);
          if (matchVoucher) {
            docNo = matchVoucher[1].trim();
          } else if (txType !== 'opening_devir') {
            docNo = '-';
          }
        }
      }

      // If docNo is empty for an invoice, check if invoice code is in description
      if ((isDirectSalesInvoice || isDirectPurchaseInvoice) && (!docNo || docNo === '-')) {
        const matchCode = desc.match(/\b(GIB\d{10,16}|GAP\d{10,16}|EAR\d{10,16}|SAT-\d+|ALI-\d+|FT-\d+|INV-\d+|\d{4}-\d{3,8})\b/i);
        if (matchCode) docNo = matchCode[1].trim();
      }

      // Currency and Exchange Rate Consolidation (against TRY base)
      const curr = (row.currency || row.si_currency || row.pi_currency || defaultCurrency).toUpperCase();
      let rate = Number(row.resolved_exchange_rate || row.exchange_rate || row.si_exchange_rate || row.pi_exchange_rate || row.fallback_sales_invoice_exchange_rate || row.fallback_purchase_invoice_exchange_rate || 0);
      if (isNaN(rate) || rate <= 0 || (curr !== 'TRY' && Math.abs(rate - 1) <= 0.00001)) {
        rate = curr !== 'TRY' ? (storeRates[curr] || 1) : 1;
      }

      // Due Date and Payment Terms Calculation
      let dueDateRaw = row.due_date || row.si_due_date || row.si_fallback_due_date || row.pi_due_date || row.pi_fallback_due_date || null;
      let dueDaysVal = Number(row.si_due_days || row.si_fallback_due_days || compDueDays || 0);
      let lateRateVal = Number(row.si_late_interest_rate || row.si_fallback_late_interest_rate || compLateRate || 0);

      let dueDateStr: string | null = null;
      if (dueDateRaw) {
        try {
          dueDateStr = new Date(dueDateRaw).toISOString().split('T')[0];
        } catch {
          dueDateStr = String(dueDateRaw).split('T')[0];
        }
      } else if (dueDaysVal > 0 && row.transaction_date && (isDirectSalesInvoice || isDirectPurchaseInvoice || isPosSale)) {
        try {
          const autoD = new Date(row.transaction_date);
          autoD.setDate(autoD.getDate() + dueDaysVal);
          dueDateStr = autoD.toISOString().split('T')[0];
        } catch {
          dueDateStr = null;
        }
      }

      let dueStatus = 'normal'; // 'overdue' | 'due_today' | 'upcoming' | 'normal'
      let overdueDays = 0;
      let daysLeft = 0;
      let isOverdue = false;
      let estimatedLateFee = 0;

      if (dueDateStr) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const targetD = new Date(dueDateStr);
        targetD.setHours(0, 0, 0, 0);
        const diffMs = today.getTime() - targetD.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays > 0) {
          dueStatus = 'overdue';
          isOverdue = true;
          overdueDays = diffDays;
          if (lateRateVal > 0 && rawAmt > 0 && isDebt) {
            // Monthly lateRateVal simple interest pro-rated by overdue days
            estimatedLateFee = Number(((rawAmt * (lateRateVal / 100) * overdueDays) / 30).toFixed(2));
          }
        } else if (diffDays === 0) {
          dueStatus = 'due_today';
        } else {
          dueStatus = 'upcoming';
          daysLeft = Math.abs(diffDays);
        }
      }

      return {
        ...row,
        // Genuine Sales Invoice ID / Number only if actually a sales invoice or closed invoice link
        sales_invoice_id: isDirectSalesInvoice ? row.direct_sales_invoice_id : (closedInvNo !== '-' ? (row.direct_sales_invoice_id || row.fallback_sales_invoice_id) : null),
        sales_invoice_number: isDirectSalesInvoice ? (row.direct_sales_invoice_number || docNo) : null,
        purchase_invoice_id: isDirectPurchaseInvoice ? row.direct_purchase_invoice_id : (closedInvNo !== '-' ? (row.direct_purchase_invoice_id || row.fallback_purchase_invoice_id) : null),
        purchase_invoice_number: isDirectPurchaseInvoice ? (row.direct_purchase_invoice_number || docNo) : null,
        // Clear ERP Fields
        is_invoice: isDirectSalesInvoice || isDirectPurchaseInvoice,
        transaction_type: txType,
        transaction_type_label: txTypeLabel,
        document_number: docNo || '-',
        invoice_number: (isDirectSalesInvoice || isDirectPurchaseInvoice) ? (docNo || '-') : docNo,
        closed_invoice_number: closedInvNo || '-',
        description: desc,
        currency: curr,
        exchange_rate: rate,
        // Due Date & Terms Fields
        due_date: dueDateStr,
        due_days: dueDaysVal,
        late_interest_rate: lateRateVal,
        due_status: dueStatus,
        is_overdue: isOverdue,
        overdue_days: overdueDays,
        days_left: daysLeft,
        estimated_late_fee: estimatedLateFee
      };
    });

    // Compute Company-level Aging & Overdue Summaries
    let overdueBalance = 0;
    let upcomingBalance = 0;
    let totalEstimatedLateFee = 0;

    enrichedTransactions.forEach(tx => {
      // For sales invoices / debt transactions not closed:
      if (tx.type === 'debt' && (tx.is_invoice || tx.due_date)) {
        if (tx.due_status === 'overdue') {
          overdueBalance += Number(tx.amount || 0);
          totalEstimatedLateFee += Number(tx.estimated_late_fee || 0);
        } else if (tx.due_status === 'upcoming' || tx.due_status === 'due_today') {
          upcomingBalance += Number(tx.amount || 0);
        }
      }
    });

    res.json({
      transactions: enrichedTransactions,
      opening_balances: openingBalances,
      opening_balances_base: openingBalancesBase,
      default_currency: defaultCurrency,
      company_terms: {
        due_days: compDueDays,
        late_interest_rate: compLateRate,
        overdue_balance: Number(overdueBalance.toFixed(2)),
        upcoming_balance: Number(upcomingBalance.toFixed(2)),
        total_estimated_late_fee: Number(totalEstimatedLateFee.toFixed(2))
      }
    });
  } catch (err: any) {
    console.error("Error fetching company transactions:", err);
    res.status(500).json({ error: err.message, transactions: [], opening_balances: {} });
  }
});

// Create Company Transaction
router.post("/:id/transactions", async (req: any, res) => {
  await ensureTreasurySchema(pool);
  const { 
    type, amount, description, transaction_date, payment_method, currency, exchange_rate,
    cross_currency, cross_rate, cross_amount,
    financial_account_id, financial_account_name,
    check_note_no, check_due_date, check_instrument_type, check_bank_name
  } = req.body;
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  
  try {
    const compCheck = await pool.query("SELECT id, store_id FROM companies WHERE id = $1 LIMIT 1", [req.params.id]);
    if (compCheck.rows.length === 0) {
      return res.status(404).json({ error: "Cari hesap bulunamadı." });
    }
    const compRow = compCheck.rows[0];
    if (req.user.role !== "superadmin" && Number(compRow.store_id) !== Number(req.user.store_id)) {
      return res.status(403).json({ error: "Bu cari hesaba işlem ekleme yetkiniz yok." });
    }
    const effectiveStoreId = Number(compRow.store_id || storeId);
    storeId = effectiveStoreId;

    const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    const branding = storeRes.rows[0]?.branding || {};
    
    // Clean parse amount (handles Turkish 10.000,50 and 10.000 safely)
    const cleanAmount = parseCariMoney(amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return res.status(400).json({ error: "Geçerli bir işlem tutarı girilmelidir." });
    }

    let cleanExchangeRate = 1;
    if (exchange_rate !== undefined && exchange_rate !== null && exchange_rate !== '') {
      const s = String(exchange_rate).trim().replace(/\s/g, '').replace(',', '.');
      const pr = parseFloat(s);
      if (!isNaN(pr) && pr > 0) cleanExchangeRate = pr;
    }

    let cleanCrossRate: number | null = null;
    if (cross_rate !== undefined && cross_rate !== null && cross_rate !== '') {
      const s = String(cross_rate).trim().replace(/\s/g, '').replace(',', '.');
      const pr = parseFloat(s);
      if (!isNaN(pr) && pr > 0) cleanCrossRate = pr;
    }

    let cleanCrossAmount: number | null = null;
    if (cross_amount !== undefined && cross_amount !== null && cross_amount !== '') {
      const s = String(cross_amount).trim().replace(/\s/g, '').replace(',', '.');
      const pa = parseFloat(s);
      if (!isNaN(pa) && pa > 0) cleanCrossAmount = pa;
    }

    const cleanCrossCurrency = cross_currency ? String(cross_currency).toUpperCase() : null;

    let finalDate = new Date();
    if (transaction_date) {
      const providedDate = new Date(transaction_date);
      if (!isNaN(providedDate.getTime())) {
        const now = new Date();
        if (providedDate.toDateString() === now.toDateString()) {
          finalDate = now;
        } else {
          providedDate.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
          finalDate = providedDate;
        }
      }
    }

    const finalCurrency = (currency || branding?.default_currency || 'TRY').toUpperCase();
    const finalType = type === 'debt' ? 'debt' : 'credit';
    const finalPaymentMethod = payment_method || 'cash';

    const result = await pool.query(
      `INSERT INTO current_account_transactions (
        store_id, company_id, type, amount, description, transaction_date, 
        payment_method, currency, exchange_rate, cross_currency, cross_rate, cross_amount, is_manual
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, TRUE) RETURNING *`,
      [
        effectiveStoreId, req.params.id, finalType, cleanAmount, description || '', finalDate, 
        finalPaymentMethod, finalCurrency, cleanExchangeRate, cleanCrossCurrency, cleanCrossRate, cleanCrossAmount
      ]
    );
    let inserted = result.rows[0];
    const treasuryRes = await syncCompanyTransactionTreasury(pool, {
      storeId: effectiveStoreId,
      transactionId: Number(inserted.id),
      companyId: Number(req.params.id),
      type: finalType,
      amount: cleanAmount,
      currency: finalCurrency,
      exchangeRate: cleanExchangeRate,
      crossCurrency: cleanCrossCurrency,
      crossRate: cleanCrossRate,
      crossAmount: cleanCrossAmount,
      paymentMethod: finalPaymentMethod,
      description: description || '',
      transactionDate: finalDate,
      financialAccountId: financial_account_id ? Number(financial_account_id) : null,
      financialAccountName: financial_account_name || null,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });
    const updRes = await pool.query(
      `UPDATE current_account_transactions
       SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3
       WHERE id = $4 RETURNING *`,
      [treasuryRes.financialAccountId, treasuryRes.financialAccountName, treasuryRes.checkNoteId, inserted.id]
    );
    if (updRes.rows.length > 0) inserted = updRes.rows[0];

    res.json(inserted);
  } catch (err: any) {
    console.error("Error creating company transaction:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update Company Transaction
router.put("/:companyId/transactions/:id", async (req: any, res) => {
  await ensureTreasurySchema(pool);
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const { companyId, id } = req.params;
  const { 
    type, amount, description, transaction_date, payment_method, currency, exchange_rate, new_company_id,
    cross_currency, cross_rate, cross_amount,
    financial_account_id, financial_account_name,
    check_note_no, check_due_date, check_instrument_type, check_bank_name
  } = req.body;

  try {
    let checkQuery = "SELECT * FROM current_account_transactions WHERE id = $1 AND company_id = $2";
    let checkParams: any[] = [id, companyId];
    if (req.user.role !== "superadmin") {
      checkQuery += " AND (store_id = $3 OR store_id IS NULL)";
      checkParams.push(storeId);
    }
    const checkRes = await pool.query(checkQuery, checkParams);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: "İşlem bulunamadı" });
    }

    const currentTx = checkRes.rows[0];
    const newType = type || currentTx.type;
    
    // Clean parse amount (handles Turkish 10.000,50 and 10.000 safely)
    let newAmount = currentTx.amount;
    if (amount !== undefined && amount !== null && amount !== "") {
      const parsedNewAmt = parseCariMoney(amount);
      if (Number.isFinite(parsedNewAmt) && parsedNewAmt > 0) {
        newAmount = parsedNewAmt;
      }
    }

    const newDescription = description !== undefined ? description : currentTx.description;
    const newPaymentMethod = payment_method !== undefined ? payment_method : currentTx.payment_method;
    const newCurrency = currency !== undefined ? currency : currentTx.currency;
    
    let newExchangeRate = currentTx.exchange_rate;
    if (exchange_rate !== undefined && exchange_rate !== null && exchange_rate !== "") {
      const s = String(exchange_rate).trim().replace(/\s/g, '').replace(',', '.');
      const parsedRate = parseFloat(s);
      if (!isNaN(parsedRate)) newExchangeRate = parsedRate;
    }

    let newCrossRate = currentTx.cross_rate;
    if (cross_rate !== undefined) {
      if (cross_rate === null || cross_rate === '') {
        newCrossRate = null;
      } else {
        const s = String(cross_rate).trim().replace(/\s/g, '').replace(',', '.');
        const pr = parseFloat(s);
        if (!isNaN(pr)) newCrossRate = pr;
      }
    }

    let newCrossAmount = currentTx.cross_amount;
    if (cross_amount !== undefined) {
      if (cross_amount === null || cross_amount === '') {
        newCrossAmount = null;
      } else {
        const s = String(cross_amount).trim().replace(/\s/g, '').replace(',', '.');
        const pa = parseFloat(s);
        if (!isNaN(pa)) newCrossAmount = pa;
      }
    }

    const newCrossCurrency = cross_currency !== undefined ? (cross_currency ? String(cross_currency).toUpperCase() : null) : currentTx.cross_currency;

    const targetCompanyId = (new_company_id !== undefined && new_company_id !== null && new_company_id !== '') ? Number(new_company_id) : Number(companyId);
    if (Number(targetCompanyId) !== Number(companyId)) {
      const targetCompRes = await pool.query("SELECT id, store_id FROM companies WHERE id = $1 LIMIT 1", [targetCompanyId]);
      if (targetCompRes.rows.length === 0) {
        return res.status(404).json({ error: "Hedef cari hesap bulunamadı" });
      }
      if (req.user.role !== "superadmin" && Number(targetCompRes.rows[0].store_id) !== Number(storeId)) {
        return res.status(403).json({ error: "Hedef cari hesaba erişim yetkiniz yok" });
      }
    }

    let newDate = currentTx.transaction_date;
    if (transaction_date) {
      const d = new Date(transaction_date);
      if (!isNaN(d.getTime())) newDate = d;
    }

    const updateRes = await pool.query(
      `UPDATE current_account_transactions 
       SET type = $1, amount = $2, description = $3, transaction_date = $4, payment_method = $5, 
           currency = $6, exchange_rate = $7, company_id = $8,
           cross_currency = $9, cross_rate = $10, cross_amount = $11
       WHERE id = $12
       RETURNING *`,
      [newType, newAmount, newDescription, newDate, newPaymentMethod, newCurrency, newExchangeRate, targetCompanyId, newCrossCurrency, newCrossRate, newCrossAmount, id]
    );

    let updatedTx = updateRes.rows[0];
    const effectiveStoreId = Number(updatedTx.store_id || storeId);
    const treasuryRes = await syncCompanyTransactionTreasury(pool, {
      storeId: effectiveStoreId,
      transactionId: Number(updatedTx.id),
      companyId: Number(targetCompanyId),
      type: newType === 'debt' ? 'debt' : 'credit',
      amount: Number(newAmount),
      currency: newCurrency || 'TRY',
      exchangeRate: Number(newExchangeRate || 1),
      crossCurrency: newCrossCurrency,
      crossRate: newCrossRate,
      crossAmount: newCrossAmount,
      paymentMethod: newPaymentMethod,
      description: newDescription,
      transactionDate: newDate,
      purchaseInvoiceId: updatedTx.purchase_invoice_id || null,
      salesInvoiceId: updatedTx.sales_invoice_id || null,
      financialAccountId: financial_account_id !== undefined ? (financial_account_id ? Number(financial_account_id) : null) : currentTx.financial_account_id,
      financialAccountName: financial_account_name !== undefined ? financial_account_name : currentTx.financial_account_name,
      checkNoteNo: check_note_no || null,
      checkDueDate: check_due_date || null,
      checkInstrumentType: check_instrument_type || null,
      checkBankName: check_bank_name || null
    });

    if (!updatedTx.purchase_invoice_id && !updatedTx.sales_invoice_id) {
      const finalUpd = await pool.query(
        `UPDATE current_account_transactions
         SET financial_account_id = $1, financial_account_name = $2, check_note_id = $3
         WHERE id = $4 RETURNING *`,
        [treasuryRes.financialAccountId, treasuryRes.financialAccountName, treasuryRes.checkNoteId, updatedTx.id]
      );
      if (finalUpd.rows.length > 0) updatedTx = finalUpd.rows[0];
    }

    res.json({ success: true, transaction: updatedTx });
  } catch (err: any) {
    console.error("Error updating company transaction:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete Company Transaction
router.delete("/:companyId/transactions/:id", async (req: any, res) => {
  await ensureTreasurySchema(pool);
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  try {
    let deleteQuery = "DELETE FROM current_account_transactions WHERE id = $1 AND company_id = $2";
    let deleteParams: any[] = [req.params.id, req.params.companyId];
    if (req.user.role !== "superadmin") {
      deleteQuery += " AND (store_id = $3 OR store_id IS NULL)";
      deleteParams.push(storeId);
    }
    deleteQuery += " RETURNING *";

    const result = await pool.query(deleteQuery, deleteParams);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "İşlem bulunamadı veya silinemedi" });
    }
    const deletedRow = result.rows[0];
    const effectiveStoreId = Number(deletedRow.store_id || storeId);
    if (effectiveStoreId) {
      await deletePortfolioTxForSource(pool, effectiveStoreId, 'company_transaction', Number(deletedRow.id));
      await deleteCheckNoteForSource(pool, effectiveStoreId, 'company_transaction', Number(deletedRow.id));
    }
    res.json({ success: true, message: "İşlem başarıyla silindi", deleted: deletedRow });
  } catch (err: any) {
    console.error("Error deleting company transaction:", err);
    res.status(500).json({ error: err.message });
  }
});

// Helper to format DB row into frontend reconciliation object
function formatReconciliationRow(row: any) {
  const payload = typeof row.payload === 'object' && row.payload !== null ? row.payload : {};
  return {
    ...payload,
    id: Number(row.id) || row.id,
    storeId: Number(row.store_id),
    companyId: row.company_id ? Number(row.company_id) : (payload.companyId || null),
    companyTitle: row.company_title || payload.companyTitle || '',
    companyAddress: row.company_address || payload.companyAddress || '',
    taxOffice: row.tax_office || payload.taxOffice || '',
    taxNumber: row.tax_number || payload.taxNumber || '',
    storeName: row.store_name || payload.storeName || '',
    storeAddress: row.store_address || payload.storeAddress || '',
    storeTaxOffice: row.store_tax_office || payload.storeTaxOffice || '',
    storeTaxNumber: row.store_tax_number || payload.storeTaxNumber || '',
    currency: row.currency || payload.currency || 'TRY',
    balance: Number(row.balance ?? payload.balance ?? 0),
    carryOverBalance: Number(row.carry_over_balance ?? payload.carryOverBalance ?? 0),
    startDate: row.start_date || payload.startDate || '',
    periodMonthName: row.period_month_name || payload.periodMonthName || '',
    transactions: Array.isArray(row.transactions) ? row.transactions : (Array.isArray(payload.transactions) ? payload.transactions : []),
    babsInvoiceCount: Number(row.babs_invoice_count ?? payload.babsInvoiceCount ?? 0),
    babsTotalSum: Number(row.babs_total_sum ?? payload.babsTotalSum ?? 0),
    date: row.date_str || payload.date || '',
    status: row.status || payload.status || 'pending',
    disputeNote: row.dispute_note ?? payload.disputeNote ?? '',
    responderName: row.responder_name ?? payload.responderName ?? '',
    responderIp: row.responder_ip ?? payload.responderIp ?? '',
    respondedAt: row.responded_at || payload.respondedAt || null,
    isArchived: Boolean(row.is_archived ?? payload.isArchived ?? false),
    archivedAt: row.archived_at || payload.archivedAt || null,
    archiveNote: row.archive_note ?? payload.archiveNote ?? '',
    notes: row.notes ?? payload.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

// Ensure company_reconciliations table exists (memoized once per process to avoid repeated DDL catalog locks & Disk IO)
let reconciliationsTableEnsured = false;
async function ensureReconciliationsTable() {
  if (reconciliationsTableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS company_reconciliations (
      id BIGINT PRIMARY KEY,
      store_id INTEGER NOT NULL,
      company_id INTEGER,
      company_title TEXT NOT NULL,
      company_address TEXT,
      tax_office TEXT,
      tax_number TEXT,
      store_name TEXT,
      store_address TEXT,
      store_tax_office TEXT,
      store_tax_number TEXT,
      currency VARCHAR(10) DEFAULT 'TRY',
      balance DOUBLE PRECISION DEFAULT 0,
      carry_over_balance DOUBLE PRECISION DEFAULT 0,
      start_date TEXT,
      period_month_name TEXT,
      transactions JSONB DEFAULT '[]',
      babs_invoice_count INTEGER DEFAULT 0,
      babs_total_sum DOUBLE PRECISION DEFAULT 0,
      date_str TEXT,
      status VARCHAR(30) DEFAULT 'pending',
      dispute_note TEXT,
      responder_name TEXT,
      responder_ip TEXT,
      responded_at TIMESTAMP,
      is_archived BOOLEAN DEFAULT FALSE,
      archived_at TIMESTAMP,
      archive_note TEXT,
      notes TEXT,
      payload JSONB DEFAULT '{}',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  reconciliationsTableEnsured = true;
}

// List all Reconciliations for a store (including active & archived)
router.get("/reconciliations/list", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const companyId = req.query.companyId ? Number(req.query.companyId) : null;

  try {
    await ensureReconciliationsTable();
    let query = `SELECT * FROM company_reconciliations WHERE store_id = $1`;
    const params: any[] = [storeId || 1];

    if (companyId && !isNaN(companyId)) {
      query += ` AND company_id = $2`;
      params.push(companyId);
    }
    query += ` ORDER BY id DESC`;

    const result = await pool.query(query, params);
    res.json({
      success: true,
      reconciliations: result.rows.map(formatReconciliationRow)
    });
  } catch (err: any) {
    console.error("Error listing reconciliations:", err);
    res.status(500).json({ error: err.message });
  }
});

// Create or Upsert a Digital Reconciliation Record (Official Document Persistence)
router.post("/reconciliations", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const finalStoreId = Number(storeId || req.body.storeId || 1);

  try {
    await ensureReconciliationsTable();
    const r = req.body;
    const reconId = Number(r.id) || Date.now();

    // Try to resolve company_id if not explicitly passed
    let resolvedCompanyId = r.companyId || r.company_id || null;
    if (!resolvedCompanyId && r.companyTitle) {
      const compLookup = await pool.query(
        "SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1",
        [finalStoreId, String(r.companyTitle)]
      );
      if (compLookup.rows.length > 0) {
        resolvedCompanyId = compLookup.rows[0].id;
      }
    }

    const upsertRes = await pool.query(
      `INSERT INTO company_reconciliations (
        id, store_id, company_id, company_title, company_address, tax_office, tax_number,
        store_name, store_address, store_tax_office, store_tax_number,
        currency, balance, carry_over_balance, start_date, period_month_name,
        transactions, babs_invoice_count, babs_total_sum, date_str,
        status, dispute_note, responder_name, is_archived, archive_note, notes, payload, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, $24, $25, $26, $27, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        company_id = COALESCE(EXCLUDED.company_id, company_reconciliations.company_id),
        company_title = EXCLUDED.company_title,
        company_address = EXCLUDED.company_address,
        tax_office = EXCLUDED.tax_office,
        tax_number = EXCLUDED.tax_number,
        store_name = EXCLUDED.store_name,
        store_address = EXCLUDED.store_address,
        store_tax_office = EXCLUDED.store_tax_office,
        store_tax_number = EXCLUDED.store_tax_number,
        currency = EXCLUDED.currency,
        balance = EXCLUDED.balance,
        carry_over_balance = EXCLUDED.carry_over_balance,
        start_date = EXCLUDED.start_date,
        period_month_name = EXCLUDED.period_month_name,
        transactions = EXCLUDED.transactions,
        babs_invoice_count = EXCLUDED.babs_invoice_count,
        babs_total_sum = EXCLUDED.babs_total_sum,
        status = COALESCE(company_reconciliations.status, EXCLUDED.status),
        notes = EXCLUDED.notes,
        payload = EXCLUDED.payload,
        updated_at = NOW()
      RETURNING *`,
      [
        reconId,
        finalStoreId,
        resolvedCompanyId,
        r.companyTitle || 'Bilinmeyen Cari',
        r.companyAddress || '',
        r.taxOffice || '',
        r.taxNumber || '',
        r.storeName || '',
        r.storeAddress || '',
        r.storeTaxOffice || '',
        r.storeTaxNumber || '',
        (r.currency || 'TRY').toUpperCase(),
        Number(r.balance || 0),
        Number(r.carryOverBalance || 0),
        r.startDate || '',
        r.periodMonthName || '',
        JSON.stringify(Array.isArray(r.transactions) ? r.transactions : []),
        Number(r.babsInvoiceCount || 0),
        Number(r.babsTotalSum || 0),
        r.date || '',
        r.status || 'pending',
        r.disputeNote || null,
        r.responderName || null,
        Boolean(r.isArchived || false),
        r.archiveNote || null,
        r.notes || '',
        JSON.stringify(r)
      ]
    );

    res.json({
      success: true,
      reconciliation: formatReconciliationRow(upsertRes.rows[0])
    });
  } catch (err: any) {
    console.error("Error saving reconciliation:", err);
    res.status(500).json({ error: err.message });
  }
});

// Bulk Sync LocalStorage Reconciliations to Database (Zero Data Loss Migration)
router.post("/reconciliations/sync", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const finalStoreId = Number(storeId || req.body.storeId || 1);
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  try {
    await ensureReconciliationsTable();

    for (const r of items) {
      if (!r || !r.id) continue;
      const reconId = Number(r.id);
      if (isNaN(reconId)) continue;

      let resolvedCompanyId = r.companyId || r.company_id || null;
      if (!resolvedCompanyId && r.companyTitle) {
        const compLookup = await pool.query(
          "SELECT id FROM companies WHERE store_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) LIMIT 1",
          [finalStoreId, String(r.companyTitle)]
        );
        if (compLookup.rows.length > 0) {
          resolvedCompanyId = compLookup.rows[0].id;
        }
      }

      await pool.query(
        `INSERT INTO company_reconciliations (
          id, store_id, company_id, company_title, company_address, tax_office, tax_number,
          store_name, store_address, store_tax_office, store_tax_number,
          currency, balance, carry_over_balance, start_date, period_month_name,
          transactions, babs_invoice_count, babs_total_sum, date_str,
          status, dispute_note, responder_name, is_archived, archive_note, notes, payload
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11,
          $12, $13, $14, $15, $16,
          $17, $18, $19, $20,
          $21, $22, $23, $24, $25, $26, $27
        )
        ON CONFLICT (id) DO UPDATE SET
          company_id = COALESCE(company_reconciliations.company_id, EXCLUDED.company_id),
          status = CASE 
            WHEN company_reconciliations.status = 'pending' AND EXCLUDED.status IN ('confirmed', 'disputed') THEN EXCLUDED.status
            ELSE company_reconciliations.status
          END,
          dispute_note = COALESCE(company_reconciliations.dispute_note, EXCLUDED.dispute_note)`,
        [
          reconId,
          Number(r.storeId || finalStoreId),
          resolvedCompanyId,
          r.companyTitle || 'Bilinmeyen Cari',
          r.companyAddress || '',
          r.taxOffice || '',
          r.taxNumber || '',
          r.storeName || '',
          r.storeAddress || '',
          r.storeTaxOffice || '',
          r.storeTaxNumber || '',
          (r.currency || 'TRY').toUpperCase(),
          Number(r.balance || 0),
          Number(r.carryOverBalance || 0),
          r.startDate || '',
          r.periodMonthName || '',
          JSON.stringify(Array.isArray(r.transactions) ? r.transactions : []),
          Number(r.babsInvoiceCount || 0),
          Number(r.babsTotalSum || 0),
          r.date || '',
          r.status || 'pending',
          r.disputeNote || null,
          r.responderName || null,
          Boolean(r.isArchived || false),
          r.archiveNote || null,
          r.notes || '',
          JSON.stringify(r)
        ]
      );
    }

    const allRes = await pool.query(
      "SELECT * FROM company_reconciliations WHERE store_id = $1 ORDER BY id DESC",
      [finalStoreId]
    );
    res.json({
      success: true,
      reconciliations: allRes.rows.map(formatReconciliationRow)
    });
  } catch (err: any) {
    console.error("Error syncing reconciliations:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update Reconciliation Status / Archive State / Notes (Operator Full Control)
router.patch("/reconciliations/:reconId", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const { reconId } = req.params;
  const { status, disputeNote, responderName, isArchived, archiveNote, notes } = req.body;

  try {
    await ensureReconciliationsTable();
    const existingRes = await pool.query("SELECT * FROM company_reconciliations WHERE id = $1", [reconId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Mutabakat kaydı bulunamadı." });
    }

    const row = existingRes.rows[0];
    const newStatus = status !== undefined ? status : row.status;
    const newDisputeNote = disputeNote !== undefined ? disputeNote : row.dispute_note;
    const newResponderName = responderName !== undefined ? responderName : row.responder_name;
    const newIsArchived = isArchived !== undefined ? Boolean(isArchived) : row.is_archived;
    const newArchivedAt = isArchived === true ? new Date() : (isArchived === false ? null : row.archived_at);
    const newArchiveNote = archiveNote !== undefined ? archiveNote : row.archive_note;
    const newNotes = notes !== undefined ? notes : row.notes;
    const newRespondedAt = (status && status !== row.status && (status === 'confirmed' || status === 'disputed')) ? new Date() : row.responded_at;

    const updatedPayload = {
      ...(typeof row.payload === 'object' && row.payload ? row.payload : {}),
      status: newStatus,
      disputeNote: newDisputeNote,
      responderName: newResponderName,
      isArchived: newIsArchived,
      archiveNote: newArchiveNote,
      notes: newNotes
    };

    const updateRes = await pool.query(
      `UPDATE company_reconciliations
       SET status = $1,
           dispute_note = $2,
           responder_name = $3,
           responded_at = $4,
           is_archived = $5,
           archived_at = $6,
           archive_note = $7,
           notes = $8,
           payload = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        newStatus,
        newDisputeNote,
        newResponderName,
        newRespondedAt,
        newIsArchived,
        newArchivedAt,
        newArchiveNote,
        newNotes,
        JSON.stringify(updatedPayload),
        reconId
      ]
    );

    res.json({
      success: true,
      reconciliation: formatReconciliationRow(updateRes.rows[0])
    });
  } catch (err: any) {
    console.error("Error updating reconciliation:", err);
    res.status(500).json({ error: err.message });
  }
});

// Bulk Archive Completed Reconciliations
router.post("/reconciliations/bulk-archive", async (req: any, res) => {
  let storeId = req.user.role === "superadmin" ? (req.query.storeId || req.body.storeId || req.user.store_id) : req.user.store_id;
  if (storeId === "undefined" || storeId === "null") storeId = req.user.store_id;
  const finalStoreId = Number(storeId || req.body.storeId || 1);
  const { ids, onlyConfirmed } = req.body;

  try {
    await ensureReconciliationsTable();
    let result;
    if (Array.isArray(ids) && ids.length > 0) {
      result = await pool.query(
        `UPDATE company_reconciliations
         SET is_archived = TRUE, archived_at = NOW(), updated_at = NOW()
         WHERE store_id = $1 AND id = ANY($2::bigint[])
         RETURNING id`,
        [finalStoreId, ids.map(Number)]
      );
    } else if (onlyConfirmed) {
      result = await pool.query(
        `UPDATE company_reconciliations
         SET is_archived = TRUE, archived_at = NOW(), updated_at = NOW()
         WHERE store_id = $1 AND status = 'confirmed' AND is_archived = FALSE
         RETURNING id`,
        [finalStoreId]
      );
    } else {
      result = await pool.query(
        `UPDATE company_reconciliations
         SET is_archived = TRUE, archived_at = NOW(), updated_at = NOW()
         WHERE store_id = $1 AND status IN ('confirmed', 'disputed') AND is_archived = FALSE
         RETURNING id`,
        [finalStoreId]
      );
    }

    res.json({
      success: true,
      archivedCount: result.rowCount || 0
    });
  } catch (err: any) {
    console.error("Error bulk archiving reconciliations:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete a Single Reconciliation Record (Only if explicitly requested by operator)
router.delete("/reconciliations/:reconId", async (req: any, res) => {
  const { reconId } = req.params;
  try {
    await ensureReconciliationsTable();
    await pool.query("DELETE FROM company_reconciliations WHERE id = $1", [reconId]);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Error deleting reconciliation:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
