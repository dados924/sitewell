import "server-only";
import { cache } from "react";
import { asService } from "@/lib/db";

// Public pages read through narrow, slug-keyed queries. Slugs are unguessable; nothing here lists or searches.
const MEMBER = "p.display_name, p.business_name, p.brand_color, p.logo_media_id, p.booking_url, p.show_via_sitewell, p.locale as member_locale, p.email as member_email";

export const getReport = cache(async (slug: string) => {
  if (!/^[a-z0-9]{12,40}$/i.test(slug)) return null;
  return asService(async (q) => {
    const r = await q.one<any>(
      `select r.id, r.slug, r.language, r.created_at, r.owner, r.lead_id, l.name, l.website, l.city, l.category, l.is_demo,
              a.score, a.categories, a.findings, a.meta, a.created_at as checked_at, a.url, ${MEMBER}
       from reports r join leads l on l.id = r.lead_id join audits a on a.id = r.audit_id join profiles p on p.id = r.owner where r.slug = $1`, [slug]);
    if (!r) return null;
    const demo = await q.one<{ slug: string }>("select slug from demos where lead_id = $1 and published_at is not null and expires_at > now()", [r.lead_id]);
    return { ...r, demoSlug: demo?.slug ?? null };
  });
});

export const getDemo = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return null;
  return asService((q) => q.one<any>(
    `select d.*, l.name, l.category, l.city, l.address, l.maps_url, l.website, l.is_demo, ${MEMBER},
            (select a.screenshot_media_id from audits a where a.lead_id = d.lead_id and a.screenshot_media_id is not null order by a.created_at desc limit 1) as shot_id,
            (select a.meta->>'screenshotUrl' from audits a where a.lead_id = d.lead_id order by a.created_at desc limit 1) as shot_url,
            (select r.language from reports r where r.lead_id = d.lead_id order by r.created_at desc limit 1) as language
     from demos d join leads l on l.id = d.lead_id join profiles p on p.id = d.owner where d.slug = $1`, [slug]));
});

export const getProof = cache(async (slug: string) => {
  if (!/^[a-z0-9]{12,40}$/i.test(slug)) return null;
  return asService((q) => q.one<any>(
    `select pr.*, l.name, l.website, l.city, b.score as before_score, b.categories as before_cats, b.created_at as before_at,
            a.score as after_score, a.categories as after_cats, a.created_at as after_at, ${MEMBER}
     from proofs pr join leads l on l.id = pr.lead_id join audits b on b.id = pr.before_audit_id join audits a on a.id = pr.after_audit_id
     join profiles p on p.id = pr.owner where pr.slug = $1`, [slug]));
});

export function isLive(d: { published_at: string | null; expires_at: string | null }) {
  return !!d.published_at && !!d.expires_at && new Date(d.expires_at) > new Date();
}
