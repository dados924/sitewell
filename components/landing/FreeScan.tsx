"use client";
import { useState } from "react";
import { Globe, ScanLine, Ticket } from "lucide-react";
import { Button, ButtonLink, ScoreRing, Sev } from "@/components/ui/primitives";

type Result = { url: string; score: number; total: number; passed: number; top: { sev: string; title: string; impact: string }[] };
const STEPS = ["Reading the page", "Checking the certificate", "Looking at the phone layout", "Following a few links", "Writing it up"];
const SEV_LABEL: Record<string, string> = { critical: "Urgent", high: "Important", medium: "Worth fixing", low: "Small" };

export function FreeScan() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");

  const scan = async () => {
    setBusy(true); setErr(""); setRes(null); setStep(0);
    const tick = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1600);
    try {
      const r = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, lang: document.documentElement.lang }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRes(j);
    } catch (e) {
      setErr((e as Error).message || "Scan failed.");
    } finally { clearInterval(tick); setBusy(false); }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); scan(); }} className="glass rim flex items-center gap-2 rounded-chip p-2 ps-5">
        <Globe aria-hidden className="size-5 shrink-0 text-ink-3" />
        <label htmlFor="scan-url" className="sr-only">Website address</label>
        <input id="scan-url" value={url} onChange={(e) => setUrl(e.target.value)} required inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false}
          placeholder="localbakery.com" className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-3" />
        <Button type="submit" s="lg" icon={ScanLine} disabled={busy || !url}>{busy ? "Scanning" : "Scan"}</Button>
      </form>
      <p className="mt-3 text-center text-sm text-ink-3">Passive and free. We only read what any visitor's browser sees.</p>

      <div aria-live="polite" className="mt-8">
        {busy && (
          <div className="relative overflow-hidden rounded-panel border border-line p-6">
            <div aria-hidden className="absolute inset-y-0 w-1/3 animate-scan bg-linear-to-r from-transparent via-violet/25 to-transparent" />
            <p className="relative font-semibold text-violet">{STEPS[step]}</p>
          </div>
        )}
        {err && <p role="alert" className="rounded-panel border border-critical/40 p-5 text-critical">{err}</p>}
        {res && (
          <div className="relative overflow-hidden rounded-panel border border-line">
            <span aria-hidden className="pointer-events-none absolute -end-10 top-8 rotate-12 select-none text-3xl font-extrabold text-ink opacity-[0.06]">FREE SCAN PREVIEW</span>
            <div className="flex items-center gap-5 border-b border-line p-6">
              <ScoreRing score={res.score} size={96} />
              <div className="min-w-0">
                <p className="truncate text-sm text-ink-3">{res.url}</p>
                <p className="text-xl font-bold">{res.total} things to fix, {res.passed} checks passed</p>
              </div>
            </div>
            <ul className="divide-y divide-line">
              {res.top.map((f) => (
                <li key={f.title} className="p-6">
                  <Sev sev={f.sev} label={SEV_LABEL[f.sev]} />
                  <p className="mt-1 font-semibold">{f.title}</p>
                  <p className="mt-1 text-ink-2">{f.impact}</p>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4 border-t border-line bg-raise/60 p-6 sm:flex-row sm:items-center">
              <p className="flex-1 text-ink-2">{res.total > 3 ? `${res.total - 3} more in the full report. ` : ""}Members get the full report, a PDF and a live redesign preview to send.</p>
              <ButtonLink href="/join" v="glass" icon={Ticket}>Join with an invite</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
