import { ALLOWED_ORIGINS } from "../config/constants.js";
import { json } from "../utils/response.js";
import { readJson } from "../utils/request.js";
import { getAuthenticatedAdmin } from "../middleware/auth.js";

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
   GET ADMIN OCCASIONS
===================================================== */

export async function handleAdminOccasions(request, env, origin) {
  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return json(
      { error: "Unauthorized" },
      401,
      {},
      origin
    );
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

  return json(
    {
      success: true,
      occasions: result.results || []
    },
    200,
    {},
    origin
  );
}

/* =====================================================
   SAVE OCCASION AS DRAFT
===================================================== */

export async function handleSaveOccasion(request, env, origin, slug) {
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
      {
        success: false,
        error: "Title is required and must not exceed 200 characters."
      },
      400,
      {},
      origin
    );
  }

  if (!message || message.length > 10000) {
    return json(
      {
        success: false,
        error: "Message is required and must not exceed 10000 characters."
      },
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
    (
      !Number.isInteger(lunarYear) ||
      lunarYear < 1900 ||
      lunarYear > 2200
    )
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

export async function handlePublishOccasion(request, env, origin, slug) {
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

export async function handleUnpublishOccasion(request, env, origin, slug) {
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
