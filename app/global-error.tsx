"use client";

/** Last-resort error page. Inline styles only, since the root layout (and its CSS) may have failed. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#000", color: "#f3f1f8", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <div style={{ maxWidth: 360 }}>
          <p style={{ color: "#8d88a0", fontWeight: 600, fontSize: 14 }}>500</p>
          <h1 style={{ fontSize: 30, margin: "4px 0 12px" }}>Sitewell didn't load</h1>
          <p style={{ color: "#b9b5c8" }}>Something failed on our side. Your data is safe.</p>
          <button onClick={reset} style={{ marginTop: 28, height: 48, padding: "0 24px", borderRadius: 999, border: 0, background: "#e7b85c", color: "#1b1304", fontWeight: 700, fontSize: 16 }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
