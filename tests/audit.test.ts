process.env.AUDIT_ALLOW_PRIVATE = "true";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

const BAD = `<html><head><meta name="generator" content="WordPress 5.2.4">
<script src="/wp-includes/js/jquery/jquery-1.12.4.min.js"></script>
<style>.brand{color:#c0392b}.btn{background:#c0392b}.x{color:#2e86de}</style></head>
<body><img src="/a.jpg"><img src="/b.jpg"><a href="/menu">Menu</a><a href="/gone">Book</a>
<form><input name="email"></form></body></html>`;

const GOOD = `<!doctype html><html lang="fr-CA"><head><title>Boulangerie Lumière, Montréal</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Pain au levain, viennoiseries et café à Montréal.">
<link rel="canonical" href="/"><meta property="og:image" content="/og.jpg">
<script type="application/ld+json">{"@type":"Bakery","@context":"https://schema.org"}</script></head>
<body><h1>Boulangerie Lumière</h1><p>Nous préparons le pain pour vous et nous sommes ouverts tous les jours avec des viennoiseries pour les familles.</p>
<img src="/p.jpg" alt="Pain au levain"><a href="/menu">Menu</a></body></html>`;

let srv: http.Server;
let base = "";
before(async () => {
  srv = http.createServer((req, res) => {
    const good = req.headers.host?.startsWith("localhost");
    const sec = good ? { "content-security-policy": "frame-ancestors 'self'", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin" } : { "x-powered-by": "PHP/7.4.3", server: "Apache/2.4.29" };
    if (req.url === "/gone") { res.writeHead(404); return res.end(); }
    if (req.url === "/sitemap.xml" && good) { res.writeHead(200, { "content-type": "application/xml" }); return res.end("<urlset></urlset>"); }
    if (req.url === "/" || req.url === "/menu") { res.writeHead(200, { "content-type": "text/html", ...sec }); return res.end(good ? GOOD : BAD); }
    res.writeHead(404); res.end();
  });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  base = String((srv.address() as AddressInfo).port);
});
after(() => srv.close());

test("weak site gets a low score with plain-language findings", async () => {
  const { runAudit } = await import("../lib/audit/run.ts");
  const r = await runAudit(`http://127.0.0.1:${base}/`, { links: 5, deadlineMs: 15000 });
  const ids = r.findings.map((f) => f.id);
  for (const id of ["no_https", "outdated_software", "no_viewport", "missing_alt", "broken_links", "no_title", "version_exposed", "unlabeled_fields"])
    assert.ok(ids.includes(id), `expected ${id} in ${ids.join(",")}`);
  assert.ok(r.score < 40, `score ${r.score}`);
  assert.ok(r.meta.colors.includes("#c0392b"));
});

test("healthy site scores well and is detected as French", async () => {
  const { runAudit } = await import("../lib/audit/run.ts");
  const r = await runAudit(`http://localhost:${base}/`, { links: 5, deadlineMs: 15000 });
  const ids = r.findings.map((f) => f.id);
  assert.equal(r.meta.language, "fr");
  for (const id of ["no_viewport", "no_title", "missing_alt", "broken_links", "no_local_schema", "no_sitemap"]) assert.ok(!ids.includes(id), `unexpected ${id}`);
  assert.ok(r.score >= 50, `score ${r.score} ${ids}`);
  assert.deepEqual(r.findings.filter((f) => f.sev === "critical").map((f) => f.id), ["no_https"]);
});

test("private and odd addresses are refused when not in dev mode", async () => {
  const { isPublicIp } = await import("../lib/audit/net.ts");
  for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.1.1", "::1", "fd00::1", "::ffff:10.0.0.1", "100.64.0.1"])
    assert.equal(isPublicIp(ip), false, ip);
  for (const ip of ["8.8.8.8", "1.1.1.1", "2606:4700::1111"]) assert.equal(isPublicIp(ip), true, ip);
});
