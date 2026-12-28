"use client";
import { SignOut } from "@phosphor-icons/react";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { signOut } from "@/app/auth/actions";
import { pauseAlerts } from "@/lib/alerts";
import { useT } from "@/lib/i18n";
import { Ask } from "./ui";

/** A log out button that asks first. Children are what the button shows; without text, it needs a `label`. */
export function LogOut({ className, label, children }: { className: string; label?: string; children: React.ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false), [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" aria-label={label} onClick={() => { setError(""); setOpen(true); }} className={className}>{children}</button>
      <Ask open={open} I={SignOut} title={t("Log out of Linis?")} text={t("You’ll need to log in again to come back.")} no={t("Stay")} yes={t(busy ? "Logging out…" : "Log out")} busy={busy} error={error} onNo={() => setOpen(false)}
        onYes={() => start(async () => { try { await pauseAlerts(); await signOut(); } catch (e) { unstable_rethrow(e); setError(t("We couldn’t log you out. Check your connection and try again.")); } })} />
    </>
  );
}
