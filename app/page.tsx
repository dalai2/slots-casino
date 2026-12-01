import Link from "next/link";

export default function AgeGate() {
  return (
    <main className="app" style={{ padding: "32px 24px", justifyContent: "space-between", gap: 24 }}>
      <div className="brand" style={{ fontSize: 20 }}>[BRAND]</div>
      <div className="stack" style={{ gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", border: "2px solid var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--display)", fontWeight: 700, fontSize: 22, color: "var(--accent)" }}>
          18+
        </div>
        <h1 style={{ fontSize: 32 }}>Adults only, 18 and over</h1>
        <p className="note" style={{ fontSize: 15 }}>
          This site offers games of chance. Confirm your age to enter. Signing up takes your phone number; we only ask for ID when you withdraw.
        </p>
        <p className="dev">Mockup: all money here is simulated. Nothing is charged or paid out.</p>
      </div>
      <div className="stack" style={{ gap: 12 }}>
        <Link className="btn" href="/signup">I am 18 or older</Link>
        <Link className="btn2" href="/login">I already have an account</Link>
        <a className="btn2" href="https://www.google.com" style={{ border: 0, color: "var(--muted)" }}>I&apos;m under 18, leave</a>
      </div>
      <footer className="stack" style={{ gap: 6, borderTop: "1px solid var(--line)", paddingTop: 16 }}>
        <span className="lbl">SEGOB permit [PERMIT NUMBER] · Operated by [LEGAL ENTITY]</span>
        <span className="lbl">Gambling stopped being fun? Call [HELPLINE] · <Link href="/account/break">Responsible gaming</Link></span>
      </footer>
    </main>
  );
}
