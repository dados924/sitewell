import { z } from "zod";
import { body, fail, isRes, ok, sameOrigin } from "@/lib/http";
import { clientId, limit } from "@/lib/rate-limit";
import { asService } from "@/lib/db";
import { inviteStatus } from "@/lib/auth/members";

const Schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  ref: z.string().trim().max(40).optional(),
  checkInvite: z.string().trim().max(40).optional(),
});

/** Join the waitlist, or check whether an invite code is usable. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const raw = await req.clone().json().catch(() => ({}));
  if (raw?.checkInvite) {
    if (!(await limit(`inv:${await clientId()}`, 20, 600)).ok) return fail(429, "Too many tries. Wait a few minutes.");
    return ok({ status: await inviteStatus(String(raw.checkInvite)) });
  }
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  if (!(await limit(`wl:${await clientId()}`, 5, 3600)).ok) return fail(429, "Too many tries. Wait an hour.");
  await asService((q) => q.q("insert into waitlist(email, ref_code) values ($1, $2) on conflict (email) do nothing", [b.email, b.ref ?? null]));
  return ok({ joined: true });
}
