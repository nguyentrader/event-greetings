/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run "npm run dev" in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run "npm run deploy" to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

/**
 * Event Greetings - Cloudflare Worker
 * Authentication, Admin Dashboard,
 * Occasion Management and Public API
 */

const ALLOWED_ORIGINS = [
  "https://nguyentrader.github.io",
  "http://localhost:5173"
];

const SESSION_COOKIE = "__Host-eg_session";
const SESSION_DURATION = 7 * 24 * 60 * 60;
const PBKDF2_ITERATIONS = 100000;

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_SECONDS = 15 * 60;
const LOGIN_WINDOW_SECONDS = 15 * 60;

/* =====================================================
   CORS
===================================================== */

function getCorsHeaders(origin) {
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Setup-Secret",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

/* =====================================================
   JSON RESPONSE
===================================================== */

function json(data, status = 200, extraHeaders = {}, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...getCorsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

/* =====================================================
   COOKIE
===================================================== */

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  for (const item of cookies.split(";")) {
    const index = item.indexOf("=");

    if (index < 0) continue;

    const key = item.slice(0, index).trim();
    const value = item.slice(index + 1).trim();

    if (key === name) return value;
  }

  return null;
}

function setSessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${SESSION_DURATION}; Partitioned`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0; Partitioned`;
}

/* =====================================================
   ENCODING AND CRYPTOGRAPHY
===================================================== */

function toBase64(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);

  return Uint8Array.from(
    binary,
    char => char.charCodeAt(0)
  );
}

function randomToken() {
  const bytes = crypto.getRandomValues(
    new Uint8Array(32)
  );

  return toBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);

  const hash = await crypto.subtle.digest(
    "SHA-256",
    bytes
  );

  return toBase64(new Uint8Array(hash));
}

/* =====================================================
   PASSWORD HASHING
===================================================== */

async function createPasswordHash(password) {
  try {
    const salt = crypto.getRandomValues(
      new Uint8Array(16)
    );

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const derived = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256"
      },
      key,
      256
    );

    return [
      "pbkdf2",
      "sha256",
      PBKDF2_ITERATIONS,
      toBase64(salt),
      toBase64(new Uint8Array(derived))
    ].join("$");

  } catch (error) {
    console.error("PASSWORD_HASH_ERROR", {
      name: error?.name,
      message: error?.message,
      iterations: PBKDF2_ITERATIONS
    });

    throw error;
  }
}

async function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split("$");

    if (
      parts.length !== 5 ||
      parts[0] !== "pbkdf2" ||
      parts[1] !== "sha256"
    ) {
      return false;
    }

    const iterations = Number(parts[2]);

    if (
      !Number.isInteger(iterations) ||
      iterations !== PBKDF2_ITERATIONS
    ) {
      return false;
    }

    const salt = fromBase64(parts[3]);
    const expected = fromBase64(parts[4]);

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const derived = new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt,
          iterations,
          hash: "SHA-256"
        },
        key,
        256
      )
    );

    if (derived.length !== expected.length) {
      return false;
    }

    let difference = 0;

    for (let i = 0; i < derived.length; i++) {
      difference |= derived[i] ^ expected[i];
    }

    return difference === 0;

  } catch {
    return false;
  }
}

/* =====================================================
   REQUEST BODY
===================================================== */

async function readJson(request) {
  const contentLength = Number(
    request.headers.get("Content-Length") || 0
  );

  if (contentLength > 8192) {
    throw new Error("REQUEST_TOO_LARGE");
  }

  const text = await request.text();

  if (
    new TextEncoder().encode(text).length > 8192
  ) {
    throw new Error("REQUEST_TOO_LARGE");
  }

  return JSON.parse(text);
}

/* =====================================================
   SESSION MANAGEMENT
===================================================== */

