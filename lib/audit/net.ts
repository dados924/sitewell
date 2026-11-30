// SSRF-safe, passive HTTP client. Only GET/HEAD, only public IPs, only ports 80/443,
// every redirect hop re-validated, DNS answers checked at connect time (no rebinding).
import dns from "node:dns";
import net from "node:net";
import { env } from "../env.ts";

export const UA = "SitewellAudit/1.0 (+passive; reads only what a browser sees)";

const V4_BLOCK: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];
const v4n = (ip: string) => ip.split(".").reduce((a, o) => (a << 8) + Number(o), 0) >>> 0;

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const n = v4n(ip);
    return !V4_BLOCK.some(([base, bits]) => (n & (~0 << (32 - bits)) >>> 0) >>> 0 === v4n(base));
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/) || x.match(/^64:ff9b::(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    if (x === "::" || x === "::1") return false;
    return !/^(fc|fd|fe8|fe9|fea|feb|ff|2001:db8)/.test(x);
  }
  return false;
}

export class BlockedError extends Error {}

export function validateUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    throw new BlockedError("That doesn't look like a web address.");
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new BlockedError("Only http and https addresses.");
  if (u.username || u.password) throw new BlockedError("Addresses with credentials are not scanned.");
  if (u.port && !["80", "443"].includes(u.port) && !env.allowPrivate) throw new BlockedError("Only standard web ports.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !isPublicIp(host) && !env.allowPrivate) throw new BlockedError("Private addresses are not scanned.");
  if (!env.allowPrivate && (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(host) || !host.includes(".")))
    throw new BlockedError("Private addresses are not scanned.");
  u.hash = "";
  return u;
}

function safeLookup(hostname: string, options: any, cb: any) {
  dns.lookup(hostname, { all: true }, (err, addrs) => {
    if (err) return cb(err);
    const ok = env.allowPrivate ? addrs : addrs.filter((a) => isPublicIp(a.address));
    if (!ok.length) return cb(new BlockedError("Resolves to a private address."));
    if (options?.all) return cb(null, ok);
    cb(null, ok[0].address, ok[0].family);
  });
}

let agentP: Promise<{ fetch: typeof fetch; dispatcher: unknown } | null> | null = null;
function client() {
  agentP ??= import("undici")
    .then((u) => ({
      fetch: u.fetch as unknown as typeof fetch,
      dispatcher: new u.Agent({ connect: { lookup: safeLookup as any, timeout: 6000 }, headersTimeout: 9000, bodyTimeout: 9000 }),
    }))
    .catch(() => null); // Edge runtimes: fall back to platform fetch (validateUrl still applies)
  return agentP;
}

export interface FetchResult {
  url: string;
  status: number;
  headers: Headers;
  body: string;
  bytes: number;
  ttfbMs: number;
  totalMs: number;
  redirects: string[];
}

export async function safeFetch(
  raw: string,
  opts: { method?: "GET" | "HEAD"; maxBytes?: number; timeoutMs?: number; follow?: boolean } = {},
): Promise<FetchResult> {
  const { method = "GET", maxBytes = 2_000_000, timeoutMs = 9000, follow = true } = opts;
  const c = await client();
  const doFetch = c?.fetch ?? fetch;
  let url = validateUrl(raw);
  const redirects: string[] = [];
  const t0 = performance.now();
  for (let hop = 0; hop < 6; hop++) {
    const res = await doFetch(url.toString(), {
      method,
      redirect: "manual",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "*" },
      signal: AbortSignal.timeout(timeoutMs),
      ...(c ? { dispatcher: c.dispatcher } : {}),
    } as RequestInit);
    const ttfbMs = performance.now() - t0;
    const loc = res.headers.get("location");
    if (follow && res.status >= 300 && res.status < 400 && loc) {
      redirects.push(url.toString());
      url = validateUrl(new URL(loc, url).toString());
      await res.body?.cancel();
      continue;
    }
    let body = "";
    let bytes = 0;
    if (method === "GET" && res.body) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      while (bytes < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        bytes += value.byteLength;
      }
      await reader.cancel().catch(() => {});
      body = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks).subarray(0, maxBytes));
    }
    return { url: url.toString(), status: res.status, headers: res.headers, body, bytes, ttfbMs, totalMs: performance.now() - t0, redirects };
  }
  throw new Error("Too many redirects");
}

/** Reads the TLS certificate a browser would see. Returns null where the runtime has no TLS sockets. */
export async function readCert(host: string): Promise<{ validTo: Date; issuer: string; authorized: boolean; error?: string } | null> {
  try {
    const tls = await import("node:tls");
    const addr = await new Promise<string>((res, rej) =>
      safeLookup(host, {}, (e: Error | null, a: string) => (e ? rej(e) : res(a))),
    );
    return await new Promise((resolve) => {
      const s = tls.connect({ host: addr, port: 443, servername: host, rejectUnauthorized: false, timeout: 6000 }, () => {
        const c = s.getPeerCertificate();
        resolve(c?.valid_to ? { validTo: new Date(c.valid_to), issuer: String(c.issuer?.O ?? ""), authorized: s.authorized, error: s.authorizationError ? String(s.authorizationError) : undefined } : null);
        s.end();
      });
      s.on("error", () => resolve(null));
      s.on("timeout", () => { s.destroy(); resolve(null); });
    });
  } catch {
    return null;
  }
}
