import { isDemo } from "@/lib/env";
import { fail, ok, sameOrigin } from "@/lib/http";
import { endSession, startLocalSession } from "@/lib/auth/session";
import { DEMO_USER, ensureLocalUser } from "@/lib/auth/members";
import { asService } from "@/lib/db";
import { seedDemo } from "@/lib/demo-seed";
import { inviteCode } from "@/lib/crypto";

/** POST = try the labeled demo account (local demo mode only). DELETE = sign out. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  if (!isDemo) return fail(404, "Demo sign-in is only available in demo mode.");
  const id = await ensureLocalUser(DEMO_USER.email, DEMO_USER.id);
  const fresh = await asService(async (q) => {
    const r = await q.q("insert into profiles(id, email, display_name) values ($1, $2, '') on conflict (id) do nothing returning id", [id, DEMO_USER.email]);
    if (r.length) for (let i = 0; i < 3; i++) await q.q("insert into invites(code, owner) values ($1, $2)", [inviteCode(), id]);
    return r.length > 0;
  });
  if (fresh) await seedDemo(id);
  await startLocalSession(id, DEMO_USER.email);
  return ok({ next: "/app" });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  await endSession();
  return ok({ next: "/" });
}
