"use client";
import { CalendarBlank, Clock, DoorOpen, Money, Plus, Snowflake, Oven, FrameCorners, TShirt, Couch, SunHorizon, Check, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ADDONS, type AddonId, type Booking, type ServiceId, TIMES, dateLabel, dayAt, hrs, peso, quote, service, unitLabel } from "@/lib/data";
import { useApp } from "@/lib/store";
import { UnitPicker, UnitRow } from "./units";
import { Chip, Press, Price, Primary, Quiet, TopBar, ease } from "./ui";

const ADDON_ICON: Record<AddonId, Icon> = { fridge: Snowflake, oven: Oven, windows: FrameCorners, laundry: TShirt, sofa: Couch, balcony: SunHorizon };
const TITLES = ["Choose your unit", "Any extras?", "Pick a date and time", "Review your booking"];
const DAYS = Array.from({ length: 14 }, (_, i) => i + 1);
/** Sample "fully booked" slots so the disabled state is visible. */
const taken = (offset: number, i: number) => (offset * 3 + i * 5) % 7 === 0;

export function SlotPicker({ day, time, onChange }: { day: number; time: string; onChange: (d: number, t: string) => void }) {
  const offset = DAYS.find((n) => dayAt(n) === day) ?? 1;
  return (
    <>
      <div className="noscroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {DAYS.map((n) => { const t = dayAt(n), d = new Date(t); return (
          <Chip key={n} on={t === day} onClick={() => onChange(t, "")} aria-label={dateLabel(t)} className="h-[68px] w-14 shrink-0">
            <span className="block text-[13px] font-medium">{d.toLocaleDateString("en-PH", { weekday: "short" })}</span><span className="num block text-xl font-bold leading-tight">{d.getDate()}</span>
          </Chip>); })}
      </div>
      <p className="mb-2 mt-3 font-bold">{dateLabel(day)}</p>
      <div className="grid grid-cols-3 gap-2">
        {TIMES.map((t, i) => <Chip key={t} on={t === time} disabled={taken(offset, i)} onClick={() => onChange(day, t)} className="num h-11 text-[15px] disabled:bg-transparent disabled:text-mute disabled:line-through">{t}</Chip>)}
      </div>
    </>
  );
}

