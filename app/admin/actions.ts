"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";

export async function setCleanerStatus(f: FormData) {
  const admin = await requireRole("admin");
  const id = String(f.get("id")), status = String(f.get("status"));
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["approved", "suspended"].includes(status)) throw new Error("Bad request");
  await sql`update cleaners set status = ${status}::cleaner_status, reviewed_by = ${admin.id}, reviewed_at = now() where id = ${id}`;
  revalidatePath("/admin");
}
