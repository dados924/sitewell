import { z } from "zod";
import { body, fail, isRes, member, ok } from "@/lib/http";
import { limit } from "@/lib/rate-limit";
import { CATEGORIES, geocode, search, ATTRIBUTION } from "@/lib/discovery";
import { asUser } from "@/lib/db";
import { domainOf } from "@/lib/discovery/key";

export const maxDuration = 45;
const Schema = z.object({
  category: z.string().refine((c) => c in CATEGORIES, "Pick a category."),
  place: z.string().trim().max(120).optional(),
  country: z.string().length(2).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  radius: z.number().min(100).max(10000).default(2500),
  demo: z.boolean().optional(),
});

export const POST = member(async (req, m) => {
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  if (!(await limit(`disc:${m.userId}`, 40, 3600)).ok) return fail(429, "That's a lot of searching. Take a breather and try again within the hour.");
  let lat = b.lat, lng = b.lng;
  if (lat == null || lng == null) {
    if (!b.place && !b.demo) return fail(400, "Enter a city or neighbourhood.");
    const g = b.demo ? { lat: 43.6532, lng: -79.3832 } : await geocode(b.place!, b.country);
    if (!g) return fail(404, "We couldn't find that place. Try adding the region or country.");
    ({ lat, lng } = g);
  }
  const res = await search({ category: b.category, lat, lng, radius: b.radius, text: b.place ? `${CATEGORIES[b.category].q} in ${b.place}` : undefined, demo: b.demo });
  // Fair-Pitch Lock status and network-wide opt-outs, without revealing who holds a claim.
  const keys = res.places.map((p) => p.key);
  const [claims, out] = await asUser(m.userId, (q) => Promise.all([
    q.q<{ place_key: string; locked: boolean; mine: boolean; expires_at: string }>("select * from claim_status($1)", [keys]),
    q.q<{ domain: string; business_name: string }>("select * from opted_out($1, $2)", [res.places.map((p) => domainOf(p.website)).filter(Boolean), res.places.map((p) => p.name)]),
  ]));
  const places = res.places
    .filter((p) => !out.some((o) => (o.domain && o.domain === domainOf(p.website)) || (o.business_name && o.business_name.toLowerCase() === p.name.toLowerCase())))
    .map((p) => { const c = claims.find((x) => x.place_key === p.key); return { ...p, locked: !!c?.locked, mine: !!c?.mine, lockedUntil: c?.locked ? c.expires_at : undefined }; });
  return ok({ places, center: { lat, lng }, attribution: res.sources.map((s) => ATTRIBUTION[s]), errors: res.errors });
});
