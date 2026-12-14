/**
 * Round 1, D1 (review/06-improvements.md §D1): placebo entries. Is the pattern entry worth anything over a
 * random entry taken under the same gates, with the same stop, target and exits?
 * For each period (in-sample 2015 to 2026-07-09; the hold-out S to 2014-12-31) and each of the five members:
 *  - the deployed entries are the member's trades in the sibling-aware union (Phase 2 / T0 runs);
 *  - the placebo pool is every bar where the member's NON-pattern gates pass (lib/replica.ts `eligibleBars`:
 *    ATR liquidity, spread proxy, regime/ADX filters, daily_bias), in the same period;
 *  - every trade, deployed or placebo, is simulated by the engine's own exit functions (lib/replica.ts,
 *    validated on all 862 in-sample trades by r1-gates G1), and scored in R per unit notional with swap A.
 * Two nulls, 2,000 draws each (seeded):
 *  - N1, month-matched: each member's draw holds, for every calendar month, as many random eligible bars
 *    as the member has deployed entries that month;
 *  - N2, month- and slot-matched (PRIMARY): each deployed entry is replaced by a random eligible bar of the
 *    same member, the same month and the same 4h slot of the New York day (bar open hour in New York);
 *    if that pool is used up, the draw falls back to the month pool, and the fallbacks are counted.
 * Sampling is without replacement within a draw. The statistic is the mean R with swap A over all members'
 * trades; the deployed figure is compared with the 2,000 placebo means. D1 passes in a period when the
 * one-sided p-value, (1 + #draws with mean >= deployed) / 2,001, is below 0.05 on N2.
 * Reproduce: pnpm exec tsx review/scripts/r1-d1.ts   → review/results/r1-d1.json
 */
import { writeFileSync } from "node:fs";
import type { BacktestTrade, PriceBar } from "../../src/lib/market-data/types";
import { zoneOffsetMinutes } from "./lib/ftmo";
import { dateIndexOf, loadDeployedMembers, mean, runSiblingAware, type Member } from "./lib/harness";
import { HOLDOUT, holdoutSeries, inHoldout, withCosts } from "./lib/holdout";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { eligibleBars, simulateLong, swapR } from "./lib/replica";

const CAP = 100_000;
const RISK = 0.42;
const DRAWS = 2000;
type T = BacktestTrade & { algo: string };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const monthOf = (date: string): string => date.slice(0, 7);
const slotOf = (date: string): number => {
  const ms = Date.parse(date);
  return new Date(ms + zoneOffsetMinutes("America/New_York", ms) * 60_000).getUTCHours();
};

interface PeriodInput {
  key: string;
  h4: PriceBar[];
  daily: PriceBar[];
  members: Member[];
  trades: T[];
  inRange: (date: string) => boolean;
}

