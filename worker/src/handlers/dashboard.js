import {
  json
} from "../utils/response.js";

import {
  getAuthenticatedAdmin
} from "../middleware/auth.js";

/* =====================================================
   ADMIN DASHBOARD
===================================================== */

export async function handleAdminDashboard(request, env, origin) {
  const admin = await getAuthenticatedAdmin(
    request,
    env
  );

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
