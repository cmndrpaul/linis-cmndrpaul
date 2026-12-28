"use client";
import { ArrowLeft, Broom, CaretDown, CaretRight, CheckCircle, Clock, Leaf, MagnifyingGlass, MapPin, ShieldCheck, Star } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { SIZES, type Service, type Size, dateLabel, hrs, isPast, peso, timeLabel, unitLabel } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { searchServices } from "@/lib/search";
import { useApp } from "@/lib/store";
import { Empty } from "./empty";
import { UnitPicker } from "./units";
import { Avatar, Badge, Chip, Photo, Press, Price, TopBar, Primary, Quiet, ease, serviceIcon } from "./ui";
import { emptyPage, pageTitle } from "@/lib/styles";

function Rating({ s, count = false }: { s: Service; count?: boolean }) {
  if (s.rating === null) return null;
  return <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold"><Star size={14} weight="fill" className="text-star" />{s.rating}{count && <span className="font-medium text-mute">({s.reviews})</span>}</span>;
}

export function Home() {
  const { unit, size, go, reset, bookings, services, user, q, setQ } = useApp(), t = useT();
  const [pick, setPick] = useState(false);
  const next = bookings.filter((b) => !isPast(b.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const list = searchServices(services, q, t);
  return (
    <>
      <div className={`noscroll flex-1 overflow-y-auto px-4 pb-28 pt-5 sm:wide lg:pb-8 lg:pt-8 ${list.length ? "" : emptyPage}`}>
        <div data-still className="flex items-center justify-between gap-3">
          <Press onClick={() => setPick(true)} className="flex h-11 min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface"><MapPin size={19} weight="fill" className="text-leaf" /></span>
            <span className="truncate font-bold">{unit ? unitLabel(unit) : t("Add your condo unit")}</span><CaretDown size={15} weight="bold" className="shrink-0" />
          </Press>
          <Press onClick={() => reset({ name: "profile" })} aria-label={t("Your profile")} className="shrink-0 rounded-full"><Avatar user={user} className="size-11" /></Press>
        </div>
        <h1 data-still className={`mt-2 text-balance ${pageTitle}`}>{t("What do you need, {name}?", { name: user.name.split(" ")[0] })}</h1>
        <label data-still className="mt-2.5 flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 transition-colors focus-within:border-leaf lg:mt-4 lg:h-12">
          <MagnifyingGlass size={19} className="text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Search services")} placeholder={t("Search plumbing, aircon")} className="min-w-0 flex-1 bg-transparent outline-none! placeholder:text-mute" />
        </label>
        {next && !q && (
          <Press onClick={() => go({ name: "status", bookingId: next.id })} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-ink px-3.5 py-2.5 text-surface">
            <span className="min-w-0 flex-1"><span className="block truncate font-bold">{t(next.serviceName)}</span><span className="block text-sm text-surface/75">{dateLabel(next.date)}, {timeLabel(next.time)}</span></span>
            <Badge status={next.status} /><CaretRight size={16} weight="bold" />
          </Press>
        )}
        <div className="mb-2 mt-4 flex items-baseline justify-between"><h2 className="text-lg font-bold">{t("Services")}</h2><span className="text-sm text-mute">{t(unit ? "Prices for your {size}" : "Prices for a {size}", { size })}</span></div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5 lg:gap-4">
          {list.map((s, i) => {
            const I = serviceIcon(s.id, s.name);
            return (
              <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: i * 0.04, ease }}>
                <Press onClick={() => go({ name: "service", id: s.id }, "fade")} className="flex size-full flex-col justify-start rounded-2xl bg-surface p-1.5">
                  <Photo id={s.id} src={s.photo} name={t(s.name)} shared later={i > 3} className="h-28 w-full shrink-0 rounded-xl sm:h-40" />
                  <span className="block w-full px-1.5 pb-1 pt-2">
                    <span className="flex items-center gap-1.5 text-[15px] font-bold leading-tight"><I size={17} weight="fill" className="shrink-0 text-leaf" />{t(s.name)}</span>
                    <span className="mt-1 flex items-center justify-between"><b className="num text-lg">{peso(s.price[size] ?? 0)}</b><Rating s={s} /></span>
                    <span className="flex items-center gap-1 text-sm text-mute"><Clock size={14} />{hrs(s.minutes[size] ?? 0)}</span>
                  </span>
                </Press>
              </motion.div>
            );
          })}
        </div>
        {!list.length && (services.length
          ? <Empty small I={MagnifyingGlass} Small={Broom} title={t("No match for “{q}”", { q: q.trim() })} text={t("Try “aircon” or “sofa”, or see every service.")}><Quiet className="px-6" onClick={() => setQ("")}>{t("Clear search")}</Quiet></Empty>
          : <Empty I={Broom} Small={Leaf} title={t("No services right now")} text={t("We’re updating our menu. Please check back soon.")} />)}
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-mint px-3 py-2.5 text-[15px]"><ShieldCheck size={22} weight="fill" className="shrink-0 text-leaf" />{t("Every cleaner passes an ID and NBI clearance check.")}</p>
      </div>
      <UnitPicker open={pick} onClose={() => setPick(false)} />
    </>
  );
}

