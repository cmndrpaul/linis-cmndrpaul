"use client";
import { Briefcase, CalendarDots, CaretDown, Check, CheckCircle, Clock, DoorOpen, type Icon, HandArrowUp, ListChecks, MapPin, Money, PlusCircle, Star, UserCircle, XCircle } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { cashReceived, clearUpdates, declineJob, moveJob, takeJob, undoCash } from "@/app/cleaner/job-actions";
import { OFFLINE } from "@/lib/attempt";
import { useBack } from "@/lib/back";
import { type Person, type Work, dateLabel, peso, timeLabel } from "@/lib/data";
import { LangProvider, useT } from "@/lib/i18n";
import type { Job, OpenJob, Schedule } from "@/lib/ops";
import { useTicks } from "@/lib/prefs";
import { emptyPage } from "@/lib/styles";
import { Act, AutoRefresh } from "./act";
import { Empty } from "./empty";
import { About, Privacy } from "./about";
import { AlertsPrompt } from "./alerts";
import { Frame, Me, type Move, Screens, Toast } from "./frame";
import { JobPhotos } from "./photos";
import { Security, type SettingsPage } from "./profile";
import { ScheduleTab } from "./schedule";
import { JobsSkeleton } from "./skeleton";
import { CleanerAlerts, CleanerProfile } from "./work";
import { Ask, Avatar, Badge, Press, Primary, Problem, Quiet, Sheet, TopBar, ease } from "./ui";

const STEP = { confirmed: ["on_the_way", "I’m on the way"], on_the_way: ["cleaning", "Start job"], cleaning: ["done", "Finish job"] } as Record<string, [string, string]>;
const TABS = [{ id: "Jobs", Icon: Briefcase }, { id: "Finished", Icon: CheckCircle }, { id: "Schedule", Icon: CalendarDots }, { id: "Profile", Icon: UserCircle }] as const;
const big = "h-12 flex-1 rounded-full bg-sun px-2 text-base font-bold leading-tight max-[374px]:text-[15px]";
const row = "flex items-start gap-2.5", mark = "mt-0.5 shrink-0 text-leaf";

/** Lost jobs are red and new ones green. Anything else, such as a moved job, is yellow. */
const updateIcon = (title: string): [Icon, string] => /cancelled|another cleaner|taken off/i.test(title) ? [XCircle, "text-on-ink-bad"] : /cash/i.test(title) ? [Money, "text-on-ink-new"] : /^new job/i.test(title) ? [PlusCircle, "text-on-ink-good"] : [CalendarDots, "text-on-ink-new"];

