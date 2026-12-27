import { Apply } from "@/components/cleaner";
import { requireRole } from "@/lib/session";
export default async function Page() {
  await requireRole("customer");
  return <Apply />;
}
