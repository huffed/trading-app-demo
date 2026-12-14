/**
 * Round 1, D1 (review/06-improvements.md §5, amended after the reviewer's pass and the operator's decisions of
 * 2026-12-14): placebo entries. Is the pattern
 * entry worth anything over a random entry taken under the same gates, with the same stop, target and exits?
 * For each period (in-sample 2015 to 2026-07-09; the hold-out S to 2014-12-31):
 *  - the deployed trades are the sibling-aware union (Phase 2's run; T0's headline run), grouped into bets: the
 *    members that entered on one bar;
 *  - each member's placebo pool is every in-period bar where its NON-pattern gates pass (lib/replica.ts
 *    `eligibleBars`) and the replica resolves an exit;
 *  - every trade, deployed or placebo, is scored by the replica in R per unit notional, with the period's costs
 *    and swap A.
 * Each draw replaces every deployed bet by ONE random bar, taken by all of that bet's members (so siblings stay
 * siblings; reviewer finding C2), from the bars eligible for all of them and unused by any of them in the draw:
 *  - N1, month-matched: a bar in the bet's calendar month;
 *  - N2, month- and slot-matched (PRIMARY): a bar in the same month opening at the same New York hour.
 * When the joint pool is used up: N2 falls back to the joint month pool; then each member draws on its own from its
 * month pool; then with replacement. Every fallback is counted and reported, and the share of trades placed by a
 * fallback is reported per null.
 * 2,000 draws per null and period, seeded. Statistic: the mean R over all trades. p = (1 + #draws with mean >=
 * deployed) / 2,001. D1 passes in a period when p < 0.05 on N2. If N2 is degenerate in a period (over 10% of its
 * trades placed by the slot-to-month fallback, which counts every trade not slot-matched), D1 passes there only if
 * p < 0.05 on N1 as well (the operator's rule of 2026-12-14). Both are reported.
 * Costs: both periods carry the in-sample model (the rules' 0.4 bp spread and 0.5 bp slippage a side, swap A); on
 * the hold-out that is T0's headline (the operator's decision 3). A deployed trade the engine force-closed is scored
 * by the replica to its own exit, like every placebo trade.
 * The hold-out part stops if the hold-out mechanics checks fail.
 * Reproduce: pnpm exec tsx review/scripts/r1-d1.ts   → review/results/r1-d1.json
 */
import { writeFileSync } from "node:fs";
import type { BacktestTrade, PriceBar } from "../../src/lib/market-data/types";
import { zoneOffsetMinutes } from "./lib/ftmo";
import { dateIndexOf, loadDeployedMembers, mean, runSiblingAware, type Member } from "./lib/harness";
import { holdoutMembers, holdoutSeries, inHoldout } from "./lib/holdout";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { holdoutChecks } from "./lib/r1-checks";
import { eligibleBars, simulateLong, swapR } from "./lib/replica";

