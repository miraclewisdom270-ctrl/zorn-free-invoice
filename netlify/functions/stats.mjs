import { getStore } from "@netlify/blobs";
import { currentUser, json } from "../lib/auth.mjs";

export const config = {
  path: "/api/stats",
  method: "GET",
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const store = getStore("if-stats");
  let stats = null;
  try {
    stats = await store.get("stats", { type: "json" });
  } catch (e) {
    stats = null;
  }
  if (!stats) stats = { totals: {}, daily: {}, paths: {} };
  return json(stats);
}
