"use client";
import { Broom, CalendarCheck, CaretRight, HourglassMedium, IdentificationCard, type Icon, MagnifyingGlass, Money, SealCheck, ShieldStar } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useBack } from "@/lib/back";
import { type Overview, type Person, peso } from "@/lib/data";
import { About, Privacy } from "./about";
import { AutoRefresh } from "./act";
import { AdminHeader } from "./admin";
import { Find } from "./find";
import { type Move, Screens, Toast } from "./frame";
import { ProfilePage, Security, type SettingsPage } from "./profile";
import { Press } from "./ui";

/** The admin's Profile page: how Linis is doing, instead of units or their own work. */
export function AdminProfile({ user, overview: o }: { user: Person; overview: Overview }) {
  const [{ page, move, returning }, setAt] = useState<{ page?: SettingsPage | "find"; move: Move; returning?: boolean }>({ move: "fade" });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), 3000); return () => clearTimeout(x); }, [toast]);
  const leave = (m: Move) => setAt({ move: m, returning: true }), back = () => leave("back");
  useBack(page ? 1 : 0, leave);
  const fact = "grid content-start justify-items-center gap-0.5 px-1 text-center", big = "num flex h-8 items-center text-xl font-bold", small = "text-sm leading-tight text-mute";
  const now: [Icon, string, number][] = [[HourglassMedium, "Waiting for a cleaner", o.waiting], [CalendarCheck, "Taken, not started yet", o.upcoming], [Broom, "In progress now", o.active], [Money, "Done, not paid yet", o.unpaid], [SealCheck, "Approved cleaners", o.cleaners]];
  return (
    <>
      <AutoRefresh seconds={30} />
      <Screens id={page ?? "profile"} move={move} back={returning}>
        {page === "find" ? <Find back={back} say={setToast} /> : page === "security" ? <Security back={back} say={setToast} /> : page === "privacy" ? <Privacy back={back} /> : page === "about" ? <About back={back} /> : (
          <ProfilePage admin header={<AdminHeader title="Profile" />} user={user} go={(p) => setAt({ page: p, move: "forward" })} say={setToast} badge={<><ShieldStar size={16} weight="fill" />Admin</>}>
            <Press onClick={() => setAt({ page: "find", move: "forward" })} className="mt-5 flex min-h-16 w-full items-center gap-3 rounded-2xl bg-surface px-3.5"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint"><MagnifyingGlass size={20} weight="bold" className="text-leaf" /></span><span className="min-w-0 flex-1 font-bold">Find a booking</span><CaretRight size={16} weight="bold" className="shrink-0 text-mute" /></Press>
            <h2 className="mb-2 mt-5 text-lg font-bold">This month</h2>
            <section className="grid grid-cols-3 divide-x divide-line rounded-2xl bg-surface p-3.5">
              <p className={fact}><span className={big}>{o.booked}</span><span className={small}>new bookings</span></p>
              <p className={fact}><span className={big}>{o.cleans}</span><span className={small}>{o.cleans === 1 ? "job done" : "jobs done"}</span></p>
              <p className={fact}><span className={big}>{peso(o.cash)}</span><span className={small}>cash received</span></p>
            </section>
            <h2 className="mb-2 mt-5 text-lg font-bold">Right now</h2>
            <section className="divide-y divide-line rounded-2xl bg-surface px-3.5">
              {now.map(([I, label, n]) => <p key={label} className="flex h-13 items-center gap-3"><I size={22} className="shrink-0 text-leaf" /><span className="flex-1 font-semibold">{label}</span><span className="num font-bold">{n}</span></p>)}
              <div className="flex h-13 items-center gap-3"><IdentificationCard size={22} className="shrink-0 text-leaf" /><span className="flex-1 font-semibold">Applications to review</span>
                {o.pending > 0 ? <Link replace href="/admin/cleaners" aria-label={`Review ${o.pending} applications`} className="num grid h-9 place-items-center rounded-full bg-sun px-4 text-[15px] font-bold text-night">Review {o.pending}</Link> : <span className="num font-bold">0</span>}</div>
            </section>
          </ProfilePage>)}
      </Screens>
      <Toast text={toast} />
    </>
  );
}
