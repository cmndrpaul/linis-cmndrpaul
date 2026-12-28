"use server";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/home/actions";
import { auth } from "@/lib/auth/server";
import { MAX_BIO, dayAt } from "@/lib/data";
import { sql } from "@/lib/db";
import { mobile } from "@/lib/guard";
import { requireRole } from "@/lib/session";

// The Profile page of customers, cleaners and admins.
const no = (error: string): Result => ({ ok: false, error });
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** The login email isn't here: Neon Auth has changing it switched off. A cleaner's name isn't either: the team checked it against their ID. */
export async function updateProfile(input: { name: string; birthday: string; bio: string; phone?: string }): Promise<Result> {
  const me = await requireRole("customer", "cleaner", "admin");
  const name = text(input.name, 200), bio = text(input.bio, 1000).replace(/\r\n/g, "\n"), birthday = text(input.birthday, 20);
  if (bio.length > MAX_BIO) return no(`Keep your bio to ${MAX_BIO} characters.`);
  if (birthday) {
    const d = new Date(`${birthday}T00:00:00Z`);
    const real = /^\d{4}-\d{2}-\d{2}$/.test(birthday) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === birthday;
    if (!real || birthday < "1900-01-01" || birthday > dayAt(0)) return no("Enter a real birthday.");
  }
  if (me.role === "cleaner") {
    const phone = mobile(input.phone);
    if (!phone) return no("Enter a PH mobile number, like 0917 123 4567.");
    await sql`update profiles set phone = ${phone}, birthday = ${birthday || null}, bio = ${bio || null} where id = ${me.id}`;
    revalidatePath("/cleaner"); revalidatePath("/admin", "layout");
    return { ok: true };
  }
  if (!name || name.length > 80) return no("Enter your full name.");
  await sql`update profiles set full_name = ${name}, birthday = ${birthday || null}, bio = ${bio || null} where id = ${me.id}`;
  if (me.role === "admin") revalidatePath("/admin", "layout"); else revalidatePath("/home");
  return { ok: true };
}

/** Also logs out the person's other devices. */
export async function changePassword(input: { current: string; next: string }): Promise<Result> {
  await requireRole("customer", "cleaner", "admin");
  const { current, next } = input;
  if (typeof current !== "string" || typeof next !== "string" || !current) return no("Enter your current password.");
  if (next.length < 8) return no("Use at least 8 characters for your password.");
  if (next.length > 128 || current.length > 128) return no("Use 128 characters or fewer for your password.");
  if (next === current) return no("Your new password must be different.");
  const { error } = await auth.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
  if (!error) return { ok: true };
  if (error.status === 429) return no("Too many tries. Wait a minute, then try again.");
  if (/credential account/i.test(error.message ?? "")) return no("You log in with Google, so there’s no password to change here.");
  if (/invalid password/i.test(error.message ?? "") || error.code === "invalid_credentials") return no("Your current password is wrong.");
  console.error("Password change failed", error.status, error.code);
  return no("We couldn’t change your password. Please try again.");
}
