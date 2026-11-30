import "server-only";
import { env } from "@/lib/env";
import { hmac } from "@/lib/crypto";
import { log } from "@/lib/log";

/** IndexNow key: set INDEXNOW_KEY, or a stable one is derived from SESSION_SECRET. Served at /api/indexnow. */
export const indexNowKey = () => env.indexNowKey || hmac("indexnow").slice(0, 32);

/** Tells Bing, Yandex, Seznam and others that public pages changed. Fire-and-forget. */
export function pingIndexNow(urls: string[]) {
  if (!urls.length || env.siteUrl.includes("localhost")) return;
  const host = new URL(env.siteUrl).host;
  fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: indexNowKey(), keyLocation: `${env.siteUrl}/api/indexnow`, urlList: urls.slice(0, 1000) }),
    signal: AbortSignal.timeout(8000),
  }).then((r) => log.info("indexnow.ping", { status: r.status, n: urls.length })).catch((e) => log.warn("indexnow.failed", { err: String(e) }));
}
