"use client";
import { Broom, Buildings, CalendarBlank, Leaf, Clock, DoorOpen, Money, Plus, Snowflake, Oven, FrameCorners, TShirt, Couch, SunHorizon, Check, Sparkle, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { createBooking } from "@/app/home/actions";
import { useBack } from "@/lib/back";
import { DAYS_AHEAD, TIMES, dateLabel, dayAt, fits, hrs, peso, quote, timeLabel, unitLabel, weekday } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { emptyPage } from "@/lib/styles";
import { Empty } from "./empty";
import { UnitPicker, UnitRow } from "./units";
import { Chip, Press, Price, Primary, Quiet, TopBar, ease } from "./ui";

const ADDON_ICON: Record<string, Icon> = { fridge: Snowflake, oven: Oven, windows: FrameCorners, laundry: TShirt, sofa: Couch, balcony: SunHorizon };
const TITLES = ["Choose your unit", "Any extras?", "Pick a date and time", "Review your booking"];
const DAYS = Array.from({ length: DAYS_AHEAD }, (_, i) => i + 1);

export function SlotPicker({ day, time, minutes, onChange }: { day: string; time: string; minutes: number; onChange: (d: string, t: string) => void }) {
  const tr = useT();
  return (
    <>
      <div className="noscroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
        {DAYS.map((n) => { const t = dayAt(n); return (
          <Chip key={n} on={t === day} onClick={() => onChange(t, time)} aria-label={dateLabel(t)} className="h-[68px] w-14 shrink-0 sm:w-auto">
            <span className="block text-[13px] font-medium">{weekday(t)}</span><span className="num block text-xl font-bold leading-tight">{Number(t.slice(8))}</span>
          </Chip>); })}
      </div>
      <p className="mb-2 mt-3 font-bold">{dateLabel(day)}</p>
      <div className="grid grid-cols-3 gap-2">
        {TIMES.map((t) => <Chip key={t} on={t === time} disabled={!fits(t, minutes)} onClick={() => onChange(day, t)} className="num h-11 text-[15px] disabled:bg-transparent disabled:text-mute disabled:line-through">{timeLabel(t)}</Chip>)}
      </div>
      {TIMES.some((t) => !fits(t, minutes)) && <p className="mt-2 text-sm text-mute">{tr("Crossed-out times would finish after 9 PM.")}</p>}
    </>
  );
}

export function Book({ id, addons: preset = [] }: { id: string; addons?: string[] }) {
  const { units, unit, size, setUnitId, back, reset, services, addons: all, run } = useApp(), t = useT();
  const s = services.find((x) => x.id === id);
  const [[step, dir], setStep] = useState<[number, number]>([0, 1]);
  const [addons, setAddons] = useState<string[]>(() => (s?.extras ? preset.filter((p) => all.some((a) => a.id === p)) : []));
  const [day, setDay] = useState(() => dayAt(1));
  const [time, setTime] = useState("");
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  // Extras only go with a cleaning, so other services skip that step.
  const steps = s?.extras ? [0, 1, 2, 3] : [0, 2, 3], at = steps.indexOf(step);
  const move = (n?: number) => (n === undefined ? back() : setStep([n, n > step ? 1 : -1]));
  useBack(Math.max(at, 0), () => move(steps[at - 1]));
  if (!s) return <><TopBar title={t("Service not available")} onBack={() => back()} /><Empty I={Broom} Small={Leaf} title={t("We don’t offer this right now")} text={t("Go back to see our other services.")} /></>;
  const { total, minutes } = quote(s, size, addons, all);
  const slot = time && fits(time, minutes) ? time : "";
  const confirm = async () => {
    if (!unit) return;
    setBusy(true);
    const r = await run(() => createBooking({ serviceId: id, unitId: unit.id, addons: addons.filter((a) => all.some((x) => x.id === a)), date: day, time: slot, total }));
    setBusy(false);
    if (r.ok && r.id) reset({ name: "success", bookingId: r.id }, "forward");
  };
  const Row = ({ I, label, value, to }: { I: Icon; label: string; value: string; to?: number }) => (
    <div className="flex items-center gap-3 py-2"><I size={21} className="shrink-0 text-leaf" /><div className="min-w-0 flex-1"><p className="text-sm text-mute">{t(label)}</p><p className="font-semibold leading-snug">{value}</p></div>
      {to !== undefined && <button type="button" onClick={() => move(to)} aria-label={t(`Change ${label.toLowerCase()}`)} className="h-11 px-2 font-semibold underline">{t("Change")}</button>}</div>
  );
  return (
    <>
      <TopBar title={t(TITLES[step])} onBack={() => move(steps[at - 1])} right={<span className="num pr-2 text-sm font-semibold text-mute">{t("{n} of {all}", { n: at + 1, all: steps.length })}</span>} />
      <div className="px-4 sm:slim"><div className="h-1.5 overflow-hidden rounded-full bg-surface"><motion.div className="h-full origin-left rounded-full bg-sun" initial={false} animate={{ scaleX: (at + 1) / steps.length }} transition={{ duration: 0.3, ease }} /></div></div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={dir}>
          <motion.section key={step} custom={dir} variants={{ in: (d: number) => ({ x: `${d * 100}%` }), at: { x: 0 }, out: (d: number) => ({ x: `${d * -100}%` }) }}
            initial="in" animate="at" exit="out" transition={{ duration: 0.28, ease }} className={`noscroll absolute inset-0 overflow-y-auto p-4 sm:slim ${(step === 0 && !units.length) || (step === 1 && !all.length) ? emptyPage : ""}`}>
            {step === 0 && !units.length && <Empty I={Buildings} Small={Plus} title={t("No units yet")} text={t("Tell us where to send your cleaner. You only need to do this once.")}><Primary className="px-6" onClick={() => setAdd(true)}>{t("Add a unit")}</Primary></Empty>}
            {step === 0 && units.length > 0 && <div className="grid gap-2">
              {units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit?.id} onClick={() => setUnitId(u.id)} />)}
              <Quiet onClick={() => setAdd(true)} className="flex items-center justify-center gap-2"><Plus size={17} weight="bold" />{t("Add a unit")}</Quiet>
              {unit?.notes && <p className="mt-1 flex gap-2 rounded-2xl bg-mint p-3 text-[15px]"><DoorOpen size={21} weight="fill" className="shrink-0 text-leaf" /><span><b>{t("Access notes for your cleaner")}</b><br />{unit.notes}</span></p>}
            </div>}
            {step === 1 && !all.length && <Empty I={Sparkle} Small={Plus} title={t("No extras right now")} text={t("You can continue without any.")} />}
            {step === 1 && all.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {all.map((a) => { const on = addons.includes(a.id), I = ADDON_ICON[a.id] ?? Sparkle; return (
                <Press key={a.id} aria-pressed={on} onClick={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} className={`relative rounded-2xl border bg-surface p-3 transition-colors ${on ? "border-ink" : "border-line"}`}>
                  <I size={25} weight={on ? "fill" : "regular"} className="text-leaf" />
                  <span className="mt-1.5 block font-bold leading-tight">{t(a.name)}</span><span className="num block text-sm text-mute">{peso(a.price)}, {hrs(a.minutes)}</span>
                  <span className={`absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full border transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line"}`}>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }}><Check size={14} weight="bold" /></motion.span>}</span>
                </Press>); })}
            </div>}
            {step === 2 && <SlotPicker day={day} time={slot} minutes={minutes} onChange={(d, at) => { setDay(d); setTime(at); }} />}
            {step === 3 && unit && <>
              <div className="divide-y divide-line rounded-2xl bg-surface px-3">
                <Row I={DoorOpen} label="Unit" value={`${unitLabel(unit)} (${unit.size})`} to={0} />
                <Row I={CalendarBlank} label="Schedule" value={`${dateLabel(day)}, ${timeLabel(slot || time)}`} to={2} />
                <Row I={Clock} label="Estimated time" value={hrs(minutes)} />
                <Row I={Money} label="Payment" value={t("Cash after the job")} />
              </div>
              <dl className="num mt-3 rounded-2xl bg-surface p-3">
                <div className="flex justify-between py-0.5"><dt>{t(s.name)}</dt><dd>{peso(s.price[size] ?? 0)}</dd></div>
                {all.filter((a) => addons.includes(a.id)).map((a) => <div key={a.id} className="flex justify-between py-0.5"><dt>{t(a.name)}</dt><dd>{peso(a.price)}</dd></div>)}
                <div className="mt-1.5 flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>{t("Total")}</dt><dd>{peso(total)}</dd></div>
              </dl>
              <p className="mt-3 text-[15px] text-mute">{t("You can reschedule or cancel for free until your cleaner is on the way.")}</p>
            </>}
          </motion.section>
        </AnimatePresence>
      </div>
      <footer className="flex items-center gap-4 border-t border-line bg-surface px-4 py-3 sm:slim">
        <div><Price value={total} className="block text-2xl font-bold leading-none" /><span className="text-sm text-mute">{size}, {hrs(minutes)}</span></div>
        <Primary className="flex-1" disabled={busy || !unit || (step >= 2 && !slot)} onClick={() => (step === 3 ? confirm() : move(steps[at + 1]))}>{t(busy ? "Booking…" : !unit ? "Add a unit first" : step === 3 ? "Confirm booking" : step === 2 && !slot ? "Pick a time" : "Continue")}</Primary>
      </footer>
      <UnitPicker open={add} adding onClose={() => setAdd(false)} />
    </>
  );
}

