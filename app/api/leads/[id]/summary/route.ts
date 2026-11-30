import { member, ok, fail } from "@/lib/http";
import { asUser } from "@/lib/db";

export const GET = member<{ params: Promise<{ id: string }> }>(async (_req, m, { params }) => {
  const { id } = await params;
  const l = await asUser(m.userId, (q) => q.one("select id, name, score, stage, flags from leads where id = $1", [id]));
  return l ? ok(l) : fail(404, "Lead not found.");
});
