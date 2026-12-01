import { BONUS, onBreak, setLimit, type Limits } from "@/lib/store";
import { fail, ok, requirePlayer } from "@/lib/session";
import { NextResponse } from "next/server";

const BREAKS: Record<string, number | "forever"> = {
  "24h": 24 * 3600_000,
  "7d": 7 * 24 * 3600_000,
  "30d": 30 * 24 * 3600_000,
  "6m": 182 * 24 * 3600_000,
  close: "forever",
};

export async function POST(req: Request) {
  const p = await requirePlayer();
  if (p instanceof NextResponse) return p;
  const body = await req.json().catch(() => ({}));
  const op = String(body.op ?? "");

  if (op === "limits") {
    const results: Record<string, "now" | "pending"> = {};
    const fields: (keyof Limits)[] = ["depositMonthly", "lossDaily", "sessionMinutes", "reminderMinutes"];
    for (const f of fields) {
      if (!(f in body)) continue;
      const raw = body[f];
      const value = raw === null || raw === "" ? null : Math.round(Number(raw));
      if (value !== null && (!Number.isFinite(value) || value <= 0)) return fail("BAD_LIMIT", `Invalid ${f}.`);
      if (f === "reminderMinutes" && value === null) return fail("BAD_LIMIT", "The reminder can't be turned off.");
      if (value === p.limits[f]) continue;
      results[f] = setLimit(p, f, value);
    }
    return ok({ results });
  }

  if (op === "break") {
    const choice = BREAKS[String(body.length)];
    if (!choice) return fail("BAD_BREAK", "Pick a length.");
    if (choice === "forever") p.closed = true;
    else p.breakUntil = Math.max(p.breakUntil ?? 0, Date.now() + choice);
    p.bonusArmed = false;
    return ok({ breakUntil: p.breakUntil, closed: p.closed });
  }

  if (op === "bonus") {
    if (onBreak(p)) return fail("ON_BREAK", "Promotions are off during a break.", 403);
    if (p.txs.some((t) => t.kind === "bonus")) return fail("USED", "You already used the welcome bonus.");
    p.bonusArmed = body.on !== false;
    return ok({ bonusArmed: p.bonusArmed, terms: BONUS });
  }

  return fail("BAD_OP", "Unknown operation.");
}
