// Applies new files in db/migrations, in order, each in its own transaction.
// Usage: npm run db:migrate (uses .env.local), or set DATABASE_URL yourself.
import { readFile, readdir } from "node:fs/promises";
import { connect } from "./client.mjs";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const dir = new URL("./migrations/", import.meta.url);
const db = await connect(url);
if (process.env.NEON_BRANCH) console.log("branch:", process.env.NEON_BRANCH);
try {
  await db.query("select pg_advisory_lock(728114)");
  await db.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await db.query("select name from schema_migrations")).rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await db.query("begin");
    try {
      await db.query(await readFile(new URL(name, dir), "utf8"));
      await db.query("insert into schema_migrations (name) values ($1)", [name]);
      await db.query("commit");
      console.log("applied", name);
    } catch (e) {
      await db.query("rollback");
      throw new Error(`${name}: ${e.message}`);
    }
  }
  console.log("database is up to date");
} finally {
  await db.end();
}
