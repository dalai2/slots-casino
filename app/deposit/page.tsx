"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackBar, Loading, useGuard } from "@/components/ui";
import { api, mxn, toCents, useMe } from "@/lib/client";
import type { UsdtIntent } from "@/lib/store";

const QUICK = [200_00, 500_00, 1000_00];

export default function Deposit() {
  const router = useRouter();
  const { me } = useMe();
  useGuard(me);
  const [amountText, setAmountText] = useState("500");
  const [method, setMethod] = useState<"usdt" | "spei" | "card">("usdt");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!me) return <Loading />;

  const amount = toCents(amountText);
  const rate = me.usdtRate;
  const usdt = Math.ceil((amount / rate) * 100) / 100;
  const left = me.limits.depositMonthly === null ? null : Math.max(0, me.limits.depositMonthly - me.depositedThisMonth);

  async function go() {
    setBusy(true);
    setError("");
    if (method === "usdt") {
      const r = await api<{ intent: UsdtIntent }>("/api/cashier", { op: "usdt_intent", amount });
      setBusy(false);
      if (!r.ok) return setError(r.message);
      const i = r.intent;
      router.push(`/deposit/usdt?id=${i.id}&usdt=${i.usdt}&mxn=${i.mxn}&exp=${i.expiresAt}&addr=${i.address}`);
      return;
    }
    const r = await api<{ ref: string; method: string }>("/api/cashier", { op: "deposit", method, amount });
    setBusy(false);
    if (!r.ok) return setError(r.message);
    router.push(`/deposit/done?method=${encodeURIComponent(r.method)}&mxn=${amount}&ref=${r.ref}`);
  }

  return (
    <main className="app">
      <BackBar href="/wallet" title="Deposit" />
      <div className="body" style={{ gap: 16 }}>
        <div className="field">
          <label className="lbl" htmlFor="amt">Amount in MXN</label>
          <input className="in big" id="amt" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
        </div>
        <div className="grid3" style={{ gap: 8 }}>
          {QUICK.map((q) => (
            <button key={q} type="button" className={`chip${amount === q ? " on" : ""}`} style={{ justifyContent: "center", minHeight: 44 }} onClick={() => setAmountText(String(q / 100))}>
              {mxn(q)}
            </button>
          ))}
        </div>
        <span className="lbl">{left === null ? "No monthly limit set." : `${mxn(left)} left on your monthly limit.`} Minimum $100.</span>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }} className="stack">
          <legend className="lbl" style={{ marginBottom: 10 }}>Method</legend>
          <label className="opt">
            <input type="radio" name="m" checked={method === "usdt"} onChange={() => setMethod("usdt")} />
            <div className="stack" style={{ gap: 0 }}>
              <span style={{ fontWeight: 600 }}>USDT (TRC-20)</span>
              <span className="lbl">≈ {usdt.toFixed(2)} USDT at 1 USDT = {mxn(rate)} MXN (simulated rate) · held 15 min</span>
            </div>
          </label>
          <label className="opt">
            <input type="radio" name="m" checked={method === "spei"} onChange={() => setMethod("spei")} />
            <div className="stack" style={{ gap: 0 }}><span style={{ fontWeight: 600 }}>SPEI bank transfer</span><span className="lbl">Instant · no fee</span></div>
          </label>
          <label className="opt">
            <input type="radio" name="m" checked={method === "card"} onChange={() => setMethod("card")} />
            <div className="stack" style={{ gap: 0 }}><span style={{ fontWeight: 600 }}>Debit card</span><span className="lbl">Debit only, never credit</span></div>
          </label>
        </fieldset>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <span className="lbl">Withdrawals go back to an account or wallet in your name.</span>
        <button className="btn" type="button" onClick={go} disabled={busy || amount <= 0}>
          {method === "usdt" ? "Get USDT address" : `Deposit ${mxn(amount)}`}
        </button>
      </div>
    </main>
  );
}
