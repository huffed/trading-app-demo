/**
 * Mechanics checks on a hold-out run, before any statistic is computed (reviewer findings M2 and C1;
 * 06-improvements.md Appendix A; amended by the operator's message of 2026-12-14). Gates G1 and G2a were in-sample
 * only; these repeat them on the hold-out trades:
 *  - every trade's entry bar is eligible under `eligibleBars`;
 *  - every trade's exit is reproduced by the replica (same exit day, price to 1e-6, reason), except a `force_close`
 *    (the engine's daily-loss or portfolio halt, which the replica cannot reproduce): that trade is kept as the
 *    engine closed it, its exit bar is located (the bar of the exit day whose close, with exit slippage, is the exit
 *    price) and it is listed;
 *  - no trade exits by `signal_exit` (with the member drawdown stop off there should be none);
 *  - more than five force_closes stops the run (the operator's rule: stop and ask);
 *  - each member's last entry date, and the trades entered before S (warm-up, not counted).
 * A script that gets `ok: false` writes the checks and stops without computing its statistics.
 */
import { applySlippage } from "../../../src/lib/market-data/prop-firm-backtest";
import type { BacktestTrade, PriceBar } from "../../../src/lib/market-data/types";
import type { AlgorithmRules } from "../../../src/types/algorithm";
import { dateIndexOf, type Member } from "./harness";
import { HOLDOUT, inHoldout } from "./holdout";
import { eligibleBars, simulateLong, type SimTrade } from "./replica";

type T = BacktestTrade & { algo: string };

export const MAX_FORCE_CLOSES = 5;

/** Whether the replica's trade from the same entry bar reproduces the engine's exit exactly. */
export function replicaMatches(t: BacktestTrade, s: SimTrade | null, h4: PriceBar[]): s is SimTrade {
  return s !== null && h4[s.exitIdx].date.slice(0, 10) === t.exit_date.slice(0, 10) && Math.abs(s.exitPrice - t.exit_price) <= 1e-6 * t.exit_price && s.reason === t.exit_reason;
}

/** The engine's exit bar for a trade entered at bar `i`: the replica's when it reproduces the engine's exit; for a
 *  `force_close`, the first bar after entry on the exit day whose close with exit slippage equals the exit price;
 *  otherwise null. */
export function engineExitBar(t: BacktestTrade, rules: AlgorithmRules, h4: PriceBar[], i: number): number | null {
  if (t.exit_reason === "force_close") {
    const slip = rules.prop_firm?.slippage_bps ?? 0;
    const day = t.exit_date.slice(0, 10);
    for (let j = i + 1; j < h4.length; j++) {
      const d = h4[j].date.slice(0, 10);
      if (d > day) {
        break;
      }
      if (d === day && Math.abs(applySlippage(h4[j].close, slip, false) - t.exit_price) <= 1e-6 * t.exit_price) {
        return j;
      }
    }
    return null;
  }
  const s = simulateLong(rules, h4, i);
  return replicaMatches(t, s, h4) ? s.exitIdx : null;
}

export interface ForceCloseRow {
  algo: string;
  entry: string;
  exit_day: string;
  exit_price: number;
  located_bar: string | null;
  replica: { exit: string; price: number; reason: string } | null;
}

export interface HoldoutChecks {
  ok: boolean;
  stop_reason: string | null;
  trades_in_holdout: number;
  replica_mismatches: number;
  ineligible_entries: number;
  signal_exits: number;
  force_closes: ForceCloseRow[];
  examples: Array<Record<string, unknown>>;
  last_entry_by_member: Record<string, string | null>;
  entries_before_start: number;
}

