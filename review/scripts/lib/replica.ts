/**
 * One-trade replica of the backtest engine, for D1 (placebo entries) and D6's one-hour check.
 * It calls the engine's own exported functions; nothing is re-implemented except the ATR-ratio spread
 * proxy, which the engine does not export (copied from src/lib/market-data/portfolio-backtest.ts,
 * `hasWideSpreadProxy`, with the harness's config: 2.5 x the median ATR(14) of the last 200 bars).
 *
 *  - `eligibleBars`: whether a member's NON-pattern entry gates pass at each 4h bar, as the engine
 *    evaluates them with `dailyBarsOverride` set (the harness's mode): the ATR liquidity gate (always on),
 *    the spread proxy (on in the harness's sibling-aware runs), the regime and ADX filters on the
 *    close-stamped session dailies (`alignBarIndex`), and the remaining entry conditions (daily_bias)
 *    through `checkConditions`, with the same context the engine builds, so the bias is read with the
 *    engine's own alignment (01 A6: one session staler on the 17:00 and 21:00 UTC bars).
 *    Path state is not modelled: open positions, halts, cooldowns, the risk pool.
 *  - `simulateLong`: a long entered at bar i exactly as the engine enters and exits it: entry at the close
 *    plus slippage, `computeSlDistance`, TP = max(rr x SL, SL), then from bar i+1 the engine's
 *    `checkStagnantExit` and `pickBacktestExitPrice` (stop on a gap fills at the open, stop beats target
 *    in one bar, target fills at the level, stagnant exits at the close, all with exit slippage).
 *    Returns null when no exit occurs before the data ends (the engine drops such positions).
 *  - R is per unit of notional, so it carries no lot rounding: (move - 2 x spread_bps) / (SL / entry).
 *    Swap in R: units x fraction / (SL / entry), nights counted from the fill to the exit bar's open.
 */
import { checkStagnantExit } from "../../../src/lib/algorithm/stagnant-exit";
import { checkAtrLiquidity } from "../../../src/lib/algorithm/intraday-atr-gate";
import { computeSlDistance } from "../../../src/lib/algorithm/structural-sl";
import { checkConditions } from "../../../src/lib/conditions/evaluate";
import { isWeakTrendByAdx } from "../../../src/lib/market-data/adx-filter";
import { atr14 } from "../../../src/lib/market-data/market-state";
import { applySlippage, pickBacktestExitPrice } from "../../../src/lib/market-data/prop-firm-backtest";
import { isRangingByAtr } from "../../../src/lib/market-data/regime-filter";
import { alignBarIndex } from "../../../src/lib/market-data/resample";
import type { PriceBar } from "../../../src/lib/market-data/types";
import type { AlgorithmRules, EntryCondition } from "../../../src/types/algorithm";
import { rollovers } from "./ftmo";
import { swapFraction, type SwapModel } from "./swap";

const H4_MS = 4 * 3_600_000;
const PATTERNS = new Set(["asian_range_break", "engulfing", "outside_bar"]);
const SPREAD_GATE = { threshold_multiplier: 2.5, atr_lookback_bars: 200 };

function wideSpreadProxy(bars: PriceBar[], idx: number): boolean {
  if (idx < 14) {
    return false;
  }
  const current = atr14(bars, idx);
  if (current == null || current <= 0) {
    return false;
  }
  const start = Math.max(14, idx - SPREAD_GATE.atr_lookback_bars);
  const samples: number[] = [];
  for (let j = start; j < idx; j++) {
    const v = atr14(bars, j);
    if (v != null && v > 0) {
      samples.push(v);
    }
  }
  if (samples.length < 30) {
    return false;
  }
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length / 2)];
  if (median <= 0) {
    return false;
  }
  return current / median > SPREAD_GATE.threshold_multiplier;
}

/** The member's entry conditions without its chart pattern (what is left: daily_bias). */
export function nonPatternConditions(rules: AlgorithmRules): EntryCondition[] {
  return rules.entry_conditions.filter((c) => !PATTERNS.has((c as { pattern?: string }).pattern ?? ""));
}