export function Success({ bookingId }: { bookingId: string }) {
  const { bookings, reset, go } = useApp(), t = useT();
  const b = bookings.find((x) => x.id === bookingId);
  const line = { hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1 } };
  if (!b) return null; // the refreshed list is still on its way
  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col p-5 lg:h-auto lg:my-auto lg:gap-6">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.svg width="112" height="112" viewBox="0 0 112 112" fill="none" strokeLinecap="round" strokeLinejoin="round" initial="hidden" animate="show" aria-hidden>
          <motion.circle cx="56" cy="56" r="50" fill="#fbd21e" variants={{ hidden: { scale: 0.6, opacity: 0 }, show: { scale: 1, opacity: 1 } }} transition={{ type: "spring", duration: 0.5, bounce: 0.35 }} />
          <motion.path d="M35 58l14 14 28-31" stroke="#17211e" strokeWidth="8" variants={line} transition={{ duration: 0.35, delay: 0.25, ease: "easeOut" }} />
        </motion.svg>
        <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight">{t("Request sent")}</h1>
        <p className="mt-1 text-mute">{t("Cleaners can now see your booking for {unit}. We’ll tell you when one takes it.", { unit: unitLabel(b.unit) })}</p>
        <div className="mt-4 w-full rounded-2xl bg-surface p-3.5"><p className="text-xl font-bold">{dateLabel(b.date)}, {timeLabel(b.time)}</p><p className="num text-mute">{t("{service}, {price} in cash", { service: t(b.serviceName), price: peso(b.total) })}</p><p className="num text-sm text-mute">{t("Booking {number}", { number: b.number })}</p></div>
      </div>
      <div className="grid gap-2"><Primary onClick={() => { reset({ name: "bookings" }); go({ name: "status", bookingId }); }}>{t("View booking")}</Primary><Quiet className="h-12" onClick={() => reset({ name: "home" })}>{t("Back to home")}</Quiet></div>
    </div>
  );
}
