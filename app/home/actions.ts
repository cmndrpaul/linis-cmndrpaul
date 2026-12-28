"use server";
import { revalidatePath } from "next/cache";
import { NOTICE_KINDS, type NoticeKind, SIZES, type Size, dateLabel, fits, timeLabel, validSlot } from "@/lib/data";
import { sql } from "@/lib/db";
import { isId } from "@/lib/guard";
import { offerJobs } from "@/lib/offers";
import { alertDevices } from "@/lib/push";
import { requireRole } from "@/lib/session";

export type Result = { ok: true; id?: string } | { ok: false; error: string };
const no = (error: string): Result => ({ ok: false, error });
const yes = (id?: string): Result => { revalidatePath("/home"); return { ok: true, id }; };
const MAX_NEW = 10, MAX_UNITS = 20;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const clash = (e: unknown): string | null => {
  const { code, constraint } = (e ?? {}) as { code?: string; constraint?: string };
  if (code !== "23P01") return null;
  return constraint === "no_double_booking" ? "Your cleaner isn’t free then. Pick another time." : "This unit already has a booking at that time.";
};

export async function addUnit(input: { buildingId: string; size: Size; tower: string; floor: string; number: string; notes: string }): Promise<Result> {
  const me = await requireRole("customer");
  const number = text(input.number, 20);
  if (!isId(input.buildingId) || !SIZES.includes(input.size)) return no("Choose a building and size.");
  if (!number) return no("Enter your unit number.");
  const [{ n }] = await sql`select count(*)::int as n from units where owner_id = ${me.id} and archived_at is null`;
  if (n >= MAX_UNITS) return no("You can save up to 20 units. Remove one first.");
  const [u] = await sql`
    insert into units (owner_id, building_id, tower, floor, number, size, access_notes)
    select ${me.id}, id, ${text(input.tower, 40) || null}, ${text(input.floor, 10) || null}, ${number}, ${input.size}::unit_size, ${text(input.notes, 300) || null}
    from buildings where id = ${input.buildingId} and active returning id`;
  return u ? yes(u.id) : no("That building isn’t available.");
}

export async function removeUnit(id: string): Promise<Result> {
  const me = await requireRole("customer");
  if (!isId(id)) return no("Unit not found.");
  const rows = await sql`
    update units set archived_at = now() where id = ${id} and owner_id = ${me.id} and archived_at is null
      and not exists (select 1 from bookings where unit_id = ${id} and status not in ('done', 'cancelled')) returning id`;
  return rows.length ? yes() : no("This unit has an upcoming booking. Cancel that first.");
}

export async function createBooking(input: { serviceId: string; unitId: string; addons: string[]; date: string; time: string; total: number }): Promise<Result> {
  const me = await requireRole("customer");
  const { date, time } = input, serviceId = text(input.serviceId, 40);
  if (!isId(input.unitId) || !Array.isArray(input.addons) || !Number.isInteger(input.total)) return no("Something is missing. Please start again.");
  if (!validSlot(date, time)) return no("Pick another date and time.");
  // Every request alerts the cleaners, so nobody can send them by the dozen.
  const [{ n }] = await sql`select count(*)::int as n from bookings where customer_id = ${me.id} and (status = 'requested' or created_at > now() - interval '1 hour')`;
  if (n >= MAX_NEW) return no("You have many new bookings already. Wait for a cleaner to take one, or try again in an hour.");
  const addons = [...new Set(input.addons.map((a) => text(a, 40)))];
  try {
    // Prices and durations come from the database. The browser's total must match what the customer saw.
    const [b] = await sql`
      with u as (select id, size from units where id = ${input.unitId} and owner_id = ${me.id} and archived_at is null),
      p as (select sp.price_pesos, sp.minutes, s.name from service_prices sp join services s on s.id = sp.service_id and s.active join u on u.size = sp.size where sp.service_id = ${serviceId}),
      a as (select id, price_pesos, minutes from addons where active and id = any(${addons}::text[]) and exists (select 1 from services where id = ${serviceId} and takes_extras)),
      t as (select coalesce(sum(price_pesos), 0)::int as price, coalesce(sum(minutes), 0)::int as minutes, count(*)::int as n from a),
      w as (select s as starts, s + make_interval(mins => p.minutes + t.minutes) as ends, p.price_pesos as base, p.price_pesos + t.price as total, p.name
            from p, t, (select (${date}::date + ${time}::time) at time zone 'Asia/Manila' as s) x where t.n = ${addons.length}),
      b as (insert into bookings (customer_id, unit_id, service_id, starts_at, ends_at, service_price_pesos, total_pesos)
            select ${me.id}, u.id, ${serviceId}, w.starts, w.ends, w.base, w.total from u, w
            where w.total = ${input.total} and w.ends <= (${date}::date + time '21:00') at time zone 'Asia/Manila' returning id),
      ba as (insert into booking_addons (booking_id, addon_id, price_pesos) select b.id, a.id, a.price_pesos from b, a),
      n as (insert into notifications (user_id, booking_id, title, body, kind) select ${me.id}, b.id, w.name || ' requested', ${`${dateLabel(date)}, ${timeLabel(time)}. We’re looking for your cleaner.`}, 'booking' from b, w)
      select id from b`;
    if (!b) { revalidatePath("/home"); return no("The price or time has changed. Check your booking and try again."); }
    await offerJobs([b.id], me.id);
    return yes(b.id);
  } catch (e) {
    const m = clash(e); if (m) return no(m);
    throw e;
  }
}

