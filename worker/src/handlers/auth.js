import {
  SESSION_COOKIE,
  MAX_LOGIN_ATTEMPTS,
  LOGIN_LOCK_SECONDS,
  LOGIN_WINDOW_SECONDS
} from "../config/constants.js";

import { json } from "../utils/response.js";

import {
  getCookie,
  readJson,
  setSessionCookie,
  clearSessionCookie
} from "../utils/request.js";

import {
  createPasswordHash,
  verifyPassword,
  sha256
} from "../utils/crypto.js";

import {
  createSession,
  getAuthenticatedAdmin
} from "../middleware/auth.js";


/* =====================================================
   ADMIN SETUP
===================================================== */

export async function handleSetup(request, env, origin) {
  if (!env.SETUP_SECRET) {
    return json({
      error: "SETUP_SECRET is not configured"
    }, 500, {}, origin);
  }

  const suppliedSecret =
    request.headers.get("X-Setup-Secret") || "";

  if (
    suppliedSecret.length < 32 ||
    suppliedSecret !== env.SETUP_SECRET
  ) {
    return json({
      error: "Unauthorized"
    }, 401, {}, origin);
  }

  let body;

  try {
    body = await readJson(request);
  } catch {
    return json({
      error: "Invalid request body"
    }, 400, {}, origin);
  }

  const username = String(
    body.username || ""
  ).trim().toLowerCase();

  const password = String(
    body.password || ""
  );

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return json({
      error: "Username must be 3-32 characters"
    }, 400, {}, origin);
  }

  if (
    password.length < 12 ||
    new TextEncoder().encode(password).length > 128
  ) {
    return json({
      error: "Password must be 12-128 bytes"
    }, 400, {}, origin);
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM admins LIMIT 1"
  ).first();

  if (existing) {
    return json({
      error: "Admin account has already been initialized"
    }, 409, {}, origin);
  }

  const passwordHash =
    await createPasswordHash(password);

  const adminId = crypto.randomUUID();

  try {
    await env.DB.prepare(`
      INSERT INTO admins
        (id, username, password_hash)
      VALUES (?, ?, ?)
    `).bind(
      adminId,
      username,
      passwordHash
    ).run();

  } catch (error) {
    console.error("Admin setup failed:", error);

    return json({
      error: "Admin account could not be created"
    }, 409, {}, origin);
  }

  return json({
    success: true,
    message: "Admin account initialized successfully"
  }, 201, {}, origin);
}


/* =====================================================
   LOGIN RATE LIMIT KEY
===================================================== */

async function getLoginRateLimitKey(request, username) {
  const ip =
    request.headers.get("CF-Connecting-IP") || "unknown";

  return await sha256(`${ip}:${username}`);
}


/* =====================================================
   CHECK LOGIN RATE LIMIT
===================================================== */

async function checkLoginRateLimit(env, key) {
  const now = Math.floor(Date.now() / 1000);

  const record = await env.DB.prepare(`
    SELECT attempts, window_started_at, locked_until
    FROM login_rate_limits
    WHERE id = ?
  `).bind(key).first();

  if (!record) {
    return { allowed: true };
  }

  if (
    record.locked_until &&
    record.locked_until > now
  ) {
    return {
      allowed: false,
      retryAfter: record.locked_until - now
    };
  }

  if (
    now - record.window_started_at >= LOGIN_WINDOW_SECONDS
  ) {
    return { allowed: true };
  }

  return { allowed: true };
}


/* =====================================================
   RECORD FAILED LOGIN
===================================================== */

async function recordFailedLogin(env, key) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - LOGIN_WINDOW_SECONDS;

  return await env.DB.prepare(`
    INSERT INTO login_rate_limits
      (id, attempts, window_started_at, locked_until, updated_at)
    VALUES (?, 1, ?, NULL, ?)

    ON CONFLICT(id) DO UPDATE SET
      attempts = CASE
        WHEN login_rate_limits.window_started_at <= ?
        THEN 1
        ELSE login_rate_limits.attempts + 1
      END,

      window_started_at = CASE
        WHEN login_rate_limits.window_started_at <= ?
        THEN excluded.window_started_at
        ELSE login_rate_limits.window_started_at
      END,

      locked_until = CASE
        WHEN login_rate_limits.window_started_at <= ?
        THEN NULL
        WHEN login_rate_limits.attempts + 1 >= ?
        THEN ?
        ELSE NULL
      END,

      updated_at = excluded.updated_at

    RETURNING attempts, locked_until
  `).bind(
    key,
    now,
    now,
    windowStart,
    windowStart,
    windowStart,
    MAX_LOGIN_ATTEMPTS,
    now + LOGIN_LOCK_SECONDS
  ).first();
}


