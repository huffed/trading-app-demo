/**
 * Mechanics checks on a hold-out run, before any statistic is computed (reviewer finding M2, C1; 06-improvements.md
 * Appendix A). Gates G1 and G2a were in-sample only; these repeat them on the hold-out trades:
 *  - every trade's exit is reproduced by the replica (same exit day, price to 1e-6, reason);
 *  - every trade's entry bar is eligible under `eligibleBars`;
 *  - no trade exits by `signal_exit` or `force_close` (the engine's drawdown stop and daily-loss halt);
 *  - each member's last entry date, and the trades entered before S (warm-up, not counted).
 * A script that gets `ok: false` writes the checks and stops without computing its statistics.
 */
import type { BacktestTrade, PriceBar } from "../../../src/lib/market-data/types";
import { dateIndexOf, type Member } from "./harness";
import { HOLDOUT, inHoldout } from "./holdout";
import { eligibleBars, simulateLong } from "./replica";

type T = BacktestTrade & { algo: string };

export interface HoldoutChecks {
  ok: boolean;
  trades_in_holdout: number;
  replica_mismatches: number;
  ineligible_entries: number;
  signal_or_force_exits: number;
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
  let badExits = 0;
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
    if (t.exit_reason === "signal_exit" || t.exit_reason === "force_close") {
      badExits++;
    }
    const s = simulateLong(rulesOf.get(t.algo)!, h4, i);
    const same = s !== null && h4[s.exitIdx].date.slice(0, 10) === t.exit_date.slice(0, 10) && Math.abs(s.exitPrice - t.exit_price) <= 1e-6 * t.exit_price && s.reason === t.exit_reason;
    if (!same) {
      mismatches++;
      if (examples.length < 10) {
        examples.push({ algo: t.algo, entry: t.entry_date, engine: { exit: t.exit_date, price: t.exit_price, reason: t.exit_reason }, replica: s ? { exit: h4[s.exitIdx].date, price: s.exitPrice, reason: s.reason } : null });
      }
    }
  }
  const lastEntry: Record<string, string | null> = {};
  for (const m of members) {
    const mine = trades.filter((t) => t.algo === m.label).map((t) => t.entry_date).sort();
    lastEntry[m.label] = mine.length ? mine[mine.length - 1] : null;
  }
  return {
    ok: mismatches === 0 && ineligible === 0 && badExits === 0,
    trades_in_holdout: trades.length,
    replica_mismatches: mismatches,
    ineligible_entries: ineligible,
    signal_or_force_exits: badExits,
    examples,
    last_entry_by_member: lastEntry,
    entries_before_start: allTrades.filter((t) => t.entry_date < HOLDOUT.start).length,
  };
}
