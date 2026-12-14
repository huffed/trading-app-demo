/**
 * Round 1, T0 (review/06-improvements.md §4, as amended by the operator's decisions of 2026-12-14): the deployed set,
 * frozen, on the pre-2015 hold-out. The five rules from the snapshot, sibling-aware as in Phase 2, with the member
 * drawdown stop off (decision 2). The engine runs from the first hold-out bar for warm-up and continues on canonical
 * bars to 2015-03-31 so open trades can close; only entries from S (2007-01-01) to 2014-12-31 count.
 * It stops before any statistic if the hold-out mechanics checks fail (lib/r1-checks.ts).
 *
 * Costs (decision 3): the headline carries the in-sample cost model (0.4 bp spread and 0.5 bp slippage a side, in
 * the engine; swap A). Reported beside it, deciding nothing: "as it was" (each entry year's median spread, swap
 * C_low) and "harsher" (each entry year's 90th-percentile spread plus 0.0014% commission a side, swap A); their
 * spread is charged after the run. The headline is also shown with C_low, C_high and swap-free.
 *
 * Decision (three outcomes): passes when the one-sided 95% lower bound of mean R, headline costs, swap A, is above
 * zero; fails when the mean is at or below zero; otherwise inconclusive ("not shown out of sample"). At any number
 * of bets, with the count and the power beside it.
 * Also reported: T0 a second way, with each force_close re-scored by the replica to its own exit (if that changes
 * the outcome, the script writes its results and exits 3: stop and ask); T0 without the trades whose entry or exit
 * bar is one of the manifest's flagged spike bars (read here, never printed; decides nothing); whether and when each
 * member would have crossed the 10% drawdown stop; the challenge by start year at $50K / 0.30%.
 * Reproduce: pnpm exec tsx review/scripts/r1-t0.ts   → review/results/r1-t0.json, r1-t0-trades.csv
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { dateIndexOf, loadDeployedMembers, nominalR, reconstructGeometry, runSiblingAware, type Member } from "./lib/harness";
import { COST_CASES, HOLDOUT, HOLDOUT_DECISIONS, holdoutMembers, holdoutSeries, inHoldout, postHocSpreadBps, type CostCase } from "./lib/holdout";
import { drawdownCrossings, engineExitBar, holdoutChecks } from "./lib/r1-checks";
import { byExit, challengeByYear, powerOneSided, t0Outcome, T0_WORDS, tradeStats, type TradeStats } from "./lib/r1-stats";
import { simulateLong } from "./lib/replica";
import { applySpread, applySwap, swapRows, swapUsd, type SwapModel } from "./lib/swap";

const CAP = 100_000;
const RISK = 0.42;
const MANIFEST = "review/data/holdout-manifest-2026-12-14.json";
const CASES: CostCase[] = ["headline", "as_it_was", "harsher"];
type T = BacktestTrade & { algo: string };

interface Run {
  c: CostCase;
  cap: number;
  risk: number;
  members: Member[];
  all: T[];
  trades: T[];
}

async function main(): Promise<void> {
  const { h4, daily } = holdoutSeries();
  const idx = dateIndexOf(h4);
  const base = await loadDeployedMembers();
  const gates = JSON.parse(readFileSync("review/results/r1-gates.json", "utf-8")) as { inputs: { per_bet_r_A: { sd: number } } };
  const sigmaBet = gates.inputs.per_bet_r_A.sd;

  const run = (c: CostCase, cap: number, risk: number): Run => {
    const members = holdoutMembers(base, c);
    const all = runSiblingAware(members, h4, daily, cap, { uniformRisk: risk }).union as T[];
    return { c, cap, risk, members, all, trades: byExit(all.filter((t) => inHoldout(t.entry_date))) };
  };
  const runs: Record<CostCase, Run> = { headline: run("headline", CAP, RISK), as_it_was: run("as_it_was", CAP, RISK), harsher: run("harsher", CAP, RISK) };
  const c50 = run("headline", 50_000, 0.3);
  const checks = {
    headline_100k: holdoutChecks(runs.headline.members, h4, daily, runs.headline.all),
    as_it_was_100k: holdoutChecks(runs.as_it_was.members, h4, daily, runs.as_it_was.all),
    harsher_100k: holdoutChecks(runs.harsher.members, h4, daily, runs.harsher.all),
    headline_50k_030: holdoutChecks(c50.members, h4, daily, c50.all),
  };
  const checksOk = Object.values(checks).every((c) => c.ok);
  if (!checksOk) {
    writeFileSync("review/results/r1-t0.json", JSON.stringify({ stopped: "hold-out mechanics checks failed; no statistic computed", checks, generated_at: new Date().toISOString() }, null, 1));
    console.error(JSON.stringify(checks, null, 1));
    process.exit(2);
  }

  const rulesOfRun = (r: Run): Map<string, Member["rules"]> => new Map(r.members.map((m) => [m.label, m.rules]));
  const exitBarOf = (r: Run): ((t: T, i: number) => number | null) => {
    const rulesOf = rulesOfRun(r);
    return (t, i) => engineExitBar(t, rulesOf.get(t.algo)!, h4, i);
  };
  /** The trades with the case's post-run spread and the swap model booked (swap to each trade's exact exit bar). */
  const costed = (r: Run, trades: T[], model: SwapModel): T[] => {
    const rows = swapRows(trades, rulesOfRun(r), h4, idx, r.cap, r.risk, exitBarOf(r));
    return applySwap(applySpread(trades, rows, (t) => postHocSpreadBps(t.entry_date, r.c)), rows, model);
  };
  const summary = (s: TradeStats): { n: number; bets: number; mean_r: number; lower_one_sided_95: number; ci95: TradeStats["ci95"]; outcome: string } => {
    const o = t0Outcome(s.mean_r, s.lower_one_sided_95);
    return { n: s.n, bets: s.independent_bets, mean_r: s.mean_r, lower_one_sided_95: s.lower_one_sided_95, ci95: s.ci95, outcome: T0_WORDS[o] };
  };

  // The three cases; the headline decides.
  const headline = Object.fromEntries((["A", "C_low", "C_high", "none"] as SwapModel[]).map((m) => [m, tradeStats(costed(runs.headline, runs.headline.trades, m), CAP, RISK)])) as Record<SwapModel, TradeStats>;
  const caseStats: Record<CostCase, TradeStats> = {
    headline: headline.A,
    as_it_was: tradeStats(costed(runs.as_it_was, runs.as_it_was.trades, COST_CASES.as_it_was.swap), CAP, RISK),
    harsher: tradeStats(costed(runs.harsher, runs.harsher.trades, COST_CASES.harsher.swap), CAP, RISK),
  };
  const outcomes = Object.fromEntries(CASES.map((c) => [c, t0Outcome(caseStats[c].mean_r, caseStats[c].lower_one_sided_95)])) as Record<CostCase, ReturnType<typeof t0Outcome>>;
  const bets = headline.A.independent_bets;

  // T0 a second way: each force_close re-scored by the replica to its own exit, at the engine's notional.
  const rescore = (r: Run): { trades: T[]; n: number } => {
    const rulesOf = rulesOfRun(r);
    let n = 0;
    const trades = r.trades.map((t): T => {
      if (t.exit_reason !== "force_close") {
        return t;
      }
      n++;
      const rules = rulesOf.get(t.algo)!;
      const s = simulateLong(rules, h4, idx.get(t.entry_date)!);
      if (!s) {
        throw new Error(`force_close ${t.algo} ${t.entry_date}: the replica finds no exit`);
      }
      const pf = rules.prop_firm!;
      const fee = (2 * (pf.spread_bps ?? 0)) / 10_000 + (2 * (pf.commission_pct ?? 0)) / 100;
      const move0 = (t.exit_price - t.entry_price) / t.entry_price;
      const fromPnl = Math.abs(move0 - fee) >= 2e-4 ? t.pnl / (move0 - fee) : NaN;
      const sizing = (((t.equity_at_entry ?? r.cap) * r.risk) / 100) / (s.slDistance / t.entry_price);
      const notional = Number.isFinite(fromPnl) && fromPnl > 0 ? fromPnl : sizing;
      const move1 = (s.exitPrice - t.entry_price) / t.entry_price;
      return { ...t, exit_date: h4[s.exitIdx].date.slice(0, 10), exit_price: s.exitPrice, exit_reason: s.reason as T["exit_reason"], pnl: notional * (move1 - fee) };
    });
    return { trades: byExit(trades), n };
  };
  const secondWay = Object.fromEntries(
    CASES.map((c) => {
      const rs = rescore(runs[c]);
      return [c, { force_closes_rescored: rs.n, ...summary(tradeStats(costed(runs[c], rs.trades, COST_CASES[c].swap), CAP, RISK)) }];
    })
  ) as Record<CostCase, ReturnType<typeof summary> & { force_closes_rescored: number }>;
  const disagree = secondWay.headline.outcome !== T0_WORDS[outcomes.headline];

  // T0 without the trades whose entry or exit bar is a flagged spike bar. The list is read here and never printed.
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf-8")) as { holdout: { H4: { spikes_listed: Array<{ date: string }>; spikes_total: number } } };
  const spikesH4 = manifest.holdout.H4;
  if (spikesH4.spikes_listed.length !== spikesH4.spikes_total) {
    throw new Error("the manifest's spike list is truncated; the exclusion cannot be computed as written");
  }
  const spikeMs = new Set(spikesH4.spikes_listed.map((s) => Date.parse(s.date)));
  const exH = exitBarOf(runs.headline);
  const touchesSpike = (t: T): boolean => {
    const i = idx.get(t.entry_date)!;
    const j = exH(t, i);
    if (j === null) {
      throw new Error("a hold-out trade's exit bar could not be located after the checks passed");
    }
    return spikeMs.has(Date.parse(h4[i].date)) || spikeMs.has(Date.parse(h4[j].date));
  };
  const clean = runs.headline.trades.filter((t) => !touchesSpike(t));
  const withoutSpikes = {
    decides: "nothing",
    spike_bars_listed: spikesH4.spikes_total,
    spike_bars_in_holdout_window: [...spikeMs].filter((ms) => ms >= Date.parse(HOLDOUT.start) && ms < Date.parse(HOLDOUT.endExclusive)).length,
    // A listed spike bar that was a weekend bar is dropped on load and can never match a trade (second reviewer L6).
    spike_bars_present_in_window_bars: h4.filter((b) => spikeMs.has(Date.parse(b.date)) && b.date >= HOLDOUT.start && b.date < HOLDOUT.endExclusive).length,
    trades_excluded: runs.headline.trades.length - clean.length,
    ...summary(tradeStats(costed(runs.headline, clean, "A"), CAP, RISK)),
  };

  // What the after-run spread changes that a run with that spread would have seen (second reviewer L1): trades it
  // turns from a win into a loss (the engine's re-entry cooldown and streak reset read the sign), and losses it
  // pushes past the engine's 0.25R line for the consecutive-loss streak (SIGNIFICANT_LOSS_R_THRESHOLD).
  const afterRunEffects = (r: Run): { trades: number; win_to_loss: number; crosses_streak_line: number } => {
    const rulesOf = rulesOfRun(r);
    const rows = swapRows(r.trades, rulesOf, h4, idx, r.cap, r.risk, exitBarOf(r));
    let winToLoss = 0;
    let crosses = 0;
    r.trades.forEach((t, k) => {
      const g = reconstructGeometry(t, rulesOf.get(t.algo)!, h4, idx);
      const oneR = g ? rows[k].notional * (g.slDistance / t.entry_price) : NaN;
      const post = t.pnl - (rows[k].notional * 2 * postHocSpreadBps(t.entry_date, r.c)) / 10_000;
      if (t.pnl > 0 && post < 0) winToLoss++;
      if (oneR > 0 && t.pnl > -0.25 * oneR && post <= -0.25 * oneR) crosses++;
    });
    return { trades: r.trades.length, win_to_loss: winToLoss, crosses_streak_line: crosses };
  };

  // Whether and when each member would have crossed the 10% drawdown stop (switched off in these runs).
  const swapAOf = (r: Run): ((t: T) => number) => {
    const upToEnd = r.all.filter((t) => t.entry_date < HOLDOUT.endExclusive);
    const rows = swapRows(upToEnd, rulesOfRun(r), h4, idx, r.cap, r.risk, exitBarOf(r));
    const m = new Map(upToEnd.map((t, k) => [t, swapUsd(rows[k], "A")]));
    return (t) => m.get(t) ?? 0;
  };
  const crossings = (r: Run): Record<string, unknown> => {
    const upToEnd = r.all.filter((t) => t.entry_date < HOLDOUT.endExclusive);
    return { engine_measure_no_swap: drawdownCrossings(upToEnd, r.members, r.cap, 10, () => 0), with_swap_A: drawdownCrossings(upToEnd, r.members, r.cap, 10, swapAOf(r)) };
  };

  // The $50K / 0.30% challenge from 1 January of each hold-out year, headline costs, swap A.
  const c50A = costed(c50, c50.trades, "A");
  const startYear = Number(HOLDOUT.start.slice(0, 4));
  const years = Array.from({ length: 2014 - startYear + 1 }, (_, k) => startYear + k);
  const lastExit = Math.max(...c50A.map((t) => Date.parse(t.exit_date)));
  const challenges = challengeByYear(c50A, 50_000, years, Date.parse(HOLDOUT.endExclusive), lastExit);

  const others = [outcomes.as_it_was, outcomes.harsher];
  const power = powerOneSided(0.255, sigmaBet, bets);
  const out = {
    holdout: { start: HOLDOUT.start, end_exclusive: HOLDOUT.endExclusive, decisions: HOLDOUT_DECISIONS, cost_cases: Object.fromEntries(CASES.map((c) => [c, COST_CASES[c].note])) },
    checks,
    decision: {
      statistic: "one-sided 95% lower bound of mean R, headline costs (in-sample model), swap A",
      mean_r: headline.A.mean_r,
      lower_one_sided_95: headline.A.lower_one_sided_95,
      outcome: T0_WORDS[outcomes.headline],
      independent_bets: bets,
      power_to_see_0_255: power,
      force_closes: checks.headline_100k.force_closes.length,
      second_way_outcome: secondWay.headline.outcome,
      stop_and_ask: disagree,
    },
    cases: Object.fromEntries(CASES.map((c) => [c, { costs: COST_CASES[c].note, ...summary(caseStats[c]) }])),
    first_paragraph_rule: {
      headline_passes: outcomes.headline === "passes",
      passes_in_neither_other_case: others.every((o) => o !== "passes"),
      fails_to_pass_in_at_least_one_other_case: others.some((o) => o !== "passes"),
    },
    independent_bets: bets,
    power_to_see_0_255: { sigma_per_bet_in_sample: sigmaBet, n_bets: bets, power },
    headline,
    as_it_was_swap_C_low: caseStats.as_it_was,
    harsher_swap_A: caseStats.harsher,
    second_way_force_closes_rescored: secondWay,
    after_run_spread_effects: { note: "trades the after-run spread turns from win to loss, or pushes past the engine's 0.25R streak line; a run with that spread would have seen them", as_it_was: afterRunEffects(runs.as_it_was), harsher: afterRunEffects(runs.harsher) },
    without_spike_bar_trades: withoutSpikes,
    drawdown_stop_10pct: { note: "from each member's realised equity over the whole run (warm-up from 2006 included, entries before 2015-01-01)", headline_100k_042: crossings(runs.headline), headline_50k_030: crossings(c50) },
    challenge_50k_030_swap_A: { trades: c50A.length, by_start_year: challenges },
    generated_at: new Date().toISOString(),
  };
  writeFileSync("review/results/r1-t0.json", JSON.stringify(out, null, 1));
  const csv = ["algo,entry_date,exit_date,entry_price,exit_price,exit_reason,r_engine,r_headline_swap_A"];
  const withA = costed(runs.headline, runs.headline.trades, "A");
  runs.headline.trades.forEach((t, k) => {
    csv.push([t.algo, t.entry_date, t.exit_date, t.entry_price, t.exit_price, t.exit_reason, nominalR(t, CAP, RISK).toFixed(4), nominalR(withA[k], CAP, RISK).toFixed(4)].join(","));
  });
  writeFileSync("review/results/r1-t0-trades.csv", csv.join("\n") + "\n");
  console.log(JSON.stringify({ decision: out.decision, cases: out.cases, without_spike_bar_trades: withoutSpikes }, null, 1));
  if (disagree) {
    console.error("T0's outcome differs when force_closes are re-scored by the replica: stop and ask the operator");
    process.exit(3);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
