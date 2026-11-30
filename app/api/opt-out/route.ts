import { z } from "zod";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { asService } from "@/lib/db";
import { domainOf } from "@/lib/discovery/key";
import { clientId, limit } from "@/lib/rate-limit";

/** Network-wide opt-out for businesses. No account, no verification step: being left alone shouldn't take effort. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, z.object({ website: z.string().trim().max(200).default(""), name: z.string().trim().max(160).default(""), city: z.string().trim().max(120).default("") }));
  if (isRes(b)) return b;
  if (!b.website && !b.name) return fail(400, "Enter your website or business name.");
  if (!(await limit(`optout:${await clientId()}`, 10, 3600)).ok) return fail(429, "Try again later.");
  const d = domainOf(b.website);
  await asService(async (q) => {
    await q.q("insert into dnc(owner, domain, business_name, city, reason) values (null, $1, $2, $3, 'business opt-out') on conflict do nothing", [d, b.name, b.city]);
    // Take down any live previews and release claims for this business across the network.
    const leads = await q.q<{ id: string; owner: string; place_key: string }>(
      "select id, owner, place_key from leads where ($1 <> '' and website ilike '%' || $1 || '%') or ($2 <> '' and lower(name) = lower($2))", [d, b.name]);
    for (const l of leads) {
      await q.q("update demos set published_at = null, expires_at = null where lead_id = $1", [l.id]);
      await q.q("update leads set stage = 'archived' where id = $1", [l.id]);
      await q.q("insert into inbox(owner, lead_id, kind, message) values ($1,$2,'unsubscribe','Opted out of all Sitewell outreach')", [l.owner, l.id]);
      await q.q("delete from claims where place_key = $1", [l.place_key]);
    }
  });
  return ok();
}
