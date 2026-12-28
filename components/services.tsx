"use client";
import { Camera, Plus } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { saveExtra, saveService } from "@/app/admin/menu-actions";
import { SIZES, type Size, peso } from "@/lib/data";
import type { FormResult } from "@/lib/guard";
import { input } from "@/lib/styles";
import { AddForm, EditForm, FloatingAdd, Fold, Hidden, fieldLabel } from "./editable";
import { send } from "./photos";
import { Knob, Photo, Press, Sheet } from "./ui";

export type AdminService = { id: string; name: string; blurb: string; includes: string[]; active: boolean; extras: boolean; photo: string | null; price: Partial<Record<Size, number>>; minutes: Partial<Record<Size, number>> };
export type AdminExtra = { id: string; name: string; price: number; minutes: number; active: boolean };

const Money = (p: React.ComponentProps<"input">) => (
  <span className="relative block min-w-0"><span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-mute">₱</span><input type="number" inputMode="numeric" min={1} max={100000} step={1} required {...p} className={`${input} num pl-7`} /></span>
);
const Hours = ({ max = 13, ...p }: React.ComponentProps<"input">) => (
  <span className="relative block min-w-0"><input type="number" inputMode="decimal" min={0.5} max={max} step={0.5} required {...p} className={`${input} num pr-9`} /><span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-normal text-mute">hrs</span></span>
);
const range = (s: AdminService) => { const all = Object.values(s.price), low = Math.min(...all), high = Math.max(...all); return !all.length ? "No price" : low === high ? peso(low) : `${peso(low)} to ${peso(high)}`; };

/** Sends the photo first, then saves the rest with the photo's key. */
async function saveWithPhoto(prev: FormResult, f: FormData): Promise<FormResult> {
  const file = f.get("file");
  f.delete("file");
  if (file instanceof File && file.size) {
    const { error, key } = await send("to=service", file);
    if (error || !key) return { error: error || "That didn’t upload. Please try again." };
    f.set("photo", key);
  }
  return saveService(prev, f);
}

function PhotoField({ s }: { s?: AdminService }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  const has = src || s;
  return (
    <label className={`relative grid h-40 cursor-pointer place-items-center overflow-hidden rounded-2xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-leaf ${has ? "bg-mint" : "border border-dashed border-mute"}`}>
      {has ? <><Photo later id={s?.id ?? ""} src={src ?? s?.photo} name={s?.name} className="absolute! inset-0" /><span className="absolute bottom-2 right-2 flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-sm font-bold text-surface"><Camera size={17} weight="fill" />Change photo</span></>
        : <span className="grid justify-items-center gap-1 text-center"><Camera size={28} className="text-leaf" /><span className="font-bold">Add a photo</span><span className="text-sm text-mute">JPG or PNG, up to 5 MB</span></span>}
      {/* Cancelling the file window empties the field, so the preview goes back too. */}
      <input type="file" name="file" accept="image/*" required={!s} aria-label={s ? `Change ${s.name} photo` : "Add a photo"} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; setSrc(file ? URL.createObjectURL(file) : null); }} />
    </label>
  );
}

function ExtrasField({ s }: { s?: AdminService }) {
  const [on, setOn] = useState(s?.extras ?? false);
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-leaf"><span className="min-w-0 flex-1 font-semibold leading-snug">Offer extras<span className="block text-sm font-normal text-mute">Like Inside fridge. Best for cleaning jobs.</span></span>
      <input type="checkbox" role="switch" name="extras" value="yes" checked={on} onChange={(e) => setOn(e.target.checked)} className="sr-only" /><Knob on={on} /></label>
  );
}

