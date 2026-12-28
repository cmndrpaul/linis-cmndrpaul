"use client";
import { CaretDown, Plus } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { unstable_rethrow } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { setVisible } from "@/app/admin/menu-actions";
import type { FormResult } from "@/lib/guard";
import { Press, Problem, Quiet, ease } from "./ui";

// Shared by the admin's Cleaners, Services and Buildings pages: rows that open to a form, and the forms themselves.
type Action = (prev: FormResult, f: FormData) => Promise<FormResult>;
/** Runs an admin action and turns a lost connection into a message. Returns what went wrong, or an empty string. */
export async function run(action: Action, f: FormData) {
  try { return (await action(null, f))?.error ?? ""; } catch (e) { unstable_rethrow(e); return "That didn’t save. Please try again."; }
}
export const fieldLabel = "block text-sm font-semibold";
const main = "h-12 w-full rounded-full bg-sun text-center font-bold text-night disabled:bg-idle disabled:text-mute";

export const Hidden = () => <span className="shrink-0 rounded-full bg-bad px-2.5 py-0.5 text-[13px] font-semibold text-rust">Hidden</span>;

/** A row that opens and closes. What's inside stays in place while closed, so typed text isn't lost when another row is opened. */
export function Fold({ id, open, onToggle, className = "", head, children }: { id: string; open: boolean; onToggle: () => void; className?: string; head: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={`edit-${id}`} onClick={onToggle} className={`flex w-full items-center gap-3 rounded-2xl ${className}`}>
        {head}<CaretDown size={18} weight="bold" className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {/* relative: without it, hidden switches inside a closed row still make the page longer. */}
      <motion.div id={`edit-${id}`} inert={!open} initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} transition={{ duration: 0.28, ease }} className="relative overflow-hidden">{children}</motion.div>
    </>
  );
}

/** Changes something that exists, with Hide and Save. `version` changes when the saved data does, so the fields show it. */
export function EditForm({ kind, id, name, on, action, version, note, className = "", children }: {
  kind: "service" | "extra" | "building"; id: string; name: string; on: boolean; action: Action; version: string; note?: string; className?: string; children: React.ReactNode;
}) {
  const [busy, start] = useTransition(), [hiding, startHide] = useTransition();
  const [dirty, setDirty] = useState(false), [saved, setSaved] = useState(false), [error, setError] = useState("");
  const toggle = () => startHide(async () => { const f = new FormData(); f.set("kind", kind); f.set("id", id); f.set("on", on ? "no" : "yes"); setError(await run(setVisible, f)); });
  return (
    <form aria-label={name} className={`grid grid-cols-1 gap-3 ${className}`} onChange={() => { setDirty(true); setSaved(false); setError(""); }}
      onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); start(async () => { const problem = await run(action, f); setError(problem); if (!problem) { setDirty(false); setSaved(true); } }); }}>
      <input type="hidden" name="id" value={id} />
      <div key={version} className="contents">{children}</div>
      {error && <Problem>{error}</Problem>}
      <div className="grid grid-cols-2 gap-2 md:max-w-sm"><Quiet type="button" disabled={hiding} aria-label={`${on ? "Hide" : "Show"} ${name}`} className="h-12!" onClick={toggle}>{hiding ? "Saving…" : on ? "Hide" : "Show"}</Quiet>
        <Press type="submit" disabled={busy || !dirty} aria-label={`Save ${name}`} className={main}>{busy ? "Saving…" : saved ? "Saved" : "Save"}</Press></div>
      {note && <p className="text-sm text-mute">{note}</p>}
    </form>
  );
}

/** Floats over a list: above the bottom bar on phones and tablets, in the corner on desktop. The empty space beside it lets taps through. Give the list pb-16. */
const noop = () => () => {};
export function FloatingAdd({ label, onClick }: { label: string; onClick: () => void }) {
  // Drawn on the page itself, so it stays in place while the list is pulled down to reload.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  return ready && createPortal(
  <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+80px)] z-10 mx-auto flex max-w-6xl justify-end px-3 sm:px-4 lg:bottom-6 lg:left-60 lg:mx-0 lg:px-6">
    <Press aria-haspopup="dialog" onClick={onClick} className="pointer-events-auto flex h-12 items-center gap-2 rounded-full bg-ink pl-4 pr-5 font-bold text-surface shadow-lg shadow-black/20"><Plus size={17} weight="bold" />{label}</Press></div>, document.body);
}

/** Adds something new. The button waits until every required field is filled in. */
export function AddForm({ label, action, onDone, children }: { label: string; action: Action; onDone: () => void; children: React.ReactNode }) {
  const [busy, start] = useTransition(), [ready, setReady] = useState(false), [error, setError] = useState("");
  return (
    <form aria-label={label} className="grid grid-cols-1 gap-3" onChange={(e) => { setReady(e.currentTarget.checkValidity()); setError(""); }}
      onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); start(async () => { const problem = await run(action, f); if (problem) setError(problem); else onDone(); }); }}>
      {children}
      {error && <Problem>{error}</Problem>}
      <Press type="submit" disabled={busy || !ready} className={`${main} mt-1`}>{busy ? "Adding…" : "Add"}</Press>
    </form>
  );
}
