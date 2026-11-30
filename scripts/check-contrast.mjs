// WCAG AA contrast gate for the design tokens. Runs in CI; fails the build below 4.5:1 for text.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const block = (sel) => {
  const m = css.match(new RegExp(sel.replace(/[[\]"]/g, (c) => "\\" + c) + "\\s*\\{([^}]*)\\}"));
  return Object.fromEntries([...(m?.[1] ?? "").matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1], x[2]]));
};
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const themes = { dark: block('[data-theme="dark"]'), light: block('[data-theme="light"]') };
const pairs = [
  ["text", "bg"], ["text-2", "bg"], ["text-3", "bg"], ["gold", "bg"], ["violet", "bg"],
  ["on-gold", "gold"], ["sev-critical", "bg"], ["sev-high", "bg"], ["sev-medium", "bg"], ["sev-low", "bg"], ["ok", "bg"],
];
let fail = 0;
for (const [name, t] of Object.entries(themes)) {
  for (const [fg, bg] of pairs) {
    let fgc = t[fg], bgc = t[bg];
    if (name === "dark" && fg === "on-gold") { fgc = t["on-gold"]; bgc = t.gold; }
    if (!fgc || !bgc) continue;
    const r = ratio(fgc, bgc);
    const ok = r >= 4.5;
    if (!ok) fail++;
    console.log(`${ok ? "pass" : "FAIL"}  ${name.padEnd(5)} ${fg.padEnd(13)} on ${bg.padEnd(5)} ${r.toFixed(2)}:1`);
  }
}
if (fail) { console.error(`\n${fail} token pairs below WCAG AA 4.5:1`); process.exit(1); }
console.log("\nAll token pairs meet WCAG AA.");
