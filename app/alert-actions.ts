"use server";
import { sql } from "@/lib/db";
import { requireUser } from "@/lib/session";

// We send requests to this address later, so only the browsers' own push services are allowed.
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
const isKey = (v: unknown, max: number): v is string => typeof v === "string" && v.length >= 16 && v.length <= max && /^[\w-]+=*$/.test(v);
const isEndpoint = (v: unknown): v is string => {
  if (typeof v !== "string" || v.length > 1000 || !URL.canParse(v)) return false;
  const u = new URL(v);
  return u.protocol === "https:" && !u.port && !u.username && HOSTS.some((h) => h.test(u.hostname));
};

/** Remembers this device for the logged-in person. A shared device belongs to whoever logged in last. */
export async function saveDevice(d: { endpoint: string; p256dh: string; auth: string; lang: string }): Promise<boolean> {
  const me = await requireUser();
  if (!isEndpoint(d?.endpoint) || !isKey(d.p256dh, 200) || !isKey(d.auth, 100)) return false;
  const lang = d.lang === "fil" ? "fil" : "en";
  await sql`insert into push_devices (endpoint, user_id, p256dh, auth, lang) values (${d.endpoint}, ${me.id}, ${d.p256dh}, ${d.auth}, ${lang})
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, created_at = now()`;
  // Ten devices are plenty for one person. The oldest ones go first.
  await sql`delete from push_devices where user_id = ${me.id} and endpoint not in (select endpoint from push_devices where user_id = ${me.id} order by created_at desc limit 10)`;
  return true;
}

export async function removeDevice(endpoint: string): Promise<void> {
  const me = await requireUser();
  if (typeof endpoint === "string") await sql`delete from push_devices where endpoint = ${endpoint} and user_id = ${me.id}`;
}
