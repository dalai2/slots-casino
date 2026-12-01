"use client";
import { useState } from "react";
import { AccountTabs, BottomNav, Loading, useGuard } from "@/components/ui";
import { api, useMe, when } from "@/lib/client";

const OPTIONS = [
  ["24h", "24 hours", ""],
  ["7d", "7 days", ""],
  ["30d", "30 days", ""],
  ["6m", "Self-exclusion, 6 months", "To reopen, you must ask after the period ends."],
  ["close", "Close my account for good", "Your withdrawable balance can still be withdrawn."],
] as const;

export default function Break() {
  const { me, refresh } = useMe();
  useGuard(me);
  const [choice, setChoice] = useState<string>("7d");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  if (!me) return <Loading />;
  const label = OPTIONS.find((o) => o[0] === choice)?.[1] ?? "";

  async function confirm() {
    const r = await api("/api/account", { op: "break", length: choice });
    if (!r.ok) return setError(r.message);
    setConfirming(false);
    refresh();
  }

  return (
    <main className="app">
      <header className="top"><span className="brand">Account</span><span /></header>
      <div className="body" style={{ gap: 12 }}>
        <AccountTabs on="break" />
        <h1 style={{ fontSize: 22 }}>Take some distance</h1>
        {me.onBreak ? (
          <div className="card alert note">
            {me.closed ? "Your account is closed." : `You're on a break until ${me.breakUntil ? when(me.breakUntil) : "—"}.`} Games, deposits and promotions are off. You can still withdraw.
          </div>
        ) : null}
        <p className="note">During a break you can&apos;t play or deposit, and we send no promotions. Your withdrawable balance stays available to withdraw. Once confirmed, it can&apos;t be shortened.</p>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }} className="stack">
          <legend className="lbl" style={{ marginBottom: 8 }}>Break length</legend>
          {OPTIONS.map(([k, t, hint]) => (
            <label key={k} className="opt" style={{ minHeight: 52 }}>
              <input type="radio" name="len" checked={choice === k} onChange={() => setChoice(k)} />
              <div className="stack" style={{ gap: 0 }}><span>{t}</span>{hint ? <span className="lbl">{hint}</span> : null}</div>
            </label>
          ))}
        </fieldset>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <button className="danger-btn" type="button" onClick={() => setConfirming(true)}>Confirm: {label.toLowerCase()}</button>
        <span className="lbl" style={{ textAlign: "center" }}>Need to talk to someone? [HELPLINE], free and confidential.</span>
      </div>
      <BottomNav on="account" />
      {confirming ? (
        <div className="sheet-wrap">
          <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="bk-t">
            <h2 id="bk-t" style={{ fontSize: 22 }}>{label}?</h2>
            <p className="note">This can&apos;t be undone or shortened. You&apos;ll be able to withdraw but not play or deposit.</p>
            <button className="danger-btn" type="button" onClick={confirm}>Yes, start it now</button>
            <button className="btn2" type="button" onClick={() => setConfirming(false)}>Cancel</button>
          </section>
        </div>
      ) : null}
    </main>
  );
}
