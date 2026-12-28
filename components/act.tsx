"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import type { FormResult } from "@/lib/guard";
import { useT } from "@/lib/i18n";

type Action = (prev: FormResult, f: FormData) => Promise<FormResult>;
/** A small form with one button, hidden values and its own error line. `sure` asks for a second tap. */
export function Act({ action, values = {}, label, busy = "Saving…", sure, name, className = "", children }: {
  action: Action; values?: Record<string, string>; label: string; busy?: string; sure?: string; name?: string; className?: string; children?: React.ReactNode;
}) {
  const t = useT();
  const [state, run, pending] = useActionState(action, null);
  const [asked, setAsked] = useState(false);
  useEffect(() => { if (!asked) return; const t = setTimeout(() => setAsked(false), 4000); return () => clearTimeout(t); }, [asked]);
  const ask = sure && !asked;
  return (
    <form action={run} className="min-w-0">
      {Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="flex gap-2">{children}
        <button type={ask ? "button" : "submit"} disabled={pending} aria-label={name && !asked ? `${t(label)} ${name}` : undefined}
          onClick={ask ? (e) => { e.preventDefault(); setAsked(true); } : undefined}
          className={`text-center font-semibold disabled:opacity-50 ${className}`}>{t(pending ? busy : (asked && sure) || label)}</button></div>
      <p aria-live="polite" className="text-sm font-semibold text-rust empty:hidden">{state?.error && t(state.error)}</p>
    </form>
  );
}

/** Reloads the page's data now and then while it is on screen. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const go = () => { if (document.visibilityState === "visible") router.refresh(); };
    const t = setInterval(go, seconds * 1000);
    document.addEventListener("visibilitychange", go);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [router, seconds]);
  return null;
}
