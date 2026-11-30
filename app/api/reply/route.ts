import { z } from "zod";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { clientId, limit } from "@/lib/rate-limit";
import { asService } from "@/lib/db";

const PHONE = /(\+?\d[\d\s().-]{8,}\d)/g;
const Schema = z.object({
  slug: z.string().max(80), type: z.enum(["report", "demo"]), kind: z.enum(["reply", "booking", "removal"]),
  name: z.string().trim().max(80).default(""), email: z.string().trim().max(200).default(""),
  message: z.string().trim().max(1500).default(""), website: z.string().max(0, "Blocked.").default(""), // honeypot
});

/** Business replies, booking requests and preview removals from public pages. Lands in the member's inbox. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  if (b.kind !== "removal" && (!b.name || !z.string().email().safeParse(b.email).success)) return fail(400, "Add your name and a valid email.");
  if (!(await limit(`reply:${await clientId()}`, 8, 3600)).ok) return fail(429, "Too many messages. Try again later.");
  const done = await asService(async (q) => {
    const t = b.type === "report"
      ? await q.one<{ owner: string; lead_id: string; demo_id: null }>("select owner, lead_id, null as demo_id from reports where slug = $1", [b.slug])
      : await q.one<{ owner: string; lead_id: string; demo_id: string }>("select owner, lead_id, id as demo_id from demos where slug = $1", [b.slug]);
    if (!t) return false;
    // We never store phone numbers, even if someone types one in a message.
    const message = b.message.replace(PHONE, "[number removed]");
    await q.q("insert into inbox(owner, lead_id, kind, from_name, from_email, message) values ($1,$2,$3,$4,lower($5),$6)",
      [t.owner, t.lead_id, b.kind, b.name, b.email, b.kind === "removal" ? "Asked to take the preview down. It's offline now." : message]);
    await q.q("insert into events(owner, lead_id, type) values ($1,$2,$3)", [t.owner, t.lead_id, b.kind === "removal" ? "demo_removed_by_business" : "replied"]);
    if (b.kind === "removal" && t.demo_id) await q.q("update demos set published_at = null, expires_at = null, business_approved = false where id = $1", [t.demo_id]);
    else await q.q("update leads set stage = 'replied' where id = $1 and stage in ('found','reported','demo_sent')", [t.lead_id]);
    await q.q("update claims set expires_at = greatest(expires_at, now() + interval '30 days') where lead_id = $1", [t.lead_id]);
    return true;
  });
  return done ? ok() : fail(404, "This page is no longer available.");
}
