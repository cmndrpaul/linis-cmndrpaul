import { AdminProfile } from "@/components/overview";
import { adminHome, adminOverview } from "@/lib/ops";
import { requireRole } from "@/lib/session";

export default async function Page() {
  const { id, name, email } = await requireRole("admin");
  const [{ profile }, overview] = await Promise.all([adminHome(id), adminOverview()]);
  return <AdminProfile user={{ id, name, email, ...profile }} overview={overview} />;
}
