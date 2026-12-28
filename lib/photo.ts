import "server-only";
import sharp from "sharp";

/** Turns an upload into a small WebP: upright, at most 1600px, no hidden details such as GPS. Null if it isn't a photo. `square` crops it to that many pixels, for profile pictures. */
export async function toWebp(data: Uint8Array, square?: number): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const img = sharp(data, { limitInputPixels: 50_000_000, failOn: "error" });
    const { format } = await img.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp") return null;
    return new Uint8Array(await img.rotate().resize(square ?? 1600, square ?? 1600, { fit: square ? "cover" : "inside", withoutEnlargement: !square }).webp({ quality: 80 }).toBuffer());
  } catch { return null; }
}

/** A smaller copy of a saved photo. Gives back the original if that fails. */
export async function shrink(photo: Uint8Array<ArrayBuffer>, width: number): Promise<Uint8Array<ArrayBuffer>> {
  try { return new Uint8Array(await sharp(photo).resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer()); } catch { return photo; }
}