const CAP = 100_000;
const RISK = 0.42;
const DRAWS = 2000;
/** N2 is degenerate in a period when more than this share of its trades is placed without slot matching. */
const N2_DEGENERATE_SHARE = 0.1;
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
  const slotArr = p.h4.map((b) => slotOf(b.date));
  const rng = mulberry32(seed);
  const score = (m: Member, i: number): number | null => {
    const s = simulateLong(m.rules, p.h4, i);
    if (!s) {
      return null;
    }
    return s.r - swapR(s, "A");
  };
  // Per member: the score of every eligible in-period bar, and its bars by month and by month|slot.
  const pools = new Map<string, { rOf: Map<number, number>; byMonth: Map<string, number[]> }>();
  for (const m of p.members) {
    const elig = eligibleBars(m.rules, p.h4, p.daily);
    const rOf = new Map<number, number>();
    const byMonth = new Map<string, number[]>();
    for (let i = 0; i < p.h4.length; i++) {
      if (!elig[i] || !p.inRange(p.h4[i].date)) {
        continue;
      }
      const r = score(m, i);
      if (r === null) {
        continue;
      }
      rOf.set(i, r);
      const mo = monthOf(p.h4[i].date);
      if (!byMonth.has(mo)) {
        byMonth.set(mo, []);
      }
      byMonth.get(mo)!.push(i);
    }
    pools.set(m.label, { rOf, byMonth });
  }
  const memberOf = new Map(p.members.map((m) => [m.label, m]));
  // Deployed bets.
  const betMap = new Map<string, string[]>();
  for (const t of p.trades) {
    if (!betMap.has(t.entry_date)) {
      betMap.set(t.entry_date, []);
    }
    betMap.get(t.entry_date)!.push(t.algo);
  }
  const bets = [...betMap.entries()].map(([date, labels]) => ({ date, labels, month: monthOf(date), slot: slotOf(date) }));
  const deployedR: number[] = [];
  for (const b of bets) {
    for (const l of b.labels) {
      const r = score(memberOf.get(l)!, idx.get(b.date)!);
      if (r === null) {
        throw new Error(`deployed trade did not resolve in the replica: ${l} ${b.date}`);
      }
      deployedR.push(r);
    }
  }
  const deployedMean = mean(deployedR);

  const pickFrom = (cands: number[]): number | null => (cands.length ? cands[Math.floor(rng() * cands.length)] : null);

  const draw = (matchSlot: boolean): { mean: number; jointMonthFallback: number; splitFallback: number; withReplacement: number; trades: number } => {
    const used = new Map<string, Set<number>>(p.members.map((m) => [m.label, new Set<number>()]));
    const rs: number[] = [];
    let jointMonthFallback = 0;
    let splitFallback = 0;
    let withReplacement = 0;
    for (const b of bets) {
      const monthPool = (l: string): number[] => pools.get(l)!.byMonth.get(b.month) ?? [];
      const joint = monthPool(b.labels[0]).filter((i) => b.labels.every((l) => pools.get(l)!.rOf.has(i) && !used.get(l)!.has(i)));
      let i: number | null = null;
      let slotMatched = false;
      if (matchSlot) {
        i = pickFrom(joint.filter((k) => slotArr[k] === b.slot));
        slotMatched = i !== null;
        if (i === null) {
          // Every trade of this bet is placed without slot matching (joint month pool, or split below).
          jointMonthFallback += b.labels.length;
        }
      }
      if (i === null) {
        i = pickFrom(joint);
      }
      if (i !== null) {
        // Invariants of the draw, checked on every placement: the bet's month; its slot when slot-matched; eligible
        // and unused for every member of the bet.
        if (monthOf(p.h4[i].date) !== b.month || (slotMatched && slotArr[i] !== b.slot)) {
          throw new Error("placebo bar outside the bet's month or slot");
        }
        for (const l of b.labels) {
          if (!pools.get(l)!.rOf.has(i) || used.get(l)!.has(i)) {
            throw new Error("placebo bar ineligible or reused for a member");
          }
          used.get(l)!.add(i);
          rs.push(pools.get(l)!.rOf.get(i)!);
        }
        continue;
      }
      // No bar eligible for all members of the bet: each member draws on its own.
      for (const l of b.labels) {
        const own = monthPool(l).filter((k) => !used.get(l)!.has(k));
        let k = pickFrom(own);
        splitFallback++;
        if (k === null) {
          const all = monthPool(l);
          if (!all.length) {
            throw new Error(`${l}: no eligible bar in ${b.month}`);
          }
          k = all[Math.floor(rng() * all.length)];
          withReplacement++;
        }
        if (monthOf(p.h4[k].date) !== b.month || !pools.get(l)!.rOf.has(k)) {
          throw new Error("split placebo bar outside the member's month pool");
        }
        used.get(l)!.add(k);
        rs.push(pools.get(l)!.rOf.get(k)!);
      }
    }
    if (rs.length !== deployedR.length) {
      throw new Error(`a draw placed ${rs.length} trades for ${deployedR.length} deployed`);
    }
    return { mean: mean(rs), jointMonthFallback, splitFallback, withReplacement, trades: rs.length };
  };

  const summarise = (matchSlot: boolean): Record<string, unknown> => {
    const means: number[] = [];
    let jm = 0;
    let sp = 0;
    let wr = 0;
    let n = 0;
    for (let d = 0; d < DRAWS; d++) {
      const x = draw(matchSlot);
      means.push(x.mean);
      jm += x.jointMonthFallback;
      sp += x.splitFallback;
      wr += x.withReplacement;
      n += x.trades;
    }
    const s = [...means].sort((a, b) => a - b);
    const q = (f: number): number => s[Math.min(s.length - 1, Math.floor(f * s.length))];
    const p = (1 + means.filter((x) => x >= deployedMean).length) / (1 + DRAWS);
    return {
      draws: DRAWS,
      mean_of_means: mean(means),
      p05: q(0.05),
      p50: q(0.5),
      p95: q(0.95),
      p99: q(0.99),
      p_value_one_sided: p,
      share_of_trades_by_fallback: { slot_to_month: jm / n, split_siblings: sp / n, with_replacement: wr / n },
    };
  };

  const n1 = summarise(false);
  const n2 = summarise(true);
  const pN1 = n1.p_value_one_sided as number;
  const pN2 = n2.p_value_one_sided as number;
  const n2Unmatched = (n2.share_of_trades_by_fallback as { slot_to_month: number }).slot_to_month;
  const n2Degenerate = n2Unmatched > N2_DEGENERATE_SHARE;
  return {
    period: p.key,
    deployed: { trades: deployedR.length, bets: bets.length, mean_r_A: deployedMean },
    N1_month_matched: n1,
    N2_month_and_slot_matched_PRIMARY: n2,
    n2_degenerate: { share_not_slot_matched: n2Unmatched, threshold: N2_DEGENERATE_SHARE, degenerate: n2Degenerate },
    // p < 0.05 on N2; if N2 is degenerate in this period, also p < 0.05 on N1.
    passes: pN2 < 0.05 && (!n2Degenerate || pN1 < 0.05),
    eligible_bars_by_member: Object.fromEntries(p.members.map((m) => [m.label, pools.get(m.label)!.rOf.size])),
  };
}

