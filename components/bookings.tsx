"use client";
import { ArrowClockwise, CalendarBlank, Check, DoorOpen, IdentificationCard, Star, UserCircleDashed } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cancelBooking, rateBooking, rescheduleBooking } from "@/app/home/actions";
import { type Booking, STEPS, canChange, dateLabel, dayAt, fits, hrs, isPast as past, peso, timeLabel, unitLabel } from "@/lib/data";
import { useApp } from "@/lib/store";
import { SlotPicker } from "./book";
import { Thumbs } from "./photos";
import { Badge, Photo, Press, Primary, Quiet, Sheet, TopBar, ease } from "./ui";

export function Bookings() {
  const { bookings, go, reset, rebook, services } = useApp();
  const [tab, setTab] = useState<"Upcoming" | "Past">("Upcoming");
  const list = bookings.filter((b) => past(b.status) === (tab === "Past")).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) * (tab === "Past" ? 1 : -1));
  return (
    <>
      <TopBar title="Bookings" />
      <div className="mx-4 grid grid-cols-2 rounded-full bg-white p-1">
        {(["Upcoming", "Past"] as const).map((t) => <button key={t} type="button" aria-pressed={t === tab} onClick={() => setTab(t)} className="relative h-10 rounded-full text-center font-semibold">{t === tab && <motion.span layoutId="seg" transition={{ duration: 0.25, ease }} className="absolute inset-0 rounded-full bg-sun" />}<span className="relative">{t}</span></button>)}
      </div>
      <div className="noscroll flex-1 overflow-y-auto p-4 pb-28 pt-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="grid gap-2.5">
            {list.map((b) => (
              <div key={b.id} className="rounded-2xl bg-white p-2">
                <Press onClick={() => go({ name: "status", bookingId: b.id })} className="flex w-full items-center gap-3">
                  <Photo id={b.serviceId} className="size-[72px] shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className="truncate">{b.serviceName}</b><Badge status={b.status} /></span><span className="block text-[15px]">{dateLabel(b.date)}, {timeLabel(b.time)}</span><span className="flex justify-between gap-2 text-sm text-mute"><span className="truncate">{[`Unit ${b.unit.number}`, b.cleaner].filter(Boolean).join(", ")}</span><span className="num font-semibold text-ink">{peso(b.total)}</span></span></span>
                </Press>
                {past(b.status) && <div className="mt-2 grid grid-cols-2 gap-2">
                  {services.some((s) => s.id === b.serviceId) && <Quiet onClick={() => rebook(b)} className="flex items-center justify-center gap-1.5"><ArrowClockwise size={17} weight="bold" />Book again</Quiet>}
                  {b.status === "done" && (b.rating ? <span className="flex items-center justify-center gap-0.5" role="img" aria-label={`You rated ${b.rating} of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={18} weight={n <= b.rating! ? "fill" : "regular"} className="text-[#d9a400]" />)}</span>
                    : <Quiet onClick={() => go({ name: "status", bookingId: b.id })} className="flex items-center justify-center gap-1.5"><Star size={17} weight="bold" />Rate</Quiet>)}
                </div>}
              </div>))}
          </motion.div>
        </AnimatePresence>
        {!list.length && <div className="py-10 text-center"><p className="mb-3 text-mute">{tab === "Upcoming" ? "No upcoming cleans." : "Finished cleans will show here."}</p><Quiet onClick={() => reset({ name: "home" })}>See services</Quiet></div>}
      </div>
    </>
  );
}

function Rate({ b }: { b: Booking }) {
  const { run } = useApp();
  const [n, setN] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const who = b.cleaner ?? "your cleaner";
  if (b.rating) return <p className="mt-3 flex items-center gap-2 rounded-2xl bg-white p-3 font-semibold"><Star size={21} weight="fill" className="text-[#d9a400]" />You rated {who} {b.rating} out of 5</p>;
  return (
    <div className="mt-3 rounded-2xl bg-white p-3 text-center"><p className="font-bold">How did {who} do?</p>
      <div className="flex justify-center">{[1, 2, 3, 4, 5].map((i) => <Press key={i} whileTap={{ scale: 1.25 }} aria-label={`${i} star${i > 1 ? "s" : ""}`} aria-pressed={i <= n} onClick={() => setN(i)} className="grid size-12 place-items-center"><Star size={32} weight={i <= n ? "fill" : "regular"} className="text-[#d9a400]" /></Press>)}</div>
      {n > 0 && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-2 pt-1"><textarea aria-label="Review" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} placeholder="What went well? (optional)" className="w-full resize-none rounded-xl border border-line p-2.5" /><Primary disabled={busy} onClick={async () => { setBusy(true); await run(() => rateBooking(b.id, n, text), "Thanks for the rating"); setBusy(false); }}>{busy ? "Sending…" : "Send rating"}</Primary></motion.div>}
    </div>
  );
}

export function StatusScreen({ bookingId }: { bookingId: string }) {
  const { bookings, back, run, rebook, services } = useApp();
  const b = bookings.find((x) => x.id === bookingId);
  const [sheet, setSheet] = useState<"move" | "cancel" | null>(null);
  const [day, setDay] = useState(() => dayAt(1));
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  if (!b) return <TopBar title="Booking" onBack={() => back()} />;
  const at = STEPS.findIndex((x) => x.id === b.status);
  const slot = time && fits(time, b.minutes) ? time : "";
  const act = async (action: Parameters<typeof run>[0], done: string) => { setBusy(true); const r = await run(action, done); setBusy(false); if (r.ok) setSheet(null); };
  const extras = b.extras;
  return (
    <>
      <TopBar title={b.serviceName} onBack={() => back()} right={<Badge status={b.status} />} />
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-4 pt-1">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mint text-lg font-bold text-leaf">{b.cleaner ? b.cleaner[0] : <UserCircleDashed size={26} />}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{b.cleaner ?? (b.status === "cancelled" ? "No cleaner assigned" : "Finding your cleaner")}</p><p className="flex items-center gap-1 text-sm text-mute">{b.cleaner ? <><IdentificationCard size={17} />Approved by our team</> : b.number}</p></div>
          <span className="num text-lg font-bold">{peso(b.total)}</span>
        </div>
        {b.status === "cancelled" ? <p className="mt-3 rounded-2xl bg-white p-3">This booking was cancelled. You were not charged.</p> : (
          <ol className="mt-3 rounded-2xl bg-white p-3.5">
            {STEPS.map((st, i) => { const on = i <= at; return (
              <li key={st.id} aria-current={i === at ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
                {i < STEPS.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 bg-line"><motion.span className="block size-full origin-top bg-leaf" initial={false} animate={{ scaleY: i < at ? 1 : 0 }} transition={{ duration: 0.3, ease }} /></span>}
                <motion.span animate={{ scale: i === at ? [1, 1.18, 1] : 1 }} transition={{ duration: 0.3, delay: 0.15 }} className={`grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300 ${on ? "border-leaf bg-leaf text-white" : "border-line text-mute"}`}>{on && <Check size={15} weight="bold" />}</motion.span>
                <div><p className={on ? "font-bold" : "font-semibold text-mute"}>{st.label}</p>{i === at && <p className="text-[15px] leading-snug text-mute">{st.detail}</p>}</div>
              </li>); })}
          </ol>)}
        {b.status === "done" && <Rate b={b} />}
        {b.photos.length > 0 && <section aria-label="Photos" className="mt-3 grid gap-2 rounded-2xl bg-white p-3">{(["before", "after"] as const).map((k) => { const l = b.photos.filter((p) => p.kind === k); return l.length > 0 && <div key={k} className="grid gap-1"><p className="text-sm font-semibold">{k === "before" ? "Before" : "After"}</p><Thumbs photos={l} label={k === "before" ? "Before" : "After"} /></div>; })}</section>}
        <div className="mt-3 grid gap-2 rounded-2xl bg-white p-3 text-[15px]">
          <p className="flex gap-2.5"><CalendarBlank size={20} className="shrink-0 text-leaf" />{dateLabel(b.date)}, {timeLabel(b.time)} ({hrs(b.minutes)})</p>
          <p className="flex gap-2.5"><DoorOpen size={20} className="shrink-0 text-leaf" /><span>{unitLabel(b.unit)}{b.unit.notes && <span className="block text-mute">{b.unit.notes}</span>}</span></p>
          {extras && <p className="text-mute">Extras: {extras}</p>}
        </div>
        {canChange(b.status) && <div className="mt-3 grid grid-cols-2 gap-2"><Quiet onClick={() => setSheet("move")}>Reschedule</Quiet><Quiet className="text-rust" onClick={() => setSheet("cancel")}>Cancel booking</Quiet></div>}
        {past(b.status) && services.some((s) => s.id === b.serviceId) && <Quiet className="mt-3 w-full" onClick={() => rebook(b)}>Book again</Quiet>}
      </div>
      <Sheet open={sheet === "move"} onClose={() => setSheet(null)} title="Pick a new time"><SlotPicker day={day} time={slot} minutes={b.minutes} onChange={(d, t) => { setDay(d); setTime(t); }} /><Primary className="mt-4" disabled={!slot || busy} onClick={() => act(() => rescheduleBooking(b.id, day, slot), "Booking moved")}>{busy ? "Moving…" : slot ? `Move to ${dateLabel(day)}, ${timeLabel(slot)}` : "Pick a time"}</Primary></Sheet>
      <Sheet open={sheet === "cancel"} onClose={() => setSheet(null)} title="Cancel this booking?"><p className="mb-4 text-mute">There’s no fee.</p><div className="grid grid-cols-2 gap-2"><Quiet className="h-12" onClick={() => setSheet(null)}>Keep it</Quiet><Press disabled={busy} className="h-12 rounded-full bg-rust text-center font-bold text-white" onClick={() => act(() => cancelBooking(b.id), "Booking cancelled")}>{busy ? "Cancelling…" : "Cancel booking"}</Press></div></Sheet>
    </>
  );
}
