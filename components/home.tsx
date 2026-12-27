"use client";
import { ArrowLeft, CaretDown, CaretRight, CheckCircle, Clock, MagnifyingGlass, MapPin, ShieldCheck, Star } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { SIZES, type Service, type Size, dateLabel, hrs, isPast, peso, timeLabel, unitLabel } from "@/lib/data";
import { useApp } from "@/lib/store";
import { UnitPicker } from "./units";
import { Badge, Chip, Photo, Press, Price, TopBar, Primary, ease, serviceIcon } from "./ui";

function Rating({ s, count = false }: { s: Service; count?: boolean }) {
  if (s.rating === null) return null;
  return <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold"><Star size={14} weight="fill" className="text-[#d9a400]" />{s.rating}{count && <span className="font-medium text-mute">({s.reviews})</span>}</span>;
}

export function Home() {
  const { unit, size, go, bookings, services, user } = useApp();
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(false);
  const next = bookings.filter((b) => !isPast(b.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const list = services.filter((s) => (s.name + s.blurb + s.includes.join()).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-28 pt-3">
        <Press onClick={() => setPick(true)} className="flex h-11 max-w-full items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white"><MapPin size={19} weight="fill" className="text-leaf" /></span>
          <span className="truncate font-bold">{unit ? unitLabel(unit) : "Add your condo unit"}</span><CaretDown size={15} weight="bold" className="shrink-0" />
        </Press>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight">What needs cleaning, {user.name.split(" ")[0]}?</h1>
        <label className="mt-2.5 flex h-11 items-center gap-2 rounded-full border border-line bg-white px-4">
          <MagnifyingGlass size={19} className="text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search services" placeholder="Search grout, windows, dust" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-mute" />
        </label>
        {next && !q && (
          <Press onClick={() => go({ name: "status", bookingId: next.id })} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-ink px-3.5 py-2.5 text-white">
            <span className="min-w-0 flex-1"><span className="block font-bold">{next.serviceName}, {dateLabel(next.date)}</span><span className="block truncate text-sm text-white/75">{timeLabel(next.time)}, {next.cleaner ? `with ${next.cleaner}` : `Unit ${next.unit.number}`}</span></span>
            <Badge status={next.status} /><CaretRight size={16} weight="bold" />
          </Press>
        )}
        <div className="mb-2 mt-4 flex items-baseline justify-between"><h2 className="text-lg font-bold">Services</h2><span className="text-sm text-mute">Prices for {unit ? "your" : "a"} {size}</span></div>
        <div className="grid grid-cols-2 gap-2.5">
          {list.map((s, i) => {
            const I = serviceIcon(s.id);
            return (
              <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: i * 0.04, ease }}>
                <Press onClick={() => go({ name: "service", id: s.id }, "fade")} className="flex size-full flex-col justify-start rounded-2xl bg-white p-1.5">
                  <Photo id={s.id} shared className="h-28 w-full shrink-0 rounded-xl" />
                  <span className="block w-full px-1.5 pb-1 pt-2">
                    <span className="flex items-center gap-1.5 text-[15px] font-bold leading-tight"><I size={17} weight="fill" className="shrink-0 text-leaf" />{s.name}</span>
                    <span className="mt-1 flex items-center justify-between"><b className="num text-lg">{peso(s.price[size] ?? 0)}</b><Rating s={s} /></span>
                    <span className="flex items-center gap-1 text-sm text-mute"><Clock size={14} />{hrs(s.minutes[size] ?? 0)}</span>
                  </span>
                </Press>
              </motion.div>
            );
          })}
        </div>
        {!list.length && <p className="py-6 text-center text-mute">No service matches “{q}”. Try “windows” or “dust”.</p>}
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-mint px-3 py-2.5 text-[15px]"><ShieldCheck size={22} weight="fill" className="shrink-0 text-leaf" />Every cleaner passes an ID and NBI clearance check.</p>
      </div>
      <UnitPicker open={pick} onClose={() => setPick(false)} />
    </>
  );
}

export function ServiceDetails({ id }: { id: string }) {
  const { back, go, services, size: mine } = useApp();
  const [size, setSize] = useState<Size>(mine);
  const s = services.find((x) => x.id === id);
  if (!s) return <TopBar title="Service not available" onBack={() => back()} />;
  return (
    <>
      <div className="noscroll flex-1 overflow-y-auto pb-4">
        <div className="relative">
          <Photo id={s.id} shared className="h-60 w-full rounded-b-3xl" />
          <Press onClick={() => back("fade")} aria-label="Go back" className="absolute left-3 top-3 grid size-11 place-items-center rounded-full bg-white"><ArrowLeft size={20} weight="bold" /></Press>
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08, ease }} className="px-4 pt-3">
          <div className="flex items-start justify-between gap-3"><h1 className="text-[27px] font-bold leading-tight tracking-tight">{s.name}</h1><span className="mt-2"><Rating s={s} count /></span></div>
          <p className="text-mute">{s.blurb}</p>
          <h2 className="mb-1.5 mt-3 font-bold">See the price for your unit size</h2>
          <div className="grid grid-cols-4 gap-2">{SIZES.map((z) => <Chip key={z} on={z === size} onClick={() => setSize(z)} className="h-11 text-[15px]">{z}</Chip>)}</div>
          <h2 className="mb-1 mt-4 font-bold">What we do</h2>
          <ul>{s.includes.map((t) => <li key={t} className="flex items-center gap-2 py-1"><CheckCircle size={20} weight="fill" className="shrink-0 text-leaf" />{t}</li>)}</ul>
          <p className="mt-2 text-[15px] text-mute">Cleaners bring their own tools and supplies. Someone should be home to let them in.</p>
        </motion.div>
      </div>
      <footer className="flex items-center gap-4 border-t border-line bg-white px-4 py-3">
        <div><Price value={s.price[size] ?? 0} className="block text-2xl font-bold leading-none" /><span className="text-sm text-mute">{size}, {hrs(s.minutes[size] ?? 0)}</span></div>
        <Primary className="flex-1" onClick={() => go({ name: "book", id })}>Choose a schedule</Primary>
      </footer>
    </>
  );
}
