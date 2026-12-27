import { sql } from "@/lib/db";
import { MAX_PHOTO } from "@/lib/data";
import { isId, sameOrigin } from "@/lib/guard";
import { toWebp } from "@/lib/photo";
import { currentUser } from "@/lib/session";
import { deleteFile, putFile } from "@/lib/storage";

const PER_SIDE = 6;
const no = (status: number, error: string) => Response.json({ error }, { status });

/** Reads the body but stops as soon as it is too large. */
async function read(req: Request) {
  const parts: Uint8Array[] = []; let size = 0;
  if (!req.body) return null;
  for await (const p of req.body as unknown as AsyncIterable<Uint8Array>) { size += p.length; if (size > MAX_PHOTO) return null; parts.push(p); }
  const all = new Uint8Array(size); let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}

/** POST a photo (JPG, PNG or WebP, up to 5 MB). It is saved as WebP in the bucket; the database only keeps its key. ?to=id|nbi for a cleaner's documents, ?to=before|after&booking=... for job photos. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return no(403, "Not allowed.");
  const me = await currentUser();
  if (me?.role !== "cleaner") return no(403, "Not allowed.");
  const q = new URL(req.url).searchParams, to = q.get("to"), booking = q.get("booking");
  const isDoc = to === "id" || to === "nbi";
  if (!isDoc && !((to === "before" || to === "after") && isId(booking))) return no(400, "Bad request.");

  if (isDoc) {
    // Checked documents can't be swapped after approval.
    const [c] = await sql`select 1 from cleaners where id = ${me.id} and status <> 'approved'`;
    if (!c) return no(403, "Your documents are already approved.");
  } else {
    const stages = to === "before" ? ["on_the_way", "cleaning"] : ["cleaning", "done"];
    const [b] = await sql`select 1 from bookings b join cleaners c on c.id = b.cleaner_id and c.status = 'approved' where b.id = ${booking} and b.cleaner_id = ${me.id} and b.status = any(${stages}::booking_status[])`;
    if (!b) return no(403, "You can’t add photos to this job right now.");
  }

  const data = await read(req);
  if (!data) return no(413, "Photos can be up to 5 MB.");
  const photo = await toWebp(data);
  if (!photo) return no(415, "Choose a JPG, PNG or WebP photo.");

  const key = isDoc ? `cleaners/${me.id}/${to}-${crypto.randomUUID()}.webp` : `bookings/${booking}/${to}-${crypto.randomUUID()}.webp`;
  await putFile(key, photo);
  try {
    if (isDoc) {
      const [c] = to === "id"
        ? await sql`with o as (select id, id_document_key as k from cleaners where id = ${me.id} and status <> 'approved' for update) update cleaners c set id_document_key = ${key} from o where c.id = o.id returning o.k as old`
        : await sql`with o as (select id, nbi_clearance_key as k from cleaners where id = ${me.id} and status <> 'approved' for update) update cleaners c set nbi_clearance_key = ${key} from o where c.id = o.id returning o.k as old`;
      if (!c) { await deleteFile(key); return no(403, "Your documents are already approved."); }
      if (c.old) await deleteFile(c.old);
    } else {
      // Locking the booking first keeps the count right when several photos arrive together.
      const [, [p]] = await sql.transaction([
        sql`select 1 from bookings where id = ${booking} for update`,
        sql`insert into booking_photos (booking_id, kind, storage_key) select id, ${to}, ${key} from bookings
          where id = ${booking} and cleaner_id = ${me.id} and status = any(${to === "before" ? ["on_the_way", "cleaning"] : ["cleaning", "done"]}::booking_status[])
            and (select count(*) from booking_photos where booking_id = ${booking} and kind = ${to}) < ${PER_SIDE} returning id`,
      ]);
      if (!p) { await deleteFile(key); return no(409, `You can add up to ${PER_SIDE} photos here.`); }
    }
  } catch (e) { await deleteFile(key); throw e; }
  return Response.json({ ok: true });
}
