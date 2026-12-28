"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { removeDevice, saveDevice } from "@/app/alert-actions";
import { openHere } from "./back";
import { type Lang, usePref, writePref } from "./prefs";

// Alerts that arrive while Linis is closed. The choice is kept per person on this device. public/sw.js shows them.
const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
/** `off-site` means the site has no alert keys yet, so nothing about alerts is shown. */
export type AlertState = "off-site" | "iphone" | "unsupported" | "blocked" | "new" | "off" | "on";
const pref = (user: string) => `alerts:${user}`;

function read(choice: string | null): AlertState {
  if (!KEY) return "off-site";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iphone" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (choice === "on") return Notification.permission === "granted" ? "on" : "off";
  return choice === "off" ? "off" : "new";
}
/** Whether this person gets alerts on this device. "new" means they were never asked here. */
export const useAlertState = (user: string) => usePref(pref(user), read, "off-site" as AlertState);

// One step at a time: two connections at once would give this device two addresses, and one could never be removed.
let last: Promise<unknown> = Promise.resolve();
const inTurn = (step: () => Promise<void>) => {
  // The browser's push service can hang, so stop waiting after 15 seconds.
  const go = () => Promise.race([step(), new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 15000))]);
  const p = last.then(go, go); last = p.catch(() => {}); return p;
};
let connected = ""; // who and which language this page last connected

const connect = (user: string, lang: Lang) => inTurn(async () => {
  if (connected === user + lang) return;
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: KEY };
  let sub: PushSubscription;
  // A device connected with older keys has to let go of them first.
  try { sub = await pushManager.subscribe(options); } catch (e) {
    const old = await pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe(); sub = await pushManager.subscribe(options);
  }
  const { keys } = sub.toJSON();
  if (!(await saveDevice({ endpoint: sub.endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "", lang }))) throw new Error("not saved");
  connected = user + lang;
});

/** Asks the browser, then connects this device. Returns what went wrong, or an empty string. */
export async function turnOn(user: string, lang: Lang): Promise<string> {
  try {
    if ((await Notification.requestPermission()) !== "granted") { writePref(pref(user), "off"); return ""; }
    await connect(user, lang);
    writePref(pref(user), "on");
    return "";
  } catch { return "We couldn’t turn on alerts. Check your connection and try again."; }
}
export const notNow = (user: string) => writePref(pref(user), "off");

const disconnect = () => inTurn(async () => {
  connected = "";
  const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  if (sub) { await removeDevice(sub.endpoint); await sub.unsubscribe(); }
});
export async function turnOff(user: string): Promise<string> {
  try { await disconnect(); writePref(pref(user), "off"); return ""; } catch { return "That didn’t save. Check your connection and try again."; }
}
/** Before logging out, so the next person on this device doesn't get these alerts. Logging in again brings them back. */
export const pauseAlerts = () => disconnect().catch(() => {});

/** Keeps the connection fresh after each login, and shows news at once when an alert arrives while Linis is open. */
export function useAlertSync(user: string, lang: Lang) {
  const on = useAlertState(user) === "on", router = useRouter();
  useEffect(() => { if (on) connect(user, lang).catch(() => {}); }, [on, lang, user]);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // A tapped alert sends the address to open, and waits to hear that it arrived.
    const news = (e: MessageEvent) => {
      if (!e.data?.open) return router.refresh();
      e.ports[0]?.postMessage("ok");
      openHere(e.data.open);
    };
    navigator.serviceWorker.addEventListener("message", news);
    return () => navigator.serviceWorker.removeEventListener("message", news);
  }, [router]);
}
