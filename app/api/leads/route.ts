import { z } from "zod";
import { body, isRes, member, ok } from "@/lib/http";
import { saveLeads } from "@/lib/leads";
import { placeKey } from "@/lib/discovery/key";

const PlaceSchema = z.object({
  source: z.enum(["osm", "google", "apple", "azure", "demo", "manual"]).transform((s) => (s === "manual" ? "osm" : s) as "osm"),
  sourceRef: z.string().max(200).default(""),
  name: z.string().trim().min(1).max(160),
  category: z.string().max(60).default(""),
  address: z.string().max(240).default(""),
  city: z.string().max(120).default(""),
  countryCode: z.string().max(2).default(""),
  lat: z.number(), lng: z.number(),
  website: z.string().max(300).nullable().default(null),
  mapsUrl: z.string().max(400).nullable().default(null),
  flags: z.array(z.string().max(40)).max(10).default([]),
});

export const POST = member(async (req, m) => {
  const b = await body(req, z.object({ places: z.array(PlaceSchema).min(1).max(40) }));
  if (isRes(b)) return b;
  const saved = await saveLeads(m.userId, b.places.map((p) => ({ ...p, key: placeKey(p) })));
  return ok({ saved });
});
