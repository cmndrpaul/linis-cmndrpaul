"use client";
import { CheckCircle, IdentificationCard, SealCheck, Star } from "@phosphor-icons/react";
import type { Person, Work } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { AlertsPage, AlwaysOn, DeviceAlerts } from "./alerts";
import { ProfilePage, type SettingsPage } from "./profile";

/** The cleaner's Profile page: how their work is going, instead of the customer's units. */
export function CleanerProfile({ user, work, go, say }: { user: Person; work: Work; go: (page: SettingsPage) => void; say: (text: string) => void }) {
  const t = useT();
  const rated = work.stars.reduce((sum, n) => sum + n, 0), average = work.stars.reduce((sum, n, i) => sum + n * (i + 1), 0) / rated;
  const fact = "grid content-start justify-items-center gap-0.5 px-1 text-center", big = "num flex h-8 items-center gap-1 text-xl font-bold", small = "text-sm leading-tight text-mute";
  return (
    <ProfilePage user={user} go={go} say={say} badge={<><SealCheck size={16} weight="fill" />{t("Approved cleaner")}</>}>
      <h2 className="mb-2 mt-5 text-lg font-bold">{t("Your work")}</h2>
      <section className="rounded-2xl bg-surface p-3.5">
        <div className="grid grid-cols-3 divide-x divide-line">
          <p className={fact}><span className={big}>{work.cleans}</span><span className={small}>{t(work.cleans === 1 ? "job done" : "jobs done")}</span></p>
          <p className={fact}><span className={big}>{rated ? <><Star size={18} weight="fill" className="text-star" />{average.toFixed(1)}</> : "–"}</span><span className={small}>{t("rating")}</span></p>
          <p className={fact}><span className={`${big} text-base!`}>{work.joined}</span><span className={small}>{t("joined")}</span></p>
        </div>
        <div className="mt-3.5 border-t border-line pt-3">
          {rated ? <ul className="grid gap-1.5">{[5, 4, 3, 2, 1].map((n) => { const count = work.stars[n - 1]; return (
            <li key={n} aria-label={t("{n} stars: {count}", { n, count })} className="num flex items-center gap-2.5 text-sm font-semibold"><span className="flex w-7 items-center gap-1">{n}<Star size={13} weight="fill" className="text-star" /></span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-idle"><span className="block h-full rounded-full bg-sun" style={{ width: `${(count / rated) * 100}%` }} /></span><span className="w-6 text-right text-mute">{count}</span></li>); })}</ul>
            : <p className="text-balance text-center text-[15px] text-mute">{t("Your ratings show here once a customer rates your work.")}</p>}
        </div>
      </section>

      <h2 className="mb-2 mt-5 text-lg font-bold">{t("Your documents")}</h2>
      <section className="divide-y divide-line rounded-2xl bg-surface px-3.5">{["Valid ID", "NBI clearance"].map((d) => (
        <p key={d} className="flex h-13 items-center gap-3"><IdentificationCard size={22} className="shrink-0 text-leaf" /><span className="flex-1 font-semibold">{t(d)}</span><span className="flex items-center gap-1 text-[15px] font-semibold text-leaf"><CheckCircle size={18} weight="fill" />{t("Checked")}</span></p>))}</section>
      <p className="mt-2 text-sm text-mute">{t("Only you and our admin team can see these.")}</p>
    </ProfilePage>
  );
}

export function CleanerAlerts({ user, back }: { user: string; back: () => void }) {
  return (
    <AlertsPage back={back} note="You’ll always see open jobs and updates in your Jobs tab too.">
      <DeviceAlerts user={user} text="See updates even when Linis is closed." />
      <AlwaysOn label="New jobs and changes" text="When there’s a new job you can take, or when yours is moved or cancelled" />
    </AlertsPage>
  );
}