export function ServiceDetails({ id }: { id: string }) {
  const { back, go, services, size: mine } = useApp(), t = useT();
  const [size, setSize] = useState<Size>(mine);
  const s = services.find((x) => x.id === id);
  if (!s) return <><TopBar title={t("Service not available")} onBack={() => back()} /><Empty I={Broom} Small={Leaf} title={t("We don’t offer this right now")} text={t("Go back to see our other services.")} /></>;
  return (
    <>
      <div className="noscroll flex-1 overflow-y-auto pb-4 lg:grid lg:grid-cols-2 lg:content-start lg:gap-8 lg:wide lg:pt-8">
        <div className="relative">
          <Photo id={s.id} src={s.photo} name={t(s.name)} shared big className="h-60 w-full rounded-b-3xl sm:h-80 lg:h-[26rem] lg:rounded-3xl" />
          <Press onClick={() => back("fade")} aria-label={t("Go back")} className="absolute left-3 top-3 grid size-11 place-items-center rounded-full bg-surface"><ArrowLeft size={20} weight="bold" /></Press>
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08, ease }} className="px-4 pt-3 sm:slim lg:px-0! lg:pt-0">
          <div className="flex items-start justify-between gap-3"><h1 className="text-[27px] font-bold leading-tight tracking-tight">{t(s.name)}</h1><span className="mt-2"><Rating s={s} count /></span></div>
          <p className="text-mute">{t(s.blurb)}</p>
          <h2 className="mb-1.5 mt-3 font-bold">{t("See the price for your unit size")}</h2>
          <div className="grid grid-cols-4 gap-2">{SIZES.map((z) => <Chip key={z} on={z === size} onClick={() => setSize(z)} className="h-11 text-[15px]">{z}</Chip>)}</div>
          <h2 className="mb-1 mt-4 font-bold">{t("What we do")}</h2>
          <ul>{s.includes.map((x) => <li key={x} className="flex items-center gap-2 py-1"><CheckCircle size={20} weight="fill" className="shrink-0 text-leaf" />{t(x)}</li>)}</ul>
          <p className="mt-2 text-[15px] text-mute">{t(s.extras ? "Cleaners bring their own tools and supplies. Someone should be home to let them in." : "They bring their own tools. Someone should be home to let them in.")}</p>
        </motion.div>
      </div>
      <footer className="flex items-center gap-4 border-t border-line bg-surface px-4 py-3 sm:slim lg:wide">
        <div><Price value={s.price[size] ?? 0} className="block text-2xl font-bold leading-none" /><span className="text-sm text-mute">{size}, {hrs(s.minutes[size] ?? 0)}</span></div>
        <Primary className="flex-1 lg:ml-auto lg:max-w-sm" onClick={() => go({ name: "book", id })}>{t("Choose a schedule")}</Primary>
      </footer>
    </>
  );
}
