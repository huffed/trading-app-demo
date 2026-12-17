/**
 * Bars, as the engine and the bench both read them.
 *
 * A bar is stamped with the instant it opens. Its close instant is not
 * stored: it comes from the venue's grid (07 R1.2), so a stored close can
 * never disagree with the grid. A rule is handed closed bars only.
 */

export const TIMEFRAMES = ["M1", "M5", "M15", "M30", "H1", "H4", "D"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];

/** Which price a bar's open, high, low and close are: the mid, or one side of the book. */
export type PriceSide = "mid" | "bid" | "ask";

export interface Bar {
  /** The instant the bar opens, in milliseconds since the epoch. */
  readonly openTime: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  /** The provider's tick volume; 0 when it reports none. */
  readonly volume: number;
}

/**
 * The bars of one instrument on one timeframe and one side of the book, in
 * open-time order. `ticker` uses the app's vocabulary ("XAU/USD"); a venue's
 * symbol for it appears only in its specification.
 */
export interface BarSeries {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  readonly bars: readonly Bar[];
}

export function isTimeframe(value: string): value is Timeframe {
  return (TIMEFRAMES as readonly string[]).includes(value);
}

/**
 * The bar's prices are finite and ordered: low at or below open and close,
 * high at or above them. Returns the first problem found, or undefined.
 */
export function barProblem(bar: Bar): string | undefined {
  const prices = [bar.open, bar.high, bar.low, bar.close];
  // Whole milliseconds: a fractional stamp is a unit or parsing mistake.
  if (!Number.isSafeInteger(bar.openTime)) {
    return "open time is not an instant in whole milliseconds";
  }
  // A zero or negative price is a placeholder for missing data, which fails closed (07 R2.8).
  if (!prices.every((p) => Number.isFinite(p) && p > 0)) {
    return "a price is not a positive finite number";
  }
  if (bar.low > Math.min(bar.open, bar.close)) return "low is above the open or the close";
  if (bar.high < Math.max(bar.open, bar.close)) return "high is below the open or the close";
  if (!Number.isFinite(bar.volume) || bar.volume < 0) return "volume is negative or not a number";
  return undefined;
}
