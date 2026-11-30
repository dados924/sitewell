import { z } from "zod";
import { body, fail, isRes, member, ok, UserError } from "@/lib/http";
import { auditLead, createReport, event, makeProof, publishDemo, upsertDemo, getLeadQ } from "@/lib/leads";
import { draftOutreach, markSent } from "@/lib/outreach";
import { asUser } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { pingIndexNow } from "@/lib/indexnow";

export const maxDuration = 60;
const STAGES = ["found", "reported", "replied", "demo_sent", "signed", "archived"] as const;
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("audit") }),
  z.object({ action: z.literal("report") }),
  z.object({ action: z.literal("demo"), config: z.object({
    layout: z.enum(["editorial", "split", "centered"]).optional(), brand: hex.optional(), accent: hex.optional(),
    tagline: z.string().max(140).optional(), services: z.array(z.string().max(40)).max(4).optional(), cta: z.string().max(30).optional(),
    heroMediaId: z.string().uuid().nullable().optional(), heroIsStock: z.boolean().optional(), heroCredit: z.string().max(80).optional(),
    beforeMediaId: z.string().uuid().nullable().optional(),
  }) }),
  z.object({ action: z.literal("publish"), days: z.number().int().min(1).max(30) }),
  z.object({ action: z.literal("unpublish") }),
  z.object({ action: z.literal("approve"), approved: z.boolean() }),
  z.object({ action: z.literal("draft"), to: z.string().trim().max(200).optional() }),
  z.object({ action: z.literal("sent"), outreachId: z.string().uuid() }),
  z.object({ action: z.literal("stage"), stage: z.enum(STAGES) }),
  z.object({ action: z.literal("update"), notes: z.string().max(4000).optional(), website: z.string().trim().max(300).nullable().optional() }),
  z.object({ action: z.literal("proof") }),
  z.object({ action: z.literal("proof_index"), indexable: z.boolean() }),
]);

export const POST = member<{ params: Promise<{ id: string }> }>(async (req, m, { params }) => {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return fail(404, "Lead not found.");
  const b = await body(req, Action);
  if (isRes(b)) return b;
  const heavy = ["audit", "proof", "report"].includes(b.action);
  if (heavy && !(await limit(`audit:${m.userId}`, 60, 3600)).ok) return fail(429, "Hourly check limit reached. It resets within the hour.");

  switch (b.action) {
    case "audit": { const r = await auditLead(m.userId, id); return ok({ score: r.result.score }); }
    case "report": return ok({ slug: await createReport(m.userId, id) });
    case "demo": return ok({ config: await upsertDemo(m.userId, id, b.config) });
    case "publish": return ok({ slug: await publishDemo(m.userId, id, b.days) });
    case "unpublish": await publishDemo(m.userId, id, null); return ok();
    case "draft": {
      if (b.to && !z.string().email().safeParse(b.to).success) throw new UserError("That email address doesn't look right.");
      return ok(await draftOutreach(m.userId, id, b.to ?? ""));
    }
    case "sent": await markSent(m.userId, id, b.outreachId); return ok();
    case "proof": return ok(await makeProof(m.userId, id));
    default: break;
  }
  return asUser(m.userId, async (q) => {
    const lead = await getLeadQ(q, id);
    if (b.action === "approve") {
      const d = await q.one<{ slug: string; published_at: string | null }>("update demos set business_approved = $1 where lead_id = $2 returning slug, published_at", [b.approved, id]);
      if (d?.published_at && b.approved) pingIndexNow([`${env.siteUrl}/d/${d.slug}`]);
      return ok();
    }
    if (b.action === "proof_index") {
      const p = await q.one<{ slug: string }>("update proofs set indexable = $1 where lead_id = $2 returning slug", [b.indexable, id]);
      if (p && b.indexable) pingIndexNow([`${env.siteUrl}/p/${p.slug}`]);
      return ok();
    }
    if (b.action === "stage") {
      await q.q("update leads set stage = $1 where id = $2", [b.stage, id]);
      if (b.stage === "archived") await q.q("select release_claim($1)", [lead.place_key]);
      await event(q, id, b.stage === "archived" ? "archived" : "stage", { stage: b.stage });
      return ok();
    }
    if (b.action === "update") {
      if (b.notes !== undefined) await q.q("update leads set notes = $1 where id = $2", [b.notes, id]);
      if (b.website !== undefined) await q.q("update leads set website = $1 where id = $2", [b.website || null, id]);
      return ok();
    }
    return fail(400, "Unknown action.");
  });
});
