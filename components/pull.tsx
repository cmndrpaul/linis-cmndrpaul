"use client";
import { Broom, WifiSlash } from "@phosphor-icons/react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useT } from "@/lib/i18n";

/** How far the content has to stretch before it reloads, and where it rests while loading. In pixels. */
const FULL = 84, HOLD = 68;
// The further you pull, the harder it gets, like a rubber band. `unstretch` is the way back.
const stretch = (d: number, h: number) => (1 - 1 / ((d * 0.55) / h + 1)) * h;
const unstretch = (y: number, h: number) => ((1 / (1 - y / h) - 1) * h) / 0.55;

/**
 * Pull down at the top to reload. The content stretches, a ring fills up, and letting go of a full ring loads fresh data.
 * It keeps the open screen and typed text. With a mouse or trackpad, keep scrolling up at the top.
 * Only what is inside the scrolling part moves, so headers above it stay. Inside it, `data-still` keeps a part in place.
 * `id` is the open screen: changing it closes the ring. `page` is for admin pages, where the window scrolls.
 */
export function Pull({ id, page = false, className = "", children }: { id: string; page?: boolean; className?: string; children: React.ReactNode }) {
  const router = useRouter(), t = useT(), box = useRef<HTMLDivElement>(null), y = useMotionValue(0);
  const [state, setState] = useState<"idle" | "busy" | "offline">("idle"), [full, setFull] = useState(false);
  const [pending, start] = useTransition(), began = useRef(0), locked = useRef(false);
  const moving = useRef<HTMLElement | null>(null), top = useMotionValue(0); // what stretches, and where its gap starts
  const ring = useTransform(y, [12, FULL], [0, 1]), show = useTransform(y, [18, 46], [0, 1]), size = useTransform(y, [8, FULL], [0.6, 1]), at = useTransform(() => top.get() + y.get() / 2 - 22);
  useMotionValueEvent(y, "change", (v) => {
    setFull(v >= FULL);
    const el = moving.current;
    if (!el) return;
    if (v) { el.style.setProperty("--pull", `${v}px`); el.dataset.pulled = ""; } else { el.style.removeProperty("--pull"); delete el.dataset.pulled; }
  });

  useEffect(() => {
    const el = box.current!;
    const height = () => (page ? innerHeight : el.clientHeight);
    const settle = () => { animate(y, 0, { type: "spring", stiffness: 380, damping: 38 }); };
    const reload = () => {
      locked.current = true; began.current = Date.now();
      animate(y, HOLD, { type: "spring", stiffness: 380, damping: 38 });
      if (!navigator.onLine) return setState("offline"); // reloading now would replace the app with the browser's error page
      setState("busy"); start(() => router.refresh());
    };
    const atTop = (target: Element) => {
      if (target.closest("input[type=range]")) return false;
      const main = [...el.querySelectorAll("main")].at(-1), part = page ? main : target.closest<HTMLElement>(".overflow-y-auto") ?? main?.querySelector<HTMLElement>(".overflow-y-auto");
      if (!part || !el.contains(part)) return false;
      for (let e: Element | null = target; e && e !== el; e = e.parentElement) if (e.scrollTop > 0) return false;
      if (page ? scrollY > 0 : part.scrollTop > 0) return false;
      if (moving.current !== part) { y.jump(0); moving.current = part; }
      const still = [...part.children].filter((c) => c.hasAttribute("data-still")).at(-1);
      top.set((still ? still.getBoundingClientRect().bottom : part.getBoundingClientRect().top) - el.getBoundingClientRect().top);
      return true;
    };

    let from: { x: number; y: number } | null = null, pulling = false, base = 0;
    const down = (e: TouchEvent) => { pulling = false; from = !locked.current && e.touches.length === 1 && atTop(e.target as Element) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; };
    const drag = (e: TouchEvent) => {
      if (!from) return;
      const dx = e.touches[0].clientX - from.x, dy = e.touches[0].clientY - from.y;
      if (!pulling) {
        if (dy <= 3 && Math.abs(dx) <= 3 && dy > -3) return;
        // Going up, sideways, or already scrolling: leave it to the browser.
        if (dy <= 0 || Math.abs(dx) > dy || !e.cancelable) { from = null; return; }
        pulling = true; y.stop(); base = unstretch(Math.max(0, y.get()), height());
        document.querySelectorAll("[data-press]").forEach((b) => b.removeAttribute("data-press"));
      }
      if (e.cancelable) e.preventDefault();
      y.set(stretch(Math.max(0, base + dy), height()));
    };
    const up = (e: TouchEvent) => { if (pulling) { if (e.type === "touchend" && y.get() >= FULL) reload(); else settle(); } from = null; pulling = false; };

    // A wheel has no "let go", so a full ring reloads at once. Scrolling up to the top never counts: it has to start there.
    let last = 0, on = false, sum = 0, idle: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      const now = Date.now(), fresh = now - last > 260;
      last = now;
      if (e.ctrlKey || locked.current || pulling) { on = false; return; }
      if (fresh) { on = atTop(e.target as Element); sum = 0; }
      if (e.deltaY >= 0 || Math.abs(e.deltaX) > -e.deltaY) { if (on && sum) settle(); on = false; return; }
      if (!on) return;
      sum += Math.min(-e.deltaY * (e.deltaMode ? 33 : 1), 100) * 0.42;
      clearTimeout(idle);
      const to = stretch(sum, height());
      if (to >= FULL) { on = false; reload(); return; }
      animate(y, to, { duration: 0.14, ease: "easeOut" });
      idle = setTimeout(settle, 260);
    };
    el.addEventListener("touchstart", down, { passive: true }); el.addEventListener("touchmove", drag, { passive: false });
    el.addEventListener("touchend", up); el.addEventListener("touchcancel", up); el.addEventListener("wheel", wheel, { passive: true });
    return () => {
      clearTimeout(idle);
      el.removeEventListener("touchstart", down); el.removeEventListener("touchmove", drag);
      el.removeEventListener("touchend", up); el.removeEventListener("touchcancel", up); el.removeEventListener("wheel", wheel);
    };
  }, [page, router, y, top]);

  // Another screen opened while the ring was out.
  useEffect(() => { locked.current = false; setState("idle"); y.jump(0); moving.current = null; }, [id, y]);

  // Closes when the new data is here. A quick answer still shows for a moment, and a stuck one gives up after 12 seconds.
  useEffect(() => {
    if (state === "idle") return;
    const wait = state === "offline" ? 1600 : pending ? 12000 : Math.max(0, 700 - (Date.now() - began.current));
    const timer = setTimeout(() => { locked.current = false; setState("idle"); animate(y, 0, { type: "spring", stiffness: 300, damping: 34 }); }, wait);
    return () => clearTimeout(timer);
  }, [state, pending, y]);

  const busy = state === "busy", offline = state === "offline";
  return (
    <div ref={box} data-pull className={`relative ${className}`}>
      <motion.div aria-hidden style={{ y: at, opacity: show, scale: size, x: "-50%" }} className={`pointer-events-none absolute left-1/2 top-0 z-20 grid size-11 place-items-center rounded-full shadow-[0_6px_18px_-6px_rgb(23_33_30/.35)] transition-colors duration-200 ${offline ? "bg-bad text-rust" : full || busy ? "bg-sun" : "bg-surface text-leaf"}`}>
        {!offline && <svg viewBox="0 0 44 44" className={`absolute inset-0 -rotate-90 ${busy ? "motion-safe:animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <circle cx="22" cy="22" r="18.5" strokeOpacity=".15" />
          {busy ? <circle cx="22" cy="22" r="18.5" pathLength="1" strokeDasharray=".28 1" /> : <motion.circle cx="22" cy="22" r="18.5" style={{ pathLength: ring }} />}
        </svg>}
        {offline ? <WifiSlash size={20} weight="bold" /> : <motion.span animate={busy ? { rotate: [-14, 14, -14] } : { rotate: 0 }} transition={busy ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}><Broom size={19} weight="fill" /></motion.span>}
      </motion.div>
      <span role="status" className="sr-only">{busy ? t("Refreshing…") : offline ? t("You’re offline. Check your connection.") : ""}</span>
      {children}
    </div>
  );
}
