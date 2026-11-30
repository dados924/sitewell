// Performance budget gate: the landing page's initial JavaScript must stay under 200 KB gzipped.
// The 3D scene loads later (on idle) and is reported separately. Runs after `next build`.
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";

const PORT = 3123, BUDGET = 200 * 1024, SCENE_BUDGET = 260 * 1024;
const base = `http://127.0.0.1:${PORT}`;
const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: "ignore", env: { ...process.env, NODE_ENV: "production" } });
const stop = () => { try { server.kill("SIGTERM"); } catch {} };

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(base + "/"); if (r.ok) return r.text(); } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server did not start");
}

try {
  const html = await waitUp();
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
  let total = 0;
  const rows = [];
  for (const s of srcs) {
    const buf = Buffer.from(await (await fetch(new URL(s, base))).arrayBuffer());
    const gz = gzipSync(buf, { level: 9 }).length;
    total += gz;
    rows.push([s.split("/").pop(), gz]);
  }
  rows.sort((a, b) => b[1] - a[1]).forEach(([n, g]) => console.log(`${(g / 1024).toFixed(1).padStart(7)} KB  ${n}`));
  console.log(`\nLanding initial JS: ${(total / 1024).toFixed(1)} KB gzipped (budget ${BUDGET / 1024} KB)`);

  // Find the lazily loaded 3D chunk (three.js + scene) by its contents.
  const manifest = [...html.matchAll(/static\/chunks\/[\w.-]+\.js/g)].map((m) => m[0]);
  let scene = 0;
  for (const c of new Set(manifest)) {
    const t = await (await fetch(`${base}/_next/${c}`)).text();
    if (t.includes("WebGLRenderer") && !srcs.some((s) => s.includes(c))) scene = Math.max(scene, gzipSync(t).length);
  }
  if (scene) console.log(`3D scene chunk (lazy): ${(scene / 1024).toFixed(1)} KB gzipped (budget ${SCENE_BUDGET / 1024} KB)`);
  stop();
  if (total > BUDGET || scene > SCENE_BUDGET) { console.error("Performance budget exceeded."); process.exit(1); }
  console.log("Performance budget met.");
} catch (e) {
  stop();
  console.error(e);
  process.exit(1);
}
