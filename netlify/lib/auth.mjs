import crypto from "node:crypto";

const COOKIE_NAME = "if_admin";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export function getEnv(name) {
  try {
    if (globalThis.__CF_ENV__ && globalThis.__CF_ENV__[name] !== undefined) {
      return globalThis.__CF_ENV__[name];
    }
  } catch (e) {}

  try {
    if (
      globalThis.Netlify &&
      globalThis.Netlify.env &&
      typeof globalThis.Netlify.env.get === "function"
    ) {
      const v = globalThis.Netlify.env.get(name);
      if (v !== undefined && v !== null) return v;
    }
  } catch (e) {}
  return process.env[name] ?? null;
}

export function configError() {
  const missing = ["ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "SESSION_SECRET"].filter(
    (k) => !getEnv(k)
  );
  return missing.length ? missing : null;
}

function sign(payload) {
  const secret = getEnv("SESSION_SECRET");
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + MAX_AGE_SECONDS * 1000 })
  ).toString("base64url");
  return payload + "." + sign(payload);
}

export function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const payload = parts[0];
  const sig = parts[1];
  if (!payload || !sig) return null;

  let expected;
  try {
    expected = sign(payload);
  } catch (e) {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch (e) {
    return null;
  }
  if (!data || typeof data.exp !== "number" || Date.now() > data.exp || !data.email) {
    return null;
  }
  return data;
}

export function readCookie(req, name) {
  const header = req.headers.get("cookie") || "";
  for (const chunk of header.split(";")) {
    const idx = chunk.indexOf("=");
    if (idx === -1) continue;
    if (chunk.slice(0, idx).trim() !== name) continue;
    const raw = chunk.slice(idx + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch (e) {
      return raw;
    }
  }
  return null;
}

export function currentUser(req) {
  return verifyToken(readCookie(req, COOKIE_NAME));
}

function isSecure(req) {
  try {
    if (new URL(req.url).protocol === "https:") return true;
  } catch (e) {}
  const proto = (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim();
  return proto === "https";
}

export function sessionCookie(req, token) {
  const secure = isSecure(req) ? "; Secure" : "";
  return (
    COOKIE_NAME +
    "=" +
    encodeURIComponent(token) +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    MAX_AGE_SECONDS +
    secure
  );
}

export function clearCookie(req) {
  const secure = isSecure(req) ? "; Secure" : "";
  return COOKIE_NAME + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + secure;
}

export function verifyPassword(password) {
  const stored = getEnv("ADMIN_PASSWORD_HASH") || "";
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  let salt;
  let expected;
  try {
    salt = Buffer.from(parts[1], "hex");
    expected = Buffer.from(parts[2], "hex");
  } catch (e) {
    return false;
  }
  if (!salt.length || !expected.length) return false;

  let actual;
  try {
    actual = crypto.scryptSync(String(password), salt, expected.length);
  } catch (e) {
    return false;
  }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

export async function readJson(req) {
  try {
    return await req.json();
  } catch (e) {
    return null;
  }
}
