"use client";
import { ArrowClockwise, Broom, CalendarBlank, Check, ClockCounterClockwise, DoorOpen, IdentificationCard, Sparkle, Star, UserCircleDashed } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cancelBooking, rateBooking, rescheduleBooking } from "@/app/home/actions";
import { type Booking, STEPS, canChange, dateLabel, dayAt, fits, hrs, isPast as past, peso, timeLabel, unitLabel } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { emptyPage } from "@/lib/styles";
import { SlotPicker } from "./book";
import { Empty } from "./empty";
import { Thumbs } from "./photos";
import { Badge, Photo, Press, Primary, Quiet, Sheet, TopBar, ease } from "./ui";

export function Bookings() {
  const { bookings, go, reset, rebook, services, past: old, setPast } = useApp(), t = useT();
  const tab = old ? "Past" : "Upcoming";
  const list = bookings.filter((b) => past(b.status) === (tab === "Past")).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) * (tab === "Past" ? 1 : -1));
  return (
    <>
      <TopBar wide title={t("Bookings")} />
      <div className="px-4 sm:wide"><div className="grid grid-cols-2 rounded-full bg-surface p-1 sm:max-w-sm">
        {(["Upcoming", "Past"] as const).map((v) => <button key={v} type="button" aria-pressed={v === tab} onClick={() => setPast(v === "Past")} className={`relative h-10 rounded-full text-center font-semibold ${v === tab ? "text-night" : ""}`}>{v === tab && <motion.span layoutId="seg" transition={{ duration: 0.25, ease }} className="absolute inset-0 rounded-full bg-sun" />}<span className="relative">{t(v)}</span></button>)}
      </div></div>
      <div className={`noscroll flex-1 overflow-y-auto p-4 pb-28 pt-3 sm:wide lg:pb-8 lg:pt-5 ${list.length ? "" : emptyPage}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={`grid grid-cols-1 gap-2.5 ${list.length ? "items-start md:grid-cols-2 lg:gap-4" : "my-auto"}`}>
            {list.map((b) => (
              <div key={b.id} className="rounded-2xl bg-surface p-2">
                <Press onClick={() => go({ name: "status", bookingId: b.id })} className="flex w-full items-center gap-3">
                  <Photo id={b.serviceId} src={b.servicePhoto} name={t(b.serviceName)} className="size-[72px] shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><b className="min-w-0 leading-tight">{t(b.serviceName)}</b><Badge status={b.status} /></span><span className="block text-[15px]">{dateLabel(b.date)}, {timeLabel(b.time)}</span><span className="flex justify-between gap-2 text-sm text-mute"><span className="truncate">{[t("Unit {number}", { number: b.unit.number }), b.cleaner].filter(Boolean).join(", ")}</span><span className="num font-semibold text-ink">{peso(b.total)}</span></span></span>
                </Press>
                {past(b.status) && <div className="mt-2 grid grid-cols-2 gap-2">
                  {services.some((s) => s.id === b.serviceId) && <Quiet onClick={() => rebook(b)} className="flex items-center justify-center gap-1.5"><ArrowClockwise size={17} weight="bold" />{t("Book again")}</Quiet>}
                  {b.status === "done" && (b.rating ? <span className="flex items-center justify-center gap-0.5" role="img" aria-label={t("You rated {n} of 5", { n: b.rating })}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={18} weight={n <= b.rating! ? "fill" : "regular"} className="text-star" />)}</span>
                    : <Quiet onClick={() => go({ name: "status", bookingId: b.id })} className="flex items-center justify-center gap-1.5"><Star size={17} weight="bold" />{t("Rate")}</Quiet>)}
                </div>}
              </div>))}
            {!list.length && (tab === "Upcoming"
              ? <Empty I={CalendarBlank} Small={Broom} title={t("Nothing booked yet")} text={t("Pick a service and we’ll send a cleaner to your unit.")}><Primary className="px-6" onClick={() => reset({ name: "home" })}>{t("See services")}</Primary></Empty>
              : <Empty I={ClockCounterClockwise} Small={Sparkle} title={t("No past bookings yet")} text={t("Your finished and cancelled bookings will show here.")} />)}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

function Rate({ b }: { b: Booking }) {
  const { run } = useApp(), t = useT();
  const [n, setN] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const who = b.cleaner ?? "";
  if (b.rating) return <p className="mt-3 flex items-center gap-2 rounded-2xl bg-surface p-3 font-semibold"><Star size={21} weight="fill" className="text-star" />{t(who ? "You rated {who} {n} out of 5" : "You rated your cleaner {n} out of 5", { who, n: b.rating })}</p>;
  return (
    <div className="mt-3 rounded-2xl bg-surface p-3 text-center"><p className="font-bold">{t(who ? "How did {who} do?" : "How did your cleaner do?", { who })}</p>
      <div className="flex justify-center">{[1, 2, 3, 4, 5].map((i) => <Press key={i} whileTap={{ scale: 1.25 }} aria-label={t(i > 1 ? "{n} stars" : "{n} star", { n: i })} aria-pressed={i <= n} onClick={() => setN(i)} className="grid size-12 place-items-center"><Star size={32} weight={i <= n ? "fill" : "regular"} className="text-star" /></Press>)}</div>
      {n > 0 && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-2 pt-1"><textarea aria-label={t("Review")} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} placeholder={t("What went well? (optional)")} className="w-full resize-none rounded-xl border border-line bg-surface p-2.5" /><Primary disabled={busy} onClick={async () => { setBusy(true); await run(() => rateBooking(b.id, n, text), "Thanks for the rating"); setBusy(false); }}>{t(busy ? "Sending…" : "Send rating")}</Primary></motion.div>}
    </div>
  );
}

export function StatusScreen({ bookingId }: { bookingId: string }) {
  const { bookings, back, run, rebook, services } = useApp(), t = useT();
  const b = bookings.find((x) => x.id === bookingId);
  const [sheet, setSheet] = useState<"move" | "cancel" | null>(null);
  const [day, setDay] = useState(() => dayAt(1));
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  if (!b) return <><TopBar title={t("Booking")} onBack={() => back()} /><Empty I={CalendarBlank} Small={Broom} title={t("We can’t find this booking")} text={t("It may be older than the bookings we show here.")} /></>;
  const at = STEPS.findIndex((x) => x.id === b.status);
  const slot = time && fits(time, b.minutes) ? time : "";
  const act = async (action: Parameters<typeof run>[0], done: string) => { setBusy(true); const r = await run(action, done); setBusy(false); if (r.ok) setSheet(null); };
  const extras = b.extras && b.extras.split(", ").map((x) => t(x)).join(", ");
  return (
    <>
      <TopBar wide title={t(b.serviceName)} onBack={() => back()} right={<Badge status={b.status} />} />
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-4 pt-1 sm:wide md:grid md:grid-cols-[3fr_2fr] md:grid-rows-[auto_1fr] md:gap-x-4 md:gap-y-3 lg:pb-8">
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3 md:col-start-2">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mint text-lg font-bold text-leaf">{b.cleaner ? b.cleaner[0] : <UserCircleDashed size={26} />}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{b.cleaner ?? t(b.status === "cancelled" ? "No cleaner" : "Finding your cleaner")}</p><p className="flex items-center gap-1 text-sm text-mute">{b.cleaner ? <><IdentificationCard size={17} />{t("Approved by our team")}</> : b.number}</p></div>
          <span className="num text-lg font-bold">{peso(b.total)}</span>
        </div>
        <div className="md:col-start-1 md:row-span-2 md:row-start-1 md:-mt-3">
        {b.status === "cancelled" ? <p className="mt-3 rounded-2xl bg-surface p-3">{t("This booking was cancelled. You were not charged.")}</p> : (
          <ol className="mt-3 rounded-2xl bg-surface p-3.5">
            {STEPS.map((st, i) => { const on = i <= at; return (
              <li key={st.id} aria-current={i === at ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
                {i < STEPS.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 bg-line"><motion.span className="block size-full origin-top bg-leaf" initial={false} animate={{ scaleY: i < at ? 1 : 0 }} transition={{ duration: 0.3, ease }} /></span>}
                <motion.span animate={{ scale: i === at ? [1, 1.18, 1] : 1 }} transition={{ duration: 0.3, delay: 0.15 }} className={`grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300 ${on ? "border-leaf bg-leaf text-surface" : "border-line text-mute"}`}>{on && <Check size={15} weight="bold" />}</motion.span>
                <div><p className={on ? "font-bold" : "font-semibold text-mute"}>{t(st.label)}</p>{i === at && <p className="text-[15px] leading-snug text-mute">{t(st.detail)}</p>}</div>
              </li>); })}
          </ol>)}
        {b.status === "done" && <Rate b={b} />}
        {b.photos.length > 0 && <section aria-label={t("Photos")} className="mt-3 grid gap-2 rounded-2xl bg-surface p-3">{(["before", "after"] as const).map((k) => { const l = b.photos.filter((p) => p.kind === k); return l.length > 0 && <div key={k} className="grid gap-1"><p className="text-sm font-semibold">{t(k === "before" ? "Before" : "After")}</p><Thumbs photos={l} label={k === "before" ? "Before" : "After"} /></div>; })}</section>}
        </div>
        <div className="md:col-start-2 md:-mt-3">
        <div className="mt-3 grid gap-2 rounded-2xl bg-surface p-3 text-[15px]">
          <p className="flex gap-2.5"><CalendarBlank size={20} className="shrink-0 text-leaf" />{dateLabel(b.date)}, {timeLabel(b.time)} ({hrs(b.minutes)})</p>
          <p className="flex gap-2.5"><DoorOpen size={20} className="shrink-0 text-leaf" /><span>{unitLabel(b.unit)}{b.unit.notes && <span className="block text-mute">{b.unit.notes}</span>}</span></p>
          {extras && <p className="text-mute">{t("Extras: {list}", { list: extras })}</p>}
        </div>
        {canChange(b.status) && <div className="mt-3 grid grid-cols-2 gap-2"><Quiet onClick={() => setSheet("move")}>{t("Reschedule")}</Quiet><Quiet className="text-rust" onClick={() => setSheet("cancel")}>{t("Cancel booking")}</Quiet></div>}
        {past(b.status) && services.some((s) => s.id === b.serviceId) && <Quiet className="mt-3 w-full" onClick={() => rebook(b)}>{t("Book again")}</Quiet>}
        </div>
      </div>
      <Sheet open={sheet === "move"} onClose={() => setSheet(null)} title={t("Pick a new time")}><SlotPicker day={day} time={slot} minutes={b.minutes} onChange={(d, at) => { setDay(d); setTime(at); }} /><Primary className="mt-4" disabled={!slot || busy} onClick={() => act(() => rescheduleBooking(b.id, day, slot), "Booking moved")}>{busy ? t("Moving…") : slot ? t("Move to {when}", { when: `${dateLabel(day)}, ${timeLabel(slot)}` }) : t("Pick a time")}</Primary></Sheet>
      <Sheet open={sheet === "cancel"} onClose={() => setSheet(null)} title={t("Cancel this booking?")}><p className="mb-4 text-mute">{t("There’s no fee.")}</p><div className="grid grid-cols-2 gap-2"><Quiet className="h-12" onClick={() => setSheet(null)}>{t("Keep it")}</Quiet><Press disabled={busy} className="h-12 rounded-full bg-rust text-center font-bold text-surface" onClick={() => act(() => cancelBooking(b.id), "Booking cancelled")}>{t(busy ? "Cancelling…" : "Cancel booking")}</Press></div></Sheet>
    </>
  );
}
