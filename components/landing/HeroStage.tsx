"use client";
import { useEffect, useRef, useState } from "react";
import { ScanLine, Ticket } from "lucide-react";
import { ButtonLink } from "@/components/ui/primitives";

const CAPTIONS = [
  "Sitewell finds local businesses whose sites are missing, broken or slow.",
  "It reads what a visitor's browser sees and writes a free report in plain words.",
  "Then it builds a live preview of the redesign. You send it. You keep the client.",
];

function Poster() {
  return (
    <svg viewBox="0 0 340 236" className="h-auto w-full" aria-hidden>
      <defs>
        <linearGradient id="pg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity=".03" /></linearGradient>
        <linearGradient id="ph" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#c98b4a" /><stop offset="1" stopColor="#2a160d" /></linearGradient>
      </defs>
      <rect x="10" y="10" width="320" height="216" rx="18" fill="url(#pg)" stroke="rgb(255 255 255 / .16)" />
      <circle cx="30" cy="28" r="4" fill="#ff5f57" /><circle cx="43" cy="28" r="4" fill="#febc2e" /><circle cx="56" cy="28" r="4" fill="#28c840" />
      <rect x="90" y="21" width="160" height="14" rx="7" fill="rgb(255 255 255 / .08)" />
      <rect x="182" y="50" width="134" height="128" rx="12" fill="url(#ph)" opacity=".85" />
      <rect x="26" y="62" width="120" height="18" rx="4" fill="#f3f1f8" opacity=".9" />
      <rect x="26" y="86" width="90" height="18" rx="4" fill="#f3f1f8" opacity=".9" />
      <rect x="26" y="116" width="130" height="7" rx="3" fill="#b9b5c8" opacity=".6" />
      <rect x="26" y="130" width="110" height="7" rx="3" fill="#b9b5c8" opacity=".6" />
      <rect x="26" y="152" width="78" height="20" rx="10" fill="#e7b85c" />
      <g className="motion-reduce:hidden" stroke="#a594ff" strokeWidth="1.4" fill="none" opacity=".9">
        <path d="M120 10 L150 70 L132 118 L176 160 L162 226" /><path d="M150 70 L230 58 L330 96" /><path d="M132 118 L60 150 L10 140" /><path d="M176 160 L260 190 L300 226" />
      </g>
      <rect className="hidden motion-reduce:block" x="6" y="6" width="328" height="224" rx="21" fill="none" stroke="#e7b85c" strokeWidth="1.5" />
    </svg>
  );
}

export function HeroStage() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const score = useRef<HTMLSpanElement>(null);
  const [live, setLive] = useState(false);
  const [cap, setCap] = useState(0);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onProgress = (p: number) => {
      if (score.current) {
        score.current.textContent = String(Math.round(38 + 58 * p));
        score.current.style.color = `color-mix(in oklab, var(--gold) ${Math.round(p * 100)}%, var(--violet))`;
      }
      setCap(p < 0.33 ? 0 : p < 0.72 ? 1 : 2);
    };
    if (reduced) onProgress(1);
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let gl = false;
    try { const c = document.createElement("canvas"); gl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch {}
    if (!gl || conn?.saveData || !canvas.current || !section.current) return;
    let dispose: (() => void) | undefined, cancelled = false;
    const start = () =>
      import("./scene")
        .then(({ mountScene }) => mountScene(canvas.current!, { section: section.current!, reduced, onProgress }))
        .then((d) => { if (cancelled) d(); else { dispose = d; setLive(true); } })
        .catch(() => {});
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 500);
    return () => { cancelled = true; dispose?.(); if (!w.requestIdleCallback) clearTimeout(id); };
  }, []);

  return (
    <section ref={section} aria-labelledby="hero-title" className="relative h-[250vh] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-dvh flex-col overflow-hidden motion-reduce:relative">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 45% at 70% 70%, rgb(91 63 224 / .28), transparent 70%), radial-gradient(40% 30% at 20% 100%, rgb(231 184 92 / .12), transparent)" }} />
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? "opacity-100" : "opacity-0"}`} />
        <div aria-hidden className={`pointer-events-none absolute inset-x-6 bottom-[14vh] mx-auto max-w-md transition-opacity duration-700 md:inset-x-auto md:end-[8vw] md:bottom-auto md:top-[28vh] md:w-[44vw] md:max-w-2xl ${live ? "opacity-0" : "opacity-100"}`}>
          <Poster />
        </div>
        <div className="relative mx-auto w-full max-w-6xl px-6 pt-28 md:pt-[22vh]">
          <div className="max-w-xl">
            <h1 id="hero-title" className="text-display font-extrabold tracking-[-0.035em]">Show local businesses their website, fixed.</h1>
            <p className="mt-5 min-h-[4.7rem] max-w-[34ch] text-lg text-ink-2" aria-live="polite">{CAPTIONS[cap]}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="#scan" s="lg" icon={ScanLine}>Scan a site</ButtonLink>
              <ButtonLink href="/join" s="lg" v="glass" icon={Ticket}>Join with an invite</ButtonLink>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-6 end-6 text-end md:bottom-10 md:end-10">
          <span ref={score} className="tabular block text-score font-extrabold tracking-tighter text-violet">38</span>
          <span className="text-sm text-ink-3">Site score, out of 100</span>
        </div>
      </div>
    </section>
  );
}
