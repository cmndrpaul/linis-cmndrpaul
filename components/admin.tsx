"use client";
import { Buildings, CalendarCheck, IdentificationCard, SignOut, Sparkle } from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { ease } from "./ui";

const TABS = [
  { href: "/admin", label: "Bookings", Icon: CalendarCheck, count: "assign" },
  { href: "/admin/cleaners", label: "Cleaners", Icon: IdentificationCard, count: "pending" },
  { href: "/admin/services", label: "Services", Icon: Sparkle, count: null },
  { href: "/admin/buildings", label: "Buildings", Icon: Buildings, count: null },
] as const;
const move = { duration: 0.25, ease };

/** Stays mounted while admin pages change: sidebar on desktop, bottom bar on phones and tablets. */
export function AdminShell({ counts, email, children }: { counts: { assign: number; pending: number }; email: string; children: React.ReactNode }) {
  const path = usePathname();
  // Highlights the tapped tab at once, before its page has loaded.
  const [tap, setTap] = useState({ from: "", to: "" });
  const at = tap.from === path ? tap.to : path;
  const tabs = TABS.map((t) => ({ ...t, on: t.href === at, n: t.count ? counts[t.count] : 0 }));
  const go = (href: string) => (e: React.MouseEvent) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && href !== path) setTap({ from: path, to: href }); };
  const title = TABS.find((t) => t.href === path)?.label;
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#eef5f2] lg:pl-60">
        {/* layoutRoot: the yellow highlight ignores how far the page is scrolled. */}
        <motion.aside layoutRoot className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-white px-3 pb-3 lg:flex">
          <p className="flex h-16 shrink-0 items-center px-3 text-xl font-bold">Linis admin</p>
          <nav aria-label="Admin">{tabs.map(({ href, label, Icon, on, n }) => (
            // The padding belongs to the link, so moving between items never leaves a gap that makes the hover flicker.
            <Link key={href} href={href} onClick={go(href)} aria-current={on ? "page" : undefined} className="group block rounded-xl py-0.5">
              <span className={`relative flex h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors duration-150 ${on ? "" : "text-mute group-hover:bg-[#eef5f2] group-hover:text-ink"}`}>
                {on && <motion.span layoutId="admin-side" transition={move} className="absolute inset-0 rounded-xl bg-sun" />}
                <Icon size={22} weight={on ? "fill" : "regular"} className="relative shrink-0" /><span className="relative flex-1">{label}</span>
                {n > 0 && <span className="num relative grid h-6 min-w-6 place-items-center rounded-full bg-rust px-1.5 text-[13px] text-white">{n}</span>}
              </span></Link>))}</nav>
          <form action={signOut} className="mt-auto border-t border-line pt-2"><p className="truncate px-3 pb-1 text-sm text-mute" title={email}>{email}</p>
            <button className="flex h-11 w-full items-center gap-3 rounded-xl px-3 font-semibold text-mute transition-colors duration-150 hover:bg-[#eef5f2] hover:text-ink"><SignOut size={22} />Log out</button></form>
        </motion.aside>

        <header className="sticky top-0 z-10 flex h-14 items-center justify-between bg-[#eef5f2] pl-4 pr-2 lg:static lg:h-16 lg:px-6">
          <h1 className="text-xl font-bold lg:text-2xl">{title}</h1>
          <form action={signOut} className="lg:hidden"><button aria-label="Log out" className="grid size-11 place-items-center rounded-full"><SignOut size={22} weight="bold" /></button></form>
        </header>
        <main className="mx-auto max-w-6xl px-3 pb-24 sm:px-4 lg:mx-0 lg:px-6 lg:pb-6">{children}</main>

        <motion.nav layoutRoot aria-label="Admin" className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-4 border-t border-line bg-white lg:hidden">{tabs.map(({ href, label, Icon, on, n }) => (
          <Link key={href} href={href} onClick={go(href)} aria-current={on ? "page" : undefined} className={`flex flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${on ? "" : "text-mute"}`}>
            <span className="relative grid h-7 w-12 place-items-center">
              {on && <motion.span layoutId="admin-bottom" transition={move} className="absolute inset-0 rounded-full bg-sun" />}
              <Icon size={22} weight={on ? "fill" : "regular"} className="relative" />
              {n > 0 && <span className="num absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-rust px-1 text-[11px] leading-none text-white">{n}</span>}
            </span>{label}</Link>))}</motion.nav>
      </div>
    </MotionConfig>
  );
}
