import { redirect } from "next/navigation";
import { Welcome } from "@/components/auth";
import { currentUser } from "@/lib/session";
export default async function Page() {
  if (await currentUser()) redirect("/start");
  return <Welcome />;
}
