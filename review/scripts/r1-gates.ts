/**
 * Round 1 (operator, 2026-12-14), gate checks before any test runs. In-sample data only (canonical pins,
 * 2015 to 2026-07-09); no hypothesis is evaluated here. Pre-registered in review/06-improvements.md §G.
 *  G1. The replica (lib/replica.ts) re-simulates every trade of the deployed sibling-aware union at $100K /
 *      0.42% from its entry bar: same exit day, same exit price (1e-6 relative), same reason.
 *  G2. Eligibility (lib/replica.ts `eligibleBars`) against the engine itself: every union entry bar must be
 *      eligible; and with each member's pattern replaced by an always-true condition (RSI(14) > -1), every
 *      engine entry must be eligible, and every eligible bar on which that engine run was flat should be
 *      an entry (misses come from the engine's own halts and are counted, not removed).
 *  G3. The harness swap (lib/swap.ts, model A) on the union against 02a's first-order figure (mean R 0.2549),
 *      and the notional derivation against the sizing rule.
 *  Also records the inputs T0 and the forward test need from the in-sample period: independent trades per
 *  month by year, and the per-bet R distribution with swap A (siblings on one bar averaged into one bet).
 * Reproduce: pnpm exec tsx review/scripts/r1-gates.ts   → review/results/r1-gates.json
 */
import { writeFileSync } from "node:fs";
import { runPortfolioBacktest } from "../../src/lib/market-data/portfolio-backtest";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import type { AlgorithmRules, EntryCondition } from "../../src/types/algorithm";
import { dateIndexOf, loadDeployedMembers, mean, nominalR, runSiblingAware, sd } from "./lib/harness";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { eligibleBars, nonPatternConditions, simulateLong } from "./lib/replica";
import { applySwap, checkNotional, swapRows } from "./lib/swap";

const CAP = 100_000;
const RISK = 0.42;
type T = BacktestTrade & { algo: string };

/** The member with its pattern replaced by an always-true condition, and the prop-firm path halts
 *  (consecutive-loss daily halt, daily-loss halt, drawdown stop) switched off, so that every bar the
 *  engine leaves untaken while flat is down to an entry gate, which is what G2 tests. */
function alwaysTrue(rules: AlgorithmRules): AlgorithmRules {
  const rsi = { type: "technical", indicator: "rsi", operator: "greater_than", value: -1, timeframe: "4h" } as unknown as EntryCondition;
  // 0 disables each of these (src/lib/market-data/prop-firm-backtest.ts:276-299); daily_loss_halt_pct must
  // NOT be 0, which would halt on any loss.
  const pf = rules.prop_firm ? { ...rules.prop_firm, consecutive_loss_daily_halt: 0, max_consecutive_losses: 0, daily_loss_limit: 0, max_drawdown: 100 } : undefined;
  return { ...rules, ...(pf ? { prop_firm: pf } : {}), entry_conditions: [...nonPatternConditions(rules), rsi], position_sizing: { ...rules.position_sizing, type: "risk_per_trade", value: RISK } };
}

