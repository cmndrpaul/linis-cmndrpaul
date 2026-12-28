"use server";
import { RedirectType, redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export type FormState = { error?: string; name?: string; email?: string; verify?: boolean; remember?: boolean } | null;
const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const after = (f: FormData) => (text(f, "as") === "cleaner" ? "/cleaner/apply" : "/start");

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  const name = text(f, "name").trim(), email = text(f, "email").trim().toLowerCase(), password = text(f, "password");
  const keep = { name, email };
  if (!name || name.length > 80) return { ...keep, error: "Enter your full name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ...keep, error: "Enter a valid email address." };
  if (password.length < 8) return { ...keep, error: "Use at least 8 characters for your password." };
  if (password.length > 128) return { ...keep, error: "Use 128 characters or fewer for your password." };
  const { data, error } = await auth.signUp.email({ name, email, password });
  if (error) return { ...keep, error: /exist/i.test(`${error.code} ${error.message}`) ? "That email already has an account. Log in instead." : "We couldn’t create your account. Please try again." };
  // No session yet means Neon Auth wants the email verified first, and has sent a code.
  if (!data?.token) return { email, verify: true };
  redirect(after(f), RedirectType.replace);
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const email = text(f, "email").trim().toLowerCase(), password = text(f, "password");
  // Ticked: logged in for 7 days. Otherwise until the browser closes, or a day at most.
  const remember = f.get("remember") === "on";
  if (!email || !password) return { email, remember, error: "Enter your email and password." };
  const { error } = await auth.signIn.email({ email, password, rememberMe: remember });
  if (error?.code === "email_not_confirmed") return { email, verify: true };
  if (error && error.status !== 401 && error.status !== 429) console.error("Login failed:", error.status, error.code); // never the email or password
  if (error) return { email, remember, error: error.status === 401 || /invalid/i.test(error.message ?? "") ? "Wrong email or password." : error.status === 429 ? "Too many tries. Wait a minute, then try again." : "We couldn’t log you in. Please try again." };
  redirect(after(f), RedirectType.replace);
}

export async function verifyEmail(_: FormState, f: FormData): Promise<FormState> {
  const email = text(f, "email").trim().toLowerCase(), otp = text(f, "code").replace(/\D/g, "");
  if (otp.length !== 6) return { error: "Enter the 6 numbers from the email." };
  const { data, error } = await auth.emailOtp.verifyEmail({ email, otp });
  if (error) return { error: error.status === 429 || /too many/i.test(error.message ?? "") ? "Too many tries. Send a new code, then try again." : "That code is wrong or has expired. Use the newest email, or send a new code." };
  redirect(data?.token ? after(f) : "/auth/sign-in", RedirectType.replace);
}

export async function resendCode(email: string): Promise<boolean> {
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) return false;
  const { error } = await auth.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
  return !error;
}

export async function signOut() {
  await auth.signOut();
  redirect("/", RedirectType.replace);
}
