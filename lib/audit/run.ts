// Passive website audit. Reads only what a normal visitor's browser receives:
// the page, its headers, its TLS certificate, robots.txt/sitemap.xml and a handful of its own links.
// Never probes, never brute-forces, never sends anything but GET/HEAD.
import { parse, type HTMLElement } from "node-html-parser";
import { CATALOG, SEV_WEIGHT, type Category, type Severity } from "./catalog.ts";
import { safeFetch, readCert, BlockedError, validateUrl, type FetchResult } from "./net.ts";
import { env } from "../env.ts";

export interface Finding { id: string; sev: Severity; cat: Category; params?: Record<string, string | number>; evidence?: string[] }
export interface AuditResult {
  url: string;
  finalUrl: string | null;
  score: number;
  categories: Record<Category, number>;
  findings: Finding[];
  passed: number;
  checked: number;
  meta: {
    title?: string; description?: string; language?: string; themeColor?: string; colors: string[];
    generator?: string; tech: string[]; ttfbMs?: number; https: boolean; psi: boolean; screenshot?: string;
    certDays?: number; reachable: boolean; durationMs: number; ranAt: string;
  };
}

const MIN_SUPPORTED: Record<string, [number, number]> = {
  WordPress: [6, 5], Joomla: [5, 0], Drupal: [10, 3], jQuery: [3, 5], Bootstrap: [4, 6], PHP: [8, 2], AngularJS: [99, 0],
};

function ver(v: string): [number, number] {
  const [a, b] = v.split(".").map((x) => parseInt(x, 10) || 0);
  return [a, b ?? 0];
}
function older(v: string, min: [number, number]) {
  const [a, b] = ver(v);
  return a < min[0] || (a === min[0] && b < min[1]);
}

export function detectLanguage(root: HTMLElement, headers?: Headers): string {
  const attr = (root.querySelector("html")?.getAttribute("lang") || headers?.get("content-language") || "").toLowerCase();
  if (/^[a-z]{2}/.test(attr)) return attr.slice(0, 2);
  const text = root.querySelector("body")?.textContent?.slice(0, 6000) ?? "";
  if (/[؀-ۿ]/.test(text) && (text.match(/[؀-ۿ]/g)?.length ?? 0) > 40) return "ar";
  const words = text.toLowerCase().split(/[^a-zàâçéèêëîïôûùüÿñæœáíóúã]+/);
  const sets: Record<string, string[]> = {
    en: ["the", "and", "with", "your", "our", "for", "you"], fr: ["le", "la", "les", "et", "des", "vous", "nous", "pour"],
    es: ["el", "los", "las", "y", "para", "nuestro", "con", "usted"], de: ["der", "die", "und", "mit", "für", "wir", "sie"],
    pt: ["o", "os", "e", "para", "nosso", "com", "você"], it: ["il", "e", "per", "con", "nostro", "della", "gli"],
  };
  let best = "en", top = 0;
  for (const [l, s] of Object.entries(sets)) {
    const n = words.filter((w) => s.includes(w)).length;
    if (n > top) { top = n; best = l; }
  }
  return best;
}

