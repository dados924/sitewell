import "server-only";
import { SignJWT, importPKCS8 } from "jose";
import { env, providers } from "@/lib/env";
import { safeFetch } from "@/lib/audit/net";
import { domainOf, normName, placeKey } from "./key";
import { log } from "@/lib/log";

export type Source = "osm" | "google" | "apple" | "azure" | "demo";
export interface Place {
  source: Source; sourceRef: string; name: string; category: string; address: string; city: string; countryCode: string;
  lat: number; lng: number; website: string | null; mapsUrl: string | null; key: string;
  distance?: number; bearing?: number; flags: string[]; locked?: boolean; mine?: boolean; lockedUntil?: string;
}

export const CATEGORIES: Record<string, { label: string; osm: string[]; google: string[]; q: string }> = {
  any: { label: "Any", osm: [], google: [], q: "local business" },
  restaurant: { label: "Restaurants", osm: ["amenity=restaurant", "amenity=fast_food"], google: ["restaurant"], q: "restaurant" },
  cafe: { label: "Cafés", osm: ["amenity=cafe"], google: ["cafe"], q: "cafe" },
  bakery: { label: "Bakeries", osm: ["shop=bakery", "shop=pastry"], google: ["bakery"], q: "bakery" },
  salon: { label: "Salons & barbers", osm: ["shop=hairdresser", "shop=beauty"], google: ["hair_care", "beauty_salon"], q: "hair salon" },
  dentist: { label: "Dentists & clinics", osm: ["amenity=dentist", "amenity=clinic"], google: ["dentist"], q: "dentist" },
  car_repair: { label: "Auto repair", osm: ["shop=car_repair", "shop=tyres"], google: ["car_repair"], q: "auto repair" },
  trades: { label: "Trades", osm: ["craft=plumber", "craft=electrician", "craft=carpenter", "craft=roofer", "craft=hvac"], google: ["plumber", "electrician"], q: "plumber" },
  retail: { label: "Shops", osm: ["shop=clothes", "shop=gift", "shop=florist", "shop=books", "shop=shoes"], google: ["clothing_store", "florist", "book_store"], q: "boutique" },
  fitness: { label: "Fitness", osm: ["leisure=fitness_centre", "leisure=sports_centre"], google: ["gym"], q: "gym" },
  professional: { label: "Lawyers & accountants", osm: ["office=lawyer", "office=accountant"], google: ["lawyer", "accounting"], q: "lawyer" },
};
CATEGORIES.any.osm = Object.values(CATEGORIES).flatMap((c) => c.osm);
CATEGORIES.any.google = ["restaurant", "cafe", "bakery", "hair_care", "dentist", "car_repair", "clothing_store", "gym"];

export const ATTRIBUTION: Record<Source, string> = {
  osm: "© OpenStreetMap contributors (ODbL)", google: "Places data: Google Maps", apple: "Places data: Apple Maps", azure: "Places data: Microsoft Azure Maps", demo: "Demo data",
};

const UA = () => `Sitewell/1.0 (${env.osmContact || env.siteUrl})`;
const cache = new Map<string, { at: number; v: unknown }>();
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.v as T;
  const v = await fn();
  cache.set(key, { at: Date.now(), v });
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  return v;
}
async function getJson(url: string, init: RequestInit = {}, tries = 2): Promise<any> {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
    if (r.ok) return r.json();
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 800 * 2 ** i)); continue; } // backoff
    throw new Error(`${new URL(url).host} ${r.status}`);
  }
  throw new Error(`${new URL(url).host} busy`);
}

// ---------- geocoding (OpenStreetMap Nominatim: 1 req/s policy, cached) ----------
export async function geocode(q: string, cc?: string): Promise<{ lat: number; lng: number; city: string } | null> {
  return cached(`geo:${q}:${cc}`, 864e5, async () => {
    const u = new URL("https://nominatim.openstreetmap.org/search");
    u.search = new URLSearchParams({ q, format: "jsonv2", limit: "1", addressdetails: "1", ...(cc ? { countrycodes: cc.toLowerCase() } : {}) }).toString();
    const j = await getJson(u.toString(), { headers: { "user-agent": UA() } });
    const r = j?.[0];
    return r ? { lat: +r.lat, lng: +r.lon, city: r.address?.city || r.address?.town || r.name || q } : null;
  });
}

