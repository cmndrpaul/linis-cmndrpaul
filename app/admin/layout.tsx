import { AdminShell } from "@/components/admin";
import { runChecks } from "@/lib/offers";
import { adminHome } from "@/lib/ops";
import { requireRole } from "@/lib/session";

// Each page checks the role again, because a layout doesn't rerun on every page change.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { id, name, email } = await requireRole("admin");
  const [{ pending, profile }] = await Promise.all([adminHome(id), runChecks(id)]);
  return <AdminShell pending={pending} user={{ id, name, email, ...profile }}>{children}</AdminShell>;
}
