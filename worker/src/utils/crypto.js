import {
  PBKDF2_ITERATIONS
} from "../config/constants.js";

/* =====================================================
   BASE64
===================================================== */

export function toBase64(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

export function fromBase64(value) {
  const binary = atob(value);

  return Uint8Array.from(
    binary,
    char => char.charCodeAt(0)
  );
}

/* =====================================================
   RANDOM TOKEN
===================================================== */

export function randomToken() {
  const bytes = crypto.getRandomValues(
    new Uint8Array(32)
  );

  return toBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

/* =====================================================
   SHA-256
===================================================== */

export async function sha256(value) {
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

export async function createPasswordHash(password) {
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

export async function verifyPassword(password, storedHash) {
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
