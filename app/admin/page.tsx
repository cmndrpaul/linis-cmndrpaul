import Link from "next/link";
import { Act, AutoRefresh } from "@/components/act";
import { AdminFrame } from "@/components/admin";
import { Thumbs } from "@/components/photos";
import { Badge } from "@/components/ui";
import { canChange, dateLabel, peso, timeLabel } from "@/lib/data";
import { type View, adminBookings } from "@/lib/ops";
import { requireRole } from "@/lib/session";
import { adminCancel, adminMarkPaid, assignCleaner } from "./actions";

const TABS: [View, string, string][] = [["assign", "Needs a cleaner", "Every booking has a cleaner."], ["upcoming", "Upcoming", "No upcoming cleans."], ["past", "Past", "Finished and cancelled cleans will show here."]];

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const admin = await requireRole("admin");
  const asked = (await searchParams).view;
  const [view, , empty] = TABS.find(([v]) => v === asked) ?? TABS[0];
  const { bookings, counts } = await adminBookings(view);
  return (
    <AdminFrame at="bookings" counts={counts} email={admin.email}>
      <AutoRefresh seconds={30} />
      <h1 className="sr-only">Bookings</h1>
      <nav aria-label="Booking lists" className="mb-3 flex gap-1.5">{TABS.map(([v, label]) => <Link key={v} href={`/admin?view=${v}`} aria-current={v === view ? "page" : undefined} className={`grid h-11 place-items-center rounded-full px-4 text-[15px] font-semibold ${v === view ? "bg-ink text-white" : "bg-white"}`}>{label}</Link>)}</nav>
      {!bookings.length ? <p className="rounded-2xl bg-white p-4 text-mute">{empty}</p> : (
        <ul className="divide-y divide-line rounded-2xl bg-white">{bookings.map((b) => (
          <li key={b.id} className="grid items-center gap-x-4 gap-y-2 px-4 py-2.5 md:grid-cols-[9.5rem_1fr_1fr_auto]">
            <div><p className="font-bold">{dateLabel(b.date)}</p><p className="num text-sm text-mute">{timeLabel(b.time)} to {timeLabel(b.ends)}</p><p className="num text-sm text-mute">{b.number}</p></div>
            <div className="min-w-0"><p className="font-bold">{b.service} <span className="num font-semibold text-mute">{peso(b.total)}</span></p>{b.extras && <p className="text-sm text-mute">{b.extras}</p>}
              {b.status === "done" && <p className={`text-sm font-semibold ${b.paid ? "text-leaf" : "text-rust"}`}>{b.paid ? "Cash received" : "Not paid yet"}</p>}</div>
            <div className="min-w-0"><p className="font-semibold">{b.customer}</p><p className="text-sm text-mute">{b.place}</p>{b.notes && <p className="break-words text-sm text-mute">Access: {b.notes}</p>}</div>
            {b.photos.length > 0 && <div className="flex flex-wrap gap-x-5 gap-y-1 md:order-last md:col-span-4">{(["before", "after"] as const).map((k) => { const l = b.photos.filter((p) => p.kind === k); return l.length > 0 && <div key={k}><p className="text-sm font-semibold">{k === "before" ? "Before" : "After"}</p><Thumbs photos={l} label={k === "before" ? "Before" : "After"} /></div>; })}</div>}
            <div className="grid gap-1.5 md:w-80">
              {(view !== "assign" || (b.overdue && !b.cleaner)) && <div className="flex items-center gap-2">{view !== "assign" && <Badge status={b.status} />}<span className="truncate text-sm font-semibold">{b.cleaner}</span>{b.overdue && b.status === "requested" && <span className="text-sm font-semibold text-rust">Start time has passed</span>}</div>}
              {canChange(b.status) && !b.overdue && (b.cleaners.length ? (
                <Act key={`${b.cleanerId}`} action={assignCleaner} values={{ id: b.id }} label={b.cleaner ? "Change" : "Assign"} name={b.number} className="h-11 w-24 shrink-0 rounded-full bg-sun">
                  <select name="cleaner" aria-label={`Cleaner for ${b.number}`} defaultValue={b.cleanerId ?? ""} required className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-2 text-base">
                    <option value="" disabled>Choose a cleaner</option>
                    {b.cleaners.map((c) => <option key={c.id} value={c.id} disabled={!c.free}>{c.name}{c.free ? "" : " (busy)"}</option>)}
                  </select>
                </Act>) : <p className="text-sm text-mute">No approved cleaners yet. <Link href="/admin/cleaners" className="font-semibold underline">Review applications</Link></p>)}
              {canChange(b.status) && <Act action={adminCancel} values={{ id: b.id }} label="Cancel booking" sure="Tap again to cancel" name={b.number} className="min-h-9 text-sm text-rust underline" />}
              {b.status === "done" && !b.paid && <Act action={adminMarkPaid} values={{ id: b.id }} label="Mark as paid" name={b.number} className="h-11 rounded-full border border-line px-4" />}
            </div>
          </li>))}</ul>)}
    </AdminFrame>
  );
}
