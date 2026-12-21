/**
 * What a rule emits at a bar's close (07 R1.1, R1.3): an entry intent or an
 * exit intent. "Nothing" is the rule's own return value, which the rule's
 * signature (a later unit) gives; it has no type here.
 *
 * An intent names its decision bar, the bar at whose close it was taken. It
 * fills at the next bar's open on the grid (07 §13 F1, fill.ts), an entry on
 * the side that fills and an exit on the closing side (book.ts).
 *
 * There is no intent to move a stop or take part of a position: 07 R1.1 lists
 * none, so a rule cannot express one.
 */
import { type Timeframe, isTimeframe } from "../bars/bar";
import { gridProblem } from "../bars/grid";
import { timeExitProblem } from "./time-exit";

export type Side = "long" | "short";

/** A bar on the venue's grid (07 R1.2), named by its open instant and timeframe. Its close comes from grid.ts. */
export interface BarRef {
  /** The instant the bar opens, in milliseconds since the epoch. */
  readonly openTime: number;
  readonly timeframe: Timeframe;
}

/**
 * A time exit counted in bars (07 R1.3, §13 F10): flat at bar N's close, the
 * fill bar being bar 1 (time-exit.ts). R1.3's other kind, a wall-clock time,
 * joins this union with F11's check that the time is on the grid of the
 * rule's bars.
 */
export interface BarsTimeExit {
  readonly kind: "bars";
  /** N: a whole number of 1 or more. */
  readonly bars: number;
}

export type TimeExit = BarsTimeExit;

/** Enter long or short, with a stop, and optionally a target and a time exit (07 R1.1, R1.3). */
export interface EntryIntent {
  readonly kind: "enter";
  /** The app's ticker ("XAU/USD"). */
  readonly ticker: string;
  readonly side: Side;
  /** The bar at whose close the decision was taken. */
  readonly decision: BarRef;
  /**
   * The stop's price. At the decision it lies beyond the closing side: below
   * the bid for a long, above the ask for a short (sizing.ts).
   */
  readonly stop: number;
  /**
   * The target's price. At the decision it lies beyond the reference: above
   * the ask for a long, below the bid for a short (`entryAtDecisionProblem`).
   */
  readonly target?: number;
  readonly timeExit?: TimeExit;
  /**
   * The registered risk, in percent of the balance at the decision (07 §13 F8):
   * 0.5 is 0.5 %, not a fraction. More than 0 and at most 100.
   */
  readonly riskPercent: number;
}

/** Close the rule's open position on `ticker` (07 R1.1). It fills at the next bar's open, on the closing side. */
export interface ExitIntent {
  readonly kind: "exit";
  readonly ticker: string;
  readonly decision: BarRef;
}

export type Intent = EntryIntent | ExitIntent;

export const isPositiveFinite = (x: number): boolean => Number.isFinite(x) && x > 0;

/** The widest instant a Date holds, ±8.64e15 ms (100,000,000 days from the epoch). */
const MAX_INSTANT = 8.64e15;

/** A whole number of milliseconds a Date can hold, so it can be read on a clock and printed. */
export const isInstant = (t: number): boolean =>
  Number.isSafeInteger(t) && Math.abs(t) <= MAX_INSTANT;

/**
 * The throws below the grid that are refusals by design, each by the start of
 * its message:
 * - "grid: ": grid.ts's `closeTime` and `latestClosedOpen` refuse a bar off
 *   the grid, or one at the fall-back night's repeated 01:00;
 * - "zoned: not a wall time: ": the wall clock reads only the years 1900 to
 *   2199 (zoned.ts), so an H4 or D bar outside them, though inside a Date's
 *   range, is refused there.
 */
const GRID_REFUSALS = ["grid: ", "zoned: not a wall time: "] as const;

/**
 * `error`'s message when it is one of the grid's refusals by design; anything
 * else is rethrown. A runtime without New York's zone, or Intl dropping a part,
 * must stop a run, not read every H4 and D bar as refused (D-04's logged-not-
 * raised class).
 */
