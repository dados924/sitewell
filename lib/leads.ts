import "server-only";
import { asUser, type Q } from "@/lib/db";
import { runAudit, noWebsiteResult, type AuditResult } from "@/lib/audit/run";
import { REPORT_LANGS } from "@/lib/audit/catalog";
import { domainOf, placeKey } from "@/lib/discovery/key";
import type { Place } from "@/lib/discovery";
import { UserError } from "@/lib/http";
import { fmtDate } from "@/lib/i18n";
import { sealProof } from "@/lib/proof";
import { env } from "@/lib/env";
import { pingIndexNow } from "@/lib/indexnow";

export type Lead = Record<string, any> & { id: string; name: string; place_key: string; stage: string; website: string | null };

export async function event(q: Q, leadId: string, type: string, data: Record<string, unknown> = {}) {
  await q.q("insert into events(lead_id, type, data) values ($1, $2, $3)", [leadId, type, JSON.stringify(data)]);
}

async function getLeadQ(q: Q, id: string): Promise<Lead> {
  const l = await q.one<Lead>("select * from leads where id = $1", [id]);
  if (!l) throw new UserError("Lead not found.");
  return l;
}

/** Fair-Pitch Lock: refuses work on a business another member is already talking to. */
async function assertClaim(q: Q, lead: Lead, lang = "en") {
  const r = await q.one<{ ok: boolean; expires_at: string }>("select * from try_claim($1, $2)", [lead.place_key, lead.id]);
  if (!r?.ok) throw new UserError(`Another member is talking to this business until ${fmtDate(r!.expires_at, lang)}. Fair-Pitch Lock keeps it to one at a time.`);
}
async function assertContactable(q: Q, lead: Lead) {
  const d = domainOf(lead.website);
  const hit = await q.one("select 1 from opted_out($1, $2)", [[d].filter(Boolean), [lead.name]]);
  if (hit) throw new UserError("This business asked not to be contacted.");
}

export async function saveLeads(userId: string, places: Place[]) {
  return asUser(userId, async (q) => {
    const out: { id: string; key: string; locked: boolean }[] = [];
    for (const p of places.slice(0, 40)) {
      const key = placeKey(p);
      const optedOut = await q.one("select 1 from opted_out($1, $2)", [[domainOf(p.website)].filter(Boolean), [p.name]]);
      if (optedOut) continue;
      const row = await q.one<{ id: string }>(
        `insert into leads(source, source_ref, place_key, name, category, address, city, country_code, lat, lng, website, maps_url, flags, cache_expires_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, case when $1 = 'google' then now() + interval '30 days' end)
         on conflict (owner, place_key) do update set updated_at = now() returning id`,
        [p.source === "demo" ? "demo" : p.source, p.sourceRef, key, p.name.slice(0, 160), p.category, p.address, p.city, p.countryCode, p.lat, p.lng, p.website, p.mapsUrl, p.flags],
      );
      const claim = await q.one<{ ok: boolean }>("select * from try_claim($1, $2)", [key, row!.id]);
      if (p.source === "demo") await q.q("update leads set is_demo = true where id = $1", [row!.id]);
      await event(q, row!.id, "found", { source: p.source });
      out.push({ id: row!.id, key, locked: !claim?.ok });
    }
    return out;
  });
}

