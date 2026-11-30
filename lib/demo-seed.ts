import "server-only";
import { asUser, type Q } from "@/lib/db";
import { CATALOG } from "@/lib/audit/catalog";
import { scoreFindings, type Finding } from "@/lib/audit/run";
import { placeKey } from "@/lib/discovery/key";
import { sealProof } from "@/lib/proof";

// Labeled demo data. Every business is fictional and uses the reserved .example domain.
type F = [string, Record<string, string | number>?];
const LEADS: {
  name: string; category: string; city: string; cc: string; lat: number; lng: number; site: string | null; lang: string;
  stage: string; findings: F[]; address?: string; colors: string[]; views?: number; reply?: string; demo?: boolean; proof?: boolean;
}[] = [
  { name: "Marrow & Rye Bakery", address: "881 Queen St W", category: "bakery", city: "Toronto", cc: "CA", lat: 43.6532, lng: -79.4111, site: "http://marrowandrye.example", lang: "en", stage: "reported", views: 3, demo: true,
    colors: ["#8c3b2a", "#e9d8b4"], findings: [["no_https"], ["no_viewport"], ["outdated_software", { name: "WordPress", version: "5.1.2" }], ["missing_alt", { count: 9 }], ["no_description"], ["no_local_schema"], ["missing_headers", { list: "CSP, nosniff, clickjacking, referrer" }]] },
  { name: "Northline Auto Repair", address: "42 Dovercourt Rd", category: "car_repair", city: "Toronto", cc: "CA", lat: 43.6611, lng: -79.4302, site: null, lang: "en", stage: "found", colors: [], findings: [["no_website"]] },
  { name: "Casa Lumbre Taquería", address: "1104 E 6th St", category: "restaurant", city: "Austin", cc: "US", lat: 30.2622, lng: -97.7224, site: "https://casalumbre.example", lang: "es", stage: "replied",
    reply: "Hola, vimos el informe. ¿Podemos hablar el jueves por la tarde?", colors: ["#d2491f", "#1f5c4a"],
    findings: [["slow_server", { seconds: "3.9" }], ["broken_links", { count: 4 }], ["unlabeled_fields", { count: 3 }], ["no_social_preview"], ["version_exposed", { value: "Apache/2.4.29, PHP/7.2.24" }], ["outdated_software", { name: "PHP", version: "7.2.24" }]] },
  { name: "Fern & Fade Barbers", address: "214 Oldham St", category: "barber", city: "Manchester", cc: "GB", lat: 53.4808, lng: -2.2374, site: "https://fernandfade.example", lang: "en", stage: "demo_sent", demo: true, views: 5,
    colors: ["#2f4a3a", "#c9a46a"], findings: [["mixed_content", { count: 6 }], ["missing_alt", { count: 4 }], ["no_h1"], ["no_sitemap"], ["cert_expiring", { days: 12 }]] },
  { name: "Pâtisserie Clément", address: "5120 Av. du Parc", category: "bakery", city: "Montréal", cc: "CA", lat: 45.5229, lng: -73.5878, site: "https://patisserieclement.example", lang: "fr", stage: "found",
    colors: ["#e6a9b8", "#3c2a4d"], findings: [["no_viewport"], ["zoom_disabled"], ["no_title"], ["no_canonical"], ["empty_links", { count: 5 }]] },
  { name: "Kestrel Dental", address: "2290 W 4th Ave", category: "dentist", city: "Vancouver", cc: "CA", lat: 49.2634, lng: -123.1386, site: "https://kestreldental.example", lang: "en", stage: "signed", proof: true,
    colors: ["#2b6cb0", "#e2f0fb"], findings: [["no_https"], ["outdated_software", { name: "jQuery", version: "1.11.3" }], ["no_viewport"], ["missing_alt", { count: 12 }], ["no_description"]] },
];

const TAGLINES: Record<string, string> = {
  bakery: "Bread with a long rise and a short walk from home.",
  restaurant: "Tortillas pressed by hand, every morning.",
  barber: "Clean fades, hot towels, no rush.",
  dentist: "Gentle care for the whole family.",
  car_repair: "Honest repairs, explained in plain words.",
};

function auditRow(f: F[], site: string | null, colors: string[], lang: string, daysAgo: number) {
  const findings: Finding[] = f.map(([id, params]) => ({ id, params, sev: CATALOG[id].sev, cat: CATALOG[id].cat }));
  const s = scoreFindings(findings);
  const score = site ? s.score : 0;
  return { findings, categories: site ? s.categories : { security: 0, speed: 0, access: 0, seo: 0, health: 0 }, score,
    meta: { colors, language: lang, tech: [], https: !!site?.startsWith("https"), psi: false, reachable: !!site, durationMs: 8200, ranAt: new Date(Date.now() - daysAgo * 864e5).toISOString(), demo: true } };
}

