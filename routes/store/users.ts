import express from "express";
import { pool } from "../../models/db";
import bcrypt from "bcryptjs";
import { getAuthorizedStoreId } from "../../middleware/auth";
import { canManageTeamUsers } from "../../src/utils/modulePermissions";

const router = express.Router();

const safeParsePermissions = (raw: any) => {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
};

const serializePermissions = (raw: any): string | null => {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed ? trimmed : null;
  }
  if (typeof raw === "object") {
    return JSON.stringify(raw);
  }
  return null;
};

async function verifyCanManageStoreUsers(req: any, targetStoreId: number): Promise<{ allowed: boolean; status: number; error?: string }> {
  if (!req.user?.id) {
    return { allowed: false, status: 401, error: "Oturum doğrulanamadı." };
  }
  const callerRes = await pool.query(
    "SELECT id, role, store_id, is_active, permissions FROM users WHERE id = $1",
    [req.user.id]
  );
  if (callerRes.rows.length === 0) {
    return { allowed: false, status: 401, error: "Kullanıcı bulunamadı." };
  }
  const caller = callerRes.rows[0];
  if (caller.is_active === false) {
    return { allowed: false, status: 403, error: "Hesabınız pasif durumdadır." };
  }
  if (caller.role !== "superadmin" && Number(caller.store_id) !== Number(targetStoreId)) {
    return { allowed: false, status: 403, error: "Başka bir mağazanın kullanıcılarını yönetemezsiniz." };
  }
  const parsedCaller = {
    ...caller,
    permissions: safeParsePermissions(caller.permissions),
  };
  if (!canManageTeamUsers(parsedCaller)) {
    return { allowed: false, status: 403, error: "Kullanıcı ve yetki yönetimi için yetkiniz bulunmuyor." };
  }
  return { allowed: true, status: 200 };
}

// --- Users Management ---

router.get("/", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  try {
    const result = await pool.query(
      "SELECT id, username, email, role, full_name, name, phone, COALESCE(is_active, true) as is_active, permissions, created_at FROM users WHERE store_id = $1 ORDER BY id ASC",
      [storeId]
    );
    const rows = result.rows.map((r: any) => ({
      ...r,
      permissions: safeParsePermissions(r.permissions),
    }));
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query.storeId);
  const authCheck = await verifyCanManageStoreUsers(req, storeId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  const { username, password, email, role, full_name, name, phone, is_active, permissions } = req.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail || !password || String(password).trim().length < 6) {
    return res.status(400).json({ error: "Geçerli bir e-posta ve en az 6 karakterli şifre zorunludur." });
  }

  const requestedRole = String(role || "custom").toLowerCase();
  const safeRole = requestedRole === "superadmin" ? "custom" : requestedRole;

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const displayName = (full_name || name || normalizedEmail.split("@")[0]).trim();
  const userUsername = (username || normalizedEmail.split("@")[0]).trim();
  const activeStatus = is_active !== undefined ? Boolean(is_active) : true;
  const permsStr = serializePermissions(permissions);

  try {
    const result = await pool.query(
      "INSERT INTO users (store_id, username, password, email, role, full_name, name, phone, is_active, permissions) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id, username, email, role, full_name, name, phone, is_active, permissions, created_at",
      [storeId, userUsername, hashedPassword, normalizedEmail, safeRole, displayName, displayName, phone || null, activeStatus, permsStr]
    );
    const row = result.rows[0];
    res.status(201).json({
      ...row,
      permissions: safeParsePermissions(row.permissions),
    });
  } catch (err: any) {
    if (String(err.message || "").toLowerCase().includes("duplicate") || err.code === "23505") {
      return res.status(400).json({ error: "Bu e-posta adresi sistemde zaten kayıtlı." });
    }
    res.status(400).json({ error: err.message });
  }
});

router.put("/:id", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query.storeId);
  const authCheck = await verifyCanManageStoreUsers(req, storeId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  const { id } = req.params;
  const { username, password, email, role, full_name, name, phone, is_active, permissions } = req.body || {};

  try {
    const existingRes = await pool.query(
      "SELECT id, role, email FROM users WHERE id = $1 AND store_id = $2",
      [id, storeId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Kullanıcı bulunamadı." });
    }
    if (existingRes.rows[0].role === "superadmin" && req.user?.role !== "superadmin") {
      return res.status(403).json({ error: "Sistem yöneticisi düzenlenemez." });
    }

    const normalizedEmail = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : existingRes.rows[0].email;
    const displayName = (full_name || name || normalizedEmail.split("@")[0]).trim();
    const activeStatus = is_active !== undefined ? Boolean(is_active) : true;
    const permsStr = serializePermissions(permissions);
    const requestedRole = String(role || existingRes.rows[0].role || "custom").toLowerCase();
    const safeRole = requestedRole === "superadmin" && req.user?.role !== "superadmin" ? existingRes.rows[0].role : requestedRole;

    if (password && String(password).trim().length > 0) {
      if (String(password).trim().length < 6) {
        return res.status(400).json({ error: "Yeni şifre en az 6 karakter olmalıdır." });
      }
      const hashedPassword = await bcrypt.hash(String(password).trim(), 10);
      await pool.query(
        "UPDATE users SET username = $1, password = $2, email = $3, role = $4, full_name = $5, name = $6, phone = $7, is_active = $8, permissions = $9 WHERE id = $10 AND store_id = $11",
        [username || normalizedEmail.split("@")[0], hashedPassword, normalizedEmail, safeRole, displayName, displayName, phone || null, activeStatus, permsStr, id, storeId]
      );
    } else {
      await pool.query(
        "UPDATE users SET username = $1, email = $2, role = $3, full_name = $4, name = $5, phone = $6, is_active = $7, permissions = $8 WHERE id = $9 AND store_id = $10",
        [username || normalizedEmail.split("@")[0], normalizedEmail, safeRole, displayName, displayName, phone || null, activeStatus, permsStr, id, storeId]
      );
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/:id/toggle-status", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.body?.storeId || req.query.storeId);
  const authCheck = await verifyCanManageStoreUsers(req, storeId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  const { id } = req.params;
  const { is_active } = req.body || {};

  try {
    await pool.query(
      "UPDATE users SET is_active = $1 WHERE id = $2 AND store_id = $3 AND role != 'superadmin'",
      [Boolean(is_active), id, storeId]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", async (req: any, res) => {
  const storeId = getAuthorizedStoreId(req, req.query.storeId);
  const authCheck = await verifyCanManageStoreUsers(req, storeId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }
  await pool.query("DELETE FROM users WHERE id = $1 AND store_id = $2 AND role != 'superadmin'", [req.params.id, storeId]);
  res.json({ success: true });
});

export default router;
