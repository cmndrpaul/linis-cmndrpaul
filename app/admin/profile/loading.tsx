import { ListSkeleton } from "@/components/skeleton";
// This page draws its own title, so the loading shape leaves room for it.
export default function Loading() { return <div className="max-w-6xl px-3 pt-16 sm:px-4 lg:px-6 lg:pt-20"><ListSkeleton /></div>; }
