// Fills the dev database with made-up people and bookings, so every screen has something to show.
//   npm run db:demo              adds the demo data, or starts it over with fresh dates
//   npm run db:demo -- --remove  takes it all out again
// Only touches accounts ending in @linis.example, plus bookings that use a demo cleaner. Refuses to run on production.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { AwsClient } from "aws4fetch";
import sharp from "sharp";
import { connect } from "./client.mjs";

if (!process.env.NEON_BRANCH || process.env.NEON_BRANCH === "production") throw new Error("Only for a development branch");
// This code is public, so the passwords stay in .env.local. The admin has its own.
const { DEMO_PASSWORD, DEMO_ADMIN_PASSWORD } = process.env;
if (!DEMO_PASSWORD || !DEMO_ADMIN_PASSWORD) throw new Error("Add DEMO_PASSWORD and DEMO_ADMIN_PASSWORD to .env.local");
const mail = (who) => `${who}@linis.example`;

const s3 = new AwsClient({ accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY, region: process.env.AWS_REGION, service: "s3" });
const file = async (method, key, body) => {
  const r = await s3.fetch(`${process.env.AWS_ENDPOINT_URL_S3.replace(/\/$/, "")}/uploads/${key}`, { method, body, headers: body && { "content-type": "image/webp" } });
  if (!r.ok && !(method === "DELETE" && r.status === 404)) throw new Error(`Storage ${method} failed (${r.status})`);
};

/** Accounts are kept between runs, so people who are logged in stay logged in. */
async function signUp(who, name) {
  const [had] = await q(`select id from neon_auth."user" where email = $1`, [mail(who)]);
  if (had) return had.id;
  for (let tries = 0; ; tries++) {
    const r = await fetch(`${process.env.NEON_AUTH_BASE_URL.replace(/\/$/, "")}/sign-up/email`, {
      method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3000" }, body: JSON.stringify({ name, email: mail(who), password: who === "admin" ? DEMO_ADMIN_PASSWORD : DEMO_PASSWORD }),
    });
    if (r.ok) return (await r.json()).user.id;
    if (r.status !== 429 || tries > 5) throw new Error(`Could not create ${mail(who)} (${r.status}): ${await r.text()}`);
    await new Promise((ok) => setTimeout(ok, 5000));
  }
}

const db = await connect(process.env.DATABASE_URL_UNPOOLED);
const q = async (text, values) => (await db.query(text, values)).rows;

async function remove(accounts) {
  const ids = (await q(`select id from neon_auth."user" where email like '%@linis.example'`)).map((r) => r.id);
  const theirs = "(select id from bookings where customer_id = any($1) or cleaner_id = any($1))";
  const keys = (await q(`select storage_key k from booking_photos where booking_id in ${theirs}
    union all select avatar_key from profiles where id = any($1) union all select id_document_key from cleaners where id = any($1) union all select nbi_clearance_key from cleaners where id = any($1)`, [ids])).map((r) => r.k).filter(Boolean);
  await db.query("begin");
  try {
    await q(`delete from bookings where id in ${theirs}`, [ids]);
    await q("delete from units where owner_id = any($1)", [ids]);
    await q("update cleaners set reviewed_by = null where reviewed_by = any($1)", [ids]);
    await q("delete from cleaners where id = any($1)", [ids]);
    await q("delete from notifications where user_id = any($1)", [ids]);
    await q("update profiles set avatar_key = null where id = any($1)", [ids]);
    if (accounts) {
      await q("delete from profiles where id = any($1)", [ids]);
      await q(`delete from neon_auth."user" where id = any($1)`, [ids]);
    }
    await db.query("commit");
  } catch (e) { await db.query("rollback"); throw e; }
  for (const k of keys) await file("DELETE", k);
  return ids.length;
}