// ---------- providers ----------
async function osm(cat: string, lat: number, lng: number, radius: number): Promise<Place[]> {
  const tags = CATEGORIES[cat]?.osm ?? CATEGORIES.any.osm;
  const sel = tags.map((t) => { const [k, v] = t.split("="); return `nwr["${k}"="${v}"]["name"](around:${radius},${lat},${lng});`; }).join("");
  const q = `[out:json][timeout:20];(${sel});out center tags 90;`;
  const j = await cached(`osm:${q}`, 6e5, () => getJson("https://overpass-api.de/api/interpreter", {
    method: "POST", headers: { "user-agent": UA(), "content-type": "application/x-www-form-urlencoded" }, body: `data=${encodeURIComponent(q)}`,
  }));
  return (j.elements ?? []).map((e: any): Place => {
    const t = e.tags ?? {};
    const site = t.website || t["contact:website"] || t.url || null;
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    return {
      source: "osm", sourceRef: `${e.type}/${e.id}`, name: t.name, category: cat === "any" ? (t.shop || t.amenity || t.craft || t.office || t.leisure || "") : cat,
      address: [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), city: t["addr:city"] ?? "", countryCode: (t["addr:country"] ?? "").toUpperCase(),
      lat: la, lng: lo, website: site, mapsUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`, key: placeKey({ name: t.name, website: site, lat: la, lng: lo }), flags: [],
    };
  });
}

async function google(cat: string, lat: number, lng: number, radius: number, text?: string): Promise<Place[]> {
  const mask = "places.id,places.displayName,places.formattedAddress,places.websiteUri,places.location,places.googleMapsUri,places.primaryType";
  const headers = { "content-type": "application/json", "X-Goog-Api-Key": env.googleKey, "X-Goog-FieldMask": mask };
  const j = text
    ? await getJson("https://places.googleapis.com/v1/places:searchText", { method: "POST", headers, body: JSON.stringify({ textQuery: text, pageSize: 20, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(radius, 50000) } } }) })
    : await getJson("https://places.googleapis.com/v1/places:searchNearby", { method: "POST", headers, body: JSON.stringify({ includedTypes: CATEGORIES[cat]?.google ?? CATEGORIES.any.google, maxResultCount: 20, locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(radius, 50000) } } }) });
  return (j.places ?? []).map((p: any): Place => ({
    source: "google", sourceRef: p.id, name: p.displayName?.text ?? "", category: cat === "any" ? p.primaryType ?? "" : cat, address: p.formattedAddress ?? "", city: "", countryCode: "",
    lat: p.location?.latitude, lng: p.location?.longitude, website: p.websiteUri ?? null, mapsUrl: p.googleMapsUri ?? null,
    key: placeKey({ name: p.displayName?.text ?? "", website: p.websiteUri, lat: p.location?.latitude, lng: p.location?.longitude }), flags: [],
  }));
}

let appleTok: { v: string; exp: number } | null = null;
async function appleToken() {
  if (appleTok && appleTok.exp > Date.now() + 60000) return appleTok.v;
  const key = await importPKCS8(env.appleKey, "ES256");
  const jwt = await new SignJWT({}).setProtectedHeader({ alg: "ES256", kid: env.appleKeyId, typ: "JWT" }).setIssuer(env.appleTeam).setIssuedAt().setExpirationTime("30m").sign(key);
  const j = await getJson("https://maps-api.apple.com/v1/token", { headers: { authorization: `Bearer ${jwt}` } });
  appleTok = { v: j.accessToken, exp: Date.now() + j.expiresInSeconds * 1000 };
  return appleTok.v;
}
async function apple(cat: string, lat: number, lng: number): Promise<Place[]> {
  const u = new URL("https://maps-api.apple.com/v1/search");
  u.search = new URLSearchParams({ q: CATEGORIES[cat]?.q ?? "shop", searchLocation: `${lat},${lng}`, resultTypeFilter: "Poi" }).toString();
  const j = await getJson(u.toString(), { headers: { authorization: `Bearer ${await appleToken()}` } });
  // Apple's Server API does not return business websites; those are matched from other sources.
  return (j.results ?? []).map((p: any): Place => ({
    source: "apple", sourceRef: p.id ?? `${p.coordinate.latitude},${p.coordinate.longitude}`, name: p.name, category: cat, address: (p.formattedAddressLines ?? []).join(", "),
    city: p.structuredAddress?.locality ?? "", countryCode: p.countryCode ?? "", lat: p.coordinate.latitude, lng: p.coordinate.longitude, website: null,
    mapsUrl: `https://maps.apple.com/?q=${encodeURIComponent(p.name)}&ll=${p.coordinate.latitude},${p.coordinate.longitude}`,
    key: placeKey({ name: p.name, lat: p.coordinate.latitude, lng: p.coordinate.longitude }), flags: [],
  }));
}

async function azure(cat: string, lat: number, lng: number, radius: number): Promise<Place[]> {
  // Azure Maps Search POI (v1). Bing Maps for Enterprise is retired for free accounts; this is its replacement.
  const u = new URL("https://atlas.microsoft.com/search/poi/json");
  u.search = new URLSearchParams({ "api-version": "1.0", query: CATEGORIES[cat]?.q ?? "shop", lat: String(lat), lon: String(lng), radius: String(Math.min(radius, 50000)), limit: "50", "subscription-key": env.azureKey }).toString();
  const j = await getJson(u.toString());
  return (j.results ?? []).map((r: any): Place => ({
    source: "azure", sourceRef: r.id, name: r.poi?.name ?? "", category: cat, address: r.address?.freeformAddress ?? "", city: r.address?.municipality ?? "",
    countryCode: r.address?.countryCode ?? "", lat: r.position?.lat, lng: r.position?.lon, website: r.poi?.url ? (r.poi.url.startsWith("http") ? r.poi.url : `http://${r.poi.url}`) : null,
    mapsUrl: null, key: placeKey({ name: r.poi?.name ?? "", website: r.poi?.url, lat: r.position?.lat, lng: r.position?.lon }), flags: [],
  }));
}

