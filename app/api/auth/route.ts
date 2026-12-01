// Sign-up asks only for a phone, a password and a date of birth; the phone is
// confirmed with an SMS code. ID checks wait for the first withdrawal.
// There is no SMS provider: the code is returned in `devCode` so the mockup
// can show it. A real deployment must never send it to the browser.
import { checkPassword, createPlayer, db, newOtp } from "@/lib/store";
import { currentPlayer, endSession, fail, ok, startSession } from "@/lib/session";

const PHONE = /^\+52\d{10}$/;

function age(dob: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
  if (!m) return null;
  const born = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - born.getFullYear();
  if (now < new Date(now.getFullYear(), born.getMonth(), born.getDate())) a--;
  return a;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const op = String(body.op ?? "");

  if (op === "signup") {
    const phone = "+52" + String(body.phone ?? "").replace(/\D/g, "");
    const password = String(body.password ?? "");
    const dob = String(body.dob ?? "");
    if (!PHONE.test(phone)) return fail("BAD_PHONE", "Enter a 10-digit Mexican mobile number.");
    if (password.length < 10) return fail("WEAK_PASSWORD", "Use at least 10 characters.");
    const a = age(dob);
    if (a === null) return fail("BAD_DOB", "Use DD/MM/YYYY.");
    if (a < 18) return fail("UNDERAGE", "You must be 18 or older.");
    if (!body.terms) return fail("TERMS", "Accept the terms to continue.");
    if (db.byPhone.has(phone)) return fail("PHONE_TAKEN", "That number already has an account. Log in instead.");
    const p = createPlayer(phone, password, dob, Boolean(body.promos));
    await startSession(p);
    return ok({ devCode: p.otp!.code });
  }

  if (op === "verify") {
    const p = await currentPlayer();
    if (!p || !p.otp) return fail("NO_CODE", "Ask for a new code.");
    if (Date.now() > p.otp.expiresAt) return fail("EXPIRED", "The code expired. Ask for a new one.");
    if (String(body.code ?? "") !== p.otp.code) {
      p.otp.attempts++;
      if (p.otp.attempts >= 3) {
        p.otp = newOtp();
        return fail("TOO_MANY", "Too many attempts. We sent a new code.", 429);
      }
      return fail("WRONG_CODE", `That code didn't match. ${3 - p.otp.attempts} attempts left.`);
    }
    p.otp = null;
    p.phoneVerified = true;
    return ok({});
  }

  if (op === "resend") {
    const p = await currentPlayer();
    if (!p) return fail("NO_SESSION", "Start again.", 401);
    p.otp = newOtp();
    return ok({ devCode: p.otp.code });
  }

  if (op === "login") {
    const phone = "+52" + String(body.phone ?? "").replace(/\D/g, "").replace(/^52(?=\d{10}$)/, "");
    const pid = db.byPhone.get(phone);
    const p = pid ? db.players.get(pid) : undefined;
    if (!p || !checkPassword(String(body.password ?? ""), p.passwordHash)) {
      return fail("BAD_LOGIN", "Wrong number or password.", 401);
    }
    if (p.closed) return fail("CLOSED", "This account is closed.", 403);
    await startSession(p);
    return ok({ phoneVerified: p.phoneVerified, devCode: p.phoneVerified ? undefined : (p.otp = newOtp()).code });
  }

  if (op === "logout") {
    await endSession();
    return ok({});
  }

  return fail("BAD_OP", "Unknown operation.");
}
