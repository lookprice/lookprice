import pkg from 'pg';
const { Pool } = pkg;
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

class ResilientPool {
  private pgPool: any = null;
  private pglite: any = null;
  private isEmbedded: boolean = false;

  constructor() {
    const dbUrl = process.env.DATABASE_URL || "";
    if (!dbUrl) {
      this.isEmbedded = true;
      console.log("[ResilientPool] Embedded PostgreSQL (PGlite) active with persistent disk storage.");
    } else {
      try {
        const isSsl = dbUrl.includes("supabase.com") || dbUrl.includes("sslmode=require") || process.env.NODE_ENV === "production";
        const poolMax = Math.max(10, Number(process.env.DB_POOL_MAX || 25));
        this.pgPool = new Pool({
          connectionString: dbUrl,
          ssl: isSsl ? { rejectUnauthorized: false } : false,
          max: poolMax,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
          statement_timeout: 30000,
        });
        this.pgPool.on('error', (err: any) => {
          console.warn('[ResilientPool] PG Pool idle socket notice (pool auto-manages):', err?.message || err);
        });
        console.log("[ResilientPool] PostgreSQL pool initialized for remote database (Supabase).");
      } catch (e) {
        console.error("[ResilientPool] Failed to initialize PG pool:", e);
        this.isEmbedded = true;
      }
    }
  }

  private async getPgLiteInstance(): Promise<any> {
    if (!this.pglite) {
      const dataDir = path.join(process.cwd(), "data", "postgres_embedded");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      this.pglite = new PGlite(dataDir);
    }
    return this.pglite;
  }

  async exec(text: string): Promise<any> {
    if (!this.isEmbedded && this.pgPool) {
      try {
        return await this.pgPool.query(text);
      } catch (err: any) {
        const msg = String(err?.message || "");
        if (msg.includes("Connection terminated") || msg.includes("timeout") || msg.includes("socket")) {
          console.warn(`[ResilientPool] Retrying exec after transient connection blip: ${msg}`);
          return await this.pgPool.query(text);
        }
        throw err;
      }
    }
    const pgl = await this.getPgLiteInstance();
    return await pgl.exec(text);
  }

  async query(text: string, params?: any[]): Promise<any> {
    if (!this.isEmbedded && this.pgPool) {
      try {
        return await this.pgPool.query(text, params);
      } catch (err: any) {
        const msg = String(err?.message || "");
        if (msg.includes("Connection terminated") || msg.includes("timeout") || msg.includes("socket")) {
          console.warn(`[ResilientPool] Retrying query after transient connection blip: ${msg}`);
          return await this.pgPool.query(text, params);
        }
        throw err;
      }
    }

    const pgl = await this.getPgLiteInstance();
    if (!params || params.length === 0) {
      try {
        const res = await pgl.query(text);
        return {
          rows: res.rows || [],
          rowCount: res.rows ? res.rows.length : (res.affectedRows || 0),
          fields: res.fields || []
        };
      } catch (err: any) {
        const msg = String(err?.message || "");
        if (msg.includes("cannot insert multiple commands into a prepared statement")) {
          const results = await pgl.exec(text);
          const last = Array.isArray(results) && results.length > 0 ? results[results.length - 1] : { rows: [], affectedRows: 0 };
          return {
            rows: (last as any)?.rows || [],
            rowCount: (last as any)?.rows ? (last as any).rows.length : ((last as any)?.affectedRows || 0),
            fields: (last as any)?.fields || []
          };
        }
        throw err;
      }
    }

    const res = await pgl.query(text, params);
    return {
      rows: res.rows || [],
      rowCount: res.rows ? res.rows.length : (res.affectedRows || 0),
      fields: res.fields || []
    };
  }

  async connect(): Promise<any> {
    if (!this.isEmbedded && this.pgPool) {
      try {
        return await this.pgPool.connect();
      } catch (err: any) {
        console.warn(`[ResilientPool] Remote connect failed, retrying once:`, err?.message || err);
        return await this.pgPool.connect();
      }
    }

    const pgl = await this.getPgLiteInstance();
    return {
      query: (text: string, params?: any[]) => pgl.query(text, params),
      exec: (text: string) => pgl.exec(text),
      release: () => {},
      on: () => {}
    };
  }

  on(event: string, handler: Function) {
    if (this.pgPool) {
      this.pgPool.on(event, handler);
    }
  }
}

export const pool: any = new ResilientPool();

