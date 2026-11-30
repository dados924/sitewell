import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { asUser } from "@/lib/db";
import { LeadWorkspace } from "@/components/app/LeadWorkspace";
import { describe } from "@/lib/audit/catalog";
import { demoView } from "@/lib/demo-template";
import { newsreader } from "@/lib/fonts";
import { env } from "@/lib/env";

export const metadata = { title: "Lead" };

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const m = await requireMember();
  const data = await asUser(m.userId, async (q) => {
    const lead = await q.one<any>("select * from leads where id = $1", [id]);
    if (!lead) return null;
    const [audit, firstAudit, report, demo, outreach, proof, events, claim, inbox] = await Promise.all([
      q.one<any>("select id, score, categories, findings, meta, created_at, screenshot_media_id from audits where lead_id = $1 order by created_at desc limit 1", [id]),
      q.one<any>("select id, score, created_at from audits where lead_id = $1 order by created_at asc limit 1", [id]),
      q.one<any>("select slug, language, views, last_viewed_at, created_at from reports where lead_id = $1 order by created_at desc limit 1", [id]),
      q.one<any>("select slug, config, published_at, expires_at, business_approved, views from demos where lead_id = $1", [id]),
      q.one<any>("select id, to_email, subject, body, sent_at from outreach where lead_id = $1 order by created_at desc limit 1", [id]),
      q.one<any>("select slug, indexable from proofs where lead_id = $1 order by created_at desc limit 1", [id]),
      q.q<any>("select type, data, created_at from events where lead_id = $1 order by created_at desc limit 30", [id]),
      q.one<any>("select * from claim_status($1)", [[lead.place_key]]),
      q.q<any>("select kind, from_name, from_email, message, created_at from inbox where lead_id = $1 and kind <> 'view' order by created_at desc limit 5", [id]),
    ]);
    return { lead, audit, firstAudit, report, demo, outreach, proof, events, claim, inbox };
  });
  if (!data) notFound();
  const L = m.profile.locale;
  const lang = data.report?.language ?? data.lead.site_language ?? "en";
  const findings = (data.audit?.findings ?? []).map((f: any) => ({ ...f, ...describe(f.id, L, f.params) }));
  const hero = data.demo?.config?.heroMediaId ? `/api/media/${data.demo.config.heroMediaId}` : null;
  const view = demoView(data.lead, data.demo?.config ?? { brand: data.audit?.meta?.colors?.[0], accent: data.audit?.meta?.colors?.[1] }, hero);
  return (
    <div className={newsreader.variable}>
      <LeadWorkspace {...data} findings={findings} lang={L} reportLang={lang} siteUrl={env.siteUrl} view={view}
        member={m.profile.display_name || m.profile.email.split("@")[0]} hasAddress={!!m.profile.postal_address} />
    </div>
  );
}
