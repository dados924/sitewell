import { headers } from "next/headers";
import { asService } from "@/lib/db";
import { visitorHash } from "@/lib/crypto";
import { limit } from "@/lib/rate-limit";

/**
 * Cookieless, first-party analytics. Stores path, referring host, country and a daily-rotating
 * salted hash (no IP, no user agent, no cookie). Nothing is sent to third parties.
 */
export async function POST(req: Request) {
  const h = await headers();
  if (h.get("dnt") === "1" || h.get("sec-gpc") === "1") return new Response(null, { status: 204 });
  let p = "/", r = "";
  try { const j = await req.json(); p = String(j.p ?? "/").slice(0, 200); r = String(j.r ?? "").slice(0, 120); } catch {}
  if (!p.startsWith("/") || /^\/(app|api|r|u)\b/.test(p)) return new Response(null, { status: 204 });
  if (/bot|crawl|spider|headless|lighthouse/i.test(h.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const v = visitorHash(ip, h.get("user-agent") ?? "", "pv");
  if (!(await limit(`pv:${v}`, 120, 3600)).ok) return new Response(null, { status: 204 });
  const country = (h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || "").slice(0, 2);
  await asService((q) => q.q("insert into page_views(path, ref_host, country, visitor_hash) values ($1,$2,$3,$4)", [p.replace(/\?.*$/, ""), r, country, v])).catch(() => {});
  return new Response(null, { status: 204 });
}
