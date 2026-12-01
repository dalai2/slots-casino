"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackBar, Loading, useGuard } from "@/components/ui";
import { api, mxn, toCents, useMe } from "@/lib/client";
import type { Withdrawal } from "@/lib/store";

export default function Withdraw() {
  const router = useRouter();
  const { me } = useMe();
  useGuard(me);
  const [method, setMethod] = useState<"usdt" | "spei">("usdt");
  const [amountText, setAmountText] = useState("");
  const [dest, setDest] = useState("");
  const [error, setError] = useState("");
  if (!me) return <Loading />;

  const amount = toCents(amountText);
  const needsCheck = me.kyc !== "approved" || !me.payoutDestinations.includes(dest.trim());

  async function go() {
    setError("");
    const r = await api<{ withdrawal: Withdrawal }>("/api/cashier", { op: "withdraw", method, amount, destination: dest });
    if (r.ok) return router.push(`/withdraw/${r.withdrawal.id}`);
    if (r.code === "NEEDS_VERIFICATION") {
      return router.push(`/withdraw/verify?method=${method}&amount=${amount}&dest=${encodeURIComponent(dest.trim())}`);
    }
    setError(r.message);
  }

  return (
    <main className="app">
      <BackBar href="/wallet" title="Withdraw" />
      <div className="body" style={{ gap: 16 }}>
        <div className="card">
          <div className="row"><span className="lbl">Available to withdraw</span><strong className="big" style={{ fontSize: 20 }}>{mxn(me.balance)}</strong></div>
          <div className="row"><span className="lbl">Bonus balance</span><span>{mxn(me.bonus)}</span></div>
          {me.bonus > 0 ? <span className="lbl">Withdrawing now cancels the bonus ({mxn(me.bonus)}).</span> : null}
        </div>
        <div className="seg" role="tablist" aria-label="Withdrawal method">
          <button type="button" role="tab" aria-selected={method === "usdt"} onClick={() => { setMethod("usdt"); setDest(""); }}>USDT (TRC-20)</button>
          <button type="button" role="tab" aria-selected={method === "spei"} onClick={() => { setMethod("spei"); setDest(""); }}>Bank (SPEI)</button>
        </div>
        <div className="field">
          <label className="lbl" htmlFor="amt">Amount (MXN)</label>
          <input className="in big" id="amt" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} placeholder="$0.00" />
          <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={() => setAmountText(String(me.balance / 100))}>Withdraw all</button>
          {method === "usdt" && amount > 0 ? <span className="lbl">You receive ≈ {(Math.floor((amount / me.usdtRate) * 100) / 100).toFixed(2)} USDT · network fee paid by us</span> : null}
        </div>
        <div className="field">
          <label className="lbl" htmlFor="dest">{method === "usdt" ? "Your TRC-20 wallet address" : "CLABE (18 digits)"}</label>
          <input className="in" id="dest" value={dest} onChange={(e) => setDest(e.target.value)} placeholder={method === "usdt" ? "T..." : "0021 8000 ..."} style={method === "usdt" ? { fontFamily: "ui-monospace, monospace", fontSize: 14 } : undefined} />
          <span className="lbl">{method === "usdt" ? "Only TRON (TRC-20). An exchange address works if it accepts TRC-20 USDT." : "The account must be in your name."}</span>
        </div>
        {needsCheck && dest.trim() ? (
          <div className="card alert note">
            {me.kyc !== "approved" ? "First withdrawal: next we'll ask for your ID and a selfie" : "New destination: we need to confirm it"}
            {method === "spei" ? ", plus proof that the account is yours." : ", and confirm the wallet."} Only once.
          </div>
        ) : null}
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <button className="btn" type="button" onClick={go} disabled={amount <= 0 || !dest.trim()}>Continue</button>
      </div>
    </main>
  );
}