export function Book({ id, from }: { id: ServiceId; from?: Booking }) {
  const { units, unit, setUnitId, back, reset, setBookings, bookings, notify } = useApp();
  const s = service(id);
  const [[step, dir], setStep] = useState<[number, number]>([0, 1]);
  const [addons, setAddons] = useState<AddonId[]>(from?.addons ?? []);
  const [day, setDay] = useState(() => dayAt(1));
  const [time, setTime] = useState("");
  const [add, setAdd] = useState(false);
  const { total, hours } = quote(s, unit.size, addons);
  const move = (n: number) => (n < 0 ? back() : setStep([n, n > step ? 1 : -1]));
  const confirm = () => {
    const b: Booking = { id: `LN-${2088 + bookings.length - 3}`, service: id, unit, addons, day, time, status: "confirmed", total, cleaner: "Marites D." };
    setBookings((l) => [b, ...l]);
    notify({ kind: "booking", title: `${s.name} is booked`, body: `${dateLabel(day)}, ${time}`, bookingId: b.id });
    reset({ name: "success", bookingId: b.id }, "forward");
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
              {units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit.id} onClick={() => setUnitId(u.id)} />)}
              <Quiet onClick={() => setAdd(true)} className="flex items-center justify-center gap-2"><Plus size={17} weight="bold" />Add a unit</Quiet>
              {unit.notes && <p className="mt-1 flex gap-2 rounded-2xl bg-mint p-3 text-[15px]"><DoorOpen size={21} weight="fill" className="shrink-0 text-leaf" /><span><b>Access notes for your cleaner</b><br />{unit.notes}</span></p>}
            </div>}
            {step === 1 && <div className="grid grid-cols-2 gap-2">
              {ADDONS.map((a) => { const on = addons.includes(a.id), I = ADDON_ICON[a.id]; return (
                <Press key={a.id} aria-pressed={on} onClick={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} className={`relative rounded-2xl border bg-white p-3 transition-colors ${on ? "border-ink" : "border-line"}`}>
                  <I size={25} weight={on ? "fill" : "regular"} className="text-leaf" />
                  <span className="mt-1.5 block font-bold leading-tight">{a.name}</span><span className="num block text-sm text-mute">{peso(a.price)}, {a.hours === 0.5 ? "30 min" : hrs(a.hours)}</span>
                  <span className={`absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full border transition-colors ${on ? "border-ink bg-ink text-white" : "border-line"}`}>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }}><Check size={14} weight="bold" /></motion.span>}</span>
                </Press>); })}
            </div>}
            {step === 2 && <SlotPicker day={day} time={time} onChange={(d, t) => { setDay(d); setTime(t); }} />}
            {step === 3 && <>
              <div className="divide-y divide-line rounded-2xl bg-white px-3">
                <Row I={DoorOpen} label="Unit" value={`${unitLabel(unit)} (${unit.size})`} to={0} />
                <Row I={CalendarBlank} label="Schedule" value={`${dateLabel(day)}, ${time}`} to={2} />
                <Row I={Clock} label="Estimated time" value={hrs(hours)} />
                <Row I={Money} label="Payment" value="Cash after the clean" />
              </div>
              <dl className="num mt-3 rounded-2xl bg-white p-3">
                <div className="flex justify-between py-0.5"><dt>{s.name}</dt><dd>{peso(s.price[unit.size])}</dd></div>
                {ADDONS.filter((a) => addons.includes(a.id)).map((a) => <div key={a.id} className="flex justify-between py-0.5"><dt>{a.name}</dt><dd>{peso(a.price)}</dd></div>)}
                <div className="mt-1.5 flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{peso(total)}</dd></div>
              </dl>
              <p className="mt-3 text-[15px] text-mute">You can reschedule or cancel for free until your cleaner is on the way.</p>
            </>}
          </motion.section>
        </AnimatePresence>
      </div>
      <footer className="flex items-center gap-4 border-t border-line bg-white px-4 py-3">
        <div><Price value={total} className="block text-2xl font-bold leading-none" /><span className="text-sm text-mute">{unit.size}, {hrs(hours)}</span></div>
        <Primary className="flex-1" disabled={step >= 2 && !time} onClick={() => (step === 3 ? confirm() : move(step + 1))}>{step === 3 ? "Confirm booking" : step === 2 && !time ? "Pick a time" : "Continue"}</Primary>
      </footer>
      <UnitPicker open={add} adding onClose={() => setAdd(false)} />
    </>
  );
}

export function Success({ bookingId }: { bookingId: string }) {
  const { bookings, reset, go } = useApp();
  const b = bookings.find((x) => x.id === bookingId)!;
  const line = { hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1 } };
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.svg width="112" height="112" viewBox="0 0 112 112" fill="none" strokeLinecap="round" strokeLinejoin="round" initial="hidden" animate="show" aria-hidden>
          <motion.circle cx="56" cy="56" r="50" fill="#fbd21e" variants={{ hidden: { scale: 0.6, opacity: 0 }, show: { scale: 1, opacity: 1 } }} transition={{ type: "spring", duration: 0.5, bounce: 0.35 }} />
          <motion.path d="M35 58l14 14 28-31" stroke="#17211e" strokeWidth="8" variants={line} transition={{ duration: 0.35, delay: 0.25, ease: "easeOut" }} />
        </motion.svg>
        <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight">You’re booked</h1>
        <p className="mt-1 text-mute">{b.cleaner} will clean {unitLabel(b.unit)}</p>
        <div className="mt-4 w-full rounded-2xl bg-white p-3.5"><p className="text-xl font-bold">{dateLabel(b.day)}, {b.time}</p><p className="num text-mute">{service(b.service).name}, {peso(b.total)} in cash</p><p className="num text-sm text-mute">Booking {b.id}</p></div>
      </div>
      <div className="grid gap-2"><Primary onClick={() => { reset({ name: "bookings" }); go({ name: "status", bookingId }); }}>View booking</Primary><Quiet className="h-12" onClick={() => reset({ name: "home" })}>Back to home</Quiet></div>
    </div>
  );
}
