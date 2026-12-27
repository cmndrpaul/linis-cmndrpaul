"use client";
import { Buildings, Check, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { BUILDINGS, SIZES, type Size, type Unit } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Field, Press, Primary, Quiet, Sheet } from "./ui";

export function UnitRow({ u, on, onClick }: { u: Unit; on?: boolean; onClick?: () => void }) {
  return (
    <Press onClick={onClick} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-2xl border bg-white px-3 py-2.5 transition-colors ${on ? "border-ink" : "border-line"}`}>
      <Buildings size={24} weight={on ? "fill" : "regular"} className="shrink-0 text-leaf" />
      <span className="min-w-0 flex-1"><span className="block truncate font-bold">{u.building}</span><span className="block truncate text-sm text-mute">{u.tower}, Unit {u.number}, {u.size}</span></span>
      {on && <Check size={19} weight="bold" />}
    </Press>
  );
}

export function UnitForm({ onDone }: { onDone: (u: Unit) => void }) {
  const { setUnits, setUnitId, say } = useApp();
  const [building, setBuilding] = useState(BUILDINGS[0]);
  const [size, setSize] = useState<Size>("Studio");
  return (
    <form className="grid gap-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const g = (k: string) => String(f.get(k) ?? "").trim();
      const u: Unit = { id: crypto.randomUUID(), building, size, tower: g("tower") || "Main tower", floor: g("floor"), number: g("number"), notes: g("notes") };
      setUnits((l) => [...l, u]); setUnitId(u.id); say("Unit saved"); onDone(u);
    }}>
      <fieldset><legend className="mb-1 text-sm font-semibold">Building</legend><div className="grid grid-cols-2 gap-2">{BUILDINGS.map((b) => <Chip key={b} on={b === building} onClick={() => setBuilding(b)} className="h-11 px-1 text-sm">{b}</Chip>)}</div></fieldset>
      <div className="grid grid-cols-3 gap-2"><Field label="Tower" name="tower" placeholder="Tower 1" /><Field label="Floor" name="floor" inputMode="numeric" placeholder="12" /><Field label="Unit" name="number" required placeholder="1207" /></div>
      <fieldset><legend className="mb-1 text-sm font-semibold">Size</legend><div className="grid grid-cols-4 gap-2">{SIZES.map((z) => <Chip key={z} on={z === size} onClick={() => setSize(z)} className="h-11 text-[15px]">{z}</Chip>)}</div></fieldset>
      <Field label="Access notes" name="notes" placeholder="Gate pass, lobby or elevator rules" />
      <Primary type="submit">Save unit</Primary>
    </form>
  );
}

export function UnitPicker({ open, onClose, adding = false }: { open: boolean; onClose: () => void; adding?: boolean }) {
  const { units, unit, setUnitId } = useApp();
  const [add, setAdd] = useState(false);
  const close = () => { setAdd(false); onClose(); };
  const form = add || adding;
  return (
    <Sheet open={open} onClose={close} title={form ? "Add a unit" : "Where are we cleaning?"}>
      {form ? <UnitForm onDone={close} /> : (
        <div className="grid gap-2">
          {units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit.id} onClick={() => { setUnitId(u.id); close(); }} />)}
          <Quiet onClick={() => setAdd(true)} className="flex items-center justify-center gap-2"><Plus size={17} weight="bold" />Add a unit</Quiet>
        </div>
      )}
    </Sheet>
  );
}
