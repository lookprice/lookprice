import express from "express";
import { pool } from "../../models/db";
import { getAuthorizedStoreId } from "./utils";

const router = express.Router();

const parseCleanStoreIdParam = (val: any) => {
    if (val === undefined || val === null) return undefined;
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'undefined' || str.toLowerCase() === 'null') return undefined;
    return str;
};

const normalizeTableToken = (val: any) =>
    String(val || '')
        .replace(/^Masa\s+/i, '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '');

// Restaurant Tables handlers
const getTables = async (req: any, res: any) => {
    const storeId = await getAuthorizedStoreId(req, parseCleanStoreIdParam(req.query.storeId));
    if (!storeId || Number(storeId) <= 0) {
        return res.status(400).json({ error: "Store ID required" });
    }
    try {
        const storeRes = await pool.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
        if (storeRes.rows.length === 0) {
            return res.status(404).json({ error: "Store not found" });
        }
        let targetTableCount = 12;
        let branding = storeRes.rows[0].branding;
        if (typeof branding === 'string') {
            try { branding = JSON.parse(branding); } catch (e) {}
        }
        const settings = branding?.page_layout_settings;
        if (settings && settings.table_count) {
            const parsedCount = parseInt(settings.table_count, 10);
            if (!isNaN(parsedCount) && parsedCount > 0) {
                targetTableCount = parsedCount;
            }
        }

        let result = await pool.query("SELECT * FROM restaurant_tables WHERE store_id = $1 ORDER BY id ASC", [storeId]);

        if (result.rows.length !== targetTableCount) {
            if (result.rows.length < targetTableCount) {
                for (let i = result.rows.length + 1; i <= targetTableCount; i++) {
                    const tableNumber = String(i);
                    const existing = result.rows.find((t: any) => t.table_number === tableNumber);
                    if (!existing) {
                        await pool.query("INSERT INTO restaurant_tables (store_id, table_number, status) VALUES ($1, $2, 'empty')", [storeId, tableNumber]);
                    }
                }
            }
            result = await pool.query("SELECT * FROM restaurant_tables WHERE store_id = $1 ORDER BY id ASC", [storeId]);
        }

        const pendingSalesRes = await pool.query(
            "SELECT DISTINCT customer_name, restaurant_table_id FROM sales WHERE store_id = $1 AND status = 'pending'",
            [storeId]
        );
        const normalize = (str: string) => str ? str.toLowerCase().replace(/\s+/g, '') : '';
        const pendingTableNames = pendingSalesRes.rows.map((s: any) => normalize(s.customer_name));
        const pendingTableIds = new Set(pendingSalesRes.rows.filter((s: any) => s.restaurant_table_id !== null).map((s: any) => s.restaurant_table_id));

        for (const row of result.rows) {
            const num = row.table_number;
            const isOccupied = pendingTableIds.has(row.id) || pendingTableNames.some(name => {
                if (!name) return false;
                const normNum = normalize(num);
                return name === normNum || name === `masa${normNum}` || name.includes(`masa${normNum}`) || name === `table${normNum}`;
            });
            row.status = isOccupied ? 'occupied' : 'empty';
        }

        const sortedRows = result.rows.sort((a: any, b: any) => {
            const numA = parseInt(a.table_number, 10);
            const numB = parseInt(b.table_number, 10);
            if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
            return a.table_number.localeCompare(b.table_number);
        });

        const finalRows = sortedRows.filter((r: any, idx: number) => {
            if (idx < targetTableCount) return true;
            return r.status === 'occupied';
        });

        res.json(finalRows);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

const postTable = async (req: any, res: any) => {
    const storeId = await getAuthorizedStoreId(req, parseCleanStoreIdParam(req.body?.storeId || req.query?.storeId));
    if (!storeId || Number(storeId) <= 0) {
        return res.status(400).json({ error: "Store ID required" });
    }
    const { tableNumber } = req.body;
    try {
        const result = await pool.query("INSERT INTO restaurant_tables (store_id, table_number) VALUES ($1, $2) RETURNING *", [storeId, tableNumber]);
        res.status(201).json(result.rows[0]);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

const putTable = async (req: any, res: any) => {
    const { id } = req.params;
    const { status } = req.body;
    const storeId = await getAuthorizedStoreId(req, parseCleanStoreIdParam(req.body?.storeId || req.query?.storeId));
    if (!storeId || Number(storeId) <= 0) {
        return res.status(400).json({ error: "Store ID required" });
    }
    try {
        const result = await pool.query("UPDATE restaurant_tables SET status = $1 WHERE id = $2 AND store_id = $3 RETURNING *", [status, id, storeId]);
        if (result.rows.length === 0) return res.status(404).json({ error: "Table not found" });
        res.json(result.rows[0]);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const executeRestaurantTableTransfer = async (req: any, res: any) => {
    const storeId = await getAuthorizedStoreId(req, parseCleanStoreIdParam(req.body?.storeId || req.query?.storeId));
    if (!storeId || Number(storeId) <= 0) {
        return res.status(400).json({ error: "Store ID required" });
    }

    const { fromTableId, fromTableNumber, toTableId, toTableNumber, saleId } = req.body || {};
    if (!toTableId && !toTableNumber) {
        return res.status(400).json({ error: "Target table ID is required" });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        let toTableRow: any = null;
        if (toTableId) {
            const toRes = await client.query(
                "SELECT id, table_number FROM restaurant_tables WHERE id = $1 AND store_id = $2 LIMIT 1",
                [Number(toTableId), storeId]
            );
            toTableRow = toRes.rows[0] || null;
        }
        if (!toTableRow && toTableNumber) {
            const cleanTarget = String(toTableNumber).replace(/^Masa\s+/i, '').trim();
            const toRes = await client.query(
                "SELECT id, table_number FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3) LIMIT 1",
                [storeId, String(toTableNumber).trim(), cleanTarget]
            );
            toTableRow = toRes.rows[0] || null;
        }

        if (!toTableRow) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Hedef masa bulunamadı." });
        }

        const resolvedToTableId = Number(toTableRow.id);
        const cleanToNum = String(toTableRow.table_number).replace(/^Masa\s+/i, '').trim();
        const targetCustomerLabel = /^Garson/i.test(String(toTableRow.table_number))
            ? String(toTableRow.table_number).trim()
            : `Masa ${cleanToNum}`;
        const normToNum = normalizeTableToken(toTableRow.table_number);

        // Verify destination table is not already occupied by another pending sale
        const destOccupiedRes = await client.query(
            `SELECT id FROM sales
             WHERE store_id = $1
               AND status = 'pending'
               AND ($2::int IS NULL OR id <> $2)
               AND (
                 restaurant_table_id = $3
                 OR LOWER(REPLACE(COALESCE(customer_name, ''), ' ', '')) IN ($4, $5, $6)
               )
             LIMIT 1`,
            [
                storeId,
                saleId ? Number(saleId) : null,
                resolvedToTableId,
                normToNum,
                `masa${normToNum}`,
                `table${normToNum}`
            ]
        );
        if (destOccupiedRes.rows.length > 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({ error: "Hedef masa şu anda dolu. Lütfen boş bir masa seçin." });
        }

        // Resolve source table row if provided
        let resolvedFromTableId: number | null = fromTableId ? Number(fromTableId) : null;
        let resolvedFromTableNum: string | null = fromTableNumber ? String(fromTableNumber).trim() : null;

        if (resolvedFromTableId) {
            const fromRes = await client.query(
                "SELECT id, table_number FROM restaurant_tables WHERE id = $1 AND store_id = $2 LIMIT 1",
                [resolvedFromTableId, storeId]
            );
            if (fromRes.rows[0]) {
                resolvedFromTableNum = fromRes.rows[0].table_number;
            } else {
                resolvedFromTableId = null;
            }
        } else if (resolvedFromTableNum && !/garson|waiter/i.test(resolvedFromTableNum)) {
            const cleanFrom = resolvedFromTableNum.replace(/^Masa\s+/i, '').trim();
            const fromRes = await client.query(
                "SELECT id, table_number FROM restaurant_tables WHERE store_id = $1 AND (table_number = $2 OR table_number = $3) LIMIT 1",
                [storeId, resolvedFromTableNum, cleanFrom]
            );
            if (fromRes.rows[0]) {
                resolvedFromTableId = Number(fromRes.rows[0].id);
                resolvedFromTableNum = fromRes.rows[0].table_number;
            }
        }

        let movedIds: number[] = [];

        // 1. Direct match by saleId
        if (saleId) {
            const updRes = await client.query(
                `UPDATE sales
                 SET restaurant_table_id = $1,
                     customer_name = $2,
                     notes = CASE
                       WHEN notes ~ '^Masa\\s+[^\\n]+\\s+Adisyonu$' THEN $3
                       ELSE notes
                     END
                 WHERE id = $4 AND store_id = $5 AND status = 'pending'
                 RETURNING id, restaurant_table_id`,
                [resolvedToTableId, targetCustomerLabel, `${targetCustomerLabel} Adisyonu`, Number(saleId), storeId]
            );
            movedIds = updRes.rows.map((r: any) => Number(r.id));
        }

        // 2. Fallback match by source table (ID or normalized customer_name) if saleId wasn't provided or didn't match
        if (movedIds.length === 0 && resolvedFromTableId) {
            const normFromNum = normalizeTableToken(resolvedFromTableNum);
            const updRes = await client.query(
                `UPDATE sales
                 SET restaurant_table_id = $1,
                     customer_name = $2,
                     notes = CASE
                       WHEN notes ~ '^Masa\\s+[^\\n]+\\s+Adisyonu$' THEN $3
                       ELSE notes
                     END
                 WHERE store_id = $4
                   AND status = 'pending'
                   AND (
                     restaurant_table_id = $5
                     OR (
                       $6 <> ''
                       AND LOWER(REPLACE(COALESCE(customer_name, ''), ' ', '')) IN ($6, $7, $8)
                     )
                   )
                 RETURNING id`,
                [
                    resolvedToTableId,
                    targetCustomerLabel,
                    `${targetCustomerLabel} Adisyonu`,
                    storeId,
                    resolvedFromTableId,
                    normFromNum,
                    `masa${normFromNum}`,
                    `table${normFromNum}`
                ]
            );
            movedIds = updRes.rows.map((r: any) => Number(r.id));
        }

        // 3. Fallback match for Garson / Walk-up orders when source was unassigned
        if (movedIds.length === 0 && (!resolvedFromTableId || /garson|waiter/i.test(resolvedFromTableNum || ''))) {
            const updRes = await client.query(
                `UPDATE sales
                 SET restaurant_table_id = $1,
                     customer_name = $2
                 WHERE store_id = $3
                   AND status = 'pending'
                   AND (
                     restaurant_table_id IS NULL
                     OR LOWER(COALESCE(customer_name, '')) LIKE '%garson%'
                     OR customer_name = 'Masa Siparişi'
                   )
                 RETURNING id`,
                [resolvedToTableId, targetCustomerLabel, storeId]
            );
            movedIds = updRes.rows.map((r: any) => Number(r.id));
        }

        if (movedIds.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                error: "Taşınacak açık adisyon bulunamadı."
            });
        }

        // Update source table status to empty if no pending sales remain on it
        if (resolvedFromTableId) {
            const remRes = await client.query(
                "SELECT id FROM sales WHERE restaurant_table_id = $1 AND store_id = $2 AND status = 'pending' LIMIT 1",
                [resolvedFromTableId, storeId]
            );
            if (remRes.rows.length === 0) {
                await client.query(
                    "UPDATE restaurant_tables SET status = 'empty' WHERE id = $1 AND store_id = $2",
                    [resolvedFromTableId, storeId]
                );
            }
        }

        // Mark target table occupied
        await client.query(
            "UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1 AND store_id = $2",
            [resolvedToTableId, storeId]
        );

        await client.query("COMMIT");
        res.json({
            success: true,
            movedCount: movedIds.length,
            movedSaleIds: movedIds,
            toTableId: resolvedToTableId,
            toTableNumber: toTableRow.table_number,
            targetLabel: targetCustomerLabel,
            message: "Table transferred successfully"
        });
    } catch (error: any) {
        await client.query("ROLLBACK");
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
};

// Mount handlers on both base paths and /tables paths
router.get("/", getTables);
router.get("/tables", getTables);

router.post("/", postTable);
router.post("/tables", postTable);

router.put("/:id", putTable);
router.put("/tables/:id", putTable);

router.post("/tables/transfer", executeRestaurantTableTransfer);

export default router;
