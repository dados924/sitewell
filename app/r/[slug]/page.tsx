import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { getReport } from "@/lib/public";
import { getSession } from "@/lib/auth/session";
import { asService } from "@/lib/db";
import { describe, REPORT_LANGS, type Category } from "@/lib/audit/catalog";
import { dir, fmtDate, grade, t, LANG_NAMES, asLang } from "@/lib/i18n";
import { newsreader } from "@/lib/fonts";
import { MemberBrand, ViaSitewell } from "@/components/demo/MemberBrand";
import { ReplyForm } from "@/components/demo/ReplyForm";
import { Panel, ScoreRing, Sev, ButtonLink, cx } from "@/components/ui/primitives";
import { PrintButton } from "@/components/app/PrintButton";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Website report" };
const CATS: Category[] = ["security", "speed", "access", "seo", "health"];

export default async function Report({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string; print?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const r = await getReport(slug);
  if (!r) notFound();
  const session = await getSession();
  if (session?.userId !== r.owner) {
    await asService(async (q) => {
      await q.q("update reports set views = views + 1, last_viewed_at = now() where id = $1", [r.id]);
      const recent = await q.one("select 1 from inbox where lead_id = $1 and kind = 'view' and created_at > now() - interval '1 hour'", [r.lead_id]);
      if (!recent) await q.q("insert into inbox(owner, lead_id, kind, message) values ($1, $2, 'view', 'Opened the report')", [r.owner, r.lead_id]);
    });
  }
  const L = (REPORT_LANGS as string[]).includes(sp.lang ?? "") ? sp.lang! : r.language;
  const alt = asLang(r.member_locale) !== L ? asLang(r.member_locale) : L !== "en" ? "en" : null;
  const findings: any[] = r.findings ?? [];
  const sevs = ["critical", "high", "medium", "low"] as const;
  const host = r.website ? new URL(/^https?:/.test(r.website) ? r.website : `https://${r.website}`).host : null;

  return (
    <main id="main" lang={L} dir={dir(L)} className={cx(newsreader.variable, "mx-auto max-w-2xl px-5 pb-24 pt-8")}>
      <header className="flex items-center justify-between gap-4">
        <MemberBrand m={r} label={t(L, "prepared_by")} />
        <nav aria-label="Language" className="no-print flex gap-1 text-sm">
          {[r.language, alt].filter((x, i, a) => x && a.indexOf(x) === i).map((l) => (
            <Link key={l} href={`?lang=${l}`} aria-current={l === L ? "true" : undefined} className={cx("rounded-chip px-3 py-1.5 font-semibold", l === L ? "bg-line text-ink" : "text-ink-3")}>{LANG_NAMES[l as keyof typeof LANG_NAMES]}</Link>
          ))}
        </nav>
      </header>

      <section className="mt-12">
        <p className="text-ink-3">{t(L, "report_for")}</p>
        <h1 className="mt-1 font-serif text-[clamp(2.4rem,9vw,3.6rem)] font-medium leading-[1.02] tracking-tight">{r.name}</h1>
        <p className="mt-3 text-sm text-ink-3">{host ?? t(L, "no_site")}, {t(L, "checked_on")} {fmtDate(r.checked_at, L)}{r.is_demo ? " (demo data)" : ""}</p>
        <div className="mt-8 flex items-center gap-6">
          <ScoreRing score={r.score} size={128} brand={r.brand_color} label={t(L, "score")} />
          <div>
            <p className="text-2xl font-bold">{t(L, grade(r.score))}</p>
            <p className="tabular text-ink-2">{t(L, "findings")}: {findings.length}</p>
          </div>
        </div>
        <ul className="mt-8 space-y-3" aria-label={t(L, "score")}>
          {CATS.map((c) => (
            <li key={c} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="text-ink-2">{t(L, c)}</span>
              <span className="h-2 overflow-hidden rounded-chip bg-line"><span className="block h-full rounded-chip" style={{ width: `${r.categories?.[c] ?? 0}%`, background: r.brand_color }} /></span>
              <span className="tabular text-end font-semibold">{r.categories?.[c] ?? 0}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 flex gap-2 text-sm text-ink-2"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" />{t(L, "passive_note")}</p>
      </section>

      <section aria-labelledby="f-title" className="mt-12">
        <h2 id="f-title" className="font-serif text-3xl">{t(L, "findings")}</h2>
        <div className="mt-4 border-t border-line">
          {sevs.flatMap((s) => findings.filter((f) => f.sev === s)).map((f, i) => {
            const d = describe(f.id, L, f.params);
            return (
              <Panel key={i} open={sp.print === "1" || i < 2} title={d.title} meta={<Sev sev={f.sev} label={t(L, f.sev)} />}>
                <dl className="space-y-4">
                  <div><dt className="text-sm font-semibold text-ink-3">{t(L, "what_it_means")}</dt><dd className="mt-1">{d.impact}</dd></div>
                  <div><dt className="text-sm font-semibold text-ink-3">{t(L, "how_we_fix")}</dt><dd className="mt-1">{d.fix}</dd></div>
                </dl>
              </Panel>
            );
          })}
        </div>
      </section>

      <section className="no-print mt-12 space-y-6">
        {r.demoSlug && <ButtonLink href={`/d/${r.demoSlug}`} s="lg" icon={MonitorSmartphone} className="w-full">{t(L, "see_demo")}</ButtonLink>}
        <div className="flex flex-wrap gap-2">
          <a href={`/r/${slug}/pdf?lang=${L}`} className="inline-flex h-11 items-center gap-2 rounded-chip border border-line-strong px-4 font-semibold"><Download className="size-[18px]" />{t(L, "download_pdf")}</a>
          <PrintButton label="Print" />
        </div>
        <div className="rounded-panel border border-line p-5">
          <ReplyForm slug={slug} type="report" member={r.display_name || r.business_name} bookingUrl={r.booking_url || undefined}
            labels={{ reply: t(L, "reply"), book: t(L, "book"), your_name: t(L, "your_name"), your_email: t(L, "your_email"), message: t(L, "message"), send: t(L, "send"), sent: t(L, "reply_sent") }} />
        </div>
      </section>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-3">
        <Link href={`/opt-out?d=${encodeURIComponent(host ?? r.name)}`} className="underline-offset-4 hover:underline">{t(L, "stop_messages")}</Link>
        <ViaSitewell show={r.show_via_sitewell} text={t(L, "via")} />
      </footer>
    </main>
  );
}
