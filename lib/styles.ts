/** Shared by server and client components, so it lives outside "use client" files. */
export const input = "block h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base font-normal [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none";
/** Floating bottom bar, shared by the customer and admin apps. Screens under it need about pb-28. */
export const floatingBar = "glass inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-20 mx-auto grid h-[68px] max-w-md auto-cols-fr grid-flow-col max-[374px]:auto-cols-auto rounded-full p-1.5";
export const floatingItem = "relative flex flex-col items-center justify-center rounded-full text-center text-xs font-semibold max-[359px]:text-[11px]";

/** Page titles: main tabs, and inner pages that sit next to a back button. */
export const pageTitle = "text-[26px] font-bold leading-tight tracking-tight";
export const innerTitle = "text-[22px] font-bold leading-tight tracking-tight max-[374px]:text-xl";

/** Added to a scrolling area, or used as a card in the admin app, so an empty list's message sits in the middle. */
export const emptyPage = "flex flex-col *:shrink-0";
export const emptyCard = "flex min-h-[calc(100dvh-15.5rem)] flex-col rounded-2xl bg-surface p-4 lg:min-h-[calc(100dvh-10rem)]";
