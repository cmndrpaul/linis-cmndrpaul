"use client";
import { Broom, type Icon, SignOut } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { Person } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { floatingBar, floatingItem } from "@/lib/styles";
import { LogOut } from "./logout";
import { Pull } from "./pull";
import { Avatar, ease } from "./ui";

export type FrameTab<Id extends string> = { id: Id; label: string; Icon: Icon; mark?: React.ReactNode };
const move = { duration: 0.25, ease };

/**
 * The signed-in customer and cleaner screens: full width, with a side menu on desktop and a floating bar on phones and tablets.
 * overflow-clip matters: with overflow-hidden, the browser scrolls the whole page when a pop-up below the edge gets the focus.
 * `at` is the marked tab. `bar` hides the floating bar on inner screens. Pop-ups are drawn inside data-frame.
 */
export function Frame<Id extends string>({ tabs, at, onTab, bar = true, name, person, logout, children }: {
  tabs: FrameTab<Id>[]; at: Id; onTab: (id: Id) => void; bar?: boolean; name: string; person: React.ReactNode; logout: string; children: React.ReactNode;
}) {
  return (
    <div data-frame className="frame relative flex h-dvh w-full overflow-clip">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface px-3 pb-3 lg:flex">
        <p className="flex h-20 shrink-0 items-center gap-2.5 px-3 text-xl font-bold"><span className="grid size-9 place-items-center rounded-xl bg-sun"><Broom size={21} weight="fill" /></span>Linis</p>
        <nav aria-label={name}>{tabs.map(({ id, label, Icon, mark }) => { const on = id === at; return (
          <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => onTab(id)} className="group block w-full rounded-xl py-0.5">
            <span className={`relative flex h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors duration-150 ${on ? "text-night" : "text-mute group-hover:bg-page group-hover:text-ink"}`}>
              {on && <motion.span layoutId="side-tab" transition={move} className="absolute inset-0 rounded-xl bg-sun" />}
              <Icon size={22} weight={on ? "fill" : "regular"} className="relative shrink-0" /><span className="relative flex-1">{label}</span>{mark && <span className="relative grid place-items-center">{mark}</span>}
            </span></button>); })}</nav>
        <div className="mt-auto border-t border-line pt-2">{person}
          <LogOut className="flex h-11 w-full items-center gap-3 rounded-xl px-3 font-semibold text-mute hover:bg-page hover:text-ink"><SignOut size={22} />{logout}</LogOut></div>
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col overflow-clip">
        {children}
        <motion.nav aria-label={name} aria-hidden={!bar} inert={!bar} initial={false} animate={{ y: bar ? 0 : 110, opacity: bar ? 1 : 0 }} transition={{ duration: 0.26, ease }} className={`absolute ${floatingBar} lg:hidden`}>{tabs.map(({ id, label, Icon, mark }) => { const on = id === at; return (
          <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => onTab(id)} className={`${floatingItem} ${on ? "text-night" : "text-nav"}`}>
            {on && <motion.span layoutId="bar-tab" transition={move} className="absolute inset-0 rounded-full bg-sun" />}
            <span className="relative grid h-7 w-12 place-items-center"><Icon size={22} weight={on ? "fill" : "regular"} className="relative" />{mark && <span className="absolute -top-0.5 right-0 grid min-w-5 place-items-center">{mark}</span>}</span>
            <span className="relative">{label}</span></button>); })}</motion.nav>
      </div>
    </div>
  );
}

/** forward/back slide sideways, fade is for tabs and photo expansion. */
export type Move = "forward" | "back" | "fade";
const variants = {
  enter: (m: Move) => (m === "fade" ? { opacity: 0, x: 0 } : { opacity: 0, x: m === "forward" ? 60 : -60 }),
  center: { opacity: 1, x: 0 },
  exit: (m: Move) => (m === "fade" ? { opacity: 0, x: 0 } : { opacity: 0, x: m === "forward" ? -60 : 60 }),
};
const scroller = (el: HTMLElement) => el.querySelector(".overflow-y-auto");
/** One screen. It writes down how far it was scrolled in `places`, and starts there again when someone comes `back` to it. */
function Pane({ id, back, places, ...p }: { id: string; back: boolean; places: Record<string, number> } & React.ComponentProps<typeof motion.main>) {
  const ref = useRef<HTMLElement>(null), came = useRef(back);
  useLayoutEffect(() => {
    const el = scroller(ref.current!);
    if (came.current && el && places[id]) el.scrollTop = places[id];
    else delete places[id];
  }, [id, places]);
  return <motion.main ref={ref} onScrollCapture={(e) => { if (e.target === scroller(e.currentTarget)) places[id] = (e.target as Element).scrollTop; }} {...p} />;
}
/** Slides or fades to the next screen when `id` changes. `back` is for returning with a fade; sliding back always counts. */
export function Screens({ id, move, back = move === "back", children }: { id: string; move: Move; back?: boolean; children: React.ReactNode }) {
  const places = useRef<Record<string, number>>({});
  return (
    <Pull id={id} className="min-h-0 flex-1">
      <AnimatePresence initial={false} custom={move}>
        <Pane key={id} id={id} back={back} places={places.current} custom={move} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.26, ease }} className="absolute inset-0 flex flex-col">{children}</Pane>
      </AnimatePresence>
    </Pull>
  );
}

/** A short message at the bottom, such as "Profile updated". */
export function Toast({ text }: { text: string | null }) {
  const t = useT();
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-24 z-50 grid place-items-center lg:bottom-8">
      <AnimatePresence>
        {text && <motion.p key={text} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }} className="mx-4 text-balance rounded-3xl bg-ink px-4 py-2.5 text-center text-[15px] font-semibold text-surface">{t(text)}</motion.p>}
      </AnimatePresence>
    </div>
  );
}

/** Who is logged in, at the bottom of the side menu. Opens their profile. */
export function Me({ user, href, onClick }: { user: Person; href?: string; onClick: (e: React.MouseEvent) => void }) {
  const look = "flex w-full items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-page";
  const inside = <><Avatar user={user} className="size-10" /><span className="min-w-0"><span className="block truncate font-semibold">{user.name}</span><span className="block truncate text-sm text-mute">{user.email}</span></span></>;
  return href ? <Link href={href} onClick={onClick} className={look}>{inside}</Link> : <button type="button" onClick={onClick} className={look}>{inside}</button>;
}
