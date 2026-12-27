"use client";
import { Bell, CalendarCheck, House, UserCircle } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import type { CustomerData } from "@/lib/data";
import { type AppUser, type Move, type Route, Store, type Tab, useApp } from "@/lib/store";
import { Book, Success } from "./book";
import { Bookings, StatusScreen } from "./bookings";
import { Home, ServiceDetails } from "./home";
import { Notices, Profile } from "./account";
import { floatingBar, floatingItem } from "@/lib/styles";
import { ease } from "./ui";

const TABS: { id: Tab; label: string; Icon: typeof House }[] = [
  { id: "home", label: "Home", Icon: House }, { id: "bookings", label: "Bookings", Icon: CalendarCheck },
  { id: "notices", label: "Notifications", Icon: Bell }, { id: "profile", label: "Profile", Icon: UserCircle },
];

const variants = {
  enter: (m: Move) => (m === "fade" ? { opacity: 0, x: 0 } : { opacity: 0, x: m === "forward" ? 60 : -60 }),
  center: { opacity: 1, x: 0 },
  exit: (m: Move) => (m === "fade" ? { opacity: 0, x: 0 } : { opacity: 0, x: m === "forward" ? -60 : 60 }),
};

function Screen({ r }: { r: Route }) {
  switch (r.name) {
    case "home": return <Home />;
    case "bookings": return <Bookings />;
    case "notices": return <Notices />;
    case "profile": return <Profile />;
    case "service": return <ServiceDetails id={r.id} />;
    case "book": return <Book id={r.id} addons={r.addons} />;
    case "success": return <Success bookingId={r.bookingId} />;
    case "status": return <StatusScreen bookingId={r.bookingId} />;
  }
}

function Shell() {
  const { route, depth, move, reset, notices, toast } = useApp();
  const tab = TABS.some((t) => t.id === route.name);
  const unread = notices.some((n) => n.unread);
  return (
    <div className="stage">
      <div className="phone flex flex-col">
        <div className="relative min-h-0 flex-1">
          <AnimatePresence initial={false} custom={move}>
            <motion.main key={`${depth}-${route.name}`} custom={move} variants={variants} initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.26, ease }} className="absolute inset-0 flex flex-col">
              <Screen r={route} />
            </motion.main>
          </AnimatePresence>
        </div>
        <AnimatePresence initial={false}>{tab && (
          <motion.nav key="bar" aria-label="Main" initial={{ y: 96, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 96, opacity: 0 }} transition={{ duration: 0.26, ease }} className={`absolute ${floatingBar}`}>
            {TABS.map(({ id, label, Icon }) => {
              const on = route.name === id;
              return (
                <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => !on && reset({ name: id })}
                  className={`${floatingItem} ${on ? "" : "text-[#3f4d48]"}`}>
                  {on && <motion.span layoutId="tab" transition={{ duration: 0.25, ease }} className="absolute inset-0 rounded-full bg-sun" />}
                  <span className="relative grid h-7 w-12 place-items-center">
                    <Icon size={22} weight={on ? "fill" : "regular"} className="relative" />
                    {id === "notices" && unread && <span className="absolute right-2 top-0.5 size-2.5 rounded-full border-2 border-white bg-rust" />}
                  </span>
                  <span className="relative">{label}</span>
                </button>
              );
            })}
          </motion.nav>
        )}</AnimatePresence>
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-24 z-50 grid place-items-center">
          <AnimatePresence>
            {toast && <motion.p key={toast} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}
              className="rounded-full bg-ink px-4 py-2.5 text-[15px] font-semibold text-white">{toast}</motion.p>}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

const noop = () => () => {};
export function App({ user, data }: { user: AppUser; data: CustomerData }) {
  // "5 min ago" and the date list depend on the clock, so render only in the browser.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return <div className="stage"><div className="phone" /></div>;
  return <MotionConfig reducedMotion="user"><Store user={user} data={data}><Shell /></Store></MotionConfig>;
}
