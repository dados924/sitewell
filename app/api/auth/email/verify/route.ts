import { z } from "zod";
import { isDemo } from "@/lib/env";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { clientId, limit } from "@/lib/rate-limit";
import { asService } from "@/lib/db";
import { hmac, safeEqual } from "@/lib/crypto";
import { serverClient } from "@/lib/auth/supabase";
import { endSession, startLocalSession } from "@/lib/auth/session";
import { ensureLocalUser, onSignedIn } from "@/lib/auth/members";

const Schema = z.object({ email: z.string().trim().toLowerCase().email(), code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.") });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  if (!(await limit(`verify:${await clientId()}`, 12, 900)).ok) return fail(429, "Too many attempts. Wait a few minutes.");

  let userId: string;
  if (isDemo) {
    const row = await asService((q) => q.one<{ code_hash: string; attempts: number; expired: boolean }>(
      "update auth_codes set attempts = attempts + 1 where email = $1 returning code_hash, attempts, expires_at < now() as expired", [b.email],
    ));
    if (!row || row.expired || row.attempts > 5) return fail(400, "That code expired. Request a new one.");
    if (!safeEqual(row.code_hash, hmac(`otp:${b.email}:${b.code}`))) return fail(400, "That code doesn't match.");
    await asService((q) => q.q("delete from auth_codes where email = $1", [b.email]));
    userId = await ensureLocalUser(b.email);
    await startLocalSession(userId, b.email);
  } else {
    const { data, error } = await (await serverClient()).auth.verifyOtp({ email: b.email, token: b.code, type: "email" });
    if (error || !data.user) return fail(400, "That code doesn't match or expired.");
    userId = data.user.id;
  }
  if ((await onSignedIn(userId, b.email)) === "waitlisted") {
    await endSession();
    return ok({ waitlisted: true });
  }
  return ok({ next: "/app" });
}
