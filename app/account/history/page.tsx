"use client";
import { useState } from "react";
import { AccountTabs, BottomNav, Loading, useGuard } from "@/components/ui";
import { mxn, signed, useMe, when } from "@/lib/client";
import { GAMES } from "@/lib/games";

type Tab = "sessions" | "deposits" | "withdrawals";

export default function History() {
  const { me } = useMe();
  useGuard(me);
  const [tab, setTab] = useState<Tab>("sessions");
  if (!me) return <Loading />;

  const sum = (k: string) => me.txs.filter((t) => t.kind === k).reduce((s, t) => s + t.amount, 0);
  const deposited = sum("deposit");
  const withdrawn = Math.abs(sum("withdrawal"));
  const playNet = sum("bet") + sum("win") + sum("rollback");

  function csv() {
    const rows = [["date", "kind", "note", "amount_mxn", "round_id"], ...me!.txs.map((t) => [new Date(t.at).toISOString(), t.kind, t.note, (t.amount / 100).toFixed(2), t.roundId ?? ""])];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "history.csv";
    a.click();
  }

  return (
    <main className="app">
      <header className="top"><span className="brand">Account</span><button type="button" className="link-btn" onClick={csv}>Download CSV</button></header>
      <div className="body" style={{ gap: 12 }}>
        <AccountTabs on="history" />
        <div className="chips" role="group" aria-label="Show">
          {(["sessions", "deposits", "withdrawals"] as Tab[]).map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
          ))}
        </div>
        <div className="grid3" style={{ gap: 8 }}>
          <div className="card" style={{ padding: 12, gap: 2 }}><span className="lbl">Deposited</span><strong>{mxn(deposited)}</strong></div>
          <div className="card" style={{ padding: 12, gap: 2 }}><span className="lbl">Withdrawn</span><strong>{mxn(withdrawn)}</strong></div>
          <div className="card" style={{ padding: 12, gap: 2 }}><span className="lbl">Net from play</span><strong className={playNet < 0 ? "loss" : playNet > 0 ? "gain" : undefined}>{signed(playNet)}</strong></div>
        </div>
        <div className="stack" style={{ gap: 0 }}>
          {tab === "sessions" &&
            me.sessions.map((s) => {
              const net = s.won - s.wagered;
              const mins = Math.max(1, Math.round((Math.min(Date.now(), s.expiresAt) - s.startedAt) / 60000));
              return (
                <div className="list-row" key={s.token} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "2px 12px" }}>
                  <span style={{ fontWeight: 600 }}>{GAMES.find((g) => g.id === s.gameId)?.name}</span>
                  <span className={net < 0 ? "loss" : net > 0 ? "gain" : undefined}>{signed(net)}</span>
                  <span className="lbl">{when(s.startedAt)} · up to {mins} min</span>
                  <span className="lbl">wagered {mxn(s.wagered)}</span>
                </div>
              );
            })}
          {tab === "deposits" &&
            me.txs.filter((t) => t.kind === "deposit" || t.kind === "bonus").map((t) => (
              <div className="list-row" key={t.id}><div className="stack" style={{ gap: 0 }}><span>{t.note}</span><span className="lbl">{when(t.at)}</span></div><span>{signed(t.amount)}</span></div>
            ))}
          {tab === "withdrawals" &&
            me.withdrawals.map((w) => (
              <a className="list-row" key={w.id} href={`/withdraw/${w.id}`} style={{ color: "var(--text)", textDecoration: "none" }}>
                <div className="stack" style={{ gap: 0 }}><span>{w.method === "usdt" ? "USDT" : "SPEI"} · {w.status}</span><span className="lbl">{when(w.at)}</span></div>
                <span>−{mxn(w.amount)}</span>
              </a>
            ))}
          {((tab === "sessions" && me.sessions.length === 0) || (tab === "withdrawals" && me.withdrawals.length === 0) || (tab === "deposits" && !me.txs.some((t) => t.kind === "deposit"))) ? (
            <p className="lbl" style={{ padding: "12px 0" }}>Nothing here yet.</p>
          ) : null}
        </div>
        <span className="lbl">Every spin keeps the provider&apos;s round ID; it&apos;s in the CSV.</span>
      </div>
      <BottomNav on="account" />
    </main>
  );
}
