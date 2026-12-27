import { Reset } from "@/components/auth";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <Reset token={typeof token === "string" ? token : undefined} />;
}
