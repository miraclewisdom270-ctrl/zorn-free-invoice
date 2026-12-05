import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { json, readJson } from "../lib/auth.mjs";

export const config = {
  path: "/api/contact",
  method: "POST",
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ["ip"] },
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

  const store = getStore("if-messages");
  const id = Date.now().toString() + "-" + randomUUID().slice(0, 8);
  const record = {
    id,
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
    read: false,
    userAgent: String(req.headers.get("user-agent") || "").slice(0, 240),
  };

  await store.setJSON("msg/" + id, record);
  return json({ ok: true });
}
