import { CleanerHome } from "@/components/cleaner";
import { Jobs } from "@/components/jobs";
import { sql } from "@/lib/db";
import { cleanerJobs } from "@/lib/ops";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const user = await requireRole("cleaner");
  const [c] = await sql`select status, right(id_document_key, 17) as doc, right(nbi_clearance_key, 17) as nbi from cleaners where id = ${user.id}`;
  if (c?.status !== "approved") return <CleanerHome name={user.name} status={c?.status ?? "pending"}
    idSrc={c?.doc ? `/api/files/id/${user.id}?v=${c.doc}` : null} nbiSrc={c?.nbi ? `/api/files/nbi/${user.id}?v=${c.nbi}` : null} />;
  return <Jobs name={user.name} {...await cleanerJobs(user.id)} />;
}
