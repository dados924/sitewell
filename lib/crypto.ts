import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { secret } from "@/lib/env";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hmac = (s: string, key = secret()) => createHmac("sha256", key).update(s).digest("hex");
export const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const sixDigits = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const token = (bytes = 16) => randomBytes(bytes).toString("base64url");

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const inviteCode = () => "SW-" + Array.from({ length: 6 }, () => ALPH[randomInt(0, ALPH.length)]).join("");

const key = () => new TextEncoder().encode(secret());
export async function sign(payload: Record<string, unknown>, ttl: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(ttl).sign(key());
}
export async function verify<T = Record<string, unknown>>(jwt?: string): Promise<T | null> {
  if (!jwt) return null;
  try { return (await jwtVerify(jwt, key())).payload as T; } catch { return null; }
}

/** Visitor identity for rate limits and analytics: salted, rotates daily, never stored raw. */
export function visitorHash(ip: string, ua: string, scope = "rl") {
  const day = new Date().toISOString().slice(0, 10);
  return hmac(`${scope}:${day}:${ip}:${ua}`).slice(0, 24);
}
