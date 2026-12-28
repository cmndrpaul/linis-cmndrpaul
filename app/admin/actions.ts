"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { type FormResult, isId } from "@/lib/guard";
import { offerJobs } from "@/lib/offers";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/admin", "layout"); revalidatePath("/cleaner"); return null; };

/** Approves, rejects or suspends. Each only works from the status the button was shown for, in case another admin was faster. */
export async function setCleanerStatus(_: FormResult, f: FormData): Promise<FormResult> {
  const admin = await requireRole("admin");
  const id = f.get("id"), status = f.get("status");
  if (!isId(id)) return { error: "Cleaner not found." };
  if (status === "approved") {
    // `seen` stands for the two documents the admin had on screen. A photo that was replaced since then has to be checked first.
    const rows = await sql`update cleaners set status = 'approved', reject_reason = null, reviewed_by = ${admin.id}, reviewed_at = now()
      where id = ${id} and status <> 'approved' and right(id_document_key, 17) || right(nbi_clearance_key, 17) = ${String(f.get("seen") ?? "")} returning id`;
    if (!rows.length) { done(); return { error: "Something changed. Check both documents again." }; }
  } else if (status === "rejected") {
    const reason = String(f.get("reason") ?? "").replace(/\s+/g, " ").trim();
    if (!reason || reason.length > 200) return { error: "Write a reason, up to 200 letters." };
    const rows = await sql`update cleaners set status = 'rejected', reject_reason = ${reason}, reviewed_by = ${admin.id}, reviewed_at = now()
      where id = ${id} and status in ('pending', 'suspended') returning id`;
    if (!rows.length) { done(); return { error: "Something changed. Check their status again." }; }
  } else if (status === "suspended") {
    // Jobs that haven't started go back to every cleaner's list, so no customer has to book again.
    const rows = await sql`
      with c as (update cleaners set status = 'suspended', reviewed_by = ${admin.id}, reviewed_at = now() where id = ${id} and status = 'approved' returning id),
      b as (update bookings set cleaner_id = null, status = 'requested' from c where bookings.cleaner_id = c.id and bookings.status = 'confirmed' returning bookings.id, customer_id)
      insert into notifications (user_id, booking_id, title, body) select customer_id, id, 'We’re finding you a new cleaner', 'Your cleaner can’t make it. Your booking stays on the same day and time, so you don’t need to book again.' from b returning booking_id`;
    await offerJobs(rows.map((r) => r.booking_id), admin.id);
  } else return { error: "Cleaner not found." };
  return done();
}
