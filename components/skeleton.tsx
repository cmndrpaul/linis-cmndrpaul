import { Split } from "./split";

/** Grey shapes shown while a page loads. No hooks here, so loading.tsx files can use them too. */
const Bone = ({ className }: { className: string }) => <span className={`block rounded-xl bg-line/70 ${className}`} />;
const pulse = "motion-safe:animate-pulse";

/** The side menu on desktop. */
const SideBones = () => <div className={`hidden w-60 shrink-0 border-r border-line bg-surface px-6 pt-6 lg:block ${pulse}`}><Bone className="mb-8 h-8 w-24" />{[0, 1, 2, 3].map((i) => <Bone key={i} className="mb-6 h-5 w-32" />)}</div>;

/** The customer home before it has loaded. */
export function AppSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="frame flex h-dvh overflow-hidden"><SideBones />
      <div className={`flex-1 px-4 pt-5 sm:wide lg:pt-8 ${pulse}`}>
        <div className="flex h-11 items-center justify-between"><Bone className="h-5 w-44" /><Bone className="size-11 rounded-full!" /></div>
        <Bone className="mt-4 h-7 w-3/4" /><Bone className="mt-4 h-11 rounded-full!" />
        <Bone className="mb-3 mt-6 h-5 w-24" />
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5 lg:gap-4">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="rounded-2xl bg-surface p-1.5"><Bone className="h-28 sm:h-40" /><Bone className="mx-1.5 mt-3 h-4 w-24" /><Bone className="mx-1.5 mb-3 mt-2 h-4 w-16" /></div>)}</div>
      </div>
    </div>
  );
}

/** The cleaner's jobs before they have loaded. */
export function JobsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="frame flex h-dvh overflow-hidden"><SideBones />
      <div className={`flex-1 px-4 sm:wide ${pulse}`}>
        <div className="flex items-center justify-between pb-3 pt-6 lg:pt-8"><Bone className="h-7 w-32" /><Bone className="size-11 rounded-full!" /></div>
        <Bone className="mb-3 h-12 rounded-full! sm:max-w-sm" />
        <div className="grid gap-2.5 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="grid gap-2.5 rounded-2xl bg-surface p-3.5"><Bone className="h-5 w-32" /><Bone className="h-4 w-40" /><Bone className="h-4 w-56" /><Bone className="h-12 rounded-full!" /></div>)}</div>
      </div>
    </div>
  );
}

/** Login and sign-up before they have loaded. */
export function FormSkeleton() {
  return (
    <Split><div className="phone" role="status" aria-label="Loading">
      <div className={`flex h-full flex-col px-4 pb-[66px] min-[520px]:pb-6 roomy:px-8 roomy:pb-32 roomy:pt-5 lg:mx-auto lg:w-[27rem] lg:justify-center lg:gap-5 lg:px-4! lg:py-0! ${pulse}`}>
        <div className="mt-2.5 flex h-14 shrink-0 items-center gap-2"><Bone className="size-11 rounded-full!" /><Bone className="h-6 w-40" /></div>
        <div className="my-auto grid gap-3 roomy:gap-5 roomy:pt-5 lg:my-0 lg:gap-4! lg:pt-0!"><Bone className="h-12 rounded-full!" /><Bone className="h-16" /><Bone className="h-16" /><Bone className="h-12 rounded-full!" /></div>
      </div>
    </div></Split>
  );
}

/** Any admin list. The title and menu stay in place around it. */
export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading" className={`grid gap-2.5 ${pulse}`}>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className="flex items-center gap-4 rounded-2xl bg-surface p-4"><div className="grid flex-1 gap-2"><Bone className="h-4 w-2/5" /><Bone className="h-4 w-3/5" /></div><Bone className="h-10 w-24 rounded-full!" /></div>)}
    </div>
  );
}
