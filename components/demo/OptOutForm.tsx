"use client";
import { useState } from "react";
import { Ban, Check } from "lucide-react";
import { Button, Field } from "@/components/ui/primitives";

export function OptOutForm({ initial }: { initial: string }) {
  const looksLikeDomain = /\.[a-z]{2,}$/i.test(initial);
  const [f, setF] = useState({ website: looksLikeDomain ? initial : "", name: looksLikeDomain ? "" : initial, city: "" });
  const [state, setState] = useState<"idle" | "busy" | "done" | "err">("idle");
  const [err, setErr] = useState("");
  const go = async () => {
    setState("busy");
    const r = await fetch("/api/opt-out", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    if (r.ok) setState("done"); else { setErr((await r.json()).error); setState("err"); }
  };
  if (state === "done") return <p role="status" className="flex items-center gap-2 rounded-panel border border-ok/40 p-5 font-semibold text-ok"><Check className="size-5" />Done. No Sitewell member will contact you.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); go(); }} className="space-y-4">
      <Field label="Website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} placeholder="yourbusiness.com" inputMode="url" autoCapitalize="none" />
      <Field label="Business name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="organization" />
      <Field label="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} autoComplete="address-level2" />
      <Button type="submit" s="lg" icon={Ban} className="w-full" disabled={state === "busy" || (!f.website && !f.name)}>Stop all outreach</Button>
      {state === "err" && <p role="alert" className="text-critical">{err}</p>}
    </form>
  );
}
