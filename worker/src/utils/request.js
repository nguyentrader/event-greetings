/* =====================================================
   COOKIE
===================================================== */

import {
  SESSION_COOKIE,
  SESSION_DURATION
} from "../config/constants.js";

export function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  for (const item of cookies.split(";")) {
    const index = item.indexOf("=");

    if (index < 0) continue;

    const key = item.slice(0, index).trim();
    const value = item.slice(index + 1).trim();

    if (key === name) {
      return value;
    }
  }

  return null;
}

export function setSessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${SESSION_DURATION}; Partitioned`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0; Partitioned`;
}

/* =====================================================
   REQUEST BODY
===================================================== */

export async function readJson(request) {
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