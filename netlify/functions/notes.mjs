import { getStore } from "@netlify/blobs";
import { currentUser, json, readJson } from "../lib/auth.mjs";

export const config = {
  path: "/api/notes",
  method: ["GET", "PUT"],
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const store = getStore("if-admin");

  if (req.method === "GET") {
    let notes = null;
    try {
      notes = await store.get("notes", { type: "json" });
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
  await store.setJSON("notes", notes);
  return json({ ok: true, notes });
}
