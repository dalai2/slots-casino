"use client";
// Operator frame around the provider's window: balance, session clock, net
// result, the periodic reminder and the way out. The provider never draws
// any of this.
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api, mxn, signed, useMe } from "@/lib/client";

type Launch = { url: string; demo: boolean; startedAt?: number };

const ERRORS: Record<string, { title: string; body: string; action: [string, string] }> = {
  GAME_UNAVAILABLE: { title: "This game isn't available right now", body: "The provider has it in maintenance. Your balance wasn't touched.", action: ["/lobby", "See other games"] },
  SESSION_EXPIRED: { title: "Your game session expired", body: "If a spin was left halfway, it was cancelled and the bet returned to your balance.", action: ["", "Reopen the game"] },
  INSUFFICIENT: { title: "Not enough balance", body: "Lower the bet per spin or deposit.", action: ["/deposit", "Deposit"] },
  INSUFFICIENT_FUNDS: { title: "Not enough balance for this bet", body: "Lower the bet per spin or deposit.", action: ["/deposit", "Deposit"] },
  LOSS_LIMIT: { title: "You reached today's loss limit", body: "You set it. You can play again tomorrow at 00:00. It can't be skipped.", action: ["/account/history", "See today's play"] },
  SESSION_LIMIT: { title: "You reached your session length", body: "Your limit closed this session. Take a break before the next one.", action: ["/lobby", "Back to lobby"] },
  ON_BREAK: { title: "You're on a break", body: "Games and deposits are off until it ends. You can still withdraw.", action: ["/wallet", "Wallet"] },
  NO_SESSION: { title: "Log in to play", body: "Real-money play needs an account. Demo play doesn't.", action: ["/login", "Log in"] },
  PHONE_UNVERIFIED: { title: "Verify your phone first", body: "It takes a minute.", action: ["/verify", "Verify"] },
  ROLLED_BACK: { title: "That spin was cancelled", body: "Something failed between the provider and us, so the bet was returned.", action: ["", "Keep playing"] },
  BONUS_MAX_BET: { title: "Bet too high for your bonus", body: "While a bonus is active the most you can bet per spin is $50.", action: ["", "Keep playing"] },
};

