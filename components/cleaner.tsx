"use client";
import { Hourglass, IdentificationCard, Prohibit, SignOut, XCircle } from "@phosphor-icons/react";
import { useActionState } from "react";
import { apply } from "@/app/cleaner/actions";
import { AutoRefresh } from "./act";
import { Door, Middle, PageBar, Phone } from "./auth";
import { LogOut } from "./logout";
import { DocRow } from "./photos";
import { Field, Primary, Problem, TopBar } from "./ui";

export function Apply() {
  const [state, action, pending] = useActionState(apply, null);
  return (
    <Door>
      <PageBar title="Apply as a cleaner" back="/home" />
      <Middle><form action={action} className="grid grid-cols-1 gap-3">
        <p className="text-mute">We’ll review your application before you can take jobs. This account will become a cleaner account.</p>
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" required placeholder="0917 123 4567" />
        <p className="flex gap-2.5 rounded-2xl bg-mint p-3 text-[15px]"><IdentificationCard size={23} weight="fill" className="shrink-0 text-leaf" />Keep a valid ID and your NBI clearance ready. You’ll add photos of them next.</p>
        <Problem>{state?.error}</Problem>
        <Primary type="submit" disabled={pending}>{pending ? "Sending…" : "Send application"}</Primary>
      </form></Middle>
    </Door>
  );
}

const INFO = {
  pending: { Icon: Hourglass, title: "We’re reviewing your application", body: "You’ll be able to take jobs once an admin approves you." },
  suspended: { Icon: Prohibit, title: "Your account is on hold", body: "You can’t take jobs right now. Contact support for help." },
  rejected: { Icon: XCircle, title: "Your application wasn’t approved", body: "You can add new photos below. We’ll then review it again." },
};
export function CleanerHome({ name, status, reason, idSrc, nbiSrc }: { name: string; status: keyof typeof INFO; reason: string | null; idSrc: string | null; nbiSrc: string | null }) {
  const missing = status === "pending" && !(idSrc && nbiSrc);
  const { Icon, title, body } = missing ? { Icon: IdentificationCard, title: "Add your documents", body: "We need both before we can review your application." } : INFO[status];
  return (
    <Phone>
      <AutoRefresh seconds={30} />
      <TopBar title={`Hi, ${name.split(" ")[0]}`} />
      <main className="noscroll grid grid-cols-1 gap-3 overflow-y-auto px-4 pb-4 pt-1">
        <div className="flex gap-3 rounded-2xl bg-surface p-3.5"><Icon size={30} weight="fill" className={`shrink-0 ${status === "rejected" ? "text-rust" : "text-leaf"}`} /><div className="min-w-0"><h2 className="text-lg font-bold leading-tight">{title}</h2>{status === "rejected" && reason && <p className="mt-1.5 rounded-xl bg-bad px-3 py-2 text-[15px] [overflow-wrap:anywhere]"><b>Reason:</b> {reason}</p>}<p className="mt-1 text-mute">{body}</p></div></div>
        <DocRow to="id" label="Valid ID" src={idSrc} />
        <DocRow to="nbi" label="NBI clearance" src={nbiSrc} />
        <p className="px-1 text-sm text-mute">Only you and our admin team can see these.</p>
        <LogOut className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-[15px] font-semibold"><SignOut size={18} weight="bold" />Log out</LogOut>
      </main>
    </Phone>
  );
}
