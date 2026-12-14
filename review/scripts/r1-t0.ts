/**
 * Round 1, T0 (review/06-improvements.md §T0, amended after the reviewer's pass): the deployed set, frozen, on the
 * pre-2015 hold-out. The five rules from the snapshot, sibling-aware as in Phase 2, on the hold-out from S to
 * 2014-12-31 (the engine runs from the first hold-out bar for warm-up and continues on canonical bars to 2015-03-31
 * so open trades can close; only entries from S to 2014-12-31 count).
 * It refuses to run until the operator's decisions in lib/holdout.ts are set, and it stops before any statistic if
 * the hold-out mechanics checks fail (lib/r1-checks.ts).
 * Costs: the engine's slippage (0.5 bp a side, in prices); the spread (headline and harsher cases, per the
 * operator's decision: per entry year after the run, or the stand-in in the run); the swap from lib/swap.ts on each
 * trade's exact exit bar: model A the headline, C_low and C_high beside it, swap-free for reference.
 * Decision (pre-registered): T0 passes when the one-sided 95% lower bound of mean R, headline costs, swap A, is
 * above zero.
 * Reproduce: pnpm exec tsx review/scripts/r1-t0.ts   → review/results/r1-t0.json, r1-t0-trades.csv
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { dateIndexOf, loadDeployedMembers, nominalR, runSiblingAware } from "./lib/harness";
import { HOLDOUT, HOLDOUT_DECISIONS, holdoutMembers, holdoutSeries, inHoldout, postHocSpreadBps, runSpreadBps, type CostCase } from "./lib/holdout";
import { holdoutChecks } from "./lib/r1-checks";
import { byExit, challengeByYear, powerOneSided, tradeStats } from "./lib/r1-stats";
import { simulateLong } from "./lib/replica";
import { applySpread, applySwap, swapRows, type SwapModel } from "./lib/swap";

const CAP = 100_000;
const RISK = 0.42;
type T = BacktestTrade & { algo: string };

async function main(): Promise<void> {
  const { h4, daily } = holdoutSeries(); // refuses while decisions are pending
  const idx = dateIndexOf(h4);
  const base = await loadDeployedMembers();
  const gates = JSON.parse(readFileSync("review/results/r1-gates.json", "utf-8")) as { inputs: { per_bet_r_A: { sd: number } } };
  const sigmaBet = gates.inputs.per_bet_r_A.sd;

  const runCase = (c: CostCase, cap: number, risk: number): { all: T[]; trades: T[]; members: ReturnType<typeof holdoutMembers> } => {
    const members = holdoutMembers(base, runSpreadBps(c), c === "harsher" ? HOLDOUT.commissionPctHarsher : 0);
    const run = runSiblingAware(members, h4, daily, cap, { uniformRisk: risk });
    const all = run.union as T[];
    return { all, trades: byExit(all.filter((t) => inHoldout(t.entry_date))), members };
  };
  const costed = (r: ReturnType<typeof runCase>, c: CostCase, cap: number, risk: number) => {
    const rulesOf = new Map(r.members.map((m) => [m.label, m.rules]));
    const exitBarOf = (t: T, i: number): number | null => {
      const s = simulateLong(rulesOf.get(t.algo)!, h4, i);
      return s && h4[s.exitIdx].date.slice(0, 10) === t.exit_date.slice(0, 10) ? s.exitIdx : null;
    };
    const rows = swapRows(r.trades, rulesOf, h4, idx, cap, risk, exitBarOf);
    const spreadCharged = applySpread(r.trades, rows, (t) => postHocSpreadBps(t.entry_date, c));
    return { rows, spreadCharged };
  };

  const head = runCase("headline", CAP, RISK);
  const harsh = runCase("harsher", CAP, RISK);
  const c50 = runCase("headline", 50_000, 0.3);
  const checks = {
    headline_100k: holdoutChecks(head.members, h4, daily, head.all),
    harsher_100k: holdoutChecks(harsh.members, h4, daily, harsh.all),
    headline_50k_030: holdoutChecks(c50.members, h4, daily, c50.all),
    ok: false,
  };
  checks.ok = checks.headline_100k.ok && checks.harsher_100k.ok && checks.headline_50k_030.ok;
  if (!checks.ok) {
    writeFileSync("review/results/r1-t0.json", JSON.stringify({ stopped: "hold-out mechanics checks failed; no statistic computed", checks, generated_at: new Date().toISOString() }, null, 1));
    console.error(JSON.stringify(checks, null, 1));
    process.exit(2);
  }
  const hc = costed(head, "headline", CAP, RISK);
  const models: SwapModel[] = ["A", "C_low", "C_high", "none"];
  const headline = Object.fromEntries(models.map((m) => [m, tradeStats(applySwap(hc.spreadCharged, hc.rows, m), CAP, RISK)]));

  const xc = costed(harsh, "harsher", CAP, RISK);
  const harsher = tradeStats(applySwap(xc.spreadCharged, xc.rows, "A"), CAP, RISK);

  const a = headline.A;
  const bets = a.independent_bets;

  const cc = costed(c50, "headline", 50_000, 0.3);
  const c50A = applySwap(cc.spreadCharged, cc.rows, "A");
  const startYear = Number(HOLDOUT.start.slice(0, 4));
  const years = Array.from({ length: 2014 - startYear + 1 }, (_, k) => startYear + k);
  const lastExit = Math.max(...c50A.map((t) => Date.parse(t.exit_date)));
  const challenges = challengeByYear(c50A, 50_000, years, Date.parse(HOLDOUT.endExclusive), lastExit);

  const out = {
    holdout: { start: HOLDOUT.start, end_exclusive: HOLDOUT.endExclusive, decisions: HOLDOUT_DECISIONS, stand_in_spread_bps: { headline: HOLDOUT.spreadBpsHeadline, harsher: HOLDOUT.spreadBpsHarsher }, commission_pct_harsher: HOLDOUT.commissionPctHarsher },
    checks,
    decision: { statistic: "one-sided 95% lower bound of mean R, headline costs, swap A", value: a.lower_one_sided_95, passes: a.lower_one_sided_95 > 0, bets_at_least_150: bets >= 150 },
    independent_bets: bets,
    power_to_see_0_255: { sigma_per_bet_in_sample: sigmaBet, n_bets: bets, power: powerOneSided(0.255, sigmaBet, bets) },
    headline,
    harsher_case_swap_A: harsher,
    challenge_50k_030_swap_A: { trades: c50A.length, by_start_year: challenges },
    generated_at: new Date().toISOString(),
  };
  writeFileSync("review/results/r1-t0.json", JSON.stringify(out, null, 1));
  const csv = ["algo,entry_date,exit_date,entry_price,exit_price,exit_reason,r_before_swap,r_swap_A"];
  const withA = applySwap(hc.spreadCharged, hc.rows, "A");
  hc.spreadCharged.forEach((t, k) => {
    csv.push([t.algo, t.entry_date, t.exit_date, t.entry_price, t.exit_price, t.exit_reason, nominalR(t, CAP, RISK).toFixed(4), nominalR(withA[k], CAP, RISK).toFixed(4)].join(","));
  });
  writeFileSync("review/results/r1-t0-trades.csv", csv.join("\n") + "\n");
  console.log(JSON.stringify({ decision: out.decision, independent_bets: bets, power: out.power_to_see_0_255, A: { n: a.n, mean_r: a.mean_r, ci95: a.ci95, wr: a.win_rate_pct, pf: a.pf, dd: a.max_dd_pct }, harsher: { mean_r: harsher.mean_r, lower: harsher.lower_one_sided_95 } }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