export function eligibleBars(rules: AlgorithmRules, bars: PriceBar[], daily: PriceBar[], spreadGate = true): boolean[] {
  const conds = nonPatternConditions(rules) as Parameters<typeof checkConditions>[0];
  const closes = bars.map((b) => b.close);
  const cache = new Map() as unknown as Parameters<typeof checkConditions>[1]["cache"];
  const out: boolean[] = new Array(bars.length).fill(false);
  for (let i = 0; i < bars.length; i++) {
    if (checkAtrLiquidity(bars, i).skip) {
      continue;
    }
    if (spreadGate && wideSpreadProxy(bars, i)) {
      continue;
    }
    if (rules.regime_filter?.enabled && daily.length > 0) {
      const d = alignBarIndex(daily, bars[i].date);
      if (d >= 0 && isRangingByAtr(daily, d, rules.regime_filter).skip) {
        continue;
      }
    }
    if (rules.adx_filter?.enabled && daily.length > 0) {
      const d = alignBarIndex(daily, bars[i].date);
      if (d >= 0 && isWeakTrendByAdx(daily, d, rules.adx_filter).skip) {
        continue;
      }
    }
    const ctx: Parameters<typeof checkConditions>[1] = { cache, closes, bars, higherTfBars: daily, higherTfCloseStamped: true, i };
    if (conds.length > 0 && !checkConditions(conds, ctx, "all")) {
      continue;
    }
    out[i] = true;
  }
  return out;
}

export interface SimTrade {
  entryIdx: number;
  exitIdx: number;
  entryPrice: number;
  exitPrice: number;
  slDistance: number;
  reason: string;
  /** R before swap, per unit notional, after slippage (in prices) and spread. */
  r: number;
  /** Rollover units from the fill to the exit bar's open. */
  charged: Array<{ ms: number; units: number }>;
}

type ExitCfg = Parameters<typeof pickBacktestExitPrice>[3];

export function simulateLong(rules: AlgorithmRules, bars: PriceBar[], i: number, maxExitIdx = bars.length - 1): SimTrade | null {
  const slip = rules.prop_firm?.slippage_bps ?? 0;
  const spread = rules.prop_firm?.spread_bps ?? 0;
  const entry = applySlippage(bars[i].close, slip, true);
  const sl = computeSlDistance(rules.stop_loss, "long", entry, "XAU/USD", bars, i);
  if (!(sl > 0)) {
    return null;
  }
  const rr = rules.take_profit?.type === "rr_multiple" ? rules.take_profit.value : 3;
  const tp = Math.max(rr * sl, sl);
  const cfg = {
    slippageBps: slip,
    spreadBps: spread,
    commissionPct: 0,
    commissionPerLot: 0,
    maxPos: 1,
    posSize: 0,
    stopLoss: rules.stop_loss,
    takeProfit: rules.take_profit,
  } as unknown as ExitCfg;
  const pos = { entryPrice: entry, entryDate: bars[i].date, notionalValue: 1, side: "long" as const, slDistance: sl, tpDistance: tp };
  for (let j = i + 1; j <= maxExitIdx; j++) {
    const stagnant = rules.stagnant_exit?.enabled
      ? checkStagnantExit({ bars, entryBarIndex: i, currentBarIndex: j, entryPrice: entry, side: "long", stopDistance: sl, config: rules.stagnant_exit }).exit
      : false;
    const d = pickBacktestExitPrice(pos, bars[j], bars[j].close, cfg, stagnant, "XAU/USD");
    if (d) {
      const reason = d.reason === "signal_exit" && stagnant ? "stagnant_exit" : d.reason;
      const move = (d.price - entry) / entry;
      const r = (move - (2 * spread) / 10_000) / (sl / entry);
      return { entryIdx: i, exitIdx: j, entryPrice: entry, exitPrice: d.price, slDistance: sl, reason, r, charged: rollovers(Date.parse(bars[i].date) + H4_MS, Date.parse(bars[j].date)) };
    }
  }
  return null;
}

/** Swap in R for a simulated trade under a model. */
export function swapR(t: SimTrade, model: SwapModel): number {
  const perNotional = t.charged.reduce((a, c) => a + c.units * swapFraction(model, c.ms), 0);
  return perNotional / (t.slDistance / t.entryPrice);
}
