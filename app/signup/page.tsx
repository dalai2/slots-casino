"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackBar } from "@/components/ui";
import { api } from "@/lib/client";

export default function SignUp() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await api<{ devCode: string }>("/api/auth", {
      op: "signup",
      phone: f.get("phone"),
      password: f.get("password"),
      dob: f.get("dob"),
      terms: f.get("terms") === "on",
      promos: f.get("promos") === "on",
    });
    setBusy(false);
    if (!r.ok) return setError(r.message);
    sessionStorage.setItem("devCode", r.devCode);
    router.push("/verify");
  }

  return (
    <main className="app">
      <BackBar href="/" title="Sign up" />
      <form className="body" onSubmit={submit}>
        <h1>Create your account</h1>
        <p className="note">Just your phone. We&apos;ll text you a code to confirm it.</p>
        <div className="field">
          <label className="lbl" htmlFor="phone">Mobile number</label>
          <div style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr)", gap: 8 }}>
            <span className="in" style={{ display: "flex", alignItems: "center" }} aria-hidden="true">+52</span>
            <input className="in" id="phone" name="phone" type="tel" inputMode="numeric" placeholder="55 1234 5678" autoComplete="tel-national" required />
          </div>
        </div>
        <div className="field">
          <label className="lbl" htmlFor="password">Password</label>
          <input className="in" id="password" name="password" type="password" placeholder="At least 10 characters" autoComplete="new-password" minLength={10} required />
        </div>
        <div className="field">
          <label className="lbl" htmlFor="dob">Date of birth</label>
          <input className="in" id="dob" name="dob" type="text" placeholder="DD/MM/YYYY" required />
          <span className="lbl">Must match your ID when you withdraw.</span>
        </div>
        <label className="ck"><input type="checkbox" name="terms" /><span>I accept the <a href="#">terms</a> and the <a href="#">privacy notice</a>, and confirm I am 18 or older.</span></label>
        <label className="ck"><input type="checkbox" name="promos" /><span>Send me promotions by SMS. (Optional, off by default.)</span></label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <div className="grow" />
        <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
        <span className="lbl" style={{ textAlign: "center" }}>Already have an account? <Link href="/login">Log in</Link></span>
      </form>
    </main>
  );
}
