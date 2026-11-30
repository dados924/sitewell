import { NextResponse } from "next/server";
import { env, isDemo } from "@/lib/env";
import { serverClient } from "@/lib/auth/supabase";
import { inviteStatus, rememberInvite } from "@/lib/auth/members";

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (provider !== "apple" && provider !== "google") return NextResponse.redirect(new URL("/signin", req.url));
  const invite = new URL(req.url).searchParams.get("invite");
  if (invite && (await inviteStatus(invite)) === "ok") await rememberInvite(invite);
  if (isDemo) return NextResponse.redirect(new URL(`/signin?oauth=${provider}`, req.url));
  const { data, error } = await (await serverClient()).auth.signInWithOAuth({
    provider,
    // Apple: email only. Works with Hide My Email (private relay). No name, no phone.
    options: { redirectTo: `${env.siteUrl}/auth/callback`, skipBrowserRedirect: true, scopes: provider === "apple" ? "email" : "email" },
  });
  if (error || !data.url) return NextResponse.redirect(new URL("/signin?error=oauth", req.url));
  return NextResponse.redirect(data.url);
}
