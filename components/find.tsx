"use client";
import { Broom, CalendarBlank, Calendar, HandArrowUp, MagnifyingGlass, MapPin, Money, Phone, User, XCircle } from "@phosphor-icons/react";
import { useRef, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { adminCancel, adminReopen, findBookings } from "@/app/admin/find-actions";
import { type FoundBooking, dateLabel, isPast, peso, timeLabel } from "@/lib/data";
import { emptyPage, input } from "@/lib/styles";
import { Fold, run } from "./editable";
import { Empty } from "./empty";
import { Ask, Badge, Press, Problem, Quiet, TopBar } from "./ui";

/** Why the job can't go to someone else, or an empty string when it can. */
const blocked = (b: FoundBooking) => b.status === "requested" ? "Cleaners can already see this job. The first one to take it gets it."
  : b.status === "cleaning" ? "The cleaner has already started, so nobody else can take this job."
  : !b.inTime ? "It’s too late to find another cleaner for this time. Cancel it, so the customer can book again." : "";

function Details({ b, onDone }: { b: FoundBooking; onDone: (text: string) => void }) {
  const [ask, setAsk] = useState<"cancel" | "reopen" | null>(null), [error, setError] = useState(""), [busy, start] = useTransition();
  // Keeps the words in the pop-up while it fades out.
  const last = useRef<"cancel" | "reopen">("cancel"); if (ask) last.current = ask;
  const open = (what: "cancel" | "reopen") => { setError(""); setAsk(what); };
  const yes = () => start(async () => {
    const f = new FormData(); f.set("id", b.id);
    const problem = await run(ask === "cancel" ? adminCancel : adminReopen, f);
    if (problem) setError(problem); else { setAsk(null); onDone(ask === "cancel" ? "Booking cancelled" : "Job is open to all cleaners"); }
  });
  const line = "flex items-start gap-2.5 text-[15px]", mark = "mt-0.5 shrink-0 text-leaf", why = blocked(b), detail = `${b.number}, ${b.customer}`;
  return (
    <div className="mx-3.5 grid grid-cols-1 gap-3 border-t border-line pb-3.5 pt-3">
      <div className="grid gap-2 [overflow-wrap:anywhere]">
        <p className={line}><CalendarBlank size={19} className={mark} /><span className="num">{dateLabel(b.date)}, {timeLabel(b.time)} to {timeLabel(b.ends)}</span></p>
        <p className={line}><Broom size={19} className={mark} /><span>{b.service}{b.extras && <span className="block text-mute">Extras: {b.extras}</span>}</span></p>
        <p className={line}><MapPin size={19} className={mark} /><span>{b.place}</span></p>
        <p className={line}><User size={19} className={mark} /><span>{b.cleaner ? `Cleaner: ${b.cleaner}` : isPast(b.status) ? "No cleaner" : "No cleaner yet"}</span></p>
        {b.cleaner && b.cleanerPhone && <p className={line}><Phone size={19} className={mark} /><a href={`tel:${b.cleanerPhone}`} className="num">{b.cleanerPhone}</a></p>}
        <p className={line}><Money size={19} className={mark} /><span className="num">{peso(b.total)} cash{b.status === "cancelled" ? "" : b.paid ? ", received by the cleaner" : ", not received yet"}</span></p>
      </div>
      {!isPast(b.status) && <>
        {why && <p className="text-sm text-mute">{why}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {!why && <Quiet className="h-12!" aria-label={`Find another cleaner for ${b.number}`} onClick={() => open("reopen")}>Find another cleaner</Quiet>}
          <Quiet className="h-12! text-rust" aria-label={`Cancel booking ${b.number}`} onClick={() => open("cancel")}>Cancel booking</Quiet></div></>}
      {last.current === "cancel"
        ? <Ask open={ask === "cancel"} I={XCircle} title="Cancel this booking?" detail={detail} text={`This can’t be undone. We’ll tell the customer${b.cleaner ? " and the cleaner" : ""}.`} no="Keep it" yes={busy ? "Cancelling…" : "Cancel it"} busy={busy} error={error} onNo={() => { if (!busy) setAsk(null); }} onYes={yes} />
        : <Ask open={ask === "reopen"} good I={HandArrowUp} title="Find another cleaner?" detail={detail} text={`We’ll take it off ${b.cleaner ?? "the cleaner"}’s list and tell the customer. Cleaners can take it until ${timeLabel(b.until)} on ${dateLabel(b.date)}. If nobody does, it’s cancelled.`} no="Keep it" yes={busy ? "Opening…" : "Find another"} busy={busy} error={error} onNo={() => { if (!busy) setAsk(null); }} onYes={yes} />}
    </div>
  );
}

/** For when something goes wrong with one booking. There is no list to look after: nothing shows until the admin searches. */
export function Find({ back, say }: { back: () => void; say: (text: string) => void }) {
  const [text, setText] = useState(""), [asked, setAsked] = useState(""), [found, setFound] = useState<FoundBooking[] | null>(null), [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState(""), [busy, start] = useTransition();
  const search = (q: string, keep: boolean) => start(async () => {
    try {
      const r = await findBookings(q);
      if ("error" in r) { setError(r.error); return; }
      setError(""); setAsked(q); setFound(r.found);
      if (!keep) setOpen(r.found.length === 1 ? r.found[0].id : null);
    } catch (e) { unstable_rethrow(e); setError("No connection. Please try again."); }
  });
  return (
    <>
      <TopBar title="Find a booking" onBack={back} />
      <form role="search" className="flex shrink-0 gap-3 px-4 pb-4 pt-3 sm:slim" onSubmit={(e) => { e.preventDefault(); if (!busy) search(text, false); }}>
        <label className="relative min-w-0 flex-1"><MagnifyingGlass size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input type="search" autoFocus enterKeyHint="search" autoComplete="off" maxLength={80} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} placeholder="Number or name" aria-label="Booking number or customer name" className={`${input} h-12! rounded-full! pl-10! outline-none! transition-colors placeholder:text-hint focus:border-leaf`} /></label>
        <Press type="submit" disabled={busy} className="h-12 shrink-0 rounded-full bg-sun px-5 text-center font-bold text-night disabled:opacity-60">{busy ? "Finding…" : "Find"}</Press>
      </form>
      <div className={`noscroll min-h-0 flex-1 overflow-y-auto px-4 pb-28 sm:slim lg:pb-8 ${found?.length ? "" : emptyPage}`} aria-live="polite">
        {error && <div className="mb-3"><Problem>{error}</Problem></div>}
        {!found ? <Empty I={Calendar} Small={MagnifyingGlass} title="Look up one booking" text="Type its number, like LN‑1024, or the customer’s name." />
          : !found.length ? <Empty I={Calendar} Small={MagnifyingGlass} title="No booking found" text={`Nothing matches “${asked}”. Check the number or the spelling.`} />
          : <><ul className="grid grid-cols-1 gap-2.5">{found.map((b) => (
              <li key={b.id} className="rounded-2xl bg-surface">
                <Fold id={b.id} open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)} className="p-3.5" head={
                  <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><span className="num font-bold leading-snug">{b.number}</span><Badge status={b.status} /></span>
                    <span className="block font-semibold leading-snug [overflow-wrap:anywhere]">{b.customer}</span><span className="num block text-sm leading-snug text-mute">{dateLabel(b.date)}, {timeLabel(b.time)}</span></span>}>
                  <Details b={b} onDone={(msg) => { say(msg); search(asked, true); }} />
                </Fold>
              </li>))}</ul>
            {found.length === 20 && <p className="mt-3 text-center text-sm text-mute">Showing the first 20. Type the full name or the booking number to narrow it down.</p>}</>}
      </div>
    </>
  );
}
