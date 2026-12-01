// Seamless wallet: the endpoint the provider calls on every bet (debit),
// win (credit) and cancellation (rollback). The balance lives here, with the
// operator. Callbacks are signed and idempotent by transaction id, so a
// retried call never charges or pays twice.
import { NextResponse } from "next/server";
import { verify } from "@/lib/provider";
import { BONUS, addTx, db, lossToday, onBreak } from "@/lib/store";

type Reply = { ok: boolean; balance: number; code?: string };

function reply(r: Reply, status = 200) {
  return NextResponse.json(r, { status });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verify(raw, req.headers.get("x-signature"))) {
    return reply({ ok: false, balance: 0, code: "BAD_SIGNATURE" }, 401);
  }
  const body = JSON.parse(raw) as {
    action: "debit" | "credit" | "rollback";
    token: string;
    txId: string;
    roundId: string;
    amount: number;
    refTxId?: string;
  };

  const seen = db.seenProviderTx.get(body.txId);
  if (seen) return reply(seen);

  const entry = db.byToken.get(body.token);
  if (!entry) return reply({ ok: false, balance: 0, code: "SESSION_EXPIRED" });
  const p = db.players.get(entry.playerId)!;
  const s = entry.session;
  const total = () => p.balance + p.bonus;
  const remember = (r: Reply) => (db.seenProviderTx.set(body.txId, r), reply(r));

  if (body.action === "debit") {
    if (Date.now() > s.expiresAt) return remember({ ok: false, balance: total(), code: "SESSION_EXPIRED" });
    if (onBreak(p)) return remember({ ok: false, balance: total(), code: "ON_BREAK" });
    const lim = p.limits;
    if (lim.sessionMinutes !== null && Date.now() - s.startedAt > lim.sessionMinutes * 60_000) {
      return remember({ ok: false, balance: total(), code: "SESSION_LIMIT" });
    }
    if (lim.lossDaily !== null && lossToday(p) + body.amount > lim.lossDaily) {
      return remember({ ok: false, balance: total(), code: "LOSS_LIMIT" });
    }
    if (p.bonus > 0 && body.amount > BONUS.maxBet) {
      return remember({ ok: false, balance: total(), code: "BONUS_MAX_BET" });
    }
    if (body.amount > total()) return remember({ ok: false, balance: total(), code: "INSUFFICIENT_FUNDS" });
    // Real money goes first; bonus money covers the rest.
    const fromCash = Math.min(p.balance, body.amount);
    p.balance -= fromCash;
    p.bonus -= body.amount - fromCash;
    if (p.bonusWagerLeft > 0) {
      p.bonusWagerLeft = Math.max(0, p.bonusWagerLeft - body.amount);
      if (p.bonusWagerLeft === 0 && p.bonus > 0) {
        p.balance += p.bonus; // requirement met: bonus becomes withdrawable
        p.bonus = 0;
      }
    }
    s.wagered += body.amount;
    addTx(p, { kind: "bet", amount: -body.amount, note: "Spin", gameId: s.gameId, roundId: body.roundId });
    return remember({ ok: true, balance: total() });
  }

  if (body.action === "credit") {
    // A win is paid even if the session expired after the bet was taken.
    if (p.bonus > 0 && p.bonusWagerLeft > 0) p.bonus += body.amount;
    else p.balance += body.amount;
    s.won += body.amount;
    if (body.amount > 0) addTx(p, { kind: "win", amount: body.amount, note: "Win", gameId: s.gameId, roundId: body.roundId });
    return remember({ ok: true, balance: total() });
  }

  if (body.action === "rollback") {
    const bet = p.txs.find((t) => t.kind === "bet" && t.roundId === body.roundId);
    if (bet) {
      p.balance += -bet.amount;
      s.wagered -= -bet.amount;
      addTx(p, { kind: "rollback", amount: -bet.amount, note: "Spin cancelled", gameId: s.gameId, roundId: body.roundId });
    }
    return remember({ ok: true, balance: total() });
  }

  return reply({ ok: false, balance: total(), code: "BAD_ACTION" }, 400);
}
