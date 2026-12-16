/**
 * The look-ahead trap (07 R1.1(b), R1.2): a bar series seen "as of now", which
 * holds only the bars whose close instant (grid.ts) is at or before now.
 *
 * A bar is visible from its close on, inclusive. A decision taken at bar i's
 * close sees bar i; its fill at bar i+1's open (07 §13 F1) does not see bar i+1,
 * which closes later. Bars are counted by index from the oldest, so a time exit
 * counted from the fill bar (F10) counts closes, which grid.ts gives.
 *
 * How this differs from slicing the array at now:
 * - A slice is cut by its caller, and the cut is where the bug lives: cutting
 *   at the open (openTime <= now) shows the bar still forming, which is how the
 *   old backtest read its 4-hour bias a session early (01 A6). Here the cut is
 *   made once, from the grid's close instants.
 * - Reading past a slice's end, or before its start, gives undefined, which a
 *   rule can default and carry on with; a rule handed the whole array and an
 *   index can read past the index. Here any such read throws LookAheadError, so
 *   a peeking rule fails its test instead of passing quietly.
 * - A rule is handed a view, never the series. The view is a frozen object whose
 *   methods close over the bars: no property leads to the array or to a later
 *   view, `last` returns a frozen copy, and the bars are frozen copies. Every
 *   refused read is also counted on the series, so a rule that catches the
 *   error is still caught by whoever ran it.
 */
import { closeTime, gridProblem } from "./grid";
import type { Bar, BarSeries, PriceSide, Timeframe } from "./bar";

/** One series as of one instant: only its closed bars, oldest first. */
export interface ClosedBars {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  /** The instant the view is as of. */
  readonly now: number;
  /** How many bars have closed at or before now. */
  readonly length: number;
  /** The closed bar at `index`, 0 the oldest; any other index throws LookAheadError. */
  at(index: number): Bar;
  /** The last `count` closed bars, oldest first; more than `length` throws LookAheadError. */
  last(count: number): readonly Bar[];
}

/** A series checked against the grid, from which views are cut. The runner holds it, never a rule. */
export interface ClosedSeries {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  asOf(now: number): ClosedBars;
  /** How many reads its views have refused, caught or not. */
  refusedReads(): number;
}

/** A read of a bar that has not closed, or that does not exist. */
export class LookAheadError extends Error {
  readonly index: number;
  readonly now: number;
  /** The close instant of the bar at `index`, when the series has one. */
  readonly closeTime: number | undefined;

  constructor(message: string, index: number, now: number, closeTime: number | undefined) {
    super(message);
    this.name = "LookAheadError";
    this.index = index;
    this.now = now;
    this.closeTime = closeTime;
  }
}

interface Source {
  readonly series: Pick<BarSeries, "ticker" | "timeframe" | "price">;
  readonly name: string;
  readonly bars: readonly Bar[];
  readonly closes: readonly number[];
}

const iso = (t: number): string => new Date(t).toISOString();

function freezeBar(bar: Bar): Bar {
  const { openTime, open, high, low, close, volume } = bar;
  return Object.freeze({ openTime, open, high, low, close, volume });
}

/** Every bar on the grid, each opening at or after the previous one's close. */
function checked(series: BarSeries): Source {
  const name = `${series.ticker} ${series.timeframe}`;
  const closes: number[] = [];
  series.bars.forEach((bar, index) => {
    const problem = gridProblem(bar.openTime, series.timeframe);
    if (problem !== undefined) throw new Error(`closed: ${name} bar ${String(index)} ${problem}`);
    const previousClose = closes.at(-1);
    if (previousClose !== undefined && bar.openTime < previousClose) {
      throw new Error(
        `closed: ${name} bar ${String(index)} opens at ${iso(bar.openTime)}, before bar ${String(index - 1)} closes`
      );
    }
    closes.push(closeTime(bar.openTime, series.timeframe));
  });
  const { ticker, timeframe, price } = series;
  const bars = Object.freeze(series.bars.map(freezeBar));
  return { series: { ticker, timeframe, price }, name, bars, closes };
}

/** How many bars close at or before `now`; closes increase, so a binary search. */
function closedCount(closes: readonly number[], now: number): number {
  let low = 0;
  let high = closes.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const close = closes[mid];
    if (close !== undefined && close <= now) low = mid + 1;
    else high = mid;
  }
  return low;
}

function refusal(source: Source, now: number, index: number): LookAheadError {
  const close = Number.isInteger(index) && index >= 0 ? source.closes[index] : undefined;
  let what = `index ${String(index)} is past the series' end`;
  if (!Number.isInteger(index)) what = `index ${String(index)} is not a whole number`;
  else if (index < 0) what = `index ${String(index)} is before the first bar`;
  else if (close !== undefined) what = `bar ${String(index)} closes at ${iso(close)}`;
  return new LookAheadError(
    `closed: ${source.name}: ${what}, and now is ${iso(now)}; a rule reads only closed bars (07 R1.1(b))`,
    index,
    now,
    close
  );
}

function viewOf(source: Source, now: number, refuse: (e: LookAheadError) => never): ClosedBars {
  const length = closedCount(source.closes, now);
  const at = (index: number): Bar => {
    const inView = Number.isInteger(index) && index >= 0 && index < length;
    return (inView ? source.bars[index] : undefined) ?? refuse(refusal(source, now, index));
  };
  const last = (count: number): readonly Bar[] => {
    if (!Number.isInteger(count) || count < 0 || count > length) {
      return refuse(refusal(source, now, length - count));
    }
    return Object.freeze(source.bars.slice(length - count, length));
  };
  const { ticker, timeframe, price } = source.series;
  return Object.freeze({ ticker, timeframe, price, now, length, at, last });
}

/**
 * Checks `series` against the venue's grid once, then cuts views of it as of any
 * instant. Throws when a bar is off the grid or opens before the previous bar
 * closes.
 */
export function closedSeries(series: BarSeries): ClosedSeries {
  const source = checked(series);
  const { ticker, timeframe, price } = series;
  let refused = 0;
  const refuse = (error: LookAheadError): never => {
    refused += 1;
    throw error;
  };
  return Object.freeze({
    ticker,
    timeframe,
    price,
    asOf: (now: number): ClosedBars => {
      if (!Number.isFinite(now)) throw new Error(`closed: now is not an instant: ${String(now)}`);
      return viewOf(source, now, refuse);
    },
    refusedReads: (): number => refused,
  });
}
