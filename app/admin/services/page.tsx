import { type AdminExtra, type AdminService, Services } from "@/components/services";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";

export default async function Page() {
  await requireRole("admin");
  const [services, extras] = await sql.transaction([
    sql`select id, name, blurb, includes, active, takes_extras as extras, '/api/files/service/' || substr(photo_key, 10, 36) as photo, (select coalesce(json_object_agg(size, price_pesos), '{}') from service_prices where service_id = s.id) as price,
          (select coalesce(json_object_agg(size, minutes), '{}') from service_prices where service_id = s.id) as minutes from services s order by sort, name`,
    sql`select id, name, price_pesos as price, minutes, active from addons order by active desc, price_pesos, name`,
  ], { readOnly: true });
  return <Services services={services as unknown as AdminService[]} extras={extras as unknown as AdminExtra[]} />;
}