async function main(): Promise<void> {
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const daily = sessionDaily(loadPinnedFile(CANONICAL_PINS.d).bars);
  const idx = dateIndexOf(h4);
  const members = await loadDeployedMembers();
  const rulesOf = new Map(members.map((m) => [m.label, m.rules]));
  const run = runSiblingAware(members, h4, daily, CAP, { uniformRisk: RISK });
  const union = [...run.union] as T[];

  // G1
  let same = 0;
  const g1Diff: Array<Record<string, unknown>> = [];
  const reasons = new Map<string, number>();
  const exitIdxOf = new Map<T, number>();
  for (const t of union) {
    const i = idx.get(t.entry_date)!;
    const s = simulateLong(rulesOf.get(t.algo)!, h4, i);
    const ok = s !== null && h4[s.exitIdx].date.slice(0, 10) === t.exit_date.slice(0, 10) && Math.abs(s.exitPrice - t.exit_price) <= 1e-6 * t.exit_price && s.reason === t.exit_reason;
    if (s) {
      exitIdxOf.set(t, s.exitIdx);
    }
    if (ok) {
      same++;
    } else {
      const k = `${t.exit_reason}→${s?.reason ?? "none"}`;
      reasons.set(k, (reasons.get(k) ?? 0) + 1);
      if (g1Diff.length < 25) {
        g1Diff.push({ algo: t.algo, entry: t.entry_date, engine: { exit: t.exit_date, price: t.exit_price, reason: t.exit_reason }, replica: s ? { exit: h4[s.exitIdx].date, price: s.exitPrice, reason: s.reason } : null });
      }
    }
  }
  const rDiff = union.filter((t) => exitIdxOf.has(t)).map((t) => {
    const s = simulateLong(rulesOf.get(t.algo)!, h4, idx.get(t.entry_date)!)!;
    return s.r - nominalR(t, CAP, RISK);
  });

  // G2
  const elig = new Map(members.map((m) => [m.label, eligibleBars(m.rules, h4, daily)]));
  let unionInelig = 0;
  for (const t of union) {
    if (!elig.get(t.algo)![idx.get(t.entry_date)!]) {
      unionInelig++;
    }
  }
  const priceMap = new Map([["XAU/USD", h4]]);
  const spreadGate = { enabled: true, threshold_multiplier: 2.5, atr_lookback_bars: 200 };
  const g2b: Array<Record<string, unknown>> = [];
  for (const m of members) {
    const res = runPortfolioBacktest(alwaysTrue(m.rules), priceMap, CAP, { dailyBarsOverride: daily, spreadGate });
    const trades = res.trades ?? [];
    const e = elig.get(m.label)!;
    let entriesInelig = 0;
    const busy = new Array(h4.length).fill(false);
    for (const t of trades) {
      const i = idx.get(t.entry_date)!;
      if (!e[i]) {
        entriesInelig++;
      }
      const s = simulateLong(m.rules, h4, i);
      const end = s ? s.exitIdx : h4.length - 1;
      for (let k = i + 1; k < end; k++) {
        busy[k] = true;
      }
    }
    const entrySet = new Set(trades.map((t) => idx.get(t.entry_date)!));
    let flatEligible = 0;
    let flatEligibleEntered = 0;
    for (let i = 300; i < h4.length; i++) {
      if (e[i] && !busy[i]) {
        flatEligible++;
        if (entrySet.has(i)) {
          flatEligibleEntered++;
        }
      }
    }
    g2b.push({ member: m.label, engine_entries: trades.length, entries_not_eligible: entriesInelig, eligible_bars: e.filter(Boolean).length, flat_eligible_bars_from_300: flatEligible, of_which_engine_entered: flatEligibleEntered, share: flatEligible ? flatEligibleEntered / flatEligible : null });
  }

  // G3
  const rows = swapRows(union, rulesOf, h4, idx, CAP, RISK);
  const withA = applySwap(union, rows, "A");
  const rA = withA.map((t) => nominalR(t, CAP, RISK));

  // Inputs for T0 and the forward test (in-sample only)
  const byBar = new Map<string, number[]>();
  withA.forEach((t, k) => {
    const key = t.entry_date;
    if (!byBar.has(key)) {
      byBar.set(key, []);
    }
    byBar.get(key)!.push(rA[k]);
  });
  const betR = [...byBar.values()].map((xs) => mean(xs));
  const betsByYear = new Map<string, number>();
  for (const k of byBar.keys()) {
    betsByYear.set(k.slice(0, 4), (betsByYear.get(k.slice(0, 4)) ?? 0) + 1);
  }
  const fullYears = [...betsByYear.entries()].filter(([y]) => Number(y) >= 2015 && Number(y) <= 2025);
  const minYear = fullYears.reduce((a, b) => (b[1] < a[1] ? b : a));

  const out = {
    g1_replica_exits: { trades: union.length, identical: same, share: same / union.length, mismatch_kinds: Object.fromEntries(reasons), examples: g1Diff, r_replica_minus_engine_nominal: { mean: mean(rDiff), sd: sd(rDiff), max_abs: Math.max(...rDiff.map(Math.abs)) } },
    g2_eligibility: { union_entries_not_eligible: unionInelig, union_entries: union.length, always_true_engine: g2b },
    g3_swap: { mean_r_swap_free: mean(union.map((t) => nominalR(t, CAP, RISK))), mean_r_A_harness: mean(rA), mean_r_A_02a_first_order: 0.2549, notional_check: checkNotional(rows) },
    inputs: {
      independent_bets: betR.length,
      bets_per_year: Object.fromEntries(betsByYear),
      min_full_year: { year: minYear[0], bets: minYear[1], per_month: minYear[1] / 12 },
      per_bet_r_A: { mean: mean(betR), sd: sd(betR) },
      per_trade_r_A: { mean: mean(rA), sd: sd(rA) },
    },
    generated_at: new Date().toISOString(),
  };
  writeFileSync("review/results/r1-gates.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...out, g1_replica_exits: { ...out.g1_replica_exits, examples: out.g1_replica_exits.examples.slice(0, 5) } }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
