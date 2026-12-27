import { CleanerHome } from "@/components/cleaner";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const user = await requireRole("cleaner");
  const [c] = await sql`select status from cleaners where id = ${user.id}`;
  return <CleanerHome name={user.name} status={c?.status ?? "pending"} />;
}
