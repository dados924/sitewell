import { env } from "@/lib/env";

/** The mark: a well seen from above. Violet rings (looking in), one gold arc (what's fixed). */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="14" fill="none" stroke="var(--violet)" strokeOpacity=".35" strokeWidth="2" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="var(--violet)" strokeOpacity=".7" strokeWidth="2" />
      <path d="M16 2a14 14 0 0 1 13.3 9.6" fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3" fill="var(--gold)" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight" style={{ fontSize: size * 0.68 }}>
      <Mark size={size} />
      {env.appName}
    </span>
  );
}
