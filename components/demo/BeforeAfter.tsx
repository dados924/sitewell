"use client";
import { useState, type ReactNode } from "react";
import { MapPin, MoveHorizontal } from "lucide-react";

/** Drag slider comparing the real current site (screenshot) with the redesign. Keyboard: arrow keys. */
export function BeforeAfter({ before, after, labels, name, noSite }: { before: string | null; after: ReactNode; labels: { before: string; after: string; drag: string }; name: string; noSite?: boolean }) {
  const [x, setX] = useState(50);
  return (
    <figure className="relative mx-auto aspect-[9/14] w-full max-w-[420px] select-none overflow-hidden rounded-[28px] border border-black/10 bg-[#15131a] shadow-2xl sm:aspect-[9/13]">
      <div className="absolute inset-0 overflow-hidden">{after}</div>
      <div className="absolute inset-0 overflow-hidden bg-[#e9e6dd]" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
        {before ? <img src={before} alt={`${name}'s current website`} className="size-full object-cover object-top" draggable={false} /> : (
          <div className="grid size-full place-items-center p-8 text-center text-[#3b3946]">
            <div>
              <MapPin className="mx-auto size-10 opacity-60" />
              <p className="mt-3 text-lg font-semibold">{noSite ? "Today: a map pin, no website" : "Screenshot of today's site"}</p>
              <p className="mt-1 text-sm opacity-75">{noSite ? "Customers can't see a menu, prices or hours." : "Not captured yet."}</p>
            </div>
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,.2)]" style={{ insetInlineStart: `${x}%` }}>
        <span className="absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow-lg rtl:translate-x-1/2"><MoveHorizontal className="size-5" /></span>
      </div>
      <span className="pointer-events-none absolute start-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{labels.before}</span>
      <span className="pointer-events-none absolute end-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-black">{labels.after}</span>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label={labels.drag}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
      <figcaption className="sr-only">{labels.drag}</figcaption>
    </figure>
  );
}
