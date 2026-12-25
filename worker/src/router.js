import { ALLOWED_ORIGINS } from "./config/constants.js";
import { getCorsHeaders, json } from "./utils/response.js";

import {
  handleSetup,
  handleLogin,
  handleLogout,
  handleMe
} from "./handlers/auth.js";

import {
  handleAdminDashboard
} from "./handlers/dashboard.js";

import {
  handleAdminOccasions,
  handleSaveOccasion,
  handlePublishOccasion,
  handleUnpublishOccasion
} from "./handlers/occasions.js";

import {
  handleAdminTemplates,
  handleSaveTemplate,
  handleDeleteTemplate
} from "./handlers/templates.js";

import {
  handlePublicOccasion
} from "./handlers/public.js";


/* =====================================================
   ROUTER
===================================================== */

export async function routeRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  const origin = request.headers.get("Origin") || "";

  // CORS origin validation.
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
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

  // CORS preflight.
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

    if (
      method === "POST" &&
      occasionActionMatch
    ) {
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
