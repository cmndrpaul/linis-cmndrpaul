"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { type FormResult, dbCode, isId } from "@/lib/guard";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/admin", "layout"); return null; };

export async function assignCleaner(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const id = f.get("id"), cleaner = f.get("cleaner");
  if (!isId(id)) return { error: "Booking not found." };
  if (!isId(cleaner)) return { error: "Choose a cleaner first." };
  try {
    const rows = await sql`
      with old as (select id, cleaner_id from bookings where id = ${id} and status in ('requested', 'confirmed') and starts_at > now() and cleaner_id is distinct from ${cleaner}::uuid and cleaner_works(${cleaner}::uuid, starts_at, ends_at) for update),
      b as (update bookings k set cleaner_id = ${cleaner}, status = 'confirmed' from old where k.id = old.id
            returning k.id, k.customer_id, k.starts_at, old.cleaner_id as before),
      n as (insert into notifications (user_id, booking_id, title, body)
            select b.customer_id, b.id, p.full_name || ' is your cleaner', to_char(b.starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') from b join profiles p on p.id = ${cleaner}
            union all select ${cleaner}::uuid, b.id, 'New job', to_char(b.starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') from b
            union all select b.before, b.id, 'Job given to another cleaner', to_char(b.starts_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, FMHH12:MI AM') from b where b.before is not null)
      select id from b`;
    if (!rows.length) {
      const [b] = await sql`select cleaner_works(${cleaner}::uuid, starts_at, ends_at) as works from bookings where id = ${id}`;
      if (b && !b.works) return { error: "That cleaner isn’t working at this time." };
    }
    return rows.length ? done() : { error: "This booking changed or already has that cleaner. Refresh and check." };
  } catch (e) {
    if (dbCode(e) === "23P01") return { error: "That cleaner already has a job at this time." };
    if (dbCode(e) === "23514") return { error: "That cleaner isn’t approved." };
    throw e;
  }
}

export async function adminCancel(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const id = f.get("id");
  if (!isId(id)) return { error: "Booking not found." };
  const rows = await sql`
    with b as (update bookings set status = 'cancelled', cancel_reason = 'Cancelled by admin' where id = ${id} and status in ('requested', 'confirmed') returning id, customer_id, cleaner_id),
    n as (insert into notifications (user_id, booking_id, title, body)
          select customer_id, id, 'Booking cancelled', 'We’re sorry, we couldn’t do this clean. You were not charged.' from b
          union all select cleaner_id, id, 'Job cancelled', 'You don’t need to go.' from b where cleaner_id is not null)
    select id from b`;
  return rows.length ? done() : { error: "This booking can’t be cancelled anymore." };
}

export async function adminMarkPaid(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const id = f.get("id");
  if (!isId(id)) return { error: "Booking not found." };
  await sql`update bookings set payment_status = 'paid' where id = ${id} and status = 'done'`;
  return done();
}

export async function setCleanerStatus(_: FormResult, f: FormData): Promise<FormResult> {
  const admin = await requireRole("admin");
  const id = f.get("id"), status = f.get("status");
  if (!isId(id) || (status !== "approved" && status !== "suspended")) return { error: "Cleaner not found." };
  if (status === "approved") {
    const rows = await sql`update cleaners set status = 'approved', reviewed_by = ${admin.id}, reviewed_at = now()
      where id = ${id} and id_document_key is not null and nbi_clearance_key is not null returning id`;
    if (!rows.length) return { error: "ID and NBI clearance are needed first." };
  } else {
    // Jobs that haven't started go back to the assign list, so no customer is left waiting.
    await sql`
      with c as (update cleaners set status = 'suspended', reviewed_by = ${admin.id}, reviewed_at = now() where id = ${id} returning id),
      b as (update bookings set cleaner_id = null, status = 'requested' from c where bookings.cleaner_id = c.id and bookings.status = 'confirmed' returning bookings.id, customer_id)
      insert into notifications (user_id, booking_id, title, body) select customer_id, id, 'We’re finding you a new cleaner', 'Your date and time stay the same.' from b`;
  }
  return done();
}
