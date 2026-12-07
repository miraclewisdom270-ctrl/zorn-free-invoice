import { currentUser, json, readJson } from "../lib/auth.mjs";
import { getDB } from "../lib/db.mjs";

export const config = {
  path: "/api/notes",
  method: ["GET", "PUT"],
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const db = getDB();

  if (req.method === "GET") {
    let notes = null;
    try {
      notes = await db
        .prepare("SELECT text, updatedAt FROM notes WHERE id = 1")
        .first();
    } catch (e) {}
    if (!notes) notes = { text: "", updatedAt: null };
    return json({ notes });
  }

  const body = await readJson(req);
  if (!body) return json({ error: "Invalid request." }, 400);

  const notes = {
    text: String(body.text || "").slice(0, 20000),
    updatedAt: new Date().toISOString(),
  };

  await db
    .prepare(
      "INSERT INTO notes (id, text, updatedAt) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET text = excluded.text, updatedAt = excluded.updatedAt"
    )
    .bind(notes.text, notes.updatedAt)
    .run();

  return json({ ok: true, notes });
}