// Initialize Database
export async function initDb() {
  console.log("Initializing database...");
  try {
    const client = await pool.connect();
    console.log("Database connected successfully.");
    try {
      const tablesCheck = await client.query("SELECT to_regclass('public.stores') as tbl");
      const isAlreadyInitialized = Boolean(tablesCheck?.rows?.[0]?.tbl);
      if (!isAlreadyInitialized) {
        console.log("Running initial schema queries...");
        await client.query(`
      -- Update existing columns to REAL if they are INTEGER
      DO $$ 
      BEGIN 
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='stock_quantity' AND data_type='integer') THEN
          ALTER TABLE products ALTER COLUMN stock_quantity TYPE REAL;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='min_stock_level' AND data_type='integer') THEN
          ALTER TABLE products ALTER COLUMN min_stock_level TYPE REAL;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='quantity' AND data_type='integer') THEN
          ALTER TABLE stock_movements ALTER COLUMN quantity TYPE REAL;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoice_items' AND column_name='quantity' AND data_type='integer') THEN
          ALTER TABLE purchase_invoice_items ALTER COLUMN quantity TYPE REAL;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS stores (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        address TEXT,
        contact_person TEXT,
        phone TEXT,
        country TEXT,
        email TEXT,
        api_key TEXT UNIQUE,
        subscription_end DATE,
        logo_url TEXT,
        favicon_url TEXT,
        primary_color TEXT DEFAULT '#4f46e5',
        default_currency TEXT DEFAULT 'TRY',
        language TEXT DEFAULT 'tr',
        plan TEXT DEFAULT 'free',
        background_image_url TEXT,
        fiscal_brand TEXT,
        fiscal_terminal_id TEXT,
        fiscal_active BOOLEAN DEFAULT FALSE,
        default_tax_rate INTEGER DEFAULT 20,
        currency_rates JSONB DEFAULT '{"USD": 1, "EUR": 1, "GBP": 1}',
        branding JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE stores ADD COLUMN IF NOT EXISTS store_code VARCHAR(20) UNIQUE;
      
      -- Backfill existing stores with a random LP-XXXXXX code
      UPDATE stores SET store_code = 'LP-' || UPPER(substring(md5(random()::text) from 1 for 6)) WHERE store_code IS NULL;

      -- Auto-generate store_code for new stores
      CREATE OR REPLACE FUNCTION generate_store_code()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.store_code IS NULL THEN
          NEW.store_code := 'LP-' || UPPER(substring(md5(random()::text) from 1 for 6));
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_generate_store_code ON stores;
      CREATE TRIGGER trg_generate_store_code
      BEFORE INSERT ON stores
      FOR EACH ROW
      EXECUTE FUNCTION generate_store_code();

      ALTER TABLE stores ADD COLUMN IF NOT EXISTS default_tax_rate INTEGER DEFAULT 20;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS category_tax_rules JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS branding JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS custom_domain_status VARCHAR(50) DEFAULT 'pending';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS custom_domain_verification_code VARCHAR(255);
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_hostname_id VARCHAR(255);
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_zone_id VARCHAR(255);
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_name_servers JSONB;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS page_layout JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS menu_links JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS shipping_profiles JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS emails JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS phones JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS einvoice_settings JSONB DEFAULT '{"is_active": false, "provider": "none"}'::jsonb;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS footer_links JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_api_token TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_account_id TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS cf_api_email TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS hotel_module_enabled BOOLEAN DEFAULT FALSE;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS sub_sector VARCHAR(50);
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS store_type VARCHAR(50) DEFAULT 'shop';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES stores(id) ON DELETE SET NULL;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS branch_name VARCHAR(100);

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        reset_token TEXT,
        reset_token_expiry TIMESTAMP,
        name TEXT,
        full_name TEXT,
        phone TEXT,
        address TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        password TEXT DEFAULT 'no_password_guest',
        full_name TEXT,
        name TEXT,
        tax_number TEXT,
        tax_office TEXT,
        phone TEXT,
        address TEXT,
        social_id TEXT,
        social_provider TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(store_id, email)
      );

      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        title TEXT,
        tax_number TEXT,
        tax_office TEXT,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        country TEXT DEFAULT 'TR',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        status TEXT DEFAULT 'pending',
        customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
        customer_name TEXT,
        customer_phone TEXT,
        customer_address TEXT,
        payment_method TEXT,
        notes TEXT,
        due_date DATE,
        quotation_id INTEGER,
        company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
        cancellation_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS real_estate_properties (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT,
        price DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        location TEXT,
        type TEXT,
        square_meters REAL,
        rooms INTEGER,
        status TEXT DEFAULT 'active',
        images JSONB DEFAULT '[]',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        barcode TEXT NOT NULL,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        currency TEXT DEFAULT 'TRY',
        cost_price REAL DEFAULT 0,
        cost_currency TEXT DEFAULT 'TRY',
        tax_rate REAL DEFAULT 20,
        description TEXT,
        stock_quantity REAL DEFAULT 0,
        min_stock_level REAL DEFAULT 5,
        shipping_profile_id TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id),
        UNIQUE(store_id, barcode)
      );

      ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_price REAL DEFAULT 0;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_currency TEXT DEFAULT 'TRY';
      ALTER TABLE products ADD COLUMN IF NOT EXISTS tax_rate REAL DEFAULT 20;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS shipping_profile_id TEXT;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS volume_ml REAL DEFAULT 0;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN DEFAULT FALSE;

      CREATE TABLE IF NOT EXISTS consultants (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        branch_id INTEGER,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        role TEXT,
        image_url TEXT,
        status TEXT DEFAULT 'active',
        performance JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS real_estate (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        price DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        location TEXT,
        type TEXT,
        square_meters REAL,
        rooms INTEGER,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'sold')),
        images JSONB DEFAULT '[]',
        virtual_tour_url TEXT,
        ai_tour_enabled BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        excerpt TEXT,
        content TEXT NOT NULL,
        image_url TEXT,
        status TEXT DEFAULT 'published',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS seo_pages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        store_id INTEGER NOT NULL,
        category_id TEXT,
        features_hash TEXT,
        slug TEXT NOT NULL,
        h1 TEXT,
        title TEXT,
        description TEXT,
        keywords TEXT,
        breadcrumb TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'hidden', 'deleted')),
        is_manual BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS radar_news (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        url TEXT,
        source TEXT,
        image_url TEXT,
        date TEXT,
        tags JSONB DEFAULT '[]',
        intensity TEXT,
        sector TEXT DEFAULT 'real_estate',
        published_on_store BOOLEAN DEFAULT FALSE,
        published_on_enrakipsiz BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE radar_news ADD COLUMN IF NOT EXISTS sector TEXT DEFAULT 'real_estate';
      ALTER TABLE radar_news ADD COLUMN IF NOT EXISTS url TEXT;

      CREATE TABLE IF NOT EXISTS restaurant_tables (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        table_number TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'empty',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(store_id, table_number)
      );

      ALTER TABLE sales ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
      ALTER TABLE sales ADD COLUMN IF NOT EXISTS restaurant_table_id INTEGER REFERENCES restaurant_tables(id) ON DELETE SET NULL;

      CREATE TABLE IF NOT EXISTS product_recipes (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        ingredient_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        amount DECIMAL NOT NULL,
        unit VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS official_taxpayer_cache (
        vkn TEXT PRIMARY KEY,
        taxpayer_title TEXT,
        alias TEXT,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_official_taxpayer_cache_vkn ON official_taxpayer_cache(vkn);
      
      CREATE TABLE IF NOT EXISTS app_storage_files (
        filename TEXT PRIMARY KEY,
        mimetype TEXT,
        data BYTEA,
        size INTEGER,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_app_storage_files_created ON app_storage_files(created_at);

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='official_taxpayer_cache' AND column_name='alias') THEN
          ALTER TABLE official_taxpayer_cache ADD COLUMN alias TEXT;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        store_id INTEGER,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT CHECK(role IN ('superadmin', 'storeadmin', 'editor', 'viewer')) NOT NULL,
        reset_token TEXT,
        reset_token_expiry TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id)
      );

      CREATE TABLE IF NOT EXISTS tickets (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id)
      );

      CREATE TABLE IF NOT EXISTS leads (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        store_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        store_type TEXT DEFAULT 'product',
        status TEXT DEFAULT 'Yeni',
        probability TEXT DEFAULT 'Ilık',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE leads ADD COLUMN IF NOT EXISTS store_type TEXT DEFAULT 'product';

      CREATE TABLE IF NOT EXISTS hotel_reservations (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        reservation_code VARCHAR(50) NOT NULL,
        room_id VARCHAR(100),
        room_number VARCHAR(50),
        room_type VARCHAR(150),
        guest_name VARCHAR(150),
        guest_first_name VARCHAR(100),
        guest_last_name VARCHAR(100),
        guest_identity_no VARCHAR(50),
        guest_phone VARCHAR(50),
        guest_email VARCHAR(150),
        check_in_date VARCHAR(20),
        check_out_date VARCHAR(20),
        nights INTEGER DEFAULT 1,
        board_type VARCHAR(50),
        board_name VARCHAR(100),
        adults_count INTEGER DEFAULT 1,
        children_count INTEGER DEFAULT 0,
        total_amount NUMERIC(12, 2) DEFAULT 0,
        payment_method VARCHAR(50) DEFAULT 'at_hotel',
        payment_label VARCHAR(100),
        special_requests TEXT,
        details JSONB DEFAULT '{}',
        status VARCHAR(50) DEFAULT 'pending_action',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_hotel_reservations_store_status ON hotel_reservations(store_id, status);

      CREATE TABLE IF NOT EXISTS quotations (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        customer_name TEXT NOT NULL,
        customer_title TEXT,
        tax_number TEXT,
        tax_office TEXT,
        total_amount DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        status TEXT DEFAULT 'pending',
        notes TEXT,
        service_id INTEGER,
        company_id INTEGER,
        customer_id INTEGER,
        expiry_date DATE,
        due_date DATE,
        payment_method TEXT,
        is_sale BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
      );

      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS service_id INTEGER;
      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_response_status VARCHAR(30);
      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_response_at TIMESTAMP;
      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_response_note TEXT;
      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS is_response_read BOOLEAN DEFAULT FALSE;

      CREATE TABLE IF NOT EXISTS quotation_items (
        id SERIAL PRIMARY KEY,
        quotation_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity INTEGER DEFAULT 1,
        unit_code TEXT DEFAULT 'Adet',
        unit_price DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2) DEFAULT 20,
        total_price DECIMAL(12,2) NOT NULL,
        FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
      );

      ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS unit_code TEXT DEFAULT 'Adet';

      ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS tax_rate DECIMAL(5,2) DEFAULT 20;

      CREATE TABLE IF NOT EXISTS registration_requests (
        id SERIAL PRIMARY KEY,
        store_name TEXT NOT NULL,
        username TEXT NOT NULL,
        password TEXT NOT NULL,
        company_title TEXT,
        address TEXT,
        phone TEXT,
        country TEXT DEFAULT 'TR',
        language TEXT,
        currency TEXT,
        plan TEXT,
        upload_method TEXT,
        excel_data JSONB,
        mapping JSONB,
        status TEXT DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        tax_office TEXT,
        tax_number TEXT,
        address TEXT,
        delivery_address TEXT,
        phone TEXT,
        email TEXT,
        contact_person TEXT,
        representative TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='representative') THEN
          ALTER TABLE companies ADD COLUMN representative TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='delivery_address') THEN
          ALTER TABLE companies ADD COLUMN delivery_address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='city') THEN
          ALTER TABLE companies ADD COLUMN city TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='is_expense') THEN
          ALTER TABLE companies ADD COLUMN is_expense BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='expense_category') THEN
          ALTER TABLE companies ADD COLUMN expense_category TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='expense_center') THEN
          ALTER TABLE companies ADD COLUMN expense_center TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='due_days') THEN
          ALTER TABLE companies ADD COLUMN due_days INTEGER DEFAULT 0;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='late_interest_rate') THEN
          ALTER TABLE companies ADD COLUMN late_interest_rate DECIMAL(5,2) DEFAULT 0;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='notes') THEN
          ALTER TABLE companies ADD COLUMN notes TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='currency') THEN
          ALTER TABLE companies ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='name' AND is_nullable='NO') THEN
          ALTER TABLE companies ALTER COLUMN name DROP NOT NULL;
        END IF;
      END $$;

      DO $$
      BEGIN
        CREATE OR REPLACE FUNCTION clean_tax_number(val TEXT) RETURNS TEXT AS $func$
        BEGIN
          RETURN regexp_replace(COALESCE(val, ''), '\D', '', 'g');
        END;
        $func$ LANGUAGE plpgsql IMMUTABLE;
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS current_account_transactions (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        company_id INTEGER NOT NULL,
        quotation_id INTEGER,
        type TEXT CHECK(type IN ('debt', 'credit')) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        currency TEXT DEFAULT 'TRY',
        exchange_rate DECIMAL(12,4) DEFAULT 1,
        cross_currency TEXT,
        cross_rate DECIMAL(12,4),
        cross_amount DECIMAL(12,2),
        is_manual BOOLEAN DEFAULT FALSE,
        financial_account_id INTEGER,
        financial_account_name TEXT,
        check_note_id INTEGER,
        description TEXT,
        payment_method TEXT,
        transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE SET NULL
      );

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='currency') THEN
          ALTER TABLE current_account_transactions ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='exchange_rate') THEN
          ALTER TABLE current_account_transactions ADD COLUMN exchange_rate DECIMAL(12,4) DEFAULT 1;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='due_date') THEN
          ALTER TABLE current_account_transactions ADD COLUMN due_date DATE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='cross_currency') THEN
          ALTER TABLE current_account_transactions ADD COLUMN cross_currency TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='cross_rate') THEN
          ALTER TABLE current_account_transactions ADD COLUMN cross_rate DECIMAL(12,4);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='cross_amount') THEN
          ALTER TABLE current_account_transactions ADD COLUMN cross_amount DECIMAL(12,2);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='is_manual') THEN
          ALTER TABLE current_account_transactions ADD COLUMN is_manual BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='financial_account_id') THEN
          ALTER TABLE current_account_transactions ADD COLUMN financial_account_id INTEGER;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='financial_account_name') THEN
          ALTER TABLE current_account_transactions ADD COLUMN financial_account_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='check_note_id') THEN
          ALTER TABLE current_account_transactions ADD COLUMN check_note_id INTEGER;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS stock_movements (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        type TEXT CHECK(type IN ('in', 'out')) NOT NULL,
        quantity REAL NOT NULL,
        source TEXT DEFAULT 'manual',
        description TEXT,
        sale_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='source') THEN
          ALTER TABLE stock_movements ADD COLUMN source TEXT DEFAULT 'manual';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='unit_price') THEN
          ALTER TABLE stock_movements ADD COLUMN unit_price DECIMAL(12,2);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='customer_info') THEN
          ALTER TABLE stock_movements ADD COLUMN customer_info TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='currency') THEN
          ALTER TABLE stock_movements ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='sale_id') THEN
          ALTER TABLE stock_movements ADD COLUMN sale_id INTEGER;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='invoice_id') THEN
          ALTER TABLE stock_movements ADD COLUMN invoice_id INTEGER;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='invoice_type') THEN
          ALTER TABLE stock_movements ADD COLUMN invoice_type VARCHAR(20);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_movements' AND column_name='invoice_number') THEN
          ALTER TABLE stock_movements ADD COLUMN invoice_number VARCHAR(100);
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        total_amount DECIMAL(12,2) NOT NULL,
        currency TEXT DEFAULT 'TRY',
        status TEXT CHECK(status IN ('pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'returned')) DEFAULT 'pending',
        customer_name TEXT,
        customer_phone TEXT,
        customer_address TEXT,
        payment_method TEXT,
        notes TEXT,
        due_date DATE,
        quotation_id INTEGER,
        company_id INTEGER,
        cancellation_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS sale_items (
        id SERIAL PRIMARY KEY,
        sale_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity REAL DEFAULT 1,
        unit_price DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2) DEFAULT 20,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        total_price DECIMAL(12,2) NOT NULL,
        currency TEXT DEFAULT 'TRY',
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
      );

      ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS tax_rate DECIMAL(5,2) DEFAULT 20;
      ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12,2) DEFAULT 0;
      ALTER TABLE sale_items ALTER COLUMN quantity TYPE REAL;

      CREATE TABLE IF NOT EXISTS sale_payments (
        id SERIAL PRIMARY KEY,
        sale_id INTEGER NOT NULL,
        payment_method TEXT NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS supplier_apis (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        api_url TEXT NOT NULL,
        api_key TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS procurements (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        sale_id INTEGER,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity REAL NOT NULL,
        status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'ordered', 'received', 'cancelled')),
        supplier_id INTEGER,
        supplier_stock REAL,
        supplier_price REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (supplier_id) REFERENCES supplier_apis(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS service_records (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT,
        device_model TEXT NOT NULL,
        device_serial TEXT,
        issue_description TEXT,
        status TEXT DEFAULT 'received' CHECK (status IN ('received', 'diagnosing', 'waiting_approval', 'repairing', 'ready', 'delivered', 'cancelled', 'converted_to_sale')),
        notes TEXT,
        total_amount DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        quotation_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      ALTER TABLE service_records ADD COLUMN IF NOT EXISTS quotation_id INTEGER;
      ALTER TABLE service_records ADD COLUMN IF NOT EXISTS is_converted_to_sale BOOLEAN DEFAULT FALSE;
      ALTER TABLE service_records ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'TRY';

      -- Update service_records status check constraint
      DO $$ 
      BEGIN 
        ALTER TABLE service_records DROP CONSTRAINT IF EXISTS service_records_status_check;
        ALTER TABLE service_records ADD CONSTRAINT service_records_status_check CHECK (status IN ('received', 'diagnosing', 'waiting_approval', 'repairing', 'ready', 'delivered', 'cancelled', 'converted_to_sale'));
      END $$;

      -- Update sales status check constraint
      DO $$ 
      BEGIN 
        ALTER TABLE sales DROP CONSTRAINT IF EXISTS sales_status_check;
        ALTER TABLE sales ADD CONSTRAINT sales_status_check CHECK (status IN ('pending', 'processing', 'preparing', 'shipped', 'delivered', 'completed', 'cancelled', 'returned', 'checkout_initiated', 'payment_failed'));
      END $$;

      CREATE TABLE IF NOT EXISTS service_items (
        id SERIAL PRIMARY KEY,
        service_id INTEGER NOT NULL,
        product_id INTEGER,
        item_name TEXT NOT NULL,
        quantity REAL DEFAULT 1,
        unit_price DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2) DEFAULT 20,
        total_price DECIMAL(12,2) NOT NULL,
        type TEXT DEFAULT 'part' CHECK (type IN ('part', 'labor')),
        FOREIGN KEY (service_id) REFERENCES service_records(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS purchase_invoices (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        company_id INTEGER,
        invoice_number TEXT NOT NULL,
        waybill_number TEXT,
        tax_number TEXT,
        tax_office TEXT,
        address TEXT,
        invoice_date DATE NOT NULL,
        total_amount DECIMAL(12,2) NOT NULL,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        grand_total DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        exchange_rate DECIMAL(12,4) DEFAULT 1,
        notes TEXT,
        supplier_name TEXT,
        status TEXT DEFAULT 'pending',
        integration_status TEXT,
        integration_message TEXT,
        ettn TEXT,
        document_number TEXT,
        e_document_type TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
      );

      ALTER TABLE purchase_invoices ALTER COLUMN company_id DROP NOT NULL;
      ALTER TABLE purchase_invoices ALTER COLUMN tax_amount DROP NOT NULL;
      ALTER TABLE purchase_invoices ALTER COLUMN grand_total DROP NOT NULL;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS supplier_name TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS grand_total DECIMAL(12,2) DEFAULT 0;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12,2) DEFAULT 0;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'TRY';
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(12,4) DEFAULT 1;
      
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS ettn TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS document_number TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS e_document_type TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS integration_status TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS integration_message TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS tax_number TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS is_expense BOOLEAN DEFAULT FALSE;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS expense_category TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS expense_center TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS due_date DATE;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;
      
      -- Update foreign key to SET NULL
      DO $$ 
      BEGIN 
        IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='purchase_invoices_company_id_fkey') THEN
          ALTER TABLE purchase_invoices DROP CONSTRAINT purchase_invoices_company_id_fkey;
        END IF;
        ALTER TABLE purchase_invoices ADD CONSTRAINT purchase_invoices_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;
      END $$;

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='exchange_rate') THEN
          ALTER TABLE purchase_invoices ADD COLUMN exchange_rate DECIMAL(12,4) DEFAULT 1;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS purchase_invoice_items (
        id SERIAL PRIMARY KEY,
        purchase_invoice_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity REAL NOT NULL,
        unit_code TEXT DEFAULT 'Adet',
        unit_price DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2) NOT NULL,
        tax_amount DECIMAL(12,2) NOT NULL,
        total_price DECIMAL(12,2) NOT NULL,
        FOREIGN KEY (purchase_invoice_id) REFERENCES purchase_invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS supplier_product_mappings (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        supplier_vkn TEXT NOT NULL,
        supplier_product_name TEXT NOT NULL,
        product_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(store_id, supplier_vkn, supplier_product_name),
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS unit_code TEXT DEFAULT 'Adet';

      CREATE TABLE IF NOT EXISTS sales_invoices (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        sale_id INTEGER,
        company_id INTEGER,
        customer_id INTEGER,
        invoice_number TEXT NOT NULL,
        waybill_number TEXT,
        tax_number TEXT,
        tax_office TEXT,
        address TEXT,
        invoice_date DATE NOT NULL,
        total_amount DECIMAL(12,2) NOT NULL,
        tax_amount DECIMAL(12,2) NOT NULL,
        grand_total DECIMAL(12,2) NOT NULL,
        currency TEXT DEFAULT 'TRY',
        exchange_rate DECIMAL(12,4) DEFAULT 1,
        notes TEXT,
        payment_method TEXT,
        invoice_type TEXT DEFAULT 'manual',
        status TEXT DEFAULT 'draft',
        invoice_time TEXT,
        quotation_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
      );

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales_invoices' AND column_name='exchange_rate') THEN
          ALTER TABLE sales_invoices ADD COLUMN exchange_rate DECIMAL(12,4) DEFAULT 1;
        END IF;
      END $$;

      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS quotation_id INTEGER;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS invoice_time TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS due_date DATE;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS due_days INTEGER DEFAULT 0;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS late_interest_rate DECIMAL(5,2) DEFAULT 0;

      CREATE TABLE IF NOT EXISTS sales_invoice_items (
        id SERIAL PRIMARY KEY,
        sales_invoice_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity REAL NOT NULL,
        unit_code TEXT DEFAULT 'Adet',
        unit_price DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2) NOT NULL,
        tax_amount DECIMAL(12,2) NOT NULL,
        total_price DECIMAL(12,2) NOT NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
      );

      ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS unit_code TEXT DEFAULT 'Adet';
      ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS product_code TEXT;
      ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS variant_id TEXT;
      ALTER TABLE sales_invoice_items ADD COLUMN IF NOT EXISTS variant_name TEXT;

      -- Update stores table if needed
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS is_tax_inclusive BOOLEAN DEFAULT TRUE;
      ALTER TABLE quotations ADD COLUMN IF NOT EXISTS is_tax_inclusive BOOLEAN DEFAULT TRUE;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS is_tax_inclusive BOOLEAN DEFAULT FALSE;
      CREATE TABLE IF NOT EXISTS marketplace_master_taxonomies (
        id SERIAL PRIMARY KEY,
        marketplace VARCHAR(50) NOT NULL DEFAULT 'hepsiburada',
        category_id VARCHAR(100) NOT NULL,
        parent_id VARCHAR(100),
        name VARCHAR(255) NOT NULL,
        path TEXT NOT NULL,
        leaf BOOLEAN DEFAULT true,
        sector VARCHAR(50) DEFAULT 'technology',
        attributes JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(marketplace, category_id)
      );

      ALTER TABLE stores ADD COLUMN IF NOT EXISTS phone TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS country TEXT;
      ALTER TABLE registration_requests ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'TR';
      ALTER TABLE registration_requests ADD COLUMN IF NOT EXISTS store_type TEXT DEFAULT 'product';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS favicon_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS background_image_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_brand TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_terminal_id TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_active BOOLEAN DEFAULT FALSE;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_ip TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_port INTEGER DEFAULT 4444;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS fiscal_departments JSONB DEFAULT '[]';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS pos_bridge_token TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS pos_bridge_settings JSONB DEFAULT '{}';
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS sale_id INTEGER;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS gi_invoice_type TEXT DEFAULT 'SATIS';
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS customer_email TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS company_id INTEGER;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS gi_exemption_reason_code TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS gi_withholding_tax_code TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft';
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_number TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS payment_method TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS ettn TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS document_number TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS e_document_type TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS invoice_profile TEXT DEFAULT 'TICARIFATURA';
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS integration_status TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS integration_message TEXT;

      -- E-Waybill (e-İrsaliye) integration columns
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_ettn TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_status TEXT DEFAULT 'draft';
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_message TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_name TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_surname TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_driver_vkn TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_plate_number TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_trailer_plate TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_actual_date DATE;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_actual_time TEXT;
      ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS waybill_prefix TEXT DEFAULT 'IRS';

      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS waybill_number TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS payment_method TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS ettn TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS document_number TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS e_document_type TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS integration_status TEXT;
      ALTER TABLE purchase_invoices ADD COLUMN IF NOT EXISTS integration_message TEXT;
      ALTER TABLE sales_invoices DROP CONSTRAINT IF EXISTS fk_invoice_sale;
      ALTER TABLE sales_invoices ADD CONSTRAINT fk_invoice_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS currency_rates JSONB DEFAULT '{"USD": 1, "EUR": 1, "GBP": 1}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'tr';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_title TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_subtitle TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_image_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS facebook_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS twitter_url TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS about_text TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES stores(id) ON DELETE SET NULL;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS store_type TEXT DEFAULT 'product';
       ALTER TABLE stores ADD COLUMN IF NOT EXISTS sub_sector TEXT;
       ALTER TABLE stores ADD COLUMN IF NOT EXISTS working_hours JSONB DEFAULT '{}';
       ALTER TABLE stores ADD COLUMN IF NOT EXISTS page_layout_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS payment_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS amazon_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS n11_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS hepsiburada_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS trendyol_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS pazarama_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS google_drive_settings JSONB DEFAULT '{}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS meta_settings JSONB DEFAULT '{"enabled": false, "pixel_id": "", "catalog_id": ""}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS google_merchant_settings JSONB DEFAULT '{"enabled": false, "merchant_id": ""}';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_access_token TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_business_account_id TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_page_id TEXT;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_token_expires_at TIMESTAMP;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS instagram_settings JSONB DEFAULT '{}';

      -- Mağaza Onay, Kota ve Sektörel Limit Modülü Sütunları
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'approved';
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS max_products INTEGER DEFAULT 100;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS max_properties INTEGER DEFAULT 20;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS max_vehicles INTEGER DEFAULT 20;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS max_users INTEGER DEFAULT 5;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS max_customers INTEGER DEFAULT 5000;
      UPDATE stores SET max_customers = 5000 WHERE max_customers IS NULL OR max_customers <= 50;

      CREATE TABLE IF NOT EXISTS amazon_orders (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        amazon_order_id TEXT NOT NULL,
        sale_id INTEGER,
        sales_invoice_id INTEGER,
        status TEXT,
        order_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL,
        UNIQUE(store_id, amazon_order_id)
      );

      CREATE TABLE IF NOT EXISTS n11_orders (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        n11_order_id TEXT NOT NULL,
        sale_id INTEGER,
        sales_invoice_id INTEGER,
        status TEXT,
        order_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL,
        UNIQUE(store_id, n11_order_id)
      );

      CREATE TABLE IF NOT EXISTS hepsiburada_orders (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        hepsiburada_order_id TEXT NOT NULL,
        sale_id INTEGER,
        sales_invoice_id INTEGER,
        status TEXT,
        order_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL,
        UNIQUE(store_id, hepsiburada_order_id)
      );

      CREATE TABLE IF NOT EXISTS trendyol_orders (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        trendyol_order_id TEXT NOT NULL,
        sale_id INTEGER,
        sales_invoice_id INTEGER,
        status TEXT,
        order_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL,
        UNIQUE(store_id, trendyol_order_id)
      );

      CREATE TABLE IF NOT EXISTS pazarama_orders (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        pazarama_order_id TEXT NOT NULL,
        sale_id INTEGER,
        sales_invoice_id INTEGER,
        status TEXT,
        order_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
        FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL,
        UNIQUE(store_id, pazarama_order_id)
      );

      -- Add columns if tables already existed
      ALTER TABLE amazon_orders ADD COLUMN IF NOT EXISTS sales_invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL;
      ALTER TABLE n11_orders ADD COLUMN IF NOT EXISTS sales_invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS sales_invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS package_number TEXT;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS cargo_barcode TEXT;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS cargo_tracking_number TEXT;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS cargo_provider_name TEXT;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS invoice_sent BOOLEAN DEFAULT FALSE;
      ALTER TABLE hepsiburada_orders ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP;
      ALTER TABLE trendyol_orders ADD COLUMN IF NOT EXISTS sales_invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL;
      ALTER TABLE pazarama_orders ADD COLUMN IF NOT EXISTS sales_invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL;

      CREATE TABLE IF NOT EXISTS stock_transfers (
        id SERIAL PRIMARY KEY,
        from_store_id INTEGER NOT NULL,
        to_store_id INTEGER NOT NULL,
        status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'preparing', 'shipped', 'completed', 'cancelled')),
        notes TEXT,
        created_by INTEGER,
        prepared_by INTEGER,
        shipped_by INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (from_store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (to_store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (prepared_by) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (shipped_by) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS stock_transfer_items (
        id SERIAL PRIMARY KEY,
        transfer_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity REAL NOT NULL,
        barcode TEXT,
        product_name TEXT,
        FOREIGN KEY (transfer_id) REFERENCES stock_transfers(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      -- Update quotations table if needed
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='status') THEN
          ALTER TABLE quotations ADD COLUMN status TEXT DEFAULT 'pending';
        END IF;

        -- Update any existing NULL or empty statuses to 'pending' BEFORE adding constraint
        UPDATE quotations SET status = 'pending' WHERE status IS NULL OR status = '';
        
        -- Ensure status has correct check constraint
        ALTER TABLE quotations DROP CONSTRAINT IF EXISTS quotations_status_check;
        ALTER TABLE quotations ADD CONSTRAINT quotations_status_check CHECK (status IN ('pending', 'approved', 'cancelled'));
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='payment_method') THEN
          ALTER TABLE quotations ADD COLUMN payment_method TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='due_date') THEN
          ALTER TABLE quotations ADD COLUMN due_date DATE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='is_sale') THEN
          ALTER TABLE quotations ADD COLUMN is_sale BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='company_id') THEN
          ALTER TABLE quotations ADD COLUMN company_id INTEGER;
          ALTER TABLE quotations ADD CONSTRAINT fk_quotation_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='customer_id') THEN
          ALTER TABLE quotations ADD COLUMN customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='service_id') THEN
          ALTER TABLE quotations ADD COLUMN service_id INTEGER;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='expiry_date') THEN
          ALTER TABLE quotations ADD COLUMN expiry_date DATE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='currency') THEN
          ALTER TABLE quotations ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='exchange_rate') THEN
          ALTER TABLE quotations ADD COLUMN exchange_rate DECIMAL(12,4) DEFAULT 1;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='tax_number') THEN
          ALTER TABLE quotations ADD COLUMN tax_number TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='tax_office') THEN
          ALTER TABLE quotations ADD COLUMN tax_office TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='address') THEN
          ALTER TABLE quotations ADD COLUMN address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales_invoices' AND column_name='tax_number') THEN
          ALTER TABLE sales_invoices ADD COLUMN tax_number TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales_invoices' AND column_name='tax_office') THEN
          ALTER TABLE sales_invoices ADD COLUMN tax_office TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales_invoices' AND column_name='address') THEN
          ALTER TABLE sales_invoices ADD COLUMN address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='tax_number') THEN
          ALTER TABLE purchase_invoices ADD COLUMN tax_number TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='tax_office') THEN
          ALTER TABLE purchase_invoices ADD COLUMN tax_office TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='address') THEN
          ALTER TABLE purchase_invoices ADD COLUMN address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_transfers' AND column_name='prepared_by') THEN
          ALTER TABLE stock_transfers ADD COLUMN prepared_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stock_transfers' AND column_name='shipped_by') THEN
          ALTER TABLE stock_transfers ADD COLUMN shipped_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS drivers (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        license_number TEXT,
        license_class TEXT,
        blood_type TEXT,
        phone TEXT,
        email TEXT,
        address TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS driver_documents (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER NOT NULL,
        type TEXT NOT NULL, -- ehliyet, src, psikoteknik, etc.
        document_url TEXT,
        expiry_date DATE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
      );

      -- Fleet Management Tables
      CREATE TABLE IF NOT EXISTS vehicles (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        plate TEXT NOT NULL,
        brand TEXT NOT NULL,
        model TEXT NOT NULL,
        year INTEGER,
        type TEXT CHECK (type IN ('personal', 'company')) DEFAULT 'company',
        chassis_number TEXT,
        engine_number TEXT,
        current_mileage REAL DEFAULT 0,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'in_service', 'broken', 'sold')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        UNIQUE(store_id, plate)
      );

      -- Update vehicles status check constraint
      DO $$ 
      BEGIN 
        ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_status_check;
        ALTER TABLE vehicles ADD CONSTRAINT vehicles_status_check CHECK (status IN ('active', 'in_service', 'broken', 'sold', 'for_sale'));
      END $$;

      CREATE TABLE IF NOT EXISTS vehicle_documents (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER NOT NULL,
        type TEXT NOT NULL, -- insurance, kasko, inspection, tax, permit, registration, etc.
        document_url TEXT,
        expiry_date DATE,
        is_recurring BOOLEAN DEFAULT FALSE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      );

      -- Add recurring fields to documents if they don't exist
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicle_documents' AND column_name='recurrence_period') THEN
          ALTER TABLE vehicle_documents ADD COLUMN recurrence_period TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='driver_documents' AND column_name='is_recurring') THEN
          ALTER TABLE driver_documents ADD COLUMN is_recurring BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='driver_documents' AND column_name='recurrence_period') THEN
          ALTER TABLE driver_documents ADD COLUMN recurrence_period TEXT;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS vehicle_maintenance (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER NOT NULL,
        type TEXT NOT NULL, -- periodic, repair, tire, etc.
        date DATE NOT NULL,
        mileage REAL,
        cost DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        provider_name TEXT,
        description TEXT,
        status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
        next_maintenance_date DATE,
        next_maintenance_mileage REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS vehicle_assignments (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER NOT NULL,
        user_id INTEGER,
        driver_id INTEGER,
        start_date DATE NOT NULL,
        end_date DATE,
        start_mileage REAL,
        end_mileage REAL,
        notes TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'returned')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        CONSTRAINT assignment_target_check CHECK (user_id IS NOT NULL OR driver_id IS NOT NULL)
      );

      CREATE TABLE IF NOT EXISTS vehicle_mileage_logs (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER NOT NULL,
        date DATE DEFAULT CURRENT_DATE,
        mileage REAL NOT NULL,
        user_id INTEGER,
        driver_id INTEGER,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL
      );

      -- Update vehicle_assignments if it already exists
      DO $$ 
      BEGIN 
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicle_assignments' AND column_name='user_id' AND is_nullable='NO') THEN
          ALTER TABLE vehicle_assignments ALTER COLUMN user_id DROP NOT NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicle_assignments' AND column_name='driver_id') THEN
          ALTER TABLE vehicle_assignments ADD COLUMN driver_id INTEGER REFERENCES drivers(id) ON DELETE CASCADE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicle_mileage_logs' AND column_name='driver_id') THEN
          ALTER TABLE vehicle_mileage_logs ADD COLUMN driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS vehicle_incidents (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER NOT NULL,
        type TEXT CHECK (type IN ('accident', 'breakdown')) NOT NULL,
        date DATE NOT NULL,
        description TEXT,
        cost DECIMAL(12,2) DEFAULT 0,
        status TEXT DEFAULT 'open' CHECK (status IN ('open', 'repaired', 'totaled')),
        report_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS e_waybills (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
        customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
        waybill_number TEXT NOT NULL,
        waybill_date DATE NOT NULL,
        waybill_time TEXT,
        actual_date DATE NOT NULL,
        actual_time TEXT,
        prefix TEXT DEFAULT 'IRS',
        scenario TEXT DEFAULT 'TEMEL IRSALİYE',
        waybill_type TEXT DEFAULT 'SEVK',
        driver_name TEXT,
        driver_surname TEXT,
        driver_vkn TEXT,
        plate_number TEXT,
        trailer_plate TEXT,
        notes TEXT,
        status TEXT DEFAULT 'draft',
        message TEXT,
        ettn TEXT,
        is_invoiced BOOLEAN DEFAULT FALSE,
        invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE SET NULL,
        total_amount DECIMAL(12,2) DEFAULT 0,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        grand_total DECIMAL(12,2) DEFAULT 0,
        currency TEXT DEFAULT 'TRY',
        exchange_rate DECIMAL(12,4) DEFAULT 1,
        delivery_address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='e_waybills' AND column_name='delivery_address') THEN
          ALTER TABLE e_waybills ADD COLUMN delivery_address TEXT;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS e_waybill_items (
        id SERIAL PRIMARY KEY,
        waybill_id INTEGER NOT NULL REFERENCES e_waybills(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        product_name TEXT NOT NULL,
        barcode TEXT,
        quantity REAL NOT NULL,
        unit_code TEXT DEFAULT 'Adet',
        unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
        tax_rate DECIMAL(5,2) NOT NULL DEFAULT 20,
        tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        total_price DECIMAL(12,2) NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        user_id INTEGER,
        action TEXT NOT NULL,
        entity_type TEXT,
        entity_id INTEGER,
        details TEXT,
        old_value JSONB,
        new_value JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );

      -- Update stock_transfers status constraint
      ALTER TABLE stock_transfers DROP CONSTRAINT IF EXISTS stock_transfers_status_check;
      ALTER TABLE stock_transfers ADD CONSTRAINT stock_transfers_status_check CHECK (status IN ('pending', 'accepted', 'preparing', 'shipped', 'completed', 'cancelled'));
    `);
        console.log("Schema queries completed.");
      } else {
        console.log("Database schema already initialized. Skipping redundant DDL table recreation.");
      }

    // Ensure columns exist
    console.log("Ensuring columns exist...");
    await client.query(`
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='default_currency') THEN
          ALTER TABLE stores ADD COLUMN default_currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='language') THEN
          ALTER TABLE stores ADD COLUMN language TEXT DEFAULT 'tr';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='plan') THEN
          ALTER TABLE stores ADD COLUMN plan TEXT DEFAULT 'free';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='background_image_url') THEN
          ALTER TABLE stores ADD COLUMN background_image_url TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='currency') THEN
          ALTER TABLE purchase_invoices ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoices' AND column_name='payment_method') THEN
          ALTER TABLE purchase_invoices ADD COLUMN payment_method TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='contact_person') THEN
          ALTER TABLE companies ADD COLUMN contact_person TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicle_documents' AND column_name='is_recurring') THEN
          ALTER TABLE vehicle_documents ADD COLUMN is_recurring BOOLEAN DEFAULT FALSE;
        END IF;
        
        -- Automotive CRM new columns
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='selling_price') THEN
          ALTER TABLE vehicles ADD COLUMN selling_price DECIMAL(12,2);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='currency') THEN
          ALTER TABLE vehicles ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='package_name') THEN
          ALTER TABLE vehicles ADD COLUMN package_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='transmission') THEN
          ALTER TABLE vehicles ADD COLUMN transmission TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='fuel_type') THEN
          ALTER TABLE vehicles ADD COLUMN fuel_type TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='color') THEN
          ALTER TABLE vehicles ADD COLUMN color TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='body_type') THEN
          ALTER TABLE vehicles ADD COLUMN body_type TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='paint_report') THEN
          ALTER TABLE vehicles ADD COLUMN paint_report TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='tramer_amount') THEN
          ALTER TABLE vehicles ADD COLUMN tramer_amount DECIMAL(12,2) DEFAULT 0;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='tramer_currency') THEN
          ALTER TABLE vehicles ADD COLUMN tramer_currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='buying_price') THEN
          ALTER TABLE vehicles ADD COLUMN buying_price DECIMAL(12,2) DEFAULT 0;
        END if;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='expenses') THEN
          ALTER TABLE vehicles ADD COLUMN expenses TEXT DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vehicles' AND column_name='target_profit_margin') THEN
          ALTER TABLE vehicles ADD COLUMN target_profit_margin DECIMAL(5,2) DEFAULT 0;
        END IF;
        
        -- Relax state constraint
        ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_status_check;
      END $$;
    `);
    console.log("Columns checked.");

    console.log("Running additional updates...");
    await client.query(`
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='reset_token') THEN
          ALTER TABLE users ADD COLUMN reset_token TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='reset_token_expiry') THEN
          ALTER TABLE users ADD COLUMN reset_token_expiry TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='username') THEN
          ALTER TABLE users ADD COLUMN username TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='name') THEN
          ALTER TABLE users ADD COLUMN name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='full_name') THEN
          ALTER TABLE users ADD COLUMN full_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='phone') THEN
          ALTER TABLE users ADD COLUMN phone TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='address') THEN
          ALTER TABLE users ADD COLUMN address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='is_active') THEN
          ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='created_at') THEN
          ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND table_schema='public' AND column_name='permissions') THEN
          ALTER TABLE users ADD COLUMN permissions TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='updated_at') THEN
          ALTER TABLE products ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='created_at') THEN
          ALTER TABLE products ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='stock_quantity') THEN
          ALTER TABLE products ADD COLUMN stock_quantity REAL DEFAULT 0;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='min_stock_level') THEN
          ALTER TABLE products ADD COLUMN min_stock_level REAL DEFAULT 5;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='unit') THEN
          ALTER TABLE products ADD COLUMN unit TEXT DEFAULT 'Adet';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='category') THEN
          ALTER TABLE products ADD COLUMN category TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='image_url') THEN
          ALTER TABLE products ADD COLUMN image_url TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='sub_category') THEN
          ALTER TABLE products ADD COLUMN sub_category TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='brand') THEN
          ALTER TABLE products ADD COLUMN brand TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='author') THEN
          ALTER TABLE products ADD COLUMN author TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='is_sellable') THEN
          ALTER TABLE products ADD COLUMN is_sellable BOOLEAN DEFAULT TRUE;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='purchase_invoice_items' AND column_name='system_quantity') THEN
          ALTER TABLE purchase_invoice_items ADD COLUMN system_quantity REAL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='integrator_configs') THEN
          CREATE TABLE integrator_configs (
            id SERIAL PRIMARY KEY,
            marketplace TEXT NOT NULL,
            env TEXT DEFAULT 'sit',
            client_id TEXT NOT NULL,
            client_secret TEXT NOT NULL,
            config JSONB DEFAULT '{}',
            token JSONB,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(marketplace, env)
          );
        END IF;

        ALTER TABLE integrator_configs ADD COLUMN IF NOT EXISTS config JSONB DEFAULT '{}';

        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='hepsiburada_orders' AND column_name='hepsiburada_order_id' AND data_type != 'text') THEN
          ALTER TABLE hepsiburada_orders ALTER COLUMN hepsiburada_order_id TYPE TEXT USING hepsiburada_order_id::TEXT;
        END IF;

        -- Marketplace Columns
        ALTER TABLE products ADD COLUMN IF NOT EXISTS pazarama_id TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS is_pazarama_active BOOLEAN DEFAULT FALSE;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS pazarama_last_error TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS trendyol_id TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS is_trendyol_active BOOLEAN DEFAULT FALSE;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS trendyol_last_error TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS hepsiburada_sku TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS is_hepsiburada_active BOOLEAN DEFAULT FALSE;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS hepsiburada_last_error TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS hepsiburada_category_id TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS hepsiburada_last_sync TIMESTAMP;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS n11_id TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS is_n11_active BOOLEAN DEFAULT FALSE;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS n11_last_error TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS sku TEXT;
        ALTER TABLE products ADD COLUMN IF NOT EXISTS product_code TEXT;
        ALTER TABLE purchase_invoice_items ADD COLUMN IF NOT EXISTS product_code TEXT;
        ALTER TABLE supplier_product_mappings ADD COLUMN IF NOT EXISTS supplier_product_code TEXT;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='labels') THEN
          ALTER TABLE products ADD COLUMN labels JSONB DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='faq') THEN
          ALTER TABLE stores ADD COLUMN faq JSONB DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='blog_posts') THEN
          ALTER TABLE stores ADD COLUMN blog_posts JSONB DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='legal_pages') THEN
          ALTER TABLE stores ADD COLUMN legal_pages JSONB DEFAULT '{}';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='custom_domain') THEN
          ALTER TABLE stores ADD COLUMN custom_domain TEXT UNIQUE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='social_links') THEN
          ALTER TABLE stores ADD COLUMN social_links JSONB DEFAULT '{}';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='due_date') THEN
          ALTER TABLE sales ADD COLUMN due_date DATE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='quotation_id') THEN
          ALTER TABLE sales ADD COLUMN quotation_id INTEGER;
          ALTER TABLE sales ADD CONSTRAINT fk_sale_quotation FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='notes') THEN
          ALTER TABLE sales ADD COLUMN notes TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='company_id') THEN
          ALTER TABLE sales ADD COLUMN company_id INTEGER;
          ALTER TABLE sales ADD CONSTRAINT fk_sale_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='customer_name') THEN
          ALTER TABLE sales ADD COLUMN customer_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='currency') THEN
          ALTER TABLE sales ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='exchange_rate') THEN
          ALTER TABLE sales ADD COLUMN exchange_rate DECIMAL(12,4) DEFAULT 1;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='customer_phone') THEN
          ALTER TABLE sales ADD COLUMN customer_phone TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='customer_address') THEN
          ALTER TABLE sales ADD COLUMN customer_address TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='payment_method') THEN
          ALTER TABLE sales ADD COLUMN payment_method TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='sale_id') THEN
          ALTER TABLE current_account_transactions ADD COLUMN sale_id INTEGER;
          ALTER TABLE current_account_transactions ADD CONSTRAINT fk_transaction_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='purchase_invoice_id') THEN
          ALTER TABLE current_account_transactions ADD COLUMN purchase_invoice_id INTEGER;
          ALTER TABLE current_account_transactions ADD CONSTRAINT fk_transaction_purchase_invoice FOREIGN KEY (purchase_invoice_id) REFERENCES purchase_invoices(id) ON DELETE SET NULL;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='sales_invoice_id') THEN
          ALTER TABLE current_account_transactions ADD COLUMN sales_invoice_id INTEGER;
          ALTER TABLE current_account_transactions ADD CONSTRAINT fk_transaction_sales_invoice FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id) ON DELETE SET NULL;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='current_account_transactions' AND column_name='payment_method') THEN
          ALTER TABLE current_account_transactions ADD COLUMN payment_method TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sale_items' AND column_name='product_name') THEN
          ALTER TABLE sale_items ADD COLUMN product_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sale_items' AND column_name='barcode') THEN
          ALTER TABLE sale_items ADD COLUMN barcode TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sale_items' AND column_name='currency') THEN
          ALTER TABLE sale_items ADD COLUMN currency TEXT DEFAULT 'TRY';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotation_items' AND column_name='product_name') THEN
          ALTER TABLE quotation_items ADD COLUMN product_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotation_items' AND column_name='barcode') THEN
          ALTER TABLE quotation_items ADD COLUMN barcode TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sale_items' AND column_name='branch_id') THEN
          ALTER TABLE sale_items ADD COLUMN branch_id INTEGER;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sale_items' AND column_name='branch_name') THEN
          ALTER TABLE sale_items ADD COLUMN branch_name TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='client_tx_id') THEN
          ALTER TABLE sales ADD COLUMN client_tx_id TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='fiscal_receipt_no') THEN
          ALTER TABLE sales ADD COLUMN fiscal_receipt_no TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='fiscal_z_no') THEN
          ALTER TABLE sales ADD COLUMN fiscal_z_no TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='fiscal_eku_no') THEN
          ALTER TABLE sales ADD COLUMN fiscal_eku_no TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='fiscal_status') THEN
          ALTER TABLE sales ADD COLUMN fiscal_status TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_brand') THEN
          ALTER TABLE stores ADD COLUMN fiscal_brand TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_terminal_id') THEN
          ALTER TABLE stores ADD COLUMN fiscal_terminal_id TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_active') THEN
          ALTER TABLE stores ADD COLUMN fiscal_active BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_ip') THEN
          ALTER TABLE stores ADD COLUMN fiscal_ip TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_port') THEN
          ALTER TABLE stores ADD COLUMN fiscal_port INTEGER DEFAULT 4444;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='fiscal_departments') THEN
          ALTER TABLE stores ADD COLUMN fiscal_departments JSONB DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='pos_bridge_token') THEN
          ALTER TABLE stores ADD COLUMN pos_bridge_token TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stores' AND column_name='pos_bridge_settings') THEN
          ALTER TABLE stores ADD COLUMN pos_bridge_settings JSONB DEFAULT '{}';
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS pos_bridge_agents (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL UNIQUE REFERENCES stores(id) ON DELETE CASCADE,
        agent_version TEXT,
        transport TEXT DEFAULT 'long_poll',
        hostname TEXT,
        os_platform TEXT,
        device_brand TEXT,
        device_ip TEXT,
        device_port INTEGER DEFAULT 4444,
        online BOOLEAN DEFAULT FALSE,
        pc_mode BOOLEAN DEFAULT FALSE,
        paper_ok BOOLEAN DEFAULT TRUE,
        fiscal_ready BOOLEAN DEFAULT FALSE,
        last_error_code TEXT,
        last_error_message TEXT,
        telemetry JSONB DEFAULT '{}'::jsonb,
        last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS pos_bridge_commands (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        client_tx_id TEXT,
        command TEXT NOT NULL,
        device_brand TEXT,
        device_ip TEXT,
        device_port INTEGER DEFAULT 4444,
        protocol TEXT DEFAULT 'GMP3_TCP',
        payload JSONB DEFAULT '{}'::jsonb,
        gmp3_hex TEXT,
        status TEXT DEFAULT 'pending',
        result JSONB,
        receipt_no TEXT,
        z_no TEXT,
        eku_no TEXT,
        auth_code TEXT,
        error_code TEXT,
        error_message TEXT,
        sale_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_pos_bridge_cmd_store_status ON pos_bridge_commands (store_id, status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_pos_bridge_cmd_client_tx ON pos_bridge_commands (store_id, client_tx_id);
      CREATE INDEX IF NOT EXISTS idx_sales_store_client_tx ON sales (store_id, client_tx_id);
    `);
    console.log("Additional updates completed.");

    console.log("Running duplicate company cleanup...");
    await client.query(`
      DO $$ 
      BEGIN 
        -- 1. Update transactions to point to the first instance of a company
        UPDATE current_account_transactions t
        SET company_id = sub.min_id
        FROM (
          SELECT c1.id as old_id, (
            SELECT MIN(c2.id) 
            FROM companies c2 
            WHERE c2.store_id = c1.store_id 
            AND LOWER(TRIM(c2.title)) = LOWER(TRIM(c1.title))
          ) as min_id
          FROM companies c1
        ) sub
        WHERE t.company_id = sub.old_id AND t.company_id != sub.min_id;

        -- 2. Update quotations to point to the first instance of a company
        UPDATE quotations q
        SET company_id = sub.min_id
        FROM (
          SELECT c1.id as old_id, (
            SELECT MIN(c2.id) 
            FROM companies c2 
            WHERE c2.store_id = c1.store_id 
            AND LOWER(TRIM(c2.title)) = LOWER(TRIM(c1.title))
          ) as min_id
          FROM companies c1
        ) sub
        WHERE q.company_id = sub.old_id AND q.company_id != sub.min_id;

        -- 3. Delete duplicate companies (keep the one with the smallest ID)
        DELETE FROM companies
        WHERE id NOT IN (
          SELECT MIN(id)
          FROM companies
          GROUP BY store_id, LOWER(TRIM(title))
        );

        -- 4. Ensure unique index for case-insensitive uniqueness
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_companies_store_title_lower') THEN
          CREATE UNIQUE INDEX idx_companies_store_title_lower ON companies (store_id, LOWER(TRIM(title)));
        END IF;

        -- 5. Remove incorrect unique constraint for transactions that was preventing multiple entries per quotation
        ALTER TABLE current_account_transactions DROP CONSTRAINT IF EXISTS current_account_transactions_quotation_id_key;

        -- 6. Clean up orphaned current account transactions from deleted invoices
        DELETE FROM current_account_transactions WHERE purchase_invoice_id IS NULL AND description LIKE 'Alış Faturası:%';
        DELETE FROM current_account_transactions WHERE sales_invoice_id IS NULL AND (description LIKE 'Satış Faturası:%' OR description LIKE 'Fatura:%');
      END $$;
    `);
    console.log("Duplicate company cleanup completed.");

    // Ensure cascades for foreign keys to prevent 502 errors on deletion
    console.log("Ensuring foreign key cascades...");
    await client.query(`
      DO $$ 
      BEGIN 
        -- scan_logs -> products
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='scan_logs') THEN
          IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name='scan_logs' AND constraint_type='FOREIGN KEY' AND (constraint_name='scan_logs_product_id_fkey' OR constraint_name LIKE '%product_id_fkey%')) THEN
            -- We'll try to drop by name if we can find it, or just drop and recreate
            ALTER TABLE scan_logs DROP CONSTRAINT IF EXISTS scan_logs_product_id_fkey;
          END IF;
          ALTER TABLE scan_logs ADD CONSTRAINT scan_logs_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;

          -- scan_logs -> stores
          IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name='scan_logs' AND constraint_type='FOREIGN KEY' AND (constraint_name='scan_logs_store_id_fkey' OR constraint_name LIKE '%store_id_fkey%')) THEN
            ALTER TABLE scan_logs DROP CONSTRAINT IF EXISTS scan_logs_store_id_fkey;
          END IF;
          ALTER TABLE scan_logs ADD CONSTRAINT scan_logs_store_id_fkey FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE;
        END IF;

        -- products -> stores
        IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name='products' AND constraint_type='FOREIGN KEY' AND (constraint_name='products_store_id_fkey' OR constraint_name LIKE '%store_id_fkey%')) THEN
          ALTER TABLE products DROP CONSTRAINT IF EXISTS products_store_id_fkey;
        END IF;
        ALTER TABLE products ADD CONSTRAINT products_store_id_fkey FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE;

        -- users -> stores
        IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name='users' AND table_schema='public' AND constraint_type='FOREIGN KEY' AND (constraint_name='users_store_id_fkey' OR constraint_name LIKE '%store_id_fkey%')) THEN
          ALTER TABLE users DROP CONSTRAINT IF EXISTS users_store_id_fkey;
        END IF;
        ALTER TABLE users ADD CONSTRAINT users_store_id_fkey FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE;

        -- tickets -> stores
        IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name='tickets' AND constraint_type='FOREIGN KEY' AND (constraint_name='tickets_store_id_fkey' OR constraint_name LIKE '%store_id_fkey%')) THEN
          ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_store_id_fkey;
        END IF;
        ALTER TABLE tickets ADD CONSTRAINT tickets_store_id_fkey FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE;

        -- customers table
        CREATE TABLE IF NOT EXISTS carts (
        id SERIAL PRIMARY KEY,
        store_id INTEGER NOT NULL,
        customer_id INTEGER UNIQUE REFERENCES customers(id),
        items JSONB DEFAULT '[]',
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS customers (
          id SERIAL PRIMARY KEY,
          store_id INTEGER NOT NULL,
          email TEXT NOT NULL,
          password TEXT DEFAULT 'no_password_guest',
          full_name TEXT,
          name TEXT,
          tax_number TEXT,
          tax_office TEXT,
          phone TEXT,
          address TEXT,
          social_id TEXT,
          social_provider TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
          UNIQUE(store_id, email)
        );

        ALTER TABLE customers ALTER COLUMN password SET DEFAULT 'no_password_guest';
        ALTER TABLE customers ALTER COLUMN password DROP NOT NULL;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS name TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS tax_number TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS tax_office TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS surname TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS city TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS country TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS tc_id TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS company_title TEXT;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT FALSE;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_email BOOLEAN DEFAULT FALSE;
        ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_sms BOOLEAN DEFAULT FALSE;

        -- return_requests table
        CREATE TABLE IF NOT EXISTS return_requests (
          id SERIAL PRIMARY KEY,
          store_id INTEGER NOT NULL,
          sale_id INTEGER NOT NULL,
          customer_id INTEGER NOT NULL,
          reason TEXT NOT NULL,
          status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
          FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
        );

        -- link sales to customers
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='customer_id') THEN
          ALTER TABLE sales ADD COLUMN customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='shipping_carrier') THEN
          ALTER TABLE sales ADD COLUMN shipping_carrier TEXT;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='tracking_number') THEN
          ALTER TABLE sales ADD COLUMN tracking_number TEXT;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='cancellation_reason') THEN
          ALTER TABLE sales ADD COLUMN cancellation_reason TEXT;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='source') THEN
          ALTER TABLE sales ADD COLUMN source TEXT DEFAULT 'Store';
        END IF;
      END $$;
    `);
    console.log("Foreign key cascades checked.");

    // Ensure ai_jobs table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_jobs (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        property_id INTEGER,
        store_id INTEGER,
        job_type TEXT CHECK(job_type IN ('virtual_tour_3d', 'virtual_staging')),
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'failed', 'canceled')),
        payload JSONB,
        result_payload JSONB,
        external_job_id TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP
      )
    `);

    // Performance optimizations and structural self-heals at startup
    console.log("Applying database optimizations and index schema upgrades...");
    await client.query(`
      -- Add missing columns to avoid runtime alterations in public endpoints
      ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS is_on_enrakipsiz BOOLEAN DEFAULT FALSE;
      ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS auto_post_instagram BOOLEAN DEFAULT FALSE;
      ALTER TABLE real_estate_properties ADD COLUMN IF NOT EXISTS is_on_enrakipsiz BOOLEAN DEFAULT FALSE;
      ALTER TABLE real_estate_properties ADD COLUMN IF NOT EXISTS auto_post_instagram BOOLEAN DEFAULT FALSE;
      
      -- Ensure enrakipsiz tables exist
      CREATE TABLE IF NOT EXISTS enrakipsiz_settings (
        id INT PRIMARY KEY,
        portal_title TEXT,
        portal_description TEXT,
        announcement TEXT,
        primary_color TEXT DEFAULT '#4f46e5',
        footer_text TEXT
      );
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

      CREATE TABLE IF NOT EXISTS store_analytics_events (
        id SERIAL PRIMARY KEY,
        store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER,
        event_type VARCHAR(50) NOT NULL,
        ip_address VARCHAR(45),
        user_agent TEXT,
        referer TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Index creations for dramatic speedups (scale-friendly index-only/index-scan lookups)
      CREATE INDEX IF NOT EXISTS idx_store_analytics_store_id ON store_analytics_events (store_id);
      CREATE INDEX IF NOT EXISTS idx_store_analytics_event_type ON store_analytics_events (event_type);
      CREATE INDEX IF NOT EXISTS idx_stores_slug_lower ON stores (LOWER(slug));
      CREATE INDEX IF NOT EXISTS idx_stores_parent_id ON stores (parent_id);
      CREATE INDEX IF NOT EXISTS idx_products_store_id ON products (store_id);
      CREATE INDEX IF NOT EXISTS idx_vehicles_store_id ON vehicles (store_id);
      CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles (status);
      CREATE INDEX IF NOT EXISTS idx_vehicles_is_on_enrakipsiz ON vehicles (is_on_enrakipsiz);
      CREATE INDEX IF NOT EXISTS idx_real_estate_properties_store_id ON real_estate_properties (store_id);
      CREATE INDEX IF NOT EXISTS idx_real_estate_properties_status ON real_estate_properties (status);
      CREATE INDEX IF NOT EXISTS idx_real_estate_properties_is_on_enrakipsiz ON real_estate_properties (is_on_enrakipsiz);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_store_id ON blog_posts (store_id);
      CREATE INDEX IF NOT EXISTS idx_consultants_store_id ON consultants (store_id);
      CREATE INDEX IF NOT EXISTS idx_radar_news_store_id ON radar_news (store_id);

      -- High-performance composite indexes for instant lookups & sequential scan prevention
      CREATE INDEX IF NOT EXISTS idx_products_store_barcode ON products (store_id, barcode);
      CREATE INDEX IF NOT EXISTS idx_sales_store_created ON sales (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_stock_movements_store_product ON stock_movements (store_id, product_id);
      CREATE INDEX IF NOT EXISTS idx_purchase_invoices_store ON purchase_invoices (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sales_invoices_store ON sales_invoices (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items (sale_id);
      CREATE INDEX IF NOT EXISTS idx_sales_invoice_items_invoice_id ON sales_invoice_items (sales_invoice_id);
      CREATE INDEX IF NOT EXISTS idx_purchase_invoice_items_invoice_id ON purchase_invoice_items (purchase_invoice_id);
      CREATE INDEX IF NOT EXISTS idx_current_account_transactions_store_comp ON current_account_transactions (store_id, company_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_store_created ON audit_logs (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_customers_store_created ON customers (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_customers_store_email_lower ON customers (store_id, LOWER(email));
      CREATE INDEX IF NOT EXISTS idx_sale_payments_sale_id ON sale_payments (sale_id);
      CREATE INDEX IF NOT EXISTS idx_sales_invoices_sale_id ON sales_invoices (sale_id);
      CREATE INDEX IF NOT EXISTS idx_purchase_invoices_store_date ON purchase_invoices (store_id, invoice_date DESC);
      CREATE INDEX IF NOT EXISTS idx_products_store_updated ON products (store_id, updated_at DESC, id DESC);
      CREATE INDEX IF NOT EXISTS idx_products_store_category ON products (store_id, category);
      CREATE INDEX IF NOT EXISTS idx_store_analytics_store_created ON store_analytics_events (store_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_ai_jobs_status_updated ON ai_jobs (status, updated_at);
      CREATE INDEX IF NOT EXISTS idx_users_store_role ON users (store_id, role);
      CREATE INDEX IF NOT EXISTS idx_purchase_invoices_store_ettn ON purchase_invoices (store_id, ettn);
      CREATE INDEX IF NOT EXISTS idx_sales_invoices_store_ettn ON sales_invoices (store_id, ettn);
      CREATE INDEX IF NOT EXISTS idx_cat_purchase_invoice_id ON current_account_transactions (purchase_invoice_id);
      CREATE INDEX IF NOT EXISTS idx_cat_sales_invoice_id ON current_account_transactions (sales_invoice_id);
      CREATE INDEX IF NOT EXISTS idx_cat_sale_id ON current_account_transactions (sale_id);
      CREATE INDEX IF NOT EXISTS idx_portfolio_tx_store_date ON portfolio_transactions (store_id, date DESC);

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
      CREATE INDEX IF NOT EXISTS idx_company_reconciliations_store ON company_reconciliations (store_id, is_archived, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_company_reconciliations_company ON company_reconciliations (store_id, company_id);
    `);
    console.log("Database optimizations and indexes applied successfully.");

    // Seed Super Admin if not exists
    console.log("Seeding super admin and demo accounts...");
    const hashedPassword = bcrypt.hashSync("admin123", 10);

    const superAdmins = ["admin@pricecheck.com", "admin@lookprice.net"];
    for (const email of superAdmins) {
      const existing = await client.query("SELECT * FROM users WHERE email = $1", [email]);
      if (existing.rows.length === 0) {
        await client.query(
          "INSERT INTO users (email, password, role, is_active) VALUES ($1, $2, $3, true)", 
          [email, hashedPassword, "superadmin"]
        );
      }
    }

    // Self-heal: remove phantom duplicate store id=1 ('gap') if an empty auto-seeded shell shadows the real GAP store (e.g. id=2, slug='GAP')
    try {
      const dupGapRes = await client.query(`
        SELECT s.id
        FROM stores s
        WHERE s.id = 1
          AND LOWER(s.slug) = 'gap'
          AND EXISTS (SELECT 1 FROM stores s2 WHERE s2.id <> s.id AND LOWER(s2.slug) = 'gap')
          AND NOT EXISTS (SELECT 1 FROM products p WHERE p.store_id = s.id)
          AND NOT EXISTS (SELECT 1 FROM purchase_invoices pi WHERE pi.store_id = s.id)
          AND NOT EXISTS (SELECT 1 FROM sales_invoices si WHERE si.store_id = s.id)
          AND NOT EXISTS (SELECT 1 FROM companies c WHERE c.store_id = s.id)
      `);
      if (dupGapRes.rows.length > 0) {
        const shoplpDemoRes = await client.query("SELECT id FROM stores WHERE LOWER(slug) = 'shoplp-demo' LIMIT 1");
        const demoTargetId = shoplpDemoRes.rows[0]?.id || null;
        if (demoTargetId) {
          await client.query("UPDATE users SET store_id = $1 WHERE store_id = 1 AND role <> 'superadmin'", [demoTargetId]);
        } else {
          await client.query("DELETE FROM users WHERE store_id = 1 AND role <> 'superadmin'");
        }
        await client.query("DELETE FROM stores WHERE id = 1");
        console.log("[DB Init] Removed phantom empty duplicate store id=1 ('gap') shadowing real GAP store.");
      }
    } catch (healErr) {
      console.warn("[DB Init] Phantom gap cleanup notice:", healErr);
    }

    // Seed default stores only when neither slug (case-insensitive) nor id exists
    const storesCountRes = await client.query("SELECT COUNT(*)::int AS cnt FROM stores");
    const isFreshEmptyDb = Number(storesCountRes.rows[0]?.cnt || 0) === 0;
    const defaultStores = [
      ...(isFreshEmptyDb ? [
        { id: 1, name: "GAP Bilişim", slug: "gap", code: "LP-100001", type: "shop" },
        { id: 2, name: "LookPrice Gayrimenkul", slug: "restatelp", code: "LP-200002", type: "real_estate" },
      ] : []),
      { id: 3, name: "autoLP Motorlu Araçlar & VIP Galeri (Demo)", slug: "autolp-demo", code: "LP-AUTO00", type: "auto", is_demo: true, branch_name: "Merkez Showroom (Lefkoşa)" },
      { id: 4, name: "Grand LookPrice Hotel & Resort (Demo)", slug: "horecalp-demo", code: "LP-HORECA00", type: "cafe_restaurant", is_demo: true, hotel_module_enabled: true },
      { id: 43, name: "autoLP Girne Prestij & Spor Araçlar Şubesi (Demo)", slug: "autolp-girne-demo", code: "LP-AUTO01", type: "auto", parent_id: 3, is_demo: true, branch_name: "Girne Prestij & Spor Araçlar Şubesi" },
      { id: 44, name: "autoLP Gazimağusa SUV & Ticari Şubesi (Demo)", slug: "autolp-magusa-demo", code: "LP-AUTO02", type: "auto", parent_id: 3, is_demo: true, branch_name: "Gazimağusa SUV & Ticari Şubesi" },
      { id: 45, name: "bookLP Kültür, Sanat & Kitabevi (Demo)", slug: "booklp-demo", code: "LP-BOOK00", type: "product", is_demo: true, bookstore_module_enabled: true, branch_name: "Merkez Kitabevi & Kültür Salonu (Lefkoşa)" },
      { id: 46, name: "bookLP Girne Liman & Sahaf Şubesi (Demo)", slug: "booklp-girne-demo", code: "LP-BOOK01", type: "product", parent_id: 45, is_demo: true, bookstore_module_enabled: true, branch_name: "Girne Liman & Sahaf Şubesi" },
      { id: 47, name: "weblp Kurumsal Çözümler & Dijital Ajans (Demo)", slug: "weblp-demo", code: "LP-WEB00", type: "corporate_website", is_demo: true, branch_name: "Merkez Ajans & Danışmanlık" }
    ];

    for (const s of defaultStores) {
      const stCheck = await client.query("SELECT id FROM stores WHERE LOWER(slug) = LOWER($1) OR id = $2", [s.slug, s.id]);
      if (stCheck.rows.length === 0) {
        await client.query(`
          INSERT INTO stores (id, name, slug, store_code, store_type, is_approved, status, plan, branding, parent_id, branch_name, hotel_module_enabled, bookstore_module_enabled)
          VALUES ($1, $2, $3, $4, $5, true, 'active', 'pro', $6, $7, $8, $9, $10)
          ON CONFLICT (slug) DO NOTHING
        `, [
          s.id, 
          s.name, 
          s.slug, 
          s.code, 
          s.type, 
          JSON.stringify({ 
            store_name: s.name, 
            name: s.name,
            store_type: s.type, 
            sub_sector: s.type, 
            is_demo: Boolean((s as any).is_demo), 
            hotel_module_enabled: Boolean((s as any).hotel_module_enabled), 
            bookstore_module_enabled: Boolean((s as any).bookstore_module_enabled), 
            store_concept: s.type === 'corporate_website' ? 'corporate_website' : ((s as any).bookstore_module_enabled ? 'bookstore' : undefined),
            page_layout_settings: {
              sector: s.type,
              is_book_store: Boolean((s as any).bookstore_module_enabled)
            }
          }),
          (s as any).parent_id || null,
          (s as any).branch_name || null,
          Boolean((s as any).hotel_module_enabled),
          Boolean((s as any).bookstore_module_enabled)
        ]);
      }
    }

    // Seed demo store admins against their demo store slugs (never attach demo admins to live stores)
    const storeAdmins = [
      { email: "admin@shoplp.com", targetSlug: "shoplp-demo" },
      { email: "demo@shoplp.com", targetSlug: "shoplp-demo" },
      { email: "demo@restatelp.com", targetSlug: "restatelp-demo" },
      { email: "demo@autolp.com", targetSlug: "autolp-demo" },
      { email: "demo@horecalp.com", targetSlug: "horecalp-demo" },
      { email: "demo@booklp.com", targetSlug: "booklp-demo" },
      { email: "demo@weblp.com", targetSlug: "weblp-demo" }
    ];

    for (const sa of storeAdmins) {
      const uCheck = await client.query("SELECT id FROM users WHERE email = $1", [sa.email]);
      if (uCheck.rows.length === 0) {
        const targetStoreRes = await client.query("SELECT id FROM stores WHERE LOWER(slug) = LOWER($1) LIMIT 1", [sa.targetSlug]);
        const targetStoreId = targetStoreRes.rows[0]?.id;
        if (targetStoreId) {
          await client.query(`
            INSERT INTO users (email, password, role, store_id, is_active)
            VALUES ($1, $2, 'admin', $3, true)
            ON CONFLICT (email) DO NOTHING
          `, [sa.email, hashedPassword, targetStoreId]);
        }
      }
    }

    // Ensure serial sequences are safely aligned with MAX(id)
    try {
      await client.query("SELECT setval(pg_get_serial_sequence('stores', 'id'), COALESCE((SELECT MAX(id) FROM stores), 1) + 1, false);");
      await client.query("SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1) + 1, false);");
    } catch (seqErr) {
      console.warn("[DB Init] Sequence alignment notice:", seqErr);
    }

    // Rule 32 Database-Level Trigger Guard:
    // Blocks any phantom 'Envanter Stok Senkronizasyonu' or 'Stok Miktarı Güncellendi (Manuel...' inserts (even from older containers),
    // heals products.stock_quantity from the true ledger, and enforces invoice_date + supplier_name on invoice movements.
    try {
      await client.query(`
        CREATE OR REPLACE FUNCTION fn_guard_stock_movements()
        RETURNS TRIGGER AS $$
        DECLARE
          v_inv_date TIMESTAMP;
          v_inv_num TEXT;
          v_supplier TEXT;
          v_curr TEXT;
          v_net_qty NUMERIC;
        BEGIN
          -- 1. Block automatic phantom sync / legacy product-edit stock adjustments
          IF COALESCE(NEW.description, '') ILIKE '%Envanter Stok Senkronizasyonu%'
             OR COALESCE(NEW.description, '') ILIKE 'Stok Miktarı Güncellendi (Manuel%' THEN
            SELECT COALESCE(SUM(CASE WHEN sm.type = 'in' THEN sm.quantity ELSE -sm.quantity END), 0)
              INTO v_net_qty
              FROM stock_movements sm
             WHERE sm.product_id = NEW.product_id
               AND COALESCE(sm.description, '') NOT ILIKE '%Envanter Stok Senkronizasyonu%'
               AND COALESCE(sm.description, '') NOT ILIKE 'Stok Miktarı Güncellendi (Manuel%';

            UPDATE products SET stock_quantity = v_net_qty WHERE id = NEW.product_id;
            RETURN NULL;
          END IF;

          -- 2. Enforce purchase invoice date, clean description, and supplier_name
          IF (NEW.source = 'purchase_invoice' OR NEW.invoice_type = 'purchase') AND NEW.invoice_id IS NOT NULL THEN
            SELECT pi.invoice_date,
                   COALESCE(NULLIF(pi.document_number, ''), pi.invoice_number),
                   pi.supplier_name,
                   pi.currency
              INTO v_inv_date, v_inv_num, v_supplier, v_curr
              FROM purchase_invoices pi
             WHERE pi.id = NEW.invoice_id;

            IF v_inv_date IS NOT NULL THEN
              NEW.created_at := v_inv_date;
            END IF;

            IF (NEW.customer_info IS NULL OR NEW.customer_info = '' OR NEW.customer_info = 'Tedarikçi') AND v_supplier IS NOT NULL AND v_supplier <> '' THEN
              NEW.customer_info := v_supplier;
            END IF;

            IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
              NEW.invoice_number := v_inv_num;
            END IF;

            IF COALESCE(NEW.description, '') ILIKE 'Fatura Güncelleme:%'
               OR COALESCE(NEW.description, '') ILIKE 'E-Fatura İlk İçe Aktarma:%'
               OR COALESCE(NEW.description, '') ILIKE 'Fatura Girişi:%'
               OR COALESCE(NEW.description, '') ILIKE 'Alış Faturası Yeni Ürün Kartı:%' THEN
              NEW.description := 'Alış Faturası: ' || COALESCE(NEW.invoice_number, v_inv_num, '');
            END IF;
          END IF;

          -- 3. Enforce sales invoice date and clean description
          IF (NEW.source = 'sales_invoice' OR NEW.invoice_type = 'sales') AND NEW.invoice_id IS NOT NULL THEN
            SELECT si.invoice_date, si.invoice_number
              INTO v_inv_date, v_inv_num
              FROM sales_invoices si
             WHERE si.id = NEW.invoice_id;

            IF v_inv_date IS NOT NULL THEN
              NEW.created_at := v_inv_date;
            END IF;

            IF COALESCE(NEW.description, '') ILIKE 'Satış Faturası Güncelleme:%' THEN
              NEW.description := 'Satış Faturası: ' || COALESCE(NEW.invoice_number, v_inv_num, '');
            END IF;
          END IF;

          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS trg_guard_stock_movements ON stock_movements;
        CREATE TRIGGER trg_guard_stock_movements
        BEFORE INSERT OR UPDATE ON stock_movements
        FOR EACH ROW
        EXECUTE FUNCTION fn_guard_stock_movements();
      `);
    } catch (trgErr) {
      console.warn("[DB Init] Stock movement trigger setup notice:", trgErr);
    }

    // --- WAREHOUSE MANAGEMENT & DYNAMIC BIN LOCATIONS (ShopLP / BookLP) ---
    try {
      await client.query(`
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS branch_type VARCHAR(20) DEFAULT 'STORE';
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS has_pos BOOLEAN DEFAULT TRUE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS is_central_warehouse BOOLEAN DEFAULT FALSE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS allow_direct_sales BOOLEAN DEFAULT TRUE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS use_bin_locations BOOLEAN DEFAULT FALSE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS receiving_sla_hours INTEGER DEFAULT 24;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS include_in_online_stock BOOLEAN DEFAULT FALSE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS sell_receiving_stock BOOLEAN DEFAULT FALSE;
        ALTER TABLE stores ADD COLUMN IF NOT EXISTS warehouse_config JSONB DEFAULT '{}'::jsonb;

        CREATE TABLE IF NOT EXISTS storage_locations (
          id SERIAL PRIMARY KEY,
          root_store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          parent_id INTEGER NULL REFERENCES storage_locations(id) ON DELETE CASCADE,
          system_role VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
          location_type VARCHAR(40) NOT NULL DEFAULT 'SHELF',
          name TEXT NOT NULL,
          code VARCHAR(50) NOT NULL,
          full_code TEXT NOT NULL DEFAULT '',
          full_path TEXT NOT NULL DEFAULT '',
          barcode VARCHAR(100),
          tags JSONB DEFAULT '[]'::jsonb,
          is_sellable BOOLEAN DEFAULT FALSE,
          is_pickable BOOLEAN DEFAULT TRUE,
          sort_order INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(root_store_id, barcode)
        );

        CREATE TABLE IF NOT EXISTS product_location_stocks (
          id SERIAL PRIMARY KEY,
          root_store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_key TEXT NOT NULL DEFAULT '',
          location_id INTEGER NOT NULL REFERENCES storage_locations(id) ON DELETE CASCADE,
          quantity REAL NOT NULL DEFAULT 0,
          reserved_quantity REAL NOT NULL DEFAULT 0,
          is_primary BOOLEAN DEFAULT FALSE,
          last_moved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(root_store_id, product_id, variant_key, location_id)
        );

        CREATE TABLE IF NOT EXISTS product_branch_settings (
          id SERIAL PRIMARY KEY,
          root_store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_key TEXT NOT NULL DEFAULT '',
          min_stock_level REAL NULL,
          default_location_id INTEGER NULL REFERENCES storage_locations(id) ON DELETE SET NULL,
          units_per_pack INTEGER DEFAULT 1,
          pack_unit_label VARCHAR(30) DEFAULT 'Koli',
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(root_store_id, store_id, product_id, variant_key)
        );

        CREATE TABLE IF NOT EXISTS stock_location_movements (
          id SERIAL PRIMARY KEY,
          root_store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_key TEXT NOT NULL DEFAULT '',
          from_location_id INTEGER NULL REFERENCES storage_locations(id) ON DELETE SET NULL,
          to_location_id INTEGER NULL REFERENCES storage_locations(id) ON DELETE SET NULL,
          quantity REAL NOT NULL,
          movement_type VARCHAR(40) NOT NULL,
          reference_type VARCHAR(40),
          reference_id INTEGER NULL,
          reason TEXT,
          note TEXT,
          performed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS received_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
        ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS received_at TIMESTAMP NULL;
        ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS has_discrepancy BOOLEAN DEFAULT FALSE;
        ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS discrepancy_note TEXT;

        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS requested_qty REAL;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS shipped_qty REAL;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS received_qty REAL;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS damaged_qty REAL DEFAULT 0;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS discrepancy_reason TEXT;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS picked_from_location_id INTEGER REFERENCES storage_locations(id) ON DELETE SET NULL;
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS variant_key TEXT NOT NULL DEFAULT '';
        ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS product_type TEXT DEFAULT 'product';

        UPDATE stock_transfer_items SET requested_qty = quantity WHERE requested_qty IS NULL;

        CREATE INDEX IF NOT EXISTS idx_storage_locations_store ON storage_locations(root_store_id, store_id);
        CREATE INDEX IF NOT EXISTS idx_storage_locations_parent ON storage_locations(parent_id);
        CREATE INDEX IF NOT EXISTS idx_product_loc_stocks_store_prod ON product_location_stocks(store_id, product_id);
        CREATE INDEX IF NOT EXISTS idx_product_loc_stocks_loc ON product_location_stocks(location_id);
        CREATE INDEX IF NOT EXISTS idx_product_branch_settings_lookup ON product_branch_settings(root_store_id, product_id, store_id);
        CREATE INDEX IF NOT EXISTS idx_stock_loc_movements_store_date ON stock_location_movements(root_store_id, store_id, created_at DESC);

        -- Idempotent system DEFAULT location for every store
        INSERT INTO storage_locations (
          root_store_id, store_id, parent_id, system_role, location_type,
          name, code, full_code, full_path, barcode, is_sellable, is_pickable, sort_order
        )
        SELECT
          COALESCE(s.parent_id, s.id),
          s.id,
          NULL,
          'DEFAULT',
          'ZONE',
          'Genel Alan',
          'DEF',
          'S' || s.id || '-DEF',
          COALESCE(s.name, 'Mağaza') || ' > Genel Alan',
          'LOC-S' || s.id || '-DEF',
          COALESCE(s.allow_direct_sales, TRUE),
          TRUE,
          0
        FROM stores s
        WHERE NOT EXISTS (
          SELECT 1 FROM storage_locations sl WHERE sl.store_id = s.id AND sl.system_role = 'DEFAULT'
        );

        -- Idempotent RECEIVING and DAMAGED system locations for WAREHOUSE stores
        INSERT INTO storage_locations (
          root_store_id, store_id, parent_id, system_role, location_type,
          name, code, full_code, full_path, barcode, is_sellable, is_pickable, sort_order
        )
        SELECT
          COALESCE(s.parent_id, s.id),
          s.id,
          NULL,
          'RECEIVING',
          'ZONE',
          'Mal Kabul Alanı',
          'RCV',
          'S' || s.id || '-RCV',
          COALESCE(s.name, 'Depo') || ' > Mal Kabul Alanı',
          'LOC-S' || s.id || '-RCV',
          FALSE,
          TRUE,
          -10
        FROM stores s
        WHERE s.branch_type = 'WAREHOUSE'
          AND NOT EXISTS (
            SELECT 1 FROM storage_locations sl WHERE sl.store_id = s.id AND sl.system_role = 'RECEIVING'
          );

        INSERT INTO storage_locations (
          root_store_id, store_id, parent_id, system_role, location_type,
          name, code, full_code, full_path, barcode, is_sellable, is_pickable, sort_order
        )
        SELECT
          COALESCE(s.parent_id, s.id),
          s.id,
          NULL,
          'DAMAGED',
          'ZONE',
          'Hasarlı / Karantina',
          'DMG',
          'S' || s.id || '-DMG',
          COALESCE(s.name, 'Depo') || ' > Hasarlı / Karantina',
          'LOC-S' || s.id || '-DMG',
          FALSE,
          FALSE,
          9999
        FROM stores s
        WHERE s.branch_type = 'WAREHOUSE'
          AND NOT EXISTS (
            SELECT 1 FROM storage_locations sl WHERE sl.store_id = s.id AND sl.system_role = 'DAMAGED'
          );

        -- Idempotent backfill: existing products with stock_quantity > 0 that have no location stocks yet
        INSERT INTO product_location_stocks (
          root_store_id, store_id, product_id, variant_key, location_id, quantity, reserved_quantity, is_primary
        )
        SELECT
          COALESCE(s.parent_id, s.id),
          p.store_id,
          p.id,
          '',
          sl.id,
          COALESCE(p.stock_quantity, 0),
          0,
          TRUE
        FROM products p
        JOIN stores s ON s.id = p.store_id
        JOIN storage_locations sl ON sl.store_id = p.store_id AND sl.system_role = 'DEFAULT'
        WHERE COALESCE(p.stock_quantity, 0) > 0
          AND COALESCE(p.product_type, 'product') != 'service'
          AND NOT EXISTS (
            SELECT 1 FROM product_location_stocks pls WHERE pls.product_id = p.id AND pls.store_id = p.store_id
          )
        ON CONFLICT (root_store_id, product_id, variant_key, location_id) DO NOTHING;
      `);
    } catch (whErr) {
      console.warn("[DB Init] Warehouse schema setup notice:", whErr);
    }

    console.log("Super admin, stores, and demo accounts verified/seeded.");
    } finally {
      client.release();
      console.log("Database initialization finished.");
    }
  } catch (error) {
    console.error("Failed to initialize database:", error);
    throw error;
  }
}

export function convertRecipeAmountToMl(amount: number, unit: string): number {
  const u = String(unit).toLowerCase();
  if (u === 'cl') return amount * 10;
  if (u === 'l' || u === 'litre' || u === 'liters') return amount * 1000;
  if (u === 'ml' || u === 'cc' || u === 'gr' || u === 'g') return amount;
  return amount; // Default to 1:1 if unknown or Adet
}

export async function logAction(
  storeId: number, 
  userId: number | null, 
  action: string, 
  entityType?: string, 
  entityId?: number, 
  details?: string, 
  oldValue?: any, 
  newValue?: any
) {
  try {
    await pool.query(
      "INSERT INTO audit_logs (store_id, user_id, action, entity_type, entity_id, details, old_value, new_value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [storeId, userId, action, entityType, entityId, details, oldValue ? JSON.stringify(oldValue) : null, newValue ? JSON.stringify(newValue) : null]
    );
  } catch (e) {
    console.error("Audit Log Error:", e);
  }
}

export async function addStockMovement(
  client: any, 
  storeId: number, 
  productId: number, 
  type: 'in' | 'out', 
  quantity: number, 
  source: string, 
  description: string, 
  unitPrice: any = null, 
  customerInfo: any = null, 
  currency: any = 'TRY', 
  saleId: any = null, 
  invoiceId: any = null, 
  invoiceType: any = null, 
  invoiceNumber: any = null,
  createdAt: any = null
) {
  const price = unitPrice !== null && unitPrice !== undefined ? Number(unitPrice) : null;
  const info = customerInfo !== null && customerInfo !== undefined ? String(customerInfo) : null;
  const curr = currency !== null && currency !== undefined ? String(currency) : 'TRY';
  const sId = saleId !== null && saleId !== undefined ? Number(saleId) : null;
  const invId = invoiceId !== null && invoiceId !== undefined ? Number(invoiceId) : null;
  const invType = invoiceType !== null && invoiceType !== undefined ? String(invoiceType) : null;
  const invNum = invoiceNumber !== null && invoiceNumber !== undefined ? String(invoiceNumber) : null;
  
  const movDate = createdAt ? new Date(createdAt) : null;
  const validDate = (movDate && !isNaN(movDate.getTime())) ? movDate : null;

  if (validDate) {
    await client.query(
      `INSERT INTO stock_movements 
       (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, sale_id, invoice_id, invoice_type, invoice_number, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [storeId, productId, type, quantity, source, description, price, info, curr, sId, invId, invType, invNum, validDate]
    );
  } else {
    await client.query(
      `INSERT INTO stock_movements 
       (store_id, product_id, type, quantity, source, description, unit_price, customer_info, currency, sale_id, invoice_id, invoice_type, invoice_number) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [storeId, productId, type, quantity, source, description, price, info, curr, sId, invId, invType, invNum]
    );
  }
}

export async function processSaleAutomation(client: any, saleId: number, storeId: number) {
  try {
    // 1. Fetch sale and items
    const saleRes = await client.query("SELECT * FROM sales WHERE id = $1 AND store_id = $2 FOR UPDATE", [saleId, storeId]);
    if (saleRes.rows.length === 0) return;
    const sale = saleRes.rows[0];

    const itemsRes = await client.query("SELECT * FROM sale_items WHERE sale_id = $1", [saleId]);
    const items = itemsRes.rows;

    // 2. Deduct Stock and Log Movements
    const affectedProductIds: number[] = [];
    for (const item of items) {
      if (item.product_id) {
        affectedProductIds.push(Number(item.product_id));
        const productRes = await client.query("SELECT product_type, tax_rate FROM products WHERE id = $1", [item.product_id]);
        const product = productRes.rows[0];
        const productType = product?.product_type || 'product';

        if (productType !== 'service') {
          // Check if this product has a recipe
          const recipeRes = await client.query(
            "SELECT ingredient_id, amount, unit FROM product_recipes WHERE product_id = $1 AND store_id = $2",
            [item.product_id, storeId]
          );

          if (recipeRes.rows.length > 0) {
            for (const recItem of recipeRes.rows) {
              if (recItem.ingredient_id) affectedProductIds.push(Number(recItem.ingredient_id));
              const baseAmount = convertRecipeAmountToMl(Number(recItem.amount), recItem.unit);
              const totalIngredientQtyMl = Number(item.quantity) * baseAmount;
              
              const ingRes = await client.query("SELECT volume_ml, unit FROM products WHERE id = $1", [recItem.ingredient_id]);
              const volMl = Number(ingRes.rows[0]?.volume_ml) || 0;
              const ingUnit = ingRes.rows[0]?.unit;
              
              let finalDeduction = totalIngredientQtyMl;
              let descriptionExtra = "";
              
              if (volMl > 0 && !['ml', 'gr', 'g', 'cc'].includes(ingUnit?.toLowerCase())) {
                finalDeduction = totalIngredientQtyMl / volMl;
                descriptionExtra = ` (${totalIngredientQtyMl}ml / ${volMl}ml)`;
              }

              await client.query(
                "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 AND store_id = $3",
                [finalDeduction, recItem.ingredient_id, storeId]
              );
              await addStockMovement(
                client, 
                storeId, 
                recItem.ingredient_id, 
                'out', 
                finalDeduction, 
                'web', 
                `Reçete Çıkışı (Web Satışı #${saleId}, Ürün: ${item.product_name})${descriptionExtra}`, 
                0, 
                sale.customer_name,
                'TRY',
                saleId
              );
            }
          } else {
            await client.query(
              "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 AND store_id = $3",
              [item.quantity, item.product_id, storeId]
            );
            await addStockMovement(client, storeId, item.product_id, 'out', item.quantity, 'web', `Web Satışı #${saleId}`, item.unit_price, sale.customer_name, 'TRY', saleId);
          }
        }
      }
    }

    // 3. Create Sales Invoice
    const prefix = 'WEB';
    const year = new Date().getFullYear();
    const countRes = await client.query("SELECT COUNT(*) FROM sales_invoices WHERE store_id = $1 AND invoice_number LIKE $2", [storeId, `${prefix}${year}%`]);
    const invoiceNumber = `${prefix}${year}${(Number(countRes.rows[0].count) + 1).toString().padStart(6, '0')}`;

    let totalAmount = 0;
    let totalTax = 0;

    for (const item of items) {
       const itemTotal = Number(item.total_price);
       const taxRate = Number(item.tax_rate || 20);
       const taxAmount = itemTotal - (itemTotal / (1 + taxRate / 100));
       totalAmount += (itemTotal - taxAmount);
       totalTax += taxAmount;
    }

    const invoiceRes = await client.query(
      `INSERT INTO sales_invoices 
       (store_id, sale_id, customer_id, invoice_number, invoice_date, total_amount, tax_amount, grand_total, currency, status, payment_method, invoice_type) 
       VALUES ($1, $2, $3, $4, NOW(), $5, $6, $7, $8, 'final', $9, 'automatic') RETURNING id`,
      [storeId, saleId, sale.customer_id || null, invoiceNumber, totalAmount, totalTax, Number(sale.total_amount), sale.currency || 'TRY', sale.payment_method || 'iyzico']
    );
    const invoiceId = invoiceRes.rows[0].id;

    // 4. Create Invoice Items
    for (const item of items) {
      const itemTotal = Number(item.total_price);
      const taxRate = Number(item.tax_rate || 20);
      const taxAmount = itemTotal - (itemTotal / (1 + taxRate / 100));
      const netPrice = itemTotal - taxAmount;

      await client.query(
        `INSERT INTO sales_invoice_items 
         (sales_invoice_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [invoiceId, item.product_id, item.product_name, item.barcode || '', item.quantity, (netPrice / item.quantity), taxRate, taxAmount, itemTotal]
      );
    }

    // 5. Create Sale Payment record
    const paymentCheck = await client.query("SELECT id FROM sale_payments WHERE sale_id = $1", [saleId]);
    if (paymentCheck.rows.length === 0) {
      await client.query(
        "INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, $2, $3)",
        [saleId, sale.payment_method || 'iyzico', sale.total_amount]
      );
    }

    if (affectedProductIds.length > 0) {
      try {
        const { syncProductStockToMarketplaces } = await import("../src/services/marketplaceSync");
        syncProductStockToMarketplaces(affectedProductIds, storeId, { reason: `web_sale_${saleId}` }).catch(err =>
          console.error("[Web Sale Marketplace Sync Error]:", err?.message || err)
        );
      } catch (syncErr) {
        console.error("[Web Sale Marketplace Sync Import Error]:", syncErr);
      }
    }

    await logAction(storeId, null, "sale_automation", "sales", saleId, `Web siparişi otomatik işlendi: Stok düşüldü, fatura #${invoiceNumber} oluşturuldu.`);

  } catch (error) {
    console.error("Sale Automation Error:", error);
    throw error;
  }
}
