"use client";
import { ArrowLeft, Broom, EnvelopeSimple, Money, ShieldCheck, Tag } from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { resendCode, signIn, signUp, verifyEmail } from "@/app/auth/actions";
import { authClient } from "@/lib/auth/client";
import { useBack } from "@/lib/back";
import { peso } from "@/lib/data";
import { innerTitle } from "@/lib/styles";
import { Split } from "./split";
import { Field, Photo, Primary, Problem, Quiet, ease } from "./ui";

/** One form on its own: full screen on phones, a card in the middle on bigger screens. */
export function Phone({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><div className="stage"><div data-frame className="phone flex flex-col">{children}</div></div></MotionConfig>;
}
/** The same, but with the photo beside it on desktop. */
export function Door({ corner, children }: { corner?: React.ReactNode; children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><Split corner={corner}><div data-frame className="phone flex flex-col">{children}</div></Split></MotionConfig>;
}
export function PageBar({ title, back }: { title: string; back: string }) {
  return (
    <header className="form-bar mt-2.5 flex h-14 shrink-0 items-center gap-2 px-3 roomy:mt-4 roomy:gap-3 roomy:px-7">
      <Link href={back} aria-label="Go back" className="grid size-11 place-items-center rounded-full bg-surface/70"><ArrowLeft size={20} weight="bold" /></Link>
      <h1 className={`truncate ${innerTitle}`}>{title}</h1>
    </header>
  );
}
/** Puts a form in the middle of the screen on phones. Long forms still scroll from the top. The bottom space matches the title bar. */
export function Middle({ children }: { children: React.ReactNode }) {
  return <main className="form-body noscroll flex min-h-0 grow flex-col overflow-y-auto px-4 pb-[66px] pt-2 min-[520px]:pb-4 roomy:px-8 roomy:pb-6 roomy:pt-5"><div className="my-auto grid shrink-0 grid-cols-1 gap-3 roomy:gap-5 roomy:[&_form]:gap-5">{children}</div></main>;
}
/** Google's own logo, in its own colours, as Google asks for on login buttons. */
const GoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden className="shrink-0">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** `from` is the lowest price of a regular clean. */
export function Welcome({ from }: { from: number | null }) {
  useBack(0, () => {}); // so the pages from before logging out are not behind this one
  const rise = (delay: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay, ease } });
  const facts = [{ I: ShieldCheck, text: "ID and NBI clearance checked" }, ...(from ? [{ I: Tag, text: `Regular clean from ${peso(from)}` }] : []), { I: Money, text: "Pay in cash after the clean" }];
  return (
    <Door corner={<Link href="/auth/sign-in" className="grid h-11 place-items-center rounded-full border border-line bg-surface px-5 text-[15px] font-bold">Log in</Link>}>
      <Photo id="regular" big className="min-h-0 flex-1 rounded-b-[36px] min-[520px]:grow-0 min-[520px]:basis-80 lg:hidden" />
      <motion.p {...rise(0.05)} className="glass absolute left-4 top-4 flex items-center gap-2 rounded-2xl p-1.5 pr-3.5 text-lg font-bold lg:hidden"><span className="grid size-9 place-items-center rounded-xl bg-sun"><Broom size={21} weight="fill" /></span>Linis</motion.p>
      <main className="p-5 pb-3 lg:my-auto lg:px-10 lg:py-0">
        <motion.h1 {...rise(0.1)} className="text-[34px] font-bold leading-[1.05] tracking-tight lg:text-[clamp(3rem,4.4vw,4.75rem)] lg:leading-[1.1] lg:tracking-[-.035em]">Come home to<br /> a clean condo</motion.h1>
        <motion.p {...rise(0.15)} className="mt-2 text-mute lg:mt-4 lg:max-w-[27rem] lg:text-lg lg:leading-normal">Pick a service and a time. We send a verified cleaner and handle the gate pass details.</motion.p>
        <motion.ul {...rise(0.18)} className="mt-3 grid gap-1.5 text-[15px] font-semibold [@media(max-height:479px)]:hidden lg:mt-5 lg:gap-2.5">{facts.map(({ I, text }) => <li key={text} className="num flex items-center gap-2.5"><I size={20} weight="bold" className="shrink-0 text-leaf" />{text}</li>)}</motion.ul>
        <motion.div {...rise(0.2)} className="mt-4 grid text-center font-semibold lg:mt-6 lg:max-w-[22.5rem] lg:text-left">
          <Link href="/auth/sign-up" className="grid h-12 place-items-center rounded-full bg-sun font-bold lg:h-13">Book a cleaner</Link>
          <Link href="/auth/sign-in" className="mt-1 grid h-11 place-items-center text-[15px] lg:hidden"><span className="font-medium">Already have an account? <u className="font-bold">Log in</u></span></Link>
          <Link href="/auth/sign-up?as=cleaner" className="-mt-1 grid h-11 place-items-center text-sm text-mute lg:mt-3 lg:justify-self-start lg:text-[15px]"><span className="font-medium">Want to work with us? <u className="font-semibold lg:text-ink">Apply as a cleaner</u></span></Link>
        </motion.div>
      </main>
    </Door>
  );
}

