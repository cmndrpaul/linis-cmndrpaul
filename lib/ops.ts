import "server-only";
import { sql } from "./db";
import type { JobPhoto, Status } from "./data";

export type AdminBooking = {
  id: string; number: string; date: string; time: string; ends: string; overdue: boolean; status: Status; service: string; extras: string; total: number; paid: boolean;
  customer: string; place: string; notes: string; cleanerId: string | null; cleaner: string | null; cleaners: { id: string; name: string; state: "free" | "busy" | "off" }[]; photos: JobPhoto[];
};
export type View = "assign" | "upcoming" | "past";

const VIEWS: Record<View, Status[]> = { assign: ["requested"], upcoming: ["confirmed", "on_the_way", "cleaning"], past: ["done", "cancelled"] };

export async function adminBookings(view: View) {
  const rows = await sql`select b.id, 'LN-' || b.number as number, to_char(b.starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD') as date,
          to_char(b.starts_at at time zone 'Asia/Manila', 'HH24:MI') as time, to_char(b.ends_at at time zone 'Asia/Manila', 'HH24:MI') as ends,
          b.starts_at <= now() as overdue, b.status, s.name as service, b.total_pesos as total, b.payment_status = 'paid' as paid,
          coalesce((select string_agg(a.name, ', ' order by a.name) from booking_addons x join addons a on a.id = x.addon_id where x.booking_id = b.id), '') as extras,
          p.full_name as customer, concat_ws(', ', g.name, u.tower, 'Unit ' || u.number, u.size::text) as place, coalesce(u.access_notes, '') as notes,
          b.cleaner_id as "cleanerId", c.full_name as cleaner, coalesce((select json_agg(json_build_object('id', f.id, 'kind', f.kind) order by f.created_at) from booking_photos f where f.booking_id = b.id), '[]') as photos,
          case when b.status in ('requested', 'confirmed') then (select coalesce(json_agg(json_build_object('id', k.id, 'name', q.full_name, 'state', case when not cleaner_works(k.id, b.starts_at, b.ends_at) then 'off' when exists (
              select 1 from bookings o where o.cleaner_id = k.id and o.id <> b.id and o.status <> 'cancelled' and tstzrange(o.starts_at, o.ends_at) && tstzrange(b.starts_at, b.ends_at)) then 'busy' else 'free' end) order by q.full_name), '[]')
            from cleaners k join profiles q on q.id = k.id where k.status = 'approved') else '[]' end as cleaners
        from bookings b join services s on s.id = b.service_id join profiles p on p.id = b.customer_id
          join units u on u.id = b.unit_id join buildings g on g.id = u.building_id left join profiles c on c.id = b.cleaner_id
        where b.status = any(${VIEWS[view]}::booking_status[])
        order by case when ${view} = 'past' then -extract(epoch from b.starts_at) else extract(epoch from b.starts_at) end limit 100`;
  return rows as unknown as AdminBooking[];
}

export async function adminCounts() {
  const [c] = await sql`select (select count(*)::int from bookings where status = 'requested') as assign, (select count(*)::int from cleaners where status = 'pending') as pending`;
  return c as { assign: number; pending: number };
}

export type Job = {
  id: string; number: string; date: string; time: string; ends: string; today: boolean; status: Status; service: string; extras: string; includes: string[]; total: number; paid: boolean;
  customer: string; building: string; address: string; gate: string; unit: string; notes: string; rating: number | null; photos: JobPhoto[];
};
export type Schedule = { hours: { weekday: number; starts: string; ends: string }[]; off: string[] };
export async function cleanerJobs(cleanerId: string) {
  const [jobs, updates, sums, hours, off] = await sql.transaction([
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
    sql`select id, title, body from notifications where user_id = ${cleanerId} and read_at is null order by created_at desc limit 10`,
    sql`select count(*)::int as cleans, coalesce(sum(total_pesos) filter (where payment_status = 'paid'), 0)::int as cash from bookings
        where cleaner_id = ${cleanerId} and status = 'done' and date_trunc('month', starts_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila')`,
    sql`select weekday, to_char(starts, 'HH24:MI') as starts, to_char(ends, 'HH24:MI') as ends from cleaner_hours where cleaner_id = ${cleanerId} order by weekday`,
    sql`select to_char(day, 'YYYY-MM-DD') as day from cleaner_days_off where cleaner_id = ${cleanerId} and day >= (now() at time zone 'Asia/Manila')::date order by day`,
  ], { readOnly: true });
  return { jobs: jobs as unknown as Job[], updates: updates as unknown as { id: string; title: string; body: string }[], month: sums[0] as { cleans: number; cash: number }, schedule: { hours, off: off.map((o) => o.day) } as unknown as Schedule };
}
