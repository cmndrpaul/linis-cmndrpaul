/** Small checks shared by server actions. */
export type FormResult = { error?: string } | null;
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export const dbCode = (e: unknown) => (e as { code?: string } | null)?.code;

/** True only for requests sent from our own pages. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !!origin && URL.canParse(origin) && new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}
