/**
 * E0's exit scenarios (tests/characterisation/live-exit.test.ts, live-exit-no-quote.test.ts and auto-pause.test.ts):
 * two golden trades of "Engulfing25+DailyBias 4h" (tests/golden/), the position the live engine stores for each,
 * worked by hand from the pinned bars and the golden file, and the harness that drives them. An entry is production's
 * path, a scan 30 s after the signal bar closes with a quote at the next bar's open; an exit is the 5-minute manage
 * tick, or a later scan, at a moment and a quote the test picks, on the pinned bars closed by then, under a fake clock,
 * against tests/helpers/fake-supabase.ts, seeded with the algorithm and any rows the test adds.
 * The bar, quote, cache and calendar modules are mocked by each test file, which also makes `fetch` and the broker
 * registry throw (decision 0014, condition 3); this module only feeds those mocks. A quote of "upstream" leaves
 * `fetchBatchQuotes` alone: quote-fallback.test.ts does not mock it, and its `fetch` answers it.
 */
import { readFileSync } from "node:fs";
import { expect, vi } from "vitest";
import { getCachedPrices } from "@/lib/market-data/price-cache";
import { getFreshPricesForScan } from "@/lib/market-data/prices";
import { fetchBatchQuotes } from "@/lib/market-data/twelve-data";
import type { PriceBar } from "@/lib/market-data/types";
import { scanAlgorithm, type ScanResult } from "@/lib/scan/engine";
import { manageActiveAlgorithms } from "@/lib/scan/manage";
import { loadPinnedBars } from "../../scripts/canonical/lib/pinned-eval";
import { GOLDEN_PATH, loadRulesFixture, type GoldenFile, type GoldenTrade } from "../golden/replay";
import { FakeDatabase, type Row } from "./fake-supabase";

export const USER = "00000000-0000-4000-8000-0000000000e0";
export const ALGO_ID = "52e911a6-b4ed-4507-b0a3-5414e40ec16c";
const ALGO_NAME = "Engulfing25+DailyBias 4h";
export const HOUR = 3_600_000;
/** The paper book's risk per trade: 0.42% of $100,000. */
export const RISK = 0.0042;
const ONE_R = 420;

export const H4 = loadPinnedBars("XAU/USD", "h4").bars.filter((b) => b.date >= "2025-10-01");
const D1 = loadPinnedBars("XAU/USD", "d").bars.filter((b) => b.date >= "2025-06-01");

/** The rules' backtest costs as fractions of price: slippage per fill, spread per side. */
const PROP_FIRM = loadRulesFixture().algorithms.find((a) => a.name === ALGO_NAME)?.rules.prop_firm;
export const SLIP = (PROP_FIRM?.slippage_bps ?? Number.NaN) / 10_000;
export const SPREAD = (PROP_FIRM?.spread_bps ?? Number.NaN) / 10_000;

export interface Scenario {
  kind: "stop" | "target";
  title: string;
  signalBar: string;
  scanAt: string;
  /** The open of the bar after the signal bar: the quote at the scan, and the entry. */
  quote: number;
  /** The stored position, by hand in the comment above each scenario. */
  stop: number;
  target: number;
  quantity: number;
  /** Live's exit reason and event, and the R a fill at the level makes. */
  reason: string;
  event: string;
  r: number;
  /** The first bar that trades the level, and the bar closes the tick sees open before it. */
  exitBar: string;
  closesBefore: number;
  /** That bar's extreme beyond the level, and the R a fill there makes. */
  through: number;
  throughR: number;
  /** How far golden's level moves with its entry: 0 for a stop at an anchor, 1 + 2.5 for a 2.5 R target. */
  shift: number;
  /** Golden's ounces: 0.42% of its equity over its stop distance, and that floored to 0.01 lots (1 oz). */
  unfloored: number;
  ounces: number;
  /** Why golden's exit price differs from live's. */
  fillGap: string;
}

/**
 * By hand: the stop is the low of the 2026-01-05 22:00Z bar (4427.635), the lowest of the signal bar and the four
 * before it, less 0.1 × ATR(14) 37.147969 = 4423.920203; distance 4468.165 − 4423.920203 = 44.244797; quantity
 * 420 / 44.244797 = 9.492642; target 4468.165 + 2.5 × 44.244797 = 4578.776992. No bar low reaches the stop before
 * 2026-01-07 14:00Z (4423.385); a fill there is (4423.385 − 4468.165) / 44.244797 = −1.012096 R. Golden: 0.42% of
 * 101,581.49 over 4468.3134 − 4423.920203 is 9.6105 oz, floored to 9.
 */
