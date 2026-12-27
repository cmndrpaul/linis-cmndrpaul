"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { type FormResult, isId } from "@/lib/guard";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/cleaner"); return null; };
const NEXT = { on_the_way: ["confirmed", "Your cleaner is on the way"], cleaning: ["on_the_way", "Cleaning has started"], done: ["cleaning", "Your clean is done"] } as const;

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
    n as (insert into notifications (user_id, booking_id, title, body) select customer_id, id, ${title}, ${to === "done" ? "Please pay in cash and leave a rating." : ""} from b)
    select id from b`;
  return rows.length ? done() : { error: "This job changed. Refresh and check." };
}

/** Gives a job back so an admin can assign someone else. */
export async function declineJob(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const id = f.get("id");
  if (!isId(id)) return { error: "Job not found." };
  const rows = await sql`
    with b as (update bookings set cleaner_id = null, status = 'requested' where id = ${id} and cleaner_id = ${me.id} and status = 'confirmed' returning id, customer_id),
    n as (insert into notifications (user_id, booking_id, title, body) select customer_id, id, 'We’re finding you a new cleaner', 'Your date and time stay the same.' from b)
    select id from b`;
  return rows.length ? done() : { error: "You can’t give this job back anymore." };
}

export async function cashReceived(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const id = f.get("id");
  if (!isId(id)) return { error: "Job not found." };
  await sql`update bookings set payment_status = 'paid' where id = ${id} and cleaner_id = ${me.id} and status = 'done'`;
  return done();
}

export async function clearUpdates(): Promise<FormResult> {
  const me = await requireRole("cleaner");
  await sql`update notifications set read_at = now() where user_id = ${me.id} and read_at is null`;
  return done();
}
