import { Edit } from "@/components/edit";
import { Hidden, Visible } from "@/components/visible";
import { SIZES, type Size } from "@/lib/data";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { input } from "@/lib/styles";
import { saveExtra, saveService } from "../menu-actions";

type S = { id: string; name: string; blurb: string; includes: string[]; active: boolean; price: Partial<Record<Size, number>>; minutes: Partial<Record<Size, number>> };
type X = { id: string; name: string; price: number; minutes: number; active: boolean };

const Money = (p: React.ComponentProps<"input">) => (
  <span className="relative block min-w-0"><span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-mute">₱</span><input type="number" inputMode="numeric" min={1} max={100000} step={1} required {...p} className={`${input} num pl-7`} /></span>
);
const Hours = ({ max = 13, ...p }: React.ComponentProps<"input">) => (
  <span className="relative block min-w-0"><input type="number" inputMode="decimal" min={0.5} max={max} step={0.5} required {...p} className={`${input} num pr-9`} /><span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-mute">hrs</span></span>
);
const row = "flex flex-wrap items-center gap-2 sm:flex-nowrap";

export default async function Page() {
  await requireRole("admin");
  const [services, extras] = await sql.transaction([
    sql`select id, name, blurb, includes, active, (select coalesce(json_object_agg(size, price_pesos), '{}') from service_prices where service_id = s.id) as price,
          (select coalesce(json_object_agg(size, minutes), '{}') from service_prices where service_id = s.id) as minutes from services s order by sort, name`,
    sql`select id, name, price_pesos as price, minutes, active from addons order by active desc, price_pesos, name`,
  ], { readOnly: true });
  return (
    <>
      <p className="mb-3 text-mute">New prices apply to new bookings. Bookings already made keep their price.</p>
      <div className="grid items-start gap-3 lg:grid-cols-2">{(services as unknown as S[]).map((s) => (
        <section key={s.id} className="rounded-2xl bg-white p-3.5">
          <div className="mb-2 flex h-11 items-center gap-2"><h2 className="text-lg font-bold">{s.name}</h2>{!s.active && <Hidden />}<span className="ml-auto"><Visible kind="service" id={s.id} on={s.active} name={s.name} /></span></div>
          <Edit action={saveService} name={s.name} version={JSON.stringify([s.name, s.blurb, s.includes, s.price, s.minutes])} className="grid gap-2">
            <input type="hidden" name="id" value={s.id} />
            <div className="grid w-full gap-2 sm:grid-cols-[2fr_3fr]">
              <label className="text-sm font-semibold">Name<input name="name" defaultValue={s.name} required maxLength={40} className={`${input}`} /></label>
              <label className="text-sm font-semibold">Short description<input name="blurb" defaultValue={s.blurb} required maxLength={80} className={`${input}`} /></label></div>
            <table className="w-full table-fixed"><thead><tr className="text-left text-sm"><th className="w-16 font-semibold">Size</th><th className="font-semibold">Price</th><th className="pl-2 font-semibold">Time needed</th></tr></thead>
              <tbody>{SIZES.map((z) => <tr key={z}><th className="pt-1.5 text-left font-semibold">{z}</th>
                <td className="pt-1.5"><Money name={`price-${z}`} defaultValue={s.price[z]} aria-label={`${s.name} ${z} price`} /></td>
                <td className="pl-2 pt-1.5"><Hours name={`hours-${z}`} defaultValue={s.minutes[z] && s.minutes[z] / 60} aria-label={`${s.name} ${z} hours`} /></td></tr>)}</tbody></table>
            <label className="text-sm font-semibold">Checklist, one per line<textarea name="includes" defaultValue={s.includes.join("\n")} required rows={5} className="block w-full rounded-xl border border-line px-3 py-2 text-base font-normal" /></label>
          </Edit>
        </section>))}</div>
      <section className="mt-3 rounded-2xl bg-white p-3.5"><h2 className="mb-1 text-lg font-bold">Extras</h2>
        <ul className="divide-y divide-line">{(extras as unknown as X[]).map((x) => (
          <li key={x.id} className="flex items-start gap-2 py-2"><div className="min-w-0 flex-1">
            <Edit action={saveExtra} name={x.name} version={JSON.stringify([x.name, x.price, x.minutes])} className={row}>
              <input type="hidden" name="id" value={x.id} />
              <span className="flex min-w-0 grow basis-full sm:basis-0 items-center gap-2"><input name="name" defaultValue={x.name} required maxLength={30} aria-label={`Name of ${x.name}`} className={input} />{!x.active && <Hidden />}</span>
              <span className="min-w-0 flex-1 sm:w-28 sm:flex-none"><Money name="price" defaultValue={x.price} aria-label={`${x.name} price`} /></span><span className="min-w-0 flex-1 sm:w-24 sm:flex-none"><Hours name="hours" max={4} defaultValue={x.minutes / 60} aria-label={`${x.name} hours`} /></span>
            </Edit></div><Visible kind="extra" id={x.id} on={x.active} name={x.name} /></li>))}
          <li className="py-2"><p className="text-sm font-semibold">Add an extra</p>
            <Edit action={saveExtra} name="new extra" label="Add" clear className={row}>
              <span className="min-w-0 grow basis-full sm:basis-0"><input name="name" required maxLength={30} placeholder="Ironing" aria-label="New extra name" className={input} /></span>
              <span className="min-w-0 flex-1 sm:w-28 sm:flex-none"><Money name="price" aria-label="New extra price" /></span><span className="min-w-0 flex-1 sm:w-24 sm:flex-none"><Hours name="hours" max={4} aria-label="New extra hours" /></span>
            </Edit></li></ul>
      </section>
    </>
  );
}
