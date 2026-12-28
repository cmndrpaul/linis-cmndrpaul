"use client";
import { Bell, CalendarCheck, House, UserCircle } from "@phosphor-icons/react";
import { MotionConfig } from "motion/react";
import { useSyncExternalStore } from "react";
import type { AppUser, CustomerData } from "@/lib/data";
import { LangProvider, useT } from "@/lib/i18n";
import { type Route, Store, type Tab, useApp } from "@/lib/store";
import { Book, Success } from "./book";
import { Bookings, StatusScreen } from "./bookings";
import { Home, ServiceDetails } from "./home";
import { About, Privacy } from "./about";
import { Alerts, Notices, Profile } from "./account";
import { Security } from "./profile";
import { AppSkeleton } from "./skeleton";
import { AlertsPrompt } from "./alerts";
import { Frame, Me, Screens, Toast } from "./frame";

const TABS: { id: Tab; label: string; Icon: typeof House }[] = [
  { id: "home", label: "Home", Icon: House }, { id: "bookings", label: "Bookings", Icon: CalendarCheck },
  { id: "notices", label: "Notifications", Icon: Bell }, { id: "profile", label: "Profile", Icon: UserCircle },
];

function Screen({ r }: { r: Route }) {
  const { back, say } = useApp(), up = () => back();
  switch (r.name) {
    case "home": return <Home />;
    case "bookings": return <Bookings />;
    case "notices": return <Notices />;
    case "profile": return <Profile />;
    case "security": return <Security back={up} say={say} />;
    case "alerts": return <Alerts />;
    case "privacy": return <Privacy back={up} />;
    case "about": return <About back={up} />;
    case "service": return <ServiceDetails id={r.id} />;
    case "book": return <Book id={r.id} addons={r.addons} />;
    case "success": return <Success bookingId={r.bookingId} />;
    case "status": return <StatusScreen bookingId={r.bookingId} />;
  }
}

function Shell() {
  const { route, root, depth, move, returning, reset, notices, toast, user } = useApp(), t = useT();
  const tab = TABS.some((x) => x.id === route.name);
  const unread = notices.some((n) => n.unread);
  const tabs = TABS.map((x) => ({ ...x, label: t(x.label), mark: x.id === "notices" && unread ? <span role="img" aria-label={t("Unread")} className="size-2.5 rounded-full border-2 border-surface bg-rust box-content" /> : undefined }));
  return (
    <Frame tabs={tabs} at={root as Tab} onTab={(id) => { if (route.name !== id) reset({ name: id }); }} bar={tab} name={t("Main")} person={<Me user={user} onClick={() => reset({ name: "profile" })} />} logout={t("Log out")}>
      <Screens id={`${depth}-${route.name}`} move={move} back={returning}><Screen r={route} /></Screens>
      <Toast text={toast} />
      <AlertsPrompt user={user.id} who="customer" />
    </Frame>
  );
}

const noop = () => () => {};
export function App({ user, data }: { user: AppUser; data: CustomerData }) {
  // "5 min ago" and the date list depend on the clock, so render only in the browser.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return <AppSkeleton />;
  return <MotionConfig reducedMotion="user"><LangProvider><Store user={user} data={data}><Shell /></Store></LangProvider></MotionConfig>;
}
