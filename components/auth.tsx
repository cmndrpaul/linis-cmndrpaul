"use client";
import { ArrowLeft, Broom, EnvelopeSimple, GoogleLogo } from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { resendCode, signIn, signUp, verifyEmail } from "@/app/auth/actions";
import { authClient } from "@/lib/auth/client";
import { innerTitle } from "@/lib/styles";
import { Field, Photo, Primary, Quiet, ease } from "./ui";

export function Phone({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><div className="stage"><div className="phone flex flex-col">{children}</div></div></MotionConfig>;
}
export function PageBar({ title, back }: { title: string; back: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 px-3">
      <Link href={back} aria-label="Go back" className="grid size-11 place-items-center rounded-full bg-white/70"><ArrowLeft size={20} weight="bold" /></Link>
      <h1 className={`truncate ${innerTitle}`}>{title}</h1>
    </header>
  );
}
export function Problem({ children }: { children?: React.ReactNode }) {
  return <div aria-live="polite">{children && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="rounded-xl bg-[#fbe3dc] px-3 py-2 text-[15px] font-semibold text-rust">{children}</motion.p>}</div>;
}

export function Welcome() {
  const rise = (delay: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay, ease } });
  return (
    <Phone>
      <Photo id="regular" className="min-h-0 flex-1 rounded-b-[36px]" />
      <main className="p-5 pb-3">
        <motion.p {...rise(0.05)} className="flex items-center gap-2 text-lg font-bold"><span className="grid size-9 place-items-center rounded-xl bg-sun"><Broom size={21} weight="fill" /></span>Linis</motion.p>
        <motion.h1 {...rise(0.1)} className="mt-3 text-[34px] font-bold leading-[1.05] tracking-tight">Come home to a clean condo</motion.h1>
        <motion.p {...rise(0.15)} className="mt-2 text-mute">Pick a service and a time. We send a verified cleaner and handle the gate pass details.</motion.p>
        <motion.div {...rise(0.2)} className="mt-4 grid text-center font-semibold">
          <Link href="/auth/sign-up" className="grid h-12 place-items-center rounded-full bg-sun font-bold">Book a cleaner</Link>
          <Link href="/auth/sign-in" className="mt-1 grid h-11 place-items-center"><span>Already have an account? <u>Log in</u></span></Link>
          <Link href="/auth/sign-up?as=cleaner" className="grid h-11 place-items-center text-mute"><span>Want to work with us? <u>Apply as a cleaner</u></span></Link>
        </motion.div>
      </main>
    </Phone>
  );
}

export function AuthForm({ mode, cleaner }: { mode: "in" | "up"; cleaner: boolean }) {
  const [state, action, pending] = useActionState(mode === "up" ? signUp : signIn, null);
  const [google, setGoogle] = useState<"idle" | "busy" | "failed">("idle");
  const q = cleaner ? "?as=cleaner" : "";
  const withGoogle = async () => {
    setGoogle("busy");
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: cleaner ? "/cleaner/apply" : "/start" });
      if (error) setGoogle("failed");
    } catch { setGoogle("failed"); }
  };
  if (state?.verify && state.email) return <Verify email={state.email} cleaner={cleaner} />;
  return (
    <Phone>
      <PageBar title={mode === "in" ? "Welcome back" : cleaner ? "Apply as a cleaner" : "Create your account"} back="/" />
      <main className="noscroll grid content-start gap-3 overflow-y-auto px-4 pb-4 pt-2">
        {cleaner && mode === "up" && <p className="text-mute">First, create your account. Then we’ll ask for your mobile number.</p>}
        <Quiet onClick={withGoogle} disabled={google === "busy" || pending} className="flex h-12 items-center justify-center gap-2 disabled:opacity-60"><GoogleLogo size={20} weight="bold" />{google === "busy" ? "Opening Google…" : "Continue with Google"}</Quiet>
        <p className="text-center text-sm text-mute">or use your email</p>
        <form action={action} className="grid gap-3">
          {cleaner && <input type="hidden" name="as" value="cleaner" />}
          {mode === "up" && <Field label="Full name" name="name" autoComplete="name" required maxLength={80} defaultValue={state?.name} />}
          <Field label="Email" type="email" name="email" autoComplete="email" required defaultValue={state?.email} />
          <Field label="Password" type="password" name="password" autoComplete={mode === "up" ? "new-password" : "current-password"} required minLength={mode === "up" ? 8 : undefined} maxLength={128} placeholder={mode === "up" ? "At least 8 characters" : undefined} />
          <Problem>{state?.error ?? (google === "failed" ? "Google login didn’t open. Try again, or use your email." : undefined)}</Problem>
          <Primary type="submit" disabled={pending}>{pending ? "One moment…" : mode === "up" ? "Create account" : "Log in"}</Primary>
        </form>
        <div className="grid text-center font-semibold">
          {mode === "in" && <Link href="/auth/forgot-password" className="grid h-11 place-items-center underline">Forgot your password?</Link>}
          <Link href={(mode === "in" ? "/auth/sign-up" : "/auth/sign-in") + q} className="grid h-11 place-items-center"><span>{mode === "in" ? "New here? " : "Already have an account? "}<u>{mode === "in" ? "Create an account" : "Log in"}</u></span></Link>
        </div>
      </main>
    </Phone>
  );
}

