"use client";
import { useState } from "react";
import { Check, Copy, Share } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function CopyShare({ url, text, title }: { url: string; text?: string; title?: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  return (
    <span className="flex gap-1.5">
      <Button v="line" s="icon" aria-label={copied ? "Copied" : "Copy link"} onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); }}>
        {copied ? <Check className="size-[18px] text-ok" /> : <Copy className="size-[18px]" />}
      </Button>
      {canShare && <Button v="line" s="icon" aria-label="Share" onClick={() => navigator.share({ url, text, title }).catch(() => {})}><Share className="size-[18px]" /></Button>}
    </span>
  );
}
