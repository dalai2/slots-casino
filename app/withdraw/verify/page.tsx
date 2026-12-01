"use client";
// Verification shown on the first withdrawal or a new destination. Files are
// never uploaded in the mockup: picking one only marks the step as done.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackBar } from "@/components/ui";
import { api, useMe } from "@/lib/client";
import type { Withdrawal } from "@/lib/store";

function Step({ n, state, title, hint, children }: { n: number; state: "done" | "now" | "todo"; title: string; hint: string; children?: React.ReactNode }) {
  const dot = state === "done" ? { background: "var(--ok-bg)", color: "#e6f4ec" } : state === "now" ? { background: "var(--accent)", color: "var(--on-accent)" } : { background: "var(--line)", color: "var(--text-2)" };
  return (
    <div className="card" style={{ gap: 10, border: state === "now" ? "1px solid var(--accent)" : "1px solid transparent" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <span style={{ width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, flex: "none", ...dot }}>{n}</span>
        <div className="stack" style={{ gap: 0 }}><strong style={{ fontWeight: 600 }}>{title}</strong><span className="lbl">{hint}</span></div>
      </div>
      {children}
    </div>
  );
}

function FilePick({ label, done, onPick }: { label: string; done: boolean; onPick: () => void }) {
  return (
    <label className="btn2" style={{ minHeight: 44, cursor: "pointer" }}>
      {done ? "Added" : label}
      <input type="file" accept="image/*,application/pdf" className="sr" onChange={(e) => e.target.files?.length && onPick()} />
    </label>
  );
}

function Verify() {
  const q = useSearchParams();
  const router = useRouter();
  const { me } = useMe();
  const method = q.get("method") === "spei" ? "spei" : "usdt";
  const dest = q.get("dest") ?? "";
  const amount = Number(q.get("amount") ?? 0);
  const kycDone = me?.kyc === "approved";
  const [idDoc, setIdDoc] = useState(false);
  const [selfie, setSelfie] = useState(false);
  const [own, setOwn] = useState(false);
  const [confirmAddr, setConfirmAddr] = useState("");
  const [error, setError] = useState("");

  const haveId = kycDone || idDoc;
  const haveSelfie = kycDone || selfie;
  const haveOwnership = method === "spei" ? own : confirmAddr.trim() === dest;
  const ready = haveId && haveSelfie && haveOwnership;

  async function submit() {
    setError("");
    const k = await api("/api/cashier", { op: "kyc", method, destination: dest, idDoc: haveId, selfie: haveSelfie, ownershipDoc: own });
    if (!k.ok) return setError(k.message);
    const w = await api<{ withdrawal: Withdrawal }>("/api/cashier", { op: "withdraw", method, amount, destination: dest });
    if (!w.ok) return setError(w.message);
    router.push(`/withdraw/${w.withdrawal.id}`);
  }

  return (
    <main className="app">
      <BackBar href="/withdraw" title="Verify to withdraw" />
      <div className="body" style={{ gap: 12 }}>
        <p className="note">We need to know who receives the money. You do this once; later withdrawals skip it unless you change destination.</p>
        <Step n={1} state={haveId ? "done" : "now"} title="Official ID" hint={haveId ? "Done." : "INE or passport, both sides."}>
          {!haveId ? <FilePick label="Upload ID" done={idDoc} onPick={() => setIdDoc(true)} /> : null}
        </Step>
        <Step n={2} state={haveSelfie ? "done" : haveId ? "now" : "todo"} title="Selfie" hint={haveSelfie ? "Done." : "To match against your ID photo."}>
          {!haveSelfie ? <FilePick label="Take or upload selfie" done={selfie} onPick={() => setSelfie(true)} /> : null}
        </Step>
        {method === "spei" ? (
          <Step n={3} state={own ? "done" : "now"} title="Proof of account ownership" hint={`A bank statement or app screenshot showing your name and the CLABE ending in ${dest.slice(-4)}.`}>
            {!own ? <FilePick label="Upload file" done={own} onPick={() => setOwn(true)} /> : null}
          </Step>
        ) : (
          <Step n={3} state={haveOwnership ? "done" : "now"} title="Confirm your wallet" hint="Type the address again. No document needed for USDT.">
            <label className="sr" htmlFor="again">Wallet address, again</label>
            <input className="in" id="again" value={confirmAddr} onChange={(e) => setConfirmAddr(e.target.value)} placeholder="T..." style={{ fontFamily: "ui-monospace, monospace", fontSize: 14 }} />
            {confirmAddr && !haveOwnership ? <span className="err">Doesn&apos;t match the address you entered.</span> : null}
          </Step>
        )}
        <p className="dev">Mockup: nothing is uploaded and every submission is approved at once.</p>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <button className="btn" type="button" disabled={!ready} onClick={submit}>Submit and withdraw</button>
      </div>
    </main>
  );
}

export default function Page() {
  return <Suspense><Verify /></Suspense>;
}
