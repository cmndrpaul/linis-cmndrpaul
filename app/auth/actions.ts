"use server";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export type FormState = { error?: string; name?: string; email?: string } | null;
const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const after = (f: FormData) => (text(f, "as") === "cleaner" ? "/cleaner/apply" : "/start");

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  const name = text(f, "name").trim(), email = text(f, "email").trim().toLowerCase(), password = text(f, "password");
  const keep = { name, email };
  if (!name || name.length > 80) return { ...keep, error: "Enter your full name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ...keep, error: "Enter a valid email address." };
  if (password.length < 8) return { ...keep, error: "Use at least 8 characters for your password." };
  if (password.length > 128) return { ...keep, error: "Use 128 characters or fewer for your password." };
  const { error } = await auth.signUp.email({ name, email, password });
  if (error) return { ...keep, error: /exist/i.test(`${error.code} ${error.message}`) ? "That email already has an account. Log in instead." : "We couldn’t create your account. Please try again." };
  redirect(after(f));
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const email = text(f, "email").trim().toLowerCase(), password = text(f, "password");
  if (!email || !password) return { email, error: "Enter your email and password." };
  const { error } = await auth.signIn.email({ email, password });
  if (error) return { email, error: error.status === 401 || /invalid/i.test(error.message ?? "") ? "Wrong email or password." : error.status === 429 ? "Too many tries. Wait a minute, then try again." : "We couldn’t log you in. Please try again." };
  redirect(after(f));
}

export async function signOut() {
  await auth.signOut();
  redirect("/");
}
