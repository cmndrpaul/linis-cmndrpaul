import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth/server";
import { sql } from "./db";

export type Role = "customer" | "cleaner" | "admin";
export type CurrentUser = { id: string; name: string; email: string; role: Role };
export const HOME: Record<Role, string> = { customer: "/home", cleaner: "/cleaner", admin: "/admin" };

/** The signed-in user, or null. The role always comes from our database, never from the browser. */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const { data } = await auth.getSession();
  const u = data?.user;
  if (!u) return null;
  let [p] = await sql`select full_name, role from profiles where id = ${u.id}`;
  if (!p) {
    // First visit after signing up, with email or Google. Everyone starts as a customer.
    await sql`insert into profiles (id, full_name) values (${u.id}, ${u.name?.trim() || u.email.split("@")[0]}) on conflict (id) do nothing`;
    [p] = await sql`select full_name, role from profiles where id = ${u.id}`;
  }
  return { id: u.id, email: u.email, name: p.full_name, role: p.role };
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/auth/sign-in");
}
/** Use in every page and server action that belongs to one role. */
export async function requireRole(role: Role) {
  const u = await requireUser();
  if (u.role !== role) redirect(HOME[u.role]);
  return u;
}
