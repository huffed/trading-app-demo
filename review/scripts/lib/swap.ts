/**
 * FTMO's overnight swap in the review harness (Phase 6; operator, 2026-12-14: "Put the swap in the harness, as
 * Phase 6 planned, so every test below carries it").
 *
 * Applied to the engine's own trade list, trade by trade:
 *  - Nights: the 17:00 New York rollovers, Monday to Friday, Wednesday counted three times, strictly after the
 *    fill (entry_date + 4h, the signal bar's close) and at or before the open of the exit bar. The exit bar is
 *    the first 4h bar of the exit day, after the entry bar, whose range touches the stop or the target, else
 *    the last bar of that day (stagnant and forced exits), exactly as review/scripts/ftmo-costs.ts (02a §2).
 *  - Dollars: units x fraction of price per night x the position's notional. The notional is recovered from
 *    the trade itself: the engine books pnl = notional x (move / entry) - notional x 2 x spread_bps (commission
 *    0 in the deployed rules), so notional = pnl / (move/entry - 2 x spread_bps). When that denominator is
 *    under 2 bp (a near-flat exit) it falls back to the sizing rule, equity_at_entry x risk% / (SL distance /
 *    entry). `checkNotional` reports how often the two agree.
 *  - Booking: the charge is subtracted from pnl and added to mae. Adding it to mae is conservative: the
 *    challenge simulators apply mae on every open day, so they see the whole charge from the first night.
 *  - Models: A, the operator's reading of 18 November 2026 (0.0156% of price a night, the headline);
 *    C_low and C_high, the monthly fed funds rate (pinned FRED series) plus 1.72 or 3.41 points, over 360
 *    days, calibrated as in 02a §2. An optional extra round-turn fraction carries a commission.
 *
 * What it does not do: the engine's own path gates (daily-loss halt, portfolio halt, risk pool,
 * consecutive-loss halt, drawdown stop) run inside the engine and do not see the swap; the engine's
 * compounding of size is unchanged. The challenge simulators de-compound by equity_at_entry, so their
 * per-trade returns carry the swap exactly; only those engine gates miss it.
 */
import type { BacktestTrade, PriceBar } from "../../../src/lib/market-data/types";
import type { AlgorithmRules } from "../../../src/types/algorithm";
import { rollovers, SWAP_FRACTION } from "./ftmo";
import { reconstructGeometry } from "./harness";
import { loadPinnedFile } from "./pins";

export type SwapModel = "none" | "A" | "C_low" | "C_high";

export const FED_FUNDS_PIN = "review/data/fedfunds-monthly-pinned-2026-12-14.json";
const H4_MS = 4 * 3_600_000;
/** 02a §2's calibration: A's reading against October 2026's 3.88%, and the February 2026 reading (0.0196%) against 3.64%. */
export const MARKUP_LOW = SWAP_FRACTION * 100 * 360 - 3.88;
export const MARKUP_HIGH = 0.0001958378602958244 * 100 * 360 - 3.64;

let fedFundsByMonth: Map<string, number> | null = null;
let fedFundsLast: { month: string; value: number } | null = null;

function fedFunds(ms: number): number {
  if (!fedFundsByMonth) {
    const pin = loadPinnedFile(FED_FUNDS_PIN) as unknown as { bars: Array<{ date: string; value: number }> };
    fedFundsByMonth = new Map(pin.bars.map((r) => [r.date.slice(0, 7), r.value]));
    const last = pin.bars[pin.bars.length - 1];
    fedFundsLast = { month: last.date.slice(0, 7), value: last.value };
  }
  const month = new Date(ms).toISOString().slice(0, 7);
  const v = fedFundsByMonth.get(month);
  if (v !== undefined) {
    return v;
  }
  if (fedFundsLast && month > fedFundsLast.month) {
    return fedFundsLast.value;
  }
  throw new Error(`fed funds: no value for ${month}`);
}

/** Fraction of price charged for one swap unit (one night) on the night at `ms`. */
export function swapFraction(model: SwapModel, ms: number): number {
  switch (model) {
    case "none":
      return 0;
    case "A":
      return SWAP_FRACTION;
    case "C_low":
      return (fedFunds(ms) + MARKUP_LOW) / 100 / 360;
    case "C_high":
      return (fedFunds(ms) + MARKUP_HIGH) / 100 / 360;
  }
}

export interface SwapRow {
  /** Rollovers the trade was open over, Wednesday counted three times. */
  units: number;
  nights: number;
  notional: number;
  notionalSource: "pnl" | "sizing";
  /** Notional implied by the sizing rule, for the agreement check. */
  sizingNotional: number;
  /** The rollover instants and their units. */
  charged: Array<{ ms: number; units: number }>;
  fillMs: number;
  exitBarOpenMs: number;
}

