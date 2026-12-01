# slots-casino

Playable mockup of a slots casino for Mexico: the frontend designed in
https://claude.ai/artifact/KNhx7FEz4ScJzgcwdDgJmR, with a simulated backend.
**No real money moves.** Every account lives in memory and disappears when the
server restarts.

```
npm install
npm run dev        # http://localhost:3400
```

## What works

- Age gate, sign-up with phone + password + date of birth (18+ checked), SMS
  code (no SMS is sent: the mockup shows the code on screen), log in.
- Wallet, deposits by SPEI, debit card or USDT (TRC-20). USDT shows a personal
  address and a 15-minute rate; "I've sent it" simulates the chain.
- Lobby, game page with the RTP computed from the paytable, demo and
  real-money play.
- A toy provider (`/provider/play`, `app/api/provider/spin`) that calls the
  operator's **seamless wallet** (`app/api/wallet/callback`) with signed,
  idempotent debit / credit / rollback, as an aggregator would.
- Operator frame around the game: balance, session clock, net result, loss
  limit left, reminder sheet, pause.
- Withdrawal by USDT or SPEI. ID + selfie + proof of account ownership (or
  wallet confirmation for USDT) only on the first withdrawal or a new
  destination. Status advances on its own (review 20 s, sent, received).
- Limits (monthly deposit, daily loss, session length, reminder): lowering
  applies now, raising waits 24 h. Breaks and self-exclusion block play and
  deposits but not withdrawals. History with CSV export. Opt-in welcome bonus
  with wagering requirement.

## Layout

- `lib/store.ts`: in-memory data and rules (limits, breaks, bonus, payouts).
- `lib/provider.ts`: RNG, paytable, callback signing.
- `app/api/*`: operator API (`auth`, `cashier`, `account`, `games/launch`,
  `wallet/callback`) and the provider's `provider/spin`.
- `app/*/page.tsx`: one route per screen of the design.

## Not done

Database, real SMS, real KYC vendor, real chain watcher, real aggregator, a
license. See `docs/estado.md`.
