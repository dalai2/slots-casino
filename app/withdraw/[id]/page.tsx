"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loading } from "@/components/ui";
import { mxn, useMe, when } from "@/lib/client";

export default function WithdrawalStatus() {
  const { id } = useParams<{ id: string }>();
  const { me } = useMe(3000);
  if (!me) return <Loading />;
  const w = me.withdrawals.find((x) => x.id === id);
  if (!w) return <main className="app"><div className="body"><p>Withdrawal not found.</p><Link href="/wallet">Wallet</Link></div></main>;

  const order = ["review", "sent", "received"] as const;
  const at = order.indexOf(w.status);
  const dest = w.method === "usdt" ? `${w.destination.slice(0, 6)}…${w.destination.slice(-4)} (TRC-20)` : `CLABE ****${w.destination.slice(-4)}`;
  const steps = [
    { title: "Requested", hint: when(w.at), state: "done" },
    { title: "Identity verified", hint: "ID and selfie approved, destination confirmed.", state: "done" },
    { title: "Under review", hint: "Simulated: about 20 seconds.", state: at === 0 ? "now" : "done" },
    { title: "Sent", hint: w.txHash ? (w.method === "usdt" ? `Tx ${w.txHash.slice(0, 10)}…` : `Tracking key ${w.txHash}`) : w.method === "usdt" ? "You get the transaction hash." : "You get the SPEI tracking key.", state: at === 1 ? "now" : at > 1 ? "done" : "todo" },
    { title: "Received", hint: "", state: at === 2 ? "done" : "todo" },
  ];

  return (
    <main className="app">
      <header className="top">
        <Link href="/wallet" style={{ textDecoration: "none", minHeight: 44, display: "flex", alignItems: "center" }}>Wallet</Link>
        <strong style={{ fontWeight: 600 }}>Withdrawal</strong>
        <span style={{ width: 44 }} />
      </header>
      <div className="body" style={{ gap: 18 }}>
        <div className="stack" style={{ gap: 4 }}>
          <span className="lbl">Withdrawal of</span>
          <span className="big" style={{ fontSize: 32 }}>{mxn(w.amount)} MXN</span>
          <span className="lbl">{w.usdt !== undefined ? `≈ ${w.usdt.toFixed(2)} USDT to ` : "To "}{dest}</span>
        </div>
        <div className="steps" aria-live="polite">
          {steps.map((s, i) => (
            <div className="step" key={s.title}>
              <div className="rail">
                <span className={`dot ${s.state === "done" ? "done" : s.state === "now" ? "now" : ""}`} />
                {i < steps.length - 1 ? <span className={`rail-line ${s.state === "done" ? "done" : ""}`} /> : null}
              </div>
              <div style={{ paddingBottom: 14 }}>
                <strong style={{ fontWeight: 600, color: s.state === "todo" ? "var(--muted)" : undefined }}>{s.title}</strong>
                {s.hint ? <div className="lbl">{s.hint}</div> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="card note">This amount has left your playing balance and can&apos;t be used to play while it&apos;s processed.</div>
        <div className="grow" />
        <Link className="btn2" href="/lobby">Back to lobby</Link>
      </div>
    </main>
  );
}
