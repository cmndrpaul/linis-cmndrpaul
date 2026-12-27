"use server";
import { revalidatePath } from "next/cache";
import { DAYS_OFF_AHEAD, HOURS, WEEK, dateLabel, dayAt } from "@/lib/data";
import { sql } from "@/lib/db";
import type { FormResult } from "@/lib/guard";
import { requireRole } from "@/lib/session";

const done = (): FormResult => { revalidatePath("/cleaner"); revalidatePath("/admin", "layout"); return null; };
const taken = (day: string) => ({ error: `You have a job on ${dateLabel(day)}. Give it back first, or keep that time.` });

/** Replaces the week. Refused if a job already accepted would fall outside the new hours. */
export async function saveHours(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const days: number[] = [], from: string[] = [], to: string[] = [];
  for (const [d, name] of WEEK) {
    if (!f.get(`on-${d}`)) continue;
    const a = String(f.get(`from-${d}`)), b = String(f.get(`to-${d}`));
    if (!HOURS.includes(a) || !HOURS.includes(b) || HOURS.indexOf(b) - HOURS.indexOf(a) < 2) return { error: `${name} needs at least 2 hours.` };
    days.push(d); from.push(a); to.push(b);
  }
  const [clash] = await sql`
    with n as (select * from unnest(${days}::smallint[], ${from}::time[], ${to}::time[]) as x(weekday, starts, ends)),
    bad as (select (b.starts_at at time zone 'Asia/Manila') as at, (b.ends_at at time zone 'Asia/Manila')::time as until from bookings b
      where b.cleaner_id = ${me.id} and b.status = 'confirmed' and b.starts_at > now() and not exists (select 1 from n where n.weekday = extract(dow from b.starts_at at time zone 'Asia/Manila')
        and n.starts <= (b.starts_at at time zone 'Asia/Manila')::time and n.ends >= (b.ends_at at time zone 'Asia/Manila')::time)),
    del as (delete from cleaner_hours where cleaner_id = ${me.id} and weekday <> all(${days}::smallint[]) and not exists (select 1 from bad)),
    ins as (insert into cleaner_hours (cleaner_id, weekday, starts, ends) select ${me.id}, weekday, starts, ends from n where not exists (select 1 from bad)
      on conflict (cleaner_id, weekday) do update set starts = excluded.starts, ends = excluded.ends)
    select to_char(min(at), 'YYYY-MM-DD') as day from bad`;
  return clash?.day ? taken(clash.day) : done();
}

export async function addDayOff(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const day = String(f.get("day"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || day < dayAt(0) || day > dayAt(DAYS_OFF_AHEAD)) return { error: `Choose a date in the next ${DAYS_OFF_AHEAD} days.` };
  const [r] = await sql`
    with bad as (select 1 from bookings where cleaner_id = ${me.id} and status in ('confirmed', 'on_the_way', 'cleaning') and (starts_at at time zone 'Asia/Manila')::date = ${day}::date limit 1),
    ins as (insert into cleaner_days_off (cleaner_id, day) select ${me.id}, ${day}::date where not exists (select 1 from bad) on conflict do nothing)
    select exists (select 1 from bad) as busy`;
  return r.busy ? taken(day) : done();
}

export async function removeDayOff(_: FormResult, f: FormData): Promise<FormResult> {
  const me = await requireRole("cleaner");
  const day = String(f.get("day"));
  if (/^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day))) await sql`delete from cleaner_days_off where cleaner_id = ${me.id} and day = ${day}::date`;
  return done();
}