// ---- Pictures
const webp = (input) => sharp(input).webp({ quality: 80 }).toBuffer();
const face = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#dcedfa"/><path d="M130 250C110 90 402 90 382 250l22 190H108Z" fill="#17211e"/><path d="M72 512c10-110 90-140 184-140s174 30 184 140Z" fill="#fbd21e"/><path d="M216 320h80v70c0 40-80 40-80 0Z" fill="#d99a72"/><ellipse cx="256" cy="246" rx="88" ry="104" fill="#ecb48c"/><path d="M166 226c10-90 170-104 180 0-60-8-90-30-110-58-14 30-40 50-70 58Z" fill="#17211e"/><circle cx="222" cy="250" r="9" fill="#17211e"/><circle cx="290" cy="250" r="9" fill="#17211e"/><path d="M222 296q34 32 68 0" fill="none" stroke="#17211e" stroke-width="8" stroke-linecap="round"/></svg>`;
const paper = (title, name) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="630" font-family="Arial, sans-serif" fill="#17211e"><rect width="1000" height="630" fill="#dcf0e6"/><rect x="40" y="40" width="920" height="550" rx="28" fill="#fff"/><text x="90" y="130" font-size="46" font-weight="bold">${title}</text><rect x="90" y="190" width="220" height="270" rx="16" fill="#dcedfa"/><circle cx="200" cy="290" r="52" fill="#56645f"/><path d="M110 460c0-120 180-120 180 0Z" fill="#56645f"/><text x="360" y="240" font-size="28" fill="#56645f">Name</text><text x="360" y="286" font-size="40" font-weight="bold">${name}</text><text x="90" y="545" font-size="34" font-weight="bold" fill="#b23a1e">SAMPLE ONLY. NOT A REAL DOCUMENT.</text></svg>`;
const shot = async (name, dull) => { const i = sharp(await readFile(new URL(`../public/photos/${name}.webp`, import.meta.url))).resize(1000, 750, { fit: "cover" }); return webp(await (dull ? i.modulate({ brightness: 0.72, saturation: 0.5 }) : i).toBuffer()); };

async function add() {
  const people = {};
  const person = async (who, name, role, extra = {}) => {
    const id = people[who] = await signUp(who, name);
    await q("insert into profiles (id, full_name, role, phone, birthday, bio) values ($1, $2, $3, $4, $5, $6) on conflict (id) do update set full_name = excluded.full_name, role = excluded.role, phone = excluded.phone, birthday = excluded.birthday, bio = excluded.bio, muted_notices = '{}'", [id, name, role, extra.phone ?? null, extra.birthday ?? null, extra.bio ?? null]);
    return id;
  };
  const admin = await person("admin", "Linis Admin", "admin");
  await person("customer", "Bea Santos", "customer", { birthday: "1996-04-18", bio: "Condo life with two cats and too many plants." });
  await person("marco", "Marco Reyes", "customer");
  await person("trisha", "Trisha Lim", "customer");
  await person("paolo", "Paolo Garcia", "customer");
  await person("new", "Nina Cruz", "customer"); // nothing saved yet, to see the empty screens
  const avatar = `avatars/${people.customer}/${randomUUID()}.webp`;
  await file("PUT", avatar, await webp(Buffer.from(face)));
  await q("update profiles set avatar_key = $2 where id = $1", [people.customer, avatar]);

  for (const [who, name, phone, status, papers, days] of [
    ["cleaner", "Liza Dela Cruz", "+639170000001", "approved", true, 60], ["rowena", "Rowena Bautista", "+639170000002", "approved", true, 45], ["jun", "Jun Mercado", "+639170000003", "approved", true, 30],
    ["grace", "Grace Uy", "+639170000007", "approved", true, 2], ["ana", "Ana Flores", "+639170000004", "pending", true, 1], ["carlo", "Carlo Ramos", "+639170000005", "pending", false, 0], ["nestor", "Nestor Aquino", "+639170000006", "suspended", true, 50], ["lito", "Lito Mendoza", "+639170000008", "rejected", true, 3],
  ]) {
    const id = await person(who, name, "cleaner", { phone, ...(who === "cleaner" && { birthday: "1988-09-12", bio: "Ten years of condo cleaning. Kitchens are my favorite." }) });
    const keys = { id: null, nbi: null };
    if (papers) for (const [k, title] of [["id", "VALID ID"], ["nbi", "NBI CLEARANCE"]]) { keys[k] = `cleaners/${id}/${k}-${randomUUID()}.webp`; await file("PUT", keys[k], await webp(Buffer.from(paper(title, name)))); }
    await q(`insert into cleaners (id, status, id_document_key, nbi_clearance_key, reject_reason, reviewed_by, reviewed_at, created_at) values ($1, $2::cleaner_status, $3, $4, case when $2 = 'rejected' then 'The photo isn’t clear.' end, $5, case when $5::uuid is null then null else now() end, now() - make_interval(days => $6))`, [id, status, keys.id, keys.nbi, status === "pending" ? null : admin, days]);
  }

  const buildings = {};
  for (const [name, address, gate] of [
    ["Alder Residences", "Shaw Boulevard, Mandaluyong", "Bring a valid ID. The lobby guard issues the gate pass."], ["Marisol Place", "Eastwood Avenue, Quezon City", "Log in at the loading bay. Use the service elevator."],
    ["The Calle Uno", "Kalayaan Avenue, Makati", "Gate pass needs the unit owner’s name."], ["Harborline Suites", "Seaside Boulevard, Pasay", "No work after 6 PM on Sundays."],
  ]) [buildings[name]] = await q(`insert into buildings (name, address, gate_pass_rules) values ($1, $2, $3) on conflict (name) do update set address = coalesce(buildings.address, excluded.address), gate_pass_rules = coalesce(buildings.gate_pass_rules, excluded.gate_pass_rules) returning id`, [name, address, gate]);

  const units = {};
  // The app picks the newest unit first, so Bea's main home is added last.
  for (const [key, who, building, tower, floor, number, size, notes, age] of [
    ["studio", "customer", "Marisol Place", "Tower 2", "9", "905", "Studio", "Key is with the front desk.", 20], ["bea", "customer", "Alder Residences", "Tower 1", "12", "1207", "1BR", "Two cats inside. Please keep the door closed.", 10],
    ["marco", "marco", "The Calle Uno", null, "21", "2114", "2BR", "Call from the lobby.", 30], ["trisha", "trisha", "Harborline Suites", "East", "6", "608", "Studio", null, 30], ["paolo", "paolo", "Alder Residences", "Tower 3", "30", "3002", "3BR", "Park at the basement 2 guest slots.", 30],
  ]) units[key] = { who, size, ...(await q(`insert into units (owner_id, building_id, tower, floor, number, size, access_notes, created_at) values ($1, $2, $3, $4, $5, $6, $7, now() - make_interval(days => $8)) returning id`, [people[who], buildings[building].id, tower, floor, number, size, notes, age]))[0] };

  const before = await shot("reno", true), kitchen = await shot("deep", true), after = await shot("regular"), empty = await shot("move");
  /** day counts from today in Manila. The price and length come from the real service menu. */
  const book = async (unit, service, cleaner, day, time, status, { extras = [], paid = false, stars, comment, photos = [], reason } = {}) => {
    const u = units[unit];
    const [b] = await q(`
      with p as (select price_pesos, minutes from service_prices where service_id = $3 and size = $4::unit_size), a as (select id, price_pesos, minutes from addons where id = any($5)),
        t as (select ((now() at time zone 'Asia/Manila')::date + $6::int + $7::time) at time zone 'Asia/Manila' as s),
        b as (insert into bookings (customer_id, unit_id, service_id, cleaner_id, starts_at, ends_at, status, service_price_pesos, total_pesos, payment_status, cancel_reason, created_at)
          select $1, $2, $3, $8, t.s, t.s + make_interval(mins => p.minutes + (select coalesce(sum(minutes), 0) from a)::int), $9::booking_status, p.price_pesos, p.price_pesos + (select coalesce(sum(price_pesos), 0) from a)::int, $10::payment_status, $11, least(now(), t.s) - interval '2 days' from p, t returning id),
        x as (insert into booking_addons (booking_id, addon_id, price_pesos) select b.id, a.id, a.price_pesos from b, a)
      select id from b`, [people[u.who], u.id, service, u.size, extras, day, time, cleaner ? people[cleaner] : null, status, paid ? "paid" : "unpaid", reason ?? null]);
    if (stars) await q("insert into reviews (booking_id, rating, comment) values ($1, $2, $3)", [b.id, stars, comment ?? null]);
    for (const [kind, body] of photos) { const key = `bookings/${b.id}/${kind}-${randomUUID()}.webp`; await file("PUT", key, body); await q("insert into booking_photos (booking_id, kind, storage_key) values ($1, $2, $3)", [b.id, kind, key]); }
    return b.id;
  };
  const both = [["before", before], ["before", kitchen], ["after", after], ["after", empty]];

  // Bea: one booking in every stage.
  const cleaning = await book("bea", "regular", "cleaner", 0, "08:00", "cleaning", { extras: ["fridge"], photos: [["before", before], ["before", kitchen]] });
  const coming = await book("studio", "deep", "rowena", 0, "13:00", "on_the_way");
  const confirmed = await book("bea", "deep", "cleaner", 3, "09:00", "confirmed", { extras: ["windows", "balcony"] });
  const asked = await book("studio", "regular", null, 5, "10:00", "requested");
  const unrated = await book("bea", "regular", "cleaner", -4, "09:00", "done", { photos: both });
  await book("bea", "deep", "rowena", -11, "09:00", "done", { paid: true, stars: 5, comment: "Spotless grout. Worth it.", photos: both });
  await book("studio", "move", "jun", -18, "08:00", "done", { paid: true, stars: 4, comment: "Great work, came a little late." });
  const cancelled = await book("studio", "regular", null, -2, "14:00", "cancelled", { reason: "Cancelled by customer" });
  // Jobs without a cleaner show in every cleaner's Available list. The last one overlaps a job Liza already has.
  await book("marco", "regular", null, 3, "10:00", "requested");
  // Everyone else, so the lists look real.
  await book("marco", "regular", "cleaner", 0, "14:00", "confirmed", { extras: ["sofa"] });
  await book("trisha", "regular", "cleaner", 1, "10:00", "confirmed");
  await book("paolo", "move", null, 2, "08:00", "requested", { extras: ["balcony"] });
  await book("trisha", "deep", null, 4, "13:00", "requested");
  await book("marco", "reno", null, 6, "09:00", "requested");
  await book("paolo", "regular", "jun", 4, "09:00", "confirmed");
  await book("marco", "deep", "cleaner", -6, "09:00", "done", { paid: true, stars: 5, comment: "Very careful with our things." });
  await book("trisha", "regular", "cleaner", -8, "13:00", "done", { paid: true, stars: 5, comment: "Fast and friendly." });
  await book("paolo", "reno", "rowena", -9, "08:00", "done", { paid: true, stars: 4, comment: "A bit of dust left on the vents." });
  await book("marco", "regular", "jun", -13, "10:00", "done", { paid: true, stars: 5 });
  await book("trisha", "regular", "rowena", -3, "10:00", "done", { stars: 4 });
  await book("paolo", "regular", null, -5, "09:00", "cancelled", { reason: "Cancelled by customer" });

  const tell = (who, booking, title, body, minutes, read) => q("insert into notifications (user_id, booking_id, title, body, created_at, read_at) values ($1, $2, $3, coalesce($4, (select to_char(starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') from bookings where id = $2)), now() - make_interval(mins => $5), case when $6 then now() end)", [people[who], booking, title, body, minutes, read]);
  await tell("customer", coming, "Your cleaner is on the way", "", 8, false);
  await tell("customer", cleaning, "Work has started", "", 55, false);
  await tell("customer", confirmed, "Liza Dela Cruz is your cleaner", null, 60 * 5, false);
  await tell("customer", asked, "Regular clean requested", "We’re looking for your cleaner.", 60 * 26, true);
  await tell("customer", cancelled, "Booking cancelled", "You were not charged.", 60 * 24 * 3, true);
  await tell("customer", unrated, "Your booking is done", "Please pay in cash and leave a rating.", 60 * 24 * 4, true);
  await tell("cleaner", confirmed, "Customer moved a job", null, 60 * 5, false);

  // Liza rests on Sundays and has a day off next week, unless a job is already there.
  await q(`delete from cleaner_hours h where cleaner_id = $1 and weekday = 0 and not exists (select 1 from bookings where cleaner_id = $1 and status in ('confirmed', 'cleaning') and extract(dow from starts_at at time zone 'Asia/Manila') = 0)`, [people.cleaner]);
  await q("insert into cleaner_days_off (cleaner_id, day) select $1, (now() at time zone 'Asia/Manila')::date + 9", [people.cleaner]);
}

try {
  const all = process.argv.includes("--remove"), gone = await remove(all);
  if (all) console.log(`Demo data removed (${gone} accounts).`);
  else {
    await add();
    console.log(`Demo data is ready (branch: ${process.env.NEON_BRANCH}). The passwords are DEMO_PASSWORD and, for the admin, DEMO_ADMIN_PASSWORD in .env.local`);
    console.log(`  Customer  ${mail("customer")}\n  Cleaner   ${mail("cleaner")}\n  Admin     ${mail("admin")}\n  New cleaner, waiting for approval  ${mail("ana")}\n  Empty screens: customer ${mail("new")}, cleaner ${mail("grace")}`);
  }
} finally { await db.end(); }
