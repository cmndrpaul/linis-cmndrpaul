/** Small checks shared by server actions. */
export type FormResult = { error?: string } | null;
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export const dbCode = (e: unknown) => (e as { code?: string } | null)?.code;

/** A Philippine mobile number as +639171234567, or null. */
export function mobile(v: unknown) {
  const n = (typeof v === "string" ? v : "").replace(/[\s-]/g, "").replace(/^0/, "+63");
  return /^\+639\d{9}$/.test(n) ? n : null;
}

/** True only for requests sent from our own pages. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !!origin && URL.canParse(origin) && new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}
