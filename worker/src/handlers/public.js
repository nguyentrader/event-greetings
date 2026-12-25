import { json } from "../utils/response.js";


/* =====================================================
   GET PUBLIC OCCASION
===================================================== */

export async function handlePublicOccasion(env, origin, slug) {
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
