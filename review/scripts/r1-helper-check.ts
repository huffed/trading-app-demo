/**
 * Round 1: a mechanics check of the helpers the operator's amendments of 2026-12-14 added (second reviewer L11),
 * on the in-sample pins only. It opens no hold-out or locked-window file and computes no R statistic.
 *  - `engineExitBar` locates the engine's exit bar for every in-sample trade (where the replica reproduces the exit,
 *    which G1 found for all 862, this is the replica's bar by construction).
 *  - Synthetic force-closes, built from in-sample trades:
 *    (a) at the replica's own exit bar: must be flagged inconsistent (the replica does not exit after it);
 *    (b) at the first bar after entry, when the replica exits later: must be located at that bar (unless another bar
 *        of that day after entry has the same close, when it must be rejected) and found consistent;
 *    (c) at a price no bar of the day closes at: must not be located.
 *  - The cost cases, the yearly spreads, T0's three outcomes and the drawdown-crossing walk on fixed inputs.
 * Exit 1 if any expectation fails.
 * Reproduce: pnpm exec tsx review/scripts/r1-helper-check.ts   → review/results/r1-helper-check.json
 */
import { writeFileSync } from "node:fs";
import { applySlippage } from "../../src/lib/market-data/prop-firm-backtest";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { dateIndexOf, loadDeployedMembers, runSiblingAware } from "./lib/harness";
import { holdoutMembers, postHocSpreadBps } from "./lib/holdout";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { drawdownCrossings, engineExitBar, forceCloseConsistent } from "./lib/r1-checks";
import { t0Outcome } from "./lib/r1-stats";
import { simulateLong } from "./lib/replica";

type T = BacktestTrade & { algo: string };

async function main(): Promise<void> {
  const base = await loadDeployedMembers();
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const daily = sessionDaily(loadPinnedFile(CANONICAL_PINS.d).bars);
  const idx = dateIndexOf(h4);
  const union = runSiblingAware(base, h4, daily, 100_000, { uniformRisk: 0.42 }).union as T[];
  const rulesOf = new Map(base.map((m) => [m.label, m.rules]));
  const failures: string[] = [];

  let located = 0;
  const a = { tried: 0, flagged_inconsistent: 0 };
  const b = { tried: 0, located_at_bar: 0, rejected_as_ambiguous: 0, consistent: 0, wrong: 0 };
  const c = { tried: 0, not_located: 0 };
  for (const t of union) {
    const i = idx.get(t.entry_date)!;
    const rules = rulesOf.get(t.algo)!;
    const slip = rules.prop_firm!.slippage_bps;
    if (engineExitBar(t, rules, h4, i) !== null) located++;
    const s = simulateLong(rules, h4, i);
    if (!s) continue;
    const fake = (j: number, price: number): T => ({ ...t, exit_reason: "force_close" as T["exit_reason"], exit_date: h4[j].date.slice(0, 10), exit_price: price });
    // (a) at the replica's own exit bar.
    a.tried++;
    if (!forceCloseConsistent(fake(s.exitIdx, applySlippage(h4[s.exitIdx].close, slip, false)), rules, h4, i).consistent) a.flagged_inconsistent++;
    // (b) at the first bar after entry, when the replica exits later.
    if (s.exitIdx > i + 1) {
      const j = i + 1;
      const price = applySlippage(h4[j].close, slip, false);
      const day = h4[j].date.slice(0, 10);
      let same = 0;
      for (let k = i + 1; k < h4.length && h4[k].date.slice(0, 10) <= day; k++) {
        if (h4[k].date.slice(0, 10) === day && Math.abs(applySlippage(h4[k].close, slip, false) - price) <= 1e-6 * price) same++;
      }
      const fc = forceCloseConsistent(fake(j, price), rules, h4, i);
      b.tried++;
      if (same === 1 && fc.bar === j && fc.consistent) {
        b.located_at_bar++;
        b.consistent++;
      } else if (same > 1 && fc.bar === null && !fc.consistent) {
        b.rejected_as_ambiguous++;
      } else {
        b.wrong++;
      }
    }
    // (c) a price no bar closes at.
    c.tried++;
    if (engineExitBar(fake(s.exitIdx, h4[s.exitIdx].close * 1.37), rules, h4, i) === null) c.not_located++;
  }
  if (located !== union.length) failures.push(`exit bar located for ${located} of ${union.length}`);
  if (a.flagged_inconsistent !== a.tried) failures.push("a force-close at the replica's exit bar was not flagged");
  if (b.wrong > 0) failures.push(`${b.wrong} synthetic force-closes before the replica's exit were mishandled`);
  if (c.not_located !== c.tried) failures.push("a force-close at a price no bar closes at was located");

  const cases = (["headline", "as_it_was", "harsher"] as const).map((k) => {
    const pf = holdoutMembers(base, k)[0].rules.prop_firm!;
    return { case: k, spread_bps: pf.spread_bps, slippage_bps: pf.slippage_bps, commission_pct: pf.commission_pct, max_drawdown: pf.max_drawdown };
  });
  const want = [
    { case: "headline", spread_bps: 0.4, slippage_bps: 0.5, commission_pct: 0, max_drawdown: 0 },
    { case: "as_it_was", spread_bps: 0, slippage_bps: 0.5, commission_pct: 0, max_drawdown: 0 },
    { case: "harsher", spread_bps: 0, slippage_bps: 0.5, commission_pct: 0.0014, max_drawdown: 0 },
  ];
  if (JSON.stringify(cases) !== JSON.stringify(want)) failures.push("cost cases differ from the specification");
  const spreads = { headline_2007: postHocSpreadBps("2007-03-01", "headline"), as_it_was_2007: postHocSpreadBps("2007-03-01", "as_it_was"), harsher_2008: postHocSpreadBps("2008-03-01", "harsher"), as_it_was_2014: postHocSpreadBps("2014-03-01", "as_it_was") };
  if (spreads.headline_2007 !== 0 || Math.abs(spreads.as_it_was_2007 - 3.4014) > 1e-3 || Math.abs(spreads.harsher_2008 - 12.8409) > 1e-3 || Math.abs(spreads.as_it_was_2014 - 1.1311) > 1e-3) failures.push("yearly spreads differ");
  const outcomes = [t0Outcome(0.1, 0.01), t0Outcome(0.1, 0), t0Outcome(0.1, -0.01), t0Outcome(0, -0.2), t0Outcome(-0.1, -0.3)];
  if (outcomes.join() !== "passes,inconclusive,inconclusive,fails,fails") failures.push("T0 outcomes differ");
  const tr = (exit: string, pnl: number): T => {
    const t: T = { algo: "x", entry_date: exit, exit_date: exit, entry_price: 1, exit_price: 1, side: "long", pnl };
    return t;
  };
  const dd = drawdownCrossings([tr("2007-01-02", -6000), tr("2007-01-03", -4000), tr("2007-01-04", 5000)], [{ label: "x", id: "x", rules: base[0].rules }], 100_000, 10, () => 0);
  if (!dd[0].crossed || dd[0].first_crossing_exit_day !== "2007-01-03" || dd[0].lowest_equity_pct !== 90) failures.push("drawdown crossing differs");

  const out = { ok: failures.length === 0, failures, in_sample_trades: union.length, exit_bar_located: located, synthetic_force_close: { at_replica_exit: a, before_replica_exit: b, unmatched_price: c }, cases, spreads, outcomes, drawdown_walk: dd, generated_at: new Date().toISOString() };
  writeFileSync("review/results/r1-helper-check.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  if (failures.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
