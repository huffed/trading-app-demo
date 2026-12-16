/**
 * The look-ahead trap (07 R1.1(b), R1.2): a bar series seen "as of now", which
 * holds only the bars whose close instant (grid.ts) is at or before now.
 *
 * A bar is visible from its close on, inclusive. A decision taken at bar i's
 * close sees bar i; its fill at bar i+1's open (07 §13 F1) does not see bar i+1,
 * which closes later.
 *
 * Bars are counted by index from the oldest, as data bars, not grid slots: across
 * a weekend or holiday the next bar is the next one the data has. Whether a time
 * exit counted from the fill bar (07 §13 F10) counts data bars or grid slots
 * across such a gap is not settled. B9 must confirm it with the audit's F10
 * before a time exit uses this count.
 *
 * How this differs from slicing the array at now:
 * - A slice is cut by its caller, and the cut is where the bug lives: cutting
 *   at the open (openTime <= now) shows the bar still forming, which is how the
 *   old backtest read its 4-hour bias a session early (01 A6). Here the cut is
 *   made once, from the grid's close instants.
 * - Reading past a slice's end, or before its start, gives undefined, which a
 *   rule can default and carry on with; a rule handed the whole array and an
 *   index can read past the index. Here such a read throws, so a peeking rule
 *   fails its test instead of passing quietly.
 * - A rule is handed a view, never the series. The view is a frozen object whose
 *   methods close over the bars: no property leads to the array or to a later
 *   view, `last` returns a frozen copy, and the bars are frozen copies.
 *
 * The contract. A read at or past the closed bars (or of an index that is not a
 * whole number) throws LookAheadError and is counted on the series, caught or
 * not. A run in which `refusedReads()` is above 0 is void; the runner, B9,
 * enforces it. The error keeps the refused bar's close time for debugging, so a
 * rule that caught it could learn when the next bar closes: the count decides,
 * not the throw. A read before the first bar (`at(-1)`, or `last(20)` when 12
 * bars have closed) is a warm-up read, not a peek: it throws WarmUpError and is
 * counted apart (`warmUpReads()`). It does not void the run; B9 decides what
 * such a step yields.
 *
 * Limits. The reads call no method of an array that holds bars, and the
 * built-ins they use are bound when this module loads, so a rule that patches
 * Array.prototype or Object.freeze afterwards learns nothing through them. A
 * rule that patches globals before this module loads, or defines index
 * properties on Array.prototype, is beyond any guard inside one process. R1.1
 * makes a rule a pure function, and such a rule is not one.
 */
import { type Bar, type BarSeries, type PriceSide, type Timeframe, barProblem } from "./bar";
import { closeTime, gridProblem } from "./grid";

const freeze = Object.freeze;
const isInteger = Number.isInteger;
const isFiniteNumber = Number.isFinite;
const floor = Math.floor;

/** One series as of one instant: only its closed bars, oldest first. */
export interface ClosedBars {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  /** The instant the view is as of. */
  readonly now: number;
  /** How many bars have closed at or before now. */
  readonly length: number;
  /** The closed bar at `index`, 0 the oldest. At or past `length`: LookAheadError; below 0: WarmUpError. */
  at(index: number): Bar;
  /** The last `count` closed bars, oldest first. More than `length`: WarmUpError. */
  last(count: number): readonly Bar[];
}

/** A series checked against the grid, from which views are cut. The runner holds it, never a rule. */
export interface ClosedSeries {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  asOf(now: number): ClosedBars;
  /** How many look-ahead reads its views have refused, caught or not. Above 0, the run is void. */
  refusedReads(): number;
  /** How many warm-up reads (before the first bar) its views have refused. */
  warmUpReads(): number;
}

/** A read of a bar that has not closed, past the series' end, or at an index that is not whole. */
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

/** A read before the first bar: a rule that has not waited for enough bars, not one that peeks. */
export class WarmUpError extends Error {
  readonly index: number;
  readonly now: number;

