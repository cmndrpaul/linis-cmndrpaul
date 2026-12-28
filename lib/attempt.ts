import { unstable_rethrow } from "next/navigation";
import type { Result } from "@/app/home/actions";

export const OFFLINE = "That didn’t save. Check your connection and try again.";
/** Runs a server action. A lost connection becomes a normal error instead of a crash. */
export async function attempt(action: () => Promise<Result>): Promise<Result> {
  try { return await action(); } catch (e) { unstable_rethrow(e); return { ok: false, error: OFFLINE }; }
}
