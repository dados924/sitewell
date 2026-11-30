"use client";
import { useState } from "react";
import { BellOff, Check } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function UnsubscribeForm({ token, labels }: { token: string; labels: { all: string; button: string; done: string } }) {
  const [all, setAll] = useState(true);
  const [done, setDone] = useState(false);
  const go = async () => {
    const r = await fetch("/api/unsubscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, all }) });
    if (r.ok) setDone(true);
  };
  if (done) return <p role="status" className="mt-6 flex items-center gap-2 font-semibold text-ok"><Check className="size-5" />{labels.done}</p>;
  return (
    <div className="mt-6 space-y-5">
      <label className="flex items-start gap-3 text-ink-2"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="mt-0.5 size-5 accent-[var(--gold)]" />{labels.all}</label>
      <Button s="lg" icon={BellOff} className="w-full" onClick={go} autoFocus>{labels.button}</Button>
    </div>
  );
}
