// Deposits and withdrawals. Every rail is simulated: SPEI and card credit at
// once, USDT credits when the mockup's "I've sent it" button is pressed.
import {
  BONUS,
  MIN_DEPOSIT,
  USDT_CONFIRMATIONS,
  USDT_RATE_CENTS,
  addTx,
  applyPendingLimits,
  depositedThisMonth,
  id,
  onBreak,
  type Player,
} from "@/lib/store";
import { fail, ok, requirePlayer } from "@/lib/session";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

const CLABE = /^\d{18}$/;
const TRON = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

function credit(p: Player, amount: number, note: string) {
  addTx(p, { kind: "deposit", amount, note });
  p.balance += amount;
  if (p.bonusArmed) {
    const bonus = Math.min(Math.round((amount * BONUS.pct) / 100), BONUS.cap);
    p.bonus += bonus;
    p.bonusWagerLeft += bonus * BONUS.wagerX;
    p.bonusArmed = false;
    addTx(p, { kind: "bonus", amount: bonus, note: "Welcome bonus" });
  }
}

function checkDeposit(p: Player, amount: number): NextResponse | null {
  applyPendingLimits(p);
  if (onBreak(p)) return fail("ON_BREAK", "You're on a break. Deposits are off until it ends.", 403);
  if (!Number.isInteger(amount) || amount < MIN_DEPOSIT) return fail("MIN", "The minimum deposit is $100.");
  const cap = p.limits.depositMonthly;
  if (cap !== null && depositedThisMonth(p) + amount > cap) {
    const left = Math.max(0, cap - depositedThisMonth(p));
    return fail("DEPOSIT_LIMIT", `That goes over your monthly limit. You have $${(left / 100).toFixed(2)} left.`);
  }
  return null;
}

export async function POST(req: Request) {
  const p = await requirePlayer();
  if (p instanceof NextResponse) return p;
  const body = await req.json().catch(() => ({}));
  const op = String(body.op ?? "");
  const amount = Math.round(Number(body.amount ?? 0));

  if (op === "deposit") {
    const method = body.method === "card" ? "Debit card" : "SPEI";
    const err = checkDeposit(p, amount);
    if (err) return err;
    credit(p, amount, `${method} deposit`);
    return ok({ ref: id("ref"), method, amount });
  }

  if (op === "usdt_intent") {
    const err = checkDeposit(p, amount);
    if (err) return err;
    const usdt = Math.ceil((amount / USDT_RATE_CENTS) * 100) / 100;
    const intent = {
      id: id("usdt"),
      address: p.usdtAddress,
      mxn: amount,
      usdt,
      rate: USDT_RATE_CENTS,
      expiresAt: Date.now() + 15 * 60_000,
      confirmations: 0,
      credited: false,
    };
    p.usdtIntents.push(intent);
    return ok({ intent });
  }

  if (op === "usdt_sent") {
    // Stands in for the chain watcher: the transfer "arrives" and confirms.
    const intent = p.usdtIntents.find((i) => i.id === body.intentId);
    if (!intent) return fail("NO_INTENT", "Start the deposit again.");
    if (intent.credited) return ok({ intent });
    const err = checkDeposit(p, intent.mxn);
    if (err) return err;
    intent.confirmations = USDT_CONFIRMATIONS;
    intent.credited = true;
    credit(p, intent.mxn, `USDT deposit · ${intent.usdt.toFixed(2)} USDT`);
    return ok({ intent, txHash: randomBytes(32).toString("hex") });
  }

  if (op === "withdraw") {
    const method: "spei" | "usdt" = body.method === "spei" ? "spei" : "usdt";
    const destination = String(body.destination ?? "").trim();
    if (method === "spei" && !CLABE.test(destination)) return fail("BAD_CLABE", "A CLABE has 18 digits.");
    if (method === "usdt" && !TRON.test(destination)) return fail("BAD_ADDRESS", "That isn't a TRON (TRC-20) address.");
    if (!Number.isInteger(amount) || amount <= 0) return fail("BAD_AMOUNT", "Enter an amount.");
    if (amount > p.balance) return fail("INSUFFICIENT", "That's more than your withdrawable balance.");
    if (p.kyc !== "approved" || !p.payoutDestinations.includes(destination)) {
      return fail("NEEDS_VERIFICATION", "Verify your identity and this destination first.", 409);
    }
    if (p.bonus > 0) {
      p.bonus = 0;
      p.bonusWagerLeft = 0;
    }
    p.balance -= amount;
    const w = {
      id: id("wd"),
      amount,
      method,
      destination,
      usdt: method === "usdt" ? Math.floor((amount / USDT_RATE_CENTS) * 100) / 100 : undefined,
      status: "review" as const,
      at: Date.now(),
    };
    p.withdrawals.unshift(w);
    addTx(p, { kind: "withdrawal", amount: -amount, note: method === "usdt" ? "USDT withdrawal" : "SPEI withdrawal" });
    return ok({ withdrawal: w });
  }

  if (op === "kyc") {
    // Mock review: any non-empty submission is approved at once.
    const destination = String(body.destination ?? "").trim();
    if (!body.idDoc || !body.selfie) return fail("MISSING", "Add your ID and selfie.");
    if (body.method === "spei" && !body.ownershipDoc) return fail("MISSING", "Add proof that the account is yours.");
    if (!destination) return fail("MISSING", "Missing destination.");
    p.kyc = "approved";
    if (!p.payoutDestinations.includes(destination)) p.payoutDestinations.push(destination);
    return ok({});
  }

  return fail("BAD_OP", "Unknown operation.");
}