export async function rescheduleBooking(id: string, date: string, time: string): Promise<Result> {
  const me = await requireRole("customer");
  if (!isId(id) || !validSlot(date, time)) return no("Pick another date and time.");
  const [b] = await sql`select (extract(epoch from ends_at - starts_at) / 60)::int as minutes,
      cleaner_id is null or cleaner_works(cleaner_id, (${date}::date + ${time}::time) at time zone 'Asia/Manila', (${date}::date + ${time}::time) at time zone 'Asia/Manila' + (ends_at - starts_at)) as works
    from bookings where id = ${id} and customer_id = ${me.id}`;
  if (!b) return no("Booking not found.");
  if (!fits(time, b.minutes)) return no("This booking would finish too late. Pick an earlier time.");
  if (!b.works) return no("Your cleaner isn’t free then. Pick another time.");
  try {
    const rows = await sql`
      with b as (update bookings set starts_at = (${date}::date + ${time}::time) at time zone 'Asia/Manila', ends_at = (${date}::date + ${time}::time) at time zone 'Asia/Manila' + (ends_at - starts_at)
        where id = ${id} and customer_id = ${me.id} and status in ('requested', 'confirmed')
          -- Checked again here, because a cleaner can take the job at the same moment.
          and (cleaner_id is null or cleaner_works(cleaner_id, (${date}::date + ${time}::time) at time zone 'Asia/Manila', (${date}::date + ${time}::time) at time zone 'Asia/Manila' + (ends_at - starts_at))) returning id, cleaner_id),
      n as (insert into notifications (user_id, booking_id, title, body, kind) select ${me.id}, id, 'Booking moved', ${`Now on ${dateLabel(date)}, ${timeLabel(time)}`}, 'booking' from b
        union all select cleaner_id, id, 'Customer moved a job', ${`Now on ${dateLabel(date)}, ${timeLabel(time)}`}, 'important' from b where cleaner_id is not null)
      select id, cleaner_id from b`;
    // Without a cleaner yet, the new time may suit other cleaners.
    if (rows.length && !rows[0].cleaner_id) await offerJobs([id], me.id);
    else if (rows.length) alertDevices([id], me.id);
    return rows.length ? yes() : no("This booking can’t be moved anymore.");
  } catch (e) {
    const m = clash(e); if (m) return no(m);
    throw e;
  }
}

export async function cancelBooking(id: string): Promise<Result> {
  const me = await requireRole("customer");
  if (!isId(id)) return no("Booking not found.");
  const rows = await sql`
    with b as (update bookings set status = 'cancelled', cancel_reason = 'Cancelled by customer'
      where id = ${id} and customer_id = ${me.id} and status in ('requested', 'confirmed') returning id, cleaner_id, starts_at),
    n as (insert into notifications (user_id, booking_id, title, body, kind) select ${me.id}, id, 'Booking cancelled', 'You were not charged.', 'booking' from b
      union all select cleaner_id, id, 'Job cancelled by the customer', to_char(starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM'), 'important' from b where cleaner_id is not null)
    select id from b`;
  if (rows.length) alertDevices([id], me.id);
  return rows.length ? yes() : no("This booking can’t be cancelled anymore.");
}

export async function rateBooking(id: string, rating: number, comment: string): Promise<Result> {
  const me = await requireRole("customer");
  if (!isId(id) || ![1, 2, 3, 4, 5].includes(rating)) return no("Choose 1 to 5 stars.");
  const rows = await sql`
    insert into reviews (booking_id, rating, comment) select id, ${rating}, ${text(comment, 1000) || null} from bookings
    where id = ${id} and customer_id = ${me.id} and status = 'done' on conflict (booking_id) do nothing returning booking_id`;
  return rows.length ? yes() : no("This booking can’t be rated.");
}

/** One notification, or all of them when no id is given. */
export async function markRead(id?: string): Promise<Result> {
  const me = await requireRole("customer");
  if (id !== undefined && !isId(id)) return no("Notification not found.");
  await sql`update notifications set read_at = now() where user_id = ${me.id} and read_at is null and (${id ?? null}::uuid is null or id = ${id ?? null}::uuid)`;
  return yes();
}

/** The database then skips that kind of notification, whoever sends it. */
export async function setNotice(kind: NoticeKind, on: boolean): Promise<Result> {
  const me = await requireRole("customer");
  if (!NOTICE_KINDS.includes(kind) || typeof on !== "boolean") return no("Setting not found.");
  await sql`update profiles set muted_notices = array_remove(muted_notices, ${kind}) || case when ${on}::boolean then '{}'::text[] else array[${kind}::text] end where id = ${me.id}`;
  return yes();
}
