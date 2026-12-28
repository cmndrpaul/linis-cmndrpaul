import { type AdminCleaner, Cleaners } from "@/components/cleaners";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";

export default async function Page() {
  await requireRole("admin");
  // Applications with both documents come first, because the admin can act on those.
  const cleaners = await sql`select c.id, c.status, (select coalesce(array_agg(weekday::int), '{}') from cleaner_hours where cleaner_id = c.id) as days, c.id_document_key is not null as doc, c.nbi_clearance_key is not null as nbi, p.full_name as name, p.phone, c.reject_reason as reason, right(c.id_document_key, 17) || right(c.nbi_clearance_key, 17) as seen,
          '/api/files/avatar/' || p.id || '?v=' || right(p.avatar_key, 17) as avatar, to_char(c.created_at at time zone 'Asia/Manila', 'Mon FMDD, YYYY') as applied, j.taken, j.active, j.finished, j.rating
        from cleaners c join profiles p on p.id = c.id, lateral (select count(*) filter (where b.status = 'confirmed')::int as taken, count(*) filter (where b.status in ('on_the_way', 'cleaning'))::int as active,
          count(*) filter (where b.status = 'done')::int as finished, round(avg(r.rating), 1)::float as rating
          from bookings b left join reviews r on r.booking_id = b.id where b.cleaner_id = c.id) j
        order by c.status, c.status = 'pending' and (c.id_document_key is null or c.nbi_clearance_key is null), c.created_at desc limit 200`;
  return <Cleaners cleaners={cleaners as unknown as AdminCleaner[]} />;
}
