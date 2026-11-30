import "server-only";
import { asService, asUser } from "@/lib/db";
import { auditLead } from "@/lib/leads";
import { log } from "@/lib/log";

/** Small Postgres-backed queue: each job has a timeout, retries with exponential backoff, max 5 attempts. */
export async function enqueueAudits(userId: string) {
  return asUser(userId, async (q) => (await q.q(
    `insert into jobs(owner, kind, payload)
     select auth.uid(), 'audit', jsonb_build_object('leadId', l.id) from leads l
     where l.stage = 'found' and not exists (select 1 from audits a where a.lead_id = l.id)
       and not exists (select 1 from jobs j where j.payload->>'leadId' = l.id::text and j.status in ('queued','running'))
     returning id`)).length);
}

export async function runJobs(max = 3, budgetMs = 50000) {
  const t0 = Date.now();
  let done = 0;
  while (done < max && Date.now() - t0 < budgetMs - 20000) {
    const job = await asService((q) => q.one<{ id: string; owner: string; kind: string; payload: any; attempts: number }>(
      `update jobs set status = 'running', attempts = attempts + 1 where id = (
         select id from jobs where status = 'queued' and run_after <= now() order by run_after limit 1 for update skip locked
       ) returning id, owner, kind, payload, attempts`));
    if (!job) break;
    try {
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 55000));
      if (job.kind === "audit") await Promise.race([auditLead(job.owner, job.payload.leadId), timeout]);
      await asService((q) => q.q("update jobs set status = 'done', last_error = null where id = $1", [job.id]));
    } catch (e) {
      const final = job.attempts >= 5;
      await asService((q) => q.q(
        "update jobs set status = $2, last_error = $3, run_after = now() + make_interval(mins => power(2, attempts)::int) where id = $1",
        [job.id, final ? "failed" : "queued", String((e as Error).message).slice(0, 200)]));
      log.warn("jobs.failed", { kind: job.kind, attempts: job.attempts });
    }
    done++;
  }
  return done;
}
