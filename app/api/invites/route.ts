import { z } from "zod";
import { body, fail, isRes, member, ok } from "@/lib/http";
import { asService } from "@/lib/db";
import { inviteCode } from "@/lib/crypto";
import { env } from "@/lib/env";

/** Admin: mint a single-use invite for a waitlisted email. */
export const POST = member(async (req, m) => {
  if (!m.profile.is_admin) return fail(403, "Admins only.");
  const b = await body(req, z.object({ email: z.string().email() }));
  if (isRes(b)) return b;
  const code = inviteCode();
  await asService(async (q) => {
    await q.q("insert into invites(code, owner) values ($1, null)", [code]);
    await q.q("update waitlist set status = 'invited' where email = lower($1)", [b.email]);
  });
  return ok({ code, url: `${env.siteUrl}/join?code=${code}` });
});