function ServiceFields({ s }: { s?: AdminService }) {
  const label = s?.name ?? "New service";
  return (
    <>
      <PhotoField s={s} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_3fr]">
        <label className={fieldLabel}>Name<input name="name" defaultValue={s?.name} required maxLength={40} autoComplete="off" placeholder={s ? undefined : "Window cleaning"} className={`${input} mt-1 placeholder:text-hint`} /></label>
        <label className={fieldLabel}>Short description<input name="blurb" defaultValue={s?.blurb} required maxLength={80} autoComplete="off" placeholder={s ? undefined : "Glass, frames and tracks"} className={`${input} mt-1 placeholder:text-hint`} /></label></div>
      <table className="w-full table-fixed"><thead><tr className="text-left text-sm"><th className="w-16 font-semibold">Size</th><th className="font-semibold">Price</th><th className="pl-2 font-semibold">Time needed</th></tr></thead>
        <tbody>{SIZES.map((z) => <tr key={z}><th className="pt-1.5 text-left font-semibold">{z}</th>
          <td className="pt-1.5"><Money name={`price-${z}`} defaultValue={s?.price[z]} aria-label={`${label} ${z} price`} /></td>
          <td className="pl-2 pt-1.5"><Hours name={`hours-${z}`} defaultValue={s?.minutes[z] && s.minutes[z] / 60} aria-label={`${label} ${z} hours`} /></td></tr>)}</tbody></table>
      <label className={fieldLabel}>Checklist, one per line<textarea name="includes" defaultValue={s?.includes.join("\n")} required rows={5} placeholder={s ? undefined : "Wash the glass\nWipe the frames"} className="mt-1 block min-h-28 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal placeholder:text-hint [field-sizing:content]" /></label>
      <ExtrasField s={s} />
    </>
  );
}
function ExtraFields({ x }: { x?: AdminExtra }) {
  return (
    <>
      <label className={fieldLabel}>Name<input name="name" defaultValue={x?.name} required maxLength={30} autoComplete="off" placeholder={x ? undefined : "Ironing"} className={`${input} mt-1 placeholder:text-hint`} /></label>
      <div className="grid grid-cols-2 gap-2"><label className={`${fieldLabel} min-w-0`}>Price<span className="mt-1 block"><Money name="price" defaultValue={x?.price} /></span></label>
        <label className={`${fieldLabel} min-w-0`}>Time needed<span className="mt-1 block"><Hours name="hours" max={4} defaultValue={x && x.minutes / 60} /></span></label></div>
    </>
  );
}

export function Services({ services, extras }: { services: AdminService[]; extras: AdminExtra[] }) {
  const [open, setOpen] = useState<string | null>(null), [adding, setAdding] = useState<"service" | "extra" | null>(null);
  const fold = (id: string) => ({ id, open: open === id, onToggle: () => setOpen(open === id ? null : id) });
  return (
    <>
      <p className="mb-3 text-sm text-mute">New prices apply to new bookings. Bookings already made keep their price.</p>
      <ul className="grid grid-cols-1 items-start gap-2.5 lg:grid-cols-2">{services.map((s) => (
        <li key={s.id} className="rounded-2xl bg-surface">
          <Fold {...fold(s.id)} className="p-3.5" head={<span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-2 leading-snug"><span className="flex min-w-0 items-center gap-2 font-bold">{s.name}{!s.active && <Hidden />}</span><span className="num text-[15px] font-bold">{range(s)}</span></span>
            <span className="mt-0.5 block text-sm leading-snug text-mute">{s.blurb}</span></span>}>
            <EditForm kind="service" id={s.id} name={s.name} on={s.active} action={saveWithPhoto} version={JSON.stringify([s.name, s.blurb, s.includes, s.price, s.minutes, s.extras, s.photo])} className="mx-3.5 border-t border-line pb-3.5 pt-3"><ServiceFields s={s} /></EditForm>
          </Fold>
        </li>))}</ul>
      <section className="mb-16 mt-2.5 rounded-2xl bg-surface px-3.5 pb-1">
        <div className="flex h-14 items-center justify-between"><h2 className="font-bold">Extras</h2><Press aria-haspopup="dialog" onClick={() => setAdding("extra")} className="-mr-2 flex h-11 items-center gap-1.5 px-2 text-[15px] font-bold text-leaf"><Plus size={16} weight="bold" />Add an extra</Press></div>
        <ul>{extras.map((x) => (
          <li key={x.id} className="border-t border-line">
            <Fold {...fold(x.id)} className="min-h-13 py-2" head={<>
              <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold"><span className="min-w-0 [overflow-wrap:anywhere]">{x.name}</span>{!x.active && <Hidden />}</span>
              <span className="num shrink-0 text-sm text-mute">{x.minutes / 60} {x.minutes === 60 ? "hr" : "hrs"}</span><span className="num shrink-0 font-bold">{peso(x.price)}</span></>}>
              <EditForm kind="extra" id={x.id} name={x.name} on={x.active} action={saveExtra} version={JSON.stringify([x.name, x.price, x.minutes])} className="pb-4 pt-1"><ExtraFields x={x} /></EditForm>
            </Fold>
          </li>))}</ul>
      </section>
      <FloatingAdd label="Add a service" onClick={() => setAdding("service")} />
      <Sheet keep open={adding === "service"} onClose={() => setAdding(null)} title="Add a service"><AddForm label="Add a service" action={saveWithPhoto} onDone={() => setAdding(null)}><ServiceFields /></AddForm></Sheet>
      <Sheet open={adding === "extra"} onClose={() => setAdding(null)} title="Add an extra"><AddForm label="Add an extra" action={saveExtra} onDone={() => setAdding(null)}><ExtraFields /></AddForm></Sheet>
    </>
  );
}
