import { App } from "@/components/app";
import { requireRole } from "@/lib/session";
export default async function Page() {
  const { name, email } = await requireRole("customer");
  return <App user={{ name, email }} />;
}