async function main(): Promise<void> {
  const base = await loadDeployedMembers();
  // Hold-out first, so that a failed check stops the script before anything is computed.
  const ho = holdoutSeries();
  const hoMembers = holdoutMembers(base, "headline");
  const hoAll = runSiblingAware(hoMembers, ho.h4, ho.daily, CAP, { uniformRisk: RISK }).union as T[];
  const checks = holdoutChecks(hoMembers, ho.h4, ho.daily, hoAll);
  if (!checks.ok) {
    writeFileSync("review/results/r1-d1.json", JSON.stringify({ stopped: "hold-out mechanics checks failed; nothing computed", checks, generated_at: new Date().toISOString() }, null, 1));
    console.error(JSON.stringify(checks, null, 1));
    process.exit(2);
  }
  // In-sample: canonical pins, harness costs, the Phase 2 union.
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const daily = sessionDaily(loadPinnedFile(CANONICAL_PINS.d).bars);
  const inUnion = runSiblingAware(base, h4, daily, CAP, { uniformRisk: RISK }).union as T[];
  const inSample = runPeriod({ key: "in_sample_2015_to_2026-07-09", h4, daily, members: base, trades: inUnion, inRange: (d) => d >= "2015-01-01" }, 20261214);
  const holdout = runPeriod({ key: "holdout_2007_to_2014", h4: ho.h4, daily: ho.daily, members: hoMembers, trades: hoAll.filter((t) => inHoldout(t.entry_date)), inRange: inHoldout }, 20261215);
  const out = { checks, in_sample: inSample, holdout, fails_in_either_period: !inSample.passes || !holdout.passes, generated_at: new Date().toISOString() };
  writeFileSync("review/results/r1-d1.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
