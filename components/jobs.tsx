"use client";
import { Briefcase, CalendarDots, CheckCircle, Clock, DoorOpen, MapPin, Money, SignOut, Star } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { cashReceived, clearUpdates, declineJob, moveJob } from "@/app/cleaner/job-actions";
import { dateLabel, peso, timeLabel } from "@/lib/data";
import type { Job, Schedule } from "@/lib/ops";
import { floatingBar, floatingItem } from "@/lib/styles";
import { Act, AutoRefresh } from "./act";
import { Phone } from "./auth";
import { JobPhotos } from "./photos";
import { ScheduleTab } from "./schedule";
import { Badge, Press, TopBar, ease } from "./ui";

const STEP = { confirmed: ["on_the_way", "I’m on the way"], on_the_way: ["cleaning", "Start cleaning"], cleaning: ["done", "Finish clean"] } as Record<string, [string, string]>;
const TABS = [{ id: "Jobs", Icon: Briefcase }, { id: "Finished", Icon: CheckCircle }, { id: "Schedule", Icon: CalendarDots }] as const;
const big = "h-12 flex-1 rounded-full bg-sun text-base font-bold";

function JobCard({ j }: { j: Job }) {
  const [open, setOpen] = useState(false);
  const step = STEP[j.status];
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }} className="grid gap-1.5 rounded-2xl bg-white p-3.5">
      <div className="flex items-start justify-between gap-2"><div><p className="text-lg font-bold leading-tight">{dateLabel(j.date)}</p><p className="num flex items-center gap-1 text-mute"><Clock size={16} />{timeLabel(j.time)} to {timeLabel(j.ends)}</p></div><Badge status={j.status} /></div>
      <p className="flex gap-2"><MapPin size={20} weight="fill" className="mt-0.5 shrink-0 text-leaf" /><span><b>{j.building}</b>{j.address && <span className="block text-[15px]">{j.address}</span>}<span className="block text-[15px] text-mute">{j.unit}, for {j.customer}</span></span></p>
      {(j.notes || j.gate) && j.status !== "done" && <p className="flex gap-2 text-[15px]"><DoorOpen size={20} className="mt-0.5 shrink-0 text-leaf" /><span className="min-w-0 break-words">{j.gate && <span className="block">{j.gate}</span>}{j.notes && <span className="block">{j.notes}</span>}</span></p>}
      <p className="flex gap-2"><Money size={20} className="mt-0.5 shrink-0 text-leaf" /><span><b>{j.service}</b>, <span className="num">{peso(j.total)}</span> cash{j.extras && <span className="block text-[15px] text-mute">Extras: {j.extras}</span>}</span></p>
      {j.status !== "confirmed" && <div className="grid gap-2">
        <JobPhotos jobId={j.id} kind="before" photos={j.photos} canAdd={j.status !== "done"} canRemove={j.status !== "done"} />
        <JobPhotos jobId={j.id} kind="after" photos={j.photos} canAdd={j.status !== "on_the_way"} canRemove={j.status !== "done"} />
      </div>}
      {j.status === "done" ? (j.paid ? <p className="flex items-center gap-1.5 font-semibold text-leaf"><CheckCircle size={20} weight="fill" />Cash received{j.rating !== null && <span className="ml-auto flex items-center gap-1 text-ink"><Star size={17} weight="fill" className="text-[#d9a400]" />{j.rating}</span>}</p>
        : <Act action={cashReceived} values={{ id: j.id }} label={`I received ${peso(j.total)} cash`} name={j.number} className={big} />) : <>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="h-9 w-fit text-[15px] font-semibold underline">{open ? "Hide checklist" : "Show checklist"}</button>
        {open && <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[15px]">{j.includes.map((t) => <li key={t} className="flex items-center gap-2 py-0.5"><CheckCircle size={18} className="shrink-0 text-leaf" />{t}</li>)}</motion.ul>}
        {j.today ? step && <Act key={j.status} action={moveJob} values={{ id: j.id, to: step[0] }} label={step[1]} sure={step[0] === "done" ? "Tap again to finish" : undefined} className={big} /> : <p className="text-[15px] text-mute">You can start this job on {dateLabel(j.date)}.</p>}
        {j.status === "confirmed" && <Act action={declineJob} values={{ id: j.id }} label="I can’t do this job" sure="Tap again to give it back" className="min-h-11 flex-1 text-[15px] text-rust" />}
      </>}
    </motion.li>
  );
}

export function Jobs({ name, jobs, updates, month, schedule }: { name: string; jobs: Job[]; updates: { id: string; title: string; body: string }[]; month: { cleans: number; cash: number }; schedule: Schedule }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("Jobs");
  const list = jobs.filter((j) => (j.status === "done") === (tab === "Finished"));
  const unpaid = jobs.filter((j) => j.status === "done" && !j.paid).length;
  return (
    <Phone>
      <AutoRefresh seconds={30} />
      <TopBar title={`Hi, ${name.split(" ")[0]}`} right={<form action={signOut}><Press type="submit" aria-label="Log out" className="grid size-11 place-items-center rounded-full bg-white/70"><SignOut size={20} weight="bold" /></Press></form>} />
      <main className="noscroll grid min-h-0 flex-1 grid-cols-1 content-start gap-2.5 overflow-y-auto px-4 pb-28">
        {tab !== "Schedule" && <p className="num rounded-2xl bg-mint px-3.5 py-2.5 text-[15px]">This month: <b>{month.cleans} {month.cleans === 1 ? "clean" : "cleans"}</b>, <b>{peso(month.cash)}</b> cash received</p>}
        {tab !== "Schedule" && updates.length > 0 && <section aria-label="Updates" className="rounded-2xl bg-ink p-3.5 text-white">
          <ul className="grid gap-1.5">{updates.map((u) => <li key={u.id}><b>{u.title}</b>{u.body && <span className="block text-sm text-white/75">{u.body}</span>}</li>)}</ul>
          <Act action={clearUpdates} label="Got it" className="mt-1 min-h-9 font-semibold underline" /></section>}
        {tab === "Schedule" ? <ScheduleTab {...schedule} /> : list.length ? <ul className="grid gap-2.5">{list.map((j) => <JobCard key={j.id} j={j} />)}</ul> : <p className="py-8 text-center text-mute">{tab === "Jobs" ? "No jobs right now. New ones will show here." : "Your finished cleans will show here."}</p>}
      </main>
      <nav aria-label="Main" className={`absolute ${floatingBar}`}>{TABS.map(({ id, Icon }) => { const on = id === tab; return (
        <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => setTab(id)} className={`${floatingItem} ${on ? "" : "text-[#3f4d48]"}`}>
          {on && <motion.span layoutId="jobtab" transition={{ duration: 0.25, ease }} className="absolute inset-0 rounded-full bg-sun" />}
          <span className="relative grid h-7 w-12 place-items-center"><Icon size={22} weight={on ? "fill" : "regular"} />
            {id === "Finished" && unpaid > 0 && <span className="num absolute -top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-rust px-1 text-[11px] leading-none text-white">{unpaid}<span className="sr-only"> unpaid</span></span>}</span>
          <span className="relative">{id}</span></button>); })}</nav>
    </Phone>
  );
}