async function insertAudit(q: Q, leadId: string, url: string, a: ReturnType<typeof auditRow>, daysAgo: number, screenshot?: string | null) {
  return (await q.one<{ id: string }>(
    `insert into audits(owner, lead_id, url, final_url, score, categories, findings, meta, created_at)
     values (auth.uid(), $1, $2, $2, $3, $4, $5, $6, now() - make_interval(days => $7)) returning id`,
    [leadId, url, a.score, JSON.stringify(a.categories), JSON.stringify(a.findings), JSON.stringify({ ...a.meta, screenshotUrl: screenshot ?? undefined }), daysAgo],
  ))!.id;
}

export async function seedDemo(userId: string) {
  await asUser(userId, async (q) => {
    await q.q("update profiles set display_name = case when display_name in ('', 'demo') then 'Riley Mercer' else display_name end, business_name = case when business_name = '' then 'Mercer Web Studio' else business_name end, postal_address = case when postal_address = '' then '120 Example Ave, Suite 4, Toronto ON M5V 0A1' else postal_address end where id = auth.uid()");
    let day = 9;
    for (const L of LEADS) {
      day -= 1;
      const key = placeKey({ name: L.name, website: L.site, lat: L.lat, lng: L.lng });
      const lead = await q.one<{ id: string }>(
        `insert into leads(source, place_key, name, category, city, country_code, lat, lng, website, site_language, stage, is_demo, address, created_at)
         values ('demo', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11, now() - make_interval(days => $12))
         on conflict (owner, place_key) do nothing returning id`,
        [key, L.name, L.category, L.city, L.cc, L.lat, L.lng, L.site, L.lang, L.stage, L.address ?? "", day + 2],
      );
      if (!lead) continue;
      const a = auditRow(L.findings, L.site, L.colors, L.lang, day);
      const shot = L.name.startsWith("Marrow") ? "/demo/before-marrow.jpg" : L.name.startsWith("Fern") ? "/demo/before-fern.jpg" : null;
      const auditId = await insertAudit(q, lead.id, L.site ?? "", a, day, shot);
      await q.q("update leads set score = $1, flags = $2 where id = $3", [a.score, L.findings.map(([id]) => id).slice(0, 4), lead.id]);
      await q.q("select * from try_claim($1, $2)", [key, lead.id]);
      await q.q("insert into events(lead_id, type, created_at) values ($1, 'found', now() - make_interval(days => $2)), ($1, 'audited', now() - make_interval(days => $3))", [lead.id, day + 2, day]);
      if (["reported", "replied", "demo_sent", "signed"].includes(L.stage)) {
        await q.q("insert into reports(lead_id, audit_id, language, views, last_viewed_at) values ($1,$2,$3,$4, now() - interval '5 hours')", [lead.id, auditId, L.lang, L.views ?? 1]);
        await q.q("insert into events(lead_id, type, created_at) values ($1, 'reported', now() - make_interval(days => $2))", [lead.id, Math.max(0, day - 1)]);
        await q.q(`insert into inbox(owner, lead_id, kind, message, created_at) values (auth.uid(), $1, 'view', 'Opened the report', now() - interval '5 hours')`, [lead.id]);
      }
      if (L.reply) {
        await q.q(`insert into inbox(owner, lead_id, kind, from_name, from_email, message) values (auth.uid(), $1, 'reply', 'Lucía Ortega', 'lucia@casalumbre.example', $2)`, [lead.id, L.reply]);
        await q.q("insert into events(lead_id, type) values ($1, 'replied')", [lead.id]);
      }
      if (L.demo) {
        const slug = `${L.name.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").replace(/\s+/g, "-")}-${lead.id.slice(0, 4)}`;
        const live = L.stage === "demo_sent";
        await q.q(
          `insert into demos(lead_id, slug, config, published_at, expires_at) values ($1, $2, $3, $4, $5)`,
          [lead.id, slug, JSON.stringify({ layout: L.category === "barber" ? "split" : "editorial", brand: L.colors[0], accent: L.colors[1], tagline: TAGLINES[L.category] ?? "", services: [], beforeUrl: shot }),
            live ? new Date(Date.now() - 2 * 864e5).toISOString() : null, live ? new Date(Date.now() + 5 * 864e5).toISOString() : null],
        );
        if (live) await q.q("insert into events(lead_id, type) values ($1, 'demo_published')", [lead.id]);
      }
      if (L.proof) {
        const after = auditRow([["missing_headers", { list: "referrer" }]], L.site, L.colors, L.lang, 0);
        const afterId = await insertAudit(q, lead.id, L.site!, after, 0);
        const seal = sealProof(auditId, afterId, a.score, after.score);
        await q.q("insert into proofs(lead_id, before_audit_id, after_audit_id, seal, indexable) values ($1,$2,$3,$4,true)", [lead.id, auditId, afterId, seal]);
        await q.q("insert into events(lead_id, type) values ($1, 'signed'), ($1, 'proof')", [lead.id]);
      }
    }
  });
}

export async function clearDemo(userId: string) {
  await asUser(userId, async (q) => {
    const keys = await q.q<{ place_key: string }>("select place_key from leads where is_demo");
    for (const k of keys) await q.q("select release_claim($1)", [k.place_key]);
    await q.q("delete from leads where is_demo");
  });
}
