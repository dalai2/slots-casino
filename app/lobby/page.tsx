"use client";
import Link from "next/link";
import { useState } from "react";
import { BottomNav, BrandBar } from "@/components/ui";
import { GameArt } from "@/components/GameArt";
import { GAMES } from "@/lib/games";
import { useMe, when } from "@/lib/client";

const FILTERS = ["All", "New", "Jackpot", "3 reels"];

export default function Lobby() {
  const { me } = useMe();
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");
  const games = GAMES.filter(
    (g) => (filter === "All" || g.tags.includes(filter)) && g.name.toLowerCase().includes(q.toLowerCase()),
  );
  const last = me?.sessions[0];
  const lastGame = last ? GAMES.find((g) => g.id === last.gameId) : undefined;

  return (
    <main className="app">
      <BrandBar me={me} />
      <div className="body">
        {me === null ? <div className="card alert note">Browsing as a guest: demo play only. <Link href="/signup">Create an account</Link> to play with a balance.</div> : null}
        <label className="sr" htmlFor="q">Search game or provider</label>
        <input className="in" id="q" type="search" placeholder="Search game" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips" role="group" aria-label="Category">
          {FILTERS.map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
        {lastGame && last ? (
          <div className="stack">
            <h2 style={{ fontSize: 17 }}>Continue playing</h2>
            <Link className="tile card" href={`/games/${lastGame.id}`} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 10 }}>
              <div style={{ width: 56, flex: "none" }}><GameArt game={lastGame} small /></div>
              <div className="stack" style={{ gap: 0 }}><span style={{ fontWeight: 600 }}>{lastGame.name}</span><span className="lbl">{lastGame.provider} · {when(last.startedAt)}</span></div>
            </Link>
          </div>
        ) : null}
        <div className="grid3">
          {games.map((g) => (
            <Link key={g.id} className="tile" href={`/games/${g.id}`}>
              <GameArt game={g} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{g.name}</span>
              <span className="lbl" style={{ fontSize: 12 }}>{g.available ? g.provider : "Unavailable"}</span>
            </Link>
          ))}
        </div>
        {games.length === 0 ? <p className="lbl">No games match.</p> : null}
      </div>
      <BottomNav on="lobby" />
    </main>
  );
}
