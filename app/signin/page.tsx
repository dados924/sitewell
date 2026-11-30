import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/app/AuthPanel";
import { AuthShell } from "@/components/app/AuthShell";
import { isDemo } from "@/lib/env";
import { getMember } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false }, alternates: { canonical: "/signin" } };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ oauth?: string; error?: string }> }) {
  if (await getMember()) redirect("/app");
  const sp = await searchParams;
  const note = sp.oauth
    ? `${sp.oauth === "apple" ? "Sign in with Apple" : "Google sign-in"} turns on once you add your Supabase keys (see the README). In demo mode, use the demo account or an email code.`
    : sp.error ? "That sign-in didn't finish. Try again." : undefined;
  return <AuthShell><AuthPanel mode="signin" demo={isDemo} oauthNote={note} /></AuthShell>;
}
