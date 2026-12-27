// Adds made-up buildings so units can be saved while testing. Refuses to run on production.
import { connect } from "./client.mjs";
if (!process.env.NEON_BRANCH || process.env.NEON_BRANCH === "production") throw new Error("Only for a development branch");
const db = await connect(process.env.DATABASE_URL_UNPOOLED);
try {
  const { rowCount } = await db.query("insert into buildings (name) select unnest($1::text[]) on conflict (name) do nothing",
    [["Alder Residences", "Marisol Place", "The Calle Uno", "Harborline Suites"]]);
  console.log("buildings added:", rowCount, "| branch:", process.env.NEON_BRANCH);
} finally { await db.end(); }
