// In-memory backend for the mockup. One process, no database: restarting the
// dev server wipes every player. Money is integer cents of MXN throughout.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

export type TxKind =
  | "deposit"
  | "withdrawal"
  | "bet"
  | "win"
  | "rollback"
  | "bonus";

export interface Tx {
  id: string;
  kind: TxKind;
  amount: number; // cents, signed from the player's point of view
  at: number;
  note: string;
  gameId?: string;
  roundId?: string;
}

export interface Limits {
  depositMonthly: number | null; // cents
  lossDaily: number | null; // cents
  sessionMinutes: number | null;
  reminderMinutes: number;
}

export interface PendingLimit {
  field: keyof Limits;
  value: number | null;
  effectiveAt: number;
}

export interface Withdrawal {
  id: string;
  amount: number;
  method: "spei" | "usdt";
  destination: string;
  usdt?: number;
  status: "review" | "sent" | "received";
  txHash?: string;
  at: number;
}

export interface UsdtIntent {
  id: string;
  address: string;
  mxn: number;
  usdt: number;
  rate: number;
  expiresAt: number;
  confirmations: number;
  credited: boolean;
}

export interface GameSession {
  token: string;
  gameId: string;
  startedAt: number;
  expiresAt: number;
  wagered: number;
  won: number;
}

export interface Player {
  id: string;
  phone: string;
  passwordHash: string;
  dob: string;
  phoneVerified: boolean;
  otp: { code: string; expiresAt: number; attempts: number } | null;
  balance: number; // withdrawable cents
  bonus: number; // bonus cents, not withdrawable
  bonusWagerLeft: number;
  bonusArmed: boolean; // welcome bonus opted in, waiting for the next deposit
  kyc: "none" | "approved";
  payoutDestinations: string[]; // verified destinations
  limits: Limits;
  pendingLimits: PendingLimit[];
  breakUntil: number | null;
  closed: boolean;
  promoOptIn: boolean;
  txs: Tx[];
  withdrawals: Withdrawal[];
  usdtAddress: string;
  usdtIntents: UsdtIntent[];
  sessions: GameSession[];
}

interface Db {
  players: Map<string, Player>;
  bySession: Map<string, string>; // cookie sid -> player id
  byPhone: Map<string, string>;
  byToken: Map<string, { playerId: string; session: GameSession }>;
  seenProviderTx: Map<string, { ok: boolean; balance: number; code?: string }>;
}

const g = globalThis as unknown as { __slotsDb?: Db };
export const db: Db =
  g.__slotsDb ??
  (g.__slotsDb = {
    players: new Map(),
    bySession: new Map(),
    byPhone: new Map(),
    byToken: new Map(),
    seenProviderTx: new Map(),
  });

export const MIN_DEPOSIT = 100_00;
export const USDT_RATE_CENTS = 1750; // simulated: 1 USDT = $17.50 MXN
export const USDT_CONFIRMATIONS = 20;
export const LAUNCH_TTL_MS = 30 * 60_000;
const LIMIT_RAISE_DELAY_MS = 24 * 3600_000;

