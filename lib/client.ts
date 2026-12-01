"use client";
import { useCallback, useEffect, useState } from "react";
import type { PublicPlayer } from "./store";

export type ApiResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string };

export async function api<T = Record<string, unknown>>(path: string, body?: object): Promise<ApiResult<T>> {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return (await res.json()) as ApiResult<T>;
}

export function mxn(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "—";
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" }).replace("US", "");
}

export function signed(cents: number): string {
  return (cents < 0 ? "−" : "+") + mxn(Math.abs(cents));
}

/** Parses "$1,250.50" or "1250" into cents. */
export function toCents(text: string): number {
  const n = Number(text.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function when(t: number): string {
  return new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function useMe(pollMs = 0) {
  const [me, setMe] = useState<PublicPlayer | null | undefined>(undefined);
  const refresh = useCallback(async () => {
    const r = await api<{ player: PublicPlayer | null }>("/api/me");
    if (r.ok) setMe(r.player);
  }, []);
  useEffect(() => {
    refresh();
    if (!pollMs) return;
    const t = setInterval(refresh, pollMs);
    return () => clearInterval(t);
  }, [refresh, pollMs]);
  return { me, refresh };
}
