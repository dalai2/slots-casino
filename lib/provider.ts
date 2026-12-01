// The toy "provider": a 3-reel, 1-line slot. It owns the RNG and the
// paytable, and never touches the player's balance directly: every bet and
// win goes to the operator through the signed seamless-wallet callback,
// exactly as a real aggregator would call it.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const SYMBOLS = ["cherry", "lemon", "bell", "star", "seven"] as const;
export type Sym = (typeof SYMBOLS)[number];

// Reel strip weights (same for all reels) and payouts for three of a kind.
const WEIGHTS: Record<Sym, number> = { cherry: 10, lemon: 8, bell: 5, star: 3, seven: 1 };
const PAY3: Record<Sym, number> = { cherry: 5, lemon: 8, bell: 20, star: 60, seven: 500 };
const PAY_TWO_CHERRIES = 3; // first two reels cherry, third anything else
// With these numbers theoreticalRtp() is about 95.6 %.

const TOTAL = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);

function spinReel(): Sym {
  let r = randomInt(TOTAL);
  for (const s of SYMBOLS) {
    if (r < WEIGHTS[s]) return s;
    r -= WEIGHTS[s];
  }
  return "cherry";
}

export function spin(): { reels: Sym[]; multiplier: number } {
  const reels = [spinReel(), spinReel(), spinReel()];
  let multiplier = 0;
  if (reels[0] === reels[1] && reels[1] === reels[2]) multiplier = PAY3[reels[0]];
  else if (reels[0] === "cherry" && reels[1] === "cherry") multiplier = PAY_TWO_CHERRIES;
  return { reels, multiplier };
}

/** Theoretical return to player, computed exactly from the paytable. */
export function theoreticalRtp(): number {
  let rtp = 0;
  for (const s of SYMBOLS) rtp += (WEIGHTS[s] / TOTAL) ** 3 * PAY3[s];
  const pc = WEIGHTS.cherry / TOTAL;
  rtp += pc * pc * (1 - pc) * PAY_TWO_CHERRIES;
  return rtp;
}

// ---- callback signing ------------------------------------------------------
// Real aggregators sign callbacks with a shared secret. The secret here is
// generated per process; it is a mockup, not a credential.
const g = globalThis as unknown as { __providerSecret?: string };
const SECRET = (g.__providerSecret ??= createHmac("sha256", String(Math.random())).digest("hex"));

export function sign(body: string): string {
  return createHmac("sha256", SECRET).update(body).digest("hex");
}

export function verify(body: string, signature: string | null): boolean {
  if (!signature) return false;
  const want = Buffer.from(sign(body), "hex");
  const got = Buffer.from(signature, "hex");
  return want.length === got.length && timingSafeEqual(want, got);
}