function extractColors(root: HTMLElement, css: string): string[] {
  const theme = root.querySelector('meta[name="theme-color"]')?.getAttribute("content");
  const src = css + root.querySelectorAll("style").map((s) => s.text).join("\n") +
    root.querySelectorAll("[style]").map((e) => e.getAttribute("style")).join("\n");
  const counts = new Map<string, number>();
  for (const m of src.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
    let h = m[1].toLowerCase();
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (sat < 0.25 || max < 0.2 || (max > 0.95 && min > 0.9)) continue;
    counts.set(`#${h}`, (counts.get(`#${h}`) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  return [...new Set([theme && /^#[0-9a-f]{6}$/i.test(theme) ? theme.toLowerCase() : null, ...ranked].filter(Boolean) as string[])].slice(0, 3);
}

async function psi(url: string) {
  const q = new URLSearchParams({ url, strategy: "mobile" });
  for (const c of ["performance", "accessibility", "seo"]) q.append("category", c);
  if (env.psiKey) q.set("key", env.psiKey);
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(45000) });
  if (!res.ok) return null;
  const j: any = await res.json();
  const lr = j.lighthouseResult;
  return {
    perf: Math.round((lr?.categories?.performance?.score ?? 0) * 100),
    a11y: Math.round((lr?.categories?.accessibility?.score ?? 0) * 100),
    lcp: lr?.audits?.["largest-contentful-paint"]?.numericValue as number | undefined,
    cls: lr?.audits?.["cumulative-layout-shift"]?.numericValue as number | undefined,
    screenshot: (lr?.fullPageScreenshot?.screenshot?.data || lr?.audits?.["final-screenshot"]?.details?.data) as string | undefined,
  };
}

export function scoreFindings(findings: Finding[]) {
  // Category bars: each finding takes twice its weight out of that category's 100.
  const cats = { security: 100, speed: 100, access: 100, seo: 100, health: 100 } as Record<Category, number>;
  for (const f of findings) cats[f.cat] = Math.max(0, cats[f.cat] - SEV_WEIGHT[f.sev] * 2);
  // Overall: smooth decay, so every problem counts but a long tail of small ones never hits zero.
  const total = 100 * Math.exp(-findings.reduce((a, f) => a + SEV_WEIGHT[f.sev], 0) / 110);
  // Urgent problems (no HTTPS, not mobile-friendly, site down) cap the score: a site can't look "solid" with one.
  const crit = findings.filter((f) => f.sev === "critical").length;
  const capped = crit ? Math.min(total, 55 - (crit - 1) * 10) : total;
  return { categories: cats, score: Math.max(0, Math.min(100, Math.round(capped))) };
}

export function noWebsiteResult(): AuditResult {
  const f: Finding[] = [{ id: "no_website", sev: "critical", cat: "health" }];
  return { url: "", finalUrl: null, score: 0, categories: { security: 0, speed: 0, access: 0, seo: 0, health: 0 }, findings: f, passed: 0, checked: 1,
    meta: { colors: [], tech: [], https: false, psi: false, reachable: false, durationMs: 0, ranAt: new Date().toISOString() } };
}

export async function runAudit(input: string, opts: { psi?: boolean; links?: number; deadlineMs?: number } = {}): Promise<AuditResult> {
  const t0 = Date.now();
  const deadline = t0 + (opts.deadlineMs ?? 25000);
  const left = () => Math.max(1500, deadline - Date.now());
  const start = validateUrl(input);
  const findings: Finding[] = [];
  const add = (id: string, params?: Finding["params"], sev?: Severity, evidence?: string[]) =>
    findings.push({ id, sev: sev ?? CATALOG[id].sev, cat: CATALOG[id].cat, params, evidence });

  // 1. Load the page the way a browser would: https first.
  let page: FetchResult | null = null;
  let https = false;
  const httpsUrl = new URL(start); httpsUrl.protocol = "https:"; httpsUrl.port = start.protocol === "https:" ? start.port : "";
  try {
    page = await safeFetch(start.protocol === "https:" ? start.toString() : httpsUrl.toString(), { timeoutMs: Math.min(9000, left()) });
    https = page.url.startsWith("https:");
  } catch (e) {
    if (e instanceof BlockedError) throw e;
  }
  if (!page || !https) {
    try {
      const httpUrl = new URL(start); httpUrl.protocol = "http:";
      const p2 = await safeFetch(httpUrl.toString(), { timeoutMs: Math.min(9000, left()) });
      if (!page) page = p2;
      https = p2.url.startsWith("https:");
    } catch (e) {
      if (e instanceof BlockedError) throw e;
    }
  }
  const base = { url: start.toString(), passed: 0, checked: 0 };
  if (!page || page.status >= 500 || page.status === 404 || page.status === 410) {
    add("site_down", { status: page ? page.status : "timeout" });
    const s = scoreFindings(findings);
    return { ...base, finalUrl: page?.url ?? null, ...s, score: Math.min(s.score, 8), findings, checked: 1,
      meta: { colors: [], tech: [], https, psi: false, reachable: false, durationMs: Date.now() - t0, ranAt: new Date().toISOString() } };
  }
  const finalUrl = new URL(page.url);
  const root = parse(page.body, { lowerCaseTagName: true, comment: false });
  const h = page.headers;
  let checked = 0;
  const check = (bad: boolean, fn: () => void) => { checked++; if (bad) fn(); };

  // 2. Security, as seen by a visitor.
  check(!https, () => add("no_https"));
  if (https) {
    const httpProbe = new URL(finalUrl); httpProbe.protocol = "http:"; httpProbe.port = "";
    const redirect = await safeFetch(httpProbe.toString(), { follow: false, method: "GET", maxBytes: 1, timeoutMs: Math.min(6000, left()) }).catch(() => null);
    check(!!redirect && redirect.status < 300, () => add("http_no_redirect"));
  }
  let certDays: number | undefined;
  if (https && !env.allowPrivate) {
    const cert = await readCert(finalUrl.hostname);
    if (cert) {
      certDays = Math.floor((cert.validTo.getTime() - Date.now()) / 86400000);
      check(certDays < 0, () => add("cert_expired"));
      check(certDays >= 0 && certDays < 21, () => add("cert_expiring", { days: certDays! }, certDays! < 7 ? "high" : "medium"));
      check(!cert.authorized && certDays >= 0, () => add("cert_invalid", undefined, undefined, cert.error ? [cert.error] : undefined));
    }
  }
  if (https) {
    const insecure = root.querySelectorAll("img[src],script[src],iframe[src],source[src],video[src],audio[src],link[rel=stylesheet][href]")
      .map((e) => e.getAttribute("src") || e.getAttribute("href") || "").filter((s) => s.startsWith("http://"));
    check(insecure.length > 0, () => add("mixed_content", { count: insecure.length }, undefined, insecure.slice(0, 5)));
  }
  const missing: string[] = [];
  if (https && !h.get("strict-transport-security")) missing.push("HSTS");
  if (!h.get("content-security-policy")) missing.push("CSP");
  if (!h.get("x-content-type-options")) missing.push("nosniff");
  if (!h.get("x-frame-options") && !/frame-ancestors/i.test(h.get("content-security-policy") ?? "")) missing.push("clickjacking");
  if (!h.get("referrer-policy")) missing.push("referrer");
  check(missing.length > 0, () => add("missing_headers", { list: missing.join(", ") }, missing.length >= 4 ? "medium" : "low"));
  const leaks = [h.get("server"), h.get("x-powered-by"), h.get("x-aspnet-version")].filter((v): v is string => !!v && /\d/.test(v));
  check(leaks.length > 0, () => add("version_exposed", { value: leaks.join(", ").slice(0, 60) }));

  // 3. Software freshness.
  const tech: string[] = [];
  const gen = root.querySelector('meta[name="generator"]')?.getAttribute("content") ?? "";
  const scripts = root.querySelectorAll("script[src]").map((s) => s.getAttribute("src") ?? "");
  const found: [string, string][] = [];
  const g = gen.match(/(WordPress|Joomla!?|Drupal)\s*([\d.]+)/i);
  if (g) found.push([g[1].replace("!", "").replace(/^w/i, "W"), g[2]]);
  else if (/wp-content|wp-includes/.test(page.body)) tech.push("WordPress");
  for (const s of scripts) {
    const jq = s.match(/jquery[.-]?(\d+\.\d+(?:\.\d+)?)(?:\.min)?\.js/i); if (jq) found.push(["jQuery", jq[1]]);
    const bs = s.match(/bootstrap(?:@|\/|[.-])(\d+\.\d+(?:\.\d+)?)/i); if (bs) found.push(["Bootstrap", bs[1]]);
    if (/angular(\.min)?\.js|angularjs\/1\./i.test(s)) found.push(["AngularJS", "1.x"]);
  }
  const php = (h.get("x-powered-by") ?? "").match(/PHP\/([\d.]+)/i); if (php) found.push(["PHP", php[1]]);
  for (const [name, v] of found) {
    tech.push(`${name} ${v}`);
    const min = MIN_SUPPORTED[name];
    if (min && (v === "1.x" || older(v, min))) add("outdated_software", { name, version: v });
  }
  checked++;

  // 4. Mobile and speed.
  const ttfb = page.ttfbMs;
  check(ttfb > 1800, () => add("slow_server", { seconds: (ttfb / 1000).toFixed(1) }, ttfb > 3500 ? "high" : "medium"));
  const viewport = root.querySelector('meta[name="viewport"]')?.getAttribute("content") ?? "";
  check(!viewport.includes("width=device-width"), () => add("no_viewport"));
  check(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewport), () => add("zoom_disabled"));
  const external = new Set(scripts.map((s) => { try { return new URL(s, finalUrl).host; } catch { return ""; } }).filter((x) => x && x !== finalUrl.host));
  check(scripts.length > 14, () => add("heavy_scripts", { count: scripts.length }, external.size > 8 ? "medium" : "low"));

  // 5. Accessibility basics from the markup.
  const imgs = root.querySelectorAll("img").filter((i) => !i.hasAttribute("alt") && i.getAttribute("role") !== "presentation" && i.getAttribute("aria-hidden") !== "true");
  check(imgs.length > 0, () => add("missing_alt", { count: imgs.length }, imgs.length > 6 ? "medium" : "low"));
  const labelFor = new Set(root.querySelectorAll("label[for]").map((l) => l.getAttribute("for")));
  const fields = root.querySelectorAll("input,select,textarea").filter((el) => {
    const type = (el.getAttribute("type") ?? "text").toLowerCase();
    if (["hidden", "submit", "button", "image", "reset"].includes(type)) return false;
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title")) return false;
    if (el.id && labelFor.has(el.id)) return false;
    let p = el.parentNode as HTMLElement | null;
    for (let i = 0; p && i < 4; i++, p = p.parentNode as HTMLElement | null) if (p.tagName === "LABEL") return false;
    return true;
  });
  check(fields.length > 0, () => add("unlabeled_fields", { count: fields.length }));
  const empty = root.querySelectorAll("a[href],button").filter((a) =>
    !a.textContent.trim() && !a.getAttribute("aria-label") && !a.getAttribute("title") && !a.querySelector("img[alt]:not([alt=''])") && !a.querySelector("svg title"));
  check(empty.length > 2, () => add("empty_links", { count: empty.length }));
  check(!root.querySelector("html")?.getAttribute("lang"), () => add("no_lang"));

  // 6. Search basics.
  const title = root.querySelector("title")?.text.trim() ?? "";
  const description = root.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() ?? "";
  check(!title, () => add("no_title"));
  check(!description, () => add("no_description"));
  check(root.querySelectorAll("h1").length === 0, () => add("no_h1"));
  const robotsMeta = (root.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "") + (h.get("x-robots-tag") ?? "");
  check(/noindex/i.test(robotsMeta), () => add("noindex"));
  check(!root.querySelector('link[rel="canonical"]'), () => add("no_canonical"));
  check(!root.querySelector('meta[property="og:image"]'), () => add("no_social_preview"));
  const GENERIC = new Set(["WebSite", "WebPage", "BreadcrumbList", "ImageObject", "SiteNavigationElement", "SearchAction", "ItemList", "Person", "Article", "BlogPosting", "FAQPage", "VideoObject", "CollectionPage"]);
  const types: string[] = [];
  const walk = (n: any) => { if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(walk);
    const t = n["@type"]; (Array.isArray(t) ? t : [t]).forEach((x) => typeof x === "string" && types.push(x)); if (n["@graph"]) walk(n["@graph"]); };
  for (const s of root.querySelectorAll('script[type="application/ld+json"]')) { try { walk(JSON.parse(s.text)); } catch {} }
  check(!types.some((t) => !GENERIC.has(t)), () => add("no_local_schema"));

  // 7. robots.txt / sitemap.xml and a few of the site's own links (what crawlers do).
  const origin = finalUrl.origin;
  const [robots, sitemap] = await Promise.all([
    safeFetch(`${origin}/robots.txt`, { maxBytes: 50_000, timeoutMs: Math.min(5000, left()) }).catch(() => null),
    safeFetch(`${origin}/sitemap.xml`, { maxBytes: 20_000, timeoutMs: Math.min(5000, left()) }).catch(() => null),
  ]);
  const hasSitemap = (sitemap && sitemap.status === 200 && /<(urlset|sitemapindex)/.test(sitemap.body)) || /^sitemap:/im.test(robots?.status === 200 ? robots.body : "");
  check(!hasSitemap, () => add("no_sitemap"));

  const linkCap = opts.links ?? 10;
  const hrefs = [...new Set(root.querySelectorAll("a[href]").map((a) => a.getAttribute("href") ?? "")
    .filter((x) => x && !/^(#|mailto:|tel:|javascript:|sms:|data:)/i.test(x))
    .map((x) => { try { const u = new URL(x, finalUrl); u.hash = ""; return u; } catch { return null; } })
    .filter((u): u is URL => !!u && u.origin === origin && u.toString() !== finalUrl.toString())
    .map((u) => u.toString()))].slice(0, linkCap);
  const broken: string[] = [];
  for (let i = 0; i < hrefs.length && Date.now() < deadline - 2500; i += 4) {
    await Promise.all(hrefs.slice(i, i + 4).map(async (l) => {
      const r = await safeFetch(l, { method: "GET", maxBytes: 2048, timeoutMs: 5000 }).catch(() => null);
      if (!r || r.status === 404 || r.status === 410 || r.status >= 500) broken.push(l);
    }));
  }
  check(broken.length > 0, () => add("broken_links", { count: broken.length }, broken.length > 3 ? "high" : "medium", broken.slice(0, 6)));

  // 8. Google PageSpeed (official API) when time allows.
  let screenshot: string | undefined;
  let usedPsi = false;
  if (opts.psi && !env.allowPrivate) {
    const p = await psi(finalUrl.toString()).catch(() => null);
    if (p) {
      usedPsi = true;
      screenshot = p.screenshot;
      check(p.perf < 50, () => add("poor_performance", { score: p.perf }, p.perf < 30 ? "high" : "medium"));
      check(!!p.lcp && p.lcp > 4000, () => add("slow_lcp", { seconds: (p.lcp! / 1000).toFixed(1) }));
      check(!!p.cls && p.cls > 0.25, () => add("layout_shift", { value: p.cls!.toFixed(2) }));
      check(p.a11y < 80, () => add("low_accessibility", { score: p.a11y }));
    }
  }

  let css = "";
  const sheet = root.querySelector('link[rel="stylesheet"][href]')?.getAttribute("href");
  if (sheet && Date.now() < deadline - 1500) {
    try { const u = new URL(sheet, finalUrl); if (u.origin === origin) css = (await safeFetch(u.toString(), { maxBytes: 300_000, timeoutMs: 4000 })).body; } catch {}
  }

  const s = scoreFindings(findings);
  const order: Severity[] = ["critical", "high", "medium", "low"];
  findings.sort((a, b) => order.indexOf(a.sev) - order.indexOf(b.sev));
  return {
    url: start.toString(), finalUrl: finalUrl.toString(), ...s, findings,
    passed: Math.max(0, checked - findings.length), checked,
    meta: {
      title: title.slice(0, 140), description: description.slice(0, 300), language: detectLanguage(root, h),
      themeColor: root.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? undefined,
      colors: extractColors(root, css), generator: gen || undefined, tech, ttfbMs: Math.round(ttfb), https, psi: usedPsi,
      screenshot, certDays, reachable: true, durationMs: Date.now() - t0, ranAt: new Date().toISOString(),
    },
  };
}
