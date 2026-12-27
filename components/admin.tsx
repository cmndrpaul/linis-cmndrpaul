import Link from "next/link";
import { signOut } from "@/app/auth/actions";

export function AdminFrame({ at, counts, email, children }: { at: "bookings" | "cleaners"; counts: { assign: number; pending: number }; email: string; children: React.ReactNode }) {
  const tab = (id: typeof at, href: string, label: string, n: number) => (
    <Link href={href} aria-current={at === id ? "page" : undefined} className={`flex h-14 items-center gap-1.5 border-b-[3px] px-1 font-semibold ${at === id ? "border-sun" : "border-transparent text-mute"}`}>
      {label}{n > 0 && <span className="num rounded-full bg-rust px-1.5 text-[13px] text-white">{n}</span>}</Link>
  );
  return (
    <div className="min-h-dvh bg-[#eef5f2]">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-line bg-white px-4"><b className="hidden text-lg sm:block">Linis admin</b>
        <nav aria-label="Admin" className="flex flex-1 gap-4">{tab("bookings", "/admin", "Bookings", counts.assign)}{tab("cleaners", "/admin/cleaners", "Cleaners", counts.pending)}</nav>
        <form action={signOut} className="flex items-center gap-3"><span className="hidden text-mute md:inline">{email}</span><button className="h-11 font-semibold underline">Log out</button></form></header>
      <main className="mx-auto max-w-6xl p-3 sm:p-4">{children}</main>
    </div>
  );
}
