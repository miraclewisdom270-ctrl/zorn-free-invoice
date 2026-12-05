import { clearCookie, json } from "../lib/auth.mjs";

export const config = {
  path: "/api/logout",
  method: "POST",
};

export default async function handler(req) {
  return json({ ok: true }, 200, { "set-cookie": clearCookie(req) });
}
