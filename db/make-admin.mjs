// Makes an existing account an admin: npm run db:make-admin -- person@example.com
import { connect } from "./client.mjs";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Add the account's email address");
const db = await connect(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
try {
  const { rows } = await db.query(
    `insert into profiles (id, full_name, role) select id, name, 'admin' from neon_auth."user" where lower(email) = $1
     on conflict (id) do update set role = 'admin' returning full_name`, [email]);
  console.log(rows.length ? `${rows[0].full_name} is now an admin (branch: ${process.env.NEON_BRANCH ?? "unknown"})` : "No account has that email. Sign up in the app first.");
} finally { await db.end(); }
