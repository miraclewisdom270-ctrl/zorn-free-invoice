import { currentUser, json, readJson } from "../lib/auth.mjs";
import { getDB } from "../lib/db.mjs";

export const config = {
  path: "/api/messages",
  method: ["GET", "POST"],
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const db = getDB();

  if (req.method === "GET") {
    const { results } = await db
      .prepare(
        'SELECT id, name, email, message, createdAt, "read" AS read, userAgent FROM messages ORDER BY createdAt DESC'
      )
      .all();

    const items = (results || []).map((row) => ({
      ...row,
      read: !!row.read,
    }));
    return json({ messages: items });
  }

  const body = await readJson(req);
  if (!body) return json({ error: "Invalid request." }, 400);

  const id = String(body.id || "");
  const action = String(body.action || "");
  if (!id || id.length > 80) {
    return json({ error: "Invalid id." }, 400);
  }

  if (action === "delete") {
    await db.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  if (action !== "read" && action !== "unread") {
    return json({ error: "Invalid action." }, 400);
  }

  const read = action === "read" ? 1 : 0;
  const result = await db
    .prepare('UPDATE messages SET "read" = ? WHERE id = ?')
    .bind(read, id)
    .run();

  if (!result.meta || result.meta.changes === 0) {
    return json({ error: "Message not found." }, 404);
  }
  return json({ ok: true });
}
