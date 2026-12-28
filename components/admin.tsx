"use client";
import { Buildings, IdentificationCard, SignOut, Sparkle, UserCircle } from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { Person } from "@/lib/data";
import { floatingBar, floatingItem, pageTitle } from "@/lib/styles";
import { Me } from "./frame";
import { LogOut } from "./logout";
import { Pull } from "./pull";
import { ListSkeleton } from "./skeleton";
import { Avatar, ease } from "./ui";

const PROFILE = "/admin/profile";
const TABS = [
  { href: "/admin/cleaners", label: "Cleaners", Icon: IdentificationCard, count: true },
  { href: "/admin/services", label: "Services", Icon: Sparkle, count: false },
  { href: "/admin/buildings", label: "Buildings", Icon: Buildings, count: false },
  { href: PROFILE, label: "Profile", Icon: UserCircle, count: false },
] as const;
const move = { duration: 0.25, ease };

/** Marks the tapped link as current at once. `busy` stays true until its page has arrived. */
function useNav(current: string) {
  const router = useRouter();
  const [at, setAt] = useOptimistic(current);
  const [busy, start] = useTransition();
  const go = (href: string) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let the browser open a new tab
    e.preventDefault();
    start(() => { setAt(href); router.replace(href); });
  };
  return { at, busy, go };
}

/** The title at the top of an admin page. `right` only shows on phones and tablets, because on desktop the side menu has it. */
export function AdminHeader({ title, right }: { title?: string; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-2 bg-page px-3 sm:px-4 lg:static lg:h-20 lg:max-w-6xl lg:px-6">
      <h1 className={pageTitle}>{title}</h1>
      {right && <div className="shrink-0 lg:hidden">{right}</div>}
    </header>
  );
}

/** Stays mounted while admin pages change: sidebar on desktop, bottom bar on phones and tablets. */
export function AdminShell({ pending, user, children }: { pending: number; user: Person; children: React.ReactNode }) {
  const { at, busy, go } = useNav(usePathname());
  const tabs = TABS.map((t) => ({ ...t, on: t.href === at, n: t.count ? pending : 0 }));
  const title = TABS.find((t) => t.href === at)?.label;
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-page lg:pl-60">
        {/* layoutRoot: the yellow highlight ignores how far the page is scrolled. */}
        <motion.aside layoutRoot className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-surface px-3 pb-3 lg:flex">
          <p className="flex h-20 shrink-0 items-center px-3 text-xl font-bold">Linis admin</p>
          <nav aria-label="Admin">{tabs.map(({ href, label, Icon, on, n }) => (
            // The padding belongs to the link, so moving between items never leaves a gap that makes the hover flicker.
            <Link key={href} href={href} onClick={go(href)} aria-current={on ? "page" : undefined} className="group block rounded-xl py-0.5">
              <span className={`relative flex h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors duration-150 ${on ? "text-night" : "text-mute group-hover:bg-page group-hover:text-ink"}`}>
                {on && <motion.span layoutId="admin-side" transition={move} className="absolute inset-0 rounded-xl bg-sun" />}
                <Icon size={22} weight={on ? "fill" : "regular"} className="relative shrink-0" /><span className="relative flex-1">{label}</span>
                {n > 0 && <span className="num relative grid h-6 min-w-6 place-items-center rounded-full bg-rust px-1.5 text-[13px] text-surface">{n}</span>}
              </span></Link>))}</nav>
          <div className="mt-auto border-t border-line pt-2"><Me user={user} href={PROFILE} onClick={go(PROFILE)} />
            <LogOut className="flex h-11 w-full items-center gap-3 rounded-xl px-3 font-semibold text-mute transition-colors duration-150 hover:bg-page hover:text-ink"><SignOut size={22} />Log out</LogOut></div>
        </motion.aside>

        {/* The Profile page has inner screens with their own titles, so it gets the whole space. */}
        {at === PROFILE && !busy ? <div className="relative flex h-dvh flex-col overflow-clip">{children}</div> : <Pull page id={at}>
          <AdminHeader title={title} right={at !== PROFILE && <Link href={PROFILE} onClick={go(PROFILE)} aria-label="Your profile" className="block rounded-full"><Avatar user={user} className="size-11" /></Link>} />
          <main className="mx-auto max-w-6xl px-3 pb-28 sm:px-4 lg:mx-0 lg:px-6 lg:pb-6">{busy ? <ListSkeleton /> : children}</main></Pull>}

        <motion.nav layoutRoot aria-label="Admin" className={`fixed ${floatingBar} lg:hidden`}>{tabs.map(({ href, label, Icon, on, n }) => (
          <Link key={href} href={href} onClick={go(href)} aria-current={on ? "page" : undefined} className={`${floatingItem} ${on ? "text-night" : "text-nav"}`}>
            {on && <motion.span layoutId="admin-bottom" transition={move} className="absolute inset-0 rounded-full bg-sun" />}
            <span className="relative grid h-7 w-12 place-items-center">
              <Icon size={22} weight={on ? "fill" : "regular"} className="relative" />
              {n > 0 && <span className="num absolute right-0 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-surface bg-rust px-1 text-[11px] leading-none text-surface">{n}</span>}
            </span><span className="relative">{label}</span></Link>))}</motion.nav>
      </div>
    </MotionConfig>
  );
}