/* =====================================================
   CLEAR FAILED LOGINS
===================================================== */

async function clearFailedLogins(env, key) {
  await env.DB.prepare(`
    DELETE FROM login_rate_limits
    WHERE id = ?
  `).bind(key).run();
}


/* =====================================================
   LOGIN
===================================================== */

export async function handleLogin(request, env, origin) {
  let body;

  try {
    body = await readJson(request);
  } catch {
    return json({
      error: "Invalid request body"
    }, 400, {}, origin);
  }

  const username = String(
    body.username || ""
  ).trim().toLowerCase();

  const password = String(
    body.password || ""
  );

  if (
    !username ||
    !password ||
    password.length > 128
  ) {
    return json({
      error: "Invalid username or password"
    }, 400, {}, origin);
  }

  const rateLimitKey =
    await getLoginRateLimitKey(request, username);

  const rateLimit =
    await checkLoginRateLimit(env, rateLimitKey);

  if (!rateLimit.allowed) {
    return json({
      error: "Too many failed login attempts",
      message: "Please try again after 15 minutes.",
      retryAfter: rateLimit.retryAfter
    }, 429, {
      "Retry-After": String(rateLimit.retryAfter)
    }, origin);
  }

  const admin = await env.DB.prepare(`
    SELECT id, username, password_hash, is_active
    FROM admins
    WHERE username = ?
    LIMIT 1
  `).bind(username).first();

  if (!admin || admin.is_active !== 1) {
    const result =
      await recordFailedLogin(env, rateLimitKey);

    if (result.attempts >= MAX_LOGIN_ATTEMPTS) {
      return json({
        error: "Too many failed login attempts",
        message: "Login is locked for 15 minutes.",
        retryAfter: LOGIN_LOCK_SECONDS
      }, 429, {
        "Retry-After": String(LOGIN_LOCK_SECONDS)
      }, origin);
    }

    return json({
      error: "Invalid username or password",
      remainingAttempts:
        MAX_LOGIN_ATTEMPTS - result.attempts
    }, 401, {}, origin);
  }

  const valid = await verifyPassword(
    password,
    admin.password_hash
  );

  if (!valid) {
    const result =
      await recordFailedLogin(env, rateLimitKey);

    if (result.attempts >= MAX_LOGIN_ATTEMPTS) {
      return json({
        error: "Too many failed login attempts",
        message: "Login is locked for 15 minutes.",
        retryAfter: LOGIN_LOCK_SECONDS
      }, 429, {
        "Retry-After": String(LOGIN_LOCK_SECONDS)
      }, origin);
    }

    return json({
      error: "Invalid username or password",
      remainingAttempts:
        MAX_LOGIN_ATTEMPTS - result.attempts
    }, 401, {}, origin);
  }

  await clearFailedLogins(env, rateLimitKey);

  const token = await createSession(
    env,
    admin.id
  );

  return json({
    success: true,
    admin: {
      id: admin.id,
      username: admin.username
    }
  }, 200, {
    "Set-Cookie": setSessionCookie(token)
  }, origin);
}


/* =====================================================
   LOGOUT
===================================================== */

export async function handleLogout(request, env, origin) {
  const token = getCookie(
    request,
    SESSION_COOKIE
  );

  if (token) {
    const tokenHash = await sha256(token);

    await env.DB.prepare(`
      DELETE FROM admin_sessions
      WHERE token_hash = ?
    `).bind(tokenHash).run();
  }

  return json({
    success: true,
    message: "Logged out"
  }, 200, {
    "Set-Cookie": clearSessionCookie()
  }, origin);
}


/* =====================================================
   CURRENT ADMIN
===================================================== */

export async function handleMe(request, env, origin) {
  const admin = await getAuthenticatedAdmin(
    request,
    env
  );

  if (!admin) {
    return json({
      authenticated: false
    }, 401, {}, origin);
  }

  return json({
    authenticated: true,
    admin: {
      id: admin.id,
      username: admin.username
    }
  }, 200, {}, origin);
}
