// Adds NEON_AUTH_COOKIE_SECRET to .env.local if it isn't there yet: npm run setup:secret
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
if (!existsSync(".env.local")) { console.error("There is no .env.local yet. Run the `neon env pull` step first."); process.exit(1); }
if (/^NEON_AUTH_COOKIE_SECRET=.+/m.test(readFileSync(".env.local", "utf8"))) console.log("Already set. Nothing changed.");
else { appendFileSync(".env.local", `\nNEON_AUTH_COOKIE_SECRET=${randomBytes(32).toString("base64")}\n`); console.log("Added the login secret to .env.local"); }
