import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth";
import { currentUser } from "@/lib/session";
export default async function Page({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const cleaner = (await searchParams).as === "cleaner";
  if (await currentUser()) redirect(cleaner ? "/cleaner/apply" : "/start");
  return <AuthForm mode="in" cleaner={cleaner} />;
}
