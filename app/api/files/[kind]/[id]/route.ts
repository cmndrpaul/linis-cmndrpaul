import { sql } from "@/lib/db";
import { isId, sameOrigin } from "@/lib/guard";
import { shrink } from "@/lib/photo";
import { currentUser } from "@/lib/session";
import { deleteFile, getFile } from "@/lib/storage";

type Ctx = { params: Promise<{ kind: string; id: string }> };
// The same answer for "missing" and "not yours", so ids can't be probed.
const gone = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

/** kind: id or nbi (id = cleaner), avatar (id = its owner), photo (id = photo), or service (id = the photo's own id, for everyone who is logged in). */
/** ?w=240 or ?w=640 gives a smaller copy, for lists. */
export async function GET(req: Request, { params }: Ctx) {
  const { kind, id } = await params, me = await currentUser();
  if (!me || !isId(id)) return gone();
  const admin = me.role === "admin";
  let key: string | null = null;
  if (kind === "id" || kind === "nbi") {
    if (!admin && me.id !== id) return gone();
    const [c] = await sql`select id_document_key, nbi_clearance_key from cleaners where id = ${id}`;
    key = (kind === "id" ? c?.id_document_key : c?.nbi_clearance_key) ?? null;
  } else if (kind === "avatar") {
    if (!admin && me.id !== id) return gone();
    const [p] = await sql`select avatar_key from profiles where id = ${id}`;
    key = p?.avatar_key ?? null;
  } else if (kind === "photo") {
    const [p] = await sql`select p.storage_key from booking_photos p join bookings b on b.id = p.booking_id where p.id = ${id} and (${admin}::boolean or b.customer_id = ${me.id} or b.cleaner_id = ${me.id})`;
    key = p?.storage_key ?? null;
  } else if (kind === "service") {
    const [s] = await sql`select photo_key from services where photo_key = ${`services/${id}.webp`}`;
    key = s?.photo_key ?? null;
  }
  const file = key && (await getFile(key));
  if (!file) return gone();
  const width = { "240": 240, "640": 640 }[new URL(req.url).searchParams.get("w") ?? ""];
  const body = width ? await shrink(new Uint8Array(await new Response(file).arrayBuffer()), width) : file;
  return new Response(body, { headers: { "content-type": "image/webp", "x-content-type-options": "nosniff", "cache-control": kind === "service" ? "private, max-age=31536000, immutable" : kind === "photo" || kind === "avatar" ? "private, max-age=3600" : "private, no-store" } });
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
