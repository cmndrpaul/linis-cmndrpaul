"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { type FormResult, dbCode, isId } from "@/lib/guard";
import { OPEN_MINUTES, offerJobs } from "@/lib/offers";
import { alertDevices } from "@/lib/push";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/cleaner"); return null; };
const NEXT = { on_the_way: ["confirmed", "Your cleaner is on the way"], cleaning: ["on_the_way", "Work has started"], done: ["cleaning", "Your booking is done"] } as const;

/**
 * Gives an open job to the first cleaner who taps "Take this job". Two taps at the same moment wait for each other in the database, so only one can win.
 * `at` is the date and time the cleaner saw. If the customer has moved the booking since, the cleaner has to look again.
 */
export async function takeJob(id: string, at: string): Promise<FormResult> {
  const me = await requireRole("cleaner");
  if (!isId(id) || typeof at !== "string") return { error: "Job not found." };
  try {
    // A replacement after someone gave the job back always reaches the customer, even with booking updates switched off.
    const rows = await sql`
      with b as (update bookings set cleaner_id = ${me.id}, status = 'confirmed'
        where id = ${id} and status = 'requested' and starts_at > now() - make_interval(mins => ${OPEN_MINUTES})
          and to_char(starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI') = ${at} and cleaner_works(${me.id}, starts_at, ends_at)
          and exists (select 1 from cleaners where id = ${me.id} and status = 'approved') returning id, customer_id, starts_at),
      n as (insert into notifications (user_id, booking_id, title, body, kind)
        select b.customer_id, b.id, p.full_name || ' is your cleaner', to_char(b.starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM'),
          case when exists (select 1 from booking_events e where e.booking_id = b.id and e.status = 'confirmed') then 'important' else 'booking' end from b join profiles p on p.id = ${me.id})
      select id from b`;
    revalidatePath("/cleaner");
    if (rows.length) { alertDevices([id], me.id); return null; }
    const [b] = await sql`select status, cleaner_id, to_char(starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI') as at, cleaner_works(${me.id}, starts_at, ends_at) as works from bookings where id = ${id}`;
    if (b?.cleaner_id === me.id) return null; // a second tap on a job that is already theirs
    return { error: !b || b.status === "cancelled" ? "This job was cancelled." : b.status !== "requested" ? "Another cleaner took this job first." : b.at !== at ? "The customer moved this job. Check the new time."
      : !b.works ? "This job is outside your working hours." : "This job isn’t open anymore." };
  } catch (e) {
    if (dbCode(e) === "23P01") { revalidatePath("/cleaner"); return { error: "You have another job at this time." }; }
    throw e;
  }
}

/** Moves a job one step forward. Only its own approved cleaner can, and only from the day of the job. */
export async function moveJob(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const id = f.get("id"), to = String(f.get("to"));
  if (!isId(id) || !Object.hasOwn(NEXT, to)) return { error: "Job not found." };
  const [from, title] = NEXT[to as keyof typeof NEXT];
  const rows = await sql`
    with b as (update bookings set status = ${to}::booking_status
      where id = ${id} and cleaner_id = ${me.id} and status = ${from}::booking_status
        and (starts_at at time zone 'Asia/Manila')::date <= (now() at time zone 'Asia/Manila')::date
        and exists (select 1 from cleaners where id = ${me.id} and status = 'approved') returning id, customer_id),
    n as (insert into notifications (user_id, booking_id, title, body, kind) select customer_id, id, ${title}, ${to === "done" ? "Please pay in cash and leave a rating." : ""}, ${to === "done" ? "finish" : "progress"} from b)
    select id from b`;
  if (rows.length) alertDevices([id], me.id);
  return rows.length ? done() : { error: "This job changed. Refresh and check." };
}

/** Puts a job back in every cleaner's list. The booking itself stays, so the customer doesn't have to book again. */
export async function declineJob(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const id = f.get("id");
  if (!isId(id)) return { error: "Job not found." };
  const rows = await sql`
    with b as (update bookings set cleaner_id = null, status = 'requested' where id = ${id} and cleaner_id = ${me.id} and status = 'confirmed' returning id, customer_id),
    n as (insert into notifications (user_id, booking_id, title, body) select customer_id, id, 'We’re finding you a new cleaner', 'Your cleaner can’t make it. Your booking stays on the same day and time, so you don’t need to book again.' from b)
    select id from b`;
  await offerJobs(rows.map((r) => r.id), me.id);
  return rows.length ? done() : { error: "You can’t give this job back anymore." };
}

export async function cashReceived(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const id = f.get("id");
  if (!isId(id)) return { error: "Job not found." };
  // The reminder has done its work, so it leaves their updates too.
  await sql`with b as (update bookings set payment_status = 'paid', cash_received_at = now() where id = ${id} and cleaner_id = ${me.id} and status = 'done' and payment_status = 'unpaid' returning id)
    update notifications n set read_at = now() from b where n.booking_id = b.id and n.user_id = ${me.id} and n.read_at is null and n.title = 'Did you receive the cash?'`;
  return done();
}

/** For a wrong tap: only the cleaner's own one, and only for a minute. After that the payment and photos stay locked. */
export async function undoCash(id: string): Promise<FormResult> {
  const me = await requireRole("cleaner");
  if (!isId(id)) return { error: "Job not found." };
  const rows = await sql`update bookings set payment_status = 'unpaid', cash_received_at = null
    where id = ${id} and cleaner_id = ${me.id} and status = 'done' and payment_status = 'paid' and cash_received_at > now() - interval '1 minute' returning id`;
  return rows.length ? done() : { error: "It’s too late to undo this. Ask the team for help." };
}

export async function clearUpdates(): Promise<FormResult> {
  const me = await requireRole("cleaner");
  await sql`update notifications set read_at = now() where user_id = ${me.id} and read_at is null`;
  return done();
}
