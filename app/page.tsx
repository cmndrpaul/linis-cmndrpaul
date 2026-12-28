import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import { Welcome } from "@/components/auth";
import { sql } from "@/lib/db";
import { currentUser } from "@/lib/session";

// Kept for 5 minutes, so the first page never waits for the database to wake up.
const lowest = unstable_cache(async (): Promise<number | null> => {
  const [p] = await sql`select min(sp.price_pesos)::int as low from service_prices sp join services s on s.id = sp.service_id where s.id = 'regular' and s.active`;
  return p?.low ?? null;
}, ["lowest-price"], { revalidate: 300 });

export default async function Page() {
  if (await currentUser()) redirect("/start");
  return <Welcome from={await lowest().catch(() => null)} />;
}
