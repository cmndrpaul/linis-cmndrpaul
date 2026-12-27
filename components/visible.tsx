import { setVisible } from "@/app/admin/menu-actions";
import { Act } from "./act";
export const Visible = ({ kind, id, on, name }: { kind: "service" | "extra" | "building"; id: string; on: boolean; name: string }) => (
  <Act key={String(on)} action={setVisible} values={{ kind, id, on: on ? "no" : "yes" }} label={on ? "Hide" : "Show"} name={name} busy="…" className="h-11 w-20 rounded-full border border-line bg-white" />
);
export const Hidden = () => <span className="rounded-full bg-[#fbe3dc] px-2.5 py-0.5 text-[13px] font-semibold text-rust">Hidden</span>;
