import { CleanerHome } from "@/components/cleaner";
import { Jobs } from "@/components/jobs";
import { sql } from "@/lib/db";
import { runChecks } from "@/lib/offers";
import { cleanerJobs } from "@/lib/ops";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const user = await requireRole("cleaner");
  const [c] = await sql`select status, reject_reason as reason, right(id_document_key, 17) as doc, right(nbi_clearance_key, 17) as nbi from cleaners where id = ${user.id}`;
  if (c?.status !== "approved") return <CleanerHome name={user.name} status={c?.status ?? "pending"} reason={c?.reason ?? null}
    idSrc={c?.doc ? `/api/files/id/${user.id}?v=${c.doc}` : null} nbiSrc={c?.nbi ? `/api/files/nbi/${user.id}?v=${c.nbi}` : null} />;
  await runChecks(user.id);
  const { profile, ...rest } = await cleanerJobs(user.id);
  return <Jobs user={{ id: user.id, name: user.name, email: user.email, ...profile }} {...rest} />;
}
