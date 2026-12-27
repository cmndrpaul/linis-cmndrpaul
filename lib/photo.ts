import "server-only";
import sharp from "sharp";

/** Turns an upload into a small WebP: upright, at most 1600px, no hidden details such as GPS. Null if it isn't a photo. */
export async function toWebp(data: Uint8Array): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const img = sharp(data, { limitInputPixels: 50_000_000, failOn: "error" });
    const { format } = await img.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp") return null;
    return new Uint8Array(await img.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer());
  } catch { return null; }
}
