import Link from "next/link";
import { notFound } from "next/navigation";
import { GameArt } from "@/components/GameArt";
import { game } from "@/lib/games";
import { theoreticalRtp } from "@/lib/provider";

function money(c: number) {
  return `$${(c / 100).toFixed(2)}`;
}

export default async function GameDetails({ params }: { params: Promise<{ id: string }> }) {
  const g = game((await params).id);
  if (!g) notFound();
  const rtp = (theoreticalRtp() * 100).toFixed(1);

  return (
    <main className="app">
      <header className="top">
        <Link href="/lobby" style={{ textDecoration: "none", minHeight: 44, display: "flex", alignItems: "center" }}>Lobby</Link>
        <span />
      </header>
      <div className="body">
        <GameArt game={g} tall />
        <div className="stack" style={{ gap: 2 }}>
          <h1>{g.name}</h1>
          <span className="lbl">{g.provider} · {g.reels} reels · {g.lines} line</span>
        </div>
        <div className="grid2" style={{ gap: 10 }}>
          <div className="card" style={{ gap: 2, padding: 12 }}><span className="lbl">Theoretical RTP</span><span style={{ fontWeight: 600 }}>{rtp} %</span></div>
          <div className="card" style={{ gap: 2, padding: 12 }}><span className="lbl">Volatility</span><span style={{ fontWeight: 600 }}>{g.volatility}</span></div>
          <div className="card" style={{ gap: 2, padding: 12 }}><span className="lbl">Bet per spin</span><span style={{ fontWeight: 600 }}>{money(g.minBet)} – {money(g.maxBet)}</span></div>
          <div className="card" style={{ gap: 2, padding: 12 }}><span className="lbl">Max win</span><span style={{ fontWeight: 600 }}>500x the bet</span></div>
        </div>
        <p className="lbl">
          RTP is an average over millions of spins, not what you&apos;ll get back in one session. Every spin is independent: losing several in a row doesn&apos;t make the next one more likely to win.
        </p>
        {!g.available ? <p className="err">The provider has this game in maintenance.</p> : null}
        <div className="grow" />
        <Link className="btn" href={`/play/${g.id}?mode=real`}>Play</Link>
        <Link className="btn2" href={`/play/${g.id}?mode=demo`}>Try free (demo)</Link>
      </div>
    </main>
  );
}
