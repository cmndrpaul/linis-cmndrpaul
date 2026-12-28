"use client";
import { useState, useTransition } from "react";
import type { FormResult } from "@/lib/guard";
import { useT } from "@/lib/i18n";

/** A form that keeps what was typed when saving fails. `version` changes when the saved data does. `clear` empties it after saving. */
export function Edit({ action, version = "", clear, label = "Save", name, className = "", children }: {
  action: (prev: FormResult, f: FormData) => Promise<FormResult>; version?: string; clear?: boolean; label?: string; name: string; className?: string; children: React.ReactNode;
}) {
  const t = useT();
  const [busy, start] = useTransition();
  const [note, setNote] = useState<{ error?: string; ok?: boolean }>({});
  const [dirty, setDirty] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <div>
      <form aria-label={name} className={className} onChange={() => { setDirty(true); setNote({}); }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            const r = await action(null, f).catch(() => ({ error: "That didn’t save. Please try again." }));
            start(() => { if (r?.error) return setNote({ error: r.error }); setNote({ ok: true }); setDirty(false); if (clear) setRound((n) => n + 1); });
          });
        }}>
        <div key={`${version}-${round}`} className="contents">{children}</div>
        <button disabled={busy || !dirty} aria-label={`${t(label)} ${name}`} className="h-11 w-20 shrink-0 rounded-full bg-sun text-center font-semibold disabled:bg-idle disabled:text-mute">{t(busy ? "Saving…" : note.ok && !dirty ? "Saved" : label)}</button>
      </form>
      <p aria-live="polite" className="text-sm font-semibold text-rust empty:hidden">{note.error && t(note.error)}</p>
    </div>
  );
}
