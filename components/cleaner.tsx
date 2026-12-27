"use client";
import { Hourglass, IdentificationCard, Prohibit, SignOut } from "@phosphor-icons/react";
import { useActionState } from "react";
import { signOut } from "@/app/auth/actions";
import { apply } from "@/app/cleaner/actions";
import { PageBar, Phone, Problem } from "./auth";
import { DocRow } from "./photos";
import { Field, Primary, Quiet, TopBar } from "./ui";

export function Apply() {
  const [state, action, pending] = useActionState(apply, null);
  return (
    <Phone>
      <PageBar title="Apply as a cleaner" back="/home" />
      <form action={action} className="grid gap-3 px-4 pt-2">
        <p className="text-mute">We’ll review your application before you can take jobs. This account will become a cleaner account.</p>
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" required placeholder="0917 123 4567" />
        <p className="flex gap-2.5 rounded-2xl bg-mint p-3 text-[15px]"><IdentificationCard size={23} weight="fill" className="shrink-0 text-leaf" />Keep a valid ID and your NBI clearance ready. You’ll add photos of them next.</p>
        <Problem>{state?.error}</Problem>
        <Primary type="submit" disabled={pending}>{pending ? "Sending…" : "Send application"}</Primary>
      </form>
    </Phone>
  );
}

const INFO = {
  pending: { Icon: Hourglass, title: "We’re reviewing your application", body: "You’ll be able to take jobs once an admin approves you." },
  suspended: { Icon: Prohibit, title: "Your account is on hold", body: "You can’t take jobs right now. Contact support for help." },
};
export function CleanerHome({ name, status, idSrc, nbiSrc }: { name: string; status: keyof typeof INFO; idSrc: string | null; nbiSrc: string | null }) {
  const missing = status === "pending" && !(idSrc && nbiSrc);
  const { Icon, title, body } = missing ? { Icon: IdentificationCard, title: "Add your documents", body: "We need both before we can review your application." } : INFO[status];
  return (
    <Phone>
      <TopBar title={`Hi, ${name.split(" ")[0]}`} />
      <main className="grid gap-3 px-4 pt-1">
        <div className="flex gap-3 rounded-2xl bg-white p-3.5"><Icon size={30} weight="fill" className="shrink-0 text-leaf" /><div><h2 className="text-lg font-bold leading-tight">{title}</h2><p className="mt-0.5 text-mute">{body}</p></div></div>
        <DocRow to="id" label="Valid ID" src={idSrc} />
        <DocRow to="nbi" label="NBI clearance" src={nbiSrc} />
        <p className="px-1 text-sm text-mute">Only you and our admin team can see these.</p>
        <form action={signOut}><Quiet type="submit" className="flex w-full items-center justify-center gap-2"><SignOut size={18} weight="bold" />Log out</Quiet></form>
      </main>
    </Phone>
  );
}
