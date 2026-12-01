"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { mxn } from "@/lib/client";
import type { PublicPlayer } from "@/lib/store";

export function BackBar({ href, title, right }: { href: string; title: string; right?: React.ReactNode }) {
  return (
    <header className="top">
      <Link href={href} style={{ textDecoration: "none", minHeight: 44, display: "flex", alignItems: "center" }}>
        Back
      </Link>
      <strong style={{ fontWeight: 600 }}>{title}</strong>
      <span style={{ minWidth: 44, display: "flex", justifyContent: "flex-end" }}>{right}</span>
    </header>
  );
}

export function BrandBar({ me }: { me?: PublicPlayer | null }) {
  return (
    <header className="top">
      <Link href="/lobby" className="brand" style={{ color: "var(--text)", textDecoration: "none" }}>
        [BRAND]
      </Link>
      {me ? (
        <Link className="chip" href="/wallet">
          {mxn(me.balance + me.bonus)} MXN
        </Link>
      ) : null}
    </header>
  );
}

export function BottomNav({ on }: { on: "lobby" | "wallet" | "promos" | "account" }) {
  const items = [
    ["lobby", "/lobby", "Lobby"],
    ["wallet", "/wallet", "Wallet"],
    ["promos", "/promos", "Promos"],
    ["account", "/account/limits", "Account"],
  ] as const;
  return (
    <nav className="nav" aria-label="Main">
      {items.map(([k, href, label]) => (
        <Link key={k} href={href} className={k === on ? "on" : undefined} aria-current={k === on ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AccountTabs({ on }: { on: "limits" | "break" | "history" }) {
  return (
    <div className="seg">
      <Link href="/account/limits" className={on === "limits" ? "on" : undefined}>Limits</Link>
      <Link href="/account/break" className={on === "break" ? "on" : undefined}>Break</Link>
      <Link href="/account/history" className={on === "history" ? "on" : undefined}>History</Link>
    </div>
  );
}

/** Sends logged-out or unverified visitors to the right step. */
export function useGuard(me: PublicPlayer | null | undefined) {
  const router = useRouter();
  useEffect(() => {
    if (me === null) router.replace("/login");
    else if (me && !me.phoneVerified) router.replace("/verify");
  }, [me, router]);
}

export function Loading() {
  return (
    <main className="app">
      <div className="body"><span className="lbl">Loading…</span></div>
    </main>
  );
}

export function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}
