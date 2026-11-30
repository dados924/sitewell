"use client";
import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";
import QRCode from "qrcode";
import { Button, ScoreRing } from "@/components/ui/primitives";

/** Full-screen card to show the owner, AirDrop, or print. The QR opens their own free report. */
export function QrCard({ slug, name, score, member, onClose }: { slug: string; name: string; score: number; member: { name: string; studio: string; color: string }; onClose: () => void }) {
  const url = `${location.origin}/r/${slug}`;
  const [svg, setSvg] = useState("");
  useEffect(() => { QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } }).then(setSvg); }, [url]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Card for ${name}`} className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur-md">
      <div className="glass-heavy rim w-full max-w-sm rounded-sheet p-6 text-center">
        <button onClick={onClose} aria-label="Close" className="ms-auto grid size-11 place-items-center rounded-full text-ink-2 hover:bg-line"><X className="size-5" /></button>
        <p className="text-sm text-ink-3">Your free website report</p>
        <h2 className="mt-1 text-2xl font-bold">{name}</h2>
        <div className="mt-5 flex items-center justify-center gap-5">
          <ScoreRing score={score} size={88} />
          <div className="size-36 overflow-hidden rounded-panel bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR code that opens the report" />
        </div>
        <p className="mt-5 text-ink-2">Scan to read it. Plain language, no sign-up.</p>
        <p className="mt-4 text-sm"><span className="font-semibold" style={{ color: member.color }}>{member.name}</span>{member.studio ? `, ${member.studio}` : ""}</p>
        <div className="mt-6 grid gap-2">
          {"share" in navigator && <Button s="lg" icon={Share} onClick={() => navigator.share({ url, title: `Website report for ${name}` }).catch(() => {})}>Share or AirDrop</Button>}
          <Button v="line" onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}