function clock(ms: number) {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

function Play() {
  const { id } = useParams<{ id: string }>();
  const mode = useSearchParams().get("mode") === "demo" ? "demo" : "real";
  const router = useRouter();
  const { me, refresh } = useMe(5000);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [paused, setPaused] = useState(false);
  const [nextReminder, setNextReminder] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setError(null);
    api<Launch>("/api/games/launch", { gameId: id, mode }).then((r) => {
      if (!live) return;
      if (r.ok) setLaunch(r);
      else setError(r.code);
    });
    return () => { live = false; };
  }, [id, mode, attempt]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const onMessage = useCallback(
    (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data as { type?: string; code?: string };
      if (d.type === "balance") refresh();
      if (d.type === "error" && d.code) { refresh(); setError(d.code); }
    },
    [refresh],
  );
  useEffect(() => {
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onMessage]);

  const startedAt = launch?.startedAt;
  const reminderMs = (me?.limits.reminderMinutes ?? 60) * 60_000;
  useEffect(() => {
    if (startedAt && nextReminder === null) setNextReminder(startedAt + reminderMs);
  }, [startedAt, reminderMs, nextReminder]);
  useEffect(() => {
    if (nextReminder !== null && now >= nextReminder && !paused) {
      setPaused(true);
      setNextReminder(nextReminder + reminderMs);
    }
  }, [now, nextReminder, paused, reminderMs]);

  const session = me?.sessions.find((s) => s.startedAt === startedAt);
  const net = session ? session.won - session.wagered : 0;
  const lossLeft = me && me.limits.lossDaily !== null ? Math.max(0, me.limits.lossDaily - me.lossToday) : null;
  const err = error ? ERRORS[error] ?? { title: "Something went wrong", body: `Code ${error}. Your balance is safe.`, action: ["/lobby", "Back to lobby"] as [string, string] } : null;

  return (
    <main className="app" style={{ background: "var(--bg-deep)", height: "100dvh" }}>
      <header className="top" style={{ padding: "8px 12px", gap: 8, minHeight: 60 }}>
        <Link className="btn2" href="/lobby" aria-label="Leave game" style={{ minHeight: 44, minWidth: 44, padding: 0, border: 0, background: "var(--surface)" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <div className="stack" style={{ gap: 0, alignItems: "center" }}>
          <span className="lbl" style={{ fontSize: 12 }}>{launch?.demo ? "Demo" : "Balance"}</span>
          <strong className="big" style={{ fontWeight: 600 }}>{launch?.demo ? "Play money" : me ? mxn(me.balance + me.bonus) : "…"}</strong>
        </div>
        <div className="stack" style={{ gap: 0, alignItems: "center" }}>
          <span className="lbl" style={{ fontSize: 12 }}>Session</span>
          <strong className="big" style={{ fontWeight: 600 }}>{startedAt ? clock(now - startedAt) : "00:00:00"}</strong>
        </div>
        <button className="btn2" type="button" onClick={() => setPaused(true)} style={{ minHeight: 44, border: 0, background: "var(--surface)", fontSize: 14 }} disabled={!launch || launch.demo}>
          Pause
        </button>
      </header>

      <div className="grow" style={{ position: "relative", display: "flex" }}>
        {launch && !err ? (
          <iframe src={launch.url} title="Game window from the provider" style={{ border: 0, width: "100%", flex: 1, visibility: paused ? "hidden" : "visible" }} />
        ) : null}
        {err ? (
          <div className="body" style={{ justifyContent: "center" }}>
            <div className="card" role="alert" style={error === "LOSS_LIMIT" ? { border: "1px solid var(--danger)" } : undefined}>
              <strong style={{ fontWeight: 600 }}>{err.title}</strong>
              <span className="note">{err.body}</span>
              {err.action[0] ? (
                <Link className="btn2" href={err.action[0]} style={{ minHeight: 44 }}>{err.action[1]}</Link>
              ) : (
                <button className="btn2" type="button" style={{ minHeight: 44 }} onClick={() => { setAttempt(attempt + 1); setLaunch(null); setNextReminder(null); }}>
                  {err.action[1]}
                </button>
              )}
            </div>
          </div>
        ) : null}
        {!launch && !err ? <div className="body"><span className="lbl">Opening the game…</span></div> : null}
      </div>

      {launch && !launch.demo ? (
        <footer style={{ background: "var(--bg)", borderTop: "1px solid var(--line)", padding: "10px 16px" }}>
          <div className="row">
            <div className="stack" style={{ gap: 0 }}><span className="lbl" style={{ fontSize: 12 }}>Net this session</span><strong className={net < 0 ? "loss" : net > 0 ? "gain" : undefined}>{signed(net)}</strong></div>
            <div className="stack" style={{ gap: 0, alignItems: "flex-end" }}><span className="lbl" style={{ fontSize: 12 }}>Loss limit today</span><strong>{lossLeft === null ? <Link href="/account/limits">Set one</Link> : `${mxn(lossLeft)} left`}</strong></div>
          </div>
        </footer>
      ) : null}
      <div className="row" style={{ padding: "6px 16px 10px", background: "var(--bg)" }}>
        <span className="lbl" style={{ fontSize: 12 }}>Play responsibly · 18+</span>
        <Link href="/account/limits" style={{ fontSize: 12 }}>Limits</Link>
      </div>

      {paused && session ? (
        <div className="sheet-wrap">
          <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="rc-t">
            <span className="lbl">Reminder every {me?.limits.reminderMinutes} minutes · change it in Limits</span>
            <h2 id="rc-t" style={{ fontSize: 24 }}>You&apos;ve been playing for {Math.round((now - (startedAt ?? now)) / 60000)} minutes</h2>
            <div className="stack" style={{ gap: 0 }}>
              <div className="list-row"><span className="lbl">Wagered this session</span><span>{mxn(session.wagered)}</span></div>
              <div className="list-row"><span className="lbl">Won this session</span><span>{mxn(session.won)}</span></div>
              <div className="list-row" style={{ borderBottom: 0 }}><strong>Net result</strong><strong className={net < 0 ? "loss" : undefined}>{signed(net)}</strong></div>
            </div>
            {net < 0 ? <p className="note">If you&apos;re trying to win back losses, this is a good moment to stop.</p> : null}
            <button className="btn2" type="button" onClick={() => setPaused(false)}>Keep playing</button>
            <button className="btn" type="button" onClick={() => router.push("/lobby")}>End session</button>
            <div className="row">
              <Link href="/account/history" style={{ fontSize: 14, minHeight: 44, display: "flex", alignItems: "center" }}>See history</Link>
              <Link href="/account/break" style={{ fontSize: 14, minHeight: 44, display: "flex", alignItems: "center" }}>Take a break</Link>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

export default function Page() {
  return <Suspense><Play /></Suspense>;
}
