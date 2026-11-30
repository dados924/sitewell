import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/app/AuthPanel";
import { AuthShell } from "@/components/app/AuthShell";
import { isDemo } from "@/lib/env";
import { getMember } from "@/lib/auth/session";
import { DEMO_INVITE } from "@/lib/auth/members";

export const metadata: Metadata = { title: "Join with an invite", robots: { index: false }, alternates: { canonical: "/join" } };

export default async function Join({ searchParams }: { searchParams: Promise<{ code?: string; state?: string }> }) {
  if (await getMember()) redirect("/app");
  const sp = await searchParams;
  const note = sp.state === "waitlisted" ? "That account doesn't have an invite yet, so we added it to the waitlist." : undefined;
  return (
    <AuthShell>
      <AuthPanel mode="join" initialInvite={(sp.code ?? (isDemo ? DEMO_INVITE : "")).toUpperCase()} demo={isDemo} oauthNote={note} />
    </AuthShell>
  );
}
