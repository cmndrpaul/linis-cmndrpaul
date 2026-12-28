"use client";
import { Broom } from "@phosphor-icons/react";
import Link from "next/link";

/**
 * The pages before logging in. On desktop: the logo at the top, the content on the left and a big photo on the right.
 * Below 1024 px it's the usual full screen or card, without the logo and photo. `corner` sits at the top right.
 * The sizes are under .split in app/globals.css. The photo is a CSS background, so phones never download it.
 */
export function Split({ corner, children }: { corner?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="stage split">
      <header className="absolute inset-x-10 top-4 z-10 hidden h-11 items-center justify-between lg:flex">
        <Link href="/" className="flex items-center gap-2.5 rounded-xl text-xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-sun"><Broom size={23} weight="fill" /></span>Linis</Link>{corner}
      </header>
      {children}
      <div role="img" aria-label="Bright, tidy condo living room" className="split-photo" />
    </div>
  );
}