function demoPlaces(lat: number, lng: number): Place[] {
  const names: [string, string, string | null][] = [
    ["Lantern Street Noodles", "restaurant", null], ["Blue Heron Florist", "retail", "http://blueheronflowers.example"],
    ["Oakwell Plumbing", "trades", "http://oakwellplumbing.example"], ["Corner Proof Coffee", "cafe", "https://cornerproof.example"],
    ["Brightside Dental", "dentist", "https://brightsidedental.example"], ["Halcyon Fitness", "fitness", null],
  ];
  return names.map(([name, category, website], i) => {
    const a = (i / names.length) * Math.PI * 2, d = 0.0012 + i * 0.0004;
    const la = lat + Math.sin(a) * d, lo = lng + Math.cos(a) * d * 1.4;
    return { source: "demo" as const, sourceRef: `demo-${i}`, name, category, address: `${12 + i * 7} Example St`, city: "", countryCode: "", lat: la, lng: lo, website, mapsUrl: null,
      key: placeKey({ name, website, lat: la, lng: lo }), flags: website?.startsWith("http:") ? ["no_https", "no_viewport"] : website ? ["slow_server"] : ["no_website"] };
  });
}

// ---------- quick triage: a light, passive look at each homepage ----------
async function triage(p: Place, deadline: number) {
  if (!p.website) { p.flags = ["no_website"]; return; }
  if (p.source === "demo" || Date.now() > deadline) return;
  try {
    const r = await safeFetch(p.website, { maxBytes: 300_000, timeoutMs: Math.min(6000, deadline - Date.now()) });
    const f: string[] = [];
    if (r.status >= 400) f.push("site_down");
    if (!r.url.startsWith("https:")) f.push("no_https");
    if (!/<meta[^>]+name=["']viewport["'][^>]+width=device-width/i.test(r.body)) f.push("no_viewport");
    const wp = r.body.match(/content=["']WordPress (\d+)\.(\d+)/i);
    if (wp && (+wp[1] < 6 || (+wp[1] === 6 && +wp[2] < 5))) f.push("outdated_software");
    if (r.ttfbMs > 2500) f.push("slow_server");
    p.flags = f;
  } catch {
    p.flags = ["site_down"];
  }
}

function haversine(a: number, b: number, c: number, d: number) {
  const R = 6371e3, rad = Math.PI / 180, x = (c - a) * rad, y = (d - b) * rad;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(y / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function bearing(a: number, b: number, c: number, d: number) {
  const rad = Math.PI / 180, y = Math.sin((d - b) * rad) * Math.cos(c * rad);
  const x = Math.cos(a * rad) * Math.sin(c * rad) - Math.sin(a * rad) * Math.cos(c * rad) * Math.cos((d - b) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

export interface SearchInput { category: string; lat: number; lng: number; radius: number; text?: string; demo?: boolean }
export async function search(input: SearchInput): Promise<{ places: Place[]; sources: Source[]; errors: string[] }> {
  const { category, lat, lng, radius } = input;
  const tasks: [Source, Promise<Place[]>][] = [];
  if (input.demo) tasks.push(["demo", Promise.resolve(demoPlaces(lat, lng))]);
  else {
    tasks.push(["osm", osm(category, lat, lng, radius)]);
    if (providers.google) tasks.push(["google", google(category, lat, lng, radius, input.text)]);
    if (providers.apple) tasks.push(["apple", apple(category, lat, lng)]);
    if (providers.azure) tasks.push(["azure", azure(category, lat, lng, radius)]);
  }
  const settled = await Promise.allSettled(tasks.map((t) => t[1]));
  const errors: string[] = [], sources: Source[] = [];
  const all: Place[] = [];
  settled.forEach((s, i) => {
    if (s.status === "fulfilled") { sources.push(tasks[i][0]); all.push(...s.value.filter((p) => p.name && Number.isFinite(p.lat))); }
    else { errors.push(tasks[i][0]); log.warn("discovery.provider_failed", { provider: tasks[i][0], err: String(s.reason) }); }
  });
  // De-duplicate across providers: same domain, or same name within ~80 m. Keep the richest record.
  const out: Place[] = [];
  for (const p of all) {
    const twin = out.find((o) => (domainOf(o.website) && domainOf(o.website) === domainOf(p.website)) ||
      (normName(o.name) === normName(p.name) && haversine(o.lat, o.lng, p.lat, p.lng) < 80));
    if (!twin) out.push(p);
    else if (!twin.website && p.website) { twin.website = p.website; twin.key = p.key; }
  }
  for (const p of out) { p.distance = haversine(lat, lng, p.lat, p.lng); p.bearing = bearing(lat, lng, p.lat, p.lng); }
  out.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  const list = out.slice(0, 40);
  const deadline = Date.now() + 14000;
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map((p) => triage(p, deadline)));
  return { places: list, sources, errors };
}
