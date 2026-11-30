"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function CheckAll() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const j = await fetch("/api/jobs", { method: "POST" }).then((r) => r.json());
    setMsg(j.queued ? `Queued ${j.queued} checks. ${j.ran} done, the rest run in the background.` : "Everything here is already checked or queued.");
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button v="glass" icon={ScanLine} onClick={go} disabled={busy}>{busy ? "Checking" : "Check all unchecked"}</Button>
      <span role="status" className="text-sm text-ink-2">{msg}</span>
    </div>
  );
}
