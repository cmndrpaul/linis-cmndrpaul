import { App } from "@/components/app";
import { loadCustomer } from "@/lib/customer";
import { runChecks } from "@/lib/offers";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const { id, name, email } = await requireRole("customer");
  await runChecks(id);
  const { data, profile } = await loadCustomer(id);
  return <App user={{ id, name, email, ...profile }} data={data} />;
}
