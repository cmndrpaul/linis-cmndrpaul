import { sql } from "@/lib/db";
import { isId, sameOrigin } from "@/lib/guard";
import { currentUser } from "@/lib/session";
import { deleteFile, getFile } from "@/lib/storage";

type Ctx = { params: Promise<{ kind: string; id: string }> };
// The same answer for "missing" and "not yours", so ids can't be probed.
const gone = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

/** kind: id or nbi (id = cleaner), or photo (id = photo). */
export async function GET(_: Request, { params }: Ctx) {
  const { kind, id } = await params, me = await currentUser();
  if (!me || !isId(id)) return gone();
  const admin = me.role === "admin";
  let key: string | null = null;
  if (kind === "id" || kind === "nbi") {
    if (!admin && me.id !== id) return gone();
    const [c] = await sql`select id_document_key, nbi_clearance_key from cleaners where id = ${id}`;
    key = (kind === "id" ? c?.id_document_key : c?.nbi_clearance_key) ?? null;
  } else if (kind === "photo") {
    const [p] = await sql`select p.storage_key from booking_photos p join bookings b on b.id = p.booking_id where p.id = ${id} and (${admin}::boolean or b.customer_id = ${me.id} or b.cleaner_id = ${me.id})`;
    key = p?.storage_key ?? null;
  }
  const body = key && (await getFile(key));
  if (!body) return gone();
  return new Response(body, { headers: { "content-type": "image/webp", "x-content-type-options": "nosniff", "cache-control": kind === "photo" ? "private, max-age=3600" : "private, no-store" } });
}

/** A cleaner can take back a job photo until the job is finished. */
export async function DELETE(req: Request, { params }: Ctx) {
  if (!sameOrigin(req)) return gone();
  const { kind, id } = await params, me = await currentUser();
  if (me?.role !== "cleaner" || kind !== "photo" || !isId(id)) return gone();
  const [p] = await sql`delete from booking_photos p using bookings b where p.id = ${id} and b.id = p.booking_id and b.cleaner_id = ${me.id} and b.status in ('on_the_way', 'cleaning') returning p.storage_key`;
  if (!p) return gone();
  await deleteFile(p.storage_key);
  return Response.json({ ok: true });
}
