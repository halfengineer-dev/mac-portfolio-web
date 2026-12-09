import crypto from "node:crypto";
import { queryAll, queryOne, runInTransaction } from "./db.js";
import {
  generateRandomToken,
  hashPassword,
  parseCookies,
  sanitizePlainText,
  sanitizeSlug,
  sha256Hex,
  verifyPassword,
} from "./security.js";

export async function recordAudit(
  db,
  { user = null, action, resourceType, resourceId = null, ip = "", userAgent = "", details = {} }
) {
  const id = `aud-${crypto.randomUUID().slice(0, 12)}`;
  await db.query(
    `INSERT INTO audit_logs (id, admin_user_id, admin_username, action, resource_type, resource_id, ip_address, user_agent, details_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
    [
      id,
      user?.id || null,
      user?.username || "system",
      action,
      resourceType,
      resourceId,
      String(ip || "").slice(0, 120),
      String(userAgent || "").slice(0, 300),
      JSON.stringify(details || {}),
    ]
  );
}

export async function recordVersion(
  db,
  { entityType, entityId, operation, summary, previous = null, next = null, user = null }
) {
  const id = `ver-${crypto.randomUUID().slice(0, 12)}`;
  await db.query(
    `INSERT INTO content_versions (id, entity_type, entity_id, operation, summary, previous_json, next_json, admin_user_id, admin_username)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9)`,
    [
      id,
      entityType,
      entityId,
      operation,
      summary,
      previous !== null ? JSON.stringify(previous) : null,
      next !== null ? JSON.stringify(next) : null,
      user?.id || null,
      user?.username || "system",
    ]
  );
  return id;
}

export async function getAuthStatus(db) {
  const row = await queryOne(db, "SELECT COUNT(*)::int AS cnt FROM admin_users");
  return {
    initialized: (row?.cnt || 0) > 0,
    userCount: row?.cnt || 0,
  };
}

function normalizePhone(raw) {
  const cleaned = String(raw || "").replace(/[^\d+]/g, "").trim();
  return cleaned.length >= 6 ? cleaned : null;
}

export async function setupInitialAdmin(db, { email, username, phone, displayName, password }, config, context = {}) {
  const cleanEmail = sanitizePlainText(email, 160).toLowerCase();
  const cleanUsername = sanitizeSlug(username || cleanEmail.split("@")[0], "admin");
  const cleanPhone = normalizePhone(phone);
  const cleanDisplay = sanitizePlainText(displayName || cleanUsername, 80);

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw Object.assign(new Error("Please enter a valid email address."), { statusCode: 400 });
  }
  if (!password || typeof password !== "string" || password.length < 8) {
    throw Object.assign(new Error("Password must be at least 8 characters."), { statusCode: 400 });
  }

  const passwordHash = hashPassword(password);

  const createdUser = await runInTransaction(db, async (client) => {
    await client.query("LOCK TABLE admin_users IN EXCLUSIVE MODE");
    const countRow = await queryOne(client, "SELECT COUNT(*)::int AS cnt FROM admin_users");
    if ((countRow?.cnt || 0) > 0) {
      throw Object.assign(new Error("Admin account is already initialized. Please sign in."), {
        statusCode: 403,
      });
    }

    const user = {
      id: `admin-${crypto.randomUUID().slice(0, 12)}`,
      username: cleanUsername,
      email: cleanEmail,
      phone: cleanPhone,
      displayName: cleanDisplay,
      role: "owner",
    };

    await client.query(
      `INSERT INTO admin_users (id, username, email, phone, display_name, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'owner')`,
      [user.id, user.username, user.email, user.phone, user.displayName, passwordHash]
    );

    return user;
  });

  const session = await createAdminSession(db, createdUser.id, config, context);
  await recordAudit(db, {
    user: createdUser,
    action: "admin.setup",
    resourceType: "admin_user",
    resourceId: createdUser.id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { user: createdUser, session };
}

export async function createAdminSession(db, userId, config, context = {}) {
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const csrfToken = generateRandomToken(24);
  const sessionId = `sess-${crypto.randomUUID().slice(0, 12)}`;
  const expiresAt = Date.now() + config.sessionTtlMs;

  await db.query(
    `INSERT INTO admin_sessions (id, user_id, token_hash, csrf_token, ip_address, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      sessionId,
      userId,
      tokenHash,
      csrfToken,
      String(context.ip || "").slice(0, 120),
      String(context.userAgent || "").slice(0, 300),
      expiresAt,
    ]
  );

  return {
    id: sessionId,
    rawToken,
    csrfToken,
    expiresAt,
  };
}