async function createSession(env, adminId) {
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

async function getAuthenticatedAdmin(request, env) {
  const token = getCookie(
    request,
    SESSION_COOKIE
  );

  if (!token) return null;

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

/* =====================================================
   ADMIN SETUP
===================================================== */

async function handleSetup(request, env, origin) {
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
   LOGIN RATE LIMITING
===================================================== */

async function getLoginRateLimitKey(request, username) {
  const ip =
    request.headers.get("CF-Connecting-IP") || "unknown";

  return await sha256(`${ip}:${username}`);
}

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
    now - record.window_started_at >=
    LOGIN_WINDOW_SECONDS
  ) {
    return { allowed: true };
  }

  return { allowed: true };
}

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

async function clearFailedLogins(env, key) {
  await env.DB.prepare(`
    DELETE FROM login_rate_limits
    WHERE id = ?
  `).bind(key).run();
}

/* =====================================================
   LOGIN
===================================================== */

async function handleLogin(request, env, origin) {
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

async function handleLogout(request, env, origin) {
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

async function handleMe(request, env, origin) {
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

/* =====================================================
   ADMIN DASHBOARD
===================================================== */

async function handleAdminDashboard(request, env, origin) {
  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return json({
      error: "Unauthorized"
    }, 401, {}, origin);
  }

  const stats = await env.DB.prepare(`
    SELECT
      (SELECT COUNT(*)
       FROM occasions
       WHERE is_active = 1) AS total_occasions,

      (SELECT COUNT(*)
       FROM greeting_contents
       WHERE publication_status = 'published') AS published_count,

      (SELECT COUNT(*)
       FROM greeting_contents
       WHERE publication_status = 'draft') AS draft_count,

      (SELECT COUNT(*)
       FROM occasions
       WHERE occasion_type = 'custom'
       AND is_active = 1) AS custom_count,

      (SELECT COUNT(*)
       FROM media_assets) AS media_count
  `).first();

  const recentActivities = await env.DB.prepare(`
    SELECT
      o.name,
      o.name_vi,
      o.slug,
      gc.title,
      gc.publication_status,
      gc.updated_at
    FROM greeting_contents gc
    INNER JOIN occasions o
      ON o.id = gc.occasion_id
    ORDER BY gc.updated_at DESC
    LIMIT 5
  `).all();

  return json({
    success: true,
    stats: {
      totalOccasions: stats.total_occasions,
      publishedCount: stats.published_count,
      draftCount: stats.draft_count,
      customCount: stats.custom_count,
      mediaCount: stats.media_count
    },
    recentActivities: recentActivities.results || []
  }, 200, {}, origin);
}

/* =====================================================
   ADMIN OCCASIONS
===================================================== */

async function handleAdminOccasions(request, env, origin) {
  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return json({
      error: "Unauthorized"
    }, 401, {}, origin);
  }

  const result = await env.DB.prepare(`
    SELECT
      o.id,
      o.slug,
      o.name,
      o.name_vi,
      o.description,
      o.occasion_type,
      o.is_active,

      gc.id AS content_id,
      gc.recipient_name,
      gc.audience,
      gc.title,
      gc.message,
      gc.event_date,
      gc.lunar_year,
      gc.template_id,
      gc.publication_status,
      gc.published_at,
      gc.updated_at

    FROM occasions o

    LEFT JOIN greeting_contents gc
      ON gc.occasion_id = o.id

    ORDER BY
      CASE o.slug
        WHEN 'new-year' THEN 1
        WHEN 'lunar-new-year' THEN 2
        WHEN 'valentine' THEN 3
        WHEN 'birthday' THEN 4
        WHEN 'mid-autumn' THEN 5
        WHEN 'christmas' THEN 6
        WHEN 'custom' THEN 7
        ELSE 8
      END
  `).all();

  return json({
    success: true,
    occasions: result.results || []
  }, 200, {}, origin);
}

/* =====================================================
   ADMIN TEMPLATES
===================================================== */

async function handleAdminTemplates(request, env, origin) {
  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return json({
      success: false,
      error: "Unauthorized."
    }, 401, {}, origin);
  }

  const result = await env.DB.prepare(`
    SELECT
      id,
      name,
      description,
      category,
      preview_url,
      configuration,
      is_active,
      created_at,
      updated_at
    FROM templates
    WHERE is_active = 1
    ORDER BY updated_at DESC
  `).all();

  const templates = (result.results || []).map(template => {
    let configuration = {};

    try {
      configuration = JSON.parse(
        template.configuration || "{}"
      );
    } catch {
      configuration = {};
    }

    return {
      ...template,
      configuration
    };
  });

  return json({
    success: true,
    templates
  }, 200, {}, origin);
}

/* =====================================================
   SAVE TEMPLATE
===================================================== */

async function handleSaveTemplate(request, env, origin) {
  const auth = await authorizeAdminMutation(
    request,
    env,
    origin
  );

  if (!auth.authorized) {
    return auth.response;
  }

  let body;

  try {
    body = await readJson(request);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new Error("INVALID_BODY");
    }
  } catch {
    return json({
      success: false,
      error: "Invalid request body."
    }, 400, {}, origin);
  }

  const id = body.id
    ? String(body.id).trim()
    : null;

  const name = String(body.name || "").trim();

  const description =
    body.description == null
      ? null
      : String(body.description).trim();

  const category =
    body.category == null
      ? null
      : String(body.category).trim();

  const previewUrl =
    body.preview_url == null || body.preview_url === ""
      ? null
      : String(body.preview_url).trim();

  const configuration =
    body.configuration == null
      ? {}
      : body.configuration;

  if (!name || name.length > 100) {
    return json({
      success: false,
      error: "Template name is required and must not exceed 100 characters."
    }, 400, {}, origin);
  }

  if (
    description !== null &&
    description.length > 500
  ) {
    return json({
      success: false,
      error: "Description must not exceed 500 characters."
    }, 400, {}, origin);
  }

  if (
    category !== null &&
    category.length > 50
  ) {
    return json({
      success: false,
      error: "Category must not exceed 50 characters."
    }, 400, {}, origin);
  }

  if (
    previewUrl !== null &&
    (
      previewUrl.length > 2048 ||
      !/^https:\/\//i.test(previewUrl)
    )
  ) {
    return json({
      success: false,
      error: "Preview URL must be a valid HTTPS URL."
    }, 400, {}, origin);
  }

  if (
    typeof configuration !== "object" ||
    configuration === null ||
    Array.isArray(configuration)
  ) {
    return json({
      success: false,
      error: "Configuration must be a JSON object."
    }, 400, {}, origin);
  }

  let configurationJson;

  try {
    configurationJson = JSON.stringify(configuration);

    if (
      new TextEncoder().encode(configurationJson).length > 6000
    ) {
      return json({
        success: false,
        error: "Template configuration is too large."
      }, 400, {}, origin);
    }
  } catch {
    return json({
      success: false,
      error: "Invalid template configuration."
    }, 400, {}, origin);
  }

  const now = Math.floor(Date.now() / 1000);

  if (id) {
    const existing = await env.DB.prepare(`
      SELECT id
      FROM templates
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
    `).bind(id).first();

    if (!existing) {
      return json({
        success: false,
        error: "Template not found or inactive."
      }, 404, {}, origin);
    }

    await env.DB.prepare(`
      UPDATE templates
      SET
        name = ?,
        description = ?,
        category = ?,
        preview_url = ?,
        configuration = ?,
        updated_at = ?
      WHERE id = ?
        AND is_active = 1
    `).bind(
      name,
      description,
      category,
      previewUrl,
      configurationJson,
      now,
      id
    ).run();

    return json({
      success: true,
      message: "Template updated successfully.",
      id
    }, 200, {}, origin);
  }

  const newId = crypto.randomUUID();

  await env.DB.prepare(`
    INSERT INTO templates (
      id,
      name,
      description,
      category,
      preview_url,
      configuration,
      is_active,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).bind(
    newId,
    name,
    description,
    category,
    previewUrl,
    configurationJson,
    now,
    now
  ).run();

  return json({
    success: true,
    message: "Template created successfully.",
    id: newId
  }, 201, {}, origin);
}

/* =====================================================
   DEACTIVATE TEMPLATE
===================================================== */

async function handleDeleteTemplate(request, env, origin, id) {
  const auth = await authorizeAdminMutation(
    request,
    env,
    origin
  );

  if (!auth.authorized) {
    return auth.response;
  }

  if (
    !id ||
    id.length > 64
  ) {
    return json({
      success: false,
      error: "Invalid template ID."
    }, 400, {}, origin);
  }

  const existing = await env.DB.prepare(`
    SELECT id
    FROM templates
    WHERE id = ?
      AND is_active = 1
    LIMIT 1
  `).bind(id).first();

  if (!existing) {
    return json({
      success: false,
      error: "Template not found or already inactive."
    }, 404, {}, origin);
  }

  const now = Math.floor(Date.now() / 1000);

  await env.DB.prepare(`
    UPDATE templates
    SET
      is_active = 0,
      updated_at = ?
    WHERE id = ?
  `).bind(now, id).run();

  return json({
    success: true,
    message: "Template deactivated successfully."
  }, 200, {}, origin);
}

/* =====================================================
   ADMIN MUTATION AUTHORIZATION
===================================================== */

async function authorizeAdminMutation(request, env, origin) {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
    return {
      authorized: false,
      response: json(
        { success: false, error: "Forbidden origin." },
        403,
        {},
        origin
      )
    };
  }

  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return {
      authorized: false,
      response: json(
        { success: false, error: "Unauthorized." },
        401,
        {},
        origin
      )
    };
  }

  return {
    authorized: true,
    admin
  };
}

/* =====================================================
   SAVE OCCASION AS DRAFT
===================================================== */

async function handleSaveOccasion(request, env, origin, slug) {
  const auth = await authorizeAdminMutation(
    request,
    env,
    origin
  );

  if (!auth.authorized) {
    return auth.response;
  }

  let body;

  try {
    body = await readJson(request);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return json(
        { success: false, error: "Invalid request body." },
        400,
        {},
        origin
      );
    }
  } catch {
    return json(
      { success: false, error: "Invalid JSON request." },
      400,
      {},
      origin
    );
  }

  if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
    return json(
      { success: false, error: "Invalid occasion slug." },
      400,
      {},
      origin
    );
  }

  const recipientName =
    body.recipient_name == null
      ? null
      : String(body.recipient_name).trim();

  const audience =
    body.audience == null
      ? null
      : String(body.audience).trim();

  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();

  const eventDate =
    body.event_date == null || body.event_date === ""
      ? null
      : String(body.event_date);

  const lunarYear =
    body.lunar_year == null || body.lunar_year === ""
      ? null
      : Number(body.lunar_year);

  const templateId =
    body.template_id == null || body.template_id === ""
      ? null
      : String(body.template_id);

  if (!title || title.length > 200) {
    return json(
      { success: false, error: "Title is required and must not exceed 200 characters." },
      400,
      {},
      origin
    );
  }

  if (!message || message.length > 10000) {
    return json(
      { success: false, error: "Message is required and must not exceed 10000 characters." },
      400,
      {},
      origin
    );
  }

  if (recipientName && recipientName.length > 150) {
    return json(
      { success: false, error: "Recipient name is too long." },
      400,
      {},
      origin
    );
  }

  if (audience && audience.length > 250) {
    return json(
      { success: false, error: "Audience is too long." },
      400,
      {},
      origin
    );
  }

  if (
    eventDate !== null &&
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)
  ) {
    return json(
      { success: false, error: "Invalid event date." },
      400,
      {},
      origin
    );
  }

  if (
    lunarYear !== null &&
    (!Number.isInteger(lunarYear) ||
      lunarYear < 1900 ||
      lunarYear > 2200)
  ) {
    return json(
      { success: false, error: "Invalid lunar year." },
      400,
      {},
      origin
    );
  }

  const occasion = await env.DB.prepare(`
    SELECT id
    FROM occasions
    WHERE slug = ?
      AND is_active = 1
    LIMIT 1
  `).bind(slug).first();

  if (!occasion) {
    return json(
      { success: false, error: "Occasion not found." },
      404,
      {},
      origin
    );
  }

  if (templateId) {
    const template = await env.DB.prepare(`
      SELECT id
      FROM templates
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
    `).bind(templateId).first();

    if (!template) {
      return json(
        { success: false, error: "Template not found or inactive." },
        400,
        {},
        origin
      );
    }
  }

  const existing = await env.DB.prepare(`
    SELECT id, publication_status
    FROM greeting_contents
    WHERE occasion_id = ?
    LIMIT 1
  `).bind(occasion.id).first();

  const contentId = existing?.id || crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);

  const statements = [];

  if (existing?.publication_status === "published") {
    statements.push(
      env.DB.prepare(`
        INSERT INTO publication_logs (
          id,
          occasion_id,
          action,
          created_at
        )
        VALUES (?, ?, 'unpublish', ?)
      `).bind(
        crypto.randomUUID(),
        occasion.id,
        now
      )
    );
  }

  statements.push(
    env.DB.prepare(`
      INSERT INTO greeting_contents (
        id,
        occasion_id,
        recipient_name,
        audience,
        title,
        message,
        event_date,
        lunar_year,
        template_id,
        publication_status,
        published_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', NULL, ?)
      ON CONFLICT(occasion_id)
      DO UPDATE SET
        recipient_name = excluded.recipient_name,
        audience = excluded.audience,
        title = excluded.title,
        message = excluded.message,
        event_date = excluded.event_date,
        lunar_year = excluded.lunar_year,
        template_id = excluded.template_id,
        publication_status = 'draft',
        published_at = NULL,
        updated_at = excluded.updated_at
    `).bind(
      contentId,
      occasion.id,
      recipientName,
      audience,
      title,
      message,
      eventDate,
      lunarYear,
      templateId,
      now
    )
  );

  statements.push(
    env.DB.prepare(`
      UPDATE occasions
      SET updated_at = ?
      WHERE id = ?
    `).bind(now, occasion.id)
  );

  await env.DB.batch(statements);

  return json(
    {
      success: true,
      status: "draft",
      content_id: contentId
    },
    200,
    {},
    origin
  );
}

/* =====================================================
   PUBLISH OCCASION
===================================================== */

async function handlePublishOccasion(request, env, origin, slug) {
  const auth = await authorizeAdminMutation(
    request,
    env,
    origin
  );

  if (!auth.authorized) {
    return auth.response;
  }

  const occasion = await env.DB.prepare(`
    SELECT
      o.id AS occasion_id,
      gc.id AS content_id,
      gc.title,
      gc.message,
      gc.publication_status
    FROM occasions o
    LEFT JOIN greeting_contents gc
      ON gc.occasion_id = o.id
    WHERE o.slug = ?
      AND o.is_active = 1
    LIMIT 1
  `).bind(slug).first();

  if (!occasion || !occasion.content_id) {
    return json(
      { success: false, error: "Occasion content not found." },
      404,
      {},
      origin
    );
  }

  if (!occasion.title || !occasion.message) {
    return json(
      { success: false, error: "Title and message are required." },
      400,
      {},
      origin
    );
  }

  if (occasion.publication_status === "published") {
    return json(
      {
        success: true,
        status: "published",
        message: "Occasion is already published."
      },
      200,
      {},
      origin
    );
  }

  const now = Math.floor(Date.now() / 1000);

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO publication_logs (
        id,
        occasion_id,
        action,
        created_at
      )
      VALUES (?, ?, 'publish', ?)
    `).bind(
      crypto.randomUUID(),
      occasion.occasion_id,
      now
    ),

    env.DB.prepare(`
      UPDATE greeting_contents
      SET
        publication_status = 'published',
        published_at = ?,
        updated_at = ?
      WHERE id = ?
    `).bind(
      now,
      now,
      occasion.content_id
    ),

    env.DB.prepare(`
      UPDATE occasions
      SET updated_at = ?
      WHERE id = ?
    `).bind(
      now,
      occasion.occasion_id
    )
  ]);

  return json(
    {
      success: true,
      status: "published"
    },
    200,
    {},
    origin
  );
}

