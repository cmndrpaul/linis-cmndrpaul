"use client";
const load = () => import("@neon/auth/next").then((m) => m.createAuthClient());
let client: ReturnType<typeof load> | undefined;
/** The login library is large, so it only downloads when something needs it. After a failed download the next call tries again. */
export const authClient = () => (client ??= load().catch((e) => { client = undefined; throw e; }));
