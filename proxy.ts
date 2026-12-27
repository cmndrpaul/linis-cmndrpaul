import { auth } from "@/lib/auth/server";
// First gate only. Pages and actions check the user and role again with lib/session.ts.
export default auth.middleware({ loginUrl: "/auth/sign-in" });
export const config = { matcher: ["/start", "/home/:path*", "/cleaner/:path*", "/admin/:path*"] };
