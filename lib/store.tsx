"use client";
import { unstable_rethrow, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Result } from "@/app/home/actions";
import type { Booking, CustomerData, Size } from "./data";

export type Tab = "home" | "bookings" | "notices" | "profile";
export type Route =
  | { name: Tab }
  | { name: "service"; id: string }
  | { name: "book"; id: string; addons?: string[] }
  | { name: "success"; bookingId: string }
  | { name: "status"; bookingId: string };
/** forward/back slide sideways, fade is for tabs and photo expansion. */
export type Move = "forward" | "back" | "fade";
export type AppUser = { name: string; email: string };

/** Saved data comes from the server as props. Only navigation and choices live here. */
function useAppState(user: AppUser, data: CustomerData) {
  const router = useRouter();
  const [stack, setStack] = useState<Route[]>([{ name: "home" }]);
  const [move, setMove] = useState<Move>("fade");
  const [unitId, setUnitId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback((r: Route, m: Move = "forward") => { setMove(m); setStack((s) => [...s, r]); }, []);
  const reset = useCallback((r: Route, m: Move = "fade") => { setMove(m); setStack([r]); }, []);
  const back = useCallback((m: Move = "back") => { setMove(m); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)); }, []);
  const say = useCallback((t: string) => { clearTimeout(timer.current); setToast(t); timer.current = setTimeout(() => setToast(null), 3000); }, []);
  /** Runs a server action and shows its error, if any. */
  const run = useCallback(async (action: () => Promise<Result>, done?: string): Promise<Result> => {
    let r: Result;
    try { r = await action(); } catch (e) { unstable_rethrow(e); r = { ok: false, error: "That didn’t save. Check your connection and try again." }; }
    if (!r.ok) say(r.error); else if (done) say(done);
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
  return useMemo(() => ({ user, ...data, route, depth: stack.length, move, go, reset, back, unit, size, setUnitId, toast, say, run, rebook }),
    [user, data, route, stack.length, move, go, reset, back, unit, size, toast, say, run, rebook]);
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
