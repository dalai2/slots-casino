"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountTabs, BottomNav, Loading, useGuard } from "@/components/ui";
import { api, mxn, toCents, useMe, when } from "@/lib/client";

const LABEL: Record<string, string> = {
  depositMonthly: "monthly deposit limit",
  lossDaily: "daily loss limit",
  sessionMinutes: "session length",
  reminderMinutes: "reminder",
};

export default function Limits() {
  const router = useRouter();
  const { me, refresh } = useMe();
  useGuard(me);
  const [dep, setDep] = useState("");
  const [loss, setLoss] = useState("");
  const [sess, setSess] = useState("");
  const [rem, setRem] = useState("60");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!me) return;
    setDep(me.limits.depositMonthly === null ? "" : String(me.limits.depositMonthly / 100));
    setLoss(me.limits.lossDaily === null ? "" : String(me.limits.lossDaily / 100));
    setSess(me.limits.sessionMinutes === null ? "" : String(me.limits.sessionMinutes));
    setRem(String(me.limits.reminderMinutes));
  }, [me]);
  if (!me) return <Loading />;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const r = await api<{ results: Record<string, string> }>("/api/account", {
      op: "limits",
      depositMonthly: dep.trim() ? toCents(dep) : null,
      lossDaily: loss.trim() ? toCents(loss) : null,
      sessionMinutes: sess.trim() ? Number(sess) : null,
      reminderMinutes: Number(rem),
    });
    if (!r.ok) return setError(r.message);
    const pending = Object.entries(r.results).filter(([, v]) => v === "pending").map(([k]) => LABEL[k]);
    setMsg(pending.length ? `Saved. Raising or removing your ${pending.join(" and ")} takes 24 hours.` : "Saved.");
    refresh();
  }

  async function logout() {
    await api("/api/auth", { op: "logout" });
    router.push("/");
  }

  return (
    <main className="app">
      <header className="top">
        <span className="brand">Account</span>
        <button className="link-btn" type="button" onClick={logout}>Log out</button>
      </header>
      <form className="body" onSubmit={save} style={{ gap: 12 }}>
        <AccountTabs on="limits" />
        <p className="note">Lowering a limit applies right away. Raising or removing one takes 24 hours. Leave a field empty for no limit.</p>
        <div className="field"><label className="lbl" htmlFor="dep">Monthly deposit limit (MXN)</label><input className="in" id="dep" inputMode="decimal" value={dep} onChange={(e) => setDep(e.target.value)} placeholder="No limit" /></div>
        <div className="field"><label className="lbl" htmlFor="loss">Daily loss limit (MXN)</label><input className="in" id="loss" inputMode="decimal" value={loss} onChange={(e) => setLoss(e.target.value)} placeholder="No limit" /><span className="lbl">Lost today: {mxn(Math.max(0, me.lossToday))}</span></div>
        <div className="field"><label className="lbl" htmlFor="sess">Session length (minutes)</label><input className="in" id="sess" inputMode="numeric" value={sess} onChange={(e) => setSess(e.target.value)} placeholder="No limit" /><span className="lbl">When reached, the game stops taking bets.</span></div>
        <div className="field"><label className="lbl" htmlFor="rem">Reminder every (minutes)</label><input className="in" id="rem" inputMode="numeric" value={rem} onChange={(e) => setRem(e.target.value)} /><span className="lbl">Shows time played and net result. Try 1 to see it in the mockup.</span></div>
        {me.pendingLimits.map((p) => (
          <div key={p.field} className="card alert note">
            Pending: your {LABEL[p.field]} changes to {p.value === null ? "no limit" : p.field.endsWith("Minutes") ? `${p.value} min` : mxn(p.value)} on {when(p.effectiveAt)}.
          </div>
        ))}
        {msg ? <p className="note" role="status">{msg}</p> : null}
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <button className="btn" type="submit">Save limits</button>
        <Link href="/account/break" className="lbl" style={{ textAlign: "center" }}>Need more distance? Take a break</Link>
      </form>
      <BottomNav on="account" />
    </main>
  );
}
