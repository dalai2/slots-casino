"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackBar } from "@/components/ui";
import { api, mxn } from "@/lib/client";

function UsdtDeposit() {
  const q = useSearchParams();
  const router = useRouter();
  const address = q.get("addr") ?? "";
  const usdt = Number(q.get("usdt") ?? 0);
  const amount = Number(q.get("mxn") ?? 0);
  const exp = Number(q.get("exp") ?? 0);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, exp - now);
  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  async function copy() {
    await navigator.clipboard.writeText(address).catch(() => {});
    setCopied(true);
  }

  async function sent() {
    setBusy(true);
    const r = await api<{ txHash: string }>("/api/cashier", { op: "usdt_sent", intentId: q.get("id") });
    setBusy(false);
    if (!r.ok) return setError(r.message);
    router.push(`/deposit/done?method=USDT&mxn=${amount}&usdt=${usdt}&hash=${r.txHash}`);
  }

  return (
    <main className="app">
      <BackBar href="/deposit" title="Deposit USDT" />
      <div className="body">
        <div className="chips">
          <span className="chip on" style={{ cursor: "default" }}>USDT</span>
          <span className="chip" style={{ cursor: "default", color: "var(--accent)", background: "#3a2a12", borderColor: "#3a2a12" }}>TRON network (TRC-20) only</span>
        </div>
        <div style={{ alignSelf: "center", width: 188, height: 188, background: "var(--text)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--on-accent)", fontSize: 12, textAlign: "center", padding: 16 }}>
          QR of your deposit address (not generated in the mockup)
        </div>
        <div className="card">
          <span className="lbl">Your deposit address</span>
          <span className="mono">{address}</span>
          <button className="btn2" type="button" onClick={copy} style={{ minHeight: 44 }}>{copied ? "Copied" : "Copy address"}</button>
          <span className="lbl">This address is yours alone. You can reuse it. It is fake: don&apos;t send real funds.</span>
        </div>
        <div className="card" style={{ gap: 6 }}>
          <div className="row note"><span className="lbl">Send</span><span>{usdt.toFixed(2)} USDT</span></div>
          <div className="row note"><span className="lbl">You get</span><span>{mxn(amount)} MXN</span></div>
          <div className="row note"><span className="lbl">Rate held for</span><span>{left > 0 ? `${mm}:${ss}` : "expired, start again"}</span></div>
          <div className="row note"><span className="lbl">Confirmations</span><span>20 (about 1 min)</span></div>
        </div>
        <p className="err">Sending another coin, or USDT on another network, can lose the funds.</p>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <div className="row note" style={{ justifyContent: "flex-start", gap: 10 }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--accent)" }} />
          Waiting for your transfer… 0 / 20 confirmations
        </div>
        <button className="btn" type="button" onClick={sent} disabled={busy || left === 0}>
          {busy ? "Confirming…" : "I've sent it (simulate)"}
        </button>
      </div>
    </main>
  );
}

export default function Page() {
  return <Suspense><UsdtDeposit /></Suspense>;
}
