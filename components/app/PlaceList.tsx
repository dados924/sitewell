"use client";
import { Check, Lock } from "lucide-react";
import { Flags } from "./LeadRow";
import { cx } from "@/components/ui/primitives";
import { fmtDistance } from "@/lib/i18n";

export type PlaceUI = {
  source: string; sourceRef: string; name: string; category: string; address: string; city: string; countryCode: string; lat: number; lng: number;
  website: string | null; mapsUrl: string | null; key: string; distance?: number; bearing?: number; flags: string[]; locked?: boolean; mine?: boolean; lockedUntil?: string;
};
export const weakness = (p: PlaceUI) => (p.flags.includes("no_website") || p.flags.includes("site_down") ? 10 : 0) + p.flags.length;

export function PlaceList({ places, selected, onToggle, lang, region, onOpen }: {
  places: PlaceUI[]; selected?: Set<string>; onToggle?: (k: string) => void; lang: string; region: string; onOpen?: (p: PlaceUI) => void;
}) {
  return (
    <ul className="divide-y divide-line">
      {places.map((p) => {
        const on = selected?.has(p.key);
        const disabled = p.locked;
        return (
          <li key={p.key}>
            <div className={cx("flex items-start gap-3 py-3.5", disabled && "opacity-60")}>
              {onToggle && (
                <button role="checkbox" aria-checked={!!on} aria-label={`Select ${p.name}`} disabled={disabled} onClick={() => onToggle(p.key)}
                  className={cx("mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px] border", on ? "border-gold bg-gold text-on-gold" : "border-line-strong")}>
                  {on && <Check className="size-4" strokeWidth={3} />}
                </button>
              )}
              <button onClick={() => onOpen?.(p)} className="min-w-0 flex-1 space-y-1.5 text-start" disabled={!onOpen}>
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{p.name}</span>
                  {p.locked && <span className="inline-flex items-center gap-1 text-xs text-ink-3"><Lock aria-hidden className="size-3.5" />Taken</span>}
                  {p.mine && <span className="text-xs font-semibold text-gold">Yours</span>}
                </span>
                <span className="flex gap-3 text-sm text-ink-3"><span className="min-w-0 flex-1 truncate">{[p.category.replace(/_/g, " "), p.address].filter(Boolean).join(", ")}</span>{p.distance != null && <span className="tabular shrink-0">{fmtDistance(p.distance, lang, region)}</span>}</span>
                {p.flags.length ? <Flags flags={p.flags} /> : <span className="text-xs text-ok">Looks healthy at a glance</span>}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
