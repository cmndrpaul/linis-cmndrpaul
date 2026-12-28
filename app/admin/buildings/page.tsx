import { type AdminBuilding, Buildings } from "@/components/buildings";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";

export default async function Page() {
  await requireRole("admin");
  const rows = await sql`
    select b.id, b.name, coalesce(b.address, '') as address, coalesce(b.gate_pass_rules, '') as gate, b.active,
      (select count(*)::int from units where building_id = b.id and archived_at is null) as units from buildings b order by b.active desc, b.name limit 500`;
  return <Buildings buildings={rows as unknown as AdminBuilding[]} />;
}
