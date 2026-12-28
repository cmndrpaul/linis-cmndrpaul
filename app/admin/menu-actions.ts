"use server";
import { revalidatePath } from "next/cache";
import { SIZES } from "@/lib/data";
import { sql } from "@/lib/db";
import { type FormResult, dbCode, isId } from "@/lib/guard";
import { requireRole } from "@/lib/session";
import { deleteFile } from "@/lib/storage";

const done = (): FormResult => { revalidatePath("/admin", "layout"); revalidatePath("/home"); return null; };
const text = (f: FormData, k: string) => String(f.get(k) ?? "").replace(/\s+/g, " ").trim();
/** Whole pesos, or null. */
const pesos = (v: FormDataEntryValue | null) => { const n = Number(v); return v && Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : null; };
/** Hours in half-hour steps, returned as minutes, or null. */
const mins = (v: FormDataEntryValue | null, max: number) => { const n = Number(v) * 60; return v && Number.isInteger(n / 30) && n >= 30 && n <= max ? n : null; };

/** Adds a service when there is no id, and changes it otherwise. A new photo is already in the bucket, so it is removed again if the service isn't saved. */
export async function saveService(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const photo = text(f, "photo");
  if (photo && !(/^services\/[0-9a-f-]{36}\.webp$/.test(photo) && isId(photo.slice(9, 45)))) return { error: "Choose the photo again." };
  let error: string | undefined, kept = false;
  try { error = await writeService(f, photo); kept = !error; } finally {
    // Never a photo that some service uses.
    if (photo && !kept && !(await sql`select 1 from services where photo_key = ${photo}`).length) await deleteFile(photo).catch((e) => console.error("Photo not removed", e));
  }
  return error ? { error } : done();
}

async function writeService(f: FormData, photo: string): Promise<string | undefined> {
  const saved = text(f, "id"), id = saved || `job-${crypto.randomUUID()}`, name = text(f, "name"), blurb = text(f, "blurb"), extras = f.get("extras") === "yes";
  const includes = String(f.get("includes") ?? "").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!saved && !photo) return "Add a photo first.";
  if (!name || name.length > 40) return "Name needs 1 to 40 letters.";
  if (!blurb || blurb.length > 80) return "Short description needs 1 to 80 letters.";
  if (!includes.length || includes.length > 12 || includes.some((l) => l.length > 80)) return "Checklist needs 1 to 12 lines, up to 80 letters each.";
  const prices = SIZES.map((z) => pesos(f.get(`price-${z}`))), minutes = SIZES.map((z) => mins(f.get(`hours-${z}`), 13 * 60));
  if (prices.includes(null)) return "Prices must be whole pesos, from 1 to 100,000.";
  if (minutes.includes(null)) return "Hours must be 0.5 to 13, in half hours.";
  const [old, rows] = await sql.transaction([
    sql`select photo_key from services where id = ${id} for update`,
    saved
      ? sql`update services set name = ${name}, blurb = ${blurb}, includes = ${includes}::text[], takes_extras = ${extras}, photo_key = coalesce(${photo || null}, photo_key)
          where id = ${id} and not exists (select 1 from services where lower(name) = lower(${name}) and id <> ${id}) returning id`
      : sql`insert into services (id, name, blurb, includes, sort, takes_extras, photo_key) select ${id}, ${name}, ${blurb}, ${includes}::text[], (select coalesce(max(sort), 0) + 1 from services), ${extras}, ${photo}
          where not exists (select 1 from services where lower(name) = lower(${name})) returning id`,
    // Saves nothing when the name was refused above.
    sql`insert into service_prices (service_id, size, price_pesos, minutes)
        select s.id, x.size, x.price, x.minutes from services s, unnest(${SIZES}::unit_size[], ${prices}::int[], ${minutes}::int[]) x(size, price, minutes) where s.id = ${id} and lower(s.name) = lower(${name})
        on conflict (service_id, size) do update set price_pesos = excluded.price_pesos, minutes = excluded.minutes`,
  ]);
  if (!rows.length) return "You already have a service with that name.";
  if (photo && old[0]?.photo_key) await deleteFile(old[0].photo_key).catch((e) => console.error("Old photo not removed", e));
}

export async function saveExtra(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const id = text(f, "id"), name = text(f, "name"), price = pesos(f.get("price")), minutes = mins(f.get("hours"), 4 * 60);
  if (!name || name.length > 30) return { error: "Name needs 1 to 30 letters." };
  if (!price) return { error: "Price must be whole pesos, from 1 to 100,000." };
  if (!minutes) return { error: "Hours must be 0.5 to 4, in half hours." };
  const rows = id
    ? await sql`update addons set name = ${name}, price_pesos = ${price}, minutes = ${minutes} where id = ${id} and not exists (select 1 from addons where lower(name) = lower(${name}) and id <> ${id}) returning id`
    : await sql`insert into addons (id, name, price_pesos, minutes) select ${`extra-${crypto.randomUUID().slice(0, 8)}`}, ${name}, ${price}, ${minutes} where not exists (select 1 from addons where lower(name) = lower(${name})) returning id`;
  return rows.length ? done() : { error: "You already have an extra with that name." };
}

export async function saveBuilding(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const id = text(f, "id"), name = text(f, "name"), address = text(f, "address"), gate = text(f, "gate");
  if (id && !isId(id)) return { error: "Building not found." };
  if (!name || name.length > 60) return { error: "Name needs 1 to 60 letters." };
  if (address.length > 160 || gate.length > 300) return { error: "Keep the address under 160 letters and gate rules under 300." };
  try {
    const rows = id
      ? await sql`update buildings set name = ${name}, address = ${address || null}, gate_pass_rules = ${gate || null} where id = ${id} and not exists (select 1 from buildings where lower(name) = lower(${name}) and id <> ${id}) returning id`
      : await sql`insert into buildings (name, address, gate_pass_rules) select ${name}, ${address || null}, ${gate || null} where not exists (select 1 from buildings where lower(name) = lower(${name})) returning id`;
    return rows.length ? done() : { error: "You already have a building with that name." };
  } catch (e) {
    if (dbCode(e) === "23505") return { error: "You already have a building with that name." };
    throw e;
  }
}

/** Hides or shows something to customers. Nothing is deleted, so past bookings stay complete. */
export async function setVisible(_: FormResult, f: FormData): Promise<FormResult> {
  await requireRole("admin");
  const kind = f.get("kind"), id = text(f, "id"), on = f.get("on") === "yes";
  if (kind === "service") {
    const rows = await sql`update services set active = ${on} where id = ${id} and (${on} or exists (select 1 from services where active and id <> ${id})) returning id`;
    if (!rows.length) return { error: "Keep at least one service visible." };
  } else if (kind === "extra") await sql`update addons set active = ${on} where id = ${id}`;
  else if (kind === "building" && isId(id)) await sql`update buildings set active = ${on} where id = ${id}`;
  else return { error: "Not found." };
  return done();
}
