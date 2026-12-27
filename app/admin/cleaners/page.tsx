import { Act } from "@/components/act";
import { AdminFrame } from "@/components/admin";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { setCleanerStatus } from "../actions";

const LABEL: Record<string, [string, string]> = { pending: ["Needs review", "bg-[#fdf0b3] text-[#6b5200]"], approved: ["Approved", "bg-mint text-leaf"], suspended: ["Suspended", "bg-[#fbe3dc] text-rust"] };

export default async function Page() {
  const admin = await requireRole("admin");
  const [cleaners, [counts]] = await sql.transaction([
    sql`select c.id, c.status, p.full_name, p.phone, to_char(c.created_at at time zone 'Asia/Manila', 'Mon FMDD, YYYY') as applied, j.upcoming, j.finished, j.rating
        from cleaners c join profiles p on p.id = c.id, lateral (select count(*) filter (where b.status in ('confirmed', 'on_the_way', 'cleaning'))::int as upcoming,
          count(*) filter (where b.status = 'done')::int as finished, round(avg(r.rating), 1)::float as rating
          from bookings b left join reviews r on r.booking_id = b.id where b.cleaner_id = c.id) j
        order by c.status, c.created_at desc limit 200`,
    sql`select (select count(*)::int from bookings where status = 'requested') as assign, (select count(*)::int from cleaners where status = 'pending') as pending`,
  ], { readOnly: true });
  return (
    <AdminFrame at="cleaners" counts={counts as { assign: number; pending: number }} email={admin.email}>
      <h1 className="sr-only">Cleaners</h1>
      {!cleaners.length ? <p className="rounded-2xl bg-white p-4 text-mute">No applications yet. New ones will show here.</p> : (
        <ul className="divide-y divide-line rounded-2xl bg-white">{cleaners.map((c) => { const [t, k] = LABEL[c.status], ok = c.status === "approved"; return (
          <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
            <div className="min-w-44 flex-1"><p className="font-bold">{c.full_name}</p><p className="num text-sm text-mute">{c.phone}, applied {c.applied}</p></div>
            <p className="num text-sm text-mute">{c.upcoming} upcoming, {c.finished} done{c.rating !== null && `, rated ${c.rating}`}</p>
            <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${k}`}>{t}</span>
            <Act key={c.status} action={setCleanerStatus} values={{ id: c.id, status: ok ? "suspended" : "approved" }} label={ok ? "Suspend" : "Approve"} sure={ok ? "Sure?" : undefined} name={c.full_name}
              className={`h-11 w-28 rounded-full ${ok ? "border border-line" : "bg-sun"}`} />
          </li>); })}</ul>)}
    </AdminFrame>
  );
}
