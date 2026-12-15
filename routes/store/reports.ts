import express from "express";
import { pool } from "../../models/db";
import { ensureTreasurySchema } from "./treasurySync";

const router = express.Router();

// --- POS Daily Report ---

router.get("/daily-sales", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  const { startDate, endDate } = req.query;
  
  try {
    const start = startDate ? new Date(startDate as string) : new Date();
    start.setHours(0, 0, 0, 0);
    const end = endDate ? new Date(endDate as string) : new Date();
    end.setHours(23, 59, 59, 999);

    const summaryQuery = `
      SELECT 
        sp.payment_method, 
        SUM(sp.amount)::FLOAT as total_amount, 
        COUNT(DISTINCT sp.sale_id)::INT as transaction_count
      FROM sale_payments sp
      JOIN sales s ON sp.sale_id = s.id
      WHERE s.store_id = $1 
        AND s.status = 'completed'
        AND s.created_at >= $2 
        AND s.created_at <= $3
      GROUP BY sp.payment_method
    `;
    const summaryRes = await pool.query(summaryQuery, [storeId, start, end]);

    const detailsQuery = `
      SELECT 
        s.created_at,
        s.customer_name,
        sp.amount,
        sp.payment_method,
        s.source,
        s.id as sale_id
      FROM sale_payments sp
      JOIN sales s ON sp.sale_id = s.id
      WHERE s.store_id = $1 
        AND s.status = 'completed'
        AND s.created_at >= $2 
        AND s.created_at <= $3
      ORDER BY s.created_at DESC
    `;
    const detailsRes = await pool.query(detailsQuery, [storeId, start, end]);

    res.json({
      success: true,
      summary: summaryRes.rows,
      details: detailsRes.rows
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/pos-daily", async (req: any, res) => {
  const storeId = req.user?.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user?.store_id;
  const { date, startDate, endDate } = req.query;
  
  try {
    if (!req.user) {
        console.log("DEBUG: req.user is undefined!");
        return res.status(401).json({ error: "Unauthorized" });
    }
    const today = new Date().toISOString().split('T')[0];
    const targetStart = (startDate as string) || (date as string) || today;
    const targetEnd = (endDate as string) || (date as string) || targetStart;

    await ensureTreasurySchema(pool);

    // Combined payments (Restaurant + Hotel) grouped by method and actual collected currency
    const paymentQuery = `
      SELECT 
        COALESCE(sp.payment_method, s.payment_method, 'cash') as payment_method, 
        UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) as currency,
        SUM(COALESCE(sp.amount, s.total_amount))::FLOAT as total_amount,
        SUM(COALESCE(sp.base_amount, sp.amount, s.total_amount))::FLOAT as base_total_amount,
        COUNT(DISTINCT s.id)::INT as transaction_count
      FROM sales s
      LEFT JOIN sale_payments sp ON sp.sale_id = s.id
      WHERE s.store_id = $1 
        AND s.status IN ('completed', 'paid')
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      GROUP BY COALESCE(sp.payment_method, s.payment_method, 'cash'), UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY'))
    `;
    const paymentRes = await pool.query(paymentQuery, [storeId, targetStart, targetEnd]);

    // Restaurant-only payments grouped by method and actual collected currency
    const restaurantPaymentQuery = `
      SELECT 
        COALESCE(sp.payment_method, s.payment_method, 'cash') as payment_method, 
        UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) as currency,
        SUM(COALESCE(sp.amount, s.total_amount))::FLOAT as total_amount,
        SUM(COALESCE(sp.base_amount, sp.amount, s.total_amount))::FLOAT as base_total_amount,
        COUNT(DISTINCT s.id)::INT as transaction_count
      FROM sales s
      LEFT JOIN sale_payments sp ON sp.sale_id = s.id
      WHERE s.store_id = $1 
        AND s.status IN ('completed', 'paid')
        AND COALESCE(s.source, 'pos') != 'hotel'
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      GROUP BY COALESCE(sp.payment_method, s.payment_method, 'cash'), UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY'))
    `;
    const restaurantPaymentRes = await pool.query(restaurantPaymentQuery, [storeId, targetStart, targetEnd]);

    // Cash vault & currency breakdown for operator Z-Report reconciliation
    const cashVaultQuery = `
      SELECT
        COALESCE(NULLIF(sp.account_name, ''), UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) || ' Nakit Kasa') as account_name,
        COALESCE(sp.payment_method, s.payment_method, 'cash') as payment_method,
        UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) as currency,
        SUM(COALESCE(sp.amount, s.total_amount))::FLOAT as total_amount,
        SUM(COALESCE(sp.base_amount, sp.amount, s.total_amount))::FLOAT as base_total_amount,
        COUNT(DISTINCT s.id)::INT as transaction_count
      FROM sales s
      LEFT JOIN sale_payments sp ON sp.sale_id = s.id
      WHERE s.store_id = $1
        AND s.status IN ('completed', 'paid')
        AND COALESCE(s.source, 'pos') != 'hotel'
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      GROUP BY
        COALESCE(NULLIF(sp.account_name, ''), UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) || ' Nakit Kasa'),
        COALESCE(sp.payment_method, s.payment_method, 'cash'),
        UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY'))
      ORDER BY currency ASC, payment_method ASC
    `;
    const cashVaultRes = await pool.query(cashVaultQuery, [storeId, targetStart, targetEnd]);

    // Hotel-only payments grouped by method and currency
    const hotelPaymentQuery = `
      SELECT 
        COALESCE(sp.payment_method, s.payment_method, 'cash') as payment_method, 
        UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY')) as currency,
        SUM(COALESCE(sp.amount, s.total_amount))::FLOAT as total_amount,
        SUM(COALESCE(sp.base_amount, sp.amount, s.total_amount))::FLOAT as base_total_amount,
        COUNT(DISTINCT s.id)::INT as transaction_count
      FROM sales s
      LEFT JOIN sale_payments sp ON sp.sale_id = s.id
      WHERE s.store_id = $1 
        AND s.status IN ('completed', 'paid')
        AND s.source = 'hotel'
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      GROUP BY COALESCE(sp.payment_method, s.payment_method, 'cash'), UPPER(COALESCE(NULLIF(sp.currency, ''), s.currency, 'TRY'))
    `;
    const hotelPaymentRes = await pool.query(hotelPaymentQuery, [storeId, targetStart, targetEnd]);

    // Hotel-only sales details (which room, boarding type, guest name, collected amount, currency, and payment method)
    const hotelSalesQuery = `
      SELECT 
        s.id,
        s.created_at,
        s.total_amount::FLOAT as total_amount,
        s.currency,
        s.customer_name,
        s.payment_method,
        s.notes
      FROM sales s
      WHERE s.store_id = $1
        AND s.status IN ('completed', 'paid')
        AND s.source = 'hotel'
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      ORDER BY s.created_at DESC
    `;
    const hotelSalesRes = await pool.query(hotelSalesQuery, [storeId, targetStart, targetEnd]);

    // Restaurant/POS product sales
    const productQuery = `
      SELECT 
        COALESCE(NULLIF(TRIM(p.name), ''), NULLIF(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(si.product_name, '^[0-9]+[.)\\s-]+', ''), '\\s*\\([^()]*\\)\\s*$', '')), ''), TRIM(si.product_name)) as product_name, 
        SUM(si.quantity)::FLOAT as total_quantity, 
        SUM(si.quantity * si.unit_price)::FLOAT as total_revenue
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      LEFT JOIN products p ON si.product_id = p.id
      WHERE s.store_id = $1 
        AND s.status IN ('completed', 'paid')
        AND COALESCE(s.source, 'pos') != 'hotel'
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
      GROUP BY COALESCE(NULLIF(TRIM(p.name), ''), NULLIF(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(si.product_name, '^[0-9]+[.)\\s-]+', ''), '\\s*\\([^()]*\\)\\s*$', '')), ''), TRIM(si.product_name))
      ORDER BY total_quantity DESC
    `;
    const productRes = await pool.query(productQuery, [storeId, targetStart, targetEnd]);

    const totalSalesQuery = `
      SELECT 
        COUNT(s.id)::INT as total_sales_count,
        COALESCE(SUM(s.total_amount), 0)::FLOAT as grand_total
      FROM sales s
      WHERE s.store_id = $1
        AND s.status IN ('completed', 'paid')
        AND (s.created_at::date >= $2::date AND s.created_at::date <= $3::date)
    `;
    const totalSalesRes = await pool.query(totalSalesQuery, [storeId, targetStart, targetEnd]);

    res.json({
      success: true,
      date: targetStart === targetEnd ? targetStart : `${targetStart} - ${targetEnd}`,
      startDate: targetStart,
      endDate: targetEnd,
      isRange: targetStart !== targetEnd,
      payments: paymentRes.rows,
      restaurant_payments: restaurantPaymentRes.rows,
      cash_vault_breakdown: cashVaultRes.rows,
      hotel_payments: hotelPaymentRes.rows,
      hotel_sales: hotelSalesRes.rows,
      products: productRes.rows,
      total_sales: totalSalesRes.rows[0]?.total_sales_count || 0,
      grand_total: totalSalesRes.rows[0]?.grand_total || 0
    });
  } catch (err: any) {
    console.error("DEBUG: pos-daily error:", err);
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

router.get("/test-db", async (req: any, res) => {
    try {
        const result = await pool.query("SELECT * FROM sale_payments LIMIT 1");
        res.json({ success: true, count: result.rows.length });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});


// --- Analytics Dashboard ---

router.get("/analytics", async (req: any, res) => {
  const storeId = req.user.role === "superadmin" ? (req.query.storeId || req.user.store_id) : req.user.store_id;
  if (!storeId) return res.status(400).json({ error: "Store ID required" });

  try {
    const { startDate, endDate } = req.query;
    
    const currentMonthStart = startDate ? new Date(startDate as string) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const currentMonthEnd = endDate ? new Date(endDate as string) : new Date();
    if (endDate) currentMonthEnd.setHours(23, 59, 59, 999);

    const totalScans = (await pool.query("SELECT COUNT(*)::INT as count FROM scan_logs WHERE store_id = $1", [storeId])).rows[0].count;
    const monthlyScans = (await pool.query("SELECT COUNT(*)::INT as count FROM scan_logs WHERE store_id = $1 AND created_at BETWEEN $2 AND $3", [storeId, currentMonthStart, currentMonthEnd])).rows[0].count;
    const totalProducts = (await pool.query("SELECT COUNT(*)::INT as count FROM products WHERE store_id = $1", [storeId])).rows[0].count;
    const lowStockCount = (await pool.query("SELECT COUNT(*)::INT as count FROM products WHERE store_id = $1 AND COALESCE(product_type, 'product') NOT IN ('service', 'menu_item') AND stock_quantity <= min_stock_level", [storeId])).rows[0].count;
    
    const salesMatrahQuery = `
      SELECT SUM(amount)::FLOAT as amount FROM (
        SELECT SUM(total_amount * COALESCE(exchange_rate, 1)) as amount 
        FROM sales_invoices 
        WHERE store_id = $1 AND status != 'cancelled' AND invoice_date BETWEEN $2 AND $3
        UNION ALL
        SELECT SUM(total_amount) as amount 
        FROM sales 
        WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
        AND id NOT IN (SELECT COALESCE(sale_id, -1) FROM sales_invoices WHERE store_id = $1)
      ) combined
    `;
    const monthlySalesAmount = (await pool.query(salesMatrahQuery, [storeId, currentMonthStart, currentMonthEnd])).rows[0].amount || 0;

    const totalSalesMatrahQuery = `
      SELECT SUM(amount)::FLOAT as amount FROM (
        SELECT SUM(total_amount * COALESCE(exchange_rate, 1)) as amount 
        FROM sales_invoices 
        WHERE store_id = $1 AND status != 'cancelled'
        UNION ALL
        SELECT SUM(total_amount) as amount 
        FROM sales 
        WHERE store_id = $1 AND status = 'completed'
        AND id NOT IN (SELECT COALESCE(sale_id, -1) FROM sales_invoices WHERE store_id = $1)
      ) combined
    `;
    const totalSalesAmount = (await pool.query(totalSalesMatrahQuery, [storeId])).rows[0].amount || 0;

    const monthlyPurchaseAmount = (await pool.query(
      "SELECT SUM(total_amount * COALESCE(exchange_rate, 1))::FLOAT as amount FROM purchase_invoices WHERE store_id = $1 AND is_expense = FALSE AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND invoice_date BETWEEN $2 AND $3", 
      [storeId, currentMonthStart, currentMonthEnd]
    )).rows[0].amount || 0;

    const monthlyExpenseAmount = (await pool.query(
      "SELECT SUM(total_amount * COALESCE(exchange_rate, 1))::FLOAT as amount FROM purchase_invoices WHERE store_id = $1 AND is_expense = TRUE AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND invoice_date BETWEEN $2 AND $3", 
      [storeId, currentMonthStart, currentMonthEnd]
    )).rows[0].amount || 0;

    const expenseCategories = await pool.query(`
      SELECT expense_category as category, SUM(total_amount * COALESCE(exchange_rate, 1))::FLOAT as amount 
      FROM purchase_invoices 
      WHERE store_id = $1 AND is_expense = TRUE AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND invoice_date BETWEEN $2 AND $3
      GROUP BY expense_category
      ORDER BY amount DESC
    `, [storeId, currentMonthStart, currentMonthEnd]);

    const expenseCenters = await pool.query(`
      SELECT COALESCE(pi.expense_center, 'other') as center,
             COALESCE(sec.name, COALESCE(pi.expense_center, 'Diğer')) as name,
             SUM(pi.total_amount * COALESCE(pi.exchange_rate, 1))::FLOAT as amount
      FROM purchase_invoices pi
      LEFT JOIN store_expense_centers sec
        ON sec.store_id = pi.store_id AND sec.key = pi.expense_center
      WHERE pi.store_id = $1 AND pi.is_expense = TRUE AND LOWER(TRIM(COALESCE(pi.status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND pi.invoice_date BETWEEN $2 AND $3
      GROUP BY COALESCE(pi.expense_center, 'other'), COALESCE(sec.name, COALESCE(pi.expense_center, 'Diğer'))
      ORDER BY amount DESC
    `, [storeId, currentMonthStart, currentMonthEnd]);

    const monthlyHistory = [];
    for (let i = 0; i < 12; i++) {
        const monthStart = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
        const monthEnd = new Date(new Date().getFullYear(), new Date().getMonth() - i + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);
        
        const sales = (await pool.query(`
            SELECT SUM(amount)::FLOAT as amount FROM (
              SELECT SUM(total_amount * COALESCE(exchange_rate, 1)) as amount 
              FROM sales_invoices 
              WHERE store_id = $1 AND status != 'cancelled' AND invoice_date BETWEEN $2 AND $3
              UNION ALL
              SELECT SUM(total_amount) as amount 
              FROM sales 
              WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
              AND id NOT IN (SELECT COALESCE(sale_id, -1) FROM sales_invoices WHERE store_id = $1)
            ) combined
        `, [storeId, monthStart, monthEnd])).rows[0].amount || 0;

        const purchases = (await pool.query(
            "SELECT SUM(total_amount * COALESCE(exchange_rate, 1))::FLOAT as amount FROM purchase_invoices WHERE store_id = $1 AND is_expense = FALSE AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND invoice_date BETWEEN $2 AND $3",
            [storeId, monthStart, monthEnd]
        )).rows[0].amount || 0;

        const expenses = (await pool.query(
            "SELECT SUM(total_amount * COALESCE(exchange_rate, 1))::FLOAT as amount FROM purchase_invoices WHERE store_id = $1 AND is_expense = TRUE AND LOWER(TRIM(COALESCE(status, ''))) NOT IN ('cancelled', 'canceled', 'iptal', 'iptal edildi', 'rejected', 'reddedildi') AND invoice_date BETWEEN $2 AND $3",
            [storeId, monthStart, monthEnd]
        )).rows[0].amount || 0;

        monthlyHistory.push({
            period: monthStart.toLocaleString('tr-TR', { month: 'long', year: 'numeric' }),
            sales_matrah: sales,
            purchase_matrah: purchases,
            expense_total: expenses,
            net_volume: sales - purchases - expenses
        });
    }

    const totalImpressions = (await pool.query("SELECT COUNT(*)::INT as count FROM store_analytics_events WHERE store_id = $1 AND event_type = 'impression'", [storeId])).rows[0].count;
    const totalDetailViews = (await pool.query("SELECT COUNT(*)::INT as count FROM store_analytics_events WHERE store_id = $1 AND event_type = 'view'", [storeId])).rows[0].count;
    const whatsappClicks = (await pool.query("SELECT COUNT(*)::INT as count FROM store_analytics_events WHERE store_id = $1 AND event_type = 'whatsapp_click'", [storeId])).rows[0].count;
    const phoneClicks = (await pool.query("SELECT COUNT(*)::INT as count FROM store_analytics_events WHERE store_id = $1 AND event_type = 'phone_click'", [storeId])).rows[0].count;

    const dailyEvents = await pool.query(`
      SELECT TO_CHAR(d.date, 'DD/MM') as date, 
             COALESCE(imp.count, 0)::INT as impressions,
             COALESCE(clk.count, 0)::INT as clicks
      FROM (
        SELECT (CURRENT_DATE - (n || ' days')::INTERVAL)::DATE as date
        FROM generate_series(0, 6) n
      ) d
      LEFT JOIN (
        SELECT DATE(created_at) as ev_date, COUNT(*)::INT as count
        FROM store_analytics_events
        WHERE store_id = $1 AND event_type = 'impression'
        GROUP BY DATE(created_at)
      ) imp ON d.date = imp.ev_date
      LEFT JOIN (
        SELECT DATE(created_at) as ev_date, COUNT(*)::INT as count
        FROM store_analytics_events
        WHERE store_id = $1 AND event_type IN ('click', 'whatsapp_click', 'phone_click', 'quote_click')
        GROUP BY DATE(created_at)
      ) clk ON d.date = clk.ev_date
      ORDER BY d.date ASC
    `, [storeId]);

    const dailyScans = await pool.query(`
      SELECT TO_CHAR(d.date, 'DD/MM') as date, COALESCE(s.count, 0)::INT as count FROM (
        SELECT (CURRENT_DATE - (n || ' days')::INTERVAL)::DATE as date
        FROM generate_series(0, 6) n
      ) d
      LEFT JOIN (
        SELECT DATE(created_at) as scan_date, COUNT(*)::INT as count 
        FROM scan_logs 
        WHERE store_id = $1 
        GROUP BY DATE(created_at)
      ) s ON d.date = s.scan_date
      ORDER BY d.date ASC
    `, [storeId]);

    const dailySales = await pool.query(`
      SELECT TO_CHAR(d.date, 'DD/MM') as date, COALESCE(s.amount, 0)::FLOAT as amount FROM (
        SELECT (CURRENT_DATE - (n || ' days')::INTERVAL)::DATE as date
        FROM generate_series(0, 6) n
      ) d
      LEFT JOIN (
        SELECT DATE(created_at) as sale_date, SUM(total_amount) as amount 
        FROM sales 
        WHERE store_id = $1 AND status = 'completed'
        GROUP BY DATE(created_at)
      ) s ON d.date = s.sale_date
      ORDER BY d.date ASC
    `, [storeId]);

    const topProducts = await pool.query(`
      SELECT p.name, p.barcode, COUNT(l.id)::INT as count 
      FROM scan_logs l 
      JOIN products p ON l.product_id = p.id 
      WHERE l.store_id = $1 
      GROUP BY l.product_id, p.name, p.barcode 
      ORDER BY count DESC 
      LIMIT 5
    `, [storeId]);

    const lowStockProducts = await pool.query(`
      SELECT name, barcode, stock_quantity, min_stock_level 
      FROM products 
      WHERE store_id = $1 AND COALESCE(product_type, 'product') NOT IN ('service', 'menu_item') AND stock_quantity <= min_stock_level
      ORDER BY stock_quantity ASC
      LIMIT 5
    `, [storeId]);

    const topCompanies = await pool.query(`
      SELECT c.id, c.title, 
             COALESCE(SUM(CASE WHEN t.type = 'debt' THEN t.amount * COALESCE(t.exchange_rate, 1) ELSE -t.amount * COALESCE(t.exchange_rate, 1) END), 0)::FLOAT as balance
      FROM companies c
      LEFT JOIN current_account_transactions t ON c.id = t.company_id
      WHERE c.store_id = $1
      GROUP BY c.id, c.title
      HAVING COALESCE(SUM(CASE WHEN t.type = 'debt' THEN t.amount * COALESCE(t.exchange_rate, 1) ELSE -t.amount * COALESCE(t.exchange_rate, 1) END), 0) > 0
      ORDER BY balance DESC
      LIMIT 5
    `, [storeId]);

    // Real Estate / Portfolio Analytics
    let totalProperties = 0;
    let activeListings = 0;
    let completedDeals = 0;
    let pendingTasks = 0;
    let statusCounts = { active: 0, optioned: 0, sold_or_rented: 0 };
    let recentActivities = [];
    let prAuditLogs = [];
    let performanceChartData = [];
    let portfolioAlerts = [];
    let strategicInsights = [];

    // Horeca & Restaurant Analytics
    let horecaStats: any = {
      hourly_sales: [],
      payment_methods: [],
      service_types: [],
      top_menu_items: [],
      total_adisyon: 0,
      avg_adisyon: 0,
      cancelled_sales_count: 0,
      cancelled_sales_amount: 0,
      complimentary_items_count: 0,
      complimentary_items_amount: 0,
      total_tables: 0,
      occupied_tables: 0,
    };

    try {
      const hourlyRes = await pool.query(`
        SELECT 
          TO_CHAR(created_at, 'HH24:00') as hour,
          EXTRACT(HOUR FROM created_at)::INT as hour_num,
          SUM(total_amount)::FLOAT as revenue,
          COUNT(id)::INT as count
        FROM sales
        WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
        GROUP BY TO_CHAR(created_at, 'HH24:00'), EXTRACT(HOUR FROM created_at)
        ORDER BY hour_num ASC
      `, [storeId, currentMonthStart, currentMonthEnd]);
      horecaStats.hourly_sales = hourlyRes.rows;

      const paymentRes = await pool.query(`
        SELECT 
          COALESCE(payment_method, 'cash') as method,
          SUM(total_amount)::FLOAT as amount,
          COUNT(id)::INT as count
        FROM sales
        WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
        GROUP BY COALESCE(payment_method, 'cash')
        ORDER BY amount DESC
      `, [storeId, currentMonthStart, currentMonthEnd]);
      horecaStats.payment_methods = paymentRes.rows;

      const serviceRes = await pool.query(`
        SELECT 
          CASE 
            WHEN customer_name ILIKE '%Oda%' THEN 'room'
            WHEN customer_name ILIKE '%Paket%' OR customer_name ILIKE '%Gel-Al%' THEN 'takeaway'
            ELSE 'dine_in'
          END as service_type,
          SUM(total_amount)::FLOAT as amount,
          COUNT(id)::INT as count
        FROM sales
        WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
        GROUP BY 1
      `, [storeId, currentMonthStart, currentMonthEnd]);
      horecaStats.service_types = serviceRes.rows;

      const menuRes = await pool.query(`
        SELECT 
          COALESCE(p.name, NULLIF(REGEXP_REPLACE(si.product_name, '\\s*\\(.*?\\)\\s*$', ''), ''), si.product_name) as name,
          COALESCE(p.category, 'Menü') as category,
          SUM(si.quantity)::INT as count,
          SUM(si.total_price)::FLOAT as revenue
        FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        LEFT JOIN products p ON si.product_id = p.id
        WHERE s.store_id = $1 AND s.status = 'completed' AND s.created_at BETWEEN $2 AND $3
        GROUP BY COALESCE(p.name, NULLIF(REGEXP_REPLACE(si.product_name, '\\s*\\(.*?\\)\\s*$', ''), ''), si.product_name), COALESCE(p.category, 'Menü')
        ORDER BY revenue DESC
        LIMIT 10
      `, [storeId, currentMonthStart, currentMonthEnd]);
      horecaStats.top_menu_items = menuRes.rows;

      const adisyonRes = await pool.query(`
        SELECT 
          COUNT(id)::INT as total_adisyon,
          COALESCE(AVG(total_amount), 0)::FLOAT as avg_adisyon
        FROM sales
        WHERE store_id = $1 AND status = 'completed' AND created_at BETWEEN $2 AND $3
      `, [storeId, currentMonthStart, currentMonthEnd]);
      if (adisyonRes.rows.length > 0) {
        horecaStats.total_adisyon = adisyonRes.rows[0].total_adisyon || 0;
        horecaStats.avg_adisyon = adisyonRes.rows[0].avg_adisyon || 0;
      }

      const cancelledRes = await pool.query(`
        SELECT 
          COUNT(id)::INT as count,
          COALESCE(SUM(total_amount), 0)::FLOAT as amount
        FROM sales
        WHERE store_id = $1 AND status = 'cancelled' AND created_at BETWEEN $2 AND $3
      `, [storeId, currentMonthStart, currentMonthEnd]);
      if (cancelledRes.rows.length > 0) {
        horecaStats.cancelled_sales_count = cancelledRes.rows[0].count || 0;
        horecaStats.cancelled_sales_amount = cancelledRes.rows[0].amount || 0;
      }

      const compRes = await pool.query(`
        SELECT 
          COUNT(si.id)::INT as count,
          COALESCE(SUM(si.quantity * COALESCE(p.price, 0)), 0)::FLOAT as amount
        FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        LEFT JOIN products p ON si.product_id = p.id
        WHERE s.store_id = $1 AND s.created_at BETWEEN $2 AND $3
          AND (si.unit_price = 0 OR s.notes ILIKE '%ikram%' OR si.product_name ILIKE '%ikram%')
      `, [storeId, currentMonthStart, currentMonthEnd]);
      if (compRes.rows.length > 0) {
        horecaStats.complimentary_items_count = compRes.rows[0].count || 0;
        horecaStats.complimentary_items_amount = compRes.rows[0].amount || 0;
      }

      const tablesRes = await pool.query(`
        SELECT 
          COUNT(*)::INT as total_tables,
          COUNT(CASE WHEN status = 'occupied' THEN 1 END)::INT as occupied_tables
        FROM restaurant_tables
        WHERE store_id = $1
      `, [storeId]);
      if (tablesRes.rows.length > 0) {
        horecaStats.total_tables = tablesRes.rows[0].total_tables || 0;
        horecaStats.occupied_tables = tablesRes.rows[0].occupied_tables || 0;
      }
    } catch (horecaErr) {
      console.error("Horeca Analytics Error:", horecaErr);
    }

    try {
      const propertyStatsRes = await pool.query("SELECT status, COUNT(*)::INT as count FROM real_estate_properties WHERE store_id = $1 GROUP BY status", [storeId]);
      const vehicleStatsRes = await pool.query("SELECT status, COUNT(*)::INT as count FROM vehicles WHERE store_id = $1 GROUP BY status", [storeId]);
      
      propertyStatsRes.rows.forEach(row => {
        totalProperties += row.count;
        if (row.status === 'active') { activeListings += row.count; statusCounts.active += row.count; }
        else if (row.status === 'optioned') { statusCounts.optioned += row.count; }
        else if (['sold_or_rented', 'sold', 'rented'].includes(row.status)) { completedDeals += row.count; statusCounts.sold_or_rented += row.count; }
      });

      vehicleStatsRes.rows.forEach(row => {
        totalProperties += row.count;
        if (['active', 'for_sale'].includes(row.status)) { activeListings += row.count; statusCounts.active += row.count; }
        else if (row.status === 'sold') { completedDeals += row.count; statusCounts.sold_or_rented += row.count; }
      });

      const pendingTasksRes = await pool.query("SELECT COUNT(*)::INT as count FROM property_tasks pt JOIN real_estate_properties rp ON pt.property_id = rp.id WHERE rp.store_id = $1 AND pt.status = 'pending'", [storeId]);
      pendingTasks = pendingTasksRes.rows[0]?.count || 0;

      const auditLogsRes = await pool.query(`
        SELECT l.id, l.created_at as timestamp, l.action, l.details, COALESCE(u.username, 'Temsilci') as user
        FROM property_audit_log l
        LEFT JOIN real_estate_properties p ON l.property_id = p.id
        LEFT JOIN users u ON l.changed_by = u.id
        WHERE p.store_id = $1 OR (l.property_id IS NULL AND l.changed_by IN (SELECT id FROM users WHERE store_id = $1))
        ORDER BY l.created_at DESC LIMIT 10
      `, [storeId]);
      
      prAuditLogs = auditLogsRes.rows.map(row => ({
        timestamp: new Date(row.timestamp).toLocaleString('tr-TR'),
        action: row.details || row.action,
        user: row.user
      }));

      const chartDataRes = await pool.query(`
        WITH month_series AS (SELECT DATE_TRUNC('month', CURRENT_DATE - (n * INTERVAL '1 month')) as m_date FROM generate_series(0, 5) n)
        SELECT TO_CHAR(ms.m_date, 'YYYY-MM') as name, COALESCE(SUM(t.amount * CASE WHEN t.type = 'income' THEN 1 ELSE -1 END), 0)::FLOAT as value
        FROM month_series ms LEFT JOIN portfolio_transactions t ON DATE_TRUNC('month', t.date) = ms.m_date AND t.store_id = $1
        GROUP BY ms.m_date ORDER BY ms.m_date ASC
      `, [storeId]);
      
      performanceChartData = chartDataRes.rows.map(row => ({ name: row.name, value: row.value }));

    } catch (reErr) { console.error("Real Estate Analytics Error:", reErr); }

    res.json({
      total_scans: totalScans,
      monthly_scans: monthlyScans,
      total_products: totalProducts,
      low_stock_count: lowStockCount,
      total_sales_amount: totalSalesAmount,
      monthly_sales_amount: monthlySalesAmount,
      monthly_purchase_amount: monthlyPurchaseAmount,
      monthly_expense_amount: monthlyExpenseAmount,
      expense_categories: expenseCategories.rows,
      expense_centers: expenseCenters.rows,
      monthly_history: monthlyHistory,
      daily_scans: dailyScans.rows,
      daily_sales: dailySales.rows,
      top_products: topProducts.rows,
      low_stock_products: lowStockProducts.rows,
      top_companies: topCompanies.rows,
      active_listings: activeListings,
      completed_deals: completedDeals,
      pending_tasks: pendingTasks,
      total_properties: totalProperties,
      status_counts: statusCounts,
      audit_logs: prAuditLogs,
      performance_chart_data: performanceChartData,
      total_impressions: totalImpressions,
      total_detail_views: totalDetailViews,
      whatsapp_clicks: whatsappClicks,
      phone_clicks: phoneClicks,
      daily_events: dailyEvents.rows,
      ...horecaStats
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
