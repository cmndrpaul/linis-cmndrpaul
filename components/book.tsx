"use client";
import { CalendarBlank, Clock, DoorOpen, Money, Plus, Snowflake, Oven, FrameCorners, TShirt, Couch, SunHorizon, Check, Sparkle, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { createBooking } from "@/app/home/actions";
import { DAYS_AHEAD, TIMES, dateLabel, dayAt, fits, hrs, peso, quote, timeLabel, unitLabel, weekday } from "@/lib/data";
import { useApp } from "@/lib/store";
import { UnitPicker, UnitRow } from "./units";
import { Chip, Press, Price, Primary, Quiet, TopBar, ease } from "./ui";

const ADDON_ICON: Record<string, Icon> = { fridge: Snowflake, oven: Oven, windows: FrameCorners, laundry: TShirt, sofa: Couch, balcony: SunHorizon };
const TITLES = ["Choose your unit", "Any extras?", "Pick a date and time", "Review your booking"];
const DAYS = Array.from({ length: DAYS_AHEAD }, (_, i) => i + 1);

export function SlotPicker({ day, time, minutes, onChange }: { day: string; time: string; minutes: number; onChange: (d: string, t: string) => void }) {
  return (
    <>
      <div className="noscroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {DAYS.map((n) => { const t = dayAt(n); return (
          <Chip key={n} on={t === day} onClick={() => onChange(t, time)} aria-label={dateLabel(t)} className="h-[68px] w-14 shrink-0">
            <span className="block text-[13px] font-medium">{weekday(t)}</span><span className="num block text-xl font-bold leading-tight">{Number(t.slice(8))}</span>
          </Chip>); })}
      </div>
      <p className="mb-2 mt-3 font-bold">{dateLabel(day)}</p>
      <div className="grid grid-cols-3 gap-2">
        {TIMES.map((t) => <Chip key={t} on={t === time} disabled={!fits(t, minutes)} onClick={() => onChange(day, t)} className="num h-11 text-[15px] disabled:bg-transparent disabled:text-mute disabled:line-through">{timeLabel(t)}</Chip>)}
      </div>
      {TIMES.some((t) => !fits(t, minutes)) && <p className="mt-2 text-sm text-mute">Crossed-out times would finish after 9 PM.</p>}
    </>
  );
}

