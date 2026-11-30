import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AlertOctagon, AlertTriangle, CircleDot, Info, type LucideIcon } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const variants = {
  gold: "bg-gold text-on-gold shadow-gold hover:bg-gold-hi active:scale-[.98] disabled:bg-line-strong disabled:text-ink-3 disabled:shadow-none",
  solid: "bg-ink text-bg hover:opacity-90 active:scale-[.98]",
  glass: "glass rim text-ink hover:brightness-110 active:scale-[.98]",
  ghost: "text-ink-2 hover:text-ink hover:bg-line",
  violet: "bg-violet text-on-violet shadow-violet active:scale-[.98]",
  line: "border border-line-strong text-ink hover:border-ink-3",
};
const sizes = { sm: "h-9 px-3 text-sm gap-1.5", md: "h-11 px-4 text-base gap-2", lg: "h-14 px-6 text-lg gap-2.5", icon: "h-11 w-11 justify-center", iconLg: "h-14 w-14 justify-center" };
type BtnProps = { v?: keyof typeof variants; s?: keyof typeof sizes; icon?: LucideIcon; className?: string; children?: ReactNode };
const base = "inline-flex items-center justify-center rounded-chip font-semibold whitespace-nowrap transition-[transform,background,filter,color] duration-200 ease-out disabled:opacity-60 disabled:pointer-events-none select-none";

export function Button({ v = "gold", s = "md", icon: Icon, className, children, ...rest }: BtnProps & ComponentProps<"button">) {
  return (
    <button className={cx(base, variants[v], sizes[s], className)} {...rest}>
      {Icon && <Icon aria-hidden className={s === "lg" || s === "iconLg" ? "size-5" : "size-[18px]"} strokeWidth={2.2} />}
      {children}
    </button>
  );
}
export function ButtonLink({ v = "gold", s = "md", icon: Icon, className, children, ...rest }: BtnProps & ComponentProps<typeof Link>) {
  return (
    <Link className={cx(base, variants[v], sizes[s], className)} {...rest}>
      {Icon && <Icon aria-hidden className="size-[18px]" strokeWidth={2.2} />}
      {children}
    </Link>
  );
}

export function Field({ label, hint, className, ...rest }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      <input className="h-12 w-full rounded-control border border-line-strong bg-transparent px-4 text-base text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-violet" {...rest} />
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

/** Expand/collapse panel built on <details>: keyboard and screen-reader friendly with no JS. */
export function Panel({ title, icon: Icon, meta, open, children, className }: { title: ReactNode; icon?: LucideIcon; meta?: ReactNode; open?: boolean; children: ReactNode; className?: string }) {
  return (
    <details open={open} className={cx("group border-b border-line", className)}>
      <summary className="flex min-h-14 items-center gap-3 py-3">
        {Icon && <Icon aria-hidden className="size-5 shrink-0 text-ink-3 group-open:text-violet" strokeWidth={2} />}
        <span className="flex-1 font-semibold">{title}</span>
        {meta}
        <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-ink-3 transition-transform duration-300 ease-spring group-open:rotate-180"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

const SEV: Record<string, { icon: LucideIcon; cls: string }> = {
  critical: { icon: AlertOctagon, cls: "text-critical" },
  high: { icon: AlertTriangle, cls: "text-high" },
  medium: { icon: CircleDot, cls: "text-medium" },
  low: { icon: Info, cls: "text-low" },
};
export function Sev({ sev, label }: { sev: string; label: string }) {
  const { icon: I, cls } = SEV[sev] ?? SEV.low;
  return (
    <span className={cx("inline-flex items-center gap-1 text-xs font-semibold", cls)}>
      <I aria-hidden className="size-3.5" strokeWidth={2.4} />
      {label}
    </span>
  );
}

/** Score ring: violet track (diagnosis), gold arc (the fixable part already working). */
export function ScoreRing({ score, size = 120, label, brand }: { score: number; size?: number; label?: string; brand?: string }) {
  const r = 46, c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="5" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={brand ?? "var(--gold)"} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: "stroke-dashoffset 1.2s var(--ease-out)" }} />
      </svg>
      <span className="tabular font-bold tracking-tight" style={{ fontSize: size * 0.34 }} aria-label={`${label ?? "Score"} ${score} out of 100`}>{score}</span>
    </div>
  );
}

export function DemoBadge({ label = "Demo" }: { label?: string }) {
  return <span className="rounded-chip border border-violet/50 px-2 py-0.5 text-xs font-semibold text-violet">{label}</span>;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="grid size-16 place-items-center rounded-full border border-line-strong">
        <Icon aria-hidden className="size-7 text-violet" strokeWidth={1.8} />
      </div>
      <p className="max-w-[28ch] text-ink-2">{title}</p>
      {children}
    </div>
  );
}
