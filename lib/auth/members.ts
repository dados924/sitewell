import "server-only";
import { cookies } from "next/headers";
import { env, isDemo } from "@/lib/env";
import { asService } from "@/lib/db";
import { inviteCode, sign, verify } from "@/lib/crypto";
import { log } from "@/lib/log";

export const DEMO_USER = { id: "00000000-0000-4000-8000-00000000d3e0", email: "demo@sitewell.local" };
export const DEMO_INVITE = "SITEWELL-DEMO";
const INVITE_COOKIE = "sw_invite";

export async function findUserByEmail(email: string) {
  return asService((q) => q.one<{ id: string }>("select id from auth.users where lower(email) = lower($1)", [email]));
}
export async function isMember(userId: string) {
  return !!(await asService((q) => q.one("select 1 from profiles where id = $1", [userId])));
}

export async function inviteStatus(code: string): Promise<"ok" | "used" | "missing"> {
  const c = code.trim().toUpperCase();
  if (isDemo && c === DEMO_INVITE) return "ok";
  const row = await asService((q) => q.one<{ redeemed_by: string | null }>("select redeemed_by from invites where code = $1", [c]));
  return !row ? "missing" : row.redeemed_by ? "used" : "ok";
}

export async function rememberInvite(code: string) {
  (await cookies()).set(INVITE_COOKIE, await sign({ code: code.trim().toUpperCase() }, "1h"), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
}
async function pendingInvite() {
  return (await verify<{ code: string }>((await cookies()).get(INVITE_COOKIE)?.value))?.code ?? null;
}

/**
 * Called after any successful sign-in. Existing members pass straight through.
 * New people need a valid invite (or an admin email); otherwise they join the waitlist.
 */
export async function onSignedIn(userId: string, email: string): Promise<"member" | "waitlisted"> {
  if (await isMember(userId)) return "member";
  const code = await pendingInvite();
  const isAdmin = env.adminEmails.includes(email.toLowerCase());
  const status = code ? await inviteStatus(code) : "missing";
  if (status !== "ok" && !isAdmin) {
    await asService((q) => q.q("insert into waitlist(email) values ($1) on conflict (email) do nothing", [email.toLowerCase()]));
    log.info("auth.waitlisted");
    return "waitlisted";
  }
  await asService(async (q) => {
    let inviter: string | null = null;
    if (code && code !== DEMO_INVITE) {
      const r = await q.one<{ owner: string | null }>(
        "update invites set redeemed_by = $1, redeemed_at = now() where code = $2 and redeemed_by is null returning owner",
        [userId, code],
      );
      inviter = r?.owner ?? null;
    }
    await q.q(
      `insert into profiles(id, email, is_admin, invited_by, display_name) values ($1, $2, $3, $4, split_part($2, '@', 1))
       on conflict (id) do nothing`,
      [userId, email, isAdmin, inviter],
    );
    for (let i = 0; i < 3; i++) await q.q("insert into invites(code, owner) values ($1, $2) on conflict do nothing", [inviteCode(), userId]);
    await q.q("update waitlist set status = 'invited' where email = lower($1)", [email]);
  });
  (await cookies()).delete(INVITE_COOKIE);
  log.info("auth.member_created", { admin: isAdmin });
  return "member";
}

/** Local demo mode only: make sure an auth row exists (Supabase Auth owns this in production). */
export async function ensureLocalUser(email: string, id?: string) {
  const found = await findUserByEmail(email);
  if (found) return found.id;
  const row = await asService((q) => q.one<{ id: string }>("insert into auth.users(id, email) values (coalesce($1::uuid, gen_random_uuid()), $2) returning id", [id ?? null, email.toLowerCase()]));
  return row!.id;
}
