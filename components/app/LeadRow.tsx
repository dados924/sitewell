import Link from "next/link";
import { ChevronRight, Globe, GlobeLock, Lock, MonitorX, ShieldAlert, Smartphone, Timer, Wrench } from "lucide-react";
import { DemoBadge, cx } from "@/components/ui/primitives";

const FLAG_ICON: Record<string, { icon: typeof Globe; label: string }> = {
  no_website: { icon: MonitorX, label: "No website" }, site_down: { icon: MonitorX, label: "Site down" },
  no_https: { icon: GlobeLock, label: "No HTTPS" }, no_viewport: { icon: Smartphone, label: "Not mobile-friendly" },
  slow_server: { icon: Timer, label: "Slow" }, outdated_software: { icon: Wrench, label: "Outdated software" },
  mixed_content: { icon: ShieldAlert, label: "Insecure content" }, cert_expiring: { icon: ShieldAlert, label: "Certificate expiring" },
};
export function Flags({ flags, max = 4 }: { flags: string[]; max?: number }) {
  const shown = flags.filter((f) => FLAG_ICON[f]).slice(0, max);
  return (
    <span className="flex flex-wrap gap-1.5">
      {shown.map((f) => {
        const { icon: I, label } = FLAG_ICON[f];
        return <span key={f} className="inline-flex items-center gap-1 rounded-chip border border-line px-2 py-0.5 text-xs text-ink-2"><I aria-hidden className="size-3.5 text-high" />{label}</span>;
      })}
    </span>
  );
}

export function scoreTone(s: number | null) {
  return s == null ? "text-ink-3" : s >= 70 ? "text-ok" : s >= 45 ? "text-medium" : "text-critical";
}

export function LeadRow({ lead }: { lead: { id: string; name: string; city: string; category: string; score: number | null; flags: string[]; is_demo: boolean; locked?: boolean } }) {
  return (
    <li>
      <Link href={`/app/leads/${lead.id}`} className="flex items-center gap-4 py-4">
        <span className={cx("tabular grid size-12 shrink-0 place-items-center rounded-full border border-line-strong text-lg font-bold", scoreTone(lead.score))}>{lead.score ?? "–"}</span>
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-center gap-2"><span className="truncate font-semibold">{lead.name}</span>{lead.is_demo && <DemoBadge />}{lead.locked && <Lock aria-label="Locked by another member" className="size-4 text-ink-3" />}</span>
          <span className="block truncate text-sm text-ink-3">{[lead.category.replace(/_/g, " "), lead.city].filter(Boolean).join(", ")}</span>
          <Flags flags={lead.flags} max={3} />
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-3 rtl:rotate-180" />
      </Link>
    </li>
  );
}
