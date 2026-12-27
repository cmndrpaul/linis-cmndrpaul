import { redirect } from "next/navigation";
import { HOME, requireUser } from "@/lib/session";
/** Sends each person to the right place after logging in. */
export default async function Page() { redirect(HOME[(await requireUser()).role]); }