export const STOP: Scenario = {
  kind: "stop",
  title: "the 2026-01-06 10:00Z long, stopped on 2026-01-07",
  signalBar: "2026-01-06T10:00:00.000Z",
  scanAt: "2026-01-06T14:00:30.000Z",
  quote: 4468.165,
  stop: 4423.920203,
  target: 4578.776992,
  quantity: 9.492642,
  reason: "stop_loss",
  event: "stop_loss_hit",
  r: -1,
  exitBar: "2026-01-07T14:00:00.000Z",
  closesBefore: 6,
  through: 4423.385,
  throughR: -1.012096,
  shift: 0,
  unfloored: 9.6105,
  ounces: 9,
  fillGap: "live fills at the quote, the backtester at the stop less slippage",
};

/**
 * By hand: the stop is the low of the 2026-01-18 22:00Z bar (4646.135) less 0.1 × ATR(14) 32.712638 = 4642.863736;
 * distance 4676.35 − 4642.863736 = 33.486264; quantity 420 / 33.486264 = 12.542456; target
 * 4676.35 + 2.5 × 33.486264 = 4760.065660. No bar high reaches it before 2026-01-20 14:00Z (4762.47); a fill there is
 * (4762.47 − 4676.35) / 33.486264 = 2.571801 R. Golden: 0.42% of 100,754.98 over 4676.58382 − 4642.863736 is
 * 12.5495 oz, floored to 12.
 */
export const TARGET: Scenario = {
  kind: "target",
  title: "the 2026-01-19 14:00Z long, target 2026-01-20",
  signalBar: "2026-01-19T14:00:00.000Z",
  scanAt: "2026-01-19T18:00:30.000Z",
  quote: 4676.35,
  stop: 4642.863736,
  target: 4760.06566,
  quantity: 12.542456,
  reason: "take_profit",
  event: "take_profit_hit",
  r: 2.5,
  exitBar: "2026-01-20T14:00:00.000Z",
  closesBefore: 5,
  through: 4762.47,
  throughR: 2.571801,
  shift: 3.5,
  unfloored: 12.5495,
  ounces: 12,
  fillGap: "its target sits 3.5 entry slippages higher, from its slipped entry, less exit slippage",
};

/** A quote for the mocked `fetchBatchQuotes`; null for none; "upstream" for the real one, which the test's `fetch` answers. */
export type Quote = number | null | "upstream";

export type Golden = GoldenTrade & { r_nominal: number; equity_at_entry: number };

/** The golden backtest's trade for this algorithm on a signal bar; one without its R or equity throws. */
export function goldenTrade(signalBar: string): Golden {
  const golden = JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as GoldenFile;
  const trade = golden.runs["100k_paper_capital"].trades.find(
    (t) => t.algorithm === ALGO_NAME && t.entry_date === signalBar
  );
  if (trade?.r_nominal == null || trade.equity_at_entry == null) {
    throw new Error(`the golden file has no trade with an R and an equity on ${signalBar}`);
  }
  return { ...trade, r_nominal: trade.r_nominal, equity_at_entry: trade.equity_at_entry };
}

/** The ounces behind a golden trade's P&L: its price move less the round-trip spread, per ounce. */
export function goldenOunces(g: Golden): number {
  return g.pnl / (g.exit_price - g.entry_price - g.entry_price * 2 * SPREAD);
}

/** Whether a quantity in ounces is a whole number of 0.01 lots, 1 oz of gold each. */
export function wholeLots(ounces: number): boolean {
  return Math.abs(ounces - Math.round(ounces)) < 0.001;
}

export const after = (at: string, ms: number): string =>
  new Date(Date.parse(at) + ms).toISOString();

/** The first H4 bar from `from` whose range holds `level`. */
export function firstBarTrading(level: number, from: string): PriceBar | undefined {
  return H4.find((b) => b.date >= from && b.low <= level && level <= b.high);
}

function algorithm(): Parameters<typeof scanAlgorithm>[2] {
  const found = loadRulesFixture().algorithms.find((a) => a.name === ALGO_NAME);
  if (!found) throw new Error(`the rules fixture has no ${ALGO_NAME}`);
  return {
    id: ALGO_ID,
    name: ALGO_NAME,
    description: "E0 scenario",
    rules: found.rules,
    capital: 100_000,
    status: "active",
    algorithm_watchlist: [{ ticker: "XAU/USD", name: "Gold" }],
    live_trading_enabled: false,
    broker_connection_id: null,
  };
}

