"use client";
import { CalendarCheck, Plus, SignOut, Star, Trash } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { markRead, removeUnit } from "@/app/home/actions";
import { ago } from "@/lib/data";
import { signOut } from "@/app/auth/actions";
import { useApp } from "@/lib/store";
import { UnitPicker, UnitRow } from "./units";
import { Press, Quiet, TopBar, ease } from "./ui";

export function Notices() {
  const { notices, bookings, go, run } = useApp();
  return (
    <>
      <TopBar title="Notifications" right={notices.some((n) => n.unread) && <button type="button" onClick={() => run(() => markRead())} className="h-11 px-2 text-[15px] font-semibold underline">Mark all read</button>} />
      <div className="noscroll grid flex-1 content-start gap-2 overflow-y-auto px-4 pb-28 pt-1">
        {!notices.length && <p className="py-10 text-center text-mute">Updates about your bookings will show here.</p>}
        {notices.map((n, i) => { const I = bookings.some((b) => b.id === n.bookingId && b.status === "done" && !b.rating) ? Star : CalendarCheck; return (
          <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.04, ease }}>
            <Press onClick={() => { if (n.unread) run(() => markRead(n.id)); if (n.bookingId) go({ name: "status", bookingId: n.bookingId }); }} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint"><I size={21} weight="fill" className="text-leaf" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{n.title}</span><span className="block text-sm text-mute">{n.body}</span><span className="block text-[13px] text-mute">{ago(n.at)}</span></span>
              {n.unread && <span role="img" aria-label="Unread" className="size-2.5 shrink-0 rounded-full bg-rust" />}
            </Press>
          </motion.div>); })}
      </div>
    </>
  );
}

export function Profile() {
  const { units, unit, setUnitId, bookings, user, run } = useApp();
  const cleans = bookings.filter((b) => b.status === "done").length;
  const [add, setAdd] = useState(false);
  return (
    <>
      <TopBar title="Profile" />
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-28 pt-1">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-3"><span className="grid size-13 shrink-0 place-items-center rounded-full bg-sun text-lg font-bold">{user.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span><div className="min-w-0"><p className="truncate text-lg font-bold leading-tight">{user.name}</p><p className="truncate text-sm text-mute">{user.email}, {cleans} {cleans === 1 ? "clean" : "cleans"} done</p></div></div>
        <div className="mb-1 mt-3 flex items-center justify-between"><h2 className="text-lg font-bold">Your units</h2><button type="button" onClick={() => setAdd(true)} className="flex h-11 items-center gap-1 px-1 font-semibold"><Plus size={16} weight="bold" />Add unit</button></div>
        <div className="grid gap-2">{units.map((u) => (
          <div key={u.id} className="flex items-center gap-1"><div className="min-w-0 flex-1"><UnitRow u={u} on={u.id === unit?.id} onClick={() => setUnitId(u.id)} /></div>
            <Press aria-label={`Remove unit ${u.number}`} onClick={() => run(() => removeUnit(u.id), "Unit removed")} className="grid size-11 shrink-0 place-items-center text-mute"><Trash size={20} /></Press></div>))}</div>
        <p className="mt-2 text-sm text-mute">{units.length ? "The checked unit is used for new bookings." : "Add your condo unit to start booking."}</p>
        <form action={signOut}><Quiet type="submit" className="mt-4 flex w-full items-center justify-center gap-2"><SignOut size={18} weight="bold" />Log out</Quiet></form>
      </div>
      <UnitPicker open={add} adding onClose={() => setAdd(false)} />
    </>
  );
}
