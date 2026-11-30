import { env, providers } from "@/lib/env";
import { asService } from "@/lib/db";
import { log } from "@/lib/log";
import { runJobs } from "@/lib/jobs";

export const maxDuration = 60;

/**
 * Daily housekeeping (Vercel Cron or any scheduler with the secret):
 * expire Google-sourced cached fields (Maps Platform terms), drop old rate-limit rows,
 * clear expired claims and previews, and trim analytics older than 13 months.
 */
export async function GET(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response(null, { status: 401 });
  const out = await asService(async (q) => {
    const r: Record<string, number> = {};
    // Google content may not be cached beyond its window: keep the place id, blank the rest until refreshed.
    r.googleExpired = (await q.q("update leads set address = '', maps_url = null, cache_expires_at = null where source = 'google' and cache_expires_at < now() returning id")).length;
    r.claims = (await q.q("delete from claims where expires_at < now() returning place_key")).length;
    r.previews = (await q.q("update demos set published_at = null where expires_at < now() - interval '30 days' and published_at is not null returning id")).length;
    r.rateRows = (await q.q("delete from rate_limits where window_start < now() - interval '2 days' returning key")).length;
    r.pageViews = (await q.q("delete from page_views where day < current_date - 400 returning id")).length;
    r.codes = (await q.q("delete from auth_codes where expires_at < now() returning email")).length;
    r.jobs = (await q.q("update jobs set status = 'queued', run_after = now() + make_interval(mins => power(2, attempts)::int) where status = 'running' and created_at < now() - interval '10 minutes' and attempts < 5 returning id")).length;
    return r;
  });
  const ran = await runJobs(3);
  log.info("cron.daily", { ...out, ran, google: providers.google });
  return Response.json(out);
}
