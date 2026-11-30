import { member, ok } from "@/lib/http";
import { enqueueAudits, runJobs } from "@/lib/jobs";
import { limit } from "@/lib/rate-limit";

export const maxDuration = 60;

/** Queue a check for every found lead that hasn't been checked, then work through a few right away. */
export const POST = member(async (_req, m) => {
  if (!(await limit(`jobs:${m.userId}`, 10, 3600)).ok) return ok({ queued: 0, ran: 0 });
  const queued = await enqueueAudits(m.userId);
  const ran = await runJobs(2);
  return ok({ queued, ran });
});
