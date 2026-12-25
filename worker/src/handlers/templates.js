import {
  json
} from "../utils/response.js";

import {
  readJson
} from "../utils/request.js";

import {
  getAuthenticatedAdmin
} from "../middleware/auth.js";

import {
  ALLOWED_ORIGINS
} from "../config/constants.js";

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

  const admin = await getAuthenticatedAdmin(
    request,
    env
  );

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
   ADMIN TEMPLATES
===================================================== */

export async function handleAdminTemplates(request, env, origin) {
  const admin = await getAuthenticatedAdmin(
    request,
    env
  );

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

export async function handleSaveTemplate(request, env, origin) {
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

export async function handleDeleteTemplate(request, env, origin, id) {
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
