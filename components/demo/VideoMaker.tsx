"use client";
import { useRef, useState } from "react";
import { Clapperboard, Download, Share } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { readableOn, type DemoView } from "@/lib/demo-template";

const W = 1080, H = 1920, FPS = 30, SECONDS = 24;

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" "); let line = ""; let yy = y;
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > max && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  c.fillText(line, x, yy); return yy;
}
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }

/** Paints the redesigned homepage, top to bottom, onto one tall canvas (same layout as the live preview). */
async function paintPage(v: DemoView, serif: string, sans: string): Promise<HTMLCanvasElement> {
  const page = document.createElement("canvas"); page.width = W; page.height = 4200;
  const c = page.getContext("2d")!;
  c.fillStyle = "#faf8f4"; c.fillRect(0, 0, W, page.height);
  const heroH = 1700;
  if (v.heroUrl) {
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = v.heroUrl; await img.decode().catch(() => {});
    const s = Math.max(W / img.width, heroH / img.height);
    c.drawImage(img, (W - img.width * s) / 2, (heroH - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    c.fillStyle = "#15131a"; c.fillRect(0, 0, W, heroH);
    let g = c.createRadialGradient(W * 0.7, heroH * 0.3, 0, W * 0.7, heroH * 0.3, 900); g.addColorStop(0, v.accent); g.addColorStop(1, "transparent"); c.fillStyle = g; c.fillRect(0, 0, W, heroH);
    g = c.createRadialGradient(W * 0.2, heroH * 0.8, 0, W * 0.2, heroH * 0.8, 1000); g.addColorStop(0, v.brand); g.addColorStop(1, "transparent"); c.fillStyle = g; c.fillRect(0, 0, W, heroH);
  }
  // Natural light and grain, like a phone photo.
  const img = c.getImageData(0, 0, W, heroH), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 18; d[i] += n + 3; d[i + 1] += n; d[i + 2] += n - 3; }
  c.putImageData(img, 0, 0);
  const shade = c.createLinearGradient(0, heroH * 0.35, 0, heroH); shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.85)");
  c.fillStyle = shade; c.fillRect(0, 0, W, heroH);
  // Lay the hero text out bottom-up so a long name or tagline never collides with the button.
  c.font = `500 168px ${serif}`;
  const nameLines = (() => { const out: string[] = []; let line = ""; for (const w of v.name.split(" ")) { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > W - 160 && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; })();
  c.font = `400 46px ${sans}`;
  const tagLines = (() => { const out: string[] = []; let line = ""; for (const w of v.tagline.split(" ")) { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > W - 220 && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; })();
  const ctaY = heroH - 150, tagY = ctaY - 60 - (tagLines.length - 1) * 62, nameY = tagY - 90 - (nameLines.length - 1) * 160;
  c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 40px ${sans}`; c.fillText(v.city, 80, nameY - 170);
  c.fillStyle = "#fff"; c.font = `500 168px ${serif}`; nameLines.forEach((l, i) => c.fillText(l, 80, nameY + i * 160));
  c.fillStyle = "rgba(255,255,255,.9)"; c.font = `400 46px ${sans}`; tagLines.forEach((l, i) => c.fillText(l, 80, tagY + i * 62));
  c.fillStyle = v.brand; rr(c, 80, ctaY, 440, 104, 52); c.fill();
  c.fillStyle = readableOn(v.brand); c.font = `600 40px ${sans}`; c.fillText(v.cta, 120, ctaY + 66);
  let y = heroH + 200;
  c.fillStyle = "#16141b"; c.font = `500 84px ${serif}`; c.fillText("What we do", 80, y); y += 120;
  v.services.forEach((s, i) => {
    c.fillStyle = i === 0 ? v.brand : "rgba(22,20,27,.14)"; c.fillRect(80, y, W - 160, 5);
    c.fillStyle = "#16141b"; c.font = `600 56px ${sans}`; c.fillText(s, 80, y + 100); y += 210;
  });
  y += 80;
  c.fillStyle = v.brand; rr(c, 60, y, W - 120, 640, 64); c.fill();
  c.fillStyle = readableOn(v.brand); c.font = `500 84px ${serif}`; c.fillText("Visit", 130, y + 160);
  c.font = `400 48px ${sans}`; wrap(c, [v.address, v.city].filter(Boolean).join(", ") || v.city, 130, y + 260, W - 260, 64);
  c.fillStyle = v.accent; rr(c, 130, y + 430, 470, 110, 55); c.fill();
  c.fillStyle = readableOn(v.accent); c.font = `600 42px ${sans}`; c.fillText("Get directions", 180, y + 500);
  return page;
}

export function VideoMaker({ v, liveUrl, member }: { v: DemoView; liveUrl: string; member: string }) {
  const [state, setState] = useState<"idle" | "rec" | "done" | "err">("idle");
  const [pct, setPct] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);

  const make = async () => {
    try {
      setState("rec"); setPct(0);
      const fonts = getComputedStyle(document.body).fontFamily;
      const fam = getComputedStyle(preview.current!).getPropertyValue("--font-newsreader").trim();
      const serif = fam ? `${fam}, Georgia, serif` : "Georgia, serif";
      await document.fonts.load(`500 100px ${serif}`).catch(() => {});
      const page = await paintPage(v, serif, fonts);
      const cv = preview.current!; cv.width = W; cv.height = H;
      const c = cv.getContext("2d")!;
      const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const type = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<void>((r) => (rec.onstop = () => r()));
      rec.start(250);
      const t0 = performance.now(), maxScroll = page.height - H;
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
      await new Promise<void>((resolve) => {
        const frame = () => {
          const t = (performance.now() - t0) / 1000;
          setPct(Math.min(100, Math.round((t / SECONDS) * 100)));
          c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
          if (t < 2) { // intro: the page settles in
            c.globalAlpha = Math.min(1, t / 0.8); c.drawImage(page, 0, 0, W, H, 0, 0, W, H); c.globalAlpha = 1;
          } else if (t < SECONDS - 3) {
            const p = ease((t - 2) / (SECONDS - 5)); c.drawImage(page, 0, p * maxScroll, W, H, 0, 0, W, H);
          } else { // outro card
            c.drawImage(page, 0, maxScroll, W, H, 0, 0, W, H);
            c.fillStyle = `rgba(0,0,0,${Math.min(0.82, (t - (SECONDS - 3)) * 1.2)})`; c.fillRect(0, 0, W, H);
            c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `600 64px ${fonts}`; c.fillText(v.name, W / 2, H / 2 - 60);
            c.font = `400 40px ${fonts}`; c.fillStyle = "rgba(255,255,255,.85)"; c.fillText("Your new homepage, live for a few days:", W / 2, H / 2 + 20);
            c.fillStyle = "#e7b85c"; c.font = `600 40px ${fonts}`; c.fillText(liveUrl.replace(/^https?:\/\//, ""), W / 2, H / 2 + 90);
            c.fillStyle = "rgba(255,255,255,.7)"; c.font = `400 34px ${fonts}`; c.fillText(`Designed by ${member}`, W / 2, H / 2 + 170); c.textAlign = "start";
          }
          if (t < SECONDS) requestAnimationFrame(frame); else resolve();
        };
        requestAnimationFrame(frame);
      });
      rec.stop(); await done;
      const ext = type.includes("mp4") ? "mp4" : "webm";
      setFile(new File(chunks, `${v.name.replace(/[^\w]+/g, "-").toLowerCase()}-preview.${ext}`, { type: type.split(";")[0] }));
      setState("done");
    } catch { setState("err"); }
  };

  return (
    <div className="space-y-3">
      <canvas ref={preview} aria-label="Video preview" className={state === "idle" ? "hidden" : "mx-auto block aspect-[9/16] w-40 rounded-control border border-line bg-black"} />
      {state === "rec" && <p className="tabular text-sm text-violet">Recording on this device: {pct}%</p>}
      {state === "err" && <p className="text-sm text-critical">This browser can't record video. Try Safari on iPhone or Chrome.</p>}
      <div className="flex flex-wrap gap-2">
        <Button v="glass" icon={Clapperboard} onClick={make} disabled={state === "rec"}>{state === "done" ? "Make again" : "Make 24s video"}</Button>
        {file && <a href={URL.createObjectURL(file)} download={file.name} className="inline-flex h-11 items-center gap-2 rounded-chip border border-line-strong px-4 font-semibold"><Download className="size-[18px]" />Save</a>}
        {file && typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] }) && (
          <Button v="line" icon={Share} onClick={() => navigator.share({ files: [file], title: v.name, text: liveUrl }).catch(() => {})}>Text it</Button>
        )}
      </div>
    </div>
  );
}