export async function loginAdmin(db, { identifier, password }, config, context = {}) {
  const cleanId = sanitizePlainText(identifier, 160).toLowerCase();
  const phoneLookup = normalizePhone(cleanId);
  if (!cleanId || typeof password !== "string" || !password) {
    throw Object.assign(new Error("Phone number, email, or username and password are required."), { statusCode: 400 });
  }

  const userRow = await queryOne(
    db,
    `SELECT id, username, email, phone, display_name, password_hash, role
     FROM admin_users
     WHERE LOWER(email) = $1 OR LOWER(username) = $1 OR ($2::text IS NOT NULL AND phone = $2)
     LIMIT 1`,
    [cleanId, phoneLookup]
  );

  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    await recordAudit(db, {
      user: userRow ? { id: userRow.id, username: userRow.username } : null,
      action: "admin.login_failed",
      resourceType: "auth",
      resourceId: cleanId,
      ip: context.ip,
      userAgent: context.userAgent,
      details: { identifier: cleanId },
    });
    throw Object.assign(new Error("Invalid credentials."), { statusCode: 401 });
  }

  const user = {
    id: userRow.id,
    username: userRow.username,
    email: userRow.email,
    phone: userRow.phone || null,
    displayName: userRow.display_name,
    role: userRow.role,
  };

  await db.query("UPDATE admin_users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1", [
    user.id,
  ]);

  const session = await createAdminSession(db, user.id, config, context);
  await recordAudit(db, {
    user,
    action: "admin.login",
    resourceType: "auth",
    resourceId: session.id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { user, session };
}

export async function authenticateAdminRequest(db, req, config) {
  const cookies = parseCookies(req.headers.cookie || "");
  const rawToken = cookies[config.sessionCookieName];
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const row = await queryOne(
    db,
    `SELECT s.id AS session_id, s.csrf_token, s.expires_at, s.revoked_at,
            u.id AS user_id, u.username, u.email, u.phone, u.display_name, u.role
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1
     LIMIT 1`,
    [tokenHash]
  );

  if (!row || row.revoked_at || Number(row.expires_at) < Date.now()) {
    return null;
  }

  return {
    user: {
      id: row.user_id,
      username: row.username,
      email: row.email,
      phone: row.phone || null,
      displayName: row.display_name,
      role: row.role,
    },
    session: {
      id: row.session_id,
      csrfToken: row.csrf_token,
      expiresAt: Number(row.expires_at),
    },
  };
}

export async function logoutAdminSession(db, sessionId, user, context = {}) {
  if (!sessionId) return;
  await db.query("UPDATE admin_sessions SET revoked_at = NOW() WHERE id = $1", [sessionId]);
  await recordAudit(db, {
    user,
    action: "admin.logout",
    resourceType: "auth",
    resourceId: sessionId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function revokeOtherSessions(db, userId, keepSessionId, user, context = {}) {
  await db.query(
    "UPDATE admin_sessions SET revoked_at = NOW() WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL",
    [userId, keepSessionId || ""]
  );
  await recordAudit(db, {
    user,
    action: "admin.sessions_revoked",
    resourceType: "auth",
    resourceId: userId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function listActiveSessions(db, userId) {
  return queryAll(
    db,
    `SELECT id, ip_address, user_agent, expires_at, created_at
     FROM admin_sessions
     WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > $2
     ORDER BY created_at DESC
     LIMIT 25`,
    [userId, Date.now()]
  );
}

export async function changeAdminPassword(
  db,
  user,
  currentSessionId,
  { currentPassword, newPassword },
  context = {}
) {
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    throw Object.assign(
      new Error("Current password and a new password (min 8 chars) are required."),
      { statusCode: 400 }
    );
  }
  const row = await queryOne(db, "SELECT password_hash FROM admin_users WHERE id = $1", [user.id]);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    throw Object.assign(new Error("Current password is incorrect."), { statusCode: 401 });
  }
  const nextHash = hashPassword(newPassword);
  await db.query("UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [
    nextHash,
    user.id,
  ]);
  await revokeOtherSessions(db, user.id, currentSessionId, user, context);
  await recordAudit(db, {
    user,
    action: "admin.password_changed",
    resourceType: "admin_user",
    resourceId: user.id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}
