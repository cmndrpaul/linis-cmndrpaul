"use client";
import { Buildings, Check, MapPin, Plus, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { addUnit, removeUnit } from "@/app/home/actions";
import { useBack } from "@/lib/back";
import { SIZES, type Size, type Unit } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { Empty } from "./empty";
import { Ask, Chip, Field, Press, Primary, Quiet, Sheet } from "./ui";

export function UnitRow({ u, on, onClick }: { u: Unit; on?: boolean; onClick?: () => void }) {
  return (
    <Press onClick={onClick} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-2xl border bg-surface px-3 py-2.5 transition-colors ${on ? "border-ink" : "border-line"}`}>
      <Buildings size={24} weight={on ? "fill" : "regular"} className="shrink-0 text-leaf" />
      <span className="min-w-0 flex-1"><span className="block truncate font-bold">{u.building}</span><span className="block truncate text-sm text-mute">{[u.tower, `Unit ${u.number}`, u.size].filter(Boolean).join(", ")}</span></span>
      {on && <Check size={19} weight="bold" />}
    </Press>
  );
}

/** A unit on the Profile page: tap the card to use it, or the bin to remove it. */
export function UnitCard({ u, on, onClick, onRemove }: { u: Unit; on: boolean; onClick: () => void; onRemove: () => void }) {
  const t = useT();
  return (
    <div className={`flex items-center rounded-2xl border bg-surface pr-1 transition-colors ${on ? "border-ink" : "border-transparent"}`}>
      <Press onClick={onClick} aria-pressed={on} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-2.5 pl-3 pr-3">
        <Buildings size={24} weight={on ? "fill" : "regular"} className="shrink-0 text-leaf" />
        <span className="min-w-0 flex-1"><span className="block truncate font-bold">{u.building}</span><span className="block truncate text-sm text-mute">{[u.tower, `Unit ${u.number}`, u.size].filter(Boolean).join(", ")}</span></span>
        {on && <Check size={19} weight="bold" className="shrink-0" />}
      </Press>
      <span aria-hidden className="h-7 w-px shrink-0 bg-line" />
      <Press onClick={onRemove} aria-label={t("Remove unit {number}", { number: u.number })} className="grid size-11 shrink-0 place-items-center text-mute"><Trash size={20} /></Press>
    </div>
  );
}

/** Asks before removing a unit. Pass null to close it. */
export function RemoveUnit({ u, onClose }: { u: Unit | null; onClose: () => void }) {
  const { run } = useApp(), t = useT();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const close = () => { setError(""); onClose(); };
  return (
    <Ask open={!!u} I={Trash} title={t("Remove this unit?")} detail={u ? [u.building, u.tower, `Unit ${u.number}`].filter(Boolean).join(", ") : ""} text={t("Your past bookings here will stay. You can add the unit again later.")}
      no={t("Keep it")} yes={t(busy ? "Removing…" : "Remove")} busy={busy} error={error && t(error)} onNo={close}
      onYes={async () => {
        if (!u) return;
        setBusy(true); setError("");
        const r = await run(() => removeUnit(u.id), "Unit removed", true);
        setBusy(false);
        if (r.ok) close(); else setError(r.error);
      }} />
  );
}

function UnitForm({ onDone }: { onDone: () => void }) {
  const { buildings, setUnitId, run } = useApp(), t = useT();
  const [buildingId, setBuilding] = useState(buildings[0]?.id ?? "");
  const [size, setSize] = useState<Size>("Studio");
  const [busy, setBusy] = useState(false);
  if (!buildings.length) return <Empty small I={Buildings} Small={MapPin} title={t("No buildings yet")} text={t("We’re adding condos soon. Please check back.")} />;
  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? "");
      setBusy(true);
      const r = await run(() => addUnit({ buildingId, size, tower: g("tower"), floor: g("floor"), number: g("number"), notes: g("notes") }), "Unit saved");
      setBusy(false);
      if (r.ok) { if (r.id) setUnitId(r.id); onDone(); }
    }}>
      <fieldset><legend className="mb-1 text-sm font-semibold">{t("Building")}</legend><div className="grid max-h-40 grid-cols-2 gap-2 overflow-y-auto">{buildings.map((b) => <Chip key={b.id} on={b.id === buildingId} onClick={() => setBuilding(b.id)} className="h-11 px-1 text-sm">{b.name}</Chip>)}</div></fieldset>
      <div className="grid grid-cols-3 gap-2"><Field label={t("Tower")} name="tower" maxLength={40} placeholder="Tower 1" /><Field label={t("Floor")} name="floor" maxLength={10} placeholder="12" /><Field label={t("Unit")} name="number" maxLength={20} required placeholder="1207" /></div>
      <fieldset><legend className="mb-1 text-sm font-semibold">{t("Size")}</legend><div className="grid grid-cols-4 gap-2">{SIZES.map((z) => <Chip key={z} on={z === size} onClick={() => setSize(z)} className="h-11 text-[15px]">{z}</Chip>)}</div></fieldset>
      <Field label={t("Access notes")} name="notes" maxLength={300} placeholder={t("Gate pass, lobby or elevator rules")} />
      <Primary type="submit" disabled={busy}>{t(busy ? "Saving…" : "Save unit")}</Primary>
    </form>
  );
}

export function UnitPicker({ open, onClose, adding = false }: { open: boolean; onClose: () => void; adding?: boolean }) {
  const { units, unit, setUnitId } = useApp(), t = useT();
  const [add, setAdd] = useState(false);
  const close = () => { setAdd(false); onClose(); };
  const form = add || adding || !units.length;
  useBack(open && add && !adding && units.length ? 1 : 0, () => setAdd(false));
  return (
    <Sheet open={open} onClose={close} title={t(form ? "Add a unit" : "Where should we go?")}>
      {form ? <UnitForm onDone={close} /> : (
        <div className="grid gap-2">
          {units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit?.id} onClick={() => { setUnitId(u.id); close(); }} />)}
          <Quiet onClick={() => setAdd(true)} className="flex items-center justify-center gap-2"><Plus size={17} weight="bold" />{t("Add a unit")}</Quiet>
        </div>
      )}
    </Sheet>
  );
}
