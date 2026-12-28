"use client";
import { useMemo, useSyncExternalStore } from "react";

// Dark mode and language are remembered on this device. app/layout.tsx applies the theme before the first paint.
export type Lang = "en" | "fil";
const listeners = new Set<() => void>();
const memory = new Map<string, string>(); // used when the browser blocks storage
const read = (key: string) => { try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; } };
const write = (key: string, value: string) => {
  memory.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* kept in memory until the page closes */ }
  listeners.forEach((l) => l());
};
const watch = (l: () => void) => { listeners.add(l); addEventListener("storage", l); return () => { listeners.delete(l); removeEventListener("storage", l); }; };

export const useLangPref = (): Lang => useSyncExternalStore(watch, () => (read("lang") === "fil" ? "fil" : "en"), () => "en");
export const setLangPref = (l: Lang) => write("lang", l);

export const useDark = () => useSyncExternalStore(watch, () => read("theme") === "dark", () => false);
export const setDark = (on: boolean) => {
  document.documentElement.dataset.theme = on ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", on ? "#26301f" : "#f6f2c4");
  write("theme", on ? "dark" : "light");
};

/** Any other choice kept on this device, turned into what the screen needs. `server` is used until the browser takes over. */
export const usePref = <V extends string>(key: string, view: (saved: string | null) => V, server: V) => useSyncExternalStore(watch, () => view(read(key)), () => server);
export const writePref = write;

/** What a cleaner has ticked off per job. Only the newest 20 jobs are kept. */
type Ticks = Record<string, string[]>;
const parse = (v: string | null): Ticks => { try { return JSON.parse(v ?? "{}") ?? {}; } catch { return {}; } };
export function useTicks(job: string): [string[], (item: string) => void] {
  const saved = useSyncExternalStore(watch, () => read("ticks"), () => null);
  const mine = useMemo(() => parse(saved)[job] ?? [], [saved, job]);
  return [mine, (item) => {
    const { [job]: now = [], ...rest } = parse(read("ticks"));
    write("ticks", JSON.stringify(Object.fromEntries([...Object.entries(rest).slice(-19), [job, now.includes(item) ? now.filter((x) => x !== item) : [...now, item]]])));
  }];
}