/** `allTrades` is the run's whole union (including the warm-up before S); the checks cover the hold-out trades. */
export function holdoutChecks(members: Member[], h4: PriceBar[], daily: PriceBar[], allTrades: T[]): HoldoutChecks {
  const idx = dateIndexOf(h4);
  const rulesOf = new Map(members.map((m) => [m.label, m.rules]));
  const elig = new Map(members.map((m) => [m.label, eligibleBars(m.rules, h4, daily)]));
  const trades = allTrades.filter((t) => inHoldout(t.entry_date));
  let mismatches = 0;
  let ineligible = 0;
  let signalExits = 0;
  const forceCloses: ForceCloseRow[] = [];
  const examples: Array<Record<string, unknown>> = [];
  for (const t of trades) {
    const i = idx.get(t.entry_date);
    if (i === undefined) {
      mismatches++;
      continue;
    }
    if (!elig.get(t.algo)![i]) {
      ineligible++;
    }
    if (t.exit_reason === "signal_exit") {
      signalExits++;
    }
    const rules = rulesOf.get(t.algo)!;
    const s = simulateLong(rules, h4, i);
    const replica = s ? { exit: h4[s.exitIdx].date, price: s.exitPrice, reason: s.reason } : null;
    if (t.exit_reason === "force_close") {
      const j = engineExitBar(t, rules, h4, i);
      forceCloses.push({ algo: t.algo, entry: t.entry_date, exit_day: t.exit_date, exit_price: t.exit_price, located_bar: j === null ? null : h4[j].date, replica });
      if (j === null) {
        mismatches++;
      }
      continue;
    }
    if (!replicaMatches(t, s, h4)) {
      mismatches++;
      if (examples.length < 10) {
        examples.push({ algo: t.algo, entry: t.entry_date, engine: { exit: t.exit_date, price: t.exit_price, reason: t.exit_reason }, replica });
      }
    }
  }
  const lastEntry: Record<string, string | null> = {};
  for (const m of members) {
    const mine = trades.filter((t) => t.algo === m.label).map((t) => t.entry_date).sort();
    lastEntry[m.label] = mine.length ? mine[mine.length - 1] : null;
  }
  const reasons: string[] = [];
  if (mismatches) reasons.push(`${mismatches} replica mismatch(es)`);
  if (ineligible) reasons.push(`${ineligible} ineligible entr(ies)`);
  if (signalExits) reasons.push(`${signalExits} signal_exit(s)`);
  if (forceCloses.length > MAX_FORCE_CLOSES) reasons.push(`${forceCloses.length} force_closes, more than ${MAX_FORCE_CLOSES}: stop and ask the operator`);
  return {
    ok: reasons.length === 0,
    stop_reason: reasons.length ? reasons.join("; ") : null,
    trades_in_holdout: trades.length,
    replica_mismatches: mismatches,
    ineligible_entries: ineligible,
    signal_exits: signalExits,
    force_closes: forceCloses,
    examples,
    last_entry_by_member: lastEntry,
    entries_before_start: allTrades.filter((t) => t.entry_date < HOLDOUT.start).length,
  };
}

export interface DrawdownCrossing {
  member: string;
  crossed: boolean;
  first_crossing_exit_day: string | null;
  lowest_equity_pct: number;
  lowest_on: string | null;
}

/** Whether and when each member's realised equity, from the run's start (the first hold-out bar, 2006), would have
 *  fallen `pct`% below its starting capital: the measure the engine's per-member stop uses (`prop-firm-backtest.ts`
 *  checkHalts: (capital - equity) / capital, equity realised, checked after each close). `cost` charges an extra
 *  amount per trade (the swap) that the engine's own measure does not see; pass `() => 0` for the engine's view. */
export function drawdownCrossings(allTrades: T[], members: Member[], capital: number, pct: number, cost: (t: T) => number): DrawdownCrossing[] {
  return members.map((m) => {
    const mine = allTrades
      .filter((t) => t.algo === m.label)
      .sort((a, b) => a.exit_date.localeCompare(b.exit_date) || a.entry_date.localeCompare(b.entry_date));
    let equity = capital;
    let lowest = capital;
    let lowestOn: string | null = null;
    let first: string | null = null;
    for (const t of mine) {
      equity += t.pnl - cost(t);
      if (equity < lowest) {
        lowest = equity;
        lowestOn = t.exit_date;
      }
      if (first === null && ((capital - equity) / capital) * 100 >= pct) {
        first = t.exit_date;
      }
    }
    return { member: m.label, crossed: first !== null, first_crossing_exit_day: first, lowest_equity_pct: (100 * lowest) / capital, lowest_on: lowestOn };
  });
}
