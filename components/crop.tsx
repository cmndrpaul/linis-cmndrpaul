"use client";
import { ArrowsOutCardinal, MagnifyingGlassMinus, MagnifyingGlassPlus } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { Primary, Quiet } from "./ui";

const BOX = 256, OUT = 512, MAX_ZOOM = 4; // px on screen, px saved
/** Where the photo sits: zoom 1 just fills the circle, x and y move its middle in screen px. */
export type Spot = { zoom: number; x: number; y: number };
const CENTER: Spot = { zoom: 1, x: 0, y: 0 };
type Size = { w: number; h: number };

const scaleOf = (s: Size, zoom: number) => (BOX / Math.min(s.w, s.h)) * zoom;
/** Keeps the circle full: the photo can't be dragged past its own edge. */
const keepIn = (s: Size, p: Spot): Spot => {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, p.zoom)), k = scaleOf(s, zoom);
  const mx = Math.max(0, (s.w * k - BOX) / 2), my = Math.max(0, (s.h * k - BOX) / 2);
  return { zoom, x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
};

/** Drag, pinch, scroll or use the arrow keys to choose the part of a photo that becomes the profile picture. */
export function Crop({ src, start = CENTER, onBack, onDone, onFail }: { src: string; start?: Spot; onBack: () => void; onDone: (file: File, spot: Spot) => void; onFail: () => void }) {
  const t = useT();
  const img = useRef<HTMLImageElement>(null), box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [spot, setSpot] = useState(start);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const change = (f: (p: Spot) => Spot) => size && setSpot((p) => keepIn(size, f(p)));
  // Zooming keeps the middle of the circle on the same part of the photo.
  const zoomTo = (next: (z: number) => number) => change((p) => { const zoom = Math.min(MAX_ZOOM, Math.max(1, next(p.zoom))), k = zoom / p.zoom; return { zoom, x: p.x * k, y: p.y * k }; });

  // React listens to the wheel passively, which would also scroll the page.
  const wheel = useRef(zoomTo);
  useEffect(() => { wheel.current = zoomTo; });
  useEffect(() => {
    const el = box.current!, h = (e: WheelEvent) => { e.preventDefault(); wheel.current((z) => z * Math.exp(-e.deltaY / 500)); };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, []);

  const move = (e: React.PointerEvent) => {
    const all = fingers.current, was = all.get(e.pointerId);
    if (!was) return;
    const now = { x: e.clientX, y: e.clientY }, other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    all.set(e.pointerId, now);
    if (other) { const far = (p: { x: number; y: number }) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y)), k = far(now) / far(was); zoomTo((z) => z * k); }
    const share = other ? 0.5 : 1; // two fingers move the photo by their middle point
    change((p) => ({ ...p, x: p.x + (now.x - was.x) * share, y: p.y + (now.y - was.y) * share }));
  };
  const lift = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId); };

  const save = () => {
    if (!size || !img.current) return;
    const k = scaleOf(size, spot.zoom), side = BOX / k;
    const c = document.createElement("canvas");
    c.width = c.height = OUT;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, OUT, OUT); g.imageSmoothingQuality = "high";
    g.drawImage(img.current, size.w / 2 - spot.x / k - side / 2, size.h / 2 - spot.y / k - side / 2, side, side, 0, 0, OUT, OUT);
    c.toBlob((b) => (b ? onDone(new File([b], "photo.jpg", { type: "image/jpeg" }), spot) : onFail()), "image/jpeg", 0.92);
  };

  const k = size && scaleOf(size, spot.zoom);
  return (
    <div className="flex min-h-0 flex-col">
      <div className="noscroll grid min-h-0 grid-cols-1 justify-items-center overflow-y-auto p-4 text-center">
        <h2 className="text-lg font-bold">{t("Position your photo")}</h2>
        <p className="mb-4 flex items-center gap-1.5 text-[15px] text-mute"><ArrowsOutCardinal size={18} className="shrink-0" />{t("Drag to move. Pinch or slide to zoom.")}</p>
        <div ref={box} role="group" tabIndex={0} aria-label={t("Photo position. Use the arrow keys to move it.")} style={{ width: BOX, height: BOX }}
          onPointerDown={(e) => { if (fingers.current.size < 2) { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); } }}
          onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
          onKeyDown={(e) => { const by = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (by) { e.preventDefault(); change((p) => ({ ...p, x: p.x + by[0], y: p.y + by[1] })); } }}
          className="relative cursor-grab touch-none select-none overflow-hidden rounded-3xl bg-mint active:cursor-grabbing">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={src} alt="" draggable={false} onError={onFail}
            onLoad={(e) => { const s = { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight }; if (!s.w || !s.h) return onFail(); setSize(s); setSpot((p) => keepIn(s, p)); }}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
            style={size && k ? { width: size.w * k, height: size.h * k, transform: `translate(calc(-50% + ${spot.x}px), calc(-50% + ${spot.y}px))` } : { opacity: 0 }} />
          {/* Everything outside the circle is dimmed, because it won't be saved. */}
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_200px_rgb(0_0_0/.5)] ring-2 ring-sun ring-inset" />
        </div>
        <label className="mt-4 flex h-11 w-64 items-center gap-3 text-mute"><MagnifyingGlassMinus size={20} className="shrink-0" />
          <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={spot.zoom} onChange={(e) => { const z = Number(e.target.value); zoomTo(() => z); }} aria-label={t("Zoom")} className="h-11 min-w-0 flex-1 cursor-pointer accent-leaf" />
          <MagnifyingGlassPlus size={20} className="shrink-0" /></label>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-line p-3"><Quiet className="h-12" onClick={onBack}>{t("Back")}</Quiet><Primary disabled={!size} onClick={save}>{t("Use photo")}</Primary></div>
    </div>
  );
}