function runPeriod(p: PeriodInput, seed: number): Record<string, unknown> {
  const idx = dateIndexOf(p.h4);
  const rng = mulberry32(seed);
  const deployedR: number[] = [];
  const perMember: Record<string, unknown> = {};
  // Per member: outcome of every eligible in-range bar, and the deployed entries' months and slots.
  const pools = new Map<string, { byMonth: Map<string, number[]>; bySlot: Map<string, number[]>; rOf: Map<number, number>; need: Array<{ month: string; slot: number }> }>();
  for (const m of p.members) {
    const elig = eligibleBars(m.rules, p.h4, p.daily);
    const rOf = new Map<number, number>();
    const byMonth = new Map<string, number[]>();
    const bySlot = new Map<string, number[]>();
    for (let i = 0; i < p.h4.length; i++) {
      if (!elig[i] || !p.inRange(p.h4[i].date)) {
        continue;
      }
      const s = simulateLong(m.rules, p.h4, i);
      if (!s) {
        continue;
      }
      rOf.set(i, s.r - swapR(s, "A"));
      const mo = monthOf(p.h4[i].date);
      const key = `${mo}|${slotOf(p.h4[i].date)}`;
      if (!byMonth.has(mo)) {
        byMonth.set(mo, []);
      }
      byMonth.get(mo)!.push(i);
      if (!bySlot.has(key)) {
        bySlot.set(key, []);
      }
      bySlot.get(key)!.push(i);
    }
    const mine = p.trades.filter((t) => t.algo === m.label);
    const need = mine.map((t) => ({ month: monthOf(t.entry_date), slot: slotOf(t.entry_date) }));
    const dR = mine.map((t) => {
      const i = idx.get(t.entry_date)!;
      const s = simulateLong(m.rules, p.h4, i);
      if (!s) {
        throw new Error(`deployed trade did not resolve in the replica: ${m.label} ${t.entry_date}`);
      }
      return s.r - swapR(s, "A");
    });
    deployedR.push(...dR);
    pools.set(m.label, { byMonth, bySlot, rOf, need });
    perMember[m.label] = { deployed_n: mine.length, deployed_mean_r_A: mean(dR), eligible_bars_in_range: rOf.size };
  }
  const deployedMean = mean(deployedR);

  const pick = (pool: number[], used: Set<number>): number | null => {
    const free = pool.filter((i) => !used.has(i));
    if (free.length === 0) {
      return null;
    }
    return free[Math.floor(rng() * free.length)];
  };

  const draw = (matchSlot: boolean): { mean: number; fallbacks: number; withReplacement: number } => {
    const rs: number[] = [];
    let fallbacks = 0;
    let withReplacement = 0;
    for (const m of p.members) {
      const pl = pools.get(m.label)!;
      const used = new Set<number>();
      for (const n of pl.need) {
        let i: number | null = null;
        if (matchSlot) {
          i = pick(pl.bySlot.get(`${n.month}|${n.slot}`) ?? [], used);
          if (i === null) {
            fallbacks++;
          }
        }
        if (i === null) {
          i = pick(pl.byMonth.get(n.month) ?? [], used);
        }
        if (i === null) {
          const pool = pl.byMonth.get(n.month) ?? [];
          if (pool.length === 0) {
            throw new Error(`${m.label}: no eligible bar in ${n.month}`);
          }
          i = pool[Math.floor(rng() * pool.length)];
          withReplacement++;
        }
        used.add(i);
        rs.push(pl.rOf.get(i)!);
      }
    }
    return { mean: mean(rs), fallbacks, withReplacement };
  };

  const summarise = (matchSlot: boolean): Record<string, unknown> => {
    const means: number[] = [];
    let fallbacks = 0;
    let withReplacement = 0;
    for (let d = 0; d < DRAWS; d++) {
      const x = draw(matchSlot);
      means.push(x.mean);
      fallbacks += x.fallbacks;
      withReplacement += x.withReplacement;
    }
    const s = [...means].sort((a, b) => a - b);
    const q = (f: number): number => s[Math.min(s.length - 1, Math.floor(f * s.length))];
    const atLeast = means.filter((x) => x >= deployedMean).length;
    const p = (1 + atLeast) / (1 + DRAWS);
    return { draws: DRAWS, mean_of_means: mean(means), p05: q(0.05), p50: q(0.5), p95: q(0.95), p99: q(0.99), p_value_one_sided: p, deployed_above_p95: deployedMean > q(0.95), fallbacks_to_month_pool: fallbacks, draws_with_replacement: withReplacement };
  };

  const n1 = summarise(false);
  const n2 = summarise(true);
  return {
    period: p.key,
    deployed: { n: deployedR.length, mean_r_A: deployedMean },
    N1_month_matched: n1,
    N2_month_and_slot_matched_PRIMARY: n2,
    passes_on_primary: (n2.p_value_one_sided as number) < 0.05,
    per_member: perMember,
  };
}

async function main(): Promise<void> {
  const base = await loadDeployedMembers();
  // In-sample: canonical pins, harness costs, the Phase 2 union.
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const daily = sessionDaily(loadPinnedFile(CANONICAL_PINS.d).bars);
  const inUnion = runSiblingAware(base, h4, daily, CAP, { uniformRisk: RISK }).union as T[];
  const inSample = runPeriod({ key: "in_sample_2015_to_2026-07-09", h4, daily, members: base, trades: inUnion, inRange: (d) => d >= "2015-01-01" }, 20261214);
  // Hold-out: T0's run (headline costs).
  const ho = holdoutSeries();
  const hoMembers = withCosts(base, HOLDOUT.spreadBpsHeadline, 0);
  const hoUnion = (runSiblingAware(hoMembers, ho.h4, ho.daily, CAP, { uniformRisk: RISK }).union as T[]).filter((t) => inHoldout(t.entry_date));
  const holdout = runPeriod({ key: `holdout_${HOLDOUT.start.slice(0, 10)}_to_2014-12-31`, h4: ho.h4, daily: ho.daily, members: hoMembers, trades: hoUnion, inRange: inHoldout }, 20261215);
  const out = { in_sample: inSample, holdout, fails_on_primary_in_either_period: !inSample.passes_on_primary || !holdout.passes_on_primary, generated_at: new Date().toISOString() };
  writeFileSync("review/results/r1-d1.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
