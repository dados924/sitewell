import "server-only";
import { headers } from "next/headers";
import { asService } from "@/lib/db";
import { visitorHash } from "@/lib/crypto";

export async function clientId() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || h.get("cf-connecting-ip") || "0.0.0.0").split(",")[0].trim();
  return visitorHash(ip, h.get("user-agent") ?? "");
}

/** Fixed-window limiter stored in Postgres (works on any free host, survives cold starts). */
export async function limit(key: string, max: number, windowSec: number): Promise<{ ok: boolean; retryAfter: number }> {
  const now = Date.now();
  const start = new Date(Math.floor(now / (windowSec * 1000)) * windowSec * 1000);
  const row = await asService((q) =>
    q.one<{ count: number }>(
      `insert into rate_limits(key, window_start, count) values ($1, $2, 1)
       on conflict (key, window_start) do update set count = rate_limits.count + 1 returning count`,
      [key, start.toISOString()],
    ),
  );
  if (Math.random() < 0.02) asService((q) => q.q("delete from rate_limits where window_start < now() - interval '2 days'")).catch(() => {});
  const retryAfter = Math.ceil((start.getTime() + windowSec * 1000 - now) / 1000);
  return { ok: (row?.count ?? 0) <= max, retryAfter };
}
