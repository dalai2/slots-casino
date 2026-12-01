"use client";
import Link from "next/link";
import { useState } from "react";
import { BottomNav, BrandBar, Loading, useGuard } from "@/components/ui";
import { api, mxn, useMe } from "@/lib/client";

// Mirrors BONUS in lib/store.ts; the terms are simulated.
const T = { pct: 100, cap: 1000_00, wagerX: 30, days: 7, maxBet: 50_00 };

export default function Promos() {
  const { me, refresh } = useMe();
  useGuard(me);
  const [error, setError] = useState("");
  if (!me) return <Loading />;
  const used = me.txs.some((t) => t.kind === "bonus");

  async function toggle(on: boolean) {
    const r = await api("/api/account", { op: "bonus", on });
    if (!r.ok) return setError(r.message);
    refresh();
  }

  return (
    <main className="app">
      <BrandBar me={me} />
      <div className="body">
        <h1 style={{ fontSize: 24 }}>Promotions</h1>
        <p className="note">None turns on by itself. Read the conditions first: an active bonus can&apos;t be withdrawn until they&apos;re met.</p>
        {me.onBreak ? (
          <div className="card quiet note">While you&apos;re on a break we don&apos;t show promotions.</div>
        ) : (
          <div className="card" style={{ gap: 10 }}>
            <span className="lbl">Welcome bonus (simulated terms)</span>
            <h2 style={{ fontSize: 20 }}>{T.pct}% of your next deposit, up to {mxn(T.cap)}</h2>
            <div className="stack" style={{ gap: 0 }}>
              <div className="list-row" style={{ padding: "6px 0" }}><span className="lbl">Wagering requirement</span><span>{T.wagerX} times the bonus</span></div>
              <div className="list-row" style={{ padding: "6px 0" }}><span className="lbl">Max bet per spin</span><span>{mxn(T.maxBet)}</span></div>
              <div className="list-row" style={{ padding: "6px 0", borderBottom: 0 }}><span className="lbl">Games that count</span><span>All slots</span></div>
            </div>
            <span className="lbl">Example: a $500 bonus at {T.wagerX}x means wagering $15,000 before it becomes withdrawable. Withdrawing earlier cancels it.</span>
            {used ? (
              <span className="note">You already used this bonus.</span>
            ) : me.bonusArmed ? (
              <div className="grid2" style={{ gap: 10 }}>
                <button className="btn2" type="button" onClick={() => toggle(false)}>Turn off</button>
                <Link className="btn" href="/deposit">Deposit to claim</Link>
              </div>
            ) : (
              <button className="btn" type="button" onClick={() => toggle(true)}>Activate</button>
            )}
            {me.bonusArmed ? <span className="gain" style={{ fontSize: 14 }}>Active: applies to your next deposit.</span> : null}
          </div>
        )}
        {error ? <p className="err" role="alert">{error}</p> : null}
      </div>
      <BottomNav on="promos" />
    </main>
  );
}
