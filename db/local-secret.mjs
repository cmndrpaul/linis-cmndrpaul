// Adds what `neon env pull` can't know to .env.local, if it isn't there yet: npm run setup:secret
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";
if (!existsSync(".env.local")) { console.error("There is no .env.local yet. Run the `neon env pull` step first."); process.exit(1); }
const has = (name) => new RegExp(`^${name}=.+`, "m").test(readFileSync(".env.local", "utf8"));
const add = (what, lines) => { appendFileSync(".env.local", `\n${lines.join("\n")}\n`); console.log(`Added the ${what} to .env.local`); };
let done = true;
if (!has("NEON_AUTH_COOKIE_SECRET")) { done = false; add("login secret", [`NEON_AUTH_COOKIE_SECRET=${randomBytes(32).toString("base64")}`]); }
if (!has("VAPID_PRIVATE_KEY")) { done = false; const k = generateVAPIDKeys(); add("alert keys", [`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${k.publicKey}`, `VAPID_PRIVATE_KEY=${k.privateKey}`]); }
if (done) console.log("Already set. Nothing changed.");
