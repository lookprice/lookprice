import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool, processSaleAutomation } from "../../models/db";
import { JWT_SECRET } from "../../middleware/auth";
import { dispatchHorecaOrderTickets, HorecaTicketItem } from "../../src/services/backend/horecaPrinterService";
import { ensureTreasurySchema, syncBankTransferSaleTreasury } from "../store/treasurySync";
import { computeCurrencyConversion, normalizeCurrencyCode } from "../../src/utils/currencyConversion";
import {
  validatePaymentReceiptUpload,
  generateIyzicoSignature,
  getPayPalAccessToken,
  normalizePhoneLast10,
  isGuestPasswordHash,
  ensureStorefrontGlobalTables,
} from "./shared";

const router = express.Router();

// Update Public Sales to handle customer_id & bank transfer receipts
router.post("/sales", async (req, res) => {
  const { 
    storeId, items, total, currency, paymentCurrency, customerName, customerPhone, 
    customerAddress, customerDistrict, customerCity, customerCountry, customerEmail, 
    customerTcId, notes, paymentMethod, customerId, createAccount, customerPassword,
    paymentReceiptData, paymentReceiptName, selectedBankAccountId
  } = req.body;
  
  let preBranding: any = {};
  let preStoreData: any = null;

  if (!paymentMethod) {
    console.warn("POST /api/public/sales: Missing paymentMethod");
    return res.status(400).json({ error: "Lütfen bir ödeme yöntemi seçin." });
  }

  let validatedReceipt: { dataUrl: string; fileName: string } | null = null;
  try {
    validatedReceipt = validatePaymentReceiptUpload(paymentReceiptData, paymentReceiptName);
  } catch (rcptErr: any) {
    return res.status(400).json({ error: rcptErr.message });
  }

  const client = await pool.connect();
  try {
    await ensureTreasurySchema(client);

    // Ensure sales status check constraint allows checkout_initiated & payment_failed before transaction begins
    try {
      await client.query(`
        DO $$ 
        BEGIN 
          ALTER TABLE sales DROP CONSTRAINT IF EXISTS sales_status_check;
          ALTER TABLE sales ADD CONSTRAINT sales_status_check CHECK (status IN ('pending', 'processing', 'preparing', 'shipped', 'delivered', 'completed', 'cancelled', 'returned', 'checkout_initiated', 'payment_failed', 'failed', 'on_hold'));
        EXCEPTION WHEN OTHERS THEN
          NULL;
        END $$;
      `);
    } catch {}

    await client.query("BEGIN");

    // Load store payment_settings & currency_rates up front to enforce active methods, bank rules & authoritative currency conversion
    const preStoreRes = await client.query(
      "SELECT name, payment_settings, branding, default_currency, currency_rates, default_tax_rate FROM stores WHERE id = $1",
      [storeId]
    );
    preStoreData = preStoreRes.rows[0];
    if (!preStoreData) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Mağaza bulunamadı." });
    }

    try {
      preBranding = typeof preStoreData.branding === 'string'
        ? JSON.parse(preStoreData.branding)
        : (preStoreData.branding || {});
    } catch {
      preBranding = {};
    }

    let effectivePS: any = {};
    try {
      const r1 = typeof preStoreData.payment_settings === 'string' ? JSON.parse(preStoreData.payment_settings) : (preStoreData.payment_settings || {});
      const r2 = preBranding.payment_settings ? (typeof preBranding.payment_settings === 'string' ? JSON.parse(preBranding.payment_settings) : preBranding.payment_settings) : {};
      effectivePS = { ...r1, ...r2 };
    } catch {}

    let storeCurrencyRates: Record<string, any> = {};
    try {
      const crBrand = preBranding.currency_rates ? (typeof preBranding.currency_rates === 'string' ? JSON.parse(preBranding.currency_rates) : preBranding.currency_rates) : {};
      const crCol = typeof preStoreData.currency_rates === 'string'
        ? JSON.parse(preStoreData.currency_rates)
        : (preStoreData.currency_rates || {});
      storeCurrencyRates = { ...crBrand, ...crCol };
    } catch {}

    const pmLower = String(paymentMethod).toLowerCase();
    const isCardOrder = pmLower === 'credit_card' || pmLower === 'iyzico';
    const isPayoneerOrder = pmLower === 'payoneer';
    const isPayPalOrder = pmLower === 'paypal';
    const isDeferredGateway = isCardOrder || isPayoneerOrder || isPayPalOrder;
    const isBankOrder = pmLower === 'bank_transfer';
    const isCodOrder = pmLower === 'cod' || pmLower === 'cash_on_delivery';
    const isPickupOrder = pmLower === 'store_reservation';

    const cardEnabledOnStore = Boolean(
      effectivePS.iyzico_enabled ||
      effectivePS.paytr_enabled ||
      (effectivePS.credit_card_enabled !== false && effectivePS.hotel_credit_card_enabled !== false)
    );
    const bankEnabledOnStore = effectivePS.bank_transfer_enabled !== false && effectivePS.hotel_bank_transfer_enabled !== false;
    const codEnabledOnStore = effectivePS.cod_enabled !== false && effectivePS.hotel_pay_at_hotel_enabled !== false;

    if (isCardOrder && !cardEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Kredi kartı / Sanal POS ile ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isBankOrder && !bankEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Banka havalesi ile ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isCodOrder && !codEnabledOnStore) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Kapıda ödeme şu anda bu mağazada aktif değildir." });
    }
    if (isBankOrder && effectivePS.bank_transfer_receipt_mode === 'required' && !validatedReceipt) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Bu mağazada havale siparişini tamamlamak için ödeme dekontu yüklemeniz gerekmektedir." });
    }

    let resolvedBankId: number | null = null;
    let resolvedBankName: string | null = null;
    let resolvedBankCurrency: string | null = null;
    if (isBankOrder && selectedBankAccountId && Number.isFinite(Number(selectedBankAccountId))) {
      const bankCheck = await client.query(
        `SELECT id, account_name, bank_name, currency FROM store_financial_accounts
         WHERE id = $1 AND store_id = $2 AND LOWER(COALESCE(account_type, '')) = 'bank' LIMIT 1`,
        [Number(selectedBankAccountId), storeId]
      );
      if (bankCheck.rows.length > 0) {
        resolvedBankId = Number(bankCheck.rows[0].id);
        resolvedBankName = bankCheck.rows[0].account_name || bankCheck.rows[0].bank_name || null;
        resolvedBankCurrency = normalizeCurrencyCode(bankCheck.rows[0].currency || preStoreData.default_currency || 'TRY');
      }
    }

    // Authoritative Server-Side Web Currency Conversion (never trust client-submitted rates or converted totals)
    const baseCurrency = normalizeCurrencyCode(currency || preStoreData.default_currency || 'TRY');
    const allowWebConversion = effectivePS.allow_web_currency_conversion !== false;
    const allowedPayCurrencies = new Set<string>([baseCurrency]);

    if (baseCurrency !== 'TRY' && allowWebConversion) {
      const webBankCurrRes = await client.query(
        `SELECT DISTINCT UPPER(COALESCE(currency, 'TRY')) AS currency
         FROM store_financial_accounts
         WHERE store_id = $1 AND LOWER(COALESCE(account_type, '')) = 'bank' AND COALESCE(show_on_website, FALSE) = TRUE`,
        [storeId]
      );
      for (const row of webBankCurrRes.rows) {
        if (row.currency) allowedPayCurrencies.add(normalizeCurrencyCode(row.currency));
      }
      if (resolvedBankCurrency) {
        allowedPayCurrencies.add(resolvedBankCurrency);
      }
      if (effectivePS.iyzico_enabled) {
        allowedPayCurrencies.add('TRY');
      }
    } else if (baseCurrency !== 'TRY' && isCardOrder && effectivePS.iyzico_enabled) {
      // Iyzico gateway exclusively settles in TRY; always protect foreign-base stores from 1:1 TRY under-charging
      allowedPayCurrencies.add('TRY');
    }

    const requestedPayCurr = paymentCurrency ? normalizeCurrencyCode(paymentCurrency) : null;
    let targetPayCurrency = baseCurrency;
    if (isCardOrder && effectivePS.iyzico_enabled && baseCurrency !== 'TRY') {
      targetPayCurrency = 'TRY';
    } else if (requestedPayCurr && allowedPayCurrencies.has(requestedPayCurr)) {
      targetPayCurrency = requestedPayCurr;
    } else if (isBankOrder && resolvedBankCurrency && allowedPayCurrencies.has(resolvedBankCurrency)) {
      targetPayCurrency = resolvedBankCurrency;
    }

    const rawBaseTotal = Math.round((Number(total) || 0) * 100) / 100;
    const webConversion = computeCurrencyConversion({
      baseAmount: rawBaseTotal,
      baseCurrency,
      paymentCurrency: targetPayCurrency,
      rates: storeCurrencyRates,
    });
    const effectiveTotal = webConversion.convertedAmount;
    const effectiveCurrency = webConversion.paymentCurrency;
    const effectiveExchangeRate = webConversion.accountingBasePerPay;
    const isCurrencyConverted = !webConversion.isSameCurrency && rawBaseTotal > 0;
    const priceScaleFactor = isCurrencyConverted ? (effectiveTotal / rawBaseTotal) : 1;

    const bankApprovalMode = effectivePS.bank_transfer_approval_mode === 'auto_complete_on_receipt'
      ? 'auto_complete_on_receipt'
      : 'operator_approval';

    let initialSaleStatus = 'checkout_initiated';
    let initialReceiptStatus: string | null = null;
    if (isBankOrder) {
      if (validatedReceipt) {
        initialReceiptStatus = 'uploaded';
        initialSaleStatus = bankApprovalMode === 'auto_complete_on_receipt' ? 'completed' : 'pending';
      } else {
        initialReceiptStatus = 'waiting';
        initialSaleStatus = 'pending';
      }
    } else if (isCodOrder || isPickupOrder) {
      initialSaleStatus = 'pending';
    }
    
    let finalCustomerId: number | null = null;
    let isAuthenticatedCustomer = false;

    const authHeader = req.headers.authorization?.split(" ")[1];
    if (authHeader) {
      try {
        const decoded = jwt.verify(authHeader, JWT_SECRET) as any;
        if (decoded?.id && decoded?.type === 'customer') {
          finalCustomerId = Number(decoded.id);
          isAuthenticatedCustomer = true;
        }
      } catch (e) {}
    }

    if (!isAuthenticatedCustomer && customerId) {
      const custByIdRes = await client.query(
        "SELECT id FROM customers WHERE id = $1 AND store_id = $2 LIMIT 1",
        [Number(customerId), storeId]
      );
      if (custByIdRes.rows.length > 0) {
        finalCustomerId = Number(custByIdRes.rows[0].id);
        isAuthenticatedCustomer = true;
      }
    }

    const cleanPhoneDigitsForOrder = normalizePhoneLast10(customerPhone);
    const rawQuickPassword = String(customerPassword || '').trim();
    if (!isAuthenticatedCustomer && cleanPhoneDigitsForOrder.length < 10) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Siparişinizi ve kargonuzu takip edebilmeniz için lütfen geçerli bir cep telefonu numarası girin.",
        field: "phone"
      });
    }

    // 11-digit default VKN/TCKN assignment for individual web customers if not provided
    let effectiveTcId = (customerTcId ? String(customerTcId).trim() : '');
    if (!effectiveTcId || (effectiveTcId.length !== 10 && effectiveTcId.length !== 11)) {
      effectiveTcId = '11111111111';
    }

    const rawCustName = (customerName || '').trim() || 'Bireysel Web Müşterisi';
    const nameParts = rawCustName.split(' ');
    const surnameVal = nameParts.length > 1 ? nameParts.pop()! : '';
    const firstNameVal = nameParts.join(' ') || rawCustName;
    const fullNameVal = rawCustName;

    let issuedAuthToken: string | null = null;
    let issuedCustomerObj: any = null;

    if (isAuthenticatedCustomer && finalCustomerId) {
      const updatedCust = await client.query(
        `UPDATE customers 
         SET full_name = COALESCE(NULLIF($1, ''), full_name),
             name = COALESCE(NULLIF($2, ''), name),
             surname = COALESCE(NULLIF($3, ''), surname),
             phone = COALESCE(NULLIF($4, ''), phone),
             address = COALESCE(NULLIF($5, ''), address),
             district = COALESCE(NULLIF($6, ''), district),
             city = COALESCE(NULLIF($7, ''), city),
             country = COALESCE(NULLIF($8, ''), country),
             tc_id = COALESCE(NULLIF(tc_id, ''), $9),
             tax_number = COALESCE(NULLIF(tax_number, ''), $9)
         WHERE id = $10
         RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
        [
          fullNameVal,
          firstNameVal,
          surnameVal,
          customerPhone || '',
          customerAddress || '',
          customerDistrict || '',
          customerCity || '',
          customerCountry || '',
          effectiveTcId,
          finalCustomerId
        ]
      );
      if (updatedCust.rows[0]) {
        issuedCustomerObj = updatedCust.rows[0];
        issuedAuthToken = jwt.sign(
          { id: finalCustomerId, storeId: Number(storeId), type: 'customer' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
      }
    } else if (customerEmail || customerPhone) {
      let existingCustomer = null;
      if (cleanPhoneDigitsForOrder.length >= 10) {
        existingCustomer = await client.query(
          `SELECT id, full_name, name, surname, email, phone, password, address, district, city, country, tc_id, is_corporate
           FROM customers
           WHERE store_id = $1
             AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), 10) = $2
           ORDER BY CASE WHEN password IS NOT NULL AND password NOT IN ('', 'no_password_guest', 'guest_checkout_no_password', 'marketplace_user') THEN 0 ELSE 1 END, id DESC
           LIMIT 1`,
          [storeId, cleanPhoneDigitsForOrder]
        );
      }
      if ((!existingCustomer || existingCustomer.rows.length === 0) && customerEmail) {
        existingCustomer = await client.query(
          "SELECT id, full_name, name, surname, email, phone, password, address, district, city, country, tc_id, is_corporate FROM customers WHERE LOWER(email) = LOWER($1) AND store_id = $2 LIMIT 1",
          [customerEmail.trim(), storeId]
        );
      }

      if (existingCustomer && existingCustomer.rows.length > 0) {
        const existingRow = existingCustomer.rows[0];
        finalCustomerId = existingRow.id;
        if (!isGuestPasswordHash(existingRow.password)) {
          // Existing customer account found by phone/email: update contact & address fields and link order without blocking checkout
          const shouldUpdatePassword = rawQuickPassword.length >= 4;
          const nextHashedPwd = shouldUpdatePassword ? await bcrypt.hash(rawQuickPassword, 10) : existingRow.password;
          const upd = await client.query(
            `UPDATE customers 
             SET password = $1,
                 full_name = COALESCE(NULLIF($2, ''), full_name),
                 name = COALESCE(NULLIF($3, ''), name),
                 surname = COALESCE(NULLIF($4, ''), surname),
                 phone = COALESCE(NULLIF($5, ''), phone),
                 address = COALESCE(NULLIF($6, ''), address),
                 district = COALESCE(NULLIF($7, ''), district),
                 city = COALESCE(NULLIF($8, ''), city),
                 country = COALESCE(NULLIF($9, ''), country),
                 tc_id = COALESCE(NULLIF(tc_id, ''), $10),
                 tax_number = COALESCE(NULLIF(tax_number, ''), $10)
             WHERE id = $11
             RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
            [
              nextHashedPwd,
              fullNameVal,
              firstNameVal,
              surnameVal,
              customerPhone || '',
              customerAddress || '',
              customerDistrict || '',
              customerCity || '',
              customerCountry || '',
              effectiveTcId,
              finalCustomerId
            ]
          );
          issuedCustomerObj = upd.rows[0] || existingRow;
        } else {
          // Upgrade legacy guest row into a password-protected account
          const effectivePassword = rawQuickPassword.length >= 4 ? rawQuickPassword : (cleanPhoneDigitsForOrder.slice(-6) || '123456');
          const hashedPwd = await bcrypt.hash(effectivePassword, 10);
          const upd = await client.query(
            `UPDATE customers 
             SET password = $1,
                 full_name = COALESCE(NULLIF($2, ''), full_name),
                 name = COALESCE(NULLIF($3, ''), name),
                 surname = COALESCE(NULLIF($4, ''), surname),
                 phone = COALESCE(NULLIF($5, ''), phone),
                 email = COALESCE(NULLIF($6, ''), email),
                 address = COALESCE(NULLIF($7, ''), address),
                 district = COALESCE(NULLIF($8, ''), district),
                 city = COALESCE(NULLIF($9, ''), city),
                 country = COALESCE(NULLIF($10, ''), country),
                 tc_id = COALESCE(NULLIF(tc_id, ''), $11),
                 tax_number = COALESCE(NULLIF(tax_number, ''), $11)
             WHERE id = $12
             RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
            [
              hashedPwd,
              fullNameVal,
              firstNameVal,
              surnameVal,
              customerPhone || '',
              (customerEmail || '').trim().toLowerCase(),
              customerAddress || '',
              customerDistrict || '',
              customerCity || '',
              customerCountry || '',
              effectiveTcId,
              finalCustomerId
            ]
          );
          issuedCustomerObj = upd.rows[0] || existingRow;
        }
      } else {
        const effectiveCustomerEmail = (customerEmail && customerEmail.trim().toLowerCase()) || `tel_${storeId}_${cleanPhoneDigitsForOrder || Date.now()}@customer.lookprice.local`;
        const effectivePassword = rawQuickPassword.length >= 4 ? rawQuickPassword : (cleanPhoneDigitsForOrder.slice(-6) || '123456');
        const hashedPwd = await bcrypt.hash(effectivePassword, 10);
        const newCustomer = await client.query(
          `INSERT INTO customers (store_id, full_name, name, surname, email, password, phone, address, district, city, country, tax_number, tc_id) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
           RETURNING id, email, full_name, name, surname, phone, address, district, city, country, tc_id, is_corporate`,
          [storeId, fullNameVal, firstNameVal, surnameVal, effectiveCustomerEmail, hashedPwd, customerPhone || '', customerAddress || '', customerDistrict || '', customerCity || '', customerCountry || 'Türkiye', effectiveTcId, effectiveTcId]
        );
        finalCustomerId = newCustomer.rows[0]?.id;
        issuedCustomerObj = newCustomer.rows[0] || null;
      }

      if (finalCustomerId && issuedCustomerObj) {
        issuedAuthToken = jwt.sign(
          { id: finalCustomerId, storeId: Number(storeId), type: 'customer' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
      }
    }

    // Never create Company (Cari Hesap), deduct stock, or issue a WEB invoice before online gateway payment is verified
    let finalCompanyId: number | null = null;

    const conversionNote = isCurrencyConverted
      ? `Orijinal Sepet: ${rawBaseTotal.toFixed(2)} ${baseCurrency} | Ödeme: ${effectiveTotal.toFixed(2)} ${effectiveCurrency} (Kur: 1 ${webConversion.quoteLeftCode} = ${webConversion.activeDisplayRate.toFixed(2)} ${webConversion.quoteRightCode})`
      : '';

    const orderNotes = [
      notes || '',
      conversionNote,
      customerEmail ? `E-posta: ${customerEmail}` : '',
      customerDistrict ? `İlçe: ${customerDistrict}` : '',
      customerCity ? `İl: ${customerCity}` : '',
      customerCountry ? `Ülke: ${customerCountry}` : ''
    ].filter(Boolean).join(' | ');

    // Seal any prior abandoned 'checkout_initiated' attempt for this customer/store so it is permanently closed as 'payment_failed'
    // and can NEVER be reused — the new checkout below always generates a brand-new order code (saleId).
    const cleanPhoneForSeal = String(customerPhone || '').trim();
    const cleanEmailForSeal = String(customerEmail || '').trim().toLowerCase();
    if (finalCustomerId || cleanPhoneForSeal || cleanEmailForSeal) {
      await client.query(
        `UPDATE sales
         SET status = 'payment_failed',
             notes = COALESCE(notes, '') || ' | [Müşteri sepete dönüp yeni sipariş başlattı]'
         WHERE store_id = $1
           AND status = 'checkout_initiated'
           AND (
             ($2::int IS NOT NULL AND customer_id = $2)
             OR ($3::text != '' AND customer_phone = $3)
             OR ($4::text != '' AND LOWER(COALESCE(notes, '')) LIKE '%' || $4 || '%')
           )`,
        [storeId, finalCustomerId || null, cleanPhoneForSeal, cleanEmailForSeal]
      );
    }

    const saleExchangeRate = isCurrencyConverted && rawBaseTotal > 0
      ? Number((effectiveTotal / rawBaseTotal).toFixed(6))
      : (baseCurrency !== 'TRY' && Number(storeCurrencyRates?.[baseCurrency]) > 0 ? Number(storeCurrencyRates[baseCurrency]) : 1);

    const saleRes = await client.query(
      `INSERT INTO sales (
        store_id, total_amount, currency, exchange_rate, customer_name, customer_phone, customer_address,
        customer_district, customer_city, customer_country,
        base_currency, original_total, payment_currency, payment_amount,
        notes, payment_method, status, customer_id, company_id,
        payment_receipt_url, payment_receipt_name, payment_receipt_status, payment_receipt_uploaded_at,
        selected_bank_account_id, selected_bank_account_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25) RETURNING id`,
      [
        storeId,
        rawBaseTotal,
        baseCurrency,
        saleExchangeRate,
        fullNameVal,
        customerPhone || '',
        customerAddress || '',
        customerDistrict || null,
        customerCity || null,
        customerCountry || 'Türkiye',
        baseCurrency,
        rawBaseTotal,
        effectiveCurrency,
        effectiveTotal,
        orderNotes,
        paymentMethod,
        initialSaleStatus,
        finalCustomerId || null,
        null,
        validatedReceipt?.dataUrl || null,
        validatedReceipt?.fileName || null,
        initialReceiptStatus,
        validatedReceipt ? new Date().toISOString() : null,
        resolvedBankId,
        resolvedBankName
      ]
    );
    const saleId = saleRes.rows[0].id;

    if (!items || !Array.isArray(items)) {
      throw new Error("Sipariş içeriği geçersiz.");
    }

    // Resolve store default tax rate and category tax rules for accurate product VAT
    const storeDefaultTaxRate = preStoreData?.default_tax_rate != null && preStoreData?.default_tax_rate !== ''
      ? Number(preStoreData.default_tax_rate)
      : (preBranding?.default_tax_rate != null && preBranding?.default_tax_rate !== ''
        ? Number(preBranding.default_tax_rate)
        : 20);
    const categoryTaxRules = Array.isArray(preBranding?.category_tax_rules) ? preBranding.category_tax_rules : [];

    // Prepare line items in baseCurrency (e.g. USD) so order & invoice stay in product/base currency
    const convertedItems = items.map((item: any) => {
      const qty = Number(item.quantity || 1);
      const baseUnit = Number(item.price || 0);
      const baseLineTotal = Math.round(baseUnit * qty * 100) / 100;
      const paidUnitPrice = isCurrencyConverted
        ? Math.round(baseUnit * priceScaleFactor * 100) / 100
        : baseUnit;
      const paidLineTotal = Math.round(paidUnitPrice * qty * 100) / 100;
      return { ...item, _qty: qty, _unitPrice: paidUnitPrice, _lineTotal: paidLineTotal, _baseUnit: baseUnit, _baseLineTotal: baseLineTotal };
    });

    if (isCurrencyConverted && convertedItems.length > 0 && effectiveTotal > 0) {
      const sumLines = convertedItems.reduce((s: number, it: any) => s + it._lineTotal, 0);
      const diff = Math.round((effectiveTotal - sumLines) * 100) / 100;
      if (Math.abs(diff) > 0 && Math.abs(diff) <= 5) {
        const last = convertedItems[convertedItems.length - 1];
        last._lineTotal = Math.round((last._lineTotal + diff) * 100) / 100;
        last._unitPrice = last._qty > 0 ? Math.round((last._lineTotal / last._qty) * 100) / 100 : last._lineTotal;
      }
    }

    const variantSelections: Array<{ productId: number; variantId?: string | number | null; variantName?: string | null }> = [];
    for (const item of convertedItems) {
      const pId = Number(item.productId || item.id || 0);
      let resolvedTaxRate: number | null = null;

      if (pId > 0) {
        const prodTaxRes = await client.query(
          "SELECT tax_rate, category FROM products WHERE id = $1 AND store_id = $2 LIMIT 1",
          [pId, storeId]
        );
        if (prodTaxRes.rows.length > 0) {
          const pRow = prodTaxRes.rows[0];
          if (pRow.tax_rate !== null && pRow.tax_rate !== undefined && pRow.tax_rate !== '') {
            resolvedTaxRate = Number(pRow.tax_rate);
          } else if (pRow.category && categoryTaxRules.length > 0) {
            const matchedRule = categoryTaxRules.find((r: any) =>
              String(r?.category || '').trim().toLowerCase() === String(pRow.category || '').trim().toLowerCase()
            );
            if (matchedRule && matchedRule.rate !== undefined && matchedRule.rate !== null) {
              resolvedTaxRate = Number(matchedRule.rate);
            }
          }
        }
      }

      if (resolvedTaxRate === null || isNaN(resolvedTaxRate)) {
        if (item.tax_rate !== undefined && item.tax_rate !== null && item.tax_rate !== '') {
          resolvedTaxRate = Number(item.tax_rate);
        } else {
          resolvedTaxRate = storeDefaultTaxRate;
        }
      }
      const taxRate = (!isNaN(resolvedTaxRate) && resolvedTaxRate >= 0) ? resolvedTaxRate : storeDefaultTaxRate;
      const itemTotal = item._baseLineTotal;
      const taxAmount = itemTotal - (itemTotal / (1 + taxRate / 100));

      await client.query(
        `INSERT INTO sale_items (
          sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price, currency,
          original_unit_price, original_total_price, original_currency, branch_id, branch_name
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          saleId,
          pId > 0 ? pId : null,
          item.name || 'Bilinmeyen Ürün',
          item.barcode || '',
          item._qty,
          item._baseUnit,
          taxRate,
          taxAmount,
          itemTotal,
          baseCurrency,
          item._baseUnit,
          item._baseLineTotal,
          baseCurrency,
          item.branch_id || null,
          item.branch_name || null
        ]
      );

      if (pId > 0) {
        variantSelections.push({
          productId: pId,
          variantId: item.selected_variant_id || item.variant_id || null,
          variantName: item.selected_variant_name || item.variant_name || null
        });
      }
    }

    // Handle Payment Gateways
    const storeRes = await client.query("SELECT name, payment_settings, branding, default_currency FROM stores WHERE id = $1", [storeId]);
    const storeData = storeRes.rows[0];
    const rawPayment = storeData?.payment_settings;
    const brandingPayment = storeData?.branding?.payment_settings;

    let paymentSettings: any = {};
    if (typeof rawPayment === 'string') {
      try { paymentSettings = JSON.parse(rawPayment); } catch (e) {}
    } else if (rawPayment && typeof rawPayment === 'object') {
      paymentSettings = { ...rawPayment };
    }

    if (typeof brandingPayment === 'string') {
      try { paymentSettings = { ...paymentSettings, ...JSON.parse(brandingPayment) }; } catch (e) {}
    } else if (brandingPayment && typeof brandingPayment === 'object') {
      paymentSettings = { ...paymentSettings, ...brandingPayment };
    }

    // 1. Payoneer Integration
    if (paymentMethod === 'payoneer' && paymentSettings.payoneer_enabled) {
      const { payoneer_username, payoneer_password, payoneer_store_code, payoneer_sandbox } = paymentSettings;
      
      if (payoneer_username && payoneer_password && payoneer_store_code) {
        const baseUrl = payoneer_sandbox ? 'https://api.sandbox.checkout.payoneer.com' : 'https://api.checkout.payoneer.com';
        const auth = Buffer.from(`${payoneer_username}:${payoneer_password}`).toString('base64');
        
        const listRequest = {
          transactionId: `SALE-${saleId}-${Date.now()}`,
          country: "TR", 
          division: payoneer_store_code,
          integration: "HOSTED_CHECKOUT",
          operation: "CHARGE",
          payment: {
            amount: effectiveTotal,
            currency: effectiveCurrency,
            reference: `Order #${saleId}`
          },
          style: {
            language: "en_US"
          },
          callback: {
            returnUrl: `${req.headers.origin}/checkout/success?saleId=${saleId}`,
            cancelUrl: `${req.headers.origin}/checkout/cancel?saleId=${saleId}`,
            notificationUrl: `${req.headers.origin}/api/public/webhooks/payoneer`
          }
        };

        try {
          const response = await fetch(`${baseUrl}/api/lists`, {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${auth}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(listRequest)
          });

          const result = await response.json();
          if (result.links && result.links.redirect) {
            await client.query("COMMIT");
            return res.json({ 
              success: true, 
              saleId, 
              redirectUrl: result.links.redirect,
              paymentProvider: 'payoneer',
              payableTotal: effectiveTotal,
              payableCurrency: effectiveCurrency
            });
          }
        } catch (payoneerErr) {
          console.error("Payoneer Fetch Error:", payoneerErr);
        }
      }
    }

    // 2. Iyzico Integration (supports credit_card and iyzico)
    const isIyzico = paymentMethod === 'iyzico' || paymentMethod === 'credit_card';
    if (isIyzico) {
      await client.query("COMMIT");
      return res.json({ 
        success: true, 
        saleId, 
        paymentProvider: 'iyzico',
        initializeUrl: '/api/payment/initialize',
        payableTotal: effectiveTotal,
        payableCurrency: effectiveCurrency,
        originalTotal: rawBaseTotal,
        originalCurrency: baseCurrency,
        appliedDisplayRate: webConversion.activeDisplayRate,
        quoteLeftCode: webConversion.quoteLeftCode,
        quoteRightCode: webConversion.quoteRightCode,
        ...(issuedAuthToken && issuedCustomerObj ? { authToken: issuedAuthToken, customer: issuedCustomerObj } : {})
      });
    }

    // 3. PayPal Integration
    if (paymentMethod === 'paypal' && paymentSettings.paypal_enabled) {
      const { paypal_client_id, paypal_secret, paypal_sandbox } = paymentSettings;
      if (paypal_client_id && paypal_secret) {
        try {
          const accessToken = await getPayPalAccessToken(paypal_client_id, paypal_secret, paypal_sandbox);
          const baseUrl = paypal_sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
          
          const paypalRequest = {
            intent: "CAPTURE",
            purchase_units: [{
              reference_id: saleId.toString(),
              amount: {
                currency_code: effectiveCurrency,
                value: effectiveTotal.toString()
              }
            }],
            application_context: {
              return_url: `${req.headers.origin}/checkout/success?saleId=${saleId}`,
              cancel_url: `${req.headers.origin}/checkout/cancel?saleId=${saleId}`
            }
          };

          const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(paypalRequest)
          });

          const result = await response.json();
          const approveLink = result.links?.find((l: any) => l.rel === 'approve');
          
          if (approveLink) {
            await client.query("COMMIT");
            return res.json({ 
              success: true, 
              saleId, 
              redirectUrl: approveLink.href,
              paymentProvider: 'paypal',
              payableTotal: effectiveTotal,
              payableCurrency: effectiveCurrency
            });
          }
        } catch (paypalErr) {
          console.error("PayPal Fetch Error:", paypalErr);
        }
      }
    }

    if (isDeferredGateway) {
      await client.query("UPDATE sales SET status = 'payment_failed', notes = COALESCE(notes, '') || ' | [Ödeme sağlayıcısı başlatılamadı]' WHERE id = $1", [saleId]);
      await client.query("COMMIT");
      return res.status(400).json({ error: "Seçilen online ödeme sağlayıcısı şu anda başlatılamadı. Lütfen mağaza ödeme ayarlarını kontrol edin veya başka bir yöntem seçin." });
    }

    // Non-deferred order (Bank Transfer, COD, Store Reservation): execute unified cari, single stock deduction & WEB- invoice
    const autoRes = await processSaleAutomation(client, Number(saleId), Number(storeId), {
      paymentMethodOverride: paymentMethod,
      variantSelections
    });
    finalCompanyId = autoRes?.companyId || finalCompanyId;

    // If bank transfer was auto-completed on receipt upload, immediately sync bank treasury in the paid currency and close cari debt in paid currency
    if (isBankOrder && initialSaleStatus === 'completed' && effectiveTotal > 0) {
      try {
        await syncBankTransferSaleTreasury(client, {
          storeId: Number(storeId),
          saleId: Number(saleId),
          amount: effectiveTotal,
          currency: effectiveCurrency,
          customerName: fullNameVal,
          companyId: finalCompanyId || null,
          bankAccountId: resolvedBankId,
          bankAccountName: resolvedBankName,
        });
        await client.query(
          "UPDATE sales SET bank_transfer_confirmed_at = CURRENT_TIMESTAMP, payment_receipt_status = 'verified' WHERE id = $1",
          [saleId]
        );
        if (finalCompanyId) {
          const existingCreditCheck = await client.query(
            "SELECT id FROM current_account_transactions WHERE store_id = $1 AND type = 'credit' AND (sale_id = $2 OR sales_invoice_id = $3) LIMIT 1",
            [storeId, saleId, autoRes?.invoiceId || -1]
          );
          if (existingCreditCheck.rows.length === 0) {
            const crossRateVal = isCurrencyConverted && rawBaseTotal > 0 ? Number((effectiveTotal / rawBaseTotal).toFixed(6)) : 1;
            await client.query(
              `INSERT INTO current_account_transactions (
                store_id, company_id, sale_id, sales_invoice_id, type, amount, currency, exchange_rate,
                cross_currency, cross_amount, cross_rate, description, payment_method, transaction_date
              ) VALUES ($1, $2, $3, $4, 'credit', $5, $6, $7, $8, $9, $10, $11, 'bank_transfer', CURRENT_TIMESTAMP)`,
              [
                storeId,
                finalCompanyId,
                saleId,
                autoRes?.invoiceId || null,
                effectiveTotal,
                effectiveCurrency,
                crossRateVal,
                isCurrencyConverted ? baseCurrency : null,
                isCurrencyConverted ? rawBaseTotal : null,
                isCurrencyConverted ? crossRateVal : null,
                `Havale / EFT Tahsilatı: ${autoRes?.invoiceNumber || `#${saleId}`}${resolvedBankName ? ` (${resolvedBankName})` : ''}`,
              ]
            );
          }
        }
      } catch (treasuryErr) {
        console.error("Auto-completed bank transfer treasury sync warning:", treasuryErr);
      }
    }

    await client.query("COMMIT");
    res.json({
      success: true,
      saleId,
      orderStatus: initialSaleStatus,
      receiptStatus: initialReceiptStatus,
      bankTransferApprovalMode: bankApprovalMode,
      payableTotal: effectiveTotal,
      payableCurrency: effectiveCurrency,
      originalTotal: rawBaseTotal,
      originalCurrency: baseCurrency,
      appliedDisplayRate: webConversion.activeDisplayRate,
      quoteLeftCode: webConversion.quoteLeftCode,
      quoteRightCode: webConversion.quoteRightCode,
      ...(issuedAuthToken && issuedCustomerObj ? { authToken: issuedAuthToken, customer: issuedCustomerObj } : {})
    });
  } catch (e: any) {
    await client.query("ROLLBACK");
    console.error("POST /api/public/sales error:", e);
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Public: Upload payment receipt (dekont) for an existing Bank Transfer order
router.post("/sales/:id/receipt", async (req, res) => {
  try {
    await ensureTreasurySchema(pool);
    const saleId = Number(req.params.id);
    const { storeId, customerPhone, customerEmail, paymentReceiptData, paymentReceiptName, selectedBankAccountId } = req.body || {};

    if (!Number.isFinite(saleId) || saleId <= 0 || !storeId) {
      return res.status(400).json({ error: "Geçersiz sipariş bilgisi." });
    }

    let validatedReceipt: { dataUrl: string; fileName: string } | null = null;
    try {
      validatedReceipt = validatePaymentReceiptUpload(paymentReceiptData, paymentReceiptName);
    } catch (rcptErr: any) {
      return res.status(400).json({ error: rcptErr.message });
    }
    if (!validatedReceipt) {
      return res.status(400).json({ error: "Lütfen geçerli bir dekont dosyası (JPG, PNG, WEBP veya PDF) seçiniz." });
    }

    const saleRes = await pool.query(
      `SELECT id, store_id, payment_method, status, customer_phone, notes
       FROM sales WHERE id = $1 AND store_id = $2 LIMIT 1`,
      [saleId, Number(storeId)]
    );
    if (saleRes.rows.length === 0) {
      return res.status(404).json({ error: "Sipariş bulunamadı." });
    }
    const sale = saleRes.rows[0];
    if (['payment_failed', 'cancelled'].includes(String(sale.status || '').toLowerCase())) {
      return res.status(400).json({ error: "Ödemesi gerçekleşmemiş veya iptal edilmiş bir sipariş kodu tekrar kullanılamaz. Lütfen sepetinizden yeni sipariş oluşturunuz." });
    }
    if (String(sale.payment_method || '').toLowerCase() !== 'bank_transfer') {
      return res.status(400).json({ error: "Dekont yükleme yalnızca banka havalesi siparişleri için geçerlidir." });
    }

    // Verify customer ownership via phone digits or email before accepting receipt upload
    const providedPhoneDigits = String(customerPhone || "").replace(/\D/g, "").slice(-7);
    const providedEmail = String(customerEmail || "").trim().toLowerCase();
    const salePhoneDigits = String(sale.customer_phone || "").replace(/\D/g, "");
    const saleNotesLower = String(sale.notes || "").toLowerCase();
    const phoneMatch = providedPhoneDigits.length >= 7 && (salePhoneDigits.includes(providedPhoneDigits) || saleNotesLower.replace(/\D/g, "").includes(providedPhoneDigits));
    const emailMatch = providedEmail.includes("@") && saleNotesLower.includes(providedEmail);

    if (!phoneMatch && !emailMatch) {
      return res.status(403).json({ error: "Sipariş doğrulaması başarısız. Lütfen siparişte kullandığınız telefon veya e-posta bilgisini doğrulayın." });
    }

    // Check store approval mode
    const stRes = await pool.query("SELECT payment_settings, branding FROM stores WHERE id = $1", [Number(storeId)]);
    let ps: any = {};
    try {
      const r1 = typeof stRes.rows[0]?.payment_settings === 'string' ? JSON.parse(stRes.rows[0].payment_settings) : (stRes.rows[0]?.payment_settings || {});
      const r2 = typeof stRes.rows[0]?.branding?.payment_settings === 'string' ? JSON.parse(stRes.rows[0].branding.payment_settings) : (stRes.rows[0]?.branding?.payment_settings || {});
      ps = { ...r1, ...r2 };
    } catch {}

    const approvalMode = ps.bank_transfer_approval_mode === 'auto_complete_on_receipt' ? 'auto_complete_on_receipt' : 'operator_approval';
    const nextStatus = approvalMode === 'auto_complete_on_receipt' ? 'completed' : (sale.status === 'checkout_initiated' ? 'pending' : sale.status);

    let resolvedBankId: number | null = null;
    let resolvedBankName: string | null = null;
    if (selectedBankAccountId && Number.isFinite(Number(selectedBankAccountId))) {
      const bRes = await pool.query(
        `SELECT id, account_name, bank_name FROM store_financial_accounts
         WHERE id = $1 AND store_id = $2 AND LOWER(COALESCE(account_type, '')) = 'bank' LIMIT 1`,
        [Number(selectedBankAccountId), Number(storeId)]
      );
      if (bRes.rows.length > 0) {
        resolvedBankId = Number(bRes.rows[0].id);
        resolvedBankName = bRes.rows[0].account_name || bRes.rows[0].bank_name || null;
      }
    }

    await pool.query(
      `UPDATE sales
       SET payment_receipt_url = $1,
           payment_receipt_name = $2,
           payment_receipt_status = 'uploaded',
           payment_receipt_uploaded_at = CURRENT_TIMESTAMP,
           status = $3,
           selected_bank_account_id = COALESCE($4, selected_bank_account_id),
           selected_bank_account_name = COALESCE($5, selected_bank_account_name)
       WHERE id = $6 AND store_id = $7`,
      [validatedReceipt.dataUrl, validatedReceipt.fileName, nextStatus, resolvedBankId, resolvedBankName, saleId, Number(storeId)]
    );

    return res.json({
      success: true,
      saleId,
      orderStatus: nextStatus,
      receiptStatus: 'uploaded',
      bankTransferApprovalMode: approvalMode
    });
  } catch (err: any) {
    console.error("POST /api/public/sales/:id/receipt error:", err);
    return res.status(500).json({ error: err.message || "Dekont yüklenirken bir hata oluştu." });
  }
});

// Public: Registration Request
router.post("/register-request", async (req, res) => {
  const { 
    storeName, username, password, companyTitle, 
    address, phone, country, language, currency, plan, 
    uploadMethod, excelData, mapping, storeType 
  } = req.body;
  
  try {
    await pool.query(
      `INSERT INTO registration_requests 
      (store_name, username, password, company_title, address, phone, country, language, currency, plan, upload_method, excel_data, mapping, store_type) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [storeName, username, password, companyTitle, address, phone, country || 'TR', language, currency, plan, uploadMethod, JSON.stringify(excelData || []), JSON.stringify(mapping || {}), storeType || 'product']
    );
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Public Sales Status
router.post("/sales/:id/abandon", async (req, res) => {
  const numericSaleId = Number(req.params.id);
  if (!Number.isFinite(numericSaleId) || numericSaleId <= 0) {
    return res.status(400).json({ error: "Geçersiz sipariş numarası." });
  }
  try {
    const reason = String(req.body?.reason || "Ödeme tamamlanmadan sepete dönüldü").slice(0, 200);
    await pool.query(
      `UPDATE sales
       SET status = 'payment_failed',
           notes = COALESCE(notes, '') || $1
       WHERE id = $2
         AND status = 'checkout_initiated'`,
      [` | [Sepet Ödemesi Gerçekleşmedi: ${reason}]`, numericSaleId]
    );
    return res.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/public/sales/:id/abandon error:", err?.message || err);
    return res.status(500).json({ error: "Sipariş durumu güncellenemedi." });
  }
});

router.get("/sales/:id/status", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT s.id, s.store_id, s.status, s.total_amount, s.currency, s.customer_name, s.customer_phone, s.customer_address, s.notes, s.payment_method, s.created_at,
              st.name as store_name, st.slug as store_slug, st.custom_domain
       FROM sales s
       LEFT JOIN stores st ON s.store_id = st.id
       WHERE s.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Sale not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  }
});

// Public Quotation View

router.get("/schema-check", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='current_account_transactions'
    `);
    res.json(result.rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Iyzico Webhook / Callback
router.post("/webhooks/iyzico", async (req, res) => {
  const { token } = req.body;
  const { saleId } = req.query;

  if (!token || !saleId) {
    return res.status(400).send("Missing token or saleId");
  }

  try {
    const numericSaleId = Number(saleId);
    // We need to retrieve the store's iyzico settings to verify the token
    const saleRes = await pool.query("SELECT store_id FROM sales WHERE id = $1", [numericSaleId]);
    if (saleRes.rows.length === 0) return res.status(404).send("Sale not found");
    
    const storeId = saleRes.rows[0].store_id;
    const storeRes = await pool.query("SELECT payment_settings FROM stores WHERE id = $1", [storeId]);
    let settings = storeRes.rows[0].payment_settings;
    if (typeof settings === 'string') {
      try {
        settings = JSON.parse(settings);
      } catch (e) {
        settings = {};
      }
    }

    const baseUrl = settings.iyzico_sandbox ? 'https://sandbox-api.iyzipay.com' : 'https://api.iyzipay.com';
    const randomString = Date.now().toString();
    
    const retrieveRequest = { locale: "tr", conversationId: numericSaleId.toString(), token };
    const signature = generateIyzicoSignature(settings.iyzico_api_key, settings.iyzico_secret_key, randomString, retrieveRequest);

    const response = await fetch(`${baseUrl}/payment/iyzipay/checkoutform/auth/retrieve`, {
      method: 'POST',
      headers: {
        'Authorization': `IYZIPAY ${Buffer.from(`${settings.iyzico_api_key}:${signature}`).toString('base64')}`,
        'x-iyzipay-rnd': randomString,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(retrieveRequest)
    });

    const result = await response.json();
    
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers.host;
    const baseUrlForRedirect = `${protocol}://${host}`;

    const payStatus = String(result.paymentStatus || '').toUpperCase();
    const fraudOk = Number(result.fraudStatus ?? 1) !== -1;

    if (result.status === 'success' && payStatus === 'SUCCESS' && fraudOk) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const updRes = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'iyzico' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING id",
          [numericSaleId]
        );
        if (updRes.rows.length > 0) {
          // --- AUTOMATION: Cari, Stock Deduction and WEB- Invoice Creation ---
          await processSaleAutomation(client, numericSaleId, storeId, { paymentMethodOverride: 'iyzico' });
        }
        await client.query("COMMIT");
      } catch (automationError) {
        await client.query("ROLLBACK");
        console.error("Iyzico Webhook Automation Error:", automationError);
      } finally {
        client.release();
      }

      // Redirect back to success page
      res.redirect(`${baseUrlForRedirect}/checkout/success?saleId=${numericSaleId}`);
    } else {
      const errorMsg = result.errorMessage || `Ödeme tamamlanmadı (${result.paymentStatus || result.status || 'FAIL'})`;
      await pool.query(
        "UPDATE sales SET status = 'payment_failed', notes = COALESCE(notes, '') || '\n[Ödeme Başarısız]: ' || $1 WHERE id = $2",
        [errorMsg, numericSaleId]
      );
      res.redirect(`${baseUrlForRedirect}/checkout/cancel?saleId=${numericSaleId}`);
    }
  } catch (e: any) {
    console.error("Iyzico Callback Error:", e.message);
    res.status(500).send(e.message);
  }
});

// Payoneer Webhook
router.post("/webhooks/payoneer", async (req, res) => {
  console.log("Payoneer Webhook Received:", JSON.stringify(req.body, null, 2));
  const { transactionId, status, result } = req.body;

  if (!transactionId) {
    return res.status(400).json({ error: "Missing transactionId" });
  }

  // transactionId format: SALE-{saleId}-{timestamp}
  const parts = transactionId.split("-");
  const saleId = Number(parts[1]);

  if (!Number.isFinite(saleId) || saleId <= 0) {
    return res.status(400).json({ error: "Invalid transactionId format" });
  }

  try {
    if (result && result.code === '00000') {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const saleUpd = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'payoneer' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING store_id",
          [saleId]
        );
        if (saleUpd.rows.length > 0) {
          await processSaleAutomation(client, saleId, Number(saleUpd.rows[0].store_id), { paymentMethodOverride: 'payoneer' });
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    } else if (status === 'FAILED') {
      await pool.query("UPDATE sales SET status = 'payment_failed' WHERE id = $1", [saleId]);
    }

    res.json({ success: true });
  } catch (e: any) {
    console.error("Webhook Error:", e.message);
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// PayPal Capture
router.post("/paypal/capture", async (req, res) => {
  const { orderId, saleId } = req.body;

  if (!orderId || !saleId) {
    return res.status(400).json({ error: "Missing orderId or saleId" });
  }

  try {
    const saleRes = await pool.query("SELECT store_id FROM sales WHERE id = $1", [saleId]);
    if (saleRes.rows.length === 0) return res.status(404).json({ error: "Sale not found" });
    
    const storeId = Number(saleRes.rows[0].store_id);
    const storeRes = await pool.query("SELECT payment_settings FROM stores WHERE id = $1", [storeId]);
    const settings = storeRes.rows[0].payment_settings || {};

    const accessToken = await getPayPalAccessToken(settings.paypal_client_id, settings.paypal_secret, settings.paypal_sandbox);
    const baseUrl = settings.paypal_sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

    const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const result = await response.json();
    if (result.status === 'COMPLETED') {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const capUpd = await client.query(
          "UPDATE sales SET status = 'processing', payment_method = 'paypal' WHERE id = $1 AND status IN ('checkout_initiated', 'pending') RETURNING id",
          [Number(saleId)]
        );
        if (capUpd.rows.length > 0) {
          await processSaleAutomation(client, Number(saleId), storeId, { paymentMethodOverride: 'paypal' });
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      res.json({ success: true });
    } else {
      await pool.query("UPDATE sales SET status = 'payment_failed' WHERE id = $1 AND status = 'checkout_initiated'", [saleId]);
      res.status(400).json({ error: "Payment not completed", details: result });
    }
  } catch (e: any) {
    console.error("PayPal Capture Error:", e.message);
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});



// Public POS Sale (e.g. from Digital Menu)
router.post("/pos/sale", async (req: any, res) => {
  const storeId = req.query.storeId || req.body.storeId;
  if (!storeId) return res.status(400).json({ error: "Store ID is required" });
  
  const { items, total, paymentMethod, customerName, notes, currency, exchangeRate, status, tableNumber, waiterName, waiterId, orderSource } = req.body;
  const saleStatus = status || 'pending';
  const waiterBadge = waiterName ? ` [Garson: ${waiterName}]` : '';
  const resolvedCustomerName = customerName || (tableNumber ? `${tableNumber}` : 'Masa Siparişi');
  const finalNotes = (tableNumber ? `${tableNumber}` : 'Sipariş') + (orderSource === 'Garson Terminali' ? ' (Garson Terminali)' : ' (Dijital Menü)') + waiterBadge + (notes ? ` | ${notes}` : '');
  
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    // Resolve restaurant table ID from tableNumber
    let resolvedTableId = null;
    if (tableNumber) {
      console.log(`Resolving table ${tableNumber} for store ${storeId}`);
      const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
      const tableRes = await client.query(
        "SELECT id FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
        [storeId, tableNumber.toString(), cleanNum]
      );
      if (tableRes.rows.length > 0) {
        resolvedTableId = tableRes.rows[0].id;
        console.log(`Resolved table ${tableNumber} to ID ${resolvedTableId}`);
      } else {
        console.log(`Could not resolve table ${tableNumber}`);
      }
    }

    // Check if there is an existing pending sale for this table
    let existingSaleId = null;
    let existingTotal = 0;
    
    if (saleStatus === 'pending') {
      let existingSaleRes = { rows: [] as any[] };
      if (resolvedTableId) {
        existingSaleRes = await client.query(
          "SELECT id, total_amount FROM sales WHERE store_id = $1 AND restaurant_table_id = $2 AND status = 'pending' ORDER BY created_at DESC LIMIT 1",
          [storeId, resolvedTableId]
        );
      } else if (tableNumber) {
        const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
        existingSaleRes = await client.query(
          "SELECT id, total_amount FROM sales WHERE store_id = $1 AND status = 'pending' AND (customer_name = $2 OR customer_name = $3 OR customer_name = $4) ORDER BY created_at DESC LIMIT 1",
          [storeId, `Masa ${cleanNum}`, cleanNum, tableNumber.toString()]
        );
      }
      
      if (existingSaleRes.rows.length > 0) {
        existingSaleId = existingSaleRes.rows[0].id;
        existingTotal = Number(existingSaleRes.rows[0].total_amount);
      }
    }

    let saleId = existingSaleId;

    if (existingSaleId) {
      // Append to existing pending sale
      const newTotal = existingTotal + Number(total || 0);
      console.log(`Updating existing sale ${existingSaleId} with new total ${newTotal}`);
      await client.query(
        "UPDATE sales SET total_amount = $1, notes = COALESCE(notes, '') || '\n' || $2 WHERE id = $3",
        [newTotal, `Ek Sipariş: ${finalNotes}`, existingSaleId]
      );
    } else {
      // Create new pending sale
      console.log(`Creating new sale for table ${tableNumber}`);
      const saleRes = await client.query(
        "INSERT INTO sales (store_id, total_amount, currency, exchange_rate, status, customer_name, payment_method, notes, restaurant_table_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id",
        [storeId, total || 0, currency || 'TRY', exchangeRate || 1, saleStatus, resolvedCustomerName, paymentMethod || 'cash', finalNotes, resolvedTableId]
      );
      saleId = saleRes.rows[0].id;

      // Update table status to occupied in database if pending
      if (saleStatus === 'pending') {
        try {
          if (resolvedTableId) {
            await client.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2", [resolvedTableId, storeId]);
          } else if (tableNumber) {
            const cleanNum = tableNumber.toString().replace(/Masa/gi, '').trim();
            await client.query(
              "UPDATE restaurant_tables SET status = 'occupied' WHERE store_id = $1 AND (table_number = $2 OR table_number = $3)",
              [storeId, tableNumber.toString(), cleanNum]
            );
          }
        } catch (e) {
          console.error("Could not update table status:", e);
        }
      }
    }

    const ticketItems: HorecaTicketItem[] = [];
    for (const item of items) {
      let itemName = item.name;
      if (!itemName && item.productId) {
         const pRes = await client.query("SELECT name FROM products WHERE id = $1", [item.productId]);
         if (pRes.rows.length > 0) {
            itemName = pRes.rows[0].name;
         }
      }
      if (!itemName) itemName = 'Ürün';

      const itemTotal = Number(item.quantity) * Number(item.price);
      await client.query(
        "INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price) VALUES ($1, $2, $3, $4, $5, $6)",
        [saleId, item.productId || null, itemName, item.quantity, item.price, itemTotal]
      );
      ticketItems.push({
        productId: item.productId ? Number(item.productId) : null,
        name: itemName,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.price) || 0,
        note: item.note || "",
        category: item.category || ""
      });
    }
    
    await client.query("COMMIT");

    if (ticketItems.length > 0) {
      const isWaiterOrder = orderSource === "Garson Terminali" || Boolean(waiterName) || Boolean(waiterId);
      dispatchHorecaOrderTickets({
        storeId: Number(storeId),
        saleId: Number(saleId),
        tableLabel: tableNumber ? String(tableNumber) : resolvedCustomerName,
        source: isWaiterOrder ? "waiter" : "qr_menu",
        ticketType: existingSaleId ? "ADDITION" : "NEW_ORDER",
        waiterName: waiterName ? String(waiterName) : "",
        orderNote: notes ? String(notes) : "",
        items: ticketItems
      }).catch(err => console.error("[HorecaPrinter Public POS Dispatch Error]:", err?.message || err));
    }

    res.json({ success: true, saleId });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Public POS Sale Error:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});


// Public POST: Guest Order & Cargo Tracking ("Siparişim Nerede?")
router.post("/orders/track", async (req: any, res) => {
  try {
    const { storeId, orderNumber, contact } = req.body || {};
    const rawOrder = String(orderNumber || "").trim().replace(/^#/, "");
    const rawContact = String(contact || "").trim();

    if (!rawOrder || !rawContact) {
      return res.status(400).json({ error: "Lütfen Sipariş Numarası ve Telefon / E-Posta bilginizi giriniz." });
    }

    const numericId = /^\d+$/.test(rawOrder) ? parseInt(rawOrder, 10) : -1;
    const cleanPhoneDigits = rawContact.replace(/\D/g, "").slice(-7);
    const cleanEmail = rawContact.toLowerCase();

    const queryParams: any[] = [];
    let storeFilter = "";
    if (storeId && !isNaN(Number(storeId))) {
      queryParams.push(Number(storeId));
      storeFilter = `AND s.store_id = $${queryParams.length}`;
    }

    queryParams.push(numericId);
    const idParamIdx = queryParams.length;
    queryParams.push(`%${rawOrder}%`);
    const strParamIdx = queryParams.length;

    const salesRes = await pool.query(
      `SELECT s.*
       FROM sales s
       WHERE (s.id = $${idParamIdx} OR COALESCE(s.notes, '') ILIKE $${strParamIdx})
       ${storeFilter}
       ORDER BY s.created_at DESC
       LIMIT 10`,
      queryParams
    );

    const matchedSale = salesRes.rows.find((row: any) => {
      const rowPhone = String(row.customer_phone || "").replace(/\D/g, "");
      const rowEmail = String(row.customer_email || "").trim().toLowerCase();
      const rowNotes = String(row.notes || "").toLowerCase();
      const rowName = String(row.customer_name || "").trim().toLowerCase();
      if (cleanPhoneDigits.length >= 7 && (rowPhone.includes(cleanPhoneDigits) || rowNotes.replace(/\D/g, "").includes(cleanPhoneDigits))) return true;
      if (cleanEmail.includes("@") && (rowEmail === cleanEmail || rowNotes.includes(cleanEmail))) return true;
      if (rowName && cleanEmail.length >= 3 && rowName.includes(cleanEmail)) return true;
      return false;
    });

    if (!matchedSale) {
      return res.status(404).json({
        error: "Girdiğiniz sipariş numarası ve iletişim bilgisiyle eşleşen bir sipariş bulunamadı."
      });
    }

    let orderItems: any[] = [];
    if (Array.isArray(matchedSale.items)) {
      orderItems = matchedSale.items;
    } else if (typeof matchedSale.items === "string") {
      try { orderItems = JSON.parse(matchedSale.items); } catch { orderItems = []; }
    }

    if (orderItems.length === 0) {
      const itemsRes = await pool.query(
        `SELECT si.product_id, si.quantity, si.price, COALESCE(p.name, 'Ürün #' || si.product_id::text) AS name
         FROM sale_items si
         LEFT JOIN products p ON p.id = si.product_id
         WHERE si.sale_id = $1`,
        [matchedSale.id]
      ).catch(() => ({ rows: [] as any[] }));
      orderItems = itemsRes.rows;
    }

    // Parse optional city/district from columns or notes ("E-posta: ... | İl: ... | Ülke: ...")
    let extractedCity = matchedSale.customer_city || "";
    if (!extractedCity && matchedSale.notes) {
      const cityMatch = String(matchedSale.notes).match(/İl:\s*([^|]+)/i);
      if (cityMatch && cityMatch[1]) extractedCity = cityMatch[1].trim();
    }
    const resolvedCarrier = String(matchedSale.shipping_carrier || matchedSale.shipping_company || "").trim();

    return res.json({
      success: true,
      order: {
        id: matchedSale.id,
        orderNumber: matchedSale.invoice_no || `#${matchedSale.id}`,
        status: matchedSale.status || "pending",
        paymentMethod: matchedSale.payment_method || "credit_card",
        totalAmount: Number(matchedSale.total_amount) || 0,
        currency: matchedSale.currency || "TRY",
        customerName: matchedSale.customer_name || "",
        customerCity: extractedCity,
        customerDistrict: matchedSale.customer_district || "",
        customerAddress: matchedSale.customer_address || "",
        shippingCompany: resolvedCarrier,
        shippingCarrier: resolvedCarrier,
        trackingNumber: String(matchedSale.tracking_number || "").trim(),
        cancellationReason: String(matchedSale.cancellation_reason || matchedSale.cancel_reason || "").trim(),
        paymentReceiptStatus: matchedSale.payment_receipt_status || null,
        selectedBankAccountName: matchedSale.selected_bank_account_name || null,
        items: orderItems,
        createdAt: matchedSale.created_at,
        updatedAt: matchedSale.updated_at || matchedSale.created_at,
      }
    });
  } catch (err: any) {
    console.error("Error in POST /api/public/orders/track:", err);
    return res.status(500).json({ error: "Sipariş sorgulanırken bir hata oluştu." });
  }
});

// Public POST: Back-in-Stock & Price Drop Alert Subscription ("Gelince / Fiyat Düşünce Haber Ver")
router.post("/stock-alerts", async (req: any, res) => {
  try {
    await ensureStorefrontGlobalTables();
    const {
      storeId,
      productId,
      productName,
      referenceNo,
      alertType,
      channel,
      customerName,
      customerEmail,
      customerPhone,
      currentPrice,
      targetPrice,
      currency
    } = req.body || {};

    const numericStoreId = Number(storeId);
    const cleanProductId = String(productId || "").trim().slice(0, 120);
    if (!Number.isInteger(numericStoreId) || numericStoreId <= 0 || !cleanProductId) {
      return res.status(400).json({ error: "Geçersiz mağaza veya ilan bilgisi." });
    }

    // Determine store sector server-side for strict isolation
    const storeRes = await pool.query(
      "SELECT store_type, branding FROM stores WHERE id = $1 LIMIT 1",
      [numericStoreId]
    );
    const storeRow = storeRes.rows[0];
    if (!storeRow) {
      return res.status(404).json({ error: "Mağaza bulunamadı." });
    }
    const rawSector = String(
      storeRow.store_type ||
      storeRow.branding?.store_type ||
      storeRow.branding?.page_layout_settings?.sector ||
      ""
    ).toLowerCase();
    const isPortfolio =
      ["real_estate", "motor_vehicle", "automotive", "auto", "autolp", "auto_gallery", "portfolio"].includes(rawSector) ||
      cleanProductId.startsWith("re_") ||
      cleanProductId.startsWith("v_");

    const cleanName = String(customerName || "").trim().slice(0, 200);
    const cleanPhone = String(customerPhone || "").trim().slice(0, 60);
    const cleanEmail = String(customerEmail || "").trim().slice(0, 200);
    const phoneDigits = cleanPhone.replace(/\D/g, "");
    const resolvedAlertType = isPortfolio || alertType === "price_drop" ? "price_drop" : "back_in_stock";
    const resolvedChannel = isPortfolio || channel === "whatsapp" ? "whatsapp" : (cleanPhone && !cleanEmail ? "whatsapp" : "web");

    if (isPortfolio || resolvedChannel === "whatsapp") {
      if (cleanName.length < 2) {
        return res.status(400).json({ error: "Lütfen adınızı ve soyadınızı giriniz." });
      }
      if (phoneDigits.length < 7) {
        return res.status(400).json({ error: "Lütfen geçerli bir WhatsApp / telefon numarası giriniz." });
      }
    } else if (!cleanEmail && phoneDigits.length < 7) {
      return res.status(400).json({ error: "Lütfen e-posta veya telefon numaranızı giriniz." });
    }

    // Prevent duplicate pending alerts for the same listing & phone
    if (phoneDigits.length >= 7) {
      const existingRes = await pool.query(
        `SELECT * FROM store_product_alerts
         WHERE store_id = $1
           AND product_id = $2
           AND alert_type = $3
           AND status = 'pending'
           AND regexp_replace(COALESCE(customer_phone, ''), '\\D', '', 'g') = $4
         LIMIT 1`,
        [numericStoreId, cleanProductId, resolvedAlertType, phoneDigits]
      );
      if (existingRes.rows[0]) {
        const updated = await pool.query(
          `UPDATE store_product_alerts
           SET customer_name = COALESCE(NULLIF($1, ''), customer_name),
               current_price = CASE WHEN $2 > 0 THEN $2 ELSE current_price END,
               currency = COALESCE(NULLIF($3, ''), currency),
               reference_no = COALESCE(NULLIF($4, ''), reference_no),
               channel = $5
           WHERE id = $6
           RETURNING *`,
          [
            cleanName,
            Number(currentPrice) || 0,
            String(currency || "TRY").slice(0, 16),
            String(referenceNo || "").trim().slice(0, 80),
            resolvedChannel,
            existingRes.rows[0].id
          ]
        );
        return res.json({
          success: true,
          alert: updated.rows[0],
          message: isPortfolio || resolvedChannel === "whatsapp"
            ? "WhatsApp fiyat düşüş alarmınız zaten aktiftir; bilgileriniz güncellendi."
            : "Fiyat alarmınız güncellendi."
        });
      }
    }

    const insertRes = await pool.query(
      `INSERT INTO store_product_alerts
        (store_id, product_id, product_name, reference_no, alert_type, channel, customer_name, customer_email, customer_phone, current_price, target_price, currency, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
       RETURNING *`,
      [
        numericStoreId,
        cleanProductId,
        String(productName || "").trim().slice(0, 300),
        String(referenceNo || "").trim().slice(0, 80),
        resolvedAlertType,
        resolvedChannel,
        cleanName,
        isPortfolio ? "" : cleanEmail,
        cleanPhone,
        Number(currentPrice) || 0,
        Number(targetPrice) || 0,
        String(currency || "TRY").slice(0, 16)
      ]
    );

    return res.json({
      success: true,
      alert: insertRes.rows[0],
      message: isPortfolio || resolvedChannel === "whatsapp"
        ? "Talebiniz alındı! Bu portföyün fiyatı düştüğünde WhatsApp üzerinden size bilgi vereceğiz."
        : resolvedAlertType === "price_drop"
        ? "Fiyat alarmınız kaydedildi! Fiyat düştüğünde size haber vereceğiz."
        : "Stok bildirim talebiniz alındı! Ürün stoğa girdiğinde size haber vereceğiz."
    });
  } catch (err: any) {
    console.error("Error in POST /api/public/stock-alerts:", err);
    return res.status(500).json({ error: "Talep kaydedilirken hata oluştu." });
  }
});


export default router;
