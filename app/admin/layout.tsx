import { AdminShell } from "@/components/admin";
import { adminCounts } from "@/lib/ops";
import { requireRole } from "@/lib/session";

// Each page checks the role again, because a layout doesn't rerun on every page change.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const admin = await requireRole("admin");
  return <AdminShell counts={await adminCounts()} email={admin.email}>{children}</AdminShell>;
}
