import crypto from "node:crypto";

const password = process.argv.slice(2).join(" ").trim();

if (!password) {
  console.error('Usage: node scripts/generate-secrets.mjs "YourStrongPassword"');
  console.error("Use a strong password (12+ characters).");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Please choose a password with at least 8 characters.");
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64);
const secret = crypto.randomBytes(32).toString("hex");

console.log("");
console.log("Paste these into Cloudflare Pages -> Settings -> Variables and Secrets");
console.log("(scope: Production and Preview), then redeploy:\n");
console.log("ADMIN_EMAIL=enukasolomon@gmail.com");
console.log("ADMIN_PASSWORD_HASH=scrypt$" + salt.toString("hex") + "$" + hash.toString("hex"));
console.log("SESSION_SECRET=" + secret);
console.log("");
console.log("Keep these private. Do not put them in any file you commit or deploy.");
