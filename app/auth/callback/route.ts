import { NextResponse } from "next/server";
import { serverClient, adminClient } from "@/lib/auth/supabase";
import { isMember, onSignedIn } from "@/lib/auth/members";
import { env } from "@/lib/env";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/signin?error=oauth", req.url));
  const sb = await serverClient();
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/signin?error=oauth", req.url));
  const { id, email = "" } = data.user;
  if ((await onSignedIn(id, email)) === "waitlisted") {
    await sb.auth.signOut();
    // No invite: don't keep an auth account around. They're on the waitlist instead.
    if (!(await isMember(id)) && env.supabaseService) await adminClient().auth.admin.deleteUser(id).catch(() => {});
    return NextResponse.redirect(new URL("/join?state=waitlisted", req.url));
  }
  return NextResponse.redirect(new URL("/app", req.url));
}
