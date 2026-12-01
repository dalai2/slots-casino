"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackBar } from "@/components/ui";
import { api } from "@/lib/client";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await api<{ phoneVerified: boolean; devCode?: string }>("/api/auth", {
      op: "login",
      phone: f.get("phone"),
      password: f.get("password"),
    });
    if (!r.ok) return setError(r.message);
    if (!r.phoneVerified) {
      if (r.devCode) sessionStorage.setItem("devCode", r.devCode);
      return router.push("/verify");
    }
    router.push("/lobby");
  }

  return (
    <main className="app">
      <BackBar href="/" title="Log in" />
      <form className="body" onSubmit={submit}>
        <h1>Log in</h1>
        <div className="field">
          <label className="lbl" htmlFor="phone">Mobile number (10 digits)</label>
          <input className="in" id="phone" name="phone" type="tel" inputMode="numeric" placeholder="55 1234 5678" autoComplete="tel-national" required />
        </div>
        <div className="field">
          <label className="lbl" htmlFor="password">Password</label>
          <input className="in" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button className="btn" type="submit">Log in</button>
        <span className="lbl" style={{ textAlign: "center" }}>New here? <Link href="/signup">Create an account</Link>. Accounts are erased when the server restarts.</span>
        <div className="card" style={{ marginTop: 8 }}>
          <h2>Forgot your password?</h2>
          <p className="note">In the real product we text a one-time code to your number. Not part of this mockup: every account lives in memory and disappears when the server restarts.</p>
        </div>
        <div className="card">
          <span className="note">Account on a break or self-excluded? It can&apos;t be reopened from here before the period ends.</span>
          <Link href="/account/break" style={{ fontSize: 14 }}>How breaks work</Link>
        </div>
      </form>
    </main>
  );
}
