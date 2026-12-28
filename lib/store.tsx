"use client";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Result } from "@/app/home/actions";
import type { Move } from "@/components/frame";
import { attempt } from "./attempt";
import { useBack } from "./back";
import type { AppUser, Booking, CustomerData, Size } from "./data";

export type Tab = "home" | "bookings" | "notices" | "profile";
export type Route =
  | { name: Tab }
  | { name: "security" | "alerts" | "privacy" | "about" }
  | { name: "service"; id: string }
  | { name: "book"; id: string; addons?: string[] }
  | { name: "success"; bookingId: string }
  | { name: "status"; bookingId: string };
/** Saved data comes from the server as props. Only navigation and choices live here. */
function useAppState(user: AppUser, data: CustomerData) {
  const router = useRouter();
  const [stack, setStack] = useState<Route[]>(() => {
    // An alert opens its own booking: /home?booking=ID
    const id = new URLSearchParams(location.search).get("booking");
    return data.bookings.some((b) => b.id === id) ? [{ name: "bookings" }, { name: "status", bookingId: id! }] : [{ name: "home" }];
  });
  // Before useBack adds to the history, so the booking is not in those addresses.
  useLayoutEffect(() => { if (location.search) history.replaceState(history.state, "", "/home"); }, []);
  const [move, setMove] = useState<Move>("fade");
  const [returning, setReturning] = useState(false);
  // Kept while a booking or service is open, so going back shows the same list.
  const [past, setPast] = useState(false), [q, setQ] = useState("");
  const [unitId, setUnitId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback((r: Route, m: Move = "forward") => { setMove(m); setReturning(false); setStack((s) => [...s, r]); }, []);
  const reset = useCallback((r: Route, m: Move = "fade") => { setMove(m); setReturning(false); setPast(false); setQ(""); setStack([r]); }, []);
  const back = useCallback((m: Move = "back") => { setMove(m); setReturning(true); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)); }, []);
  // From a main page, going back leaves the app. "Request sent" isn't one, so it goes to Home.
  useBack(stack.length - 1 + (stack[0].name === "success" ? 1 : 0), (m) => (stack.length > 1 ? back(m) : reset({ name: "home" })));
  const say = useCallback((t: string) => { clearTimeout(timer.current); setToast(t); timer.current = setTimeout(() => setToast(null), 3000); }, []);
  /** Runs a server action and shows its error, if any. `quiet` is for forms that show the error themselves. */
  const run = useCallback(async (action: () => Promise<Result>, done?: string, quiet = false): Promise<Result> => {
    const r = await attempt(action);
    if (!r.ok) { if (!quiet) say(r.error); } else if (done) say(done);
    return r;
  }, [say]);
  const rebook = useCallback((b: Booking) => { setUnitId(b.unit.id); go({ name: "book", id: b.serviceId, addons: b.addons }); }, [go]);

  // Pick up changes made by the team: when the tab is opened again, and every 15 seconds on a live booking.
  const route = stack[stack.length - 1];
  const live = route.name === "status" && data.bookings.some((b) => b.id === route.bookingId && b.status !== "done" && b.status !== "cancelled");
  useEffect(() => {
    const fresh = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", fresh);
    const t = live ? setInterval(fresh, 15000) : undefined;
    return () => { document.removeEventListener("visibilitychange", fresh); clearInterval(t); };
  }, [live, router]);

  const unit = data.units.find((u) => u.id === unitId) ?? data.units[0] ?? null;
  const size: Size = unit?.size ?? "Studio";
  return useMemo(() => ({ user, ...data, route, root: stack[0].name, depth: stack.length, move, returning, past, setPast, q, setQ, go, reset, back, unit, size, setUnitId, toast, say, run, rebook }),
    [user, data, route, stack, move, returning, past, q, go, reset, back, unit, size, toast, say, run, rebook]);
}

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);
export function Store({ user, data, children }: { user: AppUser; data: CustomerData; children: React.ReactNode }) {
  return <Ctx.Provider value={useAppState(user, data)}>{children}</Ctx.Provider>;
}
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside Store");
  return v;
};