/** The list of what to do. During the job, the cleaner can tick things off; the ticks are remembered on this phone. */
function Checklist({ j, main, open, onClose }: { j: Job; main: React.ReactNode; open: boolean; onClose: () => void }) {
  const [ticks, tick] = useTicks(j.id), t = useT();
  const active = j.status === "cleaning", done = j.includes.filter((x) => ticks.includes(x)).length;
  return (
    <Sheet open={open} onClose={onClose} title={t("Checklist")} right={active && <span aria-live="polite" className="num text-[15px] font-semibold text-leaf">{t("{n} of {all} done", { n: done, all: j.includes.length })}</span>}>
      {active ? <div aria-hidden className="h-1 overflow-hidden rounded-full bg-idle"><div className="h-full origin-left rounded-full bg-leaf transition-transform duration-300" style={{ transform: `scaleX(${j.includes.length ? done / j.includes.length : 0})` }} /></div>
        : <p className="text-[15px] text-mute">{t("You can tick these off once you start the job.")}</p>}
      <ul className="mt-1 divide-y divide-line">{j.includes.map((x) => { const on = ticks.includes(x); return (
        <li key={x}>{active ? <button type="button" role="checkbox" aria-checked={on} onClick={() => tick(x)} className="flex min-h-13 w-full items-center gap-3 py-2">
          <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] text-surface transition-colors duration-200 ${on ? "border-leaf bg-leaf" : "border-mute"}`}>{on && <Check size={14} weight="bold" />}</span>
          <span className={`transition-colors duration-200 ${on ? "text-mute line-through" : ""}`}>{t(x)}</span></button>
          : <p className="flex min-h-13 items-center gap-3 py-2"><span aria-hidden className="mx-2 size-2 shrink-0 rounded-full bg-leaf" />{t(x)}</p>}</li>); })}</ul>
      <div className="mt-3 flex items-start gap-2"><Quiet autoFocus onClick={onClose} className={`h-12! ${main ? "shrink-0 max-[374px]:px-3 max-[374px]:text-sm" : "flex-1"}`}>{t("Hide checklist")}</Quiet>{main && <div className="min-w-0 flex-1">{main}</div>}</div>
    </Sheet>
  );
}

/** Where the job is and what it pays, on every card. */
function Details({ j }: { j: Job }) { const t = useT(); return (
  <>
    <div className={row}><MapPin size={20} weight="fill" className={mark} /><p className="min-w-0 flex-1"><b className="block leading-snug">{j.building}</b>{j.address && <span className="block text-[15px]">{j.address}</span>}<span className="block text-[15px] text-mute">{j.customer ? t("{unit}, for {who}", { unit: j.unit, who: j.customer }) : t("{size} unit", { size: j.unit })}</span></p></div>
    <div className={row}><Money size={20} className={mark} /><div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-2 leading-snug"><b>{t(j.service)}</b><b className="num shrink-0">{peso(j.total)} cash</b></p>{j.extras && <p className="text-[15px] text-mute">{t("Extras: {list}", { list: j.extras })}</p>}</div></div>
  </>
); }
function Hours({ j }: { j: Job }) { const t = useT(); return <span className="num mt-0.5 flex items-center gap-1.5 text-[15px] text-mute"><Clock size={16} />{t("{from} to {to}", { from: timeLabel(j.time), to: timeLabel(j.ends) })}</span>; }
const card = "rounded-2xl bg-surface";
const appear = { layout: "position", initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25, ease } } as const;

const PROBLEM = { busy: "You have another job at this time.", off: "This job is outside your working hours." };
/** A job any cleaner can take. The first one to tap gets it, so the answer shows in a message that stays when the card is gone. */
function OpenCard({ j, onTaken, say }: { j: OpenJob; onTaken: () => void; say: (text: string) => void }) {
  const [open, setOpen] = useState(false), [busy, start] = useTransition(), t = useT();
  const take = () => start(async () => { try { const r = await takeJob(j.id, `${j.date} ${j.time}`); if (r?.error) { setOpen(false); say(r.error); } else onTaken(); } catch (e) { unstable_rethrow(e); say(OFFLINE); } });
  const main = !j.problem && <Press disabled={busy} onClick={take} aria-label={`${t("Take this job")} ${j.number}`} className={`${big} w-full text-center text-night disabled:opacity-60`}>{t(busy ? "Taking…" : "Take this job")}</Press>;
  return (
    <motion.li {...appear} className={`grid grid-cols-1 gap-3 p-3.5 ${card}`}>
      <div className="border-b border-line pb-3"><h2 className="text-lg font-bold leading-tight">{dateLabel(j.date)}</h2><Hours j={j} /></div>
      <Details j={j} />
      {j.problem ? <p className="flex items-center gap-2.5 text-[15px] font-semibold text-mute"><CalendarDots size={20} className="shrink-0" />{t(PROBLEM[j.problem])}</p>
        : <p className="text-sm text-mute">{t("You’ll see the unit number and access notes after you take it.")}</p>}
      <div className="flex items-start gap-2">
        <Quiet aria-haspopup="dialog" onClick={() => setOpen(true)} className={`flex h-12! items-center justify-center gap-1.5 ${main ? "shrink-0 max-[374px]:px-3 max-[374px]:text-sm" : "flex-1"}`}><ListChecks size={20} className={`text-leaf ${main ? "max-[374px]:hidden" : ""}`} />{t("Show checklist")}</Quiet>
        {main && <div className="flex min-w-0 flex-1">{main}</div>}
      </div>
      <Checklist j={j} main={main && <div className="flex">{main}</div>} open={open} onClose={() => setOpen(false)} />
    </motion.li>
  );
}

function JobCard({ j, say }: { j: Job; say: (text: string) => void }) {
  const [open, setOpen] = useState(false), [ask, setAsk] = useState(false), [error, setError] = useState(""), [busy, start] = useTransition(), t = useT();
  const giveBack = () => start(async () => {
    const f = new FormData(); f.set("id", j.id);
    try { const r = await declineJob(null, f); setError(r?.error ?? ""); if (!r?.error) { setAsk(false); say("Job given back"); } } catch (e) { unstable_rethrow(e); setError(OFFLINE); }
  });
  const step = STEP[j.status];
  const main = j.today && step && <Act key={j.status} action={moveJob} values={{ id: j.id, to: step[0] }} label={step[1]} sure={step[0] === "done" ? "Tap again to finish" : undefined} className={big} />;
  return (
    <motion.li {...appear} className={`grid grid-cols-1 gap-3 p-3.5 ${card}`}>
      <div className="border-b border-line pb-3"><div className="flex items-start justify-between gap-2"><h2 className="text-lg font-bold leading-tight">{dateLabel(j.date)}</h2><Badge status={j.status} /></div><Hours j={j} /></div>
      <Details j={j} />
      {(j.notes || j.gate) && <div className={`${row} rounded-xl bg-mint/50 p-3 text-[15px]`}><DoorOpen size={20} className={mark} /><div className="grid min-w-0 flex-1 gap-1 [overflow-wrap:anywhere]">{j.gate && <p>{j.gate}</p>}{j.notes && <p>{j.notes}</p>}</div></div>}
      {j.status !== "confirmed" && <div className="grid gap-2">
        <JobPhotos jobId={j.id} kind="before" photos={j.photos} canAdd canRemove />
        <JobPhotos jobId={j.id} kind="after" photos={j.photos} canAdd={j.status === "cleaning"} canRemove />
      </div>}
      <div>
        {!j.today && <p className="mb-2 text-[15px] text-mute">{t("You can start this job on {day}.", { day: dateLabel(j.date) })}</p>}
        <div className="flex items-start gap-2">
          <Quiet aria-haspopup="dialog" onClick={() => setOpen(true)} className={`flex h-12! items-center justify-center gap-1.5 ${main ? "shrink-0 max-[374px]:px-3 max-[374px]:text-sm" : "flex-1"}`}><ListChecks size={20} className={`text-leaf ${main ? "max-[374px]:hidden" : ""}`} />{t("Show checklist")}</Quiet>
          {main && <div className="min-w-0 flex-1">{main}</div>}
        </div>
        {j.status === "confirmed" && <Press onClick={() => { setError(""); setAsk(true); }} className="mt-1 h-11 w-full text-center text-[15px] font-semibold text-rust">{t("I can’t do this job")}</Press>}
        <Checklist j={j} main={main} open={open} onClose={() => setOpen(false)} />
        <Ask open={ask} I={HandArrowUp} title={t("Give this job back?")} detail={`${dateLabel(j.date)}, ${timeLabel(j.time)}`} text={t("Other cleaners can take it, and we’ll tell the customer.")}
          no={t("Keep it")} yes={t(busy ? "Giving back…" : "Give it back")} busy={busy} error={error && t(error)} onNo={() => { if (!busy) setAsk(false); }} onYes={giveBack} />
      </div>
    </motion.li>
  );
}

/** Stays open until the cash is received. After that it's one line that opens when tapped, and its photos can't change. */
function FinishedCard({ j, onPaid }: { j: Job; onPaid: (j: Job) => void }) {
  const [tapped, setTapped] = useState(false), [ask, setAsk] = useState(false), [error, setError] = useState(""), [busy, start] = useTransition(), t = useT();
  const open = !j.paid || tapped;
  const received = () => start(async () => {
    const f = new FormData(); f.set("id", j.id);
    try { const r = await cashReceived(null, f); setError(r?.error ?? ""); if (!r?.error) { setAsk(false); setTapped(false); onPaid(j); } } catch (e) { unstable_rethrow(e); setError(OFFLINE); }
  });
  const head = (
    <>
      <span className="min-w-0 flex-1"><b className={`block leading-tight ${open ? "text-lg" : ""}`}>{dateLabel(j.date)}</b>{open ? <Hours j={j} /> : <span className="mt-0.5 block text-sm leading-snug text-mute">{j.building}, {t(j.service)}</span>}</span>
      {open ? <Badge status="done" /> : <span className="shrink-0 text-right"><b className="num block leading-tight">{peso(j.total)}</b><span className="mt-0.5 block text-sm font-semibold text-leaf">{t("Done")}</span></span>}
    </>
  );
  return (
    <motion.li {...appear} className={card}>
      {j.paid ? <button type="button" aria-expanded={open} onClick={() => setTapped(!tapped)} className={`flex w-full gap-3 rounded-2xl p-3.5 ${open ? "items-start" : "items-center"}`}>{head}<CaretDown size={18} weight="bold" className={`shrink-0 transition-transform duration-200 ${open ? "mt-1 rotate-180" : ""}`} /></button>
        : <div className="flex items-start gap-3 p-3.5">{head}</div>}
      <AnimatePresence initial={false}>{open && (
        <motion.div key="more" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease }} className="overflow-hidden">
          <div className="mx-3.5 grid grid-cols-1 gap-3 border-t border-line pb-3.5 pt-3">
            <Details j={j} />
            <div className="grid gap-2 empty:hidden">
              <JobPhotos jobId={j.id} kind="before" photos={j.photos} canAdd={false} canRemove={false} />
              <JobPhotos jobId={j.id} kind="after" photos={j.photos} canAdd={!j.paid} canRemove={false} />
            </div>
            {j.paid ? <p className="flex items-center gap-1.5 font-semibold text-leaf"><CheckCircle size={20} weight="fill" />{t("Cash received")}{j.rating !== null && <span className="ml-auto flex items-center gap-1 text-ink"><Star size={17} weight="fill" className="text-star" />{j.rating}</span>}</p>
              : <Primary onClick={() => { setError(""); setAsk(true); }} aria-label={`${t("I received {price} cash", { price: peso(j.total) })} ${j.number}`}>{t("I received {price} cash", { price: peso(j.total) })}</Primary>}
          </div>
        </motion.div>)}</AnimatePresence>
      <Ask open={ask} good I={Money} title={t("Did you receive {price} cash?", { price: peso(j.total) })} detail={`${j.building}, ${t(j.service)}`} text={t("Count it first. After this, you can’t add photos to this job.")}
        no={t("Not yet")} yes={t(busy ? "Saving…" : "Yes, received")} busy={busy} error={error && t(error)} onNo={() => { if (!busy) setAsk(false); }} onYes={received} />
    </motion.li>
  );
}

/** Confirms the cash for a few seconds, with a way back from a wrong tap. */
function PaidBar({ job, onClose }: { job: Job; onClose: () => void }) {
  const [error, setError] = useState(""), [busy, start] = useTransition(), t = useT();
  useEffect(() => { if (busy) return; const t = setTimeout(onClose, 7000); return () => clearTimeout(t); }, [busy, error, onClose]);
  const undo = () => start(async () => { try { const r = await undoCash(job.id); if (r?.error) setError(r.error); else onClose(); } catch (e) { unstable_rethrow(e); setError(OFFLINE); } });
  return (
    <motion.div role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25, ease }} className="absolute inset-x-4 bottom-[calc(max(12px,env(safe-area-inset-bottom))+76px)] z-20 mx-auto flex min-h-13 max-w-md items-center justify-between gap-3 rounded-2xl bg-ink pl-4 pr-1.5 text-surface lg:bottom-6">
      <span className="num py-2 font-semibold">{error ? t(error) : t("{price} cash received", { price: peso(job.total) })}</span>
      {!error && <button type="button" disabled={busy} onClick={undo} className="h-11 shrink-0 px-3 font-bold text-on-ink-new disabled:opacity-60">{t("Undo")}</button>}
    </motion.div>
  );
}

type Props = { user: Person; work: Work; jobs: Job[]; open: OpenJob[]; updates: { id: string; title: string; body: string }[]; month: { cleans: number; cash: number }; schedule: Schedule };
const noop = () => () => {};
export function Jobs(props: Props) {
  // The language is saved in the browser, so render only there. Otherwise English would show first.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return <JobsSkeleton />;
  return <MotionConfig reducedMotion="user"><LangProvider><Shell {...props} /></LangProvider></MotionConfig>;
}

type At = { tab: (typeof TABS)[number]["id"]; page?: SettingsPage; move: Move; returning?: boolean };
function Shell({ user, work, jobs, open, updates, month, schedule }: Props) {
  const t = useT();
  const [{ tab, page, move, returning }, setAt] = useState<At>({ tab: "Jobs", move: "fade" });
  const setTab = (id: At["tab"]) => { if (id !== tab || page) setAt({ tab: id, move: "fade" }); };
  const leave = (m: Move) => setAt({ tab: "Profile", move: m, returning: true }), back = () => leave("back");
  useBack(page ? 1 : 0, leave);
  const [paid, setPaid] = useState<Job | null>(null), closePaid = useCallback(() => setPaid(null), []);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), 3000); return () => clearTimeout(x); }, [toast]);
  const mine = jobs.filter((j) => j.status !== "done"), finished = jobs.filter((j) => j.status === "done");
  // Starts on the cleaner's own jobs when there are any, and on the open ones otherwise.
  const [seg, setSeg] = useState<"open" | "mine">(mine.length ? "mine" : "open");
  const count = tab === "Finished" ? finished.length : seg === "open" ? open.length : mine.length;
  const unpaid = finished.filter((j) => !j.paid).length;
  const tabs = TABS.map((x) => ({ ...x, label: t(x.id), mark: x.id === "Finished" && unpaid > 0 ? <span className="num grid h-5 min-w-5 place-items-center rounded-full border-2 border-surface bg-rust px-1 text-[11px] leading-none text-surface">{unpaid}<span className="sr-only"> {t("unpaid")}</span></span> : undefined }));
  return (
    <Frame tabs={tabs} at={tab} onTab={setTab} bar={!page} name={t("Main")} logout={t("Log out")} person={<Me user={user} onClick={() => setTab("Profile")} />}>
      <AutoRefresh seconds={15} />
      <AlertsPrompt user={user.id} who="cleaner" />
      <Screens id={page ?? (tab === "Profile" ? tab : "work")} move={move} back={returning}>
        {page === "security" ? <Security back={back} say={setToast} /> : page === "alerts" ? <CleanerAlerts user={user.id} back={back} /> : page === "privacy" ? <Privacy back={back} /> : page === "about" ? <About back={back} />
          : tab === "Profile" ? <CleanerProfile user={user} work={work} go={(p) => setAt({ tab, page: p, move: "forward" })} say={setToast} /> : <>
        <TopBar wide title={t("Hi, {name}", { name: user.name.split(" ")[0] })} sub={<>{t("This month:")} <b className="text-ink">{t(month.cleans === 1 ? "{n} job" : "{n} jobs", { n: month.cleans })}</b>, <b className="text-ink">{peso(month.cash)}</b> {t("cash received")}</>} right={<Press onClick={() => setTab("Profile")} aria-label={t("Your profile")} className="shrink-0 rounded-full"><Avatar user={user} className="size-11" /></Press>} />
        {tab === "Jobs" && <div className="shrink-0 px-4 pb-3 sm:wide"><div className="grid grid-cols-2 rounded-full bg-surface p-1 sm:max-w-sm">
          {([["open", "Available", open.filter((j) => !j.problem).length], ["mine", "My jobs", mine.length]] as const).map(([v, label, n]) => <button key={v} type="button" aria-pressed={v === seg} onClick={() => setSeg(v)} className={`relative h-10 rounded-full text-center font-semibold ${v === seg ? "text-night" : ""}`}>{v === seg && <motion.span layoutId="jobs-seg" transition={{ duration: 0.25, ease }} className="absolute inset-0 rounded-full bg-sun" />}<span className="num relative">{t(label)}{n > 0 && ` (${n})`}</span></button>)}
        </div></div>}
        <div className={`noscroll min-h-0 flex-1 gap-2.5 overflow-y-auto px-4 pb-28 sm:wide lg:pb-8 ${tab === "Schedule" || count ? "grid auto-rows-max grid-cols-1 content-start" : emptyPage}`}>
          <AnimatePresence initial={false}>{tab === "Jobs" && updates.length > 0 && <motion.section key="updates" aria-label={t("Updates")} exit={{ opacity: 0, height: 0, marginBottom: -10 }} transition={{ duration: 0.3, ease }} className="overflow-hidden rounded-2xl bg-ink text-surface">
            <div className="flex items-center gap-3 p-3.5">
              <ul className="grid min-w-0 flex-1 gap-2">{updates.map((u) => { const [I, color] = updateIcon(u.title); return (
                <li key={u.id} className="flex items-start gap-2.5"><I size={20} className={`mt-0.5 shrink-0 ${color}`} /><span className="min-w-0"><b className="block leading-snug">{t(u.title)}</b>{u.body && <span className="num block text-sm text-surface/75">{t(u.body)}</span>}</span></li>); })}</ul>
              <Act action={clearUpdates} label="Got it" busy="Got it" className="h-11 shrink-0 rounded-full bg-surface px-4 text-[15px] text-ink" /></div></motion.section>}</AnimatePresence>
          {tab === "Schedule" ? <div className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-2 lg:gap-4"><ScheduleTab {...schedule} /></div> : count ? <ul className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">{tab === "Finished" ? finished.map((j) => <FinishedCard key={j.id} j={j} onPaid={setPaid} />)
            : seg === "open" ? open.map((j) => <OpenCard key={`open-${j.id}`} j={j} say={setToast} onTaken={() => { setSeg("mine"); setToast("This job is yours"); }} />) : mine.map((j) => <JobCard key={j.id} j={j} say={setToast} />)}</ul> : tab === "Jobs"
            ? (seg === "open" ? <Empty I={Briefcase} Small={Clock} title={t("No open jobs right now")} text={t("New bookings show here. The first cleaner to take a job gets it.")} />
              : <Empty I={Briefcase} Small={PlusCircle} title={t("You have no jobs yet")} text={t("Take a job from the Available list and it will show here.")}><Press onClick={() => setSeg("open")} className="h-12 rounded-full bg-sun px-6 font-bold text-night">{t("See available jobs")}</Press></Empty>)
            : <Empty I={CheckCircle} Small={Star} title={t("No finished jobs yet")} text={t("Jobs you finish will show here with their ratings.")} />}
        </div></>}
      </Screens>
      <AnimatePresence>{paid && tab === "Finished" && <PaidBar key={paid.id} job={paid} onClose={closePaid} />}</AnimatePresence>
      <Toast text={toast} />
    </Frame>
  );
}
