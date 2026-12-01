"use client";
import Link from "next/link";
import { BottomNav, BrandBar, Loading, useGuard } from "@/components/ui";
import { mxn, signed, useMe, when } from "@/lib/client";

export default function Wallet() {
  const { me } = useMe();
  useGuard(me);
  if (!me) return <Loading />;
  const cap = me.limits.depositMonthly;
  const used = me.depositedThisMonth;

  return (
    <main className="app">
      <BrandBar me={me} />
      <div className="body" style={{ gap: 16 }}>
        <div className="card" style={{ gap: 4 }}>
          <span className="lbl">Total balance</span>
          <span className="big" style={{ fontSize: 36 }}>{mxn(me.balance + me.bonus)} MXN</span>
          <div className="row" style={{ marginTop: 8 }}><span className="lbl">Withdrawable</span><span>{mxn(me.balance)}</span></div>
          <div className="row"><span className="lbl">Bonus balance (not withdrawable yet)</span><span>{mxn(me.bonus)}</span></div>
          {me.bonusWagerLeft > 0 ? <span className="lbl">Wager {mxn(me.bonusWagerLeft)} more to release the bonus.</span> : null}
        </div>
        {me.onBreak ? <div className="card alert note">You&apos;re on a break until {me.breakUntil ? when(me.breakUntil) : "—"}. Deposits and games are off; you can still withdraw.</div> : null}
        <div className="grid2">
          <Link className="btn" href="/deposit">Deposit</Link>
          <Link className="btn2" href="/withdraw">Withdraw</Link>
        </div>
        <div className="card">
          <div className="row"><span style={{ fontWeight: 600 }}>Monthly deposit limit</span><Link href="/account/limits" style={{ fontSize: 14 }}>{cap === null ? "Set one" : "Change"}</Link></div>
          {cap === null ? (
            <span className="lbl">No limit set. Deposited this month: {mxn(used)}.</span>
          ) : (
            <>
              <div className="bar"><span style={{ width: `${Math.min(100, (used / cap) * 100)}%` }} /></div>
              <span className="lbl">Used {mxn(used)} of {mxn(cap)}. Resets on the 1st.</span>
            </>
          )}
        </div>
        <div className="stack" style={{ gap: 0 }}>
          <div className="row"><h2>Activity</h2><Link href="/account/history" style={{ fontSize: 14 }}>See all</Link></div>
          {me.txs.filter((t) => t.kind !== "bet" && t.kind !== "win").slice(0, 5).map((t) => (
            <div className="list-row" key={t.id}>
              <div className="stack" style={{ gap: 0 }}><span>{t.note}</span><span className="lbl">{when(t.at)}</span></div>
              <span className={t.amount < 0 ? "loss" : undefined}>{signed(t.amount)}</span>
            </div>
          ))}
          {me.txs.length === 0 ? <p className="lbl" style={{ padding: "12px 0" }}>No activity yet. Your first deposit shows up here.</p> : null}
        </div>
      </div>
      <BottomNav on="wallet" />
    </main>
  );
}
