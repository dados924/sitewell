"use client";
import { useState } from "react";
import { CalendarClock, Send } from "lucide-react";
import { Button, Field } from "@/components/ui/primitives";

type Labels = { reply: string; book: string; your_name: string; your_email: string; message: string; send: string; sent: string };

/** Reply or ask for a time. No phone field, ever. Goes straight to the member's Sitewell inbox. */
export function ReplyForm({ slug, type, labels, bookingUrl, member }: { slug: string; type: "report" | "demo"; labels: Labels; bookingUrl?: string; member: string }) {
  const [kind, setKind] = useState<"reply" | "booking">("reply");
  const [f, setF] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "busy" | "sent" | "err">("idle");
  const [err, setErr] = useState("");
  const send = async () => {
    setState("busy");
    const r = await fetch("/api/reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, type, kind, ...f }) });
    if (r.ok) setState("sent"); else { setErr((await r.json()).error); setState("err"); }
  };
  if (state === "sent") return <p role="status" className="rounded-panel border border-ok/40 p-5 font-semibold text-ok">{labels.sent.replace("{name}", member)}</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="space-y-4">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-chip border border-line p-1">
        {(["reply", "booking"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
            className={`h-10 rounded-chip text-sm font-semibold ${kind === k ? "bg-gold text-on-gold" : "text-ink-2"}`}>{k === "reply" ? labels.reply : labels.book}</button>
        ))}
      </div>
      {kind === "booking" && bookingUrl ? (
        <a href={bookingUrl} target="_blank" rel="noopener" className="flex h-14 items-center justify-center gap-2 rounded-chip bg-gold font-semibold text-on-gold"><CalendarClock className="size-5" />{labels.book}</a>
      ) : (
        <>
          <Field label={labels.your_name} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required />
          <Field label={labels.your_email} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-2">{labels.message}</span>
            <textarea value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} rows={3} maxLength={1500}
              className="w-full rounded-control border border-line-strong bg-transparent p-4 outline-none focus:border-violet" />
          </label>
          <input aria-hidden tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} className="absolute -left-[9999px] size-px" />
          <Button type="submit" s="lg" icon={Send} className="w-full" disabled={state === "busy"}>{labels.send}</Button>
          {state === "err" && <p role="alert" className="text-sm text-critical">{err}</p>}
        </>
      )}
    </form>
  );
}
