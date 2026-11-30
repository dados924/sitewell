import Link from "next/link";
import { KanbanSquare } from "lucide-react";
import { requireMember } from "@/lib/auth/session";
import { asUser } from "@/lib/db";
import { LeadRow } from "@/components/app/LeadRow";
import { CheckAll } from "@/components/app/CheckAll";
import { ButtonLink, Empty, cx } from "@/components/ui/primitives";
import { t } from "@/lib/i18n";

export const metadata = { title: "Pipeline" };
const STAGES = ["found", "reported", "replied", "demo_sent", "signed", "archived"] as const;

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const m = await requireMember();
  const L = m.profile.locale;
  const sp = await searchParams;
  const stage = (STAGES as readonly string[]).includes(sp.stage ?? "") ? sp.stage! : "found";
  const [counts, leads] = await asUser(m.userId, (q) => Promise.all([
    q.q<{ stage: string; n: number }>("select stage, count(*)::int as n from leads group by stage"),
    q.q<any>("select id, name, city, category, score, flags, is_demo from leads where stage = $1 order by updated_at desc limit 200", [stage]),
  ]));
  const n = (s: string) => counts.find((c) => c.stage === s)?.n ?? 0;
  return (
    <div>
      <h1 className="text-2xl font-bold">{t(L, "pipeline")}</h1>
      <nav aria-label="Stages" className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <ul className="flex w-max gap-2">
          {STAGES.map((s) => (
            <li key={s}>
              <Link href={`?stage=${s}`} aria-current={s === stage ? "page" : undefined}
                className={cx("inline-flex h-10 items-center gap-2 rounded-chip border px-4 text-sm font-semibold", s === stage ? "border-gold bg-gold text-on-gold" : "border-line-strong text-ink-2")}>
                {t(L, s)}<span className="tabular opacity-75">{n(s)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {stage === "found" && leads.some((l) => l.score == null) && <div className="mt-4"><CheckAll /></div>}
      {leads.length ? (
        <ul className="mt-4 divide-y divide-line">{leads.map((l) => <LeadRow key={l.id} lead={l} />)}</ul>
      ) : (
        <Empty icon={KanbanSquare} title={`Nothing in ${t(L, stage as any).toLowerCase()} yet.`}>
          <ButtonLink href="/app/discover" v="glass">{t(L, "discover")}</ButtonLink>
        </Empty>
      )}
    </div>
  );
}
