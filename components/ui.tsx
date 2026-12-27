"use client";
import { ArrowLeft, Broom, HardHat, type Icon, Package, Sparkle, X } from "@phosphor-icons/react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PHOTOS, type Status, peso } from "@/lib/data";
import { innerTitle, pageTitle } from "@/lib/styles";

export const ease = [0.22, 1, 0.36, 1] as const;
const ICONS: Record<string, Icon> = { regular: Broom, deep: Sparkle, move: Package, reno: HardHat };
export const serviceIcon = (id: string) => ICONS[id] ?? Broom;

export function Press({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <motion.button type="button" whileTap={{ scale: 0.97 }} transition={{ duration: 0.15 }} className={className} {...p} />;
}
export function Primary({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <Press className={`h-12 w-full rounded-full bg-sun text-center text-base font-bold transition-opacity disabled:opacity-45 ${className}`} {...p} />;
}
export function Quiet({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <Press className={`h-11 rounded-full border border-line bg-white px-4 text-center text-[15px] font-semibold ${className}`} {...p} />;
}

export function Photo({ id, className = "", shared = false }: { id: string; className?: string; shared?: boolean }) {
  const photo = PHOTOS[id];
  const [failed, setFailed] = useState(!photo);
  const I = serviceIcon(id);
  return (
    <motion.div layoutId={shared ? `photo-${id}` : undefined} transition={{ duration: 0.3, ease }} className={`relative overflow-hidden bg-mint ${className}`}>
      {failed ? <I size={36} className="absolute inset-0 m-auto text-leaf" aria-hidden /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/photos/${photo.file}`} alt={photo.alt} onError={() => setFailed(true)} ref={(el) => { if (el?.complete && !el.naturalWidth) setFailed(true); }} className="absolute inset-0 size-full object-cover" />
      )}
    </motion.div>
  );
}

/** Counts from the previous price to the new one. */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => peso(v));
  useEffect(() => { const c = animate(mv, value, { duration: reduce ? 0 : 0.3, ease: "easeOut" }); return () => c.stop(); }, [mv, value, reduce]);
  return <motion.span className={`num ${className}`}>{text}</motion.span>;
}

export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  return (
    <header className={`flex shrink-0 items-center gap-2 px-3 ${onBack ? "h-14" : "h-16"}`}>
      {onBack && <Press onClick={onBack} aria-label="Go back" className="grid size-11 place-items-center rounded-full bg-white/70"><ArrowLeft size={20} weight="bold" /></Press>}
      <h1 className={`flex-1 truncate ${onBack ? innerTitle : `pl-1 ${pageTitle}`}`}>{title}</h1>
      {right}
    </header>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [open, onClose]);
  // Drawn on the phone frame itself, so it covers the floating bar.
  const frame = typeof document === "undefined" ? null : document.querySelector(".phone");
  return frame && createPortal(
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-40">
          <motion.div className="absolute inset-0 bg-ink/45" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <motion.div role="dialog" aria-modal="true" aria-label={title} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 500) onClose(); }}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.28, ease }}
            className="absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-3xl bg-white p-4 pt-2">
            <div className="mx-auto mb-1 h-1 w-9 rounded-full bg-line" />
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">{title}</h2>
              <Press autoFocus onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center"><X size={20} weight="bold" /></Press>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>, frame);
}

const BADGE: Record<Status, [string, string]> = {
  requested: ["Request sent", "bg-[#fdf0b3] text-[#6b5200]"], confirmed: ["Confirmed", "bg-sky text-[#1c557f]"], on_the_way: ["On the way", "bg-[#fdf0b3] text-[#6b5200]"],
  cleaning: ["Cleaning", "bg-[#fdf0b3] text-[#6b5200]"], done: ["Done", "bg-mint text-leaf"], cancelled: ["Cancelled", "bg-[#fbe3dc] text-rust"],
};
export function Badge({ status }: { status: Status }) {
  const [t, c] = BADGE[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${c}`}>{t}</span>;
}

export function Field({ label, ...p }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-sm font-semibold">{label}
      <input {...p} className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 font-medium placeholder:text-[#7b8a85]" />
    </label>
  );
}
export function Chip({ on, className = "", ...p }: { on: boolean } & React.ComponentProps<typeof motion.button>) {
  return <Press aria-pressed={on} className={`rounded-xl border text-center font-semibold transition-colors duration-200 ${on ? "border-ink bg-ink text-white" : "border-line bg-white"} ${className}`} {...p} />;
}
