import { z } from "zod";
import { env, isDemo } from "@/lib/env";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { clientId, limit } from "@/lib/rate-limit";
import { findUserByEmail, inviteStatus, isMember, rememberInvite } from "@/lib/auth/members";
import { asService } from "@/lib/db";
import { hmac, sixDigits } from "@/lib/crypto";
import { serverClient } from "@/lib/auth/supabase";
import { log } from "@/lib/log";

const Schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email."), invite: z.string().trim().max(40).optional() });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  const [a, e] = await Promise.all([limit(`code:ip:${await clientId()}`, 8, 900), limit(`code:em:${hmac(b.email).slice(0, 16)}`, 5, 900)]);
  if (!a.ok || !e.ok) return fail(429, "Too many codes requested. Wait a few minutes.", { retryAfter: Math.max(a.retryAfter, e.retryAfter) });

  const user = await findUserByEmail(b.email);
  const member = user ? await isMember(user.id) : false;
  if (!member && !env.adminEmails.includes(b.email)) {
    if (!b.invite) return ok({ needInvite: true });
    const s = await inviteStatus(b.invite);
    if (s !== "ok") return fail(400, s === "used" ? "That invite was already used." : "That invite code doesn't exist.");
    await rememberInvite(b.invite);
  }

  if (isDemo) {
    const code = sixDigits();
    await asService((q) => q.q(
      `insert into auth_codes(email, code_hash, attempts, expires_at) values ($1, $2, 0, now() + interval '10 minutes')
       on conflict (email) do update set code_hash = excluded.code_hash, attempts = 0, expires_at = excluded.expires_at`,
      [b.email, hmac(`otp:${b.email}:${code}`)],
    ));
    // Demo mode has no email service, so the code is shown on screen and labeled as such.
    return ok({ sent: true, demoCode: code });
  }
  const { error } = await (await serverClient()).auth.signInWithOtp({ email: b.email, options: { shouldCreateUser: true } });
  if (error) {
    log.warn("auth.otp_failed", { status: error.status });
    return fail(502, "We couldn't send the code. Try again in a minute.");
  }
  return ok({ sent: true });
}
