"use client";
import { X } from "@phosphor-icons/react";
import { addDayOff, removeDayOff, saveHours } from "@/app/cleaner/schedule-actions";
import { DAYS_OFF_AHEAD, HOURS, WEEK, dateLabel, dayAt, timeLabel } from "@/lib/data";
import type { Schedule } from "@/lib/ops";
import { useT } from "@/lib/i18n";
import { input } from "@/lib/styles";
import { Act } from "./act";
import { Edit } from "./edit";

const pick = "h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-1.5 text-base max-[374px]:appearance-none max-[374px]:[text-align-last:center] min-[375px]:px-2";
const short = (t: string) => timeLabel(t).replace(":00", "");

export function ScheduleTab({ hours, off }: Schedule) {
  const t = useT();
  return (
    <>
      <section className="rounded-2xl bg-surface p-3.5">
        <h2 className="mb-1 text-lg font-bold">{t("Weekly hours")}</h2>
        <Edit action={saveHours} name="weekly hours" version={JSON.stringify(hours)}>
          <ul className="mb-2 divide-y divide-line">{WEEK.map(([d, name]) => { const h = hours.find((x) => x.weekday === d); return (
            <li key={d} className="group flex h-14 items-center gap-2">
              <label className="flex h-11 w-[5.75rem] min-[375px]:w-[6.5rem] shrink-0 cursor-pointer items-center gap-2.5 font-semibold">
                <input type="checkbox" name={`on-${d}`} defaultChecked={!!h} aria-label={`Work on ${name}`} className="relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-off transition-colors duration-200 before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-surface before:transition-transform before:duration-200 checked:bg-sun checked:before:translate-x-4 checked:before:bg-night" />{name.slice(0, 3)}</label>
              <span className="hidden min-w-0 flex-1 items-center gap-1 min-[375px]:gap-1.5 group-has-[input:checked]:flex">
                <select name={`from-${d}`} defaultValue={h?.starts ?? "08:00"} aria-label={`${name} start`} className={pick}>{HOURS.slice(0, -2).map((x) => <option key={x} value={x}>{short(x)}</option>)}</select><span className="text-sm text-mute">{t("to")}</span>
                <select name={`to-${d}`} defaultValue={h?.ends ?? "17:00"} aria-label={`${name} end`} className={pick}>{HOURS.slice(2).map((x) => <option key={x} value={x}>{short(x)}</option>)}</select></span>
              <span className="text-mute group-has-[input:checked]:hidden">{t("Day off")}</span>
            </li>); })}</ul>
        </Edit>
      </section>
      <div className="grid grid-cols-1 gap-2.5 lg:gap-4"><section className="rounded-2xl bg-surface p-3.5">
        <h2 className="mb-1 text-lg font-bold">{t("Days off")}</h2>
        <Act key={off.join()} action={addDayOff} label="Add" name="day off" className="h-11 w-20 shrink-0 rounded-full bg-sun">
          <input type="date" name="day" required min={dayAt(0)} max={dayAt(DAYS_OFF_AHEAD)} aria-label="Date" className={input} /></Act>
        {off.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{off.map((d) => (
          <li key={d} className="flex items-center rounded-full bg-mint pl-3.5"><span className="num text-[15px] font-semibold">{dateLabel(d)}</span>
            <form action={async (f) => { await removeDayOff(null, f); }}><input type="hidden" name="day" value={d} /><button aria-label={`Remove ${dateLabel(d)}`} className="grid size-11 place-items-center"><X size={16} weight="bold" /></button></form></li>))}</ul>}
      </section></div>
      <p className="px-1 text-sm text-mute">{t("You can only take jobs that fit fully inside these hours.")}</p>
    </>
  );
}
