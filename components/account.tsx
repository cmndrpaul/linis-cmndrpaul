"use client";
import { CalendarCheck, Plus, SignOut, Star, UserCheck } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { useApp } from "@/lib/store";
import { UnitPicker, UnitRow } from "./units";
import { Press, Quiet, TopBar, ease } from "./ui";

const KIND = { booking: CalendarCheck, cleaner: UserCheck, rate: Star };

export function Notices() {
  const { notices, setNotices, go } = useApp();
  return (
    <>
      <TopBar title="Notifications" right={notices.some((n) => n.unread) && <button type="button" onClick={() => setNotices((l) => l.map((n) => ({ ...n, unread: false })))} className="h-11 px-2 text-[15px] font-semibold underline">Mark all read</button>} />
      <div className="noscroll grid flex-1 content-start gap-2 overflow-y-auto px-4 pb-4 pt-1">
        {notices.map((n, i) => { const I = KIND[n.kind]; return (
          <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.04, ease }}>
            <Press onClick={() => { setNotices((l) => l.map((x) => (x.id === n.id ? { ...x, unread: false } : x))); if (n.bookingId) go({ name: "status", bookingId: n.bookingId }); }} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint"><I size={21} weight="fill" className="text-leaf" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{n.title}</span><span className="block text-sm text-mute">{n.body}</span><span className="block text-[13px] text-mute">{n.when}</span></span>
              {n.unread && <span role="img" aria-label="Unread" className="size-2.5 shrink-0 rounded-full bg-rust" />}
            </Press>
          </motion.div>); })}
      </div>
    </>
  );
}

export function Profile() {
  const { units, unit, setUnitId, bookings, user } = useApp();
  const [add, setAdd] = useState(false);
  return (
    <>
      <TopBar title="Profile" />
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-4 pt-1">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-3"><span className="grid size-13 shrink-0 place-items-center rounded-full bg-sun text-lg font-bold">{user.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span><div className="min-w-0"><p className="truncate text-lg font-bold leading-tight">{user.name}</p><p className="truncate text-sm text-mute">{user.email}, {bookings.filter((b) => b.status === "done").length} cleans done</p></div></div>
        <div className="mb-1 mt-3 flex items-center justify-between"><h2 className="text-lg font-bold">Your units</h2><button type="button" onClick={() => setAdd(true)} className="flex h-11 items-center gap-1 px-1 font-semibold"><Plus size={16} weight="bold" />Add unit</button></div>
        <div className="grid gap-2">{units.map((u) => <UnitRow key={u.id} u={u} on={u.id === unit.id} onClick={() => setUnitId(u.id)} />)}</div>
        <p className="mt-2 text-sm text-mute">The checked unit is used for new bookings.</p>
        <form action={signOut}><Quiet type="submit" className="mt-4 flex w-full items-center justify-center gap-2"><SignOut size={18} weight="bold" />Log out</Quiet></form>
      </div>
      <UnitPicker open={add} adding onClose={() => setAdd(false)} />
    </>
  );
}
