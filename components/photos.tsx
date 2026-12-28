"use client";
import { Camera, CheckCircle, IdentificationCard, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type JobPhoto, MAX_PHOTO } from "@/lib/data";
import { useT } from "@/lib/i18n";

/** Makes the upload small and quick on mobile data. The server then converts it to WebP. */
async function shrink(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("empty"))), "image/jpeg", 0.85));
  } finally { URL.revokeObjectURL(src); }
}

/** Sends one photo. Returns what went wrong, or an empty string when it was saved. */
export const upload = async (query: string, f: File) => (await send(query, f)).error;
/** The same, and also returns the photo's key when the server gives one. */
export async function send(query: string, f: File): Promise<{ error: string; key?: string }> {
  if (f.size > MAX_PHOTO) return { error: "Photos can be up to 5 MB." };
  let body: Blob;
  try { body = await shrink(f); } catch { return { error: "We couldn’t open that photo. Try a JPG or PNG." }; }
  try {
    const r = await fetch(`/api/uploads?${query}`, { method: "POST", body, headers: { "content-type": "image/jpeg" } });
    const answer = await r.json().catch(() => null);
    return r.ok ? { error: "", key: answer?.key } : { error: answer?.error ?? "That didn’t upload. Please try again." };
  } catch { return { error: "No connection. Please try again." }; }
}

function useUpload(query: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setError("");
    for (const f of [...files]) { const problem = await upload(query, f); if (problem) { setError(problem); break; } }
    router.refresh(); setBusy(false);
  };
  return { busy, error, setError, send };
}
function Oops({ children }: { children: string }) { const t = useT(); return <p aria-live="polite" className="text-sm font-semibold text-rust empty:hidden">{children && t(children)}</p>; }

export function DocRow({ to, label, src }: { to: "id" | "nbi"; label: string; src: string | null }) {
  const { busy, error, send } = useUpload(`to=${to}`);
  return (
    <div className="rounded-2xl bg-surface p-2.5">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt={`Your ${label}`} className="h-14 w-20 shrink-0 rounded-xl bg-mint object-cover" /> : <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-mint"><IdentificationCard size={26} className="text-leaf" /></span>}
        <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{label}</p><p className="flex items-center gap-1 text-sm text-mute">{src ? <><CheckCircle size={16} weight="fill" className="text-leaf" />Added</> : "Clear photo, up to 5 MB"}</p></div>
        <label className={`grid h-11 shrink-0 cursor-pointer place-items-center rounded-full px-4 font-semibold focus-within:outline-2 focus-within:outline-leaf ${src ? "border border-line" : "bg-sun"} ${busy ? "opacity-60" : ""}`}>{busy ? "Adding…" : src ? "Replace" : "Add photo"}
          <input type="file" accept="image/*" disabled={busy} aria-label={`${src ? "Replace" : "Add"} ${label}`} className="sr-only" onChange={(e) => { send(e.target.files); e.target.value = ""; }} /></label>
      </div>
      <Oops>{error}</Oops>
    </div>
  );
}

/** Thumbnails that open full screen. */
export function Thumbs({ photos, label, onRemove, children }: { photos: JobPhoto[]; label: string; onRemove?: (id: string) => void; children?: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null); addEventListener("keydown", h); return () => removeEventListener("keydown", h); }, [open]);
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {photos.map((p, i) => (
          <span key={p.id} className="relative">
            <button type="button" onClick={() => setOpen(p.id)} aria-label={`Open ${label} photo ${i + 1}`} className="block size-16 overflow-hidden rounded-xl bg-mint">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/files/photo/${p.id}?w=240`} alt="" loading="lazy" className="size-full object-cover" /></button>
            {onRemove && <button type="button" onClick={() => onRemove(p.id)} aria-label={`Remove ${label} photo ${i + 1}`} className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full bg-ink text-surface"><X size={14} weight="bold" /></button>}
          </span>))}
        {children}
      </div>
      <AnimatePresence>{open && (
        <motion.div role="dialog" aria-modal="true" aria-label={`${label} photo`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setOpen(null)} className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img src={`/api/files/photo/${open}`} alt={`${label} photo`} initial={{ scale: 0.94 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }} className="max-h-[88dvh] max-w-full rounded-xl object-contain" />
          <button type="button" autoFocus aria-label="Close photo" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-surface"><X size={20} weight="bold" /></button>
        </motion.div>)}</AnimatePresence>
    </>
  );
}

export function JobPhotos({ jobId, kind, photos, canAdd, canRemove }: { jobId: string; kind: "before" | "after"; photos: JobPhoto[]; canAdd: boolean; canRemove: boolean }) {
  const router = useRouter(), t = useT();
  const { busy, error, setError, send } = useUpload(`to=${kind}&booking=${jobId}`);
  const mine = photos.filter((p) => p.kind === kind), label = kind === "before" ? "Before" : "After";
  if (!canAdd && !mine.length) return null;
  const remove = async (id: string) => {
    const r = await fetch(`/api/files/photo/${id}`, { method: "DELETE" }).catch(() => null);
    setError(r?.ok ? "" : "That didn’t work. Please try again."); router.refresh();
  };
  return (
    <div><div className="flex items-center gap-3"><p className="w-14 shrink-0 text-[15px] font-semibold leading-tight">{t(`${label} photos`)}</p>
      <div className="min-w-0 flex-1"><Thumbs photos={mine} label={label} onRemove={canRemove ? remove : undefined}>
        {canAdd && mine.length < 6 && <label className={`grid size-16 cursor-pointer place-items-center rounded-xl border border-dashed border-mute text-mute focus-within:outline-2 focus-within:outline-leaf ${busy ? "animate-pulse" : ""}`}><Camera size={24} />
          <input type="file" accept="image/*" multiple disabled={busy} aria-label={`Add ${label.toLowerCase()} photos`} className="sr-only" onChange={(e) => { send(e.target.files); e.target.value = ""; }} /></label>}
      </Thumbs></div></div>
      <Oops>{error}</Oops>
    </div>
  );
}
