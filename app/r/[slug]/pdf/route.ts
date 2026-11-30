import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { getReport } from "@/lib/public";
import { describe, REPORT_LANGS, type Category } from "@/lib/audit/catalog";
import { fmtDate, grade, t } from "@/lib/i18n";

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

/** Branded PDF of the report. Arabic needs text shaping, so it uses the browser's print-to-PDF instead. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await getReport(slug);
  if (!r) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams.get("lang");
  const L = (REPORT_LANGS as string[]).includes(q ?? "") ? q! : r.language;
  if (L === "ar") return Response.redirect(new URL(`/r/${slug}?lang=ar&print=1`, req.url), 302);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const dirp = path.join(process.cwd(), "node_modules/@expo-google-fonts/schibsted-grotesk");
  const [reg, bold] = await Promise.all([
    readFile(path.join(dirp, "400Regular/SchibstedGrotesk_400Regular.ttf")), readFile(path.join(dirp, "700Bold/SchibstedGrotesk_700Bold.ttf")),
  ]);
  const F = await doc.embedFont(reg, { subset: true }), B = await doc.embedFont(bold, { subset: true });
  const brand = hex(/^#[0-9a-f]{6}$/i.test(r.brand_color) ? r.brand_color : "#e7b85c");
  const ink = rgb(0.08, 0.07, 0.1), mute = rgb(0.38, 0.36, 0.44), line = rgb(0.88, 0.87, 0.9);
  const SEV: Record<string, ReturnType<typeof rgb>> = { critical: rgb(0.77, 0.13, 0.25), high: rgb(0.71, 0.33, 0.04), medium: rgb(0.54, 0.42, 0), low: rgb(0.14, 0.35, 0.78) };
  const W = 595, H = 842, M = 48;
  let page = doc.addPage([W, H]), y = H - M;
  const wrap = (text: string, font = F, size = 10.5, max = W - M * 2) => {
    const out: string[] = []; let cur = "";
    for (const w of text.split(" ")) { const tt = cur ? `${cur} ${w}` : w; if (font.widthOfTextAtSize(tt, size) > max && cur) { out.push(cur); cur = w; } else cur = tt; }
    if (cur) out.push(cur); return out;
  };
  const need = (h: number) => { if (y - h < M) { page = doc.addPage([W, H]); y = H - M; } };
  const text = (s: string, o: { font?: typeof F; size?: number; color?: ReturnType<typeof rgb>; x?: number; lh?: number; max?: number } = {}) => {
    const size = o.size ?? 10.5, lh = o.lh ?? size * 1.45;
    for (const ln of wrap(s, o.font ?? F, size, o.max)) { need(lh); page.drawText(ln, { x: o.x ?? M, y: y - size, size, font: o.font ?? F, color: o.color ?? ink }); y -= lh; }
  };

  page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: brand });
  text(`${t(L, "prepared_by")} ${r.business_name || r.display_name}`, { size: 9, color: mute });
  y -= 18;
  text(t(L, "report_for"), { size: 11, color: mute });
  text(r.name, { font: B, size: 26, lh: 32 });
  text(`${r.website ?? t(L, "no_site")}, ${t(L, "checked_on")} ${fmtDate(r.checked_at, L)}`, { size: 9, color: mute });
  y -= 14;
  page.drawCircle({ x: M + 34, y: y - 34, size: 34, borderColor: brand, borderWidth: 4 });
  const sc = String(r.score); page.drawText(sc, { x: M + 34 - B.widthOfTextAtSize(sc, 24) / 2, y: y - 42, size: 24, font: B, color: ink });
  page.drawText(t(L, grade(r.score)), { x: M + 86, y: y - 30, size: 16, font: B, color: ink });
  page.drawText(`${(r.findings ?? []).length} ${t(L, "findings").toLowerCase()}`, { x: M + 86, y: y - 48, size: 10, font: F, color: mute });
  y -= 86;
  for (const c of ["security", "speed", "access", "seo", "health"] as Category[]) {
    const v = r.categories?.[c] ?? 0;
    page.drawText(t(L, c), { x: M, y: y - 9, size: 9.5, font: F, color: mute });
    page.drawRectangle({ x: M + 130, y: y - 9, width: 300, height: 6, color: line });
    page.drawRectangle({ x: M + 130, y: y - 9, width: 3 * v, height: 6, color: brand });
    page.drawText(String(v), { x: M + 444, y: y - 9, size: 9.5, font: B, color: ink });
    y -= 18;
  }
  y -= 10;
  text(t(L, "passive_note"), { size: 9, color: mute });
  y -= 14;
  text(t(L, "findings"), { font: B, size: 16, lh: 24 });
  const order = ["critical", "high", "medium", "low"];
  for (const f of [...(r.findings ?? [])].sort((a: any, b: any) => order.indexOf(a.sev) - order.indexOf(b.sev))) {
    const d = describe(f.id, L, f.params);
    need(70);
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: line });
    y -= 10;
    text(t(L, f.sev as any), { font: B, size: 8.5, color: SEV[f.sev] });
    text(d.title, { font: B, size: 12, lh: 17 });
    text(`${t(L, "what_it_means")}: ${d.impact}`, { size: 10, color: ink });
    text(`${t(L, "how_we_fix")}: ${d.fix}`, { size: 10, color: mute });
    y -= 8;
  }
  y -= 10;
  need(60);
  text(`${r.display_name}${r.business_name ? `, ${r.business_name}` : ""}`, { font: B, size: 11 });
  text(new URL(`/r/${slug}`, req.url).toString(), { size: 9, color: mute });
  if (r.show_via_sitewell) text(t(L, "via"), { size: 8, color: mute });

  doc.setTitle(`${t(L, "report_for")} ${r.name}`); doc.setAuthor(r.business_name || r.display_name); doc.setCreator("Sitewell");
  const bytes = await doc.save();
  return new Response(new Uint8Array(bytes), {
    headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${r.name.replace(/[^\w]+/g, "-")}-website-report.pdf"`, "x-robots-tag": "noindex" },
  });
}
