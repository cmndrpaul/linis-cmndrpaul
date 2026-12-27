import { CleanerHome } from "@/components/cleaner";
import { Jobs } from "@/components/jobs";
import { sql } from "@/lib/db";
import { cleanerJobs } from "@/lib/ops";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const user = await requireRole("cleaner");
  const [c] = await sql`select status from cleaners where id = ${user.id}`;
  if (c?.status !== "approved") return <CleanerHome name={user.name} status={c?.status ?? "pending"} />;
  return <Jobs name={user.name} {...await cleanerJobs(user.id)} />;
}
