import { cookies } from "next/headers";
import { z } from "zod";
import { body, fail, isRes, member, ok, UserError } from "@/lib/http";
import { asService, asUser } from "@/lib/db";
import { isDemo, env } from "@/lib/env";
import { adminClient } from "@/lib/auth/supabase";
import { endSession } from "@/lib/auth/session";
import { LANGS } from "@/lib/i18n";
import { log } from "@/lib/log";

const PHONE = /(\+?\d[\d\s().-]{8,}\d)/;
const noPhone = (s: string) => !PHONE.test(s.replace(/\b\d{5}(-\d{4})?\b/g, ""));
const Patch = z.object({
  display_name: z.string().trim().max(80).optional(),
  business_name: z.string().trim().max(120).optional(),
  postal_address: z.string().trim().max(240).refine(noPhone, "Leave phone numbers out. We never store them.").optional(),
  website: z.string().trim().max(200).optional(),
  booking_url: z.string().trim().max(300).refine((s) => !s || /^https:\/\//.test(s), "Booking link must start with https://").optional(),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  logo_media_id: z.string().uuid().nullable().optional(),
  locale: z.enum(LANGS).optional(),
  region: z.string().regex(/^[A-Z]{2}$/).optional(),
  theme: z.enum(["dark", "light", "system"]).optional(),
  show_via_sitewell: z.boolean().optional(),
});

export const PATCH = member(async (req, m) => {
  const b = await body(req, Patch); // unknown keys are stripped, so column names below come only from Patch.shape
  if (isRes(b)) return b;
  const entries = Object.entries(b).filter(([, v]) => v !== undefined);
  if (!entries.length) return ok();
  await asUser(m.userId, (q) => q.q(
    `update profiles set ${entries.map(([k], i) => `${k} = $${i + 1}`).join(", ")} where id = auth.uid()`, entries.map(([, v]) => v),
  ));
  const c = await cookies();
  const opts = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const };
  if (b.locale) c.set("sw_lang", b.locale, opts);
  if (b.theme) c.set("sw_theme", b.theme, opts);
  if (b.region) c.set("sw_region", b.region, opts);
  return ok();
});

/** Export my data: everything we hold about the member, as JSON. */
export const GET = member(async (_req, m) => {
  const data = await asUser(m.userId, async (q) => {
    const tables = ["profiles", "invites", "leads", "audits", "reports", "demos", "proofs", "outreach", "inbox", "dnc", "claims", "events"];
    const out: Record<string, unknown> = {};
    for (const tname of tables) out[tname] = await q.q(`select * from ${tname}`);
    out.passkeys = await q.q("select id, label, created_at, last_used_at from passkeys");
    out.media = await q.q("select id, kind, mime, width, height, created_at from media");
    return out;
  });
  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="sitewell-export-${new Date().toISOString().slice(0, 10)}.json"` },
  });
});

/** Delete my account. Cascades through every table via foreign keys. */
export const DELETE = member(async (req, m) => {
  const b = await body(req, z.object({ confirm: z.literal("DELETE") }));
  if (isRes(b)) return b;
  if (isDemo) await asService((q) => q.q("delete from auth.users where id = $1", [m.userId]));
  else {
    if (!env.supabaseService) throw new UserError("Account deletion needs SUPABASE_SERVICE_ROLE_KEY on the server.");
    const { error } = await adminClient().auth.admin.deleteUser(m.userId);
    if (error) return fail(500, "Couldn't delete the account. Try again.");
  }
  await endSession();
  log.info("account.deleted");
  return ok();
});
