"use client";
import { Bell, Buildings, CalendarCheck, Checks, Plus, Star } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useOptimistic, useState, useTransition } from "react";
import { markRead, setNotice } from "@/app/home/actions";
import { type NoticeKind, type Unit, ago } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { AlertsPage, AlwaysOn, DeviceAlerts, Toggle } from "./alerts";
import { Empty } from "./empty";
import { ProfilePage } from "./profile";
import { RemoveUnit, UnitCard, UnitPicker } from "./units";
import { Press, TopBar, ease } from "./ui";

export function Notices() {
  const { notices, bookings, go, run } = useApp(), t = useT();
  // "Mark all read" and the dots go away at once. If saving fails, they come back and a message says so.
  const [allRead, hide] = useOptimistic(false, () => true);
  const [, start] = useTransition();
  const unread = !allRead && notices.some((n) => n.unread);
  return (
    <>
      <TopBar title={t("Notifications")} right={<AnimatePresence initial={false}>{unread && (
        <motion.span key="all" className="shrink-0" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, pointerEvents: "none" }} transition={{ duration: 0.4, ease: "easeInOut" }}>
          <button type="button" onClick={() => start(async () => { hide(null); await run(() => markRead()); })} className="flex h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-leaf"><Checks size={20} weight="bold" />{t("Mark all read")}</button>
        </motion.span>)}</AnimatePresence>} />
      <div className={`noscroll grid flex-1 grid-cols-1 gap-2 overflow-y-auto px-4 pb-28 pt-1 sm:slim lg:pb-8 ${notices.length ? "content-start" : "content-center"}`}>
        {!notices.length && <Empty I={Bell} Small={CalendarCheck} title={t("No notifications yet")} text={t("We’ll tell you here when something changes with a booking.")} />}
        {notices.map((n, i) => { const I = bookings.some((b) => b.id === n.bookingId && b.status === "done" && !b.rating) ? Star : CalendarCheck; return (
          <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.04, ease }}>
            <Press onClick={() => { if (n.unread) run(() => markRead(n.id)); if (n.bookingId) go({ name: "status", bookingId: n.bookingId }); }} className="flex w-full items-center gap-3 rounded-2xl bg-surface p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint"><I size={21} weight="fill" className="text-leaf" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{t(n.title)}</span><span className="block text-sm text-mute">{t(n.body)}</span><span className="block text-[13px] text-mute">{t(ago(n.at))}</span></span>
              <AnimatePresence initial={false}>{n.unread && !allRead && <motion.span key="dot" role="img" aria-label={t("Unread")} exit={{ opacity: 0, scale: 0 }} transition={{ duration: 0.3, ease }} className="size-2.5 shrink-0 rounded-full bg-rust" />}</AnimatePresence>
            </Press>
          </motion.div>); })}
      </div>
    </>
  );
}

export function Profile() {
  const { units, unit, setUnitId, bookings, user, go, say } = useApp(), t = useT();
  const count = bookings.filter((b) => b.status === "done").length;
  const [adding, setAdding] = useState(false), [removing, setRemoving] = useState<Unit | null>(null);
  return (
    <>
      <ProfilePage user={user} go={(name) => go({ name })} say={say} badge={count > 0 && t(count === 1 ? "{n} booking done" : "{n} bookings done", { n: count })}>
        <div className="mb-1 mt-3 flex items-center justify-between"><h2 className="text-lg font-bold">{t("Your units")}</h2><button type="button" onClick={() => setAdding(true)} className="flex h-11 items-center gap-1 px-1 font-semibold"><Plus size={16} weight="bold" />{t("Add unit")}</button></div>
        <div className="grid grid-cols-1 gap-2">{units.map((u) => <UnitCard key={u.id} u={u} on={u.id === unit?.id} onClick={() => setUnitId(u.id)} onRemove={() => setRemoving(u)} />)}</div>
        {units.length ? <p className="mt-2 text-sm text-mute">{t("The checked unit is used for new bookings.")}</p>
          : <div className="rounded-2xl bg-surface p-3.5"><Empty small I={Buildings} Small={Plus} title={t("No units yet")} text={t("Add your condo unit to start booking.")} /></div>}
      </ProfilePage>
      <UnitPicker open={adding} adding onClose={() => setAdding(false)} />
      <RemoveUnit u={removing} onClose={() => setRemoving(null)} />
    </>
  );
}

const ALERTS: { id: NoticeKind; label: string; text: string }[] = [
  { id: "booking", label: "Booking updates", text: "When you book, move or cancel, and when you get a cleaner" },
  { id: "progress", label: "Job progress", text: "When your cleaner is on the way and when they start" },
  { id: "finish", label: "Payment and rating", text: "When your booking is done and it’s time to pay and rate" },
];

export function Alerts() {
  const { back, user, run } = useApp(), t = useT();
  // The switch moves at once. If saving fails, it goes back and a message says so.
  const [muted, flip] = useOptimistic(user.muted, (now: NoticeKind[], k: NoticeKind) => (now.includes(k) ? now.filter((x) => x !== k) : [...now, k]));
  const [, start] = useTransition();
  return (
    <AlertsPage back={() => back()} note="Switching one off hides new updates only. You can always check a booking in the Bookings tab.">
      <DeviceAlerts user={user.id} text="See updates even when Linis is closed." />
      {ALERTS.map(({ id, label, text }) => { const on = !muted.includes(id); return <Toggle key={id} label={t(label)} text={t(text)} on={on} onClick={() => start(async () => { flip(id); await run(() => setNotice(id, !on)); })} />; })}
      <AlwaysOn label="Important changes" text="If we need to cancel your booking or change your cleaner" />
    </AlertsPage>
  );
}
