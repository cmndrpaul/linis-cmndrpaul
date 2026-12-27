"use server";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";

export async function apply(_: { error?: string } | null, f: FormData): Promise<{ error?: string } | null> {
  const user = await requireRole("customer");
  const phone = String(f.get("phone") ?? "").replace(/[\s-]/g, "").replace(/^0/, "+63");
  if (!/^\+639\d{9}$/.test(phone)) return { error: "Enter a PH mobile number, like 0917 123 4567." };
  const rows = await sql`
    with p as (
      update profiles set role = 'cleaner', phone = ${phone}
      where id = ${user.id} and role = 'customer' and not exists (select 1 from bookings where customer_id = ${user.id})
      returning id)
    insert into cleaners (id) select id from p returning id`;
  if (!rows.length) return { error: "This account already has bookings. Please apply with a different email." };
  redirect("/cleaner");
}
