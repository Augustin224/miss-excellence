import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

export function generateVoteCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashVoteCode(code: string) {
  return createHash("sha256").update(`${code}:${env.otpSecret}`).digest("hex");
}

export function voteCodeMatches(code: string, hash: string) {
  const a = Buffer.from(hashVoteCode(code));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}
