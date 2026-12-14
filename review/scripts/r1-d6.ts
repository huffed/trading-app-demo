/**
 * Round 1, D6's one-hour check (review/06-improvements.md §D6): on the existing in-sample trade list (the
 * Phase 2 union, 2015 to 2026-07-09, harness costs, swap A), what a 10-trading-day cap would have done to
 * total R, and where the R of the trades held longer comes from. No new configuration is searched.
 *  - Sessions are the New York sessions of the canonical D pin. A trade is "held longer" when its exit falls
 *    more than 10 sessions after the session of its fill.
 *  - The cap closes such a trade at the close of the 10th session after the fill session (the last 4h bar
 *    of that session), with exit slippage and spread as the engine charges them, and pays swap only for the
 *    rollovers before that close.
 *  - Every trade is scored by the replica (validated exact on all 862 trades by r1-gates G1), in R per unit
 *    notional, with swap A.
 * Decision (pre-registered): if total R with the cap is below total R without it, the cap loses more than it
 * saves, D6 is dropped and recorded; otherwise its cells are pre-registered and the operator is asked.
 * Reproduce: pnpm exec tsx review/scripts/r1-d6.ts   → review/results/r1-d6.json
 */
import { writeFileSync } from "node:fs";
import { applySlippage } from "../../src/lib/market-data/prop-firm-backtest";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { rollovers, SWAP_FRACTION } from "./lib/ftmo";
import { dateIndexOf, loadDeployedMembers, mean, runSiblingAware } from "./lib/harness";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { simulateLong, swapR } from "./lib/replica";

const CAP_DAYS = 10;
type T = BacktestTrade & { algo: string };

async function main(): Promise<void> {
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const raw = loadPinnedFile(CANONICAL_PINS.d).bars;
  const idx = dateIndexOf(h4);
  const members = await loadDeployedMembers();
  const rulesOf = new Map(members.map((m) => [m.label, m.rules]));
  const union = runSiblingAware(members, h4, sessionDaily(raw), 100_000, { uniformRisk: 0.42 }).union as T[];
  const opens = raw.map((b) => Date.parse(b.date));
  const sessionOf = (ms: number): number => {
    let k = 0;
    while (k + 1 < opens.length && opens[k + 1] <= ms) {
      k++;
    }
    return k;
  };
  let totalActual = 0;
  let totalCapped = 0;
  const longer: Array<{ algo: string; entry: string; reason: string; sessions: number; r_actual: number; r_at_cap: number; swap_r_total: number; swap_r_to_cap: number }> = [];
  for (const t of union) {
    const rules = rulesOf.get(t.algo)!;
    const i = idx.get(t.entry_date)!;
    const s = simulateLong(rules, h4, i)!;
    const rActual = s.r - swapR(s, "A");
    totalActual += rActual;
    const fillMs = Date.parse(t.entry_date) + 4 * 3_600_000;
    const kf = sessionOf(fillMs);
    const kx = sessionOf(Date.parse(h4[s.exitIdx].date));
    if (kx - kf <= CAP_DAYS || kf + CAP_DAYS + 1 >= opens.length) {
      totalCapped += rActual;
      continue;
    }
    const capInstant = opens[kf + CAP_DAYS + 1];
    let j = s.exitIdx - 1;
    while (j > i && Date.parse(h4[j].date) >= capInstant) {
      j--;
    }
    const slip = rules.prop_firm?.slippage_bps ?? 0;
    const spread = rules.prop_firm?.spread_bps ?? 0;
    const capExit = applySlippage(h4[j].close, slip, false);
    const riskFrac = s.slDistance / s.entryPrice;
    const rCapGross = ((capExit - s.entryPrice) / s.entryPrice - (2 * spread) / 10_000) / riskFrac;
    const swapToCap = rollovers(fillMs, capInstant - 1).reduce((a, r) => a + r.units * SWAP_FRACTION, 0) / riskFrac;
    const rCap = rCapGross - swapToCap;
    totalCapped += rCap;
    longer.push({ algo: t.algo, entry: t.entry_date, reason: s.reason, sessions: kx - kf, r_actual: rActual, r_at_cap: rCap, swap_r_total: swapR(s, "A"), swap_r_to_cap: swapToCap });
  }
  const byReason: Record<string, unknown> = {};
  for (const reason of [...new Set(longer.map((x) => x.reason))]) {
    const g = longer.filter((x) => x.reason === reason);
    byReason[reason] = {
      n: g.length,
      total_r_actual: g.reduce((a, x) => a + x.r_actual, 0),
      total_r_at_cap: g.reduce((a, x) => a + x.r_at_cap, 0),
      r_earned_after_cap: g.reduce((a, x) => a + (x.r_actual - x.r_at_cap), 0),
      swap_r_paid_after_cap: g.reduce((a, x) => a + (x.swap_r_total - x.swap_r_to_cap), 0),
    };
  }
  const out = {
    trades: union.length,
    cap_sessions: CAP_DAYS,
    total_r_actual_swap_A: totalActual,
    total_r_with_cap_swap_A: totalCapped,
    cap_minus_actual: totalCapped - totalActual,
    cap_loses_more_than_it_saves: totalCapped < totalActual,
    held_longer: {
      n: longer.length,
      total_r_actual: longer.reduce((a, x) => a + x.r_actual, 0),
      total_r_at_cap: longer.reduce((a, x) => a + x.r_at_cap, 0),
      r_earned_after_cap: longer.reduce((a, x) => a + (x.r_actual - x.r_at_cap), 0),
      swap_r_paid_after_cap: longer.reduce((a, x) => a + (x.swap_r_total - x.swap_r_to_cap), 0),
      mean_sessions_held: mean(longer.map((x) => x.sessions)),
      by_exit_reason: byReason,
    },
    longest: [...longer].sort((a, b) => b.sessions - a.sessions).slice(0, 10),
    generated_at: new Date().toISOString(),
  };
  writeFileSync("review/results/r1-d6.json", JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...out, longest: out.longest.slice(0, 3) }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
