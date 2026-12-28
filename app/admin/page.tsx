import { redirect } from "next/navigation";
/** Old links and bookmarks. The admin pages start with the cleaners. */
export default function Page() { redirect("/admin/cleaners"); }
