"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function AdminInvite({ email }: { email: string }) {
  const [link, setLink] = useState<string | null>(null);
  const go = async () => {
    const r = await fetch("/api/invites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const j = await r.json();
    if (r.ok) setLink(j.url);
  };
  if (link) {
    const body = `You're off the Sitewell waitlist. Your invite: ${link}`;
    return <a className="text-sm font-semibold text-gold" href={`mailto:${email}?subject=${encodeURIComponent("Your Sitewell invite")}&body=${encodeURIComponent(body)}`}>Email invite</a>;
  }
  return <Button v="line" s="sm" icon={Send} onClick={go}>Invite</Button>;
}
