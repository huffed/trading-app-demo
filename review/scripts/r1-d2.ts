/**
 * Round 1, D2 (review/06-improvements.md §D2): the stack against three fixed comparators, on daily returns,
 * in each period (in-sample from the first session where all comparators are defined to 2026-07-09; the
 * hold-out S to 2014-12-31). A benchmark of the stack, not a search for a trend rule: no parameter is varied.
 *  - Stack: the deployed sibling-aware union at $100K / 0.42% (Phase 2's run in-sample, T0's run on the
 *    hold-out), swap A, marked to market at each New York session close and de-compounded by each trade's
 *    equity at entry; spread (and commission) on the exit session; each rollover's swap on the session it ends.
 *  - BH: long gold every session.
 *  - BIAS: long in session k when the engine's own daily_bias (detectDailyBias, 20 sessions) on the sessions up
 *    to k-1 is bullish, flat otherwise.
 *  - MA100: long in session k when the 100-session simple average of closes up to k-1 is above the one up to
 *    k-2, flat otherwise.
 *  Comparators pay 0.9 bp each time they go long or flat (the engine's 0.5 bp slippage plus 0.4 bp spread a
 *  side) and swap A on every rollover they hold through.
 * For each comparator: its annualised Sharpe; the stack's annualised Sharpe; the scale k = sd(stack)/sd(comp)
 * that matches volatility; the stack's excess e = stack - k x comp, annualised, with the circular block
 * bootstrap (10,000, seed 7, default block) two-sided 95% interval and one-sided 95% lower bound; and the
 * correlation. "The stack beats the comparator" when that lower bound is above zero.
 * Reproduce: pnpm exec tsx review/scripts/r1-d2.ts   → review/results/r1-d2.json
 */
import { writeFileSync } from "node:fs";
import type { BacktestTrade, PriceBar } from "../../src/lib/market-data/types";
import { detectDailyBias } from "../../src/lib/patterns/daily-bias";
import { bootstrapStatBlock } from "../../src/lib/stats/bootstrap";
import { pearson } from "../../scripts/canonical/lib/pinned-eval";
import { rollovers, SWAP_FRACTION } from "./lib/ftmo";
import { dateIndexOf, loadDeployedMembers, mean, runSiblingAware, sd, type Member } from "./lib/harness";
import { HOLDOUT, HOLDOUT_DECISIONS, holdoutDailyRaw, holdoutMembers, holdoutSeries, inHoldout, meanHeadlineSpread, postHocSpreadBps, runSpreadBps } from "./lib/holdout";
import { holdoutChecks } from "./lib/r1-checks";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { simulateLong } from "./lib/replica";
import { swapRows } from "./lib/swap";

const CAP = 100_000;
const RISK = 0.42;
const SWITCH_COST = 0.9 / 10_000;
type T = BacktestTrade & { algo: string };

interface Period {
  key: string;
  h4: PriceBar[];
  raw: PriceBar[]; // start-stamped session dailies
  members: Member[];
  trades: T[];
  firstSession: number; // index into raw
  lastSessionExclusive: number;
  /** A comparator's cost each time it goes long or flat: slippage plus the period's spread, a side (reviewer M3). */
  switchCost: number;
  /** Extra spread a side (bp) charged after the run on a stack trade entered at `date` (per-year spread). */
  postSpreadBps: (date: string) => number;
}