  constructor(message: string, index: number, now: number) {
    super(message);
    this.name = "WarmUpError";
    this.index = index;
    this.now = now;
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
  return freeze({ openTime, open, high, low, close, volume });
}

/** Every bar well formed (R2.8) and on the grid, each opening at or after the previous one's close. */
function checked(series: BarSeries): Source {
  const name = `${series.ticker} ${series.timeframe}`;
  const bars: Bar[] = [];
  const closes: number[] = [];
  // Index loops, not array methods: see "Limits" above.
  for (let index = 0; index < series.bars.length; index += 1) {
    const bar = series.bars[index];
    if (bar === undefined) throw new Error(`closed: ${name} bar ${String(index)} is missing`);
    const problem = barProblem(bar) ?? gridProblem(bar.openTime, series.timeframe);
    if (problem !== undefined) throw new Error(`closed: ${name} bar ${String(index)}: ${problem}`);
    const previousClose = closes[index - 1];
    if (previousClose !== undefined && bar.openTime < previousClose) {
      throw new Error(
        `closed: ${name} bar ${String(index)} opens at ${iso(bar.openTime)}, before bar ${String(index - 1)} closes`
      );
    }
    closes[index] = closeTime(bar.openTime, series.timeframe);
    bars[index] = freezeBar(bar);
  }
  const { ticker, timeframe, price } = series;
  return { series: { ticker, timeframe, price }, name, bars: freeze(bars), closes: freeze(closes) };
}

/** How many bars close at or before `now`; closes increase, so a binary search. */
function closedCount(closes: readonly number[], now: number): number {
  let low = 0;
  let high = closes.length;
  while (low < high) {
    const mid = floor((low + high) / 2);
    const close = closes[mid];
    if (close !== undefined && close <= now) low = mid + 1;
    else high = mid;
  }
  return low;
}

type Refusal = LookAheadError | WarmUpError;

function refusal(source: Source, now: number, index: number): Refusal {
  const at = `and now is ${iso(now)}`;
  if (isInteger(index) && index < 0) {
    const what = `index ${String(index)} is before the first bar, ${at}`;
    return new WarmUpError(`closed: ${source.name}: ${what}; wait for length first`, index, now);
  }
  const close = isInteger(index) ? source.closes[index] : undefined;
  let what = `index ${String(index)} is past the series' end`;
  if (!isInteger(index)) what = `index ${String(index)} is not a whole number`;
  else if (close !== undefined) what = `bar ${String(index)} closes at ${iso(close)}`;
  return new LookAheadError(
    `closed: ${source.name}: ${what}, ${at}; a rule reads only closed bars (07 R1.1(b))`,
    index,
    now,
    close
  );
}

function viewOf(source: Source, now: number, refuse: (e: Refusal) => never): ClosedBars {
  const length = closedCount(source.closes, now);
  const at = (index: number): Bar => {
    const inView = isInteger(index) && index >= 0 && index < length;
    return (inView ? source.bars[index] : undefined) ?? refuse(refusal(source, now, index));
  };
  const last = (count: number): readonly Bar[] => {
    if (!isInteger(count) || count < 0 || count > length) {
      return refuse(refusal(source, now, length - count));
    }
    const copy: Bar[] = [];
    for (let i = 0; i < count; i += 1) copy[i] = at(length - count + i);
    return freeze(copy);
  };
  const { ticker, timeframe, price } = source.series;
  return freeze({ ticker, timeframe, price, now, length, at, last });
}

/**
 * Checks `series` once, then cuts views of it as of any instant. Throws when a
 * bar is malformed (bar.ts), off the grid, or opens before the previous bar
 * closes.
 */
export function closedSeries(series: BarSeries): ClosedSeries {
  const source = checked(series);
  const { ticker, timeframe, price } = series;
  const counts = { lookAhead: 0, warmUp: 0 };
  const refuse = (error: Refusal): never => {
    if (error instanceof WarmUpError) counts.warmUp += 1;
    else counts.lookAhead += 1;
    throw error;
  };
  return freeze({
    ticker,
    timeframe,
    price,
    asOf: (now: number): ClosedBars => {
      if (!isFiniteNumber(now)) throw new Error(`closed: now is not an instant: ${String(now)}`);
      return viewOf(source, now, refuse);
    },
    refusedReads: (): number => counts.lookAhead,
    warmUpReads: (): number => counts.warmUp,
  });
}
