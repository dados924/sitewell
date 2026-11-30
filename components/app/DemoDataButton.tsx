"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function DemoDataButton({ mode, label }: { mode: "load" | "clear"; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    await fetch("/api/demo-data", { method: mode === "load" ? "POST" : "DELETE" });
    setBusy(false);
    router.refresh();
  };
  return mode === "load"
    ? <Button v="ghost" icon={Sparkles} onClick={go} disabled={busy}>{label}</Button>
    : <button onClick={go} disabled={busy} className="font-semibold text-ink-2 underline underline-offset-4">{label}</button>;
}
