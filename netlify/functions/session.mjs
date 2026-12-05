import { currentUser, json } from "../lib/auth.mjs";

export const config = {
  path: "/api/session",
  method: "GET",
};

export default async function handler(req) {
  const user = currentUser(req);
  if (!user) return json({ authenticated: false });
  return json({ authenticated: true, email: user.email });
}
