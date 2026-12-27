import { Edit } from "@/components/edit";
import { Hidden, Visible } from "@/components/visible";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { input } from "@/lib/styles";
import { saveBuilding } from "../menu-actions";

type B = { id: string; name: string; address: string; gate: string; active: boolean; units: number };
const grid = "grid gap-2 md:grid-cols-[1fr_1.2fr_1.2fr_auto]";

function Fields({ b }: { b?: B }) {
  const of = b ? ` of ${b.name}` : " of new building";
  return <>
    {b && <input type="hidden" name="id" value={b.id} />}
    <input name="name" defaultValue={b?.name} required maxLength={60} placeholder="Building name" aria-label={`Name${of}`} className={input} />
    <input name="address" defaultValue={b?.address} maxLength={160} placeholder="Street, city" aria-label={`Address${of}`} className={input} />
    <input name="gate" defaultValue={b?.gate} maxLength={300} placeholder="Gate pass rules for cleaners" aria-label={`Gate rules${of}`} className={input} />
  </>;
}

export default async function Page() {
  await requireRole("admin");
  const rows = await sql`
    select b.id, b.name, coalesce(b.address, '') as address, coalesce(b.gate_pass_rules, '') as gate, b.active,
      (select count(*)::int from units where building_id = b.id and archived_at is null) as units from buildings b order by b.active desc, b.name limit 500`;
  return (
    <>
      <p className="mb-3 text-mute">Cleaners see the address and gate rules on their jobs. Hiding a building stops new units there. Units already saved can still book.</p>
      <section className="mb-3 rounded-2xl bg-white p-3.5"><h2 className="mb-1.5 font-bold">Add a building</h2><Edit action={saveBuilding} name="new building" label="Add" clear className={grid}><Fields /></Edit></section>
      {rows.length > 0 && <ul className="divide-y divide-line rounded-2xl bg-white px-3.5">{(rows as unknown as B[]).map((b) => (
        <li key={b.id} className="flex items-start gap-2 py-2"><div className="min-w-0 flex-1"><Edit action={saveBuilding} name={b.name} version={JSON.stringify([b.name, b.address, b.gate])} className={grid}><Fields b={b} /></Edit></div>
          <div className="grid justify-items-center gap-1"><Visible kind="building" id={b.id} on={b.active} name={b.name} />{b.active ? <span className="num text-sm text-mute">{b.units} {b.units === 1 ? "unit" : "units"}</span> : <Hidden />}</div></li>))}</ul>}
    </>
  );
}
