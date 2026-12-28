// Checks the booking rules. Everything runs in one transaction that is rolled back.
// Needs TEST_DATABASE_URL, so it can never pick up the real database by accident.
import { connect } from "../client.mjs";
if (!process.env.TEST_DATABASE_URL) throw new Error("Set TEST_DATABASE_URL to a migrated test database");
const db = await connect(process.env.TEST_DATABASE_URL);
let failed = 0;
const run = async (label, sql, want) => {
  await db.query("savepoint t");
  let got = "ok";
  try { await db.query(sql); await db.query("release t"); } catch (e) { got = e.constraint ?? e.message; await db.query("rollback to t"); }
  const pass = want === "ok" ? got === "ok" : got.includes(want);
  if (!pass) failed++;
  console.log(pass ? "PASS" : "FAIL", label, pass ? "" : `(wanted ${want}, got ${got})`);
};
const id = (n) => `'00000000-0000-0000-0000-00000000000${n}'`;
const book = (n, { who = 1, unit = 6, c = id(3), from = "09:00", to = "12:00", st = "confirmed" } = {}) =>
  `insert into bookings (id, customer_id, unit_id, service_id, cleaner_id, starts_at, ends_at, status, service_price_pesos, total_pesos)
   values (${id(n)}, ${id(who)}, ${id(unit)}, 'regular', ${c}, '2030-01-05 ${from}+08', '2030-01-05 ${to}+08', '${st}', 850, 850)`;
await db.query("begin");
await db.query(`insert into profiles (id, role, full_name) values (${id(1)},'customer','Test A'),(${id(2)},'customer','Test B'),(${id(3)},'cleaner','Test C'),(${id(4)},'cleaner','Test D');
  insert into cleaners (id, status) values (${id(3)},'approved'),(${id(4)},'pending');
  insert into buildings (id, name) values (${id(5)},'Test building');
  insert into units (id, owner_id, building_id, number, size) values (${id(6)},${id(1)},${id(5)},'1804','1BR'),(${id('a')},${id(1)},${id(5)},'1805','1BR'),(${id('b')},${id(1)},${id(5)},'1806','1BR')`);
await run("normal booking", book(7), "ok");
await run("overlapping booking for the same cleaner is blocked", book(8, { unit: "a", from: "11:00", to: "13:00" }), "no_double_booking");
await run("two cleans in one unit at the same time are blocked", book(8, { c: "null", st: "requested", from: "11:00", to: "13:00" }), "no_unit_overlap");
await run("back-to-back booking is allowed", book(8, { from: "12:00", to: "14:00" }), "ok");
await run("booking someone else's unit is blocked", book(9, { who: 2, from: "15:00", to: "16:00" }), "bookings_unit_id_customer_id_fkey");
await run("unapproved cleaner is blocked", book(9, { c: id(4) }), "not approved");
await run("confirming without a cleaner is blocked", book(9, { c: "null" }), "check");
await run("request without a cleaner is allowed", book(9, { unit: "b", c: "null", st: "requested" }), "ok");
await run("assigning a busy cleaner later is blocked", `update bookings set cleaner_id=${id(3)}, status='confirmed' where id=${id(9)}`, "no_double_booking");
await run("review before the clean is done is blocked", `insert into reviews (booking_id, rating) values (${id(7)}, 5)`, "not done");
await run("cancelling works", `update bookings set status='cancelled' where id=${id(7)}`, "ok");
await run("a cancelled slot is free again", `update bookings set cleaner_id=${id(3)}, status='confirmed' where id=${id(9)}`, "ok");
await run("finish", `update bookings set status='done' where id=${id(9)}`, "ok");
await run("review after done is allowed", `insert into reviews (booking_id, rating) values (${id(9)}, 5)`, "ok");
const steps = (await db.query(`select string_agg(status::text, '>' order by id) s from booking_events where booking_id=${id(9)}`)).rows[0].s;
await run("timeline is recorded", steps === "requested>confirmed>done" ? "select 1" : "select 1/0", "ok");
const works = (from, to, day = "2030-01-05") => `select 1/(cleaner_works(${id(3)}, '${day} ${from}+08', '${day} ${to}+08'))::int`;
await run("new cleaners can work any time by default", works("08:00", "21:00"), "ok");
await db.query(`update cleaner_hours set starts='10:00', ends='15:00' where cleaner_id=${id(3)} and weekday=6; delete from cleaner_hours where cleaner_id=${id(3)} and weekday=0; insert into cleaner_days_off values (${id(3)}, '2030-01-07')`);
await run("inside their hours is fine", works("10:00", "15:00"), "ok");
await run("starting too early is not", works("09:00", "12:00"), "division by zero");
await run("finishing too late is not", works("13:00", "15:30"), "division by zero");
await run("a weekly day off is not", works("10:00", "12:00", "2030-01-06"), "division by zero");
await run("a chosen day off is not", works("10:00", "12:00", "2030-01-07"), "division by zero");
const tell = (who, kind) => db.query(`insert into notifications (user_id, title, kind) values (${id(who)}, 'x', '${kind}') returning id`).then((r) => r.rowCount);
await db.query(`update profiles set muted_notices = '{progress}' where id in (${id(1)}, ${id(3)})`);
const sent = [await tell(1, "progress"), await tell(1, "booking"), await tell(1, "important"), await tell(3, "progress")].join();
await run("a switched-off notification is skipped, for customers only", sent === "0,1,1,1" ? "select 1" : `select 'got ${sent}'::int`, "ok");
await run("important notifications can't be switched off", `update profiles set muted_notices = '{important}' where id = ${id(1)}`, "muted_notices");
await db.query("rollback");
await db.end();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
