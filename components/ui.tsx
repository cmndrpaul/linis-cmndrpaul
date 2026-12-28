"use client";
import { ArrowLeft, Broom, Couch, Fan, Hammer, HardHat, type Icon, Package, PaintRoller, PipeWrench, Screwdriver, Sparkle, Toolbox, X } from "@phosphor-icons/react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useBack } from "@/lib/back";
import { PHOTOS, type Person, type Status, initials, peso } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { innerTitle, pageTitle } from "@/lib/styles";

export const ease = [0.22, 1, 0.36, 1] as const;
const ICONS: Record<string, Icon> = { regular: Broom, deep: Sparkle, move: Package, reno: HardHat, plumbing: PipeWrench, aircon: Fan, handyman: Hammer, assembly: Screwdriver, sofa: Couch, paint: PaintRoller };
/** Services added by the admin get a broom or a toolbox, depending on their name. */
export const serviceIcon = (id: string, name = "") => ICONS[id] ?? (/clean|wash|linis/i.test(name) ? Broom : Toolbox);

export function Press({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <motion.button type="button" className={className} {...p} />;
}
export function Primary({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <Press className={`h-12 w-full rounded-full bg-sun text-center text-base font-bold transition-opacity disabled:opacity-45 ${className}`} {...p} />;
}
export function Quiet({ className = "", ...p }: React.ComponentProps<typeof motion.button>) {
  return <Press className={`h-11 rounded-full border border-line bg-surface px-4 text-center text-[15px] font-semibold ${className}`} {...p} />;
}

/** `src` is the photo the admin uploaded, if any. `name` describes it for screen readers. Without `big`, it loads a smaller file. `later` lets photos further down wait for the ones on screen. */
export function Photo({ id, src, name, className = "", shared = false, big = false, later = false }: { id: string; src?: string | null; name?: string; className?: string; shared?: boolean; big?: boolean; later?: boolean }) {
  const own = PHOTOS[id], small = src ? (src.startsWith("blob:") ? src : `${src}?w=640`) : own && `/photos/${own.file}-640.webp`, url = big ? src ?? (own && `/photos/${own.file}.webp`) : small;
  const [broken, setBroken] = useState<string | null>(null);
  const I = serviceIcon(id, name), fail = () => setBroken(url);
  return (
    <motion.div layoutId={shared ? `photo-${id}` : undefined} transition={{ duration: 0.3, ease }} className={`relative overflow-hidden bg-mint ${className}`}>
      {!url || broken === url ? <I size={36} className="absolute inset-0 m-auto text-leaf" aria-hidden /> : (
        // The small file is usually here already, so it shows while the big one loads.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} fetchPriority={later ? "low" : undefined} style={big && small ? { backgroundImage: `url("${small}")` } : undefined} alt={src ? name ?? "" : own.alt} onError={fail} ref={(el) => { if (el?.complete && !el.naturalWidth) fail(); }} className="absolute inset-0 size-full bg-cover bg-center object-cover" />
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

/** The sliding part of an on/off setting. The button around it needs role="switch". */
export function Knob({ on, big = false }: { on: boolean; big?: boolean }) {
  return <span aria-hidden className={`block shrink-0 rounded-full transition-colors duration-200 ${big ? "h-8 w-14 p-1" : "h-7 w-12 p-0.5"} ${on ? "bg-sun" : "bg-off"}`}><span className={`block size-6 rounded-full transition-transform duration-200 ${on ? `${big ? "translate-x-6" : "translate-x-5"} bg-night` : "bg-surface"}`} /></span>;
}

/** Profile picture, or initials when there isn't one. Set the size with className. `tone` colours the initials. */
export function Avatar({ user, tone = "bg-sun text-night", className = "" }: { user: Pick<Person, "name" | "avatar">; tone?: string; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const show = user.avatar && user.avatar !== broken;
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full font-bold ${tone} ${className}`}>{initials(user.name)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {show && <img src={user.avatar!} alt="" onError={() => setBroken(user.avatar)} className="absolute inset-0 size-full object-cover" />}
    </span>
  );
}

/** `wide` lines it up with screens that use sm:wide. `sub` is a small line under the title. */
export function TopBar({ title, sub, onBack, right, wide = false }: { title: string; sub?: React.ReactNode; onBack?: () => void; right?: React.ReactNode; wide?: boolean }) {
  const t = useT();
  return (
    <header className={`flex shrink-0 items-center gap-2 px-3 ${wide ? "sm:wide" : "sm:slim"} ${onBack ? "pb-2 pt-5 lg:pt-8" : "min-h-11 pb-3 pt-6 lg:pt-8"}`}>
      {onBack && <Press onClick={onBack} aria-label={t("Go back")} className="grid size-11 place-items-center rounded-full bg-surface/70"><ArrowLeft size={20} weight="bold" /></Press>}
      <div className={`min-w-0 flex-1 ${onBack ? "" : "pl-1 sm:pl-0"}`}><h1 className={`truncate ${onBack ? innerTitle : pageTitle}`}>{title}</h1>{sub && <p className="num text-sm text-mute max-[359px]:text-[13px]">{sub}</p>}</div>
      {right}
    </header>
  );
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [open, onClose]);
}

/**
 * A card in the middle of the screen. It opens with a soft rise and closes with only a quick fade.
 * Tapping outside doesn't close it, so typed text isn't lost by accident. `easy` allows that, for questions with nothing to type.
 */
export function Popup({ open, onClose, title, easy = false, children }: { open: boolean; onClose: () => void; title: string; easy?: boolean; children: React.ReactNode }) {
  useEscape(open, onClose);
  useBack(open ? 1 : 0, onClose);
  // Inside the customer and cleaner screens. The admin pages have no frame, so there it covers the window.
  const card = typeof document === "undefined" ? null : document.querySelector("[data-frame]");
  const frame = card ?? (typeof document === "undefined" ? null : document.body);
  return frame && createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className={`${card ? "absolute" : "fixed"} inset-0 z-40 grid grid-cols-1 place-items-center bg-black/50 p-3`} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
          onClick={easy ? (e) => { if (e.target === e.currentTarget) onClose(); } : undefined}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.36, ease }}
            className="flex max-h-full min-h-0 w-full max-w-md flex-col overflow-hidden rounded-3xl bg-surface">{children}</motion.div>
        </motion.div>
      )}
    </AnimatePresence>, frame);
}

export function Problem({ children }: { children?: React.ReactNode }) {
  return <div aria-live="polite">{children && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="rounded-xl bg-bad px-3 py-2 text-[15px] font-semibold text-rust">{children}</motion.p>}</div>;
}

/** A yes-or-no question in the middle of the screen, for things that are easy to tap by mistake. `good` is for happy answers, not for removing something. */
export function Ask({ open, I, good = false, title, detail, text, no, yes, busy, error, onNo, onYes }: { open: boolean; I: Icon; good?: boolean; title: string; detail?: string; text: string; no: string; yes: string; busy: boolean; error?: string; onNo: () => void; onYes: () => void }) {
  return (
    <Popup open={open} onClose={onNo} title={title} easy>
      <div className="noscroll grid grid-cols-1 justify-items-center overflow-y-auto p-4 text-center">
        <span aria-hidden className={`mb-3 mt-1 grid size-14 place-items-center rounded-full ${good ? "bg-mint text-leaf" : "bg-bad text-rust"}`}><I size={27} weight="fill" /></span>
        <h2 className="text-lg font-bold">{title}</h2>
        {detail && <p className="mt-1 max-w-full font-semibold [overflow-wrap:anywhere]">{detail}</p>}
        <p className="mt-1 text-balance text-[15px] text-mute">{text}</p>
        {error && <div className="mt-3 w-full"><Problem>{error}</Problem></div>}
        <div className="mt-4 grid w-full grid-cols-2 gap-2">
          <Quiet autoFocus disabled={busy} className="h-12" onClick={onNo}>{no}</Quiet>
          <Press disabled={busy} className={`h-12 rounded-full text-center font-bold disabled:opacity-60 ${good ? "bg-sun text-night" : "bg-rust text-surface"}`} onClick={onYes}>{yes}</Press>
        </div>
      </div>
    </Popup>
  );
}

/** `right` takes the place of the close button. Only use it when the sheet has another way to close it.
 * `keep` is for long forms: only the close button closes it, so a stray tap or swipe can't lose what was typed. */
export function Sheet({ open, onClose, title, right, keep = false, children }: { open: boolean; onClose: () => void; title: string; keep?: boolean; right?: React.ReactNode; children: React.ReactNode }) {
  const t = useT();
  useEscape(open && !keep, onClose);
  useBack(open ? 1 : 0, onClose);
  // Drawn on the frame itself, so it covers the floating bar.
  // The admin pages have no frame, so there it covers the window.
  const card = typeof document === "undefined" ? null : document.querySelector("[data-frame]");
  const frame = card ?? (typeof document === "undefined" ? null : document.body);
  return frame && createPortal(
    <AnimatePresence>
      {open && (
        <div className={`${card ? "absolute" : "fixed"} inset-0 z-40 flex items-end justify-center lg:items-center lg:p-6`}>
          <motion.div className="absolute inset-0 bg-black/50" onClick={keep ? undefined : onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <motion.div role="dialog" aria-modal="true" aria-label={title} drag={keep ? false : "y"} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 500) onClose(); }}
            initial={{ y: "100%", opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }} transition={{ duration: 0.28, ease }}
            className="noscroll relative max-h-[88%] w-full max-w-lg overflow-y-auto rounded-t-3xl lg:rounded-3xl bg-surface p-4 pt-2">
            <div className="mx-auto mb-1 h-1 w-9 rounded-full bg-line lg:hidden" hidden={keep} />
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">{title}</h2>
              {right === undefined ? <Press autoFocus onClick={onClose} aria-label={t("Close")} className="-mr-2 grid size-11 place-items-center"><X size={20} weight="bold" /></Press> : <div className="flex h-11 items-center">{right}</div>}
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>, frame);
}

const BADGE: Record<Status, [string, string]> = {
  requested: ["Request sent", "bg-wait text-waiting"], confirmed: ["Confirmed", "bg-sky text-info"], on_the_way: ["On the way", "bg-wait text-waiting"],
  cleaning: ["In progress", "bg-wait text-waiting"], done: ["Done", "bg-mint text-leaf"], cancelled: ["Cancelled", "bg-bad text-rust"],
};
export function Badge({ status }: { status: Status }) {
  const [label, c] = BADGE[status], t = useT();
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${c}`}>{t(label)}</span>;
}

export function Field({ label, ...p }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-sm font-semibold">{label}
      <input {...p} className="mt-1 block h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3 font-medium placeholder:text-hint read-only:bg-idle read-only:text-mute" />
    </label>
  );
}
export function Chip({ on, className = "", ...p }: { on: boolean } & React.ComponentProps<typeof motion.button>) {
  return <Press aria-pressed={on} className={`rounded-xl border text-center font-semibold transition-colors duration-200 ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface"} ${className}`} {...p} />;
}