function periodReturns(p: Period): Record<string, unknown> {
  const opens = p.raw.map((b) => Date.parse(b.date));
  const close = p.raw.map((b) => b.close);
  const sessionOf = (ms: number): number => {
    let lo = 0;
    let hi = opens.length - 1;
    if (ms < opens[0]) {
      return -1;
    }
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (opens[mid] <= ms) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return lo;
  };
  const n = p.raw.length;
  const stack = new Array(n).fill(0);
  const idx = dateIndexOf(p.h4);
  const rulesOf = new Map(p.members.map((m) => [m.label, m.rules]));
  const rows = swapRows(p.trades, rulesOf, p.h4, idx, CAP, RISK);
  let identityMax = 0;
  p.trades.forEach((t, k) => {
    const rules = rulesOf.get(t.algo)!;
    const sim = simulateLong(rules, p.h4, idx.get(t.entry_date)!);
    if (!sim) {
      throw new Error(`no replica exit for ${t.algo} ${t.entry_date}`);
    }
    const eq = t.equity_at_entry ?? CAP;
    const notional = rows[k].notional;
    const qty = notional / t.entry_price;
    const fillMs = Date.parse(t.entry_date) + 4 * 3_600_000;
    const exitMs = Date.parse(p.h4[sim.exitIdx].date);
    const kf = sessionOf(fillMs);
    const kx = sessionOf(exitMs);
    const contrib = new Map<number, number>();
    const add = (s: number, v: number): void => {
      contrib.set(s, (contrib.get(s) ?? 0) + v);
    };
    if (kf === kx) {
      add(kf, qty * (t.exit_price - t.entry_price));
    } else {
      add(kf, qty * (close[kf] - t.entry_price));
      for (let s = kf + 1; s < kx; s++) {
        add(s, qty * (close[s] - close[s - 1]));
      }
      add(kx, qty * (t.exit_price - close[kx - 1]));
    }
    const pf = rules.prop_firm;
    add(kx, -notional * (2 * (pf?.spread_bps ?? 0)) / 10_000 - notional * (2 * (pf?.commission_pct ?? 0)) / 100);
    const post = (notional * 2 * p.postSpreadBps(t.entry_date)) / 10_000;
    add(kx, -post);
    let swap = 0;
    for (const r of rows[k].charged) {
      const c = r.units * SWAP_FRACTION * notional;
      swap += c;
      add(sessionOf(r.ms - 1), -c);
    }
    let total = 0;
    for (const [s, v] of contrib) {
      stack[s] += v / eq;
      total += v;
    }
    identityMax = Math.max(identityMax, Math.abs(total - (t.pnl - post - swap)));
  });

  const rolls = rollovers(opens[0], opens[n - 1]);
  const rollUnitsAtSession = new Array(n).fill(0);
  for (const r of rolls) {
    rollUnitsAtSession[sessionOf(r.ms - 1)] += r.units;
  }
  const comp = (pos: number[]): number[] => {
    const out = new Array(n).fill(0);
    for (let k = 1; k < n; k++) {
      let r = pos[k] * (close[k] / close[k - 1] - 1);
      if (pos[k] !== pos[k - 1]) {
        r -= p.switchCost;
      }
      if (pos[k] === 1 && k + 1 < n && pos[k + 1] === 1) {
        r -= rollUnitsAtSession[k] * SWAP_FRACTION;
      }
      out[k] = r;
    }
    return out;
  };
  const bhPos = new Array(n).fill(1);
  bhPos[0] = 0;
  const biasPos = p.raw.map((_, k) => (k >= 21 && detectDailyBias(p.raw.slice(0, k), 20).details?.bias === "bullish" ? 1 : 0));
  const sma = (k: number): number => mean(close.slice(k - 100, k));
  const maPos = p.raw.map((_, k) => (k >= 102 && sma(k) > sma(k - 1) ? 1 : 0));
  const comps = { BH: comp(bhPos), BIAS: comp(biasPos), MA100: comp(maPos) };

  const lo = p.firstSession;
  const hi = p.lastSessionExclusive;
  const s = stack.slice(lo, hi);
  const years = (opens[hi - 1] - opens[lo]) / (365.25 * 86_400_000);
  const spy = s.length / years;
  const sharpe = (xs: number[]): number => (mean(xs) / sd(xs)) * Math.sqrt(spy);
  const result: Record<string, unknown> = {
    period: p.key,
    sessions: s.length,
    first_session: p.raw[lo].date,
    last_session: p.raw[hi - 1].date,
    sessions_per_year: spy,
    stack: { sharpe: sharpe(s), annual_return_pct: mean(s) * spy * 100, annual_vol_pct: sd(s) * Math.sqrt(spy) * 100, sessions_exposed: s.filter((x) => x !== 0).length },
    mtm_identity_max_abs_usd: identityMax,
  };
  for (const [name, series] of Object.entries(comps)) {
    const c = series.slice(lo, hi);
    const k = sd(s) / sd(c);
    const e = s.map((x, j) => x - k * c[j]);
    const meanE = (xs: unknown[]): number => mean(xs as number[]) * spy;
    const b95 = bootstrapStatBlock(e, meanE, { n_iterations: 10_000, ci_level: 0.95, seed: 7 });
    const b90 = bootstrapStatBlock(e, meanE, { n_iterations: 10_000, ci_level: 0.9, seed: 7 });
    const pos = name === "BH" ? bhPos : name === "BIAS" ? biasPos : maPos;
    result[name] = {
      sharpe: sharpe(c),
      annual_return_pct_unscaled: mean(c) * spy * 100,
      share_of_sessions_long: pos.slice(lo, hi).filter((x) => x === 1).length / s.length,
      scale_k: k,
      stack_excess_annual_pct: meanE(e) * 100,
      ci95_pct: [b95.lower * 100, b95.upper * 100],
      lower_one_sided_95_pct: b90.lower * 100,
      stack_beats: b90.lower > 0,
      correlation: pearson(s, c),
    };
  }
  return result;
}