/** The bars closed by `at`: an H4 bar four hours after it opens, a D1 bar a day after. */
function closedBy(bars: PriceBar[], hours: number, at: string): PriceBar[] {
  return bars.filter((b) => Date.parse(b.date) + hours * HOUR <= Date.parse(at));
}

/** Moves the clock to `at` and serves the bars closed by then and, unless null or "upstream", one quote. */
function marketAt(at: string, quote: Quote): void {
  vi.setSystemTime(new Date(at));
  const h4 = closedBy(H4, 4, at);
  const d1 = closedBy(D1, 24, at);
  vi.mocked(getFreshPricesForScan).mockImplementation((_t, _s, interval) =>
    Promise.resolve(interval === "1day" ? d1 : h4)
  );
  vi.mocked(getCachedPrices).mockImplementation((_t, _s, interval) =>
    Promise.resolve(interval === "1day" ? d1 : null)
  );
  if (quote === "upstream") {
    if (vi.isMockFunction(fetchBatchQuotes)) {
      throw new Error(
        'a quote of "upstream" needs the real fetchBatchQuotes, and this file mocks it'
      );
    }
    return;
  }
  vi.mocked(fetchBatchQuotes).mockResolvedValue(
    new Map(quote === null ? [] : [["XAU/USD", quote]])
  );
}

/** One scenario's database, seeded with the algorithm at the clock's time, and the calls that drive it. */
export class ExitHarness {
  readonly db: FakeDatabase;
  /** A copy of the position as the scan stored it. */
  opened: Row = {};

  /** `extra`: more seed tables beside the algorithm's row, none by default. */
  constructor(extra: Record<string, Row[]> = {}) {
    const { rules, name, status } = algorithm();
    const seed = { id: ALGO_ID, user_id: USER, name, rules, status, live_trading_enabled: false };
    this.db = new FakeDatabase({ algorithms: [{ ...seed, broker_connection_id: null }], ...extra });
  }

  /** The position the scan opened: the last row stored, after any the test seeded. */
  stored(): Row {
    const row = this.db.rows("paper_positions").at(-1);
    if (!row) throw new Error("no position is stored");
    return row;
  }

  /** The scan after the signal bar closes, quoting the scenario's quote by default; keeps a copy of the position it opened. */
  async enter(s: Scenario, quote: Quote = s.quote): Promise<void> {
    marketAt(s.scanAt, quote);
    const result = await scanAlgorithm(this.db.client(), USER, algorithm());
    expect([result.errors, result.positions_opened]).toEqual([[], 1]);
    this.opened = structuredClone(this.stored());
  }

  /** One manage tick at `at`; the tables it read. */
  async manage(at: string, quote: Quote): Promise<string[]> {
    const from = this.db.reads.length;
    marketAt(at, quote);
    const results = await manageActiveAlgorithms(this.db.client());
    expect(results.flatMap((r) => r.errors)).toEqual([]);
    return this.db.reads.slice(from);
  }

  /**
   * One `scanAlgorithm` at `at`; its result. It passes the fixture's watchlist, not the route's read of the table with
   * `auto_paused`, so a paused pair is still scanned here (docs/DEBT.md D-47).
   */
  async scan(at: string, quote: Quote): Promise<ScanResult> {
    marketAt(at, quote);
    const result = await scanAlgorithm(this.db.client(), USER, algorithm());
    expect(result.errors).toEqual([]);
    return result;
  }

  /** A tick 30 s after each H4 bar close after `from` and up to `to`, quoting the close or nothing. */
  async tickCloses(from: string, to: string, quoted: boolean): Promise<unknown[]> {
    const statuses: unknown[] = [];
    for (const bar of H4) {
      const at = after(bar.date, 4 * HOUR + 30_000);
      if (at <= from || at > to) continue;
      await this.manage(at, quoted ? bar.close : null);
      statuses.push(this.stored().status);
    }
    return statuses;
  }

  refusedWrites(): unknown[] {
    return this.db.writes.filter((w) => w.error !== null);
  }

  realizedR(): number {
    return (this.stored().realized_pnl as number) / ONE_R;
  }
}
