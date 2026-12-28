"use client";
import { Briefcase, CalendarBlank, Clock, FileText, type Icon, IdentificationCard, Phone, Plus, Prohibit, SealCheck, XCircle } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { setCleanerStatus } from "@/app/admin/actions";
import { WEEK } from "@/lib/data";
import { emptyCard } from "@/lib/styles";
import { Fold, fieldLabel, run } from "./editable";
import { Empty } from "./empty";
import { Ask, Avatar, Chip, Popup, Press, Problem, Quiet } from "./ui";

/** `taken` counts jobs that haven't started, `active` the ones going on now. Together they are the upcoming ones. */
export type AdminCleaner = {
  id: string; name: string; phone: string | null; avatar: string | null; status: "pending" | "approved" | "suspended" | "rejected"; reason: string | null; seen: string | null; applied: string; days: number[]; doc: boolean; nbi: boolean;
  taken: number; active: number; finished: number; rating: number | null;
};
const GROUPS = [["pending", "Needs review", "bg-star"], ["approved", "Approved", "bg-leaf"], ["suspended", "Suspended", "bg-rust"], ["rejected", "Rejected", "bg-hint"]] as const;
const works = (days: number[]) => !days.length ? "No working days" : days.length === 7 ? "Works every day" : `Works ${WEEK.filter(([d]) => days.includes(d)).map(([, n]) => n.slice(0, 3)).join(", ")}`;
const ready = (c: AdminCleaner) => c.doc && c.nbi;
const stats = (c: AdminCleaner) => `${c.taken + c.active} upcoming, ${c.finished} done${c.rating !== null ? `, rated ${c.rating}` : ""}`;

function Line({ I, children }: { I: Icon; children: React.ReactNode }) {
  return <p className="num flex items-center gap-2.5 text-[15px]"><I size={18} className="shrink-0 text-leaf" /><span className="min-w-0">{children}</span></p>;
}

/** Opens a private document in a new tab, or says it isn't there yet. */
function Doc({ c, kind, label, has }: { c: AdminCleaner; kind: "id" | "nbi"; label: string; has: boolean }) {
  const look = "flex h-11 items-center justify-center gap-1.5 rounded-xl border text-[15px] font-semibold";
  return has ? <a href={`/api/files/${kind}/${c.id}`} target="_blank" rel="noreferrer" aria-label={`${label} of ${c.name}`} className={`${look} border-line`}><FileText size={18} className="text-leaf" />{label}</a>
    : <span className={`${look} border-dashed border-line text-mute`}>No {label}</span>;
}

/** What happens to this cleaner's jobs when they're suspended. */
function effect({ taken, active }: AdminCleaner) {
  const out = [];
  if (active) out.push("They’re on a job right now and won’t be able to finish it in the app.");
  if (taken) out.push(`Their ${taken === 1 ? "upcoming job goes" : `${taken} upcoming jobs go`} back to the list for other cleaners, and we’ll tell the ${taken === 1 ? "customer" : "customers"}.`);
  return out.join(" ") || "They have no upcoming jobs. You can approve them again later.";
}

const REASONS = { missing: ["Your ID or NBI clearance is missing."], ready: ["The photo isn’t clear.", "The names don’t match.", "The document isn’t valid."] };

/** Asks for the reason first, because the applicant sees it. */
function Reject({ c, open, busy, error, onNo, onYes }: { c: AdminCleaner; open: boolean; busy: boolean; error: string; onNo: () => void; onYes: (reason: string) => void }) {
  const [reason, setReason] = useState(""), title = `Reject ${c.name}?`;
  return (
    <Popup open={open} onClose={onNo} title={title}>
      <form className="flex min-h-0 flex-col" onSubmit={(e) => { e.preventDefault(); onYes(reason); }}>
        <div className="noscroll grid min-h-0 grid-cols-1 gap-3 overflow-y-auto p-4">
          <div className="grid grid-cols-1 justify-items-center text-center"><span aria-hidden className="mb-3 mt-1 grid size-14 place-items-center rounded-full bg-bad text-rust"><XCircle size={27} weight="fill" /></span>
            <h2 className="max-w-full text-lg font-bold [overflow-wrap:anywhere]">{title}</h2><p className="mt-1 text-balance text-[15px] text-mute">They can’t take jobs. They’ll see your reason and can send new documents.</p></div>
          <label className={fieldLabel}>Reason<textarea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={200} rows={3} className="mt-1 block w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal" /></label>
          <div className="flex flex-wrap gap-2">{REASONS[ready(c) ? "ready" : "missing"].map((r) => <Chip key={r} on={reason === r} onClick={() => setReason(r)} className="min-h-10 px-3 py-1.5 text-sm">{r}</Chip>)}</div>
          {error && <Problem>{error}</Problem>}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-line p-3"><Quiet disabled={busy} className="h-12" onClick={onNo}>Cancel</Quiet>
          <Press type="submit" disabled={busy || !reason.trim()} aria-label={`Yes, reject ${c.name}`} className="h-12 rounded-full bg-rust text-center font-bold text-surface disabled:opacity-45">{busy ? "Rejecting…" : "Reject"}</Press></div>
      </form>
    </Popup>
  );
}

