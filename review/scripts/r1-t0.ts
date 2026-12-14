/**
 * Round 1, T0 (review/06-improvements.md §T0): the deployed set, frozen, on the pre-2015 hold-out.
 * The five rules from the snapshot, unchanged, sibling-aware as in Phase 2, on the hold-out from S to
 * 2014-12-31 (continued on canonical bars to 2015-03-31 so open trades can close; only entries before
 * 2015-01-01 count). Costs: the engine's slippage (0.5 bp a side, in prices) and spread (the headline case
 * from lib/holdout.ts), and the swap from lib/swap.ts: model A, the headline; C_low and C_high beside it;
 * swap-free for reference. A harsher case: the harsher spread plus FTMO's commission, swap A.
 * Decision (pre-registered): T0 passes when the one-sided 95% lower bound of mean R, headline costs, swap A,
 * is above zero.
 * Also: independent trades and the power to see 0.255R; the $50K / 0.30% challenge from 1 January of each
 * hold-out year, status at 12 and 24 months (headline costs, swap A).
 * Reproduce: pnpm exec tsx review/scripts/r1-t0.ts   → review/results/r1-t0.json, r1-t0-trades.csv
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { dateIndexOf, loadDeployedMembers, nominalR, runSiblingAware } from "./lib/harness";
import { HOLDOUT, holdoutSeries, inHoldout, withCosts } from "./lib/holdout";
import { byExit, challengeByYear, powerOneSided, tradeStats } from "./lib/r1-stats";
import { applySwap, swapRows, type SwapModel } from "./lib/swap";

const CAP = 100_000;
const RISK = 0.42;
type T = BacktestTrade & { algo: string };

async function main(): Promise<void> {
  const { h4, daily } = holdoutSeries();
  const idx = dateIndexOf(h4);
  const base = await loadDeployedMembers();
  const gates = JSON.parse(readFileSync("review/results/r1-gates.json", "utf-8")) as { inputs: { per_bet_r_A: { sd: number } } };
  const sigmaBet = gates.inputs.per_bet_r_A.sd;

  const runCase = (spread: number, commission: number, cap: number, risk: number): { trades: T[]; rulesOf: Map<string, (typeof base)[number]["rules"]> } => {
    const members = withCosts(base, spread, commission);
    const run = runSiblingAware(members, h4, daily, cap, { uniformRisk: risk });
    const trades = byExit((run.union as T[]).filter((t) => inHoldout(t.entry_date)));
    return { trades, rulesOf: new Map(members.map((m) => [m.label, m.rules])) };
  };

  const head = runCase(HOLDOUT.spreadBpsHeadline, 0, CAP, RISK);
  const headRows = swapRows(head.trades, head.rulesOf, h4, idx, CAP, RISK);
  const models: SwapModel[] = ["A", "C_low", "C_high", "none"];
  const headline = Object.fromEntries(models.map((m) => [m, tradeStats(applySwap(head.trades, headRows, m), CAP, RISK)]));

  const harsh = runCase(HOLDOUT.spreadBpsHarsher, HOLDOUT.commissionPctHarsher, CAP, RISK);
  const harshRows = swapRows(harsh.trades, harsh.rulesOf, h4, idx, CAP, RISK);
  const harsher = tradeStats(applySwap(harsh.trades, harshRows, "A"), CAP, RISK);

  const a = headline.A;
  const bets = a.independent_bets;
  const passes = a.lower_one_sided_95 > 0;

  const c50 = runCase(HOLDOUT.spreadBpsHeadline, 0, 50_000, 0.3);
  const c50Rows = swapRows(c50.trades, c50.rulesOf, h4, idx, 50_000, 0.3);
  const c50A = applySwap(c50.trades, c50Rows, "A");
  const startYear = Number(HOLDOUT.start.slice(0, 4));
  const years = Array.from({ length: 2014 - startYear + 1 }, (_, k) => startYear + k);
  const lastExit = Math.max(...c50A.map((t) => Date.parse(t.exit_date)));
  const challenges = challengeByYear(c50A, 50_000, years, Date.parse(HOLDOUT.endExclusive), lastExit);

  const out = {
    holdout: { start: HOLDOUT.start, end_exclusive: HOLDOUT.endExclusive, spread_bps_headline: HOLDOUT.spreadBpsHeadline, spread_bps_harsher: HOLDOUT.spreadBpsHarsher, commission_pct_harsher: HOLDOUT.commissionPctHarsher },
    decision: { statistic: "one-sided 95% lower bound of mean R, headline costs, swap A", value: a.lower_one_sided_95, passes },
    independent_bets: bets,
    power_to_see_0_255: { sigma_per_bet_in_sample: sigmaBet, n_bets: bets, power: powerOneSided(0.255, sigmaBet, bets) },
    headline,
    harsher_case_swap_A: harsher,
    challenge_50k_030_swap_A: { trades: c50A.length, by_start_year: challenges },
    generated_at: new Date().toISOString(),
  };
  writeFileSync("review/results/r1-t0.json", JSON.stringify(out, null, 1));
  const csv = ["algo,entry_date,exit_date,entry_price,exit_price,exit_reason,pnl_swap_free,r_swap_free,r_swap_A"];
  const withA = applySwap(head.trades, headRows, "A");
  head.trades.forEach((t, k) => {
    csv.push([t.algo, t.entry_date, t.exit_date, t.entry_price, t.exit_price, t.exit_reason, t.pnl.toFixed(2), nominalR(t, CAP, RISK).toFixed(4), nominalR(withA[k], CAP, RISK).toFixed(4)].join(","));
  });
  writeFileSync("review/results/r1-t0-trades.csv", csv.join("\n") + "\n");
  console.log(JSON.stringify({ decision: out.decision, independent_bets: bets, power: out.power_to_see_0_255, A: { n: a.n, mean_r: a.mean_r, ci95: a.ci95, wr: a.win_rate_pct, pf: a.pf, dd: a.max_dd_pct }, harsher: { mean_r: harsher.mean_r, lower: harsher.lower_one_sided_95 } }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
