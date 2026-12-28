"use client";
import { useIsPresent } from "motion/react";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import type { Move } from "@/components/frame";

// Screens, steps and pop-ups live inside one page, so the phone's back button would leave the app.
// Each open one gets its own place in the browser's history here, marked with how deep it is.
type Owner = { levels: number; back: (move: Move) => void };
const KEY = "linisDepth";
/** The last one opened is last, and closes first. */
const owners: Owner[] = [];
/** The page these screens are on, how deep the browser is there, and whether we asked it to go back ourselves. */
let here = "", at = 0, moving: ReturnType<typeof setTimeout> | undefined;
/** `fresh` is a page that just opened. `first` is its own place in the history, while we move it to the start. `next` is an address to open once we are back at the start. */
let fresh = false, next = "", first: { state: object; url: string } | null = null;

const marked = (): number => history.state?.[KEY] ?? 0;
const total = () => owners.reduce((n, o) => n + o.levels, 0);

type Places = { currentEntry: { index: number } | null; entries: () => { sameDocument: boolean; url: string | null }[] };
/** How many earlier Linis pages are behind this one, such as the login page or another tab. Older iPhones can't tell us, so there it is 0. */
function behind() {
  const nav = (window as unknown as { navigation?: Places }).navigation, now = nav?.currentEntry?.index ?? 0, all = nav?.entries() ?? [];
  let n = 0;
  while (n < now) { const e = all[now - n - 1]; if (!e.sameDocument && !/^\/($|auth\/)/.test(new URL(e.url ?? "/", location.href).pathname)) break; n++; }
  return n;
}
/** Goes back `n` places. If the browser never answers, carry on after a second. */
function rewind(n: number) {
  moving = setTimeout(() => { moving = undefined; if (next) return location.replace(next); at = first ? marked() : total(); first = null; settle(); }, 1000);
  history.go(-n);
}

/** Opens a tapped alert in place of the page that is open, so the old page isn't behind it. */
export function openHere(url: string) {
  if (!at) return location.replace(url);
  next = url; clearTimeout(moving); rewind(at);
}

/** Makes the browser's history as deep as what is open. */
function settle() {
  if (!owners.length) { here = ""; return; }
  if (moving) return;
  // Going back from a main page leaves the app, so nothing of ours may be behind it.
  if (fresh) {
    fresh = false;
    const n = behind();
    if (n) { first = { state: { ...history.state, [KEY]: 0 }, url: location.href }; return rewind(n); }
  }
  const want = total();
  if (want > at) {
    // Next.js can drop the mark when it refreshes the page, so write it again before leaving this place.
    if (marked() !== at) history.replaceState({ ...history.state, [KEY]: at }, "");
    while (at < want) history.pushState({ ...history.state, [KEY]: ++at }, "");
  } else if (want < at) rewind(at - want);
}

// The script in app/layout.tsx calls this, so that it runs before the one from Next.js.
if (typeof window !== "undefined") (window as unknown as { linisBack: (e: PopStateEvent) => void }).linisBack = (e) => {
  clearTimeout(moving); moving = undefined;
  if (next) { e.stopImmediatePropagation(); return location.replace(next); }
  if (first) { // this page now takes the first place
    e.stopImmediatePropagation();
    history.replaceState(first.state, "", first.url);
    first = null; at = 0;
    return settle();
  }
  if (!here || location.pathname !== here) return; // another page: Next.js handles it
  e.stopImmediatePropagation();
  at = marked();
  // An iPhone already slides the page during the swipe, so don't slide it a second time.
  const move = (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition ? "fade" : "back";
  for (let n = total(); n > at; n = total()) {
    const top = owners.findLast((o) => o.levels > 0)!;
    flushSync(() => top.back(move));
    if (total() >= n) break; // it can't close now, for example while saving
  }
  settle();
};

/** Makes the phone's back button and swipe work. `levels` is how many times this can go back, and `onBack` goes back once. */
export function useBack(levels: number, onBack: (move: Move) => void) {
  const path = usePathname(), open = useIsPresent() ? levels : 0;
  const own = useRef<Owner>({ levels: 0, back: onBack });
  useLayoutEffect(() => { own.current.back = onBack; });
  useLayoutEffect(() => {
    const o = own.current, i = owners.indexOf(o);
    if (i < 0 || open > o.levels) { if (i >= 0) owners.splice(i, 1); owners.push(o); }
    o.levels = open;
    if (path !== here) { here = path; at = marked(); fresh = true; }
    queueMicrotask(settle);
  }, [open, path]);
  useLayoutEffect(() => {
    const o = own.current;
    if (!owners.includes(o)) owners.push(o);
    return () => { owners.splice(owners.indexOf(o), 1); queueMicrotask(settle); };
  }, []);
}