async function main(): Promise<void> {
  const base = await loadDeployedMembers();
  // Hold-out first, so that a pending decision or a failed check stops the script before anything is computed.
  const ho = holdoutSeries();
  const hoRaw = holdoutDailyRaw();
  const hoMembers = holdoutMembers(base, runSpreadBps("headline"), 0);
  const hoAll = runSiblingAware(hoMembers, ho.h4, ho.daily, CAP, { uniformRisk: RISK }).union as T[];
  const checks = holdoutChecks(hoMembers, ho.h4, ho.daily, hoAll);
  if (!checks.ok) {
    writeFileSync("review/results/r1-d2.json", JSON.stringify({ stopped: "hold-out mechanics checks failed; nothing computed", checks, generated_at: new Date().toISOString() }, null, 1));
    console.error(JSON.stringify(checks, null, 1));
    process.exit(2);
  }
  const first = hoRaw.findIndex((b) => b.date >= HOLDOUT.start);
  const last = hoRaw.findIndex((_, k) => k + 1 < hoRaw.length && hoRaw[k + 1].date > HOLDOUT.endExclusive);
  if (first < 102) {
    throw new Error("hold-out window starts before MA100 is defined");
  }
  // Comparators' switch cost on the hold-out: slippage 0.5 bp plus the hold-out's spread a side. Under the per-year
  // spread, the mean of the eight yearly headline spreads stands for the whole period (comparators trade rarely).
  const hoSwitchCost = (0.5 + (HOLDOUT_DECISIONS.spread === "per-year" ? meanHeadlineSpread() : HOLDOUT.spreadBpsHeadline)) / 10_000;
  // In-sample.
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const raw = loadPinnedFile(CANONICAL_PINS.d).bars;
  const inUnion = runSiblingAware(base, h4, sessionDaily(raw), CAP, { uniformRisk: RISK }).union as T[];
  // In-sample window: from the first session where MA100's slope is defined (index 102) to the pin's end.
  const inSample = periodReturns({ key: "in_sample", h4, raw, members: base, trades: inUnion, firstSession: 102, lastSessionExclusive: raw.length, switchCost: SWITCH_COST, postSpreadBps: () => 0 });
  // Hold-out window: sessions that start at or after S and close (the next session's start) by 2015-01-01.
  const holdout = periodReturns({ key: "holdout", h4: ho.h4, raw: hoRaw, members: hoMembers, trades: hoAll.filter((t) => inHoldout(t.entry_date)), firstSession: first, lastSessionExclusive: last < 0 ? hoRaw.length : last, switchCost: hoSwitchCost, postSpreadBps: (d) => postHocSpreadBps(d, "headline") });
  const out = { in_sample: inSample, holdout, generated_at: new Date().toISOString() };
  writeFileSync("review/results/r1-d2.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