/* =====================================================
   UNPUBLISH OCCASION
===================================================== */

async function handleUnpublishOccasion(request, env, origin, slug) {
  const auth = await authorizeAdminMutation(
    request,
    env,
    origin
  );

  if (!auth.authorized) {
    return auth.response;
  }

  const occasion = await env.DB.prepare(`
    SELECT
      o.id AS occasion_id,
      gc.id AS content_id,
      gc.publication_status
    FROM occasions o
    LEFT JOIN greeting_contents gc
      ON gc.occasion_id = o.id
    WHERE o.slug = ?
      AND o.is_active = 1
    LIMIT 1
  `).bind(slug).first();

  if (!occasion || !occasion.content_id) {
    return json(
      { success: false, error: "Occasion content not found." },
      404,
      {},
      origin
    );
  }

  if (occasion.publication_status !== "published") {
    return json(
      {
        success: true,
        status: "draft",
        message: "Occasion is already unpublished."
      },
      200,
      {},
      origin
    );
  }

  const now = Math.floor(Date.now() / 1000);

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO publication_logs (
        id,
        occasion_id,
        action,
        created_at
      )
      VALUES (?, ?, 'unpublish', ?)
    `).bind(
      crypto.randomUUID(),
      occasion.occasion_id,
      now
    ),

    env.DB.prepare(`
      UPDATE greeting_contents
      SET
        publication_status = 'draft',
        published_at = NULL,
        updated_at = ?
      WHERE id = ?
    `).bind(
      now,
      occasion.content_id
    ),

    env.DB.prepare(`
      UPDATE occasions
      SET updated_at = ?
      WHERE id = ?
    `).bind(
      now,
      occasion.occasion_id
    )
  ]);

  return json(
    {
      success: true,
      status: "draft"
    },
    200,
    {},
    origin
  );
}

/* =====================================================
   PUBLIC OCCASION API
===================================================== */

async function handlePublicOccasion(env, origin, slug) {
  if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
    return json({
      success: false,
      error: "Occasion not found."
    }, 404, {}, origin);
  }

  const occasion = await env.DB.prepare(`
    SELECT
      o.slug,
      o.name,
      o.name_vi,
      o.description,
      o.occasion_type,

      gc.recipient_name,
      gc.audience,
      gc.title,
      gc.message,
      gc.event_date,
      gc.lunar_year,
      gc.template_id,
      gc.published_at,
      gc.updated_at,

      t.id AS active_template_id,
      t.name AS template_name,
      t.description AS template_description,
      t.category AS template_category,
      t.preview_url AS template_preview_url,
      t.configuration AS template_configuration

    FROM occasions o

    INNER JOIN greeting_contents gc
      ON gc.occasion_id = o.id

    LEFT JOIN templates t
      ON t.id = gc.template_id
      AND t.is_active = 1

    WHERE o.slug = ?
      AND o.is_active = 1
      AND gc.publication_status = 'published'

    LIMIT 1
  `).bind(slug).first();

  if (!occasion) {
    return json({
      success: false,
      error: "Occasion not found."
    }, 404, {}, origin);
  }

  return json({
    success: true,
    occasion: {
      slug: occasion.slug,
      name: occasion.name,
      name_vi: occasion.name_vi,
      description: occasion.description,
      occasion_type: occasion.occasion_type,

      recipient_name: occasion.recipient_name,
      audience: occasion.audience,
      title: occasion.title,
      message: occasion.message,

      event_date: occasion.event_date,
      lunar_year: occasion.lunar_year,
      template_id: occasion.template_id,

      template: occasion.active_template_id
        ? {
            id: occasion.active_template_id,
            name: occasion.template_name,
            description: occasion.template_description,
            category: occasion.template_category,
            preview_url: occasion.template_preview_url,
            configuration: (() => {
              try {
                return JSON.parse(
                  occasion.template_configuration || "{}"
                );
              } catch {
                return {};
              }
            })()
          }
        : null,

      published_at: occasion.published_at,
      updated_at: occasion.updated_at
    }
  }, 200, {}, origin);
}

/* =====================================================
   MAIN WORKER
===================================================== */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    const origin =
      request.headers.get("Origin") || "";

    if (
      origin &&
      !ALLOWED_ORIGINS.includes(origin)
    ) {
      return new Response(
        JSON.stringify({
          error: "Forbidden origin"
        }),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
          }
        }
      );
    }

    if (method === "OPTIONS") {
      if (!origin) {
        return new Response(null, {
          status: 403
        });
      }

      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(origin)
      });
    }

    try {

      /* =============================================
         HEALTH CHECK
      ============================================= */

      if (
        method === "GET" &&
        path === "/api/health"
      ) {
        await env.DB.prepare("SELECT 1").first();

        return json({
          success: true,
          service: "Event Greetings API",
          database: "connected"
        }, 200, {}, origin);
      }

      /* =============================================
         AUTHENTICATION
      ============================================= */

      if (
        method === "POST" &&
        path === "/api/auth/setup"
      ) {
        return await handleSetup(request, env, origin);
      }

      if (
        method === "POST" &&
        path === "/api/auth/login"
      ) {
        return await handleLogin(request, env, origin);
      }

      if (
        method === "POST" &&
        path === "/api/auth/logout"
      ) {
        return await handleLogout(request, env, origin);
      }

      if (
        method === "GET" &&
        path === "/api/auth/me"
      ) {
        return await handleMe(request, env, origin);
      }

      /* =============================================
         PUBLIC OCCASION
      ============================================= */

      const publicOccasionMatch = path.match(
        /^\/api\/public\/occasions\/([a-z0-9-]+)\/?$/
      );

      if (
        method === "GET" &&
        publicOccasionMatch
      ) {
        return await handlePublicOccasion(
          env,
          origin,
          publicOccasionMatch[1]
        );
      }

      /* =============================================
         ADMIN DASHBOARD
      ============================================= */

      if (
        method === "GET" &&
        path === "/api/admin/dashboard"
      ) {
        return await handleAdminDashboard(
          request,
          env,
          origin
        );
      }

      /* =============================================
         ADMIN OCCASIONS
      ============================================= */

      if (
        method === "GET" &&
        path === "/api/admin/occasions"
      ) {
        return await handleAdminOccasions(
          request,
          env,
          origin
        );
      }
      /* =============================================
        ADMIN TEMPLATES
      ============================================= */

      if (
        method === "GET" &&
        path === "/api/admin/templates"
      ) {
        return await handleAdminTemplates(
          request,
          env,
          origin
        );
      }

      if (
        method === "POST" &&
        path === "/api/admin/templates/save"
      ) {
        return await handleSaveTemplate(
          request,
          env,
          origin
        );
      }

      const deleteTemplateMatch = path.match(
        /^\/api\/admin\/templates\/([a-zA-Z0-9-]+)\/delete$/
      );

      if (
        method === "POST" &&
        deleteTemplateMatch
      ) {
        return await handleDeleteTemplate(
          request,
          env,
          origin,
          deleteTemplateMatch[1]
        );
      }

      /* =============================================
         ADMIN OCCASION MUTATION ROUTES
      ============================================= */

      const occasionActionMatch = path.match(
        /^\/api\/admin\/occasions\/([a-z0-9-]+)\/(save|publish|unpublish)$/
      );

      if (method === "POST" && occasionActionMatch) {
        const slug = occasionActionMatch[1];
        const action = occasionActionMatch[2];

        if (action === "save") {
          return await handleSaveOccasion(
            request,
            env,
            origin,
            slug
          );
        }

        if (action === "publish") {
          return await handlePublishOccasion(
            request,
            env,
            origin,
            slug
          );
        }

        if (action === "unpublish") {
          return await handleUnpublishOccasion(
            request,
            env,
            origin,
            slug
          );
        }
      }

      /* =============================================
         NOT FOUND
      ============================================= */

      return json({
        error: "Not found"
      }, 404, {}, origin);

    } catch (error) {
      console.error("Worker error:", error);

      return json({
        error: "Internal server error"
      }, 500, {}, origin);
    }
  }
};


