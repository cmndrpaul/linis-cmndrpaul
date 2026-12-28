"use client";
import { Bell, DeviceMobile, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { notNow, turnOff, turnOn, useAlertState, useAlertSync } from "@/lib/alerts";
import { useLang } from "@/lib/i18n";
import { Art } from "./empty";
import { Knob, Popup, Press, Primary, Problem, TopBar } from "./ui";

const ASK = {
  customer: { title: "Know when your cleaner is coming", text: "Get an alert when you have a cleaner, when they’re on the way and when they’re done.", note: "You can change this any time in Notification settings." },
  cleaner: { title: "Don’t miss a new job", text: "Get an alert when there’s a new job you can take, or when yours is moved or cancelled.", note: "You can change this any time in your Profile." },
};

/** Asks once per person on each device, after their first login there. The browser only asks after they tap Allow. */
export function AlertsPrompt({ user, who }: { user: string; who: keyof typeof ASK }) {
  const { t, lang } = useLang(), state = useAlertState(user), { title, text, note } = ASK[who];
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useAlertSync(user, lang);
  // Let the page show first.
  useEffect(() => { const timer = setTimeout(() => setReady(true), 900); return () => clearTimeout(timer); }, []);
  const skip = () => { if (!busy) notNow(user); };
  return (
    <Popup open={ready && state === "new"} onClose={skip} title={t(title)}>
      <div className="noscroll relative grid grid-cols-1 justify-items-center overflow-y-auto p-5 pt-10 text-center">
        <Press onClick={skip} aria-label={t("Close")} className="absolute right-2 top-2 grid size-11 place-items-center rounded-full text-mute"><X size={20} weight="bold" /></Press>
        <Art I={DeviceMobile} Small={Bell} />
        <h2 className="mt-1 text-balance text-xl font-bold leading-tight">{t(title)}</h2>
        <p className="mt-1.5 text-balance text-mute">{t(text)}</p>
        {error && <div className="mt-3 w-full"><Problem>{t(error)}</Problem></div>}
        <Primary autoFocus disabled={busy} className="mt-5" onClick={async () => { setBusy(true); setError(await turnOn(user, lang)); setBusy(false); }}>{t(busy ? "Turning on…" : "Allow notifications")}</Primary>
        <Press disabled={busy} onClick={skip} className="mt-1 h-11 w-full text-center font-semibold">{t("Not now")}</Press>
        <p className="mt-1 text-balance text-[13px] text-mute">{t(note)}</p>
      </div>
    </Popup>
  );
}

const HINT: Partial<Record<ReturnType<typeof useAlertState>, string>> = {
  iphone: "On iPhone, add Linis to your Home Screen first: tap Share, then Add to Home Screen. Then open Linis from there.",
  unsupported: "This browser can’t show alerts. Try Chrome or Edge.",
  blocked: "Alerts are blocked for Linis. Allow notifications in your browser’s site settings, then come back here.",
};

/** One setting: what it does on the left, its switch on the right. */
export function Toggle({ label, text, on, disabled, onClick }: { label: string; text: string; on: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className="flex w-full items-center gap-5 py-4">
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-snug">{label}</span><span className="mt-0.5 block text-[15px] leading-snug text-mute">{text}</span></span>
      <span className={disabled ? "opacity-50" : ""}><Knob big on={on} /></span>
    </button>
  );
}

/** The switch for alerts on this phone or computer. */
export function DeviceAlerts({ user, text }: { user: string; text: string }) {
  const { t, lang } = useLang(), state = useAlertState(user), hint = HINT[state];
  const [want, setWant] = useState<boolean | null>(null), [error, setError] = useState("");
  if (state === "off-site") return null;
  const on = want ?? state === "on";
  return (
    <div>
      <Toggle label={t("Alerts on this device")} text={t(hint ?? text)} on={on} disabled={!!hint || want !== null}
        onClick={async () => { setWant(!on); setError(await (on ? turnOff(user) : turnOn(user, lang))); setWant(null); }} />
      {error && <div className="pb-4"><Problem>{t(error)}</Problem></div>}
    </div>
  );
}

/** The Notification settings page. */
export function AlertsPage({ back, note, children }: { back: () => void; note: string; children: React.ReactNode }) {
  const { t } = useLang();
  return (
    <>
      <TopBar title={t("Notification settings")} onBack={back} />
      <div className="noscroll flex-1 overflow-y-auto px-5 pb-6 pt-1 sm:slim">
        <p className="mb-2 text-mute">{t("Choose which updates you want to get.")}</p>
        <div className="divide-y divide-line">{children}</div>
        <p className="mt-2 border-t border-line pt-4 text-sm text-mute">{t(note)}</p>
      </div>
    </>
  );
}

/** Updates that can't be switched off. */
export function AlwaysOn({ label, text }: { label: string; text: string }) {
  const { t } = useLang();
  return <div className="flex items-center gap-5 py-4"><div className="min-w-0 flex-1"><p className="text-[17px] font-bold leading-snug">{t(label)}</p><p className="mt-0.5 text-[15px] leading-snug text-mute">{t(text)}</p></div><span className="shrink-0 text-[15px] font-semibold text-leaf">{t("Always on")}</span></div>;
}
