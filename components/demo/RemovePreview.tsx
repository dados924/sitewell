"use client";
import { useState } from "react";

/** The business can take a preview offline instantly, no questions asked. */
export function RemovePreview({ slug, label, done }: { slug: string; label: string; done: string }) {
  const [state, setState] = useState<"idle" | "confirm" | "done">("idle");
  if (state === "done") return <span className="text-sm text-ok">{done}</span>;
  return state === "idle"
    ? <button onClick={() => setState("confirm")} className="text-sm font-semibold underline underline-offset-4">{label}</button>
    : <button onClick={async () => { await fetch("/api/reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, type: "demo", kind: "removal" }) }); setState("done"); setTimeout(() => location.reload(), 900); }}
        className="rounded-chip bg-critical px-3 py-1 text-sm font-semibold text-white">{label}?</button>;
}
