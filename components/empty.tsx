import type { Icon } from "@phosphor-icons/react";

/** Our picture style: a large icon in a circle, with a small one on its corner. */
export function Art({ I, Small, small = false }: { I: Icon; Small: Icon; small?: boolean }) {
  return (
    <div aria-hidden className={`relative mb-4 ${small ? "size-20" : "size-28"}`}>
      <span className="grid size-full place-items-center rounded-full bg-mint"><I size={small ? 40 : 56} weight="duotone" className="text-leaf" /></span>
      <span className={`absolute -bottom-1 -right-1 grid place-items-center rounded-full bg-sun ${small ? "size-8" : "size-11"}`}><Small size={small ? 17 : 23} weight="fill" /></span>
      <span className="absolute -left-3 top-3 size-3 rounded-full bg-sun" /><span className="absolute -right-3 top-5 size-2 rounded-full bg-leaf" /><span className="absolute -left-2 bottom-3 size-2 rounded-full bg-info/50" />
    </div>
  );
}

/**
 * What a list shows when there is nothing in it: a picture made from our icons, what's missing, and what to do next.
 * It sits in the middle of the space left in a flex column. Use `emptyPage` or `emptyCard` from lib/styles.ts to give it that space.
 * No hooks here, so server pages can use it too. They import their icons from "@phosphor-icons/react/dist/ssr".
 */
export function Empty({ I, Small, title, text, small = false, children }: { I: Icon; Small: Icon; title: string; text: string; small?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`m-auto grid w-full max-w-xs grid-cols-1 justify-items-center text-center ${small ? "py-3" : "py-6"}`}>
      <Art I={I} Small={Small} small={small} />
      <h2 className="max-w-full text-lg font-bold [overflow-wrap:anywhere]">{title}</h2>
      <p className="mt-0.5 text-balance text-mute">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
