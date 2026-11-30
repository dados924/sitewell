import { z } from "zod";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { clientId, limit } from "@/lib/rate-limit";
import { runAudit } from "@/lib/audit/run";
import { BlockedError } from "@/lib/audit/net";
import { describe } from "@/lib/audit/catalog";
import { asService } from "@/lib/db";
import { log } from "@/lib/log";

export const maxDuration = 30;
const Schema = z.object({ url: z.string().trim().min(3, "Paste a web address.").max(300), lang: z.string().max(5).optional() });

/** Public lead magnet: a real passive scan, rate-limited, top findings only. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  const who = await clientId();
  const [mine, all] = await Promise.all([limit(`scan:${who}`, 5, 3600), limit("scan:global", 400, 3600)]);
  if (!mine.ok || !all.ok) return fail(429, "You've used today's free scans for this hour. Members scan without limits.", { retryAfter: mine.retryAfter });
  try {
    const r = await runAudit(b.url, { psi: false, links: 6, deadlineMs: 14000 });
    await asService((q) => q.q(
      "insert into audits(owner, url, final_url, score, categories, findings, meta) values (null, $1, $2, $3, $4, $5, $6)",
      [r.url, r.finalUrl, r.score, JSON.stringify(r.categories), JSON.stringify(r.findings), JSON.stringify({ ...r.meta, screenshot: undefined, public: true })],
    ));
    const lang = b.lang ?? "en";
    return ok({
      url: r.finalUrl ?? r.url, score: r.score, categories: r.categories, total: r.findings.length, passed: r.passed,
      top: r.findings.slice(0, 3).map((f) => ({ sev: f.sev, cat: f.cat, ...describe(f.id, lang, f.params) })),
      language: r.meta.language, durationMs: r.meta.durationMs,
    });
  } catch (e) {
    if (e instanceof BlockedError) return fail(400, e.message);
    log.warn("scan.failed", { err: (e as Error).message });
    return fail(502, "We couldn't reach that site. Check the address and try again.");
  }
}