export function Book({ id, addons: preset = [] }: { id: string; addons?: string[] }) {
  const { units, unit, size, setUnitId, back, reset, services, addons: all, run } = useApp();
  const s = services.find((x) => x.id === id);
  const [[step, dir], setStep] = useState<[number, number]>([0, 1]);
  const [addons, setAddons] = useState<string[]>(() => preset.filter((p) => all.some((a) => a.id === p)));
  const [day, setDay] = useState(() => dayAt(1));
  const [time, setTime] = useState("");
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!s) return <TopBar title="Service not available" onBack={() => back()} />;
  const { total, minutes } = quote(s, size, addons, all);
  const slot = time && fits(time, minutes) ? time : "";
  const move = (n: number) => (n < 0 ? back() : setStep([n, n > step ? 1 : -1]));
  const confirm = async () => {
    if (!unit) return;
    setBusy(true);
    const r = await run(() => createBooking({ serviceId: id, unitId: unit.id, addons: addons.filter((a) => all.some((x) => x.id === a)), date: day, time: slot, total }));
    setBusy(false);
    if (r.ok && r.id) reset({ name: "success", bookingId: r.id }, "forward");
  };
  const Row = ({ I, label, value, to }: { I: Icon; label: string; value: string; to?: number }) => (
    <div className="flex items-center gap-3 py-2"><I size={21} className="shrink-0 text-leaf" /><div className="min-w-0 flex-1"><p className="text-sm text-mute">{label}</p><p className="font-semibold leading-snug">{value}</p></div>
      {to !== undefined && <button type="button" onClick={() => move(to)} aria-label={`Change ${label.toLowerCase()}`} className="h-11 px-2 font-semibold underline">Change</button>}</div>
  );
  return (
    <>
      <TopBar title={TITLES[step]} onBack={() => move(step - 1)} right={<span className="num pr-2 text-sm font-semibold text-mute">{step + 1} of 4</span>} />
      <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-white"><motion.div className="h-full origin-left rounded-full bg-sun" initial={false} animate={{ scaleX: (step + 1) / 4 }} transition={{ duration: 0.3, ease }} /></div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={dir}>
          <motion.section key={step} custom={dir} variants={{ in: (d: number) => ({ x: `${d * 100}%` }), at: { x: 0 }, out: (d: number) => ({ x: `${d * -100}%` }) }}
            initial="in" animate="at" exit="out" transition={{ duration: 0.28, ease }} className="noscroll absolute inset-0 overflow-y-auto p-4">
            {step === 0 && <div className="grid gap-2">
              {units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit?.id} onClick={() => setUnitId(u.id)} />)}
              <Quiet onClick={() => setAdd(true)} className="flex items-center justify-center gap-2"><Plus size={17} weight="bold" />Add a unit</Quiet>
              {!units.length && <p className="px-1 text-mute">Tell us where to send your cleaner. You only need to do this once.</p>}
              {unit?.notes && <p className="mt-1 flex gap-2 rounded-2xl bg-mint p-3 text-[15px]"><DoorOpen size={21} weight="fill" className="shrink-0 text-leaf" /><span><b>Access notes for your cleaner</b><br />{unit.notes}</span></p>}
            </div>}
            {step === 1 && <div className="grid grid-cols-2 gap-2">
              {all.map((a) => { const on = addons.includes(a.id), I = ADDON_ICON[a.id] ?? Sparkle; return (
                <Press key={a.id} aria-pressed={on} onClick={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} className={`relative rounded-2xl border bg-white p-3 transition-colors ${on ? "border-ink" : "border-line"}`}>
                  <I size={25} weight={on ? "fill" : "regular"} className="text-leaf" />
                  <span className="mt-1.5 block font-bold leading-tight">{a.name}</span><span className="num block text-sm text-mute">{peso(a.price)}, {hrs(a.minutes)}</span>
                  <span className={`absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full border transition-colors ${on ? "border-ink bg-ink text-white" : "border-line"}`}>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }}><Check size={14} weight="bold" /></motion.span>}</span>
                </Press>); })}
            </div>}
            {step === 2 && <SlotPicker day={day} time={slot} minutes={minutes} onChange={(d, t) => { setDay(d); setTime(t); }} />}
            {step === 3 && unit && <>
              <div className="divide-y divide-line rounded-2xl bg-white px-3">
                <Row I={DoorOpen} label="Unit" value={`${unitLabel(unit)} (${unit.size})`} to={0} />
                <Row I={CalendarBlank} label="Schedule" value={`${dateLabel(day)}, ${timeLabel(slot || time)}`} to={2} />
                <Row I={Clock} label="Estimated time" value={hrs(minutes)} />
                <Row I={Money} label="Payment" value="Cash after the clean" />
              </div>
              <dl className="num mt-3 rounded-2xl bg-white p-3">
                <div className="flex justify-between py-0.5"><dt>{s.name}</dt><dd>{peso(s.price[size] ?? 0)}</dd></div>
                {all.filter((a) => addons.includes(a.id)).map((a) => <div key={a.id} className="flex justify-between py-0.5"><dt>{a.name}</dt><dd>{peso(a.price)}</dd></div>)}
                <div className="mt-1.5 flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{peso(total)}</dd></div>
              </dl>
              <p className="mt-3 text-[15px] text-mute">You can reschedule or cancel for free until your cleaner is on the way.</p>
            </>}
          </motion.section>
        </AnimatePresence>
      </div>
      <footer className="flex items-center gap-4 border-t border-line bg-white px-4 py-3">
        <div><Price value={total} className="block text-2xl font-bold leading-none" /><span className="text-sm text-mute">{size}, {hrs(minutes)}</span></div>
        <Primary className="flex-1" disabled={busy || !unit || (step >= 2 && !slot)} onClick={() => (step === 3 ? confirm() : move(step + 1))}>{busy ? "Booking…" : !unit ? "Add a unit first" : step === 3 ? "Confirm booking" : step === 2 && !slot ? "Pick a time" : "Continue"}</Primary>
      </footer>
      <UnitPicker open={add} adding onClose={() => setAdd(false)} />
    </>
  );
}

export function Success({ bookingId }: { bookingId: string }) {
  const { bookings, reset, go } = useApp();
  const b = bookings.find((x) => x.id === bookingId);
  const line = { hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1 } };
  if (!b) return null; // the refreshed list is still on its way
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.svg width="112" height="112" viewBox="0 0 112 112" fill="none" strokeLinecap="round" strokeLinejoin="round" initial="hidden" animate="show" aria-hidden>
          <motion.circle cx="56" cy="56" r="50" fill="#fbd21e" variants={{ hidden: { scale: 0.6, opacity: 0 }, show: { scale: 1, opacity: 1 } }} transition={{ type: "spring", duration: 0.5, bounce: 0.35 }} />
          <motion.path d="M35 58l14 14 28-31" stroke="#17211e" strokeWidth="8" variants={line} transition={{ duration: 0.35, delay: 0.25, ease: "easeOut" }} />
        </motion.svg>
        <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight">Request sent</h1>
        <p className="mt-1 text-mute">We’ll assign a cleaner for {unitLabel(b.unit)} and let you know.</p>
        <div className="mt-4 w-full rounded-2xl bg-white p-3.5"><p className="text-xl font-bold">{dateLabel(b.date)}, {timeLabel(b.time)}</p><p className="num text-mute">{b.serviceName}, {peso(b.total)} in cash</p><p className="num text-sm text-mute">Booking {b.number}</p></div>
      </div>
      <div className="grid gap-2"><Primary onClick={() => { reset({ name: "bookings" }); go({ name: "status", bookingId }); }}>View booking</Primary><Quiet className="h-12" onClick={() => reset({ name: "home" })}>Back to home</Quiet></div>
    </div>
  );
}
