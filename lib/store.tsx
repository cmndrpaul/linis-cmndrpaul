"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { type Booking, type Notice, type ServiceId, type Unit, UNITS, seedBookings, seedNotices } from "./data";

export type Tab = "home" | "bookings" | "notices" | "profile";
export type Route =
  | { name: Tab }
  | { name: "service"; id: ServiceId }
  | { name: "book"; id: ServiceId; from?: Booking }
  | { name: "success"; bookingId: string }
  | { name: "status"; bookingId: string };
/** forward/back slide sideways, fade is for tabs and photo expansion. */
export type Move = "forward" | "back" | "fade";

export type AppUser = { name: string; email: string };

function useAppState(user: AppUser) {
  const [stack, setStack] = useState<Route[]>([{ name: "home" }]);
  const [move, setMove] = useState<Move>("fade");
  const [units, setUnits] = useState<Unit[]>(UNITS);
  const [unitId, setUnitId] = useState(UNITS[0].id);
  const [bookings, setBookings] = useState<Booking[]>(seedBookings);
  const [notices, setNotices] = useState<Notice[]>(seedNotices);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback((r: Route, m: Move = "forward") => { setMove(m); setStack((s) => [...s, r]); }, []);
  const reset = useCallback((r: Route, m: Move = "fade") => { setMove(m); setStack([r]); }, []);
  const back = useCallback((m: Move = "back") => { setMove(m); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)); }, []);
  const say = useCallback((t: string) => { clearTimeout(timer.current); setToast(t); timer.current = setTimeout(() => setToast(null), 2400); }, []);
  const patch = useCallback((id: string, p: Partial<Booking>) => setBookings((b) => b.map((x) => (x.id === id ? { ...x, ...p } : x))), []);
  const notify = useCallback((n: Omit<Notice, "id" | "when" | "unread">) =>
    setNotices((l) => [{ ...n, id: crypto.randomUUID(), when: "Just now", unread: true }, ...l]), []);

  return useMemo(() => ({
    user,
    route: stack[stack.length - 1], depth: stack.length, move, go, reset, back,
    units, setUnits, unit: units.find((u) => u.id === unitId) ?? units[0], setUnitId,
    bookings, setBookings, patch, notices, setNotices, notify, toast, say,
  }), [user, stack, move, go, reset, back, units, unitId, bookings, patch, notices, notify, toast, say]);
}

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);
export function Store({ user, children }: { user: AppUser; children: React.ReactNode }) {
  return <Ctx.Provider value={useAppState(user)}>{children}</Ctx.Provider>;
}
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside Store");
  return v;
};
