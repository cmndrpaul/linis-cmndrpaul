import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth/server";
import { sql } from "./db";

export type Role = "customer" | "cleaner" | "admin";
export type CurrentUser = { id: string; name: string; email: string; role: Role };
export const HOME: Record<Role, string> = { customer: "/home", cleaner: "/cleaner", admin: "/admin/cleaners" };

/**
 * Neon Auth erases the cookie of an ended login and renews an ageing one, but pages aren't allowed to change cookies, so there it throws.
 * A renewed login works on the second try. If that fails too, the login has ended and the person is logged out.
 * The second try asks a little differently, because Next.js answers an identical request in the same page load from memory.
 */
async function readSession() {
  for (const options of [undefined, { query: { disableCookieCache: true } }]) {
    try { return (await auth.getSession(options)).data; } catch (e) {
      if (!(e instanceof Error && e.message.startsWith("Cookies can only be modified"))) throw e;
    }
  }
  return null;
}

/** The signed-in user, or null. The role always comes from our database, never from the browser. */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const u = (await readSession())?.user;
  if (!u) return null;
  let [p] = await sql`select full_name, role from profiles where id = ${u.id}`;
  if (!p) {
    // First visit after signing up, with email or Google. Everyone starts as a customer.
    // The account must still exist: a deleted one stays logged in for a few minutes and must not come back as a new customer.
    await sql`insert into profiles (id, full_name) select id, ${(u.name?.trim() || u.email.split("@")[0]).slice(0, 80)} from neon_auth."user" where id = ${u.id} on conflict (id) do nothing`;
    [p] = await sql`select full_name, role from profiles where id = ${u.id}`;
    if (!p) return null;
  }
  return { id: u.id, email: u.email, name: p.full_name, role: p.role };
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/auth/sign-in");
}
/** Use in every page and server action, with the roles that may use it. */
export async function requireRole(...roles: Role[]) {
  const u = await requireUser();
  if (!roles.includes(u.role)) redirect(HOME[u.role]);
  return u;
}
