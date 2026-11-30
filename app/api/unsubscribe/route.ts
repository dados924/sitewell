import { z } from "zod";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { asService } from "@/lib/db";
import { domainOf } from "@/lib/discovery/key";
import { clientId, limit } from "@/lib/rate-limit";

/** One tap from the email footer. Adds the business to the member's do-not-contact list, and optionally the whole network's. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, z.object({ token: z.string().regex(/^[a-f0-9]{24,40}$/), all: z.boolean().default(false) }));
  if (isRes(b)) return b;
  if (!(await limit(`unsub:${await clientId()}`, 20, 3600)).ok) return fail(429, "Try again later.");
  const done = await asService(async (q) => {
    const o = await q.one<{ owner: string; lead_id: string; to_email: string; website: string | null; name: string; city: string; place_key: string }>(
      "select o.owner, o.lead_id, o.to_email, l.website, l.name, l.city, l.place_key from outreach o join leads l on l.id = o.lead_id where o.unsub_token = $1", [b.token]);
    if (!o) return false;
    const d = domainOf(o.website);
    const add = (owner: string | null) => q.q(
      "insert into dnc(owner, domain, email, business_name, city, reason) values ($1,$2,$3,$4,$5,'unsubscribe') on conflict do nothing",
      [owner, d, o.to_email, o.name, o.city]);
    await add(o.owner);
    if (b.all) await add(null);
    await q.q("insert into inbox(owner, lead_id, kind, message) values ($1,$2,'unsubscribe',$3)", [o.owner, o.lead_id, b.all ? "Unsubscribed from all Sitewell members" : "Unsubscribed"]);
    await q.q("update leads set stage = 'archived' where id = $1", [o.lead_id]);
    await q.q("update demos set published_at = null, expires_at = null where lead_id = $1", [o.lead_id]);
    await q.q("delete from claims where place_key = $1", [o.place_key]);
    return true;
  });
  return done ? ok() : fail(404, "Link not found.");
}
