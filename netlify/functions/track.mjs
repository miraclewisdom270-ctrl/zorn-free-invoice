import { json, readJson } from "../lib/auth.mjs";
import { getDB } from "../lib/db.mjs";

const ALLOWED = new Set(["pageview", "download", "save"]);

export const config = {
  path: "/api/track",
  method: "POST",
};

export default async function handler(req) {
  const body = await readJson(req);
  if (!body) return json({ ok: false }, 400);

  const event = String(body.event || "").toLowerCase();
  if (!ALLOWED.has(event)) return json({ ok: false }, 400);

  const path = String(body.path || "/").split("?")[0].slice(0, 160) || "/";
  const day = new Date().toISOString().slice(0, 10);
  const db = getDB();

  const upsert =
    "INSERT INTO stats (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1";

  const statements = [
    db.prepare(upsert).bind("total:" + event),
    db.prepare(upsert).bind("daily:" + day + ":" + event),
  ];

  if (event === "pageview") {
    statements.push(db.prepare(upsert).bind("path:" + path));
  }

  await db.batch(statements);
  return json({ ok: true });
}