export function gridRefusalOrRethrow(error: unknown): string {
  if (error instanceof Error && GRID_REFUSALS.some((p) => error.message.startsWith(p))) {
    return error.message;
  }
  throw error;
}

/** `gridProblem`, with the grid's refusals by design that throw returned as the problem. */
function gridProblemOrThrown(openTime: number, timeframe: Timeframe): string | undefined {
  try {
    return gridProblem(openTime, timeframe);
  } catch (error) {
    return gridRefusalOrRethrow(error);
  }
}

/** Why `bar` is not a bar on the grid, or undefined. */
export function barRefProblem(bar: BarRef): string | undefined {
  if (!isTimeframe(bar.timeframe)) {
    return `the timeframe "${String(bar.timeframe)}" is not one the grid knows`;
  }
  if (!isInstant(bar.openTime)) {
    return `the ${bar.timeframe} bar's open time ${String(bar.openTime)} is not an instant`;
  }
  const problem = gridProblemOrThrown(bar.openTime, bar.timeframe);
  return problem === undefined ? undefined : `the ${bar.timeframe} bar ${problem}`;
}

// The checks below take the types' closed sets as plain strings, so a value from outside the
// types (an untyped row) is refused rather than read as the other member.
const SIDES: readonly string[] = ["long", "short"];
const KINDS: readonly string[] = ["enter", "exit"];
const TIME_EXIT_KINDS: readonly string[] = ["bars"];

/** Why `side` is not "long" or "short", or undefined. */
export function sideProblem(side: Side): string | undefined {
  return SIDES.includes(side) ? undefined : `the side "${side}" is not long or short`;
}

function tickerProblem(ticker: string): string | undefined {
  return ticker.trim() === "" ? "the ticker is empty" : undefined;
}

function levelsProblem(intent: EntryIntent): string | undefined {
  const { side, stop, target } = intent;
  if (!isPositiveFinite(stop)) return `the stop ${String(stop)} is not a positive finite price`;
  if (target === undefined) return undefined;
  if (!isPositiveFinite(target)) {
    return `the target ${String(target)} is not a positive finite price`;
  }
  const beyond = side === "long" ? target > stop : target < stop;
  if (beyond) return undefined;
  const where = side === "long" ? "above" : "below";
  return `a ${side}'s target must be ${where} its stop (target ${String(target)}, stop ${String(stop)})`;
}

/** Why `riskPercent` is not a percentage of the balance above 0 and at most 100, or undefined. */
export function riskPercentProblem(riskPercent: number): string | undefined {
  if (Number.isFinite(riskPercent) && riskPercent > 0 && riskPercent <= 100) return undefined;
  return `the risk ${String(riskPercent)} % is not a percentage of the balance above 0 and at most 100`;
}

function timeExitKindProblem(timeExit: TimeExit): string | undefined {
  if (!TIME_EXIT_KINDS.includes(timeExit.kind)) {
    return `the time exit's kind "${timeExit.kind}" is not one of ${TIME_EXIT_KINDS.join(", ")}`;
  }
  return timeExitProblem(timeExit.bars);
}

/** Why `intent` cannot be acted on, or undefined. An exit intent has no side. */
export function entryIntentProblem(intent: EntryIntent): string | undefined {
  return (
    tickerProblem(intent.ticker) ??
    sideProblem(intent.side) ??
    barRefProblem(intent.decision) ??
    levelsProblem(intent) ??
    (intent.timeExit === undefined ? undefined : timeExitKindProblem(intent.timeExit)) ??
    riskPercentProblem(intent.riskPercent)
  );
}

/** Why `intent` cannot be acted on, or undefined. */
export function exitIntentProblem(intent: ExitIntent): string | undefined {
  return tickerProblem(intent.ticker) ?? barRefProblem(intent.decision);
}

/** Why `intent` cannot be acted on, or undefined. */
export function intentProblem(intent: Intent): string | undefined {
  if (!KINDS.includes(intent.kind)) {
    return `the intent's kind "${intent.kind}" is not enter or exit`;
  }
  switch (intent.kind) {
    case "enter":
      return entryIntentProblem(intent);
    case "exit":
      return exitIntentProblem(intent);
  }
}
