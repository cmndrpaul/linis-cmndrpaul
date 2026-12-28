"use server";
import { revalidatePath } from "next/cache";
import type { FoundBooking } from "@/lib/data";
import { sql } from "@/lib/db";
import { type FormResult, isId } from "@/lib/guard";
import { OPEN_MINUTES, offerJobs, runChecks } from "@/lib/offers";
import { alertDevices } from "@/lib/push";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/admin", "layout"); return null; };

/** Finds one booking by its number, or a customer's bookings by name: the ones still going first, then the newest. */
export async function findBookings(query: string): Promise<{ error: string } | { found: FoundBooking[] }> {
  const admin = await requireRole("admin");
  const text = typeof query === "string" ? query.trim().slice(0, 80) : "";
  const digits = text.match(/^(?:LN[\s-]*)?(\d{1,12})$/i)?.[1] ?? null;
  if (!digits && text.length < 2) return { error: "Type a booking number or at least 2 letters of a name." };
  await runChecks(admin.id);
  // % and _ mean "anything" in a search, so they are taken literally here.
  const name = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  const found = await sql`select b.id, 'LN-' || b.number as number, b.status, to_char(b.starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD') as date,
      to_char(b.starts_at at time zone 'Asia/Manila', 'HH24:MI') as time, to_char(b.ends_at at time zone 'Asia/Manila', 'HH24:MI') as ends, s.name as service, b.total_pesos as total, b.payment_status = 'paid' as paid,
      coalesce((select string_agg(a.name, ', ' order by a.name) from booking_addons x join addons a on a.id = x.addon_id where x.booking_id = b.id), '') as extras,
      p.full_name as customer, concat_ws(', ', g.name, u.tower, 'Unit ' || u.number, u.size::text) as place, c.full_name as cleaner, c.phone as "cleanerPhone",
      b.starts_at > now() - make_interval(mins => ${OPEN_MINUTES}) as "inTime", to_char((b.starts_at + make_interval(mins => ${OPEN_MINUTES})) at time zone 'Asia/Manila', 'HH24:MI') as until
    from bookings b join services s on s.id = b.service_id join profiles p on p.id = b.customer_id join units u on u.id = b.unit_id join buildings g on g.id = u.building_id
      left join profiles c on c.id = b.cleaner_id
    where case when ${digits}::text is not null then b.number = ${digits}::bigint else p.full_name ilike ${name} end
    order by b.status in ('done', 'cancelled'), case when b.status in ('done', 'cancelled') then -extract(epoch from b.starts_at) else extract(epoch from b.starts_at) end limit 20`;
  return { found: found as unknown as FoundBooking[] };
}

/** Works until the job is done. The customer and the cleaner are both told. */
export async function adminCancel(_: FormResult, f: FormData): Promise<FormResult> {
  const admin = await requireRole("admin");
  const id = f.get("id");
  if (!isId(id)) return { error: "Booking not found." };
  const rows = await sql`
    with old as (select id, status from bookings where id = ${id} and status in ('requested', 'confirmed', 'on_the_way', 'cleaning') for update),
    b as (update bookings k set status = 'cancelled', cancel_reason = 'Cancelled by admin' from old where k.id = old.id returning k.id, k.customer_id, k.cleaner_id, old.status as before),
    n as (insert into notifications (user_id, booking_id, title, body)
          select customer_id, id, 'Booking cancelled', 'We’re sorry, we couldn’t do this booking. You were not charged.' from b
          union all select cleaner_id, id, 'Job cancelled', case when before = 'cleaning' then 'Our team stopped this job.' else 'You don’t need to go.' end from b where cleaner_id is not null)
    select id from b`;
  if (!rows.length) { done(); return { error: "This booking is already done or cancelled." }; }
  alertDevices([id], admin.id);
  return done();
}

/**
 * For a cleaner who can't be reached or doesn't show up: puts the job back in every cleaner's list. The admin never picks who gets it.
 * It stays the same booking, so it has to happen while cleaners can still take it.
 */
export async function adminReopen(_: FormResult, f: FormData): Promise<FormResult> {
  const admin = await requireRole("admin");
  const id = f.get("id");
  if (!isId(id)) return { error: "Booking not found." };
  const rows = await sql`
    with old as (select id, cleaner_id from bookings where id = ${id} and status in ('confirmed', 'on_the_way') and starts_at > now() - make_interval(mins => ${OPEN_MINUTES}) for update),
    b as (update bookings k set status = 'requested', cleaner_id = null from old where k.id = old.id returning k.id, k.customer_id, k.starts_at, old.cleaner_id as before),
    n as (insert into notifications (user_id, booking_id, title, body)
          select customer_id, id, 'We’re finding you a new cleaner', 'Your cleaner can’t make it. Your booking stays on the same day and time, so you don’t need to book again.' from b
          union all select before, id, 'Job taken off your list', to_char(starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') from b)
    select id, before from b`;
  if (!rows.length) { done(); return { error: "This booking changed, or it’s too late to find another cleaner." }; }
  await offerJobs([id], admin.id, rows[0].before);
  return done();
}
