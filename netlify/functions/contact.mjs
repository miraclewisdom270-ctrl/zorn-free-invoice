import { randomUUID } from "node:crypto";
import { json, readJson } from "../lib/auth.mjs";
import { getDB } from "../lib/db.mjs";

export const config = {
  path: "/api/contact",
  method: "POST",
};

export default async function handler(req) {
  const body = await readJson(req);
  if (!body) return json({ error: "Invalid request." }, 400);

  const name = String(body.name || "").trim().slice(0, 120);
  const email = String(body.email || "").trim().slice(0, 200);
  const message = String(body.message || "").trim().slice(0, 4000);
  const honeypot = String(body.website || "").trim();

  if (honeypot) return json({ ok: true });

  if (!name || !email || !message) {
    return json({ error: "Please fill in every field." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  const db = getDB();
  const id = Date.now().toString() + "-" + randomUUID().slice(0, 8);
  const createdAt = new Date().toISOString();
  const userAgent = String(req.headers.get("user-agent") || "").slice(0, 240);

  await db
    .prepare(
      'INSERT INTO messages (id, name, email, message, createdAt, "read", userAgent) VALUES (?, ?, ?, ?, ?, 0, ?)'
    )
    .bind(id, name, email, message, createdAt, userAgent)
    .run();

  return json({ ok: true });
}
