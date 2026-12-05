import {
  getEnv,
  configError,
  verifyPassword,
  createToken,
  sessionCookie,
  json,
  readJson,
} from "../lib/auth.mjs";

export const config = {
  path: "/api/login",
  method: "POST",
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ["ip"] },
};

export default async function handler(req) {
  const missing = configError();
  if (missing) {
    return json(
      {
        error:
          "Server not configured. Add " +
          missing.join(", ") +
          " under Netlify > Site configuration > Environment variables, then redeploy.",
      },
      500
    );
  }

  const body = await readJson(req);
  if (!body) return json({ error: "Invalid request." }, 400);

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const adminEmail = String(getEnv("ADMIN_EMAIL") || "").trim().toLowerCase();

  if (!email || !password) {
    return json({ error: "Enter your email and password." }, 400);
  }
  if (email !== adminEmail || !verifyPassword(password)) {
    return json({ error: "Invalid email or password." }, 401);
  }

  const token = createToken(adminEmail);
  return json({ ok: true, email: adminEmail }, 200, {
    "set-cookie": sessionCookie(req, token),
  });
}
