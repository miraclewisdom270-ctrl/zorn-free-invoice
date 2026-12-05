import { getStore } from "@netlify/blobs";
import { currentUser, json, readJson } from "../lib/auth.mjs";

export const config = {
  path: "/api/messages",
  method: ["GET", "POST"],
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const store = getStore("if-messages");

  if (req.method === "GET") {
    let blobs = [];
    try {
      const listed = await store.list({ prefix: "msg/" });
      blobs = listed.blobs || [];
    } catch (e) {
      blobs = [];
    }

    const items = [];
    for (const b of blobs) {
      try {
        const rec = await store.get(b.key, { type: "json" });
        if (rec) items.push(rec);
      } catch (e) {}
    }
    items.sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
    return json({ messages: items });
  }

  const body = await readJson(req);
  if (!body) return json({ error: "Invalid request." }, 400);

  const id = String(body.id || "");
  const action = String(body.action || "");
  if (!id || id.length > 80 || id.includes("/")) {
    return json({ error: "Invalid id." }, 400);
  }

  const key = "msg/" + id;

  if (action === "delete") {
    await store.delete(key);
    return json({ ok: true });
  }
  if (action !== "read" && action !== "unread") {
    return json({ error: "Invalid action." }, 400);
  }

  let rec = null;
  try {
    rec = await store.get(key, { type: "json" });
  } catch (e) {}
  if (!rec) return json({ error: "Message not found." }, 404);

  rec.read = action === "read";
  await store.setJSON(key, rec);
  return json({ ok: true });
}