export function id(prefix: string): string {
  return `${prefix}_${randomBytes(6).toString("hex")}`;
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function fakeTronAddress(): string {
  let s = "T";
  for (let i = 0; i < 33; i++) s += B58[randomInt(B58.length)];
  return s;
}

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(pw, salt, 32).toString("hex")}`;
}

export function checkPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  const got = scryptSync(pw, Buffer.from(salt, "hex"), 32);
  return timingSafeEqual(got, Buffer.from(hash, "hex"));
}

export function newOtp(): { code: string; expiresAt: number; attempts: number } {
  return {
    code: String(randomInt(0, 1_000_000)).padStart(6, "0"),
    expiresAt: Date.now() + 10 * 60_000,
    attempts: 0,
  };
}

export function createPlayer(phone: string, password: string, dob: string, promoOptIn: boolean): Player {
  const p: Player = {
    id: id("pl"),
    phone,
    passwordHash: hashPassword(password),
    dob,
    phoneVerified: false,
    otp: newOtp(),
    balance: 0,
    bonus: 0,
    bonusWagerLeft: 0,
    bonusArmed: false,
    kyc: "none",
    payoutDestinations: [],
    limits: { depositMonthly: null, lossDaily: null, sessionMinutes: null, reminderMinutes: 60 },
    pendingLimits: [],
    breakUntil: null,
    closed: false,
    promoOptIn,
    txs: [],
    withdrawals: [],
    usdtAddress: fakeTronAddress(),
    usdtIntents: [],
    sessions: [],
  };
  db.players.set(p.id, p);
  db.byPhone.set(phone, p.id);
  return p;
}

export function addTx(p: Player, tx: Omit<Tx, "id" | "at">): Tx {
  const full = { ...tx, id: id("tx"), at: Date.now() };
  p.txs.unshift(full);
  return full;
}

// ---- derived numbers -------------------------------------------------------

function startOfDay(t = Date.now()): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function startOfMonth(t = Date.now()): number {
  const d = new Date(t);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function depositedThisMonth(p: Player): number {
  const from = startOfMonth();
  return p.txs.filter((t) => t.kind === "deposit" && t.at >= from).reduce((s, t) => s + t.amount, 0);
}

/** Net loss today from play (bets minus wins, rollbacks undo bets). Positive = lost. */
export function lossToday(p: Player): number {
  const from = startOfDay();
  return -p.txs
    .filter((t) => (t.kind === "bet" || t.kind === "win" || t.kind === "rollback") && t.at >= from)
    .reduce((s, t) => s + t.amount, 0);
}

export function applyPendingLimits(p: Player): void {
  const now = Date.now();
  p.pendingLimits = p.pendingLimits.filter((c) => {
    if (c.effectiveAt > now) return true;
    (p.limits[c.field] as number | null) = c.value;
    return false;
  });
}

/** Lowering applies now; raising or removing waits 24 h. */
export function setLimit(p: Player, field: keyof Limits, value: number | null): "now" | "pending" {
  const current = p.limits[field];
  const isLower =
    value !== null && (current === null || (typeof current === "number" && value <= current));
  p.pendingLimits = p.pendingLimits.filter((c) => c.field !== field);
  if (field === "reminderMinutes" || isLower) {
    (p.limits[field] as number | null) = value;
    return "now";
  }
  p.pendingLimits.push({ field, value, effectiveAt: Date.now() + LIMIT_RAISE_DELAY_MS });
  return "pending";
}

export function onBreak(p: Player): boolean {
  return p.closed || (p.breakUntil !== null && p.breakUntil > Date.now());
}

// Simulated welcome bonus, shown in the UI as such.
export const BONUS = { pct: 100, cap: 1000_00, wagerX: 30, days: 7, maxBet: 50_00 };

/** Mock payout rail: review 20 s, sent at 20 s, received at 40 s. */
export function advanceWithdrawals(p: Player): void {
  const now = Date.now();
  for (const w of p.withdrawals) {
    const age = now - w.at;
    if (w.status === "review" && age > 20_000) {
      w.status = "sent";
      w.txHash = w.method === "usdt" ? randomBytes(32).toString("hex") : `SPEI${randomInt(1e9)}`;
    }
    if (w.status === "sent" && age > 40_000) w.status = "received";
  }
}

export function publicPlayer(p: Player) {
  applyPendingLimits(p);
  advanceWithdrawals(p);
  const loss = lossToday(p);
  return {
    phone: p.phone.replace(/.(?=.{4})/g, "•"),
    phoneVerified: p.phoneVerified,
    balance: p.balance,
    bonus: p.bonus,
    bonusWagerLeft: p.bonusWagerLeft,
    bonusArmed: p.bonusArmed,
    kyc: p.kyc,
    payoutDestinations: p.payoutDestinations,
    limits: p.limits,
    pendingLimits: p.pendingLimits,
    depositedThisMonth: depositedThisMonth(p),
    lossToday: loss,
    breakUntil: p.breakUntil,
    closed: p.closed,
    onBreak: onBreak(p),
    usdtAddress: p.usdtAddress,
    usdtRate: USDT_RATE_CENTS,
    usdtConfirmations: USDT_CONFIRMATIONS,
    txs: p.txs.slice(0, 50),
    withdrawals: p.withdrawals,
    sessions: p.sessions.slice(-20).reverse(),
  };
}

export type PublicPlayer = ReturnType<typeof publicPlayer>;
