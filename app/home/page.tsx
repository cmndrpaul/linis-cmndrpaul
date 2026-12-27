import { App } from "@/components/app";
import { loadCustomer } from "@/lib/customer";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const { id, name, email } = await requireRole("customer");
  return <App user={{ name, email }} data={await loadCustomer(id)} />;
}
