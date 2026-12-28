import "server-only";
import { cache } from "react";
import type { JobPhoto, Overview, Person, Status, Work } from "./data";
import { sql } from "./db";
import { OPEN_MINUTES } from "./offers";

/** Shown around every admin page: who is logged in, and how many cleaners wait for a review. */
export const adminHome = cache(async (id: string) => {
  const [p] = await sql`select coalesce(to_char(birthday, 'YYYY-MM-DD'), '') as birthday, coalesce(bio, '') as bio, '/api/files/avatar/' || id || '?v=' || right(avatar_key, 17) as avatar,
    (select count(*)::int from cleaners where status = 'pending') as pending from profiles where id = ${id}`;
  const { pending, ...profile } = p;
  return { pending, profile } as { pending: number; profile: Omit<Person, "id" | "name" | "email"> };
});

export async function adminOverview() {
  const [o] = await sql`select b.*, c.* from
    (select count(*) filter (where status = 'done' and this_month)::int as cleans, coalesce(sum(total_pesos) filter (where status = 'done' and payment_status = 'paid' and this_month), 0)::int as cash,
      count(*) filter (where booked_now)::int as booked, count(*) filter (where status = 'requested')::int as waiting, count(*) filter (where status = 'confirmed')::int as upcoming,
      count(*) filter (where status in ('on_the_way', 'cleaning'))::int as active, count(*) filter (where status = 'done' and payment_status = 'unpaid')::int as unpaid
      from bookings, lateral (select date_trunc('month', starts_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila') as this_month,
        date_trunc('month', created_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila') as booked_now) m) b,
    (select count(*) filter (where status = 'approved')::int as cleaners, count(*) filter (where status = 'pending')::int as pending from cleaners) c`;
  return o as Overview;
}

export type Job = {
  id: string; number: string; date: string; time: string; ends: string; today: boolean; status: Status; service: string; extras: string; includes: string[]; total: number; paid: boolean;
  customer: string; building: string; address: string; gate: string; unit: string; notes: string; rating: number | null; photos: JobPhoto[];
};
/** A job nobody has taken yet. The unit number, access notes and customer stay hidden, because every cleaner can see it. `problem` is why this cleaner can't take it. */
export type OpenJob = Job & { problem: "busy" | "off" | null };
export type Schedule = { hours: { weekday: number; starts: string; ends: string }[]; off: string[] };
export async function cleanerJobs(cleanerId: string) {
  const [jobs, open, updates, sums, hours, off, [me]] = await sql.transaction([
    sql`select b.id, 'LN-' || b.number as number, to_char(b.starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD') as date,
          to_char(b.starts_at at time zone 'Asia/Manila', 'HH24:MI') as time, to_char(b.ends_at at time zone 'Asia/Manila', 'HH24:MI') as ends,
          (b.starts_at at time zone 'Asia/Manila')::date <= (now() at time zone 'Asia/Manila')::date as today,
          b.status, s.name as service, s.includes, b.total_pesos as total, b.payment_status = 'paid' as paid, split_part(p.full_name, ' ', 1) as customer,
          coalesce((select string_agg(a.name, ', ' order by a.name) from booking_addons x join addons a on a.id = x.addon_id where x.booking_id = b.id), '') as extras,
          g.name as building, coalesce(g.address, '') as address, coalesce(g.gate_pass_rules, '') as gate, concat_ws(', ', u.tower, 'Floor ' || u.floor, 'Unit ' || u.number, u.size::text) as unit, coalesce(u.access_notes, '') as notes, r.rating,
          coalesce((select json_agg(json_build_object('id', f.id, 'kind', f.kind) order by f.created_at) from booking_photos f where f.booking_id = b.id), '[]') as photos
        from bookings b join services s on s.id = b.service_id join profiles p on p.id = b.customer_id
          join units u on u.id = b.unit_id join buildings g on g.id = u.building_id left join reviews r on r.booking_id = b.id
        where b.cleaner_id = ${cleanerId} and b.status <> 'cancelled'
        order by b.status = 'done', case when b.status = 'done' then -extract(epoch from b.starts_at) else extract(epoch from b.starts_at) end limit 100`,
    sql`select b.id, 'LN-' || b.number as number, to_char(b.starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD') as date,
          to_char(b.starts_at at time zone 'Asia/Manila', 'HH24:MI') as time, to_char(b.ends_at at time zone 'Asia/Manila', 'HH24:MI') as ends,
          false as today, b.status, s.name as service, s.includes, b.total_pesos as total, false as paid, '' as customer,
          coalesce((select string_agg(a.name, ', ' order by a.name) from booking_addons x join addons a on a.id = x.addon_id where x.booking_id = b.id), '') as extras,
          g.name as building, coalesce(g.address, '') as address, '' as gate, u.size::text as unit, '' as notes, null as rating, '[]'::json as photos, w.problem
        from bookings b join services s on s.id = b.service_id join units u on u.id = b.unit_id join buildings g on g.id = u.building_id,
          lateral (select case when exists (select 1 from bookings o where o.cleaner_id = ${cleanerId} and o.status <> 'cancelled' and tstzrange(o.starts_at, o.ends_at) && tstzrange(b.starts_at, b.ends_at)) then 'busy'
            when not cleaner_works(${cleanerId}, b.starts_at, b.ends_at) then 'off' end as problem) w
        where b.status = 'requested' and b.starts_at > now() - make_interval(mins => ${OPEN_MINUTES}) order by w.problem is not null, b.starts_at limit 100`,
    sql`select id, title, body from notifications where user_id = ${cleanerId} and read_at is null order by created_at desc limit 10`,
    sql`select count(*)::int as cleans, coalesce(sum(total_pesos) filter (where payment_status = 'paid'), 0)::int as cash from bookings
        where cleaner_id = ${cleanerId} and status = 'done' and date_trunc('month', starts_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila')`,
    sql`select weekday, to_char(starts, 'HH24:MI') as starts, to_char(ends, 'HH24:MI') as ends from cleaner_hours where cleaner_id = ${cleanerId} order by weekday`,
    sql`select to_char(day, 'YYYY-MM-DD') as day from cleaner_days_off where cleaner_id = ${cleanerId} and day >= (now() at time zone 'Asia/Manila')::date order by day`,
    // The end of the key changes with every new photo, so browsers never show an old one.
    sql`select coalesce(p.phone, '') as phone, coalesce(to_char(p.birthday, 'YYYY-MM-DD'), '') as birthday, coalesce(p.bio, '') as bio, '/api/files/avatar/' || p.id || '?v=' || right(p.avatar_key, 17) as avatar,
          to_char(c.created_at at time zone 'Asia/Manila', 'Mon YYYY') as joined, (select count(*)::int from bookings where cleaner_id = p.id and status = 'done') as cleans,
          (select json_agg((select count(*)::int from reviews r join bookings b on b.id = r.booking_id where b.cleaner_id = p.id and r.rating = n) order by n) from generate_series(1, 5) n) as stars
        from profiles p join cleaners c on c.id = p.id where p.id = ${cleanerId}`,
  ], { readOnly: true });
  const { joined, cleans, stars, ...profile } = me;
  return { profile: profile as Omit<Person, "id" | "name" | "email">, work: { joined, cleans, stars } as Work, jobs: jobs as unknown as Job[], open: open as unknown as OpenJob[], updates: updates as unknown as { id: string; title: string; body: string }[], month: sums[0] as { cleans: number; cash: number }, schedule: { hours, off: off.map((o) => o.day) } as unknown as Schedule };
}