function Details({ c }: { c: AdminCleaner }) {
  const [ask, setAsk] = useState<"approved" | "rejected" | "suspended" | null>(null), [error, setError] = useState(""), [busy, start] = useTransition();
  const open = (what: typeof ask) => { setError(""); setAsk(what); }, close = () => { if (!busy) setAsk(null); };
  const set = (reason = "") => start(async () => {
    const f = new FormData(); f.set("id", c.id); f.set("status", ask!); f.set("seen", c.seen ?? ""); f.set("reason", reason);
    const problem = await run(setCleanerStatus, f); setError(problem); if (!problem) setAsk(null);
  });
  const canReject = c.status === "pending" || c.status === "suspended";
  return (
    <div className="grid grid-cols-1 gap-3 pb-4 pt-1">
      <div className="grid gap-1.5">
        {c.phone && <Line I={Phone}><a href={`tel:${c.phone}`}>{c.phone}</a></Line>}
        <Line I={CalendarBlank}>Applied {c.applied}</Line>
        {c.status === "approved" ? <Line I={Clock}>{works(c.days)}</Line> : c.status === "pending" && <Line I={Briefcase}>{stats(c)}</Line>}
        {c.reason && <Line I={XCircle}><span className="[overflow-wrap:anywhere]">{c.status === "rejected" ? "Reason" : "Rejected before"}: {c.reason}</span></Line>}
      </div>
      <div className="grid grid-cols-2 gap-2 max-[359px]:grid-cols-[2fr_3fr] md:max-w-sm"><Doc c={c} kind="id" label="ID" has={c.doc} /><Doc c={c} kind="nbi" label="NBI clearance" has={c.nbi} /></div>
      {c.status !== "approved" && !ready(c) && <p className="text-sm text-mute">You can approve them once both documents are here.</p>}
      {c.status === "approved" ? <Quiet aria-label={`Suspend ${c.name}`} className="h-12! w-full md:max-w-sm" onClick={() => open("suspended")}>Suspend</Quiet>
        : (canReject || ready(c)) && <div className="grid auto-cols-fr grid-flow-col gap-2 md:max-w-sm">
          {canReject && <Quiet aria-label={`Reject ${c.name}`} className="h-12! text-rust" onClick={() => open("rejected")}>Reject</Quiet>}
          {ready(c) && <Press aria-label={`Approve ${c.name}`} className="h-12 rounded-full bg-sun text-center font-bold text-night" onClick={() => open("approved")}>Approve</Press>}</div>}
      <Ask open={ask === "approved"} good I={SealCheck} title={`Approve ${c.name}?`} text="Open both documents first and check that they’re real. They can take jobs right away." no="Cancel" yes={busy ? "Approving…" : "Yes, approve"} busy={busy} error={error} onNo={close} onYes={() => set()} />
      <Ask open={ask === "suspended"} I={Prohibit} title={`Suspend ${c.name}?`} text={effect(c)} no="Cancel" yes={busy ? "Suspending…" : "Yes, suspend"} busy={busy} error={error} onNo={close} onYes={() => set()} />
      <Reject key={c.status} c={c} open={ask === "rejected"} busy={busy} error={error} onNo={close} onYes={set} />
    </div>
  );
}

export function Cleaners({ cleaners }: { cleaners: AdminCleaner[] }) {
  // Starts on the first person the admin can approve right away.
  const [open, setOpen] = useState<string | null>(() => cleaners.find((c) => c.status === "pending" && ready(c))?.id ?? null);
  if (!cleaners.length) return <div className={emptyCard}><Empty I={IdentificationCard} Small={Plus} title="No applications yet" text="People who apply as a cleaner will show here for you to review." /></div>;
  return (
    <div className="grid grid-cols-1 gap-4">{GROUPS.map(([status, label, dot]) => { const list = cleaners.filter((c) => c.status === status); return list.length > 0 && (
      <section key={status} aria-label={label}>
        <h2 className="mb-2 flex items-center gap-2 px-1 text-[15px] font-bold"><span aria-hidden className={`size-2 rounded-full ${dot}`} />{label}<span className="num font-medium text-mute">{list.length}</span></h2>
        <ul className="divide-y divide-line rounded-2xl bg-surface px-3.5">{list.map((c) => (
          <li key={c.id}>
            <Fold id={c.id} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} className="py-3" head={<>
              <Avatar user={c} tone="bg-mint text-leaf" className="size-10 text-sm" />
              <span className="min-w-0 flex-1"><span className="block font-bold leading-snug [overflow-wrap:anywhere]">{c.name}</span><span className="num block text-sm leading-snug text-mute">{status === "pending" ? (ready(c) ? "Documents ready to check" : "Waiting for documents") : status === "rejected" ? "Can send new documents" : stats(c)}</span></span></>}>
              <Details c={c} />
            </Fold>
          </li>))}</ul>
      </section>); })}</div>
  );
}
