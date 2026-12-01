import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db, id, type Player } from "./store";

const COOKIE = "sid";

export async function currentPlayer(): Promise<Player | null> {
  const sid = (await cookies()).get(COOKIE)?.value;
  if (!sid) return null;
  const pid = db.bySession.get(sid);
  return pid ? db.players.get(pid) ?? null : null;
}

export async function startSession(p: Player): Promise<void> {
  const sid = id("sid") + id("x");
  db.bySession.set(sid, p.id);
  (await cookies()).set(COOKIE, sid, { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const sid = jar.get(COOKIE)?.value;
  if (sid) db.bySession.delete(sid);
  jar.delete(COOKIE);
}

export function fail(code: string, message: string, status = 400) {
  return NextResponse.json({ ok: false, code, message }, { status });
}

export function ok<T extends object>(data: T) {
  return NextResponse.json({ ok: true, ...data });
}

export async function requirePlayer(): Promise<Player | NextResponse> {
  const p = await currentPlayer();
  if (!p) return fail("NO_SESSION", "Log in first.", 401);
  if (!p.phoneVerified) return fail("PHONE_UNVERIFIED", "Verify your phone first.", 403);
  return p;
}
