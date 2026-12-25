import {
  SESSION_COOKIE,
  SESSION_DURATION
} from "../config/constants.js";

import {
  getCookie
} from "../utils/request.js";

import {
  randomToken,
  sha256
} from "../utils/crypto.js";

/* =====================================================
   CREATE SESSION
===================================================== */

export async function createSession(env, adminId) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const sessionId = crypto.randomUUID();

  const expiresAt =
    Math.floor(Date.now() / 1000) + SESSION_DURATION;

  await env.DB.prepare(`
    INSERT INTO admin_sessions
      (id, admin_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?)
  `).bind(
    sessionId,
    adminId,
    tokenHash,
    expiresAt
  ).run();

  return token;
}

/* =====================================================
   AUTHENTICATED ADMIN
===================================================== */

export async function getAuthenticatedAdmin(request, env) {
  const token = getCookie(
    request,
    SESSION_COOKIE
  );

  if (!token) {
    return null;
  }

  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);

  return await env.DB.prepare(`
    SELECT admins.id, admins.username
    FROM admin_sessions
    JOIN admins
      ON admins.id = admin_sessions.admin_id
    WHERE admin_sessions.token_hash = ?
      AND admin_sessions.expires_at > ?
      AND admins.is_active = 1
    LIMIT 1
  `).bind(
    tokenHash,
    now
  ).first();
}
