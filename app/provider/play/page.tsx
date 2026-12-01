"use client";
// This page stands in for the provider's own game, served from the launch
// URL inside the operator's iframe. It talks only to the provider endpoint
// and tells the parent frame when the balance changed or a spin was refused.
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { game } from "@/lib/games";

const GLYPH: Record<string, string> = { cherry: "CH", lemon: "LE", bell: "BE", star: "ST", seven: "7" };
const COLOR: Record<string, string> = { cherry: "#ff6b81", lemon: "#ffe066", bell: "#ffa94d", star: "#74c0fc", seven: "#ff8787" };

function Slot() {
  const q = useSearchParams();
  const g = game(q.get("game") ?? "");
  const demo = q.get("mode") === "demo";
  const token = q.get("token") ?? "";
  const [bet, setBet] = useState(g?.minBet ?? 100);
  const [reels, setReels] = useState(["seven", "seven", "seven"]);
  const [msg, setMsg] = useState(demo ? "Demo: play money, nothing is charged." : "Good luck.");
  const [demoBalance, setDemoBalance] = useState(1000_00);
  const [busy, setBusy] = useState(false);
  if (!g) return <p style={{ color: "#fff", padding: 20 }}>Unknown game.</p>;

  const steps = [g.minBet, g.minBet * 2, g.minBet * 5, g.minBet * 10, g.maxBet].filter((v, i, a) => v <= g.maxBet && a.indexOf(v) === i);

  async function spin() {
    if (demo && bet > demoBalance) return setMsg("Out of play money. Reload to reset.");
    setBusy(true);
    const res = await fetch("/api/provider/spin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ game: g!.id, bet, mode: demo ? "demo" : "real", token }),
    });
    const r = await res.json();
    setBusy(false);
    if (!r.ok) {
      setMsg("Spin refused.");
      window.parent.postMessage({ type: "error", code: r.code }, window.location.origin);
      return;
    }
    setReels(r.reels);
    if (demo) setDemoBalance((b) => b - bet + r.win);
    setMsg(r.win > 0 ? `You won $${(r.win / 100).toFixed(2)}` : "No win this time.");
    window.parent.postMessage({ type: "balance" }, window.location.origin);
  }

  return (
    <div style={{ minHeight: "100dvh", background: `linear-gradient(hsl(${g.hue} 45% 14%), #050608)`, color: "#fff", fontFamily: "system-ui, sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 16 }}>
      <div style={{ fontSize: 12, letterSpacing: ".2em", opacity: .7 }}>DEMO PROVIDER</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: `hsl(${g.hue} 90% 75%)` }}>{g.name}</div>
      <div style={{ display: "flex", gap: 10 }}>
        {reels.map((s, i) => (
          <div key={i} style={{ width: 84, height: 104, borderRadius: 12, background: "#111", border: `2px solid hsl(${g.hue} 60% 40%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, color: COLOR[s], opacity: busy ? .4 : 1 }}>
            {GLYPH[s]}
          </div>
        ))}
      </div>
      <div aria-live="polite" style={{ minHeight: 22 }}>{msg}</div>
      {demo ? <div style={{ fontSize: 13, opacity: .8 }}>Play money: ${(demoBalance / 100).toFixed(2)}</div> : null}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }} role="group" aria-label="Bet per spin">
        {steps.map((s) => (
          <button key={s} type="button" onClick={() => setBet(s)} aria-pressed={s === bet}
            style={{ minHeight: 40, minWidth: 64, borderRadius: 999, border: "1px solid #555", background: s === bet ? "#fff" : "transparent", color: s === bet ? "#000" : "#fff", cursor: "pointer" }}>
            ${(s / 100).toFixed(0)}
          </button>
        ))}
      </div>
      <button type="button" onClick={spin} disabled={busy}
        style={{ minHeight: 64, minWidth: 160, borderRadius: 999, border: 0, background: `hsl(${g.hue} 80% 55%)`, color: "#000", fontSize: 20, fontWeight: 800, cursor: "pointer" }}>
        {busy ? "…" : "SPIN"}
      </button>
      <div style={{ fontSize: 11, opacity: .6, textAlign: "center", maxWidth: 300 }}>
        Pays: 3 of a kind CH 5x · LE 8x · BE 20x · ST 60x · 7 500x · CH CH any 3x
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense><Slot /></Suspense>;
}
