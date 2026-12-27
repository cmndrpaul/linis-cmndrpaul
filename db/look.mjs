// Lists the tables and row counts on the linked branch. Read-only.
import { connect } from "./client.mjs";
const db = await connect(process.env.DATABASE_URL_UNPOOLED);
try {
  console.log("branch:", process.env.NEON_BRANCH, "| Postgres", (await db.query("show server_version")).rows[0].server_version);
  const { rows } = await db.query("select schemaname s, tablename t from pg_tables where schemaname not in ('pg_catalog','information_schema') order by 1,2");
  for (const { s, t } of rows) console.log(`${s}.${t}`, (await db.query(`select count(*) n from "${s}"."${t}"`)).rows[0].n);
  if (!rows.length) console.log("no tables");
} finally { await db.end(); }