/** A password box with a button to show what was typed. */
function Password({ mode }: { mode: "in" | "up" }) {
  const [shown, setShown] = useState(false), up = mode === "up";
  return (
    <div className="relative [&_input]:pr-18">
      <Field label="Password" type={shown ? "text" : "password"} name="password" autoComplete={up ? "new-password" : "current-password"} required minLength={up ? 8 : undefined} maxLength={128} placeholder={up ? "At least 8 characters" : undefined} />
      <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className="absolute bottom-0 right-1 grid h-12 place-items-center rounded-xl px-3 text-[15px] font-semibold text-leaf">{shown ? "Hide" : "Show"}</button>
    </div>
  );
}

export function AuthForm({ mode, cleaner }: { mode: "in" | "up"; cleaner: boolean }) {
  const [state, action, pending] = useActionState(mode === "up" ? signUp : signIn, null);
  const [google, setGoogle] = useState<"idle" | "busy" | "failed">("idle");
  const q = cleaner ? "?as=cleaner" : "";
  const withGoogle = async () => {
    setGoogle("busy");
    try {
      const { error } = await (await authClient()).signIn.social({ provider: "google", callbackURL: cleaner ? "/cleaner/apply" : "/start" });
      if (error) setGoogle("failed");
    } catch { setGoogle("failed"); }
  };
  if (state?.verify && state.email) return <Verify email={state.email} cleaner={cleaner} />;
  return (
    <Door>
      <PageBar title={mode === "in" ? "Welcome back" : cleaner ? "Apply as a cleaner" : "Create your account"} back="/" />
      <Middle>
        {cleaner && mode === "up" && <p className="text-mute">First, create your account. Then we’ll ask for your mobile number.</p>}
        <Quiet onClick={withGoogle} disabled={google === "busy" || pending} className="flex h-12 items-center justify-center gap-2 disabled:opacity-60"><GoogleG />{google === "busy" ? "Opening Google…" : "Continue with Google"}</Quiet>
        <p className="text-center text-sm text-mute lg:flex lg:items-center lg:gap-3 lg:before:h-px lg:before:flex-1 lg:before:bg-off/60 lg:after:h-px lg:after:flex-1 lg:after:bg-off/60">or use your email</p>
        <form action={action} className="grid gap-3">
          {cleaner && <input type="hidden" name="as" value="cleaner" />}
          {mode === "up" && <Field label="Full name" name="name" autoComplete="name" required maxLength={80} defaultValue={state?.name} />}
          <Field label="Email" type="email" name="email" autoComplete="email" required defaultValue={state?.email} />
          <Password mode={mode} />
          {mode === "in" && <div className="-mb-2 -mt-1 flex items-center justify-between gap-2 whitespace-nowrap text-[15px] font-semibold max-[359px]:text-[13px] lg:my-0 lg:text-sm">
            <label className="flex min-h-8 cursor-pointer items-center gap-2.5"><input type="checkbox" name="remember" defaultChecked={state?.remember ?? true} className="size-5 shrink-0 cursor-pointer accent-leaf lg:size-[18px]" />Remember me</label>
            <Link href="/auth/forgot-password" className="grid min-h-8 place-items-center underline">Forgot your password?</Link>
          </div>}
          <Problem>{state?.error ?? (google === "failed" ? "Google login didn’t open. Try again, or use your email." : undefined)}</Problem>
          <Primary type="submit" disabled={pending}>{pending ? "One moment…" : mode === "up" ? "Create account" : "Log in"}</Primary>
        </form>
        <div className="grid text-center font-semibold">
          <Link href={(mode === "in" ? "/auth/sign-up" : "/auth/sign-in") + q} className="grid h-11 place-items-center"><span className="font-medium">{mode === "in" ? "New here? " : "Already have an account? "}<u className="font-semibold">{mode === "in" ? "Create an account" : "Log in"}</u></span></Link>
        </div>
      </Middle>
    </Door>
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
    <Door>
      <PageBar title="Check your email" back="/" />
      <Middle>
        <p className="flex gap-2.5 rounded-2xl bg-mint p-3"><EnvelopeSimple size={23} weight="fill" className="shrink-0 text-leaf" /><span className="min-w-0">Enter the 6-number code we sent to <b className="[overflow-wrap:anywhere]">{email}</b>. If you don’t see it, <b>check your spam folder</b>.</span></p>
        <form action={action} className="grid gap-3">
          <input type="hidden" name="email" value={email} />
          {cleaner && <input type="hidden" name="as" value="cleaner" />}
          <label className="block text-sm font-semibold">Code
            <input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={12} className="num mt-1 h-14 w-full rounded-xl border border-line bg-surface px-3 text-center text-2xl font-bold tracking-[0.3em]" /></label>
          <Problem>{state?.error ?? (sent === "failed" ? "We couldn’t send a new code. Wait a minute, then try again." : undefined)}</Problem>
          <Primary type="submit" disabled={pending}>{pending ? "Checking…" : "Verify email"}</Primary>
        </form>
        <Quiet onClick={resend} disabled={wait > 0 || sent === "busy"} className="num disabled:opacity-60">{sent === "busy" ? "Sending…" : wait > 0 ? `${sent === "sent" ? "New code sent. " : ""}Send again in ${wait}s` : "Send a new code"}</Quiet>
        {/* Plain links: a full page load clears this screen even when it opened on the same page. */}
        <p className="text-center text-sm text-mute">The code works for 5 minutes. <span className="whitespace-nowrap">Already verified? <a href={`/auth/sign-in${q}`} className="font-semibold text-ink underline">Log in</a></span></p>
        <a href={`/auth/sign-up${q}`} className="grid h-11 place-items-center font-semibold underline">Use a different email</a>
      </Middle>
    </Door>
  );
}