export async function auditLead(userId: string, leadId: string): Promise<{ auditId: string; result: AuditResult }> {
  const lead = await asUser(userId, (q) => getLeadQ(q, leadId));
  const result = lead.website ? await runAudit(lead.website, { psi: true, links: 12, deadlineMs: 50000 }).catch(() => null) : noWebsiteResult();
  if (!result) throw new UserError("We couldn't reach that site just now. Try again in a minute.");
  return asUser(userId, async (q) => {
    let shot: string | null = null;
    if (result.meta.screenshot?.startsWith("data:image/")) {
      const [, mime, b64] = result.meta.screenshot.match(/^data:(image\/\w+);base64,(.+)$/) ?? [];
      if (mime && b64) shot = (await q.one<{ id: string }>("insert into media(kind, mime, bytes) values ('screenshot', $1, $2) returning id", [mime, Buffer.from(b64, "base64")]))!.id;
    }
    const meta = { ...result.meta, screenshot: undefined };
    const a = await q.one<{ id: string }>(
      `insert into audits(owner, lead_id, url, final_url, score, categories, findings, meta, screenshot_media_id) values (auth.uid(),$1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [leadId, result.url, result.finalUrl, result.score, JSON.stringify(result.categories), JSON.stringify(result.findings), JSON.stringify(meta), shot],
    );
    await q.q("update leads set score = $1, flags = $2, site_language = coalesce($3, site_language) where id = $4",
      [result.score, result.findings.slice(0, 5).map((f) => f.id), result.meta.language ?? null, leadId]);
    await event(q, leadId, "audited", { score: result.score });
    return { auditId: a!.id, result };
  });
}

export async function createReport(userId: string, leadId: string) {
  let latest = await asUser(userId, (q) => q.one<{ id: string }>("select id from audits where lead_id = $1 order by created_at desc limit 1", [leadId]));
  if (!latest) latest = { id: (await auditLead(userId, leadId)).auditId };
  return asUser(userId, async (q) => {
    const lead = await getLeadQ(q, leadId);
    await assertClaim(q, lead);
    const lang = (REPORT_LANGS as string[]).includes(lead.site_language ?? "") ? lead.site_language : "en";
    const r = await q.one<{ slug: string }>("insert into reports(lead_id, audit_id, language) values ($1,$2,$3) returning slug", [leadId, latest!.id, lang]);
    if (lead.stage === "found") await q.q("update leads set stage = 'reported' where id = $1", [leadId]);
    await event(q, leadId, "reported");
    return r!.slug;
  });
}

export interface DemoConfig {
  layout: "editorial" | "split" | "centered"; brand: string; accent: string; tagline: string; services: string[];
  heroMediaId?: string | null; heroIsStock?: boolean; heroCredit?: string; beforeMediaId?: string | null; beforeUrl?: string | null; cta?: string;
}
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

export async function upsertDemo(userId: string, leadId: string, patch: Partial<DemoConfig>) {
  return asUser(userId, async (q) => {
    const lead = await getLeadQ(q, leadId);
    await assertClaim(q, lead);
    const audit = await q.one<{ meta: any; screenshot_media_id: string | null }>("select meta, screenshot_media_id from audits where lead_id = $1 order by created_at desc limit 1", [leadId]);
    const existing = await q.one<{ config: DemoConfig; slug: string }>("select config, slug from demos where lead_id = $1", [leadId]);
    const colors: string[] = audit?.meta?.colors ?? [];
    const base: DemoConfig = existing?.config ?? {
      layout: "editorial", brand: colors[0] ?? "#2f4a3a", accent: colors[1] ?? "#e7b85c", tagline: "", services: [],
      beforeMediaId: audit?.screenshot_media_id ?? null, beforeUrl: audit?.meta?.screenshotUrl ?? null,
    };
    const config = { ...base, ...patch };
    if (existing) await q.q("update demos set config = $1 where lead_id = $2", [JSON.stringify(config), leadId]);
    else await q.q("insert into demos(lead_id, slug, config) values ($1,$2,$3)", [leadId, `${slugify(lead.name) || "preview"}-${leadId.slice(0, 4)}`, JSON.stringify(config)]);
    return config;
  });
}

export async function publishDemo(userId: string, leadId: string, days: number | null) {
  return asUser(userId, async (q) => {
    const lead = await getLeadQ(q, leadId);
    if (days) {
      await assertClaim(q, lead);
      await assertContactable(q, lead);
      const d = await q.one<{ slug: string; business_approved: boolean }>(
        "update demos set published_at = now(), expires_at = now() + make_interval(days => $1) where lead_id = $2 returning slug, business_approved", [days, leadId]);
      if (!d) throw new UserError("Make the demo first.");
      if (["found", "reported", "replied"].includes(lead.stage)) await q.q("update leads set stage = 'demo_sent' where id = $1", [leadId]);
      await event(q, leadId, "demo_published", { days });
      if (d.business_approved) pingIndexNow([`${env.siteUrl}/d/${d.slug}`]);
      return d.slug;
    }
    await q.q("update demos set published_at = null, expires_at = null where lead_id = $1", [leadId]);
    await event(q, leadId, "demo_unpublished");
    return null;
  });
}

export async function makeProof(userId: string, leadId: string) {
  const first = await asUser(userId, (q) => q.one<{ id: string; score: number }>("select id, score from audits where lead_id = $1 order by created_at asc limit 1", [leadId]));
  if (!first) throw new UserError("Run a check first, so there's a before.");
  const { auditId, result } = await auditLead(userId, leadId);
  return asUser(userId, async (q) => {
    const seal = sealProof(first.id, auditId, first.score, result.score);
    const p = await q.one<{ slug: string }>("insert into proofs(lead_id, before_audit_id, after_audit_id, seal) values ($1,$2,$3,$4) returning slug", [leadId, first.id, auditId, seal]);
    await event(q, leadId, "proof", { before: first.score, after: result.score });
    return { slug: p!.slug, before: first.score, after: result.score };
  });
}

export { assertClaim, assertContactable, getLeadQ };
