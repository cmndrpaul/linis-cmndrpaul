"use client";
import { Buildings as BuildingsIcon, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { saveBuilding } from "@/app/admin/menu-actions";
import { emptyCard, input } from "@/lib/styles";
import { AddForm, EditForm, FloatingAdd, Fold, Hidden, fieldLabel } from "./editable";
import { Empty } from "./empty";
import { Sheet } from "./ui";

export type AdminBuilding = { id: string; name: string; address: string; gate: string; active: boolean; units: number };

function Fields({ b }: { b?: AdminBuilding }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <label className={fieldLabel}>Building name<input name="name" defaultValue={b?.name} required maxLength={60} autoComplete="off" className={`${input} mt-1`} /></label>
      <label className={fieldLabel}>Street, city<input name="address" defaultValue={b?.address} maxLength={160} autoComplete="off" className={`${input} mt-1`} /></label>
      <label className={`${fieldLabel} md:col-span-2`}>Gate pass rules for cleaners<textarea name="gate" defaultValue={b?.gate} maxLength={300} rows={2} className="mt-1 block min-h-17 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal [field-sizing:content]" /></label>
    </div>
  );
}

export function Buildings({ buildings }: { buildings: AdminBuilding[] }) {
  const [open, setOpen] = useState<string | null>(null), [adding, setAdding] = useState(false);
  return (
    <>
      <p className="mb-3 text-sm text-mute">Cleaners see the address and gate rules on their jobs.</p>
      {buildings.length ? <ul className="grid grid-cols-1 gap-2.5 pb-16">{buildings.map((b) => (
        <li key={b.id} className="rounded-2xl bg-surface">
          <Fold id={b.id} open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)} className="p-3.5" head={<>
            <BuildingsIcon size={24} className="shrink-0 text-leaf" />
            <span className="min-w-0 flex-1"><span className="block font-bold leading-snug [overflow-wrap:anywhere]">{b.name}</span>{b.address && <span className="block text-sm leading-snug text-mute [overflow-wrap:anywhere]">{b.address}</span>}</span>
            {b.active ? <span className="num shrink-0 self-start text-sm leading-6 text-mute">{b.units} {b.units === 1 ? "unit" : "units"}</span> : <Hidden />}</>}>
            <EditForm kind="building" id={b.id} name={b.name} on={b.active} action={saveBuilding} version={JSON.stringify([b.name, b.address, b.gate])} className="mx-3.5 border-t border-line pb-3.5 pt-3"
              note={b.active ? "Hiding a building stops new units there. Units already saved can still book." : "Customers can’t add units here while it’s hidden. Units already saved can still book."}><Fields b={b} /></EditForm>
          </Fold>
        </li>))}</ul>
        : <div className={emptyCard}><Empty I={BuildingsIcon} Small={Plus} title="No buildings yet" text="Tap Add a building so customers can save their units." /></div>}
      <FloatingAdd label="Add a building" onClick={() => setAdding(true)} />
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a building"><AddForm label="Add a building" action={saveBuilding} onDone={() => setAdding(false)}><Fields /></AddForm></Sheet>
    </>
  );
}
