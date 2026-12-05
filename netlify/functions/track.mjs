import { getStore } from "@netlify/blobs";
import { json, readJson } from "../lib/auth.mjs";

const ALLOWED = new Set(["pageview", "download", "save"]);

export const config = {
  path: "/api/track",
  method: "POST",
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip"] },
};

export default async function handler(req) {
  const body = await readJson(req);
  if (!body) return json({ ok: false }, 400);

  const event = String(body.event || "").toLowerCase();
  if (!ALLOWED.has(event)) return json({ ok: false }, 400);

  const path = String(body.path || "/").split("?")[0].slice(0, 160) || "/";
  const day = new Date().toISOString().slice(0, 10);
  const store = getStore("if-stats");

  let stats = null;
  try {
    stats = await store.get("stats", { type: "json" });
  } catch (e) {
    stats = null;
  }
  if (!stats || typeof stats !== "object") {
    stats = { totals: {}, daily: {}, paths: {} };
  }
  if (!stats.totals) stats.totals = {};
  if (!stats.daily) stats.daily = {};
  if (!stats.paths) stats.paths = {};

  stats.totals[event] = (stats.totals[event] || 0) + 1;
  if (!stats.daily[day]) stats.daily[day] = {};
  stats.daily[day][event] = (stats.daily[day][event] || 0) + 1;
  if (event === "pageview") stats.paths[path] = (stats.paths[path] || 0) + 1;

  await store.setJSON("stats", stats);
  return json({ ok: true });
}
