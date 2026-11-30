import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { asService } from "@/lib/db";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/opt-out`, changeFrequency: "yearly", priority: 0.4 },
    ...["privacy", "terms", "outreach-rules", "security"].map((p) => ({ url: `${base}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
  // Only previews the business approved, while live, and proofs the client agreed to publish.
  const rows = await asService(async (q) => ({
    demos: await q.q<{ slug: string; published_at: string }>("select d.slug, d.published_at from demos d join leads l on l.id = d.lead_id where d.business_approved and not l.is_demo and d.published_at is not null and d.expires_at > now() limit 5000"),
    proofs: await q.q<{ slug: string; created_at: string }>("select p.slug, p.created_at from proofs p join leads l on l.id = p.lead_id where p.indexable and not l.is_demo limit 5000"),
  })).catch(() => ({ demos: [], proofs: [] }));
  return [
    ...pages,
    ...rows.demos.map((d) => ({ url: `${base}/d/${d.slug}`, lastModified: new Date(d.published_at), changeFrequency: "daily" as const, priority: 0.6 })),
    ...rows.proofs.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: new Date(p.created_at), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
