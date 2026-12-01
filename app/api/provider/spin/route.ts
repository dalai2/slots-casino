// Provider side of a spin. Draws the outcome, then calls the operator's
// wallet over HTTP with a signed body: debit the bet, credit the win, and
// roll the bet back if the credit can't be delivered.
import { NextResponse } from "next/server";
import { game } from "@/lib/games";
import { sign, spin } from "@/lib/provider";
import { id } from "@/lib/store";

async function wallet(origin: string, payload: object) {
  const body = JSON.stringify(payload);
  const res = await fetch(`${origin}/api/wallet/callback`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-signature": sign(body) },
    body,
    cache: "no-store",
  });
  return (await res.json()) as { ok: boolean; balance: number; code?: string };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const g = game(String(body.game ?? ""));
  const bet = Math.round(Number(body.bet ?? 0));
  if (!g) return NextResponse.json({ ok: false, code: "NO_GAME" }, { status: 404 });
  if (bet < g.minBet || bet > g.maxBet) return NextResponse.json({ ok: false, code: "BAD_BET" }, { status: 400 });

  const outcome = spin();
  const win = bet * outcome.multiplier;

  if (body.mode === "demo") {
    return NextResponse.json({ ok: true, ...outcome, win, demo: true });
  }

  const origin = new URL(req.url).origin;
  const roundId = id("rd");
  const token = String(body.token ?? "");

  const debit = await wallet(origin, { action: "debit", token, txId: id("dt"), roundId, amount: bet });
  if (!debit.ok) return NextResponse.json({ ok: false, code: debit.code, balance: debit.balance });

  const credit = await wallet(origin, { action: "credit", token, txId: id("ct"), roundId, amount: win });
  if (!credit.ok) {
    const rb = await wallet(origin, { action: "rollback", token, txId: id("rb"), roundId, amount: bet });
    return NextResponse.json({ ok: false, code: "ROLLED_BACK", balance: rb.balance });
  }
  return NextResponse.json({ ok: true, ...outcome, win, roundId, balance: credit.balance });
}
