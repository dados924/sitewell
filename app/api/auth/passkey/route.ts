import { z } from "zod";
import { isDemo, env } from "@/lib/env";
import { body, fail, isRes, ok, sameOrigin, UserError } from "@/lib/http";
import { authenticationOptions, registrationOptions, verifyAuthentication, verifyRegistration } from "@/lib/auth/passkeys";
import { getMember, startLocalSession } from "@/lib/auth/session";
import { adminClient, serverClient } from "@/lib/auth/supabase";
import { clientId, limit } from "@/lib/rate-limit";

const Schema = z.object({ step: z.enum(["login-options", "login", "register-options", "register"]), response: z.any().optional() });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Blocked.");
  const b = await body(req, Schema);
  if (isRes(b)) return b;
  if (!(await limit(`pk:${await clientId()}`, 30, 900)).ok) return fail(429, "Too many attempts. Wait a few minutes.");
  try {
    if (b.step === "login-options") return ok(await authenticationOptions());
    if (b.step === "login") {
      const u = await verifyAuthentication(b.response);
      if (isDemo) await startLocalSession(u.userId, u.email);
      else {
        // Mint a Supabase session for the verified passkey holder.
        const link = await adminClient().auth.admin.generateLink({ type: "magiclink", email: u.email });
        const hashed = link.data?.properties?.hashed_token;
        if (!hashed || !env.supabaseService) throw new UserError("Passkey sign-in isn't configured on this server.");
        const { error } = await (await serverClient()).auth.verifyOtp({ type: "magiclink", token_hash: hashed });
        if (error) throw new UserError("Couldn't start your session. Try your email code.");
      }
      return ok({ next: "/app" });
    }
    const m = await getMember();
    if (!m) return fail(401, "Sign in first, then add a passkey.");
    if (b.step === "register-options") return ok(await registrationOptions(m.userId, m.email));
    await verifyRegistration(m.userId, b.response);
    return ok({ added: true });
  } catch (e) {
    return fail(400, e instanceof UserError ? e.message : "Passkey didn't work. Try again or use an email code.");
  }
}
