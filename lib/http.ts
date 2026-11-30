import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getMember } from "@/lib/auth/session";
import { log } from "@/lib/log";

/** An error whose message is safe and useful to show the member. Anything else is logged, not shown. */
export class UserError extends Error {}

export const ok = (data: unknown = { ok: true }, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (status: number, error: string, extra?: Record<string, unknown>) => NextResponse.json({ error, ...extra }, { status });

/** Parse a JSON body against a schema; returns a 400 response on bad input. */
export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | NextResponse> {
  try {
    const r = schema.safeParse(await req.json());
    return r.success ? r.data : fail(400, r.error.issues[0]?.message ?? "Check the form and try again.");
  } catch {
    return fail(400, "Expected JSON.");
  }
}
export const isRes = (x: unknown): x is NextResponse => x instanceof NextResponse;

/** Wraps a member-only route: 401 when signed out, logs unexpected errors without leaking them. */
export function member<C = unknown>(fn: (req: Request, m: NonNullable<Awaited<ReturnType<typeof getMember>>>, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    const m = await getMember();
    if (!m) return fail(401, "Sign in to continue.");
    try {
      return await fn(req, m, ctx);
    } catch (e) {
      if (e instanceof UserError) return fail(400, e.message);
      log.error("route.error", e, { path: new URL(req.url).pathname });
      return fail(500, "Something went wrong. Try again.");
    }
  };
}

/** Same-origin check for state-changing public endpoints (CSRF defense in depth). */
export function sameOrigin(req: Request) {
  const o = req.headers.get("origin");
  if (!o) return true;
  // Compare hosts, not full origins: behind a TLS-terminating proxy (Render,
  // Cloudflare) req.url can carry http:// or an internal host while the
  // browser's Origin stays the public https:// one.
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host;
  try {
    return new URL(o).host === host || o === process.env.NEXT_PUBLIC_SITE_URL;
  } catch {
    return false;
  }
}
