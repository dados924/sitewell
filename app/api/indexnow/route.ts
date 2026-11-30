import { indexNowKey, pingIndexNow } from "@/lib/indexnow";
import { env } from "@/lib/env";
import { asService } from "@/lib/db";

/** GET: serves the IndexNow key (keyLocation). POST with the cron secret: resubmits every indexable public URL. */
export async function GET() {
  return new Response(indexNowKey(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function POST(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response(null, { status: 401 });
  const urls = await asService(async (q) => [
    ...(await q.q<{ slug: string }>("select slug from demos where business_approved and published_at is not null and expires_at > now()")).map((d) => `${env.siteUrl}/d/${d.slug}`),
    ...(await q.q<{ slug: string }>("select slug from proofs where indexable")).map((p) => `${env.siteUrl}/p/${p.slug}`),
    `${env.siteUrl}/`,
  ]);
  pingIndexNow(urls);
  return Response.json({ submitted: urls.length });
}
