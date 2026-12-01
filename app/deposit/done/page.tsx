"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { mxn, useMe } from "@/lib/client";

function Done() {
  const q = useSearchParams();
  const { me } = useMe();
  const method = q.get("method") ?? "";
  const amount = Number(q.get("mxn") ?? 0);
  const usdt = q.get("usdt");
  const hash = q.get("hash");
  const left = me && me.limits.depositMonthly !== null ? me.limits.depositMonthly - me.depositedThisMonth : null;

  return (
    <main className="app" style={{ padding: "32px 20px", gap: 20 }}>
      <div className="grow stack" style={{ gap: 16, justifyContent: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--ok-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e6f4ec" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
        </div>
        <h1 style={{ fontSize: 28 }}>Deposit credited</h1>
        <p className="note">Your balance is ready to play.</p>
        <div className="card">
          {usdt ? <div className="row note"><span className="lbl">Received</span><span>{Number(usdt).toFixed(2)} USDT (TRC-20)</span></div> : null}
          <div className="row note"><span className="lbl">Credited</span><span>{mxn(amount)} MXN</span></div>
          <div className="row note"><span className="lbl">Method</span><span>{method}</span></div>
          {hash ? <div className="row note"><span className="lbl">Transaction</span><span className="mono">{hash.slice(0, 10)}…{hash.slice(-6)}</span></div> : null}
          {q.get("ref") ? <div className="row note"><span className="lbl">Reference</span><span className="mono">{q.get("ref")}</span></div> : null}
          <div className="row note"><span className="lbl">New balance</span><span>{me ? mxn(me.balance + me.bonus) : "…"}</span></div>
          {left !== null ? <div className="row note"><span className="lbl">Monthly limit left</span><span>{mxn(left)}</span></div> : null}
        </div>
        {me && me.limits.lossDaily === null ? (
          <div className="card quiet">
            <span className="note">Before you play: want to set how much you can lose today?</span>
            <Link href="/account/limits" style={{ fontSize: 14 }}>Set a loss limit</Link>
          </div>
        ) : null}
      </div>
      <Link className="btn" href="/lobby">Go to lobby</Link>
      <Link className="btn2" href="/wallet">View wallet</Link>
    </main>
  );
}

export default function Page() {
  return <Suspense><Done /></Suspense>;
}
