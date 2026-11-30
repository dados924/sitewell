import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Sitewell: free website reports and redesign previews for local businesses";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#000", color: "#f3f1f8", padding: 80, position: "relative" }}>
        <div style={{ position: "absolute", right: -120, top: -120, width: 620, height: 620, borderRadius: 620, background: "radial-gradient(circle, rgba(91,63,224,.55), transparent 70%)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40, fontWeight: 700 }}>
            <div style={{ width: 44, height: 44, borderRadius: 44, border: "5px solid #a594ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 14, height: 14, borderRadius: 14, background: "#e7b85c" }} />
            </div>
            Sitewell
          </div>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1, letterSpacing: -3, maxWidth: 900 }}>Show local businesses their website, fixed.</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 28, fontSize: 34, color: "#b9b5c8" }}>
            <span style={{ color: "#a594ff", fontSize: 72, fontWeight: 800 }}>38</span>
            <span>to</span>
            <span style={{ color: "#e7b85c", fontSize: 72, fontWeight: 800 }}>96</span>
            <span>Free and invite-only</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
