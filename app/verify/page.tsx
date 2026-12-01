"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackBar } from "@/components/ui";
import { api, useMe } from "@/lib/client";

export default function VerifyPhone() {
  const router = useRouter();
  const { me } = useMe();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [wait, setWait] = useState(45);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => setDevCode(sessionStorage.getItem("devCode")), []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => {
    if (me === null) router.replace("/signup");
    if (me?.phoneVerified) router.replace("/wallet");
  }, [me, router]);

  function type(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      const all = clean.slice(0, 6).split("");
      setDigits([...all, ...Array(6 - all.length).fill("")]);
      refs.current[Math.min(all.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await api("/api/auth", { op: "verify", code: digits.join("") });
    if (!r.ok) {
      setError(r.message);
      if (r.code === "TOO_MANY") resend();
      return;
    }
    sessionStorage.removeItem("devCode");
    router.push("/wallet");
  }

  async function resend() {
    const r = await api<{ devCode: string }>("/api/auth", { op: "resend" });
    if (r.ok) {
      sessionStorage.setItem("devCode", r.devCode);
      setDevCode(r.devCode);
      setWait(45);
      setDigits(["", "", "", "", "", ""]);
    }
  }

  return (
    <main className="app">
      <BackBar href="/signup" title="Verify phone" />
      <form className="body" onSubmit={submit} style={{ gap: 16 }}>
        <h1>Enter the code</h1>
        <p className="note">We sent a 6-digit code by SMS to {me?.phone ?? "your phone"}.</p>
        {devCode ? <p className="dev">Mockup, no SMS is sent. Your code is <strong>{devCode}</strong>.</p> : null}
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
          <legend className="lbl" style={{ marginBottom: 8 }}>Verification code</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: 8 }}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { refs.current[i] = el; }}
                className="in"
                style={{ textAlign: "center", fontSize: 24, fontFamily: "var(--display)", padding: 0, minHeight: 56 }}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${i + 1}`}
                value={d}
                onChange={(e) => type(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus(); }}
              />
            ))}
          </div>
        </fieldset>
        <div className="row">
          {wait > 0 ? <span className="lbl">Resend code in 0:{String(wait).padStart(2, "0")}</span> : <button type="button" className="link-btn" onClick={resend}>Resend code</button>}
          <Link href="/signup" style={{ fontSize: 14 }}>Wrong number?</Link>
        </div>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="card note">Once confirmed you can deposit and play. We&apos;ll ask for your ID on your first withdrawal.</div>
        <div className="grow" />
        <button className="btn" type="submit" disabled={digits.join("").length !== 6}>Verify</button>
      </form>
    </main>
  );
}
