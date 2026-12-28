import "server-only";
import { sql } from "./db";
import { alertDevices } from "./push";

/** A job nobody has taken stays open until this many minutes after its start time. Then the customer is told it won't happen. */
export const OPEN_MINUTES = 60;

/**
 * Alerts every cleaner who can take these open jobs: approved, working then, and without another job at that time.
 * The jobs are already in everyone's list, so these are saved as read and only show as alerts on devices.
 * `by` made the change and gets no alert. `skip` is the cleaner who had the job, so they aren't asked to take it again.
 */
export async function offerJobs(bookings: string[], by: string, skip = by) {
  if (!bookings.length) return;
  // The booking itself is already saved, so a problem here must not look like a failed booking.
  try {
    await sql`insert into notifications (user_id, booking_id, title, body, read_at)
      select c.id, b.id, 'New job available', to_char(b.starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM'), now()
      from bookings b join cleaners c on c.status = 'approved' and c.id <> ${skip} and cleaner_works(c.id, b.starts_at, b.ends_at)
        and not exists (select 1 from bookings o where o.cleaner_id = c.id and o.status <> 'cancelled' and tstzrange(o.starts_at, o.ends_at) && tstzrange(b.starts_at, b.ends_at))
      where b.id = any(${bookings}::uuid[]) and b.status = 'requested'`;
  } catch (e) { console.error("Cleaners not told about a job", e); }
  alertDevices(bookings, by);
}

/** Things that should happen by themselves after a while. This runs when any customer, cleaner or admin opens a page, so no timer is needed. */
export async function runChecks(viewer: string) { await Promise.all([closeMissed(viewer), remindCash(viewer)]); }

/** Cancels requests that nobody took in time and tells the customer. */
async function closeMissed(viewer: string) {
  const rows = await sql`
    with b as (update bookings set status = 'cancelled', cancel_reason = 'No cleaner took it' where status = 'requested' and starts_at <= now() - make_interval(mins => ${OPEN_MINUTES}) returning id, customer_id),
    n as (insert into notifications (user_id, booking_id, title, body) select customer_id, id, 'No cleaner could take your booking', 'You were not charged. Please book another time.' from b)
    select id from b`;
  alertDevices(rows.map((r) => r.id), viewer);
}

/** Only the cleaner can say the cash arrived. If they haven't 30 minutes after finishing, this reminds them, once per job. */
async function remindCash(viewer: string) {
  const rows = await sql`
    with b as (update bookings set cash_reminded_at = now() where status = 'done' and payment_status = 'unpaid' and cash_reminded_at is null
        and exists (select 1 from booking_events e where e.booking_id = bookings.id and e.status = 'done' and e.created_at < now() - interval '30 minutes') returning id, cleaner_id, starts_at),
    n as (insert into notifications (user_id, booking_id, title, body) select cleaner_id, id, 'Did you receive the cash?', to_char(starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') || '. If you did, confirm it in Finished.' from b)
    select id from b`;
  alertDevices(rows.map((r) => r.id), viewer);
}
