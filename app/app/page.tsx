import Link from "next/link";
import { Eye, FileText, Footprints, Inbox, MessageSquareReply, MonitorSmartphone, ScanLine, Search, Sparkles } from "lucide-react";
import { requireMember } from "@/lib/auth/session";
import { asUser } from "@/lib/db";
import { ButtonLink, Empty } from "@/components/ui/primitives";
import { DemoDataButton } from "@/components/app/DemoDataButton";
import { fmtNum, t } from "@/lib/i18n";
import { isDemo } from "@/lib/env";

export const metadata = { title: "Home" };
const FUNNEL = ["found", "reported", "replied", "demo_sent", "signed"] as const;

export default async function Dashboard() {
  const m = await requireMember();
  const L = m.profile.locale, R = m.profile.region;
  const d = await asUser(m.userId, async (q) => {
    const stages = await q.q<{ stage: string; n: number }>("select stage, count(*)::int as n from leads group by stage");
    // A lead that reached a later stage also passed every earlier one.
    const reached = await q.one<Record<string, number>>(`select
      count(*)::int as found,
      count(*) filter (where stage in ('reported','replied','demo_sent','signed') or exists (select 1 from reports r where r.lead_id = l.id))::int as reported,
      count(*) filter (where stage in ('replied','signed') or exists (select 1 from inbox i where i.lead_id = l.id and i.kind in ('reply','booking')))::int as replied,
      count(*) filter (where stage in ('demo_sent','signed') or exists (select 1 from demos x where x.lead_id = l.id and x.published_at is not null))::int as demo_sent,
      count(*) filter (where stage = 'signed')::int as signed
      from leads l where stage <> 'archived'`);
    const stats = await q.one<Record<string, number>>(`select
      (select count(*) from audits)::int as scans, (select count(*) from reports)::int as reports,
      (select count(*) from demos where published_at is not null and expires_at > now())::int as live,
      (select coalesce(sum(views),0) from reports)::int as views,
      (select count(*) from inbox where kind in ('reply','booking'))::int as replies,
      (select count(*) from leads where is_demo)::int as demo`);
    const recent = await q.q<{ id: string; kind: string; message: string; from_name: string; created_at: string; lead_id: string; name: string }>(
      "select i.id, i.kind, i.message, i.from_name, i.created_at, i.lead_id, l.name from inbox i left join leads l on l.id = i.lead_id order by i.created_at desc limit 4");
    return { stages, reached: reached!, stats: stats!, recent };
  });
  const total = d.reached.found;
  const first = (m.profile.display_name || "").split(" ")[0];

  if (!total) {
    return (
      <div>
        <h1 className="text-2xl font-bold">{first ? `Welcome, ${first}` : t(L, "home")}</h1>
        <Empty icon={Search} title={t(L, "empty_leads")}>
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink href="/app/discover" icon={Search}>{t(L, "discover")}</ButtonLink>
            <ButtonLink href="/app/walk" v="glass" icon={Footprints}>{t(L, "walk")}</ButtonLink>
          </div>
          <DemoDataButton mode="load" label={t(L, "load_demo")} />
        </Empty>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-3">{first ? `${first}'s pipeline` : t(L, "pipeline")}</p>
          <h1 className="tabular text-3xl font-extrabold">{fmtNum(d.reached.signed, L, R)} signed <span className="text-ink-3">of {fmtNum(total, L, R)}</span></h1>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/app/discover" s="icon" v="glass" aria-label={t(L, "discover")}><Search className="size-5" /></ButtonLink>
          <ButtonLink href="/app/walk" s="icon" aria-label={t(L, "walk")}><Footprints className="size-5" /></ButtonLink>
        </div>
      </div>

      <section aria-labelledby="funnel-title">
        <h2 id="funnel-title" className="sr-only">Funnel from found to signed</h2>
        <ol className="space-y-1">
          {FUNNEL.map((s, i) => {
            const n = d.reached[s] ?? 0, prev = i ? d.reached[FUNNEL[i - 1]] ?? 0 : 0;
            const pct = Math.max(6, (n / Math.max(1, total)) * 100);
            const conv = i && prev ? Math.round((n / prev) * 100) : null;
            const mix = Math.round((i / (FUNNEL.length - 1)) * 100);
            return (
              <li key={s}>
                <Link href={`/app/pipeline?stage=${s}`} className="group block rounded-control py-2">
                  <span className="flex items-baseline gap-2">
                    <span className="tabular text-xl font-bold">{n}</span>
                    <span className="flex-1 text-ink-2 group-hover:text-ink">{t(L, s)}</span>
                    <span className="tabular text-sm text-ink-3">{conv !== null ? `${conv}%` : ""}</span>
                  </span>
                  <span className="mt-2 block h-2.5 overflow-hidden rounded-chip bg-line">
                    <span className="block h-full rounded-chip transition-[width] duration-700 ease-out"
                      style={{ width: `${pct}%`, background: `color-mix(in oklab, var(--gold) ${mix}%, var(--violet))` }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-ink-3">Percentages show how many moved on from the step above.</p>
      </section>

      <section aria-label="Activity totals" className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 sm:grid-cols-4">
        <Stat icon={ScanLine} n={d.stats.scans} label="Scans run" L={L} R={R} />
        <Stat icon={FileText} n={d.stats.reports} label="Reports sent" L={L} R={R} />
        <Stat icon={MonitorSmartphone} n={d.stats.live} label="Demos live" L={L} R={R} />
        <Stat icon={MessageSquareReply} n={d.stats.replies} label="Replies" L={L} R={R} />
      </section>

      <section aria-labelledby="recent-title">
        <div className="flex items-center justify-between">
          <h2 id="recent-title" className="text-lg font-bold">Latest</h2>
          <Link href="/app/inbox" className="text-sm font-semibold text-gold">{t(L, "inbox")}</Link>
        </div>
        {d.recent.length ? (
          <ul className="mt-2 divide-y divide-line">
            {d.recent.map((r) => (
              <li key={r.id}>
                <Link href={`/app/leads/${r.lead_id}`} className="flex items-center gap-3 py-3.5">
                  {r.kind === "view" ? <Eye aria-hidden className="size-5 text-ink-3" /> : <MessageSquareReply aria-hidden className="size-5 text-gold" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.name}</span>
                    <span className="block truncate text-sm text-ink-2">{r.message}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 flex items-center gap-2 text-ink-3"><Inbox className="size-4" />{t(L, "empty_inbox")}</p>}
      </section>

      {d.stats.demo > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-3"><Sparkles aria-hidden className="size-4 text-violet" />Some leads are labeled demo data.<DemoDataButton mode="clear" label={t(L, "clear_demo")} /></p>
      )}
      {isDemo && <p className="text-xs text-ink-3">Demo mode: data lives in a local database on this machine. Add Supabase keys to go live.</p>}
    </div>
  );
}

function Stat({ icon: Icon, n, label, L, R }: { icon: typeof Eye; n: number; label: string; L: string; R: string }) {
  return (
    <div>
      <Icon aria-hidden className="size-5 text-violet" strokeWidth={1.9} />
      <p className="tabular mt-2 text-2xl font-bold">{fmtNum(n, L, R)}</p>
      <p className="text-sm text-ink-3">{label}</p>
    </div>
  );
}
