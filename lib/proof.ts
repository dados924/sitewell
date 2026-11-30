import "server-only";
import { hmac, safeEqual } from "@/lib/crypto";

/** Proof-of-Fix seal: an HMAC over both audit ids and scores, signed by the server. */
export const sealProof = (beforeId: string, afterId: string, before: number, after: number) =>
  hmac(`proof:v1:${beforeId}:${afterId}:${before}:${after}`).slice(0, 32);

export const checkSeal = (seal: string, beforeId: string, afterId: string, before: number, after: number) =>
  safeEqual(seal, sealProof(beforeId, afterId, before, after));
