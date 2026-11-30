import { member, ok, sameOrigin, fail } from "@/lib/http";
import { clearDemo, seedDemo } from "@/lib/demo-seed";

/** Loads or clears the labeled demo leads for the signed-in member. Works in demo mode and in production. */
export const POST = member(async (req, m) => {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  await seedDemo(m.userId);
  return ok();
});
export const DELETE = member(async (req, m) => {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  await clearDemo(m.userId);
  return ok();
});
