import { currentUser, json } from "../lib/auth.mjs";
import { getDB } from "../lib/db.mjs";

export const config = {
  path: "/api/stats",
  method: "GET",
};

export default async function handler(req) {
  if (!currentUser(req)) return json({ error: "Unauthorized" }, 401);

  const db = getDB();
  const { results } = await db.prepare("SELECT key, value FROM stats").all();

  const stats = { totals: {}, daily: {}, paths: {} };

  for (const row of results || []) {
    const key = String(row.key || "");
    const value = Number(row.value) || 0;

    if (key.startsWith("total:")) {
      stats.totals[key.slice(6)] = value;
    } else if (key.startsWith("daily:")) {
      const rest = key.slice(6);
      const split = rest.indexOf(":");
      if (split > 0) {
        const day = rest.slice(0, split);
        const event = rest.slice(split + 1);
        if (!stats.daily[day]) stats.daily[day] = {};
        stats.daily[day][event] = value;
      }
    } else if (key.startsWith("path:")) {
      stats.paths[key.slice(5)] = value;
    }
  }

  return json(stats);
}