export function Forgot() {
  const [s, setS] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  return (
    <Door>
      <PageBar title="Reset your password" back="/auth/sign-in" />
      <Middle>
        {s === "sent" ? <p className="flex gap-2.5 rounded-2xl bg-mint p-3"><EnvelopeSimple size={23} weight="fill" className="shrink-0 text-leaf" />If that email has an account, a reset link is on its way. It works for 1 hour.</p> : (
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault(); setS("busy");
            const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
            try { const { error } = await (await authClient()).requestPasswordReset({ email, redirectTo: `${location.origin}/auth/reset-password` }); setS(error ? "failed" : "sent"); } catch { setS("failed"); }
          }}>
            <p className="text-mute">Enter your email and we’ll send you a link.</p>
            <Field label="Email" type="email" name="email" autoComplete="email" required />
            <Problem>{s === "failed" && "We couldn’t send the link. Wait a minute, then try again."}</Problem>
            <Primary type="submit" disabled={s === "busy"}>{s === "busy" ? "Sending…" : "Send reset link"}</Primary>
          </form>)}
      </Middle>
    </Door>
  );
}

export function Reset({ token }: { token?: string }) {
  const [s, setS] = useState<"idle" | "busy" | "done" | "failed">("idle");
  return (
    <Door>
      <PageBar title="Choose a new password" back="/auth/sign-in" />
      <Middle>
        {!token ? <><Problem>This reset link is not valid or has expired.</Problem><Link href="/auth/forgot-password" className="grid h-12 place-items-center rounded-full bg-sun font-bold">Get a new link</Link></>
          : s === "done" ? <><p className="rounded-2xl bg-mint p-3">Your password is changed.</p><Link href="/auth/sign-in" className="grid h-12 place-items-center rounded-full bg-sun font-bold">Log in</Link></> : (
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault(); setS("busy");
            const newPassword = String(new FormData(e.currentTarget).get("password"));
            try { const { error } = await (await authClient()).resetPassword({ newPassword, token }); setS(error ? "failed" : "done"); } catch { setS("failed"); }
          }}>
            <Field label="New password" type="password" name="password" autoComplete="new-password" required minLength={8} maxLength={128} placeholder="At least 8 characters" />
            <Problem>{s === "failed" && "That didn’t work. The link may have expired, so request a new one."}</Problem>
            <Primary type="submit" disabled={s === "busy"}>{s === "busy" ? "Saving…" : "Save password"}</Primary>
          </form>)}
      </Middle>
    </Door>
  );
}
