import { ImageResponse } from "next/og";
import { getDemo, isLive } from "@/lib/public";
import { demoView, readableOn } from "@/lib/demo-template";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const d = await getDemo((await params).slug);
  const v = d && isLive(d) ? demoView(d, d.config, null) : null;
  const bg = v?.brand ?? "#000000";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 72, background: `radial-gradient(circle at 75% 25%, ${v?.accent ?? "#a594ff"}, ${bg} 60%)`, color: readableOn(bg) }}>
        <div style={{ fontSize: 30, opacity: 0.8 }}>{v?.city ?? ""}</div>
        <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, letterSpacing: -2 }}>{v?.name ?? "Preview ended"}</div>
        <div style={{ fontSize: 34, marginTop: 20, opacity: 0.9 }}>{v?.tagline ?? ""}</div>
      </div>
    ),
    size,
  );
}