/** Locate each trade's rollovers and notional. `rulesOf` maps the trade's member label to its rules. */
export function swapRows(
  trades: Array<BacktestTrade & { algo: string }>,
  rulesOf: Map<string, AlgorithmRules>,
  bars: PriceBar[],
  dateIndex: Map<string, number>,
  capital: number,
  riskPct: number,
  /** The exact exit bar's index when known (the replica's, checked against the engine's exit); without it the
   *  exit bar is located by day, which charges stagnant exits before 17:00 New York one rollover too many
   *  (reviewer finding L4). */
  exitBarOf?: (t: BacktestTrade & { algo: string }, entryIdx: number) => number | null
): SwapRow[] {
  const lastBarOfDay = new Map<string, number>();
  for (const b of bars) {
    lastBarOfDay.set(b.date.slice(0, 10), Date.parse(b.date));
  }
  return trades.map((t) => {
    const rules = rulesOf.get(t.algo);
    if (!rules) {
      throw new Error(`swap: no rules for ${t.algo}`);
    }
    const g = reconstructGeometry(t, rules, bars, dateIndex);
    if (!g) {
      throw new Error(`swap: geometry unresolved for ${t.algo} ${t.entry_date}`);
    }
    const fillMs = Date.parse(t.entry_date) + H4_MS;
    const exitDay = t.exit_date.slice(0, 10);
    let exitOpen = lastBarOfDay.get(exitDay) ?? Date.parse(t.exit_date);
    const exact = exitBarOf ? exitBarOf(t, g.idx) : null;
    if (exact !== null && exact !== undefined) {
      exitOpen = Date.parse(bars[exact].date);
    } else {
      for (let j = g.idx + 1; j < bars.length; j++) {
        const b = bars[j];
        const day = b.date.slice(0, 10);
        if (day > exitDay) {
          break;
        }
        const touches = t.side === "long" ? b.low <= g.sl || b.high >= g.tp : b.high >= g.sl || b.low <= g.tp;
        if (day === exitDay && touches) {
          exitOpen = Date.parse(b.date);
          break;
        }
      }
    }
    const charged = rollovers(fillMs, exitOpen);
    const spreadBps = rules.prop_firm?.spread_bps ?? 0;
    const commissionPct = rules.prop_firm?.commission_pct ?? 0;
    const move = t.side === "long" ? (t.exit_price - t.entry_price) / t.entry_price : (t.entry_price - t.exit_price) / t.entry_price;
    // The engine books pnl = notional x move - notional x 2 x spread_bps/1e4 - notional x 2 x commission_pct/100.
    const denom = move - (2 * spreadBps) / 10_000 - (2 * commissionPct) / 100;
    const riskUsd = ((t.equity_at_entry ?? capital) * riskPct) / 100;
    const sizingNotional = riskUsd / (g.slDistance / t.entry_price);
    const fromPnl = Math.abs(denom) >= 2e-4 ? t.pnl / denom : NaN;
    const usePnl = Number.isFinite(fromPnl) && fromPnl > 0;
    return {
      units: charged.reduce((a, r) => a + r.units, 0),
      nights: charged.length,
      notional: usePnl ? fromPnl : sizingNotional,
      notionalSource: usePnl ? "pnl" : "sizing",
      sizingNotional,
      charged,
      fillMs,
      exitBarOpenMs: exitOpen,
    };
  });
}

/** Swap dollars for one row under a model (each night at its own rate). */
export function swapUsd(row: SwapRow, model: SwapModel): number {
  return row.charged.reduce((a, r) => a + r.units * swapFraction(model, r.ms), 0) * row.notional;
}

/** The trade list with the swap (and an optional round-turn commission fraction) booked in pnl and mae. */
export function applySwap<T extends BacktestTrade>(trades: T[], rows: SwapRow[], model: SwapModel, extraRoundTurnFraction = 0): T[] {
  return trades.map((t, i) => {
    const cost = swapUsd(rows[i], model) + extraRoundTurnFraction * rows[i].notional;
    return { ...t, pnl: t.pnl - cost, mae: (t.mae ?? 0) + cost };
  });
}

/** The trade list with a spread charged after the run: notional x 2 x bps/1e4 off pnl, bps chosen per trade. The
 *  engine charges spread on P&L only, never in fills, so the fills equal a run with that spread; but the engine's
 *  path logic reads each trade's P&L before this charge (the re-entry cooldown after a loss, the 0.25R loss streak
 *  behind the soft daily halt, the daily-loss and portfolio halts, compounded size), so a true run's trade list can
 *  differ slightly (second reviewer L1). */
export function applySpread<T extends BacktestTrade>(trades: T[], rows: SwapRow[], bpsOf: (t: T) => number): T[] {
  return trades.map((t, i) => ({ ...t, pnl: t.pnl - (rows[i].notional * 2 * bpsOf(t)) / 10_000 }));
}

/** How often the pnl-derived notional agrees with the sizing rule (within `tol`, relative). */
export function checkNotional(rows: SwapRow[], tol = 0.02): { n: number; from_pnl: number; agree_within_tol: number; median_ratio: number } {
  const ratios = rows.filter((r) => r.notionalSource === "pnl").map((r) => r.notional / r.sizingNotional);
  const s = [...ratios].sort((a, b) => a - b);
  return {
    n: rows.length,
    from_pnl: ratios.length,
    agree_within_tol: ratios.filter((x) => Math.abs(x - 1) <= tol).length,
    median_ratio: s.length ? s[Math.floor(s.length / 2)] : NaN,
  };
}
