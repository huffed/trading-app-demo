/**
 * Shared statistics for round 1 (review/06-improvements.md). Same conventions as Phase 2 and 02a:
 * R = pnl / (equity_at_entry x risk%) (`nominalR`); intervals from the repo's circular block bootstrap
 * (`bootstrapStatBlock`, 10,000 resamples, seed 42) on trades in exit order; the one-sided 95% lower bound is
 * the lower end of the two-sided 90% interval; profit factor and drawdown on the fixed-risk path (R x risk% of
 * capital, in exit order), not the engine's compounded dollars.
 */
import { bootstrapStatBlock } from "../../../src/lib/stats/bootstrap";
import type { BacktestTrade } from "../../../src/lib/market-data/types";
import { mean, nominalR, sd } from "./harness";

export const ITER = 10_000;
export const SEED = 42;

export function normalCdf(x: number): number {
  // Abramowitz and Stegun 7.1.26, |error| < 1.5e-7.
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

/** Power of a one-sided 5% test of mean > 0 when the true mean is `mu`, with n independent observations of spread sigma. */
export function powerOneSided(mu: number, sigma: number, n: number): number {
  return normalCdf((mu * Math.sqrt(n)) / sigma - 1.6448536);
}

export function byExit<T extends BacktestTrade>(ts: T[]): T[] {
  return [...ts].sort((a, b) => a.exit_date.localeCompare(b.exit_date) || a.entry_date.localeCompare(b.entry_date));
}

export interface TradeStats {
  n: number;
  independent_bets: number;
  mean_r: number;
  sd_r: number;
  ci95: { lower: number; upper: number };
  lower_one_sided_95: number;
  win_rate_pct: number;
  pf: number;
  max_dd_pct: number;
  total_r: number;
  by_year: Record<string, { n: number; mean_r: number; total_r: number }>;
}

export function tradeStats<T extends BacktestTrade>(tradesIn: T[], capital: number, riskPct: number): TradeStats {
  const ts = byExit(tradesIn);
  const R = ts.map((t) => nominalR(t, capital, riskPct));
  const mR = (s: unknown[]): number => mean((s as T[]).map((t) => nominalR(t, capital, riskPct)));
  const b95 = bootstrapStatBlock(ts, mR, { n_iterations: ITER, ci_level: 0.95, seed: SEED });
  const b90 = bootstrapStatBlock(ts, mR, { n_iterations: ITER, ci_level: 0.9, seed: SEED });
  // Profit factor and drawdown on the fixed-risk path: each trade's R at a constant risk% of `capital`
  // (de-compounded; reviewer finding L2). Phase 2 and 02a summed the engine's compounded dollars instead.
  const wins = ts.filter((t) => t.pnl > 0);
  const winR = R.filter((r) => r > 0).reduce((a, b) => a + b, 0);
  const lossR = -R.filter((r) => r < 0).reduce((a, b) => a + b, 0);
  let cum = 0;
  let peak = 0;
  let mdd = 0;
  for (const r of R) {
    cum += (r * riskPct) / 100;
    peak = Math.max(peak, cum);
    mdd = Math.max(mdd, peak - cum);
  }
  const years = new Map<string, number[]>();
  ts.forEach((t, k) => {
    const y = t.entry_date.slice(0, 4);
    if (!years.has(y)) {
      years.set(y, []);
    }
    years.get(y)!.push(R[k]);
  });
  return {
    n: ts.length,
    independent_bets: new Set(ts.map((t) => t.entry_date)).size,
    mean_r: mean(R),
    sd_r: sd(R),
    ci95: { lower: b95.lower, upper: b95.upper },
    lower_one_sided_95: b90.lower,
    win_rate_pct: ts.length ? (100 * wins.length) / ts.length : 0,
    pf: lossR > 0 ? winR / lossR : Number.POSITIVE_INFINITY,
    max_dd_pct: 100 * mdd,
    total_r: R.reduce((a, b) => a + b, 0),
    by_year: Object.fromEntries([...years.entries()].sort().map(([y, xs]) => [y, { n: xs.length, mean_r: mean(xs), total_r: xs.reduce((a, b) => a + b, 0) }])),
  };
}

/** T0's three outcomes (the operator's amendment of 2026-12-14 to the decision table): passes when the one-sided 95%
 *  lower bound is above zero; fails when the mean is at or below zero; inconclusive when the mean is above zero and
 *  the bound is not. Inconclusive is treated as "fails" for what happens next, and reported as "not shown out of
 *  sample", never "no edge". */
export type T0Outcome = "passes" | "fails" | "inconclusive";
export function t0Outcome(meanR: number, lowerOneSided95: number): T0Outcome {
  if (lowerOneSided95 > 0) {
    return "passes";
  }
  return meanR <= 0 ? "fails" : "inconclusive";
}
export const T0_WORDS: Record<T0Outcome, string> = { passes: "passes", fails: "fails", inconclusive: "not shown out of sample" };

const DAY = 86_400_000;
const dayFloor = (ms: number): number => Math.floor(ms / DAY) * DAY;

interface Prepared {
  entryDayMs: number;
  exitDayMs: number;
  pnlRet: number;
  maeRet: number;
}

/** One challenge phase from `startMs`, exactly as pinned-eval `runUntilTarget` walks one start: UTC days,
 *  realized pnl on the exit day, floating MAE of open positions, static max-loss floor, daily drop on floating
 *  equity, pass on realized equity. Only trades entered on or after the start count. */
function phase(prepared: Prepared[], startMs: number, lastMs: number, profitPct: number, mlPct: number, dlPct: number): { outcome: "pass" | "ml" | "dl" | null; dayMs: number } {
  const active = prepared.filter((t) => t.entryDayMs >= startMs);
  const byExitDay = new Map<number, number>();
  for (const t of active) {
    byExitDay.set(t.exitDayMs, (byExitDay.get(t.exitDayMs) ?? 0) + t.pnlRet);
  }
  let realized = 0;
  let prevFloat = 1;
  for (let d = startMs; d <= lastMs; d += DAY) {
    realized += byExitDay.get(d) ?? 0;
    let openMae = 0;
    for (const t of active) {
      if (t.entryDayMs <= d && t.exitDayMs > d) {
        openMae += t.maeRet;
      }
    }
    const realizedEq = 1 + realized;
    const floatEq = realizedEq - openMae;
    const drop = prevFloat - floatEq;
    prevFloat = floatEq;
    if (floatEq <= 1 - mlPct / 100) {
      return { outcome: "ml", dayMs: d };
    }
    if (drop > dlPct / 100) {
      return { outcome: "dl", dayMs: d };
    }
    if (realizedEq >= 1 + profitPct / 100) {
      return { outcome: "pass", dayMs: d };
    }
  }
  return { outcome: null, dayMs: lastMs };
}

export interface ChallengeYear {
  start: string;
  phase1: { outcome: string; day: string | null };
  phase2: { outcome: string; day: string | null } | null;
  at_12_months: string;
  at_24_months: string;
}

/** FTMO 2-Step from 1 January of each year: Phase 1 +10%, then Phase 2 +5% from the next day, both with the
 *  10% static floor and the 5% daily limit. Status at 12 and 24 months: funded, failed (phase, kind) or running;
 *  "running (data ends <date>)" when the horizon passes the last day new entries exist. */
export function challengeByYear<T extends BacktestTrade>(trades: T[], capital: number, years: number[], newEntriesEndMs: number, lastExitMs: number): ChallengeYear[] {
  const prepared: Prepared[] = trades.map((t) => {
    const eq = t.equity_at_entry != null && t.equity_at_entry > 0 ? t.equity_at_entry : capital;
    return { entryDayMs: dayFloor(Date.parse(t.entry_date)), exitDayMs: dayFloor(Date.parse(t.exit_date)), pnlRet: t.pnl / eq, maeRet: (t.mae ?? 0) / eq };
  });
  const lastMs = dayFloor(lastExitMs);
  const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
  return years.map((y) => {
    const s = Date.UTC(y, 0, 1);
    const p1 = phase(prepared, s, lastMs, 10, 10, 5);
    const p2 = p1.outcome === "pass" ? phase(prepared, p1.dayMs + DAY, lastMs, 5, 10, 5) : null;
    const status = (months: number): string => {
      const h = s + Math.round(months * 30.44) * DAY;
      if (p1.outcome && p1.outcome !== "pass" && p1.dayMs <= h) {
        return `failed in phase 1 (${p1.outcome === "ml" ? "max loss" : "daily loss"}, ${iso(p1.dayMs)})`;
      }
      if (p2 && p2.outcome === "pass" && p2.dayMs <= h) {
        return `funded (${iso(p2.dayMs)})`;
      }
      if (p2 && p2.outcome && p2.outcome !== "pass" && p2.dayMs <= h) {
        return `failed in phase 2 (${p2.outcome === "ml" ? "max loss" : "daily loss"}, ${iso(p2.dayMs)})`;
      }
      if (h >= newEntriesEndMs) {
        return `running (data ends ${iso(newEntriesEndMs - DAY)})`;
      }
      return p1.outcome === "pass" && p1.dayMs <= h ? "running (phase 2)" : "running (phase 1)";
    };
    return {
      start: iso(s),
      phase1: { outcome: p1.outcome ?? "unresolved", day: p1.outcome ? iso(p1.dayMs) : null },
      phase2: p2 ? { outcome: p2.outcome ?? "unresolved", day: p2.outcome ? iso(p2.dayMs) : null } : null,
      at_12_months: status(12),
      at_24_months: status(24),
    };
  });
}
