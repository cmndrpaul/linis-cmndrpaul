import { signOut } from "@/app/auth/actions";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { setCleanerStatus } from "./actions";

const LABEL: Record<string, [string, string]> = { pending: ["Needs review", "bg-[#fdf0b3] text-[#6b5200]"], approved: ["Approved", "bg-mint text-leaf"], suspended: ["Suspended", "bg-[#fbe3dc] text-rust"] };

export default async function Page() {
  const admin = await requireRole("admin");
  const cleaners = await sql`
    select c.id, c.status, p.full_name, p.phone, to_char(c.created_at at time zone 'Asia/Manila', 'Mon DD, YYYY') as applied
    from cleaners c join profiles p on p.id = c.id order by c.status, c.created_at desc limit 200`;
  return (
    <div className="min-h-dvh bg-[#eef5f2]">
      <header className="flex h-14 items-center justify-between border-b border-line bg-white px-4"><b className="text-lg">Linis admin</b>
        <form action={signOut} className="flex items-center gap-3"><span className="hidden text-mute sm:inline">{admin.email}</span><button className="h-11 font-semibold underline">Log out</button></form></header>
      <main className="mx-auto max-w-5xl p-4">
        <h1 className="mb-2 text-2xl font-bold">Cleaners</h1>
        {!cleaners.length ? <p className="rounded-2xl bg-white p-4 text-mute">No applications yet. New ones will show here.</p> : (
          <ul className="divide-y divide-line rounded-2xl bg-white">{cleaners.map((c) => { const [t, k] = LABEL[c.status], next = c.status === "approved" ? "suspended" : "approved"; return (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
              <div className="min-w-44 flex-1"><p className="font-bold">{c.full_name}</p><p className="num text-sm text-mute">{c.phone}, applied {c.applied}</p></div>
              <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${k}`}>{t}</span>
              <form action={setCleanerStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={next} />
                <button aria-label={`${next === "approved" ? "Approve" : "Suspend"} ${c.full_name}`} className={`h-11 w-28 rounded-full text-center font-semibold ${next === "approved" ? "bg-sun" : "border border-line"}`}>{next === "approved" ? "Approve" : "Suspend"}</button></form>
            </li>); })}</ul>)}
      </main>
    </div>
  );
}
