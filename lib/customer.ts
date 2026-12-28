import "server-only";
import type { AppUser, CustomerData } from "./data";
import { sql } from "./db";

/** Everything the customer screens show. Every personal query is limited to `userId`. */
export async function loadCustomer(userId: string): Promise<{ data: CustomerData; profile: Omit<AppUser, "id" | "name" | "email"> }> {
  const [services, addons, buildings, units, bookings, notices, [profile]] = await sql.transaction([
    sql`select s.id, s.name, s.blurb, s.includes, s.takes_extras as extras, '/api/files/service/' || substr(s.photo_key, 10, 36) as photo,
          (select coalesce(json_object_agg(size, price_pesos), '{}') from service_prices where service_id = s.id) as price,
          (select coalesce(json_object_agg(size, minutes), '{}') from service_prices where service_id = s.id) as minutes,
          r.rating, r.reviews
        from services s, lateral (select round(avg(r.rating), 1)::float as rating, count(*)::int as reviews
          from reviews r join bookings b on b.id = r.booking_id where b.service_id = s.id) r
        where s.active order by s.sort, s.name`,
    sql`select id, name, price_pesos as price, minutes from addons where active order by price_pesos, name`,
    sql`select id, name from buildings where active order by name`,
    sql`select u.id, b.name as building, coalesce(u.tower, '') as tower, coalesce(u.floor, '') as floor, u.number, u.size, coalesce(u.access_notes, '') as notes
        from units u join buildings b on b.id = u.building_id where u.owner_id = ${userId} and u.archived_at is null order by u.created_at desc`,
    sql`select k.id, 'LN-' || k.number as number, k.service_id as "serviceId", s.name as "serviceName", '/api/files/service/' || substr(s.photo_key, 10, 36) as "servicePhoto",
          json_build_object('id', u.id, 'building', b.name, 'tower', coalesce(u.tower, ''), 'floor', coalesce(u.floor, ''), 'number', u.number, 'size', u.size, 'notes', coalesce(u.access_notes, '')) as unit,
          array(select addon_id from booking_addons where booking_id = k.id) as addons,
          coalesce((select string_agg(a.name, ', ' order by a.name) from booking_addons x join addons a on a.id = x.addon_id where x.booking_id = k.id), '') as extras,
          (extract(epoch from k.ends_at - k.starts_at) / 60)::int as minutes,
          to_char(k.starts_at at time zone 'Asia/Manila', 'YYYY-MM-DD') as date, to_char(k.starts_at at time zone 'Asia/Manila', 'HH24:MI') as time,
          k.status, k.total_pesos as total, c.full_name as cleaner, r.rating,
          coalesce((select json_agg(json_build_object('id', f.id, 'kind', f.kind) order by f.created_at) from booking_photos f where f.booking_id = k.id), '[]') as photos
        from bookings k join services s on s.id = k.service_id join units u on u.id = k.unit_id join buildings b on b.id = u.building_id
          left join profiles c on c.id = k.cleaner_id left join reviews r on r.booking_id = k.id
        where k.customer_id = ${userId} order by k.starts_at desc limit 100`,
    sql`select id, title, body, to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as at, read_at is null as unread, booking_id as "bookingId"
        from notifications where user_id = ${userId} order by created_at desc limit 50`,
    // The end of the key changes with every new photo, so browsers never show an old one.
    sql`select coalesce(to_char(birthday, 'YYYY-MM-DD'), '') as birthday, coalesce(bio, '') as bio, '/api/files/avatar/' || id || '?v=' || right(avatar_key, 17) as avatar, muted_notices as muted from profiles where id = ${userId}`,
  ], { readOnly: true });
  return { data: { services, addons, buildings, units, bookings, notices }, profile } as unknown as Awaited<ReturnType<typeof loadCustomer>>;
}