/** Shown only when Neon Auth's "verify at sign-up" setting is on. */
function Verify({ email, cleaner }: { email: string; cleaner: boolean }) {
  const [state, action, pending] = useActionState(verifyEmail, null);
  const [until, setUntil] = useState(() => Date.now() + 60_000), [wait, setWait] = useState(60);
  const [sent, setSent] = useState<"" | "busy" | "sent" | "failed">("");
  // Counts by the clock, because phones pause timers while people are in their email app.
  useEffect(() => { const tick = () => setWait(Math.max(0, Math.ceil((until - Date.now()) / 1000))); tick(); const t = setInterval(tick, 1000); return () => clearInterval(t); }, [until]);
  const resend = async () => {
    setSent("busy");
    const ok = await resendCode(email).catch(() => false);
    setSent(ok ? "sent" : "failed"); if (ok) setUntil(Date.now() + 60_000);
  };
  const q = cleaner ? "?as=cleaner" : "";
  return (
    <Phone>
      <PageBar title="Check your email" back="/" />
      <main className="noscroll grid grid-cols-1 content-start gap-3 overflow-y-auto px-4 pb-4 pt-2">
        <p className="flex gap-2.5 rounded-2xl bg-mint p-3"><EnvelopeSimple size={23} weight="fill" className="shrink-0 text-leaf" /><span className="min-w-0">Enter the 6-number code we sent to <b className="[overflow-wrap:anywhere]">{email}</b>. If you don’t see it, <b>check your spam folder</b>.</span></p>
        <form action={action} className="grid gap-3">
          <input type="hidden" name="email" value={email} />
          {cleaner && <input type="hidden" name="as" value="cleaner" />}
          <label className="block text-sm font-semibold">Code
            <input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={12} className="num mt-1 h-14 w-full rounded-xl border border-line bg-white px-3 text-center text-2xl font-bold tracking-[0.3em]" /></label>
          <Problem>{state?.error ?? (sent === "failed" ? "We couldn’t send a new code. Wait a minute, then try again." : undefined)}</Problem>
          <Primary type="submit" disabled={pending}>{pending ? "Checking…" : "Verify email"}</Primary>
        </form>
        <Quiet onClick={resend} disabled={wait > 0 || sent === "busy"} className="num disabled:opacity-60">{sent === "busy" ? "Sending…" : wait > 0 ? `${sent === "sent" ? "New code sent. " : ""}Send again in ${wait}s` : "Send a new code"}</Quiet>
        {/* Plain links: a full page load clears this screen even when it opened on the same page. */}
        <p className="text-center text-sm text-mute">The code works for 5 minutes. <span className="whitespace-nowrap">Already verified? <a href={`/auth/sign-in${q}`} className="font-semibold text-ink underline">Log in</a></span></p>
        <a href={`/auth/sign-up${q}`} className="grid h-11 place-items-center font-semibold underline">Use a different email</a>
      </main>
    </Phone>
  );
}

export function Forgot() {
  const [s, setS] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  return (
    <Phone>
      <PageBar title="Reset your password" back="/auth/sign-in" />
      <main className="grid gap-3 px-4 pt-2">
        {s === "sent" ? <p className="flex gap-2.5 rounded-2xl bg-mint p-3"><EnvelopeSimple size={23} weight="fill" className="shrink-0 text-leaf" />If that email has an account, a reset link is on its way. It works for 1 hour.</p> : (
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault(); setS("busy");
            const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
            try { const { error } = await authClient.requestPasswordReset({ email, redirectTo: `${location.origin}/auth/reset-password` }); setS(error ? "failed" : "sent"); } catch { setS("failed"); }
          }}>
            <p className="text-mute">Enter your email and we’ll send you a link.</p>
            <Field label="Email" type="email" name="email" autoComplete="email" required />
            <Problem>{s === "failed" && "We couldn’t send the link. Wait a minute, then try again."}</Problem>
            <Primary type="submit" disabled={s === "busy"}>{s === "busy" ? "Sending…" : "Send reset link"}</Primary>
          </form>)}
      </main>
    </Phone>
  );
}

export function Reset({ token }: { token?: string }) {
  const [s, setS] = useState<"idle" | "busy" | "done" | "failed">("idle");
  return (
    <Phone>
      <PageBar title="Choose a new password" back="/auth/sign-in" />
      <main className="grid gap-3 px-4 pt-2">
        {!token ? <><Problem>This reset link is not valid or has expired.</Problem><Link href="/auth/forgot-password" className="grid h-12 place-items-center rounded-full bg-sun font-bold">Get a new link</Link></>
          : s === "done" ? <><p className="rounded-2xl bg-mint p-3">Your password is changed.</p><Link href="/auth/sign-in" className="grid h-12 place-items-center rounded-full bg-sun font-bold">Log in</Link></> : (
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault(); setS("busy");
            const newPassword = String(new FormData(e.currentTarget).get("password"));
            try { const { error } = await authClient.resetPassword({ newPassword, token }); setS(error ? "failed" : "done"); } catch { setS("failed"); }
          }}>
            <Field label="New password" type="password" name="password" autoComplete="new-password" required minLength={8} maxLength={128} placeholder="At least 8 characters" />
            <Problem>{s === "failed" && "That didn’t work. The link may have expired, so request a new one."}</Problem>
            <Primary type="submit" disabled={s === "busy"}>{s === "busy" ? "Saving…" : "Save password"}</Primary>
          </form>)}
      </main>
    </Phone>
  );
}
