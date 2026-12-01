// Operator side: the browser asks to play, the server checks the player and
// returns a launch URL for the provider's window. Real money needs a
// verified phone, no active break and an open game; demo needs nothing.
import { game } from "@/lib/games";
import { LAUNCH_TTL_MS, db, id, lossToday, onBreak } from "@/lib/store";
import { currentPlayer, fail, ok } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const g = game(String(body.gameId ?? ""));
  if (!g) return fail("NO_GAME", "Unknown game.", 404);
  if (!g.available) return fail("GAME_UNAVAILABLE", "The provider has this game in maintenance. Your balance wasn't touched.", 503);

  if (body.mode === "demo") {
    return ok({ url: `/provider/play?game=${g.id}&mode=demo`, demo: true });
  }

  const p = await currentPlayer();
  if (!p) return fail("NO_SESSION", "Log in to play for real money.", 401);
  if (!p.phoneVerified) return fail("PHONE_UNVERIFIED", "Verify your phone first.", 403);
  if (onBreak(p)) return fail("ON_BREAK", "You're on a break. Games are off until it ends.", 403);
  if (p.limits.lossDaily !== null && lossToday(p) >= p.limits.lossDaily) {
    return fail("LOSS_LIMIT", "You reached today's loss limit. You can play again tomorrow at 00:00.", 403);
  }
  if (p.balance + p.bonus < g.minBet) return fail("INSUFFICIENT", "Not enough balance for the minimum bet. Deposit first.", 402);

  const now = Date.now();
  const session = { token: id("gs") + id("t"), gameId: g.id, startedAt: now, expiresAt: now + LAUNCH_TTL_MS, wagered: 0, won: 0 };
  p.sessions.push(session);
  db.byToken.set(session.token, { playerId: p.id, session });
  return ok({ url: `/provider/play?game=${g.id}&mode=real&token=${session.token}`, demo: false, startedAt: now });
}
