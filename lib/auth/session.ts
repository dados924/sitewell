import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isDemo } from "@/lib/env";
import { sign, verify } from "@/lib/crypto";
import { asService } from "@/lib/db";
import { serverClient } from "./supabase";

export interface Session { userId: string; email: string }
const COOKIE = "sw_session";
const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

/** Who is signed in. Supabase Auth in production; a signed cookie in local demo mode. */
export const getSession = cache(async (): Promise<Session | null> => {
  if (isDemo) {
    const p = await verify<{ sub: string; email: string }>((await cookies()).get(COOKIE)?.value);
    return p ? { userId: p.sub, email: p.email } : null;
  }
  const sb = await serverClient();
  const { data } = await sb.auth.getUser();
  return data.user ? { userId: data.user.id, email: data.user.email ?? "" } : null;
});

/** Member = signed in AND has a profile (redeemed an invite). */
export const getMember = cache(async () => {
  const s = await getSession();
  if (!s) return null;
  const profile = await asService((q) => q.one("select * from profiles where id = $1", [s.userId]));
  return profile ? { ...s, profile } : null;
});

export async function requireMember() {
  const m = await getMember();
  if (!m) redirect("/signin");
  return m;
}

export async function startLocalSession(userId: string, email: string) {
  (await cookies()).set(COOKIE, await sign({ sub: userId, email }, "30d"), { ...cookieOpts, maxAge: 60 * 60 * 24 * 30 });
}

export async function endSession() {
  const c = await cookies();
  c.delete(COOKIE);
  if (!isDemo) await (await serverClient()).auth.signOut();
}
