import "server-only";
import { cookies, headers } from "next/headers";
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { env } from "@/lib/env";
import { asService } from "@/lib/db";
import { sign, verify } from "@/lib/crypto";
import { UserError } from "@/lib/http";

const CH = "sw_wa";

async function rp() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || new URL(env.siteUrl).host;
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return { rpID: host.split(":")[0], origin: `${proto}://${host}` };
}
async function saveChallenge(challenge: string, uid?: string) {
  (await cookies()).set(CH, await sign({ challenge, uid }, "5m"), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/api/auth/passkey", maxAge: 300 });
}
async function takeChallenge() {
  const c = await cookies();
  const v = await verify<{ challenge: string; uid?: string }>(c.get(CH)?.value);
  c.delete({ name: CH, path: "/api/auth/passkey" });
  return v;
}

export async function registrationOptions(userId: string, email: string) {
  const { rpID } = await rp();
  const existing = await asService((q) => q.q<{ id: string; transports: string[] }>("select id, transports from passkeys where user_id = $1", [userId]));
  const opts = await generateRegistrationOptions({
    rpName: env.appName, rpID, userName: email, userDisplayName: email,
    userID: new TextEncoder().encode(userId),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({ id: c.id, transports: c.transports as any })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
  await saveChallenge(opts.challenge, userId);
  return opts;
}

export async function verifyRegistration(userId: string, response: any) {
  const { rpID, origin } = await rp();
  const ch = await takeChallenge();
  if (!ch || ch.uid !== userId) throw new UserError("Challenge expired. Try again.");
  const v = await verifyRegistrationResponse({ response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID });
  if (!v.verified) throw new UserError("Passkey could not be verified.");
  const { credential, passkeyProviderMetadata } = v.registrationInfo;
  await asService((q) => q.q(
    "insert into passkeys(id, user_id, public_key, counter, transports, label) values ($1,$2,$3,$4,$5,$6)",
    [credential.id, userId, Buffer.from(credential.publicKey), credential.counter, credential.transports ?? [], (passkeyProviderMetadata as any)?.name ?? "Passkey"],
  ));
}

export async function authenticationOptions() {
  const { rpID } = await rp();
  const opts = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  await saveChallenge(opts.challenge);
  return opts;
}

/** Returns the user whose passkey signed the challenge. */
export async function verifyAuthentication(response: any): Promise<{ userId: string; email: string }> {
  const { rpID, origin } = await rp();
  const ch = await takeChallenge();
  if (!ch) throw new UserError("Challenge expired. Try again.");
  const cred = await asService((q) => q.one<{ id: string; user_id: string; public_key: Buffer | Uint8Array; counter: string; transports: string[]; email: string }>(
    "select p.*, u.email from passkeys p join auth.users u on u.id = p.user_id where p.id = $1", [response?.id],
  ));
  if (!cred) throw new UserError("This passkey isn't registered here.");
  const v = await verifyAuthenticationResponse({
    response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID,
    credential: { id: cred.id, publicKey: new Uint8Array(cred.public_key), counter: Number(cred.counter), transports: cred.transports as any },
  });
  if (!v.verified) throw new UserError("Passkey could not be verified.");
  await asService((q) => q.q("update passkeys set counter = $1, last_used_at = now() where id = $2", [v.authenticationInfo.newCounter, cred.id]));
  return { userId: cred.user_id, email: cred.email };
}
